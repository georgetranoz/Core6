import { useRef } from 'react';
import { Cpu, Flame, Layers, Shield, Sparkles, Swords, Users } from 'lucide-react';
import { CARTRIDGE_LIST } from '../data/cartridges';
import type {
  CartridgeConfig,
  CartridgeId,
  CartridgeSwitcherProps,
  EnemyAIArchetype,
} from '../types/core6';

function formatEnemyArchetype(archetype: EnemyAIArchetype): string {
  switch (archetype) {
    case 'MELEE_BRUISER':
      return 'Melee Bruiser';
    case 'RANGED_SNIPER':
      return 'Ranged Sniper';
    case 'SUPPORT_CONTROLLER':
      return 'Support Controller';
    case 'BOSS':
      return 'Boss';
  }
}

function formatArrows(text: string): string {
  return text.replace(/\s*->\s*/g, ' → ');
}

function CartridgeConversionCallout({ cartridge }: { cartridge: CartridgeConfig }) {
  if (cartridge.id === 'vault-5e') {
    return (
      <div className="rounded-lg border border-amber-500/35 bg-amber-950/20 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-amber-300">
            Play 5E Adventures With Zero Prep
          </span>
          <span className="rounded border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-200">
            No 300-Page Rulebook Required
          </span>
        </div>
        <dl className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
          <div className="rounded border border-slate-800 bg-[#06090F]/80 px-3 py-2">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Bring Stories You Already Own
            </dt>
            <dd className="mt-0.5 font-medium text-slate-100">
              Drop in any classic fantasy adventure PDF and the bad guys run themselves automatically
            </dd>
          </div>
          <div className="rounded border border-slate-800 bg-[#06090F]/80 px-3 py-2">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Fast d6 Action — Same Magic
            </dt>
            <dd className="mt-0.5 font-medium text-slate-100">
              Skip d20 math, spell slots, and flipping monster books—keep the epic dragons and stealthy traps
            </dd>
          </div>
        </dl>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-sky-500/30 bg-sky-950/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-sky-300">
          Ready Right Out of the Box
        </span>
        <span className="rounded border border-sky-400/40 bg-sky-400/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-200">
          Immediate Family Table Launch
        </span>
      </div>
      <dl className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
        <div className="rounded border border-slate-800 bg-[#06090F]/80 px-3 py-2">
          <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
            Zero Board Setup
          </dt>
          <dd className="mt-0.5 font-medium text-slate-100">
            Rain-slicked Sydney streets, cover barriers, and overwatch traps load on every phone in seconds
          </dd>
        </div>
        <div className="rounded border border-slate-800 bg-[#06090F]/80 px-3 py-2">
          <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
            Your Choices Stick
          </dt>
          <dd className="mt-0.5 font-medium text-slate-100">
            Rivals remember who broke them—every scar and alliance shapes next week&apos;s session
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function CartridgeSwitcher({
  activeCartridgeId,
  onSelectCartridge,
}: CartridgeSwitcherProps) {
  const tabRefs = useRef<Record<CartridgeId, HTMLButtonElement | null>>({
    'lumenos-reset': null,
    'vault-5e': null,
  });

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let targetIndex: number | null = null;
    if (e.key === 'ArrowRight') {
      targetIndex = (currentIndex + 1) % CARTRIDGE_LIST.length;
    } else if (e.key === 'ArrowLeft') {
      targetIndex = (currentIndex - 1 + CARTRIDGE_LIST.length) % CARTRIDGE_LIST.length;
    } else if (e.key === 'Home') {
      targetIndex = 0;
    } else if (e.key === 'End') {
      targetIndex = CARTRIDGE_LIST.length - 1;
    }

    if (targetIndex !== null) {
      e.preventDefault();
      const targetCartridge = CARTRIDGE_LIST[targetIndex];
      onSelectCartridge(targetCartridge.id);
      tabRefs.current[targetCartridge.id]?.focus();
    }
  };

  return (
    <section
      id="cartridges"
      aria-labelledby="cartridges-heading"
      className="relative border-b border-slate-800/80 bg-[#0B111B] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header + Accessible Tablist */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-cartridge)]">
              One Game Engine • Endless Worlds
            </p>
            <h2
              id="cartridges-heading"
              className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl"
            >
              Swap Worlds Like Game Cartridges.
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Think of Core6 Quest as your console—every adventure is a new cartridge. Play
              rain-slicked Sydney cyberpunk tonight or drop in a classic fantasy dungeon tomorrow;
              the look, music, monsters, and battle boards transform instantly while the rules stay
              effortless.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Core6 Campaign Cartridges"
            className="flex flex-nowrap items-stretch gap-2 overflow-x-auto rounded-xl border border-slate-800 bg-[#06090F] p-1.5"
          >
            {CARTRIDGE_LIST.map((cartridge, index) => {
              const isSelected = cartridge.id === activeCartridgeId;
              const tabId = `cartridge-tab-${cartridge.id}`;
              const panelId = `cartridge-panel-${cartridge.id}`;
              const isVault = cartridge.id === 'vault-5e';

              return (
                <button
                  key={cartridge.id}
                  id={tabId}
                  ref={(el) => {
                    tabRefs.current[cartridge.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={panelId}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => onSelectCartridge(cartridge.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={`cartridge-tab flex min-h-[48px] flex-none items-center gap-2.5 rounded-lg px-4 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'bg-[#121B2B] text-white'
                      : 'text-slate-400 hover:bg-[#0D131F] hover:text-slate-200'
                  }`}
                >
                  {isVault ? (
                    <Flame
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? 'text-[var(--accent-cartridge)]' : 'text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                  ) : (
                    <Cpu
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? 'text-[var(--accent-cartridge)]' : 'text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <div className="flex flex-col">
                    <span className="font-tactical text-sm font-bold uppercase tracking-[0.06em] sm:text-base">
                      {cartridge.title}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      {cartridge.sourceLabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cartridge Tab Panels */}
        <div className="mt-10">
          {CARTRIDGE_LIST.map((cartridge) => {
            const isSelected = cartridge.id === activeCartridgeId;
            const tabId = `cartridge-tab-${cartridge.id}`;
            const panelId = `cartridge-panel-${cartridge.id}`;

            return (
              <div
                key={cartridge.id}
                id={panelId}
                role="tabpanel"
                aria-labelledby={tabId}
                hidden={!isSelected}
                tabIndex={isSelected ? 0 : undefined}
              >
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
                  {/* Left 7 columns: 3D Diorama Screenshot + Encounter Brief + Conversion Proof */}
                  <div className="space-y-5 lg:col-span-7">
                    <figure className="overflow-hidden rounded-xl border border-slate-800 bg-[#06090F] shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#121B2B]/90 px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full bg-[var(--accent-cartridge)]"
                            aria-hidden="true"
                          />
                          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
                            {formatArrows(cartridge.subtitle)}
                          </span>
                        </div>
                        <span className="rounded-full border border-[var(--cartridge-border)] bg-[var(--cartridge-glow)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                          {cartridge.conversionBadge}
                        </span>
                      </div>

                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#06090F]">
                        <img
                          src={cartridge.dioramaImage}
                          alt={cartridge.dioramaAlt}
                          width={1376}
                          height={768}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <figcaption className="border-t border-slate-800/80 bg-[#0B111B] px-4 py-3 text-xs text-slate-300">
                        <span className="font-mono font-semibold uppercase tracking-wider text-[var(--accent-cartridge)]">
                          AI GM Opening:{' '}
                        </span>
                        &ldquo;{cartridge.aiGmOpeningLine}&rdquo;
                      </figcaption>
                    </figure>

                    <div className="rounded-xl border border-slate-800 bg-[#121B2B]/70 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-tactical text-xl font-bold uppercase tracking-wide text-white">
                          {cartridge.encounterTitle}
                        </h3>
                        <span className="rounded border border-slate-700 bg-[#06090F] px-2.5 py-1 font-mono text-xs text-slate-200">
                          {cartridge.recommendedXpBand}
                        </span>
                      </div>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                        {cartridge.encounterBrief}
                      </p>

                      <div className="mt-4">
                        <CartridgeConversionCallout cartridge={cartridge} />
                      </div>
                    </div>
                  </div>

                  {/* Right 5 columns: Hero [3,2,2] + Scar Card, Ally Card, Enemy AI Threat Card */}
                  <div className="space-y-4 lg:col-span-5">
                    {/* Hero Card */}
                    <article className="rounded-xl border border-slate-800 bg-[#121B2B]/85 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <Shield
                              className="h-4 w-4 shrink-0 text-[var(--accent-cartridge)]"
                              aria-hidden="true"
                            />
                            <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--accent-cartridge)]">
                              Your Hero • Ready in Seconds
                            </span>
                          </div>
                          <h3 className="mt-1 font-display text-xl font-bold text-white">
                            {cartridge.hero.name}
                          </h3>
                          <p className="text-xs text-slate-400">{cartridge.hero.archetype}</p>
                        </div>
                        <span className="rounded border border-slate-700 bg-[#06090F] px-2.5 py-1 font-mono text-xs font-semibold text-emerald-300">
                          HP {cartridge.hero.hpMax}/{cartridge.hero.hpMax} • AP {cartridge.hero.apMax}
                        </span>
                      </div>

                      <dl className="mt-4 grid grid-cols-3 gap-2 text-center font-mono text-xs">
                        <div className="rounded-md border border-slate-800 bg-[#06090F] p-2">
                          <dt className="text-[10px] uppercase text-slate-400">Physical</dt>
                          <dd className="mt-0.5 text-base font-bold text-white">
                            {cartridge.hero.stats.physical}d6
                          </dd>
                          <dd className="text-[10px] text-slate-400">
                            CT {cartridge.hero.ct.physical}+
                          </dd>
                        </div>
                        <div className="rounded-md border border-slate-800 bg-[#06090F] p-2">
                          <dt className="text-[10px] uppercase text-slate-400">Mental</dt>
                          <dd className="mt-0.5 text-base font-bold text-white">
                            {cartridge.hero.stats.mental}d6
                          </dd>
                          <dd className="text-[10px] text-slate-400">
                            CT {cartridge.hero.ct.mental}+
                          </dd>
                        </div>
                        <div className="rounded-md border border-slate-800 bg-[#06090F] p-2">
                          <dt className="text-[10px] uppercase text-slate-400">Social</dt>
                          <dd className="mt-0.5 text-base font-bold text-white">
                            {cartridge.hero.stats.social}d6
                          </dd>
                          <dd className="text-[10px] text-slate-400">
                            CT {cartridge.hero.ct.social}+
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-3 flex flex-wrap gap-2 font-mono text-[11px] text-slate-200">
                        <span className="rounded border border-slate-700 bg-[#06090F] px-2.5 py-1">
                          Discipline: {cartridge.hero.primaryDiscipline.name} (+
                          {cartridge.hero.primaryDiscipline.bonusDice}d6)
                        </span>
                        <span className="rounded border border-slate-700 bg-[#06090F] px-2.5 py-1">
                          DR {cartridge.hero.dr} • Move {cartridge.hero.moveRange} sq • Luck{' '}
                          {cartridge.hero.luckTokens}
                        </span>
                      </div>

                      {/* Persistent Scar Keyword Card */}
                      <div className="mt-4 rounded-lg border border-[var(--cartridge-border)] bg-[#06090F]/90 p-3.5">
                        <div className="flex items-center gap-2">
                          <Sparkles
                            className="h-4 w-4 shrink-0 text-[var(--accent-cartridge)]"
                            aria-hidden="true"
                          />
                          <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                            Scar Keyword: {cartridge.hero.scarKeyword.title}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                          <strong className="text-emerald-300">Boon:</strong>{' '}
                          {cartridge.hero.scarKeyword.boon}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                          <strong className="text-amber-300">Thread:</strong>{' '}
                          {cartridge.hero.scarKeyword.burden}
                        </p>
                      </div>
                    </article>

                    {/* Ally Card */}
                    <article className="rounded-xl border border-slate-800 bg-[#121B2B]/65 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
                          <h3 className="font-tactical text-base font-bold uppercase tracking-wide text-white">
                            Squadmate: {cartridge.ally.name}
                          </h3>
                        </div>
                        <span className="font-mono text-xs text-slate-300">
                          HP {cartridge.ally.hpCurrent}/{cartridge.ally.hpMax} • DR {cartridge.ally.dr}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-300">{cartridge.ally.status}</p>
                    </article>

                    {/* Enemy Threat Card */}
                    <article className="rounded-xl border border-red-900/50 bg-[#121B2B]/85 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <Swords className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                            <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-red-300">
                              {cartridge.enemy.threatTier} • {formatEnemyArchetype(cartridge.enemy.aiArchetype)}
                            </span>
                          </div>
                          <h3 className="mt-1 font-display text-lg font-bold text-white">
                            {cartridge.enemy.name}
                          </h3>
                          <p className="text-xs text-slate-400">
                            {cartridge.enemy.faction} • Paired with {cartridge.secondaryEnemy.name} (
                            {formatEnemyArchetype(cartridge.secondaryEnemy.aiArchetype)})
                          </p>
                        </div>
                        <span className="rounded border border-red-500/40 bg-red-950/50 px-2.5 py-1 font-mono text-xs font-semibold text-red-200">
                          HP {cartridge.enemy.hpMax} • {cartridge.enemy.attackDice}d6 • DR{' '}
                          {cartridge.enemy.dr}
                        </span>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-slate-300">
                        {cartridge.enemy.aiSummary}
                      </p>
                    </article>

                    {/* Exploration Path Summary */}
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#06090F] px-4 py-3 text-xs text-slate-300">
                      <div className="flex items-center gap-2">
                        <Layers
                          className="h-4 w-4 shrink-0 text-[var(--accent-cartridge)]"
                          aria-hidden="true"
                        />
                        <span>
                          <strong className="text-white">
                            {cartridge.explorationNodes.length} Connected Locations
                          </strong>{' '}
                          (Secrets hidden until you arrive)
                        </span>
                      </div>
                      <a
                        href="#tactical-preview"
                        className="inline-flex min-h-[44px] shrink-0 items-center font-mono font-semibold text-[var(--accent-cartridge)] underline-offset-4 hover:underline"
                      >
                        Try This Fight →
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
