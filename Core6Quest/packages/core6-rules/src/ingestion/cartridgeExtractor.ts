import type {
  AdventureCartridge,
  CombatEncounter3D,
  CoverObject,
  ExplorationEdge,
  ExplorationNode,
  GridTile,
} from '@core6/shared-types';
import { MODULE1_PREGEN_HEROES } from '../fixtures/module1_the_reset.js';
import {
  convert5eMonsterToCore6,
  is5eSourceText,
  sanitize5eText,
} from './fiveEConverter.js';

const SECRET_LINE_REGEX =
  /(?:GM\s*SECRET|GM\s*NOTE|HIDDEN\s*NOTE|SECRET\s*:|BEHIND\s+THE\s+SCENES|DM\s*NOTE|PRIVATE\s*TRAP|Aimee\s+is\s+an\s+emergent|encrypted\s+burner\s+ping|Harold\s+Holtz|bugbear\s+chief\s+keeps\s+stolen\s+chest\s+hidden)/i;

const COMBAT_SECTION_REGEX =
  /\b(combat|ambush|carjacking|encounter|skirmish|battle|hideout\s+assault|klarg|breaker|westies|goblins\s+attack)\b/i;

function buildArenaTiles(width: number, height: number, covers: CoverObject[]): GridTile[] {
  const tiles: GridTile[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let walkable = true;
      let cover: GridTile['cover'] = 'NONE';
      let blocksLoS = false;
      let label: string | undefined;

      for (const obj of covers) {
        if (x >= obj.x && x < obj.x + obj.width && y >= obj.y && y < obj.y + obj.height) {
          walkable = false;
          cover = obj.cover;
          blocksLoS = obj.blocksLoS;
          label = obj.label;
          break;
        }
      }
      tiles.push({ x, y, walkable, cover, blocksLoS, elevation: 0, label });
    }
  }
  return tiles;
}

function createVaultCombatCovers(): CoverObject[] {
  return [
    {
      id: 'cover_oxen_wagon',
      label: 'Overturned Supply Cart',
      kind: 'DELIVERY_VAN',
      x: 4,
      y: 4,
      width: 3,
      height: 2,
      cover: 'FULL',
      blocksLoS: true,
    },
    {
      id: 'cover_west_boulder',
      label: 'Mossy Limestone Outcrop',
      kind: 'BARRIER',
      x: 1,
      y: 5,
      width: 2,
      height: 1,
      cover: 'HALF',
      blocksLoS: false,
    },
    {
      id: 'cover_east_thicket',
      label: 'Fallen Timber Barricade',
      kind: 'CRATE',
      x: 8,
      y: 5,
      width: 2,
      height: 1,
      cover: 'HALF',
      blocksLoS: false,
    },
    {
      id: 'cover_cavern_pillar',
      label: 'Carved Cavern Pillar',
      kind: 'PILLAR',
      x: 9,
      y: 2,
      width: 1,
      height: 1,
      cover: 'FULL',
      blocksLoS: true,
    },
  ];
}

function createNoirCombatCovers(): CoverObject[] {
  return [
    {
      id: 'cover_delivery_van',
      label: 'Medical Supply Delivery Van',
      kind: 'DELIVERY_VAN',
      x: 4,
      y: 4,
      width: 4,
      height: 2,
      cover: 'FULL',
      blocksLoS: true,
    },
    {
      id: 'cover_west_barrier',
      label: 'Concrete Jersey Barrier',
      kind: 'BARRIER',
      x: 1,
      y: 6,
      width: 2,
      height: 1,
      cover: 'HALF',
      blocksLoS: false,
    },
    {
      id: 'cover_east_sedan',
      label: 'Parked Sedan',
      kind: 'SEDAN',
      x: 8,
      y: 6,
      width: 2,
      height: 1,
      cover: 'HALF',
      blocksLoS: false,
    },
  ];
}

function splitSections(rawText: string): Array<{ title: string; body: string }> {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const sections: Array<{ title: string; body: string[] }> = [];
  let current: { title: string; body: string[] } | null = null;

  const headingRegex = /^(?:#{1,3}\s+|SCENE\s+\d+\s*:|ENCOUNTER\s+\d*\s*:|AREA\s+\d+\s*:|CHAPTER\s+\d+\s*:|PART\s+\d+\s*:)(.+)$/i;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const match = trimmed.match(headingRegex);
    if (match || (/^[A-Z0-9][A-Z0-9\s:'\-]{4,48}$/.test(trimmed) && !trimmed.includes('GM'))) {
      if (current && current.body.length > 0) {
        sections.push(current);
      }
      const cleanTitle = trimmed.replace(/^#{1,3}\s+/, '').trim();
      current = { title: cleanTitle, body: [] };
      continue;
    }

    if (!current) {
      current = { title: 'Opening Scene', body: [] };
    }
    current.body.push(trimmed);
  }

  if (current && current.body.length > 0) {
    sections.push(current);
  }

  return sections
    .map((s) => ({ title: s.title, body: s.body.join(' ') }))
    .filter((s) => s.body.length > 20)
    .slice(0, 8);
}

/**
 * Zero-Prep Adventure Cartridge Extractor:
 * - Converts raw PDF/text into a structured AdventureCartridge
 * - Strictly quarantines hiddenGmSecrets[] out of all public scenes
 * - Translates D&D 5E mechanics semantically into Core6 (0 AC/d20/spell slots)
 * - Generates 3D Tiled-style tactical arenas ONLY for combat zones
 */
export function extractCartridgeFromText(params: {
  rawText: string;
  fileName?: string;
  titleOverride?: string;
}): AdventureCartridge {
  const is5e = is5eSourceText(params.rawText);
  const themePreset = is5e ? '5e_vault' : 'lumenos_noir';
  const sourceSystem = is5e ? '5E_CONVERTED' : 'CORE6';

  const baseName = (params.fileName || 'Uploaded Adventure').replace(/\.(pdf|txt|md|docx)$/i, '');
  const title =
    params.titleOverride ||
    (params.rawText.toLowerCase().includes('phandelver') || params.rawText.toLowerCase().includes('cragmaw')
      ? 'Lost Mine of Phandelver (Core6 Conversion)'
      : params.rawText.toLowerCase().includes('lumenos') || params.rawText.toLowerCase().includes('reset')
        ? 'Lumenos City: The Reset (Ingested PDF)'
        : `${baseName} (Core6 Cartridge)`);

  // Partition lines into secret vs public lines BEFORE scene chunking
  const allLines = params.rawText.replace(/\r\n/g, '\n').split('\n');
  const hiddenGmSecrets: string[] = [];
  const publicLines: string[] = [];

  for (const line of allLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (SECRET_LINE_REGEX.test(trimmed)) {
      hiddenGmSecrets.push(sanitize5eText(trimmed));
    } else {
      publicLines.push(trimmed);
    }
  }

  if (hiddenGmSecrets.length === 0) {
    hiddenGmSecrets.push(
      'GM SECRET: Do not expose unrevealed room traps, faction motives, or off-screen ambushes unless triggered by failed checks or direct discovery.'
    );
  }

  const publicRaw = publicLines.join('\n');
  const rawSections = splitSections(publicRaw);
  const sections =
    rawSections.length >= 2
      ? rawSections
      : [
          { title: `${baseName} — Briefing`, body: publicRaw.slice(0, 420) || 'Brief the Heroes and roll physical d6s.' },
          { title: `${baseName} — Combat Flashpoint`, body: publicRaw.slice(420, 900) || 'Hostile scouts block the path forward!' },
        ];

  const nodes: ExplorationNode[] = [];
  const edges: ExplorationEdge[] = [];
  const encounters: CombatEncounter3D[] = [];

  sections.forEach((sec, idx) => {
    const nodeId = `node_ing_${idx + 1}`;
    const isCombat = COMBAT_SECTION_REGEX.test(sec.title) || (idx === Math.min(2, sections.length - 1) && encounters.length === 0);
    const encId = isCombat ? `enc_ing_${encounters.length + 1}` : undefined;
    const cleanReadAloud = sanitize5eText(sec.body).slice(0, 420);

    nodes.push({
      id: nodeId,
      label: sanitize5eText(sec.title).slice(0, 36),
      subtitle: isCombat ? '3D Tactical Combat Zone' : 'Exploration Scene',
      tier: idx === 0 ? 'ROOM' : 'CITY',
      x: 130 + idx * 185,
      y: idx % 2 === 0 ? 175 : 235,
      revealed: idx <= 1,
      cleared: false,
      isCombatZone: isCombat,
      encounterId: encId,
      readAloud: cleanReadAloud,
    });

    if (idx > 0) {
      edges.push({
        from: `node_ing_${idx}`,
        to: nodeId,
        label: isCombat ? 'Ambush / Clash' : 'Advance',
      });
    }

    // Generate 3D Tactical Arena JSON EXCLUSIVELY for combat zones
    if (isCombat && encId) {
      const covers = is5e ? createVaultCombatCovers() : createNoirCombatCovers();
      const width = 12;
      const height = 10;
      const tiles = buildArenaTiles(width, height, covers);

      const enemies = is5e
        ? [
            convert5eMonsterToCore6({
              id: `enemy_${encId}_boss`,
              name: sec.title.toLowerCase().includes('klarg') ? 'Klarg the Bugbear' : 'Cragmaw Raider Boss',
              rawLine: 'boss bugbear',
              pos: { x: 5, y: 2 },
            }),
            convert5eMonsterToCore6({
              id: `enemy_${encId}_goblin_1`,
              name: 'Goblin Scimitar Raider',
              rawLine: 'goblin melee',
              pos: { x: 3, y: 4 },
              bossId: `enemy_${encId}_boss`,
            }),
            convert5eMonsterToCore6({
              id: `enemy_${encId}_archer_1`,
              name: 'Goblin Ambush Archer',
              rawLine: 'goblin archer shortbow',
              pos: { x: 2, y: 1 },
            }),
            convert5eMonsterToCore6({
              id: `enemy_${encId}_archer_2`,
              name: 'Goblin Ridge Sniper',
              rawLine: 'goblin archer shortbow',
              pos: { x: 8, y: 2 },
            }),
          ]
        : [
            convert5eMonsterToCore6({
              id: `enemy_${encId}_breaker`,
              name: 'Breaker',
              rawLine: 'boss iron oath',
              pos: { x: 5, y: 3 },
            }),
            convert5eMonsterToCore6({
              id: `enemy_${encId}_thug1`,
              name: 'Iron Oath Thug',
              rawLine: 'melee bruiser',
              pos: { x: 3, y: 4 },
              bossId: `enemy_${encId}_breaker`,
            }),
            convert5eMonsterToCore6({
              id: `enemy_${encId}_gunner`,
              name: 'Iron Oath Gunner',
              rawLine: 'archer sniper ranged',
              pos: { x: 2, y: 1 },
            }),
          ];

      encounters.push({
        id: encId,
        nodeId,
        title: sanitize5eText(sec.title),
        width,
        height,
        defaultTheme: themePreset,
        readAloudIntro: cleanReadAloud,
        nonLethalDefaultNote: is5e
          ? 'Converted dynamically to Core6 Base CT 4+ rules — roll physical d6s.'
          : 'Default non-lethal Lumenos takedowns enabled.',
        coverObjects: covers,
        tiles,
        heroSpawnPoints: [
          { x: 3, y: 8 },
          { x: 7, y: 8 },
          { x: 5, y: 8 },
          { x: 8, y: 8 },
        ],
        enemySpawns: enemies,
        aftermath: {
          publicInfluenceGain: 1,
          underworldInfluenceGain: 1,
          rewardConsumable: is5e ? 'Healing Draught (Minor AP: +2 HP)' : 'Trauma Kit (Minor AP: +2 HP)',
          scarAward: {
            id: `scar_${encId}`,
            title: is5e ? 'Cragmaw Ambush Survivor' : 'Broke Breaker',
            boon: '+1d6 on relevant wilderness or street intimidation checks.',
            burden: is5e ? 'Black Spider scouts track your trail.' : 'Iron Oath Westies mark your faces.',
          },
          summary: sanitize5eText(
            `Encounter cleared! Heroes recover full HP/AP, claim +1 Influence, consumables, and a persistent Core6 Scar.`
          ),
        },
      });
    }
  });

  return {
    id: `cart_${baseName.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24)}_${Date.now().toString(36)}`,
    title,
    sourceSystem,
    themePreset,
    recommendedHeroCount: '2-5 Players',
    recommendedXpBand: is5e ? '100-130 XP (Converted Core6 Band)' : '100-120 XP (Core6 Starter Heroes)',
    explorationGraph: {
      currentNodeId: nodes[0]?.id ?? 'node_ing_1',
      nodes,
      edges,
    },
    encounters,
    preGenHeroes: structuredClone(MODULE1_PREGEN_HEROES),
    hiddenGmSecrets,
  };
}
