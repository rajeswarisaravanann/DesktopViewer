export declare class WebRtcSession {
    private peerConnection;
    private dataChannel;
    constructor();
    onIceCandidate?: (candidate: RTCIceCandidateInit) => void;
    onRemoteStream?: (stream: MediaStream) => void;
    onDataMessage?: (data: any) => void;
    private setupDataChannel;
    createOffer(): Promise<RTCSessionDescriptionInit>;
    createAnswer(): Promise<RTCSessionDescriptionInit>;
    setRemoteDescription(description: RTCSessionDescriptionInit): Promise<void>;
    addIceCandidate(candidate: RTCIceCandidateInit): Promise<void>;
    addLocalStream(stream: MediaStream): void;
    setPreferredVideoCodec(codecMime?: string): Promise<void>;
    setAdaptiveBitrate(targetKbps?: number): Promise<void>;
    sendData(message: any): void;
}
//# sourceMappingURL=webrtc.d.ts.map