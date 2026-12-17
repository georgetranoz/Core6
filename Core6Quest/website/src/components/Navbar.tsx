import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { NavbarProps } from '../types/core6';

const NAV_LINKS = [
  { href: '#how-it-plays', label: 'How It Plays' },
  { href: '#cartridges', label: 'Worlds' },
  { href: '#tactical-preview', label: 'Try a Turn' },
  { href: '#architecture', label: 'Around the Table' },
  { href: '#manifesto', label: 'Pricing' },
] as const;

export function Navbar({ onOpenPlaytest }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#06090F]/90 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-md focus:bg-[var(--accent-cartridge)] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#06090F] focus:shadow-lg"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="group flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-md pr-2 text-slate-100 transition-colors hover:text-white"
        >
          <img
            src="/assets/core6-quest-logo.png"
            alt="Core6 Quest crest"
            width={1102}
            height={1427}
            className="h-9 w-auto object-contain drop-shadow-[0_0_10px_rgba(56,189,248,0.28)]"
          />
          <div className="flex flex-col leading-none">
            <span className="font-display text-base font-bold tracking-[0.12em] text-white sm:text-lg">
              CORE6 QUEST
            </span>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400 sm:block">
              Gloomhaven × XCOM × RPG
            </span>
          </div>
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="inline-flex min-h-[44px] items-center rounded-md px-3.5 py-2 font-tactical text-sm font-semibold uppercase tracking-[0.1em] text-slate-300 transition-colors hover:bg-slate-800/60 hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="/play/"
            className="hidden min-h-[44px] items-center justify-center whitespace-nowrap rounded-md border border-cyan-400/50 bg-cyan-950/70 px-3 py-2 font-tactical text-xs font-bold uppercase tracking-[0.08em] text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-900/70 hover:text-white sm:inline-flex sm:px-4 sm:text-sm"
          >
            Play Alpha
          </a>

          <button
            type="button"
            onClick={onOpenPlaytest}
            className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-md border border-[var(--cartridge-border)] bg-[var(--accent-cartridge)] px-3 py-2 font-tactical text-xs font-bold uppercase tracking-[0.08em] text-[#06090F] shadow-[0_0_20px_var(--cartridge-glow)] transition-colors hover:brightness-110 sm:px-5 sm:text-sm"
          >
            Join Playtest
          </button>

          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-primary-nav"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-slate-700/80 bg-[#0B111B] text-slate-200 transition-colors hover:border-slate-500 hover:text-white lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5 shrink-0" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="mobile-primary-nav"
          aria-label="Mobile Primary"
          className="border-t border-slate-800/80 bg-[#0B111B]/95 px-4 py-3 lg:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center rounded-md px-3 py-2 font-tactical text-base font-semibold uppercase tracking-[0.08em] text-slate-200 transition-colors hover:bg-slate-800/70 hover:text-white"
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <a
                href="/play/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-md border border-cyan-400/40 bg-cyan-950/60 px-3 py-2 font-tactical text-base font-bold uppercase tracking-[0.08em] text-cyan-200"
              >
                Play Alpha (3D PWA)
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
