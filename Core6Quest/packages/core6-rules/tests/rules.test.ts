import { describe, expect, it } from 'vitest';
import type { CombatUnit } from '@core6/shared-types';
import {
  BASE_CT,
  MAX_SITUATIONAL_BONUS_DICE,
  OwnershipError,
  assertHeroOwnership,
  calculateCoverBetween,
  calculateGridDistance,
  calculateStatUpgradeXp,
  computeShotPreview,
  getRangeBracket,
  isFlanking,
  resolveDamageFromSuccesses,
  stripGmSecrets,
  validateStartingStats,
  MODULE1_THE_RESET_CARTRIDGE,
} from '../src/index.js';

function makeUnit(overrides: Partial<CombatUnit>): CombatUnit {
  return {
    id: 'u_default',
    kind: 'HERO',
    name: 'Test Unit',
    roleLabel: 'Hero',
    ownerParticipantId: 'p1',
    pos: { x: 5, y: 8 },
    hp: 8,
    maxHp: 8,
    ap: 2,
    maxAp: 2,
    majorUsed: false,
    reactionUsed: false,
    moveRange: 4,
    ct: BASE_CT,
    dr: 0,
    meleeDice: 4,
    rangedDice: 3,
    attackCtMod: 0,
    attackMode: 'MELEE',
    statuses: [],
    ...overrides,
  };
}

describe('Core6 deterministic rules math', () => {
  it('validates [3,2,2] stat arrays and XP costs', () => {
    expect(validateStartingStats([3, 2, 2])).toBe(true);
    expect(validateStartingStats([2, 3, 2])).toBe(true);
    expect(validateStartingStats([4, 2, 2])).toBe(false);
    expect(calculateStatUpgradeXp(4, true)).toBe(40);
    expect(calculateStatUpgradeXp(3, false)).toBe(15);
  });

  it('computes Chebyshev distance and Core6 range brackets', () => {
    expect(calculateGridDistance({ x: 2, y: 2 }, { x: 5, y: 6 })).toBe(4);
    expect(getRangeBracket(4)).toEqual({ bracket: 'SHORT', ctMod: 0 });
    expect(getRangeBracket(5)).toEqual({ bracket: 'MEDIUM', ctMod: 1 });
    expect(getRangeBracket(9)).toEqual({ bracket: 'LONG', ctMod: 2 });
  });

  it('computes cover (+1 half, +2 full) from Module 1 arena tiles', () => {
    const encounter = MODULE1_THE_RESET_CARTRIDGE.encounters[0];
    // Firing across Concrete Jersey Barrier (x:1..2, y:6)
    const half = calculateCoverBetween({ x: 1, y: 8 }, { x: 2, y: 5 }, encounter.tiles);
    expect(half.coverType).toBe('HALF');
    expect(half.coverPenalty).toBe(1);
    expect(half.hasLineOfSight).toBe(true);

    // Firing across Medical Delivery Van (x:4..7, y:4..5, FULL cover, blocksLoS)
    const full = calculateCoverBetween({ x: 5, y: 8 }, { x: 5, y: 3 }, encounter.tiles);
    expect(full.coverType).toBe('FULL');
    expect(full.coverPenalty).toBe(2);
    expect(full.hasLineOfSight).toBe(false);
  });

  it('computes flanking (+1d6) and Live Shot Preview with cover + range + cap', () => {
    const encounter = MODULE1_THE_RESET_CARTRIDGE.encounters[0];
    const hero1 = makeUnit({
      id: 'h1',
      name: 'Connor Wolf',
      pos: { x: 5, y: 4 },
      meleeDice: 5,
      attackCtMod: -1,
      statuses: ['RAGING'],
    });
    const hero2 = makeUnit({
      id: 'h2',
      name: 'Hiro',
      ownerParticipantId: 'p2',
      pos: { x: 5, y: 2 },
    });
    const breaker = makeUnit({
      id: 'enemy_breaker',
      kind: 'ENEMY',
      name: 'Breaker',
      ownerParticipantId: null,
      pos: { x: 5, y: 3 },
      ct: 4,
      dr: 1,
    });

    expect(isFlanking(hero1, breaker, [hero1, hero2, breaker])).toBe(true);

    const meleePreview = computeShotPreview(hero1, breaker, 'MELEE', {
      tiles: encounter.tiles,
      units: [hero1, hero2, breaker],
    });
    expect(meleePreview.isFlanking).toBe(true);
    // +1 flanking +1 raging = +2 bonus dice (under +3 cap)
    expect(meleePreview.bonusDice).toBe(2);
    expect(meleePreview.dicePool).toBe(7);
    expect(meleePreview.targetCT).toBe(3); // Base 4 + (-1 accuracy)
    expect(meleePreview.breakdownText).toBe('ROLL: 7d6 | NEED: DC 3+');

    // Enforce +3d6 situational bonus cap
    const thugWithAura = makeUnit({
      id: 'thug',
      kind: 'ENEMY',
      ownerParticipantId: null,
      pos: { x: 5, y: 2 },
      statuses: ['RAGING'],
      meleeDice: 2,
      aiProfile: {
        archetype: 'MELEE_BRUISER',
        preferredRangeMin: 1,
        preferredRangeMax: 1,
        prefersCover: false,
        focusLowestHp: false,
        swarmLeaderId: 'leader',
        leaderAuraBonusDice: 3,
        taunts: [],
      },
    });
    const leader = makeUnit({ id: 'leader', kind: 'ENEMY', pos: { x: 5, y: 1 } });
    const targetHero = makeUnit({ id: 'target_h', pos: { x: 4, y: 2 } });
    const capped = computeShotPreview(thugWithAura, targetHero, 'MELEE', {
      tiles: encounter.tiles,
      units: [thugWithAura, leader, targetHero],
    });
    expect(capped.bonusDice).toBe(MAX_SITUATIONAL_BONUS_DICE);
  });

  it('computes shooting into combat + medium range + cover penalties clamped to 2..6', () => {
    const encounter = MODULE1_THE_RESET_CARTRIDGE.encounters[0];
    const sniper = makeUnit({
      id: 'luna',
      pos: { x: 1, y: 9 },
      rangedDice: 4,
    });
    const allyInMelee = makeUnit({
      id: 'hiro',
      pos: { x: 1, y: 4 },
    });
    const enemyBehindBarrier = makeUnit({
      id: 'thug',
      kind: 'ENEMY',
      ownerParticipantId: null,
      pos: { x: 2, y: 4 },
      ct: 4,
    });
    // Distance = 5 (Medium +1 CT), Barrier Half Cover (+1 CT), Shooting into Combat (+1 CT) -> 4+3=7 -> clamped to 6
    const preview = computeShotPreview(sniper, enemyBehindBarrier, 'RANGED', {
      tiles: encounter.tiles,
      units: [sniper, allyInMelee, enemyBehindBarrier],
    });
    expect(preview.rangeBracket).toBe('MEDIUM');
    expect(preview.coverType).toBe('HALF');
    expect(preview.shootingIntoCombat).toBe(true);
    expect(preview.targetCT).toBe(6);
  });

  it('resolves damage with DR, Critical Hit (2+ sixes), and Critical Fumble', () => {
    const crit = resolveDamageFromSuccesses({
      successes: 3,
      targetDr: 1,
      naturalSixes: 2,
    });
    expect(crit.criticalHit).toBe(true);
    expect(crit.finalDamage).toBe(3); // 3 + 1 crit - 1 DR

    const fumble = resolveDamageFromSuccesses({
      successes: 0,
      targetDr: 0,
      allOnesOnTwoPlus: true,
    });
    expect(fumble.criticalFumble).toBe(true);
    expect(fumble.finalDamage).toBe(0);
  });

  it('enforces Hero ownership lock and strips hiddenGmSecrets', () => {
    const hero = makeUnit({ id: 'h1', ownerParticipantId: 'p1', name: 'Connor Wolf' });
    expect(() => assertHeroOwnership(hero, 'p1')).not.toThrow();
    expect(() => assertHeroOwnership(hero, 'p2')).toThrowError(OwnershipError);

    const pub = stripGmSecrets(MODULE1_THE_RESET_CARTRIDGE);
    expect('hiddenGmSecrets' in pub).toBe(false);
    expect(JSON.stringify(pub)).not.toContain('GM SECRET');
  });
});
