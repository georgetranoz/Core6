import { Compass, Dices, Shield, Smartphone, Sparkles, Swords } from 'lucide-react';

const PILLARS = [
  {
    icon: Sparkles,
    eyebrow: 'Traditional TTRPG Freedom',
    title: 'Zero GM Prep. Nobody Sits Out.',
    description:
      'Question suspects, bribe a guard, or try a wild plan out of left field. Your phone voices the Game Master, remembers every choice, and keeps secrets hidden—so everyone at the table plays a Hero.',
    highlight: 'Reacts to anything your party tries',
  },
  {
    icon: Shield,
    eyebrow: 'Gloomhaven Co-Op Depth',
    title: 'No Cardboard Tiles to Set Up.',
    description:
      'Skip sorting 200 monster standees and flipping enemy ability decks. Core6 runs smart, predictable enemy tactics on its own—flanking, taking cover, and targeting wounded heroes automatically.',
    highlight: 'Open the app & start in 60 seconds',
  },
  {
    icon: Swords,
    eyebrow: 'XCOM 3D Combat × Real Dice',
    title: 'Tactical Cover. Physical d6s.',
    description:
      'When trouble sparks, every phone opens the same rotatable 3D battlefield. Move behind cover, see the exact target roll at a glance, roll real dice on the dining table, and watch the fight unfold live.',
    highlight: 'Digital tactics meet real tabletop dice',
  },
] as const;

const TABLE_STEPS = [
  {
    step: '01',
    icon: Compass,
    title: 'Drop in an adventure',
    detail: 'Launch a built-in Core6 story tonight—or upload any 5E adventure PDF with zero prep.',
  },
  {
    step: '02',
    icon: Smartphone,
    title: 'One phone speaks, all phones play',
    detail: 'Set one Host phone down as the voice of the world. Everyone else joins silently on their own phone.',
  },
  {
    step: '03',
    icon: Dices,
    title: 'Roll real dice & take cover',
    detail: 'Move your own Hero in 3D, roll real d6s at the table, and tap your hits. Core6 resolves the rest.',
  },
] as const;

export function HowItPlaysSection() {
  return (
    <section
      id="how-it-plays"
      aria-labelledby="how-it-plays-heading"
      className="relative border-b border-slate-800/80 bg-[#080D17] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Intro */}
        <div className="max-w-3xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent-cartridge,#38BDF8)]">
            Gloomhaven × XCOM × Tabletop RPG
          </p>
          <h2
            id="how-it-plays-heading"
            className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.6rem]"
          >
            All the magic of game night. None of the prep or setup.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            Imagine the story freedom of a tabletop RPG, the smart co-op monsters of{' '}
            <strong className="font-semibold text-white">Gloomhaven</strong>, and the cover-based
            3D combat of <strong className="font-semibold text-white">XCOM</strong>—run right from
            your phones. Nobody has to read a module ahead of time, nobody has to sit out as GM,
            and there is no massive board to pack away at bedtime.
          </p>
        </div>

        {/* Three Core Hybrid Benefits */}
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.title}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B111C]/95 p-6 shadow-xl transition-colors hover:border-[var(--accent-cartridge,#38BDF8)]/40 sm:p-7"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-cartridge,#38BDF8)]/35 bg-[var(--accent-cartridge,#38BDF8)]/10 text-[var(--accent-cartridge,#38BDF8)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">
                      {pillar.eyebrow}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-xl font-bold text-white sm:text-2xl">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                    {pillar.description}
                  </p>
                </div>

                <div className="mt-6 border-t border-white/10 pt-3.5 font-mono text-xs font-semibold text-[var(--accent-cartridge,#38BDF8)]">
                  {pillar.highlight}
                </div>
              </article>
            );
          })}
        </div>

        {/* 60-Second Table Setup Flow */}
        <div className="mt-10 rounded-2xl border border-white/10 bg-[#06090F] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
            <span className="font-tactical text-sm font-bold uppercase tracking-[0.16em] text-white">
              How a Night at the Table Works
            </span>
            <span className="font-mono text-xs text-slate-400">
              Tabletop presence + mobile convenience
            </span>
          </div>

          <ol className="mt-4 grid gap-4 md:grid-cols-3">
            {TABLE_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.step}
                  className="flex items-start gap-3.5 rounded-xl border border-slate-800/90 bg-[#0B111B]/80 p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-400/35 bg-amber-500/10 font-mono text-sm font-bold text-amber-300">
                    {item.step}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--accent-cartridge,#38BDF8)]" aria-hidden="true" />
                      <h4 className="font-tactical text-base font-bold uppercase tracking-wide text-white">
                        {item.title}
                      </h4>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                      {item.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
