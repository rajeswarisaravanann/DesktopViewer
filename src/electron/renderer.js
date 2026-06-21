"use strict";
window.addEventListener('DOMContentLoaded', () => {
    const role = window.location.pathname.includes('host.html') ? 'host' : 'viewer';
    if (role === 'host') {
        initializeHost();
    }
    else {
        initializeViewer();
    }
});
async function initializeHost() {
    const createButton = document.getElementById('create-session');
    const passwordInput = document.getElementById('session-password');
    const status = document.getElementById('status');
    const sessionInfo = document.getElementById('session-info');
    createButton?.addEventListener('click', async () => {
        const password = passwordInput?.value.trim();
        if (!password) {
            status.textContent = 'Please enter a password.';
            return;
        }
        const result = await window.desktopViewer.invoke('host:create-session', password);
        if (result.sessionId) {
            status.textContent = `Session created: ${result.sessionId}`;
            sessionInfo.textContent = `Share this session ID and password with the viewer.`;
            await window.desktopViewer.invoke('host:connect-signaling');
        }
    });
}
async function initializeViewer() {
    const connectButton = document.getElementById('connect-button');
    const sessionIdInput = document.getElementById('session-id');
    const passwordInput = document.getElementById('session-password');
    const status = document.getElementById('status');
    const chatLog = document.getElementById('chat-log');
    connectButton?.addEventListener('click', async () => {
        const sessionId = sessionIdInput?.value.trim();
        const password = passwordInput?.value.trim();
        if (!sessionId || !password) {
            status.textContent = 'Session ID and password are required.';
            return;
        }
        await window.desktopViewer.invoke('viewer:connect-session', { sessionId, password });
        status.textContent = 'Connecting...';
    });
    window.desktopViewer.on('signaling.message', message => {
        if (!message || !message.type)
            return;
        switch (message.type) {
            case 'session.auth.success':
                status.textContent = 'Connected successfully.';
                break;
            case 'peer.connected':
                status.textContent = `Partner connected: ${message.payload.role}`;
                break;
            case 'chat.message':
                const entry = document.createElement('div');
                entry.textContent = `${message.payload.author}: ${message.payload.text}`;
                chatLog?.appendChild(entry);
                break;
            default:
                status.textContent = `Signaling: ${message.type}`;
        }
    });
}
//# sourceMappingURL=renderer.js.map