const fs = require('fs');
const path = require('path');

const file = path.join(process.cwd(), 'dist', 'server', 'index.js');
if (!fs.existsSync(file)) {
  console.error('[Verify] ✗ Server build missing:', file);
  throw new Error('Server build missing');
}
console.log('[Verify] ✓ Server build verified:', file);
