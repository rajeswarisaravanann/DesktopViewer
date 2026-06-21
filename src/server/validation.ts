import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';

export interface ServerValidationResult {
  success: boolean;
  errors: string[];
  warnings: string[];
  details: {
    nodeVersion: string;
    sqliteStatus: string;
    dbPath: string;
    dbExists: boolean;
    schemaExists: boolean;
  };
}

/**
 * Validate server environment on startup
 */
export function validateServerEnvironment(): ServerValidationResult {
  const result: ServerValidationResult = {
    success: true,
    errors: [],
    warnings: [],
    details: {
      nodeVersion: process.version,
      sqliteStatus: '',
      dbPath: '',
      dbExists: false,
      schemaExists: false
    }
  };

  // Validate Node.js version
  const major = parseInt(process.version.slice(1).split('.')[0], 10);
  if (major < 20) {
    result.errors.push(`Node.js 20+ required, found ${process.version}`);
    result.success = false;
  }

  const dbPath = process.env.DB_PATH || path.resolve(process.cwd(), 'db', 'audit.db');
  const schemaPath = path.resolve(process.cwd(), 'db', 'schema.sql');
  result.details.dbPath = dbPath;

  // Validate SQLite by opening a test database and applying schema.
  // This uses the verification script (now sql.js) and ensures startup works without native compilation.
  try {
    execSync(`node "${path.resolve(process.cwd(), 'scripts', 'verify-sqlite.js')}"`, { stdio: 'inherit' });
    result.details.sqliteStatus = 'sql.js available';
  } catch (error) {
    result.errors.push(
      `SQLite verification failed: ${error instanceof Error ? error.message : String(error)}`
    );
    result.details.sqliteStatus = 'failed';
    result.success = false;
  }

  result.details.dbExists = fs.existsSync(dbPath);

  // Validate schema
  result.details.schemaExists = fs.existsSync(schemaPath);
  result.details.schemaExists = fs.existsSync(schemaPath);

  if (!result.details.schemaExists) {
    result.errors.push(`Database schema not found at: ${schemaPath}`);
    result.success = false;
  }

  if (!result.details.dbExists) {
    result.warnings.push(`Database will be created at: ${dbPath}`);
  }

  return result;
}

/**
 * Log validation results
 */
export function logValidationResults(result: ServerValidationResult): void {
  console.log('[Server Validation] Environment Check:');
  console.log(`  Node.js: ${result.details.nodeVersion}`);
  console.log(`  SQLite: ${result.details.sqliteStatus}`);
  console.log(`  DB Path: ${result.details.dbPath}`);
  console.log(`  DB Exists: ${result.details.dbExists}`);
  console.log(`  Schema Exists: ${result.details.schemaExists}`);

  if (result.warnings.length > 0) {
    console.warn('[Server Validation] Warnings:');
    result.warnings.forEach(w => console.warn(`  ⚠ ${w}`));
  }

  if (result.errors.length > 0) {
    console.error('[Server Validation] Errors:');
    result.errors.forEach(e => console.error(`  ✗ ${e}`));
  }

  if (result.success) {
    console.log('[Server Validation] All checks passed ✓');
  }
}
