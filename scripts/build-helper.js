#!/usr/bin/env node

/**
 * Build helper script for Desktop Viewer
 * Ensures proper compilation of native modules and TypeScript code
 * Usage: node scripts/build-helper.js [clean|rebuild|rebuild-native]
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const projectRoot = process.cwd();
const command = process.argv[2] || 'build';

console.log(`[Build Helper] Command: ${command}`);

function logSection(title) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${title}`);
  console.log(`${'='.repeat(60)}\n`);
}

function runCommand(cmd, description) {
  console.log(`[Build] ${description}`);
  try {
    const output = execSync(cmd, { cwd: projectRoot, stdio: 'inherit' });
    console.log(`[Build] ✓ ${description} completed`);
    return true;
  } catch (error) {
    console.error(`[Build] ✗ ${description} failed`);
    console.error(error.message);
    return false;
  }
}

function removeDirectory(dir) {
  if (fs.existsSync(dir)) {
    console.log(`[Build] Removing directory: ${dir}`);
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function removeFile(file) {
  if (fs.existsSync(file)) {
    console.log(`[Build] Removing file: ${file}`);
    fs.unlinkSync(file);
  }
}

switch (command.toLowerCase()) {
  case 'clean':
    logSection('CLEANING BUILD ARTIFACTS');
    removeDirectory(path.join(projectRoot, 'dist'));
    removeDirectory(path.join(projectRoot, 'build'));
    removeFile(path.join(projectRoot, 'binding.node'));
    console.log('[Build] ✓ Clean completed');
    break;

  case 'rebuild-native':
    logSection('REBUILDING NATIVE MODULES');
    console.log('[Build] Node version:', process.version);
    console.log('[Build] NPM version:', execSync('npm --version', { encoding: 'utf8' }).trim());
    
    if (runCommand('node-gyp rebuild --verbose', 'Rebuild DXGI capture native module')) {
      console.log('[Build] ✓ DXGI capture native module rebuild successful');
    } else {
      console.warn('[Build] ⚠ DXGI capture native module rebuild failed (non-critical on non-Windows systems)');
    }
    break;

  case 'rebuild':
    logSection('FULL REBUILD');
    runCommand('npm run clean', 'Clean build artifacts');
    runCommand('npm run rebuild:native', 'Rebuild native modules');
    runCommand('npm run build', 'Build TypeScript');
    console.log('[Build] ✓ Full rebuild completed');
    break;

  case 'verify':
    logSection('VERIFYING BUILD');
    const buildDirs = [
      path.join(projectRoot, 'dist', 'server'),
      path.join(projectRoot, 'dist', 'main'),
      path.join(projectRoot, 'dist', 'electron')
    ];

    let allValid = true;
    for (const dir of buildDirs) {
      if (fs.existsSync(dir)) {
        console.log(`[Build] ✓ ${dir}`);
      } else {
        console.error(`[Build] ✗ Missing: ${dir}`);
        allValid = false;
      }
    }

    if (allValid) {
      console.log('[Build] ✓ All build directories verified');
      // Verify package.json main file exists
      try {
        const pkg = require(path.join(projectRoot, 'package.json'));
        const mainFile = path.join(projectRoot, pkg.main || '');
        if (!mainFile || !fs.existsSync(mainFile)) {
          console.error(`[Build] ✗ package.json main entry missing or not built: ${pkg.main}`);
          process.exit(1);
        } else {
          console.log(`[Build] ✓ package.json main entry found: ${pkg.main}`);
        }
      } catch (err) {
        console.error('[Build] ✗ Failed to read package.json to verify main entry');
        process.exit(1);
      }
    } else {
      console.error('[Build] ✗ Some build directories are missing. Run: npm run rebuild');
      process.exit(1);
    }
    break;

  default:
    console.error(`[Build] Unknown command: ${command}`);
    console.log('[Build] Available commands: clean, rebuild-native, rebuild, verify');
    process.exit(1);
}
