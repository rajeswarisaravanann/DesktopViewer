"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HostRtcController = void 0;
const webrtc_1 = require("../shared/webrtc");
class HostRtcController {
    constructor() {
        this.session = new webrtc_1.WebRtcSession();
        this.sessionId = '';
        this.sendSignaling = () => { };
        this.session.onIceCandidate = candidate => {
            this.sendSignaling({ type: 'ice-candidate', sessionId: this.sessionId, payload: candidate });
        };
        this.session.bindRemoteStream();
    }
    async initLocalStream(stream) {
        this.session.addLocalStream(stream);
    }
    async createOffer() {
        const offer = await this.session.createOffer();
        this.sendSignaling({ type: 'offer', sessionId: this.sessionId, payload: offer });
    }
    async handleSignaling(message) {
        switch (message.type) {
            case 'answer':
                await this.session.setRemoteDescription(message.payload);
                break;
            case 'ice-candidate':
                await this.session.addIceCandidate(message.payload);
                break;
            case 'control.request':
                // prompt user consent
                break;
            default:
                break;
        }
    }
}
exports.HostRtcController = HostRtcController;
//# sourceMappingURL=rtc.js.map