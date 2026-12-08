import type { CoverLevel, RangeBracket, ShotPreviewInput, ShotPreviewResult } from '../types/core6';

export const BASE_CT = 4;
export const MIN_DC = 2;
export const MAX_EFFECTIVE_DC = 6;
export const SITUATIONAL_BONUS_CAP = 3;

export const CREATION_STAT_ARRAY = [3, 2, 2] as const;
export const STARTING_HP = 5;
export const STARTING_AP = 2;
export const STARTING_MOVE = 4;
export const STARTING_LUCK = 3;
export const STARTING_FREE_DISCIPLINES = 2;

export const COVER_MODIFIERS: Record<CoverLevel, number> = {
  none: 0,
  barrier: 1,
  high: 2,
};

export const RANGE_MODIFIERS: Record<RangeBracket, number> = {
  short: 0,
  medium: 1,
  long: 2,
};

export function hasHybridFlankingRangeConflict(flanking: boolean, range: RangeBracket): boolean {
  return flanking && range !== 'short';
}

export function computeShotPreview(input: ShotPreviewInput): ShotPreviewResult {
  const baseStatDice = Math.max(1, Math.floor(input.baseStatDice));
  const disciplineBonusDice = Math.max(0, Math.floor(input.disciplineBonusDice));
  const flankingDice = input.flanking ? 1 : 0;

  const uncappedSituationalBonus = disciplineBonusDice + flankingDice;
  const appliedSituationalBonus = Math.min(SITUATIONAL_BONUS_CAP, uncappedSituationalBonus);
  const bonusCapReached = uncappedSituationalBonus > SITUATIONAL_BONUS_CAP;
  const totalDice = baseStatDice + appliedSituationalBonus;

  const coverModifier = COVER_MODIFIERS[input.cover];
  const rangeModifier = RANGE_MODIFIERS[input.range];
  const defenderDodge = Math.max(0, Math.floor(input.defenderDodge ?? 0));
  const shootingIntoCombatModifier = input.shootingIntoCombat ? 1 : 0;

  const rawDc =
    BASE_CT +
    coverModifier +
    rangeModifier +
    defenderDodge +
    shootingIntoCombatModifier;

  const effectiveDc = Math.min(MAX_EFFECTIVE_DC, Math.max(MIN_DC, rawDc));
  const dcCappedByNaturalSix = rawDc > MAX_EFFECTIVE_DC;

  const diceBreakdown: Array<{ label: string; value: string }> = [
    { label: 'Base Stat', value: `${baseStatDice}d6` },
  ];
  if (disciplineBonusDice > 0) {
    diceBreakdown.push({ label: 'Discipline', value: `+${disciplineBonusDice}d6` });
  }
  if (input.flanking) {
    diceBreakdown.push({ label: 'Flanking', value: '+1d6' });
  }
  if (bonusCapReached) {
    diceBreakdown.push({ label: 'Situational Cap', value: `Max +${SITUATIONAL_BONUS_CAP}d6` });
  }

  const dcBreakdown: Array<{ label: string; value: string }> = [
    { label: 'Base CT', value: `DC ${BASE_CT}+` },
  ];
  if (coverModifier > 0) {
    dcBreakdown.push({
      label: input.cover === 'barrier' ? 'Barrier Cover' : 'High Cover',
      value: `+${coverModifier} DC`,
    });
  }
  if (rangeModifier > 0) {
    dcBreakdown.push({
      label: input.range === 'medium' ? 'Medium Range (5–8)' : 'Long Range (9–12)',
      value: `+${rangeModifier} DC`,
    });
  }
  if (defenderDodge > 0) {
    dcBreakdown.push({ label: 'Defender Dodge', value: `+${defenderDodge} DC` });
  }
  if (shootingIntoCombatModifier > 0) {
    dcBreakdown.push({ label: 'Into Combat', value: '+1 DC' });
  }
  if (dcCappedByNaturalSix) {
    dcBreakdown.push({ label: '6s Always Hit', value: `Capped at DC ${MAX_EFFECTIVE_DC}+` });
  }

  return {
    totalDice,
    appliedSituationalBonus,
    bonusCapReached,
    rawDc,
    effectiveDc,
    dcCappedByNaturalSix,
    calloutText: `ROLL: ${totalDice}d6 | NEED: DC ${effectiveDc}+`,
    diceBreakdown,
    dcBreakdown,
  };
}
