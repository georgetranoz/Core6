import type {
  AllyPreset,
  CartridgeConfig,
  CoverLevel,
  EnemyAIArchetype,
  EnemyUnitPreset,
  HeroPreset,
  InitiativeMode,
  ShotPreviewResult,
  TacticalTurnLogEntry,
} from '../types/core6';

export interface SimulatedTurnInput {
  cartridge: CartridgeConfig;
  shotPreview: ShotPreviewResult;
  reportedSuccesses: number; // 0..5 (5 represents 5+)
  isNaturalSixCrit?: boolean;
  isAllOnesFumble?: boolean;
  initiativeMode: InitiativeMode;
  targetSlot?: 'primary' | 'secondary';
  heroHpCurrent?: number;
  allyHpCurrent?: number;
  primaryEnemyHpCurrent?: number;
  secondaryEnemyHpCurrent?: number;
}

export interface SimulatedTurnResult {
  logs: TacticalTurnLogEntry[];
  criticalHit: boolean;
  criticalFumble: boolean;
  heroDamageDealt: number;
  enemyDamageDealt: number;
  retaliatingEnemyName: string | null;
  retaliationTargetName: string | null;
  heroHpRemaining: number;
  allyHpRemaining: number;
  primaryEnemyHpRemaining: number;
  secondaryEnemyHpRemaining: number;
  encounterCleared: boolean;
  initiativeSequence: Array<'HERO' | 'ENEMY'>;
}

export function getInitiativeSequence(mode: InitiativeMode): Array<'HERO' | 'ENEMY'> {
  switch (mode) {
    case 'HERO_AMBUSH':
      return ['HERO', 'HERO', 'ENEMY'];
    case 'ENEMY_AMBUSH':
      return ['ENEMY', 'ENEMY', 'HERO'];
    case 'ALTERNATING':
    default:
      return ['HERO', 'ENEMY', 'HERO', 'ENEMY'];
  }
}

function formatArchetypeLabel(archetype: EnemyAIArchetype): string {
  switch (archetype) {
    case 'MELEE_BRUISER':
      return 'Melee Bruiser';
    case 'RANGED_SNIPER':
      return 'Ranged Sniper';
    case 'SUPPORT_CONTROLLER':
      return 'Support Controller';
    case 'BOSS':
      return 'Boss';
  }
}

function getCoverDcModifier(cover: CoverLevel): number {
  if (cover === 'high') return 2;
  if (cover === 'barrier') return 1;
  return 0;
}

/**
 * Deterministic expected physical d6 hits from `attackDice` vs cover-modified Defense DC.
 * Cover shields elevate Defense DC (`4 + coverShields`, capped at 6):
 * - Exposed (DC 4+): ~60% conversion (`Math.ceil(attackDice * 0.6)`)
 * - Barrier Cover (DC 5+): 50% conversion (`Math.floor(attackDice / 2)`)
 * - High Cover (DC 6+): ~33% conversion (`Math.floor(attackDice / 3)`)
 */
function computeCoverAwareHits(
  attackDice: number,
  targetDc: number,
  fumbleExposureBonus: number,
): { exposedHits: number; coverHits: number; totalHits: number } {
  const exposedHits = Math.max(1, Math.ceil(attackDice * 0.6));
  let coverHits: number;
  if (targetDc >= 6) {
    coverHits = Math.max(1, Math.floor(attackDice / 3));
  } else if (targetDc === 5) {
    coverHits = Math.max(1, Math.floor(attackDice / 2));
  } else {
    coverHits = exposedHits;
  }

  return {
    exposedHits,
    coverHits,
    totalHits: Math.max(1, coverHits + fumbleExposureBonus),
  };
}

interface CombatantTarget {
  kind: 'hero' | 'ally';
  name: string;
  hpCurrent: number;
  hpMax: number;
  physicalCt: number;
  mentalCt: number;
  dr: number;
  coverShields: 0 | 1 | 2;
  highestStat: number;
}

function buildSquadTargets(
  hero: HeroPreset,
  ally: AllyPreset,
  heroHpCurrent: number,
  allyHpCurrent: number,
): CombatantTarget[] {
  return [
    {
      kind: 'hero',
      name: hero.name,
      hpCurrent: heroHpCurrent,
      hpMax: hero.hpMax,
      physicalCt: hero.ct.physical,
      mentalCt: hero.ct.mental,
      dr: hero.dr,
      coverShields: hero.coverShields,
      highestStat: Math.max(hero.stats.physical, hero.stats.mental, hero.stats.social),
    },
    {
      kind: 'ally',
      name: ally.name,
      hpCurrent: allyHpCurrent,
      hpMax: ally.hpMax,
      physicalCt: ally.ct.physical,
      mentalCt: ally.ct.mental,
      dr: ally.dr,
      coverShields: ally.coverShields,
      highestStat: Math.max(ally.stats.physical, ally.stats.mental, ally.stats.social),
    },
  ];
}

function selectMeleeTarget(targets: CombatantTarget[]): CombatantTarget {
  const living = targets.filter((t) => t.hpCurrent > 0);
  const pool = living.length > 0 ? living : targets;
  return [...pool].sort((a, b) => {
    if (a.physicalCt !== b.physicalCt) return a.physicalCt - b.physicalCt;
    if (a.coverShields !== b.coverShields) return a.coverShields - b.coverShields;
    return a.kind === 'hero' ? -1 : 1;
  })[0];
}

function selectSniperTarget(targets: CombatantTarget[]): CombatantTarget {
  const living = targets.filter((t) => t.hpCurrent > 0);
  const pool = living.length > 0 ? living : targets;
  return [...pool].sort((a, b) => {
    if (a.hpCurrent !== b.hpCurrent) return a.hpCurrent - b.hpCurrent;
    if (a.coverShields !== b.coverShields) return a.coverShields - b.coverShields;
    return a.kind === 'hero' ? -1 : 1;
  })[0];
}

function selectControllerTarget(targets: CombatantTarget[]): CombatantTarget {
  const living = targets.filter((t) => t.hpCurrent > 0);
  const pool = living.length > 0 ? living : targets;
  return [...pool].sort((a, b) => {
    if (b.highestStat !== a.highestStat) return b.highestStat - a.highestStat;
    return a.mentalCt - b.mentalCt;
  })[0];
}

function resolveEnemyBehavior(
  enemy: EnemyUnitPreset,
  hero: HeroPreset,
  ally: AllyPreset,
  heroHpCurrent: number,
  allyHpCurrent: number,
  fumbleExposureBonus: number,
): {
  log: TacticalTurnLogEntry;
  targetKind: 'hero' | 'ally';
  targetName: string;
  damageDealt: number;
} {
  const targets = buildSquadTargets(hero, ally, heroHpCurrent, allyHpCurrent);
  const archetypeLabel = formatArchetypeLabel(enemy.aiArchetype);

  if (enemy.aiArchetype === 'SUPPORT_CONTROLLER') {
    const target = selectControllerTarget(targets);
    return {
      targetKind: target.kind,
      targetName: target.name,
      damageDealt: 0,
      log: {
        id: `enemy-${enemy.id}`,
        faction: 'ENEMY',
        actor: enemy.name,
        headline: `${archetypeLabel} \u2192 Distract (-1 CT) on ${target.name}`,
        detail: `${enemy.name} holds max safe range and applies Distract (-1 CT Defence for 1 round) to highest-stat Hero ${target.name} while preserving squad formation.`,
      },
    };
  }

  if (enemy.aiArchetype === 'RANGED_SNIPER') {
    const target = selectSniperTarget(targets);
    const targetDc = Math.min(6, target.physicalCt + target.coverShields);
    const { exposedHits, coverHits, totalHits } = computeCoverAwareHits(
      enemy.attackDice,
      targetDc,
      fumbleExposureBonus,
    );
    const netDamage = Math.max(0, totalHits - target.dr);
    const updatedHp = Math.max(0, target.hpCurrent - netDamage);
    const coverLabel =
      target.coverShields > 0
        ? `DC ${target.physicalCt} + ${target.coverShields} Cover = DC ${targetDc}+ (${exposedHits} exposed \u2192 ${coverHits} behind cover)`
        : `DC ${targetDc}+ (Exposed)`;

    return {
      targetKind: target.kind,
      targetName: target.name,
      damageDealt: netDamage,
      log: {
        id: `enemy-${enemy.id}`,
        faction: 'ENEMY',
        actor: enemy.name,
        headline: `${archetypeLabel} \u2192 Focus-Fires ${target.name} (${netDamage} DMG)`,
        detail: `${enemy.name} repositions into Cover outside melee, targets lowest-HP/lowest-shield unit ${target.name}, rolls ${enemy.attackDice}d6 vs ${coverLabel}: ${totalHits} hit${totalHits === 1 ? '' : 's'} - DR ${target.dr} = ${netDamage} DMG (HP ${target.hpCurrent} \u2192 ${updatedHp}/${target.hpMax}).`,
      },
    };
  }

  // MELEE_BRUISER or BOSS
  const target = selectMeleeTarget(targets);
  const targetDc = Math.min(6, target.physicalCt + target.coverShields);
  const { exposedHits, coverHits, totalHits } = computeCoverAwareHits(
    enemy.attackDice,
    targetDc,
    fumbleExposureBonus,
  );
  const netDamage = Math.max(0, totalHits - target.dr);
  const updatedHp = Math.max(0, target.hpCurrent - netDamage);
  const coverLabel =
    target.coverShields > 0
      ? `DC ${target.physicalCt} + ${target.coverShields} Cover = DC ${targetDc}+ (${exposedHits} exposed \u2192 ${coverHits} behind cover)`
      : `DC ${targetDc}+ (Exposed)`;

  return {
    targetKind: target.kind,
    targetName: target.name,
    damageDealt: netDamage,
    log: {
      id: `enemy-${enemy.id}`,
      faction: 'ENEMY',
      actor: enemy.name,
      headline: `${archetypeLabel} \u2192 Strikes ${target.name} (${netDamage} DMG)`,
      detail: `${enemy.name} closes along shortest grid path toward lowest-CT unit ${target.name}, rolls ${enemy.attackDice}d6 vs ${coverLabel}: ${totalHits} hit${totalHits === 1 ? '' : 's'} - DR ${target.dr} = ${netDamage} DMG (HP ${target.hpCurrent} \u2192 ${updatedHp}/${target.hpMax}).`,
    },
  };
}

function resolveAllyAmbushStrike(
  ally: AllyPreset,
  target: EnemyUnitPreset,
  targetHpStart: number,
): { log: TacticalTurnLogEntry; damageDealt: number; targetHpAfter: number } {
  const allyAttackDice = ally.stats.physical + 1; // Coordinated ambush flanking bonus (+1d6)
  const targetDc = Math.min(6, 4 + getCoverDcModifier(target.defaultCover) + target.dodgeCtBonus);
  const rawHits = targetDc >= 6 ? 1 : 2;
  const damageDealt = Math.max(0, rawHits - target.dr);
  const targetHpAfter = Math.max(0, targetHpStart - damageDealt);

  return {
    damageDealt,
    targetHpAfter,
    log: {
      id: `hero-ally-ambush-${target.id}`,
      faction: 'HERO',
      actor: ally.name,
      headline: `Coordinated Ambush \u2192 ${damageDealt} DMG on ${target.name}`,
      detail: `${ally.name} executes Round 1 ambush follow-up (${allyAttackDice}d6 with +1d6 Flank vs DC ${targetDc}+): ${rawHits} hit${rawHits === 1 ? '' : 's'} - DR ${target.dr} = ${damageDealt} net DMG. ${target.name} HP: ${targetHpStart} \u2192 ${targetHpAfter}/${target.hpMax}.`,
    },
  };
}

export function resolveSimulatedTurn(input: SimulatedTurnInput): SimulatedTurnResult {
  const {
    cartridge,
    shotPreview,
    initiativeMode,
    targetSlot = 'primary',
    isNaturalSixCrit = false,
    isAllOnesFumble = false,
  } = input;

  const reportedSuccesses = Math.max(0, Math.min(5, Math.floor(input.reportedSuccesses)));
  let heroHpCurrent = input.heroHpCurrent ?? cartridge.hero.hpCurrent;
  let allyHpCurrent = input.allyHpCurrent ?? cartridge.ally.hpCurrent;
  let primaryEnemyHpCurrent = input.primaryEnemyHpCurrent ?? cartridge.enemy.hpCurrent;
  let secondaryEnemyHpCurrent =
    input.secondaryEnemyHpCurrent ?? cartridge.secondaryEnemy.hpCurrent;

  const targetEnemy = targetSlot === 'secondary' ? cartridge.secondaryEnemy : cartridge.enemy;
  const initiativeSequence = getInitiativeSequence(initiativeMode);

  // Strict Core6 Crit & Fumble rules (SPEC.md §4.3)
  const criticalHit =
    reportedSuccesses >= 2 && (shotPreview.effectiveDc === 6 || isNaturalSixCrit);
  const criticalFumble =
    shotPreview.totalDice >= 2 && reportedSuccesses === 0 && isAllOnesFumble;

  const logs: TacticalTurnLogEntry[] = [];
  let totalEnemyDamageDealt = 0;
  let retaliatingEnemyName: string | null = null;
  let retaliationTargetName: string | null = null;

  const runEnemySquadStep = (fumbleExposureBonus: number): void => {
    const activeEnemies: EnemyUnitPreset[] = [];
    if (primaryEnemyHpCurrent > 0) activeEnemies.push(cartridge.enemy);
    if (secondaryEnemyHpCurrent > 0) activeEnemies.push(cartridge.secondaryEnemy);

    if (initiativeMode === 'ENEMY_AMBUSH') {
      // In ENEMY_AMBUSH, ALL surviving enemies act in Round 1 before Heroes recover
      for (const enemyUnit of activeEnemies) {
        const result = resolveEnemyBehavior(
          enemyUnit,
          cartridge.hero,
          cartridge.ally,
          heroHpCurrent,
          allyHpCurrent,
          fumbleExposureBonus,
        );
        logs.push(result.log);
        totalEnemyDamageDealt += result.damageDealt;
        if (retaliatingEnemyName === null) {
          retaliatingEnemyName = enemyUnit.name;
          retaliationTargetName = result.targetName;
        }
        if (result.targetKind === 'hero') {
          heroHpCurrent = Math.max(0, heroHpCurrent - result.damageDealt);
        } else {
          allyHpCurrent = Math.max(0, allyHpCurrent - result.damageDealt);
        }
      }
      return;
    }

    // Standard ALTERNATING or HERO_AMBUSH: surviving active enemy acts
    if (activeEnemies.length > 0) {
      const retaliatingEnemy = activeEnemies[0];
      const result = resolveEnemyBehavior(
        retaliatingEnemy,
        cartridge.hero,
        cartridge.ally,
        heroHpCurrent,
        allyHpCurrent,
        fumbleExposureBonus,
      );
      logs.push(result.log);
      totalEnemyDamageDealt += result.damageDealt;
      retaliatingEnemyName = retaliatingEnemy.name;
      retaliationTargetName = result.targetName;
      if (result.targetKind === 'hero') {
        heroHpCurrent = Math.max(0, heroHpCurrent - result.damageDealt);
      } else {
        allyHpCurrent = Math.max(0, allyHpCurrent - result.damageDealt);
      }
    }
  };

  if (initiativeMode === 'ENEMY_AMBUSH') {
    logs.push({
      id: 'ambush-enemy-override',
      faction: 'SYSTEM',
      actor: 'Initiative Override',
      headline: 'ENEMY AMBUSH ROUND 1 (ENEMY \u2192 ENEMY \u2192 HERO)',
      detail:
        'Failed Stealth alert revoked Hero Round 1 initiative; all surviving enemy units execute deterministic ambush actions before Heroes recover.',
    });
    runEnemySquadStep(criticalFumble ? 1 : 0);
  } else if (initiativeMode === 'HERO_AMBUSH') {
    logs.push({
      id: 'ambush-hero-override',
      faction: 'SYSTEM',
      actor: 'Initiative Override',
      headline: 'HERO AMBUSH ROUND 1 (HERO \u2192 HERO \u2192 ENEMY)',
      detail:
        'All Heroes execute Round 1 uninterrupted (Lead Strike + P2 Coordinated Follow-Up) before surviving enemies retaliate.',
    });
  }

  // Hero Primary Action
  const targetEnemyHpStart =
    targetSlot === 'secondary' ? secondaryEnemyHpCurrent : primaryEnemyHpCurrent;

  let heroDamageDealt = 0;

  if (criticalFumble) {
    logs.push({
      id: 'hero-fumble',
      faction: 'HERO',
      actor: cartridge.hero.name,
      headline: `CRITICAL FUMBLE — All 1s on ${shotPreview.totalDice}d6 (0 Hits)`,
      detail: `${cartridge.hero.name}'s roll against ${targetEnemy.name} triggers a Critical Fumble (Weapon Jam / Exposed); 0 damage dealt and enemy gains +1 tactical pressure.`,
    });
  } else if (reportedSuccesses === 0) {
    logs.push({
      id: 'hero-miss',
      faction: 'HERO',
      actor: cartridge.hero.name,
      headline: `0 Successes vs DC ${shotPreview.effectiveDc}+ — Shot Misses`,
      detail: `${cartridge.hero.name} rolled ${shotPreview.totalDice}d6 needing DC ${shotPreview.effectiveDc}+ and reported 0 successes. ${targetEnemy.name} remains at ${targetEnemyHpStart}/${targetEnemy.hpMax} HP.`,
    });
  } else {
    const critBonus = criticalHit ? 1 : 0;
    const rawDamage = reportedSuccesses + critBonus;
    heroDamageDealt = Math.max(0, rawDamage - targetEnemy.dr);
    const postHitHp = Math.max(0, targetEnemyHpStart - heroDamageDealt);

    const critLabel = criticalHit ? ' [CRITICAL HIT: 2+ Natural 6s • Overwhelming Damage +1]' : '';
    const drNote =
      heroDamageDealt === 0 && targetEnemy.dr > 0
        ? `absorbed by DR ${targetEnemy.dr} (0 net damage)`
        : `${rawDamage} raw - DR ${targetEnemy.dr} = ${heroDamageDealt} net DMG`;

    logs.push({
      id: 'hero-hit',
      faction: 'HERO',
      actor: cartridge.hero.name,
      headline: `${reportedSuccesses}${reportedSuccesses === 5 ? '+' : ''} Success${reportedSuccesses === 1 ? '' : 'es'} \u2192 ${heroDamageDealt} DMG${critLabel}`,
      detail: `${cartridge.hero.name} targets ${targetEnemy.name} (${shotPreview.calloutText}): ${drNote}. Target HP: ${targetEnemyHpStart} \u2192 ${postHitHp}/${targetEnemy.hpMax}.`,
    });
  }

  if (targetSlot === 'primary') {
    primaryEnemyHpCurrent = Math.max(0, primaryEnemyHpCurrent - heroDamageDealt);
  } else {
    secondaryEnemyHpCurrent = Math.max(0, secondaryEnemyHpCurrent - heroDamageDealt);
  }

  // HERO_AMBUSH: Ally P2 executes Round 1 follow-up strike before enemy retaliation
  if (
    initiativeMode === 'HERO_AMBUSH' &&
    (primaryEnemyHpCurrent > 0 || secondaryEnemyHpCurrent > 0)
  ) {
    // Ally P2 focuses the other surviving unit if available, else finishes the primary target
    const allyTargetIsSecondary =
      targetSlot === 'primary'
        ? secondaryEnemyHpCurrent > 0
        : primaryEnemyHpCurrent === 0;

    const allyTarget = allyTargetIsSecondary ? cartridge.secondaryEnemy : cartridge.enemy;
    const allyTargetHpStart = allyTargetIsSecondary
      ? secondaryEnemyHpCurrent
      : primaryEnemyHpCurrent;

    const allyFollowUp = resolveAllyAmbushStrike(
      cartridge.ally,
      allyTarget,
      allyTargetHpStart,
    );
    logs.push(allyFollowUp.log);

    if (allyTargetIsSecondary) {
      secondaryEnemyHpCurrent = allyFollowUp.targetHpAfter;
    } else {
      primaryEnemyHpCurrent = allyFollowUp.targetHpAfter;
    }
  }

  // Check if all enemies in the preview dropped to 0 HP
  if (primaryEnemyHpCurrent === 0 && secondaryEnemyHpCurrent === 0) {
    logs.push({
      id: 'encounter-victory',
      faction: 'AI_GM',
      actor: 'Core6 AI GM',
      headline: `Encounter Cleared — Post-Combat Reset & Scar Unlocked: "${cartridge.victoryScar}"`,
      detail: `All hostiles neutralized. Core6 refreshes HP (${cartridge.hero.hpMax}/${cartridge.hero.hpMax}), AP (2/2), and Disciplines, and writes persistent Scar "${cartridge.victoryScar}" (${cartridge.hero.scarKeyword.boon}) onto the Hero Sheet.`,
    });

    return {
      logs,
      criticalHit,
      criticalFumble,
      heroDamageDealt,
      enemyDamageDealt: totalEnemyDamageDealt,
      retaliatingEnemyName,
      retaliationTargetName,
      heroHpRemaining: cartridge.hero.hpMax,
      allyHpRemaining: cartridge.ally.hpMax,
      primaryEnemyHpRemaining: 0,
      secondaryEnemyHpRemaining: 0,
      encounterCleared: true,
      initiativeSequence,
    };
  }

  // In ALTERNATING or HERO_AMBUSH, surviving enemy retaliates after Hero phase
  if (initiativeMode !== 'ENEMY_AMBUSH') {
    runEnemySquadStep(criticalFumble ? 1 : 0);
  }

  logs.push({
    id: 'state-sync',
    faction: 'SYSTEM',
    actor: 'Combat State Sync',
    headline: 'Atomic State Reconciled \u2192 AI GM Narration Synced',
    detail: `${cartridge.enemy.name} ${primaryEnemyHpCurrent}/${cartridge.enemy.hpMax} HP • ${cartridge.secondaryEnemy.name} ${secondaryEnemyHpCurrent}/${cartridge.secondaryEnemy.hpMax} HP • ${cartridge.hero.name} ${heroHpCurrent}/${cartridge.hero.hpMax} HP • ${cartridge.ally.name} ${allyHpCurrent}/${cartridge.ally.hpMax} HP.`,
  });

  return {
    logs,
    criticalHit,
    criticalFumble,
    heroDamageDealt,
    enemyDamageDealt: totalEnemyDamageDealt,
    retaliatingEnemyName,
    retaliationTargetName,
    heroHpRemaining: heroHpCurrent,
    allyHpRemaining: allyHpCurrent,
    primaryEnemyHpRemaining: primaryEnemyHpCurrent,
    secondaryEnemyHpRemaining: secondaryEnemyHpCurrent,
    encounterCleared: false,
    initiativeSequence,
  };
}
