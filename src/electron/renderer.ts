window.addEventListener('DOMContentLoaded', () => {
  const role = window.location.pathname.includes('host.html') ? 'host' : 'viewer';
  if (role === 'host') {
    initializeHost();
  } else {
    initializeViewer();
  }
});

async function initializeHost() {
  const createButton = document.getElementById('create-session') as HTMLButtonElement;
  const passwordInput = document.getElementById('session-password') as HTMLInputElement;
  const status = document.getElementById('status');
  const sessionInfo = document.getElementById('session-info');
  const startStreamButton = document.getElementById('start-stream') as HTMLButtonElement;

  createButton?.addEventListener('click', async () => {
    const password = passwordInput?.value.trim();
    console.log('[Host UI] Create Session clicked');
    if (!password) {
      status!.textContent = 'Please enter a password.';
      return;
    }

    createButton.disabled = true;
    status!.textContent = 'Creating session... (step 1/3: connecting to server)';
    try {
      console.log('[Host UI] Invoking host:create-session');
      status!.textContent = 'Creating session... (step 2/3: requesting session from server)';
      
      const result = await window.desktopViewer.invoke('host:create-session', password);
      
      console.log('[Host UI] host:create-session result', result);
      if (result && result.sessionId) {
        console.log('[Host UI] Session created successfully:', result.sessionId);
        status!.textContent = `Session created: ${result.sessionId}`;
        sessionInfo!.textContent = `Share this session ID and password with the viewer.`;
        
        try {
          status!.textContent = 'Session created (step 3/3: connecting signaling channel)';
          console.log('[Host UI] Connecting signaling...');
          await window.desktopViewer.invoke('host:connect-signaling');
          console.log('[Host UI] Signaling connected');
          status!.textContent = `✓ Session ready: ${result.sessionId}`;
        } catch (connErr) {
          console.error('[Host UI] host:connect-signaling failed', connErr);
          const connErrMsg = connErr instanceof Error ? connErr.message : String(connErr);
          status!.textContent = `Session created but signaling failed: ${connErrMsg}. Session ID: ${result.sessionId}`;
        }
        
        if (startStreamButton) {
          startStreamButton.disabled = false;
        }
      } else {
        console.warn('[Host UI] host:create-session returned no sessionId', result);
        status!.textContent = 'Error: Session creation returned no session ID. Check server logs.';
      }
    } catch (err) {
      console.error('[Host UI] Create session error:', err);
      const errorMsg = err instanceof Error ? err.message : String(err);
      console.error('[Host UI] Full error:', err);
      
      // Provide specific error guidance
      let userMessage = `Error creating session: ${errorMsg}`;
      if (errorMsg.includes('timed out')) {
        userMessage = `Session creation timeout (10 seconds). The signaling server may be unreachable or overloaded. Check: 1) Server is running (npm run start:server), 2) Network connectivity, 3) Server URL configuration.`;
      } else if (errorMsg.includes('connection')) {
        userMessage = `Connection error: ${errorMsg}. Cannot reach signaling server. Verify the server is running and accessible.`;
      } else if (errorMsg.includes('WebSocket')) {
        userMessage = `WebSocket error: ${errorMsg}. Check server connectivity and verify SIGNALING_SERVER_URL environment variable.`;
      }
      
      status!.textContent = userMessage;
    } finally {
      createButton.disabled = false;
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
    const sessionId = (sessionIdInput as HTMLInputElement)?.value.trim();
    const password = (passwordInput as HTMLInputElement)?.value.trim();
    if (!sessionId || !password) {
      status!.textContent = 'Session ID and password are required.';
      return;
    }

    await window.desktopViewer.invoke('viewer:connect-session', { sessionId, password });
    status!.textContent = 'Connecting...';
  });

  window.desktopViewer.on('signaling.message', message => {
    if (!message || !message.type) return;
    switch (message.type) {
      case 'session.auth.success':
        status!.textContent = 'Connected successfully.';
        break;
      case 'peer.connected':
        status!.textContent = `Partner connected: ${message.payload.role}`;
        break;
      case 'chat.message':
        const entry = document.createElement('div');
        entry.textContent = `${message.payload.author}: ${message.payload.text}`;
        chatLog?.appendChild(entry);
        break;
      default:
        status!.textContent = `Signaling: ${message.type}`;
    }
  });
}
