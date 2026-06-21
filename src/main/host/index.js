"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HostProcess = void 0;
exports.startHostProcess = startHostProcess;
const electron_1 = require("electron");
const events_1 = require("events");
const ws_1 = __importDefault(require("ws"));
const constants_1 = require("../shared/constants");
class HostProcess extends events_1.EventEmitter {
    constructor() {
        super();
        this.signalingSocket = null;
        this.sessionId = null;
        this.password = null;
        this.pendingCreateSession = null;
        this.setupIpc();
    }
    async createSession(password) {
        console.log('[HOST] Request received');
        this.password = password;
        console.log('[HostProcess] createSession requested');
        console.log('[HOST] Creating session');
        await this.ensureConnection();
        return new Promise((resolve, reject) => {
            const SESSION_CREATION_TIMEOUT = 10000;
            const timeout = setTimeout(() => {
                const err = new Error('Session creation timed out after 10 seconds');
                console.error('[HostProcess] Session creation timeout');
                if (this.pendingCreateSession) {
                    this.pendingCreateSession = null;
                }
                reject(err);
            }, SESSION_CREATION_TIMEOUT);

            this.pendingCreateSession = { resolve, reject, timeout };
            try {
                this.sendSignaling({ type: 'session.create', sessionId: '', payload: { password } });
                console.log('[HOST] Create-session sent');
            }
            catch (err) {
                clearTimeout(timeout);
                this.pendingCreateSession = null;
                reject(err);
            }
        });
    }
    setupIpc() {
        electron_1.ipcMain.handle('host:create-session', async (_, password) => {
            return this.createSession(password);
        });
        electron_1.ipcMain.handle('host:connect-signaling', async () => {
            await this.ensureConnection();
            return { success: true };
        });
        electron_1.ipcMain.handle('host:send-signaling', async (_, message) => {
            this.sendSignaling(message);
            return { success: true };
        });
    }
    async ensureConnection() {
        if (this.signalingSocket && this.signalingSocket.readyState === ws_1.default.OPEN) {
            return;
        }
        await new Promise((resolve, reject) => {
            const wsUrl = `${constants_1.SIGNALING_SERVER_URL}/?role=host`;
            console.log('[HostProcess] connecting to', wsUrl);
            const ws = new ws_1.default(wsUrl);
            this.signalingSocket = ws;
            const connTimeout = setTimeout(() => {
                const err = new Error('Signaling connection timed out after 5 seconds');
                console.error('[HostProcess]', err.message);
                try { ws.close(); } catch (_) { }
                this.emit('signaling.error', err);
                reject(err);
            }, 5000);

            ws.addEventListener('open', () => {
                clearTimeout(connTimeout);
                console.log('[HostProcess] WebSocket connected');
                console.log('[HOST] WebSocket connected');
                resolve();
            });

            ws.addEventListener('message', event => this.handleSignalingMessage(event.data));

            ws.addEventListener('close', () => {
                clearTimeout(connTimeout);
                console.log('[HostProcess] WebSocket closed');
                this.emit('signaling.closed');
                if (this.pendingCreateSession) {
                    this.pendingCreateSession.reject(new Error('Signaling connection closed while creating session'));
                    clearTimeout(this.pendingCreateSession.timeout);
                    this.pendingCreateSession = null;
                }
            });

            ws.addEventListener('error', error => {
                clearTimeout(connTimeout);
                console.error('[HostProcess] WebSocket error', error);
                this.emit('signaling.error', error);
                if (this.pendingCreateSession) {
                    this.pendingCreateSession.reject(new Error(String(error)));
                    clearTimeout(this.pendingCreateSession.timeout);
                    this.pendingCreateSession = null;
                }
                reject(error);
            });
        });
    }
    sendSignaling(message) {
        if (!this.signalingSocket || this.signalingSocket.readyState !== ws_1.default.OPEN) {
            throw new Error('Signaling socket is not open');
        }
        this.signalingSocket.send(JSON.stringify(message));
    }
    handleSignalingMessage(raw) {
        const message = JSON.parse(raw.toString());
        console.log('[HostProcess] received message', message.type, message.sessionId);
            if (message.type === 'session.created') {
            this.sessionId = message.sessionId;
            const returnedPassword = (message.payload && message.payload.password) ? message.payload.password : this.password || '';
            console.log('[HostProcess] Session created, sending join and resolving pending promise', this.sessionId);
            console.log('[HOST] Session created', { sessionId: this.sessionId });
            console.log('[HOST] Response received');
            try {
                this.sendSignaling({ type: 'session.join', sessionId: this.sessionId, payload: { sessionId: this.sessionId, password: this.password } });
            }
            catch (err) {
                console.error('[HostProcess] failed to send session.join', err);
            }

            if (this.pendingCreateSession) {
                clearTimeout(this.pendingCreateSession.timeout);
                this.pendingCreateSession.resolve({ sessionId: this.sessionId, password: returnedPassword });
                this.pendingCreateSession = null;
            }
        }
        this.emit('signaling.message', message);
    }
}
exports.HostProcess = HostProcess;
let hostProcess = null;
function startHostProcess() {
    if (!hostProcess) {
        hostProcess = new HostProcess();
    }
    return hostProcess;
}
//# sourceMappingURL=index.js.map