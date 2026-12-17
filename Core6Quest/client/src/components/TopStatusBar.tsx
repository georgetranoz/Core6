import React from 'react';
import type { CartridgeThemeId, ParticipantRole, SessionRoom } from '@core6/shared-types';
import { assetUrl } from '../utils/assetUrl';
import {
  Map,
  Box,
  Volume2,
  VolumeX,
  MessageSquare,
  FileText,
  Palette,
  Copy,
  Check,
  Radio,
  FileDown,
  Pause,
  Play,
  Mic,
} from 'lucide-react';
import type { HostAudioState } from '../audio/hostAudioHub';

interface TopStatusBarProps {
  room: SessionRoom;
  participantId: string;
  myRole: ParticipantRole;
  audioState: HostAudioState;
  activeView: 'MAP' | 'ARENA';
  onSwitchView: (view: 'MAP' | 'ARENA') => void;
  onToggleMute: () => void;
  onVolumeChange: (val: number) => void;
  onClaimAudioHost: () => void;
  onVoiceAction: (
    action: 'START_VOICE' | 'PAUSE_VOICE' | 'RESUME_VOICE' | 'SWITCH_TEXT_FREE' | 'TOP_UP'
  ) => void;
  onToggleTheme: (next: CartridgeThemeId) => void;
  onOpenGmDrawer: () => void;
  onOpenHeroSheet: () => void;
  onDownloadSessionPack: () => void;
  unreadGmCount: number;
}

export function TopStatusBar({
  room,
  myRole,
  audioState,
  activeView,
  onSwitchView,
  onToggleMute,
  onVolumeChange,
  onClaimAudioHost,
  onVoiceAction,
  onToggleTheme,
  onOpenGmDrawer,
  onOpenHeroSheet,
  onDownloadSessionPack,
  unreadGmCount,
}: TopStatusBarProps) {
  const [copied, setCopied] = React.useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.joinCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors on headless
    }
  };

  const turnLabel = room.combatState
    ? room.combatState.victoryAchieved
      ? 'VICTORY • AFTERMATH'
      : room.combatState.stealthTriggeredAmbush && room.combatState.roundNumber <= 2
        ? `R${room.combatState.roundNumber} • AMBUSH SURVIVORS (${room.combatState.activeFaction})`
        : `R${room.combatState.roundNumber} • ${room.combatState.activeFaction} TURN`
    : 'EXPLORATION MODE';

  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#080d1a] px-3 py-2 text-xs">
      {/* Left: Brand + Room Code + Turn Banner */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5">
          <img
            src={assetUrl('/assets/core6_quest_logo.png')}
            alt="Core6"
            className="h-7 w-7 rounded object-contain"
          />
          <button
            type="button"
            data-testid="room-code-badge"
            onClick={copyCode}
            className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 font-mono font-bold tracking-wider text-cyan-300 hover:border-cyan-500/50"
            title="Copy Room Join Code"
          >
            <span>{room.joinCode}</span>
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3 opacity-70" />}
          </button>
        </div>

        <span
          data-testid="turn-phase-badge"
          className={`rounded-md border px-2 py-1 font-bold tracking-wide ${
            room.combatState?.activeFaction === 'ENEMY'
              ? 'border-rose-500/50 bg-rose-950/70 text-rose-200'
              : 'border-cyan-500/40 bg-cyan-950/60 text-cyan-200'
          }`}
        >
          {turnLabel}
        </span>

        {/* Map vs 3D Arena Switcher */}
        <div className="flex rounded-md border border-slate-800 bg-slate-900 p-0.5">
          <button
            type="button"
            data-testid="view-map-btn"
            onClick={() => onSwitchView('MAP')}
            className={`flex items-center gap-1 rounded px-2 py-1 font-semibold ${
              activeView === 'MAP' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Map className="h-3.5 w-3.5" />
            <span>Map</span>
          </button>
          <button
            type="button"
            data-testid="view-arena-btn"
            disabled={!room.combatState}
            onClick={() => onSwitchView('ARENA')}
            className={`flex items-center gap-1 rounded px-2 py-1 font-semibold disabled:opacity-40 ${
              activeView === 'ARENA' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            <span>3D Arena</span>
          </button>
        </div>
      </div>

      {/* Right: Theme Switcher + Host Audio Hub + Hero Sheet + AI GM Badge */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          data-testid="theme-toggle-btn"
          onClick={() => onToggleTheme(room.themePreset === 'lumenos_noir' ? '5e_vault' : 'lumenos_noir')}
          className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 font-semibold text-slate-200 hover:border-amber-400/50"
          title="Swap Cartridge Visual Theme"
        >
          <Palette className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden md:inline">
            {room.themePreset === 'lumenos_noir' ? 'Lumenos Noir' : '5E Vault'}
          </span>
        </button>

        {/* Host Audio Hub vs Silent Client Controls */}
        <div
          data-testid="audio-hub-status"
          data-audio-role={myRole}
          data-audio-played-count={audioState.audioPlayedCount}
          className={`flex items-center gap-1 rounded-md border px-2 py-1 ${
            myRole === 'HOST'
              ? 'border-cyan-500/40 bg-cyan-950/40 text-cyan-200'
              : 'border-amber-500/40 bg-amber-950/40 text-amber-200'
          }`}
        >
          {myRole === 'HOST' ? (
            <>
              <button
                type="button"
                data-testid="audio-mute-btn"
                onClick={onToggleMute}
                aria-label={audioState.muted ? 'Unmute Host Audio' : 'Mute Host Audio'}
                className="flex items-center gap-1 font-bold"
              >
                {audioState.muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-cyan-300" />}
                <span>AUDIO HOST</span>
              </button>
              <input
                type="range"
                aria-label="GM Audio Volume"
                min={0}
                max={1}
                step={0.1}
                value={audioState.volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                className="hidden h-1.5 w-12 accent-cyan-400 sm:block"
              />
              <button
                type="button"
                data-testid="voice-mode-toggle-btn"
                onClick={() =>
                  onVoiceAction(room.voiceMode === 'LIVE_VOICE' ? 'SWITCH_TEXT_FREE' : 'START_VOICE')
                }
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  room.voiceMode === 'LIVE_VOICE'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
                title="Text AI GM is free forever ($0); Live Voice TTS bills $0.30/active min on Host"
              >
                {room.voiceMode === 'LIVE_VOICE' ? (
                  <span className="inline-flex items-center gap-0.5">
                    <Mic className="h-3 w-3" />
                    $0.30/m
                  </span>
                ) : (
                  'Text $0'
                )}
              </button>
              {room.voiceMode === 'LIVE_VOICE' && (
                <>
                  <button
                    type="button"
                    data-testid="voice-pause-btn"
                    onClick={() => onVoiceAction(room.voicePaused ? 'RESUME_VOICE' : 'PAUSE_VOICE')}
                    className="rounded border border-slate-700 bg-slate-900 p-0.5 text-amber-300 hover:text-white"
                    title={room.voicePaused ? 'Resume Voice Meter' : 'Pause (Freeze Billing)'}
                  >
                    {room.voicePaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                  </button>
                  <span data-testid="voice-meter-readout" className="font-mono text-[10px] text-emerald-200">
                    {room.voiceLedger.activeSecondsBilled}s•${room.voiceLedger.totalBilledUsd.toFixed(3)}
                  </span>
                  <button
                    type="button"
                    data-testid="voice-topup-btn"
                    onClick={() => onVoiceAction('TOP_UP')}
                    className="hidden rounded bg-slate-800 px-1 py-0.5 text-[10px] font-bold text-cyan-300 hover:bg-slate-700 sm:inline-block"
                    title={`Balance: $${room.voiceLedger.creditBalanceUsd.toFixed(2)}`}
                  >
                    +$5
                  </button>
                </>
              )}
            </>
          ) : (
            <button
              type="button"
              data-testid="claim-audio-host-btn"
              onClick={onClaimAudioHost}
              className="flex items-center gap-1 font-bold hover:text-white"
              title="Tap to take over Speaker Audio Hub"
            >
              <Radio className="h-3.5 w-3.5 text-amber-400" />
              <span>SILENT CLIENT ($0) • Claim Audio</span>
            </button>
          )}
        </div>

        <button
          type="button"
          data-testid="download-session-pack-btn"
          onClick={onDownloadSessionPack}
          className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 font-semibold text-emerald-300 hover:border-emerald-400/50"
          title="Download House-Style Player Session Pack PDF"
        >
          <FileDown className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Pack</span>
        </button>

        <button
          type="button"
          data-testid="open-hero-sheet-btn"
          onClick={onOpenHeroSheet}
          className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 font-semibold text-slate-100 hover:border-cyan-400/50"
        >
          <FileText className="h-3.5 w-3.5 text-cyan-400" />
          <span>Hero</span>
        </button>

        {/* Glanceable AI GM Badge -> Opens Tap-to-Discuss Action Drawer */}
        <button
          type="button"
          data-testid="ai-gm-badge-btn"
          onClick={onOpenGmDrawer}
          className="relative flex items-center gap-1.5 rounded-md border border-cyan-400/60 bg-gradient-to-r from-cyan-500/20 to-sky-500/20 px-2.5 py-1 font-bold text-cyan-200 shadow hover:from-cyan-500/30 hover:to-sky-500/30"
        >
          <MessageSquare className="h-3.5 w-3.5 text-cyan-300" />
          <span>AI GM</span>
          {unreadGmCount > 0 && (
            <span className="rounded-full bg-cyan-400 px-1.5 text-[10px] font-extrabold text-slate-950">
              {unreadGmCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
