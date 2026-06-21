import { WebRtcSession } from '../shared/webrtc';
import type { SignalingMessage } from '../shared/types';

export class HostRtcController {
  private session = new WebRtcSession();

  constructor() {
    this.session.onIceCandidate = candidate => {
      this.sendSignaling({ type: 'ice-candidate', sessionId: this.sessionId, payload: candidate });
    };
  }

  sessionId = '';
  sendSignaling: (message: SignalingMessage) => void = () => {};

  async initLocalStream(stream: MediaStream) {
    this.session.addLocalStream(stream);
  }

  async createOffer() {
    const offer = await this.session.createOffer();
    this.sendSignaling({ type: 'offer', sessionId: this.sessionId, payload: offer });
  }

  async handleSignaling(message: SignalingMessage) {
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
