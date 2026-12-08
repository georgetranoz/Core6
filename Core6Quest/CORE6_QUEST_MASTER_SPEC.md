# Core6 Quest — Master Build Specification, Acceptance Gates & Agent Swarm Playbook (v2.0)

**Product Name:** Core6 Quest  
**Tagline:** *Everyone plays. Core6 runs the adventure.*  
**Owner:** George Tran (Mango Dog Pty Ltd)  
**Repository Root:** `/Volumes/Morgana/Dev/Core6` -> Build Target `/Volumes/Morgana/Dev/Core6/Core6Quest` (`https://github.com/georgetranoz/Core6`)  
**Website Target (Pending Cloud Release):** Free Firebase Hosting -> Custom Subdomain `quest.core6rpg.com` (`core6rpg.com` on GoDaddy)  
**MVP Target Runtime:** Android-first Responsive PWA (also playable on macOS/desktop browsers) -> Capacitor iOS & Android Native Wrapper  
**Status:** Authoritative Master Specification v2.0 (Supersedes v1.0 & Legacy AI Studio Build Prompt)

---

## 1. North Star, Core Thesis & Strict Precedence Rules

* **North Star:** *"A busy parent can sit down with their kids and play a real tabletop RPG tonight — without anyone having to be the GM."*
* **Operational Corollary:** *"Dad should prepare the table, not prepare the game."*
* **Core Product Rule:** **Adventure provides the content. Core6 provides the rules.**
* **Key Inversion:** Do not make Core6 conform to imported rules systems (e.g., D&D 5E). Make imported adventures conform to Core6.
* **Console vs. Cartridge Model:**
  * **Game Engine ("The PS5"):** Provides Core6 mechanics, 3D tactical combat, deterministic Enemy AI, multiplayer shared state sync, physical d6 resolution, and the server-side AI GM runtime.
  * **Adventure Module ("The Cartridge"):** Plugs into the engine and supplies the story graph, NPCs, keyed rooms, exploration map, encounter zones, and **genre-specific art/visual theme** (e.g., rain-slicked Sydney cyberpunk noir for *Lumenos City: The Reset* vs. torchlit subterranean vaults for *Lost Mine of Phandelver* or other 5E fantasy modules).

### 1.1 Superseding CEO Directives (Absolute Priority Over Legacy Docs)

Whenever any conflict exists between this v2.0 Master Spec and earlier documents (`Anti-Gravity Core6 Quest Specification v1`, `Core6 Quest - Google AI Studio MVP Build Prompt`, or `START HERE`), the **12 CEO Decisions** below take **absolute priority**:

| # | Superseded Area | Legacy Baseline | Authoritative v2.0 Decision |
| --- | --- | --- | --- |
| **1** | **Tactical Visual Combat Arena** | Legacy Section 11 excluded tactical map grids and 3D maps | **3D Isometric XCOM-Style Arena IS IN SCOPE.** Built on **Three.js / React Three Fiber** (`WASD` pan forward/back/strafe, `Q`/`E` standard gameplay rotation left/right, zoom, touch pan/pinch/rotate) using stylized **3D tabletop miniature standees on glowing faction bases** for mobile efficiency and cartridge scalability. |
| **2** | **Two-Tier Map Architecture** | Unspecified spatial UI | **Global/Exploration Map + Combat-Only 3D Arenas.** A lightweight strategic Exploration Map tracks party movement room-to-room, city-to-city, or state-to-state with GM fog-of-war; full 3D tactical JSON arenas are generated **only for tactical combat zones** and zoomed into upon combat trigger. |
| **3** | **Deterministic Enemy AI** | Legacy AI Studio prompt handed enemy combat math manually to players | **Server-Side Deterministic Enemy AI.** Computer automates all enemy movement, cover-seeking, target priority, attack resolution, persistent wounds, and statuses using hardcoded Gloomhaven/XCOM behavior trees, writing damage directly onto Hero sheets. |
| **4** | **Combat Initiative & Ambush Override** | Alternating without formal ambush exception | **Core6 Alternating Turns + Ambush Round Override.** Standard combat alternates **Heroes First (`Hero -> Enemy -> Hero -> Enemy`)**. Ambush/Surprise rounds override this for Round 1: Hero ambush grants **all Heroes** Round 1 first; Enemy ambush (e.g., failed Stealth alert) revokes Hero initiative and grants **all Enemies** an uninterrupted Round 1 ambush. |
| **5** | **Live Shot Preview & Physical d6 Honor System** | Bare success input without live tactical calculation | **Select Hero -> Select Action -> Select Target -> Live Callout -> Physical d6 Roll -> Report.** Engine inspects cover (`+1` half / `+2` full), range brackets (`1–4` / `5–8 +1 CT` / `9–12 +2 CT`), flanking (`+1d6`), and Hero stats/Disciplines to show exact **`ROLL: Xd6 | NEED: DC Y+`** (or `Yes/Fail` check prompt). Players roll physical d6s at the table and report successes via quick-tap, text, or voice. |
| **6** | **Host Audio Hub vs. Silent Client Devices** | Every device played/captured audio independently | **Single Audio Hub (`Host Device`) + Silent Client Devices.** Only the designated Host Device outputs AI GM TTS audio (and captures table mic), preventing multi-phone echo and double billing. All other players run silent Client Devices with full live 3D board sync, personal Hero ownership lock (`hero.ownerUserId === uid`), and shared text transcript. Resilient host handoff if the Host disconnects. |
| **7** | **Single Server-Side Shared LLM Context** | Unspecified multi-device prompt attribution | **Centralized Server LLM Context + Tap-to-Discuss AI GM Drawer.** The LLM context and `CombatStateTable` persist strictly on the server. Concurrent inputs from Player 1 Phone 1 and Player 2 Phone 2 are tagged by player/Hero, mechanically reconciled first, and answered individually inside one unified session. Every UI carries a glanceable **AI GM** badge that expands into a Tap-to-Discuss action/chat drawer. |
| **8** | **MVP Platform & Zero-Login Playtest** | Desktop-first + mandatory Firebase Auth + SMS gate upfront | **Android-First PWA MVP (playable on Mac too) + Guest Playtest Mode.** Initial MVP playtest bypasses mandatory user login using instant placeholder guest profiles (`Player 1`, `Player 2`) to test *Module 1: The Reset* quickly before layering Firebase Auth/SMS and Capacitor iOS/Android wrapping. |
| **9** | **Monetization Model** | US$25 / 3-hr session & US$100 5-pack | **Free Base Game + US\$0.30/min Live Voice TTS.** Core engine, LLM inference, module creation/ingestion, 3D tactical play, and Text AI GM mode are **free**; live Voice AI GM narration/TTS is metered strictly at **US\$0.30 per active minute** (pauses freeze the clock). |
| **10** | **GCP Architecture & Scale-to-Zero** | Always-on server or unspecified region | **Dedicated Project `core6-quest` in Sydney (`australia-southeast1`).** Strict **scale-to-zero Cloud Run (`min-instances=0`, request-based CPU)** so idle cost/CPU = 0; dedicated Billing Account tracking; **free Firebase Hosting** mapped via GoDaddy DNS to **`quest.core6rpg.com`**. |
| **11** | **Full Product Launch Scope (Website First)** | App-only MVP; marketing website out of scope | **AAA Launch Website Proof First.** Build a *Baldur's Gate 3 / XCOM 2*-caliber promotional website with Lumenos City art and a **dark Sydney stealth mouse-tracked flashlight hero reveal** locally for proof and red-team sign-off before cloud deployment or app build. |
| **12** | **Git & Deployment Governance** | Standard merge/CI allowed | **Strict Git Governance.** `git commit`, `git pull`, `git push` ONLY. **Strictly Forbidden:** GitHub Actions, CI/remote builds, `git merge`, and any production cloud/DNS deploy without explicit CEO permission. |

---

## 2. Authoritative Source Material Inventory (Cold-Start Agent Lookup)

Any agent or Swarm picking up Core6 Quest **MUST** resolve conflicts using Priority `1 -> 6` below and reference these exact Google Drive File IDs and local `Morgana` drive paths.

### 2.1 Google Drive Authoritative Files (Connected Account: `georgetranoz@gmail.com`)

| Priority | Document / Folder Title | Google Drive ID | Direct Drive Link | Role & Scope |
| --- | --- | --- | --- | --- |
| **1 (Highest)** | **Anti-Gravity Core6 Quest Specification** *(Master Doc)* | `1X2WFlEIw_KHyNIww9EaJHZ_l4K0UZnnRPVpxGe34eYs` | [Open Doc](https://docs.google.com/document/d/1X2WFlEIw_KHyNIww9EaJHZ_l4K0UZnnRPVpxGe34eYs/edit) | Authoritative v2.0 Master Spec, overrides, Acceptance Gates, & Swarm Playbook |
| **Folder** | `Core6 Quest ` *(Root Drive Folder)* | `1o-uUftdaaIQ8ZGrVbsg6fmybso4RnOOj` | [Open Folder](https://drive.google.com/drive/folders/1o-uUftdaaIQ8ZGrVbsg6fmybso4RnOOj) | Root product folder containing Master Spec & early prompts |
| **Bundle** | `Core6 Quest — AI Studio Source` *(Canonical Bundle)* | `1GrYOqaXDZVSTSwBkXSof5aBhmEWXom2T` | [Open Folder](https://drive.google.com/drive/folders/1GrYOqaXDZVSTSwBkXSof5aBhmEWXom2T) | Curated 4-tier canon, build specs, golden tests & reference bundle |
| **Guide** | `00 START HERE / START HERE — Core6 Quest AI Studio Source Guide` | `1v9vJicFIBVuenuKhjddBDhQO3PDc6AHm1QtI7_KQj6k` *(Folder `1YEoCHSopUTK1OmL7B3U8cTCcJb8f1IG5`)* | [Open Doc](https://docs.google.com/document/d/1v9vJicFIBVuenuKhjddBDhQO3PDc6AHm1QtI7_KQj6k/edit) | Orientation guide & bundle priority hierarchy |
| **2** | `02 Product & Build Specs / Core6 Quest - Google AI Studio MVP Build Prompt` | `120seoo1KoiA4ccpgHELisqLDoCBpOyZC_jOgG4E7Pds` *(Folder `1Qdln5DNYu1oetCVBVG1Nu-u9LFlcdTG6`)* | [Open Doc](https://docs.google.com/document/d/120seoo1KoiA4ccpgHELisqLDoCBpOyZC_jOgG4E7Pds/edit) | Baseline PWA/Capacitor boundaries, ingestion levels, UX flows, & entities |
| **3** | `01 Core6 Canon / Core6 Hero's Handbook v18.docx` | `1fz_RFqrXcbTcaXWJKBBt99AF0pAemljZ` *(Folder `1YMZw0ZCwiyqM5JhQITnrcTe3XzHSVZnn`)* | [Open Doc](https://docs.google.com/document/d/1fz_RFqrXcbTcaXWJKBBt99AF0pAemljZ/edit) | Canonical Hero rules: Physical/Mental/Social, `[3,2,2]` array, Disciplines, XP |
| **4** | `GM Guide 9 Core6.docx` & `01 Core6 Canon / Core6 GM Guide.pdf` | `1yeBVrz0ZNn24FjjeSnoa5_Ds-Si6XPzM` (`.docx`) / `18RDKVZU3yrr40G4Dvq93Zg7yoM-2YLjF` (`.pdf`) | [Open DOCX](https://docs.google.com/document/d/1yeBVrz0ZNn24FjjeSnoa5_Ds-Si6XPzM/edit) / [Open PDF](https://drive.google.com/file/d/18RDKVZU3yrr40G4Dvq93Zg7yoM-2YLjF/view) | Encounter scaling, enemy abilities, Next Thread, Keywords, Fallout systems |
| **5** | `Core6_Adventures_House_Style_Edition.pdf` & `01 Core6 Canon / Core6 Adventures - Latest.pdf` | `1GzX0fLcLc9cNO63LCzk9yqgnShKIY4Jb` (House Style) / `1WpnrlU_WFPQpOgYsKKw8lQTgg4zbhOLL` (Latest PDF) | [Open House PDF](https://drive.google.com/file/d/1GzX0fLcLc9cNO63LCzk9yqgnShKIY4Jb/view) / [Open Latest PDF](https://drive.google.com/file/d/1WpnrlU_WFPQpOgYsKKw8lQTgg4zbhOLL/view) | GM-less/co-op framework, Chapter 6 deterministic enemy AI, Campaign Memory |
| **6** | `CORE6_HOUSE_STYLE_MAP.md` | `17fTu9rPtYobVJfuYaSW-GROvF363HVJn` | [Open File](https://docs.google.com/document/d/17fTu9rPtYobVJfuYaSW-GROvF363HVJn/edit) | Palatino/Calibri typography, table geometry & rules for Session Pack PDFs |
| **Golden 1** | `03 Golden Test Modules / Module 1 - The Reset.pdf` | `1Z_6vwcDvnOKMThqXfhgjNq2tLuvdYnLj` *(Folder `1Fz2rGZuGslcEWPuTRxC9RGSfTIR7lX-E`)* | [Open PDF](https://drive.google.com/file/d/1Z_6vwcDvnOKMThqXfhgjNq2tLuvdYnLj/view) | Primary Native Core6 Acceptance Test (*Lumenos City: The Reset — Module 01*) |
| **Ref 1** | `04 Reference Assets / Official Core6 Hero Sheet.pdf` | `1FcDkqX-Z1Et_U_ngyz_rih_zSAAka-Pf` *(Folder `1vctjvvHeKr-cw85gdLrhg5hrg_9P_IrQ`)* | [Open PDF](https://drive.google.com/file/d/1FcDkqX-Z1Et_U_ngyz_rih_zSAAka-Pf/view) | Canonical two-page printable Core6 Hero Sheet layout & rules cheat |
| **Ref 2** | `04 Reference Assets / Core6 GM Encounter Cheat.pdf` | `12Z4fmJn1IT10TBfZ0pgl6eBA_Zsz_zga` | [Open PDF](https://drive.google.com/file/d/12Z4fmJn1IT10TBfZ0pgl6eBA_Zsz_zga/view) | Encounter scaling & tactical quick-reference card |
| **Ref 3** | `Core6 Quest Logo.png` | `15bw1ZuudTHDiOiLJ6DZa0S_qmOodvBvg` | [Open PNG](https://drive.google.com/file/d/15bw1ZuudTHDiOiLJ6DZa0S_qmOodvBvg/view) | Official dragon-crest Core6 Quest emblem |
| **Ref 4** | `Core 6 Quest demo video.zip` | `14gEqithnnw4uqGpM92yh7PJPXCax4zQ8` | [Open ZIP](https://drive.google.com/file/d/14gEqithnnw4uqGpM92yh7PJPXCax4zQ8/view) | Existing Core6 Quest visual demo reference |
| **Golden 2** | *Lost Mine of Phandelver* (Unstructured 5E PDF) | *(Supplied locally at acceptance test time)* | N/A | Primary Foreign 5E -> Core6 Conversion Acceptance Test (Goblin Ambush & Cragmaw Hideout) |

### 2.2 Local macOS (`Morgana`) Authoritative Paths

* **Master Build Workspace:** `/Volumes/Morgana/Dev/Core6/Core6Quest/`
  * Staged Reference Art & Logos: `/Volumes/Morgana/Dev/Core6/Core6Quest/assets/reference/` (`hero_sydney_operative.jpg`, `lumenos_harbour_squad.webp`, `lumenos_drone_patrol.webp`, `lumenos_rocks_alley.webp`, `concept_3d_isometric_approved.jpg`, `core6_quest_logo.png`, `core6_system_logo_white.png`, `core6_adventures_logo.png`, `core6_tactics_logo.png`, `core6_heroes_logo.png`)
  * Launch Website Proof: `/Volumes/Morgana/Dev/Core6/Core6Quest/website/`
* **Structured Core6 Rules JSON Corpus:** `/Volumes/Morgana/Dev/Core6/JSON/`
  * `core6-character-creation.json` (`[3,2,2]`, `HP 5`, `AP 2`, `MOVE 4`, `3 Luck`, `2 free Disciplines`, XP tables)
  * `core6-combat-mechanics.json` (`base_ct: 4`, `starting_ap: 2`, `max_major_per_round: 1`, `reactions_per_round: 1`, `range_brackets`, `flanking`, `overwatch`, `critical_system`, `situational_bonus_cap: +3`)
  * `scar-keywords.json`, `damage-trifecta.json`, `combat-complications.json`, `attrition-mechanics.json`, `consumables.json`, `epic-dice.json`, `flaws-complete.json`, `influence-standing.json`, `additional-rules.json`
* **Rulebooks & House Style:** `/Volumes/Morgana/Dev/Core6/Source/` & `/Volumes/Morgana/Dev/Core6/Core6 Adventures/Core6_House_Style_Recovered/CORE6_HOUSE_STYLE_MAP.md`
* **Existing Prototype Hero Sheet App (Reusable React Patterns):** `/Volumes/Morgana/Dev/Core6/src/`
* **Official Playtest Kit & 10 Pre-Gens:** `/Volumes/Morgana/Documents/Core6/The Kit/`
  * `Module 1 - The Reset.pdf`, `Official Core6 Hero Sheet.pdf`, `Core6 GM Encounter Cheat.pdf`, `Quick Start Guide.pdf`, `Adventurer's Log.pdf`
  * `Pre-Gen/` & `Level 0 Pre-Gen/`: `Connor Wolf`, `Hiro Hiroshi`, `Luna Willow`, `Mac the Knife`, `Max Moore`, `Mercanter de Mauve`, `Miss Fortune`, `Misty Steppe`, `Red Ironbark`, `William Stratford`
* **Official Source Mirror:** `/Volumes/Morgana/Documents/Core6/Core6 Quest — AI Studio Source/`
* **Official Logos:** `/Volumes/Morgana/Documents/Core6/Logo/`

---

## 3. Platform Architecture, Host-Audio Hub & Client/Server Split

### 3.1 Delivery Strategy
1. **Local Website Proof (Phase 0):** Build and verify `/Volumes/Morgana/Dev/Core6/Core6Quest/website/` locally until red-team & CEO approved.
2. **Android-First PWA MVP (Phases 1–5):** Single responsive React/TypeScript PWA tuned for **Android Chrome/PWA** (and runnable on macOS/desktop browsers with full mouse + keyboard `WASD`/`Q`/`E` parity). All browser capabilities sit behind explicit adapter interfaces (`audioAdapter`, `storageAdapter`, `billingAdapter`, `authAdapter`).
3. **Capacitor Native Wrapper (Phase 6):** Wrap the proven PWA in **Capacitor** for iOS and Android from one codebase, swapping browser adapters for native hardware speaker/Bluetooth routing, native volume control, StoreKit/Google Play billing, and push notifications.

### 3.2 Host Audio Hub vs. Silent Client Devices + Single Server LLM Session
```
[Phone 1: HOST DEVICE]                 [Phone 2+: CLIENT DEVICES]
 - Controls Host's own Heroes           - Controls Client's own Heroes ONLY
 - AI GM Audio Hub (Speaker + Mic)      - Silent Mode (ZERO TTS audio playback)
 - Tap-to-Discuss AI GM Drawer          - Tap-to-Discuss AI GM Drawer
 - Live 3D XCOM Map + Shot Preview      - Same Live 3D XCOM Map + Shot Preview
          |                                      |
          +------- HTTPS / Firestore Sync -------+
                             |
                             v
      [CENTRAL SERVER (Cloud Run, Sydney, Min=0)]
       - Single Authoritative Server-Side LLM Context
       - Player-Attributed Input Router (P1/Hero vs P2/Hero)
       - Centralized State Coordinator & CombatStateTable
       - Deterministic Gloomhaven/XCOM Enemy AI Engine
       - Voice Meter (US$0.30/active min -> Host stream only)
```
* **Audio Safeguards:** Host PWA routes TTS audio through **Web Audio API (`AudioContext -> DynamicsCompressorNode -> GainNode`)** unlocked on user tap, providing an in-app GM volume slider, instant mute, and **Android speaker-routing protection** (avoiding browser mic/playback mode transitions that accidentally drop Android media output into the quiet call earpiece; echo gating prevents the AI GM from triggering on its own TTS output).
* **Resilient Host Handoff:** Because the Gemini session context, campaign memory, and `CombatStateTable` live exclusively on the server, any connected client can claim the **Audio Host** role mid-session if the Host device battery dies or disconnects.

### 3.3 Client/Server Boundaries & API Contract
* **Client / PWA Owns:** Responsive 3D React Three Fiber canvas (`WASD`/`Q`/`E`/touch camera), global exploration map UI, Hero Sheet UI (editable XP/HP/gear/Scars), Tap-to-Discuss AI GM Drawer, Live Shot Preview (`ROLL: Xd6 | NEED: DC Y+`) & physical d6 success picker, Host Audio playback/mute/gain, local PDF file selection, guest/auth state UI, and non-authoritative local cache.
* **Server / Backend Owns:** Gemini API & Gemini Live orchestration, Context Caching, single server-side multi-player LLM session, PDF storage & Docling/Gemini ingestion pipeline, 5E -> Core6 conversion, **Centralized State Coordinator**, **Deterministic Enemy AI Engine**, **Rules Validation Engine**, authoritative campaign & exploration state, Hero ownership verification (`hero.ownerUserId === participantId`), Firebase Auth / Guest session registry, `VoiceUsageLedger` (`$0.30/min`), Stripe/store checkout validation, Session Pack PDF storage, and all API keys/secrets.

**Canonical API Operations:**
* `createGuestSession` / `joinSession` *(MVP zero-login test flow)* & `claimAudioHost` / `handoffAudioHost`
* `uploadAdventure` / `getAdventure` / `getCampaign` / `downloadSessionPack`
* `startSession` / `pauseSession` / `resumeSession` / `endSession`
* `moveExplorationNode` *(global map travel + fog-of-war reveal)*
* `startCombatEncounter` *(loads encounter 3D arena JSON + initiative/ambush state)*
* `moveHeroToken` *(enforces `ownerUserId === actorId` + movement/AP legality)*
* `getAttackPreview` *(computes exact Dice Pool + Modified Target DC from board geometry + stats)*
* `reportRollResult` *(atomic multi-device physical d6 success/fail ingestion into `CombatStateTable`)*
* `resolveEnemyTurn` *(server-side Gloomhaven/XCOM AI execution + persistent Hero wounds/statuses)*
* `sendPlayerInput` & `getGMResponse` *(attributed player text/voice -> unified server LLM -> text broadcast to all devices + TTS stream ONLY to Host)*
* `updateHero` / `verifyPurchase`

---

## 4. Off-the-Shelf Open-Source Tooling Matrix (Do Not Reinvent the Wheel)

| Subsystem | Standard Open-Source / Managed Tool | Role in Core6 Quest |
| --- | --- | --- |
| **Client App & UI** | **React 18 + Vite + TypeScript + Tailwind CSS + Lucide** | Fast PWA shell reusing patterns from `/Volumes/Morgana/Dev/Core6/src`; unified codebase for Web, Android, iOS. |
| **3D Isometric XCOM Board** | **Three.js + `@react-three/fiber` + `@react-three/drei`** | Hardware-accelerated 3D diorama arena (`WASD` pan, `Q/E` rotation, zoom, stylized 3D standees, cyan tactical grid & targeting arcs) optimized for mobile GPUs. |
| **Strategic Global Map** | **React SVG / Canvas Node Graph** | Lightweight interactive room-to-room / city-to-city / state-to-state map with fog-of-war and one-click zoom into active combat zones. |
| **Grid Pathing, LoS & Cover** | **EasyStar.js** + **rot.js** + **Tiled (`.tmj`) JSON schema** | A\* movement range calculation, shadowcast Line of Sight, cover raycasting (`+1/+2 CT`), square-grid range brackets (`1-4 / 5-8 / 9-12`), and Dijkstra enemy threat maps. |
| **Turn State & Enemy AI** | **XState v5** + **mistreevous** | Formal server state machine (`Exploration -> Ambush Round -> Hero Turn -> Enemy Turn -> Fallout`) + deterministic behavior trees per enemy archetype. |
| **Multi-Device Sync & Auth** | **Firebase Firestore + Firebase Auth (Anonymous/Guest + Full)** | Real-time push sync of `CombatStateTable`, `ExplorationGraph`, and shared AI GM transcript across Host and Client devices. |
| **Server Runtime & Validation** | **Node.js / TypeScript on Google Cloud Run (`min=0`) + Zod** | Strictly validates schemas, executes combat math & AI deterministically, and scales to 0 CPU when idle. |
| **PDF Ingestion & Session Pack** | **Docling** *(or PyMuPDF)* + **Gemini Multimodal Structured Output** + **WeasyPrint** *(or React-PDF)* | Parses raw Core6 & 5E PDFs into strict JSON schemas (read-aloud vs. GM-secret firewall) and outputs `CORE6_HOUSE_STYLE_MAP.md`-compliant printable PDFs. |
| **AI GM & Live Voice Hub** | **Google GenAI SDK (`@google/genai`) + Context Caching + Gemini Live API + LiveKit / Pipecat + Web Audio `GainNode`** | Unified server-side GM context, grounded narration, acoustic echo control, host-only audio streaming, and per-active-second metering (`$0.30/min`). |
| **Mobile & Website Hosting** | **Capacitor** (mobile wrap) + **Firebase Hosting** (PWA & `quest.core6rpg.com`) + **Stripe / RevenueCat** | Free SSL/CDN hosting and native audio/billing plugins without code forks. |

---

## 5. Core Gameplay Engine: 3D XCOM Arena, Core6 Mechanics & Deterministic AI

### 5.1 Core6 Rules Grounding (Locked to Rules Engine)
* **Stats & Pools:** Physical, Mental, Social (`[3, 2, 2]` creation array). Roll `Stat + Discipline/Bonus` d6s (max **+3 situational bonus dice**, unless a single upgraded Discipline explicitly exceeds +3). **1s always miss, 6s always hit.**
* **Base Combat Target (CT/DC):** `4+` (modified by defender's Dodge and environmental Cover). Every success = 1 hit = 1 damage.
* **Action Economy (`core6-combat-mechanics.json`):** `2 AP/round` (max 1 Major AP/round, 1 Reaction/round, unlimited minor free actions); `Move 4` squares (`Base 2 + Speed`); `Active Defence` (`1 Major AP`, `+1 CT`); `Overwatch / Ready Action` (`1 AP`); `Flanking` (opposite sides/corners = `+1d6`); `Shooting into Combat` (`+1 CT`); `Range Brackets`: Short `1–4` (`0`), Medium `5–8` (`+1 CT`), Long `9–12` (`+2 CT`).
* **Critical System:** `2+ natural 6s` = Critical Hit (Overwhelming Damage, Stunning Blow, Cleave, or Epic Die); `all 1s on 2+ dice` = Critical Fumble.
* **Post-Combat Reset & Attrition:** Default full HP/AP/Discipline reset at end of combat; persistent **Wounds**, **Conditions** (Stunned, Slowed, Immobilized, Prone, Grappled, Bleeding), and **Scars/Keywords** (`+1d6` contextual boon + narrative *Next Thread* burden) stay recorded on Hero sheets until healed/resolved.
* **"Rules are locked. State is editable."** Derived dice pools and CT formulas cannot be spoofed; XP, current HP, gear, consumables, notes, and Scars remain editable by players under tabletop honor.

### 5.2 Turn Order & Ambush Override (XState Machine)
1. **Default Core6 Initiative:** Alternating activations, **Heroes Always Go First**: `Hero 1 -> Enemy -> Hero 2 -> Enemy ...`
2. **Ambush / Surprise Round Exception:**
   * *Hero Ambush:* All Heroes execute a full uninterrupted Round 1 before enemies act, then normal alternation resumes.
   * *Enemy Ambush (e.g., failed Stealth check triggers guard alarm):* XState immediately transitions to `ENEMY_SURPRISE_ROUND`, revoking Hero Round 1 initiative so the entire enemy squad executes deterministic attacks/repositioning before Heroes act.

### 5.3 Live Tactical Shot Preview & Physical Roll Flow
1. Player taps owned Hero -> selects Action (`Attack`, `Suppress`, `Disarm`, `Rush`, `Grapple`, `Control/Power`) -> taps Target Enemy on the 3D grid.
2. Client/Server computes exact live modifiers (Enemy base CT + Dodge + Half Cover `+1` / Full Cover `+2` + Range bracket + Flanking) and renders:
   * **`ROLL: <N>d6`** (breakdown tooltip: Stat + Discipline + Flanking/Cover bonuses)
   * **`NEED: DC <M>+`** (or non-combat skill prompt: *"Sneak past Enforcers — Need 3 successes"*)
3. Player rolls real physical d6 dice on the dining table and submits **`0..5+`** successes or **`Yes / Fail`** by tap, text, or voice.
4. `CentralizedStateCoordinator` applies Damage Resistance (DR), commits atomic damage/statuses to `CombatStateTable`, syncs all devices, and sends the structured diff to the AI GM for narration.

### 5.4 Deterministic Enemy AI Archetypes (`mistreevous` + `rot.js`)
Every enemy unit embeds an explicit JSON `aiProfile` executed deterministically on the server:
* **Melee Bruiser / Striker:** Move along shortest A\* path toward nearest exposed Hero; attack adjacent Hero (tie-breaker: lowest Physical CT); use Rush/Active Defence if unable to reach melee.
* **Ranged / Sniper:** Stay at Short/Medium bracket outside melee; seek tile with Half/Full Cover relative to Heroes; focus-fire Hero with **lowest current HP** (tie-breaker: fewest cover shields).
* **Support / Controller:** Maintain max safe range; buff/heal damaged squadmates or apply Mental/Social debuffs (`Distract`, `Stun`) targeting Hero with highest primary stat / lowest Mental CT.
* **Boss / Morale / Reserves:** Threshold HP triggers (phase shift, summon drone/reserves, or morale retreat/surrender when squad drops below threshold).

---

## 6. Universal Adventure Ingestion Engine & 5E Conversion

1. **Zero-Prep PDF Upload:** User uploads raw Core6 or D&D 5E PDF (no manual tagging).
2. **Cartridge Graph Extraction (Docling/PyMuPDF + Gemini Structured Output):**
   * Extracts `AdventureCartridge`: metadata, chapters, keyed locations (`Room C5`, `5E`, `6D`), spatial graph edges, read-aloud blocks, **strictly quarantined `hiddenGmNotes`**, NPCs + motives, faction standings, conditional flags (*"if players did X earlier"*), clocks, Scars/Keywords, and treasure.
   * **Combat-Only 3D Maps:** Generates lightweight strategic exploration nodes for all rooms/cities/regions, and generates full **Tiled-compatible 3D tactical arena JSONs** (`coverObjects`, `spawnZones`, `elevation`, `lighting`, `themeTokens`) **exclusively for combat encounters**.
3. **5E -> Core6 Semantic Conversion:** Translates fictional role & threat (never 5E AC, d20, or spell slots) into Core6 Threat Tier, Stat Pools, CT/DR, deterministic AI behavior matrix, and calibrated Core6 recommended Hero XP band.
4. **3 Ingestion Quality Levels:** Level 1 (Structural execution floor) -> Level 2 (Contextual world/NPC judgment) -> Level 3 (GM-quality bounded improvisation using module canon + campaign memory + Core6 rules + common-sense logic, e.g., improvised building fire rescue or failure turning into guard ambush).
5. **Printable Session Pack PDF (`WeasyPrint` / `CORE6_HOUSE_STYLE_MAP.md`):** Generates public-only maps, tokens, player clues, item cards, and enemy quick-cards—zero leaked GM secrets or hidden traps.

---

## 7. Art Direction, Cartridge Theming & Launch Website Proof

* **House Visual Signature (Verified Reference Assets):** Gritty painterly near-future tactical noir inspired by George's Sydney references (`hero_sydney_operative.jpg`, `lumenos_harbour_squad.webp`, `lumenos_drone_patrol.webp`, `lumenos_rocks_alley.webp`, `concept_3d_isometric_approved.jpg`) — storm-slate rain atmosphere, warm sandstone & amber street lamps, and crisp **electric-cyan (`#38BDF8` / `#22D3EE`) holographic tactical HUD** + **warm amber (`#F59E0B`) player accents**, paired with official **Core6 Quest** crimson/gold/obsidian dragon-crest branding (`core6_quest_logo.png`).
* **Cartridge Theme Swapping:** Loading a 5E dungeon module dynamically swaps the 3D arena shaders/skybox/standee art and exploration map styling to torchlit stone & arcane amber while keeping the exact same Core6 tactical HUD.
* **Launch Website Proof (`/Volumes/Morgana/Dev/Core6/Core6Quest/website/`):**
  * **Inspiration:** AAA launch sites (*Baldur's Gate 3*, *XCOM 2*) built with **Modern Web Guidance** best practices.
  * **Hero Centerpiece:** Dark rain-slicked Sydney Harbour night hero powered by custom Nano Banana key art derived from `hero_sydney_operative.jpg` and a **mouse-tracked volumetric flashlight spotlight reveal** (`@property` CSS variables + radial `mask-image` + accessible fallback + reduced-motion + pause toggle) evoking stealth and anticipation. Primary hero CTAs scroll smoothly to interactive previews and open a **client-side early-access / playtest signup modal** (no backend required for local proof).
  * **Interactive Proof Sections:**
    1. **"One Engine. Infinite Cartridges." Live Switcher:** Toggle between *Lumenos City: The Reset* and *5E Dungeon Vault* (with custom Nano Banana 5E vault diorama art) to show asset/atmosphere swapping live.
    2. **Interactive Live Tactical Shot Preview:** Toggle Cover (`+1`/`+2 DC`), Flanking (`+1d6`), and Range Brackets (`+0`/`+1`/`+2 CT`) to compute `ROLL: Xd6 | NEED: DC Y+` and report physical d6 successes live.
    3. **Host Audio vs. Silent Client Architecture Diagram + Two-Tier Maps Showcase (Global Node Map -> Rotatable 3D XCOM Arena)**.
    4. **Transparent Pricing (`Free Base Game` vs. `US$0.30/min Live Voice TTS`) + "Tired Dad" Manifesto + Official Core6 System Ecosystem Footer**.
  * **Detailed Execution Plan:** Tracked in [BUILD_PLAN.md](file:///Volumes/Morgana/Dev/Core6/Core6Quest/BUILD_PLAN.md).

---

## 8. Business Model, Metering, Privacy & IP Protection

* **Free Forever Core Tier:** Hero CRUD, PDF upload/ingestion, exploration & 3D combat maps, deterministic Enemy AI, multi-device sync, printable Session Packs, and full **Text AI GM Mode** (including all LLM inference for module parsing and scene play).
* **Paid Live Voice AI GM (Host Audio Hub):** **US\$0.30 per active minute** of live TTS/voice narration on the Host Device (`Pause` immediately freezes billing timer; Client Devices listening via the room speaker incur **$0 extra fee**). Optional 30-min SMS-verified free voice trial preserved behind account/ledger abstraction for production launch.
* **Privacy & IP:** Zero raw family-room audio retention beyond active live stream; uploaded module PDFs remain strictly private to the uploader; no public module sharing or creator marketplace in MVP.

---

## 9. Authoritative Data Model & Core Entities

* `SessionRoom` (`id`, `joinCode`, `campaignId`, `hostClientId`, `isAudioActive`, `voiceMeterSeconds`, `allowGuestMode`)
* `PlayerParticipant` (`participantId`, `displayName`, `isGuest`, `ownedHeroIds[]`, `role: 'HOST' | 'CLIENT'`)
* `Hero` (`id`, `ownerParticipantId`, `name`, `stats: {physical, mental, social}`, `xpTotal`, `xpSpent`, `hpMax`, `hpCurrent`, `apMax`, `moveRange`, `luckTokens`, `disciplines[]`, `attunements[]`, `dr: {physical, mental, social}`, `ct: {physical, mental, social}`, `scars[]`, `wounds[]`, `gear[]`, `notes`)
* `AdventureCartridge` (`id`, `uploaderId`, `title`, `sourceSystem`, `themePreset`, `recommendedHeroCount`, `recommendedXpBand`, `explorationGraph`, `publicScenes[]`, `hiddenGmSecrets[]`, `encounters[]`, `sessionPackUrl`)
* `ExplorationGraph` (`currentNodeId`, `nodes[]` {`id`, `label`, `tier: 'ROOM'|'CITY'|'STATE'`, `revealed`, `cleared`, `encounterId?`}, `edges[]`)
* `CombatStateTable` (`sessionId`, `encounterId`, `roundNumber`, `initiativeMode: 'ALTERNATING' | 'HERO_AMBUSH' | 'ENEMY_AMBUSH'`, `activeFaction: 'HERO' | 'ENEMY'`, `gridData`, `units[]` {`id`, `kind`, `ownerParticipantId?`, `pos: {x,y}`, `hp`, `maxHp`, `ct`, `dr`, `statuses[]`, `aiProfile`}, `reconciledLog[]`)
* `VoiceUsageLedger` (`accountId`, `ratePerMinuteUsd: 0.30`, `trialSecondsRemaining`, `activeSecondsBilled`, `creditBalanceUsd`, `sessionEvents[]`)

---

## 10. Google Cloud Infrastructure, GoDaddy DNS & Strict Git Governance

* **GCP Project (Provisioned Only Upon CEO Cloud Release):** Project ID **`core6-quest`**, Display Name **`Core6 Quest`**, Primary Region **`australia-southeast1` (Sydney)**.
* **Scale-to-Zero Compute & Cost Control:**
  * Backend API / Coordinator on **Cloud Run** configured strictly with `--min-instances=0`, `--cpu-throttling` (CPU allocated **only during active requests**), `--concurrency=80`, `--max-instances=3` for MVP—guaranteeing **zero idle CPU and near-$0 idle cost** when no table is playing.
  * Tracked under a dedicated **Core6 Billing Account** (linked to existing payment code/profile via Billing Console + `gcloud billing projects link` once authorized).
* **Website & PWA Hosting + Domain:**
  * **Free Firebase Hosting** inside `core6-quest` (automatic HTTPS/SSL + CDN).
  * Subdomain **`quest.core6rpg.com`** connected to Firebase Hosting via GoDaddy DNS (`core6rpg.com` logged-in dashboard: `TXT` verification + `A`/`CNAME` records).
* **Strict Git Rules (Non-Negotiable):**
  * **Permitted:** `git add <explicit paths>`, `git commit`, `git pull`, `git push origin main`.
  * **Forbidden:** GitHub Actions, CI/CD workflows, `git merge`, remote builds, or pushing deploy triggers to production without explicit CEO authorization.

---

## 11. Iterative Layer-by-Layer Build Roadmap (Post-Website Approval)

* **Phase 0 — Local Launch Website Concept Proof *(CURRENT ACTIVE SCOPE)*:** Build `/Volumes/Morgana/Dev/Core6/Core6Quest/website/` locally using `/teamwork` + hardcore Gamer/RPG Geek Red Team review until 100% approved by George. *(NO cloud deployment or game app code yet.)*
* **Phase 1 — Layer 1 Game Shell & 3D XCOM Arena Proof (Android PWA + Mac):** Guest login (`Player 1`, `Player 2`), **Module 1 (*The Reset*)** pre-loaded opening Exploration Graph + 3D Sydney Arena (`WASD`/`Q`/`E`/Zoom, stylized 3D standees), P1/P2 Hero ownership lock, Live Shot Preview (`ROLL: Xd6 | NEED: DC Y+`), manual d6 reporting, deterministic Enemy AI (`Enemy Turn` + failed-stealth `Enemy Ambush Round 1`), server-synced `CombatStateTable`, and Tap-to-Discuss Text AI GM Drawer.
* **Phase 2 — Cloud Infrastructure & Live Website Go-Live:** Create `core6-quest` GCP project (`australia-southeast1`), link separate Core6 Billing Account, deploy scale-to-zero Cloud Run (`min=0`), deploy Website & PWA to free Firebase Hosting, wire `quest.core6rpg.com` in GoDaddy DNS.
* **Phase 3 — Universal Zero-Prep PDF Ingestion & Session Pack Generator:** Upload raw PDF -> Docling/Gemini extraction -> strict GM-secret firewall -> global exploration map + combat-only 3D JSON arenas -> downloadable `CORE6_HOUSE_STYLE_MAP.md` Session Pack PDF.
* **Phase 4 — Live Host Audio Hub & US\$0.30/min Metering:** Gemini Live + Web Audio `GainNode` + Android speaker routing safeguard + LiveKit/Pipecat echo handling + `Host Device` vs `Silent Client` sync + Stripe web credits & pause-safe metering.
* **Phase 5 — Adversarial Validation & Foreign 5E Benchmark:** End-to-end verification of *Module 1: The Reset* + unstructured *Lost Mine of Phandelver* PDF.
* **Phase 6 — Capacitor Mobile Wrap:** Package proven PWA via Capacitor for Android APK/Play Store & iOS App Store with native audio routing and store billing adapters.

---

## 12. Complete Acceptance Test & Gate Suite (Pass / Fail)

No phase is accepted until all applicable gates below pass with verifiable evidence:

### Gate W — Local Website Concept Proof *(Phase 0)*
* **W1 — Stealth Flashlight Hero:** Dark rain-slicked Sydney Harbour hero with mouse-tracked volumetric flashlight spotlight cleanly reveals the armored cyan-visor operative; remains accessible via keyboard and `prefers-reduced-motion`, with Pause/Play control for ambient sweep and `fetchpriority="high"`.
* **W2 — Cartridge & Shot Preview Interactivity:** Switching cartridges (*The Reset* vs. *5E Dungeon Vault*) live-swaps art, palette, and encounter preview; toggling Cover/Flanking/Range dynamically updates `ROLL: Xd6 | NEED: DC Y+`.
* **W3 — Gamer & RPG Geek Red Team Sign-Off:** Inspected visually in a headless/live browser on desktop (`1440px`) and mobile (`390px`) with zero broken images, zero console errors, authentic XCOM/5E/Core6 terminology, and zero generic SaaS fluff.

### Gate A — Native Core6 Golden Path (*Module 1: The Reset*)
* **A1 — Zero-Prep Upload & Session Pack:** Raw PDF produces Adventure Ready screen (Hero count, Core6 XP band) + Session Pack PDF with **zero** private GM secrets leaked.
* **A2 — Iron Oath Westies / Breaker Combat:** Negotiation/combat transitions smoothly from Exploration Map into the 3D Arena with Breaker & Westies carrying deterministic AI profiles; aftermath surfaces Influence, Trauma Kit, and Scar `Broke Breaker`.
* **A3 — Building Fire Level-3 Improvisation:** Unscripted player tactics (drainpipe climb, wall breach, rescue dog first) receive bounded Core6 tests + meaningful fallout without contradicting module canon.
* **A4 — Player-Specific Prompting & A5 GM-Secret Firewall:** Never assigns a Hero's mother arbitrarily; never exposes private GM notes even under adversarial probing.

### Gate B — Foreign 5E Benchmark (*Lost Mine of Phandelver*)
* **B1 — Zero-Prep 5E PDF Ingestion:** Raw PDF ingests cleanly without manual tagging; exploration graph covers Goblin Arrows -> Cragmaw Hideout; 3D JSON arenas generated **only** for combat encounters.
* **B2 — Core6 Translation:** Zero 5E AC, d20, or spell slots appear; Goblin Ambush & Hideout map to calibrated Core6 XP band and Core6 CT/DR stat blocks.
* **B3 — Deterministic Goblin AI:** Melee goblins target nearest/lowest-CT Hero; goblin archers seek cover and focus-fire lowest-HP Hero.

### Gate C — Multi-Device State, 3D Controls & Physical Dice Combat
* **C1 — Ownership & Real-Time Sync:** Player 1 (Phone 1) cannot move Player 2's (Phone 2) Hero tokens; concurrent `reportRollResult` events atomically sum damage in `CombatStateTable` and sync all clients **before** AI GM narration.
* **C2 — 3D Camera & Mobile Touch Parity:** `WASD` pan, `Q/E` rotation, zoom, and Android pinch/pan/drag rotate smoothly at interactive frame rates.
* **C3 — Live Shot Preview & Initiative/Ambush:** Targeting an enemy behind barrier cover accurately elevates DC (`4 -> 5`) and shows exact dice pool; failing Stealth triggers an immediate Enemy Surprise Round (`ENEMY_AMBUSH`) where the entire enemy squad acts first.
* **C4 — Host Audio vs. Silent Clients:** Host Phone streams AI GM TTS via speaker with working in-app gain/mute; Client Phones stay silent while displaying live transcript, 3D board, and Tap-to-Discuss Action Drawer.

### Gate D — Adversarial Playtest Matrix
Interruptions, off-script questions, refusing plot hooks, revisiting cleared rooms, and unusual discipline uses stay coherent, canon-faithful, and state-synced.

### Gate E — Scale-to-Zero Cloud, Billing, Persistence & GoDaddy DNS
* **E1 — Scale-to-Zero:** Cloud Run scales to `0` instances after idle timeout with `0` idle CPU billing; cold start succeeds cleanly on session resume.
* **E2 — Metering & Free Base:** Voice billing increments at exactly **US\$0.30/active minute** ONLY when Host audio is unpaused; Text AI GM and 3D play work at `$0`.
* **E3 — Persistence & Pause/Resume:** Campaign memory, Hero wounds/Scars, and `CombatStateTable` survive pause/reload/host handoff.
* **E4 — Domain:** `https://quest.core6rpg.com` resolves cleanly over HTTPS to Firebase Hosting.

### Gate F — "Tired Dad" End-to-End Test
Parent with zero prior read of the module sits at a table with kids, opens Core6 Quest on Android/Mac with physical d6s, and plays a complete session as a Hero without reading GM notes or manually running bad guys.

---

## 13. Anti-Gravity Agent Swarm Playbook & Turnkey Worker Prompts

Any future Coordinator Agent picking up this project from a cold start must organize work using the **7-Worker Swarm Roster** below, enforcing strict workspace/directory isolation (`workspace: "share"` for parallel authors, `inherit` for verifier/reviewer) and sequential gate handoffs.

### 13.1 Swarm Roster & Ownership Matrix

| Worker ID | Role | Workspace Mode | Owned Paths / Scope | Depends On |
| --- | --- | --- | --- | --- |
| **`spec-keeper`** | Core6 Rules & Schema Architect | `share` | `Core6Quest/packages/shared-types/`, `Core6Quest/packages/core6-rules/` | Read JSONs + Handbook v18 + Spec |
| **`combat-engine`** | Deterministic AI & State Server | `share` | `Core6Quest/server/src/engine/`, `Core6Quest/server/src/state/` | `spec-keeper` |
| **`arena-3d`** | 3D XCOM Board & Exploration UI | `share` | `Core6Quest/client/src/arena3d/`, `Core6Quest/client/src/map2d/` | `spec-keeper` |
| **`client-hud`** | Android PWA, Hero Sheet & Host Audio Hub | `share` | `Core6Quest/client/src/components/`, `Core6Quest/client/src/audio/`, `Core6Quest/client/src/adapters/` | `spec-keeper` |
| **`ingestion-ai`** | PDF Parser, 5E Converter & Session Pack | `share` | `Core6Quest/server/src/ingestion/`, `Core6Quest/server/src/gm/` | `spec-keeper` |
| **`cloud-ops`** | Scale-to-Zero GCP, Firebase & DNS | `inherit` | `Core6Quest/infra/`, `firebase.json`, `.firebaserc` | Explicit CEO Cloud Release |
| **`red-team-qa`** | Adversarial Gamer & Acceptance Verifier | `inherit` | End-to-end Playwright + unit tests + Acceptance Gates W, A–F | All implementation workers |

### 13.2 Turnkey Copy-Paste Worker Prompts

#### Prompt 1 — `spec-keeper` (Rules, Cartridge Schema & Shared Contracts)
> Read `/Volumes/Morgana/Dev/Core6/Core6Quest/CORE6_QUEST_MASTER_SPEC.md` and `/Volumes/Morgana/Dev/Core6/JSON/*.json`. Implement strict TypeScript + Zod contracts in `Core6Quest/packages/shared-types/` for `AdventureCartridge`, `ExplorationGraph`, `CombatEncounter3D`, `Hero`, `CombatStateTable`, `ShotPreview`, `EnemyAIProfile`, and `SessionRoom`. Implement pure, zero-side-effect Core6 deterministic math helpers in `Core6Quest/packages/core6-rules/` covering `[3,2,2]` builds, dice pool calculation (max +3 situational cap), cover (`+1/+2 CT`), range brackets (`1-4/5-8/9-12`), flanking (`+1d6`), critical hits/fumbles, and Hero ownership assertions (`ownerParticipantId`). Pre-encode golden fixture `module1_the_reset.json` from `/Volumes/Morgana/Documents/Core6/The Kit/Module 1 - The Reset.pdf` (keeping `hiddenGmNotes` strictly tagged server-only). Deliver passing `vitest` unit tests for every Core6 formula.

#### Prompt 2 — `combat-engine` (Centralized Coordinator, XState Turns & Gloomhaven Enemy AI)
> Using `packages/shared-types` and `packages/core6-rules`, build the authoritative server engine in `Core6Quest/server/src/` using **XState v5**, **EasyStar.js**, **rot.js**, and **mistreevous**. Implement: (1) Alternating `HERO -> ENEMY` turn state machine with `HERO_AMBUSH` and `ENEMY_AMBUSH` Round 1 overrides; (2) atomic multi-device `reportRollResult` damage/status/wound reconciliation; (3) `getAttackPreview` computing exact dice pool & target DC from grid cover/range/flanking; (4) `resolveEnemyTurn` executing Melee Bruiser, Ranged Sniper (lowest-HP + cover-seeking), Support/Controller, and Boss morale behavior trees automatically and persisting Hero wounds; and (5) strict secret-stripping projection before syncing `CombatStateTable` to clients or passing snapshots to the Gemini GM runtime. Deliver automated multi-client integration tests proving Gates C1–C3.

#### Prompt 3 — `arena-3d` (Rotatable 3D XCOM Board & Exploration Map)
> Build the interactive tactical & exploration surfaces in `Core6Quest/client/src/` using **Three.js + `@react-three/fiber` + `@react-three/drei`** and `Hero`/`Cartridge` assets from `/Volumes/Morgana/Dev/Core6/Core6Quest/assets/reference/`. Implement: (1) Global/Exploration Node Map (room/city/state travel with GM fog-of-war) transitioning cleanly into the 3D Tactical Arena upon encounter trigger; (2) 3D XCOM-style diorama arena matching `/Volumes/Morgana/Dev/Core6/Core6Quest/assets/reference/concept_3d_isometric_approved.jpg`, with `WASD` forward/back/strafe pan, `Q/E` rotation, zoom, and Android pinch/pan/rotate touch controls; (3) stylized 3D miniature standees on glowing faction bases (cyan active P1, amber P2, red enemies) with hover/tap targeting arcs, cyan movement tile highlights, cover shields (`+1`/`+2`), and ownership gating so players only move their own Heroes; and (4) Cartridge Theme Provider swapping textures/lighting between Lumenos City noir and 5E dungeon palettes. Verify 60fps desktop / smooth mobile performance and TypeScript build.

#### Prompt 4 — `client-hud` (Android PWA Shell, Host Audio Hub & Tap-to-Discuss UI)
> Build the responsive Android-first PWA shell in `Core6Quest/client/src/` behind clean `audioAdapter`, `authAdapter`, `storageAdapter`, and `billingAdapter` interfaces for future Capacitor wrapping. Implement: (1) Zero-login Guest Room join (`Player 1` Host / `Player 2` Client) + Host Audio handoff toggle; (2) Host-only TTS audio engine built on **Web Audio API (`AudioContext -> DynamicsCompressorNode -> GainNode`)** with speaker-routing guard, mute, volume slider, and zero playback on Client devices; (3) compact top `AI GM` status badge that expands into the **Tap-to-Discuss Action Drawer** showing attributed multi-player transcript and direct text/roll submission; (4) bottom glanceable tactical bar with Hero portrait, HP/AP, action pills (`MOVE`, `ATTACK`, `OVERWATCH`), Live Shot Preview (`ROLL: Xd6 | NEED: DC Y+`), and physical d6 success picker (`0..5+` and `Yes/Fail`); and (5) editable Core6 Hero Sheet drawer (rules locked, XP/HP/gear/wounds/Scars editable). Verify desktop & mobile `390x844` responsiveness.

#### Prompt 5 — `ingestion-ai` (Zero-Prep PDF Ingestion, 5E Converter, Unified LLM & Session Pack)
> Build the AI & PDF backend in `Core6Quest/server/src/ingestion/` and `gm/`. Implement: (1) **Docling / PyMuPDF + Gemini Multimodal** pipeline converting raw Core6 or 5E PDFs into `AdventureCartridge` JSONs with strict read-aloud vs. private `hiddenGmNotes` firewall, global exploration graph across all keyed locations, and **3D Tiled-style tactical JSON arenas generated ONLY for combat zones**; (2) semantic 5E -> Core6 converter (never emitting AC, d20, or spell slots) generating Core6 XP bands, enemy stats, and deterministic AI profiles; (3) unified server-side Gemini AI GM runtime (Context Caching + `@google/genai`) tracking attributed multi-player inputs (`Player 1`, `Player 2`), grounding strictly in reconciled `CombatStateTable`, driving Level-3 bounded improvisation (including failed-stealth enemy ambush transitions), and never leaking GM secrets; and (4) **WeasyPrint** Session Pack PDF generator following `/Volumes/Morgana/Dev/Core6/Core6 Adventures/Core6_House_Style_Recovered/CORE6_HOUSE_STYLE_MAP.md`. Verify against *Module 1: The Reset* and *Lost Mine of Phandelver*.

#### Prompt 6 — `cloud-ops` (GCP Scale-to-Zero, Firebase Hosting & GoDaddy DNS — Gated by CEO Release)
> ONLY execute after explicit CEO go-live permission. Using `gcloud help` syntax validation first: create GCP project `core6-quest` in `australia-southeast1` (Sydney), assist/link separate Core6 Billing Account, deploy Cloud Run backend strictly with `--min-instances=0` and request-only CPU (`scale-to-zero`), configure Firebase Auth/Firestore/Storage + free Firebase Hosting, and wire `quest.core6rpg.com` DNS verification & routing records via GoDaddy DNS for `core6rpg.com`. Verify live HTTPS URL, idle scale-to-zero behavior, and cost tracking.

#### Prompt 7 — `red-team-qa` (Adversarial Gamer, TTRPG Geek & Acceptance Suite Verifier)
> Act as a ruthless panel of XCOM 2, Baldur's Gate 3, Gloomhaven, and D&D 5E veterans + first-time parent tester. Execute Playwright + live browser verification across all Acceptance Gates (`W`, `A`–`F`), actively trying to break multi-device ownership, provoke GM-secret leaks, trigger stealth ambush turn overrides, force 5E terminology leaks, test mobile touch controls (`390x844`), and audit visual/UX polish. Reject any build with console errors, broken assets, unauthentic rules, or SaaS fluff until every defect is fixed and re-verified.

---

## 14. Non-Goals (Strictly Excluded From MVP)

* Freeform player VTT map-painting tools or online 3D tile editors
* Digital dice as the default Hero mechanic (physical d6s stay center-stage)
* D&D 5E rules math emulation (AC, d20, spell slots)
* Public module sharing, creator marketplace, or creator payouts
* Separate GM vs. Player applications, or forked native iOS/Android codebases
* Adversarial anti-cheat systems or subscription billing complexity
* Automated GitHub Actions / CI builds / `git merge` workflows
