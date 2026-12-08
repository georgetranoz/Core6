# Core6 house-style map

Production pass • 2 October 2026 • Formatting only

## Authoritative files

- House-style master: `Core6 Hero's Handbook v18.docx` (SHA-256 `082385447afc5a0bb9bd2fdefaf752c991da898a40dd89ca9040bf10ff53db0a`).
- Frozen manuscript: `Core6 Adventures - Final Polished.docx` (SHA-256 `9d9785bff161707ff4c675a511ac2bc6247f08267e28f26b4f669ce964a2ada4`). The latest supplied copy has the identical hash.
- Untouched manuscript archived as `07_ARCHIVE/Core6 Adventures - Final Polished - Pre Production Layout.docx`.

The map comes from the master's actual Word styles, paragraph/run properties, numbering definitions, section properties and rendered pages. Its XML inventory is retained with the production scripts. No new artwork or index is included.

## Page and reading system

| Element | Observed Handbook convention | Adventures application |
|---|---|---|
| Paper | Letter, 8.5 × 11 inches, portrait | Same |
| Normal margins | Top/bottom 851 twips (0.591 in); left 1134 (0.788 in); right 907 (0.630 in); gutter 1077 (0.748 in) | Same; effective text width 9122 twips (6.335 in) |
| Chapter reading | Two equal columns, 708-twip gap (0.492 in), with full-width chapter titles | Same; full-width tables and map use continuous section changes |
| Main prose | Theme minor font Calibri; `Normal`, 11 pt; justified; first-line indent 284 twips (0.197 in); ordinary single line spacing; no inherent paragraph spacing | Same |
| First paragraphs | Source frequently suppresses first-line indent locally after headings | Named `Core6 First Paragraph` style, derived from `Normal`; same type, zero first-line indent |
| Chapter openings | `Heading 1`, page break before, full-width large black serif title; prose follows in columns | Same; original Adventures chapter wording retained |
| Running heads | `Header` style; current `Heading 1` via STYLEREF; left on even pages, right on odd pages | Same field and alignment; empty cover and chapter-opening header |
| Page numbers | `Footer` / `Page Number` styles; native PAGE field; low left page-number position in the rendered master | Native PAGE field, same restrained left treatment; cover excluded |
| Decoration | Black headings, plain prose/examples, light table grid; source artwork is separate | Same visual language; no imported Handbook artwork |
| Legal clauses | Calibri 11 pt; ordinary bold clause leads; no separate large treatment for every numbered clause | Single-column legal pages; named `Core6 Legal Clause` preserves outline level 3 with the actual 11-pt bold lead typography |

The master has local exceptions for character sheets, artwork and pasted `Normal (Web)` text. Those exceptions do not define Adventures' ordinary reading style.

## Significant Word styles

“Inherit” below means the property's effective value follows `Normal` or the master theme; an absent OOXML spacing value means Word's ordinary zero/single default, not an invented value.

| Style | Purpose | Typeface / size / emphasis / colour | Spacing and indentation | Pagination / numbering / other treatment |
|---|---|---|---|---|
| `Normal` | Main body | Calibri 11 pt, regular, black; theme minor face | Single; 0 before/after; justified; first line 284 twips | Widow/orphan control; no border or shading |
| `Heading 1` | Chapter title | Palatino 36 pt, bold, black | 12 pt before/after; flush left; first line zero | Page break before; keep with next/keep lines; outline level 1 |
| `Heading 2` | Section title | Palatino 16 pt, bold, black | 12 pt before/after; flush left; first line zero | Keep with next/keep lines; outline level 2 |
| `Heading 3` | Existing subordinate sections | Calibri 12 pt, bold, black | 12 pt before; inherited after; flush left; first line zero | Outline level 3; keep with following text added as a pagination control |
| `Bullet 1` | Primary bullet | Inherited Calibri 11 pt; near-black `1B1C1D` | Left 284 twips, hanging 284 | Native bullet glyph; deeper level only where already present |
| `List Paragraph` | Ordered procedure | Calibri 11 pt inherited | Source procedure uses 426-twip text inset; numbering template uses 360-twip hanging space | Native decimal `1.` with restart for each existing procedure |
| `toc 1` | Chapter contents entry | Calibri 10 pt, bold, capitals, black | 6 pt before/after; left aligned | Native TOC level 1; page number right, hyphen leader and hyperlink |
| `toc 2` | Section contents entry | Calibri 10 pt, small capitals, black | Left 220 twips; ordinary single spacing | Native TOC level 2; page number right, hyphen leader and hyperlink; small-cap glyphs render at 8 pt, as expected from the 10-pt style |
| `Header` | Running chapter text | Calibri 11 pt inherited, black | First line zero; side-specific alignment | STYLEREF, suppressed on cover/chapter opening |
| `Footer` / `Page Number` | Page furniture | Calibri 11 pt inherited, black | First line zero, left aligned | PAGE field |
| `Caption` | Existing map caption | Calibri 9 pt, italic, `44546A` | 10 pt after | Kept with preceding map |
| `Style1` / `Discipline` | Source bold leads | Calibri; bold; near-black; first line zero | Plain paragraph, no decorative box | Used as the visual model for existing bold rules/leads, without importing Discipline content |

## Heading hierarchy and native numbering

The Handbook already uses chapter / subsection / subordinate-section hierarchy. Its section numbers are often typed into headings: e.g. `1.1.`, `1.9.1`. Its Heading 3 level is actually used, so this is not an invented deeper hierarchy.

Adventures retains every original heading word and its existing level. Chapters retain their existing `Chapter N — title` text. Native Word multilevel numbering supplies `N.section.` for Heading 2 and `N.section.subsection` for existing sectional Heading 3. Introduction, legal paragraphs, example leads and existing numbered template-field labels are not given additional section numbers. No new heading level is created.

The native list uses a non-displaying chapter counter at Heading 1 so chapter titles are not given duplicate visible numbers. The automatic contents field includes levels 1–2, matching the master. Heading 3 remains navigable in Word but is not repeated in the TOC.

## Tables, lists and examples

The Handbook's reference tables use black 0.75-pt cell rules, white cells, bold first rows, centred vertical alignment and cell padding of 6 pt top/bottom and 9 pt left/right. Adventures uses that treatment as a named `Core6 Reference Table` style. Header rows repeat; logical rows do not split. Column proportions follow the existing table's content widths, expanded or reduced to the available full-width area. Existing numeric cells and labels retain their content and suitable alignment. Table text follows the Handbook's table examples (10–11 pt Calibri); no smaller type is introduced to force a fit.

Procedures retain their text and use native decimal lists with distinct restarts. Bullets use the Handbook's `Bullet 1` style and native bullet numbering. Existing inline emphasis remains; examples are plain prose with bold lead/heading treatment, as in the master. No ordinary prose is converted into an ornamental box.

## Minimal style extensions

The master often applies cover and first-paragraph treatments directly. The following named styles make the same treatments maintainable:

- `Core6 Book Title`: Calibri 24 pt, centred, corresponding to the actual cover title paragraph (not the unrelated 28-pt `Title` style used for “Optional Rules”).
- `Core6 Book Subtitle` and `Core6 Front Matter`: Calibri, centred. The master has no dedicated equivalent subtitle; the smallest extension uses its body face and existing 16-pt section-size metric. Existing author/edition text retains the body-size convention.
- `Core6 First Paragraph`: `Normal` with zero first-line indent.
- `Core6 Table Text` and `Core6 Table Header`: Calibri 10 pt, single spaced, first line zero; header bold.
- `Core6 Reference Table`: named form of the master's existing cell-grid/padding treatment.
- `TOC Heading`: Palatino 36 pt, regular, corresponding to the master's full-width contents-page title.
- `Core6 Legal Clause`: based on `Heading 3` to retain the existing hierarchy; Calibri 11 pt bold, zero before/after, keep with following text. It reproduces the master's actual legal clause leads rather than introducing oversized legal subheadings.

These extend naming and reuse only. They do not add a new colour system, decoration or content type.

## Production controls and proof rendering

The contents retains the master's two-column field structure and hyphen leaders. A 30-pt right reserve lets long Adventures labels wrap before the page-number position. The 223 entries remain native TOC/PAGEREF fields with hyperlinks; their cached page numbers are generated from actual rendered headings.

First-page settings and native IF/PAGE/PAGEREF/STYLEREF fields suppress chapter-opening running heads despite continuous changes between full-width material and columns. This is a functional pagination extension, not new page decoration.

Word retains Calibri and Palatino. The PDF renderer uses their metric-compatible Carlito/P052 aliases, as in the rendered Handbook. Its nested-header-field limitation is handled by materialising only the PDF running-head display from actual chapter/page positions. Body characters and glyph positions are verified unchanged by that step. The Word fields remain live; this pass verifies Word structure and the rendered proof, without claiming a Microsoft Word GUI session.

The encounter-format table receives wider label columns so format names wrap by words. All table cells are unchanged. Empty legal spacer paragraphs receive compact spacing; no legal paragraph is deleted or edited.

## Content protection

Formatting changes may alter automatic numbers, contents entries, headers, footers and page fields. Body paragraphs, headings' original text, table cells, examples, rules, values and legal paragraphs must remain exactly equal and in their original order. The map and its caption remain. Legal text is never section-renumbered or copy-edited.
