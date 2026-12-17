import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CartridgeSummary,
  CartridgeThemeId,
  CombatActionType,
  CombatStateTable,
  CombatUnit,
  GMMessage,
  GridPos,
  HeroUpdatePatch,
  PublicAdventureCartridge,
  RoomSnapshot,
  ShotPreview,
} from '@core6/shared-types';
import {
  MODULE1_THE_RESET_CARTRIDGE,
  PHANDELVER_CORE6_CARTRIDGE,
  calculateGridDistance,
  computeShotPreview,
} from '@core6/core6-rules';
import { CartridgeThemeProvider } from './arena3d/CartridgeThemeProvider';
import { TacticalArena3D } from './arena3d/TacticalArena3D';
import { ExplorationMap } from './map2d/ExplorationMap';
import { GuestLobby } from './components/GuestLobby';
import { TopStatusBar } from './components/TopStatusBar';
import { TacticalHudBar } from './components/TacticalHudBar';
import { AiGmDrawer } from './components/AiGmDrawer';
import { HeroSheetDrawer } from './components/HeroSheetDrawer';
import { CartridgeUploadDrawer } from './components/CartridgeUploadDrawer';
import { HostAudioHub, type HostAudioState } from './audio/hostAudioHub';
import { sparkLocalEngine } from './adapters/sparkLocalEngine';
import { createPlatformAdapters } from './adapters/capacitorAdapters';

const DEFAULT_CARTRIDGES: CartridgeSummary[] = [
  {
    id: MODULE1_THE_RESET_CARTRIDGE.id,
    title: MODULE1_THE_RESET_CARTRIDGE.title,
    sourceSystem: MODULE1_THE_RESET_CARTRIDGE.sourceSystem,
    themePreset: MODULE1_THE_RESET_CARTRIDGE.themePreset,
    recommendedHeroCount: MODULE1_THE_RESET_CARTRIDGE.recommendedHeroCount,
    recommendedXpBand: MODULE1_THE_RESET_CARTRIDGE.recommendedXpBand,
    explorationNodeCount: MODULE1_THE_RESET_CARTRIDGE.explorationGraph.nodes.length,
    combatEncounterCount: MODULE1_THE_RESET_CARTRIDGE.encounters.length,
  },
  {
    id: PHANDELVER_CORE6_CARTRIDGE.id,
    title: PHANDELVER_CORE6_CARTRIDGE.title,
    sourceSystem: PHANDELVER_CORE6_CARTRIDGE.sourceSystem,
    themePreset: PHANDELVER_CORE6_CARTRIDGE.themePreset,
    recommendedHeroCount: PHANDELVER_CORE6_CARTRIDGE.recommendedHeroCount,
    recommendedXpBand: PHANDELVER_CORE6_CARTRIDGE.recommendedXpBand,
    explorationNodeCount: PHANDELVER_CORE6_CARTRIDGE.explorationGraph.nodes.length,
    combatEncounterCount: PHANDELVER_CORE6_CARTRIDGE.encounters.length,
  },
];

const SESSION_RECOVERY_KEY = 'core6_active_session_v1';

function computeClientReachableTiles(combat: CombatStateTable, unit: CombatUnit): GridPos[] {
  const occupied = new Set(
    combat.units
      .filter((u) => u.id !== unit.id && u.hp > 0 && !u.statuses.includes('INCAPACITATED'))
      .map((u) => `${u.pos.x},${u.pos.y}`)
  );
  const walkableSet = new Set(combat.tiles.filter((t) => t.walkable).map((t) => `${t.x},${t.y}`));

  const out: GridPos[] = [];
  for (let y = 0; y < combat.height; y++) {
    for (let x = 0; x < combat.width; x++) {
      if (x === unit.pos.x && y === unit.pos.y) continue;
      const key = `${x},${y}`;
      if (!walkableSet.has(key) || occupied.has(key)) continue;
      if (calculateGridDistance(unit.pos, { x, y }) <= unit.moveRange) {
        out.push({ x, y });
      }
    }
  }
  return out;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const IS_SPARK_STANDALONE = import.meta.env.VITE_SPARK_STANDALONE === '1';

function buildWsUrl(joinCode: string, participantId: string): string {
  const query = `roomCode=${encodeURIComponent(joinCode)}&participantId=${encodeURIComponent(participantId)}`;
  if (API_BASE) {
    const parsed = new URL(API_BASE);
    const proto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${parsed.host}/ws?${query}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws?${query}`;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const target = url.startsWith('http') ? url : `${API_BASE}${url}`;
  const res = await fetch(target, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function App() {
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [activeView, setActiveView] = useState<'MAP' | 'ARENA'>('MAP');
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [targetUnitId, setTargetUnitId] = useState<string | null>(null);
  const [actionMode, setActionMode] = useState<'MOVE' | 'ATTACK'>('ATTACK');
  const [attackMode, setAttackMode] = useState<'MELEE' | 'RANGED'>('RANGED');
  const [serverPreview, setServerPreview] = useState<ShotPreview | null>(null);

  const [gmDrawerOpen, setGmDrawerOpen] = useState(false);
  const [gmPrefill, setGmPrefill] = useState<string | undefined>(undefined);
  const [heroSheetOpen, setHeroSheetOpen] = useState(false);
  const [cartridgeDrawerOpen, setCartridgeDrawerOpen] = useState(false);
  const [cartridges, setCartridges] = useState<CartridgeSummary[]>(DEFAULT_CARTRIDGES);
  const [selectedCartridgeId, setSelectedCartridgeId] = useState(MODULE1_THE_RESET_CARTRIDGE.id);
  const [unreadGmCount, setUnreadGmCount] = useState(0);

  const platformAdaptersRef = useRef(createPlatformAdapters());
  const audioHubRef = useRef(new HostAudioHub(platformAdaptersRef.current.audioAdapter));
  const [audioState, setAudioState] = useState<HostAudioState>(() => audioHubRef.current.getState());
  const lastSpokenGmIdRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  const room = snapshot?.room ?? null;

  const myParticipant = useMemo(
    () => room?.participants.find((p) => p.participantId === participantId),
    [room, participantId]
  );

  // Load cartridge catalog & restore last active room across page reload (Gate E3)
  useEffect(() => {
    const loadCatalog = IS_SPARK_STANDALONE
      ? sparkLocalEngine.listCartridges()
      : apiJson<{ cartridges: CartridgeSummary[] }>('/api/cartridges').then((r) => r.cartridges);
    loadCatalog
      .then((list) => {
        if (list.length > 0) setCartridges(list);
      })
      .catch(() => {});

    try {
      const saved = window.sessionStorage.getItem(SESSION_RECOVERY_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { joinCode: string; participantId: string };
        if (parsed.joinCode && parsed.participantId) {
          const fetchSnap = IS_SPARK_STANDALONE
            ? sparkLocalEngine.getSnapshot(parsed.joinCode)
            : apiJson<RoomSnapshot>(`/api/rooms/${parsed.joinCode}`);
          fetchSnap
            .then((snap) => {
              setParticipantId(parsed.participantId);
              setSnapshot(snap);
            })
            .catch(() => {
              window.sessionStorage.removeItem(SESSION_RECOVERY_KEY);
            });
        }
      }
    } catch {
      // ignore session recovery errors
    }
  }, []);

  // Persist active session pointer on reload
  useEffect(() => {
    if (room?.joinCode && participantId) {
      window.sessionStorage.setItem(
        SESSION_RECOVERY_KEY,
        JSON.stringify({ joinCode: room.joinCode, participantId })
      );
    }
  }, [room?.joinCode, participantId]);

  // Meter Live Voice at US$0.30/active minute ONLY when Host audio is unpaused (Gate E2)
  useEffect(() => {
    if (!room?.joinCode || !participantId || !myParticipant) return;
    if (myParticipant.role !== 'HOST' || room.voiceMode !== 'LIVE_VOICE' || room.voicePaused) {
      return;
    }
    const timer = window.setInterval(() => {
      const tickCall = IS_SPARK_STANDALONE
        ? sparkLocalEngine.updateVoiceMeter(room.joinCode, participantId, 'TICK', 1)
        : apiJson<RoomSnapshot>(`/api/rooms/${room.joinCode}/voice`, {
            method: 'POST',
            body: JSON.stringify({ participantId, action: 'TICK', seconds: 1 }),
          });
      tickCall.then(setSnapshot).catch(() => {});
    }, 1000);
    return () => window.clearInterval(timer);
  }, [room?.joinCode, room?.voiceMode, room?.voicePaused, participantId, myParticipant]);

  const myHero = useMemo(
    () => room?.heroes.find((h) => h.ownerParticipantId === participantId) ?? room?.heroes[0],
    [room, participantId]
  );

  // Sync audio role whenever room snapshot changes
  useEffect(() => {
    if (!myParticipant) return;
    audioHubRef.current.setRole(myParticipant.role);
    setAudioState(audioHubRef.current.getState());
  }, [myParticipant]);

  // Speak latest GM message strictly on HOST device
  useEffect(() => {
    if (!room || !myParticipant) return;
    const gmMsgs = room.gmTranscript.filter((m) => m.senderRole === 'GM');
    const latest = gmMsgs[gmMsgs.length - 1];
    if (latest && latest.id !== lastSpokenGmIdRef.current) {
      lastSpokenGmIdRef.current = latest.id;
      if (!gmDrawerOpen) {
        setUnreadGmCount((c) => c + 1);
      }
      audioHubRef.current.maybeSpeakGmMessage(latest.content).then(() => {
        setAudioState(audioHubRef.current.getState());
      });
    }
  }, [room, myParticipant, gmDrawerOpen]);

  // Auto-switch to 3D Arena when combat begins
  useEffect(() => {
    if (room?.combatState && !room.combatState.victoryAchieved) {
      setActiveView('ARENA');
      if (!selectedUnitId && participantId) {
        const mine = room.combatState.units.find(
          (u) => u.kind === 'HERO' && u.ownerParticipantId === participantId && u.hp > 0
        );
        if (mine) setSelectedUnitId(mine.id);
      }
    }
  }, [room?.combatState?.encounterId, room?.combatState?.victoryAchieved, participantId, selectedUnitId, room?.combatState]);

  // WebSocket multi-device sync (or BroadcastChannel in Spark Free Standalone mode)
  useEffect(() => {
    if (!room?.joinCode || !participantId) return;
    if (IS_SPARK_STANDALONE) {
      return sparkLocalEngine.subscribeRoom(room.joinCode, (nextSnap) => {
        setSnapshot(nextSnap);
      });
    }
    const wsUrl = buildWsUrl(room.joinCode, participantId);
    const ws = new WebSocket(wsUrl);

    ws.onmessage = (evt) => {
      try {
        const payload = JSON.parse(evt.data);
        if (payload.type === 'ROOM_SNAPSHOT' && payload.snapshot) {
          setSnapshot(payload.snapshot);
        }
      } catch {
        // ignore malformed frames
      }
    };

    return () => {
      ws.close();
    };
  }, [room?.joinCode, participantId]);

  const selectedUnit = useMemo(() => {
    if (!room?.combatState) return null;
    return (
      room.combatState.units.find((u) => u.id === selectedUnitId) ??
      room.combatState.units.find((u) => u.kind === 'HERO' && u.ownerParticipantId === participantId) ??
      null
    );
  }, [room?.combatState, selectedUnitId, participantId]);

  const targetUnit = useMemo(() => {
    if (!room?.combatState || !targetUnitId) return null;
    return room.combatState.units.find((u) => u.id === targetUnitId && u.hp > 0) ?? null;
  }, [room?.combatState, targetUnitId]);

  // Auto-select appropriate weapon mode based on adjacency
  useEffect(() => {
    if (!selectedUnit || !targetUnit) {
      setServerPreview(null);
      return;
    }
    const dist = calculateGridDistance(selectedUnit.pos, targetUnit.pos);
    if (dist <= 1 && selectedUnit.meleeDice >= selectedUnit.rangedDice) {
      setAttackMode('MELEE');
    } else if (dist > 1) {
      setAttackMode('RANGED');
    }
  }, [selectedUnit, targetUnit]);

  // Live Shot Preview from server (instant local optimistic preview underneath)
  const localPreview = useMemo(() => {
    if (!room?.combatState || !selectedUnit || !targetUnit) return null;
    return computeShotPreview(selectedUnit, targetUnit, attackMode, room.combatState);
  }, [room?.combatState, selectedUnit, targetUnit, attackMode]);

  useEffect(() => {
    if (!room?.joinCode || !selectedUnit || !targetUnit) {
      setServerPreview(null);
      return;
    }
    if (IS_SPARK_STANDALONE) {
      setServerPreview(null);
      return;
    }
    let cancelled = false;
    apiJson<ShotPreview>(`/api/rooms/${room.joinCode}/combat/preview`, {
      method: 'POST',
      body: JSON.stringify({
        attackerId: selectedUnit.id,
        targetId: targetUnit.id,
        mode: attackMode,
      }),
    })
      .then((prev) => {
        if (!cancelled) setServerPreview(prev);
      })
      .catch(() => {
        if (!cancelled) setServerPreview(null);
      });
    return () => {
      cancelled = true;
    };
  }, [room?.joinCode, selectedUnit, targetUnit, attackMode]);

  const reachableTiles = useMemo(() => {
    if (!room?.combatState || !selectedUnit || actionMode !== 'MOVE') return [];
    if (selectedUnit.ownerParticipantId !== participantId) return [];
    return computeClientReachableTiles(room.combatState, selectedUnit);
  }, [room?.combatState, selectedUnit, actionMode, participantId]);

  const handleCreateRoom = async (displayName: string, heroId: string, cartridgeId: string) => {
    setBusy(true);
    setLobbyError(null);
    try {
      await audioHubRef.current.unlockAudio();
      const res = IS_SPARK_STANDALONE
        ? await sparkLocalEngine.createGuestSession(displayName, heroId, cartridgeId)
        : await apiJson<{ snapshot: RoomSnapshot; participantId: string }>('/api/rooms', {
            method: 'POST',
            body: JSON.stringify({ displayName, heroId, cartridgeId }),
          });
      setParticipantId(res.participantId);
      setSnapshot(res.snapshot);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Unable to create room');
    } finally {
      setBusy(false);
    }
  };

  const handleIngestModule = async (params: {
    rawText?: string;
    pdfBase64?: string;
    fileName: string;
  }): Promise<CartridgeSummary> => {
    const out = IS_SPARK_STANDALONE
      ? await sparkLocalEngine.ingestCartridge(params)
      : await apiJson<{ summary: CartridgeSummary; publicCartridge: PublicAdventureCartridge }>(
          '/api/cartridges/ingest',
          {
            method: 'POST',
            body: JSON.stringify(params),
          }
        );
    setCartridges((prev) => [...prev, out.summary]);
    setSelectedCartridgeId(out.summary.id);
    return out.summary;
  };

  const handleDownloadSessionPack = async (cartId: string) => {
    if (IS_SPARK_STANDALONE) {
      const { bytes, fileName } = await sparkLocalEngine.getSessionPackPdfBytes(cartId);
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Downloaded House-Style Session Pack: ${fileName}`);
      return;
    }
    window.open(`${API_BASE}/api/cartridges/${encodeURIComponent(cartId)}/session-pack.pdf`, '_blank');
  };

  const handleVoiceAction = async (
    action: 'START_VOICE' | 'PAUSE_VOICE' | 'RESUME_VOICE' | 'SWITCH_TEXT_FREE' | 'TOP_UP'
  ) => {
    if (!room || !participantId) return;
    setBusy(true);
    try {
      const next = IS_SPARK_STANDALONE
        ? await sparkLocalEngine.updateVoiceMeter(room.joinCode, participantId, action, 1, 5)
        : await apiJson<RoomSnapshot>(`/api/rooms/${room.joinCode}/voice`, {
            method: 'POST',
            body: JSON.stringify({ participantId, action }),
          });
      setSnapshot(next);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Voice update failed');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (joinCode: string, displayName: string, heroId: string) => {
    setBusy(true);
    setLobbyError(null);
    try {
      const res = IS_SPARK_STANDALONE
        ? await sparkLocalEngine.joinSession(joinCode, displayName, heroId)
        : await apiJson<{ snapshot: RoomSnapshot; participantId: string }>(
            `/api/rooms/${joinCode}/join`,
            {
              method: 'POST',
              body: JSON.stringify({ displayName, heroId }),
            }
          );
      setParticipantId(res.participantId);
      setSnapshot(res.snapshot);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Unable to join room');
    } finally {
      setBusy(false);
    }
  };

  const handleSelectUnit = (unit: CombatUnit) => {
    if (unit.kind === 'ENEMY') {
      if (unit.hp <= 0) return;
      setTargetUnitId(unit.id);
      setActionMode('ATTACK');
      return;
    }
    if (unit.ownerParticipantId !== participantId) {
      showToast(`Ownership lock: ${unit.name} is controlled by another player.`);
      return;
    }
    setSelectedUnitId(unit.id);
  };

  const handleMoveTile = async (pos: GridPos) => {
    if (!room || !participantId || !selectedUnit) return;
    setBusy(true);
    try {
      const next = IS_SPARK_STANDALONE
        ? await sparkLocalEngine.moveHeroToken(room.joinCode, participantId, selectedUnit.id, pos)
        : await apiJson<RoomSnapshot>(`/api/rooms/${room.joinCode}/combat/move`, {
            method: 'POST',
            body: JSON.stringify({
              participantId,
              unitId: selectedUnit.id,
              to: pos,
            }),
          });
      setSnapshot(next);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Move failed');
    } finally {
      setBusy(false);
    }
  };

  const handleStartCombat = async (opts: {
    initiativeMode?: 'ALTERNATING' | 'HERO_AMBUSH' | 'ENEMY_AMBUSH';
    stealthCheckPassed?: boolean;
  }) => {
    if (!room) return;
    setBusy(true);
    try {
      const next = IS_SPARK_STANDALONE
        ? await sparkLocalEngine.startCombatEncounter(room.joinCode, opts)
        : await apiJson<RoomSnapshot>(`/api/rooms/${room.joinCode}/combat/start`, {
            method: 'POST',
            body: JSON.stringify({ encounterId: 'enc_carjacking_blockade', ...opts }),
          });
      setSnapshot(next);
      setActiveView('ARENA');
      const firstEnemy = next.room.combatState?.units.find((u) => u.kind === 'ENEMY' && u.hp > 0);
      if (firstEnemy) setTargetUnitId(firstEnemy.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to start encounter');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitRoll = async (opts: {
    successes: number;
    naturalSixes: number;
    allOnesOnTwoPlus: boolean;
  }) => {
    if (!room || !participantId || !selectedUnit || !targetUnit) return;
    setBusy(true);
    try {
      const next = IS_SPARK_STANDALONE
        ? await sparkLocalEngine.reportRollResult(room.joinCode, {
            participantId,
            attackerId: selectedUnit.id,
            targetId: targetUnit.id,
            mode: attackMode,
            successes: opts.successes,
            naturalSixes: opts.naturalSixes,
            allOnesOnTwoPlus: opts.allOnesOnTwoPlus,
          })
        : await apiJson<RoomSnapshot>(`/api/rooms/${room.joinCode}/combat/roll`, {
            method: 'POST',
            body: JSON.stringify({
              participantId,
              attackerId: selectedUnit.id,
              targetId: targetUnit.id,
              mode: attackMode,
              successes: opts.successes,
              naturalSixes: opts.naturalSixes,
              allOnesOnTwoPlus: opts.allOnesOnTwoPlus,
            }),
          });
      setSnapshot(next);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Attack failed');
    } finally {
      setBusy(false);
    }
  };

  const handleHeroAction = async (action: CombatActionType | 'END_TURN') => {
    if (!room || !participantId) return;
    const unitId = selectedUnit?.id || `unit_${myHero?.id}`;
    setBusy(true);
    try {
      const next = IS_SPARK_STANDALONE
        ? await sparkLocalEngine.performHeroAction(room.joinCode, participantId, unitId, action)
        : await apiJson<RoomSnapshot>(`/api/rooms/${room.joinCode}/combat/action`, {
            method: 'POST',
            body: JSON.stringify({ participantId, unitId, action }),
          });
      setSnapshot(next);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const handleExploreNode = async (targetNodeId: string) => {
    if (!room) return;
    setBusy(true);
    try {
      const next = IS_SPARK_STANDALONE
        ? await sparkLocalEngine.moveExplorationNode(room.joinCode, targetNodeId)
        : await apiJson<RoomSnapshot>(`/api/rooms/${room.joinCode}/explore`, {
            method: 'POST',
            body: JSON.stringify({ targetNodeId }),
          });
      setSnapshot(next);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Travel failed');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleTheme = async (themePreset: CartridgeThemeId) => {
    if (!room) return;
    try {
      const next = IS_SPARK_STANDALONE
        ? await sparkLocalEngine.setThemePreset(room.joinCode, themePreset)
        : await apiJson<RoomSnapshot>(`/api/rooms/${room.joinCode}/theme`, {
            method: 'POST',
            body: JSON.stringify({ themePreset }),
          });
      setSnapshot(next);
    } catch {
      // ignore
    }
  };

  const handleClaimAudioHost = async () => {
    if (!room || !participantId) return;
    await audioHubRef.current.unlockAudio();
    const next = IS_SPARK_STANDALONE
      ? await sparkLocalEngine.handoffAudioHost(room.joinCode, participantId)
      : await apiJson<RoomSnapshot>(`/api/rooms/${room.joinCode}/audio-host`, {
          method: 'POST',
          body: JSON.stringify({ participantId }),
        });
    setSnapshot(next);
  };

  const handleSendGmMessage = async (content: string) => {
    if (!room || !participantId) return;
    setBusy(true);
    try {
      const res = IS_SPARK_STANDALONE
        ? await sparkLocalEngine.sendPlayerInput(room.joinCode, participantId, content)
        : await apiJson<{ snapshot: RoomSnapshot; gmReply: GMMessage }>(
            `/api/rooms/${room.joinCode}/gm/chat`,
            {
              method: 'POST',
              body: JSON.stringify({ participantId, content }),
            }
          );
      setSnapshot(res.snapshot);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'GM message failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveHeroPatch = async (heroId: string, patch: HeroUpdatePatch) => {
    if (!room || !participantId) return;
    setBusy(true);
    try {
      const next = IS_SPARK_STANDALONE
        ? await sparkLocalEngine.updateHero(room.joinCode, participantId, heroId, patch)
        : await apiJson<RoomSnapshot>(`/api/rooms/${room.joinCode}/heroes/${heroId}`, {
            method: 'PATCH',
            body: JSON.stringify({ participantId, patch }),
          });
      setSnapshot(next);
      showToast('Hero sheet updated & synced.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save Hero sheet');
    } finally {
      setBusy(false);
    }
  };

  if (!room || !participantId || !myParticipant) {
    return (
      <>
        <GuestLobby
          cartridges={cartridges}
          selectedCartridgeId={selectedCartridgeId}
          onSelectCartridge={setSelectedCartridgeId}
          onOpenCartridgeDrawer={() => setCartridgeDrawerOpen(true)}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          error={lobbyError}
          busy={busy}
        />
        <CartridgeUploadDrawer
          open={cartridgeDrawerOpen}
          cartridges={cartridges}
          selectedCartridgeId={selectedCartridgeId}
          onClose={() => setCartridgeDrawerOpen(false)}
          onSelectCartridge={setSelectedCartridgeId}
          onIngestModule={handleIngestModule}
          onDownloadSessionPack={handleDownloadSessionPack}
          busy={busy}
        />
      </>
    );
  }

  return (
    <CartridgeThemeProvider themeId={room.themePreset}>
      <div className="flex h-screen w-full flex-col overflow-hidden bg-[#060911] text-slate-100">
        <TopStatusBar
          room={room}
          participantId={participantId}
          myRole={myParticipant.role}
          audioState={audioState}
          activeView={activeView}
          onSwitchView={setActiveView}
          onToggleMute={() => {
            audioHubRef.current.setMuted(!audioState.muted);
            setAudioState(audioHubRef.current.getState());
          }}
          onVolumeChange={(v) => {
            audioHubRef.current.setVolume(v);
            setAudioState(audioHubRef.current.getState());
          }}
          onClaimAudioHost={handleClaimAudioHost}
          onVoiceAction={handleVoiceAction}
          onToggleTheme={handleToggleTheme}
          onOpenGmDrawer={() => {
            setUnreadGmCount(0);
            setGmDrawerOpen(true);
          }}
          onOpenHeroSheet={() => setHeroSheetOpen(true)}
          onDownloadSessionPack={() => handleDownloadSessionPack(room.cartridgeId)}
          unreadGmCount={unreadGmCount}
        />

        {toast && (
          <div
            data-testid="hud-toast"
            role="status"
            className="mx-3 mt-2 rounded-lg border border-amber-500/50 bg-amber-950/85 px-3 py-1.5 text-center text-xs font-semibold text-amber-200 shadow"
          >
            {toast}
          </div>
        )}

        <main className="relative min-h-0 flex-1">
          {activeView === 'ARENA' && room.combatState ? (
            <TacticalArena3D
              combatState={room.combatState}
              participantId={participantId}
              selectedUnitId={selectedUnit?.id ?? null}
              targetUnitId={targetUnit?.id ?? null}
              reachableTiles={reachableTiles}
              actionMode={actionMode}
              onSelectUnit={handleSelectUnit}
              onSelectMoveTile={handleMoveTile}
            />
          ) : (
            <ExplorationMap
              graph={room.explorationGraph}
              onSelectNode={handleExploreNode}
              onStartCombat={handleStartCombat}
              onOpenGmDrawer={(prefill) => {
                setGmPrefill(prefill);
                setUnreadGmCount(0);
                setGmDrawerOpen(true);
              }}
              busy={busy}
            />
          )}
        </main>

        {room.combatState && activeView === 'ARENA' && (
          <TacticalHudBar
            myHero={myHero}
            selectedUnit={selectedUnit}
            targetUnit={targetUnit}
            actionMode={actionMode}
            attackMode={attackMode}
            shotPreview={serverPreview ?? localPreview}
            recentLogs={room.combatState.reconciledLog}
            onChangeActionMode={setActionMode}
            onChangeAttackMode={setAttackMode}
            onHeroAction={handleHeroAction}
            onSubmitRoll={handleSubmitRoll}
            busy={busy}
          />
        )}

        <AiGmDrawer
          open={gmDrawerOpen}
          messages={room.gmTranscript}
          prefillText={gmPrefill}
          onClose={() => {
            setGmDrawerOpen(false);
            setGmPrefill(undefined);
          }}
          onSendMessage={handleSendGmMessage}
          busy={busy}
        />

        <HeroSheetDrawer
          open={heroSheetOpen}
          hero={myHero}
          canEdit={myHero?.ownerParticipantId === participantId}
          onClose={() => setHeroSheetOpen(false)}
          onSavePatch={handleSaveHeroPatch}
          busy={busy}
        />
      </div>
    </CartridgeThemeProvider>
  );
}
export default App;
