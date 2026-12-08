import React, { useState } from 'react';
import {
  Cpu,
  Lock,
  Mic,
  Radio,
  Server,
  Shield,
  Smartphone,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { HostAudioArchitectureProps, InitiativeMode } from '../types/core6';

const INITIATIVE_DIAGRAMS: Record<
  InitiativeMode,
  {
    title: string;
    subtitle: string;
    ruleSource: string;
    slots: Array<{ label: string; faction: 'HERO' | 'ENEMY' }>;
  }
> = {
  ALTERNATING: {
    title: 'Standard Core6 Alternating Turns',
    subtitle: 'Heroes always act first unless surprised. One Major AP + one Reaction per round.',
    ruleSource: 'Default Core6 Combat Sequence',
    slots: [
      { label: 'Hero 1 (Host)', faction: 'HERO' },
      { label: 'Enemy AI #1', faction: 'ENEMY' },
      { label: 'Hero 2 (Client)', faction: 'HERO' },
      { label: 'Enemy AI #2', faction: 'ENEMY' },
    ],
  },
  HERO_AMBUSH: {
    title: 'Hero Ambush Round 1 Override',
    subtitle: 'Successful stealth bypass grants the entire Hero squad Round 1 before enemies react.',
    ruleSource: 'XState \u2192 HERO_SURPRISE_ROUND',
    slots: [
      { label: 'Hero 1 (Ambush)', faction: 'HERO' },
      { label: 'Hero 2 (Ambush)', faction: 'HERO' },
      { label: 'Enemy AI #1', faction: 'ENEMY' },
      { label: 'Enemy AI #2', faction: 'ENEMY' },
    ],
  },
  ENEMY_AMBUSH: {
    title: 'Enemy Ambush Round 1 Override',
    subtitle:
      'Failed Stealth check trips a guard alarm: XState revokes Hero Round 1 so the entire enemy squad acts uninterrupted.',
    ruleSource: 'XState \u2192 ENEMY_SURPRISE_ROUND',
    slots: [
      { label: 'Enemy AI #1 (Ambush)', faction: 'ENEMY' },
      { label: 'Enemy AI #2 (Ambush)', faction: 'ENEMY' },
      { label: 'Hero 1 (Recovers)', faction: 'HERO' },
      { label: 'Hero 2 (Recovers)', faction: 'HERO' },
    ],
  },
};

export const HostAudioArchitecture: React.FC<HostAudioArchitectureProps> = ({
  className = '',
}) => {
  const [initiativeMode, setInitiativeMode] = useState<InitiativeMode>('ALTERNATING');
  const activeDiagram = INITIATIVE_DIAGRAMS[initiativeMode];

  return (
    <section
      aria-labelledby="host-audio-heading"
      className={`relative overflow-hidden border-t border-white/10 bg-[#080D16] py-20 sm:py-24 ${className}`}
    >
      {/* Atmospheric Tabletop Squad Backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <img
          src="/assets/lumenos-harbour-squad.webp"
          alt=""
          width={1024}
          height={558}
          loading="lazy"
          className="h-full w-full object-cover opacity-15 contrast-125"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#06090F] via-[#080D16]/90 to-[#06090F]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="font-tactical text-xs font-bold uppercase tracking-[0.26em] text-cyan-400">
              Multi-Device Tabletop Topology • Zero Echo, Zero Drift
            </p>
            <h2
              id="host-audio-heading"
              className="mt-3 font-display text-3xl font-bold tracking-wide text-slate-50 sm:text-4xl"
            >
              One Table Speaker. Silent Client Phones. Single Server Brain.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Put three phones around a dining table and naive voice apps echo, double-bill, and
              hallucinate conflicting game states. Core6 Quest designates one{' '}
              <strong className="font-semibold text-white">Host Audio Hub</strong> for the room
              while every other player runs a silent, zero-audio-cost{' '}
              <strong className="font-semibold text-white">Client Device</strong> locked to their
              own Hero.
            </p>
          </div>

          {/* Squad Reference Framing Card */}
          <div className="overflow-hidden rounded-xl border border-white/15 bg-[#0B111C]/90 lg:col-span-5">
            <div className="relative aspect-[16/9] w-full overflow-hidden">
              <img
                src="/assets/lumenos-harbour-squad.webp"
                alt="Two-Hero squad coordinating tactical positions under storm lights along Sydney Harbour"
                width={1024}
                height={558}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#06090F] via-transparent to-transparent"
              />
              <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                <span className="rounded bg-[#06090F]/90 px-2 py-1 text-cyan-300 ring-1 ring-cyan-400/35">
                  P1 HOST: CONNOR WOLF
                </span>
                <span className="rounded bg-[#06090F]/90 px-2 py-1 text-amber-300 ring-1 ring-amber-400/35">
                  P2 CLIENT: LUNA WILLOW
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tactical 3-Node Schematic Flow (Device -> Server Spine -> Client) */}
        <div className="mt-12 rounded-2xl border border-white/15 bg-[#090E18]/95 p-5 shadow-2xl sm:p-7">
          <div className="grid gap-6 lg:grid-cols-11 lg:items-stretch">
            {/* Phone 1: Host Audio Hub */}
            <div className="flex flex-col justify-between rounded-xl border border-cyan-400/40 bg-[#0D1524] p-5 lg:col-span-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
                    <Smartphone className="h-4 w-4" aria-hidden="true" />
                    Phone 1 • Host Audio Hub
                  </span>
                  <span className="rounded border border-cyan-400/35 bg-cyan-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-200">
                    SPEAKER + MIC
                  </span>
                </div>

                <h3 className="mt-3 font-tactical text-xl font-bold uppercase tracking-wide text-white">
                  Tabletop Room Voice Hub
                </h3>

                <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
                  <li className="flex items-start gap-2.5">
                    <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
                    <span>
                      Outputs live AI GM voice via Web Audio{' '}
                      <code className="font-mono text-xs text-cyan-200">GainNode</code> + Android
                      speaker-routing protection.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Mic className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
                    <span>
                      Captures table talk with echo gating so the AI GM never triggers on its own
                      output.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Radio className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
                    <span>
                      Resilient Host Handoff: if battery dies, any Phone 2+ can claim the Audio
                      Host role mid-turn without losing context.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="mt-5 rounded-lg border border-cyan-400/20 bg-[#070B12] px-3 py-2 font-mono text-xs text-cyan-200">
                Owner Lock: Controls Host&apos;s Heroes ONLY
              </div>
            </div>

            {/* Central Authoritative Server LLM Spine */}
            <div className="flex flex-col justify-between rounded-xl border border-amber-400/40 bg-[#101521] p-5 lg:col-span-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-amber-300">
                    <Server className="h-4 w-4" aria-hidden="true" />
                    Cloud Run • Sydney
                  </span>
                  <span className="rounded border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                    MIN=0 IDLE $0
                  </span>
                </div>

                <h3 className="mt-3 font-tactical text-xl font-bold uppercase tracking-wide text-white">
                  Single Server LLM Context
                </h3>

                <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
                  <li className="flex items-start gap-2.5">
                    <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                    <span>
                      One authoritative{' '}
                      <code className="font-mono text-xs text-amber-200">CombatStateTable</code>{' '}
                      and unified AI GM context—zero client drift.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Shield className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                    <span>
                      Concurrent inputs from P1 and P2 are tagged by Hero, mechanically reconciled
                      first, then narrated in order.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Zap className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                    <span>
                      Deterministic Enemy AI +{' '}
                      <code className="font-mono text-xs text-amber-200">hiddenGmNotes</code>{' '}
                      secret firewall stay server-side.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="mt-5 rounded-lg border border-amber-400/25 bg-[#070B12] px-3 py-2 font-mono text-xs text-amber-200">
                Firestore Push Sync → All Devices
              </div>
            </div>

            {/* Phone 2+: Silent Client Devices */}
            <div className="flex flex-col justify-between rounded-xl border border-white/20 bg-[#0D1524] p-5 lg:col-span-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-slate-200">
                    <Smartphone className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    Phone 2+ • Silent Clients
                  </span>
                  <span className="rounded border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                    $0 AUDIO COST
                  </span>
                </div>

                <h3 className="mt-3 font-tactical text-xl font-bold uppercase tracking-wide text-white">
                  Zero-Echo Player Companions
                </h3>

                <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
                  <li className="flex items-start gap-2.5">
                    <VolumeX className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span>
                      Strict Silent Mode: zero TTS audio stream, zero speaker echo, and{' '}
                      <strong className="text-white">$0 extra voice billing</strong> while listening
                      across the table.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span>
                      Hero Ownership Lock (<code className="font-mono text-xs text-emerald-200">ownerUserId === uid</code>):
                      kids and co-op teammates cannot accidentally move each other&apos;s standees.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span>
                      Full live 3D XCOM board sync, personal Shot Preview, physical d6 quick-tap,
                      and Tap-to-Discuss AI GM text drawer.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="mt-5 rounded-lg border border-emerald-400/20 bg-[#070B12] px-3 py-2 font-mono text-xs text-emerald-200">
                Owner Lock: Controls Client&apos;s Heroes ONLY
              </div>
            </div>
          </div>

          {/* Alternating Turns + Ambush Round Override Interactive Strip */}
          <div className="mt-8 border-t border-white/10 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-tactical text-xs font-bold uppercase tracking-[0.22em] text-amber-300">
                  XState Combat Initiative Engine
                </p>
                <h3 className="mt-1 font-tactical text-xl font-bold uppercase tracking-wide text-white">
                  Alternating Turns + Ambush Round Override
                </h3>
              </div>

              <div className="flex flex-wrap gap-2" role="group" aria-label="Initiative order modes">
                {(
                  [
                    ['ALTERNATING', 'Standard Alternating'],
                    ['HERO_AMBUSH', 'Hero Ambush'],
                    ['ENEMY_AMBUSH', 'Enemy Ambush (Alarm)'],
                  ] as Array<[InitiativeMode, string]>
                ).map(([mode, label]) => {
                  const isActive = initiativeMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setInitiativeMode(mode)}
                      aria-pressed={isActive}
                      className={`min-h-[44px] rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)] ${
                        isActive
                          ? mode === 'ENEMY_AMBUSH'
                            ? 'border-rose-400 bg-rose-500/20 text-rose-100'
                            : 'border-cyan-400 bg-cyan-500/20 text-white'
                          : 'border-white/15 bg-white/5 text-slate-300 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-white/10 bg-[#06090F] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-white">{activeDiagram.title}</p>
                <span className="rounded bg-white/5 px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
                  {activeDiagram.ruleSource}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-300">{activeDiagram.subtitle}</p>

              <ol className="mt-4 grid gap-2.5 sm:grid-cols-4">
                {activeDiagram.slots.map((slot, idx) => (
                  <li
                    key={`${initiativeMode}-${slot.label}-${idx}`}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2.5 font-mono text-xs ${
                      slot.faction === 'HERO'
                        ? 'border-cyan-400/35 bg-cyan-500/10 text-cyan-100'
                        : 'border-rose-400/35 bg-rose-500/10 text-rose-100'
                    }`}
                  >
                    <span>
                      <strong className="mr-1.5 text-white/70">0{idx + 1}</strong>
                      {slot.label}
                    </span>
                    <span className="rounded bg-black/40 px-1.5 py-0.5 text-[10px] font-bold">
                      {slot.faction}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
