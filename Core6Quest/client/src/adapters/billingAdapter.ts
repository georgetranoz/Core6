export interface BillingAdapter {
  readonly mode: 'free_text_mvp' | 'metered_voice';
  getActiveVoiceRatePerMinuteUsd(): number;
  isTextModeFree(): boolean;
}

export class Phase1BillingAdapter implements BillingAdapter {
  readonly mode = 'free_text_mvp';

  getActiveVoiceRatePerMinuteUsd(): number {
    return 0.3;
  }

  isTextModeFree(): boolean {
    return true;
  }
}
