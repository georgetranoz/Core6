import React from 'react';
import type { ExplorationGraph, ExplorationNode } from '@core6/shared-types';
import { Eye, EyeOff, MapPin, ShieldAlert, Swords, Sparkles, CheckCircle2 } from 'lucide-react';
import { useCartridgeTheme } from '../arena3d/CartridgeThemeProvider';

interface ExplorationMapProps {
  graph: ExplorationGraph;
  onSelectNode: (nodeId: string) => void;
  onStartCombat: (opts: { initiativeMode?: 'ALTERNATING' | 'HERO_AMBUSH' | 'ENEMY_AMBUSH'; stealthCheckPassed?: boolean }) => void;
  onOpenGmDrawer: (prefillPrompt?: string) => void;
  busy: boolean;
}

export function ExplorationMap({
  graph,
  onSelectNode,
  onStartCombat,
  onOpenGmDrawer,
  busy,
}: ExplorationMapProps) {
  const theme = useCartridgeTheme();
  const currentNode = graph.nodes.find((n) => n.id === graph.currentNodeId) ?? graph.nodes[0];

  const isReachableFromCurrent = (node: ExplorationNode) => {
    if (node.revealed) return true;
    return graph.edges.some((e) => e.from === graph.currentNodeId && e.to === node.id);
  };

  return (
    <div
      data-testid="exploration-map-view"
      className="flex h-full flex-col gap-4 overflow-y-auto bg-[#060911] p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
            Global Exploration Map — Tier 1 (GM Fog-of-War)
          </p>
          <h2 className="text-lg font-bold text-slate-100 sm:text-xl">
            Lumenos City: Route to the Safe House
          </h2>
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${theme.badgeClass}`}>
          {theme.label}
        </span>
      </div>

      {/* SVG Node Graph */}
      <div className="relative overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3 shadow-inner">
        <svg viewBox="0 0 1220 340" className="h-56 w-full min-w-[680px]">
          {/* Edges */}
          {graph.edges.map((edge) => {
            const from = graph.nodes.find((n) => n.id === edge.from);
            const to = graph.nodes.find((n) => n.id === edge.to);
            if (!from || !to) return null;
            const visible = from.revealed || to.revealed;
            return (
              <g key={`${edge.from}->${edge.to}`}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={visible ? theme.accentHex : '#1e293b'}
                  strokeWidth={visible ? 2.5 : 1.5}
                  strokeDasharray={to.revealed ? undefined : '6 6'}
                  opacity={visible ? 0.7 : 0.35}
                />
                {edge.label && visible && (
                  <text
                    x={(from.x + to.x) / 2}
                    y={(from.y + to.y) / 2 - 10}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {edge.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {graph.nodes.map((node) => {
            const isCurrent = node.id === graph.currentNodeId;
            const canClick = isReachableFromCurrent(node);
            const strokeColor = isCurrent
              ? '#22d3ee'
              : node.isCombatZone && node.revealed
                ? '#f43f5e'
                : node.revealed
                  ? '#38bdf8'
                  : '#334155';

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => canClick && !busy && onSelectNode(node.id)}
                className={canClick ? 'cursor-pointer' : 'cursor-not-allowed'}
              >
                <circle
                  r={isCurrent ? 28 : 22}
                  fill={isCurrent ? '#0c4a6e' : node.revealed ? '#0f172a' : '#020617'}
                  stroke={strokeColor}
                  strokeWidth={isCurrent ? 3.5 : 2}
                />
                {isCurrent && (
                  <circle
                    r={35}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth={1.5}
                    opacity={0.45}
                  />
                )}
                <text
                  y={5}
                  textAnchor="middle"
                  fill={node.revealed ? '#f8fafc' : '#475569'}
                  fontSize="11"
                  fontWeight="700"
                >
                  {node.revealed ? (node.isCombatZone ? '3D' : node.cleared ? '✓' : '●') : '?'}
                </text>
                <text
                  y={48}
                  textAnchor="middle"
                  fill={node.revealed ? '#e2e8f0' : '#475569'}
                  fontSize="12"
                  fontWeight="700"
                >
                  {node.revealed ? node.label : 'Fog of War'}
                </text>
                <text
                  y={64}
                  textAnchor="middle"
                  fill={node.revealed ? '#94a3b8' : '#334155'}
                  fontSize="10"
                >
                  {node.revealed ? node.subtitle : 'Advance to reveal'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Active Node Story & Tactical Decision Card */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-cyan-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                Active Location ({currentNode.tier})
              </span>
            </div>
            <span className="flex items-center gap-1 text-xs text-slate-400">
              {currentNode.revealed ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {currentNode.cleared ? 'Explored' : 'Active Scene'}
            </span>
          </div>

          <h3 className="mt-1.5 text-lg font-bold text-white">{currentNode.label}</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">{currentNode.readAloud}</p>

          {currentNode.skillPrompt && (
            <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-950/20 p-3">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Non-Combat Core6 Check: {currentNode.skillPrompt.label}
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Roll <span className="font-semibold text-white">{currentNode.skillPrompt.stat.toUpperCase()}</span> d6s —{' '}
                Need <span className="font-bold text-amber-300">{currentNode.skillPrompt.dcSuccesses} successes</span>{' '}
                on {currentNode.skillPrompt.targetNumber}+.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenGmDrawer(
                      `We rolled physical dice for "${currentNode.skillPrompt!.label}" and succeeded (${currentNode.skillPrompt!.dcSuccesses} hits)!`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Yes (Passed Check)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenGmDrawer(
                      `We failed "${currentNode.skillPrompt!.label}" — tell us how it complicates the scene!`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-950/60 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-900/70"
                >
                  Fail
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Combat Encounter Launcher Card */}
        <div className="flex flex-col justify-between rounded-xl border border-cyan-500/30 bg-slate-900/85 p-4">
          <div>
            <div className="flex items-center gap-2 text-cyan-300">
              <Swords className="h-4 w-4" />
              <span className="text-xs font-bold uppercase tracking-wider">3D Combat Zone Entry</span>
            </div>
            <h4 className="mt-1.5 text-base font-bold text-white">
              Carjacking Blockade (Scene 4)
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Zoom from the strategic street map directly into the rotatable 3D XCOM diorama around the stranded medical delivery van.
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              data-testid="enter-combat-standard-btn"
              disabled={busy}
              onClick={() => onStartCombat({ initiativeMode: 'ALTERNATING' })}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
            >
              <Swords className="h-4 w-4" />
              Enter 3D Arena (Heroes First)
            </button>

            <button
              type="button"
              data-testid="enter-combat-hero-ambush-btn"
              disabled={busy}
              onClick={() => onStartCombat({ stealthCheckPassed: true })}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/60 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-900/70 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Stealth Passed → Hero Ambush R1
            </button>

            <button
              type="button"
              data-testid="enter-combat-enemy-ambush-btn"
              disabled={busy}
              onClick={() => onStartCombat({ stealthCheckPassed: false })}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-500/50 bg-rose-950/70 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-900/80 disabled:opacity-50"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Failed Stealth → Enemy Ambush R1
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
