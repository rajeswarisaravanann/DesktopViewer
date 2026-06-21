import { spawnSync } from 'child_process';

export type MouseButton = 'left' | 'right' | 'middle';

interface KeyMapping {
  vk: number;
  shift: boolean;
}

export class InputController {
  private controlApproved = false;
  private timeoutHandle: NodeJS.Timeout | null = null;
  private readonly controlTimeoutMs = 120000;

  public get isControlApproved(): boolean {
    return this.controlApproved;
  }

  public setControlApproved(approved: boolean): void {
    this.controlApproved = approved;
    if (approved) {
      this.resetTimeout();
    } else {
      this.clearTimeout();
    }
  }

  public moveMouse(x: number, y: number, hostWidth = 0, hostHeight = 0): void {
    if (!this.controlApproved) {
      throw new Error('Remote control is not approved.');
    }
    this.resetTimeout();
    console.log('[INPUT] moveMouse called', { x, y, hostWidth, hostHeight });
    const width = Math.max(1, hostWidth);
    const height = Math.max(1, hostHeight);
    const script = this.buildPowerShellScript(`
$virtualWidth=[RemoteInput.NativeMethods]::GetSystemMetrics(78)
$virtualHeight=[RemoteInput.NativeMethods]::GetSystemMetrics(79)
$virtualLeft=[RemoteInput.NativeMethods]::GetSystemMetrics(76)
$virtualTop=[RemoteInput.NativeMethods]::GetSystemMetrics(77)
$hostWidth=${width}
$hostHeight=${height}
$targetX=[math]::Round(${x} * $virtualWidth / $hostWidth) + $virtualLeft
$targetY=[math]::Round(${y} * $virtualHeight / $hostHeight) + $virtualTop
[RemoteInput.NativeMethods]::SetCursorPos([int]$targetX, [int]$targetY)
`);
    this.runPowerShell(script);
    console.log('[INPUT] moveMouse executed successfully');
  }

  public mouseDown(button: MouseButton): void {
    if (!this.controlApproved) {
      throw new Error('Remote control is not approved.');
    }
    this.resetTimeout();
    const flag = this.getMouseFlag(button, true);
    const script = this.buildPowerShellScript(`
[RemoteInput.NativeMethods]::mouse_event(${flag}u, 0, 0, 0, [UIntPtr]::Zero)
`);
    console.log('[INPUT] mouseDown called', { button });
    this.runPowerShell(script);
    console.log('[INPUT] mouseDown executed successfully');
  }

  public mouseUp(button: MouseButton): void {
    if (!this.controlApproved) {
      throw new Error('Remote control is not approved.');
    }
    this.resetTimeout();
    const flag = this.getMouseFlag(button, false);
    const script = this.buildPowerShellScript(`
[RemoteInput.NativeMethods]::mouse_event(${flag}u, 0, 0, 0, [UIntPtr]::Zero)
`);
    console.log('[INPUT] mouseUp called', { button });
    this.runPowerShell(script);
    console.log('[INPUT] mouseUp executed successfully');
  }

  public mouseClick(button: MouseButton): void {
    if (!this.controlApproved) {
      throw new Error('Remote control is not approved.');
    }
    this.resetTimeout();
    console.log('[INPUT] mouseClick called', { button });
    this.mouseDown(button);
    this.mouseUp(button);
    console.log('[INPUT] mouseClick executed successfully');
  }

  public mouseDoubleClick(button: MouseButton): void {
    if (!this.controlApproved) {
      throw new Error('Remote control is not approved.');
    }
    this.resetTimeout();
    console.log('[INPUT] mouseDoubleClick called', { button });
    this.mouseClick(button);
    const waitScript = this.buildPowerShellScript('Start-Sleep -Milliseconds 120');
    this.runPowerShell(waitScript);
    this.mouseClick(button);
    console.log('[INPUT] mouseDoubleClick executed successfully');
  }

  public mouseWheel(delta: number): void {
    if (!this.controlApproved) {
      throw new Error('Remote control is not approved.');
    }
    this.resetTimeout();
    const script = this.buildPowerShellScript(`
[RemoteInput.NativeMethods]::mouse_event(0x0800u, 0, 0, ${Math.round(delta)}, [UIntPtr]::Zero)
`);
    console.log('[INPUT] mouseWheel called', { delta });
    this.runPowerShell(script);
    console.log('[INPUT] mouseWheel executed successfully');
  }

  public keyDown(key: string): void {
    if (!this.controlApproved) {
      throw new Error('Remote control is not approved.');
    }
    this.resetTimeout();
    const mapping = this.resolveKey(key);
    const script = this.buildKeyScript(mapping, true);
    console.log('[INPUT] keyDown called', { key, mapping });
    this.runPowerShell(script);
    console.log('[INPUT] keyDown executed successfully');
  }

  public keyUp(key: string): void {
    if (!this.controlApproved) {
      throw new Error('Remote control is not approved.');
    }
    this.resetTimeout();
    const mapping = this.resolveKey(key);
    const script = this.buildKeyScript(mapping, false);
    console.log('[INPUT] keyUp called', { key, mapping });
    this.runPowerShell(script);
    console.log('[INPUT] keyUp executed successfully');
  }

  public keyTap(key: string): void {
    if (!this.controlApproved) {
      throw new Error('Remote control is not approved.');
    }
    this.resetTimeout();
    console.log('[INPUT] keyTap called', { key });
    this.keyDown(key);
    this.keyUp(key);
    console.log('[INPUT] keyTap executed successfully');
  }

  private resetTimeout(): void {
    this.clearTimeout();
    this.timeoutHandle = setTimeout(() => {
      this.controlApproved = false;
      this.timeoutHandle = null;
    }, this.controlTimeoutMs);
  }

  private clearTimeout(): void {
    if (this.timeoutHandle) {
      clearTimeout(this.timeoutHandle);
      this.timeoutHandle = null;
    }
  }

  private getMouseFlag(button: MouseButton, down: boolean): number {
    switch (button) {
      case 'left':
        return down ? 0x0002 : 0x0004;
      case 'right':
        return down ? 0x0008 : 0x0010;
      case 'middle':
        return down ? 0x0020 : 0x0040;
      default:
        return down ? 0x0002 : 0x0004;
    }
  }

  private resolveKey(key: string): KeyMapping {
    const normalized = key.length === 1 ? key : key;
    const char = normalized.length === 1 ? normalized : '';
    const upper = char.toUpperCase();
    const isUpperCase = char !== '' && char === upper && char !== char.toLowerCase();

    if (char && /^[A-Z0-9]$/.test(upper)) {
      return { vk: upper.charCodeAt(0), shift: isUpperCase && /[A-Z]/.test(char) };
    }

    const special: Record<string, number> = {
      Enter: 0x0D,
      Backspace: 0x08,
      Tab: 0x09,
      Space: 0x20,
      ArrowLeft: 0x25,
      ArrowUp: 0x26,
      ArrowRight: 0x27,
      ArrowDown: 0x28,
      Shift: 0x10,
      Control: 0x11,
      Alt: 0x12,
      Meta: 0x5B,
      Delete: 0x2E,
      Insert: 0x2D,
      Home: 0x24,
      End: 0x23,
      PageUp: 0x21,
      PageDown: 0x22,
      Escape: 0x1B,
      CapsLock: 0x14,
      F1: 0x70,
      F2: 0x71,
      F3: 0x72,
      F4: 0x73,
      F5: 0x74,
      F6: 0x75,
      F7: 0x76,
      F8: 0x77,
      F9: 0x78,
      F10: 0x79,
      F11: 0x7A,
      F12: 0x7B
    };

    const vk = special[key] ?? special[normalized];
    if (vk) {
      return { vk, shift: false };
    }

    return { vk: upper.charCodeAt(0), shift: isUpperCase && /[A-Z]/.test(char) };
  }

  private buildKeyScript(mapping: KeyMapping, down: boolean): string {
    const flags = down ? 0 : 2;
    const parts: string[] = [];
    if (mapping.shift) {
      parts.push('[RemoteInput.NativeMethods]::keybd_event(0x10, 0, 0u, [UIntPtr]::Zero)');
    }
    parts.push(`[RemoteInput.NativeMethods]::keybd_event(${mapping.vk}u, 0, ${flags}u, [UIntPtr]::Zero)`);
    if (mapping.shift && !down) {
      parts.push('[RemoteInput.NativeMethods]::keybd_event(0x10, 0, 2u, [UIntPtr]::Zero)');
    }
    return parts.join('; ');
  }

  private buildPowerShellScript(body: string): string {
    return `Add-Type -Namespace RemoteInput -Name NativeMethods -MemberDefinition @"
using System;
using System.Runtime.InteropServices;
public static class NativeMethods {
    [DllImport("user32.dll")]
    public static extern bool SetCursorPos(int X, int Y);

    [DllImport("user32.dll")]
    public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, UIntPtr dwExtraInfo);

    [DllImport("user32.dll")]
    public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

    [DllImport("user32.dll")]
    public static extern int GetSystemMetrics(int nIndex);

    [DllImport("user32.dll")]
    public static extern short VkKeyScan(char ch);
}
"@;
${body}`;
  }

  private runPowerShell(script: string): string {
    const encoded = Buffer.from(script, 'utf16le').toString('base64');
    const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded], {
      encoding: 'utf8',
      windowsHide: true
    });

    if (result.error) {
      throw result.error;
    }
    if (result.status !== 0) {
      const stderr = result.stderr?.trim() || result.stdout?.trim();
      throw new Error(`PowerShell command failed: ${stderr}`);
    }
    return result.stdout?.trim() ?? '';
  }
}
