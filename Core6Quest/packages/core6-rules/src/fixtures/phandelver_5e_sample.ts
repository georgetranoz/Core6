import { PDFDocument, StandardFonts } from 'pdf-lib';
import { extractCartridgeFromText } from '../ingestion/cartridgeExtractor.js';

export const PHANDELVER_5E_RAW_TEXT = `
# PART 1: GOBLIN ARROWS
You have been hired by dwarf patron Gundren Rockseeker to escort a wagonload of mining supplies south along the High Road toward Phandalin. Two dead horses lie splayed ahead across the muddy trail, riddled with black-feathered arrows.

# GOBLIN AMBUSH COMBAT
Four goblins lurk in the hillside thickets overlooking the road (Goblin Armor Class 15, Hit Points 7 (2d6), Scimitar 1d20+4 melee or Shortbow 1d20+4 ranged). Make a DC 12 Wisdom Perception saving throw or suffer surprise! Two goblin archers hold high brush cover while two melee goblins rush the wagon.
GM SECRET: Cragmaw goblins dragged Gundren Rockseeker and Sildar Hallwinter five miles northwest along the hidden goblin trail to Cragmaw Hideout.

# CRAGMAW TRAIL SNARES
A winding footpath snakes beneath overhanging briars toward a cold mountain stream emerging from a dark limestone cave mouth. Keep watch for pit traps hidden under mossy leaves.
GM SECRET: Trap snare requires DC 10 check; triggering it alerts the Cragmaw cave mouth blind.

# AREA 3: KENNEL & FLOOD CHAMBER
Three chained wolves bark violently beside a steep slick chimney rising into Klarg's cavern. Meanwhile sentry goblins perch along a wooden bridge ready to release twin floodwaters.
GM SECRET: If the alarm horn sounds, Yeemik bargains with Sildar's life while Klarg hides his stolen Jade Frog inside a coal crate.

# KLARG'S CAVE BOSS ENCOUNTER
Firelight flickers across heaped crates stamped with the Lionshield Coster emblem. Klarg the Bugbear (CR 1, AC 16, Morningstar 1d20+4) stands beside his wolf Ripper and two goblin guards. A wizard ally will be low on Spell Slots after this fight!
`;

export const PHANDELVER_CORE6_CARTRIDGE = (() => {
  const c = extractCartridgeFromText({
    rawText: PHANDELVER_5E_RAW_TEXT,
    fileName: 'Lost Mine of Phandelver.pdf',
    titleOverride: 'Lost Mine of Phandelver (Core6 Conversion)',
  });
  return {
    ...c,
    id: 'lost_mine_of_phandelver_core6',
  };
})();

export async function generateSample5ePdfBytes(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const lines = PHANDELVER_5E_RAW_TEXT.trim().split('\n');
  let page = doc.addPage([612, 792]);
  let y = 740;
  for (const l of lines) {
    if (y < 60) {
      page = doc.addPage([612, 792]);
      y = 740;
    }
    page.drawText(l.slice(0, 88), { x: 48, y, size: 10.5, font });
    y -= 16;
  }
  return doc.save();
}
