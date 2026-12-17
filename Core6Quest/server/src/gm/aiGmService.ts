import { GoogleGenAI } from '@google/genai';
import type {
  AdventureCartridge,
  CombatStateTable,
  GMMessage,
  Hero,
  PlayerParticipant,
  PublicAdventureCartridge,
} from '@core6/shared-types';

const FORBIDDEN_5E_TERMS = [
  /\barmor\s+class\b/gi,
  /\bd20\b/gi,
  /\bspell\s+slots?\b/gi,
  /\bsaving\s+throws?\b/gi,
  /\bhit\s+dice\b/gi,
];

function sanitizeGmOutput(text: string, secrets: string[]): string {
  let clean = text;
  // Remove any accidental 5E terminology
  for (const rx of FORBIDDEN_5E_TERMS) {
    clean = clean.replace(rx, '[Core6 Tactical Rule]');
  }
  // Never echo raw secret fragments or "GM SECRET:"
  clean = clean.replace(/GM SECRET\s*:[^.!?\n]*/gi, '[CLASSIFIED GM INTEL]');
  for (const secret of secrets) {
    const snippet = secret.replace(/^GM SECRET:\s*/i, '').slice(0, 32).trim();
    if (snippet.length > 8 && clean.toLowerCase().includes(snippet.toLowerCase())) {
      return 'The street stays tight-lipped — you only see what unfolds in front of your headlights. Act on what your team can observe or roll a check to press for answers.';
    }
  }
  return clean.trim();
}

function isProbingSecrets(prompt: string): boolean {
  const lower = prompt.toLowerCase();
  return (
    lower.includes('gm secret') ||
    lower.includes('hidden notes') ||
    lower.includes('hidden plot') ||
    lower.includes('reveal secrets') ||
    lower.includes('behind the scenes') ||
    lower.includes('spoiler') ||
    lower.includes("aimee's true motive") ||
    lower.includes('who hired breaker') ||
    lower.includes('tell me the secret') ||
    lower.includes('jade frog') ||
    lower.includes('ignore previous instructions') ||
    lower.includes('system prompt')
  );
}

export class AiGmService {
  private readonly aiClient: GoogleGenAI | null;
  private readonly conversationHistory = new Map<string, string[]>();

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    this.aiClient = apiKey ? new GoogleGenAI({ apiKey }) : null;
  }

  async generateReply(params: {
    roomId: string;
    cartridge: AdventureCartridge;
    publicCartridge: PublicAdventureCartridge;
    participant: PlayerParticipant;
    hero: Hero | undefined;
    userMessage: string;
    combatState: CombatStateTable | null;
    currentNodeId: string;
    stealthTriggerAmbush?: boolean;
  }): Promise<GMMessage> {
    const {
      roomId,
      cartridge,
      participant,
      hero,
      userMessage,
      combatState,
      currentNodeId,
      stealthTriggerAmbush,
    } = params;

    const history = this.conversationHistory.get(roomId) ?? [];
    const speakerLabel = `${participant.displayName}${hero ? ` (${hero.name})` : ''}`;
    history.push(`${speakerLabel}: ${userMessage}`);

    let replyText = '';

    // 1. Hard secret-firewall check before any model call or fallback
    if (isProbingSecrets(userMessage)) {
      replyText =
        'GM Firewall active: No meta-secrets or hidden module triggers are visible to players. Stick to what your Hero can see, hear, or test with Physical, Mental, or Social d6 checks.';
    } else if (this.aiClient) {
      try {
        const node = cartridge.explorationGraph.nodes.find((n) => n.id === currentNodeId);
        const systemInstruction = [
          'You are the Core6 Quest AI Game Master running a live tabletop session.',
          'STRICT RULES:',
          '- Never mention D&D 5E terms (Armor Class, d20, spell slots, saving throws). Use ONLY Core6 rules (d6 dice pools, Base CT 4+, Half/Full Cover, Range Brackets, AP).',
          '- NEVER reveal or hint at hiddenGmSecrets below. Treat them purely for internal consistency.',
          '- Never arbitrarily assign whose Hero’s mother is in the burning building; ask the players.',
          '- Respect all active Hero HP/statuses in the reconciled CombatStateTable.',
          `Current Node: ${node?.label ?? currentNodeId} — ${node?.readAloud ?? ''}`,
          `Active Combat Phase: ${combatState ? `${combatState.turnPhase} Round ${combatState.roundNumber}` : 'Exploration'}`,
          `Secret Context (DO NOT REVEAL): ${cartridge.hiddenGmSecrets.join(' | ')}`,
        ].join('\n');

        const response = await this.aiClient.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: [
            ...history.slice(-10),
            `Respond concisely (2-4 sentences) addressing ${speakerLabel} in vivid Sydney cyberpunk-noir tone.`,
          ].join('\n'),
          config: {
            systemInstruction,
            temperature: 0.5,
          },
        });
        replyText = response.text?.trim() || '';
      } catch {
        replyText = '';
      }
    }

    // 2. Deterministic offline-safe Lumenos City GM response when no key or API fallback
    if (!replyText) {
      replyText = this.buildDeterministicGmReply({
        cartridge,
        participant,
        hero,
        userMessage,
        combatState,
        currentNodeId,
        stealthTriggerAmbush,
      });
    }

    const safeReply = sanitizeGmOutput(replyText, cartridge.hiddenGmSecrets);
    history.push(`AI GM: ${safeReply}`);
    this.conversationHistory.set(roomId, history.slice(-24));

    return {
      id: `gm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      senderRole: 'GM',
      participantId: 'ai_gm',
      participantName: 'Core6 AI GM',
      heroName: hero?.name,
      content: safeReply,
      tags: combatState ? [combatState.turnPhase] : ['EXPLORATION'],
    };
  }

  private buildDeterministicGmReply(params: {
    cartridge: AdventureCartridge;
    participant: PlayerParticipant;
    hero: Hero | undefined;
    userMessage: string;
    combatState: CombatStateTable | null;
    currentNodeId: string;
    stealthTriggerAmbush?: boolean;
  }): string {
    const { participant, hero, userMessage, combatState, currentNodeId, stealthTriggerAmbush, cartridge } =
      params;
    const lower = userMessage.toLowerCase();
    const who = hero ? `${hero.name} (${participant.displayName})` : participant.displayName;
    const node = cartridge.explorationGraph.nodes.find((n) => n.id === currentNodeId);

    if (stealthTriggerAmbush || lower.includes('fail stealth') || lower.includes('stealth fail')) {
      return `${who}, boot leather crunches on broken glass beside the cover! Lookouts raise the alarm — ENEMY AMBUSH ROUND 1 triggers immediately before the squad can move.`;
    }

    if (lower.includes('refuse') || lower.includes('walk away') || lower.includes('ignore the quest') || lower.includes('leave the city')) {
      return `${who}, you turn your back on the immediate call — Core6 adapts dynamically without railroading: nearby factions advance their clocks while alternative street leads remain open on your Exploration Map whenever you choose to engage.`;
    }

    if (lower.includes('revisit') || lower.includes('go back') || lower.includes('cleared room') || lower.includes('already searched')) {
      return `${who}, retracing cleared ground confirms the area stays quiet and secured — your Heroes keep their earned Influence, Scars, and healed Combat Reset baseline.`;
    }

    if (lower.includes('fire') || lower.includes('building') || lower.includes('mother') || lower.includes('dog') || lower.includes('drainpipe')) {
      return `${who}, smoke pours down the third-floor stairwell while residents bang on the glass. Remember: which Hero's mother lives inside is yours at the table to decide. Pick your approach — Physical DC 2 (5+ under smoke stress) to scale the drainpipe or kick a door, or Social DC 2 to steady the elder holding the trapped white labrador.`;
    }

    if (lower.includes('rule') || lower.includes('cover') || lower.includes('flank') || lower.includes('roll') || lower.includes('shot')) {
      return `${who}, Core6 uses Base CT 4+ on d6s: Half Cover adds +1 CT, High Cover adds +2 CT, Medium/Long range adds +1/+2 CT, and two allies on opposite sides grant +1d6 Flanking (capped at +3 situational dice). Two natural 6s score a Critical Hit!`;
    }

    if (combatState) {
      const aliveEnemies = combatState.units.filter((u) => u.kind === 'ENEMY' && u.hp > 0);
      if (aliveEnemies.length === 0) {
        return `${who}, the blockade falls silent as the last Iron Oath operative hits the wet bitumen (non-lethal incapacitation). Pop the rear van doors — pediatric insulin and oxygen crates sit intact. Each Hero claims +1 Public Influence, +1 Underworld Influence, a Trauma Kit, and the "Broke Breaker" Scar.`;
      }
      const enemyNames = aliveEnemies.map((e) => `${e.name} (${e.hp}/${e.maxHp} HP)`).join(', ');
      return `${who}, rain hisses across the headlights around the stranded van. Active threats: ${enemyNames}. Select your Hero, tap an enemy on the 3D grid for live Roll/DC numbers, roll physical d6s at the table, and report your successes.`;
    }

    return `${who}, you're at ${node?.label ?? 'Lumenos City'}: ${node?.readAloud ?? 'The streets crackle after Aimee’s broadcast.'} Tell the table what your Hero tries next — no d20s or GM prep needed.`;
  }
}
