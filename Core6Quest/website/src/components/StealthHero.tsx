import { useEffect, useRef, useState } from 'react';
import { Crosshair, Dices, Pause, Play, ShieldAlert } from 'lucide-react';
import type { StealthHeroProps } from '../types/core6';

export function StealthHero({ onOpenPlaytest, onJumpToPreview }: StealthHeroProps) {
  const stageRef = useRef<HTMLElement | null>(null);
  const boundsRef = useRef<{ left: number; top: number; width: number; height: number }>({
    left: 0,
    top: 0,
    width: 1440,
    height: 900,
  });

  const [isSweepPlaying, setIsSweepPlaying] = useState(true);
  const [isPointerActive, setIsPointerActive] = useState(false);
  const [isPointerPressed, setIsPointerPressed] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Track prefers-reduced-motion preference cleanly
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => {
      setPrefersReducedMotion(mediaQuery.matches);
    };

    updatePreference();
    mediaQuery.addEventListener('change', updatePreference);
    return () => {
      mediaQuery.removeEventListener('change', updatePreference);
    };
  }, []);

  // Measure hero bounding box via ResizeObserver for zero-thrash pointer tracking
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateBounds = () => {
      const rect = stage.getBoundingClientRect();
      boundsRef.current = {
        left: rect.left,
        top: rect.top,
        width: Math.max(1, rect.width),
        height: Math.max(1, rect.height),
      };
    };

    updateBounds();

    const observer = new ResizeObserver(() => {
      updateBounds();
    });
    observer.observe(stage);
    window.addEventListener('scroll', updateBounds, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', updateBounds);
    };
  }, []);

  // Subtle ambient recon sweep when idle and playing (strictly gated by reduced motion)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !isSweepPlaying || isPointerActive || prefersReducedMotion) {
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      const xPct = 62 + Math.sin(elapsedSec * 0.55) * 11;
      const yPct = 42 + Math.cos(elapsedSec * 0.42) * 6;
      stage.style.setProperty('--mouse-x', `${xPct.toFixed(2)}%`);
      stage.style.setProperty('--mouse-y', `${yPct.toFixed(2)}%`);
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isSweepPlaying, isPointerActive, prefersReducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const stage = stageRef.current;
    if (!stage) return;

    const rect = stage.getBoundingClientRect();
    boundsRef.current = {
      left: rect.left,
      top: rect.top,
      width: Math.max(1, rect.width),
      height: Math.max(1, rect.height),
    };

    const xPct = Math.min(100, Math.max(0, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
    const yPct = Math.min(100, Math.max(0, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));

    stage.style.setProperty('--mouse-x', `${xPct.toFixed(2)}%`);
    stage.style.setProperty('--mouse-y', `${yPct.toFixed(2)}%`);
    if (!isPointerActive) {
      setIsPointerActive(true);
    }
  };

  const handlePointerLeave = () => {
    setIsPointerActive(false);
    setIsPointerPressed(false);
  };

  const highPriorityImgProps = { fetchpriority: 'high' } as React.ImgHTMLAttributes<HTMLImageElement>;
  const sweepActive = isSweepPlaying && !prefersReducedMotion;

  return (
    <section
      id="top"
      ref={stageRef}
      data-pointer-active={isPointerActive ? 'true' : 'false'}
      data-pointer-pressed={isPointerPressed ? 'true' : 'false'}
      onPointerEnter={() => setIsPointerActive(true)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={() => setIsPointerPressed(true)}
      onPointerUp={() => setIsPointerPressed(false)}
      className="stealth-hero-stage relative isolate min-h-[600px] overflow-hidden border-b border-slate-800/80 bg-[#06090F] lg:min-h-[700px] xl:min-h-[760px]"
    >
      {/* Layer 1: Nocturnal ambient base key art (LCP image) */}
      <img
        src="/assets/hero-sydney-key-art.png"
        alt="Armored Core6 Quest tactical operative with glowing cyan visor standing along rain-slicked Circular Quay with the Sydney Harbour Bridge in storm mist"
        width={1920}
        height={1080}
        {...highPriorityImgProps}
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-[76%_24%] brightness-[0.42] contrast-[1.08] md:object-[70%_center]"
      />

      {/* Layer 2: CSS @property radial flashlight reveal layer (never blocks clicks) */}
      <div
        aria-hidden="true"
        className="stealth-reveal-layer pointer-events-none absolute inset-0 select-none"
      >
        <img
          src="/assets/hero-sydney-key-art.png"
          alt=""
          width={1920}
          height={1080}
          className="h-full w-full object-cover object-[76%_24%] brightness-[1.06] contrast-[1.06] md:object-[70%_center]"
        />
        <div className="stealth-recon-beacon absolute inset-0" data-sweep={sweepActive ? 'playing' : 'paused'} />
      </div>

      {/* Layer 3: High-contrast mobile & desktop scrim for AAA foreground legibility (>= 7:1) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#06090F]/90 via-[#06090F]/80 to-[#06090F]/95 md:bg-gradient-to-r md:from-[#06090F]/95 md:via-[#06090F]/82 md:to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#06090F] via-[#06090F]/75 to-transparent sm:h-32"
      />

      {/* Layer 4: Foreground copy, primary CTAs, and WCAG 2.2.2 Pause/Play recon button */}
      <div className="relative z-10 mx-auto flex min-h-[600px] max-w-7xl flex-col justify-between px-4 pb-6 pt-6 sm:px-6 sm:pb-10 sm:pt-12 lg:min-h-[700px] lg:px-8 lg:pb-12 lg:pt-16 xl:min-h-[760px]">
        <div className="max-w-2xl">
          <div className="mb-4 inline-flex flex-wrap items-center gap-2 rounded-full border border-sky-400/30 bg-[#0B111B]/90 px-3 py-1 backdrop-blur-sm sm:mb-5 sm:px-3.5 sm:py-1.5">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-cartridge)]" aria-hidden="true" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300 sm:text-xs sm:tracking-[0.16em]">
              AI Game Master • 3D Tactical Boardgame • Physical d6
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold leading-[1.08] tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] sm:text-5xl lg:text-6xl">
            Everyone plays. Core6 runs the adventure.
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-200 sm:mt-5 sm:text-lg">
            An interactive <strong className="font-semibold text-white">AI Game Master</strong> and{' '}
            <strong className="font-semibold text-white">deterministic 3D tactical boardgame</strong> built for the
            living-room table. Move miniatures across XCOM-grade isometric cover, roll{' '}
            <strong className="font-semibold text-sky-300">real physical d6 dice</strong> together, and let Core6
            adjudicate Combat Targets, Enemy AI, and persistent campaign scars with zero prep.
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <button
              type="button"
              onClick={onJumpToPreview}
              className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-md bg-[var(--accent-cartridge)] px-6 py-3 font-tactical text-base font-bold uppercase tracking-[0.08em] text-[#06090F] shadow-[0_0_28px_var(--cartridge-glow)] transition-colors hover:brightness-110"
            >
              <Crosshair className="h-5 w-5 shrink-0" aria-hidden="true" />
              Enter Tactical Preview
            </button>

            <button
              type="button"
              onClick={onOpenPlaytest}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md border border-slate-500/80 bg-[#0B111B]/90 px-6 py-3 font-tactical text-base font-bold uppercase tracking-[0.08em] text-white backdrop-blur-sm transition-colors hover:border-[var(--accent-cartridge)] hover:bg-[#121B2B]"
            >
              Join Table Playtest
            </button>
          </div>
        </div>

        {/* Bottom HUD strip + WCAG 2.2.2 Pause/Play Recon Sweep control */}
        <div className="mt-6 flex flex-col gap-3 border-t border-slate-800/80 pt-4 sm:mt-10 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pt-5">
          <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3 sm:gap-4 lg:gap-6">
            <div className="flex items-center gap-2.5 rounded-md border border-slate-800/90 bg-[#0B111B]/85 px-3 py-1.5 backdrop-blur-sm sm:py-2">
              <Dices className="h-4 w-4 shrink-0 text-[var(--accent-cartridge)]" aria-hidden="true" />
              <div>
                <dt className="font-mono uppercase tracking-wider text-slate-400">Table Resolution</dt>
                <dd className="font-semibold text-slate-100">Physical d6 vs DC 4+ Base CT</dd>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-md border border-slate-800/90 bg-[#0B111B]/85 px-3 py-1.5 backdrop-blur-sm sm:py-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--accent-cartridge)]" aria-hidden="true" />
              <div>
                <dt className="font-mono uppercase tracking-wider text-slate-400">Enemy AI Engine</dt>
                <dd className="font-semibold text-slate-100">Deterministic Cover &amp; Focus-Fire</dd>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-md border border-slate-800/90 bg-[#0B111B]/85 px-3 py-1.5 backdrop-blur-sm sm:py-2">
              <Crosshair className="h-4 w-4 shrink-0 text-[var(--accent-cartridge)]" aria-hidden="true" />
              <div>
                <dt className="font-mono uppercase tracking-wider text-slate-400">Prep Required</dt>
                <dd className="font-semibold text-slate-100">0 Minutes • Drop-In Cartridges</dd>
              </div>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => setIsSweepPlaying((prev) => !prev)}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start whitespace-nowrap rounded-md border border-slate-700 bg-[#0B111B]/90 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-slate-200 backdrop-blur-sm transition-colors hover:border-[var(--accent-cartridge)] hover:text-white sm:self-auto"
          >
            {isSweepPlaying ? (
              <>
                <Pause className="h-4 w-4 shrink-0 text-[var(--accent-cartridge)]" aria-hidden="true" />
                Pause Recon Sweep
              </>
            ) : (
              <>
                <Play className="h-4 w-4 shrink-0 text-[var(--accent-cartridge)]" aria-hidden="true" />
                Play Recon Sweep
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
