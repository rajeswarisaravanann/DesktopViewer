import express from 'express';
import fs from 'fs';
import http from 'http';
import https from 'https';
import path from 'path';
import { startSignalingServer } from './signaling';
import { recordSystemEvent } from './audit';
import { validateServerEnvironment, logValidationResults } from './validation';
import { initializeDatabase } from './db';

const app = express();
const port = process.env.PORT ? Number(process.env.PORT) : 443;
const tlsCertPath = process.env.TLS_CERT_PATH || path.resolve(process.cwd(), 'certs', 'server.crt');
const tlsKeyPath = process.env.TLS_KEY_PATH || path.resolve(process.cwd(), 'certs', 'server.key');

// Initialize database before starting server
async function startup() {
  console.log('[Server] Starting Desktop Viewer Server...');
  
  try {
    console.log('[Server] Initializing database...');
    await initializeDatabase();
    console.log('[Server] Database initialized successfully');
  } catch (err) {
    console.error('[Server] Failed to initialize database:', err);
    process.exit(1);
  }
  
  // Run validation
  const validation = validateServerEnvironment();
  logValidationResults(validation);

  if (!validation.success) {
    console.error('[Server] Critical validation errors detected. Aborting startup.');
    process.exit(1);
  }

  startServer();
}

function startServer() {
  function createServer() {
    if (fs.existsSync(tlsCertPath) && fs.existsSync(tlsKeyPath)) {
      const cert = fs.readFileSync(tlsCertPath, 'utf8');
      const key = fs.readFileSync(tlsKeyPath, 'utf8');
      console.log('[Server] Using HTTPS with TLS certificates');
      return https.createServer({ cert, key }, app);
    }

    recordSystemEvent(null, 'system', 'tls.fallback', 'TLS certificates not found, using HTTP for development');
    console.warn('[Server] TLS certificates not found, falling back to HTTP');
    return http.createServer(app);
  }

  app.use(express.json());
  app.get('/health', (_, res) => res.json({ status: 'ok', mode: process.env.NODE_ENV || 'development' }));
  app.get('/config', (_, res) => res.json({ serverTime: new Date().toISOString() }));

  const server = createServer();
  const wss = startSignalingServer(server);

  server.listen(port, () => {
    recordSystemEvent(null, 'system', 'server.started', `Signaling server listening on port ${port}`);
    console.log(`[Server] Signaling server listening on port ${port}`);
  });

  process.on('uncaughtException', error => {
    console.error('[Server] Uncaught exception', error);
    recordSystemEvent(null, 'system', 'uncaught.exception', error instanceof Error ? error.message : String(error));
  });

  process.on('unhandledRejection', (reason) => {
    console.error('[Server] Unhandled rejection', reason);
    recordSystemEvent(null, 'system', 'unhandled.rejection', String(reason));
  });
}

// Kick off startup (initialize DB, validate env, then start server)
startup();
