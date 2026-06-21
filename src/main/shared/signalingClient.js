"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SignalingClient = void 0;
const events_1 = require("events");
const ws_1 = __importDefault(require("ws"));
const constants_1 = require("./constants");
class SignalingClient extends events_1.EventEmitter {
    constructor(role) {
        super();
        this.socket = null;
        this.role = role;
    }
    connect(credentials) {
        const url = `${constants_1.SIGNALING_SERVER_URL}/?role=${this.role}`;
        this.socket = new ws_1.default(url);
        this.socket.on('open', () => {
            this.send({ type: 'session.join', sessionId: credentials.sessionId, payload: credentials });
            this.emit('connected');
        });
        this.socket.on('message', raw => this.handleMessage(raw));
        this.socket.on('close', () => this.emit('closed'));
        this.socket.on('error', error => this.emit('error', error));
    }
    send(message) {
        if (!this.socket || this.socket.readyState !== ws_1.default.OPEN) {
            return;
        }
        this.socket.send(JSON.stringify(message));
    }
    handleMessage(raw) {
        const message = JSON.parse(raw.toString());
        this.emit('message', message);
    }
}
exports.SignalingClient = SignalingClient;
//# sourceMappingURL=signalingClient.js.map