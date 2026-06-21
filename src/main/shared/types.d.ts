export type AppRole = 'host' | 'viewer';
export interface SessionCredentials {
    sessionId: string;
    password: string;
}
export interface SignalingMessage {
    type: string;
    sessionId: string;
    payload: any;
}
export interface AuditEvent {
    sessionId?: string | null;
    actor: 'host' | 'viewer' | 'system';
    eventType: string;
    details?: string;
}
export interface ControlRequest {
    sessionId: string;
    allowControl: boolean;
}
export interface ClipboardPayload {
    text: string;
}
export interface FileTransferMetadata {
    fileName: string;
    size: number;
    transferId: string;
}
export type AiRequestType = 'screenshot-analysis' | 'troubleshoot' | 'action-recommendation';
export interface AiRequest {
    type: AiRequestType;
    prompt: string;
    screenshotBase64?: string;
}
export interface AiResponse {
    summary: string;
    recommendations: string[];
    requiresApproval: boolean;
}
//# sourceMappingURL=types.d.ts.map