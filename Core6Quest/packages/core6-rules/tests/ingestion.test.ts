import { describe, expect, it } from 'vitest';
import {
  PHANDELVER_5E_RAW_TEXT,
  PHANDELVER_CORE6_CARTRIDGE,
  detect5eLeakage,
  extractCartridgeFromText,
  generateSessionPackPdf,
  sanitize5eText,
  stripGmSecrets,
} from '../src/index.js';

describe('Zero-prep 5E -> Core6 conversion & Session Pack PDF', () => {
  it('detects & strips all 5E terms cleanly (AC, d20, Spell Slots, Saving Throws, CR)', () => {
    const dirty = 'Goblin Armor Class 15 rolls 1d20+4 and forces a DC 12 Dexterity saving throw while burning spell slots (CR 1).';
    expect(detect5eLeakage(dirty).length).toBeGreaterThanOrEqual(4);

    const clean = sanitize5eText(dirty);
    expect(detect5eLeakage(clean)).toEqual([]);
  });

  it('extracts Lost Mine of Phandelver into 5e_vault Core6 cartridge with combat-only 3D arenas and secret firewall', () => {
    const cart = extractCartridgeFromText({
      rawText: PHANDELVER_5E_RAW_TEXT,
      fileName: 'Lost Mine of Phandelver.pdf',
    });

    expect(cart.sourceSystem).toBe('5E_CONVERTED');
    expect(cart.themePreset).toBe('5e_vault');
    // Exploration graph covers non-combat AND combat nodes
    expect(cart.explorationGraph.nodes.length).toBeGreaterThanOrEqual(4);
    // 3D arenas generated ONLY for combat zones (strictly fewer than total nodes)
    expect(cart.encounters.length).toBeGreaterThanOrEqual(1);
    expect(cart.encounters.length).toBeLessThan(cart.explorationGraph.nodes.length);

    // Public projection has zero GM secrets and zero 5E terms
    const pub = stripGmSecrets(cart);
    const pubJson = JSON.stringify(pub);
    expect(pubJson).not.toContain('GM SECRET');
    expect(pubJson).not.toContain('Jade Frog');
    expect(detect5eLeakage(pubJson)).toEqual([]);

    // Converted goblin archers have cover-seeking + lowest-HP AI flags
    const ambush = cart.encounters[0];
    const archers = ambush.enemySpawns.filter((e) => e.aiProfile?.archetype === 'RANGED_SNIPER');
    expect(archers.length).toBeGreaterThanOrEqual(1);
    expect(archers[0].aiProfile?.prefersCover).toBe(true);
    expect(archers[0].aiProfile?.focusLowestHp).toBe(true);
  });

  it('generates valid multi-page House-Style Session Pack PDF bytes', async () => {
    const pub = stripGmSecrets(PHANDELVER_CORE6_CARTRIDGE);
    const pdfBytes = await generateSessionPackPdf(pub);
    expect(pdfBytes.byteLength).toBeGreaterThan(2000);
    // Starts with PDF header %PDF-
    const header = String.fromCharCode(...pdfBytes.slice(0, 5));
    expect(header).toBe('%PDF-');
  });
});
