import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Dices, X } from 'lucide-react';
import type { CartridgeId, PlaytestModalProps } from '../types/core6';

type TableSizeOption = '2' | '3-4' | '5+';

interface FormErrors {
  name?: string;
  email?: string;
}

interface PlaytestReceipt {
  passCode: string;
  name: string;
  email: string;
  tableSizeLabel: string;
  cartridgeLabel: string;
}

const TABLE_SIZE_LABELS: Record<TableSizeOption, string> = {
  '2': '2 Players (Co-op Duo / Parent + 1)',
  '3-4': '3–4 Players (Family Dining Table)',
  '5+': '5+ Players (Full Tactical Squad)',
};

const CARTRIDGE_LABELS: Record<CartridgeId, string> = {
  'lumenos-reset': 'Lumenos City: The Reset (Module 01)',
  'vault-5e': '5E Dungeon Vault (Converted Cartridge)',
};

function computeDeterministicPassCode(
  name: string,
  email: string,
  cartridgeId: CartridgeId,
): string {
  const seed = `${name.trim().toLowerCase()}|${email.trim().toLowerCase()}|${cartridgeId}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
  const prefix = cartridgeId === 'lumenos-reset' ? 'LUM' : 'V5E';
  return `C6Q-${prefix}-${hex.slice(0, 6)}`;
}

function isPointerOutsideRect(
  e: React.PointerEvent<HTMLDialogElement>,
  dialog: HTMLDialogElement | null,
): boolean {
  if (!dialog) return false;
  const r = dialog.getBoundingClientRect();
  return (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  );
}

export const PlaytestModal: React.FC<PlaytestModalProps> = ({ open, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const pressedOutsideRef = useRef(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [tableSize, setTableSize] = useState<TableSizeOption>('3-4');
  const [preferredCartridge, setPreferredCartridge] =
    useState<CartridgeId>('lumenos-reset');
  const [errors, setErrors] = useState<FormErrors>({});
  const [receipt, setReceipt] = useState<PlaytestReceipt | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
        nameInputRef.current?.focus();
      }
    } else if (dialog.open) {
      dialog.close();
      dialog.returnValue = '';
    }
  }, [open]);

  const handleNativeClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    if (open) {
      onClose();
    }
  };

  const handleNativeCancel = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault();
    onClose();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    pressedOutsideRef.current = isPointerOutsideRect(e, dialogRef.current);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    const wasPressedOutside = pressedOutsideRef.current;
    pressedOutsideRef.current = false;
    if (wasPressedOutside && isPointerOutsideRect(e, dialogRef.current)) {
      onClose();
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      nextErrors.name = 'Enter a host or table name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address for your local playtest pass.';
    }

    if (nextErrors.name || nextErrors.email) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setReceipt({
      passCode: computeDeterministicPassCode(
        trimmedName,
        trimmedEmail,
        preferredCartridge,
      ),
      name: trimmedName,
      email: trimmedEmail,
      tableSizeLabel: TABLE_SIZE_LABELS[tableSize],
      cartridgeLabel: CARTRIDGE_LABELS[preferredCartridge],
    });
  };

  const handleResetReceipt = () => {
    setReceipt(null);
    setErrors({});
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="playtest-modal-title"
      onClose={handleNativeClose}
      onCancel={handleNativeCancel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      {...({ closedby: 'any' } as React.DialogHTMLAttributes<HTMLDialogElement>)}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-white/15 bg-[#0A101B] p-0 text-slate-100 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overscroll-contain backdrop:bg-[#04070D]/80 backdrop:backdrop-blur-md"
    >
      <div className="p-6 sm:p-7">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-[var(--accent-cartridge,#38BDF8)]">
              <Dices className="h-3.5 w-3.5" aria-hidden="true" />
              Core6 Quest • Table Playtest Access
            </p>
            <h1
              id="playtest-modal-title"
              className="mt-1.5 font-display text-2xl font-bold text-white"
            >
              Reserve Your Table Playtest Pass
            </h1>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close playtest modal"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 transition hover:border-white/35 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {receipt ? (
          <div className="mt-5 space-y-5" role="status" aria-live="polite">
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-5">
              <div className="flex items-center gap-2.5 text-emerald-300">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="font-tactical text-lg font-bold uppercase tracking-wide">
                  Local Playtest Pass Issued
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-200">
                Table reservation verified locally (zero backend transmission in Phase 0 proof).
                Bring real physical d6 dice—Core6 handles the rest.
              </p>

              <dl className="mt-4 space-y-2 border-t border-emerald-400/25 pt-4 font-mono text-xs">
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-slate-400">PASS CODE</dt>
                  <dd className="font-bold text-emerald-300">{receipt.passCode}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-slate-400">HOST</dt>
                  <dd className="text-white">{receipt.name}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-slate-400">EMAIL</dt>
                  <dd className="text-white">{receipt.email}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-slate-400">TABLE SIZE</dt>
                  <dd className="text-white">{receipt.tableSizeLabel}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-slate-400">CARTRIDGE</dt>
                  <dd className="text-amber-300">{receipt.cartridgeLabel}</dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleResetReceipt}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 hover:border-white/30 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
              >
                Edit Table Details
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent-cartridge,#38BDF8)] px-5 py-2 font-tactical text-sm font-bold uppercase tracking-wider text-[#06090F] hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Return to Briefing
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <p className="text-sm leading-relaxed text-slate-300">
              Preview the Android-first PWA guest playtest build (playable on desktop and mobile)
              with zero login friction. Base engine and Text AI GM are free forever.
            </p>

            {/* Name */}
            <div>
              <label
                htmlFor="playtest-name"
                className="block font-tactical text-sm font-bold uppercase tracking-wider text-slate-200"
              >
                Host or Player Name
              </label>
              <input
                ref={nameInputRef}
                id="playtest-name"
                name="name"
                type="text"
                autoFocus
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={errors.name ? 'true' : undefined}
                aria-describedby={errors.name ? 'playtest-name-error' : undefined}
                placeholder="e.g., Connor Wolf"
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-white/20 bg-[#06090F] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[var(--accent-cartridge,#38BDF8)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-cartridge,#38BDF8)]/40"
              />
              {errors.name && (
                <p id="playtest-name-error" className="mt-1.5 text-xs text-rose-300">
                  {errors.name}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="playtest-email"
                className="block font-tactical text-sm font-bold uppercase tracking-wider text-slate-200"
              >
                Email Address
              </label>
              <input
                id="playtest-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={errors.email ? 'true' : undefined}
                aria-describedby={errors.email ? 'playtest-email-error' : undefined}
                placeholder="player@table.example"
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-white/20 bg-[#06090F] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[var(--accent-cartridge,#38BDF8)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-cartridge,#38BDF8)]/40"
              />
              {errors.email && (
                <p id="playtest-email-error" className="mt-1.5 text-xs text-rose-300">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Table Size */}
            <div>
              <label
                htmlFor="playtest-table-size"
                className="block font-tactical text-sm font-bold uppercase tracking-wider text-slate-200"
              >
                Table Size
              </label>
              <select
                id="playtest-table-size"
                name="tableSize"
                value={tableSize}
                onChange={(e) => setTableSize(e.target.value as TableSizeOption)}
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-white/20 bg-[#06090F] px-3.5 py-2 text-sm text-white focus:border-[var(--accent-cartridge,#38BDF8)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-cartridge,#38BDF8)]/40"
              >
                <option value="2">2 Players (Co-op Duo / Parent + 1)</option>
                <option value="3-4">3–4 Players (Family Dining Table)</option>
                <option value="5+">5+ Players (Full Tactical Squad)</option>
              </select>
            </div>

            {/* Preferred Cartridge */}
            <fieldset>
              <legend className="font-tactical text-sm font-bold uppercase tracking-wider text-slate-200">
                Preferred Opening Cartridge
              </legend>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                {(
                  [
                    ['lumenos-reset', 'Lumenos City: The Reset', 'Sydney Cyber-Noir • Native'],
                    ['vault-5e', '5E Dungeon Vault', 'Dragon Vault • 5E \u2192 Core6'],
                  ] as Array<[CartridgeId, string, string]>
                ).map(([id, title, sub]) => {
                  const selected = preferredCartridge === id;
                  return (
                    <label
                      key={id}
                      htmlFor={`cartridge-choice-${id}`}
                      className={`flex min-h-[56px] cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors ${
                        selected
                          ? 'border-[var(--accent-cartridge,#38BDF8)] bg-[var(--accent-cartridge,#38BDF8)]/15'
                          : 'border-white/15 bg-[#06090F] hover:border-white/30'
                      }`}
                    >
                      <input
                        id={`cartridge-choice-${id}`}
                        type="radio"
                        name="preferredCartridge"
                        value={id}
                        checked={selected}
                        onChange={() => setPreferredCartridge(id)}
                        className="mt-1 h-4 w-4 accent-[#38BDF8]"
                      />
                      <span>
                        <span className="block text-xs font-semibold text-white">{title}</span>
                        <span className="block font-mono text-[11px] text-slate-400">{sub}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <span className="font-mono text-[11px] text-slate-400">
                Local proof receipt • Zero network call
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 hover:border-white/30 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent-cartridge,#38BDF8)] px-5 py-2 font-tactical text-sm font-bold uppercase tracking-wider text-[#06090F] shadow-lg hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Generate Playtest Pass
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
};
