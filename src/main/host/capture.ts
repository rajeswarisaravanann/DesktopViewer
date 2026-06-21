import { EventEmitter } from 'events';

export class ScreenCapture extends EventEmitter {
  private captureInterval: NodeJS.Timeout | null = null;

  start() {
    if (this.captureInterval) {
      return;
    }
    this.captureInterval = setInterval(() => {
      const sample = { timestamp: Date.now(), source: 'screen' };
      this.emit('frame', sample);
    }, 1000 / 15);
  }

  stop() {
    if (this.captureInterval) {
      clearInterval(this.captureInterval);
      this.captureInterval = null;
    }
  }
}

export function listDisplays() {
  return [
    { id: 'display-1', name: 'Primary Display', width: 1920, height: 1080 },
    { id: 'display-2', name: 'Secondary Display', width: 1280, height: 720 }
  ];
}
