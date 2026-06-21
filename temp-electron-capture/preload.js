const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('electronCaptureTest', {
  log: (message, data) => console.log('[PRELOAD]', message, data)
});
