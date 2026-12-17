import { Capacitor } from '@capacitor/core';
import { BrowserAudioAdapter, type AudioAdapter } from './audioAdapter';
import { Phase1BillingAdapter, type BillingAdapter } from './billingAdapter';
import { BrowserStorageAdapter, type StorageAdapter } from './storageAdapter';

export function isNativeCapacitorRuntime(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export class NativeAudioAdapter implements AudioAdapter {
  readonly kind = 'capacitor';
  private readonly fallback = new BrowserAudioAdapter();

  async unlock(): Promise<void> {
    await this.fallback.unlock();
  }

  async speak(text: string, gainLevel: number, muted: boolean): Promise<boolean> {
    return this.fallback.speak(text, gainLevel, muted);
  }

  stop(): void {
    this.fallback.stop();
  }
}

export class NativeBillingAdapter implements BillingAdapter {
  readonly mode = 'metered_voice';

  getActiveVoiceRatePerMinuteUsd(): number {
    return 0.3;
  }

  isTextModeFree(): boolean {
    return true;
  }
}

export function createPlatformAdapters(): {
  platform: 'web' | 'android' | 'ios';
  audioAdapter: AudioAdapter;
  storageAdapter: StorageAdapter;
  billingAdapter: BillingAdapter;
} {
  const native = isNativeCapacitorRuntime();
  const capPlatform = native ? (Capacitor.getPlatform() as 'android' | 'ios') : 'web';

  return {
    platform: capPlatform,
    audioAdapter: native ? new NativeAudioAdapter() : new BrowserAudioAdapter(),
    storageAdapter: new BrowserStorageAdapter(),
    billingAdapter: native ? new NativeBillingAdapter() : new Phase1BillingAdapter(),
  };
}
