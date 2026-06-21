import { logAudit } from './db';
import type { AuditEvent } from '../main/shared/types';

export function recordAudit(
  sessionIdOrEvent: string | null | AuditEvent | undefined,
  actor?: string,
  eventType?: string,
  details?: string
): void {
  // Guard against `null` which has typeof 'object'
  if (sessionIdOrEvent && typeof sessionIdOrEvent === 'object') {
    const event = sessionIdOrEvent as AuditEvent;
    const sid = event.sessionId ?? null;
    const act = event.actor ?? 'system';
    const et = event.eventType ?? 'unknown';
    const det = event.details ?? undefined;
    void logAudit(sid, act, et, det).catch(err => {
      console.error('[Audit] recordAudit failed:', err);
    });
    return;
  }

  // sessionIdOrEvent is string | null | undefined
  const sessionId = (sessionIdOrEvent as string) ?? null;
  const act = actor ?? 'system';
  const et = eventType ?? 'unknown';
  const det = details ?? undefined;
  void logAudit(sessionId, act, et, det).catch(err => {
    console.error('[Audit] recordAudit failed:', err);
  });
}

export function recordSystemEvent(
  sessionId: string | null,
  actor: 'host' | 'viewer' | 'system',
  eventType: string,
  details?: string
): void {
  // Always pass an AuditEvent-like object so recordAudit treats it as an event
  const ev: AuditEvent = {
    sessionId: sessionId ?? null,
    actor: actor ?? 'system',
    eventType: eventType ?? 'system',
    details: details
  };
  recordAudit(ev);
}
