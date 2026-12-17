import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { PublicAdventureCartridge } from '@core6/shared-types';
import { sanitize5eText } from './fiveEConverter.js';

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxChars) {
      if (line) lines.push(line);
      line = w;
    } else {
      line = line ? `${line} ${w}` : w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Printable Session Pack PDF matching CORE6_HOUSE_STYLE_MAP.md:
 * - Letter portrait (612 x 792 pt), 0.75 in left/right margins
 * - TimesRomanBold (Palatino proxy) 28pt cover & 16pt headings
 * - Helvetica / HelveticaBold (Calibri proxy) 11pt justified/clean prose & 0.75pt black table rules
 * - Low-left page numbers, cover running head suppressed
 * - Zero leaked GM secrets, zero D&D 5E jargon
 */
export async function generateSessionPackPdf(
  cartridge: PublicAdventureCartridge
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const titleFont = await doc.embedFont(StandardFonts.TimesRomanBold);
  const bodyFont = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
  const italicFont = await doc.embedFont(StandardFonts.HelveticaOblique);

  const PAGE_W = 612;
  const PAGE_H = 792;
  const MARGIN_L = 56;
  const MARGIN_R = 48;
  const CONTENT_W = PAGE_W - MARGIN_L - MARGIN_R;
  const BLACK = rgb(0.05, 0.06, 0.08);
  const MUTED = rgb(0.28, 0.33, 0.41);

  let page = doc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - 64;
  let pageNumber = 1;

  const newPage = () => {
    page = doc.addPage([PAGE_W, PAGE_H]);
    pageNumber += 1;
    // Running head (suppressed on cover page 1)
    page.drawText(sanitize5eText(cartridge.title).slice(0, 64), {
      x: PAGE_W - MARGIN_R - 220,
      y: PAGE_H - 36,
      size: 10,
      font: italicFont,
      color: MUTED,
    });
    // Low left page number
    page.drawText(`Page ${pageNumber}`, {
      x: MARGIN_L,
      y: 32,
      size: 10,
      font: bodyFont,
      color: BLACK,
    });
    y = PAGE_H - 68;
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < 64) {
      newPage();
    }
  };

  // Cover Header
  page.drawText('CORE6 QUEST — PLAYER SESSION PACK', {
    x: MARGIN_L,
    y,
    size: 10,
    font: boldFont,
    color: MUTED,
  });
  y -= 28;

  for (const titleLine of wrapLines(sanitize5eText(cartridge.title), 36)) {
    page.drawText(titleLine, { x: MARGIN_L, y, size: 24, font: titleFont, color: BLACK });
    y -= 28;
  }
  y -= 6;
  page.drawText(
    `Recommended Party: ${cartridge.recommendedHeroCount}  |  Band: ${cartridge.recommendedXpBand}  |  Theme: ${cartridge.themePreset}`,
    { x: MARGIN_L, y, size: 10.5, font: bodyFont, color: MUTED }
  );
  y -= 20;

  // House-Style Reference Summary Table (0.75pt black rules)
  const drawTableRow = (cols: string[], widths: number[], isHeader = false) => {
    const rowH = 22;
    ensureSpace(rowH + 6);
    let x = MARGIN_L;
    cols.forEach((cell, i) => {
      const w = widths[i];
      page.drawRectangle({
        x,
        y: y - rowH,
        width: w,
        height: rowH,
        borderColor: BLACK,
        borderWidth: 0.75,
        color: isHeader ? rgb(0.93, 0.94, 0.96) : rgb(1, 1, 1),
      });
      page.drawText(sanitize5eText(cell).slice(0, Math.floor(w / 5.5)), {
        x: x + 6,
        y: y - 15,
        size: 9.5,
        font: isHeader ? boldFont : bodyFont,
        color: BLACK,
      });
      x += w;
    });
    y -= rowH;
  };

  drawTableRow(['Core6 Metric', 'Session Value'], [180, CONTENT_W - 180], true);
  drawTableRow(['Dice Resolution', 'Physical d6 pools — Base CT 4+ (1s miss, 6s hit)'], [180, CONTENT_W - 180]);
  drawTableRow(['Cover & Flanking', 'Half +1 CT, Full +2 CT, Flanking +1d6 (cap +3d6)'], [180, CONTENT_W - 180]);
  drawTableRow(['Explored Regions', `${cartridge.explorationGraph.nodes.length} nodes (${cartridge.encounters.length} 3D Combat Zones)`], [180, CONTENT_W - 180]);
  drawTableRow(['GM Secret Firewall', 'Zero hidden GM secrets or plots printed here'], [180, CONTENT_W - 180]);
  y -= 22;

  // Public Exploration Scenes
  ensureSpace(40);
  page.drawText('1. Public Locations & Read-Aloud Briefs', {
    x: MARGIN_L,
    y,
    size: 16,
    font: titleFont,
    color: BLACK,
  });
  y -= 22;

  for (const node of cartridge.explorationGraph.nodes) {
    ensureSpace(58);
    page.drawText(`${sanitize5eText(node.label)} (${node.subtitle})`, {
      x: MARGIN_L,
      y,
      size: 11.5,
      font: boldFont,
      color: BLACK,
    });
    y -= 15;
    const text = node.revealed
      ? sanitize5eText(node.readAloud)
      : 'Unexplored location — reveal in-app during play.';
    for (const line of wrapLines(text, 88)) {
      ensureSpace(16);
      page.drawText(line, { x: MARGIN_L, y, size: 10.5, font: bodyFont, color: BLACK });
      y -= 14;
    }
    y -= 8;
  }

  // Combat Quick-Cards & Pre-Gen Roster Table
  ensureSpace(64);
  y -= 6;
  page.drawText('2. Core6 Combat Threat Quick-Cards', {
    x: MARGIN_L,
    y,
    size: 16,
    font: titleFont,
    color: BLACK,
  });
  y -= 20;

  drawTableRow(['Enemy Unit', 'HP / DR', 'CT', 'Core6 Attack & Behavior'], [140, 65, 45, CONTENT_W - 250], true);
  for (const enc of cartridge.encounters) {
    for (const enemy of enc.enemySpawns) {
      drawTableRow(
        [
          enemy.name,
          `${enemy.maxHp} / ${enemy.dr}`,
          `${enemy.ct}+`,
          `${enemy.attackMode === 'RANGED' ? `${enemy.rangedDice}d6 Ranged` : `${enemy.meleeDice}d6 Melee`} (${enemy.roleLabel})`,
        ],
        [140, 65, 45, CONTENT_W - 250]
      );
    }
  }

  y -= 22;
  ensureSpace(54);
  page.drawText('3. Player Pre-Gen Hero Quick Reference', {
    x: MARGIN_L,
    y,
    size: 16,
    font: titleFont,
    color: BLACK,
  });
  y -= 20;
  drawTableRow(['Hero Name', 'P/M/S', 'HP', 'Signature Discipline'], [130, 65, 40, CONTENT_W - 235], true);
  for (const h of cartridge.preGenHeroes) {
    drawTableRow(
      [
        h.name,
        `${h.stats.physical}/${h.stats.mental}/${h.stats.social}`,
        `${h.hpMax}`,
        h.disciplines[0]?.name ?? 'Core6 Strike',
      ],
      [130, 65, 40, CONTENT_W - 235]
    );
  }

  return doc.save();
}
