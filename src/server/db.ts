import fs from 'fs';
import path from 'path';
import initSqlJs, { Database } from 'sql.js';

const dbPath = process.env.DB_PATH || path.resolve(process.cwd(), 'db', 'audit.db');
const schemaPath = path.resolve(process.cwd(), 'db', 'schema.sql');

if (!fs.existsSync(path.dirname(dbPath))) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
}

let db: Database | null = null;

async function initializeDatabase(): Promise<void> {
  const SQL = await initSqlJs();
  
  // Load existing database or create new one
  let data: Buffer | undefined;
  if (fs.existsSync(dbPath)) {
    data = fs.readFileSync(dbPath);
  }
  
  db = new SQL.Database(data);
  
  // Apply schema if needed
  const schema = fs.readFileSync(schemaPath, 'utf8');
  try {
    db.run(schema);
  } catch (err) {
    console.error('[DB] Failed to apply schema:', err);
    throw err;
  }
  
  // Save to disk
  saveDatabaseToDisk();
}

function saveDatabaseToDisk(): void {
  if (!db) throw new Error('Database not initialized');
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);
}

function runAsync(sql: string, params: any[] = []): Promise<void> {
  return Promise.resolve().then(() => {
    if (!db) throw new Error('Database not initialized');
    db.run(sql, params);
    saveDatabaseToDisk();
  });
}

function getAsync<T>(sql: string, params: any[] = []): Promise<T | undefined> {
  return Promise.resolve().then(() => {
    if (!db) throw new Error('Database not initialized');
    const stmt = db.prepare(sql);
    stmt.bind(params);
    if (stmt.step()) {
      const row = stmt.getAsObject() as T;
      stmt.free();
      return row;
    }
    stmt.free();
    return undefined;
  });
}

export interface SessionRecord {
  session_id: string;
  role: string;
  password: string;
  created_at: string;
  expires_at?: string;
}

export async function createSession(sessionId: string, role: string, password: string): Promise<void> {
  await runAsync(
    'INSERT OR REPLACE INTO sessions (session_id, role, password, created_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)',
    [sessionId, role, password]
  );
}

export async function findSession(sessionId: string): Promise<SessionRecord | undefined> {
  return await getAsync<SessionRecord>('SELECT * FROM sessions WHERE session_id = ?', [sessionId]);
}

export async function logAudit(sessionId: string | null, actor: string, eventType: string, details?: string): Promise<void> {
  await runAsync(
    'INSERT INTO audit_logs (session_id, actor, event_type, details) VALUES (?, ?, ?, ?)',
    [sessionId, actor, eventType, details || null]
  );
}

export async function logSignalingEvent(sessionId: string, eventName: string, payload: any): Promise<void> {
  await runAsync(
    'INSERT INTO signaling_events (session_id, event_name, payload) VALUES (?, ?, ?)',
    [sessionId, eventName, JSON.stringify(payload)]
  );
}

export { initializeDatabase };
