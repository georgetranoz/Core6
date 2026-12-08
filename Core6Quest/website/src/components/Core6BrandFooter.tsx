import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { Core6BrandFooterProps } from '../types/core6';

const ECOSYSTEM_LOGOS = [
  {
    src: '/assets/core6-system-logo-white.png',
    name: 'Core6 System',
    alt: 'Core6 System white emblem',
    role: 'Universal d6 Engine',
    width: 500,
    height: 500,
  },
  {
    src: '/assets/core6-quest-logo.png',
    name: 'Core6 Quest',
    alt: 'Core6 Quest dragon crest emblem',
    role: 'AI GM + 3D Table App',
    width: 1102,
    height: 1427,
  },
  {
    src: '/assets/core6-adventures-logo.png',
    name: 'Core6 Adventures',
    alt: 'Core6 Adventures crest emblem',
    role: 'Campaign Cartridges',
    width: 1545,
    height: 2000,
  },
  {
    src: '/assets/core6-tactics-logo.png',
    name: 'Core6 Tactics',
    alt: 'Core6 Tactics emblem',
    role: 'Grid & Cover Rules',
    width: 1545,
    height: 2000,
  },
  {
    src: '/assets/core6-heroes-logo.png',
    name: 'Core6 Heroes',
    alt: 'Core6 Heroes emblem',
    role: 'Hero Sheets & Scars',
    width: 1545,
    height: 2000,
  },
];

export const Core6BrandFooter: React.FC<Core6BrandFooterProps> = ({
  onOpenPlaytest,
}) => {
  return (
    <footer className="border-t border-white/10 bg-[#05080E] py-14 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Row: Official Core6 System Brand Bar */}
        <div className="flex flex-col gap-6 border-b border-white/10 pb-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-md">
            <p className="font-tactical text-xs font-bold uppercase tracking-[0.26em] text-slate-400">
              Official Core6 Ecosystem
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">
              Everyone plays. Core6 runs the adventure.
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Built in Sydney by Mango Dog Pty Ltd. Gloomhaven co-op, XCOM tactics, and tabletop RPG
              freedom—all from your phone.
            </p>
          </div>

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {ECOSYSTEM_LOGOS.map((logo) => {
              const isSystemBadge = logo.src === '/assets/core6-system-logo-white.png';
              return (
                <li
                  key={logo.name}
                  className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#0B101B] p-3 text-center"
                >
                  <div className="flex h-20 min-h-[88px] w-full items-center justify-center">
                    <img
                      src={logo.src}
                      alt={logo.alt}
                      width={logo.width}
                      height={logo.height}
                      loading="lazy"
                      className={`h-16 w-auto object-contain sm:h-20 ${
                        isSystemBadge ? 'mix-blend-lighten' : ''
                      }`}
                    />
                  </div>
                  <span className="mt-2 font-tactical text-xs font-bold uppercase tracking-wider text-white">
                    {logo.name}
                  </span>
                  <span className="mt-0.5 text-[11px] text-slate-400">{logo.role}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Bottom Row: Privacy-First Proof Notice, Navigation & Playtest CTA */}
        <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3 text-xs leading-relaxed text-slate-400">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium text-slate-200">
                Private Adventures &amp; Family-Table Privacy
              </p>
              <p className="mt-1">
                Zero raw living-room audio is ever stored after your session, and any adventure PDFs
                you upload stay strictly private to your table.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <nav aria-label="Footer" className="flex flex-wrap gap-4 text-sm">
              <a
                href="#how-it-plays"
                className="inline-flex min-h-[44px] items-center text-slate-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
              >
                How It Plays
              </a>
              <a
                href="#cartridges"
                className="inline-flex min-h-[44px] items-center text-slate-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
              >
                Worlds
              </a>
              <a
                href="#tactical-preview"
                className="inline-flex min-h-[44px] items-center text-slate-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
              >
                Try a Turn
              </a>
              <a
                href="#architecture"
                className="inline-flex min-h-[44px] items-center text-slate-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
              >
                Around the Table
              </a>
              <a
                href="#manifesto"
                className="inline-flex min-h-[44px] items-center text-slate-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
              >
                Pricing
              </a>
            </nav>

            <button
              type="button"
              onClick={onOpenPlaytest}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--accent-cartridge,#38BDF8)]/60 bg-[var(--accent-cartridge,#38BDF8)]/15 px-4 py-2 font-tactical text-sm font-bold uppercase tracking-wider text-white transition hover:bg-[var(--accent-cartridge,#38BDF8)] hover:text-[#06090F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
            >
              Join Table Playtest
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
