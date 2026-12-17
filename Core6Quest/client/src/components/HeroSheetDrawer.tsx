import React, { useEffect, useId, useRef, useState } from 'react';
import type { Hero, HeroUpdatePatch } from '@core6/shared-types';
import { Lock, Save, X, Shield } from 'lucide-react';

interface HeroSheetDrawerProps {
  open: boolean;
  hero: Hero | undefined;
  canEdit: boolean;
  onClose: () => void;
  onSavePatch: (heroId: string, patch: HeroUpdatePatch) => Promise<void>;
  busy: boolean;
}

export function HeroSheetDrawer({
  open,
  hero,
  canEdit,
  onClose,
  onSavePatch,
  busy,
}: HeroSheetDrawerProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [hpCurrent, setHpCurrent] = useState(0);
  const [xpTotal, setXpTotal] = useState(0);
  const [luckTokens, setLuckTokens] = useState(3);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (hero) {
      setHpCurrent(hero.hpCurrent);
      setXpTotal(hero.xpTotal);
      setLuckTokens(hero.luckTokens);
      setNotes(hero.notes);
    }
  }, [hero]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!hero) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    await onSavePatch(hero.id, { hpCurrent, xpTotal, luckTokens, notes });
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={onClose}
      data-testid="hero-sheet-drawer"
      className="max-h-[88vh] w-[min(94vw,560px)] rounded-2xl shadow-2xl open:flex open:flex-col"
    >
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#080d1a] px-4 py-3">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-cyan-400" />
          <div>
            <h1 id={titleId} className="text-sm font-extrabold text-white">
              {hero.name} — Core6 Hero Sheet
            </h1>
            <p className="text-[11px] text-slate-400">
              {hero.archetype} • Rules Locked, State Editable
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close Hero Sheet"
          onClick={() => dialogRef.current?.close()}
          className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-4 overflow-y-auto p-4 text-xs">
        {/* Locked Rules Strip */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-400">
            <Lock className="h-3.5 w-3.5" />
            <span>Locked Core6 Engine Formulas</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-slate-950 p-2">
              <div className="text-[10px] text-slate-400">PHYSICAL</div>
              <div className="font-mono text-base font-extrabold text-white">{hero.stats.physical}</div>
            </div>
            <div className="rounded-lg bg-slate-950 p-2">
              <div className="text-[10px] text-slate-400">MENTAL</div>
              <div className="font-mono text-base font-extrabold text-white">{hero.stats.mental}</div>
            </div>
            <div className="rounded-lg bg-slate-950 p-2">
              <div className="text-[10px] text-slate-400">SOCIAL</div>
              <div className="font-mono text-base font-extrabold text-white">{hero.stats.social}</div>
            </div>
          </div>
          <p className="mt-2 font-mono text-[11px] text-slate-300">
            Base CT 4+ • Melee {hero.meleeDice}d6 • Ranged {hero.rangedDice}d6 • Move {hero.moveRange} • DR {hero.dr.physical}
          </p>
        </div>

        {/* Editable State Fields */}
        <div className="grid grid-cols-3 gap-2">
          <label className="block">
            <span className="font-semibold text-slate-300">HP (Max {hero.hpMax})</span>
            <input
              type="number"
              min={0}
              max={hero.hpMax}
              disabled={!canEdit}
              value={hpCurrent}
              onChange={(e) => setHpCurrent(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-white disabled:opacity-50"
            />
          </label>
          <label className="block">
            <span className="font-semibold text-slate-300">XP Total</span>
            <input
              type="number"
              min={0}
              disabled={!canEdit}
              value={xpTotal}
              onChange={(e) => setXpTotal(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-white disabled:opacity-50"
            />
          </label>
          <label className="block">
            <span className="font-semibold text-slate-300">Luck Tokens</span>
            <input
              type="number"
              min={0}
              max={6}
              disabled={!canEdit}
              value={luckTokens}
              onChange={(e) => setLuckTokens(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-white disabled:opacity-50"
            />
          </label>
        </div>

        {/* Influence, Consumables, Scars */}
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
            <p className="font-bold text-amber-300">Influence Currency</p>
            <p className="mt-1 font-mono text-slate-200">
              Public: {hero.influencePublic} • Underworld: {hero.influenceUnderworld}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
            <p className="font-bold text-emerald-300">Consumables</p>
            <p className="mt-1 text-slate-300">
              {hero.consumables.length > 0 ? hero.consumables.join(', ') : 'None yet'}
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
          <p className="font-bold text-rose-300">Scars & Keywords</p>
          {hero.scars.length > 0 ? (
            <ul className="mt-1 space-y-1">
              {hero.scars.map((s) => (
                <li key={s.id} className="text-slate-200">
                  <strong>{s.title}</strong> — {s.boon}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-slate-400">Earned scars appear here after major battles.</p>
          )}
        </div>

        <label className="block">
          <span className="font-semibold text-slate-300">Player Notes</span>
          <textarea
            rows={3}
            disabled={!canEdit}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white disabled:opacity-50"
          />
        </label>

        {canEdit && (
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-lg border border-slate-700 px-3 py-1.5 font-semibold text-slate-300 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-1.5 font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" />
              Save Hero State
            </button>
          </div>
        )}
      </form>
    </dialog>
  );
}
