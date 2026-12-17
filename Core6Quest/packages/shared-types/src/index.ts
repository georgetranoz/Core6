import { z } from 'zod';

export const CartridgeThemeIdSchema = z.enum(['lumenos_noir', '5e_vault']);
export type CartridgeThemeId = z.infer<typeof CartridgeThemeIdSchema>;

export const StatTriadSchema = z.object({
  physical: z.number().int().min(1).max(10),
  mental: z.number().int().min(1).max(10),
  social: z.number().int().min(1).max(10),
});
export type HeroStats = z.infer<typeof StatTriadSchema>;
export type StatTriad = HeroStats;

export const HeroDisciplineSchema = z.object({
  id: z.string(),
  name: z.string(),
  level: z.number().int().min(1).max(5).default(1),
  actionType: z.enum(['MAJOR', 'MINOR', 'REACTION', 'PASSIVE']),
  stat: z.enum(['physical', 'mental', 'social']),
  summary: z.string(),
  attackDiceBonus: z.number().int().default(0),
  accuracyBonus: z.number().int().default(0),
  defenceBonus: z.number().int().default(0),
  drBonus: z.number().int().default(0),
  oncePerCombat: z.boolean().default(false),
});
export type HeroDiscipline = z.infer<typeof HeroDisciplineSchema>;

export const HeroScarSchema = z.object({
  id: z.string(),
  title: z.string(),
  boon: z.string(),
  burden: z.string(),
});
export type HeroScar = z.infer<typeof HeroScarSchema>;

export const HeroSchema = z.object({
  id: z.string(),
  ownerParticipantId: z.string().nullable().default(null),
  name: z.string(),
  archetype: z.string(),
  portraitAsset: z.string().optional(),
  stats: StatTriadSchema,
  xpTotal: z.number().int().min(0),
  xpSpent: z.number().int().min(0),
  hpMax: z.number().int().min(1),
  hpCurrent: z.number().int().min(0),
  apMax: z.number().int().min(1).default(2),
  moveRange: z.number().int().min(1).default(4),
  luckTokens: z.number().int().min(0).max(6).default(3),
  meleeDice: z.number().int().min(1),
  meleeCtMod: z.number().int().default(0),
  rangedDice: z.number().int().min(1),
  rangedCtMod: z.number().int().default(0),
  dr: StatTriadSchema.default({ physical: 0, mental: 0, social: 0 }),
  ct: StatTriadSchema.default({ physical: 4, mental: 4, social: 4 }),
  disciplines: z.array(HeroDisciplineSchema),
  attunements: z.array(z.string()).default([]),
  scars: z.array(HeroScarSchema).default([]),
  wounds: z.array(z.string()).default([]),
  gear: z.array(z.string()).default([]),
  consumables: z.array(z.string()).default([]),
  influencePublic: z.number().int().default(0),
  influenceUnderworld: z.number().int().default(0),
  notes: z.string().default(''),
});
export type Hero = z.infer<typeof HeroSchema>;

export const HeroUpdatePatchSchema = z.object({
  hpCurrent: z.number().int().min(0).optional(),
  xpTotal: z.number().int().min(0).optional(),
  xpSpent: z.number().int().min(0).optional(),
  luckTokens: z.number().int().min(0).max(6).optional(),
  wounds: z.array(z.string()).optional(),
  scars: z.array(HeroScarSchema).optional(),
  gear: z.array(z.string()).optional(),
  consumables: z.array(z.string()).optional(),
  notes: z.string().max(2000).optional(),
});
export type HeroUpdatePatch = z.infer<typeof HeroUpdatePatchSchema>;

export const ParticipantRoleSchema = z.enum(['HOST', 'CLIENT']);
export type ParticipantRole = z.infer<typeof ParticipantRoleSchema>;

export const PlayerParticipantSchema = z.object({
  participantId: z.string(),
  displayName: z.string().min(1).max(40),
  isGuest: z.boolean().default(true),
  ownedHeroIds: z.array(z.string()).default([]),
  role: ParticipantRoleSchema,
  connected: z.boolean().default(true),
});
export type PlayerParticipant = z.infer<typeof PlayerParticipantSchema>;

export const ExplorationTierSchema = z.enum(['ROOM', 'CITY', 'STATE']);
export type ExplorationTier = z.infer<typeof ExplorationTierSchema>;

export const ExplorationNodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  subtitle: z.string(),
  tier: ExplorationTierSchema,
  x: z.number(),
  y: z.number(),
  revealed: z.boolean(),
  cleared: z.boolean(),
  isCombatZone: z.boolean().default(false),
  encounterId: z.string().optional(),
  readAloud: z.string(),
  skillPrompt: z
    .object({
      label: z.string(),
      stat: z.enum(['physical', 'mental', 'social']),
      dcSuccesses: z.number().int().min(1),
      targetNumber: z.number().int().min(2).max(6).default(4),
      successOutcome: z.string(),
      failureOutcome: z.string(),
    })
    .optional(),
});
export type ExplorationNode = z.infer<typeof ExplorationNodeSchema>;

export const ExplorationEdgeSchema = z.object({
  from: z.string(),
  to: z.string(),
  label: z.string().optional(),
});
export type ExplorationEdge = z.infer<typeof ExplorationEdgeSchema>;

export const ExplorationGraphSchema = z.object({
  currentNodeId: z.string(),
  nodes: z.array(ExplorationNodeSchema),
  edges: z.array(ExplorationEdgeSchema),
});
export type ExplorationGraph = z.infer<typeof ExplorationGraphSchema>;

export const CoverTypeSchema = z.enum(['NONE', 'HALF', 'FULL']);
export type CoverType = z.infer<typeof CoverTypeSchema>;

export const GridPosSchema = z.object({
  x: z.number().int().min(0),
  y: z.number().int().min(0),
});
export type GridPos = z.infer<typeof GridPosSchema>;

export const GridTileSchema = z.object({
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  walkable: z.boolean(),
  cover: CoverTypeSchema.default('NONE'),
  blocksLoS: z.boolean().default(false),
  elevation: z.number().default(0),
  label: z.string().optional(),
});
export type GridTile = z.infer<typeof GridTileSchema>;

export const CoverObjectSchema = z.object({
  id: z.string(),
  label: z.string(),
  kind: z.enum(['DELIVERY_VAN', 'SEDAN', 'BARRIER', 'CRATE', 'PILLAR', 'STREETLIGHT']),
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  width: z.number().int().min(1),
  height: z.number().int().min(1),
  cover: CoverTypeSchema,
  blocksLoS: z.boolean(),
});
export type CoverObject = z.infer<typeof CoverObjectSchema>;

export const EnemyAIArchetypeSchema = z.enum([
  'MELEE_BRUISER',
  'RANGED_SNIPER',
  'SUPPORT_CONTROLLER',
  'BOSS',
]);
export type EnemyAIArchetype = z.infer<typeof EnemyAIArchetypeSchema>;

export const EnemyAIProfileSchema = z.object({
  archetype: EnemyAIArchetypeSchema,
  preferredRangeMin: z.number().int().min(1).default(1),
  preferredRangeMax: z.number().int().min(1).default(1),
  prefersCover: z.boolean().default(false),
  focusLowestHp: z.boolean().default(false),
  swarmLeaderId: z.string().optional(),
  leaderAuraBonusDice: z.number().int().default(0),
  moraleThresholdHp: z.number().int().optional(),
  taunts: z.array(z.string()).default([]),
});
export type EnemyAIProfile = z.infer<typeof EnemyAIProfileSchema>;

export const UnitStatusSchema = z.enum([
  'ACTIVE_DEFENCE',
  'OVERWATCH',
  'STUNNED',
  'SLOWED',
  'PRONE',
  'DISTRACTED',
  'BLEEDING',
  'RAGING',
  'INCAPACITATED',
]);
export type UnitStatus = z.infer<typeof UnitStatusSchema>;

export const CombatActionTypeSchema = z.enum([
  'MOVE',
  'ATTACK',
  'OVERWATCH',
  'ACTIVE_DEFENCE',
  'TRAUMA_KIT',
  'DISENGAGE',
  'RUSH',
  'DISTRACT',
]);
export type CombatActionType = z.infer<typeof CombatActionTypeSchema>;

export const CombatUnitSchema = z.object({
  id: z.string(),
  heroId: z.string().optional(),
  kind: z.enum(['HERO', 'ENEMY']),
  name: z.string(),
  roleLabel: z.string(),
  ownerParticipantId: z.string().nullable().default(null),
  pos: GridPosSchema,
  hp: z.number().int().min(0),
  maxHp: z.number().int().min(1),
  ap: z.number().int().min(0).default(2),
  maxAp: z.number().int().min(1).default(2),
  majorUsed: z.boolean().default(false),
  reactionUsed: z.boolean().default(false),
  moveRange: z.number().int().min(1).default(4),
  ct: z.number().int().min(2).max(6).default(4),
  dr: z.number().int().min(0).default(0),
  meleeDice: z.number().int().min(1).default(2),
  rangedDice: z.number().int().min(0).default(0),
  attackCtMod: z.number().int().default(0),
  attackMode: z.enum(['MELEE', 'RANGED']).default('MELEE'),
  statuses: z.array(UnitStatusSchema).default([]),
  aiProfile: EnemyAIProfileSchema.optional(),
});
export type CombatUnit = z.infer<typeof CombatUnitSchema>;

export const InitiativeModeSchema = z.enum([
  'ALTERNATING',
  'HERO_AMBUSH',
  'ENEMY_AMBUSH',
]);
export type InitiativeMode = z.infer<typeof InitiativeModeSchema>;

export const TurnPhaseSchema = z.enum([
  'EXPLORATION',
  'COMBAT_HERO_AMBUSH',
  'COMBAT_ENEMY_AMBUSH',
  'COMBAT_HERO_TURN',
  'COMBAT_ENEMY_TURN',
  'COMBAT_AFTERMATH',
]);
export type TurnPhase = z.infer<typeof TurnPhaseSchema>;

export const RangeBracketSchema = z.enum(['SHORT', 'MEDIUM', 'LONG', 'OUT_OF_RANGE']);
export type RangeBracket = z.infer<typeof RangeBracketSchema>;

export const ShotPreviewSchema = z.object({
  attackerId: z.string(),
  targetId: z.string(),
  mode: z.enum(['MELEE', 'RANGED']),
  distance: z.number().int().min(0),
  rangeBracket: RangeBracketSchema,
  rangeCtMod: z.number().int(),
  coverType: CoverTypeSchema,
  coverPenalty: z.number().int(),
  isFlanking: z.boolean(),
  shootingIntoCombat: z.boolean(),
  dicePool: z.number().int().min(1),
  baseDice: z.number().int().min(1),
  bonusDice: z.number().int().min(0),
  targetCT: z.number().int().min(2).max(6),
  hasLineOfSight: z.boolean(),
  modifiers: z.array(z.string()),
  breakdownText: z.string(),
});
export type ShotPreview = z.infer<typeof ShotPreviewSchema>;

export const RollResultInputSchema = z.object({
  participantId: z.string(),
  attackerId: z.string(),
  targetId: z.string(),
  mode: z.enum(['MELEE', 'RANGED']).default('MELEE'),
  successes: z.number().int().min(0).max(12),
  naturalSixes: z.number().int().min(0).max(12).default(0),
  allOnesOnTwoPlus: z.boolean().default(false),
  actionType: CombatActionTypeSchema.default('ATTACK'),
  bonusDamage: z.number().int().min(0).max(4).default(0),
});
export type RollResultInput = z.infer<typeof RollResultInputSchema>;

export const ReconciledLogEntrySchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  round: z.number().int().min(0),
  actorId: z.string(),
  actorName: z.string(),
  faction: z.enum(['HERO', 'ENEMY', 'SYSTEM']),
  summary: z.string(),
  damageDealt: z.number().int().min(0).optional(),
  targetId: z.string().optional(),
  critical: z.boolean().optional(),
  fumble: z.boolean().optional(),
});
export type ReconciledLogEntry = z.infer<typeof ReconciledLogEntrySchema>;

export const CombatEncounter3DSchema = z.object({
  id: z.string(),
  nodeId: z.string(),
  title: z.string(),
  width: z.number().int().min(6).max(24),
  height: z.number().int().min(6).max(24),
  defaultTheme: CartridgeThemeIdSchema.default('lumenos_noir'),
  readAloudIntro: z.string(),
  nonLethalDefaultNote: z.string(),
  coverObjects: z.array(CoverObjectSchema),
  tiles: z.array(GridTileSchema),
  heroSpawnPoints: z.array(GridPosSchema),
  enemySpawns: z.array(CombatUnitSchema),
  aftermath: z.object({
    publicInfluenceGain: z.number().int().default(1),
    underworldInfluenceGain: z.number().int().default(1),
    rewardConsumable: z.string(),
    scarAward: HeroScarSchema,
    summary: z.string(),
  }),
});
export type CombatEncounter3D = z.infer<typeof CombatEncounter3DSchema>;

export const CombatStateTableSchema = z.object({
  sessionId: z.string(),
  encounterId: z.string(),
  title: z.string(),
  width: z.number().int(),
  height: z.number().int(),
  roundNumber: z.number().int().min(1),
  initiativeMode: InitiativeModeSchema,
  turnPhase: TurnPhaseSchema,
  activeFaction: z.enum(['HERO', 'ENEMY']),
  stealthTriggeredAmbush: z.boolean().default(false),
  victoryAchieved: z.boolean().default(false),
  coverObjects: z.array(CoverObjectSchema),
  tiles: z.array(GridTileSchema),
  units: z.array(CombatUnitSchema),
  reconciledLog: z.array(ReconciledLogEntrySchema),
});
export type CombatStateTable = z.infer<typeof CombatStateTableSchema>;

export const AdventureCartridgeSchema = z.object({
  id: z.string(),
  title: z.string(),
  sourceSystem: z.enum(['CORE6', '5E_CONVERTED']),
  themePreset: CartridgeThemeIdSchema,
  recommendedHeroCount: z.string(),
  recommendedXpBand: z.string(),
  explorationGraph: ExplorationGraphSchema,
  encounters: z.array(CombatEncounter3DSchema),
  preGenHeroes: z.array(HeroSchema),
  hiddenGmSecrets: z.array(z.string()),
});
export type AdventureCartridge = z.infer<typeof AdventureCartridgeSchema>;

export const PublicAdventureCartridgeSchema = AdventureCartridgeSchema.omit({
  hiddenGmSecrets: true,
});
export type PublicAdventureCartridge = z.infer<typeof PublicAdventureCartridgeSchema>;

export const GMMessageSchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  senderRole: z.enum(['GM', 'PLAYER', 'SYSTEM']),
  participantId: z.string().optional(),
  participantName: z.string().optional(),
  heroName: z.string().optional(),
  content: z.string(),
  tags: z.array(z.string()).default([]),
});
export type GMMessage = z.infer<typeof GMMessageSchema>;

export const VoiceBillingModeSchema = z.enum(['TEXT_FREE', 'LIVE_VOICE']);
export type VoiceBillingMode = z.infer<typeof VoiceBillingModeSchema>;

export const VoiceUsageEventSchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  action: z.enum(['START_VOICE', 'PAUSE_VOICE', 'RESUME_VOICE', 'SWITCH_TEXT_FREE', 'TICK', 'TOP_UP']),
  deltaSeconds: z.number().int().min(0).default(0),
  deltaUsd: z.number().min(0).default(0),
  note: z.string(),
});
export type VoiceUsageEvent = z.infer<typeof VoiceUsageEventSchema>;

export const VoiceUsageLedgerSchema = z.object({
  accountId: z.string(),
  ratePerMinuteUsd: z.number().default(0.3),
  trialSecondsRemaining: z.number().int().min(0).default(0),
  activeSecondsBilled: z.number().int().min(0).default(0),
  totalBilledUsd: z.number().min(0).default(0),
  creditBalanceUsd: z.number().min(0).default(10),
  sessionEvents: z.array(VoiceUsageEventSchema).default([]),
});
export type VoiceUsageLedger = z.infer<typeof VoiceUsageLedgerSchema>;

export const CartridgeSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  sourceSystem: z.enum(['CORE6', '5E_CONVERTED']),
  themePreset: CartridgeThemeIdSchema,
  recommendedHeroCount: z.string(),
  recommendedXpBand: z.string(),
  explorationNodeCount: z.number().int().min(0),
  combatEncounterCount: z.number().int().min(0),
});
export type CartridgeSummary = z.infer<typeof CartridgeSummarySchema>;

export const SessionRoomSchema = z.object({
  id: z.string(),
  joinCode: z.string(),
  cartridgeId: z.string(),
  themePreset: CartridgeThemeIdSchema,
  audioHostParticipantId: z.string(),
  isAudioActive: z.boolean(),
  voiceMode: VoiceBillingModeSchema.default('TEXT_FREE'),
  voicePaused: z.boolean().default(false),
  voiceLedger: VoiceUsageLedgerSchema,
  turnPhase: TurnPhaseSchema,
  participants: z.array(PlayerParticipantSchema),
  heroes: z.array(HeroSchema),
  explorationGraph: ExplorationGraphSchema,
  combatState: CombatStateTableSchema.nullable(),
  gmTranscript: z.array(GMMessageSchema),
});
export type SessionRoom = z.infer<typeof SessionRoomSchema>;

export const RoomSnapshotSchema = z.object({
  room: SessionRoomSchema,
  cartridge: PublicAdventureCartridgeSchema,
});
export type RoomSnapshot = z.infer<typeof RoomSnapshotSchema>;

export const WsServerEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('ROOM_SNAPSHOT'),
    snapshot: RoomSnapshotSchema,
  }),
  z.object({
    type: z.literal('GM_MESSAGE'),
    message: GMMessageSchema,
  }),
  z.object({
    type: z.literal('ERROR'),
    message: z.string(),
  }),
]);
export type WsServerEvent = z.infer<typeof WsServerEventSchema>;

export const WsClientEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('PING'),
  }),
  z.object({
    type: z.literal('SUBSCRIBE'),
    roomCode: z.string(),
    participantId: z.string(),
  }),
]);
export type WsClientEvent = z.infer<typeof WsClientEventSchema>;
