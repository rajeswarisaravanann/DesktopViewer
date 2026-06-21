# Desktop Viewer - Quick Reference & Deployment Guide

## ⚡ Quick Start

### On Fresh Windows Machine
```powershell
# 1. Prerequisites
#    - Node.js 20 LTS
#    - Python 3.x (optional, for native modules)
#    - Visual Studio Build Tools 2022 (optional, for screen capture)

# 2. Clone & Setup
git clone <repository-url>
cd DesktopViewer
npm run setup:check     # Verify environment
npm install

# 3. Verify Installation
npm run verify

# 4. Run Application
npm run dev:server      # Terminal 1
npm run dev:host        # Terminal 2
npm run dev:viewer      # Terminal 3
```

---

## 📋 Key Changes Made

### Dependency Updates
```json
{
  "Electron": "26.6.10 → 30.0.0",
  "better-sqlite3": "8.4.0 → 9.2.0",
  "Node.js requirement": "added >=20.0.0",
  "Added": "@types/better-sqlite3, ts-node"
}
```

### New npm Scripts (20+)
```bash
npm run setup:check             # Check environment
npm run setup:rebuild           # Clean install
npm run rebuild:native          # Rebuild native modules
npm run rebuild:electron        # Rebuild Electron
npm run verify                  # Verify installation
npm run verify:detailed         # Component checks
npm run clean                   # Clean artifacts
npm run clean:cache             # Clear npm cache
npm run reinstall               # Full reinstall
```

### New Validation Modules
- `src/electron/validation.ts` - Electron startup checks
- `src/server/validation.ts` - Server startup checks

### Security Improvements
- ✅ Preload no longer directly requires native modules
- ✅ IPC handlers for safe communication
- ✅ contextBridge for secure API exposure
- ✅ Sandbox enabled for renderer

---

## 🐛 Troubleshooting

### Issue: "Cannot find module 'better-sqlite3'"
```bash
npm run rebuild:native
# If that fails, ensure Visual Studio Build Tools 2022 is installed
```

### Issue: "Electron won't start"
```bash
npm run verify:binaries
# Check if electron.exe exists in node_modules
```

### Issue: "TypeScript compilation errors"
```bash
npm run clean
npm run build
```

### Issue: "Port already in use"
```powershell
$env:PORT = "3000"
npm run dev:server
```

See **SETUP.md** for comprehensive troubleshooting.

---

## 📁 Important Files

### Documentation
- **SETUP.md** - Complete setup and troubleshooting guide
- **BUILD_FIX_REPORT.md** - Technical details of all fixes
- **IMPLEMENTATION_COMPLETE.md** - Implementation summary
- **This file** - Quick reference

### Configuration
- **package.json** - Updated dependencies and scripts
- **tsconfig.json** - TypeScript configuration
- **.npmrc** - npm and build configuration
- **binding.gyp** - Native module configuration

### New Modules
- **src/electron/validation.ts** - Startup validation
- **src/server/validation.ts** - Server validation
- **scripts/build-helper.js** - Build automation
- **scripts/verify-windows-build-env.js** - Environment check

---

## ✅ Pre-Deployment Checklist

- [ ] Node.js 20 LTS or later installed
- [ ] npm version 10.0.0 or later
- [ ] Python 3.x installed (optional, for native modules)
- [ ] Visual Studio Build Tools 2022 (optional, for screen capture)
- [ ] Repository cloned
- [ ] `npm run setup:check` passes
- [ ] `npm install` completes successfully
- [ ] `npm run verify` shows all checks passed
- [ ] `npm run build` compiles successfully
- [ ] Application starts: `npm run start:server`

---

## 📊 What Was Fixed

| Issue | Status | Solution |
|-------|--------|----------|
| TypeScript errors | ✅ Fixed | Updated tsconfig, fixed imports |
| Outdated Electron | ✅ Fixed | Updated to 30.0.0 |
| better-sqlite3 issues | ✅ Fixed | Updated to 9.2.0, added types |
| No startup validation | ✅ Fixed | Created validation modules |
| Security in preload | ✅ Fixed | Removed native requires, added IPC |
| Missing npm scripts | ✅ Fixed | Added 20+ scripts |
| No documentation | ✅ Fixed | Created 3 comprehensive guides |

---

## 🔧 Available Commands

### Development
```bash
npm run dev:server       # Server with auto-reload
npm run dev:host         # Electron host with reload
npm run dev:viewer       # Electron viewer with reload
```

### Production
```bash
npm run build            # Build all TypeScript
npm run start:server     # Production server
npm run start:host       # Production host
npm run start:viewer     # Production viewer
```

### Maintenance
```bash
npm run clean            # Remove build artifacts
npm run clean:cache      # Clear npm cache
npm run reinstall        # Full clean reinstall
npm run rebuild:native   # Rebuild native modules
npm run rebuild:electron # Rebuild Electron + native
```

### Verification
```bash
npm run verify           # Quick verification
npm run verify:detailed  # Component-by-component check
npm run setup:check      # Environment verification
```

---

## 🌐 Environment Variables

```powershell
# Database
$env:DB_PATH = "C:\path\to\db\audit.db"

# TLS Certificates (optional)
$env:TLS_CERT_PATH = "C:\path\to\cert.crt"
$env:TLS_KEY_PATH = "C:\path\to\key.key"

# Server Port
$env:PORT = "443"  # or 3000, 8080, etc.

# Node Environment
$env:NODE_ENV = "development"  # or "production"
```

---

## 📞 Support Resources

1. **SETUP.md** - 300+ line guide with troubleshooting
2. **BUILD_FIX_REPORT.md** - Technical implementation details
3. **IMPLEMENTATION_COMPLETE.md** - Project completion summary
4. **Console output** - Detailed logging with [Component] prefixes
5. **npm run verify** - Component status check

---

## 🎯 Success Indicators

When properly deployed, you should see:

```
[App] Starting Desktop Viewer application...
[Startup Validation] Starting comprehensive validation...
[Startup Validation] All critical validations passed ✓
[Server] Starting Desktop Viewer Server...
[Server Validation] Environment Check:
  Node.js: v20.14.0
  SQLite: better-sqlite3 available
  DB Path: ...
[Server Validation] All checks passed ✓
[Server] Signaling server listening on port 443
```

---

## 🚀 Deployment Steps

### Step 1: Setup Environment
```bash
npm run setup:check
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Verify Installation
```bash
npm run verify
```

### Step 4: Start Services
```bash
# Terminal 1
npm run start:server

# Terminal 2
npm run start:host

# Terminal 3
npm run start:viewer
```

### Step 5: Test Connection
- Open host and viewer applications
- Enter test credentials
- Verify WebRTC connection established

---

## ✨ Summary

✅ All build, dependency, and startup issues resolved  
✅ Comprehensive validation system implemented  
✅ Security hardened with IPC and contextBridge  
✅ Full documentation provided  
✅ npm scripts for all common tasks  
✅ Ready for deployment on fresh Windows machines  

**Next action**: Clone repository and run `npm run setup:check`
