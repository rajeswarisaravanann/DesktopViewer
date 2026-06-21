"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ViewerRtcController = void 0;
const webrtc_1 = require("../shared/webrtc");
class ViewerRtcController {
    constructor() {
        this.session = new webrtc_1.WebRtcSession();
        this.sessionId = '';
        this.sendSignaling = () => { };
        this.session.onIceCandidate = candidate => {
            this.sendSignaling({ type: 'ice-candidate', sessionId: this.sessionId, payload: candidate });
        };
        this.session.bindRemoteStream();
    }
    async handleSignaling(message) {
        switch (message.type) {
            case 'offer': {
                await this.session.setRemoteDescription(message.payload);
                const answer = await this.session.createAnswer();
                this.sendSignaling({ type: 'answer', sessionId: this.sessionId, payload: answer });
                break;
            }
            case 'ice-candidate':
                await this.session.addIceCandidate(message.payload);
                break;
            default:
                break;
        }
    }
}
exports.ViewerRtcController = ViewerRtcController;
//# sourceMappingURL=rtc.js.map