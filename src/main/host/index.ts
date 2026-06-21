import { ipcMain } from 'electron';
import { EventEmitter } from 'events';
import WebSocket from 'ws';
import { SIGNALING_SERVER_URL } from '../shared/constants';
import type { SessionCredentials, SignalingMessage } from '../shared/types';

export class HostProcess extends EventEmitter {
  private signalingSocket: WebSocket | null = null;
  private sessionId: string | null = null;
  private password: string | null = null;
  private pendingCreateSession: { resolve: (value: any) => void; reject: (reason?: any) => void; timeout: NodeJS.Timeout } | null = null;

  constructor() {
    super();
    this.setupIpc();
  }

  async createSession(password: string): Promise<{ sessionId: string; password: string }> {
    console.log('[HOST] Request received');
    console.log('[HOST] Creating session');
    console.log('[HostProcess] createSession requested with password length:', password?.length || 0);
    this.password = password;
    
    try {
      console.log('[HostProcess] ensuring connection to signaling server...');
      await this.ensureConnection();
      console.log('[HostProcess] connected to signaling server');

      return new Promise<{ sessionId: string; password: string }>((resolve, reject) => {
        const SESSION_CREATION_TIMEOUT = 10000; // 10 seconds

        const timeoutId = setTimeout(() => {
          const timeoutError = new Error('Session creation timed out after 10 seconds. Server may be unreachable or not responding.');
          console.error('[HostProcess] Session creation timeout:', timeoutError.message);
          if (this.pendingCreateSession) {
            this.pendingCreateSession = null;
          }
          reject(timeoutError);
        }, SESSION_CREATION_TIMEOUT);

        this.pendingCreateSession = { resolve, reject, timeout: timeoutId };
        console.log('[HostProcess] sending session.create request to server');
        console.log('[HOST] Create-session sent');

        try {
          this.sendSignaling({ type: 'session.create', sessionId: '', payload: { password } });
          console.log('[HostProcess] session.create message sent successfully');
        } catch (sendError) {
          clearTimeout(timeoutId);
          this.pendingCreateSession = null;
          console.error('[HostProcess] failed to send session.create:', sendError);
          reject(sendError);
        }
      });
    } catch (error) {
      console.error('[HostProcess] createSession failed:', error);
      throw error;
    }
  }

  setupIpc() {
    ipcMain.handle('host:create-session', async (_, password: string) => {
      try {
        console.log('[IPC] host:create-session handler called');
        const result = await this.createSession(password);
        console.log('[IPC] host:create-session returning success:', result.sessionId);
        return result;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('[IPC] host:create-session error:', errorMessage);
        throw error;
      }
    });

    ipcMain.handle('host:connect-signaling', async () => {
      try {
        console.log('[IPC] host:connect-signaling handler called');
        await this.ensureConnection();
        console.log('[IPC] host:connect-signaling returning success');
        return { success: true };
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('[IPC] host:connect-signaling error:', errorMessage);
        throw error;
      }
    });

    ipcMain.handle('host:send-signaling', async (_, message: SignalingMessage) => {
      try {
        console.log('[IPC] host:send-signaling handler called for type:', message.type);
        this.sendSignaling(message);
        console.log('[IPC] host:send-signaling returning success');
        return { success: true };
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('[IPC] host:send-signaling error:', errorMessage);
        throw error;
      }
    });
  }

  private async ensureConnection() {
    if (this.signalingSocket && this.signalingSocket.readyState === WebSocket.OPEN) {
      console.log('[HostProcess] signaling socket already connected');
      return;
    }

    console.log('[HostProcess] creating new signaling connection...');
    
    await new Promise<void>((resolve, reject) => {
      const wsUrl = `${SIGNALING_SERVER_URL}/?role=host`;
      console.log('[HostProcess] WebSocket URL:', wsUrl);
      
      let ws: WebSocket;
      try {
        ws = new WebSocket(wsUrl);
      } catch (error) {
        console.error('[HostProcess] failed to create WebSocket:', error);
        reject(new Error(`Failed to create WebSocket connection: ${error instanceof Error ? error.message : String(error)}`));
        return;
      }

      this.signalingSocket = ws;

      const timeout = setTimeout(() => {
        const err = new Error('Signaling connection timed out after 5 seconds');
        console.error('[HostProcess]', err.message);
        ws.close();
        this.emit('signaling.error', err);
        reject(err);
      }, 5000);

      ws.addEventListener('open', () => {
        clearTimeout(timeout);
        console.log('[HostProcess] WebSocket connection established');
        console.log('[HOST] WebSocket connected');
        resolve();
      });

      ws.addEventListener('message', event => {
        try {
          this.handleSignalingMessage(event.data);
        } catch (error) {
          console.error('[HostProcess] error handling signaling message:', error);
        }
      });

      ws.addEventListener('close', () => {
        clearTimeout(timeout);
        console.log('[HostProcess] WebSocket connection closed');
        this.emit('signaling.closed');
        // if a createSession is pending, reject it
        if (this.pendingCreateSession) {
          this.pendingCreateSession.reject(new Error('Signaling connection closed while waiting for session creation'));
          clearTimeout(this.pendingCreateSession.timeout);
          this.pendingCreateSession = null;
        }
      });

      ws.addEventListener('error', error => {
        clearTimeout(timeout);
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.error('[HostProcess] WebSocket error:', errorMsg);
        this.emit('signaling.error', error);
        // reject any pending createSession
        if (this.pendingCreateSession) {
          this.pendingCreateSession.reject(new Error(`WebSocket error: ${errorMsg}`));
          clearTimeout(this.pendingCreateSession.timeout);
          this.pendingCreateSession = null;
        }
        reject(error);
      });
    });
  }

  private sendSignaling(message: SignalingMessage) {
    if (!this.signalingSocket) {
      const error = 'Signaling socket is null (connection not established)';
      console.error('[HostProcess]', error);
      throw new Error(error);
    }

    if (this.signalingSocket.readyState !== WebSocket.OPEN) {
      const error = `Signaling socket is not open (state: ${this.signalingSocket.readyState})`;
      console.error('[HostProcess]', error);
      throw new Error(error);
    }

    try {
      const payload = JSON.stringify(message);
      this.signalingSocket.send(payload);
      console.log('[HostProcess] sent signaling message:', message.type, 'sessionId:', message.sessionId);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error('[HostProcess] failed to send signaling message:', errorMsg);
      throw new Error(`Failed to send signaling message: ${errorMsg}`);
    }
  }

  private handleSignalingMessage(raw: WebSocket.Data) {
    try {
      const message = JSON.parse(raw.toString()) as SignalingMessage;
      console.log('[HostProcess] received signaling message type:', message.type, 'sessionId:', message.sessionId);

      if (message.type === 'session.created') {
        if (this.pendingCreateSession) {
          this.sessionId = message.sessionId;
          const returnedPassword = message.payload?.password || this.password || '';
          console.log('[HostProcess] session created successfully:', this.sessionId);
          console.log('[HOST] Session created', { sessionId: this.sessionId });
          console.log('[HOST] Response received');
          clearTimeout(this.pendingCreateSession.timeout);
          this.pendingCreateSession.resolve({ sessionId: this.sessionId, password: returnedPassword });
          this.pendingCreateSession = null;
        } else {
          console.warn('[HostProcess] received session.created but no pending createSession');
        }

        // Send session.join after session is created
        console.log('[HostProcess] sending session.join for sessionId:', message.sessionId);
        this.sendSignaling({ 
          type: 'session.join', 
          sessionId: message.sessionId, 
          payload: { sessionId: message.sessionId, password: this.password } 
        });
      }

      this.emit('signaling.message', message);
    } catch (error) {
      console.error('[HostProcess] error parsing signaling message:', error);
    }
  }
}

let hostProcess: HostProcess | null = null;

export function startHostProcess() {
  if (!hostProcess) {
    hostProcess = new HostProcess();
  }
  return hostProcess;
}
