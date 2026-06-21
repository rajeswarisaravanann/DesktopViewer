"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NativeHostAgent = void 0;
const events_1 = require("events");
class NativeHostAgent extends events_1.EventEmitter {
    async startCapture(displayId) {
        this.emit('capture.started', { displayId });
    }
    async stopCapture() {
        this.emit('capture.stopped');
    }
    async requestConsent() {
        this.emit('consent.requested');
        return true;
    }
}
exports.NativeHostAgent = NativeHostAgent;
//# sourceMappingURL=native.js.map