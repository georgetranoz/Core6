import type {
  AdventureCartridge,
  CartridgeSummary,
  CartridgeThemeId,
  CombatActionType,
  CombatStateTable,
  CombatUnit,
  GMMessage,
  GridPos,
  Hero,
  HeroUpdatePatch,
  InitiativeMode,
  PlayerParticipant,
  PublicAdventureCartridge,
  RollResultInput,
  RoomSnapshot,
  SessionRoom,
  ShotPreview,
} from '@core6/shared-types';
import {
  MODULE1_THE_RESET_CARTRIDGE,
  OwnershipError,
  PHANDELVER_CORE6_CARTRIDGE,
  assertHeroOwnership,
  calculateGridDistance,
  computeShotPreview,
  extractCartridgeFromText,
  generateSessionPackPdf,
  resolveDamageFromSuccesses,
  stripGmSecrets,
} from '@core6/core6-rules';
import { advanceTurnPhase } from '../engine/turnMachine.js';
import { findShortestPath } from '../engine/tacticalGrid.js';
import { resolveDeterministicEnemyTurn } from '../engine/enemyAI.js';
import { AiGmService } from '../gm/aiGmService.js';
import { extractTextFromPdfBuffer } from '../ingestion/pdfParser.js';

export class CoordinatorHttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code = 'BAD_REQUEST'
  ) {
    super(message);
    this.name = 'CoordinatorHttpError';
  }
}

export interface StatePersistenceAdapter {
  saveRoom(room: SessionRoom): Promise<void>;
  loadRoom(joinCode: string): Promise<SessionRoom | undefined>;
  saveCartridge?(cartridge: AdventureCartridge): Promise<void>;
  loadAllCartridges?(): Promise<AdventureCartridge[]>;
}

export class InMemoryPersistenceAdapter implements StatePersistenceAdapter {
  private readonly rooms = new Map<string, SessionRoom>();

  async saveRoom(room: SessionRoom): Promise<void> {
    this.rooms.set(room.joinCode, structuredClone(room));
  }

  async loadRoom(joinCode: string): Promise<SessionRoom | undefined> {
    const found = this.rooms.get(joinCode);
    return found ? structuredClone(found) : undefined;
  }
}

interface InternalRoomRecord {
  room: SessionRoom;
  cartridge: AdventureCartridge;
}

export class CentralizedRoomCoordinator {
  private readonly store = new Map<string, InternalRoomRecord>();
  private readonly cartridges = new Map<string, AdventureCartridge>([
    [MODULE1_THE_RESET_CARTRIDGE.id, structuredClone(MODULE1_THE_RESET_CARTRIDGE)],
    [PHANDELVER_CORE6_CARTRIDGE.id, structuredClone(PHANDELVER_CORE6_CARTRIDGE)],
  ]);
  private readonly roomLocks = new Map<string, Promise<void>>();
  private readonly aiGm = new AiGmService();
  private onSnapshotBroadcast?: (joinCode: string, snapshot: RoomSnapshot) => void;
  private onGmBroadcast?: (joinCode: string, msg: GMMessage) => void;

  constructor(private readonly persistence: StatePersistenceAdapter = new InMemoryPersistenceAdapter()) {}

  setBroadcasters(
    onSnapshot: (joinCode: string, snapshot: RoomSnapshot) => void,
    onGm: (joinCode: string, msg: GMMessage) => void
  ): void {
    this.onSnapshotBroadcast = onSnapshot;
    this.onGmBroadcast = onGm;
  }

  /**
   * Serializes all mutations for a given roomCode so concurrent multi-device requests
   * never overwrite or lose atomic HP/status changes.
   */
  private async withRoomLock<T>(joinCode: string, fn: () => Promise<T>): Promise<T> {
    const code = joinCode.toUpperCase();
    const prev = this.roomLocks.get(code) ?? Promise.resolve();
    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.roomLocks.set(code, prev.then(() => next));
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  private async resolveRecordOrThrow(joinCode: string): Promise<InternalRoomRecord> {
    const code = joinCode.toUpperCase();
    const cached = this.store.get(code);
    if (cached) return cached;

    const loaded = await this.persistence.loadRoom(code);
    if (!loaded) {
      throw new CoordinatorHttpError(404, `Session room "${joinCode}" not found.`, 'ROOM_NOT_FOUND');
    }
    if (this.persistence.loadAllCartridges) {
      const savedCarts = await this.persistence.loadAllCartridges();
      for (const c of savedCarts) this.cartridges.set(c.id, c);
    }
    const cartridge =
      this.cartridges.get(loaded.cartridgeId) ?? structuredClone(MODULE1_THE_RESET_CARTRIDGE);
    const rec: InternalRoomRecord = { room: loaded, cartridge };
    this.store.set(code, rec);
    return rec;
  }

  private getRecordOrThrow(joinCode: string): InternalRoomRecord {
    const record = this.store.get(joinCode.toUpperCase());
    if (!record) {
      throw new CoordinatorHttpError(404, `Session room "${joinCode}" not found.`, 'ROOM_NOT_FOUND');
    }
    return record;
  }

  listCartridges(): CartridgeSummary[] {
    return Array.from(this.cartridges.values()).map((c) => ({
      id: c.id,
      title: c.title,
      sourceSystem: c.sourceSystem,
      themePreset: c.themePreset,
      recommendedHeroCount: c.recommendedHeroCount,
      recommendedXpBand: c.recommendedXpBand,
      explorationNodeCount: c.explorationGraph.nodes.length,
      combatEncounterCount: c.encounters.length,
    }));
  }

  async ingestCartridge(params: {
    rawText?: string;
    pdfBase64?: string;
    fileName?: string;
    titleOverride?: string;
  }): Promise<{ summary: CartridgeSummary; publicCartridge: PublicAdventureCartridge }> {
    let text = params.rawText?.trim() || '';
    if (!text && params.pdfBase64) {
      const buf = Buffer.from(params.pdfBase64, 'base64');
      text = await extractTextFromPdfBuffer(buf);
    }
    if (!text || text.length < 15) {
      throw new CoordinatorHttpError(400, 'Uploaded file contained no readable adventure text.', 'EMPTY_CARTRIDGE');
    }
    const extracted = extractCartridgeFromText({
      rawText: text,
      fileName: params.fileName,
      titleOverride: params.titleOverride,
    });
    this.cartridges.set(extracted.id, extracted);
    if (this.persistence.saveCartridge) {
      await this.persistence.saveCartridge(extracted);
    }
    const publicCartridge = stripGmSecrets(extracted);
    return {
      publicCartridge,
      summary: {
        id: extracted.id,
        title: extracted.title,
        sourceSystem: extracted.sourceSystem,
        themePreset: extracted.themePreset,
        recommendedHeroCount: extracted.recommendedHeroCount,
        recommendedXpBand: extracted.recommendedXpBand,
        explorationNodeCount: extracted.explorationGraph.nodes.length,
        combatEncounterCount: extracted.encounters.length,
      },
    };
  }

  async getSessionPackPdfBytes(cartridgeId: string): Promise<{ pdf: Uint8Array; fileName: string }> {
    if (this.persistence.loadAllCartridges && !this.cartridges.has(cartridgeId)) {
      const savedCarts = await this.persistence.loadAllCartridges();
      for (const c of savedCarts) this.cartridges.set(c.id, c);
    }
    const cart = this.cartridges.get(cartridgeId);
    if (!cart) {
      throw new CoordinatorHttpError(404, `Cartridge "${cartridgeId}" not found.`, 'CARTRIDGE_NOT_FOUND');
    }
    const pdf = await generateSessionPackPdf(stripGmSecrets(cart));
    const safeName = cart.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    return { pdf, fileName: `${safeName}-session-pack.pdf` };
  }

  private toPublicSnapshot(record: InternalRoomRecord): RoomSnapshot {
    return {
      room: structuredClone(record.room),
      cartridge: stripGmSecrets(record.cartridge),
    };
  }

  private async commitAndBroadcast(joinCode: string, record: InternalRoomRecord): Promise<RoomSnapshot> {
    await this.persistence.saveRoom(record.room);
    const snapshot = this.toPublicSnapshot(record);
    this.onSnapshotBroadcast?.(record.room.joinCode, snapshot);
    return snapshot;
  }

  private generateJoinCode(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = '';
      for (let i = 0; i < 4; i++) {
        code += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
      if (!this.store.has(code)) return code;
    }
    return `C6${Math.floor(10 + Math.random() * 89)}`;
  }

  async createGuestSession(params: {
    displayName?: string;
    heroId?: string;
    customJoinCode?: string;
    cartridgeId?: string;
  }): Promise<{ snapshot: RoomSnapshot; participantId: string }> {
    const template =
      (params.cartridgeId ? this.cartridges.get(params.cartridgeId) : undefined) ??
      MODULE1_THE_RESET_CARTRIDGE;
    const cartridge = structuredClone(template);
    const heroes = structuredClone(cartridge.preGenHeroes);
    const joinCode = (params.customJoinCode || this.generateJoinCode()).toUpperCase();
    const hostParticipantId = `p1_${Math.random().toString(36).slice(2, 8)}`;
    const chosenHeroId = params.heroId || heroes[0].id;
    const hero = heroes.find((h) => h.id === chosenHeroId);
    if (!hero) {
      throw new CoordinatorHttpError(400, `Hero "${chosenHeroId}" not found.`, 'INVALID_HERO');
    }
    hero.ownerParticipantId = hostParticipantId;

    const host: PlayerParticipant = {
      participantId: hostParticipantId,
      displayName: params.displayName?.trim() || 'Player 1',
      isGuest: true,
      ownedHeroIds: [hero.id],
      role: 'HOST',
      connected: true,
    };

    const openingNode = cartridge.explorationGraph.nodes[0];
    const room: SessionRoom = {
      id: `room_${joinCode}_${Date.now()}`,
      joinCode,
      cartridgeId: cartridge.id,
      themePreset: cartridge.themePreset,
      audioHostParticipantId: hostParticipantId,
      isAudioActive: true,
      voiceMode: 'TEXT_FREE',
      voicePaused: false,
      voiceLedger: {
        accountId: hostParticipantId,
        ratePerMinuteUsd: 0.3,
        trialSecondsRemaining: 0,
        activeSecondsBilled: 0,
        totalBilledUsd: 0,
        creditBalanceUsd: 10,
        sessionEvents: [],
      },
      turnPhase: 'EXPLORATION',
      participants: [host],
      heroes,
      explorationGraph: structuredClone(cartridge.explorationGraph),
      combatState: null,
      gmTranscript: [
        {
          id: `gm_intro_${Date.now()}`,
          timestamp: new Date().toISOString(),
          senderRole: 'GM',
          participantId: 'ai_gm',
          participantName: 'Core6 AI GM',
          content: `${openingNode.readAloud} Roll physical d6s whenever Core6 asks for a check — no prep required.`,
          tags: ['EXPLORATION', 'SCENE_1'],
        },
      ],
    };

    const record: InternalRoomRecord = { room, cartridge };
    this.store.set(joinCode, record);
    const snapshot = await this.commitAndBroadcast(joinCode, record);
    return { snapshot, participantId: hostParticipantId };
  }

  async getSnapshot(joinCode: string): Promise<RoomSnapshot> {
    const record = await this.resolveRecordOrThrow(joinCode);
    return this.toPublicSnapshot(record);
  }

  async joinSession(params: {
    joinCode: string;
    displayName?: string;
    heroId?: string;
  }): Promise<{ snapshot: RoomSnapshot; participantId: string }> {
    return this.withRoomLock(params.joinCode, async () => {
      const record = this.getRecordOrThrow(params.joinCode);
      const { room } = record;
      const participantId = `p${room.participants.length + 1}_${Math.random().toString(36).slice(2, 8)}`;

      let chosenHero: Hero | undefined;
      if (params.heroId) {
        chosenHero = room.heroes.find((h) => h.id === params.heroId);
        if (!chosenHero) {
          throw new CoordinatorHttpError(400, `Hero "${params.heroId}" not found.`, 'INVALID_HERO');
        }
        if (chosenHero.ownerParticipantId && chosenHero.ownerParticipantId !== participantId) {
          throw new CoordinatorHttpError(409, `${chosenHero.name} is already claimed by another player.`, 'HERO_TAKEN');
        }
      } else {
        chosenHero = room.heroes.find((h) => !h.ownerParticipantId);
      }

      if (chosenHero) {
        chosenHero.ownerParticipantId = participantId;
        // If combat is already active, claim or spawn matching combat unit
        const existingUnit = room.combatState?.units.find((u) => u.heroId === chosenHero!.id);
        if (existingUnit) {
          existingUnit.ownerParticipantId = participantId;
        }
      }

      const participant: PlayerParticipant = {
        participantId,
        displayName: params.displayName?.trim() || `Player ${room.participants.length + 1}`,
        isGuest: true,
        ownedHeroIds: chosenHero ? [chosenHero.id] : [],
        role: 'CLIENT',
        connected: true,
      };
      room.participants.push(participant);

      room.gmTranscript.push({
        id: `sys_join_${Date.now()}`,
        timestamp: new Date().toISOString(),
        senderRole: 'SYSTEM',
        content: `${participant.displayName} joined as Silent Client controlling ${chosenHero ? chosenHero.name : 'Observer'}.`,
        tags: ['SESSION'],
      });

      const snapshot = await this.commitAndBroadcast(room.joinCode, record);
      return { snapshot, participantId };
    });
  }

  async handoffAudioHost(joinCode: string, participantId: string): Promise<RoomSnapshot> {
    return this.withRoomLock(joinCode, async () => {
      const record = this.getRecordOrThrow(joinCode);
      const target = record.room.participants.find((p) => p.participantId === participantId);
      if (!target) {
        throw new CoordinatorHttpError(404, 'Participant not found.', 'PARTICIPANT_NOT_FOUND');
      }

      for (const p of record.room.participants) {
        p.role = p.participantId === participantId ? 'HOST' : 'CLIENT';
      }
      record.room.audioHostParticipantId = participantId;
      record.room.isAudioActive = true;

      record.room.gmTranscript.push({
        id: `sys_host_${Date.now()}`,
        timestamp: new Date().toISOString(),
        senderRole: 'SYSTEM',
        content: `Audio Hub handed off to ${target.displayName}. All other phones remain Silent Clients.`,
        tags: ['AUDIO_HOST'],
      });

      return this.commitAndBroadcast(joinCode, record);
    });
  }

  async setThemePreset(joinCode: string, themePreset: CartridgeThemeId): Promise<RoomSnapshot> {
    return this.withRoomLock(joinCode, async () => {
      const record = this.getRecordOrThrow(joinCode);
      record.room.themePreset = themePreset;
      return this.commitAndBroadcast(joinCode, record);
    });
  }

  async moveExplorationNode(joinCode: string, targetNodeId: string): Promise<RoomSnapshot> {
    return this.withRoomLock(joinCode, async () => {
      const record = this.getRecordOrThrow(joinCode);
      const graph = record.room.explorationGraph;
      const node = graph.nodes.find((n) => n.id === targetNodeId);
      if (!node) {
        throw new CoordinatorHttpError(404, `Exploration node "${targetNodeId}" not found.`, 'NODE_NOT_FOUND');
      }

      const prevNode = graph.nodes.find((n) => n.id === graph.currentNodeId);
      if (prevNode) prevNode.cleared = true;

      node.revealed = true;
      graph.currentNodeId = node.id;

      // Reveal adjacent connected nodes (fog-of-war progression)
      for (const edge of graph.edges) {
        if (edge.from === node.id) {
          const nextNode = graph.nodes.find((n) => n.id === edge.to);
          if (nextNode) nextNode.revealed = true;
        }
      }

      record.room.gmTranscript.push({
        id: `gm_node_${Date.now()}`,
        timestamp: new Date().toISOString(),
        senderRole: 'GM',
        participantId: 'ai_gm',
        participantName: 'Core6 AI GM',
        content: `[${node.label}] ${node.readAloud}`,
        tags: ['EXPLORATION', node.id],
      });

      return this.commitAndBroadcast(joinCode, record);
    });
  }

  async startCombatEncounter(params: {
    joinCode: string;
    encounterId?: string;
    initiativeMode?: InitiativeMode;
    stealthCheckPassed?: boolean;
  }): Promise<RoomSnapshot> {
    return this.withRoomLock(params.joinCode, async () => {
      const record = this.getRecordOrThrow(params.joinCode);
      const { room, cartridge } = record;
      const encounter =
        cartridge.encounters.find((e) => e.id === params.encounterId) ?? cartridge.encounters[0];
      if (!encounter) {
        throw new CoordinatorHttpError(404, 'Encounter not found in cartridge.', 'ENCOUNTER_NOT_FOUND');
      }

      let mode: InitiativeMode = params.initiativeMode ?? 'ALTERNATING';
      let stealthTriggeredAmbush = false;
      if (params.stealthCheckPassed === false) {
        mode = 'ENEMY_AMBUSH';
        stealthTriggeredAmbush = true;
      } else if (params.stealthCheckPassed === true) {
        mode = 'HERO_AMBUSH';
      }

      // Reveal and focus encounter node
      const encNode = room.explorationGraph.nodes.find((n) => n.id === encounter.nodeId);
      if (encNode) {
        encNode.revealed = true;
        room.explorationGraph.currentNodeId = encNode.id;
      }

      // Spawn Hero combat units ONLY for Heroes claimed by participants (plus up to 2 starter Heroes if solo)
      const ownedHeroes = room.heroes.filter((h) => Boolean(h.ownerParticipantId));
      const activeHeroes = ownedHeroes.length > 0 ? ownedHeroes : room.heroes.slice(0, 2);

      const heroUnits: CombatUnit[] = activeHeroes.map((hero, idx) => {
        const spawn = encounter.heroSpawnPoints[idx] ?? { x: 3 + idx * 2, y: 8 };
        return {
          id: `unit_${hero.id}`,
          heroId: hero.id,
          kind: 'HERO',
          name: hero.name,
          roleLabel: hero.archetype,
          ownerParticipantId: hero.ownerParticipantId,
          pos: { ...spawn },
          hp: hero.hpCurrent > 0 ? hero.hpCurrent : hero.hpMax,
          maxHp: hero.hpMax,
          ap: hero.apMax,
          maxAp: hero.apMax,
          majorUsed: false,
          reactionUsed: false,
          moveRange: hero.moveRange,
          ct: hero.ct.physical,
          dr: hero.dr.physical,
          meleeDice: hero.meleeDice,
          rangedDice: hero.rangedDice,
          attackCtMod: hero.meleeCtMod,
          attackMode: hero.meleeDice >= hero.rangedDice ? 'MELEE' : 'RANGED',
          statuses: [],
        };
      });

      const enemyUnits: CombatUnit[] = structuredClone(encounter.enemySpawns);
      const nextTurn = advanceTurnPhase('EXPLORATION', 1, mode, {
        type: 'START_COMBAT',
        initiativeMode: mode,
      });

      const combatState: CombatStateTable = {
        sessionId: room.id,
        encounterId: encounter.id,
        title: encounter.title,
        width: encounter.width,
        height: encounter.height,
        roundNumber: nextTurn.roundNumber,
        initiativeMode: mode,
        turnPhase: nextTurn.turnPhase,
        activeFaction: nextTurn.activeFaction,
        stealthTriggeredAmbush,
        victoryAchieved: false,
        coverObjects: structuredClone(encounter.coverObjects),
        tiles: structuredClone(encounter.tiles),
        units: [...heroUnits, ...enemyUnits],
        reconciledLog: [
          {
            id: `log_start_${Date.now()}`,
            timestamp: new Date().toISOString(),
            round: 1,
            actorId: 'system',
            actorName: 'Encounter Engine',
            faction: 'SYSTEM',
            summary: stealthTriggeredAmbush
              ? `ENEMY AMBUSH ROUND 1! Failed stealth alerted Breaker's crew — all enemies act first before Heroes can respond.`
              : mode === 'HERO_AMBUSH'
                ? `HERO AMBUSH ROUND 1! Heroes seize surprise initiative before enemies react.`
                : `Combat started (${encounter.title}). Heroes act first, then alternating turns.`,
          },
        ],
      };

      // If ENEMY_AMBUSH triggered (e.g. failed Stealth check), immediately resolve entire enemy squad Round 1!
      if (combatState.turnPhase === 'COMBAT_ENEMY_AMBUSH') {
        await resolveDeterministicEnemyTurn(combatState, room.heroes);
        const afterAmbush = advanceTurnPhase(
          combatState.turnPhase,
          combatState.roundNumber,
          combatState.initiativeMode,
          { type: 'END_ENEMY_TURN' }
        );
        combatState.turnPhase = afterAmbush.turnPhase;
        combatState.roundNumber = afterAmbush.roundNumber;
        combatState.activeFaction = afterAmbush.activeFaction;
      }

      room.combatState = combatState;
      room.turnPhase = combatState.turnPhase;

      room.gmTranscript.push({
        id: `gm_combat_${Date.now()}`,
        timestamp: new Date().toISOString(),
        senderRole: 'GM',
        participantId: 'ai_gm',
        participantName: 'Core6 AI GM',
        content: stealthTriggeredAmbush
          ? `AMBUSH OVERRIDE: Footsteps scrape against broken glass! Iron Oath Westies open fire before the team gets into position — Breaker and his crew take Round 1 immediately!`
          : `${encounter.readAloudIntro} (${encounter.nonLethalDefaultNote})`,
        tags: [combatState.turnPhase],
      });

      return this.commitAndBroadcast(room.joinCode, record);
    });
  }

  async moveHeroToken(params: {
    joinCode: string;
    participantId: string;
    unitId: string;
    to: GridPos;
  }): Promise<RoomSnapshot> {
    return this.withRoomLock(params.joinCode, async () => {
      const record = this.getRecordOrThrow(params.joinCode);
      const { room } = record;
      const combat = room.combatState;
      if (!combat) {
        throw new CoordinatorHttpError(400, 'No active combat encounter.', 'NO_COMBAT');
      }

      const unit = combat.units.find((u) => u.id === params.unitId);
      if (!unit) {
        throw new CoordinatorHttpError(404, 'Unit not found.', 'UNIT_NOT_FOUND');
      }

      try {
        assertHeroOwnership(unit, params.participantId);
      } catch (err) {
        if (err instanceof OwnershipError) {
          throw new CoordinatorHttpError(403, err.message, err.code);
        }
        throw err;
      }

      if (unit.ap <= 0) {
        throw new CoordinatorHttpError(400, `${unit.name} has 0 AP remaining this round.`, 'NO_AP');
      }

      const path = await findShortestPath(combat, unit.pos, params.to, unit.id);
      if (!path || path.length - 1 > unit.moveRange) {
        throw new CoordinatorHttpError(
          400,
          `Destination (${params.to.x},${params.to.y}) is blocked or exceeds Move ${unit.moveRange}.`,
          'INVALID_MOVE'
        );
      }

      unit.pos = { ...params.to };
      unit.ap = Math.max(0, unit.ap - 1);

      combat.reconciledLog.push({
        id: `log_move_${Date.now()}`,
        timestamp: new Date().toISOString(),
        round: combat.roundNumber,
        actorId: unit.id,
        actorName: unit.name,
        faction: 'HERO',
        summary: `${unit.name} moves to (${unit.pos.x}, ${unit.pos.y}) [${unit.ap} AP left].`,
      });

      return this.commitAndBroadcast(room.joinCode, record);
    });
  }

  async getAttackPreview(params: {
    joinCode: string;
    attackerId: string;
    targetId: string;
    mode: 'MELEE' | 'RANGED';
  }): Promise<ShotPreview> {
    const record = this.getRecordOrThrow(params.joinCode);
    const combat = record.room.combatState;
    if (!combat) {
      throw new CoordinatorHttpError(400, 'No active combat encounter.', 'NO_COMBAT');
    }
    const attacker = combat.units.find((u) => u.id === params.attackerId);
    const target = combat.units.find((u) => u.id === params.targetId);
    if (!attacker || !target) {
      throw new CoordinatorHttpError(404, 'Attacker or target unit not found.', 'UNIT_NOT_FOUND');
    }
    return computeShotPreview(attacker, target, params.mode, combat);
  }

  async reportRollResult(joinCode: string, input: RollResultInput): Promise<RoomSnapshot> {
    return this.withRoomLock(joinCode, async () => {
      const record = this.getRecordOrThrow(joinCode);
      const { room, cartridge } = record;
      const combat = room.combatState;
      if (!combat) {
        throw new CoordinatorHttpError(400, 'No active combat encounter.', 'NO_COMBAT');
      }

      const attacker = combat.units.find((u) => u.id === input.attackerId);
      const target = combat.units.find((u) => u.id === input.targetId);
      if (!attacker || !target) {
        throw new CoordinatorHttpError(404, 'Attacker or target not found.', 'UNIT_NOT_FOUND');
      }

      try {
        assertHeroOwnership(attacker, input.participantId);
      } catch (err) {
        if (err instanceof OwnershipError) {
          throw new CoordinatorHttpError(403, err.message, err.code);
        }
        throw err;
      }

      if (attacker.majorUsed || attacker.ap <= 0) {
        throw new CoordinatorHttpError(400, `${attacker.name} already used their Major Action / AP.`, 'NO_MAJOR_AP');
      }

      if (input.mode === 'MELEE' && calculateGridDistance(attacker.pos, target.pos) > 1) {
        throw new CoordinatorHttpError(400, `${target.name} is outside Melee reach (must be adjacent, distance 1). Switch to Ranged or Move closer.`, 'OUT_OF_MELEE_RANGE');
      }

      const preview = computeShotPreview(attacker, target, input.mode, combat);
      const resolved = resolveDamageFromSuccesses({
        successes: input.successes,
        damageBonus: input.bonusDamage,
        targetDr: target.dr,
        naturalSixes: input.naturalSixes,
        allOnesOnTwoPlus: input.allOnesOnTwoPlus,
      });

      attacker.majorUsed = true;
      attacker.ap = Math.max(0, attacker.ap - 1);

      if (resolved.finalDamage > 0) {
        target.hp = Math.max(0, target.hp - resolved.finalDamage);
        if (target.hp === 0 && !target.statuses.includes('INCAPACITATED')) {
          target.statuses.push('INCAPACITATED');
        }
      }

      combat.reconciledLog.push({
        id: `log_roll_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        round: combat.roundNumber,
        actorId: attacker.id,
        actorName: attacker.name,
        faction: 'HERO',
        targetId: target.id,
        damageDealt: resolved.finalDamage,
        critical: resolved.criticalHit,
        fumble: resolved.criticalFumble,
        summary: resolved.criticalFumble
          ? `${attacker.name} FUMBLED against ${target.name} (all 1s)! Attack misses cleanly.`
          : `${attacker.name} (${input.mode}) vs ${target.name} [${preview.breakdownText}] -> ${input.successes} successes${resolved.criticalHit ? ' (CRITICAL HIT!)' : ''}, dealing ${resolved.finalDamage} dmg (HP ${target.hp}/${target.maxHp}).`,
      });

      // Check victory (all enemies defeated)
      const remainingEnemies = combat.units.filter((u) => u.kind === 'ENEMY' && u.hp > 0);
      if (remainingEnemies.length === 0 && !combat.victoryAchieved) {
        combat.victoryAchieved = true;
        const encounter = cartridge.encounters.find((e) => e.id === combat.encounterId);
        const aftermath = advanceTurnPhase(
          combat.turnPhase,
          combat.roundNumber,
          combat.initiativeMode,
          { type: 'FINISH_COMBAT' }
        );
        combat.turnPhase = aftermath.turnPhase;
        room.turnPhase = aftermath.turnPhase;

        if (encounter) {
          for (const hero of room.heroes) {
            if (!hero.ownerParticipantId) continue;
            hero.influencePublic += encounter.aftermath.publicInfluenceGain;
            hero.influenceUnderworld += encounter.aftermath.underworldInfluenceGain;
            hero.consumables = [...hero.consumables, encounter.aftermath.rewardConsumable];
            if (!hero.scars.some((s) => s.id === encounter.aftermath.scarAward.id)) {
              hero.scars = [...hero.scars, encounter.aftermath.scarAward];
            }
            // Core6 End-of-Combat Reset: restore HP to max
            hero.hpCurrent = hero.hpMax;
          }
          // Reveal Building Fire node next
          const fireNode = room.explorationGraph.nodes.find((n) => n.id === 'node_building_fire');
          if (fireNode) fireNode.revealed = true;

          combat.reconciledLog.push({
            id: `log_win_${Date.now()}`,
            timestamp: new Date().toISOString(),
            round: combat.roundNumber,
            actorId: 'system',
            actorName: 'Victory & Aftermath',
            faction: 'SYSTEM',
            summary: encounter.aftermath.summary,
          });
          room.gmTranscript.push({
            id: `gm_win_${Date.now()}`,
            timestamp: new Date().toISOString(),
            senderRole: 'GM',
            participantId: 'ai_gm',
            participantName: 'Core6 AI GM',
            content: encounter.aftermath.summary,
            tags: ['COMBAT_AFTERMATH'],
          });
        }
      }

      return this.commitAndBroadcast(room.joinCode, record);
    });
  }

  async performHeroAction(params: {
    joinCode: string;
    participantId: string;
    unitId: string;
    action: CombatActionType | 'END_TURN';
  }): Promise<RoomSnapshot> {
    return this.withRoomLock(params.joinCode, async () => {
      const record = this.getRecordOrThrow(params.joinCode);
      const { room } = record;
      const combat = room.combatState;
      if (!combat) {
        throw new CoordinatorHttpError(400, 'No active combat encounter.', 'NO_COMBAT');
      }

      if (params.action === 'END_TURN') {
        const toEnemy = advanceTurnPhase(
          combat.turnPhase,
          combat.roundNumber,
          combat.initiativeMode,
          { type: 'END_HERO_TURN' }
        );
        combat.turnPhase = toEnemy.turnPhase;
        combat.activeFaction = 'ENEMY';
        room.turnPhase = toEnemy.turnPhase;

        await resolveDeterministicEnemyTurn(combat, room.heroes);

        const backToHero = advanceTurnPhase(
          combat.turnPhase,
          combat.roundNumber,
          combat.initiativeMode,
          { type: 'END_ENEMY_TURN' }
        );
        combat.turnPhase = backToHero.turnPhase;
        combat.roundNumber = backToHero.roundNumber;
        combat.activeFaction = 'HERO';
        room.turnPhase = backToHero.turnPhase;

        // Refresh Hero AP/major flags for new round
        for (const u of combat.units) {
          if (u.kind === 'HERO' && u.hp > 0) {
            u.ap = u.maxAp;
            u.majorUsed = false;
            u.reactionUsed = false;
            u.statuses = u.statuses.filter((s) => s !== 'ACTIVE_DEFENCE');
          }
        }

        return this.commitAndBroadcast(room.joinCode, record);
      }

      const unit = combat.units.find((u) => u.id === params.unitId);
      if (!unit) {
        throw new CoordinatorHttpError(404, 'Unit not found.', 'UNIT_NOT_FOUND');
      }

      try {
        assertHeroOwnership(unit, params.participantId);
      } catch (err) {
        if (err instanceof OwnershipError) {
          throw new CoordinatorHttpError(403, err.message, err.code);
        }
        throw err;
      }

      if (unit.ap <= 0) {
        throw new CoordinatorHttpError(400, `${unit.name} has no AP left.`, 'NO_AP');
      }

      if (params.action === 'ACTIVE_DEFENCE') {
        if (unit.majorUsed) {
          throw new CoordinatorHttpError(400, 'Active Defence requires 1 Major AP.', 'NO_MAJOR_AP');
        }
        unit.majorUsed = true;
        unit.ap = Math.max(0, unit.ap - 1);
        if (!unit.statuses.includes('ACTIVE_DEFENCE')) unit.statuses.push('ACTIVE_DEFENCE');
        combat.reconciledLog.push({
          id: `log_act_${Date.now()}`,
          timestamp: new Date().toISOString(),
          round: combat.roundNumber,
          actorId: unit.id,
          actorName: unit.name,
          faction: 'HERO',
          summary: `${unit.name} activates Active Defence (+1 CT until start of next turn).`,
        });
      } else if (params.action === 'OVERWATCH') {
        unit.ap = Math.max(0, unit.ap - 1);
        if (!unit.statuses.includes('OVERWATCH')) unit.statuses.push('OVERWATCH');
        combat.reconciledLog.push({
          id: `log_act_${Date.now()}`,
          timestamp: new Date().toISOString(),
          round: combat.roundNumber,
          actorId: unit.id,
          actorName: unit.name,
          faction: 'HERO',
          summary: `${unit.name} sets Overwatch (1 AP), watching the intersection for movement.`,
        });
      } else if (params.action === 'TRAUMA_KIT') {
        unit.ap = Math.max(0, unit.ap - 1);
        unit.hp = Math.min(unit.maxHp, unit.hp + 2);
        const sheet = unit.heroId ? room.heroes.find((h) => h.id === unit.heroId) : undefined;
        if (sheet) {
          sheet.hpCurrent = unit.hp;
        }
        combat.reconciledLog.push({
          id: `log_act_${Date.now()}`,
          timestamp: new Date().toISOString(),
          round: combat.roundNumber,
          actorId: unit.id,
          actorName: unit.name,
          faction: 'HERO',
          summary: `${unit.name} uses a Trauma Kit (Minor AP) and recovers +2 HP (${unit.hp}/${unit.maxHp}).`,
        });
      }

      return this.commitAndBroadcast(room.joinCode, record);
    });
  }

  async updateHero(params: {
    joinCode: string;
    participantId: string;
    heroId: string;
    patch: HeroUpdatePatch;
  }): Promise<RoomSnapshot> {
    return this.withRoomLock(params.joinCode, async () => {
      const record = this.getRecordOrThrow(params.joinCode);
      const { room } = record;
      const hero = room.heroes.find((h) => h.id === params.heroId);
      if (!hero) {
        throw new CoordinatorHttpError(404, 'Hero not found.', 'HERO_NOT_FOUND');
      }
      if (hero.ownerParticipantId !== params.participantId) {
        throw new CoordinatorHttpError(
          403,
          `Ownership lock: "${hero.name}" can only be edited by its owning player.`,
          'OWNERSHIP_VIOLATION'
        );
      }

      if (params.patch.hpCurrent !== undefined) {
        hero.hpCurrent = Math.max(0, Math.min(hero.hpMax, params.patch.hpCurrent));
      }
      if (params.patch.xpTotal !== undefined) hero.xpTotal = params.patch.xpTotal;
      if (params.patch.xpSpent !== undefined) hero.xpSpent = params.patch.xpSpent;
      if (params.patch.luckTokens !== undefined) hero.luckTokens = params.patch.luckTokens;
      if (params.patch.wounds !== undefined) hero.wounds = params.patch.wounds;
      if (params.patch.scars !== undefined) hero.scars = params.patch.scars;
      if (params.patch.gear !== undefined) hero.gear = params.patch.gear;
      if (params.patch.consumables !== undefined) hero.consumables = params.patch.consumables;
      if (params.patch.notes !== undefined) hero.notes = params.patch.notes;

      const unit = room.combatState?.units.find((u) => u.heroId === hero.id);
      if (unit && params.patch.hpCurrent !== undefined) {
        unit.hp = hero.hpCurrent;
      }

      return this.commitAndBroadcast(room.joinCode, record);
    });
  }

  async sendPlayerInput(params: {
    joinCode: string;
    participantId: string;
    content: string;
    triggerFailedStealth?: boolean;
  }): Promise<{ snapshot: RoomSnapshot; gmReply: GMMessage }> {
    return this.withRoomLock(params.joinCode, async () => {
      const record = this.getRecordOrThrow(params.joinCode);
      const { room, cartridge } = record;
      const participant = room.participants.find((p) => p.participantId === params.participantId);
      if (!participant) {
        throw new CoordinatorHttpError(404, 'Participant not found.', 'PARTICIPANT_NOT_FOUND');
      }
      const hero = room.heroes.find((h) => h.ownerParticipantId === participant.participantId);

      const playerMsg: GMMessage = {
        id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        senderRole: 'PLAYER',
        participantId: participant.participantId,
        participantName: participant.displayName,
        heroName: hero?.name,
        content: params.content.trim(),
        tags: [participant.role],
      };
      room.gmTranscript.push(playerMsg);
      this.onGmBroadcast?.(room.joinCode, playerMsg);

      const gmReply = await this.aiGm.generateReply({
        roomId: room.id,
        cartridge,
        publicCartridge: stripGmSecrets(cartridge),
        participant,
        hero,
        userMessage: params.content.trim(),
        combatState: room.combatState,
        currentNodeId: room.explorationGraph.currentNodeId,
        stealthTriggerAmbush: params.triggerFailedStealth,
      });

      room.gmTranscript.push(gmReply);
      this.onGmBroadcast?.(room.joinCode, gmReply);
      const snapshot = await this.commitAndBroadcast(room.joinCode, record);
      return { snapshot, gmReply };
    });
  }

  async updateVoiceMeter(params: {
    joinCode: string;
    participantId: string;
    action: 'START_VOICE' | 'PAUSE_VOICE' | 'RESUME_VOICE' | 'SWITCH_TEXT_FREE' | 'TICK' | 'TOP_UP';
    seconds?: number;
    topUpUsd?: number;
  }): Promise<RoomSnapshot> {
    return this.withRoomLock(params.joinCode, async () => {
      const record = await this.resolveRecordOrThrow(params.joinCode);
      const { room } = record;
      const actor = room.participants.find((p) => p.participantId === params.participantId);
      if (!actor) {
        throw new CoordinatorHttpError(404, 'Participant not found.', 'PARTICIPANT_NOT_FOUND');
      }

      if (params.action === 'TOP_UP') {
        const add = Math.max(1, params.topUpUsd ?? 5);
        room.voiceLedger.creditBalanceUsd = Number((room.voiceLedger.creditBalanceUsd + add).toFixed(4));
        room.voiceLedger.sessionEvents.push({
          id: `v_${Date.now()}`,
          timestamp: new Date().toISOString(),
          action: 'TOP_UP',
          deltaSeconds: 0,
          deltaUsd: add,
          note: `Added +$${add.toFixed(2)} Live Voice credits.`,
        });
        return this.commitAndBroadcast(room.joinCode, record);
      }

      if (actor.role !== 'HOST') {
        throw new CoordinatorHttpError(
          403,
          'Silent Client phones cannot meter Live Voice ($0). Only the Audio Host controls Live Voice.',
          'CLIENT_AUDIO_LOCKED'
        );
      }

      if (params.action === 'START_VOICE') {
        room.voiceMode = 'LIVE_VOICE';
        room.voicePaused = false;
        room.voiceLedger.sessionEvents.push({
          id: `v_${Date.now()}`,
          timestamp: new Date().toISOString(),
          action: 'START_VOICE',
          deltaSeconds: 0,
          deltaUsd: 0,
          note: 'Live Voice AI GM active ($0.30/min metered only on Host).',
        });
      } else if (params.action === 'PAUSE_VOICE') {
        room.voicePaused = true;
        room.voiceLedger.sessionEvents.push({
          id: `v_${Date.now()}`,
          timestamp: new Date().toISOString(),
          action: 'PAUSE_VOICE',
          deltaSeconds: 0,
          deltaUsd: 0,
          note: 'Voice paused — billing timer frozen at $0/s.',
        });
      } else if (params.action === 'RESUME_VOICE') {
        room.voiceMode = 'LIVE_VOICE';
        room.voicePaused = false;
        room.voiceLedger.sessionEvents.push({
          id: `v_${Date.now()}`,
          timestamp: new Date().toISOString(),
          action: 'RESUME_VOICE',
          deltaSeconds: 0,
          deltaUsd: 0,
          note: 'Live Voice resumed.',
        });
      } else if (params.action === 'SWITCH_TEXT_FREE') {
        room.voiceMode = 'TEXT_FREE';
        room.voicePaused = false;
        room.voiceLedger.sessionEvents.push({
          id: `v_${Date.now()}`,
          timestamp: new Date().toISOString(),
          action: 'SWITCH_TEXT_FREE',
          deltaSeconds: 0,
          deltaUsd: 0,
          note: 'Switched to Free Text AI GM ($0 forever).',
        });
      } else if (params.action === 'TICK') {
        if (room.voiceMode === 'LIVE_VOICE' && !room.voicePaused) {
          const secs = Math.max(0, Math.min(300, Math.floor(params.seconds ?? 1)));
          const charge = Number(((secs / 60) * room.voiceLedger.ratePerMinuteUsd).toFixed(4));
          room.voiceLedger.activeSecondsBilled += secs;
          room.voiceLedger.totalBilledUsd = Number((room.voiceLedger.totalBilledUsd + charge).toFixed(4));
          room.voiceLedger.creditBalanceUsd = Math.max(
            0,
            Number((room.voiceLedger.creditBalanceUsd - charge).toFixed(4))
          );
          room.voiceLedger.sessionEvents.push({
            id: `v_${Date.now()}`,
            timestamp: new Date().toISOString(),
            action: 'TICK',
            deltaSeconds: secs,
            deltaUsd: charge,
            note: `Metered ${secs}s active Host voice ($${charge.toFixed(4)}).`,
          });
        }
      }

      return this.commitAndBroadcast(room.joinCode, record);
    });
  }
}
