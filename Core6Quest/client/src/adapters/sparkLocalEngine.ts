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
  ReconciledLogEntry,
  RoomSnapshot,
  SessionRoom,
  ShotPreview,
} from '@core6/shared-types';
import {
  MODULE1_THE_RESET_CARTRIDGE,
  PHANDELVER_CORE6_CARTRIDGE,
  assertHeroOwnership,
  calculateCoverBetween,
  calculateGridDistance,
  computeShotPreview,
  extractCartridgeFromText,
  generateSessionPackPdf,
  resolveDamageFromSuccesses,
  stripGmSecrets,
} from '@core6/core6-rules';

const STORAGE_PREFIX = 'core6_spark_room_';
const CUSTOM_CART_KEY = 'core6_spark_custom_cartridges';
const CHANNEL_NAME = 'core6-quest-spark-sync';

function getCartridgeMap(): Map<string, AdventureCartridge> {
  const map = new Map<string, AdventureCartridge>([
    [MODULE1_THE_RESET_CARTRIDGE.id, MODULE1_THE_RESET_CARTRIDGE],
    [PHANDELVER_CORE6_CARTRIDGE.id, PHANDELVER_CORE6_CARTRIDGE],
  ]);
  try {
    const raw = window.localStorage.getItem(CUSTOM_CART_KEY);
    if (raw) {
      const list = JSON.parse(raw) as AdventureCartridge[];
      for (const c of list) map.set(c.id, c);
    }
  } catch {
    // ignore corrupted local storage
  }
  return map;
}

function findCartridge(id: string): AdventureCartridge {
  return getCartridgeMap().get(id) ?? MODULE1_THE_RESET_CARTRIDGE;
}

function decodePdfBase64TextInBrowser(base64: string): string {
  const bin = atob(base64);
  const matches: string[] = [];
  const rx = /\(([^()\\]{2,200})\)\s*(?:Tj|TJ)/g;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(bin)) !== null) {
    matches.push(m[1].replace(/\\n/g, '\n'));
  }
  return matches.length > 0 ? matches.join('\n') : bin;
}

function storageKey(joinCode: string): string {
  return `${STORAGE_PREFIX}${joinCode.toUpperCase()}`;
}

function loadRoom(joinCode: string): SessionRoom {
  const raw = window.localStorage.getItem(storageKey(joinCode));
  if (!raw) {
    throw new Error(`Session room "${joinCode}" not found in local storage.`);
  }
  return JSON.parse(raw) as SessionRoom;
}

function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel !== 'undefined') {
    return new BroadcastChannel(CHANNEL_NAME);
  }
  return null;
}

function toSnapshot(room: SessionRoom): RoomSnapshot {
  return {
    room: structuredClone(room),
    cartridge: stripGmSecrets(findCartridge(room.cartridgeId)),
  };
}

function persistAndBroadcast(room: SessionRoom): RoomSnapshot {
  window.localStorage.setItem(storageKey(room.joinCode), JSON.stringify(room));
  const snapshot = toSnapshot(room);
  const ch = getChannel();
  if (ch) {
    ch.postMessage({ type: 'ROOM_SNAPSHOT', joinCode: room.joinCode, snapshot });
    ch.close();
  }
  return snapshot;
}

function generateJoinCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 20; i++) {
    let code = '';
    for (let k = 0; k < 4; k++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
    if (!window.localStorage.getItem(storageKey(code))) return code;
  }
  return `S6${Math.floor(10 + Math.random() * 89)}`;
}

function bfsNextStepToward(
  state: CombatStateTable,
  from: GridPos,
  target: GridPos,
  movingUnitId: string,
  moveRange: number
): GridPos | null {
  const blocked = new Set<string>();
  for (const t of state.tiles) {
    if (!t.walkable) blocked.add(`${t.x},${t.y}`);
  }
  for (const u of state.units) {
    if (u.id !== movingUnitId && u.hp > 0 && !u.statuses.includes('INCAPACITATED')) {
      blocked.add(`${u.pos.x},${u.pos.y}`);
    }
  }

  const queue: GridPos[][] = [[from]];
  const visited = new Set<string>([`${from.x},${from.y}`]);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const head = path[path.length - 1];
    if (calculateGridDistance(head, target) <= 1) {
      if (path.length <= 1) return null;
      return path[Math.min(path.length - 1, moveRange)];
    }
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = head.x + dx;
        const ny = head.y + dy;
        const key = `${nx},${ny}`;
        if (nx < 0 || ny < 0 || nx >= state.width || ny >= state.height) continue;
        if (blocked.has(key) || visited.has(key)) continue;
        visited.add(key);
        queue.push([...path, { x: nx, y: ny }]);
      }
    }
  }
  return null;
}

function appendLog(state: CombatStateTable, entry: Omit<ReconciledLogEntry, 'id' | 'timestamp'>) {
  state.reconciledLog.push({
    ...entry,
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  });
}

function runDeterministicEnemyTurnLocal(state: CombatStateTable, heroes: Hero[]) {
  const heroSheetMap = new Map(heroes.map((h) => [h.id, h]));
  const enemies = state.units.filter((u) => u.kind === 'ENEMY' && u.hp > 0 && !u.statuses.includes('INCAPACITATED'));

  for (const enemy of enemies) {
    enemy.ap = enemy.maxAp;
    enemy.majorUsed = false;
    enemy.statuses = enemy.statuses.filter((s) => s !== 'ACTIVE_DEFENCE');

    const livingHeroes = state.units.filter((u) => u.kind === 'HERO' && u.hp > 0 && !u.statuses.includes('INCAPACITATED'));
    if (livingHeroes.length === 0) break;

    const archetype = enemy.aiProfile?.archetype ?? 'MELEE_BRUISER';
    const sortedTargets = [...livingHeroes].sort((a, b) =>
      archetype === 'RANGED_SNIPER'
        ? a.hp - b.hp
        : calculateGridDistance(enemy.pos, a.pos) - calculateGridDistance(enemy.pos, b.pos) || a.ct - b.ct
    );
    const target = sortedTargets[0];
    if (!target) continue;

    if (archetype === 'RANGED_SNIPER') {
      // Check cover position nearby within move range
      let bestPos = enemy.pos;
      let bestScore = -999;
      for (const tile of state.tiles) {
        if (!tile.walkable) continue;
        if (calculateGridDistance(enemy.pos, tile) > enemy.moveRange) continue;
        if (state.units.some((u) => u.id !== enemy.id && u.hp > 0 && u.pos.x === tile.x && u.pos.y === tile.y)) continue;
        const coverScore = livingHeroes.reduce((acc, h) => {
          const cov = calculateCoverBetween(h.pos, tile, state.tiles);
          return acc + (cov.coverType === 'FULL' ? 4 : cov.coverType === 'HALF' ? 2 : 0);
        }, 0);
        const dist = calculateGridDistance(tile, target.pos);
        const score = coverScore + (dist >= 3 && dist <= 8 ? 3 : -2);
        if (score > bestScore) {
          bestScore = score;
          bestPos = { x: tile.x, y: tile.y };
        }
      }
      if (bestPos.x !== enemy.pos.x || bestPos.y !== enemy.pos.y) {
        enemy.pos = bestPos;
        enemy.ap = Math.max(0, enemy.ap - 1);
      }
    } else if (calculateGridDistance(enemy.pos, target.pos) > 1) {
      const nextStep = bfsNextStepToward(state, enemy.pos, target.pos, enemy.id, enemy.moveRange);
      if (nextStep) {
        enemy.pos = nextStep;
        enemy.ap = Math.max(0, enemy.ap - 1);
        appendLog(state, {
          round: state.roundNumber,
          actorId: enemy.id,
          actorName: enemy.name,
          faction: 'ENEMY',
          summary: `${enemy.name} advances to (${enemy.pos.x}, ${enemy.pos.y}) toward ${target.name}.`,
        });
      }
    }

    const mode: 'MELEE' | 'RANGED' =
      archetype === 'RANGED_SNIPER'
        ? 'RANGED'
        : calculateGridDistance(enemy.pos, target.pos) <= 1
          ? 'MELEE'
          : enemy.rangedDice > 0
            ? 'RANGED'
            : 'MELEE';

    if (mode === 'MELEE' && calculateGridDistance(enemy.pos, target.pos) > 1) {
      if (!enemy.statuses.includes('ACTIVE_DEFENCE')) enemy.statuses.push('ACTIVE_DEFENCE');
      enemy.majorUsed = true;
      appendLog(state, {
        round: state.roundNumber,
        actorId: enemy.id,
        actorName: enemy.name,
        faction: 'ENEMY',
        summary: `${enemy.name} braces in Active Defence (+1 CT).`,
      });
      continue;
    }

    const preview = computeShotPreview(enemy, target, mode, state);
    const rolls: number[] = Array.from({ length: preview.dicePool }, () => Math.floor(Math.random() * 6) + 1);
    const successes = rolls.filter((r) => r >= preview.targetCT).length;
    const dmg = resolveDamageFromSuccesses({
      successes,
      targetDr: target.dr,
      naturalSixes: rolls.filter((r) => r === 6).length,
      allOnesOnTwoPlus: preview.dicePool >= 2 && rolls.every((r) => r === 1),
    });

    enemy.majorUsed = true;
    enemy.ap = Math.max(0, enemy.ap - 1);
    if (dmg.finalDamage > 0) {
      target.hp = Math.max(0, target.hp - dmg.finalDamage);
      if (target.heroId) {
        const sheet = heroSheetMap.get(target.heroId);
        if (sheet) sheet.hpCurrent = target.hp;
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
      summary: `${enemy.name} (${mode}) attacks ${target.name} [${preview.breakdownText}] -> [${rolls.join(',')}] (${dmg.finalDamage} dmg).`,
    });
  }
}

export const sparkLocalEngine = {
  subscribeRoom(joinCode: string, onSnapshot: (snap: RoomSnapshot) => void): () => void {
    const ch = getChannel();
    const onMsg = (evt: MessageEvent) => {
      if (evt.data?.type === 'ROOM_SNAPSHOT' && evt.data?.joinCode === joinCode.toUpperCase()) {
        onSnapshot(evt.data.snapshot);
      }
    };
    const onStorage = (evt: StorageEvent) => {
      if (evt.key === storageKey(joinCode) && evt.newValue) {
        onSnapshot(toSnapshot(JSON.parse(evt.newValue) as SessionRoom));
      }
    };
    ch?.addEventListener('message', onMsg);
    window.addEventListener('storage', onStorage);
    return () => {
      ch?.removeEventListener('message', onMsg);
      ch?.close();
      window.removeEventListener('storage', onStorage);
    };
  },

  async listCartridges(): Promise<CartridgeSummary[]> {
    return Array.from(getCartridgeMap().values()).map((c) => ({
      id: c.id,
      title: c.title,
      sourceSystem: c.sourceSystem,
      themePreset: c.themePreset,
      recommendedHeroCount: c.recommendedHeroCount,
      recommendedXpBand: c.recommendedXpBand,
      explorationNodeCount: c.explorationGraph.nodes.length,
      combatEncounterCount: c.encounters.length,
    }));
  },

  async ingestCartridge(params: {
    rawText?: string;
    pdfBase64?: string;
    fileName?: string;
    titleOverride?: string;
  }): Promise<{ summary: CartridgeSummary; publicCartridge: PublicAdventureCartridge }> {
    const text =
      params.rawText?.trim() ||
      (params.pdfBase64 ? decodePdfBase64TextInBrowser(params.pdfBase64) : '');
    const extracted = extractCartridgeFromText({
      rawText: text,
      fileName: params.fileName,
      titleOverride: params.titleOverride,
    });
    const raw = window.localStorage.getItem(CUSTOM_CART_KEY);
    const list: AdventureCartridge[] = raw ? JSON.parse(raw) : [];
    list.push(extracted);
    window.localStorage.setItem(CUSTOM_CART_KEY, JSON.stringify(list));

    return {
      publicCartridge: stripGmSecrets(extracted),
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
  },

  async getSessionPackPdfBytes(cartridgeId: string): Promise<{ bytes: Uint8Array; fileName: string }> {
    const cart = findCartridge(cartridgeId);
    const bytes = await generateSessionPackPdf(stripGmSecrets(cart));
    const safeName = cart.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    return { bytes, fileName: `${safeName}-session-pack.pdf` };
  },

  async getSnapshot(joinCode: string): Promise<RoomSnapshot> {
    return toSnapshot(loadRoom(joinCode));
  },

  async createGuestSession(
    displayName: string,
    heroId: string,
    cartridgeId = MODULE1_THE_RESET_CARTRIDGE.id
  ): Promise<{ snapshot: RoomSnapshot; participantId: string }> {
    const cartridge = structuredClone(findCartridge(cartridgeId));
    const heroes = structuredClone(cartridge.preGenHeroes);
    const joinCode = generateJoinCode();
    const hostId = `p1_${Math.random().toString(36).slice(2, 8)}`;
    const hero = heroes.find((h) => h.id === heroId) ?? heroes[0];
    hero.ownerParticipantId = hostId;

    const host: PlayerParticipant = {
      participantId: hostId,
      displayName: displayName || 'Player 1',
      isGuest: true,
      ownedHeroIds: [hero.id],
      role: 'HOST',
      connected: true,
    };

    const opening = cartridge.explorationGraph.nodes[0];
    const room: SessionRoom = {
      id: `spark_${joinCode}_${Date.now()}`,
      joinCode,
      cartridgeId: cartridge.id,
      themePreset: cartridge.themePreset,
      audioHostParticipantId: hostId,
      isAudioActive: true,
      voiceMode: 'TEXT_FREE',
      voicePaused: false,
      voiceLedger: {
        accountId: hostId,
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
          content: `${opening.readAloud} Roll physical d6s whenever Core6 asks for a check — no prep required.`,
          tags: ['EXPLORATION', 'SCENE_1'],
        },
      ],
    };

    return { snapshot: persistAndBroadcast(room), participantId: hostId };
  },

  async joinSession(joinCode: string, displayName: string, heroId: string): Promise<{ snapshot: RoomSnapshot; participantId: string }> {
    const room = loadRoom(joinCode);
    const participantId = `p${room.participants.length + 1}_${Math.random().toString(36).slice(2, 8)}`;
    const chosen = room.heroes.find((h) => h.id === heroId);
    if (!chosen) throw new Error('Selected Hero not found.');
    if (chosen.ownerParticipantId) throw new Error(`${chosen.name} is already claimed by another player.`);

    chosen.ownerParticipantId = participantId;
    const combatUnit = room.combatState?.units.find((u) => u.heroId === chosen.id);
    if (combatUnit) combatUnit.ownerParticipantId = participantId;

    room.participants.push({
      participantId,
      displayName: displayName || `Player ${room.participants.length + 1}`,
      isGuest: true,
      ownedHeroIds: [chosen.id],
      role: 'CLIENT',
      connected: true,
    });
    room.gmTranscript.push({
      id: `sys_join_${Date.now()}`,
      timestamp: new Date().toISOString(),
      senderRole: 'SYSTEM',
      content: `${displayName} joined as Silent Client controlling ${chosen.name}.`,
      tags: ['SESSION'],
    });
    return { snapshot: persistAndBroadcast(room), participantId };
  },

  async setThemePreset(joinCode: string, themePreset: CartridgeThemeId): Promise<RoomSnapshot> {
    const room = loadRoom(joinCode);
    room.themePreset = themePreset;
    return persistAndBroadcast(room);
  },

  async handoffAudioHost(joinCode: string, participantId: string): Promise<RoomSnapshot> {
    const room = loadRoom(joinCode);
    for (const p of room.participants) {
      p.role = p.participantId === participantId ? 'HOST' : 'CLIENT';
    }
    room.audioHostParticipantId = participantId;
    return persistAndBroadcast(room);
  },

  async moveExplorationNode(joinCode: string, targetNodeId: string): Promise<RoomSnapshot> {
    const room = loadRoom(joinCode);
    const prev = room.explorationGraph.nodes.find((n) => n.id === room.explorationGraph.currentNodeId);
    if (prev) prev.cleared = true;
    const node = room.explorationGraph.nodes.find((n) => n.id === targetNodeId);
    if (!node) throw new Error('Node not found');
    node.revealed = true;
    room.explorationGraph.currentNodeId = node.id;
    for (const edge of room.explorationGraph.edges) {
      if (edge.from === node.id) {
        const nextNode = room.explorationGraph.nodes.find((n) => n.id === edge.to);
        if (nextNode) nextNode.revealed = true;
      }
    }
    room.gmTranscript.push({
      id: `gm_node_${Date.now()}`,
      timestamp: new Date().toISOString(),
      senderRole: 'GM',
      participantId: 'ai_gm',
      participantName: 'Core6 AI GM',
      content: `[${node.label}] ${node.readAloud}`,
      tags: ['EXPLORATION'],
    });
    return persistAndBroadcast(room);
  },

  async startCombatEncounter(
    joinCode: string,
    opts: { initiativeMode?: InitiativeMode; stealthCheckPassed?: boolean }
  ): Promise<RoomSnapshot> {
    const room = loadRoom(joinCode);
    const encounter = findCartridge(room.cartridgeId).encounters[0] ?? MODULE1_THE_RESET_CARTRIDGE.encounters[0];
    let mode: InitiativeMode = opts.initiativeMode ?? 'ALTERNATING';
    let stealthTriggeredAmbush = false;
    if (opts.stealthCheckPassed === false) {
      mode = 'ENEMY_AMBUSH';
      stealthTriggeredAmbush = true;
    } else if (opts.stealthCheckPassed === true) {
      mode = 'HERO_AMBUSH';
    }

    const encNode = room.explorationGraph.nodes.find((n) => n.id === encounter.nodeId);
    if (encNode) {
      encNode.revealed = true;
      room.explorationGraph.currentNodeId = encNode.id;
    }

    const ownedHeroes = room.heroes.filter((h) => Boolean(h.ownerParticipantId));
    const activeHeroes = ownedHeroes.length > 0 ? ownedHeroes : room.heroes.slice(0, 2);
    const heroUnits: CombatUnit[] = activeHeroes.map((hero, idx) => ({
      id: `unit_${hero.id}`,
      heroId: hero.id,
      kind: 'HERO',
      name: hero.name,
      roleLabel: hero.archetype,
      ownerParticipantId: hero.ownerParticipantId,
      pos: { ...(encounter.heroSpawnPoints[idx] ?? { x: 3 + idx * 2, y: 8 }) },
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
    }));

    const combatState: CombatStateTable = {
      sessionId: room.id,
      encounterId: encounter.id,
      title: encounter.title,
      width: encounter.width,
      height: encounter.height,
      roundNumber: 1,
      initiativeMode: mode,
      turnPhase:
        mode === 'ENEMY_AMBUSH'
          ? 'COMBAT_ENEMY_AMBUSH'
          : mode === 'HERO_AMBUSH'
            ? 'COMBAT_HERO_AMBUSH'
            : 'COMBAT_HERO_TURN',
      activeFaction: mode === 'ENEMY_AMBUSH' ? 'ENEMY' : 'HERO',
      stealthTriggeredAmbush,
      victoryAchieved: false,
      coverObjects: structuredClone(encounter.coverObjects),
      tiles: structuredClone(encounter.tiles),
      units: [...heroUnits, ...structuredClone(encounter.enemySpawns)],
      reconciledLog: [
        {
          id: `log_start_${Date.now()}`,
          timestamp: new Date().toISOString(),
          round: 1,
          actorId: 'system',
          actorName: 'Encounter Engine',
          faction: 'SYSTEM',
          summary: stealthTriggeredAmbush
            ? 'ENEMY AMBUSH ROUND 1! Failed stealth alerted Breaker — all enemies act first!'
            : 'Combat started. Heroes go first, then alternating turns.',
        },
      ],
    };

    if (combatState.turnPhase === 'COMBAT_ENEMY_AMBUSH') {
      runDeterministicEnemyTurnLocal(combatState, room.heroes);
      combatState.roundNumber = 2;
      combatState.turnPhase = 'COMBAT_HERO_TURN';
      combatState.activeFaction = 'HERO';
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
        ? 'AMBUSH OVERRIDE: Footsteps scrape on broken glass! Iron Oath Westies open fire before the team gets into position!'
        : `${encounter.readAloudIntro} (${encounter.nonLethalDefaultNote})`,
      tags: [combatState.turnPhase],
    });
    return persistAndBroadcast(room);
  },

  async moveHeroToken(joinCode: string, participantId: string, unitId: string, to: GridPos): Promise<RoomSnapshot> {
    const room = loadRoom(joinCode);
    const combat = room.combatState;
    if (!combat) throw new Error('No active combat');
    const unit = combat.units.find((u) => u.id === unitId);
    if (!unit) throw new Error('Unit not found');
    assertHeroOwnership(unit, participantId);
    if (unit.ap <= 0) throw new Error(`${unit.name} has 0 AP left.`);
    if (calculateGridDistance(unit.pos, to) > unit.moveRange) throw new Error('Exceeds Move range.');

    unit.pos = { ...to };
    unit.ap = Math.max(0, unit.ap - 1);
    appendLog(combat, {
      round: combat.roundNumber,
      actorId: unit.id,
      actorName: unit.name,
      faction: 'HERO',
      summary: `${unit.name} moves to (${unit.pos.x}, ${unit.pos.y}).`,
    });
    return persistAndBroadcast(room);
  },

  async getAttackPreview(joinCode: string, attackerId: string, targetId: string, mode: 'MELEE' | 'RANGED'): Promise<ShotPreview> {
    const room = loadRoom(joinCode);
    const combat = room.combatState;
    if (!combat) throw new Error('No active combat');
    const attacker = combat.units.find((u) => u.id === attackerId);
    const target = combat.units.find((u) => u.id === targetId);
    if (!attacker || !target) throw new Error('Unit not found');
    return computeShotPreview(attacker, target, mode, combat);
  },

  async reportRollResult(
    joinCode: string,
    input: {
      participantId: string;
      attackerId: string;
      targetId: string;
      mode: 'MELEE' | 'RANGED';
      successes: number;
      naturalSixes: number;
      allOnesOnTwoPlus: boolean;
    }
  ): Promise<RoomSnapshot> {
    const room = loadRoom(joinCode);
    const combat = room.combatState;
    if (!combat) throw new Error('No active combat');
    const attacker = combat.units.find((u) => u.id === input.attackerId);
    const target = combat.units.find((u) => u.id === input.targetId);
    if (!attacker || !target) throw new Error('Unit not found');
    assertHeroOwnership(attacker, input.participantId);
    if (attacker.majorUsed || attacker.ap <= 0) throw new Error(`${attacker.name} already used Major Action.`);
    if (input.mode === 'MELEE' && calculateGridDistance(attacker.pos, target.pos) > 1) {
      throw new Error(`${target.name} is out of Melee reach — switch to Ranged or Move closer.`);
    }

    const preview = computeShotPreview(attacker, target, input.mode, combat);
    const dmg = resolveDamageFromSuccesses({
      successes: input.successes,
      targetDr: target.dr,
      naturalSixes: input.naturalSixes,
      allOnesOnTwoPlus: input.allOnesOnTwoPlus,
    });
    attacker.majorUsed = true;
    attacker.ap = Math.max(0, attacker.ap - 1);
    if (dmg.finalDamage > 0) {
      target.hp = Math.max(0, target.hp - dmg.finalDamage);
      if (target.hp === 0 && !target.statuses.includes('INCAPACITATED')) target.statuses.push('INCAPACITATED');
    }

    appendLog(combat, {
      round: combat.roundNumber,
      actorId: attacker.id,
      actorName: attacker.name,
      faction: 'HERO',
      targetId: target.id,
      damageDealt: dmg.finalDamage,
      summary: `${attacker.name} (${input.mode}) vs ${target.name} [${preview.breakdownText}] -> ${input.successes} successes, dealing ${dmg.finalDamage} dmg (HP ${target.hp}/${target.maxHp}).`,
    });

    if (combat.units.every((u) => u.kind !== 'ENEMY' || u.hp <= 0) && !combat.victoryAchieved) {
      combat.victoryAchieved = true;
      combat.turnPhase = 'COMBAT_AFTERMATH';
      room.turnPhase = 'COMBAT_AFTERMATH';
      const aft = (findCartridge(room.cartridgeId).encounters[0] ?? MODULE1_THE_RESET_CARTRIDGE.encounters[0]).aftermath;
      for (const h of room.heroes) {
        if (!h.ownerParticipantId) continue;
        h.influencePublic += aft.publicInfluenceGain;
        h.influenceUnderworld += aft.underworldInfluenceGain;
        h.consumables = [...h.consumables, aft.rewardConsumable];
        if (!h.scars.some((s) => s.id === aft.scarAward.id)) h.scars = [...h.scars, aft.scarAward];
        h.hpCurrent = h.hpMax;
      }
      room.gmTranscript.push({
        id: `gm_win_${Date.now()}`,
        timestamp: new Date().toISOString(),
        senderRole: 'GM',
        participantId: 'ai_gm',
        participantName: 'Core6 AI GM',
        content: aft.summary,
        tags: ['COMBAT_AFTERMATH'],
      });
    }

    return persistAndBroadcast(room);
  },

  async performHeroAction(joinCode: string, participantId: string, unitId: string, action: CombatActionType | 'END_TURN'): Promise<RoomSnapshot> {
    const room = loadRoom(joinCode);
    const combat = room.combatState;
    if (!combat) throw new Error('No active combat');

    if (action === 'END_TURN') {
      combat.turnPhase = 'COMBAT_ENEMY_TURN';
      combat.activeFaction = 'ENEMY';
      runDeterministicEnemyTurnLocal(combat, room.heroes);
      combat.roundNumber += 1;
      combat.turnPhase = 'COMBAT_HERO_TURN';
      combat.activeFaction = 'HERO';
      room.turnPhase = 'COMBAT_HERO_TURN';
      for (const u of combat.units) {
        if (u.kind === 'HERO' && u.hp > 0) {
          u.ap = u.maxAp;
          u.majorUsed = false;
          u.reactionUsed = false;
          u.statuses = u.statuses.filter((s) => s !== 'ACTIVE_DEFENCE');
        }
      }
      return persistAndBroadcast(room);
    }

    const unit = combat.units.find((u) => u.id === unitId);
    if (!unit) throw new Error('Unit not found');
    assertHeroOwnership(unit, participantId);
    if (unit.ap <= 0) throw new Error(`${unit.name} has 0 AP remaining.`);

    if (action === 'ACTIVE_DEFENCE') {
      unit.majorUsed = true;
      unit.ap = Math.max(0, unit.ap - 1);
      if (!unit.statuses.includes('ACTIVE_DEFENCE')) unit.statuses.push('ACTIVE_DEFENCE');
      appendLog(combat, { round: combat.roundNumber, actorId: unit.id, actorName: unit.name, faction: 'HERO', summary: `${unit.name} braces in Active Defence (+1 CT).` });
    } else if (action === 'OVERWATCH') {
      unit.ap = Math.max(0, unit.ap - 1);
      if (!unit.statuses.includes('OVERWATCH')) unit.statuses.push('OVERWATCH');
      appendLog(combat, { round: combat.roundNumber, actorId: unit.id, actorName: unit.name, faction: 'HERO', summary: `${unit.name} enters Overwatch.` });
    } else if (action === 'TRAUMA_KIT') {
      unit.ap = Math.max(0, unit.ap - 1);
      unit.hp = Math.min(unit.maxHp, unit.hp + 2);
      appendLog(combat, { round: combat.roundNumber, actorId: unit.id, actorName: unit.name, faction: 'HERO', summary: `${unit.name} uses Trauma Kit (+2 HP -> ${unit.hp}/${unit.maxHp}).` });
    }
    return persistAndBroadcast(room);
  },

  async updateHero(joinCode: string, participantId: string, heroId: string, patch: HeroUpdatePatch): Promise<RoomSnapshot> {
    const room = loadRoom(joinCode);
    const hero = room.heroes.find((h) => h.id === heroId);
    if (!hero) throw new Error('Hero not found');
    if (hero.ownerParticipantId !== participantId) throw new Error(`Ownership lock: ${hero.name} belongs to another player.`);
    if (patch.hpCurrent !== undefined) hero.hpCurrent = Math.max(0, Math.min(hero.hpMax, patch.hpCurrent));
    if (patch.xpTotal !== undefined) hero.xpTotal = patch.xpTotal;
    if (patch.luckTokens !== undefined) hero.luckTokens = patch.luckTokens;
    if (patch.notes !== undefined) hero.notes = patch.notes;
    return persistAndBroadcast(room);
  },

  async sendPlayerInput(joinCode: string, participantId: string, content: string): Promise<{ snapshot: RoomSnapshot; gmReply: GMMessage }> {
    const room = loadRoom(joinCode);
    const participant = room.participants.find((p) => p.participantId === participantId);
    if (!participant) throw new Error('Participant not found');
    const hero = room.heroes.find((h) => h.ownerParticipantId === participantId);

    room.gmTranscript.push({
      id: `pl_${Date.now()}`,
      timestamp: new Date().toISOString(),
      senderRole: 'PLAYER',
      participantId,
      participantName: participant.displayName,
      heroName: hero?.name,
      content,
      tags: [participant.role],
    });

    const lower = content.toLowerCase();
    const who = hero ? `${hero.name} (${participant.displayName})` : participant.displayName;
    let reply = `${who}, you're in Lumenos City (${room.combatState ? `Combat R${room.combatState.roundNumber}` : 'Exploration'}). State your tactic or roll physical d6s against Base CT 4+.`;

    if (lower.includes('secret') || lower.includes('motive') || lower.includes('mother') || lower.includes('hidden')) {
      reply = 'GM Firewall active: No meta-secrets or hidden module triggers are visible to players. Stick to what your Hero can see, hear, or test with Physical, Mental, or Social d6 checks.';
    } else if (lower.includes('cover') || lower.includes('range') || lower.includes('flank')) {
      reply = `${who}, Core6 uses Base CT 4+ on d6s: Half Cover adds +1 CT, High Cover adds +2 CT, Medium/Long range adds +1/+2 CT, and Flanking grants +1d6 (capped at +3 situational dice).`;
    }

    const gmReply: GMMessage = {
      id: `gm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      senderRole: 'GM',
      participantId: 'ai_gm',
      participantName: 'Core6 AI GM',
      heroName: hero?.name,
      content: reply,
      tags: [room.combatState ? room.combatState.turnPhase : 'EXPLORATION'],
    };
    room.gmTranscript.push(gmReply);
    const snapshot = persistAndBroadcast(room);
    return { snapshot, gmReply };
  },

  async updateVoiceMeter(
    joinCode: string,
    participantId: string,
    action: 'START_VOICE' | 'PAUSE_VOICE' | 'RESUME_VOICE' | 'SWITCH_TEXT_FREE' | 'TICK' | 'TOP_UP',
    seconds = 1,
    topUpUsd = 5
  ): Promise<RoomSnapshot> {
    const room = loadRoom(joinCode);
    const actor = room.participants.find((p) => p.participantId === participantId);
    if (!actor) throw new Error('Participant not found');

    if (action === 'TOP_UP') {
      room.voiceLedger.creditBalanceUsd = Number((room.voiceLedger.creditBalanceUsd + topUpUsd).toFixed(4));
      return persistAndBroadcast(room);
    }
    if (actor.role !== 'HOST') {
      throw new Error('Silent Client phones remain $0 — only Audio Host controls Live Voice.');
    }
    if (action === 'START_VOICE') {
      room.voiceMode = 'LIVE_VOICE';
      room.voicePaused = false;
    } else if (action === 'PAUSE_VOICE') {
      room.voicePaused = true;
    } else if (action === 'RESUME_VOICE') {
      room.voiceMode = 'LIVE_VOICE';
      room.voicePaused = false;
    } else if (action === 'SWITCH_TEXT_FREE') {
      room.voiceMode = 'TEXT_FREE';
      room.voicePaused = false;
    } else if (action === 'TICK' && room.voiceMode === 'LIVE_VOICE' && !room.voicePaused) {
      const charge = Number(((seconds / 60) * room.voiceLedger.ratePerMinuteUsd).toFixed(4));
      room.voiceLedger.activeSecondsBilled += seconds;
      room.voiceLedger.totalBilledUsd = Number((room.voiceLedger.totalBilledUsd + charge).toFixed(4));
      room.voiceLedger.creditBalanceUsd = Math.max(
        0,
        Number((room.voiceLedger.creditBalanceUsd - charge).toFixed(4))
      );
    }
    return persistAndBroadcast(room);
  },
};
