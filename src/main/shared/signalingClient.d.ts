import { EventEmitter } from 'events';
import type { SignalingMessage, SessionCredentials } from './types';
export declare class SignalingClient extends EventEmitter {
    private socket;
    private role;
    constructor(role: 'host' | 'viewer');
    connect(credentials: SessionCredentials): void;
    send(message: SignalingMessage): void;
    private handleMessage;
}
//# sourceMappingURL=signalingClient.d.ts.map