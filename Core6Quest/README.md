# Core6 Quest

**Everyone plays. Core6 runs the adventure.**

Core6 Quest pairs an interactive server-side AI Game Master with a deterministic 3D XCOM-style tactical combat arena and physical d6 dice rolled at the family table.

## Authoritative Documentation
- **Master Specification, Acceptance Gates & Agent Swarm Playbook:** [CORE6_QUEST_MASTER_SPEC.md](file:///Volumes/Morgana/Dev/Core6/Core6Quest/CORE6_QUEST_MASTER_SPEC.md)
- **Phase 0–6 Execution Plan:** [BUILD_PLAN.md](file:///Volumes/Morgana/Dev/Core6/Core6Quest/BUILD_PLAN.md)
- **Google Drive Master Doc (Priority 1):** [`Anti-Gravity Core6 Quest Specification`](https://docs.google.com/document/d/1X2WFlEIw_KHyNIww9EaJHZ_l4K0UZnnRPVpxGe34eYs/edit)
- **Staged Brand & Concept Art Assets:** [assets/reference/](file:///Volumes/Morgana/Dev/Core6/Core6Quest/assets/reference/)

## Directory Structure
- `CORE6_QUEST_MASTER_SPEC.md` — Complete v2.0 build requirements, Drive/local asset map, acceptance gates (W, A–F), and cold-start Swarm Playbook.
- `BUILD_PLAN.md` — Step-by-step Phase 0–6 roadmap, worker dependencies, exit gates, and governance rules.
- `assets/reference/` — Official Core6 Quest logos, Lumenos City tactical reference scenes, and approved 3D isometric board concept.
- `docs-and-kit/` — Golden Test Module (`Module 1 - The Reset.pdf`), Core6 canon docs (`Core6 Hero's Handbook v18.docx`, `Core6 GM Guide.pdf`, `Core6 Adventures - Latest`), official Hero Sheet, GM Encounter Cheat, Quick Start Guide, Adventurer's Log, and Level 0 / standard Pre-Gen Hero PDFs.
- `website/` — Local AAA launch website concept proof (dark Sydney stealth flashlight hero, cartridge switcher, live tactical shot preview).

## Governance Rules
- **Git:** `git commit`, `git pull`, `git push` only. **No GitHub Actions, no `git merge`, no remote CI builds.**
- **Cloud / Production:** Local proof first; GCP project (`core6-quest`, Sydney, scale-to-zero), Firebase Hosting, and GoDaddy DNS (`quest.core6rpg.com`) remain gated pending CEO deployment approval.
