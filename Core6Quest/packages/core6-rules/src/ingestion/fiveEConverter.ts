import type { CombatUnit, EnemyAIArchetype } from '@core6/shared-types';

const LEAKAGE_PATTERNS: Array<{ name: string; regex: RegExp; replacement: string }> = [
  { name: 'Armor Class', regex: /\bArmor\s+Class\s*\d*\b/gi, replacement: 'Base CT 4+' },
  { name: 'AC shorthand', regex: /\bAC\s*:?\s*\d{1,2}\b/gi, replacement: 'Base CT 4+' },
  { name: 'd20 roll', regex: /\b\d*d20(?:\s*[+-]\s*\d+)?\b/gi, replacement: 'Core6 d6 pool' },
  { name: 'Spell Slots', regex: /\bspell\s+slots?\b/gi, replacement: 'Discipline refreshes' },
  { name: 'Saving Throws', regex: /\b(?:DC\s*\d+\s*)?(?:Dexterity|Strength|Constitution|Wisdom|Intelligence|Charisma)?\s*saving\s+throws?\b/gi, replacement: 'Core6 Stat check (CT 4+)' },
  { name: 'Challenge Rating', regex: /\b(?:Challenge\s+Rating|CR)\s*\d+(?:\/\d+)?\b/gi, replacement: 'Core6 Threat Tier' },
  { name: 'Level-1 Wizard Cantrip', regex: /\b(?:level\s*1|1st-level)\s+(?:wizard|spell)\b/gi, replacement: 'Core6 starter Hero' },
];

export function is5eSourceText(rawText: string): boolean {
  return /\b(Armor\s+Class|AC\s*:?\s*\d{1,2}|d20|spell\s+slots?|saving\s+throws?|goblin|bugbear|cragmaw|phandelver|hit\s+points\s*\(\d+d\d+)/i.test(
    rawText
  );
}

export function detect5eLeakage(text: string): string[] {
  const found: string[] = [];
  for (const p of LEAKAGE_PATTERNS) {
    if (p.regex.test(text)) {
      found.push(p.name);
      p.regex.lastIndex = 0;
    }
  }
  return found;
}

export function sanitize5eText(text: string): string {
  let clean = text;
  for (const p of LEAKAGE_PATTERNS) {
    clean = clean.replace(p.regex, p.replacement);
    p.regex.lastIndex = 0;
  }
  // Strip raw parenthetical 5E hit-dice notation like "7 (2d6)" -> "5 HP"
  clean = clean.replace(/\b\d+\s*\(\d+d\d+(?:\s*[+-]\s*\d+)?\)/gi, 'Core6 Threat Pool');
  return clean.trim();
}

export function convert5eMonsterToCore6(params: {
  id: string;
  name: string;
  rawLine?: string;
  pos: { x: number; y: number };
  bossId?: string;
}): CombatUnit {
  const lower = `${params.name} ${params.rawLine ?? ''}`.toLowerCase();

  let archetype: EnemyAIArchetype = 'MELEE_BRUISER';
  let roleLabel = 'Melee Skirmisher';
  let hp = 4;
  let ct = 4;
  let dr = 0;
  let meleeDice = 2;
  let rangedDice = 0;
  let attackMode: 'MELEE' | 'RANGED' = 'MELEE';
  let prefersCover = false;
  let focusLowestHp = false;
  let moraleThresholdHp: number | undefined;
  let swarmLeaderId: string | undefined;
  let leaderAuraBonusDice = 0;

  if (lower.includes('klarg') || lower.includes('bugbear') || lower.includes('boss') || lower.includes('yeemik')) {
    archetype = 'BOSS';
    roleLabel = 'Boss Raider';
    hp = 8;
    ct = 4;
    dr = 1;
    meleeDice = 3;
    rangedDice = 2;
    moraleThresholdHp = 3;
    leaderAuraBonusDice = 1;
  } else if (lower.includes('archer') || lower.includes('shortbow') || lower.includes('sniper') || lower.includes('crossbow') || lower.includes('mage')) {
    archetype = 'RANGED_SNIPER';
    roleLabel = 'Ranged Ambush Archer';
    hp = 3;
    ct = 4;
    dr = 0;
    meleeDice = 1;
    rangedDice = 2;
    attackMode = 'RANGED';
    prefersCover = true;
    focusLowestHp = true;
  } else if (lower.includes('wolf') || lower.includes('hound')) {
    archetype = 'MELEE_BRUISER';
    roleLabel = 'Pack Beast';
    hp = 4;
    ct = 4;
    meleeDice = 2;
    swarmLeaderId = params.bossId;
    leaderAuraBonusDice = params.bossId ? 1 : 0;
  } else if (lower.includes('shaman') || lower.includes('priest') || lower.includes('controller')) {
    archetype = 'SUPPORT_CONTROLLER';
    roleLabel = 'Support Hexer';
    hp = 4;
    ct = 4;
    meleeDice = 1;
    rangedDice = 2;
    attackMode = 'RANGED';
  } else {
    // Standard Goblin / Bandit / Guard Bruiser
    hp = 4;
    ct = 4;
    meleeDice = 2;
    swarmLeaderId = params.bossId;
    leaderAuraBonusDice = params.bossId ? 1 : 0;
  }

  return {
    id: params.id,
    kind: 'ENEMY',
    name: params.name,
    roleLabel,
    ownerParticipantId: null,
    pos: params.pos,
    hp,
    maxHp: hp,
    ap: 2,
    maxAp: 2,
    majorUsed: false,
    reactionUsed: false,
    moveRange: 4,
    ct,
    dr,
    meleeDice,
    rangedDice,
    attackCtMod: 0,
    attackMode,
    statuses: [],
    aiProfile: {
      archetype,
      preferredRangeMin: attackMode === 'RANGED' ? 3 : 1,
      preferredRangeMax: attackMode === 'RANGED' ? 8 : 1,
      prefersCover,
      focusLowestHp,
      swarmLeaderId,
      leaderAuraBonusDice,
      moraleThresholdHp,
      taunts:
        archetype === 'BOSS'
          ? ['Nobody steals from Klarg!', 'Cragmaw blades — drop them now!']
          : ['Duck behind the wagon and loose arrows!'],
    },
  };
}
