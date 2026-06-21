"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ViewerUI = void 0;
const events_1 = require("events");
class ViewerUI extends events_1.EventEmitter {
    connect() {
        document.querySelector('#connect-button')?.addEventListener('click', () => {
            const sessionId = (document.querySelector('#session-id')?.value || '').trim();
            const password = (document.querySelector('#session-password')?.value || '').trim();
            this.emit('connect', { sessionId, password });
        });
    }
    handleSignaling(message) {
        const status = document.querySelector('#status');
        if (!status)
            return;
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
    appendChat(author, text) {
        const chatBox = document.querySelector('#chat-log');
        if (!chatBox)
            return;
        const item = document.createElement('div');
        item.textContent = `${author}: ${text}`;
        chatBox.appendChild(item);
    }
}
exports.ViewerUI = ViewerUI;
//# sourceMappingURL=ui.js.map