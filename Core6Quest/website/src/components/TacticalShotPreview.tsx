import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  Dices,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import {
  computeShotPreview,
  hasHybridFlankingRangeConflict,
} from '../engine/core6CombatMath';
import {
  getInitiativeSequence,
  resolveSimulatedTurn,
} from '../engine/enemyAiSimulator';
import type {
  CoverLevel,
  InitiativeMode,
  RangeBracket,
  TacticalShotPreviewProps,
  TacticalTurnLogEntry,
} from '../types/core6';

const COVER_OPTIONS: Array<{ value: CoverLevel; label: string; badge: string }> = [
  { value: 'none', label: 'None', badge: '+0 DC' },
  { value: 'barrier', label: 'Barrier Cover', badge: '+1 DC' },
  { value: 'high', label: 'High Cover', badge: '+2 DC' },
];

const RANGE_OPTIONS: Array<{ value: RangeBracket; label: string; bracket: string; badge: string }> = [
  { value: 'short', label: 'Short', bracket: '1–4 sq', badge: '+0 DC' },
  { value: 'medium', label: 'Medium', bracket: '5–8 sq', badge: '+1 DC' },
  { value: 'long', label: 'Long', bracket: '9–12 sq', badge: '+2 DC' },
];

const INITIATIVE_OPTIONS: Array<{ value: InitiativeMode; label: string; shortOrder: string }> = [
  { value: 'ALTERNATING', label: 'Alternating', shortOrder: 'HERO → ENEMY → HERO → ENEMY' },
  { value: 'HERO_AMBUSH', label: 'Hero Ambush', shortOrder: 'HERO → HERO → ENEMY' },
  { value: 'ENEMY_AMBUSH', label: 'Enemy Ambush', shortOrder: 'ENEMY → ENEMY → HERO' },
];

function formatTacticalDisplayText(text: string): string {
  return text
    .replace(/\bMELEE_BRUISER\b/g, 'Melee Bruiser')
    .replace(/\bRANGED_SNIPER\b/g, 'Ranged Sniper')
    .replace(/\bSUPPORT_CONTROLLER\b/g, 'Support Controller')
    .replace(/\bBOSS\b/g, 'Boss')
    .replace(/\s*->\s*/g, ' → ');
}

const SUCCESS_BUTTONS: Array<{ value: number; label: string }> = [
  { value: 0, label: '0' },
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
  { value: 5, label: '5+' },
];

function getFactionStyle(faction: TacticalTurnLogEntry['faction']): string {
  switch (faction) {
    case 'HERO':
      return 'border-sky-500/40 bg-sky-950/25 text-sky-200';
    case 'ENEMY':
      return 'border-red-500/40 bg-red-950/25 text-red-200';
    case 'AI_GM':
      return 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200';
    case 'SYSTEM':
    default:
      return 'border-slate-700 bg-[#06090F] text-slate-300';
  }
}

export function TacticalShotPreview({ cartridge }: TacticalShotPreviewProps) {
  const [targetSlot, setTargetSlot] = useState<'primary' | 'secondary'>('primary');
  const [cover, setCover] = useState<CoverLevel>(cartridge.enemy.defaultCover);
  const [flanking, setFlanking] = useState<boolean>(false);
  const [range, setRange] = useState<RangeBracket>(cartridge.enemy.defaultRange);
  const [initiativeMode, setInitiativeMode] = useState<InitiativeMode>('ALTERNATING');
  const [isNaturalSixCrit, setIsNaturalSixCrit] = useState<boolean>(false);
  const [isAllOnesFumble, setIsAllOnesFumble] = useState<boolean>(false);

  const [heroHp, setHeroHp] = useState<number>(cartridge.hero.hpCurrent);
  const [allyHp, setAllyHp] = useState<number>(cartridge.ally.hpCurrent);
  const [primaryEnemyHp, setPrimaryEnemyHp] = useState<number>(cartridge.enemy.hpCurrent);
  const [secondaryEnemyHp, setSecondaryEnemyHp] = useState<number>(
    cartridge.secondaryEnemy.hpCurrent,
  );
  const [encounterCleared, setEncounterCleared] = useState<boolean>(false);
  const [lastReportedSuccesses, setLastReportedSuccesses] = useState<number | null>(null);
  const [turnLogs, setTurnLogs] = useState<TacticalTurnLogEntry[]>([
    {
      id: `init-${cartridge.id}`,
      faction: 'AI_GM',
      actor: 'Core6 AI GM',
      headline: `${cartridge.encounterTitle} — Ready for Physical d6 Roll`,
      detail: cartridge.aiGmOpeningLine,
    },
  ]);

  // Reset tactical sandbox cleanly when the active cartridge switches
  useEffect(() => {
    setTargetSlot('primary');
    setCover(cartridge.enemy.defaultCover);
    setFlanking(false);
    setRange(cartridge.enemy.defaultRange);
    setInitiativeMode('ALTERNATING');
    setIsNaturalSixCrit(false);
    setIsAllOnesFumble(false);
    setHeroHp(cartridge.hero.hpMax);
    setAllyHp(cartridge.ally.hpMax);
    setPrimaryEnemyHp(cartridge.enemy.hpMax);
    setSecondaryEnemyHp(cartridge.secondaryEnemy.hpMax);
    setEncounterCleared(false);
    setLastReportedSuccesses(null);
    setTurnLogs([
      {
        id: `init-${cartridge.id}`,
        faction: 'AI_GM',
        actor: 'Core6 AI GM',
        headline: `${cartridge.encounterTitle} — Ready for Physical d6 Roll`,
        detail: cartridge.aiGmOpeningLine,
      },
    ]);
  }, [cartridge]);

  const activeEnemy = targetSlot === 'secondary' ? cartridge.secondaryEnemy : cartridge.enemy;

  const shotPreview = useMemo(
    () =>
      computeShotPreview({
        baseStatDice: cartridge.hero.stats.physical,
        disciplineBonusDice: cartridge.hero.primaryDiscipline.bonusDice,
        flanking,
        cover,
        range,
        defenderDodge: activeEnemy.dodgeCtBonus,
      }),
    [
      cartridge.hero.stats.physical,
      cartridge.hero.primaryDiscipline.bonusDice,
      flanking,
      cover,
      range,
      activeEnemy.dodgeCtBonus,
    ],
  );

  const hybridConflict = hasHybridFlankingRangeConflict(flanking, range);
  const initiativeSequence = getInitiativeSequence(initiativeMode);

  const handleResetEncounter = () => {
    setHeroHp(cartridge.hero.hpMax);
    setAllyHp(cartridge.ally.hpMax);
    setPrimaryEnemyHp(cartridge.enemy.hpMax);
    setSecondaryEnemyHp(cartridge.secondaryEnemy.hpMax);
    setEncounterCleared(false);
    setLastReportedSuccesses(null);
    setTurnLogs([
      {
        id: `reset-${cartridge.id}-${Date.now()}`,
        faction: 'AI_GM',
        actor: 'Core6 AI GM',
        headline: `${cartridge.encounterTitle} — Encounter Reset`,
        detail: cartridge.aiGmOpeningLine,
      },
    ]);
  };

  const handleTargetSwitch = (slot: 'primary' | 'secondary') => {
    setTargetSlot(slot);
    const chosen = slot === 'secondary' ? cartridge.secondaryEnemy : cartridge.enemy;
    setCover(chosen.defaultCover);
    setRange(chosen.defaultRange);
  };

  const handleReportSuccesses = (reportedSuccesses: number) => {
    // If previous encounter already ended in victory, automatically start fresh for continuous sandbox testing
    const startHeroHp = encounterCleared ? cartridge.hero.hpMax : heroHp;
    const startAllyHp = encounterCleared ? cartridge.ally.hpMax : allyHp;
    const startPrimaryHp = encounterCleared ? cartridge.enemy.hpMax : primaryEnemyHp;
    const startSecondaryHp = encounterCleared ? cartridge.secondaryEnemy.hpMax : secondaryEnemyHp;

    // Ensure selected target has HP if one enemy dropped while the other survived
    let effectiveSlot = targetSlot;
    if (effectiveSlot === 'primary' && startPrimaryHp === 0 && startSecondaryHp > 0) {
      effectiveSlot = 'secondary';
      setTargetSlot('secondary');
    } else if (effectiveSlot === 'secondary' && startSecondaryHp === 0 && startPrimaryHp > 0) {
      effectiveSlot = 'primary';
      setTargetSlot('primary');
    }

    const result = resolveSimulatedTurn({
      cartridge,
      shotPreview,
      reportedSuccesses,
      isNaturalSixCrit,
      isAllOnesFumble,
      initiativeMode,
      targetSlot: effectiveSlot,
      heroHpCurrent: startHeroHp,
      allyHpCurrent: startAllyHp,
      primaryEnemyHpCurrent: startPrimaryHp,
      secondaryEnemyHpCurrent: startSecondaryHp,
    });

    setLastReportedSuccesses(reportedSuccesses);
    setHeroHp(result.heroHpRemaining);
    setAllyHp(result.allyHpRemaining);
    setPrimaryEnemyHp(result.primaryEnemyHpRemaining);
    setSecondaryEnemyHp(result.secondaryEnemyHpRemaining);
    setEncounterCleared(result.encounterCleared);
    setTurnLogs(result.logs);
  };

  return (
    <section
      id="tactical-preview"
      aria-labelledby="tactical-preview-heading"
      className="tactical-grid-bg relative border-b border-slate-800/80 bg-[#06090F] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-cartridge)]">
              Zero Mental Math • Pure Tabletop Drama
            </p>
            <h2
              id="tactical-preview-heading"
              className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl"
            >
              Try a Live Turn: Pick Your Shot, Roll Real Dice
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Tap a target behind cover or at range—your phone tells you instantly how many dice to
              roll and what number hits. Roll physical d6s on your table, tap how many hits you
              got, and watch the bad guys strike back on their own.
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetEncounter}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-md border border-slate-700 bg-[#0B111B] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-slate-200 transition-colors hover:border-[var(--accent-cartridge)] hover:text-white lg:self-auto"
          >
            <RotateCcw className="h-4 w-4 shrink-0 text-[var(--accent-cartridge)]" aria-hidden="true" />
            Reset Encounter
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left 5 columns: Tactical Modifiers & Target Selector */}
          <div className="space-y-5 rounded-xl border border-slate-800 bg-[#0B111B]/95 p-5 sm:p-6 lg:col-span-5">
            {/* Target Enemy Selector */}
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-400">
                1. Target Selection ({cartridge.title})
              </span>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={targetSlot === 'primary'}
                  onClick={() => handleTargetSwitch('primary')}
                  className={`flex min-h-[48px] flex-col items-start justify-center rounded-lg border px-3.5 py-2 text-left transition-colors ${
                    targetSlot === 'primary'
                      ? 'border-[var(--accent-cartridge)] bg-[#121B2B] text-white'
                      : 'border-slate-800 bg-[#06090F] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span className="font-tactical text-sm font-bold uppercase tracking-wide">
                    {cartridge.enemy.name}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    HP {primaryEnemyHp}/{cartridge.enemy.hpMax} • DR {cartridge.enemy.dr}
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={targetSlot === 'secondary'}
                  onClick={() => handleTargetSwitch('secondary')}
                  className={`flex min-h-[48px] flex-col items-start justify-center rounded-lg border px-3.5 py-2 text-left transition-colors ${
                    targetSlot === 'secondary'
                      ? 'border-[var(--accent-cartridge)] bg-[#121B2B] text-white'
                      : 'border-slate-800 bg-[#06090F] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span className="font-tactical text-sm font-bold uppercase tracking-wide">
                    {cartridge.secondaryEnemy.name}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    HP {secondaryEnemyHp}/{cartridge.secondaryEnemy.hpMax} • Dodge +
                    {cartridge.secondaryEnemy.dodgeCtBonus} DC
                  </span>
                </button>
              </div>
            </div>

            {/* Cover Control */}
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-400">
                2. Target Cover
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {COVER_OPTIONS.map((opt) => {
                  const active = cover === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCover(opt.value)}
                      className={`flex min-h-[48px] flex-col items-center justify-center rounded-lg border px-2 py-2 text-center transition-colors ${
                        active
                          ? 'border-[var(--accent-cartridge)] bg-[#121B2B] text-white shadow-[0_0_16px_var(--cartridge-glow)]'
                          : 'border-slate-800 bg-[#06090F] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span className="font-tactical text-xs font-bold uppercase tracking-wide sm:text-sm">
                        {opt.label}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--accent-cartridge)]">
                        {opt.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Range Bracket Control */}
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-400">
                3. Range Bracket
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {RANGE_OPTIONS.map((opt) => {
                  const active = range === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRange(opt.value)}
                      className={`flex min-h-[48px] flex-col items-center justify-center rounded-lg border px-2 py-2 text-center transition-colors ${
                        active
                          ? 'border-[var(--accent-cartridge)] bg-[#121B2B] text-white shadow-[0_0_16px_var(--cartridge-glow)]'
                          : 'border-slate-800 bg-[#06090F] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span className="font-tactical text-xs font-bold uppercase tracking-wide sm:text-sm">
                        {opt.label}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">{opt.bracket}</span>
                      <span className="font-mono text-[11px] text-[var(--accent-cartridge)]">
                        {opt.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Flanking Toggle */}
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-400">
                4. Squad Flanking Bonus
              </span>
              <button
                type="button"
                aria-pressed={flanking}
                onClick={() => setFlanking((prev) => !prev)}
                className={`mt-2 flex min-h-[48px] w-full items-center justify-between rounded-lg border px-4 py-2.5 text-left transition-colors ${
                  flanking
                    ? 'border-[var(--accent-cartridge)] bg-[#121B2B] text-white shadow-[0_0_16px_var(--cartridge-glow)]'
                    : 'border-slate-800 bg-[#06090F] text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Swords className="h-4 w-4 shrink-0 text-[var(--accent-cartridge)]" aria-hidden="true" />
                  <div>
                    <div className="font-tactical text-sm font-bold uppercase tracking-wide">
                      Flanking Position
                    </div>
                    <div className="text-xs text-slate-400">
                      Trap them between two Heroes for a bonus die (+3d6 max bonus)
                    </div>
                  </div>
                </div>
                <span className="shrink-0 rounded border border-slate-700 bg-[#06090F] px-2.5 py-1 font-mono text-xs font-bold text-[var(--accent-cartridge)]">
                  {flanking ? '+1d6 ACTIVE' : '+0d6'}
                </span>
              </button>

              {hybridConflict && (
                <div
                  role="note"
                  className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/30 px-3 py-2 text-xs text-amber-200"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                  <span>
                    <strong>Hybrid Tactical Sim:</strong> Flanking (+1d6) applies to melee attacks;
                    Range Bracket applies to ranged shots.
                  </span>
                </div>
              )}
            </div>

            {/* Initiative / Ambush Override */}
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-400">
                5. Initiative / Ambush Mode
              </span>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {INITIATIVE_OPTIONS.map((opt) => {
                  const active = initiativeMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setInitiativeMode(opt.value)}
                      className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg border px-2.5 py-2 text-center transition-colors ${
                        active
                          ? 'border-[var(--accent-cartridge)] bg-[#121B2B] text-white'
                          : 'border-slate-800 bg-[#06090F] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span className="font-tactical text-xs font-bold uppercase tracking-wide">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Explicit Crit / Fumble Edge-Case Toggles */}
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-400">
                6. Physical Dice Edge-Case Sim (Optional)
              </span>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={isNaturalSixCrit}
                  onClick={() => {
                    setIsNaturalSixCrit((prev) => {
                      const next = !prev;
                      if (next) setIsAllOnesFumble(false);
                      return next;
                    });
                  }}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition-colors ${
                    isNaturalSixCrit
                      ? 'border-emerald-400 bg-emerald-950/40 text-emerald-200'
                      : 'border-slate-800 bg-[#06090F] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  2+ Natural 6s (Crit)
                </button>

                <button
                  type="button"
                  aria-pressed={isAllOnesFumble}
                  onClick={() => {
                    setIsAllOnesFumble((prev) => {
                      const next = !prev;
                      if (next) setIsNaturalSixCrit(false);
                      return next;
                    });
                  }}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition-colors ${
                    isAllOnesFumble
                      ? 'border-red-400 bg-red-950/40 text-red-200'
                      : 'border-slate-800 bg-[#06090F] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  All 1s (Fumble)
                </button>
              </div>
            </div>
          </div>

          {/* Right 7 columns: Prominent HUD Callout + Physical d6 Success Buttons + Deterministic Enemy AI Log */}
          <div className="flex flex-col gap-5 lg:col-span-7">
            {/* Primary HUD Readout */}
            <div className="rounded-xl border border-[var(--cartridge-border)] bg-[#0B111B] p-5 shadow-[0_0_40px_var(--cartridge-glow)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Crosshair
                    className="h-5 w-5 shrink-0 text-[var(--accent-cartridge)]"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
                    {cartridge.hero.name} vs {activeEnemy.name}
                  </span>
                </div>
                <span className="rounded border border-slate-700 bg-[#06090F] px-2.5 py-1 font-mono text-[11px] text-slate-300">
                  1s Always Miss • 6s Always Hit
                </span>
              </div>

              <div className="mt-4 rounded-lg border border-slate-800 bg-[#06090F] px-4 py-4 sm:px-6">
                <p
                  data-testid="shot-preview-callout"
                  className="font-mono text-2xl font-bold tracking-tight text-white sm:text-3xl"
                >
                  {shotPreview.calloutText}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-800/80 pt-3.5 sm:grid-cols-2">
                  <div>
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Dice Pool Breakdown
                    </span>
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {shotPreview.diceBreakdown.map((item) => (
                        <li
                          key={item.label}
                          className="rounded border border-slate-700/80 bg-[#121B2B] px-2 py-0.5 font-mono text-xs text-slate-200"
                        >
                          {item.label}: <strong className="text-white">{item.value}</strong>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Combat Target (DC) Breakdown
                    </span>
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {shotPreview.dcBreakdown.map((item) => (
                        <li
                          key={item.label}
                          className="rounded border border-slate-700/80 bg-[#121B2B] px-2 py-0.5 font-mono text-xs text-slate-200"
                        >
                          {item.label}:{' '}
                          <strong className="text-[var(--accent-cartridge)]">{item.value}</strong>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Initiative Sequence Strip */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Turn Order:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {initiativeSequence.map((slot, idx) => (
                    <span
                      key={`${slot}-${idx}`}
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] font-bold ${
                        slot === 'HERO'
                          ? 'border-sky-500/40 bg-sky-950/40 text-sky-200'
                          : 'border-red-500/40 bg-red-950/40 text-red-200'
                      }`}
                    >
                      {slot}
                    </span>
                  ))}
                </div>
              </div>

              {/* Physical d6 Successes Input Bar */}
              <div className="mt-5 border-t border-slate-800/80 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Dices
                      className="h-4 w-4 shrink-0 text-[var(--accent-cartridge)]"
                      aria-hidden="true"
                    />
                    <span className="font-tactical text-sm font-bold uppercase tracking-wider text-white">
                      Physical d6 Successes (Roll at Table, Tap Outcome)
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    Each success = 1 hit (minus Target DR {activeEnemy.dr})
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {SUCCESS_BUTTONS.map((btn) => {
                    const isSelected = lastReportedSuccesses === btn.value;
                    return (
                      <button
                        key={btn.label}
                        type="button"
                        onClick={() => handleReportSuccesses(btn.value)}
                        className={`inline-flex min-h-[48px] items-center justify-center rounded-lg border font-mono text-base font-bold transition-colors ${
                          isSelected
                            ? 'border-[var(--accent-cartridge)] bg-[var(--accent-cartridge)] text-[#06090F] shadow-[0_0_20px_var(--cartridge-glow)]'
                            : 'border-slate-700 bg-[#06090F] text-white hover:border-[var(--accent-cartridge)] hover:bg-[#121B2B]'
                        }`}
                      >
                        {btn.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Live Squad & Enemy Combat State Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-800 bg-[#0B111B] p-3">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-sky-300">
                  <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Hero
                </div>
                <div className="mt-1 truncate text-xs font-semibold text-white">
                  {cartridge.hero.name}
                </div>
                <div className="mt-1 font-mono text-sm font-bold text-emerald-300">
                  {heroHp}/{cartridge.hero.hpMax} HP
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0B111B] p-3">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-amber-300">
                  <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Ally
                </div>
                <div className="mt-1 truncate text-xs font-semibold text-white">
                  {cartridge.ally.name}
                </div>
                <div className="mt-1 font-mono text-sm font-bold text-emerald-300">
                  {allyHp}/{cartridge.ally.hpMax} HP
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0B111B] p-3">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-red-300">
                  <Swords className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Primary
                </div>
                <div className="mt-1 truncate text-xs font-semibold text-white">
                  {cartridge.enemy.name}
                </div>
                <div className="mt-1 font-mono text-sm font-bold text-red-300">
                  {primaryEnemyHp}/{cartridge.enemy.hpMax} HP
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0B111B] p-3">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-red-300">
                  <Swords className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Support
                </div>
                <div className="mt-1 truncate text-xs font-semibold text-white">
                  {cartridge.secondaryEnemy.name}
                </div>
                <div className="mt-1 font-mono text-sm font-bold text-red-300">
                  {secondaryEnemyHp}/{cartridge.secondaryEnemy.hpMax} HP
                </div>
              </div>
            </div>

            {/* Deterministic Enemy AI Retaliation & Combat State Log */}
            <div className="rounded-xl border border-slate-800 bg-[#0B111B] p-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <h3 className="font-tactical text-base font-bold uppercase tracking-wider text-white">
                  Live Story &amp; Enemy Counter-Attack Feed
                </h3>
                {encounterCleared && (
                  <span className="rounded-full border border-emerald-400/50 bg-emerald-950/60 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                    Scar Unlocked: {cartridge.victoryScar}
                  </span>
                )}
              </div>

              <div aria-live="polite" className="mt-4 space-y-3">
                {turnLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-lg border px-4 py-3 ${getFactionStyle(entry.faction)}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider">
                        [{entry.faction}] {entry.actor}
                      </span>
                    </div>
                    <p className="mt-1 font-tactical text-base font-bold text-white">
                      {formatTacticalDisplayText(entry.headline)}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-200">
                      {formatTacticalDisplayText(entry.detail)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
