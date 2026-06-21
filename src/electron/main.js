"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const index_1 = require("../main/host/index");
const index_2 = require("../main/viewer/index");
let mainWindow = null;
function buildHtmlPath(role) {
    const htmlFile = role === 'host' ? 'host.html' : 'viewer.html';
    const source = path_1.default.resolve(process.cwd(), 'src', 'electron', 'views', htmlFile);
    return `file://${source}`;
}
function resolvePreloadPath() {
    const preloadPath = path_1.default.resolve(__dirname, 'preload.js');
    const preloadExists = fs_1.default.existsSync(preloadPath);
    console.log('[MAIN] preload path', preloadPath);
    console.log('[MAIN] preload exists', preloadExists);
    if (!preloadExists) {
        throw new Error(`Preload script missing: ${preloadPath}`);
    }
    return preloadPath;
}
function createWindow(role) {
    const preloadPath = resolvePreloadPath();
    mainWindow = new electron_1.BrowserWindow({
        width: 1180,
        height: 860,
        webPreferences: {
            preload: preloadPath,
            contextIsolation: true,
            enableRemoteModule: false,
            nodeIntegration: false,
            sandbox: false
        }
    });
    mainWindow.loadURL(buildHtmlPath(role));
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}
function getRoleFromArgs() {
    const arg = process.argv.find(item => item.startsWith('--role='));
    if (!arg) {
        return 'viewer';
    }
    const role = arg.replace('--role=', '');
    return role === 'host' ? 'host' : 'viewer';
}
electron_1.app.on('ready', () => {
    electron_1.nativeTheme.themeSource = 'light';
    const role = getRoleFromArgs();
    createWindow(role);
    if (role === 'host') {
        const host = (0, index_1.startHostProcess)();
        host.on('signaling.message', message => {
            mainWindow?.webContents.send('signaling.message', message);
        });
        host.on('signaling.closed', () => {
            mainWindow?.webContents.send('signaling.closed');
        });
        host.on('signaling.error', error => {
            mainWindow?.webContents.send('signaling.error', error);
        });
    }
    else {
        const viewer = (0, index_2.startViewerProcess)();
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
electron_1.app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        electron_1.app.quit();
    }
});
electron_1.ipcMain.handle('get-app-role', () => {
    return getRoleFromArgs();
});
electron_1.ipcMain.handle('launch-host-session', async (_, credentials) => {
    return (0, index_1.startHostProcess)().createSession(credentials.password);
});
electron_1.ipcMain.handle('create-ai-summary', async (_, payload) => {
    const { createAiAssistant } = await Promise.resolve().then(() => __importStar(require('../main/ai/ollama')));
    return createAiAssistant().sendRequest(payload);
});
//# sourceMappingURL=main.js.map