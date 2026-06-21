import { v4 as uuidv4 } from 'uuid';
import { createSession, findSession, logAudit } from './db';

export interface SessionMetadata {
  sessionId: string;
  password: string;
  hostConnected: boolean;
  viewerConnected: boolean;
}

const activeSessions = new Map<string, SessionMetadata>();

export async function createNewSession(password: string) {
  const sessionId = uuidv4().split('-')[0];
  await createSession(sessionId, 'host', password);

  const metadata: SessionMetadata = {
    sessionId,
    password,
    hostConnected: false,
    viewerConnected: false
  };

  activeSessions.set(sessionId, metadata);
  void logAudit(sessionId, 'system', 'session.created', `Session created with password ${password}`);
  return metadata;
}

export function getSessionMetadata(sessionId: string) {
  return activeSessions.get(sessionId);
}

export async function validateSession(sessionId: string, password: string) {
  const session = await findSession(sessionId);
  if (!session) {
    return false;
  }
  return session.password === password;
}

export function registerConnection(sessionId: string, role: 'host' | 'viewer') {
  const metadata = activeSessions.get(sessionId);
  if (metadata) {
    if (role === 'host') {
      metadata.hostConnected = true;
    } else {
      metadata.viewerConnected = true;
    }
  }
}

export function unregisterConnection(sessionId: string, role: 'host' | 'viewer') {
  const metadata = activeSessions.get(sessionId);
  if (metadata) {
    if (role === 'host') {
      metadata.hostConnected = false;
    } else {
      metadata.viewerConnected = false;
    }
    if (!metadata.hostConnected && !metadata.viewerConnected) {
      activeSessions.delete(sessionId);
      logAudit(sessionId, 'system', 'session.expired', 'Session metadata removed after all peers disconnected');
    }
  }
}
