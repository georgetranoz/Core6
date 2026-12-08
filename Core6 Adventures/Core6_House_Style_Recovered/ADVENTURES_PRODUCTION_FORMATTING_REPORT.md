# Core6 Adventures — Production formatting report

2 October 2026 • Presentation only • Content freeze preserved

## Sources and safety

Used `06_FINAL/Core6 Adventures - Final Polished.docx` and `01_SOURCE_INDEX/originals/Core6 Hero's Handbook v18.docx`. The latest supplied Adventures file is byte-identical to the frozen workspace copy. Both source hashes are recorded in `CORE6_HOUSE_STYLE_MAP.md`. An untouched Adventures copy is archived at `07_ARCHIVE/Core6 Adventures - Final Polished - Pre Production Layout.docx`. Neither source was overwritten.

## House-style production

- Applied the actual Handbook's Letter geometry, two-column reading pages, Calibri body, Palatino headings, paragraph rhythm and restrained black table grid. Chapters begin with full-width titles; tables and the existing map use full-width space.
- Reused the Handbook's heading/body/list/caption/TOC/header/footer definitions. Minimal named extensions make its direct cover, first-paragraph, table and legal-lead treatments maintainable. The complete extraction and extensions are documented in the style map.
- Chapter titles retain their original text. Native Word multilevel numbering supplies section/subsection numbers only at existing levels. Example leads and legal clauses receive no extra section numbers.
- The automatic linked contents uses levels 1–2, matching the Handbook. All 223 entries, displayed pages and PDF link destinations pass. Long labels wrap before page numbers; the field remains updateable for later artwork pagination.
- All 291 original native list paragraphs are retained with their original list membership and order. Procedures retain proper sequential numbering and existing restarts.
- All 55 tables remain editable. Header rows repeat; logical rows are protected against splitting. Column widths, readable 10-pt table text and source-style cell padding are applied without changing data.
- Running chapter heads and PAGE footers are automatic in Word. Cover page numbering and chapter-opening heads are suppressed. The PDF renderer's nested-header-field limitation is handled only in PDF page furniture; native Word fields remain intact.

## Proof and integrity

| Check | Result |
|---|---|
| Word structure | Passed: named styles, heading hierarchy, native numbering, unique bookmarks, resolved links, field-based TOC, editable tables and section controls |
| PDF proof | 104 pages rendered at 144 dpi; all-page bounds/type/blank-page checks passed |
| Visual inspection | All pages reviewed in overview sheets; original-resolution checks of cover, all contents pages, chapter openings, dense prose, Mission Formats, Influence, Standing, facilities, generators, worked map/Mission, encounter tables, reference aids and legal pages passed |
| Production repairs | Wider encounter labels, clear TOC page-number separation, actual HH legal-clause typography, and normalised Word property order. Seven pages reflowed after the structure correction and were reproved; all text remained identical |
| Frozen content | Exact body paragraph/table sequence and text match; no missing, duplicated or reordered content |
| Tables | All 1,083 cells and their values match exactly |
| Mission Formats | F01–F22 retained in their original order |
| Graphics | Existing map binary unchanged; scaled proportionally and kept with its caption |
| Legal integrity | All 104 legal paragraphs, spelling, punctuation and order match exactly; SHA-256 `f7ab57af3dbee93cff61cc869155ae2bed99fdcba6160c4b64a6403a9f27259e` |
| Scope | No prose edit, rules change, numerical change, index or new artwork |

The small capitals in the Handbook's 10-pt TOC style render some glyphs at 8 pt; body and table text remain at least 10 pt. No unintended small type or clipped text was detected.

Technical evidence is stored under `04_INTEGRATION/HOUSE_STYLE_20261002/`; visual proof records are under `05_AUDITS/HOUSE_STYLE_PROOF/`. Word validation here means structural checks and rendered proof, not a Microsoft Word desktop test. No human playtest claim is made.

## Deliverables and status

- `06_FINAL/Core6 Adventures - House Style Edition.docx`
- `06_FINAL/Core6 Adventures - House Style Edition.pdf`
- `05_AUDITS/CORE6_HOUSE_STYLE_MAP.md`
- `05_AUDITS/ADVENTURES_PRODUCTION_FORMATTING_REPORT.md`

No unresolved production defect was found. Existing design/source/legal observations from earlier stages were not reopened. **EDITORIAL FREEZE — READY FOR HUMAN PLAYTEST** remains in force. Artwork and indexing remain later production stages.
