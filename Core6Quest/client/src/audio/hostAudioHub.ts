import type { ParticipantRole } from '@core6/shared-types';
import { BrowserAudioAdapter, type AudioAdapter } from '../adapters/audioAdapter';

export interface HostAudioState {
  role: ParticipantRole;
  muted: boolean;
  volume: number;
  speakerRoutingGuard: boolean;
  echoGateActive: boolean;
  audioPlayedCount: number;
}

/**
 * Host Audio Hub:
 * - Strictly outputs AI GM TTS ONLY when role === 'HOST' and !muted.
 * - Client devices (role === 'CLIENT') stay 100% silent (zero TTS calls, zero audio output).
 */
export class HostAudioHub {
  private readonly adapter: AudioAdapter;
  private role: ParticipantRole = 'CLIENT';
  private muted = false;
  private volume = 0.8;
  private echoGateActive = false;
  private audioPlayedCount = 0;

  constructor(adapter: AudioAdapter = new BrowserAudioAdapter()) {
    this.adapter = adapter;
  }

  setRole(role: ParticipantRole): void {
    this.role = role;
    if (role !== 'HOST') {
      this.adapter.stop();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.adapter.stop();
    }
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  async unlockAudio(): Promise<void> {
    if (this.role === 'HOST') {
      await this.adapter.unlock();
    }
  }

  async maybeSpeakGmMessage(text: string): Promise<boolean> {
    if (this.role !== 'HOST' || this.muted || this.volume <= 0) {
      return false;
    }
    this.echoGateActive = true;
    try {
      const didPlay = await this.adapter.speak(text, this.volume, this.muted);
      if (didPlay) {
        this.audioPlayedCount += 1;
      }
      return didPlay;
    } finally {
      setTimeout(() => {
        this.echoGateActive = false;
      }, 250);
    }
  }

  getState(): HostAudioState {
    return {
      role: this.role,
      muted: this.muted,
      volume: this.volume,
      // Android Chrome media-stream lock (avoids earpiece call-routing drop)
      speakerRoutingGuard: true,
      echoGateActive: this.echoGateActive,
      audioPlayedCount: this.audioPlayedCount,
    };
  }
}
