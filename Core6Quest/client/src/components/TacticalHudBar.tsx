import React, { useState } from 'react';
import type { CombatActionType, CombatUnit, Hero, ShotPreview } from '@core6/shared-types';
import { assetUrl } from '../utils/assetUrl';
import {
  Crosshair,
  Footprints,
  Shield,
  Eye,
  HeartPulse,
  SkipForward,
  Dices,
  AlertTriangle,
} from 'lucide-react';

interface TacticalHudBarProps {
  myHero: Hero | undefined;
  selectedUnit: CombatUnit | null;
  targetUnit: CombatUnit | null;
  actionMode: 'MOVE' | 'ATTACK';
  attackMode: 'MELEE' | 'RANGED';
  shotPreview: ShotPreview | null;
  recentLogs: Array<{ id: string; summary: string; faction: string }>;
  onChangeActionMode: (mode: 'MOVE' | 'ATTACK') => void;
  onChangeAttackMode: (mode: 'MELEE' | 'RANGED') => void;
  onHeroAction: (action: CombatActionType | 'END_TURN') => void;
  onSubmitRoll: (opts: { successes: number; naturalSixes: number; allOnesOnTwoPlus: boolean }) => void;
  busy: boolean;
}

export function TacticalHudBar({
  myHero,
  selectedUnit,
  targetUnit,
  actionMode,
  attackMode,
  shotPreview,
  recentLogs,
  onChangeActionMode,
  onChangeAttackMode,
  onHeroAction,
  onSubmitRoll,
  busy,
}: TacticalHudBarProps) {
  const [doubleSixes, setDoubleSixes] = useState(false);

  const lastLog = recentLogs[recentLogs.length - 1];

  return (
    <section
      data-testid="tactical-hud-bar"
      className="border-t border-slate-800 bg-[#080d1a] px-3 py-2.5 text-xs"
    >
      {/* Latest Reconciled Event Ticker */}
      {lastLog && (
        <div
          data-testid="latest-combat-log"
          className="mb-2 flex items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-950/90 px-2.5 py-1 text-[11px] text-slate-300"
        >
          <span className="line-clamp-1">
            <strong className={lastLog.faction === 'ENEMY' ? 'text-rose-400' : 'text-cyan-300'}>
              [{lastLog.faction}]
            </strong>{' '}
            {lastLog.summary}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Hero Status + Action Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {selectedUnit ? (
            <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5">
              {myHero?.portraitAsset && (
                <img
                  src={assetUrl(myHero.portraitAsset)}
                  alt={selectedUnit.name}
                  className="h-8 w-8 rounded-md object-cover"
                />
              )}
              <div>
                <p className="font-bold text-white">{selectedUnit.name}</p>
                <p className="font-mono text-[11px] text-cyan-300">
                  HP {selectedUnit.hp}/{selectedUnit.maxHp} • AP {selectedUnit.ap}/{selectedUnit.maxAp}
                  {myHero ? ` • Luck ${myHero.luckTokens}` : ''}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-slate-400">
              Select your Hero on the 3D grid
            </div>
          )}

          {/* Core6 Action Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="action-move-btn"
              disabled={!selectedUnit || busy}
              onClick={() => onChangeActionMode('MOVE')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 font-bold transition disabled:opacity-40 ${
                actionMode === 'MOVE'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400/50'
              }`}
            >
              <Footprints className="h-3.5 w-3.5" />
              <span>MOVE</span>
            </button>

            <button
              type="button"
              data-testid="action-attack-btn"
              disabled={!selectedUnit || busy}
              onClick={() => onChangeActionMode('ATTACK')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 font-bold transition disabled:opacity-40 ${
                actionMode === 'ATTACK'
                  ? 'bg-rose-500 text-white'
                  : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-rose-400/50'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>ATTACK</span>
            </button>

            <button
              type="button"
              disabled={!selectedUnit || busy}
              onClick={() => onHeroAction('ACTIVE_DEFENCE')}
              className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 font-semibold text-slate-200 hover:border-cyan-400/50 disabled:opacity-40"
              title="+1 CT Defence until next turn (1 Major AP)"
            >
              <Shield className="h-3.5 w-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Guard</span>
            </button>

            <button
              type="button"
              disabled={!selectedUnit || busy}
              onClick={() => onHeroAction('OVERWATCH')}
              className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 font-semibold text-slate-200 hover:border-amber-400/50 disabled:opacity-40"
              title="Ready Overwatch trigger (1 AP)"
            >
              <Eye className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Overwatch</span>
            </button>

            <button
              type="button"
              disabled={!selectedUnit || busy}
              onClick={() => onHeroAction('TRAUMA_KIT')}
              className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 font-semibold text-slate-200 hover:border-emerald-400/50 disabled:opacity-40"
              title="Heal +2 HP immediately (1 Minor AP)"
            >
              <HeartPulse className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Trauma Kit</span>
            </button>

            <button
              type="button"
              data-testid="end-turn-btn"
              disabled={busy}
              onClick={() => onHeroAction('END_TURN')}
              className="flex items-center gap-1 rounded-md border border-amber-500/50 bg-amber-950/50 px-2.5 py-1.5 font-bold text-amber-200 hover:bg-amber-900/60 disabled:opacity-40"
            >
              <SkipForward className="h-3.5 w-3.5" />
              <span>END TURN</span>
            </button>
          </div>
        </div>

        {/* Live Shot Preview + Physical d6 Success Picker */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-cyan-500/35 bg-slate-950/90 px-3 py-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="mode-melee-btn"
              onClick={() => onChangeAttackMode('MELEE')}
              className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                attackMode === 'MELEE' ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Melee
            </button>
            <button
              type="button"
              data-testid="mode-ranged-btn"
              onClick={() => onChangeAttackMode('RANGED')}
              className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                attackMode === 'RANGED' ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Ranged
            </button>
          </div>

          {shotPreview && targetUnit ? (
            <>
              <div className="border-l border-slate-800 pl-2">
                <p
                  data-testid="live-shot-preview"
                  className="font-mono text-xs font-extrabold tracking-wide text-cyan-300"
                >
                  {shotPreview.breakdownText}
                </p>
                <p className="max-w-[240px] truncate text-[10px] text-slate-400">
                  vs {targetUnit.name} •{' '}
                  {shotPreview.modifiers.length > 0 ? shotPreview.modifiers.join(', ') : 'Clear Shot'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 border-l border-slate-800 pl-2">
                <Dices className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-[11px] font-semibold text-slate-300">Physical d6 Hits:</span>
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    data-testid={`roll-hits-${n}`}
                    disabled={busy}
                    onClick={() =>
                      onSubmitRoll({
                        successes: n,
                        naturalSixes: doubleSixes ? Math.max(2, n) : 0,
                        allOnesOnTwoPlus: false,
                      })
                    }
                    className="rounded border border-cyan-500/40 bg-cyan-950/60 px-2 py-1 font-mono text-xs font-bold text-cyan-100 hover:bg-cyan-500 hover:text-slate-950 disabled:opacity-40"
                  >
                    {n === 5 ? '5+' : n}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setDoubleSixes((v) => !v)}
                  className={`rounded border px-1.5 py-1 text-[10px] font-bold ${
                    doubleSixes
                      ? 'border-amber-400 bg-amber-500 text-slate-950'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                  title="Toggle if physical dice rolled 2+ natural 6s (Critical Hit)"
                >
                  2×6 Crit
                </button>
                <button
                  type="button"
                  data-testid="roll-fumble-btn"
                  disabled={busy}
                  onClick={() => onSubmitRoll({ successes: 0, naturalSixes: 0, allOnesOnTwoPlus: true })}
                  className="inline-flex items-center gap-0.5 rounded border border-rose-500/40 bg-rose-950/60 px-1.5 py-1 text-[10px] font-bold text-rose-200 hover:bg-rose-800 disabled:opacity-40"
                >
                  <AlertTriangle className="h-3 w-3" />
                  1s
                </button>
              </div>
            </>
          ) : (
            <span className="text-[11px] text-slate-400">
              Tap an Enemy unit on the 3D grid for live Dice Pool & DC preview
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
