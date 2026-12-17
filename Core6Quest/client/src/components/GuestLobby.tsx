import React, { useState } from 'react';
import type { CartridgeSummary } from '@core6/shared-types';
import { MODULE1_PREGEN_HEROES } from '@core6/core6-rules';
import { Users, Shield, Sparkles, Volume2, VolumeX, BookOpen, FileUp } from 'lucide-react';
import { assetUrl } from '../utils/assetUrl';

const IS_SPARK_STANDALONE = import.meta.env.VITE_SPARK_STANDALONE === '1';

interface GuestLobbyProps {
  cartridges: CartridgeSummary[];
  selectedCartridgeId: string;
  onSelectCartridge: (id: string) => void;
  onOpenCartridgeDrawer: () => void;
  onCreateRoom: (displayName: string, heroId: string, cartridgeId: string) => Promise<void>;
  onJoinRoom: (joinCode: string, displayName: string, heroId: string) => Promise<void>;
  error: string | null;
  busy: boolean;
}

export function GuestLobby({
  cartridges,
  selectedCartridgeId,
  onSelectCartridge,
  onOpenCartridgeDrawer,
  onCreateRoom,
  onJoinRoom,
  error,
  busy,
}: GuestLobbyProps) {
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [displayName, setDisplayName] = useState('Player 1');
  const [joinCode, setJoinCode] = useState('');
  const [heroId, setHeroId] = useState(MODULE1_PREGEN_HEROES[0].id);

  const selectedHero = MODULE1_PREGEN_HEROES.find((h) => h.id === heroId) ?? MODULE1_PREGEN_HEROES[0];

  const handleModeChange = (next: 'create' | 'join') => {
    setMode(next);
    if (next === 'join' && displayName === 'Player 1') {
      setDisplayName('Player 2');
      setHeroId(MODULE1_PREGEN_HEROES[1].id);
    } else if (next === 'create' && displayName === 'Player 2') {
      setDisplayName('Player 1');
      setHeroId(MODULE1_PREGEN_HEROES[0].id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'create') {
      await onCreateRoom(displayName.trim() || 'Player 1', heroId, selectedCartridgeId);
    } else {
      await onJoinRoom(joinCode.trim().toUpperCase(), displayName.trim() || 'Player 2', heroId);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#060911] px-4 py-8 text-slate-100">
      <div className="w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/90 shadow-2xl">
        <div className="grid md:grid-cols-5">
          {/* Left Hero Art / Positioning Column */}
          <div className="relative flex flex-col justify-between overflow-hidden border-b border-slate-800 p-6 md:col-span-2 md:border-b-0 md:border-r">
            <img
              src={assetUrl('/assets/hero_sydney_operative.jpg')}
              alt="Core6 Quest Sydney Operative"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
            />
            <div className="relative z-10">
              <div className="flex items-center gap-3">
                <img
                  src={assetUrl('/assets/core6_quest_logo.png')}
                  alt="Core6 Quest emblem"
                  className="h-11 w-11 rounded-lg object-contain"
                />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-cyan-400">
                    {IS_SPARK_STANDALONE ? 'Spark Free Edition • Live Playtest' : 'Layer-1 MVP Playtest'}
                  </p>
                  <h1 className="text-xl font-extrabold tracking-tight text-white">Core6 Quest</h1>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                Gloomhaven-smart enemy AI, XCOM 3D tactical grid combat, and classic RPG storytelling — run by your phone AI GM while you roll real d6s.
              </p>
            </div>

            <div className="relative z-10 mt-6 space-y-2.5 text-xs text-slate-300">
              <div className="flex items-start gap-2 rounded-lg border border-cyan-500/30 bg-slate-950/80 p-2.5">
                <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <div>
                  <p className="font-bold text-cyan-200">Host Device = Audio Hub</p>
                  <p className="text-slate-400">Narrates AI GM at the table speaker.</p>
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-slate-950/80 p-2.5">
                <VolumeX className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <p className="font-bold text-amber-200">Client Phones = Silent Sync</p>
                  <p className="text-slate-400">Zero echo, strict Hero ownership lock.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form Column */}
          <form onSubmit={handleSubmit} className="flex flex-col justify-between p-6 md:col-span-3">
            <div>
              <div className="flex rounded-xl border border-slate-800 bg-slate-900 p-1">
                <button
                  type="button"
                  data-testid="tab-create-room"
                  onClick={() => handleModeChange('create')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    mode === 'create'
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Host New Room (P1)
                </button>
                <button
                  type="button"
                  data-testid="tab-join-room"
                  onClick={() => handleModeChange('join')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    mode === 'join'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Join Room (Silent Client)
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="guest-name" className="block text-xs font-semibold text-slate-300">
                    Table Name
                  </label>
                  <input
                    id="guest-name"
                    data-testid="guest-name-input"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Player 1"
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                {mode === 'join' ? (
                  <div>
                    <label htmlFor="join-code" className="block text-xs font-semibold text-amber-300">
                      Room Code
                    </label>
                    <input
                      id="join-code"
                      data-testid="join-code-input"
                      type="text"
                      required
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="e.g. A7K2"
                      maxLength={8}
                      className="mt-1 w-full rounded-lg border border-amber-500/40 bg-slate-900 px-3 py-2 font-mono text-sm uppercase tracking-widest text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col justify-end gap-1">
                    <label htmlFor="cartridge-select" className="flex items-center justify-between text-xs font-semibold text-cyan-300">
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5" />
                        Cartridge
                      </span>
                      <button
                        type="button"
                        data-testid="open-cartridge-upload-btn"
                        onClick={onOpenCartridgeDrawer}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:text-amber-200"
                      >
                        <FileUp className="h-3 w-3" />
                        Upload PDF / Pack
                      </button>
                    </label>
                    <select
                      id="cartridge-select"
                      data-testid="lobby-cartridge-select"
                      value={selectedCartridgeId}
                      onChange={(e) => onSelectCartridge(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs font-semibold text-white focus:border-cyan-400 focus:outline-none"
                    >
                      {cartridges.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="mt-4">
                <p className="text-xs font-semibold text-slate-300">Claim Your Core6 Pre-Gen Hero</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {MODULE1_PREGEN_HEROES.map((hero) => {
                    const active = hero.id === heroId;
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        data-testid={`pick-hero-${hero.id}`}
                        onClick={() => setHeroId(hero.id)}
                        className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                          active
                            ? 'border-cyan-400 bg-cyan-950/50 ring-1 ring-cyan-400/50'
                            : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-xs font-bold text-white">{hero.name}</span>
                          <span className="rounded bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                            {hero.hpMax} HP
                          </span>
                        </div>
                        <span className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
                          {hero.archetype}
                        </span>
                        <span className="mt-1 font-mono text-[10px] text-slate-300">
                          P{hero.stats.physical} / M{hero.stats.mental} / S{hero.stats.social} • {hero.meleeDice}d6 M
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 text-xs text-slate-300">
                <span className="font-bold text-cyan-300">{selectedHero.name}:</span>{' '}
                {selectedHero.disciplines.map((d) => d.name).join(' • ')}
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-3 rounded-lg border border-rose-500/40 bg-rose-950/60 px-3 py-2 text-xs text-rose-200"
                >
                  {error}
                </div>
              )}
            </div>

            <button
              type="submit"
              data-testid="lobby-submit-btn"
              disabled={busy}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-400 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-50"
            >
              <Shield className="h-4 w-4" />
              {busy
                ? 'Connecting...'
                : mode === 'create'
                  ? 'Launch Guest Table (Audio Host)'
                  : 'Join Table as Silent Client'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
