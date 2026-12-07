# Wanderpaw Omnibus — Project Review & Roadmap to v1.0

**Date:** 2026-12-07 · **Author:** Gemini (Project Leader, per `PLAN.md §10 D6`)

---

## 1. Project State Review (As of Today)

**Wanderpaw Omnibus** has completed all software architecture, UI/HUD, learning systems, audio synthesis, quality/performance tiers, automated testing, PWA offline packaging, and full clinical content across **all 11 body systems**:

- **Code & Architecture (100% Shipped & Tested):**
  - 3D flight, chase/cockpit cameras, BVH soft collision, seamless zone preloading & transitions (`zones.ts`, `zoneLibrary.ts`, `useZoneTransitions.ts`), raycast scanner (`scanner.ts`), minimap/teleport, per-zone X-ray overlay + semi-transparent exterior (`xray.ts`), procedural Web Audio heartbeat/breathing/SFX engine (`src/audio/`), Quality presets + DEV perf telemetry (`quality.ts`), and lazy-split Exploration chunk.
  - Full Field Guide UI: `MainMenu`, 3-step `IntroScreen`, `LevelSelectScreen`, `ScenarioSelectScreen`, `SettingsScreen` (incl. accessibility + color-blind-safe palette + opt-in Ask OMNI), `CreditsScreen`, mobile/tablet HUD with per-zone size ceilings & long-zone speeds, `ScanCard`, `TeleportModal` + `Minimap`, `SystemOverlayPanel`, `FieldJournal` (Catalog, 4 Guided Tours, Clinical Quiz, 6 Fact Badges, offline/proxy Ask OMNI).
- **Content & Tooling (100% Complete for Linda + Scaffold Ready for #2):**
  - `138` clinically audited TA2/NAV entries in `public/content/linda/anatomy.json` (`0` validation errors, `0` missing fields, `0` `needsReview`).
  - Zone & room concept packs (`13` zone blueprints in `assets-src/concept/zones/`, `3` room concept sheets in `assets-src/concept/rooms/`), Linda fur/face/hand texture refs, compressed WebP UI art (`60–61 KB`), and `npm run new-classmate` scaffolding CLI.
- **Verification & Offline Readiness:**
  - `65` Vitest unit tests passing (`17` suites), `2` Playwright E2E phone (`390×844`) + offline PWA tests passing, `tsc -b` + `eslint` clean, production PWA bundle (`33` entries, `2.89 MB`).

### Remaining Gaps to v1.0 Release
1. **Zone Transition Bugs (2):**
   - `mouth_to_exterior` lips return portal failed in QA Pass 1 (`docs/qa/pass1-mouth-dive.md`). *Root cause hint:* `buildPlaceholderZone` builds a `1.4× e.radius` tube so off-center flight passes outside the `e.radius` sphere; check sphere radius vs. tunnel aperture in both placeholder & real `mouth.glb`.
   - `esophagus_to_stomach` LES constriction stalled before transition in QA Pass 2 (`docs/qa/pass2-esophagus-stomach.md`). Check LES geometry pinch radius vs. `esophagus_to_stomach.radius` (`0.45`) in `build_zones.py` / `classmate.json`.
2. **Remaining 3D Assets (Blender / Claude Track):**
   - `11` interior zone GLBs still use placeholder tunnels (`mouth`, `pharynx`, `small_intestine`, `large_intestine`, `hepatobiliary`, `nasal_cavity`, `trachea`, `lungs`, `heart`, `brain`, `reproductive_tract`).
   - `3` CC0 exterior rooms (`cafeteria.glb`, `couch.glb`, `bedroom.glb` for `C3.5`).
   - `C3.0` Linda exterior polish (open mouth/nostrils aligned with C3.1 entrances, modeled eyes/lids, fur detail pass).
   - Exterior X-ray organ overlay GLB (`C4.1`, fitted from `linda_anatomy_fit.blend`) to render inside semi-transparent Linda.
3. **Final QA & Release Decisions:**
   - `G3.8` Sync S3/S4 visual QA across all real zones and rooms.
   - Open user decisions in `PLAN.md §10`: **D1** (git repository) and **D5** (static hosting target).

---

## 2. Strengths-Based Division of Labor (Gemini vs. Claude Code Opus)

| Track | Gemini (Project Leader) Strengths | Claude Code (Opus) Strengths |
|---|---|---|
| **Core Ownership** | Orchestration & milestones, React UI/HUD/UX, educational content (TA2/NAV), guided learning features, written zone blueprints, browser QA + Playwright E2E, approved concept/UI art | Blender CLI & Python (`bmesh`/warp/lumen scripts), BodyParts3D refitting, fox CT/turbinal scratch modeling, CC0 room kitbashing, `gltf-transform` meshopt/KTX2 optimization, 3D spatial/BVH/portal math, technical anatomical fact-checks |
| **Parallel Boundary** | `src/ui/**`, `src/styles/**`, `src/App.tsx` (loading polish), `public/content/linda/{anatomy,dialogue}.json`, `assets-src/concept/**`, `docs/**`, `tests/**` | `assets-src/zones/**`, `assets-src/models/**`, `public/models/**`, `tools/build-zones.mjs`, `src/game/systems/zones.ts`, `src/game/scenes/useTeleport.ts`, and zone spawn/entrance coords in `classmate.json` |

---

## 3. Phased Plan Until Project Completion

### Milestone A — Sync S3: Core Digestive Loop, Open Mouth & CC0 Rooms
- **Claude:**
  1. **P1 Portal Fixes:** Fix `mouth_to_exterior` return trigger and `esophagus` → `stomach` LES constriction transit.
  2. **P2 Digestive Zones:** Build `mouth.glb` (canid 42-tooth muzzle per `zones/mouth.md`), `pharynx.glb`, and remaining GI zones (`small_intestine.glb`, `large_intestine.glb`, `hepatobiliary.glb`) per `zones/*.md`; export via `npm run assets:zones`, update `classmate.json` coords, register in `BUILT_ZONES`.
  3. **P4a `C3.0` + `C3.5`:** Open Linda's mouth/nostrils (`exterior.glb`) + build CC0 `cafeteria.glb`, `couch.glb`, `bedroom.glb` (`<=25k` tris each, logged in `docs/asset-licenses.md`).
- **Gemini:**
  - Deliver live OMNI zone commentary HUD, `App.tsx` loading splash, `MainMenu` hero visual, and remaining 6 written zone blueprints (`G3.6` completion).
  - Run **G3.8 Sync S3 Browser QA** (`390×844`, `844×390`, `768×1024`) verifying real `mouth → pharynx → esophagus → stomach → small_intestine → large_intestine` transitions, scanning, and room collision.
  - Claude fact-checks `G4.1` Batch 6 (`16` skeletal/muscular/fox entries) + `H1` reproductive entries at S3.

### Milestone B — Complete Linda Atlas (Sync S4 Release Candidate)
- **Claude:**
  1. **P3 `H9` `reproductive_tract.glb`:** Build oocyte-route lumen from `reproductive_female` meshes using `anatomy.json` per-side IDs, update spawn, add to `BUILT_ZONES`.
  2. **P5 `C3.3` + `C4.1`:** Build `nasal_cavity.glb` (from fox CT/turbinal refs), `trachea.glb`, `lungs.glb`, `heart.glb`, `brain.glb`, plus exterior X-ray organ overlay GLB (`linda_organs.glb` or child group) to appear inside semi-transparent Linda when X-ray is active.
  3. Profile real GLBs under `window.__wanderpaw.perf` to keep draw calls `<= 80–150` and triangles `<= 100k–150k` on phone hardware.
- **Gemini:**
  - Run **G3.8 Sync S4 Full QA** across all 13 zones, all 3 scenarios (`cafeteria`, `couch`, `sleeping`), all X-ray modes, audio rates, Guided Tours, Quizzes, and Ask OMNI; expand Playwright E2E to verify every built zone loads cleanly.
  - Tune per-zone `unitScale` in `classmate.json` alongside Claude if any zone transition scale feels off.

### Milestone C — v1.0 Ship & Launch (Plus Optional v1.1 Classmate #2)
- **User + Project Leader:**
  1. Resolve `D1` (initialize git repo + `.gitignore` verification) and `D5` (pick static host — GitHub Pages, Netlify, or Cloudflare Pages).
  2. Configure build deploy (`base` path check, SPA fallback, PWA HTTPS manifest/SW verification on mobile device) and run final user phone/tablet playtest (`U4`).
  3. *(Optional v1.1)* Execute `G5.2` approved Classmate #2 (**Milo the River Otter** vs. **Soren the Barn Owl** in `docs/classmate-design-next.md`) using `npm run new-classmate` once user picks species & approves concept/Tripo credits.
