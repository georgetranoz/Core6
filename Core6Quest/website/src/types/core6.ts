export type CartridgeId = 'lumenos-reset' | 'vault-5e';

export type CoverLevel = 'none' | 'barrier' | 'high';
export type RangeBracket = 'short' | 'medium' | 'long';
export type InitiativeMode = 'ALTERNATING' | 'HERO_AMBUSH' | 'ENEMY_AMBUSH';
export type EnemyAIArchetype = 'MELEE_BRUISER' | 'RANGED_SNIPER' | 'SUPPORT_CONTROLLER' | 'BOSS';

export interface HeroPreset {
  id: string;
  name: string;
  archetype: string;
  stats: { physical: number; mental: number; social: number };
  ct: { physical: number; mental: number; social: number };
  dr: number;
  coverShields: 0 | 1 | 2;
  hpMax: number;
  hpCurrent: number;
  apMax: number;
  moveRange: number;
  luckTokens: number;
  primaryDiscipline: { name: string; bonusDice: number };
  scarKeyword: { title: string; boon: string; burden: string };
}

export interface AllyPreset {
  name: string;
  stats: { physical: number; mental: number; social: number };
  ct: { physical: number; mental: number; social: number };
  dr: number;
  coverShields: 0 | 1 | 2;
  hpCurrent: number;
  hpMax: number;
  status: string;
}

export interface EnemyUnitPreset {
  id: string;
  name: string;
  faction: string;
  threatTier: string;
  hpMax: number;
  hpCurrent: number;
  attackDice: number;
  dr: number;
  dodgeCtBonus: number;
  aiArchetype: EnemyAIArchetype;
  aiSummary: string;
  defaultCover: CoverLevel;
  defaultRange: RangeBracket;
}

export interface ExplorationNode {
  id: string;
  label: string;
  tier: 'ROOM' | 'CITY' | 'STATE';
  x: number; // SVG 0..100
  y: number; // SVG 0..100
  state: 'CLEARED' | 'ACTIVE_COMBAT' | 'FOG_OF_WAR';
  summary: string;
}

export interface CartridgeConfig {
  id: CartridgeId;
  title: string;
  subtitle: string;
  sourceLabel: string;
  conversionBadge: string;
  themeAccentHex: string;
  dioramaImage: string;
  dioramaAlt: string;
  encounterTitle: string;
  encounterBrief: string;
  recommendedXpBand: string;
  hero: HeroPreset;
  ally: AllyPreset;
  enemy: EnemyUnitPreset;
  secondaryEnemy: EnemyUnitPreset;
  explorationNodes: ExplorationNode[];
  explorationEdges: Array<[string, string]>;
  aiGmOpeningLine: string;
  victoryScar: string;
}

export interface ShotPreviewInput {
  baseStatDice: number;
  disciplineBonusDice: number;
  flanking: boolean;
  cover: CoverLevel;
  range: RangeBracket;
  defenderDodge?: number;
  shootingIntoCombat?: boolean;
}

export interface ShotPreviewResult {
  totalDice: number;
  appliedSituationalBonus: number;
  bonusCapReached: boolean;
  rawDc: number;
  effectiveDc: number;
  dcCappedByNaturalSix: boolean;
  calloutText: string; // "ROLL: Xd6 | NEED: DC Y+"
  diceBreakdown: Array<{ label: string; value: string }>;
  dcBreakdown: Array<{ label: string; value: string }>;
}

export interface TacticalTurnLogEntry {
  id: string;
  faction: 'HERO' | 'ENEMY' | 'AI_GM' | 'SYSTEM';
  actor: string;
  headline: string;
  detail: string;
}

// ============================================================================
// Cross-Milestone Component Prop Contracts (M2 <-> M3 <-> App.tsx)
// App.tsx holds `activeCartridgeId: CartridgeId` and `isPlaytestOpen: boolean`,
// sets `data-cartridge={activeCartridgeId}` & `--accent-cartridge` on the root
// container, and passes typed props to M2 and M3 components below.
// ============================================================================

export interface NavbarProps {
  onOpenPlaytest: () => void;
}

export interface StealthHeroProps {
  onOpenPlaytest: () => void;
  onJumpToPreview: () => void;
}

export interface CartridgeSwitcherProps {
  activeCartridgeId: CartridgeId;
  onSelectCartridge: (id: CartridgeId) => void;
}

export interface TacticalShotPreviewProps {
  cartridge: CartridgeConfig;
}

export interface TwoTierMapShowcaseProps {
  cartridge: CartridgeConfig;
}

export interface HostAudioArchitectureProps {
  className?: string;
}

export interface PricingAndManifestoProps {
  onOpenPlaytest: () => void;
}

export interface Core6BrandFooterProps {
  onOpenPlaytest: () => void;
}

export interface PlaytestModalProps {
  open: boolean;
  onClose: () => void;
}
