import { app, BrowserWindow, desktopCapturer, ipcMain, nativeTheme, session } from 'electron';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { startHostProcess } from '../main/host/index';
import { startViewerProcess } from '../main/viewer/index';
import { InputController } from '../main/services/InputController';
import type { AppRole, SessionCredentials } from '../main/shared/types';
import { runAllValidations } from './validation';

const appTempPath = path.join(os.tmpdir(), 'DesktopViewerElectron');
app.commandLine.appendSwitch('disk-cache-dir', path.join(appTempPath, 'Cache'));
app.setPath('userData', appTempPath);

let mainWindow: BrowserWindow | null = null;

async function setupDisplayMediaHandler() {
  const defaultSession = session.defaultSession;
  if (!defaultSession || typeof defaultSession.setDisplayMediaRequestHandler !== 'function') {
    console.warn('[MAIN] setDisplayMediaRequestHandler unavailable; getDisplayMedia may fail');
    return;
  }

  defaultSession.setDisplayMediaRequestHandler(async (request, callback) => {
    console.log('[MAIN] display media request received', {
      securityOrigin: request.securityOrigin,
      videoRequested: request.videoRequested,
      audioRequested: request.audioRequested,
      userGesture: request.userGesture
    });

    if (!request.videoRequested) {
      console.warn('[MAIN] display media request did not request video; returning empty response');
      callback({});
      return;
    }

    try {
      const sources = await desktopCapturer.getSources({ types: ['screen'] });
      console.log('[MAIN] desktopCapturer.getSources returned', sources.length, 'sources');

      if (!sources || sources.length === 0) {
        console.warn('[MAIN] no desktopCapturer screen sources available');
        callback({});
        return;
      }

      const source = sources[0];
      console.log('[MAIN] selected desktopCapturer source', { id: source.id, name: source.name });

      callback({
        video: source
      });

      console.log('[MAIN] display media callback executed');
    } catch (error) {
      console.error('[MAIN] display media handler error', error);
      callback({});
    }
  });
}

// NOTE: Native DXGI capture removed. Use renderer process getDisplayMedia for screen capture.

function buildHtmlPath(role: AppRole) {
  const htmlFile = role === 'host' ? 'host.html' : 'viewer.html';
  const source = path.resolve(__dirname, '..', '..', 'src', 'electron', 'views', htmlFile);
  return `file://${source}`;
}

function resolvePreloadPath() {
  const preloadPath = path.resolve(__dirname, 'preload.js');
  const preloadExists = fs.existsSync(preloadPath);
  console.log('[MAIN] preload path', preloadPath);
  console.log('[MAIN] preload exists', preloadExists);
  if (!preloadExists) {
    throw new Error(`Preload script missing: ${preloadPath}`);
  }
  return preloadPath;
}

function createWindow(role: AppRole) {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 860,
    webPreferences: {
      preload: resolvePreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: true
    }
  });
  console.log('[Main] BrowserWindow webPreferences:', {
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: false,
    preload: resolvePreloadPath(),
    webSecurity: true
  });

  mainWindow.loadURL(buildHtmlPath(role));
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function getRoleFromArgs(): AppRole {
  const arg = process.argv.find(item => item.startsWith('--role='));
  if (!arg) {
    return 'viewer';
  }
  const role = arg.replace('--role=', '') as AppRole;
  return role === 'host' ? 'host' : 'viewer';
}

app.on('ready', async () => {
  console.log('[App] Starting Desktop Viewer application...');

  // Run validation
  const validation = runAllValidations();
  if (!validation.success) {
    console.error('[App] Critical validation errors. Application may not function correctly.');
  }

  await setupDisplayMediaHandler();

  nativeTheme.themeSource = 'light';
  const role = getRoleFromArgs();
  createWindow(role);

  if (role === 'host') {
    const host = startHostProcess();
    host.on('signaling.message', message => {
      mainWindow?.webContents.send('signaling.message', message);
    });
    host.on('signaling.closed', () => {
      mainWindow?.webContents.send('signaling.closed');
    });
    host.on('signaling.error', error => {
      mainWindow?.webContents.send('signaling.error', error);
    });
  } else {
    const viewer = startViewerProcess();
    viewer.on('signaling.message', message => {
      mainWindow?.webContents.send('signaling.message', message);
    });
    viewer.on('signaling.closed', () => {
      mainWindow?.webContents.send('signaling.closed');
    });
    viewer.on('signaling.error', error => {
      mainWindow?.webContents.send('signaling.error', error);
    });
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers
ipcMain.handle('get-app-role', () => {
  return getRoleFromArgs();
});

ipcMain.handle('host:get-monitors', async () => {
  console.log('[MAIN] host:get-monitors returning empty list for renderer direct capture');
  return [];
});

ipcMain.handle('host:start-capture', async (_, deviceName?: string) => {
  // Native DXGI capture removed. Renderer will handle screen capture directly via getDisplayMedia.
  throw new Error('Native DXGI capture removed; start capture via getDisplayMedia in renderer');
});

ipcMain.handle('host:stop-capture', async () => {
  // No-op: native capture removed
  return;
});

ipcMain.on('host:on-frame', (_) => {
  // Native frame handler removed. Frames will be delivered via MediaStream tracks.
  return;
});

ipcMain.handle('diagnostics:get-webprefs', async () => {
  return {
    preload: resolvePreloadPath(),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: false,
    webSecurity: true
  };
});

const inputController = new InputController();

ipcMain.handle('host:set-control-approved', async (_, approved: boolean) => {
  inputController.setControlApproved(approved);
  console.log('[MAIN] host:set-control-approved', approved);
  return { success: true, approved };
});

ipcMain.handle('host:execute-input', async (_, eventData: any) => {
  console.log('[MAIN] host:execute-input received', eventData);
  try {
    const inputType = eventData?.type;
    console.log('[MAIN] IPC execute-input type', inputType, 'payload', eventData);
    switch (inputType) {
      case 'mouseMove':
        inputController.moveMouse(eventData.x, eventData.y, eventData.hostWidth, eventData.hostHeight);
        break;
      case 'mouseDown':
        inputController.moveMouse(eventData.x, eventData.y, eventData.hostWidth, eventData.hostHeight);
        inputController.mouseDown(eventData.button || 'left');
        break;
      case 'mouseUp':
        inputController.moveMouse(eventData.x, eventData.y, eventData.hostWidth, eventData.hostHeight);
        inputController.mouseUp(eventData.button || 'left');
        break;
      case 'click':
        inputController.moveMouse(eventData.x, eventData.y, eventData.hostWidth, eventData.hostHeight);
        inputController.mouseClick(eventData.button || 'left');
        break;
      case 'doubleClick':
        inputController.moveMouse(eventData.x, eventData.y, eventData.hostWidth, eventData.hostHeight);
        inputController.mouseDoubleClick(eventData.button || 'left');
        break;
      case 'wheelScroll':
        inputController.moveMouse(eventData.x, eventData.y, eventData.hostWidth, eventData.hostHeight);
        inputController.mouseWheel(eventData.deltaY || 0);
        break;
      case 'keyDown':
        inputController.keyDown(eventData.key);
        break;
      case 'keyUp':
        inputController.keyUp(eventData.key);
        break;
      case 'keyPress':
        inputController.keyTap(eventData.key);
        break;
      default:
        throw new Error(`Unsupported event type: ${inputType}`);
    }
    console.log('[MAIN] host:execute-input succeeded', { type: inputType });
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[MAIN] host:execute-input failed', message);
    return { success: false, error: message };
  }
});

ipcMain.handle('launch-host-session', async (_, credentials: SessionCredentials) => {
  return startHostProcess().createSession(credentials.password);
});

ipcMain.handle('create-ai-summary', async (_, payload) => {
  const { createAiAssistant } = await import('../main/ai/ollama');
  return createAiAssistant().sendRequest(payload);
});
