"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.send = send;
exports.receive = receive;
const electron_1 = require("electron");
async function send(channel, data) {
    return electron_1.ipcRenderer.invoke(channel, data);
}
function receive(channel, listener) {
    electron_1.ipcRenderer.on(channel, (_, payload) => listener(payload));
}
//# sourceMappingURL=ipc.js.map