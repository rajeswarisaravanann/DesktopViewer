import { contextBridge, ipcRenderer } from 'electron';

console.log('[PRELOAD] Electron version:', process.versions.electron);
console.log('[HOST] preload loaded');
console.log('[HOST] getDisplayMedia available:', !!navigator.mediaDevices?.getDisplayMedia);

declare global {
  interface Window {
    desktopViewer: {
      invoke: (channel: string, args?: any) => Promise<any>;
      on: (channel: string, listener: (payload: any) => void) => void;
      off: (channel: string, listener: (payload: any) => void) => void;
      getMonitors: () => Promise<Array<{ name: string; deviceName: string; outputIndex: number }>>;
      stopCapture: () => Promise<void>;
      onFrame: (callback: (frame: { width: number; height: number; stride: number; buffer: Uint8Array }) => void) => void;
    };
  }
}

// Safe API exposure via contextBridge and IPC
const desktopViewerAPI = {
  invoke: (channel: string, args?: any) => ipcRenderer.invoke(channel, args),
  on: (channel: string, listener: (payload: any) => void) => {
    const handler = (_: any, data: any) => listener(data);
    ipcRenderer.on(channel, handler);
    return () => ipcRenderer.removeListener(channel, handler);
  },
  off: (channel: string, listener: (payload: any) => void) => {
    ipcRenderer.off(channel, listener);
  },
  getMonitors: async () => {
    // Monitor enumeration / native DXGI capture is disabled for testing.
    console.log('[PRELOAD] getMonitors called - returning empty list (monitor enumeration disabled)');
    return [];
  },
  stopCapture: async () => {
    return ipcRenderer.invoke('host:stop-capture');
  },
  onFrame: (callback: (frame: { width: number; height: number; stride: number; buffer: Uint8Array }) => void) => {
    ipcRenderer.on('host:frame', (_, data) => callback(data));
  }
};

console.log('[HOST] exposing desktopViewer API with methods:', Object.keys(desktopViewerAPI));
contextBridge.exposeInMainWorld('desktopViewer', desktopViewerAPI);

