import { describe, expect, it } from 'vitest';
import { CARTRIDGES } from '../../data/cartridges';
import {
  BASE_CT,
  COVER_MODIFIERS,
  CREATION_STAT_ARRAY,
  MAX_EFFECTIVE_DC,
  MIN_DC,
  RANGE_MODIFIERS,
  SITUATIONAL_BONUS_CAP,
  STARTING_AP,
  STARTING_FREE_DISCIPLINES,
  STARTING_HP,
  STARTING_LUCK,
  STARTING_MOVE,
  computeShotPreview,
  hasHybridFlankingRangeConflict,
} from '../core6CombatMath';
import { getInitiativeSequence, resolveSimulatedTurn } from '../enemyAiSimulator';
import type { CartridgeConfig } from '../../types/core6';

describe('Core6 Constants & Character Creation Defaults', () => {
  it('enforces canonical Core6 constants and starting hero array', () => {
    expect(BASE_CT).toBe(4);
    expect(MIN_DC).toBe(2);
    expect(MAX_EFFECTIVE_DC).toBe(6);
    expect(SITUATIONAL_BONUS_CAP).toBe(3);
    expect(CREATION_STAT_ARRAY).toEqual([3, 2, 2]);
    expect(STARTING_HP).toBe(5);
    expect(STARTING_AP).toBe(2);
    expect(STARTING_MOVE).toBe(4);
    expect(STARTING_LUCK).toBe(3);
    expect(STARTING_FREE_DISCIPLINES).toBe(2);
  });

  it('defines canonical cover and range DC modifiers', () => {
    expect(COVER_MODIFIERS).toEqual({
      none: 0,
      barrier: 1,
      high: 2,
    });
    expect(RANGE_MODIFIERS).toEqual({
      short: 0,
      medium: 1,
      long: 2,
    });
  });
});

describe('computeShotPreview', () => {
  it('computes base unadjusted shot with exact ROLL / NEED formatting', () => {
    const result = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 0,
      flanking: false,
      cover: 'none',
      range: 'short',
    });

    expect(result.totalDice).toBe(3);
    expect(result.appliedSituationalBonus).toBe(0);
    expect(result.bonusCapReached).toBe(false);
    expect(result.rawDc).toBe(4);
    expect(result.effectiveDc).toBe(4);
    expect(result.dcCappedByNaturalSix).toBe(false);
    expect(result.calloutText).toBe('ROLL: 3d6 | NEED: DC 4+');
  });

  it('applies barrier (+1 DC) and high (+2 DC) cover modifiers', () => {
    const barrier = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 1,
      flanking: false,
      cover: 'barrier',
      range: 'short',
    });
    expect(barrier.effectiveDc).toBe(5);
    expect(barrier.calloutText).toBe('ROLL: 4d6 | NEED: DC 5+');

    const high = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 1,
      flanking: false,
      cover: 'high',
      range: 'short',
    });
    expect(high.effectiveDc).toBe(6);
    expect(high.calloutText).toBe('ROLL: 4d6 | NEED: DC 6+');
  });

  it('applies flanking (+1d6) and enforces the +3d6 situational bonus cap', () => {
    const withinCap = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 2,
      flanking: true,
      cover: 'none',
      range: 'short',
    });
    expect(withinCap.appliedSituationalBonus).toBe(3);
    expect(withinCap.bonusCapReached).toBe(false);
    expect(withinCap.totalDice).toBe(6);
    expect(withinCap.calloutText).toBe('ROLL: 6d6 | NEED: DC 4+');

    const overCap = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 3,
      flanking: true,
      cover: 'none',
      range: 'short',
    });
    expect(overCap.appliedSituationalBonus).toBe(3);
    expect(overCap.bonusCapReached).toBe(true);
    expect(overCap.totalDice).toBe(6);
    expect(overCap.calloutText).toBe('ROLL: 6d6 | NEED: DC 4+');
  });

  it('applies short (+0), medium (+1), and long (+2) range brackets', () => {
    const short = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 0,
      flanking: false,
      cover: 'none',
      range: 'short',
    });
    const medium = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 0,
      flanking: false,
      cover: 'none',
      range: 'medium',
    });
    const long = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 0,
      flanking: false,
      cover: 'none',
      range: 'long',
    });

    expect(short.effectiveDc).toBe(4);
    expect(medium.effectiveDc).toBe(5);
    expect(long.effectiveDc).toBe(6);
    expect(medium.calloutText).toBe('ROLL: 3d6 | NEED: DC 5+');
    expect(long.calloutText).toBe('ROLL: 3d6 | NEED: DC 6+');
  });

  it('caps effectiveDc at 6+ because natural 6s always hit even with stacked penalties', () => {
    const stacked = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 1,
      flanking: true,
      cover: 'high',
      range: 'long',
      defenderDodge: 1,
      shootingIntoCombat: true,
    });

    expect(stacked.rawDc).toBe(10);
    expect(stacked.effectiveDc).toBe(6);
    expect(stacked.dcCappedByNaturalSix).toBe(true);
    expect(stacked.calloutText).toBe('ROLL: 5d6 | NEED: DC 6+');
  });
});

describe('hasHybridFlankingRangeConflict', () => {
  it('flags only when flanking is paired with medium or long range', () => {
    expect(hasHybridFlankingRangeConflict(false, 'short')).toBe(false);
    expect(hasHybridFlankingRangeConflict(false, 'medium')).toBe(false);
    expect(hasHybridFlankingRangeConflict(false, 'long')).toBe(false);
    expect(hasHybridFlankingRangeConflict(true, 'short')).toBe(false);
    expect(hasHybridFlankingRangeConflict(true, 'medium')).toBe(true);
    expect(hasHybridFlankingRangeConflict(true, 'long')).toBe(true);
  });
});

describe('getInitiativeSequence', () => {
  it('returns canonical turn order sequences for all initiative modes', () => {
    expect(getInitiativeSequence('ALTERNATING')).toEqual(['HERO', 'ENEMY', 'HERO', 'ENEMY']);
    expect(getInitiativeSequence('HERO_AMBUSH')).toEqual(['HERO', 'HERO', 'ENEMY']);
    expect(getInitiativeSequence('ENEMY_AMBUSH')).toEqual(['ENEMY', 'ENEMY', 'HERO']);
  });
});

describe('resolveSimulatedTurn', () => {
  const lumenos = CARTRIDGES['lumenos-reset'];
  const vault5e = CARTRIDGES['vault-5e'];

  it('applies damage = Math.max(0, successes - dr)', () => {
    const preview = computeShotPreview({
      baseStatDice: lumenos.hero.stats.physical,
      disciplineBonusDice: lumenos.hero.primaryDiscipline.bonusDice,
      flanking: false,
      cover: 'none',
      range: 'short',
    });

    // Lumenos Iron Oath Enforcer has DR 1, HP 5
    const absorbed = resolveSimulatedTurn({
      cartridge: lumenos,
      shotPreview: preview,
      reportedSuccesses: 1,
      initiativeMode: 'ALTERNATING',
      targetSlot: 'primary',
    });
    expect(absorbed.heroDamageDealt).toBe(0);
    expect(absorbed.primaryEnemyHpRemaining).toBe(5);

    const pierced = resolveSimulatedTurn({
      cartridge: lumenos,
      shotPreview: preview,
      reportedSuccesses: 3,
      initiativeMode: 'ALTERNATING',
      targetSlot: 'primary',
    });
    expect(pierced.heroDamageDealt).toBe(2);
    expect(pierced.primaryEnemyHpRemaining).toBe(3);

    // Vault 5E Goblin Skirmisher has DR 0, HP 4
    const vaultHit = resolveSimulatedTurn({
      cartridge: vault5e,
      shotPreview: preview,
      reportedSuccesses: 2,
      initiativeMode: 'ALTERNATING',
      targetSlot: 'primary',
    });
    expect(vaultHit.heroDamageDealt).toBe(2);
    expect(vaultHit.primaryEnemyHpRemaining).toBe(2);
  });

  it('enforces strict 2+ natural 6s Critical Hit semantics (never false-positive at DC 4+/5+)', () => {
    const dc4Preview = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 1,
      flanking: false,
      cover: 'none',
      range: 'short',
    });
    const dc6Preview = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 1,
      flanking: false,
      cover: 'high',
      range: 'short',
    });

    // 2 hits at DC 4+ is NOT a crit without explicit natural 6s flag
    const normalMultiHit = resolveSimulatedTurn({
      cartridge: vault5e,
      shotPreview: dc4Preview,
      reportedSuccesses: 2,
      initiativeMode: 'ALTERNATING',
    });
    expect(normalMultiHit.criticalHit).toBe(false);
    expect(normalMultiHit.heroDamageDealt).toBe(2);

    // 1 hit at DC 6+ is NOT a crit (requires 2+ natural 6s)
    const singleSix = resolveSimulatedTurn({
      cartridge: vault5e,
      shotPreview: dc6Preview,
      reportedSuccesses: 1,
      initiativeMode: 'ALTERNATING',
    });
    expect(singleSix.criticalHit).toBe(false);
    expect(singleSix.heroDamageDealt).toBe(1);

    // 2 hits at DC 6+ IS a crit (+1 Overwhelming Damage)
    const doubleSixAtDc6 = resolveSimulatedTurn({
      cartridge: vault5e,
      shotPreview: dc6Preview,
      reportedSuccesses: 2,
      initiativeMode: 'ALTERNATING',
    });
    expect(doubleSixAtDc6.criticalHit).toBe(true);
    expect(doubleSixAtDc6.heroDamageDealt).toBe(3);

    // 2 hits at DC 4+ WITH explicit natural 6s toggle IS a crit
    const explicitCrit = resolveSimulatedTurn({
      cartridge: vault5e,
      shotPreview: dc4Preview,
      reportedSuccesses: 2,
      isNaturalSixCrit: true,
      initiativeMode: 'ALTERNATING',
    });
    expect(explicitCrit.criticalHit).toBe(true);
    expect(explicitCrit.heroDamageDealt).toBe(3);

    // 1 hit WITH explicit natural 6s toggle is still NOT a crit
    const oneHitExplicitFlag = resolveSimulatedTurn({
      cartridge: vault5e,
      shotPreview: dc4Preview,
      reportedSuccesses: 1,
      isNaturalSixCrit: true,
      initiativeMode: 'ALTERNATING',
    });
    expect(oneHitExplicitFlag.criticalHit).toBe(false);
  });

  it('handles All 1s Critical Fumble toggle strictly on 2+ dice with 0 successes', () => {
    const multiDiePreview = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 1,
      flanking: false,
      cover: 'none',
      range: 'short',
    });

    const plainMiss = resolveSimulatedTurn({
      cartridge: lumenos,
      shotPreview: multiDiePreview,
      reportedSuccesses: 0,
      isAllOnesFumble: false,
      initiativeMode: 'ALTERNATING',
    });
    expect(plainMiss.criticalFumble).toBe(false);
    expect(plainMiss.heroDamageDealt).toBe(0);
    expect(plainMiss.logs.some((entry) => entry.headline.includes('Shot Misses'))).toBe(true);

    const fumble = resolveSimulatedTurn({
      cartridge: lumenos,
      shotPreview: multiDiePreview,
      reportedSuccesses: 0,
      isAllOnesFumble: true,
      initiativeMode: 'ALTERNATING',
    });
    expect(fumble.criticalFumble).toBe(true);
    expect(fumble.heroDamageDealt).toBe(0);
    // Fumble grants +1 tactical pressure hit to the retaliating enemy
    expect(fumble.enemyDamageDealt).toBeGreaterThan(plainMiss.enemyDamageDealt);
    expect(fumble.logs.some((entry) => entry.headline.includes('CRITICAL FUMBLE'))).toBe(true);

    // 1 die cannot critically fumble ("All 1s on 2+ dice")
    const oneDiePreview = computeShotPreview({
      baseStatDice: 1,
      disciplineBonusDice: 0,
      flanking: false,
      cover: 'none',
      range: 'short',
    });
    const oneDieZero = resolveSimulatedTurn({
      cartridge: lumenos,
      shotPreview: oneDiePreview,
      reportedSuccesses: 0,
      isAllOnesFumble: true,
      initiativeMode: 'ALTERNATING',
    });
    expect(oneDieZero.criticalFumble).toBe(false);
  });

  it('executes deterministic MELEE_BRUISER and RANGED_SNIPER retaliation targeting', () => {
    const preview = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 1,
      flanking: false,
      cover: 'none',
      range: 'short',
    });

    // Primary surviving enemy is MELEE_BRUISER (Iron Oath Enforcer)
    const bruiserTurn = resolveSimulatedTurn({
      cartridge: lumenos,
      shotPreview: preview,
      reportedSuccesses: 1,
      initiativeMode: 'ALTERNATING',
      heroHpCurrent: 5,
      allyHpCurrent: 5,
    });
    expect(bruiserTurn.retaliatingEnemyName).toBe(lumenos.enemy.name);
    expect(bruiserTurn.retaliationTargetName).toBe(lumenos.hero.name);
    expect(bruiserTurn.enemyDamageDealt).toBe(1); // attackDice 4 -> 2 hits - DR 1 = 1 DMG
    expect(bruiserTurn.heroHpRemaining).toBe(4);
    expect(bruiserTurn.logs.some((entry) => entry.headline.includes('Melee Bruiser \u2192'))).toBe(true);
    expect(bruiserTurn.logs.some((entry) => entry.actor === 'Combat State Sync')).toBe(true);

    // When primary enemy is down (0 HP), RANGED_SNIPER (Harbour Patrol Drone) acts & targets lowest-HP squadmate
    const sniperTurn = resolveSimulatedTurn({
      cartridge: lumenos,
      shotPreview: preview,
      reportedSuccesses: 0,
      initiativeMode: 'ALTERNATING',
      targetSlot: 'secondary',
      primaryEnemyHpCurrent: 0,
      secondaryEnemyHpCurrent: 4,
      heroHpCurrent: 5,
      allyHpCurrent: 2,
    });
    expect(sniperTurn.retaliatingEnemyName).toBe(lumenos.secondaryEnemy.name);
    expect(sniperTurn.retaliationTargetName).toBe(lumenos.ally.name);
    expect(sniperTurn.logs.some((entry) => entry.headline.includes('Ranged Sniper'))).toBe(true);
  });

  it('reduces enemy retaliation hits cleanly as Hero cover shields increase (Exposed -> Barrier -> High)', () => {
    const preview = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 1,
      flanking: false,
      cover: 'none',
      range: 'short',
    });

    const exposedCartridge: CartridgeConfig = {
      ...lumenos,
      hero: { ...lumenos.hero, coverShields: 0 },
      ally: { ...lumenos.ally, coverShields: 0 },
    };
    const highCoverCartridge: CartridgeConfig = {
      ...lumenos,
      hero: { ...lumenos.hero, coverShields: 2 },
      ally: { ...lumenos.ally, coverShields: 2 },
    };

    const exposedTurn = resolveSimulatedTurn({
      cartridge: exposedCartridge,
      shotPreview: preview,
      reportedSuccesses: 1,
      initiativeMode: 'ALTERNATING',
    });
    const barrierTurn = resolveSimulatedTurn({
      cartridge: lumenos,
      shotPreview: preview,
      reportedSuccesses: 1,
      initiativeMode: 'ALTERNATING',
    });
    const highCoverTurn = resolveSimulatedTurn({
      cartridge: highCoverCartridge,
      shotPreview: preview,
      reportedSuccesses: 1,
      initiativeMode: 'ALTERNATING',
    });

    expect(exposedTurn.enemyDamageDealt).toBe(2); // 3 exposed hits - DR 1
    expect(barrierTurn.enemyDamageDealt).toBe(1); // 2 barrier hits - DR 1
    expect(highCoverTurn.enemyDamageDealt).toBe(0); // 1 high cover hit - DR 1
  });

  it('supports SUPPORT_CONTROLLER retaliation and ENEMY_AMBUSH / HERO_AMBUSH turn order', () => {
    const preview = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 1,
      flanking: false,
      cover: 'none',
      range: 'short',
    });

    const controllerCartridge: CartridgeConfig = {
      ...lumenos,
      enemy: {
        ...lumenos.enemy,
        name: 'Westie Stim-Tech',
        aiArchetype: 'SUPPORT_CONTROLLER',
      },
    };

    const controllerTurn = resolveSimulatedTurn({
      cartridge: controllerCartridge,
      shotPreview: preview,
      reportedSuccesses: 1,
      initiativeMode: 'ENEMY_AMBUSH',
    });
    expect(controllerTurn.retaliatingEnemyName).toBe('Westie Stim-Tech');
    expect(controllerTurn.enemyDamageDealt).toBe(0);
    expect(controllerTurn.logs[0].headline).toContain('ENEMY AMBUSH');
    expect(controllerTurn.logs[1].faction).toBe('ENEMY');
    expect(controllerTurn.logs[1].headline).toContain('Support Controller');
    expect(controllerTurn.logs[2].faction).toBe('ENEMY');
    expect(controllerTurn.logs[2].actor).toBe(lumenos.secondaryEnemy.name);
    expect(controllerTurn.logs[3].faction).toBe('HERO');

    // ENEMY_AMBUSH in Vault 5E executes both surviving enemies before Hero recovery
    const vaultEnemyAmbush = resolveSimulatedTurn({
      cartridge: vault5e,
      shotPreview: preview,
      reportedSuccesses: 1,
      initiativeMode: 'ENEMY_AMBUSH',
    });
    expect(vaultEnemyAmbush.logs[1].faction).toBe('ENEMY');
    expect(vaultEnemyAmbush.logs[2].faction).toBe('ENEMY');
    expect(vaultEnemyAmbush.logs[3].faction).toBe('HERO');
    expect(vaultEnemyAmbush.enemyDamageDealt).toBeGreaterThanOrEqual(1);

    const heroAmbushTurn = resolveSimulatedTurn({
      cartridge: lumenos,
      shotPreview: preview,
      reportedSuccesses: 2,
      initiativeMode: 'HERO_AMBUSH',
    });
    expect(heroAmbushTurn.logs[0].headline).toContain('HERO AMBUSH');
    expect(heroAmbushTurn.logs[1].faction).toBe('HERO');
    expect(heroAmbushTurn.logs[1].actor).toBe(lumenos.hero.name);
    expect(heroAmbushTurn.logs[2].faction).toBe('HERO');
    expect(heroAmbushTurn.logs[2].actor).toBe(lumenos.ally.name);
    expect(heroAmbushTurn.logs[2].headline).toContain('Coordinated Ambush');
    expect(heroAmbushTurn.secondaryEnemyHpRemaining).toBeLessThan(lumenos.secondaryEnemy.hpCurrent);
    expect(heroAmbushTurn.logs[3].faction).toBe('ENEMY');
  });

  it('triggers Post-Combat Reset and unlocks persistent Scar when all enemies reach 0 HP', () => {
    const preview = computeShotPreview({
      baseStatDice: 3,
      disciplineBonusDice: 1,
      flanking: true,
      cover: 'none',
      range: 'short',
    });

    const victory = resolveSimulatedTurn({
      cartridge: lumenos,
      shotPreview: preview,
      reportedSuccesses: 3, // 3 - DR 1 = 2 DMG -> finishes 2 HP primary enemy
      initiativeMode: 'ALTERNATING',
      targetSlot: 'primary',
      heroHpCurrent: 2,
      allyHpCurrent: 3,
      primaryEnemyHpCurrent: 2,
      secondaryEnemyHpCurrent: 0,
    });

    expect(victory.encounterCleared).toBe(true);
    expect(victory.primaryEnemyHpRemaining).toBe(0);
    expect(victory.secondaryEnemyHpRemaining).toBe(0);
    expect(victory.retaliatingEnemyName).toBeNull();
    expect(victory.enemyDamageDealt).toBe(0);
    // Post-Combat Reset restores Hero and Ally HP to max
    expect(victory.heroHpRemaining).toBe(lumenos.hero.hpMax);
    expect(victory.allyHpRemaining).toBe(lumenos.ally.hpMax);
    expect(victory.logs.some((entry) => entry.headline.includes('Post-Combat Reset'))).toBe(true);
    expect(victory.logs.some((entry) => entry.headline.includes(lumenos.victoryScar))).toBe(true);
  });
});
