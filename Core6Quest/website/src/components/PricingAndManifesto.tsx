import React from 'react';
import { Check, Dices, Mic, PauseCircle, Sparkles, Terminal } from 'lucide-react';
import type { PricingAndManifestoProps } from '../types/core6';

export const PricingAndManifesto: React.FC<PricingAndManifestoProps> = ({
  onOpenPlaytest,
}) => {
  return (
    <section
      id="manifesto"
      className="relative border-t border-white/10 bg-[#06090F] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Transparent Pricing Header */}
        <div className="max-w-3xl">
          <p className="font-tactical text-xs font-bold uppercase tracking-[0.26em] text-amber-400">
            Simple Table Pricing • No Subscriptions
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-wide text-slate-50 sm:text-4xl">
            Play Free By Text. Add Live Voice Only When You Want It.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            Build Heroes, load adventures, fight on the 3D battlefield, and play full campaigns with
            Text AI GM mode completely free—with zero monthly fees and zero extra charges for family
            or friends joining on their phones.
          </p>
        </div>

        {/* Side-by-Side Pricing Comparison */}
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* Tier 1: Free Forever Base Game & Text AI GM */}
          <article className="flex flex-col justify-between rounded-2xl border border-cyan-400/35 bg-[#0B111C] p-6 shadow-xl sm:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-md border border-cyan-400/35 bg-cyan-500/10 px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                  Base Game &amp; Text AI GM
                </span>
                <span className="font-mono text-xs uppercase tracking-wider text-emerald-300">
                  Unlimited Table Play
                </span>
              </div>

              <div className="mt-5 flex items-baseline gap-2">
                <span className="font-display text-4xl font-bold text-white sm:text-5xl">
                  US$0
                </span>
                <span className="font-mono text-sm text-slate-400">/ free forever</span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Everything needed to upload a Core6 or 5E adventure PDF, explore the map, fight in
                the rotatable 3D XCOM arena, and run a full campaign with physical d6s and Text AI
                GM guidance.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-slate-200">
                {[
                  'Create unlimited Heroes, build campaigns, and let bad guys run themselves',
                  'Drop in Core6 modules or 5E adventure PDFs with instant setup',
                  'Roam the exploration map & spin the 3D XCOM battlefield together',
                  'Join from multiple phones with live synced boards & AI GM text chat',
                  'Printable player handouts & maps with every GM secret safely hidden',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 border-t border-white/10 pt-5">
              <p className="font-mono text-xs text-slate-400">
                Full adventure parsing, 3D combat, and Text AI Game Master play included free.
              </p>
            </div>
          </article>

          {/* Tier 2: US$0.30/min Live Voice AI GM */}
          <article className="flex flex-col justify-between rounded-2xl border border-amber-400/40 bg-[#0F131D] p-6 shadow-xl sm:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-md border border-amber-400/40 bg-amber-500/15 px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  Live Voice AI GM (Optional)
                </span>
                <span className="font-mono text-xs uppercase tracking-wider text-amber-200">
                  Host Speaker Only
                </span>
              </div>

              <div className="mt-5 flex items-baseline gap-2">
                <span className="font-display text-4xl font-bold text-white sm:text-5xl">
                  US$0.30
                </span>
                <span className="font-mono text-sm text-slate-300">/ active voice minute</span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Real-time conversational AI Game Master voice streamed to one Host Device speaker
                while the family talks naturally around the table and rolls physical d6s.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-slate-200">
                <li className="flex items-start gap-2.5">
                  <PauseCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-white">Pause Freezes Clock:</strong> Snack breaks,
                    rules checks, and bedtime pauses meter at $0.00.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-white">$0 on Client Phones:</strong> Phone 2, 3, and 4
                    listen via the room speaker and stay completely free.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                    aria-hidden="true"
                  />
                  <span>
                    Drop back to Free Text AI GM mode anytime without losing campaign memory or
                    board state.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-white">Zero Idle Cost:</strong> Pay only while the AI GM
                    is actively running your voice session—never when the app sits closed.
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-7 border-t border-white/10 pt-5">
              <p className="font-mono text-xs text-amber-200/90">
                Interactive AI Game Master + deterministic tabletop rules engine — never a passive
                audio player.
              </p>
            </div>
          </article>
        </div>

        {/* "Tired Dad" Manifesto Editorial Block */}
        <div className="mt-12 overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#0D1422] via-[#090D16] to-[#12101A] p-7 shadow-2xl sm:p-10 lg:p-12">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs uppercase tracking-widest text-slate-200">
                <Dices className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                The &ldquo;Tired Dad&rdquo; Manifesto
              </div>

              <blockquote className="mt-5 font-display text-2xl font-bold leading-snug tracking-wide text-white sm:text-4xl">
                &ldquo;Dad should prepare the table, not prepare the game.&rdquo;
              </blockquote>

              <div className="mt-5 space-y-4 text-base leading-relaxed text-slate-300">
                <p>
                  Too many great tabletop campaigns die before Session 2 because one exhausted
                  parent has to spend Thursday night reading 40 pages of dungeon keys, tracking
                  monster stat blocks, and secretly adjudicating every corner of the map instead
                  of actually playing alongside their kids.
                </p>
                <p>
                  Core6 Quest flips that burden onto the engine. Clear the dinner plates, drop a
                  handful of real physical d6 dice on the table, set one Host phone down, and step
                  into your own Hero from Round 1. Core6 tracks the cover, runs the bad guys, guards
                  the module secrets, and keeps every player locked to their own character.
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-white/10 bg-[#06090F]/80 p-6 lg:col-span-4">
              <div>
                <p className="font-tactical text-sm font-bold uppercase tracking-widest text-cyan-300">
                  Play Tonight • Zero Prep
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-white">
                  Sit Down &amp; Play With Your Kids
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Reserve a spot in the upcoming guest playtest and test <em>Lumenos City</em> or a
                  5E dungeon delve with your own d6 dice.
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenPlaytest}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-cartridge,#38BDF8)] px-5 py-3 font-tactical text-base font-bold uppercase tracking-wider text-[#06090F] shadow-lg transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Join Table Playtest
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
