# DesktopViewer

A Windows remote desktop and remote support application inspired by UltraViewer and TeamViewer, built from scratch with Electron, TypeScript, WebRTC, and Node.js.

## Features

- Windows host and viewer applications
- Real-time screen sharing
- Remote mouse and keyboard control
- Session ID and password authentication
- WebRTC-based low-latency streaming
- WebSocket signaling server
- Clipboard synchronization
- File transfer
- Text chat
- Multi-monitor support
- Reconnection handling
- TLS encryption
- Audit logs
- User consent before remote control
- Local AI assistant using Ollama with Qwen3 support

## Architecture

- `src/electron`: Electron entrypoints and preload bridges
- `src/main/host`: Host application logic and Windows screen capture integration
- `src/main/viewer`: Viewer application logic and remote control UI
- `src/main/shared`: Shared types, constants, and IPC definitions
- `src/server`: Signaling server, authentication, and audit logging
- `docker`: Container deployment configuration
- `db`: SQLite schema and persisted state

## Installation

1. Install dependencies:

```powershell
npm install
```

2. Initialize the database:

```powershell
mkdir db
node -e "const fs=require('fs'); const schema=require('fs').readFileSync('db/schema.sql','utf8'); const sqlite3=require('better-sqlite3'); const db=new sqlite3('db/audit.db'); db.exec(schema);"
```

3. Start the signaling server:

```powershell
npm run dev:server
```

4. Launch host or viewer:

```powershell
npm run dev:host
npm run dev:viewer
```

## Docker Deployment

```powershell
npm run docker:build
npm run docker:up
```

## Notes

- TLS certificates are required for the signaling server. Configure `TLS_CERT_PATH` and `TLS_KEY_PATH` when using Docker or production deployment.
- AI features require Ollama installed locally and a Qwen3-compatible model available.
