import { WebRtcSession } from '../shared/webrtc';
import type { SignalingMessage } from '../shared/types';

export class ViewerRtcController {
  private session = new WebRtcSession();

  constructor() {
    this.session.onIceCandidate = candidate => {
      this.sendSignaling({ type: 'ice-candidate', sessionId: this.sessionId, payload: candidate });
    };
  }

  sessionId = '';
  sendSignaling: (message: SignalingMessage) => void = () => {};

  async handleSignaling(message: SignalingMessage) {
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
