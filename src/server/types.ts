export interface SignalingMessage {
  type: string;
  sessionId: string;
  payload: any;
}

export interface SessionAuth {
  sessionId: string;
  password: string;
}

export interface PeerConnectionRecord {
  role: 'host' | 'viewer';
  ws: import('ws').WebSocket;
}
