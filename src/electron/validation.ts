import { app } from 'electron';
import path from 'path';
import fs from 'fs';

export interface ValidationResult {
  success: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validate Node.js version compatibility
 */
export function validateNodeVersion(): ValidationResult {
  const result: ValidationResult = { success: true, errors: [], warnings: [] };
  const version = process.versions.node;
  const major = parseInt(version.split('.')[0], 10);

  if (major < 20) {
    result.errors.push(`Node.js 20+ required, found ${version}`);
    result.success = false;
  } else if (major === 20) {
    result.warnings.push(`Node.js ${version} detected (20 LTS)`);
  }

  return result;
}

/**
 * Validate Electron binary availability
 */
export function validateElectronBinary(): ValidationResult {
  const result: ValidationResult = { success: true, errors: [], warnings: [] };

  try {
    const electronPath = require.resolve('electron');
    if (!electronPath) {
      result.errors.push('Electron module not found');
      result.success = false;
    } else {
      result.warnings.push(`Electron found at: ${electronPath}`);
    }
  } catch (error) {
    result.errors.push(`Electron binary validation failed: ${error instanceof Error ? error.message : String(error)}`);
    result.success = false;
  }

  return result;
}

/**
 * Validate SQLite binding availability
 */
export function validateSQLiteBinding(): ValidationResult {
  const result: ValidationResult = { success: true, errors: [], warnings: [] };

  try {
    const sqljsPath = require.resolve('sql.js');
    result.warnings.push(`sql.js available at: ${sqljsPath}`);
  } catch (error) {
    result.warnings.push(
      `sql.js runtime not available: ${error instanceof Error ? error.message : String(error)}.`
    );
  }

  return result;
}

/**
 * Validate native module availability
 */
export function validateNativeModule(): ValidationResult {
  const result: ValidationResult = { success: true, errors: [], warnings: [] };
  // Native DXGI capture is no longer required. Renderer-side getDisplayMedia is used.
  result.warnings.push('DXGI capture native module is disabled; using renderer getDisplayMedia instead');

  return result;
}

/**
 * Validate build output directories
 */
export function validateBuildDirectories(): ValidationResult {
  const result: ValidationResult = { success: true, errors: [], warnings: [] };

  const dirs = [
    { path: 'dist/server', required: true },
    { path: 'dist/main', required: true },
    { path: 'dist/electron', required: true }
  ];

  const projectRoot = process.cwd();

  for (const dir of dirs) {
    const fullPath = path.join(projectRoot, dir.path);
    if (!fs.existsSync(fullPath)) {
      if (dir.required) {
        result.errors.push(`Required build directory missing: ${dir.path}`);
        result.success = false;
      } else {
        result.warnings.push(`Optional build directory missing: ${dir.path}`);
      }
    } else {
      result.warnings.push(`Build directory found: ${dir.path}`);
    }
  }

  const preloadPath = path.join(projectRoot, 'dist', 'electron', 'preload.js');
  if (!fs.existsSync(preloadPath)) {
    result.errors.push(`Required preload script missing: dist/electron/preload.js`);
    result.success = false;
  } else {
    result.warnings.push('Preload script found: dist/electron/preload.js');
  }

  const electronMainPath = path.join(projectRoot, 'dist', 'electron', 'main.js');
  if (!fs.existsSync(electronMainPath)) {
    result.errors.push(`Required Electron main script missing: dist/electron/main.js`);
    result.success = false;
  } else {
    result.warnings.push('Electron main script found: dist/electron/main.js');
  }

  return result;
}

/**
 * Comprehensive validation
 */
export function runAllValidations(): ValidationResult {
  console.log('[Startup Validation] Starting comprehensive validation...');

  const results: ValidationResult[] = [
    validateNodeVersion(),
    validateElectronBinary(),
    validateSQLiteBinding(),
    validateNativeModule(),
    validateBuildDirectories()
  ];

  const aggregated: ValidationResult = {
    success: results.every(r => r.success),
    errors: results.flatMap(r => r.errors),
    warnings: results.flatMap(r => r.warnings)
  };

  // Log results
  if (aggregated.warnings.length > 0) {
    console.log('[Startup Validation] Warnings:');
    aggregated.warnings.forEach(w => console.log(`  ⚠ ${w}`));
  }

  if (aggregated.errors.length > 0) {
    console.error('[Startup Validation] Errors:');
    aggregated.errors.forEach(e => console.error(`  ✗ ${e}`));
  }

  if (aggregated.success) {
    console.log('[Startup Validation] All critical validations passed ✓');
  } else {
    console.error('[Startup Validation] Critical validation errors detected');
  }

  return aggregated;
}
