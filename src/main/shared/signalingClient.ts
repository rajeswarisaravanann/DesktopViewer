import { EventEmitter } from 'events';
import WebSocket from 'ws';
import type { SignalingMessage, SessionCredentials } from './types';
import { SIGNALING_SERVER_URL } from './constants';

export class SignalingClient extends EventEmitter {
  private socket: WebSocket | null = null;
  private role: 'host' | 'viewer';

  constructor(role: 'host' | 'viewer') {
    super();
    this.role = role;
  }

  connect(credentials: SessionCredentials) {
    const url = `${SIGNALING_SERVER_URL}/?role=${this.role}`;
    this.socket = new WebSocket(url);
    this.socket.on('open', () => {
      this.send({ type: 'session.join', sessionId: credentials.sessionId, payload: credentials });
      this.emit('connected');
    });
    this.socket.on('message', raw => this.handleMessage(raw));
    this.socket.on('close', () => this.emit('closed'));
    this.socket.on('error', error => this.emit('error', error));
  }

  send(message: SignalingMessage) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      return;
    }
    this.socket.send(JSON.stringify(message));
  }

  private handleMessage(raw: WebSocket.RawData) {
    const message = JSON.parse(raw.toString()) as SignalingMessage;
    this.emit('message', message);
  }
}
