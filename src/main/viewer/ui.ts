import { EventEmitter } from 'events';
import type { SignalingMessage } from '../shared/types';

export class ViewerUI extends EventEmitter {
  connect() {
    document.querySelector<HTMLButtonElement>('#connect-button')?.addEventListener('click', () => {
      const sessionId = (document.querySelector<HTMLInputElement>('#session-id')?.value || '').trim();
      const password = (document.querySelector<HTMLInputElement>('#session-password')?.value || '').trim();
      this.emit('connect', { sessionId, password });
    });
  }

  handleSignaling(message: SignalingMessage) {
    const status = document.querySelector<HTMLDivElement>('#status');
    if (!status) return;
    switch (message.type) {
      case 'session.auth.success':
        status.textContent = 'Connected to session. Waiting for remote display.';
        break;
      case 'peer.connected':
        status.textContent = `Partner connected: ${message.payload.role}`;
        break;
      case 'chat.message':
        this.appendChat(message.payload.author, message.payload.text);
        break;
      default:
        status.textContent = `Signaling: ${message.type}`;
    }
  }

  appendChat(author: string, text: string) {
    const chatBox = document.querySelector<HTMLDivElement>('#chat-log');
    if (!chatBox) return;
    const item = document.createElement('div');
    item.textContent = `${author}: ${text}`;
    chatBox.appendChild(item);
  }
}
