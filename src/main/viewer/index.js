"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ViewerProcess = void 0;
exports.startViewerProcess = startViewerProcess;
const electron_1 = require("electron");
const events_1 = require("events");
const ws_1 = __importDefault(require("ws"));
const constants_1 = require("../shared/constants");
class ViewerProcess extends events_1.EventEmitter {
    constructor() {
        super();
        this.signalingSocket = null;
        this.sessionId = null;
        this.setupIpc();
    }
    setupIpc() {
        electron_1.ipcMain.handle('viewer:connect-session', async (_, credentials) => {
            return this.connectSignaling(credentials);
        });
        electron_1.ipcMain.handle('viewer:send-signaling', async (_, message) => {
            this.sendSignaling(message);
            return { success: true };
        });
    }
    async connectSignaling(credentials) {
        if (this.signalingSocket && this.signalingSocket.readyState === ws_1.default.OPEN) {
            this.sessionId = credentials.sessionId;
            return { success: true };
        }
        await new Promise((resolve, reject) => {
            const wsUrl = `${constants_1.SIGNALING_SERVER_URL}/?role=viewer`;
            const ws = new ws_1.default(wsUrl);
            this.signalingSocket = ws;
            this.sessionId = credentials.sessionId;
            ws.addEventListener('open', () => {
                const message = { type: 'session.join', sessionId: credentials.sessionId, payload: { sessionId: credentials.sessionId, password: credentials.password } };
                ws.send(JSON.stringify(message));
                resolve();
            });
            ws.addEventListener('message', event => this.handleSignalingMessage(event.data));
            ws.addEventListener('close', () => this.emit('signaling.closed'));
            ws.addEventListener('error', error => {
                this.emit('signaling.error', error);
                reject(error);
            });
        });
        return { success: true };
    }
    sendSignaling(message) {
        if (!this.signalingSocket || this.signalingSocket.readyState !== ws_1.default.OPEN) {
            throw new Error('Signaling socket is not open');
        }
        this.signalingSocket.send(JSON.stringify(message));
    }
    handleSignalingMessage(raw) {
        const message = JSON.parse(raw.toString());
        this.emit('signaling.message', message);
    }
}
exports.ViewerProcess = ViewerProcess;
let viewerProcess = null;
function startViewerProcess() {
    if (!viewerProcess) {
        viewerProcess = new ViewerProcess();
    }
    return viewerProcess;
}
//# sourceMappingURL=index.js.map