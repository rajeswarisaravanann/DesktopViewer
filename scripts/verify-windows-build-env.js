#!/usr/bin/env node

/**
 * Windows Build Environment Verification Script
 * Checks for required tools: Visual Studio Build Tools, Python, Node.js, etc.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('╔════════════════════════════════════════════════════════════╗');
console.log('║  Windows Build Environment Verification for DesktopViewer  ║');
console.log('╚════════════════════════════════════════════════════════════╝\n');

const checks = [];

function checkCommand(name, command, minVersion = null) {
  try {
    const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' }).trim();
    const message = minVersion ? `${name}: ${output} (minimum: ${minVersion})` : `${name}: ${output}`;
    console.log(`✓ ${message}`);
    checks.push({ name, status: 'OK', message });
    return true;
  } catch (error) {
    const message = `${name}: NOT FOUND`;
    console.log(`✗ ${message}`);
    checks.push({ name, status: 'MISSING', message });
    return false;
  }
}

function checkPath(name, envVar) {
  const value = process.env[envVar];
  if (value && fs.existsSync(value)) {
    console.log(`✓ ${name}: ${value}`);
    checks.push({ name, status: 'OK', message: value });
    return true;
  } else {
    console.log(`✗ ${name}: NOT FOUND or invalid`);
    checks.push({ name, status: 'MISSING', message: `${envVar} not set or invalid` });
    return false;
  }
}

// Node.js and npm
console.log('[Node.js & npm]');
checkCommand('Node.js', 'node --version', '20.0.0');
checkCommand('npm', 'npm --version', '10.0.0');

// Build Tools
// Build Tools (optional for native modules)
console.log('\n[Build Tools]');
try {
  const out = execSync('msbuild /version', { encoding: 'utf8', stdio: 'pipe' }).trim();
  console.log(`✓ msbuild: ${out}`);
  checks.push({ name: 'msbuild', status: 'OK', message: out });
} catch (e) {
  console.log('ℹ msbuild: not available (optional for sql.js users)');
  checks.push({ name: 'msbuild', status: 'OPTIONAL', message: 'msbuild not found' });
}

// Python
console.log('\n[Python]');
checkCommand('python', 'python --version') || checkCommand('python3', 'python3 --version');

// Windows SDK
// Windows SDK and MSVC are optional for sql.js (WebAssembly) usage
console.log('\n[Windows SDK & MSVC]');
console.log('ℹ Windows SDK / MSVC checks are optional when using sql.js (no native build required)');
checks.push({ name: 'Windows SDK / MSVC', status: 'OPTIONAL', message: 'Optional for sql.js' });

// node-gyp
console.log('\n[node-gyp]');
checkCommand('node-gyp', 'node-gyp --version');

// Summary
console.log('\n' + '═'.repeat(60));
const failedChecks = checks.filter(c => c.status === 'MISSING');

if (failedChecks.length === 0) {
  console.log('✓ All checks passed! Your environment is ready for building.');
} else {
  console.log(`✗ ${failedChecks.length} check(s) failed:`);
  failedChecks.forEach(c => {
    console.log(`  - ${c.name}: ${c.message}`);
  });
  console.log('\nPlease install missing components and try again.');
  console.log('\nRequired components:');
  console.log('  - Visual Studio 2022 Build Tools with MSVC v143 and Windows SDK');
  console.log('  - Python 3.x (for node-gyp)');
  console.log('  - Node.js 20 LTS or later');
  process.exit(1);
}
