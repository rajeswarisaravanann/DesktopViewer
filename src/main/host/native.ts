// Native DXGI capture module removed. Provide safe no-op shim.
export class NativeHostAgent {
  async getMonitors() {
    // Monitor enumeration removed; renderer uses getDisplayMedia directly.
    return [];
  }

  async startCapture(deviceName?: string) {
    console.warn('[NativeHostAgent] startCapture called but native capture is disabled');
    return;
  }

  async stopCapture() {
    console.warn('[NativeHostAgent] stopCapture called but native capture is disabled');
    return;
  }

  onFrame(callback: (frame: { width: number; height: number; stride: number; buffer: Uint8Array }) => void) {
    console.warn('[NativeHostAgent] onFrame registered but native capture is disabled');
    return;
  }
}
