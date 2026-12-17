import * as EasyStarNamespace from 'easystarjs';
import * as ROT from 'rot-js';
import type { CombatStateTable, CombatUnit, CoverType, GridPos } from '@core6/shared-types';
import { calculateCoverBetween, calculateGridDistance } from '@core6/core6-rules';

// Handle CJS/ESM interop for EasyStar.js cleanly
const EasyStarJs: any =
  (EasyStarNamespace as any).default?.js ??
  (EasyStarNamespace as any).js ??
  (EasyStarNamespace as any).default ??
  EasyStarNamespace;

function buildWalkabilityMatrix(
  state: Pick<CombatStateTable, 'width' | 'height' | 'tiles' | 'units'>,
  ignoreUnitId?: string
): number[][] {
  const matrix: number[][] = Array.from({ length: state.height }, () =>
    Array.from({ length: state.width }, () => 0)
  );
  for (const tile of state.tiles) {
    if (!tile.walkable) {
      matrix[tile.y][tile.x] = 1;
    }
  }
  for (const u of state.units) {
    if (u.id === ignoreUnitId || u.hp <= 0 || u.statuses.includes('INCAPACITATED')) {
      continue;
    }
    matrix[u.pos.y][u.pos.x] = 1;
  }
  return matrix;
}

export async function findShortestPath(
  state: Pick<CombatStateTable, 'width' | 'height' | 'tiles' | 'units'>,
  from: GridPos,
  to: GridPos,
  movingUnitId: string
): Promise<GridPos[] | null> {
  if (from.x === to.x && from.y === to.y) {
    return [from];
  }
  if (to.x < 0 || to.y < 0 || to.x >= state.width || to.y >= state.height) {
    return null;
  }

  const matrix = buildWalkabilityMatrix(state, movingUnitId);
  if (matrix[to.y][to.x] === 1) {
    return null;
  }

  const easystar = new EasyStarJs();
  easystar.setGrid(matrix);
  easystar.setAcceptableTiles([0]);
  easystar.enableDiagonals();
  easystar.enableCornerCutting();

  return new Promise((resolve) => {
    easystar.findPath(from.x, from.y, to.x, to.y, (path: Array<{ x: number; y: number }> | null) => {
      resolve(path);
    });
    easystar.calculate();
  });
}

export async function getReachableTiles(
  state: Pick<CombatStateTable, 'width' | 'height' | 'tiles' | 'units'>,
  unit: CombatUnit
): Promise<GridPos[]> {
  const reachable: GridPos[] = [];
  const range = unit.statuses.includes('SLOWED') ? Math.max(1, unit.moveRange - 2) : unit.moveRange;
  const matrix = buildWalkabilityMatrix(state, unit.id);

  for (let y = Math.max(0, unit.pos.y - range); y <= Math.min(state.height - 1, unit.pos.y + range); y++) {
    for (let x = Math.max(0, unit.pos.x - range); x <= Math.min(state.width - 1, unit.pos.x + range); x++) {
      if (x === unit.pos.x && y === unit.pos.y) continue;
      if (matrix[y][x] !== 1) {
        const path = await findShortestPath(state, unit.pos, { x, y }, unit.id);
        if (path && path.length - 1 <= range) {
          reachable.push({ x, y });
        }
      }
    }
  }
  return reachable;
}

export function computePreciseLoS(
  state: Pick<CombatStateTable, 'width' | 'height' | 'tiles'>,
  origin: GridPos,
  radius = 12
): Set<string> {
  const tileMap = new Map<string, boolean>();
  for (const t of state.tiles) {
    tileMap.set(`${t.x},${t.y}`, !t.blocksLoS);
  }
  const fov = new ROT.FOV.PreciseShadowcasting((x, y) => {
    if (x < 0 || y < 0 || x >= state.width || y >= state.height) return false;
    return tileMap.get(`${x},${y}`) ?? true;
  });

  const visible = new Set<string>();
  fov.compute(origin.x, origin.y, radius, (x, y) => {
    visible.add(`${x},${y}`);
  });
  return visible;
}

export function evaluateTileCoverFromEnemies(
  state: Pick<CombatStateTable, 'tiles'>,
  candidatePos: GridPos,
  enemies: CombatUnit[]
): { bestCover: CoverType; score: number } {
  let score = 0;
  let bestCover: CoverType = 'NONE';
  for (const enemy of enemies) {
    if (enemy.hp <= 0) continue;
    const res = calculateCoverBetween(enemy.pos, candidatePos, state.tiles);
    if (res.coverType === 'FULL') {
      score += 4;
      bestCover = 'FULL';
    } else if (res.coverType === 'HALF') {
      score += 2;
      if (bestCover === 'NONE') bestCover = 'HALF';
    }
  }
  return { bestCover, score };
}

export function findAdjacentOpenTiles(
  state: Pick<CombatStateTable, 'width' | 'height' | 'tiles' | 'units'>,
  center: GridPos,
  ignoreUnitId?: string
): GridPos[] {
  const matrix = buildWalkabilityMatrix(state, ignoreUnitId);
  const out: GridPos[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = center.x + dx;
      const ny = center.y + dy;
      if (nx >= 0 && ny >= 0 && nx < state.width && ny < state.height && matrix[ny][nx] === 0) {
        out.push({ x: nx, y: ny });
      }
    }
  }
  return out;
}

export function pickBestStepToward(
  path: GridPos[] | null,
  moveRange: number
): GridPos | null {
  if (!path || path.length <= 1) return null;
  const maxIdx = Math.min(path.length - 1, moveRange);
  return path[maxIdx];
}

export function distanceBetween(a: GridPos, b: GridPos): number {
  return calculateGridDistance(a, b);
}
