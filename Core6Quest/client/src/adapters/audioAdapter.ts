export interface AudioAdapter {
  readonly kind: 'browser' | 'capacitor';
  unlock(): Promise<void>;
  speak(text: string, gainLevel: number, muted: boolean): Promise<boolean>;
  stop(): void;
}

export class BrowserAudioAdapter implements AudioAdapter {
  readonly kind = 'browser';
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;

  async unlock(): Promise<void> {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const compressor = this.ctx.createDynamicsCompressor();
        this.gainNode = this.ctx.createGain();
        compressor.connect(this.gainNode);
        this.gainNode.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(() => {});
    }
  }

  async speak(text: string, gainLevel: number, muted: boolean): Promise<boolean> {
    if (muted || gainLevel <= 0 || typeof window === 'undefined') {
      return false;
    }
    await this.unlock();

    // Gentle Web Audio tactical chime through DynamicsCompressorNode -> GainNode
    if (this.ctx && this.gainNode) {
      try {
        this.gainNode.gain.setValueAtTime(Math.min(1, Math.max(0, gainLevel)) * 0.08, this.ctx.currentTime);
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(528, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(660, this.ctx.currentTime + 0.09);
        osc.connect(this.gainNode);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.11);
      } catch {
        // Ignore headless audio restrictions
      }
    }

    if ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.volume = Math.min(1, Math.max(0, gainLevel));
        utter.rate = 1.02;
        window.speechSynthesis.speak(utter);
      } catch {
        // Fallback silently on headless browsers without TTS voice packs
      }
    }
    return true;
  }

  stop(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }
}
