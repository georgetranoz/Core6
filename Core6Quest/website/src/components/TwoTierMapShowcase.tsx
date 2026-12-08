import React, { useEffect, useState } from 'react';
import {
  Compass,
  Crosshair,
  Eye,
  Layers,
  MapPin,
  Move,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ExplorationNode, TwoTierMapShowcaseProps } from '../types/core6';

type CameraPreset = {
  yawDeg: number;
  zoomPct: number;
  panIndex: number;
};

const PAN_STEPS: Array<{ label: string; x: number; y: number }> = [
  { label: 'Center Squad (W/A/S/D)', x: 0, y: 0 },
  { label: 'West Cover Line (A)', x: 14, y: 4 },
  { label: 'North Overlook (W)', x: 0, y: 12 },
  { label: 'East Flank Arc (D)', x: -14, y: -4 },
];

const YAW_TRANSFORMS: Record<number, { rx: number; ry: number; rz: number; compass: string }> = {
  0: { rx: 0, ry: 0, rz: 0, compass: 'N' },
  90: { rx: 4, ry: -6, rz: 1.8, compass: 'E' },
  180: { rx: 7, ry: 0, rz: -2.2, compass: 'S' },
  270: { rx: 4, ry: 6, rz: -1.4, compass: 'W' },
};

const STATE_META: Record<
  ExplorationNode['state'],
  {
    label: string;
    badgeClass: string;
    dotClass: string;
    ringColor: string;
  }
> = {
  CLEARED: {
    label: 'CLEARED',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
    dotClass: 'bg-emerald-400 border-emerald-200',
    ringColor: '#10B981',
  },
  ACTIVE_COMBAT: {
    label: 'ACTIVE COMBAT • 3D ARENA LIVE',
    badgeClass: 'border-rose-400/50 bg-rose-500/20 text-rose-200',
    dotClass: 'bg-rose-500 border-rose-200',
    ringColor: '#EF4444',
  },
  FOG_OF_WAR: {
    label: 'FOG OF WAR • 3D DORMANT',
    badgeClass: 'border-slate-500/40 bg-slate-800/80 text-slate-300',
    dotClass: 'bg-slate-600 border-slate-400',
    ringColor: '#64748B',
  },
};

export const TwoTierMapShowcase: React.FC<TwoTierMapShowcaseProps> = ({ cartridge }) => {
  const isVault = cartridge.id === 'vault-5e';
  const defaultActiveNode =
    cartridge.explorationNodes.find((n) => n.state === 'ACTIVE_COMBAT') ??
    cartridge.explorationNodes[0];

  const [selectedNodeId, setSelectedNodeId] = useState<string>(defaultActiveNode.id);
  const [camera, setCamera] = useState<CameraPreset>({
    yawDeg: 0,
    zoomPct: 100,
    panIndex: 0,
  });

  useEffect(() => {
    const nextDefault =
      cartridge.explorationNodes.find((n) => n.state === 'ACTIVE_COMBAT') ??
      cartridge.explorationNodes[0];
    setSelectedNodeId(nextDefault.id);
    setCamera({
      yawDeg: 0,
      zoomPct: 100,
      panIndex: 0,
    });
  }, [cartridge]);

  const selectedNode =
    cartridge.explorationNodes.find((n) => n.id === selectedNodeId) ?? defaultActiveNode;
  const selectedMeta = STATE_META[selectedNode.state];
  const activePan = PAN_STEPS[camera.panIndex] ?? PAN_STEPS[0];
  const activeYaw = YAW_TRANSFORMS[camera.yawDeg] ?? YAW_TRANSFORMS[0];

  const nodeById = new Map(cartridge.explorationNodes.map((n) => [n.id, n]));

  const rotateCamera = (delta: number) => {
    setCamera((prev) => ({
      ...prev,
      yawDeg: (prev.yawDeg + delta + 360) % 360,
    }));
  };

  const adjustZoom = (delta: number) => {
    setCamera((prev) => ({
      ...prev,
      zoomPct: Math.min(130, Math.max(90, prev.zoomPct + delta)),
    }));
  };

  const cyclePan = () => {
    setCamera((prev) => ({
      ...prev,
      panIndex: (prev.panIndex + 1) % PAN_STEPS.length,
    }));
  };

  const ambientReconImage = isVault
    ? '/assets/vault-5e-diorama.png'
    : '/assets/lumenos-rocks-alley.webp';
  const ambientReconAlt = isVault
    ? 'Torchlit subterranean vault corridor scouting view prior to combat trigger'
    : 'Rain-slicked sandstone alley in The Rocks, Sydney during stealth exploration before combat';

  const threatSpotlightImage = isVault
    ? '/assets/vault-5e-diorama.png'
    : '/assets/lumenos-drone-patrol.webp';
  const threatSpotlightAlt = isVault
    ? 'Converted 5E goblin skirmisher and vault dragon threat zone inside the 3D arena'
    : 'Autonomous Harbour Patrol Drone scanning a Sydney street for failed stealth ambushes';

  return (
    <section
      id="architecture"
      className="relative border-t border-white/10 bg-[#06090F] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="font-tactical text-xs font-bold uppercase tracking-[0.26em] text-[var(--accent-cartridge,#38BDF8)]">
            Two-Tier Spatial Engine • Zero Wasted GPU
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-wide text-slate-50 sm:text-4xl">
            Global Exploration Map Into Combat-Only 3D Arenas
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            Phones should never stall rendering empty stone hallways. Core6 Quest tracks party
            progress on a lightweight SVG node graph with AI GM fog-of-war, then zooms straight
            into a rotatable 3D XCOM-style tabletop arena the instant steel is drawn.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          {/* TIER 1: Interactive Global Exploration Node Map */}
          <div className="flex flex-col rounded-2xl border border-white/10 bg-[#0B111C] p-5 shadow-2xl sm:p-6 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--accent-cartridge,#38BDF8)]/40 bg-[var(--accent-cartridge,#38BDF8)]/10 text-[var(--accent-cartridge,#38BDF8)]">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-tactical text-lg font-bold uppercase tracking-wider text-white">
                    Tier 1 — Global Exploration Graph
                  </h3>
                  <p className="font-mono text-xs text-slate-400">
                    {cartridge.title} • Click any node to inspect state
                  </p>
                </div>
              </div>
              <span className="rounded border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-slate-300">
                Room / City / State
              </span>
            </div>

            {/* Interactive SVG + Node Button Canvas */}
            <div className="relative mt-5 aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/15 bg-[#070B12]">
              <img
                src={ambientReconImage}
                alt={ambientReconAlt}
                width={1024}
                height={576}
                loading="lazy"
                className="h-full w-full object-cover opacity-25 contrast-125 saturate-75"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(6,9,15,0.25),rgba(6,9,15,0.92))]"
              />

              {/* Tactical SVG Grid + Edges */}
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <defs>
                  <pattern
                    id="tier1-grid"
                    width="10"
                    height="10"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 10 0 L 0 0 0 10"
                      fill="none"
                      stroke="rgba(148, 163, 184, 0.10)"
                      strokeWidth="0.35"
                    />
                  </pattern>
                </defs>
                <rect width="100" height="100" fill="url(#tier1-grid)" />

                {cartridge.explorationEdges.map(([fromId, toId]) => {
                  const from = nodeById.get(fromId);
                  const to = nodeById.get(toId);
                  if (!from || !to) return null;
                  const isFogEdge =
                    from.state === 'FOG_OF_WAR' || to.state === 'FOG_OF_WAR';
                  return (
                    <line
                      key={`${fromId}-${toId}`}
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      stroke={
                        isFogEdge
                          ? 'rgba(148, 163, 184, 0.32)'
                          : isVault
                            ? 'rgba(245, 158, 11, 0.72)'
                            : 'rgba(56, 189, 248, 0.75)'
                      }
                      strokeWidth={isFogEdge ? '0.65' : '0.95'}
                      strokeDasharray={isFogEdge ? '2 1.8' : undefined}
                    />
                  );
                })}
              </svg>

              {/* Accessible Interactive Node Buttons */}
              {cartridge.explorationNodes.map((node, index) => {
                const isSelected = node.id === selectedNode.id;
                const meta = STATE_META[node.state];
                const labelAlignClass =
                  node.x > 70
                    ? 'right-0 text-right'
                    : node.x < 25
                      ? 'left-0 text-left'
                      : 'left-1/2 -translate-x-1/2 text-center';

                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedNodeId(node.id)}
                    aria-pressed={isSelected}
                    aria-label={`${node.label}, ${node.tier} tier, status ${meta.label}`}
                    style={{ left: `${node.x}%`, top: `${node.y}%` }}
                    className={`group absolute z-10 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)] ${
                      isSelected
                        ? 'scale-110 border-white bg-[#0D131F] shadow-[0_0_20px_rgba(56,189,248,0.65)]'
                        : 'border-white/50 bg-[#0D131F]/90 hover:scale-105'
                    }`}
                  >
                    <span
                      className={`h-3.5 w-3.5 rounded-full border ${meta.dotClass}`}
                    />
                    <span
                      className={`pointer-events-none absolute top-full mt-1.5 whitespace-nowrap rounded bg-[#06090F]/95 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-tight text-slate-100 ring-1 ring-white/15 ${labelAlignClass}`}
                    >
                      {index + 1}. {node.tier}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quick-Select Node Strip (easy thumb target on 390px mobile) */}
            <div className="mt-4 flex flex-wrap gap-2">
              {cartridge.explorationNodes.map((node) => {
                const isSelected = node.id === selectedNode.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedNodeId(node.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] rounded-lg border px-3 py-2 font-mono text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)] ${
                      isSelected
                        ? 'border-[var(--accent-cartridge,#38BDF8)] bg-[var(--accent-cartridge,#38BDF8)]/15 text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {node.label}
                  </button>
                );
              })}
            </div>

            {/* Selected Exploration Node Intel Card */}
            <div className="mt-4 rounded-xl border border-white/10 bg-[#070B12] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin
                    className="h-4 w-4 shrink-0 text-[var(--accent-cartridge,#38BDF8)]"
                    aria-hidden="true"
                  />
                  <h4 className="font-tactical text-base font-bold uppercase tracking-wide text-white">
                    {selectedNode.label}
                  </h4>
                </div>
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${selectedMeta.badgeClass}`}
                >
                  {selectedMeta.label}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {selectedNode.summary}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 font-mono text-xs text-slate-400">
                <span>Scale: {selectedNode.tier} NODE</span>
                <span>
                  {selectedNode.state === 'ACTIVE_COMBAT'
                    ? '3D Arena JSON Loaded (coverObjects + spawnZones)'
                    : selectedNode.state === 'FOG_OF_WAR'
                      ? 'AI GM Secret Firewall Active • 0 KB 3D Mesh Loaded'
                      : 'Exploration Cleared • Zero Combat Overhead'}
                </span>
              </div>
            </div>
          </div>

          {/* TIER 2: Rotatable 3D XCOM Arena Showcase */}
          <div className="flex flex-col rounded-2xl border border-white/10 bg-[#0B111C] p-5 shadow-2xl sm:p-6 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--accent-cartridge,#38BDF8)]/40 bg-[var(--accent-cartridge,#38BDF8)]/10 text-[var(--accent-cartridge,#38BDF8)]">
                  <Layers className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-tactical text-lg font-bold uppercase tracking-wider text-white">
                    Tier 2 — Combat-Only 3D XCOM Arena
                  </h3>
                  <p className="font-mono text-xs text-slate-400">
                    Three.js Standees • Mobile GPU Safe • WASD / Q / E / Touch
                  </p>
                </div>
              </div>
              <span className="rounded border border-rose-400/35 bg-rose-500/10 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-rose-200">
                Zooms In On Encounter
              </span>
            </div>

            {/* 3D Arena Visual (16:9 Unobstructed HUD) */}
            <div className="mt-5 overflow-hidden rounded-xl border border-white/15 bg-[#06090F]">
              {/* Dedicated Camera Telemetry Strip (Above Diorama — Zero HUD Overlap) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#070B12] px-3 py-2">
                <span className="font-mono text-[11px] font-semibold text-cyan-300">
                  CAM {activeYaw.compass} • YAW {camera.yawDeg}° • ZOOM {camera.zoomPct}%
                </span>
                <span className="font-mono text-[11px] text-slate-300">
                  {activePan.label}
                </span>
              </div>

              <div className="aspect-video w-full overflow-hidden bg-[#06090F]">
                <img
                  src={cartridge.dioramaImage}
                  alt={cartridge.dioramaAlt}
                  width={1376}
                  height={768}
                  loading="lazy"
                  style={{
                    transform: `perspective(900px) translate3d(${activePan.x}px, ${activePan.y}px, 0) scale(${
                      camera.zoomPct / 100
                    }) rotateX(${activeYaw.rx}deg) rotateY(${activeYaw.ry}deg) rotateZ(${activeYaw.rz}deg)`,
                  }}
                  className="h-full w-full object-contain transition-transform duration-300 ease-out motion-reduce:transition-none"
                />
              </div>

              {/* Dedicated Standee Legend Strip (Below Diorama — Zero HUD Overlap) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#070B12] px-3 py-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-amber-300">
                  <Crosshair className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Stylized 3D Standees • Cyan YOU / Amber P2 / Crimson Enemy
                </span>
              </div>
            </div>

            {/* Camera Control Ergonomics Bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#070B12] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => rotateCamera(-90)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-mono text-xs text-slate-200 hover:border-white/35 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Q Rotate -90°
                </button>
                <button
                  type="button"
                  onClick={() => rotateCamera(90)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-mono text-xs text-slate-200 hover:border-white/35 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
                >
                  <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  E Rotate +90°
                </button>
                <button
                  type="button"
                  onClick={cyclePan}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-mono text-xs text-slate-200 hover:border-white/35 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
                >
                  <Move className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  WASD Pan
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustZoom(-10)}
                  aria-label="Zoom out 3D arena preview"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 hover:border-white/35 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
                >
                  <ZoomOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustZoom(10)}
                  aria-label="Zoom in 3D arena preview"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 hover:border-white/35 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cartridge,#38BDF8)]"
                >
                  <ZoomIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Combat-Only 3D JSON Rationale + Tactical Threat Inset */}
            <div className="mt-4 grid gap-3 rounded-xl border border-white/10 bg-[#070B12] p-4 sm:grid-cols-12 sm:items-center">
              <div className="overflow-hidden rounded-lg border border-white/10 sm:col-span-4">
                <img
                  src={threatSpotlightImage}
                  alt={threatSpotlightAlt}
                  width={1024}
                  height={576}
                  loading="lazy"
                  className="aspect-video h-full w-full object-cover"
                />
              </div>
              <div className="sm:col-span-8">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Why Combat-Only 3D JSON Matters</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  The ingestion engine compiles full Tiled-compatible 3D arenas (
                  <code className="font-mono text-xs text-cyan-300">coverObjects</code>,{' '}
                  <code className="font-mono text-xs text-cyan-300">elevation</code>,{' '}
                  <code className="font-mono text-xs text-cyan-300">spawnZones</code>) strictly
                  for combat nodes—keeping phone memory lean and touch pinch/rotate fluid at the
                  dining table.
                </p>
                <div className="mt-2 flex items-center gap-2 font-mono text-[11px] text-slate-400">
                  <Eye className="h-3.5 w-3.5 shrink-0 text-cyan-400" aria-hidden="true" />
                  <span>Active Threat: {cartridge.enemy.name} + {cartridge.secondaryEnemy.name}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
