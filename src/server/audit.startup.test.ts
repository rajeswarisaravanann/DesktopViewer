import { initializeDatabase, logAudit } from './db';
import { recordSystemEvent, recordAudit } from './audit';

async function runTests() {
  console.log('[Test] Initializing database for audit tests...');
  await initializeDatabase();

  console.log('[Test] Recording server start event...');
  recordSystemEvent(null, 'system', 'server.start', 'startup test');

  console.log('[Test] Recording server stop event...');
  recordSystemEvent(null, 'system', 'server.stop', 'shutdown test');

  console.log('[Test] Recording session creation event...');
  // Use direct audit object
  recordAudit({ sessionId: 'test-session-1', actor: 'host', eventType: 'session.create', details: 'created by test' });

  console.log('[Test] Recording session join event...');
  recordAudit({ sessionId: 'test-session-1', actor: 'viewer', eventType: 'session.join', details: 'joined by test' });

  // Wait a short time to allow async writes to complete
  await new Promise(resolve => setTimeout(resolve, 250));

  console.log('[Test] Audit startup tests completed successfully');
}

runTests().catch(err => {
  console.error('[Test] Audit startup tests failed:', err);
  process.exit(1);
});
