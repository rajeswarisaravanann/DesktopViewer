import { ipcRenderer } from 'electron';

export async function send<T = any>(channel: string, data: any): Promise<T> {
  return ipcRenderer.invoke(channel, data);
}

export function receive(channel: string, listener: (data: any) => void) {
  ipcRenderer.on(channel, (_, payload) => listener(payload));
}
