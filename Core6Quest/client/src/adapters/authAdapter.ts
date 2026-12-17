export interface AuthIdentity {
  displayName: string;
  isGuest: boolean;
}

export interface AuthAdapter {
  getIdentity(): AuthIdentity;
  setGuestDisplayName(name: string): void;
}

const STORAGE_KEY = 'core6_guest_name';

export class GuestAuthAdapter implements AuthAdapter {
  getIdentity(): AuthIdentity {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
    return {
      displayName: saved || 'Player 1',
      isGuest: true,
    };
  }

  setGuestDisplayName(name: string): void {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, name);
    }
  }
}
