import { BehaviourTree, State } from 'mistreevous';
import type {
  CombatStateTable,
  CombatUnit,
  Hero,
  ReconciledLogEntry,
} from '@core6/shared-types';
import {
  calculateGridDistance,
  computeShotPreview,
  resolveDamageFromSuccesses,
} from '@core6/core6-rules';
import {
  evaluateTileCoverFromEnemies,
  findAdjacentOpenTiles,
  findShortestPath,
  getReachableTiles,
  pickBestStepToward,
} from './tacticalGrid.js';

export interface EnemyTurnOptions {
  rng?: () => number;
}

function rollServerD6Pool(count: number, targetCT: number, rng: () => number): {
  rolls: number[];
  successes: number;
  naturalSixes: number;
  allOnesOnTwoPlus: boolean;
} {
  const rolls: number[] = [];
  for (let i = 0; i < count; i++) {
    rolls.push(Math.floor(rng() * 6) + 1);
  }
  const successes = rolls.filter((r) => r >= targetCT).length;
  const naturalSixes = rolls.filter((r) => r === 6).length;
  const allOnesOnTwoPlus = count >= 2 && rolls.every((r) => r === 1);
  return { rolls, successes, naturalSixes, allOnesOnTwoPlus };
}

function getLivingHeroes(units: CombatUnit[]): CombatUnit[] {
  return units.filter((u) => u.kind === 'HERO' && u.hp > 0 && !u.statuses.includes('INCAPACITATED'));
}

function appendLog(
  state: CombatStateTable,
  entry: Omit<ReconciledLogEntry, 'id' | 'timestamp'>
): void {
  state.reconciledLog.push({
    ...entry,
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  });
}

function selectMeleeTarget(enemy: CombatUnit, heroes: CombatUnit[]): CombatUnit | undefined {
  return [...heroes].sort((a, b) => {
    const da = calculateGridDistance(enemy.pos, a.pos);
    const db = calculateGridDistance(enemy.pos, b.pos);
    if (da !== db) return da - db;
    if (a.ct !== b.ct) return a.ct - b.ct;
    return a.hp - b.hp;
  })[0];
}

function selectSniperTarget(
  sniper: CombatUnit,
  heroes: CombatUnit[],
  state: CombatStateTable
): CombatUnit | undefined {
  return [...heroes].sort((a, b) => {
    if (a.hp !== b.hp) return a.hp - b.hp;
    const prevA = computeShotPreview(sniper, a, 'RANGED', state);
    const prevB = computeShotPreview(sniper, b, 'RANGED', state);
    return prevA.targetCT - prevB.targetCT;
  })[0];
}

async function moveTowardHero(
  enemy: CombatUnit,
  target: CombatUnit,
  state: CombatStateTable
): Promise<boolean> {
  const adjacentTiles = findAdjacentOpenTiles(state, target.pos, enemy.id);
  if (adjacentTiles.length === 0) return false;

  let bestPath: Array<{ x: number; y: number }> | null = null;
  for (const adj of adjacentTiles) {
    const path = await findShortestPath(state, enemy.pos, adj, enemy.id);
    if (path && (!bestPath || path.length < bestPath.length)) {
      bestPath = path;
    }
  }
  const dest = pickBestStepToward(bestPath, enemy.moveRange);
  if (!dest) return false;

  enemy.pos = dest;
  enemy.ap = Math.max(0, enemy.ap - 1);
  return true;
}

async function moveSniperToCover(
  sniper: CombatUnit,
  heroes: CombatUnit[],
  state: CombatStateTable
): Promise<boolean> {
  const candidates = await getReachableTiles(state, sniper);
  const allOptions = [sniper.pos, ...candidates];
  let bestPos = sniper.pos;
  let bestScore = -999;

  for (const pos of allOptions) {
    const coverEval = evaluateTileCoverFromEnemies(state, pos, heroes);
    const minDist = Math.min(...heroes.map((h) => calculateGridDistance(pos, h.pos)));
    const preferredMin = sniper.aiProfile?.preferredRangeMin ?? 3;
    const preferredMax = sniper.aiProfile?.preferredRangeMax ?? 8;
    const inBracketBonus = minDist >= preferredMin && minDist <= preferredMax ? 3 : -Math.abs(minDist - preferredMin);
    const meleePenalty = minDist <= 1 ? -6 : 0;
    const total = coverEval.score + inBracketBonus + meleePenalty;
    if (total > bestScore) {
      bestScore = total;
      bestPos = pos;
    }
  }

  if (bestPos.x === sniper.pos.x && bestPos.y === sniper.pos.y) {
    return false;
  }
  sniper.pos = bestPos;
  sniper.ap = Math.max(0, sniper.ap - 1);
  return true;
}

function executeDeterministicAttack(
  enemy: CombatUnit,
  target: CombatUnit,
  mode: 'MELEE' | 'RANGED',
  state: CombatStateTable,
  heroesSheetMap: Map<string, Hero>,
  rng: () => number
): void {
  if (enemy.majorUsed || enemy.ap <= 0) return;

  const preview = computeShotPreview(enemy, target, mode, state);
  const rolled = rollServerD6Pool(preview.dicePool, preview.targetCT, rng);
  const dmg = resolveDamageFromSuccesses({
    successes: rolled.successes,
    targetDr: target.dr,
    naturalSixes: rolled.naturalSixes,
    allOnesOnTwoPlus: rolled.allOnesOnTwoPlus,
  });

  enemy.majorUsed = true;
  enemy.ap = Math.max(0, enemy.ap - 1);

  if (dmg.finalDamage > 0) {
    target.hp = Math.max(0, target.hp - dmg.finalDamage);
    if (target.heroId) {
      const sheet = heroesSheetMap.get(target.heroId);
      if (sheet) {
        sheet.hpCurrent = target.hp;
        if (dmg.finalDamage >= 2 && !sheet.wounds.includes('Bruised Ribs (-0, logged)')) {
          sheet.wounds = [...sheet.wounds, `Combat Impact (-${dmg.finalDamage} HP)`].slice(-4);
        }
      }
    }
    if (target.hp === 0 && !target.statuses.includes('INCAPACITATED')) {
      target.statuses.push('INCAPACITATED');
    }
  }

  appendLog(state, {
    round: state.roundNumber,
    actorId: enemy.id,
    actorName: enemy.name,
    faction: 'ENEMY',
    targetId: target.id,
    damageDealt: dmg.finalDamage,
    critical: dmg.criticalHit,
    fumble: dmg.criticalFumble,
    summary: `${enemy.name} (${mode}) attacks ${target.name} [${preview.breakdownText}] -> rolled [${rolled.rolls.join(',')}] (${rolled.successes} hits, ${dmg.finalDamage} dmg after DR ${target.dr}).`,
  });
}

const MELEE_BRUISER_TREE = `root {
  selector {
    sequence {
      condition [CanReachAndAttackMelee]
      action [PerformMeleeAttack]
    }
    sequence {
      action [DashAndGuard]
    }
  }
}`;

const RANGED_SNIPER_TREE = `root {
  sequence {
    action [SeekCoverAndBracket]
    action [FocusLowestHpRanged]
  }
}`;

const SUPPORT_CONTROLLER_TREE = `root {
  sequence {
    action [KeepSafeRange]
    action [DistractOrBuff]
  }
}`;

const BOSS_TREE = `root {
  selector {
    sequence {
      condition [BelowMoraleThreshold]
      action [BossPhaseSurgeAndStrike]
    }
    sequence {
      condition [CanReachAndAttackMelee]
      action [PerformMeleeAttack]
    }
    action [DashAndGuard]
  }
}`;

/**
 * Executes a full deterministic Enemy Turn (or ENEMY_AMBUSH Round 1) across all active
 * enemy units using mistreevous behavior trees, EasyStar pathfinding, and Core6 rules math.
 */
export async function resolveDeterministicEnemyTurn(
  state: CombatStateTable,
  heroes: Hero[],
  options: EnemyTurnOptions = {}
): Promise<void> {
  const rng = options.rng ?? Math.random;
  const heroSheetMap = new Map(heroes.map((h) => [h.id, h]));

  const activeEnemies = state.units.filter(
    (u) => u.kind === 'ENEMY' && u.hp > 0 && !u.statuses.includes('INCAPACITATED')
  );

  for (const enemy of activeEnemies) {
    enemy.ap = enemy.maxAp;
    enemy.majorUsed = false;
    enemy.reactionUsed = false;
    enemy.statuses = enemy.statuses.filter((s) => s !== 'ACTIVE_DEFENCE');

    const livingHeroes = getLivingHeroes(state.units);
    if (livingHeroes.length === 0) break;

    const archetype = enemy.aiProfile?.archetype ?? 'MELEE_BRUISER';

    // Precompute async pathing intent so synchronous mistreevous tree executes cleanly
    let plannedTarget = selectMeleeTarget(enemy, livingHeroes);
    let moved = false;

    if (archetype === 'RANGED_SNIPER') {
      moved = await moveSniperToCover(enemy, livingHeroes, state);
      plannedTarget = selectSniperTarget(enemy, livingHeroes, state);
      if (moved) {
        appendLog(state, {
          round: state.roundNumber,
          actorId: enemy.id,
          actorName: enemy.name,
          faction: 'ENEMY',
          summary: `${enemy.name} repositions into cover at (${enemy.pos.x}, ${enemy.pos.y}).`,
        });
      }
    } else if (plannedTarget && calculateGridDistance(enemy.pos, plannedTarget.pos) > 1) {
      moved = await moveTowardHero(enemy, plannedTarget, state);
      if (moved) {
        appendLog(state, {
          round: state.roundNumber,
          actorId: enemy.id,
          actorName: enemy.name,
          faction: 'ENEMY',
          summary: `${enemy.name} advances to (${enemy.pos.x}, ${enemy.pos.y}) toward ${plannedTarget.name}.`,
        });
      }
    }

    const agent = {
      CanReachAndAttackMelee: () => {
        if (!plannedTarget) return false;
        return calculateGridDistance(enemy.pos, plannedTarget.pos) <= 1 && !enemy.majorUsed;
      },
      BelowMoraleThreshold: () => {
        const thresh = enemy.aiProfile?.moraleThresholdHp ?? 0;
        return enemy.hp <= thresh && thresh > 0;
      },
      PerformMeleeAttack: () => {
        if (!plannedTarget) return State.FAILED;
        if (enemy.aiProfile?.taunts?.length && Math.random() < 0.65) {
          const taunt = enemy.aiProfile.taunts[Math.floor(rng() * enemy.aiProfile.taunts.length)];
          appendLog(state, {
            round: state.roundNumber,
            actorId: enemy.id,
            actorName: enemy.name,
            faction: 'ENEMY',
            summary: `${enemy.name} bellows: "${taunt}"`,
          });
        }
        executeDeterministicAttack(enemy, plannedTarget, 'MELEE', state, heroSheetMap, rng);
        return State.SUCCEEDED;
      },
      DashAndGuard: () => {
        if (!enemy.majorUsed && enemy.ap > 0) {
          if (enemy.rangedDice > 0 && plannedTarget) {
            executeDeterministicAttack(enemy, plannedTarget, 'RANGED', state, heroSheetMap, rng);
          } else {
            if (!enemy.statuses.includes('ACTIVE_DEFENCE')) {
              enemy.statuses.push('ACTIVE_DEFENCE');
            }
            enemy.majorUsed = true;
            enemy.ap = Math.max(0, enemy.ap - 1);
            appendLog(state, {
              round: state.roundNumber,
              actorId: enemy.id,
              actorName: enemy.name,
              faction: 'ENEMY',
              summary: `${enemy.name} braces in Active Defence (+1 CT until next turn).`,
            });
          }
        }
        return State.SUCCEEDED;
      },
      SeekCoverAndBracket: () => State.SUCCEEDED,
      FocusLowestHpRanged: () => {
        if (!plannedTarget) return State.FAILED;
        executeDeterministicAttack(enemy, plannedTarget, 'RANGED', state, heroSheetMap, rng);
        return State.SUCCEEDED;
      },
      KeepSafeRange: () => State.SUCCEEDED,
      DistractOrBuff: () => {
        if (plannedTarget && !enemy.majorUsed) {
          if (!plannedTarget.statuses.includes('DISTRACTED')) {
            plannedTarget.statuses.push('DISTRACTED');
          }
          enemy.majorUsed = true;
          enemy.ap = Math.max(0, enemy.ap - 1);
          appendLog(state, {
            round: state.roundNumber,
            actorId: enemy.id,
            actorName: enemy.name,
            faction: 'ENEMY',
            targetId: plannedTarget.id,
            summary: `${enemy.name} rattles ${plannedTarget.name} with Distract (-1 Defence CT for 1 round).`,
          });
        }
        return State.SUCCEEDED;
      },
      BossPhaseSurgeAndStrike: () => {
        if (!plannedTarget) return State.FAILED;
        appendLog(state, {
          round: state.roundNumber,
          actorId: enemy.id,
          actorName: enemy.name,
          faction: 'ENEMY',
          summary: `${enemy.name} hits Phase Surge below ${enemy.aiProfile?.moraleThresholdHp} HP — fists glowing with kinetic impact!`,
        });
        const mode = calculateGridDistance(enemy.pos, plannedTarget.pos) <= 1 ? 'MELEE' : 'RANGED';
        executeDeterministicAttack(enemy, plannedTarget, mode, state, heroSheetMap, rng);
        return State.SUCCEEDED;
      },
    };

    const definition =
      archetype === 'BOSS'
        ? BOSS_TREE
        : archetype === 'RANGED_SNIPER'
          ? RANGED_SNIPER_TREE
          : archetype === 'SUPPORT_CONTROLLER'
            ? SUPPORT_CONTROLLER_TREE
            : MELEE_BRUISER_TREE;

    const tree = new BehaviourTree(definition, agent);
    tree.step();
  }
}
