const { app, BrowserWindow, desktopCapturer, session } = require('electron');
const path = require('path');
let mainWindow;
async function setupDisplayMediaHandler() {
  const defaultSession = session.defaultSession;
  if (!defaultSession || typeof defaultSession.setDisplayMediaRequestHandler !== 'function') {
    console.warn('[MAIN] setDisplayMediaRequestHandler not available');
    return;
  }
  defaultSession.setDisplayMediaRequestHandler(async (request, callback) => {
    console.log('[MAIN] display media request', {
      origin: request.securityOrigin,
      videoRequested: request.videoRequested,
      audioRequested: request.audioRequested,
      userGesture: request.userGesture
    });
    try {
      const sources = await desktopCapturer.getSources({ types: ['window', 'screen'] });
      console.log('[MAIN] desktopCapturer sources:', sources.map((s) => ({ id: s.id, name: s.name })).slice(0, 10));
      const source = sources.find((s) => s.name.toLowerCase().includes('screen')) || sources[0];
      if (!source) {
        console.warn('[MAIN] no source available for display media');
        return callback({});
      }
      const streams = {};
      if (request.videoRequested) {
        streams.video = { id: source.id, name: source.name };
      }
      if (request.audioRequested) {
        streams.audio = 'loopback';
      }
      console.log('[MAIN] callback streams', streams);
      callback(streams);
    } catch (error) {
      console.error('[MAIN] display media handler error', error);
      callback({});
    }
  });
}
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: true
    }
  });
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`[RENDERER:${level}] ${message}`);
  });
  mainWindow.loadFile(path.join(__dirname, 'test.html'));
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}
app.whenReady().then(async () => {
  await setupDisplayMediaHandler();
  createWindow();
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
