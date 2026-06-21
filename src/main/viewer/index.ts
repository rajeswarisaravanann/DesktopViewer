import { ipcMain } from 'electron';
import { EventEmitter } from 'events';
import WebSocket from 'ws';
import { SIGNALING_SERVER_URL } from '../shared/constants';
import type { SessionCredentials, SignalingMessage } from '../shared/types';

export class ViewerProcess extends EventEmitter {
  private signalingSocket: WebSocket | null = null;
  private sessionId: string | null = null;

  constructor() {
    super();
    this.setupIpc();
  }

  setupIpc() {
    ipcMain.handle('viewer:connect-session', async (_, credentials: SessionCredentials) => {
      try {
        console.log('[IPC] viewer:connect-session handler called for sessionId:', credentials.sessionId);
        const result = await this.connectSignaling(credentials);
        console.log('[IPC] viewer:connect-session returning success');
        return result;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('[IPC] viewer:connect-session error:', errorMessage);
        throw error;
      }
    });

    ipcMain.handle('viewer:send-signaling', async (_, message: SignalingMessage) => {
      try {
        console.log('[IPC] viewer:send-signaling handler called for type:', message.type);
        this.sendSignaling(message);
        console.log('[IPC] viewer:send-signaling returning success');
        return { success: true };
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('[IPC] viewer:send-signaling error:', errorMessage);
        throw error;
      }
    });
  }

  private async connectSignaling(credentials: SessionCredentials): Promise<{ success: boolean }> {
    console.log('[ViewerProcess] connectSignaling requested for sessionId:', credentials.sessionId);
    
    if (this.signalingSocket && this.signalingSocket.readyState === WebSocket.OPEN) {
      console.log('[ViewerProcess] signaling socket already connected');
      this.sessionId = credentials.sessionId;
      return { success: true };
    }

    console.log('[ViewerProcess] creating new signaling connection...');

    return new Promise<{ success: boolean }>((resolve, reject) => {
      const wsUrl = `${SIGNALING_SERVER_URL}/?role=viewer`;
      console.log('[ViewerProcess] WebSocket URL:', wsUrl);
      
      let ws: WebSocket;
      try {
        ws = new WebSocket(wsUrl);
      } catch (error) {
        console.error('[ViewerProcess] failed to create WebSocket:', error);
        reject(new Error(`Failed to create WebSocket connection: ${error instanceof Error ? error.message : String(error)}`));
        return;
      }

      this.signalingSocket = ws;
      this.sessionId = credentials.sessionId;

      const timeout = setTimeout(() => {
        const err = new Error('Viewer signaling connection timed out after 5 seconds');
        console.error('[ViewerProcess]', err.message);
        ws.close();
        this.emit('signaling.error', err);
        reject(err);
      }, 5000);

      ws.addEventListener('open', () => {
        clearTimeout(timeout);
        console.log('[ViewerProcess] WebSocket connection established');
        try {
          const message: SignalingMessage = { 
            type: 'session.join', 
            sessionId: credentials.sessionId, 
            payload: { sessionId: credentials.sessionId, password: credentials.password } 
          };
          console.log('[ViewerProcess] sending session.join message');
          ws.send(JSON.stringify(message));
          console.log('[ViewerProcess] session.join sent successfully');
          resolve({ success: true });
        } catch (sendError) {
          console.error('[ViewerProcess] failed to send session.join:', sendError);
          reject(sendError);
        }
      });

      ws.addEventListener('message', event => {
        try {
          this.handleSignalingMessage(event.data);
        } catch (error) {
          console.error('[ViewerProcess] error handling signaling message:', error);
        }
      });

      ws.addEventListener('close', () => {
        clearTimeout(timeout);
        console.log('[ViewerProcess] WebSocket connection closed');
        this.emit('signaling.closed');
      });

      ws.addEventListener('error', error => {
        clearTimeout(timeout);
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.error('[ViewerProcess] WebSocket error:', errorMsg);
        this.emit('signaling.error', error);
        reject(error);
      });
    });
  }

  private sendSignaling(message: SignalingMessage) {
    if (!this.signalingSocket) {
      const error = 'Signaling socket is null (connection not established)';
      console.error('[ViewerProcess]', error);
      throw new Error(error);
    }

    if (this.signalingSocket.readyState !== WebSocket.OPEN) {
      const error = `Signaling socket is not open (state: ${this.signalingSocket.readyState})`;
      console.error('[ViewerProcess]', error);
      throw new Error(error);
    }

    try {
      const payload = JSON.stringify(message);
      this.signalingSocket.send(payload);
      console.log('[ViewerProcess] sent signaling message:', message.type, 'sessionId:', message.sessionId);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error('[ViewerProcess] failed to send signaling message:', errorMsg);
      throw new Error(`Failed to send signaling message: ${errorMsg}`);
    }
  }

  private handleSignalingMessage(raw: WebSocket.Data) {
    try {
      const message = JSON.parse(raw.toString()) as SignalingMessage;
      console.log('[ViewerProcess] received signaling message type:', message.type, 'sessionId:', message.sessionId);
      this.emit('signaling.message', message);
    } catch (error) {
      console.error('[ViewerProcess] error parsing signaling message:', error);
    }
  }
}

let viewerProcess: ViewerProcess | null = null;

export function startViewerProcess() {
  if (!viewerProcess) {
    viewerProcess = new ViewerProcess();
  }
  return viewerProcess;
}
