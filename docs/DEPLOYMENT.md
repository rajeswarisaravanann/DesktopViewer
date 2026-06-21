# Deployment Guide

## Prerequisites

- Node.js 20+
- npm
- Docker (optional, for server deployment)
- TLS certificates for production
- Ollama installed locally for AI features

## Local Development

1. Install dependencies:

```powershell
npm install
```

2. Create the database directory and initialize schema:

```powershell
mkdir db
node -e "const fs=require('fs'); const path=require('path'); const sqlite3=require('better-sqlite3'); const schema=fs.readFileSync('db/schema.sql','utf8'); const db=new sqlite3('db/audit.db'); db.exec(schema);"
```

3. Start the signaling server:

```powershell
npm run dev:server
```

4. In separate windows, run:

```powershell
npm run dev:host
npm run dev:viewer
```

## Docker Deployment

The Docker container packages the signaling server and SQLite database.

1. Build image:

```powershell
npm run docker:build
```

2. Run container:

```powershell
npm run docker:up
```

3. Provide TLS certs via `docker/.env` or mount `./certs` directory.

## Notes

- Use `ws://localhost:443` for local server testing or valid `wss://` with TLS.
- The Electron apps currently rely on the signaling server endpoint environment variable `SIGNALING_SERVER_URL`.
- AI features require Ollama listening on `http://127.0.0.1:11434` and a Qwen3-compatible model.
