"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
console.log('[PRELOAD] Electron version:', process.versions.electron);
class WebRtcSession {
    constructor() {
        this.dataChannel = null;
        this.peerConnection = new RTCPeerConnection({
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ]
        });
        this.peerConnection.onicecandidate = event => {
            if (event.candidate) {
                this.onIceCandidate?.(event.candidate.toJSON());
            }
        };
        this.peerConnection.ondatachannel = event => {
            this.dataChannel = event.channel;
            this.setupDataChannel();
        };
        this.peerConnection.ontrack = event => {
            const [stream] = event.streams;
            if (stream) {
                this.onRemoteStream?.(stream);
            }
        };
    }
    setupDataChannel() {
        if (!this.dataChannel)
            return;
        this.dataChannel.onmessage = event => {
            try {
                const parsed = JSON.parse(event.data);
                this.onDataMessage?.(parsed);
            }
            catch {
                this.onDataMessage?.(event.data);
            }
        };
    }
    async createOffer() {
        if (!this.dataChannel) {
            this.dataChannel = this.peerConnection.createDataChannel('desktop-viewer');
            this.setupDataChannel();
        }
        const offer = await this.peerConnection.createOffer({ offerToReceiveVideo: true });
        await this.peerConnection.setLocalDescription(offer);
        return offer;
    }
    async createAnswer() {
        const answer = await this.peerConnection.createAnswer();
        await this.peerConnection.setLocalDescription(answer);
        return answer;
    }
    async setRemoteDescription(description) {
        await this.peerConnection.setRemoteDescription(new RTCSessionDescription(description));
    }
    async addIceCandidate(candidate) {
        await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    }
    addLocalStream(stream) {
        stream.getTracks().forEach(track => {
            this.peerConnection.addTrack(track, stream);
        });
    }
    async setPreferredVideoCodec(codecMime = 'video/H264') {
        if (typeof RTCRtpSender === 'undefined' || typeof RTCRtpSender.getCapabilities !== 'function') {
            return;
        }
        const capabilities = RTCRtpSender.getCapabilities('video');
        const preferredCodecs = capabilities.codecs.filter(codec => codec.mimeType.toLowerCase() === codecMime.toLowerCase());
        if (preferredCodecs.length === 0) {
            return;
        }
        this.peerConnection.getTransceivers().forEach(transceiver => {
            if (transceiver.sender.track?.kind === 'video') {
                transceiver.setCodecPreferences(preferredCodecs);
            }
        });
    }
    async setAdaptiveBitrate(targetKbps = 1800) {
        this.peerConnection.getSenders().forEach(sender => {
            if (sender.track?.kind !== 'video') {
                return;
            }
            const parameters = sender.getParameters();
            if (!parameters.encodings || parameters.encodings.length === 0) {
                parameters.encodings = [{ maxBitrate: targetKbps * 1000, maxFramerate: 30 }];
            }
            else {
                parameters.encodings = parameters.encodings.map(encoding => ({
                    ...encoding,
                    maxBitrate: targetKbps * 1000,
                    maxFramerate: 30
                }));
            }
            sender.setParameters(parameters).catch(() => {
                // best-effort adaptive bitrate configuration
            });
        });
    }
    sendData(message) {
        if (this.dataChannel && this.dataChannel.readyState === 'open') {
            this.dataChannel.send(JSON.stringify(message));
        }
    }
}
const desktopViewerAPI = {
    invoke: (channel, args) => electron_1.ipcRenderer.invoke(channel, args),
    on: (channel, listener) => {
        const handler = (_, data) => listener(data);
        electron_1.ipcRenderer.on(channel, handler);
        return () => electron_1.ipcRenderer.removeListener(channel, handler);
    },
    off: (channel, listener) => {
        electron_1.ipcRenderer.off(channel, listener);
    },
    getMonitors: async () => {
        console.log('[PRELOAD] getMonitors called - returning empty list (monitor enumeration disabled)');
        return [];
    },
    stopCapture: async () => {
        return electron_1.ipcRenderer.invoke('host:stop-capture');
    },
    onFrame: (callback) => {
        electron_1.ipcRenderer.on('host:frame', (_, data) => callback(data));
    },
    createWebRtcSession: () => new WebRtcSession(),
    WebRtcSession
};

console.log('[HOST] exposing desktopViewer API with methods:', Object.keys(desktopViewerAPI));
electron_1.contextBridge.exposeInMainWorld('desktopViewer', desktopViewerAPI);
electron_1.contextBridge.exposeInMainWorld('WebRtcSession', WebRtcSession);
//# sourceMappingURL=preload.js.map