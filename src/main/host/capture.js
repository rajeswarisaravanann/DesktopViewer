"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScreenCapture = void 0;
exports.listDisplays = listDisplays;
const events_1 = require("events");
class ScreenCapture extends events_1.EventEmitter {
    constructor() {
        super(...arguments);
        this.captureInterval = null;
    }
    start() {
        if (this.captureInterval) {
            return;
        }
        this.captureInterval = setInterval(() => {
            const sample = { timestamp: Date.now(), source: 'screen' };
            this.emit('frame', sample);
        }, 1000 / 15);
    }
    stop() {
        if (this.captureInterval) {
            clearInterval(this.captureInterval);
            this.captureInterval = null;
        }
    }
}
exports.ScreenCapture = ScreenCapture;
function listDisplays() {
    return [
        { id: 'display-1', name: 'Primary Display', width: 1920, height: 1080 },
        { id: 'display-2', name: 'Secondary Display', width: 1280, height: 720 }
    ];
}
//# sourceMappingURL=capture.js.map