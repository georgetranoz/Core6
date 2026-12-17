import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { CombatStateTable, CombatUnit, CoverObject, GridPos } from '@core6/shared-types';
import { RotateCcw, RotateCw, Compass, ZoomIn, ZoomOut, Shield, Lock } from 'lucide-react';
import { useCartridgeTheme } from './CartridgeThemeProvider';

interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<{ children: React.ReactNode; fallback: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Graceful fallback if WebGL context cannot initialize on constrained headless driver
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function toWorldPos(gx: number, gy: number, width: number, height: number): [number, number, number] {
  return [gx - width / 2 + 0.5, 0, gy - height / 2 + 0.5];
}

interface CameraRigProps {
  yawSteps: number;
  zoomDelta: number;
  resetSignal: number;
  panSignal: { x: number; z: number; seq: number };
}

function TacticalCameraRig({ yawSteps, zoomDelta, resetSignal, panSignal }: CameraRigProps) {
  const controlsRef = useRef<any>(null);
  const { camera } = useThree();
  const keysPressed = useRef(new Set<string>());
  const lastYaw = useRef(0);
  const lastZoom = useRef(0);
  const lastReset = useRef(0);
  const lastPanSeq = useRef(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      keysPressed.current.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const dt = Math.min(delta, 0.1);
    const panSpeed = 7.5 * dt;
    const rotSpeed = 1.8 * dt;

    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 0.0001) forward.normalize();
    const right = new THREE.Vector3(-forward.z, 0, forward.x);

    const move = new THREE.Vector3();
    if (keysPressed.current.has('w')) move.add(forward);
    if (keysPressed.current.has('s')) move.sub(forward);
    if (keysPressed.current.has('d')) move.add(right);
    if (keysPressed.current.has('a')) move.sub(right);

    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(panSpeed);
      camera.position.add(move);
      controls.target.add(move);
    }

    if (keysPressed.current.has('q') || keysPressed.current.has('e')) {
      const dir = keysPressed.current.has('q') ? 1 : -1;
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dir * rotSpeed);
      camera.position.copy(controls.target).add(offset);
    }

    if (yawSteps !== lastYaw.current) {
      const diff = yawSteps - lastYaw.current;
      lastYaw.current = yawSteps;
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), diff * (Math.PI / 4));
      camera.position.copy(controls.target).add(offset);
    }

    if (zoomDelta !== lastZoom.current) {
      const diff = zoomDelta - lastZoom.current;
      lastZoom.current = zoomDelta;
      const offset = camera.position.clone().sub(controls.target);
      const factor = diff > 0 ? 0.85 : 1.18;
      offset.multiplyScalar(factor);
      if (offset.length() >= 5 && offset.length() <= 24) {
        camera.position.copy(controls.target).add(offset);
      }
    }

    if (panSignal.seq !== lastPanSeq.current) {
      lastPanSeq.current = panSignal.seq;
      const deltaVec = new THREE.Vector3(panSignal.x, 0, panSignal.z);
      camera.position.add(deltaVec);
      controls.target.add(deltaVec);
    }

    if (resetSignal !== lastReset.current) {
      lastReset.current = resetSignal;
      controls.target.set(0, 0, 0.5);
      camera.position.set(0, 11.5, 12.2);
    }

    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      minDistance={5}
      maxDistance={22}
      maxPolarAngle={Math.PI / 2.25}
      minPolarAngle={0.35}
    />
  );
}

function CoverMesh({
  obj,
  width,
  height,
}: {
  obj: CoverObject;
  width: number;
  height: number;
}) {
  const theme = useCartridgeTheme();
  const cx = obj.x + obj.width / 2 - width / 2;
  const cz = obj.y + obj.height / 2 - height / 2;
  const h = obj.cover === 'FULL' ? (obj.kind === 'DELIVERY_VAN' ? 1.55 : 2.1) : 0.72;
  const color =
    obj.kind === 'DELIVERY_VAN'
      ? theme.vanColor
      : obj.kind === 'SEDAN'
        ? theme.sedanColor
        : theme.barrierColor;

  return (
    <group position={[cx, h / 2, cz]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[obj.width - 0.12, h, obj.height - 0.12]} />
        <meshStandardMaterial color={color} roughness={0.65} metalness={0.25} />
      </mesh>
      {obj.kind === 'DELIVERY_VAN' && (
        <>
          <mesh position={[0, h / 2 + 0.04, 0]}>
            <boxGeometry args={[obj.width - 0.28, 0.08, obj.height - 0.28]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[obj.width / 2 - 0.06, -0.1, 0]}>
            <boxGeometry args={[0.04, 0.2, 0.9]} />
            <meshStandardMaterial emissive="#f59e0b" emissiveIntensity={1.5} color="#fbbf24" />
          </mesh>
        </>
      )}
      <Html position={[0, h / 2 + 0.35, 0]} center distanceFactor={13} zIndexRange={[10, 0]}>
        <div className="pointer-events-none select-none whitespace-nowrap rounded border border-slate-500/40 bg-slate-950/85 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-200 shadow">
          {obj.cover === 'FULL' ? 'HIGH COVER +2' : 'BARRIER +1'}
        </div>
      </Html>
    </group>
  );
}

function StandeeUnit({
  unit,
  width,
  height,
  isSelected,
  isTarget,
  isOwnedByMe,
  onSelect,
}: {
  unit: CombatUnit;
  width: number;
  height: number;
  isSelected: boolean;
  isTarget: boolean;
  isOwnedByMe: boolean;
  onSelect: (unit: CombatUnit) => void;
}) {
  const [wx, , wz] = toWorldPos(unit.pos.x, unit.pos.y, width, height);
  const dead = unit.hp <= 0 || unit.statuses.includes('INCAPACITATED');

  const ringColor = dead
    ? '#475569'
    : unit.kind === 'ENEMY'
      ? '#ef4444'
      : isOwnedByMe
        ? '#38bdf8'
        : '#f59e0b';

  const bodyColor = dead
    ? '#334155'
    : unit.kind === 'ENEMY'
      ? unit.aiProfile?.archetype === 'BOSS'
        ? '#b91c1c'
        : '#991b1b'
      : isOwnedByMe
        ? '#0284c7'
        : '#d97706';

  const standeeHeight = unit.aiProfile?.archetype === 'BOSS' ? 1.35 : 1.05;

  return (
    <group
      position={[wx, 0, wz]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(unit);
      }}
    >
      {/* Glowing Faction Base Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.31, 0.43, 28]} />
        <meshBasicMaterial color={isSelected || isTarget ? '#22d3ee' : ringColor} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.32, 0.36, 0.08, 24]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.6} />
      </mesh>

      {/* Stylized 3D Tabletop Miniature Standee */}
      <mesh
        position={[0, standeeHeight / 2 + 0.09, 0]}
        rotation={[0, 0, dead ? Math.PI / 2.2 : 0]}
        castShadow
      >
        <boxGeometry args={[0.42, standeeHeight, 0.14]} />
        <meshStandardMaterial
          color={bodyColor}
          emissive={isSelected || isTarget ? ringColor : '#000000'}
          emissiveIntensity={isSelected || isTarget ? 0.45 : 0.15}
          roughness={0.35}
          metalness={0.3}
        />
      </mesh>

      {/* Visor / Boss Crest Accent */}
      {!dead && (
        <mesh position={[0, standeeHeight * 0.85, 0.08]}>
          <boxGeometry args={[0.26, 0.1, 0.04]} />
          <meshStandardMaterial emissive={ringColor} emissiveIntensity={1.6} color={ringColor} />
        </mesh>
      )}

      {/* Floating Tactical Plate */}
      <Html position={[0, standeeHeight + 0.45, 0]} center distanceFactor={12} zIndexRange={[20, 0]}>
        <button
          type="button"
          onClick={() => onSelect(unit)}
          className={`pointer-events-auto flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold shadow-lg transition ${
            isTarget
              ? 'border-rose-400 bg-rose-950/90 text-rose-100 ring-2 ring-rose-400/60'
              : isSelected
                ? 'border-cyan-300 bg-cyan-950/95 text-cyan-100 ring-2 ring-cyan-400/60'
                : unit.kind === 'ENEMY'
                  ? 'border-rose-500/50 bg-slate-950/85 text-rose-200'
                  : isOwnedByMe
                    ? 'border-cyan-400/50 bg-slate-950/85 text-cyan-100'
                    : 'border-amber-400/50 bg-slate-950/85 text-amber-200'
          }`}
        >
          <span>{unit.name.split(' ')[0]}</span>
          <span className="rounded bg-black/50 px-1 text-[10px] font-mono">
            {unit.hp}/{unit.maxHp}
          </span>
        </button>
      </Html>
    </group>
  );
}

export interface TacticalArena3DProps {
  combatState: CombatStateTable;
  participantId: string;
  selectedUnitId: string | null;
  targetUnitId: string | null;
  reachableTiles: GridPos[];
  actionMode: 'MOVE' | 'ATTACK';
  onSelectUnit: (unit: CombatUnit) => void;
  onSelectMoveTile: (pos: GridPos) => void;
}

export function TacticalArena3D({
  combatState,
  participantId,
  selectedUnitId,
  targetUnitId,
  reachableTiles,
  actionMode,
  onSelectUnit,
  onSelectMoveTile,
}: TacticalArena3DProps) {
  const theme = useCartridgeTheme();
  const [yawSteps, setYawSteps] = useState(0);
  const [zoomDelta, setZoomDelta] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [panSignal, setPanSignal] = useState({ x: 0, z: 0, seq: 0 });

  const selectedUnit = combatState.units.find((u) => u.id === selectedUnitId) ?? null;
  const targetUnit = combatState.units.find((u) => u.id === targetUnitId) ?? null;

  const reachableSet = useMemo(() => {
    const s = new Set<string>();
    for (const p of reachableTiles) s.add(`${p.x},${p.y}`);
    return s;
  }, [reachableTiles]);

  const targetLinePoints = useMemo(() => {
    if (!selectedUnit || !targetUnit || actionMode !== 'ATTACK') return null;
    const [ax, , az] = toWorldPos(selectedUnit.pos.x, selectedUnit.pos.y, combatState.width, combatState.height);
    const [tx, , tz] = toWorldPos(targetUnit.pos.x, targetUnit.pos.y, combatState.width, combatState.height);
    const midX = (ax + tx) / 2;
    const midZ = (az + tz) / 2;
    return [
      [ax, 0.9, az] as [number, number, number],
      [midX, 1.85, midZ] as [number, number, number],
      [tx, 0.9, tz] as [number, number, number],
    ];
  }, [selectedUnit, targetUnit, actionMode, combatState.width, combatState.height]);

  const fallbackBoard = (
    <div
      data-testid="tactical-board-fallback"
      className="flex h-full w-full flex-col items-center justify-center bg-slate-950 p-4 text-center"
    >
      <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
        Tactical Grid Overlay (2D High-Contrast Fallback)
      </p>
      <div
        className="mt-3 grid gap-1 rounded-lg border border-cyan-500/30 bg-slate-900/90 p-2"
        style={{ gridTemplateColumns: `repeat(${combatState.width}, minmax(20px, 28px))` }}
      >
        {combatState.tiles.map((tile) => {
          const unit = combatState.units.find((u) => u.pos.x === tile.x && u.pos.y === tile.y && u.hp > 0);
          const isReachable = actionMode === 'MOVE' && reachableSet.has(`${tile.x},${tile.y}`);
          return (
            <button
              key={`${tile.x}-${tile.y}`}
              type="button"
              onClick={() => {
                if (unit) onSelectUnit(unit);
                else if (isReachable) onSelectMoveTile({ x: tile.x, y: tile.y });
              }}
              className={`flex h-7 w-7 items-center justify-center rounded text-[10px] font-bold transition ${
                unit
                  ? unit.kind === 'ENEMY'
                    ? 'bg-rose-700 text-white'
                    : unit.ownerParticipantId === participantId
                      ? 'bg-cyan-600 text-white'
                      : 'bg-amber-600 text-white'
                  : !tile.walkable
                    ? 'bg-slate-700 text-slate-300'
                    : isReachable
                      ? 'bg-cyan-500/30 ring-1 ring-cyan-400'
                      : 'bg-slate-950/70'
              }`}
              title={`(${tile.x},${tile.y}) ${tile.label ?? ''}`}
            >
              {unit ? unit.name[0] : tile.cover === 'FULL' ? '■' : tile.cover === 'HALF' ? '▪' : ''}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#060911]" data-testid="arena-3d-container">
      <WebGLErrorBoundary fallback={fallbackBoard}>
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ position: [0, 11.5, 12.2], fov: 44 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={[theme.skyColor]} />
          <fog attach="fog" args={[theme.fogColor, 16, 38]} />

          <ambientLight intensity={1.0} color={theme.ambientLightColor} />
          <hemisphereLight args={['#94a3b8', '#0f172a', 0.85]} />
          <directionalLight position={[6, 12, 5]} intensity={1.45} color={theme.keyLightColor} castShadow />
          <pointLight position={[-5, 4, -3]} intensity={1.2} color={theme.rimLightColor} />
          <pointLight position={[5, 4, 4]} intensity={0.9} color={theme.amberHex} />

          <TacticalCameraRig
            yawSteps={yawSteps}
            zoomDelta={zoomDelta}
            resetSignal={resetSignal}
            panSignal={panSignal}
          />

          {/* Street / Vault Base Plane */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
            <planeGeometry args={[combatState.width + 2, combatState.height + 2]} />
            <meshStandardMaterial color={theme.groundColor} roughness={0.85} metalness={0.15} />
          </mesh>

          {/* Tactical Grid Tiles */}
          {combatState.tiles.map((tile) => {
            const [wx, , wz] = toWorldPos(tile.x, tile.y, combatState.width, combatState.height);
            const isReachable = actionMode === 'MOVE' && reachableSet.has(`${tile.x},${tile.y}`);
            return (
              <mesh
                key={`${tile.x},${tile.y}`}
                rotation={[-Math.PI / 2, 0, 0]}
                position={[wx, 0.004, wz]}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isReachable) {
                    onSelectMoveTile({ x: tile.x, y: tile.y });
                  }
                }}
              >
                <planeGeometry args={[0.92, 0.92]} />
                <meshBasicMaterial
                  color={isReachable ? theme.accentHex : theme.gridLineColor}
                  transparent
                  opacity={isReachable ? 0.36 : 0.22}
                />
              </mesh>
            );
          })}

          {/* 3D Cover Props */}
          {combatState.coverObjects.map((obj) => (
            <CoverMesh key={obj.id} obj={obj} width={combatState.width} height={combatState.height} />
          ))}

          {/* Unit Miniature Standees */}
          {combatState.units.map((unit) => (
            <StandeeUnit
              key={unit.id}
              unit={unit}
              width={combatState.width}
              height={combatState.height}
              isSelected={unit.id === selectedUnitId}
              isTarget={unit.id === targetUnitId}
              isOwnedByMe={unit.ownerParticipantId === participantId}
              onSelect={onSelectUnit}
            />
          ))}

          {/* Cyan Shot Targeting Arc */}
          {targetLinePoints && (
            <Line points={targetLinePoints} color={theme.accentHex} lineWidth={2.5} dashed dashSize={0.3} gapSize={0.18} />
          )}
        </Canvas>
      </WebGLErrorBoundary>

      {/* Top-Left Camera Controls & Quick Roster */}
      <div className="pointer-events-none absolute left-3 top-3 z-30 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1.5">
        <div className="pointer-events-auto flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-950/85 p-1 backdrop-blur">
          <button
            type="button"
            aria-label="Rotate camera left (Q)"
            onClick={() => setYawSteps((s) => s + 1)}
            className="flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Q</span>
          </button>
          <button
            type="button"
            aria-label="Rotate camera right (E)"
            onClick={() => setYawSteps((s) => s - 1)}
            className="flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <RotateCw className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline">E</span>
          </button>
          <button
            type="button"
            aria-label="Pan camera"
            onClick={() => setPanSignal((p) => ({ x: 0, z: -0.7, seq: p.seq + 1 }))}
            className="hidden rounded px-2 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-800 sm:inline-block"
            title="WASD Pan supported"
          >
            WASD
          </button>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoomDelta((z) => z + 1)}
            className="rounded p-1 text-slate-200 hover:bg-slate-800"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoomDelta((z) => z - 1)}
            className="rounded p-1 text-slate-200 hover:bg-slate-800"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Reset camera"
            onClick={() => setResetSignal((r) => r + 1)}
            className="rounded p-1 text-slate-200 hover:bg-slate-800"
          >
            <Compass className="h-3.5 w-3.5 text-amber-400" />
          </button>
        </div>

        {/* Accessible Unit Selector Strip (ensures instant tap target on mobile/headless without WebGL raycast flakiness) */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-950/85 p-1 backdrop-blur">
          {combatState.units.map((u) => {
            const owned = u.ownerParticipantId === participantId;
            const active = u.id === selectedUnitId || u.id === targetUnitId;
            const dead = u.hp <= 0;
            return (
              <button
                key={u.id}
                type="button"
                data-testid={`unit-pill-${u.id}`}
                onClick={() => onSelectUnit(u)}
                className={`flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold transition ${
                  dead
                    ? 'bg-slate-900 text-slate-500 line-through'
                    : active
                      ? u.kind === 'ENEMY'
                        ? 'bg-rose-600/80 text-white'
                        : 'bg-cyan-600/80 text-white'
                      : u.kind === 'ENEMY'
                        ? 'bg-rose-950/60 text-rose-200 hover:bg-rose-900/70'
                        : owned
                          ? 'bg-cyan-950/70 text-cyan-200 hover:bg-cyan-900/70'
                          : 'bg-amber-950/60 text-amber-200 hover:bg-amber-900/70'
                }`}
              >
                {u.kind === 'HERO' && !owned && <Lock className="h-3 w-3 text-amber-300" />}
                <span>{u.name.split(' ')[0]}</span>
                <span className="font-mono text-[10px] opacity-80">{u.hp}HP</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reachable Quick Move Bar when in MOVE mode */}
      {actionMode === 'MOVE' && selectedUnit && selectedUnit.ownerParticipantId === participantId && reachableTiles.length > 0 && (
        <div className="pointer-events-auto absolute bottom-3 left-3 right-3 z-30 flex items-center justify-between gap-2 rounded-lg border border-cyan-500/40 bg-slate-950/90 px-3 py-2 text-xs backdrop-blur sm:left-auto sm:right-3 sm:max-w-md">
          <div className="flex items-center gap-1.5 text-cyan-200">
            <Shield className="h-3.5 w-3.5 text-cyan-400" />
            <span>Tap highlighted cyan grid tile or advance toward van:</span>
          </div>
          <button
            type="button"
            data-testid="quick-advance-btn"
            onClick={() => {
              const best = [...reachableTiles].sort((a, b) => a.y - b.y || Math.abs(a.x - 5) - Math.abs(b.x - 5))[0];
              if (best) onSelectMoveTile(best);
            }}
            className="shrink-0 rounded bg-cyan-500 px-2.5 py-1 font-bold text-slate-950 hover:bg-cyan-400"
          >
            Advance Forward
          </button>
        </div>
      )}
    </div>
  );
}
