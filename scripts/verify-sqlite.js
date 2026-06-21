const fs = require('fs');
const path = require('path');

const dbPath = process.env.DB_PATH || path.resolve(process.cwd(), 'db', 'audit.db');
const schemaPath = path.resolve(process.cwd(), 'db', 'schema.sql');

if (!fs.existsSync(schemaPath)) {
  console.error(`[Verify] ✗ Schema file not found at ${schemaPath}`);
  process.exit(1);
}

(async () => {
  try {
    const initSqlJs = require('sql.js');
    const init = await initSqlJs();

    // Load existing DB file if present
    const data = fs.existsSync(dbPath) ? fs.readFileSync(dbPath) : undefined;
    const db = new init.Database(data);

    // Apply schema
    db.run(fs.readFileSync(schemaPath, 'utf8'));

    // Persist to disk
    const exported = Buffer.from(db.export());
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    fs.writeFileSync(dbPath, exported);

    console.log('[Verify] ✓ sql.js test database opened and schema applied');
    process.exit(0);
  } catch (error) {
    console.error('[Verify] ✗ sql.js verification failed:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
})();
