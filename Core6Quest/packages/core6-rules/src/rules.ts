import type {
  AdventureCartridge,
  CombatStateTable,
  CombatUnit,
  CoverType,
  GridPos,
  GridTile,
  PublicAdventureCartridge,
  RangeBracket,
  ShotPreview,
} from '@core6/shared-types';

export const BASE_CT = 4;
export const MAX_SITUATIONAL_BONUS_DICE = 3;
export const STARTING_AP = 2;
export const MAX_MAJOR_PER_ROUND = 1;
export const REACTIONS_PER_ROUND = 1;
export const DEFAULT_MOVE = 4;

export class OwnershipError extends Error {
  readonly code = 'OWNERSHIP_VIOLATION';
  constructor(unitName: string, ownerParticipantId: string | null, actorParticipantId: string) {
    super(
      `Ownership lock: "${unitName}" belongs to ${ownerParticipantId ?? 'GM/AI'}, not ${actorParticipantId}.`
    );
    this.name = 'OwnershipError';
  }
}

export function validateStartingStats(stats: [number, number, number]): boolean {
  const sorted = [...stats].sort((a, b) => b - a);
  return sorted[0] === 3 && sorted[1] === 2 && sorted[2] === 2;
}

export function calculateStatUpgradeXp(newLevel: number, isPrimary: boolean): number {
  if (newLevel <= 1) return 0;
  return newLevel * (isPrimary ? 10 : 5);
}

export function calculateDisciplineUpgradeXp(targetLevel: number, isAscendant = false): number {
  const table = isAscendant
    ? { 1: 20, 2: 30, 3: 40, 4: 50, 5: 60 }
    : { 1: 10, 2: 20, 3: 30, 4: 40, 5: 50 };
  return table[targetLevel as 1 | 2 | 3 | 4 | 5] ?? 50;
}

export function calculateGridDistance(a: GridPos, b: GridPos): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

export function getRangeBracket(distance: number): { bracket: RangeBracket; ctMod: number } {
  if (distance <= 4) {
    return { bracket: 'SHORT', ctMod: 0 };
  }
  if (distance <= 8) {
    return { bracket: 'MEDIUM', ctMod: 1 };
  }
  if (distance <= 12) {
    return { bracket: 'LONG', ctMod: 2 };
  }
  return { bracket: 'OUT_OF_RANGE', ctMod: 2 };
}

function getTileAt(pos: GridPos, tiles: GridTile[]): GridTile | undefined {
  return tiles.find((t) => t.x === pos.x && t.y === pos.y);
}

function bresenhamLine(a: GridPos, b: GridPos): GridPos[] {
  const points: GridPos[] = [];
  let x0 = a.x;
  let y0 = a.y;
  const x1 = b.x;
  const y1 = b.y;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  while (true) {
    points.push({ x: x0, y: y0 });
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      y0 += sy;
    }
  }
  return points;
}

/**
 * Computes cover along the line from attacker to target.
 * Rules:
 * - Adjacent attackers (distance <= 1) do not suffer cover penalties unless directly separated by a barrier.
 * - Full cover objects block Line of Sight if strictly obstructing all interior squares, or grant +2 CT if peeking at edge.
 * - Half cover (barriers, parked cars) grants +1 CT when on the defender's shielded side / line of fire.
 */
export function calculateCoverBetween(
  attackerPos: GridPos,
  targetPos: GridPos,
  tiles: GridTile[]
): { coverType: CoverType; coverPenalty: number; hasLineOfSight: boolean } {
  const distance = calculateGridDistance(attackerPos, targetPos);
  if (distance === 0) {
    return { coverType: 'NONE', coverPenalty: 0, hasLineOfSight: true };
  }

  const line = bresenhamLine(attackerPos, targetPos);
  let bestCover: CoverType = 'NONE';
  let blocksCount = 0;

  // Inspect interior tiles along line of fire (especially tiles adjacent to the target)
  const interior = line.slice(1, -1);
  for (let i = 0; i < interior.length; i++) {
    const pt = interior[i];
    const tile = getTileAt(pt, tiles);
    if (!tile) continue;

    if (tile.cover === 'FULL') {
      bestCover = 'FULL';
      if (tile.blocksLoS) {
        blocksCount += 1;
      }
    } else if (tile.cover === 'HALF' && bestCover === 'NONE') {
      bestCover = 'HALF';
    }
  }

  // Also check directional cover immediately next to the defender along the attack vector
  if (bestCover === 'NONE' && distance > 1) {
    const dx = Math.sign(attackerPos.x - targetPos.x);
    const dy = Math.sign(attackerPos.y - targetPos.y);
    const candidateOffsets: GridPos[] = [];
    if (dx !== 0) candidateOffsets.push({ x: targetPos.x + dx, y: targetPos.y });
    if (dy !== 0) candidateOffsets.push({ x: targetPos.x, y: targetPos.y + dy });
    if (dx !== 0 && dy !== 0) candidateOffsets.push({ x: targetPos.x + dx, y: targetPos.y + dy });

    for (const c of candidateOffsets) {
      const tile = getTileAt(c, tiles);
      if (!tile) continue;
      if (tile.cover === 'FULL') {
        bestCover = 'FULL';
        break;
      }
      if (tile.cover === 'HALF') {
        bestCover = 'HALF';
      }
    }
  }

  // Full cover blocks LoS only if the ray passes through >= 2 solid LoS-blocking interior tiles
  const hasLineOfSight = blocksCount < 2;
  const coverPenalty = bestCover === 'FULL' ? 2 : bestCover === 'HALF' ? 1 : 0;

  return { coverType: bestCover, coverPenalty, hasLineOfSight };
}

/**
 * Flanking: Two allied attackers (of the same faction as attacker) stand on opposite
 * sides or opposite corners adjacent to the target (distance === 1).
 */
export function isFlanking(
  attacker: CombatUnit,
  target: CombatUnit,
  units: CombatUnit[]
): boolean {
  if (calculateGridDistance(attacker.pos, target.pos) > 1) {
    return false;
  }
  const ax = attacker.pos.x - target.pos.x;
  const ay = attacker.pos.y - target.pos.y;

  const allies = units.filter(
    (u) =>
      u.id !== attacker.id &&
      u.kind === attacker.kind &&
      u.hp > 0 &&
      !u.statuses.includes('INCAPACITATED') &&
      calculateGridDistance(u.pos, target.pos) === 1
  );

  return allies.some((ally) => {
    const bx = ally.pos.x - target.pos.x;
    const by = ally.pos.y - target.pos.y;
    // Opposite vectors: dot product <= -1 (strictly opposite sides or opposite diagonal corners)
    const dot = ax * bx + ay * by;
    return dot <= -1;
  });
}

/**
 * Shooting Into Combat: Ranged attack against an enemy who has an ally of the shooter
 * adjacent (distance === 1) suffers +1 CT.
 */
export function isShootingIntoCombat(
  attacker: CombatUnit,
  target: CombatUnit,
  units: CombatUnit[],
  mode: 'MELEE' | 'RANGED'
): boolean {
  if (mode !== 'RANGED') return false;
  return units.some(
    (u) =>
      u.id !== attacker.id &&
      u.kind === attacker.kind &&
      u.hp > 0 &&
      !u.statuses.includes('INCAPACITATED') &&
      calculateGridDistance(u.pos, target.pos) === 1
  );
}

/**
 * Computes exact Live Shot Preview ("ROLL: Xd6 | NEED: DC Y+") grounded in Core6 mechanics.
 */
export function computeShotPreview(
  attacker: CombatUnit,
  target: CombatUnit,
  mode: 'MELEE' | 'RANGED',
  state: Pick<CombatStateTable, 'tiles' | 'units'>
): ShotPreview {
  const distance = calculateGridDistance(attacker.pos, target.pos);
  const { bracket, ctMod: rangeCtMod } =
    mode === 'MELEE' ? { bracket: 'SHORT' as RangeBracket, ctMod: 0 } : getRangeBracket(distance);

  const { coverType, coverPenalty, hasLineOfSight } =
    mode === 'MELEE' && distance <= 1
      ? { coverType: 'NONE' as CoverType, coverPenalty: 0, hasLineOfSight: true }
      : calculateCoverBetween(attacker.pos, target.pos, state.tiles);

  const flanking = mode === 'MELEE' ? isFlanking(attacker, target, state.units) : false;
  const intoCombat = isShootingIntoCombat(attacker, target, state.units, mode);

  const baseDice = mode === 'MELEE' ? attacker.meleeDice : Math.max(1, attacker.rangedDice);

  let rawBonusDice = 0;
  const modifiers: string[] = [];

  if (flanking) {
    rawBonusDice += 1;
    modifiers.push('Flanking (+1d6)');
  }
  if (attacker.statuses.includes('RAGING') && mode === 'MELEE') {
    rawBonusDice += 1;
    modifiers.push('Berserker Rage (+1d6)');
  }
  // Iron Oath Master Tactician aura if enemy is adjacent to swarmLeaderId
  if (attacker.aiProfile?.swarmLeaderId) {
    const leader = state.units.find(
      (u) => u.id === attacker.aiProfile?.swarmLeaderId && u.hp > 0 && !u.statuses.includes('INCAPACITATED')
    );
    if (leader && calculateGridDistance(attacker.pos, leader.pos) <= 1) {
      const auraBonus = attacker.aiProfile.leaderAuraBonusDice || 1;
      rawBonusDice += auraBonus;
      modifiers.push(`Master Tactician (+${auraBonus}d6)`);
    }
  }

  const cappedBonusDice = Math.min(MAX_SITUATIONAL_BONUS_DICE, rawBonusDice);
  const dicePool = Math.max(1, baseDice + cappedBonusDice);

  let ct = target.ct;
  if (attacker.attackCtMod !== 0) {
    ct += attacker.attackCtMod;
    modifiers.push(
      attacker.attackCtMod < 0
        ? `Accuracy (${attacker.attackCtMod} CT)`
        : `Weapon Penalty (+${attacker.attackCtMod} CT)`
    );
  }
  if (target.statuses.includes('ACTIVE_DEFENCE')) {
    ct += 1;
    modifiers.push('Active Defence (+1 CT)');
  }
  if (target.statuses.includes('DISTRACTED')) {
    ct -= 1;
    modifiers.push('Distracted (-1 CT)');
  }
  if (target.statuses.includes('RAGING')) {
    ct -= 1;
    modifiers.push('Target Raging (-1 CT)');
  }
  if (coverPenalty > 0) {
    ct += coverPenalty;
    modifiers.push(coverType === 'FULL' ? 'High Cover (+2 CT)' : 'Barrier Cover (+1 CT)');
  }
  if (rangeCtMod > 0) {
    ct += rangeCtMod;
    modifiers.push(`${bracket === 'MEDIUM' ? 'Medium' : 'Long'} Range (+${rangeCtMod} CT)`);
  }
  if (intoCombat) {
    ct += 1;
    modifiers.push('Shooting into Combat (+1 CT)');
  }

  // 1s always miss, 6s always hit -> effective CT always clamped to 2..6
  const targetCT = Math.max(2, Math.min(6, ct));
  const breakdownText = `ROLL: ${dicePool}d6 | NEED: DC ${targetCT}+`;

  return {
    attackerId: attacker.id,
    targetId: target.id,
    mode,
    distance,
    rangeBracket: bracket,
    rangeCtMod,
    coverType,
    coverPenalty,
    isFlanking: flanking,
    shootingIntoCombat: intoCombat,
    dicePool,
    baseDice,
    bonusDice: cappedBonusDice,
    targetCT,
    hasLineOfSight,
    modifiers,
    breakdownText,
  };
}

export function resolveDamageFromSuccesses(input: {
  successes: number;
  damageBonus?: number;
  targetDr: number;
  naturalSixes?: number;
  allOnesOnTwoPlus?: boolean;
}): {
  rawDamage: number;
  finalDamage: number;
  criticalHit: boolean;
  criticalFumble: boolean;
} {
  const criticalFumble = Boolean(input.allOnesOnTwoPlus);
  if (criticalFumble) {
    return {
      rawDamage: 0,
      finalDamage: 0,
      criticalHit: false,
      criticalFumble: true,
    };
  }
  const criticalHit = (input.naturalSixes ?? 0) >= 2;
  const bonus = input.damageBonus ?? 0;
  const critExtra = criticalHit ? 1 : 0; // Overwhelming Damage default +1 on double 6s
  const rawDamage = input.successes > 0 ? input.successes + bonus + critExtra : 0;
  const finalDamage = Math.max(0, rawDamage - Math.max(0, input.targetDr));

  return {
    rawDamage,
    finalDamage,
    criticalHit,
    criticalFumble: false,
  };
}

export function assertHeroOwnership(unit: CombatUnit, participantId: string): void {
  if (unit.kind !== 'HERO' || unit.ownerParticipantId !== participantId) {
    throw new OwnershipError(unit.name, unit.ownerParticipantId, participantId);
  }
}

export function stripGmSecrets(cartridge: AdventureCartridge): PublicAdventureCartridge {
  const { hiddenGmSecrets: _omitted, ...publicPart } = cartridge;
  return structuredClone(publicPart);
}
