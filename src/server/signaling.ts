import WebSocket, { WebSocketServer } from 'ws';
import type { Server } from 'http';
import type { SignalingMessage } from './types';
import { validateSession, registerConnection, unregisterConnection, createNewSession, getSessionMetadata } from './sessionManager';
import { recordAudit, recordSystemEvent } from './audit';
import { logSignalingEvent } from './db';

interface PeerRecord {
  role: 'host' | 'viewer';
  ws: WebSocket;
}

const sessionPeers = new Map<string, { host?: PeerRecord; viewer?: PeerRecord }>();

function getPeerPair(sessionId: string) {
  let record = sessionPeers.get(sessionId);
  if (!record) {
    record = {};
    sessionPeers.set(sessionId, record);
  }
  return record;
}

function send(ws: WebSocket, message: SignalingMessage) {
  ws.send(JSON.stringify(message));
}

function broadcastToPartner(sessionId: string, originRole: 'host' | 'viewer', message: SignalingMessage) {
  const pair = sessionPeers.get(sessionId);
  if (!pair) {
    console.log('[SERVER] broadcast failed - no session pair', { sessionId, originRole, messageType: message.type });
    return;
  }
  const partner = originRole === 'host' ? pair.viewer : pair.host;
  if (!partner) {
    console.log('[SERVER] broadcast failed - no partner available', { sessionId, originRole, messageType: message.type });
    return;
  }
  if (partner.ws.readyState !== WebSocket.OPEN) {
    console.log('[SERVER] broadcast failed - partner socket not open', { sessionId, originRole, messageType: message.type, readyState: partner.ws.readyState });
    return;
  }
  console.log('[SERVER] broadcasting', { sessionId, originRole, to: partner.role, type: message.type });
  send(partner.ws, message);
}

async function handleMessage(peer: PeerRecord, raw: WebSocket.RawData) {
  try {
    const message = JSON.parse(raw.toString()) as SignalingMessage;
    if (!message.type) {
      return;
    }
    // Allow session.create to arrive without a sessionId
    if (message.type !== 'session.create' && !message.sessionId) {
      return;
    }

    void logSignalingEvent(message.sessionId, message.type, message.payload).catch(error => {
      recordSystemEvent(message.sessionId, 'system', 'signaling.db.error', String(error));
    });
    recordAudit(message.sessionId, peer.role, `signaling.${message.type}`, JSON.stringify(message.payload));

    switch (message.type) {
      case 'session.create': {
        console.log('[SERVER] Create-session received', { from: peer.role, payload: message.payload });
        const metadata = await createNewSession(message.payload.password);
        console.log('[SERVER] Session registered', { sessionId: metadata.sessionId });
        // Respond with sessionId and password per contract
        send(peer.ws, { type: 'session.created', sessionId: metadata.sessionId, payload: { sessionId: metadata.sessionId, password: metadata.password } });
        console.log('[SERVER] Session ID returned', { sessionId: metadata.sessionId });
        break;
      }
      case 'session.join': {
        const { sessionId, password } = message.payload;
        const valid = await validateSession(sessionId, password);
        if (!valid) {
          console.log('[SERVER] viewer join failed (invalid credentials)', { role: peer.role, sessionId });
          send(peer.ws, { type: 'session.auth.failed', sessionId, payload: { reason: 'Invalid session or password' } });
          return;
        }

        const metadata = getSessionMetadata(sessionId);
        if (!metadata) {
          console.log('[SERVER] viewer join failed (session not found)', { role: peer.role, sessionId });
          send(peer.ws, { type: 'session.notfound', sessionId, payload: {} });
          return;
        }

        registerConnection(sessionId, peer.role);
        const pair = getPeerPair(sessionId);
        if (peer.role === 'host') {
          pair.host = peer;
        } else {
          pair.viewer = peer;
        }

        console.log('[SERVER] viewer joined', { role: peer.role, sessionId });
        send(peer.ws, { type: 'session.auth.success', sessionId, payload: { role: peer.role } });

        if (pair.host && pair.viewer) {
          console.log('[SERVER] both peers connected for session', { sessionId });
          send(pair.host.ws, { type: 'peer.connected', sessionId, payload: { role: 'viewer' } });
          send(pair.viewer.ws, { type: 'peer.connected', sessionId, payload: { role: 'host' } });
        } else {
          broadcastToPartner(sessionId, peer.role, { type: 'peer.connected', sessionId, payload: { role: peer.role } });
        }
        break;
      }
      case 'offer':
      case 'answer':
      case 'ice-candidate':
      case 'control.request':
      case 'control.response':
      case 'control.status':
      case 'control.release':
      case 'control.cancel':
      case 'control.grant':
      case 'clipboard.update':
      case 'file.metadata':
      case 'file.chunk':
      case 'chat.message':
      case 'ai.request':
      case 'ai.response':
      case 'consent.request':
      case 'consent.response': {
        if (message.type === 'offer') {
          console.log('[SERVER] forwarding offer', { sessionId: message.sessionId, from: peer.role });
        }
        broadcastToPartner(message.sessionId, peer.role, message);
        break;
      }
      default: {
        recordSystemEvent(message.sessionId, 'system', 'signaling.unknown', `Unknown signaling type: ${message.type}`);
      }
    }
  } catch (error) {
    recordSystemEvent(null, 'system', 'signaling.error', (error as Error).message);
  }
}

function attachPeer(ws: WebSocket, role: 'host' | 'viewer'): PeerRecord {
  return { ws, role };
}

export function startSignalingServer(server: Server) {
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws, request) => {
    const url = new URL(request.url || '', `https://${request.headers.host}`);
    const role = (url.searchParams.get('role') as 'host' | 'viewer') || 'viewer';
    const peer = attachPeer(ws, role);

    console.log('[SERVER] Client connected', { role, url: request.url });
    recordAudit(null, 'system', 'connection.open', `WebSocket connected as ${role}`);

    ws.on('message', raw => handleMessage(peer, raw));

    ws.on('close', () => {
      recordAudit(null, 'system', 'connection.close', `WebSocket closed for ${role}`);
      // cleanup session references
      for (const [sessionId, pair] of sessionPeers.entries()) {
        if (pair.host?.ws === ws) {
          unregisterConnection(sessionId, 'host');
          delete pair.host;
        }
        if (pair.viewer?.ws === ws) {
          unregisterConnection(sessionId, 'viewer');
          delete pair.viewer;
        }
        if (!pair.host && !pair.viewer) {
          sessionPeers.delete(sessionId);
        }
      }
    });
  });

  return wss;
}
