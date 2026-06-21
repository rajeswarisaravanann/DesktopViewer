# Desktop Viewer - Windows Setup Guide

## Requirements

### System Requirements
- **OS**: Windows 10, Windows 11, or Windows Server 2016+
- **Node.js**: 20 LTS or later (recommended: 20.14.0 or 22 LTS)
- **npm**: 10.0.0 or later
- **Python**: 3.8+ (required for node-gyp native module compilation)

### Build Tools
- **Visual Studio Build Tools 2022** with:
  - MSVC v143 compiler
  - Windows SDK (version 19041 or later, typically included with Build Tools)
  - C++ build tools
  
### Optional
- **Electron**: Will be installed automatically
- **better-sqlite3**: Will be installed automatically (requires native compilation)

## Setup Instructions

### 1. Prerequisites Installation

#### Install Visual Studio Build Tools 2022
1. Download from: https://visualstudio.microsoft.com/downloads/
2. Look for "Visual Studio Build Tools 2022"
3. Run the installer
4. Select the following workloads:
   - **Desktop development with C++**
   - **C++ build tools** (ensure MSVC v143 is selected)
5. Select individual components:
   - **Windows 10 SDK** or **Windows 11 SDK** (at least version 19041)
   - **CMake tools for Windows** (optional but recommended)
6. Complete the installation

#### Verify Build Tools
```powershell
# Run in PowerShell
msbuild /version
```

#### Install Python 3
1. Download from: https://www.python.org/downloads/
2. Run the installer
3. **Important**: Check "Add python.exe to PATH"
4. Install for all users if possible

#### Verify Python
```powershell
python --version
```

#### Install Node.js
1. Download from: https://nodejs.org/
2. Select the LTS version (Node.js 20 or later)
3. Run the installer and use default settings
4. Verify installation:
```powershell
node --version
npm --version
```

### 2. Clone and Setup Repository

```powershell
# Clone the repository
git clone <repository-url>
cd DesktopViewer

# Verify your environment (BEFORE installing dependencies)
npm run setup:check

# Install dependencies and build
npm install

# OR for a fresh install:
npm run setup:rebuild
```

### 3. Verify Installation

```powershell
# Verify build output
npm run verify

# Check specific components
npm run verify:node       # Verify Node.js version
npm run verify:binaries   # Verify Electron binary
npm run verify:sqlite     # Verify SQLite binding
```

## Running the Application

### Development Server
```powershell
npm run dev:server
```

### Start Host Client
```powershell
npm run start:host
```

### Start Viewer Client
```powershell
npm run start:viewer
```

### Production Server
```powershell
npm run start:server
```

## Troubleshooting

### Issue: "better-sqlite3 native module not found"

**Symptoms**: Error when starting server: `Error: Cannot find module './build/Release/better_sqlite3.node'`

**Solutions**:

1. **Rebuild native modules**:
   ```powershell
   npm run rebuild:native
   ```

2. **Full clean rebuild**:
   ```powershell
   npm run setup:rebuild
   ```

3. **Verify build environment**:
   ```powershell
   npm run setup:check
   ```

4. **Manual rebuild with verbose output**:
   ```powershell
   node-gyp rebuild --verbose
   ```

### Issue: "MSBUILD not found"

**Solution**: Install Visual Studio Build Tools 2022 with C++ support

```powershell
# Verify msbuild is available
msbuild /version

# If not found, add to PATH:
$env:PATH += ";C:\Program Files\Microsoft Visual Studio\2022\BuildTools\MSBuild\Current\Bin"
```

### Issue: "Python not found"

**Solution**: Install Python and add to PATH

```powershell
# Verify Python is installed
python --version

# If not found, install from https://www.python.org
# Make sure to check "Add python.exe to PATH" during installation
```

### Issue: "Electron won't start"

**Solutions**:

1. **Verify Electron is installed**:
   ```powershell
   npm run verify:binaries
   ```

2. **Reinstall Electron**:
   ```powershell
   npm install electron@latest --save-dev
   ```

3. **Check for corrupted installation**:
   ```powershell
   npm run reinstall
   ```

### Issue: "TypeScript compilation errors"

**Solutions**:

1. **Clean and rebuild**:
   ```powershell
   npm run clean
   npm run build
   ```

2. **Clear npm cache**:
   ```powershell
   npm cache clean --force
   npm install
   ```

### Issue: "Port already in use"

**Solution**: Change the port in your environment or kill the process using it

```powershell
# Set a different port
$env:PORT = "3000"
npm run dev:server

# Or find and kill the process using port 443
Get-Process | Where-Object { $_.Port -eq 443 }
```

## Environment Variables

```powershell
# Set custom database path
$env:DB_PATH = "C:\path\to\db\audit.db"

# Set custom TLS certificates
$env:TLS_CERT_PATH = "C:\path\to\cert.crt"
$env:TLS_KEY_PATH = "C:\path\to\key.key"

# Set port
$env:PORT = "3000"

# Set Node environment
$env:NODE_ENV = "production"  # or "development"
```

## Build Scripts Reference

| Script | Purpose |
|--------|---------|
| `npm install` | Install dependencies |
| `npm run build` | Build all TypeScript code |
| `npm run rebuild:native` | Rebuild native modules (better-sqlite3, DXGI) |
| `npm run rebuild:electron` | Rebuild Electron and native modules |
| `npm run setup:rebuild` | Full clean installation and build |
| `npm run clean` | Remove all build artifacts |
| `npm run verify` | Verify all components are properly installed |
| `npm run dev:server` | Start development server with auto-reload |
| `npm run start:server` | Start production server |
| `npm run start:host` | Start Electron host client |
| `npm run start:viewer` | Start Electron viewer client |

## Project Structure

```
DesktopViewer/
├── src/
│   ├── electron/          # Electron main process and UI
│   │   ├── main.ts        # Electron entry point with validation
│   │   ├── preload.ts     # IPC bridge for secure communication
│   │   ├── validation.ts  # Startup validation module
│   │   └── views/         # HTML templates
│   ├── main/              # Core application logic
│   │   ├── host/          # Host-side screen capture
│   │   ├── viewer/        # Viewer-side components
│   │   ├── shared/        # Shared types and IPC definitions
│   │   └── ai/            # AI assistant integration
│   └── server/            # Express server
│       ├── index.ts       # Server entry point with validation
│       ├── validation.ts  # Server startup validation
│       └── signaling/     # WebRTC signaling
├── native/                # C++ native modules (DXGI capture)
├── binding.gyp            # Native module build configuration
├── package.json           # Dependencies and scripts
├── tsconfig.json          # Base TypeScript configuration
├── .npmrc                 # npm configuration for native builds
├── scripts/               # Build and setup scripts
└── db/                    # Database schema

```

## Known Limitations

1. **Screen Capture**: Only works on Windows (requires DXGI native module)
2. **TLS Certificates**: Must be manually provisioned for HTTPS
3. **Ollama AI**: Requires separate Ollama installation if using AI features

## Support

For issues or questions:
1. Check the [Troubleshooting](#troubleshooting) section
2. Verify your system meets all requirements
3. Run `npm run setup:check` to verify your environment
4. Check build logs in the console output

## Additional Resources

- [Node.js Documentation](https://nodejs.org/docs/)
- [Electron Documentation](https://www.electronjs.org/docs)
- [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/)
- [node-gyp](https://github.com/nodejs/node-gyp)
