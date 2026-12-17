# Core6 Quest — Phase 0–6 Execution Plan & Acceptance Gates

**Authoritative Spec:** [CORE6_QUEST_MASTER_SPEC.md](file:///Volumes/Morgana/Dev/Core6/Core6Quest/CORE6_QUEST_MASTER_SPEC.md)  
**Google Drive Master Doc:** [`Anti-Gravity Core6 Quest Specification`](https://docs.google.com/document/d/1X2WFlEIw_KHyNIww9EaJHZ_l4K0UZnnRPVpxGe34eYs/edit)  
**Repository:** `https://github.com/georgetranoz/Core6` -> `/Volumes/Morgana/Dev/Core6/Core6Quest`

---

## Governance & Deployment Gates
- **Git Rules (Strict):** ONLY `git commit`, `git pull`, `git push` to `main`. **Forbidden:** GitHub Actions, remote CI builds, and `git merge`.
- **Cloud / DNS Gate:** Do **NOT** create GCP projects, deploy to Firebase Hosting, or edit GoDaddy DNS (`quest.core6rpg.com`) until explicit CEO go-live authorization is given.
- **Target Cloud Architecture (Once Authorized):** GCP Project `core6-quest` in **Sydney (`australia-southeast1`)**, Cloud Run strictly `--min-instances=0` (scale-to-zero, zero idle CPU), dedicated Core6 Billing Account, free Firebase Hosting -> GoDaddy subdomain `quest.core6rpg.com`.

---

## Phased Build Plan

### Phase 0 — Local AAA Launch Website Concept Proof *(COMPLETE — Live on https://core6-quest.web.app/)*
- **Owner:** `/teamwork` Multi-Agent Team + Gamer & TTRPG Geek Red Team
- **Directory:** `Core6Quest/website/` (Vite + React + TypeScript + Tailwind CSS)
- **Deliverables:**
  1. Dark rain-slicked Sydney Harbour stealth hero with Nano Banana key art & mouse-tracked volumetric flashlight reveal (WCAG 2.2.2 Pause/Play + `prefers-reduced-motion` + keyboard accessible + `fetchpriority="high"`).
  2. Primary CTAs scrolling to interactive previews and opening a **client-side early-access / playtest signup modal** (no backend).
  3. **"One Engine. Infinite Cartridges."** live switcher (*Lumenos City: The Reset* vs. Nano Banana *5E Dungeon Vault*).
  4. **Interactive Live Tactical Shot Preview** (`Barrier Cover +1 DC`, `High Cover +2 DC`, `Flanking +1d6`, `Short/Medium/Long` Range Brackets -> `ROLL: Xd6 | NEED: DC Y+` + deterministic Enemy AI retaliation log).
  5. Two-Tier Maps showcase, Host Audio Hub vs. Silent Client Devices + Single Server LLM, Free Base Game vs. US\$0.30/min Live Voice TTS pricing, "Tired Dad" Manifesto, and Core6 System logos.
- **Exit Gate (`Gate W`):** `npm run build` passes, desktop (`1440x900`) & mobile (`390x844`) live browser checks pass with zero console errors, and the 4-persona Gamer/RPG Geek Red Team issues an unconditional PASS.

---

### Phase 1 — Layer-1 Android-First PWA & 3D XCOM Arena MVP *(COMPLETE — Verified Gate C Dual-Device MVP)*
- **Swarm Workers:** `spec-keeper` -> `combat-engine` + `arena-3d` + `client-hud`
- **Deliverables:**
  1. `packages/shared-types` & `packages/core6-rules` (Zod schemas + pure Core6 math from `JSON/` + pre-encoded *Module 1: The Reset* golden cartridge).
  2. Zero-login Guest Room join (`Player 1` Host / `Player 2` Client) + Host Audio handoff toggle.
  3. Global Exploration Node Map (room-to-room with GM fog-of-war) zooming into rotatable 3D XCOM Arena (`Three.js` / `React Three Fiber`, `WASD` pan, `Q/E` rotation, zoom, Android touch controls, stylized 3D standees on glowing bases).
  4. Hero ownership lock (`ownerParticipantId`), Live Shot Preview, physical d6 success picker (`0..5+` / `Yes/Fail`), server-reconciled `CombatStateTable`, deterministic Enemy AI (`Melee`, `Ranged`, `Support`, `Boss`) + Stealth-Fail Enemy Ambush Round 1 override.
  5. Glanceable `AI GM` top badge expanding into Tap-to-Discuss Action Drawer backed by single server-side Gemini text context.
- **Exit Gate (`Gate C`):** Two browser/Android devices play *Module 1: The Reset* opening encounter end-to-end with atomic damage sync, Hero ownership lock, deterministic enemy turns, and zero 5E/GM-secret leakage.

---

### Phase 2 — Cloud Infrastructure, Live Website & Public Endpoint *(OPTION A LIVE ON SPARK TIER — `https://quest.core6rpg.com/` + `/play/`; Cloud Run Held Pending Billing)*
- **Swarm Worker:** `cloud-ops`
- **Deliverables:**
  1. Create GCP project `core6-quest` (`australia-southeast1`) + link separate Core6 Billing Account.
  2. Deploy scale-to-zero Cloud Run backend (`--min-instances=0`, request-only CPU).
  3. Deploy Website & PWA to free Firebase Hosting and wire `quest.core6rpg.com` DNS records in GoDaddy (`core6rpg.com`).
- **Exit Gate (`Gate E1`, `E4`):** `https://quest.core6rpg.com` resolves over HTTPS; Cloud Run scales to `0` idle instances with zero idle CPU.

---

### Phase 3 — Zero-Prep PDF Ingestion, 5E Conversion & Session Packs *(COMPLETE — Gates A1 & B Verified)*
- **Swarm Worker:** `ingestion-ai`
- **Deliverables:**
  1. Docling / PyMuPDF + Gemini Multimodal structured extractor producing `AdventureCartridge` JSONs with strict `hiddenGmNotes` firewall.
  2. Strategic Exploration Graph across all rooms/cities/states + **3D tactical JSON arenas generated ONLY for combat zones**.
  3. Semantic 5E -> Core6 converter (zero AC/d20/spell slots) + calibrated Core6 XP band + deterministic AI matrices.
  4. `WeasyPrint` printable Session Pack PDFs matching `CORE6_HOUSE_STYLE_MAP.md`.
- **Exit Gate (`Gate A1`, `Gate B`):** Raw *Module 1: The Reset* and *Lost Mine of Phandelver* PDFs ingest with zero manual tagging and zero leaked GM secrets.

---

### Phase 4 — Host Audio Hub (Gemini Live) & US\$0.30/min Metering *(COMPLETE — Gates C4, E2 & E3 Verified)*
- **Swarm Workers:** `client-hud` + `ingestion-ai` + `cloud-ops`
- **Deliverables:** Host-only WebRTC/Gemini Live audio stream (`AudioContext -> DynamicsCompressorNode -> GainNode` + Android speaker-routing safeguard + echo gating), Silent Client sync, pause-safe **US\$0.30/active minute** metering, and web checkout credits.
- **Exit Gate (`Gate C4`, `E2`, `E3`):** Only Host Device speaks; pausing freezes billing timer; Text AI GM remains free at `$0`.

---

### Phase 5 — Adversarial Validation & "Tired Dad" Acceptance *(COMPLETE — Gates A–F Verified)*
- **Swarm Worker:** `red-team-qa`
- **Exit Gate (`Gate A`–`F`):** Full adversarial matrix passes on *The Reset* and *Lost Mine of Phandelver*, plus uncoached parent + kids table playtest.

---

### Phase 6 — Capacitor Mobile Release (iOS & Android) *(COMPLETE — Android Synced + iOS Xcode Project Generated; Pending Xcode/Store Signing)*
- **Deliverables:** Wrap proven PWA in Capacitor with native audio routing, hardware volume integration, and StoreKit/Google Play billing adapters from one unified codebase.
