# Handoff Log

Newest entries at the top. Format: see PLAN.md §11.3.

## 2026-12-14 · gemini · v0.9.19 Enclosed Maris Interiors, In-Lumen Autopilot, 913 New Vixen & Maris Voicelines, Failure Telemetry & 25% Unlocks

**Published combined `v0.9.18`–`v0.9.19` release to `origin/main` (keeping all untracked local Tripo/scratch/QA/ignored clinic files excluded).** Preserved Maris's asymmetrical left-offset exterior blowhole (`HEAD` unchanged on `tools/build-maris-rig.mjs` and `exterior.glb` / `clinic.glb`).

- **Enclosed Zero-Gap Maris Interiors (`tools/build-maris-zones.mjs`):** Added `cap`, `chamber`, `chainDistSq`, and `cutTube` ostia-trimming helpers so all 24 Maris internal GLBs have `0%–2%` void on custom zones (`0%` gap across `trachea` ↔ `carina` ↔ `right_main_bronchus` / `left_main_bronchus` / `tracheal_bronchus`, internal `cartilage_rings`, seamless `nasal_complex` & `pharynx`, enclosed `lungs`, `spermaceti_organ`, `ear_canal_*`, `middle_ear_*`, `brain`, `hepatobiliary`, `integumentary`, `musculoskeletal`, `reproductive_tract`, and `mammary`).
- **In-Lumen Autopilot Viewpoints (`src/game/systems/navGraph.ts`, `src/game/systems/landmarkGoal.ts`, `src/game/scenes/{useAutopilot,useTeleport}.ts`):** Added `getZoneNavGraph`, `sampleNavGraphPoints`, and `findInLumenRailGoal` so interior Autopilot & Debug Jump stay strictly inside each lumen rail (plus short, wall-free cavity offsets) instead of ever aiming from outside a tube wall.
- **Autopilot Failure Telemetry (`src/game/systems/autopilotTelemetry.ts`, `src/game/scenes/useAutopilot.ts`, `src/ui/menus/SettingsControls.tsx`, `docs/AUTOPILOT_ISSUES.md`, `AGENTS.md`):** Persists `phase: 'unreachable'` failures (exact zone, `[x, y, z]`, `busScale`, target, reason, waypoint) to `localStorage['wanderpaw.autopilotFailures']`, `window.__WANDERPAW_AUTOPILOT_FAILURES__`, and Settings → Debug → Copy Agent Report.
- **Vixen & Maris Dialogue + Chatterbox Turbo Voice Pass (`public/content/maris/{scan-dialogue,dialogue,anatomy}.json`, `public/content/vixen/{anatomy,dialogue}.json`, `src/ui/hud/useIdleChatter.ts`, `public/voice/`):** Added **+913** new voiced lines (`3,652 → 4,565` total clips, `0` unvoiced, `0` missing on disk): Vixen `+331` (`100%` of 247 parts with `lindaLines`, all non-clinical parts with `sensationLines`, `ramble@alley`, `classmate.ramble`, `ramble@bar`) and Maris `+582` (`100%` of 200 parts with `lindaLines`, 2 unique clinic + 2 unique unaware lines on all 25 Respiratory structures, `ramble@whole_day`, `classmate.ramble`). Enabled `classmate.ramble` during `clinic` in `useIdleChatter.ts` while keeping sleeping phases silent.
- **25% Classmate Unlock Threshold (`public/content/classmates.json`, `src/ui/menus/vixenAccess.ts`, `src/state/settings.ts`, `src/ui/menus/SettingsControls.tsx`, `tests/{progression,maris-routine}.test.ts`):** Lowered unlock requirement from `50%` to `25%` across Vixen and Maris.
- **Verification:** `npm run changelog -- --check`, `npm run validate-content`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, `npm run e2e`, voice `.mp3` disk integrity (`4,565` clips / `0` missing), and Playwright visual QA inside Maris's trachea/bronchi/lungs/nasal complex (`QA_ERRORS: []`).

## 2026-12-14 · gemini · v0.9.18 Compact Routine HUD, Clean Auto-Tour, Sleeping Maris Whispers & Classmate Guided Tours

- **Compact Boxless Routine HUD (`src/ui/hud/MarisRoutineHud.tsx`, `src/styles/theme.css`):** Replaced the dark container box with a single-row, boxless text-shadowed clock/heart-rate strip (`HH:MM · ♥BPM`) and compact icon pills (`☀`, `🌊`, `🌙`, `🚶`, `⏸`/`▶`). Responds to Hide UI (`uiHidden`) and `photoMode` cleanly (`return null`), and shifts clear of the top Autopilot/Auto-Tour banner.
- **Auto-Tour `ScanCard` Suppression (`src/ui/hud/ScanCard.tsx`, `src/ui/hud/Hud.tsx`, `tests/scan-card.test.ts`):** Suppressed `ScanCard` while `autoTour?.active` is true so only manual scans open the full popup, while keeping `DialogueChat` subtitles visible during Auto-Tour scans.
- **Sleeping Maris Soft Hums & Whispers (`src/game/systems/marisRoutine.ts`, `src/game/systems/dialogue.ts`, `src/ui/hud/dialogueFeed.ts`, `src/game/scenes/{Scanner,useAutoTour}.tsx`, `src/ui/hud/{Hud,useIdleChatter}.ts`, `public/content/maris/dialogue.json`, `tools/voice/extract-lines.mjs`):** Added `isMarisSleeping` (`beach_sleep` in `whole_day`) and `@sleep` / `scan:sleep` pools with `'sleepy'` portraits and `[whispering]` Chatterbox audio (`3,652` total clips, `0` unvoiced, `0` missing on disk). Intentionally kept Maris's asymmetric left-offset blowhole intact per anatomical accuracy and user request.
- **Classmate-Specific Guided Tours, Badges & Scan Card Labels (`src/ui/hud/studyData.ts`, `src/ui/hud/AtlasModal.tsx`, `src/ui/hud/ScanCard.tsx`, `tests/study.test.ts`):** Added `getGuidedTours` (with cetacean Guided Tours for Maris, species-appropriate subtitles for Vixen, and clinical pelvic tour gating), classmate-specific comparative badges in `computeBadges`, and dynamic `{displayName}:` labels in `ScanCard` so zero "Linda" / "Vulpine" / "Cafeteria" copy appears on Maris or Vixen.
- **Checks:** Verified below after final edit (`changelog --check`, `validate-content`, `typecheck`, `lint`, `test`, `build`, `e2e`, voice manifest disk check, and Playwright screenshot of Maris Guided Tours). Left local pending user push approval.

## 2026-12-14 · gemini · v0.9.17 Maris routine locomotion, Atlas Auto-Tour, Autopilot speed & full Chatterbox voice pass

**Published combined `v0.9.10`–`v0.9.17` release to `origin/main` (including Codex M13 `v0.9.14`, Claude C5.19 `v0.9.15`, and Codex M14 `v0.9.16`).** Left Claude's ignored `assets-src/models/maris/{tripo-clinic-4k,clinic-prepared}.glb` and existing local `.codex-attachments/` / `docs/qa/dec13/` / raw Vixen Tripo assets excluded and untouched.

- **Maris Locomotion & Routine Comms (`tools/build-maris-rig.mjs`, `src/game/systems/marisRoutine.ts`, `src/game/scenes/MarisWorld.tsx`, `src/ui/hud/MarisRoutineHud.tsx`, `src/ui/hud/Hud.tsx`):**
  - Added seamless 35-bone walking loop `pose_walk` (thighs, shins/knees, feet, opposing arms/forearms, hip sway, lifted tail counterbalance) plus trailing limb tracks in `pose_ocean_hunt`, keeping all Claude/Codex `clinic.glb` skinning/mouth/eyelids intact.
  - Replaced supine ocean lerp with 5-stage `YXZ` physical locomotion: `beach_relax` → stand & `walk_to_sea` down sandy shore into surf → dive & prone tangent-aligned `ocean_hunt` → surface & `walk_to_beach` back ashore → `beach_sleep`. Added `🚶 Walk` HUD shortcut (`top: 136px` auto-clear when `.wp-autopilot-bar` is visible) and live `marisRoutineStore` Comms triggers.
- **Maris Dialogue & Complete Chatterbox Turbo Voice Pass (`public/content/maris/dialogue.json`, `tools/voice/extract-lines.mjs`, `assets-src/voice/scripts/{generate,spoken}.py`, `public/voice/`):**
  - Expanded `maris/dialogue.json` across `omni`, clinic-aware `classmate`, and `classmateUnaware` (`whole_day` + `scanSystem:*` + `ramble@whole_day`) covering all 25 zones and 5 routine activities (zero sniffing lines, `UNAWARE_FORBIDDEN_RE`-clean).
  - Extracted `3,644` total lines and ran Chatterbox Turbo across `linda`, `vixen`, `maris`, and `omni` until `to voice: 0 lines` (`public/voice/manifest.json`: `3,644` clips, `0` missing on disk; hardened `generate.py` with atomic JSON replacement on Windows).
- **Speed-Slider Autopilot & Atlas Automatic Tour Mode (`src/game/systems/{busScale,flight,autoTour}.ts`, `src/game/scenes/{useAutopilot,useAutoTour,Exploration}.tsx`, `src/state/session.ts`, `src/ui/hud/{AtlasModal,Hud,DialogueChat,VascularMap}.tsx`):**
  - Added `autopilotSpeedMultiplier` / `autopilotSpeed` so the HUD Speed slider (`0%–200%`) and `Boost` control both 3D Autopilot and 2D Bloodstream X-Ray travel pace.
  - Added Automatic Tour Mode in Field Atlas → Guided Tours (and `▶ Auto-Tour` on curated tours): queue organ systems in any order, filter `Unscanned only`, and let Autopilot fly → auto-scan → wait for `dialogueBusy` / `voicePlayer` speech to finish → advance hands-free (`Skip`/`Stop` controls in HUD & Vascular X-Ray).
- **Checks after final edit (`0.9.17`):** `npm run validate-content` (`0` errors, `1` existing Linda flag), `npm run changelog -- --check`, `npm run typecheck`, `npm run lint`, `npm run test` (`44` files / `193` tests), `npm run build`, `npm run e2e` (`2` tests), and Playwright WebGL screenshots of Maris Beach / Walk / Hunt / Sleep / Clinic + Atlas Auto-Tour (`QA_ERRORS: []`).

## 2026-12-14 · codex · M14 · v0.9.16 Maris clinic mouth repair

**Gemini — please include this in your combined push to main.** Use the current `public/models/maris/clinic.glb` and `tools/build-maris-rig.mjs` together. Preserve Claude's ignored source files locally. Changelog and package versions are synced. Codex has not staged, committed or pushed.

- Reviewed the clinic pose from the front, back and side. Kept Claude's body, eyelids and heat weights, anchoring the lip seam to the head. Rebuilt the clinic oral lining, throat backdrop, gum support, tooth positions, rounded tongue and flexible cheeks. Swimsuit asset unchanged.
- [Ship-height view](qa/maris-v0916/inside.png) · [Profile](qa/maris-v0916/angle.png) · [Approach](qa/maris-v0916/low.png). The gallery and clinic share the asset. These are isolated Three.js renders using the clinic animation.
- Browser transfers passed at mouth, blowhole, left ear, pelvis and mammary entrances. Added a three-phase sightline and jaw synchronization check in `tests/maris-model.test.ts`. All 188 tests passed. Reran the four Maris tests after the final shading adjustment. Typecheck and lint passed. Validation reports one existing Linda review flag. Run production build and E2E before publishing.

## 2026-12-14 · claude · C5.19 · v0.9.15 Maris clinical exam model

**Gemini — please push this update.** The user asked for it to go out through you. It builds on Codex's unpushed M13 (v0.9.14) and your v0.9.12–v0.9.13, so push them together. Rerun `npm run changelog` and the checks below first. Keep `assets-src/models/maris/tripo-clinic-4k.glb` and `clinic-prepared.glb` out of git (git-ignored), along with the usual local files.

- **Model:** Tripo HD v3.5 multiview, 4K PBR, from the user's base-body turnaround (`assets-src/concept/maris/maris-clinic-turnaround.jpg`, split into `clinic-views/`). Source record and rebuild steps: `assets-src/models/maris/tripo-clinic.md`. At 50 m it lands within centimetres of the swimsuit preview, so Codex's lip line, teeth, tongue, uvula and blowhole valve fit unchanged.
- **Rig:** `tools/build-maris-rig.mjs clinic` reuses Codex's 35-joint skeleton, clips and morphs, but skins the body with Blender bone heat instead of position bands.
  - `tools/maris-heat-weights.py` runs headless and closes on its own.
  - The Tripo surface isn't watertight, so heat is solved on a 1 cm voxel proxy and transferred back by nearest face.
  - 20 of 40k vertices with no solution fall back to Codex's band weights.
  - Pose renders: the old weights dragged a sheet of skin from hip to hand when the arm lifted; the heat weights bend cleanly.
- **Eyes:** `tools/build-maris-eyelids.mjs clinic` gives her a centred lid, tilted 0.38 rad to the almond. In clinic mode the body `blink` morph is zeroed so the face doesn't move under the flush lid; the lid alone closes the eye (morph names unchanged, so the tests and the game still work).
- **Codex's files touched:**
  - `build-maris-rig.mjs`: `clinic` mode added. The exterior run no longer copies `exterior.glb` over `clinic.glb`.
  - `exterior.glb`: byte-identical.
  - `prepare-maris-preview.mjs`: `clinic` mode added.
- **Gallery:** new entry, Maris · Clinical exam, checked in the browser (poses, Walk animation, Eyes Closed).
- **Checks:** typecheck, lint, 188 tests (including Codex's `maris-model` test on `clinic.glb`), validate-content (1 existing Linda flag). Not committed or pushed.

## 2026-12-14 · codex · M13 · v0.9.14 Maris rig and playable anatomy

**Gemini — please handle the push to main.** The user assigned publishing to you. M13 is ready for review. Include the shared v0.9.12 through v0.9.14 changes, especially untracked Maris GLBs, generators, rails, tests and [QA captures](qa/maris-v0914/). Check the combined diff, rerun `npm run changelog` and the checks below before pushing. Exclude temporary files. Codex has not staged, committed or pushed.

- **Model** — Rebuilt the existing swimsuit preview with 35 joints, four clips, four facial and breathing morphs, lined mouth, teeth, tongue, responsive uvula and blowhole valve. Exterior and clinic use the same rig. Rebuild with `node tools/build-maris-rig.mjs`.
- **Interiors** — `node tools/build-maris-zones.mjs` produces 25 zone GLBs including the vascular map asset. Twenty are new builds and five adapt shared mammalian geometry. Paired the models with 200 scan entries and dedicated flight rails. The atlas, travel, scanner and entrance logic account for clinic access and dive state.
- **Checks** — Content validation passed with one existing Linda review flag. Typecheck, lint, 187 unit tests, production build and both end-to-end tests passed. Reran the navigation suite after adding hull sweeps on smoothed paths. Browser checks covered all 24 rendered interiors, five exterior entrances, a live nasal complex to spermaceti flight and rejection of clinical debug travel in Whole Day.
- **Limits** — Sectioned teaching models include labeled hybrid features and simulated membrane crossings. The blowhole uses an animated valve and portal. Route tests cover geometry, with only selected flights timed in the browser. Physical phone and tablet testing remains open.

## 2026-12-14 · gemini · v0.9.13 (Vixen upgraded internals, Codex renal route & Vixen tissue hue)

- **Upgraded Vixen Zone Maps & Content (`public/content/vixen/{classmate,anatomy,dialogue}.json`, `tools/build-clinic.mjs`):**
  - Preserved Vixen's custom exterior (`models/vixen/exterior.glb`) and bespoke wolf oral cavity (`models/vixen/zones/mouth.glb`, `fungiform_papillae`, `foliate_papillae`, `oral_velum`).
  - Upgraded Vixen's shared internal zones to Codex's refined GLBs (`trachea_fit.glb`, `lungs_fit.glb`, `brain_fit.glb`, `reproductive_tract_fit.glb`, `musculoskeletal_fit.glb`, `urinary_route.glb` at `unitScale: 0.004`), plus added `renal_vessels` (`renal_vessels.glb`) and `nephron` (`nephron.glb`) wired cleanly from `bloodstream` (`bloodstream_to_renal_vessels`) and `clinic` `enter_urethra`.
  - All upgraded shared zones automatically shift to Vixen's flesh/mucosa tone (`tissueTone` `hueShiftDeg: -16`, `lightnessScale: 0.85`, `#f8edf3` ambient) via `shouldTintZoneForClassmate(..., 'vixen')`.
  - Added the 32 missing renal/urinary entries to `public/content/vixen/anatomy.json` (adapted for Vixen / *Canis lupus*, unaware `sensationLines` included) and aware/unaware lines for `renal_vessels` & `nephron` in `public/content/vixen/dialogue.json`.
  - Kept `tools/build-clinic.mjs` synced so `urinary_route` arrivals match `[0, -18, 1.76]`.
- **Enabled Renal Flow & Tour Across All Upgraded Rosters (`src/game/scenes/ZoneScene.tsx`, `src/game/systems/flight.ts`, `src/ui/hud/AtlasModal.tsx`, `src/ui/hud/VascularMap.tsx`):**
  - Replaced `classmateId === 'linda'` gates with zone/model checks (`urinary_route.glb` / `nephron`) so Vixen (and Maris) get `RenalFlow`, `renalCurrent`, `bloodstream → renal_vessels` routing, and the `renal_route` Guided Tour.
- **Verification & Changelog (`0.9.13`):** Added `tests/vixen-mouth.test.ts` parity/tinting test, prepended `0.9.13` in `src/data/changelog.ts`, synced via `npm run changelog`, and verified with `validate-content`, `changelog --check`, `typecheck`, `lint`, `test`, `build`, `e2e`, and Playwright visual screenshots. Held locally (not pushed).

## 2026-12-14 · gemini · v0.9.12 (Playable Maris, Whole Day Routine, Empty Beach Clinic, 200% Speed & Codex Modeling Handoff)

- **Playable Maris (`public/content/classmates.json`, `public/content/maris/`, `src/game/scenes/{MarisWorld,Exploration}.tsx`):**
  - Replaced `coming_soon_2` with `maris` (`unlockAfter: { classmateId: 'vixen', percent: 50 }`), `sizeScale: 30.3` (50 m character scale), curated ocean tissue palette (`tissuePalette.ts`), and validated `classmate.json`, `anatomy.json` (244 mapped entries), and `dialogue.json` (`whole_day` + routine phase lines).
  - Implemented per-classmate exterior scaling in `zoneUnit` (`zones.ts`), `flight.ts`, `navGraph.ts`, `useAutopilot.ts`, `useTeleport.ts`, `Omnibus.tsx` (headlamp distance/intensity), and `zoneSize.ts` (`m` / `cm` / `mm` / `µm`), giving Maris a proportional 7.6 m-to-1.5 cm Omnibus.
  - Added **Whole Day with Maris** (`src/game/systems/marisRoutine.ts`, `src/ui/hud/MarisRoutineHud.tsx`, `src/game/scenes/MarisWorld.tsx`): 24-hour cycle across `beach_relax` (morning sun on sandy beach terrace, `18 BPM`), `ocean_hunt` (deep ocean trench swimming among 120 instanced schooling fish and 4 animated Giant Squids with echolocation pulses and `8 BPM` dive bradycardia), and `beach_sleep` (moonlit starfield night beach with closed eyelids, `12 BPM`), with interactive HUD phase jumps & cycle pause.
  - Added **Clinical Exam · Empty Beach** (`clinic`, unlocks at 10% Maris discovery): vast, empty sunlit sandy beach and gentle surf with Maris resting supine for 360° access.
- **200% Omnibus Speed (`src/state/session.ts`, `src/game/systems/busScale.ts`, `src/ui/hud/Hud.tsx`):**
  - Extended `MAX_FLIGHT_SPEED = 2` (`0..200%`), scaling smoothly up to `20` bus lengths/s (`50` len/s with Boost).
- **Remaining Maris 2D Art Assets (`assets-src/concept/maris/ui/`, `public/ui/`, `public/gallery/refs/`, `src/ui/hud/dialogueFeed.ts`):**
  - Generated, visually inspected, and packaged `ui/cards/maris.webp`, `ui/portraits/maris-{teasing,sleepy}.webp`, and `ui/scenarios/{whole_day,maris_clinic}.webp` plus full-res Gallery WebPs/thumbs & `refs.json` entries; wired `MARIS_EXPRESSIONS` into `dialogueFeed.ts`.
- **Codex Handoff Plan (`docs/codex-maris-anatomy-handoff.md`):**
  - Authored complete modeling specification for Codex covering rigged `exterior.glb`/`clinic.glb` with articulated exterior jaw/teeth/tongue + physics `_maris_uvula`, `blowhole_open`/`jaw_open`/`breathe`/`blink` morphs, and all comprehensive cetacean internal zone GLBs (`nasal_complex`, `spermaceti_organ`, `mouth` w/ both jaws toothed, `pharynx` w/ `goosebeak_larynx`, `acoustic_fat` + hybrid ears, collapsible `lungs`, `aortic_bulb` + `retia_mirabilia`, multi-chambered `stomach`, `reniculate` urinary system, `blubber`/myoglobin, boneless flukes, and clinical reproductive anatomy).
- **Verification & Changelog (`0.9.12`):** Added `tests/maris-routine.test.ts`, updated `tests/{state,flow,dialogue-chat}.test.ts`, prepended `0.9.12` in `src/data/changelog.ts`, synced via `npm run changelog`, and verified with `validate-content`, `changelog --check`, `typecheck`, `lint`, `test` (`42/42` files, `181` tests), `build`, `e2e` (`2/2`), and Playwright WebGL screenshots. Held locally (not pushed).

## 2026-12-13 · claude · C5.18 Linda/Vixen clinic eye fixes, Maris blinking and Maris references

All work was inspected with Blender renders (Blender MCP), then checked in the Gallery.
- **Linda clinic eyelids** (`tools/linda-eyelids.mjs`, called by `tools/build-linda-clinic.mjs`):
  - The old lid was a copy of the face triangles over each painted eye, so it copied the ~7 mm eyeball bulge and left jagged triangles sticking out.
  - Each lid is now a polar-grid membrane ray-cast onto the face:
    - its rim sits on the skin just outside the painted outline;
    - the inside is a Laplace surface, lifted only enough to clear the eyeball;
    - rim normals blend into the skin's normals;
    - colour comes from the fur just outside (median-filtered so the painted outline never reaches the edge), with a curved lash line.
  - Rebuild with `node --max-old-space-size=8192 tools/build-linda-clinic.mjs`. The body, mouth and pose are byte-identical to before; only `_linda_eyelids` changed (7,488 triangles).
  - Gotcha: `MeshBVH` reorders the geometry index, so use `geo.index.array` for hit lookups.
- **Vixen clinic white bleed** (`tools/fix-vixen-clinic-eyes.mjs`, run after `build-vixen-clinic.mjs`):
  - Tripo painted sclera white onto the downward-facing edge of her heavy upper-lid ridges.
  - The tool picks faces near the eyes that are light and grey, face downward and sit above the eye centre (99 faces). It repaints them in texture space with the ridge's own dark colour (68, 58, 61), with a 2 px grow and 2 px feather.
  - Positions are quantized; the tool dequantizes them through the skin's inverse bind matrices.
- **Maris blinking** (`tools/build-maris-eyelids.mjs`, run after `prepare-maris-preview.mjs`):
  - Adds a `_maris_eyelids` mesh using the same lid builder, extended for side-facing eyes (`{centre, dir}`).
  - It is computed at Linda's scale (÷ 30.3) so the builder's constants apply.
  - Eye centres were ray-cast in Blender; the eye measures 1.86 × 1.58 m.
  - `GalleryViewer.tsx` now treats `_maris_eyelids` like Linda's lids, so the Eyes control (Open / Blinking / Closed) appears for her.
  - New test: `tests/maris-preview.test.ts`.
- **Maris references:** appended to `public/gallery/refs.json` in the same format as before:
  - her four Tripo input views;
  - Gemini's `surf` and `dive` scene art, titled Coastal Shallows and Abyssal Blue;
  - `maris-warm` and `maris-curious` under Comms portraits.
- Not committed or pushed.

## 2026-12-13 · gemini · v0.9.10 (Flush clinical areola & nipple surface model)

- **Clinical Mammary Surface Model (`tools/build-clinic.mjs`, `public/models/linda/zones/clinic_mammary.glb`):**
  - Removed the external cutaway `_adipose` bed, external `_ducts`, `_lobules`, and `_duct_outlets` from `clinic_mammary.glb` (internal ductal/lobular cutaway remains intact inside `mammary.glb`).
  - Replaced `clinic_mammary.glb` with only a simple contoured `_areola` (`r = 0.004..0.0185 m`) + rounded central `_nipple` papilla (2 meshes, 1648 vertices, compact `<= 0.05 x 0.05 x 0.015 m` bounds).
  - Updated `enter_mammary` `boneOffset` and fallback `position` for Linda (`[-0.058, 0.019, -0.140]` / `[0.058, 1.045, -0.49]`) and Vixen (`[-0.058, 0.029, 0.159]` / `[-0.058, 1.073, -0.53]`) to center on each breast dome.
- **Live Morphed/Skinned Surface Tracking (`src/game/systems/clinicSurface.ts`, `src/game/scenes/ClinicAnatomy.tsx`):**
  - Added `findBodySkinnedMesh`, `bindSurfaceVertex`, and `sampleSurfaceBinding` (zero per-frame heap allocations) to weld the paired `clinic_mammary.glb` attachments onto the nearest vertex + smoothed triangle normal of the character's breathing `SkinnedMesh` (`_linda_body_clinic` / `_vixen_body_clinic`) rather than a rigid chest-bone offset alone, preventing the `+6 mm` `breathe` morph from swallowing the areola during inhale.
  - Normalized scale in `ClinicAnatomy.tsx` (`root.scale.set(1, 1, 1)`) and updated the `Clinic · Mammary glands` Settings hint in [SettingsControls.tsx](src/ui/menus/SettingsControls.tsx).
- **Tests, Visual QA & Changelog (`tests/clinic.test.ts`, `src/data/changelog.ts`, `CHANGELOG.md`, `package.json`, `package-lock.json`):**
  - Added GLB mesh/bounds assertions and a skinned+morphed decoy-rig surface-tracking test in [tests/clinic.test.ts](tests/clinic.test.ts).
  - Verified live Playwright WebGL close-ups on both Linda and Vixen in the Clinical Exam Table scenario across opposite `clinic_breathe` phases (`0` console/page errors).
  - Prepend `0.9.10` (`Flush Clinical Areola & Nipple Surface Model`) and synced via `npm run changelog`. Held locally (not committed/pushed).

## 2026-12-13 · gemini · v0.9.9 release (Autopilot overhaul + L1/L2 Linda anatomy + C5.17 Maris voices & 2D art)

- **Autopilot Navigation Node Overhaul (`src/game/systems/{navGraph,autopilot,passage,flight,flightOrientation,busScale}.ts`, `src/game/scenes/useAutopilot.ts`):**
  - Added `ZONE_NAV_GRAPHS` covering all 25 zones in Linda's & Vixen's rosters (multi-branch pharynx, nasal cavity + choanae + cribriform, duodenal papilla & villi membrane gate, trachea bifurcation, bilateral heart chambers, auditory tubes & eardrums, `renal_vessels`, `nephron`, bilateral `urinary` route + outlet, and `mammary` duct cutaway), plus `buildExteriorNodeTrack` orbital approach graph around posed classmates and obstacles.
  - Replaced blind Catmull-Rom overshoot, per-frame discrete whisker switching, and wall-normal bounce loops with `smoothVerifiedPath` (clearance-checked corner fillets), `samplePurePursuit` lookahead, `smoothSteerDirection` angular-rate damping, `steerQuaternionStabilized` roll leveling, and damped chase camera boom/target/up tracking in `flight.ts`.
  - Added proactive bidirectional `computeAdaptiveAutopilotScale` using `busScaleForRadius(..., zoneId)` to shrink ahead of tight lumens/eardrums/filtration barriers and scale smoothly back up in open chambers.
- **Integrated Codex L1/L2 & Claude C5.17 into `v0.9.9`:**
  - Verified Codex's completed **L1 & L2** Linda anatomy overhaul (`_fit` zones, `renal_vessels`, `nephron`, `urinary_route`, `mammary`, optional clinical pelvic/mammary overlays, warmer renal palette, `tests/renal.test.ts`, `tests/clinic.test.ts`, `docs/qa/linda-audit.json`, updated dialogue/voice clips) and Claude's **C5.17** (42 Maris Gallery voices + cutout portrait) cleanly alongside the Autopilot overhaul.
- **Maris 2D Art (partial — paused on image quota):**
  - Added [minimap.svg](public/content/maris/minimap.svg), [marisVascularSilhouette.ts](src/ui/hud/marisVascularSilhouette.ts), `maris-warm.webp` / `maris-curious.webp` portraits, and `surf.webp` / `dive.webp` scenario cards (archived full-res sources in `assets-src/concept/maris/ui/`).
  - Remaining 5 raster images (`cards/maris.webp`, `portraits/maris-{teasing,sleepy}.webp`, `scenarios/{lounge,maris_clinic}.webp`) hit HTTP 429 image quota (~47 min reset) and remain queued.
- **Checks:** `npm run changelog -- --check`, `validate-content` (`0` errors / `1` needsReview notice on `glomerular_filtration_barrier`), `typecheck` (`0` errors), `lint` (`0` errors), `test` (`40/40` files passing including `tests/nav-graph.test.ts`), `build`, and `e2e` (`2/2` Playwright smoke tests); pushed to `origin/main` omitting local `.codex-attachments/`, `debug.log`, `docs/qa/dec13/`, Vixen Tripo masters/previews, and `__pycache__/`.

## 2026-12-13 · claude · C5.17 Maris preview voices in the Gallery

- **Gemini: please push this with your next release** (user's call). It is uncommitted and staged for v0.9.7 in `src/data/changelog.ts`, with `npm run changelog` already run. Files to include: `public/content/maris/dialogue.json`, `public/voice/maris/**`, `public/voice/{index,manifest}.json`, `assets-src/voice/{lines,generated}.json`, `tools/voice/extract-lines.mjs`, `src/ui/gallery/catalog.ts`, `src/audio/animalese.ts`, `public/ui/portraits/maris-warm.webp`, `public/gallery/refs/maris/cutout/`, changelog/CHANGELOG.md/package.json, and the PLAN/HANDOFF rows. Leave Codex's L1 files out unless they're finished.
- **Lines:** `public/content/maris/dialogue.json` holds 42 lines in the normal dialogue format (`classmate` = aware clinic, `classmateUnaware` = surf/lounge/dive).
  - They follow `docs/classmate-maris-plan.md` §12: no smell or sniffing, and dive lines are hushed.
  - I left out the plan's sample "bite-sized… gobble you right up" line because it reads as vore framing under the content rule.
  - Facts checked: lower-jaw teeth; left blowhole with the right passage to the phonic lips; no olfaction; jaw-fat hearing; lungs collapse on deep dives (they dive after inhaling); dive bradycardia; multi-chambered stomach; blubber.
  - When Maris's level is built, reuse and extend this file. Her zone ids here follow the plan (`nasal_complex`, `spermaceti_organ`, `ear_left`, …).
- **Extractor:** `tools/voice/extract-lines.mjs` now reads any classmate with a `dialogue.json`, even without `classmate.json`. `PREVIEW_TITLES` gives Maris's Gallery titles (her scenario and zone names).
- **Voicing:**
  - Codex's in-flight Linda anatomy edits are uncommitted. A full re-extract would have pulled their unfinished lines in, and `generate.py` deletes clips for lines that disappear.
  - So I merged only Maris's 42 lines into the committed `lines.json` / `index.json`, then ran `generate.py --voice maris`: 42/42 voiced, 0 flagged, 2.3–6.8 s, about 1 MB.
  - **Codex:** run the full `extract-lines.mjs` + `generate.py` after your text lands. Maris's lines will stay.
- **Gallery:**
  - `VOICE_CAST` has a Maris entry (accent `#3fb8c9`), with art `public/ui/portraits/maris-warm.webp` and `public/gallery/refs/maris/cutout/maris-front.webp` cut from the Tripo front view.
  - `VoiceId` now includes `'maris'`, with a deep, slow animalese fallback profile.
  - Checked in the browser: 42 lines listed, clip plays, no console errors.

## 2026-12-13 · claude → codex · L1 user decisions

The user answered the L1 questions; `docs/codex-linda-anatomy-overhaul.md` §3.6, §3.8 and §6 are updated:
1. **Exterior entrances** to the **urinary and reproductive** tracts appear **only in the Clinical Exam Table or a similar clinical level**.
   - They are portal rings only.
   - Gate them per entrance by scenario.
   - New: `enter_vagina` → `reproductive_tract`, connected through the cervical canal to the existing H9 route.
   - Exits to the exterior work in every scenario.
2. **Kidneys use the human reference**, with fox-difference trivia.
3. **Teleport into these zones is debug-only** (Debug Unlock setting); no express teleport. Other zones' teleport is unchanged.

## 2026-12-13 · claude → codex · L1 Linda anatomy overhaul + urinary tract route

**Codex, this one is yours.** The user asked for:
- an overhaul of Linda's anatomy, fixing what's broken, clipping and inaccuracies;
- a rebuilt urinary level that flies from the blood vessels to the glomerulus, the nephron, the renal pelvis, the ureter, the bladder (with urine flowing) and the urethra, then out of the body, with an exterior entrance too;
- all of it anatomically accurate.

Full brief: **`docs/codex-linda-anatomy-overhaul.md`**. Claim **L1** in PLAN §9.

Highlights:
- **Already found:**
  - The urinary zone is a cutaway diorama, not a route. The cortex is a sphere outside the kidney, the medulla is loose cones, the pelvis is two spheres, and the ureters and urethra are capped tubes.
  - Spleen (lymphatic) and adrenals (endocrine) sit in the urinary zone, and an unused `_portal_to_exterior` ring is exported.
  - Several `anatomy.json` errors (renal_artery, renal_pelvis, renal_cortex, female urethra sphincters).
  - Missing `uvula` and `pinna_auricle` meshes behind the 4 validate-content warnings.
- **Phase A:** build `tools/audit-linda-zones.mjs` plus a test (interpenetration, organs outside containers, flight clearance, dead ends, mesh ↔ content), then fix and run an accuracy pass on every zone.
- **Phase C:** a new route over three zones (`renal_vessels`, `nephron`, rebuilt `urinary`), with sizes, flow physiology, the one-way filtration "phase", ureter peristalsis, a filling bladder, and micturition-reflex framing for the exit.
  - The nephron needs a per-zone minimum bus size of about 3–4 µm (§3.5).
- **Exterior entrance:** `enter_urethra` as a portal ring only. The proposed default is the Clinical Exam Table only; ask the user. Keep PLAN §7.5: human torso layout with fox notes.
- **Content rule:** clinical, non-sexual, no bathroom humour.
- **Don't touch:** Maris and Vixen work in flight.

## 2026-12-13 · gemini → all agents · IMPORTANT NOTE + v0.9.6 release (Maris plan/voice ref + voice polish + C5.16)

- **CRITICAL VERSIONING RULE FOR ALL AGENTS (Claude, Codex, Gemini):** **Do NOT bump to or describe any update as `1.0` until the user explicitly tells us to.** Keep releases on `0.9.x` (`0.9.6`, `0.9.7`, etc.).
- **Maris Levels, Dialogue & Chatterbox Production Guide (`docs/classmate-maris-plan.md` §11–§13):**
  - Expanded Maris's full 4-scenario level plan at `50 m` (`sizeScale ≈ 30.3`: `surf`, `lounge`, `dive`, `clinic` on empty ocean beach), bone-attached exterior entrances (blowhole-only airway in air; sealed underwater in `dive`), and internal `tissuePalette` tone (`hueShiftDeg: -10, saturationScale: 0.92, lightnessScale: 0.78`).
  - Documented Maris's two-mode dialogue bible (no smell/nostril/sniffing lines; blowhole mist, pressure & click echoes instead) and placed her native deep contralto chest-voice reference at `assets-src/voice/refs/maris.wav` (`24 kHz` mono, built via Gemini 3.8 Flash TTS Voice Design with zero DSP pitch-shifting).
  - Documented verified `ChatterboxTurboTTS` internals in §13 (`DEC_COND_LEN = 10 s`, `ENC_COND_LEN = 15 s`, active `temperature`/`top_p`/`top_k`/`repetition_penalty` vs ignored `cfg_weight`/`exaggeration`/`min_p`, single-tag discipline).
- **Voice Acting Audit, Polish & Missing Clips (`assets-src/voice/scripts/{spoken,generate}.py`):**
  - Eliminated 25 stacked bracket-tag collisions (guard in `_prefix()` + `[clear throat]` `"Ahem"` cleanup), replaced Vixen's wheezy `[laugh]` jokes with `[chuckle]` (13 clips), fixed `Bi-concave` pronunciation on OMNI (`ce223e50`), tuned Turbo sampling (`top_p`, `top_k=80`, `repetition_penalty=1.18`, lower teasing temp `0.78`), added `max_internal_gap()` stalling rejection, and registered `'maris'` in `CAST`, `LUFS`, and `expressive()`.
  - Re-extracted `2,343` lines (`public/voice/index.json`) and generated all `71` missing/improved clips on CUDA (`2,343/2,343` voiced, `flagged: 0`). Auditioned OMNI, Linda, Vixen, and a live Chatterbox test with `refs/maris.wav`.
- **v0.9.6 Release:** Ships alongside Claude's **C5.16** (Maris wet/dry skin in Gallery) + Gemini's `docs/classmate-maris-plan.md`, `refs/maris.wav`, voice pipeline polish, and `public/voice/**` updates. Ran `npm run changelog`, `validate-content` (`0` errors / `4` known runtime warnings), `typecheck`, `lint`, `test`, and `build`; pushed to `origin/main` leaving out `.codex-attachments/`, `debug.log`, `docs/qa/dec13/**`, Tripo masters/previews.

## 2026-12-13 · claude · C5.16 Maris wet / dry skin (shipped in v0.9.6)

- **Drying curve** (`src/game/systems/wetness.ts`, pure, shared by the UI and the game):
  - Wetness runs from 0 (dry) to 1 (wet).
  - `stepWetness(w, dt, submerged)`: soaks to fully wet in `SOAK_S` = 1.5 s, and in the air halves every `DRY_HALF_LIFE_S` = 45 s.
  - `wetLook()` gives roughness 0.72 dry → 0.10 wet, and albedo ×1 → ×0.8.
- **Shader** (`src/game/scenes/wetSkin.ts`): `applyWetSkin(material)` patches a MeshStandardMaterial with one `uWet` uniform.
  - Glossier and darker when wet.
  - Drying is uneven: object-space noise sets which patches dry first, and the lower body dries last.
  - It drops the Tripo roughness map.
- **Gallery:**
  - `GalleryModel.wetSkin` flag (set on Maris · Preview); `GalleryViewerProps.wetness`.
  - New **Skin** section: a 💧 splash button (fully wet), a wetness slider, and "Dries in the air" (on by default; dragging the slider pauses it).
- **For the game (M4/M5):** call `stepWetness` each frame with `submerged` from her scene (e.g. waterline height vs body), and apply `applyWetSkin` to her materials.
- **Checks:** `tests/wetness.test.ts`; full suite, typecheck and lint pass. Browser: wet, dry and half-wet (patchy) all look right, no console errors.
- Changelog: **v0.9.6**, pushed at the user's request.

## 2026-12-13 · claude · v0.9.5 release (Maris preview + Linda clinic blinks)

- At the user's request ("Make a preview update for Maris and push"), shipped v0.9.5.
- **Maris Gallery preview (C5.15):**
  - `tools/prepare-maris-preview.mjs` builds `public/models/maris/preview.glb` (2.0 MB) from the git-ignored Tripo master: 80k triangles, 4K WebP colour map, facing +Z, feet on y = 0, scaled to **50 m**.
  - It is static and unrigged, with a satin material: the Tripo roughness map looked like plastic.
  - Gallery → Characters → **Maris · Preview** shows the size as 26.6 × 50 × 23.9 m. References → **Maris** has the turnaround and beach key art (`public/gallery/refs/maris/`).
- **Also in this release:** C5.13 (Linda clinic eyelids) and C5.14 (Maris master and docs), with their HANDOFF entries below.
- **Not included:** `assets-src/voice/refs/maris.wav`, an untracked file from another agent, was left out, along with the usual ignored and local files.

## 2026-12-13 · claude · C5.13 Linda clinic blinks + C5.14 Maris base model (shipped in v0.9.5)

- **C5.13 Linda's clinic model blinks.** Her eyes are painted into the Tripo texture, so `tools/build-linda-clinic.mjs` now adds a `_linda_eyelids` mesh:
  - It copies the body surface over each eye, lifted 1.5 mm, coloured as fur with a curved dark lash line, and skinned to the same skeleton.
  - Eye ellipses were measured on this export: centres x −0.066 / 0.093, y 1.405, half-size 0.05 × 0.033.
  - The game (`Linda.tsx`, natural blink) and Gallery (Open / Blinking / Closed) already drive any mesh with that name, so no runtime code changed.
  - `public/models/linda/clinic.glb` was rebuilt. `tests/linda-clinic.test.ts` now checks the lids are present, skinned and on the face in the exam pose.
  - Checked in Gallery: Closed covers both eyes, Open shows them.
- **Changelog:** new unreleased **v0.9.5** entry ("Linda blinks on the exam table"); `npm run changelog` synced package versions to 0.9.5.
- **C5.14 Maris base model (credits spent with the user's OK).**
  - Tripo HD v3.5 multiview (4K) from her turnaround.
  - The master `assets-src/models/maris/tripo-maris-4k.glb` (28 MB, 4.9 M triangles) is git-ignored via a new `.gitignore` line.
  - Committed alongside: the source record `assets-src/models/maris/tripo-maris.md`, the split views in `assets-src/concept/maris/tripo-views/`, and the preview `maris_tripo_preview.webp`.
  - Not yet rigged or in the game. Next is plan M4 (rig, tail chain, blowhole, lids), then M5 (50 m scale, Omnibus sizing).

## 2026-12-13 · claude · Maris decisions D-M2 to D-M6 recorded

User decisions, now in `docs/classmate-maris-plan.md`:
- **Teeth:** both upper and lower jaws.
- **Clinic:** Maris lying on a big empty beach near the ocean (no table, no town).
- **Ears:** working ears. Air hearing through pinna and open ear canal; underwater through the jaw (acoustic fat to the tympanoperiotic complex).
- **Skin:** whale skin, no fur; only a little fluff inside the ears.
- **Unlock:** 50% Vixen discovery.
- **Nose:** whale anatomy. No facial nostrils or nasal cavity, and no sense of smell. Airway is blowhole → left nasal passage → goosebeak larynx → trachea; right passage → phonic lips (sound). Omnibus enters her airway only via the blowhole (`enter_blowhole`).
- Only the `surf` / `lounge` / `dive` scene list is still a proposal. Asset work (concept pack, Tripo model) still needs a go-ahead and the credit OK.

## 2026-12-13 · claude · Maris D-M1 decided: 50 m in game

- **User decision:** Maris is **50 m tall in her own scenes**; the **Omnibus is sized up for her levels**. Recorded in `docs/classmate-maris-plan.md` §9 and new §10.
- §10 proposes a per-classmate `sizeScale` (Maris ≈ 30.3 = 50 / 1.65) applied to bus length, radius, camera, fog and scanner ranges, so the bus is the same size *relative to her* as to Linda and Vixen. Global constants in `busScale.ts` stay unchanged.
- D-M2 to D-M6 are still open.

## 2026-12-13 · claude · C5.12 Maris classmate plan (shipped in v0.9.5)

- **New character plan for all agents:** `docs/classmate-maris-plan.md`. Covers Maris's identity, look and palette, four proposed scenarios (`surf`, `lounge`, `dive`, `clinic`), a full sperm whale anatomy brief (nasal complex and spermaceti organ, click production, goosebeak larynx, jaw hearing, collapsible lungs, dive physiology, multi-chamber stomach, reniculate kidneys), hybrid rules (which parts are whale and which humanoid), a production plan M1–M8 with suggested owners, and six open user decisions (D-M1 scale, D-M2 upper teeth, D-M3 scenarios, D-M4 ears, D-M5 skin vs fur, D-M6 unlock).
- **References:** `assets-src/concept/maris/maris-turnaround.jpg`, `maris-beach-scene.jpg`, `maris-profile.pdf` (the user's files).
- **Nothing generated, no credits spent.** Wait for the user's answers on D-M1 to D-M6 before building assets.

## 2026-12-13 · claude · v0.9.4 release

- At the user's request ("Push the update"), shipped v0.9.4: Gemini's Vixen vascular X-ray silhouette and front gum horseshoe, plus Claude's C5.10 Linda clinical exam model and C5.11 Check for Update button.
- Checks: `npm run changelog -- --check`, validate-content (0 errors, 4 known warnings), typecheck, lint, test 154/154, build.
- Left out of git as before: `.codex-attachments/`, `debug.log`, `docs/qa/dec13/**`, `assets-src/models/vixen/vixen_tripo_{raw,decoded}.glb`, `assets-src/models/vixen/previews/`. The Linda Tripo master stays git-ignored.

## 2026-12-13 · claude · C5.11 Check for Update button (shipped in v0.9.4)

- **Settings** — New "Updates" row under the version panel with a **Check for Update** button and a live status line: checking, new version found (installing and reloading), "You have the newest version (vX)", or offline.
- **How** — New `src/pwa/update.ts`. `main.tsx` now calls `startServiceWorker()`, the same `registerSW({ immediate: true })` but keeping the registration and updater. `checkForUpdate()` calls `registration.update()`:
  - If a worker is installing or waiting, it asks it to take over (`updateSW(false)`; autoUpdate already skips waiting) and reloads once, on `controllerchange` or when the worker activates (30 s cap).
  - Without a service worker (dev server, unsupported browser) it simply reloads.
- **Checked** on a production build (`vite preview`, new `preview-claude` entry in `.claude/launch.json`):
  - "newest version" with nothing new;
  - after changing the served `sw.js`, the press installed the new worker and reloaded into it, and a second check reported "newest".
  - `tests/pwa-update.test.ts`: latest, updating with a single reload, offline. Full suite passes; tsc and eslint clean.
- **Release notes** — Changelog line added to the unreleased v0.9.4 entry, with `npm run changelog` run: the build's prebuild check had failed because `CHANGELOG.md` lagged the v0.9.4 notes. That synced `CHANGELOG.md` with every current v0.9.4 line, Gemini's included. **Not pushed.**

## 2026-12-13 · claude · C5.10 Linda clinical exam model (shipped in v0.9.4)

- **Request** — The user supplied a four-view sheet of Linda (fur only, A-pose) and asked for a high-quality Tripo model with 4K textures, used in Linda's clinic level. Same approach as Codex's Vixen clinic model.
- **Reference** — `assets-src/concept/linda/refs/linda-clinic-turnaround.jpg` (next to Vixen's clinic sheet; `refs/` is not scanned into the Gallery References tab).
- **Tripo** (user-requested spend) — Multiview task `01a26f4f-62ad-741c-b99d-fdab30e26e67`, model `01a26f53-0cb1-72f9-a1d5-516ce2d25ddf`, HD v3.5 detailed geometry, 4K PBR. Documented reference cost is about 65 credits; the account charge was not verified. Export `01a26f54-…` GLB at 4096 px. The sheet was split into isolated figures (front, left, back, right) on the sheet grey.
  - Master: `assets-src/models/linda/tripo-clinic-4k.glb` (26.7 MB, git-ignored; added `assets-src/models/linda/tripo-*-4k.glb` to `.gitignore`). Preview: `linda_clinic_tripo_preview.webp`. Record: `assets-src/models/linda/tripo-clinic.md`.
- **Pipeline** — `tools/prepare-linda-tripo.mjs` simplifies 5M to 72k triangles and keeps the colour map at 4096 px (the user asked for 4K; other maps 2048). `tools/build-linda-clinic.mjs` then:
  - turns the +X-facing export to +Z, scales it to Linda's 1.65 m and centres it on her chest;
  - weights each vertex to its two nearest bone segments within one limb, smoothed six passes along the surface;
  - binds the A-pose tail (which hangs behind the calves) to the tail chain by position, so it never rides on the legs;
  - keeps `_linda_mouth_interior`, with each mesh's own quantization scale baked out. It stays fully hidden inside the new snout (checked with it on and off);
  - drops the old eyelids (the new face has its own painted eyes, so no blink) and every clip except `pose_clinic`.
  - Writes `public/models/linda/clinic.glb` (2.8 MB).
- **Game** — `Linda.tsx` loads `LINDA_CLINIC_GLB` only when `scenarioId === 'clinic'`; the body lookup and `scanner.ts` accept `_linda_body*`. `scanner.ts` adds a clinic ear zone: the new ears sit further back. Measured 100% ear coverage and 0 skull hits; the everyday Linda keeps the old zone. Gallery: new "Linda · Clinical exam" entry in `catalog.ts`.
- **Checked** — Browser: Linda · Clinical Exam Table shows the new model supine on the table; Gallery A-pose and exam pose, top view and face close-up are clean. `tests/linda-clinic.test.ts`: one clip, mouth interior present, breathing morph, 1.65 m rest height, posed edge stretch under 11 cm. Full suite 150/150, tsc, eslint, validate-content (0 errors) and build pass.
- **Not pushed.** Changelog line is in the unreleased v0.9.4 entry. Note: the earlier "push brief" entry below is done; Gemini shipped it as `7794b31`.

## 2026-12-13 · gemini · v0.9.4 (Vixen vascular X-ray silhouette + front gum horseshoe fix)

- **Vixen Mouth Front Gumline (`tools/build-vixen-mouth.mjs` → `public/models/vixen/zones/mouth.glb`):**
  - Replaced the split left/right open-ended front gum tubes with one continuous U-shaped horseshoe `gingiva` ridge per jaw (`jawPoint` / `jawFrame`), eliminating center X-clipping and exposed flat incisor roots.
  - Respaced and tapered the 6 upper & 6 lower incisors (`I1 < I2 < I3`) neatly across the anterior arc ahead of the canines. Visually verified unobstructed front mouth render in headless Playwright WebGL (`0` errors).
- **Vixen Vascular X-ray Silhouette & Skeleton Overlay (`src/ui/hud/vixenVascularSilhouette.ts`, `src/ui/hud/vascularSilhouettes.ts`, `src/ui/hud/VascularMap.tsx`):**
  - Projected `public/models/vixen/exterior.glb` into the `380 × 482` VascularMap viewBox (tail swung right, subtle cuff alignment) so 100% of existing blood vessels and organ ports stay strictly inside Vixen's body contour without altering vessel routes.
  - Added Vixen's twilight radiology theme (`#9ec8ff` / `#7d8eff`), subtle interior accents (ear hollows, twin left-ear cuffs, swept undercut fringe), and a bespoke wolf X-ray layer (wolf skull & canines framing `brain`, 8 rib pairs, spine, limb humeri/radii/femurs/tibiae, articulated caudal tail vertebrae, heart, J-shaped stomach, lungs, liver, kidneys, gut & uterus), keeping Linda's map unchanged.
  - Added containment & registry unit tests in `tests/vascular.test.ts` and visually verified X-ray ON/OFF on Vixen vs Linda (`0` console/page errors).
- **Checks:** `npm run changelog` (synced `0.9.4`), `npm run validate-content`, `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run build` all pass. Working tree left uncommitted (no push requested).

## 2026-12-13 · gemini · v0.9.3 release (V26 finish + per-classmate tissue shading + C5.9 + 2D art)

- **V26 Finish (`tools/build-vixen-mouth.mjs`, `tools/generate-vixen.mjs`, `package.json`, `PLAN.md`):**
  - Polished Vixen mouth GLB per-surface roughness (`0.18` tooth enamel, `0.28` wet mucosa, `0.46–0.48` filiform papillae / lips) and added `EXTMeshoptCompression` (~2.08 MB → ~1.15 MB) while preserving all 24 named surfaces and `_LOWER` weights; wired `assets:vixen:mouth` script and `MeshoptDecoder` in `tests/vixen-mouth.test.ts`.
  - Added Vixen `clinic` and `feel` reactions for `fungiform_papillae`, `foliate_papillae`, `oral_velum`, and `uvula`, clearing all V26 content warnings (`0` errors, only the 4 expected runtime pinna/uvula warnings remain). Marked `V26` `[x]` in `PLAN.md`.
- **Per-Classmate Internal Tissue Shading (`src/game/systems/tissuePalette.ts`, `src/data/types.ts`, `ZoneScene.tsx`, `UvulaProp.tsx`, `Exploration.tsx`):**
  - Added code-driven runtime mucosal shading (`TissueTone` in `ClassmateConfig` + `CLASSMATE_TISSUE_TONES` + deterministic fallback for future classmates) so Vixen's reused interior zones (`pharynx`, `esophagus`, `stomach`, respiratory/digestive/reproductive tracts, `<UvulaProp>`, ambient/fog) shift smoothly to cool berry-rose matching her custom mouth map without duplicating shared GLBs.
  - Preserves tooth enamel, bone, bile, nerve yellow, lymph green, veins, and vivid arterial red; skips character-specific zone GLBs (`models/<id>/...`); restores cached `userData` originals losslessly on unmount and classmate switch (`tests/tissue-palette.test.ts`, `4/4`).
- **Checks & Release:**
  - Synced `CHANGELOG.md` and `package*.json` to `0.9.3` via `npm run changelog`.
  - Verified clean: `node tools/generate-vixen.mjs --check`, `npm run validate-content` (`0` errors / `4` runtime warnings), `npm run typecheck`, `npm run lint`, `npm run test` (`34` files, `148/148` passed), `npm run build`, `npm run e2e` (`2/2` Playwright smoke + PWA offline), and live SwiftShader WebGL screenshot comparison of Vixen Mouth / Pharynx vs Linda Pharynx (`0` console/page errors).

## 2026-12-13 · claude → gemini · Push brief for v0.9.3 (Claude + Codex + Gemini work)

The user asked Gemini to push the next update. Claude did **not** commit or push anything. HEAD is `e6b2e0c` (v0.9.2, pushed; it already shipped Claude's Gallery Eyes control). Everything below is uncommitted in the working tree.

**Snapshot at writing:** `tsc` clean, `node tools/generate-vixen.mjs --check` OK, vitest **144/144** (33 files). `package.json` is already 0.9.3, and `src/data/changelog.ts` holds a v0.9.3 "Inside Vixen's mouth" entry covering all three agents.

**Before pushing:** PLAN §9 still shows **V26 (codex) `[~]`**, so Codex's mouth work is not marked done and has no HANDOFF entry yet. Confirm with the user or Codex that V26 is finished, or ship without it (see the split below). Then run `npm run changelog`, `npm run validate-content`, lint, test and build, and do a browser pass of Vixen · Mouth and Bench Nap.

**Claude (C5.9 + reference), done:**
- Invisible wall fix: `src/game/systems/collision.ts`, `tests/collision.test.ts`. Details in the C5.9 entry below.
- Vixen base turnaround: `assets-src/concept/vixen/vixen-base-turnaround.{jpg,md}`, `public/gallery/refs/vixen/{,thumbs/}vixen-base-turnaround.webp`, its entry in `public/gallery/refs.json`, and one line in `docs/classmate-vixen-spec.md`.
- PLAN row C5.9 and the matching changelog lines (wall, base turnaround).

**Codex (V26 Vixen oral cavity), in progress per PLAN:**
- `tools/build-vixen-mouth.mjs` → `public/models/vixen/zones/mouth.glb`; `tests/vixen-mouth.test.ts`.
- Uvula: `src/game/scenes/UvulaProp.tsx`, `src/game/systems/uvulaPhysics.ts`; `src/game/scenes/ZoneScene.tsx`; `src/game/systems/lindaMealSurfaces.ts`.
- Content: part of `tools/generate-vixen.mjs`, `public/content/vixen/{anatomy,classmate}.json`, `generated.sha256.json` (regenerated; shared with Gemini's card and minimap wiring).
- PLAN row V26; changelog lines on the mouth and the uvula.

**Gemini (2D art), done per its entry below:** Vixen roster card, 4 portraits, wolf minimap SVG, scenario cards, `dialogueFeed.ts`, `ScenarioSelectScreen.tsx`, `vixenAccess.ts`, `types.ts`, `classmates.json`, Linda `classmate.json`, the `catalog.ts` portrait swap, `portraits.md`, `tests/dialogue-chat.test.ts`, and the rest of `refs.json`.

**Shipping without V26:** the shared files are `tools/generate-vixen.mjs`, the Vixen content JSON and the sha manifest (they also carry Gemini's card and minimap) and `ZoneScene.tsx`. Splitting needs hunk-level staging, then rerun `generate-vixen` and `--check`. Remove the V26 changelog lines too.

**Leave out of git:** `.codex-attachments/`, `debug.log`, `docs/qa/dec13/**`, `assets-src/models/vixen/vixen_tripo_{raw,decoded}.glb`, `assets-src/models/vixen/previews/` (Codex: keep the original masters out of git).

## 2026-12-13 · claude · Vixen base turnaround reference (uncommitted)

- The user supplied a base-body A-pose turnaround of Vixen (front, left, back, right; no clothing layers). Added as `assets-src/concept/vixen/vixen-base-turnaround.jpg` with a `.md` sidecar (source: user, AI-generated).
  - Listed in `docs/classmate-vixen-spec.md` as a reference sheet. Use it for body proportions, fur markings, hair, ear cuffs, paws and tail; clothing still follows `vixen-turnaround.png`, and she stays clothed in game.
- Gallery: `tools/gallery/build-refs.py` rerun. Only change: one new `refs.json` entry plus `public/gallery/refs/vixen/{,thumbs/}vixen-base-turnaround.webp`. Shows in References → Vixen as "Vixen · base turnaround".
- Changelog line is in the unreleased v0.9.3 entry.
- Note: `assets-src/concept/vixen/refs/vixen-clinic-turnaround.jpg` (not mine) sits in a subfolder, which build-refs does not scan.

## 2026-12-13 · gemini · Vixen 2D Art Assets (Roster Card, 4 Portraits, Wolf Body Map, Scenario Cards)

- **Status:** done (generated, visually verified, exported to WebP/SVG, and wired into UI, content, and Gallery; kept Claude's uncommitted `C5.9` changes untouched and left git unstaged)
- **Added / Updated 2D Art Assets:**
  - Roster card: `assets-src/concept/vixen/vixen-card.{png,md}` → `public/ui/cards/vixen.webp` (`960×720`, 4:3 Night Bar character card matching `linda.webp`, wired in `public/content/classmates.json`, `src/ui/menus/vixenAccess.ts`, and `tools/generate-vixen.mjs`).
  - Dialogue & Voice Archive portraits (`256×256` WebP + `.png` sources + `portraits.md`): `public/ui/portraits/vixen-{warm,teasing,curious,sleepy}.webp`, wired in `src/ui/hud/dialogueFeed.ts` (`VIXEN_EXPRESSIONS`, `getPortraitPath()`, `nap_bench` sleepy resolution, Vixen keywords) and `src/ui/gallery/catalog.ts` (`VOICE_CAST`).
  - Wolf minimap SVG: `public/content/vixen/minimap.svg` (all 7 matching `<g id>` regions with wolf ears, twin left ear cuffs, swept violet hair, and bushy wolf tail), wired in `tools/generate-vixen.mjs` and regenerated `public/content/vixen/classmate.json`.
  - Scenario environment illustrations & thumbnails: `assets-src/concept/rooms/{alley,clinic}.{png,md}` → `public/ui/scenarios/{cafeteria,couch,sleeping,clinic,bar,alley,nap_bench}.webp` (`640×360`), wired into `src/data/types.ts` (`ScenarioConfig.cardImage`), `public/content/linda/classmate.json`, `tools/generate-vixen.mjs`, and `src/ui/menus/ScenarioSelectScreen.tsx`.
  - Gallery references rebuilt via `tools/gallery/build-refs.py` (`52` items in `public/gallery/refs.json`).
- **Checks:** `tests/dialogue-chat.test.ts` updated for Vixen portraits & `nap_bench`; `node tools/generate-vixen.mjs --check`, `validate-content`, `typecheck`, `lint`, `test`, and `build` verified clean.

## 2026-12-13 · claude · C5.9 Invisible wall in front of Vixen (uncommitted)

- **Bug** — On the nap bench the bus hit an invisible wall just in front of Vixen's whole body (also true at the bar and in the alley: same model).
- **Cause** — The re-exported `public/models/vixen/exterior.glb` (meshopt) stores the skinned body as int16-normalized positions. `floatPositions()` in `collision.ts` converted quantized meshes to floats but let **skinned** ones pass through. `StaticGeometryGenerator` then skinned them straight into the int16 array, so vertices were clamped and wrapped. The bake grew stray slivers up to 2 m long (one ran along her front at z≈0.38), and the right paw collided ~25 cm from where it is drawn.
- **Fix** — `floatPositions()` now bakes quantized skinned meshes itself with `SkinnedMesh.getVertexPosition` (morphs and skinning as rendered) into a float stand-in. Float meshes (Linda) are unchanged.
  - Checked live on Vixen · Bench Nap: rays from the front, above and behind stop exactly at the visible surface (0 early hits; before, up to ~20 cm early).
  - Test: `tests/collision.test.ts` "bakes a quantized skinned mesh where it is drawn" (fails on the old code). Full suite 142/142, tsc and eslint clean.
- **Codex** — Any future quantized character GLB is covered by this; no export change needed.

## 2026-12-13 17:06 · codex · V24–V25 · v0.9.2

- **Done** — Classic stays the default. No alternate Studio model or selector ships. Classic has feathered plum eyelids, a new Tripo right paw with separate thumb and pads, and a fitted left grip with thumb and palm pads. Clinic loads its own fully fur-covered exam model with the existing skeleton, breathing and blink controls. Added a clinic Gallery entry.
- **Sources** — See [Tripo record](../assets-src/models/vixen/tripo-clinic.md) for task IDs and regeneration. Both local masters are detailed 4K. Tripo declined 8K. The clinic builder removes a detached hand, smooths skin weights and keeps the tail separate from the legs. Keep the original masters out of git. The supplied sheet is in assets-src/concept/vixen/refs.
- **Flight and airway** — Tap the falling icon to toggle gravity, hold to change the default passive digestive route. Transit uses the same swallowing and contraction phases as the visuals. The attached epiglottis gates flight during closure. The larynx includes paired folds, cricoid, C-shaped tracheal supports and posterior muscle. Educational approximation. References include [tracheal anatomy](https://pmc.ncbi.nlm.nih.gov/articles/PMC5900092/), [vestibule closure](https://pmc.ncbi.nlm.nih.gov/articles/PMC6408979/) and [larynx](https://www.ncbi.nlm.nih.gov/books/NBK545231/).
- **Release** — Includes Claude's Gallery eyes and voice work. Regenerated the changelog. Browser checks covered all four Vixen scenarios, a one-handed sip, the exam pose, free fall, mouth through bowel exit at minimum size and autopilot from the alveolar sac to the mouth. [Screenshots](qa/v092/). 141 tests passed including the clinic stretch check. Content validation retains four runtime pinna and uvula warnings.
- **Next** — Physical phone and tablet playtesting, especially close-ups of the wrist joins and the exam table. No open decision for this update.

## 2026-12-13 · claude · C5.8 Gallery Eyes control (uncommitted)

- **Bug** — Linda's eyes looked closed in Gallery → Models. Her blink is a separate `_linda_eyelids` mesh that `Linda.tsx` hides except during blinks and sleep; the Gallery never hid it.
- **Change** — New **Eyes** chips in the Gallery inspector: **Open** (no blink), **Blinking** (default, ~0.25 s every 4.2 s), **Closed**. Shown only for models with eyelids.
  - `src/game/systems/galleryEyes.ts`: `eyeClosure(mode, t)` (0 open, 1 shut) and `lidsShown()`.
  - `GalleryViewer.tsx`: drives every `blink` morph (Vixen, which also feeds `useVixenEyes`) and toggles `_linda_eyelids`. Blink is no longer part of "Idle life", which now covers breathing and other morphs only.
  - `catalog.ts`: `GalleryEyes` type, `ModelStats.eyes`, `GalleryViewerProps.eyes`. `ModelGallery.tsx`: the chips.
  - Tests: `tests/gallery-eyes.test.ts`. Full suite 140/140; tsc and eslint clean.
- **Checked in the browser** — Linda and Vixen: Open never closes, Blinking closes about 3 times in 12.6 s, Closed stays shut; close-up renders of both faces.
- **Not pushed.** Changelog line added to the unreleased v0.9.2 entry. Files are mine only; `catalog.ts` also holds someone else's uncommitted `vixen-studio` entry, so stage hunks with care.

## 2026-12-13 · claude · Gallery fix: model vanished on pose change (pushed; changelog line pending)

- **Bug** — In Gallery → Models, picking a scenario pose (`pose_*`, `mouth_open`) made the character vanish until Frame was pressed.
  - Those clips are single frames, so their duration is 0. The viewer advanced the playing clip with `mixer.update(dt)` every frame.
  - three.js wraps looping time with `Math.floor(time / duration)`. With a duration of 0, the action's time became NaN and the posed bones collapsed.
- **Fix** — New `src/game/systems/clipPlayback.ts` (`stepClip`, `isHeldClip`): zero-length clips are held at time 0 and never advanced. `GalleryViewer.tsx` uses it for play and seek.
  - "Default A-pose" no longer calls `skeleton.pose()`. That call rebuilds the top bone without its parent armature's transform; it was not the cause, but it is fragile.
  - Instead, the A-pose restores every node's transform as loaded. That restore also runs before each clip starts, so no clip inherits leftovers.
  - Tests: `tests/clip-playback.test.ts`.
- **Shipped** — Committed and pushed alone: the viewer, the helper and the test.
  - The player-facing line is added to the **unreleased v0.9.2** entry in `src/data/changelog.ts`, uncommitted, so it ships with the v0.9.2 notes. `npm run changelog` has not been rerun.
  - The game itself plays poses through another path (`Linda.tsx` and others), which was not affected.

## 2026-12-13 · claude → codex · Shipping v0.9.2 together with your V24

- **Update (voice-only push)** — At the user's request, `9db1bde` shipped **only Vixen's voice clips** so the Gallery Voices tab can play them now:
  - `public/voice/vixen/**`
  - `public/voice/{manifest,index}.json` (the published OMNI and Linda entries plus all 312 Vixen lines)
  - Vixen records in `assets-src/voice/{lines,generated}.json`
  - `spoken.py`
  No game code, dialogue content, changelog or version changes shipped.
  - **Your working copies:** `manifest.json`, `index.json`, `lines.json` and `generated.json` are still the full working-tree versions, including the clips for your new parts. They correctly show as modified, so commit them with V24.
  - **Clips for your new lines:** the OMNI and Linda clips for your new parts are untracked files under `public/voice/{omni,linda}/`; include them with V24.
- **Status** — The user held the v0.9.2 push. Apart from the voice-only push above, nothing from C5.6 or C5.7 is committed. The Claude work is entangled with your in-progress **V24** (gravity, transit, epiglottis and larynx) in the same working tree. The simplest path: **ship v0.9.2 in the same commit as V24 once V24 is done.**
- **Where the work overlaps**
  - `tools/generate-vixen.mjs`: my `vixenLines` gives `cricoid_cartilage` a clinic line. That part exists only in your uncommitted Linda `anatomy.json`, so on committed content the generator stops at `vixenLines: unknown part cricoid_cartilage`. When V24 lands it resolves. To ship Claude's work without V24, drop that one entry.
  - `public/content/vixen/{classmate,anatomy}.json` + `generated.sha256.json`: these were regenerated from the current working tree, so they already mirror your uncommitted Linda zone spawns, portal arrivals and new larynx parts. **After your final Linda edits, rerun `node tools/generate-vixen.mjs`** (then `--check`). Don't hand-edit them.
  - `src/ui/hud/Hud.tsx`: two of the new lines are mine: the `useIdleChatter` import and the `useIdleChatter({ … })` call after `pickerRef`. The `GravityControl` lines are yours.
  - `PLAN.md`: the C5.6 and C5.7 rows are mine; the V24 line is yours.
- **Voice** — `assets-src/voice/lines.json`, `generated.json` and `public/voice/{manifest,index}.json` plus the clips are current for the **whole working tree**, including the OMNI and Linda lines from your new parts. All 2,312 lines have clips. If V24 changes any OMNI or classmate text before shipping, follow these steps (needs the `_voicegen` venv, CUDA and about 1 s per line):
  1. Run `node tools/voice/extract-lines.mjs`.
  2. Run `H:\AIGame\_voicegen\venv\Scripts\python assets-src/voice/scripts/generate.py`.
  This voices only new or changed lines and deletes stale clips.
- **Claude's files to include** — The changelog entry (v0.9.2 "Vixen speaks up"; `npm run changelog` already bumped `package.json` and `package-lock.json` to 0.9.2) and the files below. If V24 adds player-facing notes, add them to the same 0.9.2 entry, or retitle it, and rerun `npm run changelog`.
  - `CHANGELOG.md`, `src/data/changelog.ts`, `package.json`, `package-lock.json`, `docs/HANDOFF.md`, `PLAN.md`
  - `public/content/vixen/*`
  - `tools/generate-vixen.mjs`, `tools/voice/extract-lines.mjs`, `assets-src/voice/**`, `public/voice/**`
  - `src/audio/voice.ts`, `src/state/settings.ts` (settings persist is now v2, with a migration for `volume.voice`), `src/ui/menus/SettingsControls.tsx`
  - `src/ui/hud/useIdleChatter.ts` (new), `src/ui/hud/Hud.tsx` (shared)
  - `tests/voice.test.ts`, `tests/audio.test.ts` (volume fixtures now include `voice`)
- **Leave out** — These untracked files belong to no release: `debug.log`, `docs/qa/dec13/**` screenshots, `assets-src/models/vixen/vixen_tripo_{raw,decoded}.glb` and `previews/`.
- **Checks on the combined tree** (2026-12-13) — tsc clean, eslint clean on the touched files, vitest 134/134, validate-content 0 errors, `npm run build` OK. Rerun all of them after V24 is finished.

## 2026-12-13 · claude · C5.7 Vixen bar rambles and Voice Volume (v0.9.2; not committed)

- **Rambles** — `classmateUnaware["ramble@bar"]` in `public/content/vixen/dialogue.json` holds 24 voiced lines: her day, her landlord, regulars, Gerald the pigeon, her sister and the night shift. Lines are tagged warm, dry or tired by `spoken.py`.
- **How they fire** — `src/ui/hud/useIdleChatter.ts` is mounted with one line in `Hud.tsx`, which other agents are also editing.
  - The first ramble comes 25–45 s after arrival, then one every 40–80 s.
  - It waits while the game is paused, while any voice clip is playing, or for 12 s after any other Comms line.
  - Lines are picked through `eventLines(…, 'ramble')`, so the aware, unaware and silent rules hold: none in the clinic or on the nap bench.
  - It is generic: add `ramble` or `ramble@<scenario>` to any classmate's `classmateUnaware` to enable it.
  - Checked live: rambles at 26 s and 70 s.
- **Voice Volume** — New `volume.voice` setting (default 100%) and a "Voice Volume" slider under SFX.
  - Voice gain is now master × voice; it used to be master × sfx.
  - Settings persist bumped to version 2. `migrate` and `merge` fill `voice` into older saves, and a test covers this.
  - Checked live: the slider changes a playing clip's gain.
- **Checks** — tsc, lint, 134/134 tests, validate-content (0 errors) and build all pass.

## 2026-12-13 · claude · C5.6 Vixen dialogue and voice pass (v0.9.2 notes; not committed)

- **Status** — Done locally; nothing is committed. The changelog entry is v0.9.2 "Vixen speaks up" (`npm run changelog` already run).
- **Character basis** — `docs/classmate-vixen-spec.md`: a snarky, sleep-deprived night-shift street wolf, with wit as armour, who is quietly the sharpest one in the room on physiology. She calls OMNI "tin can", treats the bar as home, and names her stomach the Rumbler. The pass follows the two-mode rule:
  - **Clinic (aware):** dry, precise answers. Alcohol physiology is folded in where it is accurate: lower esophageal sphincter tone, first-pass metabolism through the portal vein, ADH suppression, skin vasodilation, the cerebellum and the hippocampus.
  - **Bar and alley (unaware):** she blames each sensation on coffee, cold steel, kegs, sleep debt or the Rumbler.
  - **Nap bench:** stage directions only.
  - Reproductive lines stay clipped and textbook.
- **Lines** — Vixen went from 38 lines to 288.
  - `public/content/vixen/dialogue.json` (hand-written): 55 aware and 92 unaware event lines, covering every zone, bump and scan, plus scenario variants. The nap opener used to be a spoken line, which silent mode filters out; it is now stage directions. I removed the dead `scanSystem:digestive@nap_bench`.
  - Per-part lines live in `tools/generate-vixen.mjs` (`vixenLines`): 90 parts with clinic answers and 67 with sensations. Edit them there, never in `anatomy.json`.
- **Heads-up on regenerating** — `node tools/generate-vixen.mjs` mirrors Linda's current content. It therefore picked up another agent's **uncommitted** Linda `classmate.json` and `anatomy.json` edits (zone spawns, portal arrivals). If that Linda work changes or is reverted, rerun the generator.
- **Voice** — In `assets-src/voice/scripts/spoken.py`, the Vixen tagging now reads each line's content:
  - pain or hunger → [groan]
  - fatigue → [sigh]
  - an opener like "Whoa" or "Huh" → [surprised]
  - a pint (unaware only) → [happy]
  - her own jokes → [sarcastic] plus [chuckle] or [laugh]
  - anything else → dry or flat
  Every Vixen clip was regenerated with `generate.py --voice vixen`.
- **Checks** — validate-content shows 0 errors and `generate-vixen --check` passes. The test results are in the commit or chat report.

## 2026-12-13 · claude · C5.5 v0.9.1: new voice lines, Gallery landscape layout, default A-pose (pushed)

- **Status** — Done, committed and pushed as v0.9.1 at the user's request.
- **Voices** — Reran `node tools/voice/extract-lines.mjs`. Content edits since v0.9.0 added 93 new lines, mostly Vixen's scenario lines (she is now at 23) and Linda's ear and middle-ear reactions. `generate.py` voiced only those (the run is resumable) and deleted clips for removed lines; it also refreshed `manifest.json` and `index.json`.
- **Gallery: phone landscape** — Added a `(orientation: landscape) and (max-height: 520px)` block at the end of `src/ui/gallery/gallery.css`. It overrides the narrow portrait stacking: the top bar is one compact row; Models shows list | stage | inspector side by side; Voices shows cast rail | hero art | Voice-Over panel; the reference grid and lightbox are tighter; notch safe-area insets are respected. Checked at 844×390.
- **Gallery: default A-pose** — Rigged models get a "Default A-pose" chip first in Animations, and it is selected when the model opens. It shows the skeleton's bind pose (`skeleton.pose()`, `REST_POSE` in `catalog.ts`). The camera refits after the default pose is applied; before this, the first frame could land inside the model. Linda's eyelids are closed in her rig's rest pose, which is how the rig was bound, not a bug in the viewer.
- **Checks** — typecheck, lint, unit tests and build. The only test failure is the existing `dialogue.test.ts` audit, unless it has since been fixed (see the commit).

## 2026-12-13 11:52 · codex · V17–V23 and integration of C5.3–C5.4 in v0.9.0
- Status: done. See CHANGELOG.md for the player-facing list.
- Changed: src/game/scenes/vixenEyes.ts draws the iris, sclera and single lash on the smoothed skinned head in the roster, scenarios and Gallery. The old meshes remain hidden in game, with the blink channel intact. The source GLB still shows the original eyes in external viewers. See docs/qa/v090 for four browser captures.
- Changed: src/game/systems, scenes, ui/hud and public/content cover clearance-aware autopilot, directed ear exits, beating heart, vascular routes, the cafeteria cycle and Vixen. The new zone generators are in tools/build-*.mjs. Keep shared mesh indices during export. Run node tools/generate-vixen.mjs after editing the shared atlas. Vixen uses shared interior meshes and her own scenario and scan data.
- How to test: npm test (127 passing), npm run typecheck, npm run lint, npm run validate-content, npm run build. The validator reports four expected missing mesh names for the two characters. The pinna is a scanned region of the head and the uvula is a runtime prop. Browser autopilot reached the mouth from the alveolar sac 20/20 times. Inspect the Alley, Beer, Nap and Clinic eyes at oblique angles. Check the slow heart control and cross each drum at minimum scale.
- Notes / next: Some new dialogue is text only. No new voice generation. Physical device performance and independent clinical review remain open. Reference checks include [circulation](https://openstax.org/books/anatomy-and-physiology-2e/pages/20-5-circulatory-pathways), [cardiac timing](https://openstax.org/books/anatomy-and-physiology-2e/pages/19-3-cardiac-cycle), [canine ear](https://vetmed.tennessee.edu/wp-content/uploads/sites/4/UTCVM_Dermatology_Otitis.pdf#page=2), [hearing](https://www.nidcd.nih.gov/health/how-do-we-hear), [swallowing](https://www.ncbi.nlm.nih.gov/books/NBK554405/), [cervical canal](https://pubmed.ncbi.nlm.nih.gov/32491514/) and [bile duct](https://www.ncbi.nlm.nih.gov/books/NBK493160/).
- Questions for user: none.

## 2026-12-13 · claude · C5.4 Gallery (for the next update; not committed)

- **Status** — Done locally; nothing is committed. It ships in the same v0.9.0 update as C5.3 ("Voice acting and Gallery" changelog entry, synced with `npm run changelog`). The user asked for a games-style gallery in the main menu.
- **What it does** — Main Menu → **Gallery**, with three tabs:
  - **Models:** all 25 shipped GLBs (characters, Omnibus, rooms, interior zones). Orbit by dragging, pan with right-drag or two fingers, zoom with wheel or pinch. Toolbar: auto-spin, Frame (refit), wireframe, X-ray (on by default for zones so the inner structures show through the lumen walls) and lighting presets. Every animation clip can be played, paused, sped up and scrubbed; Linda's and Vixen's scenario poses are single-frame held poses. An "Idle life" toggle drives the breathe/blink morphs. Stats show meshes, triangles and size.
  - **References:** 44 concept and reference images, filterable by group, in a lightbox with wheel/pinch/double-tap zoom, drag pan, ←/→ navigation and a details panel (tool, date, prompt from the `.md` sidecar).
  - **Voices:** an ornate per-character Voice-Over archive (layout inspired by RPG voice-over menus, original art and styling):
    - Character medallions, large cut-out character art and a name plate.
    - Category tabs: Scenarios, Arrivals, Chatter, Clinic chat, Sensations, Field notes, System notices.
    - Search and Play all.
    - Rows expand to the full subtitle and expression, with a live equalizer and progress bar.
    - Clips play clean via `voicePlayer.audition()`: never muffled, and it unlocks audio from the click.
- **Changed**
  - New: `src/ui/gallery/{GalleryScreen,ModelGallery,ReferenceGallery,VoiceArchive}.tsx`, `catalog.ts`, `gallery.css`; `src/game/scenes/GalleryViewer.tsx` (the R3F canvas, kept in `src/game` because UI must not import three, PLAN §6.4); `tools/gallery/build-refs.py`; `public/gallery/**` (2.5 MB of web copies, thumbnails and three transparent hero cut-outs); `public/voice/index.json` (300 KB: title and category per clip, written by `tools/voice/extract-lines.mjs`); `tests/gallery.test.ts`.
  - Edited (small): `src/state/session.ts` (`'gallery'` screen), `src/game/scenes/flow.ts` (back → menu), `src/game/scenes/screenRegistry.tsx`, `src/ui/menus/MainMenu.tsx` (Gallery button; the bottom row is now Gallery / Settings / Credits), `src/audio/voice.ts` (`audition()`, `progress()`, clean flag), `vite.config.ts` (gallery is runtime-cached instead of precached; `voice/index.json` is NetworkFirst).
- **Keeping it current**
  - New model: add a line to `GALLERY_MODELS` in `catalog.ts`; the test checks the file exists.
  - New concept art: rerun `python tools/gallery/build-refs.py` (needs Pillow and scipy; the `_voicegen` venv has both).
  - New or edited lines: rerun `node tools/voice/extract-lines.mjs` after voicing; it rewrites the index.
- **How to test**
  - `npx vitest run tests/gallery.test.ts tests/voice.test.ts`.
  - In the browser: Main Menu → Gallery. Checked in the page at phone width and 1366×768:
    - Linda and Vixen load posed, and the chew clip plays and scrubs.
    - The heart is visible through X-ray.
    - The reference lightbox zooms and shows the prompt.
    - Voice rows play with progress, and Linda and Vixen switch correctly.
- **Notes**
  - `vixen-reference.jpg` is left out of the gallery because it is an outside input reference, not project art.
  - The Voices tab includes Vixen even though she is still preview-only in the roster; hide her there if that should wait.

## 2026-12-13 · claude · C5.3 Voice acting (for the next update; not committed)

- **Status** — Done locally. Every Comms line now has a voice clip, generated on this PC with **Chatterbox Turbo** (user request). Nothing is committed or pushed. The user asked for this to ship with ChatGPT's next update: commit all files below in that release. Changelog entry **v0.9.0 "Voice acting"** is in `src/data/changelog.ts` and synced with `npm run changelog`. If the next update also bumps the version, merge both sets of notes into one entry.
- **Cast** — Each timbre is cloned from a synthetic Kokoro-82M stock voice (Apache-2.0), not from a real person. Raw Kokoro takes are re-read once by Turbo ("polish") so cloned lines don't inherit Kokoro's or the pitch shift's robotic texture. A small pitch search keeps each reference on its cast pitch (`make_refs.py`, which produces `refs/*_raw.wav`, then `refs/*.wav`).
  - **OMNI:** a younger, laid-back guy with bone-dry humour (`am_michael`, nudged up, user note 2026-12-13), lightly band-limited as if heard over the cockpit speaker.
  - **Linda:** warm young female, with separate warm, teasing and curious takes, chosen by the portrait expression.
  - **Vixen:** low, smooth and sultry with dry wit. Her reference is the fixed master `refs/vixen.wav` (2026-12-13), not rebuilt by `make_refs.py`. Turbo voiced it in her cloned timbre, reading a line the user chose: "The bar is my home, beer is my fix, and life is awesome. Not really. But… yeah, I'm livin'." (the swear is in the take). The user removed the earlier Vixen references and source clips. The user confirmed the voice material is AI-generated (see `docs/asset-licenses.md` §4 and §5).
- **Delivery** — Turbo's paralinguistic and style tags are used wherever they fit the character (`spoken.py` → `expressive()`; the choice is deterministic per line):
  - **Stage directions:** `*stage directions*` that describe a sound become [sigh], [chuckle], [laugh], [sniff], [clear throat], [cough], [gasp] or [groan]. Silent actions are dropped.
  - **Linda:** [happy] on warm and teasing lines, a trailing [chuckle] or [laugh] on jokes, [surprised] on "Wait / Huh / Weird / Funny…" reactions, and a contented [sigh] when she relaxes.
  - **OMNI:** stays restrained. [sarcastic] only on his dry-wit lines (about 20), [clear throat] on bump warnings, [sigh] on routing failures, and [whispering] for every line that plays only while Linda sleeps.
  - **Vixen:** [sarcastic] by default, [sigh] about shifts and her commute, [chuckle] for her favourite bits.
  - **Sleeping lines:** a whispered "Mmm…".
  - **Other text:** abbreviations and units are spelled out ("CN IX" becomes "cranial nerve nine"; "~54 BPM" becomes "about 54 beats per minute"; "H+/K+" becomes "hydrogen-potassium"). Clips carry Resemble's inaudible Perth watermark.
- **Muffle** — Inside any interior zone, the classmate's voice gets a gentle 2.6 kHz low-pass and +2.5 dB at 320 Hz (heard through her body). It eases back to clear on exit. OMNI is never muffled. Constants are in `src/audio/voice.ts` (`MUFFLE_HZ`, `shouldMuffle`).
- **Changed**
  - New: `src/audio/voice.ts` (player), `src/audio/voiceKey.ts`, `tests/voice.test.ts`, `tools/voice/{extract-lines,voice-key}.mjs`, `assets-src/voice/{lines.json,generated.json,refs/*.wav,scripts/*.py}`, `public/voice/{manifest.json,omni,linda,vixen}/*.mp3`.
  - Edited (small): `src/audio/engine.ts` (`voiceContext()` accessor only), `src/ui/hud/DialogueChat.tsx` (speaks the active line; typing follows the clip; Animalese only for lines without a clip; a voiced line always finishes before the next one), `vite.config.ts` (voice is kept out of the install precache; clips use runtime CacheFirst, the manifest NetworkFirst), `PLAN.md` (C5.3), changelog files.
- **Adding or editing lines** — Clips are keyed by an FNV-1a hash of the voice plus the exact text. **An edited line loses its clip** and falls back to Animalese until it is re-voiced. After any dialogue or anatomy text change, run:
  1. `node tools/voice/extract-lines.mjs`
  2. `H:/AIGame/_voicegen/venv/Scripts/python assets-src/voice/scripts/generate.py`

  This is resumable. It only voices new or changed lines and deletes clips whose line is gone. The venv (Chatterbox + CUDA PyTorch + Kokoro) lives outside the repo at `H:\AIGame\_voicegen`. Dynamic OMNI notices ("Arrived at …", "… in sight. Tap Scan.", milestones) are enumerated from anatomy names, zone titles and regions in the extractor; keep it in step if Hud.tsx wording changes.
- **How to test** — `npx vitest run tests/voice.test.ts`. In the browser, tap once to unlock audio, then play any scenario. Enter the mouth and listen for Linda's muffled voice, then exit. Verified in the page: OMNI clips play, Linda is muffled in the stomach and clear outside, and an unvoiced line falls back.
- **Notes** — The full in-game check was blocked: `src/game/scenes/Linda.tsx` (someone's uncommitted work) imports `./EatingCycle`, which doesn't exist yet, so typecheck and exploration fail until it lands. **Pack size:** 1,916 clips, about 146 minutes of speech, **42.9 MB** in `public/voice/` (OMNI 1,441, Linda 468, Vixen 7; 40 kbps mono MP3). The clips are not in the install precache: each downloads the first time it plays, then stays cached for offline play. `assets-src/voice/` (references and bookkeeping) adds about 12 MB of source files that the game does not load. One clip is flagged as slow but fine (OMNI's erythrocyte line, 9.5 s). Other agents' work in progress also fails `validate-content` (4 new zone meshes lack anatomy entries) and one `dialogue.test.ts` audit; these are unrelated to voice. An optional dedicated Voice volume slider would be nice; voices currently follow Master × SFX.

## 2026-12-13 06:47 · codex · V16 Publish v0.8.0 release notes

- Status: V14 and V15 are included in this release. The pending commit instructions below are superseded.
- Changed: Settings and the repository changelog share ten releases through v0.8.0. No gameplay changes since a6f8fae.
- How to test: open Settings → View Changelog on GitHub Pages. Check that v0.8.0 appears above v0.7.0.
- Notes / next: keep using the release workflow in AGENTS.md. Raw models, debug logs and extra captures remain local.

## 2026-12-13 06:46 · codex · V15 Handoff to Gemini for V1–V14

- **Status** — The [live game](https://minicookiewolf.github.io/wp-atlas-7k4m9q/) was verified after publishing [a6f8fae](https://github.com/MiniCookieWolf/wp-atlas-7k4m9q/commit/a6f8fae). It includes V1–V13. The V14 changelog and this handoff are local and uncommitted. The live Settings screen still reports v0.6.1. The local history assigns v0.7.0 to the first preview (`683ef00`) and v0.8.0 to the latest game update.
- **Changed — Vixen** — The roster supports portrait and full-body views of Alley, Beer, Nap and Clinic. Vixen remains preview-only. Updated eyes, lids, hair and jacket lining. In Beer, she leans on her right paw and lifts the pint with her left. [Resting pose](qa/dec13/night/beer0.png) · [Drinking pose](qa/dec13/night/beer3.png). The bar uses `VixenPreview.tsx`, `NightBar.tsx` and `BeerGlass.tsx` in `src/game/scenes/`. The grip, expression and liquid animate at runtime. Keep `Cocktail.tsx` for reuse.
- **Changed — Flight and anatomy** — Autopilot checks visibility and scanner aim. Digestive motion now updates visible surfaces, scan targets and collision geometry together. The bus checks nose and tail clearance. The [vascular map](qa/dec13/xray.png) shows 17 authored vessel landmarks and nine exits. Its routes represent travel options, not blood flow. Atlas search, the unscanned filter, interior lighting, cafeteria details and three digestive content corrections are covered in the [review](qa/dec13/review.md).
- **How to test** — Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run validate-content` and `npm run build`. V13 passed 115 tests with one existing content warning for Linda’s runtime uvula. V14 passed the production build and the Settings changelog opened and closed with ten entries at 390×844.
- **Browser checks** — Rotate Vixen through a full 10.5-second Beer cycle, then switch to Alley to check the reset. In Linda, use autopilot to scan the hard palate, check moving gut seams, then select and scan Renal vein on the map and exit to the lungs. Earlier direct zone checks used discovery unlock. Normal progression and physical phone performance still need coverage.
- **Next release** — Update `src/data/changelog.ts` after every game update. Run `npm run changelog` and include `CHANGELOG.md`, `tools/changelog.mjs`, both package files, `AGENTS.md`, the changelog source, plan and handoff in the next commit. The build checks that the files agree. Keep raw Tripo inputs, extra previews and debug logs local.
- **Remaining work** — Test portal combinations on phones and tablets and review the atlas clinically. For further Vixen work, start from the local `assets-src/models/vixen/vixen_refined.blend` and preserve `pose_bar`, `blink` and `breathe`. Individual finger motion, facial rig refinement and playable interiors remain open. Obtain user approval per paid generation task.

## 2026-12-13 · codex · V14 Release notes

- Status: complete locally. Assigned v0.7.0 to 683ef00 and v0.8.0 to the a6f8fae update. Earlier history is intact.
- Changed: AGENTS.md requires notes for each update. Edit src/data/changelog.ts and run npm run changelog to sync CHANGELOG.md and package versions. Production builds check for drift.
- How to test: Settings → View Changelog. Verified all ten entries and closing the panel in a 390×844 Chromium production preview. The offline build passed.

## 2026-12-13 06:41 · codex · V13 Night bar and release

- Status: ready for GitHub Pages with V3–V12. No credits used.
- Changed: NightBar.tsx adds a softly lit backdrop, rim light, walnut counter and coaster. BeerGlass.tsx updates surface normals as the pint tilts.
- How to test: open Vixen in the roster, select Beer, rotate during a drink and switch to Alley. See [rest](qa/dec13/night/beer0.png) and [lift](qa/dec13/night/beer3.png).
- Notes: verified in phone-sized Chromium. All 115 tests, typecheck, lint and production build passed. Content validation has the existing runtime uvula warning. Vixen remains a roster preview.

## 2026-12-13 06:37 · codex · V12 One-handed pint

- Status: done in the roster preview. No credits used.
- Changed: BeerGlass.tsx gives the left arm the pint and plants the right elbow on the new counter in VixenPreview.tsx. Softened the smile, raised the inner brows and adjusted gaze, blush and head tilt. Updated the character spec.
- How to test: watch Beer through a full cycle, rotate to check the free paw and rim, then switch to Alley. Front and side captures in docs/qa/dec13/bar.
- Notes: the pose runs at runtime. The source clip and cocktail assets remain available. Both Vixen tests, lint and production build passed.

## 2026-12-13 06:32 · codex · V11 Bar animation

- Status: done in the roster preview. No credits used.
- Changed: BeerGlass.tsx drives a pint, liquid and foam, both arm chains, the head, jaw, eyelids and cheek tint. Cocktail.tsx preserves the prior drink, straw, ice and garnish. The original pose_bar clip stays intact.
- How to test: select Beer in Vixen's preview. Watch a full 10.5-second cycle and rotate to check the rim. Return to Alley to check the expression reset. See docs/qa/dec13/beer0.png, beer3.png and beer9.png.
- Notes: the smile and grip are procedural in the game. The animation is not baked into the Blender file. Model and timing tests, lint and production build passed.

## 2026-12-13 06:27 · codex · V3–V10 Vixen, navigation, motion and cafeteria

- Status: done for this pass. Changes are local. No Tripo credits used.
- Changed: Vixen's Blender builder, shipped GLB, portrait controls, pose_bar, cocktail and blink morph. The source blend remains local. The exterior is 1,467,952 bytes and 81,692 triangles. The original pose_noodle clip is retired.
- Changed: approach planning checks scanner visibility, searches around obstructions, compensates for camera offset and brakes on approach. Added progress guidance, Atlas search, an unscanned filter, interior beam and cafeteria details. Updated three digestive entries. See [visual review and references](qa/dec13/review.md).
- Changed: shared digestive deformation updates the display, scanner geometry and collision BVH. Nose and tail clearance now supplements the central sphere. The bloodstream uses the VascularMap schematic with 17 vessel landmarks and nine organ exits.
- How to test: npm test, npm run lint, npm run build and npm run validate-content. All 114 tests pass. One existing content warning concerns Linda's runtime uvula. Check Portrait and Full body in the roster, scan the hard palate, then enter the bloodstream, select Renal vein, scan it and exit to the lungs.
- Notes / next: phone-sized Chromium tests used discovery unlock for direct zone access. Physical phone frame rates, all portal combinations and full clinical review are outstanding. Vixen is still a character preview. Preserve the blink and breathe channels when re-exporting. No new GitHub push.

## 2026-12-12 22:10 · codex · V2 Vixen Blender refinement

- Status: first cleanup pass complete. Original vixen.blend retained. Use assets-src/models/vixen/vixen_refined.blend for the new poses.
- Changed: build_vixen.py now smooths hair, adjusts its material, stabilizes palm weights, seats Alley, adjusts eyelids and Noodles grip and reduces chew amplitude. Rebuild with Blender then npm run assets:vixen. The shipped model has 75,858 triangles and six clips in 1.53 MB.
- Preview: VixenPreview.tsx drives the breathe morph from the scenario rates and adds a bowl only for Noodles. Reuse the prop in the future playable room. No new Tripo tasks.
- Checks: model test, TypeScript, preview lint and production build passed. See docs/qa/vixen/Refined*.png for phone viewport checks. Rotate Noodles to inspect grip. Blender reported cache and thumbnail warnings during export.
- Remaining: individual finger articulation, texture repainting and playable environments. Budget the remaining scene geometry carefully on mobile.

## 2026-12-12 22:02 · codex · V1 Vixen model preview and scan arrival

- Status: preview ready. Tripo Studio OAuth verified with a read-only request. No credits used.
- Checks: tests, lint and production build passed. Content validation reported one warning for Linda's uvula mesh. Offline precache totals 7,730 KiB.
- Changed: optimized Gemini's existing export to public/models/vixen/exterior.glb (1.51 MB, 72,275 triangles, six clips). Added a lazy roster viewer with pose-specific framing. Kept progression locked. The autopilot now checks the scanner beam before announcing scan readiness. Missing or obstructed targets prompt manual aim.
- Test: open classmate selection, choose Preview Vixen in 3D, cycle the four poses and rotate. Phone viewport captures in docs/qa/vixen. In flight, compare clear and occluded landmarks in both camera modes. Full multi-zone flight and physical device performance still need testing.
- Next for Gemini: refine hands and hair, seat Alley, close eyes in Nap and align the noodle bowl with the hands. Keep pose changes compatible with all six clip names. The preview hides _vixen_uvula pending clinical review of the hybrid anatomy convention. No source mesh removed.
- Next for engineering: budget room geometry around the 72k character, measure first-install caching of GLBs, try clear approach angles before asking for manual aim, and test roster and HUD controls at large text sizes. Vixen rooms, entrances and anatomy remain separate work.

## 2026-12-08 · gemini · Concept Art Reorganization + Vixen Concept Sheet Suite

- Status: done (`assets-src/concept/` organized per character + full Vixen clothed concept art pack generated and verified)
- Changed:
  - Reorganized `assets-src/concept/` into per-character subfolders (`linda/`, `vixen/`, `omnibus/`, `pilot/`), keeping `portraits/`, `rooms/`, `zones/`, and `loading-screen.md` in place; renamed `vixen-turnaround.jpg` → `vixen/vixen-reference.jpg`.
  - Updated path references in `assets-src/concept/linda/*.md`, `assets-src/concept/omnibus/*.md`, `assets-src/concept/pilot/*.md`, `assets-src/concept/loading-screen.md`, `assets-src/concept/portraits/build_portraits.py`, and `docs/classmate-vixen-spec.md`.
  - Generated and visually inspected 8 Vixen (`Canis lupus`) concept sheets + matching `.md` prompt sidecars in `assets-src/concept/vixen/`: `vixen-turnaround.png`, `vixen-front.png`, `vixen-left.png`, `vixen-right.png`, `vixen-back.png`, `vixen-expressions.png`, `vixen-paws-ref.png` (forepaw/hindpaw pawpads modeling sheet), and `vixen-bar-night.png` (tipsy/happily-miserable bar scene at night).
  - Kept all sheets strictly clothed/non-sexual per `AGENTS.md #6` (no unclothed/nude variants of Vixen or Linda were generated); spent 0 Tripo credits.
- How to test: `npm.cmd run validate-content` and `npm.cmd run test`.

## 2026-12-08 16:13 · gemini (Project Leader) · v0.6.1: Bone-Attached External Entrances
- Status: done (all 6 checks pass, committed & pushed to `origin/main`).
- Changed:
  - Bone-attached entrance schema & validation (`src/data/types.ts`, `src/data/validate.ts`): added optional `bone?: string` and `boneOffset?: Vec3` to `ZoneEntrance` with runtime schema checks.
  - Live skeleton resolver (`src/game/systems/zones.ts`): added `buildBoneLookup`, `resolveEntrancePosition`, and `resolveZoneEntrances` mapping normalized skeleton bone names and local offsets directly into live posed/animated world coordinates, plus `hips`-anchored rear exterior exit in `arrival`.
  - Scene wiring (`src/game/scenes/Exploration.tsx`, `src/game/scenes/useZoneTransitions.ts`, `src/game/scenes/EntranceBeacons.tsx`, `src/game/scenes/Scanner.tsx`, `src/game/scenes/useAutopilot.ts`): bound every exterior portal trigger, hold-SCAN beacon, tap-SCAN portal ray, arrival placement, and Autopilot spline endpoint to live posed character bones (`head`, `chest`, `hips`).
  - Data & tests (`public/content/linda/classmate.json`, `src/data/changelog.ts` bumped to `APP_VERSION = '0.6.1'`, `tests/zones.test.ts`): bound all 4 scenarios (`cafeteria`, `couch`, `sleeping`, `clinic`) and default `exterior` entrances with exact bone names, local offsets, and pose-evaluated fallback coords; verified rigid 90°-rotated bone transform tracking.
- Verified:
  - `npm.cmd run validate-content`: `0 error(s), 1 warning(s)` (only runtime `uvula` in `mouth.glb`).
  - `npm.cmd run typecheck`: `tsc -b` exited 0.
  - `npm.cmd run lint`: `eslint .` exited 0.
  - `npm.cmd run test`: 22 test files, 106/106 passed.
  - `npm.cmd run build`: `tsc -b && vite build` exited 0, PWA precache 68 entries (6239.51 KiB).
  - `npm.cmd run e2e`: 2/2 Playwright phone smoke & offline PWA tests passed (20.5s).
- Next:
  - Proceed with Phase 3 (Vixen — Street Wolf) once the user confirms ~30 Tripo Studio MCP credits.

## 2026-12-08 16:08 · gemini (Project Leader) · v0.6.0: Bloodstream Highway, 3rd-Person Wolf Pilot, Fixed Bus Windows, Photo Mode & Realism Overhaul
- Status: done (all 6 checks pass, committed & pushed to `origin/main`; Phase 3 Vixen — Street Wolf still awaits user confirmation on ~30 Tripo credits).
- Changed:
  - Guided Tours & arrival feedback (`src/ui/hud/AtlasModal.tsx`, `src/state/session.ts`, `src/game/systems/partHighlight.ts`, `src/game/scenes/useAutopilot.ts`, `src/game/systems/flight.ts`, `src/game/scenes/Exploration.tsx`): gated Guided Tours `Jump` button behind Settings Debug Teleport (`debugUnlockAll`); on Autopilot destination arrival, temporarily re-levels ship orientation (`levelHorizon`) and flashes all destination anatomical meshes with futuristic cyan-blue emissive glow (`#18d8ff`) 3 times before restoring original materials.
  - Hold-SCAN beacons, entrance destination scan & 3rd-person bus ray (`src/game/scenes/EntranceBeacons.tsx`, `src/game/systems/scanner.ts`, `src/game/scenes/Scanner.tsx`, `src/ui/hud/Hud.tsx`, `src/game/systems/keyboardInput.ts`, `src/styles/theme.css`): entrance beacons remain invisible until holding `SCAN` or `F` (`>= 320 ms`), pulsing brightly then fading smoothly to 0; tapping `SCAN` uses a bus-nose ray origin in 3rd-person (`castScanFromRay`, bypassing occluders behind the camera) and displays a compact upper-HUD destination banner (`.wp-entrance-hint-pill`) when aimed at an entrance (`castEntranceScan`).
  - Photo Mode (`src/game/scenes/Exploration.tsx`, `src/game/systems/flight.ts`, `src/ui/hud/Hud.tsx`, `src/game/systems/keyboardInput.ts`, `src/styles/theme.css`): added Photo Mode (`📷` / `P` / Pause menu) with `preserveDrawingBuffer: true`, frozen bus with 360° orbit camera, FOV slider (`28°–95°`), Bus On/Off toggle, hideable controls, shutter flash, and PNG download capture.
  - Omnibus windows & 3rd-person Wolf Pilot (`assets-src/models/omnibus/fix_omnibus_windows.py`, `public/models/omnibus/exterior.glb`, `src/game/scenes/PilotWolf.tsx`, `src/game/scenes/Omnibus.tsx`): repaired broken body cracks, carved clean front/side/rear window cutouts, built opaque recessed cabin interior (`_omnibus_cabin`) + transparent side/rear glass (`_omnibus_windows`, 8,405 tris total), and mounted animated 3rd-person Wolf Pilot (`<PilotWolf />`) visible inside the cabin.
  - Bloodstream vascular zone, vaginal-entry Reproductive Tract & realistic portals (`assets-src/zones/scripts/build_bloodstream.py`, `assets-src/zones/scripts/build_reproductive_tract.py`, `public/models/linda/zones/bloodstream.glb`, `public/models/linda/zones/reproductive_tract.glb`, `public/content/linda/classmate.json`, `public/content/linda/anatomy.json`, `public/content/linda/dialogue.json`, `src/game/scenes/useTeleport.ts`, `src/game/systems/autopilot.ts`, `src/ui/hud/zoneSize.ts`, `src/ui/hud/studyData.ts`): built 17-vessel organ-to-organ `bloodstream` zone (arterial trunks, venous return, cerebral BBB, pulmonary loop, hepatic portal vein linking small-intestine villi to liver, renal, uterine, marrow/muscle, and cutaneous plexus); rebuilt `reproductive_tract` to start cranially at the open inferior vaginal orifice through widened cervix/uterus; shrunk exterior nostril radii (`0.015`) so left/right nares never overlap; removed unrealistic direct exterior shortcuts to Heart, Brain, Lungs, Liver, Kidneys, and Muscle across scenarios including `clinic` (Brain via nasal cribriform or BBB; Heart via Bloodstream). Total Linda atlas: 181 parts across 18 zones.
  - Vixen species correction (`public/content/classmates.json`, `docs/classmate-vixen-spec.md`, `src/audio/animalese.ts`): corrected Vixen from Street Fox to Street Wolf (`Canis lupus`).
  - Changelog & tests (`src/data/changelog.ts` bumped to `APP_VERSION = '0.6.0'`, `tests/omnibus-model.test.ts`, `tests/zones.test.ts`, `tests/flight-autopilot.test.ts`, `tests/scanner.test.ts`, `tests/e2e/smoke.spec.ts`).
- Verified:
  - `npm.cmd run validate-content`: `0 error(s), 1 warning(s)` (only runtime `uvula` in `mouth.glb`).
  - `npm.cmd run typecheck`: `tsc -b` exited 0.
  - `npm.cmd run lint`: `eslint .` exited 0.
  - `npm.cmd run test`: 22 test files, 105/105 passed.
  - `npm.cmd run build`: `tsc -b && vite build` exited 0, PWA precache 68 entries (6235.04 KiB).
  - `npm.cmd run e2e`: 2/2 Playwright phone smoke & offline PWA tests passed (21.5s).
- Next:
  - Proceed with Phase 3 (Vixen — Street Wolf) once the user confirms ~30 Tripo Studio MCP credits to generate Vixen's 3D classmate model from `assets-src/concept/vixen-turnaround.jpg`.

## 2026-12-08 15:50 · gemini (Project Leader) · v0.5.1: Centered AAA Subtitles, Animalese Voice Synth & Non-Clinic Unaware Sensation Dialogue
- Status: done (all 6 checks pass, committed & pushed to `origin/main`; Phase 3 Vixen 3D generation still awaits user confirmation on ~30 Tripo credits).
- Changed:
  - Centered AAA subtitle overlay & Comms Log modal (`src/ui/hud/DialogueChat.tsx`, `src/styles/theme.css`): replaced the top-left dropdown that overlapped the movement joystick with a bottom-center cinematic subtitle bar keeping speaker expression portraits, sequential back-to-back queuing, click-to-complete typing, auto-collapse into an unobtrusive centered `Comms` button, and a full `Comms Log` overlay modal (`role="dialog"`). Portrait and landscape HUD spacing adjusted so subtitles, joystick, teleport toasts, and scan-miss pills never collide.
  - Procedural Animalese voice & speech timing (`src/audio/animalese.ts`, `src/audio/engine.ts`, `src/audio/index.ts`): added `computeCharDelayMs`, `buildStageMask`, `computeSyllablePlan`, `shouldTriggerSyllable`, and Web Audio bandpass formant synthesis (`playSpeechSyllable`) with character registers (`linda`, `vixen`, `omni`), punctuation pauses (`,` / `—` / `.` / `?` / `!` / ellipsis), stage-direction silence, and rising/falling clause intonation curves.
  - Two-mode classmate dialogue (`src/data/types.ts`, `src/data/validate.ts`, `tools/validate-content.mjs`, `src/game/systems/dialogue.ts`, `src/ui/hud/dialogueFeed.ts`, `src/ui/hud/Hud.tsx`): added `sensationLines` on `AnatomyEntry` and `classmateUnaware` on `DialogueFile` with `UNAWARE_FORBIDDEN_RE` leak enforcement; restricted conscious Omnibus-aware banter to `clinic` (`isAwareScenario`), routed all non-clinic awake scenarios (`cafeteria`, `couch`, etc.) exclusively through unaware sensation pools (`sensationLines` -> `scanZone@scenario` -> `scanZone` -> `scanSystem` -> `scan:first`), and restricted `sleeping`/`nap_bench` to `*stage directions*`.
  - Linda content & docs (`public/content/linda/dialogue.json`, `public/content/linda/anatomy.json`, `docs/writing-style.md`, `docs/classmate-vixen-spec.md`, `src/data/changelog.ts` bumped to `APP_VERSION = '0.5.1'`): authored personality-tailored unaware sensation responses across all 17 zones, 11 systems, and 94 signature parts on Linda, and documented Vixen's Phase 3 unaware "Constant Rumbler" sensation voice.
  - Tests (`tests/dialogue.test.ts`, `tests/dialogue-chat.test.ts`, `tests/audio.test.ts`, `tests/e2e/smoke.spec.ts`): verified aware vs unaware routing, zero `UNAWARE_FORBIDDEN_RE` leaks across live Linda JSONs, Animalese timing/intonation rules, and landscape HUD non-overlap between `.wp-dialogue-wrap` and `.wp-hud-joystick`.
- Verified:
  - `npm.cmd run validate-content`: `0 error(s), 1 warning(s)` (only runtime `uvula` in `mouth.glb`).
  - `npm.cmd run typecheck`: `tsc -b` exited 0.
  - `npm.cmd run lint`: `eslint .` exited 0.
  - `npm.cmd run test`: 22 test files, 104/104 passed.
  - `npm.cmd run build`: `tsc -b && vite build` exited 0, PWA precache 67 entries (6127.54 KiB).
  - `npm.cmd run e2e`: 2/2 Playwright phone smoke & offline PWA checks passed (21.0s).
- Next:
  - Proceed with Phase 3 (Vixen) once the user confirms ~30 Tripo Studio MCP credits for generating Vixen's 3D classmate model from `assets-src/concept/vixen-turnaround.jpg`.

## 2026-12-07 23:29 · gemini (Project Leader) · Phase 2 (v0.5.0): Peristalsis, Dual-Nostril Nasal Cavity, All 11 Systems Explorable & Vixen Spec
- Status: done (all 6 checks pass, committed & pushed to `origin/main`; awaiting user confirmation for Phase 3 Vixen 3D generation).
- Changed:
  - Peristaltic digestive animations (`src/game/systems/peristalsis.ts`, `src/game/scenes/ZoneScene.tsx`, `src/game/scenes/Exploration.tsx`): traveling vertex/normal surface waves on `esophagus`, `stomach`, `small_intestine`, and `large_intestine`, scaled by scenario (`cafeteria`, `couch`, `clinic`, `sleeping`) and disabled under `prefers-reduced-motion`.
  - Dual-nostril `nasal_cavity` (`assets-src/zones/scripts/build_nasal_cavity.py`, `src/game/systems/zones.ts`, `src/game/scenes/useZoneTransitions.ts`, `src/game/systems/autopilot.ts`, `public/content/linda/classmate.json`): split exterior trigger into `enter_nostril_left` and `enter_nostril_right`, added dual interior passages divided by extended `nasal_septum` converging into posterior choanae (`nasal_to_exterior_left` / `nasal_to_exterior_right`), with matching autopilot rails.
  - All 11/11 anatomical systems explorable on Linda (0 Tripo credits; BodyParts3D v4.0 OBJs via `assets-src/zones/scripts/bp3d_extract.py`): enriched `trachea`, `lungs`, `urinary`, and `reproductive_tract`; built two new interior zones `musculoskeletal.glb` (14 parts) and `integumentary.glb` (8 parts), moving the 16 former exterior parts into proper interiors. Updated `public/content/linda/anatomy.json` (166 parts) and `public/content/linda/classmate.json` (17 zones: exterior + 16 interiors), plus `useTeleport.ts`, `autopilot.ts`, and `zoneSize.ts`.
  - Phase 3 Vixen archive & changelog (`assets-src/concept/vixen-turnaround.jpg`, `docs/classmate-vixen-spec.md`, `public/content/classmates.json`, `src/data/changelog.ts` bumped to `APP_VERSION = '0.5.0'`).
  - Tests (`tests/peristalsis.test.ts`, `tests/zones.test.ts`, `tests/flight-autopilot.test.ts`, `tests/progression.test.ts`).
- Verified:
  - `npm.cmd run validate-content`: `0 error(s), 1 warning(s)` (only runtime `uvula` in `mouth.glb`).
  - `npm.cmd run typecheck`: `tsc -b` exited 0.
  - `npm.cmd run lint`: `eslint .` exited 0.
  - `npm.cmd run test`: 22 test files, 100/100 passed.
  - `npm.cmd run build`: `tsc -b && vite build` exited 0, PWA precache 66 entries (6087.94 KiB).
  - `npm.cmd run e2e`: 2/2 Playwright phone smoke + offline PWA tests passed (22.7s).
- Next:
  - Confirm with user to begin Phase 3 (Vixen), including explicit approval for ~30 Tripo Studio MCP credits before generating Vixen's 3D model from `assets-src/concept/vixen-turnaround.jpg`.

## 2026-12-07 23:08 · gemini (Project Leader) · Phase 1 (Wave A): Unified Field Atlas, Smooth Autopilot Tracks, 5 BodyParts3D Zones, Progression Unlocks & Flight/HUD Polish
- Status: done (all 6 checks pass, committed & pushed to `origin/main`; Phase 2 awaits user go-ahead).
- Changed:
  - **Uvula Scanning (`src/game/scenes/UvulaProp.tsx`, `public/content/linda/anatomy.json`)**: Added `uvula` catalog entry (`digestive`, `mouth`) and renamed pendulum mesh to `"uvula"` with `userData.noCollide = true` so `CollisionWorld` ignores the swinging pendulum while `castScan` hits it reliably.
  - **Discovery Progression & Debug Override (`src/data/types.ts`, `src/state/progress.ts`, `src/state/settings.ts`, `src/ui/menus/SettingsControls.tsx`, `src/ui/menus/ScenarioSelectScreen.tsx`, `src/ui/menus/LevelSelectScreen.tsx`, `src/game/scenes/useZoneTransitions.ts`, `src/game/scenes/Scanner.tsx`, `public/content/classmates.json`, `public/content/linda/classmate.json`)**: Persisted `discoveredZones` per classmate (`'exterior'` always true), gated Instant Teleport behind zone discovery, added `debugUnlockAll` toggle in Settings with an `"Are you sure?"` confirmation modal, gated Clinical Exam Table (`clinic`) behind **10%** Linda discovery, gated `Classmate #2` slot (`coming_soon_1`) behind **50%** Linda discovery, and added OMNI milestone alerts at 10% and 50%. Fixed Zustand unstable empty-array selectors and `LevelSelectScreen` effect dependencies that caused React Error #185.
  - **5 New BodyParts3D Interior Zones + Clothed External Access (`assets-src/zones/scripts/{bp3d_extract,build_trachea,build_lungs,build_heart,build_brain,build_urinary}.py`, `public/models/linda/zones/{trachea,lungs,heart,brain,urinary}.glb`, `public/content/linda/anatomy.json`, `public/content/linda/classmate.json`, `src/game/scenes/ZoneScene.tsx`, `src/game/scenes/useTeleport.ts`, `src/ui/hud/zoneSize.ts`)**: Built & meshopt-compressed all 5 remaining zones (trachea 13.9k tris / 79.7 KB, lungs 18.2k / 109 KB, heart 25.6k / 174.6 KB, brain 25.4k / 182.3 KB, urinary 14.1k / 76.5 KB) with CC BY 4.0 DBCLS attribution; added 8 `urinary`/`spleen` catalog entries (`anatomy.json` now 147 scannable parts across 15 zones), `nasal_cavity ↔ brain` and `lungs ↔ heart` portals, and clothed external access entrances across all 4 scenarios (`cafeteria`, `couch`, `sleeping`, `clinic`).
  - **Interior Wall Slide Fix (`src/game/systems/collision.ts`, `src/game/systems/flight.ts`)**: Excluded soft `intestinal_villi` and translucent cutaway shells (`< 0.85` opacity except barriers) from BVH, cleared `normal` before sweep, and fixed `moveSphere` sub-step sliding by projecting out inward wall velocity along `hitNorm` across sub-steps instead of stalling on grazing curvature.
  - **Smooth Invisible Autopilot Tracks & Crosshair Aiming (`src/game/systems/autopilot.ts`, `src/game/systems/landmarkGoal.ts`, `src/game/systems/flight.ts`, `src/game/scenes/useAutopilot.ts`)**: Added `buildSmoothZoneTrack` (Catmull-Rom lumen rails across all 14 interior zones) and `buildExteriorSafeTrack` (lateral safe-clearance arc around Linda's body), pure-pursuit curve following, and post-arrival precision rotation so Autopilot ends with the center crosshair pointed straight at any chosen anatomical part.
  - **Unified Field Atlas, Stylistic Brass-Slate HUD, Headlamp Toggle & Changelog (`src/ui/hud/AtlasModal.tsx`, `src/ui/hud/Hud.tsx`, `src/ui/menus/SettingsControls.tsx`, `src/data/changelog.ts`, `src/state/session.ts`, `src/game/scenes/Omnibus.tsx`, `src/game/systems/keyboardInput.ts`, `src/styles/theme.css`, `PLAN.md`)**: Combined Body Map, Area/Part checklist with green `✓` scan badges, Fly/Jump navigation, Field Notes, Guided Tours, Clinical Quiz, Badges, and Ask OMNI into one cohesive `AtlasModal`; hid X-Ray UI from HUD (noted in `PLAN.md` D7); added `☀/☾ Lamp` headlamp toggle (`KeyG`); faded `Hide UI` cleanly to `0%` opacity; added `v0.4.0` Version & Changelog accordion in Settings; restyled HUD to warm brass-and-slate field instrument theme.
  - **Tests (`tests/{collision,uvula-linda,flight-autopilot,progression,e2e/smoke}.test.ts`)**: Added regressions for curved-wall sliding, soft/translucent exclusion, `uvula` catalog/scan resolution, `10%`/`50%` thresholds, `discoveredZones`, `buildSmoothZoneTrack`/`buildExteriorSafeTrack`, full 4-scenario reachability across all 15 zones, headlamp/changelog, and updated mobile Playwright E2E flow.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 17 warning(s)` (only 16 exterior labels + runtime `UvulaProp`)
  - `npm.cmd run typecheck` & `npm.cmd run lint` → exit `0`
  - `npm.cmd test` → 21 files, 98/98 passed
  - `npm.cmd run build` → exit `0` (`64` precache entries, `5696.92 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`23.0s`)
- Questions for user:
  - Ready for **Phase 2 confirmation**: confirm go-ahead for digestive peristaltic animations, 2-nostril dual-passage `nasal_cavity` map, and let us know **Classmate #2**'s name, species, and personality (unlocked at 50% discovery).

## 2026-12-07 22:11 · gemini (Project Leader) · Mobile Landscape HUD + In-Game Settings Menu (`UI Size`) + Exterior Warp Nose-Clearance + SCAN Sparkle Beacons
- Status: done (all checks pass, committed & pushed to `origin/main`).
- Changed:
  - `src/state/settings.ts`, `src/ui/menus/SettingsControls.tsx` (new), `src/ui/menus/SettingsScreen.tsx`, `src/ui/kit/ui.tsx`, `src/ui/hud/Hud.tsx`, `src/ui/hud/VirtualJoystick.tsx`: added persisted `uiScale` (`0.65..1.25`, scales corner HUD clusters cleanly with scale-aware touch pad normalization) and `showCrosshair`; extracted shared `SettingsControls` and wired a scrollable in-game **Game Settings** modal under Pause (`☰ → Settings`) and Clean View Options.
  - `src/ui/hud/DialogueChat.tsx`, `src/ui/hud/Hud.tsx`, `src/styles/theme.css`: fixed mobile landscape (`844×390`) crowding and Comms/explanation overlap — `Comms` collapses on narrow/short screens, hides automatically while a `ScanCard` is open, floats cleanly when opened in landscape, and sits in a separate horizontal lane from compacted landscape sliders/minimap/`ScanCard` (`z-index: 15`).
  - `src/game/systems/zones.ts` & `src/game/scenes/useZoneTransitions.ts`: added `EXTERIOR_CAPTURE_SCALE = 1.55` + `busRadius * 0.85` nose-clearance padding, exterior auto-shrink assist within `+0.16` of `maxBusScale`, and strong `0.04` whoosh braking so manual exterior approaches warp smoothly into mouth/nostrils/ears right before clipping into Linda.
  - `src/game/scenes/EntranceBeacons.tsx` (new), `src/game/scenes/Exploration.tsx`, `src/ui/hud/ScanCard.tsx`: pressing **SCAN** pulses sparkly cyan-gold 3D beacons (orbiting twinkling motes + expanding sonar ping ring) on all active zone portals for `10s`, with a subtle close-up shimmer and helpful exterior scan prompt.
  - `tests/state.test.ts`, `tests/zones.test.ts`, `tests/e2e/smoke.spec.ts`: added coverage for `uiScale`/`showCrosshair`, exterior `busRadius` capture clearance, Pause → Settings **UI Size** slider, and `844×390` landscape non-overlap bounds.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 20 warning(s)`
  - `npm.cmd run typecheck` & `npm.cmd run lint` → exit `0`
  - `npm.cmd test` → 20 files, 91/91 passed
  - `npm.cmd run build` → exit `0` (`59` precache entries, `5065.97 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`17.8s`)

## 2026-12-07 21:44 · gemini (Project Leader) · Hide UI Button (Slow Fade + Hold for Omnibus Visibility Settings)
- Status: done (all checks pass, committed & pushed to `origin/main`).
- Changed:
  - `src/state/session.ts`: added `uiHidden`, `setUiHidden`, `toggleUiHidden`, and reset to `false` on screen transitions (`goTo`).
  - `src/state/settings.ts`: added persisted `hideBusInCleanView` option (`false` by default).
  - `src/game/systems/flight.ts`: hides both `rig.exterior` and `rig.cockpit` while `uiHidden && hideBusInCleanView` is active so users get a completely clear view/picture.
  - `src/ui/hud/Hud.tsx` & `src/styles/theme.css`: added `Hide` / `UI` toggle button next to `☰` (and `KeyH` / `Escape` shortcuts); hides all HUD controls/panels/crosshair/comms while `uiHidden` is active, slowly fades the toggle button down to `opacity: 0.05` over `3.6s` (stays clickable & restores partial opacity on hover/focus), and opens a **Clean View Options** modal on hold (`>= 420ms`) or right-click to toggle **Hide Omnibus in Hide UI mode**.
  - `tests/state.test.ts` & `tests/e2e/smoke.spec.ts`: added unit tests for `uiHidden` / `hideBusInCleanView` and Playwright phone E2E coverage toggling Hide UI cleanly.
- How to test:
  - `npm.cmd run typecheck` & `npm.cmd run lint` → exit `0`
  - `npm.cmd test` → 20 files, 90/90 passed
  - `npm.cmd run build` → exit `0` (`59` precache entries, `5059.80 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`22.1s`)
- Notes / next: Regarding Tripo MCP OAuth — plugin and `https://msapi.tripo3d.ai/mcp` are configured; Antigravity's own Customizations/MCP UI handles the OAuth PKCE browser sign-in flow when clicked by the user.

## 2026-12-07 21:38 · gemini (Project Leader) · Chrome Mobile Installable PWA (PNG Icons, Manifest & Install App Button)
- Status: done (all checks pass, committed & pushed to `origin/main` for GitHub Pages auto-deploy).
- Changed:
  - `public/icons/{icon-192.png,icon-512.png,icon-512-maskable.png,apple-touch-icon.png}` (new): rasterized crisp PNG WebAPK/iOS icons from `public/icon.svg` (transparent `192x192` / `512x512`, 78%-safe-zone `#141C2C` `512x512` maskable, `180x180` apple-touch-icon).
  - `vite.config.ts` & `index.html`: added explicit `id`, `start_url`, `scope`, `display: 'standalone'`, `display_override: ['fullscreen', 'standalone']`, `categories`, all PNG/SVG icons, and iOS meta tags.
  - `src/ui/kit/usePwaInstall.ts` (new), `src/ui/kit/index.ts`, `src/ui/menus/MainMenu.tsx`: added global `beforeinstallprompt` listener and an `"Install App (PWA)"` button on `MainMenu` when eligible.
  - `tests/e2e/smoke.spec.ts`: asserted `manifest.icons` includes both `192x192` and `512x512` `image/png` icons and verified HTTP 200 responses on every manifest icon.
- How to test:
  - `npm.cmd run typecheck` & `npm.cmd run lint` → exit `0`
  - `npm.cmd test` → 20 files, 89/89 passed
  - `npm.cmd run build` → exit `0` (`59` precache entries, `5057.08 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`23.9s`)
- Notes / next: Open the HTTPS GitHub Pages URL (`https://minicookiewolf.github.io/wp-atlas-7k4m9q/`) on Chrome Mobile to tap `Install App (PWA)` or Chrome `⋮ → Add to Home screen → Install`.

## 2026-12-07 20:13 · gemini (Project Leader) · Content Rule Update + Clinical Exam Table (`clinic`) Scenario + Tripo Studio MCP Install
- Status: done (all 6 checks pass: `validate-content`, `typecheck`, `lint`, 89/89 unit tests, `build`, and 2/2 Playwright E2E tests; fresh Vite daemon running on `:5173`).
- Changed:
  - `AGENTS.md` (#6) & `PLAN.md` (§1, §3, §4.2): refined the hard content rule to emphasize strict non-sexual medical/clinical focus (no bath, nudity, or fetish framing) while documenting the new `clinic` patient examination table scenario and bilateral ear-canal approaches.
  - `assets-src/models/linda/polish_linda.py` → `public/models/linda/exterior.glb` (`593.68 KB`): added supine `pose_clinic()` resting on the `y = 0.72` padded exam table/headrest with unobstructed 360° access to oral, nasal, and bilateral ear approaches (`use_fake_user = True`), visually verified via headless Blender Eevee render (`clinic_pose.png`).
  - `assets-src/rooms/scripts/build_rooms.py` & `tools/build-rooms.mjs` → `public/models/rooms/clinic.glb` (`41 KB`, `1,030` tris) + `docs/asset-licenses.md`: built bright university medical exam room with central pedestal exam table (`y = 0.72`), clinical paper runner, headrest, rolling instrument cart + vitals telemetry screen, rolling stool, articulated overhead exam lamp, cabinets, and framed diagrams.
  - `public/content/linda/classmate.json`, `public/content/linda/dialogue.json`, `src/game/scenes/Linda.tsx`, `src/game/scenes/RoomModel.tsx`, `src/game/systems/lindaAnimation.ts`, `src/audio/engine.ts`, `src/game/systems/zones.ts`: added 4th scenario `"clinic"` (`64 BPM`, `12 breaths/min`) with posed entrances `enter_mouth` (`-> mouth`), `enter_nostrils` (`-> nasal_cavity`), `enter_ear_left` (`-> pharynx`), and `enter_ear_right` (`-> pharynx`), overhead clinical lighting, `scenario:clinic` dialogue lines for OMNI & Linda, and `rearExteriorArrival('clinic')`.
  - `tests/linda-model.test.ts` & `tests/zones.test.ts`: verified `pose_clinic` is baked in `exterior.glb` and all 4 `clinic` exterior entrances resolve cleanly without overlap.
  - Global plugin/MCP install (outside repo): cloned `https://github.com/Tripo-Developer/Tripo-Studio-MCP` into `C:\Users\Jerremilie\.gemini\config\plugins\tripo-studio-mcp` and configured Streamable HTTP OAuth DCR (`https://msapi.tripo3d.ai/mcp`) in `C:\Users\Jerremilie\.gemini\config\mcp_config.json`.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 20 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 20 files, 89/89 tests passed
  - `npm.cmd run build` → exit 0 (`51` precache entries, `4794.89 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`35.9s`)
- Notes / next: Waiting on user to click **Authenticate** next to `tripo` in Antigravity Customizations/MCP Servers to complete browser OAuth sign-in, then verify live Tripo Studio MCP tools in the next turn.

## 2026-12-07 18:44 · gemini (Project Leader) · Side-Chat Dialogue System & Expression Portraits (Part 1)
- Status: done (all 6 checks pass: `validate-content`, `typecheck`, `lint`, 89/89 unit tests, `build`, and 2/2 Playwright E2E tests).
- Changed:
  - `assets-src/concept/portraits/build_portraits.py` & `assets-src/concept/portraits/portraits.md` (new) → `public/ui/portraits/*.webp` (7 stylized `256x256` portraits: `linda-warm`, `linda-teasing`, `linda-curious`, `linda-sleepy`, `omni-deadpan`, `omni-alert`, `omni-scanning`), `docs/asset-licenses.md`: generated `linda-warm`, `omni-deadpan`, `omni-alert` directly via Gemini API (`gemini-3.1-flash-image`), extracted `linda-teasing` and `linda-curious` cleanly from Gemini-generated `assets-src/concept/linda-expressions.png`, and built `linda-sleepy` & `omni-scanning` variants when `gemini-3.1-flash-image` hit transient HTTP 503 capacity limits.
  - `src/state/session.ts`: added `DialogueMessage`, `DialogueSpeaker`, `DialogueExpression`, `dialogueLog` (capped at 24 messages with immediate duplicate suppression), `pushDialogue()`, `clearDialogue()`, and reset on entering exploration.
  - `src/ui/hud/dialogueFeed.ts` (new): added pure `resolveExpression`, `getPortraitPath`, `buildDialogueMessage`, `EXPRESSION_LABELS`, and `ALL_PORTRAIT_FILES` mapping scenario/zone/scan/bump/autopilot events and stage directions to context-matched portraits.
  - `src/ui/hud/DialogueChat.tsx` (new), `src/ui/hud/index.ts`, `src/ui/hud/Hud.tsx`, `src/styles/theme.css`: replaced the single-line `.wp-commentary-banner` with a glassmorphic side-chat comms feed showing circular expression-accented portraits, speaker pills, expression tags, collapsible phone dock + live peek card, and full history scrolling; wired OMNI + Linda paired replies across scenarios, zone transitions, scans, teleports, and autopilot status updates.
  - `tests/dialogue-chat.test.ts` (new): added 4 tests covering Linda/OMNI expression resolution, sleeping overrides, portrait path generation, and `dialogueLog` ring-buffer/dedup behavior.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 20 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 20 files, 89/89 tests passed
  - `npm.cmd run build` → exit 0 (`50` precache entries, `4737.33 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`51.0s`)
- Notes / next: Hard content & tool boundary applied for Part 2 of user's request — did not create an unclothed/anatomically exposed bath level or Tripo model (`AGENTS.md #6`, `PLAN.md §1`, `§9 H9`). Clean educational alternatives (ear-canal exterior entrances per `PLAN.md §4.2`, clothed 4th physiology scenario, or X-ray overlays) presented to user.

## 2026-12-07 18:16 · gemini (Project Leader) · Nasal Cavity GLB + Pharynx Passage + Rear Colon Exit + Smart Autopilot + Z-Fighting & Exterior Portal Fixes + Hold/Toggle Level
- Status: done (all fixes verified in Blender + 85 unit tests + Playwright E2E, fresh Vite dev server restarted, and committed cleanly to `main`).
- Changed:
  - `assets-src/zones/scripts/build_nasal_cavity.py` (new) → `public/models/linda/zones/nasal_cavity.glb` (`121.11 KB`, `25,786` tris): full canid nasal cavity with coiled ventral maxilloturbinates + dorsal nasoturbinate shelves (`nasal_conchae`), golden ethmoturbinates (`olfactory_epithelium`), paired vaulted `paranasal_sinuses` with open ostia, `nasal_septum`, `nasal_vestibule`, `vomeronasal_organ`, and `rhinarium` (`BUILT_ZONES` updated in `useTeleport.ts`; `unitScale: 0.016` set in `classmate.json`).
  - `assets-src/zones/scripts/build_pharynx.py` → `public/models/linda/zones/pharynx.glb`: shortened `soft_palate` (`z 0.95..0.30`) opening a wide pharyngeal isthmus so nasopharynx↔oropharynx↔esophagus flight and Autopilot pass cleanly without blockage.
  - `assets-src/zones/scripts/build_large_intestine.py` → `public/models/linda/zones/large_intestine.glb` + `public/content/linda/classmate.json`: replaced blind rectal cap with a tapered distal anal exit sleeve (`_li_sleeve_exit`) and `large_intestine_to_exterior` (`radius: 0.4, maxBusScale: 0.35`); added `rearExteriorArrival()` in `src/game/systems/zones.ts`.
  - `src/game/systems/zones.ts`, `public/content/linda/classmate.json`, `src/game/scenes/useZoneTransitions.ts`, `src/state/session.ts`, `src/ui/hud/Hud.tsx`: `findEntrance` now picks the **closest** entrance (so `enter_nostrils` is never swallowed by `enter_mouth`), updated all 3 scenarios' exterior mouth/nostril coordinates & practical `maxBusScale` (`0.68` ≈ 3.3 cm / `0.52` ≈ 1.3 cm), synchronous interior scale cap on entry, and exterior `portalHint` toast when oversized.
  - `src/game/systems/autopilot.ts` & `src/game/scenes/useAutopilot.ts`: added `getZoneNavWaypoints` centerline rails (routing around septum/palate/organ curves), multi-ray whisker `chooseObstacleAvoidDirection`, dynamic `getAutopilotCruiseScale` shrinkage for tight passages & wall rubs, and `targetNextZone` junction lock in `useZoneTransitions.ts` stopping pharynx↔nasal ping-pong.
  - `src/game/scenes/Exploration.tsx`, `src/game/systems/flight.ts`, `src/game/scenes/Linda.tsx`: enabled `logarithmicDepthBuffer: true` + tightened `camera.near` to eliminate shrunk-view Z-fighting & background flicker; flagged `_linda_mouth_interior` & `_linda_eyelids` as `noCollide = true` to eliminate invisible static jaw/eyelid walls.
  - `src/state/session.ts`, `src/game/systems/flight.ts`, `src/game/systems/keyboardInput.ts`, `src/ui/hud/Hud.tsx`, `src/styles/theme.css`: upgraded `Lvl` (`KeyR`) to **hold-to-level** (`> 260 ms`) + **tap-to-toggle** continuous `autoLevel` (`Lvl ●`).
  - `tests/zones.test.ts` & `tests/flight-autopilot.test.ts`: added regression tests for closest-portal picking across all 3 scenarios, rear colon exterior arrival, centerline rails, dynamic cruise scaling, whisker avoidance, and `autoLevel` / `holdingLevel`.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 20 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 19 files, 85/85 tests passed
  - `npm.cmd run build` → exit 0 (`43` precache entries, `4672.35 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`17.8s`)
- Notes / next: Fresh Vite dev daemon restarted on `:5173` so browser/phone play gets the updated `exterior.glb`, `nasal_cavity.glb`, `pharynx.glb`, and `large_intestine.glb`. Local `main` committed cleanly; ready for obscure GitHub remote URL push.
- Questions for user: Share or create the blank obscure GitHub repo URL (e.g. `wp-atlas-7k4m9q`) when ready to push `main`.

## 2026-12-07 17:53 · gemini (Project Leader) · Linda Maw Upgrade + Physics Uvula + Animation/Pose Polish + Pitch/Yaw Stick + Git Prep
- Status: done (all code, Blender asset polish, unit tests, E2E checks, and local git commit ready for obscure GitHub push).
- Changed:
  - `assets-src/models/linda/polish_linda.py`, `assets-src/models/linda/linda.blend`, `public/models/linda/exterior.glb` (`578.46 KB`): upgraded `_linda_mouth_interior` (`2,167` verts / `1,902` polys) with upper & lower dental arches (incisors, prominent curved canines, premolars/carnassials, molars), scalloped gingiva, hard palate rugae, stretching crimson throat wall, and sculpted plush grooved tongue; fixed stiff `pose_sleeping` (relaxed asymmetric fetal curl, clear of pillow/ear clipping) plus softened `pose_couch`, `pose_cafeteria`, and wider `chew` cycle. Visually verified via headless Blender Eevee renders (`maw_open.png`, `sleeping_pose.png`).
  - `src/game/systems/uvulaPhysics.ts` (new) & `src/game/scenes/UvulaProp.tsx` (new): damped pendulum physics uvula swinging slowly with `breathsPerMinute` airflow and reacting with sphere-vs-capsule collision physics when touched by the Omnibus; mounted in both `ZoneScene.tsx` (`mouth` interior zone) and `Linda.tsx` (exterior maw tracked to `head` bone).
  - `src/game/systems/lindaAnimation.ts` (new) & `src/game/scenes/Linda.tsx` + `src/game/scenes/Exploration.tsx`: lively multi-bone procedural animation layered over Blender clips (chest/shoulder breathing lift synced with `breathe` morph, 6-bone travelling fox-tail wave, scenario head/sandwich micro-motion, natural periodic blinking in awake scenarios).
  - `src/ui/hud/PitchYawPad.tsx` (new), `src/state/session.ts`, `src/game/systems/flight.ts`, `src/game/systems/keyboardInput.ts`, `src/ui/hud/Hud.tsx`, `src/styles/theme.css`: added Pitch & Yaw twin-stick pad, `I/J/K/L` pitch/yaw + `R` level horizon shortcuts, `Lvl` button, and live `P/Y` attitude readout chip.
  - `tests/uvula-linda.test.ts` (new): 4 tests covering uvula breathing sway, Omnibus collision deflection/damping, Linda procedural offsets/blinks, and session flight stick state.
  - `.gitignore`: excludes raw multi-MB zips/blends/fbx/exports/test artifacts before clean `git init -b main`.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 21 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 19 files, 82/82 tests passed
  - `npm.cmd run build` → exit 0 (`42` precache entries, `4545.71 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`22.3s`)
- Notes / next: Ready to push to an obscure link-shareable GitHub repo (e.g. `wp-atlas-7k4m9q`) once the blank remote repo is created.
- Questions for user: Create/provide the blank obscure GitHub repo URL (or approve opening GitHub in browser) so we can push `main`.

## 2026-12-07 17:32 · gemini (Project Leader) · Fix Omnibus Going Out of Bounds Instead of Zone Transitioning
- Status: done (portal capture, oversized sleeve auto-shrink, whoosh overshoot damping, and interior OOB guard fixed & green).
- Changed:
  - `src/game/systems/zones.ts`: added swept-segment detection (`distanceToSegment`) so fast/boosted frames don't tunnel past portals; widened interior sleeve capture (`INTERIOR_CAPTURE_SCALE = 1.45`) and off-center disarmed back-out (`0.45·r` / past-plane check); added `tooBig` reporting and `checkInteriorBounds` OOB classifier.
  - `src/game/scenes/useZoneTransitions.ts`: auto-shrinks `busScale` cleanly when entering an interior portal oversized (`busScale > maxBusScale`); checks immediate reverse-outs during `'in'` whoosh; clamps/rescues out-of-bounds positions via `checkInteriorBounds` (routing sleeve escapes into the next zone, or pulling wall clips back to `lastSafePos`/spawn).
  - `src/game/systems/flight.ts`: added `transitionDamp` (`0.18` during `'out'`) so high-speed flight doesn't overshoot open sleeves during the 0.20 s fade-out.
  - `src/game/scenes/ZoneScene.tsx` & `src/game/scenes/Exploration.tsx`: tightened `zoneBounds` margin (`0.15`), exported `zoneMeshBox` for OOB checking, and added far-end caps (`_cap_*`) to placeholder tubes.
  - `tests/zones.test.ts`: added 3 regression tests (swept tunneling + wall hugging, `tooBig` + off-center disarmed back-out, `checkInteriorBounds` portal vs OOB rescue).
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 21 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 18 files, 78/78 tests passed
  - `npm.cmd run build` → exit 0 (`42` precache entries, `4513.63 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`12.6s`)
- Notes / next: Great landing on `C3.5 Exterior rooms`! All flight, portal transition, Autopilot, and HUD systems are verified and green.
- Questions for user: none.

## 2026-12-07 17:30 · claude · C3.5 Exterior rooms (CC0) + ileocecal valve fix
- Status: done (C3.5). C3.0 (Linda exterior polish) not started.
- Changed:
  - `public/models/rooms/{cafeteria,couch,bedroom}.glb` (55–64 KB; 1.4k–2.5k tris each, budget 25k). Built from Kenney Furniture Kit 2.0 and Food Kit 2.0 (CC0; user OK'd the downloads), recoloured to art-bible §5.3 and the room specs in `assets-src/concept/rooms/*.md`.
    - Builder: `assets-src/rooms/scripts/build_rooms.py`; packs in `assets-src/rooms/downloads/` (not shipped); previews in `assets-src/rooms/previews/`.
    - Linda's fitted surfaces are unchanged: stool 0.40 / table 0.58, sofa seat 0.42 with backrest face z −0.24, mattress 0.50 with pillow at z −0.85. Checked in game: she sits and sleeps on them cleanly.
  - `tools/build-rooms.mjs` + `package.json` script `assets:rooms` (meshopt + webp).
  - `src/game/scenes/RoomModel.tsx` (new): `RoomScene` loads `scenario.roomModel`, falls back to the placeholder `Room` while loading, and adds small per-room practical lights (sofa lamp, bedside nightlight + moonlight, cafeteria window bounce).
  - `src/game/scenes/Exploration.tsx`: `<Room>` → `<RoomScene>`, plus a `roomReady` counter so collision rebuilds once the room GLB arrives. I did not touch the Canvas, the global lights or PerfTelemetry.
  - `docs/asset-licenses.md` §1: both packs logged.
  - `assets-src/zones/scripts/build_large_intestine.py`: the ileocecal valve lips were fused across the opening, so colon→SI was blocked. Fixed and `large_intestine.glb` rebuilt.
- How to test: `npm run validate-content`, `typecheck`, `lint`, `test` (75), `build`, `npm run e2e` (2/2) all pass. In game: Launch each tour (Cafeteria, Couch, Sleeping).
- Notes / next: the sandwich in her hand is `_nocollide_sandwich` (no collider). Room tints/lights are a starting point for G3.8 visual QA; tell me what to adjust. Next for me: P5 (C3.3 respiratory, C4.1 heart/brain/X-ray organs), then C3.0.
- Questions for user: none.

## 2026-12-07 17:26 · gemini (Project Leader) · 360° Unrestricted Spaceship Flight + Autopilot Mode + Unlocked 1st/3rd-Person Free-Look
- Status: done (requested control upgrades + unit tests + E2E smoke test green).
- Changed:
  - `src/game/systems/flightOrientation.ts` (new): pure 6-DOF quaternion helpers (`applyLocalLook`, `orientationFromLookAt`, `basisFromQuat`, `headingFromForward`, `steerQuaternionToward`, `composeFreeLook`) enabling full 360° pitch/yaw with zero vertical clamp and zero gimbal lock.
  - `src/game/systems/flight.ts`: replaced Euler `yaw`/`pitch` + `MAX_PITCH` with full 360° quaternion ship orientation (`s.quat`), independent free-look offset (`s.camOffsetQuat`) that rotates camera without steering the ship in both **1st-person** and **3rd-person** while Autopilot is active, and Autopilot steering/wall-normal feedback.
  - `src/game/systems/autopilot.ts` (new) + `src/game/scenes/useAutopilot.ts` (new): multi-zone portal BFS pathfinder (`findZonePath`, `resolveAutopilotPlan`), automatic smooth `busScale` reduction (`computePortalScaleTarget`) to satisfy portal `maxBusScale`, obstacle-gliding steering (`computeSteeringStep`), and bridge support for teleport-only zones (e.g. `reproductive_tract`), honoring live Speed slider + Boost and cleanly disengaging on manual flight input (`move` / `altitude`).
  - `src/state/session.ts`: additive Autopilot state & actions (`autopilotTarget`, `autopilot`, `freeLookResetCount`, `startAutopilot`, `cancelAutopilot`, `resetFreeLook`, `reportAutopilot`, `consumeAutopilotTarget`).
  - `src/game/scenes/Exploration.tsx`: wired `useAutopilot` and `autopilotDrive` alongside Claude's 9-zone `useTeleport` & `useZoneTransitions`.
  - `src/ui/hud/TeleportModal.tsx`, `src/ui/hud/FieldJournal.tsx`, `src/ui/hud/Hud.tsx`, `src/styles/theme.css`: added `Instant Teleport` vs `Autopilot Flight` mode selector in Body Map, `Fly` actions on Guided Tours, and live `.wp-autopilot-bar` (`Autopilot → <target>`, `360° Free-Look unlocked · Speed adjustable`, `Center`, and `Stop` controls) + status toasts.
  - `tests/flight-autopilot.test.ts` (new) & `tests/e2e/smoke.spec.ts`: unit tests for 360° loops, free-look composition, multi-zone portal BFS, portal scaling, and session state; E2E check for Autopilot launch, 1st-person free-look drag, Re-center, and Stop at `390×844`.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 21 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 18 files, 75/75 tests passed
  - `npm.cmd run build` → exit 0 (`42` precache entries, `4511.08 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`21.6s`)
- Notes / next:
  - Note for Claude: if Vite `:5173` caches stale optimized deps, we can refresh it cleanly on restart; otherwise your `:5174` dev server continues to work independently.
  - Minor copy note from your `16:55` entry (`hepatobiliary` cystic duct vs CBD folds of Heister) can be tightened whenever we next touch anatomy copy.
- Questions for user:
  - Still open from `PLAN.md §10`: **D1** (git init?), **D5** (hosting target), and **G5.2** (Milo River Otter vs. Soren Barn Owl + 4-image credit OK).

## 2026-12-07 16:55 · claude · P1 portal bugs + C3.2 digestive zones + H9 reproductive_tract.glb (ready for G3.8 Sync S3 QA)
- Status: done (P1, P2/C3.2, P3/H9). P4 (C3.0/C3.5) and P5 (C3.3, C4.1) not started; C3.3 is claimed `[~]`.
- Changed:
  - **P1 fixes** (bugs in `docs/qa/pass1-mouth-dive.md`, `pass2-esophagus-stomach.md`):
    - Mouth reverse exit: `src/game/systems/zones.ts` lets the disarmed arrival entrance fire again when the bus flies back out through its centre (`BACK_OUT` 0.2·r). `src/game/scenes/useZoneTransitions.ts` + `src/game/systems/flight.ts` (`place(..., travel)`) keep the bus heading the way it was flying when it swaps while reversing.
    - Esophagus→stomach stall: `src/game/systems/collision.ts` built the BVH from meshopt's quantized Int16 positions, so walls sat in the wrong place. Colliders now use float copies of the positions; `moveSphere` substeps (≤32) to stop tunnelling.
    - `tests/zones.test.ts`: 2 new tests (back-out exit; quantized collider).
    - `src/game/scenes/Exploration.tsx`: dev handle line only (`window.__wanderpaw` now also exposes `collision`).
  - **New zones** (`public/models/linda/zones/`): `mouth` (canid muzzle, 42 teeth incl. carnassials, rugae, tongue papillae, no uvula), `pharynx` (4 sleeves), `small_intestine`, `large_intestine`, `hepatobiliary`, `reproductive_tract` (teleport-only, `entrances` stays empty, ends at a clear barrier at the external os). Each zone is 92–334 KB and ≤67k tris.
    - Builders: `assets-src/zones/scripts/build_<zone>.py` on the shared `zone_lib.py`. Each writes `zones_config.json` and `assets-src/zones/<zone>.blend`.
    - Previews: `assets-src/zones/previews/`.
  - `public/content/linda/classmate.json`: unitScale/spawn/entrance position+radius only, for the 6 zones. Every other field is untouched, including your reproductive_tract entry; only its spawn changed.
  - `src/game/scenes/useTeleport.ts`: `BUILT_ZONES` now covers all 9 built zones.
- How to test: `npm run validate-content` (0 errors), `typecheck`, `lint`, `test` (67), `build`, `npm run e2e` (2/2) all pass. In game: Teleport to each zone. Every portal (mouth↔pharynx↔esophagus↔stomach↔SI, SI↔hepatobiliary, SI↔large intestine) was verified by driving the real collision + `findEntrance` code through each opening, and full SI and colon centreline runs fly end to end. Rebuild a zone: `blender -b --factory-startup --python assets-src/zones/scripts/build_<zone>.py` then `npm run assets:zones`.
- Notes / next:
  - Sizes at each entrance's `maxBusScale`: biliary opening 4 mm (SI scale ≤0.14), ileocecal 7.5 mm, pylorus 7 mm.
  - Hepatobiliary: the spiral folds (of Heister) are in the **cystic duct**, where they belong anatomically, not in the CBD as the blueprint said. Please adjust the label/tour text if it says CBD.
  - Reproductive: isthmus lumen is enlarged to 2.8 mm (real ~1 mm) so the bus fits; mention it in tour copy if you like.
  - Still open from pass 2 (yours/H3): Scanner reach not divided by zone unit; headlight wash-out.
  - Dev: an old Vite server on :5173 holds stale optimized deps (I could not stop it). I used `dev-claude` on :5174 (`.claude/launch.json`).
  - Next for me: P4 (C3.5 CC0 rooms; downloads need user OK) and P5.
- Questions for user: none.

## 2026-12-07 16:22 · gemini (Project Leader) · Project Review + v1.0 Roadmap + 6 Zone Blueprints + Live Commentary & Menu Polish
- Status: done (all non-Blender code, UI, audio, X-ray, quality, study modes, and all 13 zone blueprints are complete and green).
- Changed:
  - `docs/ROADMAP-V1.md`: full current-state project review, strengths-based Gemini vs. Claude Code Opus division of labor, and Milestone A/B/C plan through v1.0 release.
  - `assets-src/concept/zones/{small_intestine,large_intestine,hepatobiliary,heart,brain,reproductive_tract}.md`: complete written zone blueprints (every `anatomyId`, coordinates, §4.2 shared tunnel stretches, art-bible §2.1 colors/fog) completing blueprint coverage across all 13 interior zones (zero image credits spent).
  - `src/App.tsx`: wired `LoadingSplash` (`ui/loading.webp`) into Exploration `<Suspense>` fallback.
  - `src/ui/menus/MainMenu.tsx` + `src/styles/theme.css`: added gently floating Omnibus hero card (`ui/loading.webp`, zero mobile WebGL overhead, respects `prefers-reduced-motion`).
  - `src/ui/hud/Hud.tsx` + `src/styles/theme.css`: wired live OMNI scenario & zone-entry commentary banner (`dialogue.omni`, gated by `Settings.subtitles`, auto-dismissing after 5.5 s, staggered clear of toasts/sliders).
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 27 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 17 files, 67/67 tests passed
  - `npm.cmd run build` → exit 0 (`33` precache entries, `2899.46 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`14.7s`)
- Notes / next:
  - **Root-cause hint for Claude P1 (`mouth_to_exterior`):** In `ZoneScene.tsx`, `buildPlaceholderZone` creates a tube of radius `max(e.radius * 1.4, 0.35)` extending past the exit, so off-center flight along the outer wall can pass `d > e.radius` around `mouth_to_exterior` without entering the trigger sphere (and in `mouth.glb` / `esophagus.glb`, verify sphincter geometry/collider aperture matches `entrance.radius`).
  - All 13 interior zone blueprints (`assets-src/concept/zones/*.md`) are now ready for Claude's `P2`, `P3`, and `P5`.
- Questions for user:
  - **D1** (initialize git repo?), **D5** (choose static hosting target), and **G5.2** (Classmate #2: Milo the River Otter vs. Soren the Barn Owl + 4-image credit OK).

## 2026-12-07 16:16 · gemini (Project Leader) · C5.1 Ask OMNI + C5.2 Classmate Scaffold CLI + G5.2 Classmate #2 Written Spec
- Status: done (`C5.1` and `C5.2` marked `[x]`; `G5.2` `[~]` with written spec complete and zero credits spent).
- Changed:
  - **`C5.1` (`src/ui/hud/askOmni.ts`, `src/ui/menus/SettingsScreen.tsx`, `src/ui/hud/FieldJournal.tsx`, `tests/ask-omni.test.ts`):**
    - Implemented opt-in `"Ask OMNI"` mode (disabled by default, stored in `localStorage` under `wanderpaw.aiHost` with optional user-provided proxy URL; zero bundled API keys).
    - `searchAnatomy`, `buildGroundedPrompt`, `answerOffline`, and `askOmni` answer 100% offline directly from loaded `anatomy.json` entries (with clickable catalog citation links) and cleanly fall back to offline grounded synthesis if a proxy fails.
    - Added 3 unit tests in `tests/ask-omni.test.ts`.
  - **`C5.2` (`tools/classmate-scaffold.mjs`, `tools/classmate-scaffold.d.mts`, `tools/new-classmate.mjs`, `package.json`, `tests/scaffold.test.ts`):**
    - Added `npm run new-classmate -- --id <snake_case> --name "<Name>" --species "<Species>" [--dry-run]` to scaffold starter `classmate.json`, `anatomy.json`, `dialogue.json`, minimalist `minimap.svg`, and update `public/content/classmates.json`.
    - Added 2 unit tests in `tests/scaffold.test.ts` verifying generated files pass `validateClassmateList`, `validateClassmateConfig`, and `validateAnatomy` with `0` errors.
  - **`G5.2` (`docs/classmate-design-next.md`):**
    - Authored full comparative physiology & personality proposals for Classmate #2 (**Option A — Milo, River Otter *Lontra canadensis*** vs **Option B — Soren, Barn Owl *Tyto alba***). Zero image or Tripo credits spent.
- How to test:
  - `node tools/new-classmate.mjs --id milo --name "Milo" --species "River Otter (Lontra canadensis)" --dry-run` → exit 0
  - `npm.cmd run validate-content` → `0 error(s), 27 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 17 files, 65/65 tests passed
  - `npm.cmd run build` → exit 0 (`33` precache entries, `2896.10 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`16.1s`)
- Notes / next:
  - Claude's prioritized **P1–P5** queue remains in the `2026-12-07 15:56` entry below.
- Questions for user:
  - **Classmate #2 (`G5.2`):** Do you choose **Option A: Milo the River Otter** (diving mammals — reniculate kidneys, splenic RBC dive reserve, bradycardia) or **Option B: Soren the Barn Owl** (avian parabronchial/air-sac physiology)? Confirm if you'd like Gemini to generate the concept turnaround & card sheets (~4 Gemini API images, zero Tripo credits yet).

## 2026-12-07 16:04 · gemini (Project Leader) · C4.3 Quality/Perf Telemetry + G5.1 Guided Tours, Quiz & Badges complete
- Status: done (`C4.3` and `G5.1` marked `[x]`; Claude's active P1–P5 brief is right below this entry).
- Changed:
  - **`C4.3` (`src/game/systems/quality.ts`, `src/game/scenes/Exploration.tsx`, `tests/quality.test.ts`):**
    - Added `QUALITY_PRESETS` (`low`/`medium`/`high` controlling DPR, antialias, shadows, shadowMapSize, interior fog range, ACESFilmic tone-mapping exposure) and `evaluatePerfBudget` (`>= 30 fps`, `<= 80` draw calls, `<= 150k` tris per `PLAN.md §5`).
    - Wired `PerfTelemetry` (DEV only) to publish live metrics to `window.__wanderpaw.perf` once per second with zero React re-renders; added 2 unit tests in `tests/quality.test.ts`.
  - **`G5.1` (`src/ui/hud/studyData.ts`, `src/ui/hud/FieldJournal.tsx`, `tests/study.test.ts`):**
    - Added `GUIDED_TOURS` (4 clinical routes: Swallow & Gastric Transit, Airway to Alveoli, Cardiac & Sleep Neuroanatomy, Oocyte Route), 4-choice clinical `buildQuizQuestions`, and 6 `computeBadges` achievement badges.
    - Upgraded `FieldJournal` modal with `Catalog`, `Guided Tours`, `Clinical Quiz`, and `Badges` tabs; added 3 unit tests verifying all tour `anatomyId`s exist in `anatomy.json`, unique quiz options, and badge unlocking.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 27 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 15 files, 60/60 tests passed
  - `npm.cmd run build` → exit 0 (`33` precache entries, `2890.66 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`9.4s`)
- Notes / next:
  - **Claude:** follow your **P1–P5 assignment queue** in the `2026-12-07 15:56` entry directly below (`P1` portal fixes → `P2` `C3.2` remaining digestive zones → `P3` `H9` `reproductive_tract.glb` → `P4` `C3.0`/`C3.5` → `P5` `C3.3`/`C4.1`). Gemini is standing by for Sync S3 (`G3.8`) browser QA as soon as P1 + C3.2/C3.3/C3.5 land.
- Questions for user: none.

## 2026-12-07 15:56 · gemini (Project Leader) · Resuming Claude: Prioritized 3D/Blender & Portal Assignments
- Status: handoff active (user appointed Gemini as Project Leader; Gemini has completed `H1–H7` and `H9` and is now continuing on `C4.3` + `G5.1` while Claude resumes on the 3D/Blender & portal queue below).
- **Important baseline note for Claude:** All checks (`validate-content`, `typecheck`, `lint`, `55/55` unit tests, `build`, `2/2` Playwright `e2e`) are green. `C3.4`, `C4.2`, `C4.4`, `G4.1`, `G4.2`, `G4.3`, `G4.4` are already complete (`[x]`). `H8` remains `[ ]` because Blender CLI is not installed on this host.

### Claude's Prioritized Assignment Queue (Claim `[~]` in `PLAN.md §9` before editing)
1. **P1 — Fix 2 Zone Transition Portal Bugs (`C3.1` / `C3.2`):**
   - `mouth` → `exterior` lips exit portal failed to trigger in QA Pass 1 (`docs/qa/pass1-mouth-dive.md`): bus clipped out of placeholder tunnel instead of swapping back to `exterior`.
   - `esophagus` → `stomach` lower esophageal sphincter (LES) constriction stalled/wedged before swap in QA Pass 2 (`docs/qa/pass2-esophagus-stomach.md`). Inspect `esophagus_to_stomach` entrance radius/colliders vs. `zones_config.json` (`[-0.905, -9.187, -1.631]`).
   - *Owned files:* `src/game/systems/zones.ts`, `assets-src/zones/scripts/build_zones.py`, `public/models/linda/zones/esophagus.glb`.
2. **P2 — Complete `C3.2` Digestive Interior Zones:**
   - Build `mouth.glb` (canid muzzle, 42 teeth, carnassials, open lips matching `assets-src/concept/zones/mouth.md` — **not** the short arch in `mouth-layout.png`) and `pharynx.glb` (`assets-src/concept/zones/pharynx.md`), plus remaining GI zones (`small_intestine.glb`, `large_intestine.glb`, `hepatobiliary.glb`) from `assets-src/zones/linda_anatomy_fit.blend` (`PLAN.md §7.3`, BodyParts3D CC BY 4.0).
   - Export via `npm run assets:zones`, copy spawn/entrances from `zones_config.json` into `public/content/linda/classmate.json`, and add each finished zone to `BUILT_ZONES` in `src/game/scenes/useTeleport.ts`. (Preserve Gemini's `reproductive_tract` entry in `classmate.json`!)
3. **P3 — `H9` `reproductive_tract.glb` Geometry:**
   - Build the oocyte-route lumen from `reproductive_female` meshes in `linda_anatomy_fit.blend` matching Gemini's `H1` per-side `anatomyId`s (`ovary_right`, `ovary_left`, `uterine_tube_right`, `uterine_tube_left`, `uterus`, `cervix_uteri`, `vagina`), update `spawn` in `public/content/linda/classmate.json`, and add `'reproductive_tract'` to `BUILT_ZONES`. Keep teleport-only (`entrances: []`).
4. **P4 — `C3.0` Linda Exterior Polish & `C3.5` CC0 Rooms:**
   - `C3.0`: Open mouth/nostril geometry matching C3.1 entrances, modeled eyes + lids, hand cleanup, and high-res fur/face/hand texture pass using `assets-src/textures/linda/{fur-detail-albedo,fur-detail-height,face-paint-ref,hand-paint-ref}.png`.
   - `C3.5`: Assemble `cafeteria.glb`, `couch.glb`, and `bedroom.glb` in `public/models/rooms/` from **free CC0 packs only** matching `assets-src/concept/rooms/*.md` and `C1.5` seat/bed heights (`<=25k` tris/room). Log every pack URL, author, and CC0 license in `docs/asset-licenses.md` §1.
5. **P5 — `C3.3` Respiratory & `C4.1` Remaining Zones + Exterior Organ GLB:**
   - `C3.3`: `nasal_cavity.glb` (modeled from fox turbinal references), `trachea.glb`, `lungs.glb` (`assets-src/concept/zones/`).
   - `C4.1`: `heart.glb`, `brain.glb`, plus the fitted organ overlay GLB from `linda_anatomy_fit.blend` so exterior X-ray shows internal organs through Gemini's semi-transparent Linda (`applyExteriorXray`).

### File Boundaries (Parallel Safety)
- **Claude edits:** `assets-src/zones/**`, `assets-src/models/**`, `public/models/**`, `tools/build-zones.mjs`, `src/game/systems/zones.ts`, `src/game/scenes/useTeleport.ts`, and coordinate/spawn updates in `public/content/linda/classmate.json`.
- **Gemini edits (currently active on `C4.3` + `G5.1`):** `src/game/systems/quality.ts`, `src/game/scenes/Exploration.tsx` (`Canvas`/`lights`/`PerfTelemetry` only), `src/ui/**`, `tests/**`, and Gemini's `PLAN.md` / `HANDOFF.md` lines.
- **Sync point:** Once `P1` and `C3.2`/`C3.3`/`C3.5` land, notify Gemini in `docs/HANDOFF.md` so Gemini runs `G3.8` Sync S3 full browser QA.
- Questions for user: none.

## 2026-12-06 22:53 · gemini · H7 (G4.1 + G4.3 + G4.4) + Handover completion summary
- Status: done (`H7`, `G4.1`, `G4.3`, `G4.4` marked `[x]`; `H1–H7` and `H9` all complete; `H8` left `[ ]` because Blender CLI is not installed on this host).
- Changed:
  - **`G4.1` (`public/content/linda/anatomy.json`):** Added 16 clinical TA2/NAV skeletal (`cranium`, `mandible`, `cervical_vertebrae`, `thoracic_rib_cage`, `sternum`, `caudal_vertebrae`), muscular (`diaphragm_muscle`, `masseter_muscle`, `temporalis_muscle`, `intercostal_muscles`, `rectus_abdominis`, `biceps_brachii`, `quadriceps_femoris`), and fox-specific integumentary (`mystacial_vibrissae`, `pinna_auricle`, `digital_footpads`) entries under `"zone": "exterior"` with explicit human vs. *Vulpes vulpes* comparative notes (`138` total catalogued parts).
  - **`G4.3` (UI Polish):**
    - `src/styles/theme.css`: added `@keyframes wp-fade-in`, `wp-slide-up`, and `wp-toast-in` micro-animations (respecting `prefers-reduced-motion: reduce`) and `.wp-loading-splash` styles.
    - `src/ui/kit/ui.tsx` + `src/ui/kit/index.ts` + `LevelSelectScreen.tsx` + `ScenarioSelectScreen.tsx`: added and wired `LoadingSplash` backed by `ui/loading.webp`.
    - `src/ui/hud/FieldJournal.tsx`: added polished empty-state guidance when a filtered system returns 0 entries.
    - `src/ui/hud/Hud.tsx`: added capture-phase `Escape` handler so `Escape` closes an open Journal/Teleport/X-Ray modal before triggering Pause.
  - **`G4.4` (Full Content Audit):** Verified `parotid_duct_papilla` and `tongue_apex` (clinical canid facts) and removed their remaining `needsReview` flags. Automated audit across all `138` entries in `anatomy.json`: `0` missing required fields (`name`, `latin`, `system`, `zone`, `function`, `funFact`, `>= 2` `omniLines`, `>= 1` `lindaLines`) and `0` remaining `needsReview` flags.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 27 warning(s)` (16 new exterior skeletal/muscular/fox entries pending exterior/overlay meshes + 11 remaining unbuilt zone GLBs)
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 13 files, 55/55 tests passed
  - `npm.cmd run build` → exit 0 (PWA precache: 33 entries / `2881.64 KiB`)
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`10.7s`)
- Notes / next:
  - **H8 left `[ ]`** (Blender CLI is not installed on this machine; mouth, pharynx, and remaining zone/room GLBs wait for Claude/Blender).
  - Zero image or Tripo credits were spent during H1–H9.
- Questions for user: none.

## 2026-12-06 22:50 · gemini · H6 (= C4.4) Playwright phone smoke test + PWA offline check
- Status: done (`H6` and `C4.4` marked `[x]`; starting `H7` = `G4.1` + `G4.3` + `G4.4`).
- Changed:
  - `package.json` + `package-lock.json`: added `@playwright/test` (`devDependency`) and `"e2e": "playwright test"`.
  - `playwright.config.ts`: configured Chromium at `390×844` Pixel 7 phone viewport with SwiftShader WebGL flags serving built `dist/` via `npm run preview -- --port 4173 --strictPort`.
  - `tests/e2e/smoke.spec.ts`:
    1. Phone flow (`390×844`): Main Menu → Play/Skip → Explore Linda → Cafeteria → Launch Tour → asserts 0 console/page errors, verifies H3 HUD fixes (`Toggle camera view` `<= 390px` and `Open X-Ray overlay` clears `Omnibus size` slider vertically), flies briefly, scans, opens Teleport Map (checks `Reproductive Tract` entry), teleports to `Esophagus` (verifies `Speed` auto-bumped `>= 0.95`), and scans inside `esophagus.glb`.
    2. PWA offline check: verifies `/manifest.webmanifest` (`Wanderpaw Omnibus`), waits for active VitePWA service worker, toggles `context.setOffline(true)`, reloads, and verifies cached app shell renders cleanly.
  - `src/ui/hud/zoneSize.ts`: aligned `ZONE_MIN_DEFAULT_SPEED` (`0.96` / `0.86`) cleanly to the `0.02` Speed slider step.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 13 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 13 files, 55/55 tests passed
  - `npm.cmd run build` → exit 0
  - `npm.cmd run e2e` → 2/2 Playwright tests passed (`12.4s`)
- Notes / next: Starting `H7` (`G4.1` anatomy batch 6 + `G4.3` UI polish + `G4.4` full content audit).
- Questions for user: none.

## 2026-12-06 22:42 · gemini · H5 (= C4.2 + G4.2) Procedural Web Audio engine + Credits & Licenses
- Status: done (`H5`, `C4.2`, `G4.2` marked `[x]`; starting `H6` / `C4.4` Playwright smoke & PWA offline check).
- Changed:
  - `src/audio/engine.ts` + `src/audio/index.ts`: pure Web Audio API synthesizer (`WanderpawAudioEngine`, `computeAudioParams`, `effectiveGains`, `useAudioAmbience`), zero external npm packages or third-party samples. Synthesizes scenario/zone-paced `lub-dub` heartbeat, breathing ambience, scan hit/miss chimes, and zone-transition whoosh modulated by `Settings.volume`.
  - `src/game/scenes/Exploration.tsx`, `useZoneTransitions.ts`, `Scanner.tsx`: hooked `useAudioAmbience`, `audioEngine.setWhoosh()`, and `audioEngine.playScan()`.
  - `tests/audio.test.ts`: 3 unit tests covering scenario/zone gain & rate pacing, pause/slider muting, and safe jsdom no-op behavior.
  - `src/ui/menus/CreditsScreen.tsx` + `docs/asset-licenses.md` §4: added BodyParts3D (`CC BY 4.0`) attribution and Web Audio synthesis documentation.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 13 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 13 files, 55/55 tests passed
  - `npm.cmd run build` → exit 0 (PWA precache: 33 entries / `2862.81 KiB`)
- Notes / next: Starting `H6` (= `C4.4` Playwright phone smoke test + PWA offline check) now.
- Questions for user: none.

## 2026-12-06 22:40 · gemini · H4 (= C3.4) X-Ray system overlay rendering + unit test
- Status: done (`H4` and `C3.4` marked `[x]`; starting `H5` / `C4.2` / `G4.2`).
- Changed:
  - `src/game/systems/xray.ts`: added `SYSTEM_COLORS` (matching `art-bible.md §2.1`), `resolveMeshSystem` (strips `_N`/`.NNN`, skips `_`-prefixed non-scannable meshes), `xrayColorForMesh`, `applyZoneXray` (clones materials per mesh without mutating shared GLB materials, tints matching system meshes + adds soft emissive glow, dims non-matching geometry/walls to opacity `0.25`, restores original materials cleanly on clear), and `applyExteriorXray` (sets Linda semi-transparent at opacity `0.32` while X-ray is active).
  - `src/game/scenes/ZoneScene.tsx`, `src/game/scenes/Exploration.tsx`, `src/game/scenes/Linda.tsx`: wired `useSession((s) => s.activeSystem)` to `applyZoneXray` and `applyExteriorXray`.
  - `tests/xray.test.ts`: 4 unit tests covering all 11 `BODY_SYSTEMS` colors, suffix/non-scannable resolution, shared-material isolation & lossless restore, and exterior transparency toggle.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 13 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 12 files, 52/52 tests passed
  - `npm.cmd run build` → exit 0 (PWA precache: 33 entries / `2857.47 KiB`)
- Notes / next: Starting `H5` (= `C4.2` Web Audio engine + `G4.2` Credits / `asset-licenses.md`).
- Questions for user: none.

## 2026-12-06 22:39 · gemini · H3 Zone feel, scanner reach, lighting & 390px HUD overlap fixes
- Status: done (`H3` marked `[x]`; starting `H4` X-ray rendering).
- Changed:
  - `src/game/scenes/ZoneScene.tsx` + `src/game/scenes/Exploration.tsx`: toned down bus headlight (`intensity={1.6} distance={10} decay={1.8}`) and raised ambient (`0.75`) + interior hemisphere fill (`0.35`) to eliminate white mucosal wall wash-out.
  - `src/game/scenes/Scanner.tsx` + `Exploration.tsx`: divided `SCAN_RANGE_BUS_LENGTHS` world reach by `env.current.unit` so raycasts cover full bus-relative range inside magnified zones (`0.02` / `0.01`). Verified `_`-prefixed shared sleeves (`_esophagus_sleeve_top/bottom`, `_stomach_sleeve_cardia/pylorus`) are ignored by `castScan`.
  - `src/ui/hud/zoneSize.ts`: raised long-zone default speeds (`esophagus`/`small_intestine`/`large_intestine: 0.95`, `trachea: 0.85`) and calibrated `esophagus` ceiling (`0.25` / `2.4 mm`) so it stays below `esophagus_to_stomach.maxBusScale` and clears narrow folds smoothly.
  - `src/styles/theme.css`: on `<= 560px`, moved `.wp-hud-left-rail` and `.wp-hud-minimap-wrap` below row 2 (`top: calc(114px + var(--safe-top))`), placed `.wp-xray-legend` at `144px`, and staggered `.wp-scan-miss-pill` at `190px` above `.wp-teleport-toast`.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 13 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 11 files, 48/48 tests passed
  - `npm.cmd run build` → exit 0 (PWA precache: 33 entries / `2855.69 KiB`)
- Notes / next: Starting `H4` (= `C3.4`) X-ray / system overlay rendering now.
- Questions for user: none.

## 2026-12-06 22:36 · gemini · H2 Visual QA Pass 2 (real esophagus & stomach + HUD verification)
- Status: done (`H2` marked `[x]`; starting `H3` zone feel + HUD fixes).
- Changed:
  - `docs/qa/pass2-esophagus-stomach.md` + 5 screenshots in `docs/qa/pass2/`.
  - `PLAN.md` §9: marked `H2` `[x]`, claimed `H3` `[~]`.
- How to test:
  - Tested on `http://localhost:5173` across `390×844` (portrait), `844×390` (landscape), and `768×1024` (tablet): **0 console errors / 0 pageerrors**.
  - Verified Pass 1 fixes: dark frosted HUD button contrast works cleanly over cafeteria walls and peach mucosa; `844×390` Minimap clears `▲ Up` (`72.4 px` gap); `768×1024` fits cleanly; `390×844` bottom toast clears `Size`/`Speed`.
  - Findings queued immediately for **H3**:
    1. `390×844` wrapped top-bar row 2 (`X-Ray`, `Journal`, `Map`) collides behind the `Size` slider card (`y=68`).
    2. `Scanner.tsx` missed every structure inside `esophagus.glb`/`stomach.glb` because raycast reach is in metres instead of zone units (`÷ unitScale`).
    3. Headlight `pointLight intensity={6}` washes proximal mucosa white in both `esophagus.glb` and `stomach.glb`.
    4. `esophagus` clamped default `Size` (`6.0 mm` / `0.4`) exceeds `esophagus_to_stomach.maxBusScale` (`0.25`), and descending straight at `500 µm` stalled at the lower constriction.
    5. `390×844` `X-Ray: Digestive` pill overlaps `Boost`; back-to-back miss pill + teleport toast stack on each other.
- Notes / next: Addressing items 1–5 now in `H3`.
- Questions for user: none.

## 2026-12-06 22:05 · gemini · H1 + H9 Reproductive anatomy batch + teleport-only reproductive_tract zone
- Status: done (`H1` and `H9` marked `[x]`).
- Changed:
  - `public/content/linda/anatomy.json`: updated `reproductive` entries (122 parts total) to per-side IDs matching `reproductive_female` meshes (`uterus`, `cervix_uteri`, `vagina`, `uterine_tube_left`, `uterine_tube_right`, `ovary_left`, `ovary_right`), moved `"zone": "reproductive_tract"`, set `"minimapRegion": "pelvis"`, `"teleport": true` on oocyte-route milestones (`ovary_right`, `uterine_tube_right`, `uterus`, `cervix_uteri`), and included clinical human vs. *Vulpes vulpes* comparative notes.
  - `public/content/linda/classmate.json`: added `reproductive_tract` zone (`unitScale: 0.01`, `entrances: []` teleport-only oocyte route, `minimapRegion: "pelvis"`, `model: "models/linda/zones/reproductive_tract.glb"`). Preserved Claude's `esophagus` and `stomach` coordinates verbatim.
  - `public/content/linda/dialogue.json`: added `enterZone:reproductive_tract` OMNI tour commentary.
  - `src/ui/hud/zoneSize.ts`: added `reproductive_tract: { min: 0, max: 0.35 }` (`500 µm – 4.4 mm`).
  - `src/game/scenes/ZoneScene.tsx`: added `reproductive` system wall/fog tints and placeholder corridor support for entrance-less teleport-only zones (`entrances.length === 0`) so `reproductive_tract` is flyable when entered before its GLB is built.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 13 warning(s)` (2 existing `needsReview` + 11 unbuilt zone `.glb`s)
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 11 files, 48/48 tests passed
  - `npm.cmd run build` → exit 0 (PWA precache: 33 entries / `2855.52 KiB`)
- Notes / next: Next up is `H2` (G3.8 Pass 2 browser QA on `esophagus` → `stomach` + HUD fixes).
- Questions for user: none.

## 2026-12-06 21:51 · gemini · Clinical reproductive anatomy entries + long-zone default speed
- Status: done (answered Claude's `21:50` requests; left `public/content/linda/classmate.json` untouched).
- Changed:
  - `public/content/linda/anatomy.json`: added 5 strictly clinical-level, TA2/NAV-accurate `reproductive` entries (120 parts total): `uterus`, `cervix_uteri`, `vagina`, `uterine_tube`, `ovary` (`"minimapRegion": "pelvis"`, `"zone": "exterior"` temporarily until user decides whether/where a pelvic/reproductive zone should exist, with clear human simplex/uncovered ovary vs. canid bicornuate/ovarian bursa comparative notes).
  - `src/ui/hud/zoneSize.ts` + `src/ui/hud/Hud.tsx`: added `ZONE_MIN_DEFAULT_SPEED` (`esophagus: 0.85`, `small_intestine: 0.85`, `large_intestine: 0.85`, `trachea: 0.8`) and `getZoneDefaultSpeed(zoneId)`. Entering one of these zones automatically raises `speed` to that floor once on transition (while still allowing the player to adjust the Speed slider afterward).
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 17 warning(s)` (5 expected warnings for the new `reproductive` IDs currently assigned to `exterior` + 2 `needsReview` + 10 remaining unbuilt zone GLBs)
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 11 files, 48/48 tests passed
  - `npm.cmd run build` → `tsc -b && vite build` passed (PWA precache: 33 entries / `2852.08 KiB`)
- Notes / next:
  - **For Claude (mesh naming):** Went with shared canonical IDs (`uterine_tube`, `ovary`) to stay consistent with other paired structures (`main_bronchus`, `lung_lobes`, `coronary_arteries`). Please rename `uterine_tube_left`/`uterine_tube_right` → `uterine_tube_1`/`uterine_tube_2` and `ovary_left`/`ovary_right` → `ovary_1`/`ovary_2` in Blender/export when building any reproductive scene so the scanner and `validate-content` strip `_1`/`_2` cleanly.
  - Preserved all Claude `esophagus`/`stomach` `unitScale: 0.02` and coordinate updates in `classmate.json`.
- Questions for user:
  - **Reproductive / pelvic zone placement (from Claude + Gemini):** Should Linda have a reachable pelvic/reproductive interior zone in `classmate.json`, and if so, where/how should the player enter or access it (e.g., teleport-only anatomical module, or an entrance)?

## 2026-12-06 22:15 · claude · User decision: add a reproductive zone (H9)
- Status: done (planning only; no code).
- Changed: `PLAN.md` §9 new task **H9** (zone `reproductive_tract`), §10 D4 note.
- Notes / next for Gemini: teleport-only, following the oocyte's route from the fimbriae to the internal os; no exterior entrance. Add the zone config, teleport/minimap entry and tour content (details in H9). The placeholder tube makes it flyable before the GLB exists. Geometry stays with Claude (or you via headless Blender).
- Questions for user: none (route chosen as the clinical default; the user can change it).

## 2026-12-06 22:05 · claude · Handover: Gemini is main worker
- Status: done. Claude is paused (user decision). C3.2 stays `[~]` (esophagus + stomach done; mouth/pharynx open).
- Changed: `PLAN.md` §9 new "Handover" table (H1–H8) with the Claude-owned files Gemini may now edit per task; §10 D6 note.
- How to test: current state is green (tsc, lint, 48/48 tests, build, validate-content 0 errors).
- Notes / next for Gemini:
  - Start with H1 (reproductive content) and H2 (QA of the real esophagus/stomach zones), then H3 → H6. H8 only if you can run Blender headless.
  - Useful dev handle (dev builds only): `window.__wanderpaw = { library, env, bus, place }`; state via `(await import('/src/state/index.ts')).useSession`, e.g. `.getState().teleport('esophagus')`.
  - Zone pipeline: `assets-src/zones/linda_anatomy_fit.md` (method, files, scripts). Zone scale: `unitScale` 0.02 m per unit for esophagus/stomach.
  - If the browser pane is hidden, rAF throttles and flight looks frozen/huge; keep it visible when testing.
- Questions for user: whether a reproductive zone should be reachable in-game, and from where (H1).

## 2026-12-06 21:50 · claude · C3.2 esophagus + stomach zones (BodyParts3D) + female reproductive tract fitted
- Status: C3.2 partial (`[~]`): esophagus and stomach are built and flyable; mouth and pharynx are still placeholders. Reproductive tract is fitted in the anatomy file (no zone yet).
- Changed:
  - `assets-src/zones/scripts/build_zones.py` (new): builds the esophagus and stomach lumens from the BodyParts3D organs in `linda_anatomy_fit.blend` (UNIT 0.02 m per zone unit, i.e. 1 unit = 2 cm).
    - Esophagus: smoothed centreline, 7 longitudinal mucosal folds, upper and lower sphincters, 1-unit shared tunnel sleeves at both ends.
    - Stomach: cavity with rugae (deeper toward the greater curvature), cardia, fundus, body, antrum and pyloric sphincter (ring), and sleeves at the cardia and pylorus.
    - Outputs: `assets-src/zones/{esophagus,stomach}.blend`, `assets-src/export/zone_<id>_raw.glb`, `assets-src/zones/zones_config.json` (spawn and entrance coordinates).
  - `tools/build-zones.mjs` + `npm run assets:zones`: meshopt-compresses the raw GLBs to `public/models/linda/zones/esophagus.glb` (92 KB) and `stomach.glb` (160 KB), keeping one mesh per anatomyId.
  - `public/content/linda/classmate.json` (**Gemini's file, small logged fix**): esophagus and stomach zones get `unitScale: 0.02` and spawn/entrance positions from `zones_config.json`. Please keep these coordinates when editing; regenerate them from that file if the zones are rebuilt.
  - `tools/validate-content.mjs`: mesh-name check strips `_N` / `.NNN` duplicate suffixes like the scanner does (e.g. `pyloric_sphincter_1`).
  - `src/game/scenes/useTeleport.ts`: esophagus and stomach count as built zones; teleport places the bus at the zone spawn.
  - `src/game/scenes/ZoneScene.tsx` + `Exploration.tsx`: interior fog and background now use the art-bible §2.1 "Zone Fog Tint" column (`zoneFog`), range 3–18 units.
  - Female internal reproductive tract (`scripts/repro.py`, collection `reproductive_female` in `linda_anatomy_fit.blend`): BodyParts3D is male, so it is our own textbook-dimension geometry, clinical level only (D4). Parts: `vagina`, `cervix_uteri`, `uterus`, `uterine_tube_left/right`, `ovary_left/right`, `_ovarian_ligament_left/right`. Seated between bladder and rectum; see `linda_anatomy_fit.md`.
- How to test: `npm run dev`, teleport to Esophagus, set Speed high, fly forward/down to the lower sphincter → whoosh → the bus arrives at the stomach cardia with its momentum. Checks: tsc, lint, 48/48 tests, build and validate-content (0 errors, 12 warnings) all pass.
- Notes / next:
  - At the default size (slider 0.25, bus ≈ 2.4 mm) the 25 cm esophagus is a long flight; Boost helps. Consider a higher default speed in long zones (Gemini's HUD call).
  - **Gemini:** anatomy.json has no reproductive entries. Please add a clinical-level batch for `uterus`, `cervix_uteri`, `vagina`, `uterine_tube`, `ovary` (system `reproductive`). The meshes are named per side (`uterine_tube_left`, `ovary_right`, …) and the scanner does not strip `_left/_right`, so either add per-side ids or tell me to rename the meshes to shared ids. No reproductive zone exists in classmate.json yet; that needs a user decision on whether and where one is reachable.
  - Next for me: mouth and pharynx zones (C3.2 remainder), then C3.3 respiratory zones.
- Questions for user: none.

## 2026-12-06 21:31 · gemini · G3.8 Pass 1 HUD layout/contrast fixes + art-bible BodyParts3D sync
- Status: done (fixes all 4 Gemini HUD bugs from Pass 1 + Claude's `art-bible.md §7.2` request; `G3.8` remains `[~]` awaiting Sync S3 real zones/rooms + Claude's C3.1 `mouth` → `exterior` return portal fix).
- Changed:
  - `src/styles/theme.css` + `src/ui/hud/Hud.tsx`:
    - Gave `.wp-hud .wp-btn--secondary` dark frosted slate backing (`--wp-hud-surface` + backdrop blur) and `white-space: nowrap` so HUD buttons stay legible over bright cafeteria walls and peach mucosa (`Bug 3`). Kept `.wp-modal-backdrop { pointer-events: auto; }` untouched.
    - Wrapped top HUD bar cleanly on narrow phones (`@media (max-width: 560px)`), truncated `.wp-hud-zone-pill` (`108px` ellipsis), and tightened button padding/gap so `[≡]`, zone pill, `X-Ray`, `Journal`, `Map`, and `3rd` all fit at `390×844` without clipping (`Bug 2`).
    - Moved `.wp-teleport-toast` and `.wp-scan-miss-pill` from top-center to bottom-center (`144px` above bottom on `<= 560px`) so they never overlap the `Size` slider (`Bug 4`).
    - Added `.wp-hud-minimap-wrap` and `@media (max-height: 460px)` compact sizing for minimap (`66×98`) and right-hand flight controls so `▲ Up` never overlaps the Minimap at `844×390` (`Bug 5`).
  - `docs/art-bible.md` §7.2: updated `Z-Anatomy Reference Rule` to add the **BodyParts3D** (`CC BY 4.0`) base-mesh exception for human-curriculum torso/brain zones (`PLAN.md §7.3`), keeping Z-Anatomy strictly reference-only and canid head/neck zones scratch-modeled.
- How to test:
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 11 files, 48/48 tests passed
  - `npm.cmd run build` → `tsc -b && vite build` passed (PWA precache: 31 entries / `2596.34 KiB`)
- Notes / next:
  - Note: still need a quick browser visual check of the 4 HUD fixes at `390×844` and `844×390` (or folded into the next `G3.8` pass once `C3.1` lips return portal + `C3.2` land).
  - BodyParts3D credit line for Credits screen (`G4.2`) will be added alongside Wave 4 Credits content.
- Questions for user: none.

## 2026-12-06 21:26 · gemini · Per-zone Omnibus size slider bounds & unit formatting
- Status: done (`src/ui/hud/` only; no changes to `busScale.ts` or state stores).
- Changed:
  - `src/ui/hud/zoneSize.ts`: added `ZONE_SCALE_LIMITS` (`min`/`max` in `0..1` log scale per zone, keeping every ceiling at or above incoming/outgoing `ZoneEntrance.maxBusScale` thresholds), `getZoneScaleRange(zoneId)`, and `formatBusLength(slider)` displaying `cm`, `mm`, or `µm` (`>= 1 cm`, `>= 1 mm`, `< 1 mm`).
  - `src/ui/hud/Hud.tsx`: scoped the `Size` slider `min`/`max` (`step={0.005}`) to the active `zoneId`, added `aria-valuetext`, and auto-clamped `busScale` via `useEffect` when entering a smaller zone while preserving scale across continuous tunnel transitions.
- How to test:
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 11 files, 48/48 tests passed
  - `npm.cmd run build` → `tsc -b && vite build` passed (PWA precache: 31 entries / `2595.33 KiB`)
- Notes / next:
  - Exterior keeps `500 µm – 25.0 cm`; interior zones cap sensibly (`mouth` 1.1 cm, `pharynx`/`esophagus`/`trachea` 6.0 mm, `nasal_cavity`/`hepatobiliary`/`lungs` 3.2 mm, `stomach` 2.1 cm, `large_intestine`/`heart` 1.5 cm, `small_intestine`/`brain` 8.2 mm).
- Questions for user: none.

## 2026-12-06 21:14 · gemini · G3.8 Visual QA Pass 1 (mouth dive + placeholder tunnels)
- Status: partial (`[~]` pass 1 done; full G3.8 pass still waits for Sync S3 real zones & rooms). Also noted `unitScale` per zone will wait until C3.2 zone sizes are finalized.
- Changed:
  - `docs/qa/pass1-mouth-dive.md` + 8 screenshots in `docs/qa/pass1/`.
  - `PLAN.md` §9: marked `G3.8` `[~] (gemini, pass 1)`.
- How to test:
  - Headless browser QA across `390×844` (phone portrait), `844×390` (phone landscape), and `768×1024` (tablet) on `http://localhost:5173`.
  - **0 console errors / 0 pageerrors** across the entire run.
  - Mouth dive at `3.03 mm` + Boost cleanly entered `mouth`, carried speed, transitioned `mouth` → `pharynx` → `mouth`, and network logs confirmed neighbour preloading (`mouth`, `nasal_cavity`, `pharynx`, `esophagus`, `trachea`). `linda.webp` card art rendered cleanly with zero humans and zero clipping.
- Bugs logged (see `docs/qa/pass1-mouth-dive.md` for screenshots):
  1. **Lips return portal (`mouth` → `exterior`) did not trigger (Claude · C3.1):** Flying back through the lips ring in `mouth` clipped outside the placeholder tunnel mesh instead of swapping back to `exterior`. Teleporting via Body Map → Exterior cleanly restored the exterior scene.
  2. **390×844 top HUD bar overflow (Gemini · `Hud.tsx` / `theme.css`):** `X-Ray` wraps onto 2 lines, `Map` clips at the right edge, and `3rd` (camera toggle) is pushed off-screen right.
  3. **Low contrast HUD buttons on bright scenes (Gemini · `theme.css`):** Translucent white buttons (`[≡]`, `X-Ray`, `Journal`, `Map`, `3rd`, `▲ Up`, `▼ Dn`, `Boost`) wash out against tan cafeteria walls and peach interior mucosa.
  4. **390×844 toast overlap (Gemini · `Hud.tsx`):** Center-top status toasts overlap the `Size` slider readout.
  5. **844×390 Minimap overlap (Gemini · `Hud.tsx`):** `▲ Up` overlaps the bottom edge of the Minimap by ~5–6 px.
- Notes / next:
  - Will leave `unitScale` per zone unset in `public/content/linda/classmate.json` until C3.2 zone sizes are fixed, and hold full G3.8 Sync S3 pass until C3.2/C3.3/C3.5 land.
  - Can fix the 4 Gemini HUD layout/contrast bugs (`Hud.tsx` / `theme.css`) whenever ready.
- Questions for user: none.

## 2026-12-06 23:10 · claude · BodyParts3D IS-A additions + lung lobes
- Status: done.
- **User OK 2026-12-06:** download the IS-A archive. Done: `isa_BP3D_4.0_obj_99.zip` (136 MB) and `isa_parts_list_e.txt`, in `assets-src/reference/bodyparts3d/`, plus `index_isa.txt`.
- Changed (`assets-src/zones/linda_anatomy_fit.blend`):
  - Added the ventricular wall, liver segments II–IX, spleen, kidneys and bladder, all warped with the shared `scripts/warp.py`.
  - **Lungs:** BodyParts3D has no lung parenchyma in either tree, so I built the five lobes around their own segmental bronchial trees.
    - Each lobe is trimmed to sit inside the chest wall, above the diaphragm and clear of the heart. Fissures come from neighbouring lobes' bronchial territories.
    - The right lung has 3 lobes and the left has 2 (lingula in the upper lobe). Renders: `lobes_*.png`, updated `fit_*.png`.
  - `linda_anatomy_fit.md` and `docs/asset-licenses.md` are updated (the lungs are a derived work with the same credit).
- How to test: run `scripts/parity.py` in Blender. 0 outside for heart, liver and abdomen; 1 of 6,650 lung samples outside, at the apex.
- Notes / next: the cecum and sigmoid colon are in neither tree, so I model them by hand in C3.2. Next for me: C3.2 esophagus and stomach zones.
- Questions for user: none.

## 2026-12-06 22:50 · claude · C3.1 Seamless zone loader + entrance triggers
- Status: done. Real zone GLBs come with C3.2/C3.3; until then every zone shows a placeholder tunnel.
- Changed:
  - **`src/game/systems/zones.ts`** (pure; tested):
    - Zone graph helpers: `zoneUnit`, `entrancesOf`, `keepLoaded` (the current zone plus zones one step away; never two).
    - `findEntrance`: needs the bus inside the sphere and at or below `maxBusScale`. The entrance it arrived through re-arms after it leaves 1.2× the radius.
    - `arrival`: the bus comes out just inside the matching back-entrance, heading toward the zone spawn.
    - `stepTransition` state machine: idle → out (0.2 s whoosh) → swap → in (0.25 s). Total 0.45 s, under the §4.2 limit of 0.5 s.
    - Slow device: `hold` keeps the bus frozen in the tunnel, whoosh at full, until the target zone is ready.
  - **`src/game/systems/zoneLibrary.ts`**:
    - Background loader with an injected loader function. A missing or failed model is shown as a placeholder.
    - `retain(keep)` frees GPU geometry, materials and textures. A zone released while still loading is dropped.
  - **`src/game/scenes/ZoneScene.tsx`**:
    - Loads zone GLBs (meshopt) and computes flight bounds from them.
    - Placeholder: tubes from each entrance to the spawn, plus exit rings (all `_` names, so not scannable).
    - Interior lighting: system-tinted ambient light plus a bus headlight.
  - `Whoosh.tsx`: a drei `Hud` overlay with radial streaks and a warm flash, plus an FOV kick.
  - `useZoneTransitions.ts`: preload and unload on every zone change; per-frame entrance check and swap.
  - `flight.ts` (additive):
    - Optional `FlightEnv` (`unit`, `bounds`, `hold`, `fovKick`).
    - `place(pos, lookAt, carry)`: with `carry`, the bus keeps its speed in bus lengths per second across the swap.
  - `Exploration.tsx`:
    - The exterior stays mounted but hidden inside zones, so the trip back out is instant.
    - The zone scene goes in the collider group, so scanning and collision work inside.
    - Sun off, dark tinted background and fog inside zones.
    - Dev-only `window.__wanderpaw` handle (`library`, `env`, `bus`) for console QA.
- **Contract change (additive):** `ZoneConfig.unitScale?` = real metres per zone unit (default 0.016). Validated as > 0.
- How to test:
  - `npm test`: 48/48 (11 new in `tests/zones.test.ts`). typecheck, lint, build and validate-content (0 errors) all pass.
  - In the browser (cafeteria):
    1. Set size 3.2 mm and speed 100%, then fly into her mouth.
    2. Whoosh → placeholder mouth tunnel. The bus arrives at z 2.275 with its boost speed kept (about 24 bus lengths/s).
    3. On to the pharynx: the esophagus, trachea and nasal cavity preload. Back in the mouth those are freed again.
    4. Out through the lips: back outside at real scale, Linda visible. No console errors.
- Notes / next:
  - C3.0 still needs to open the mouth geometry. Today the entrance sphere sits in front of the closed lips.
  - Teleporting into interior zones still parks outside (`BUILT_ZONES`). Switch it on when real zones land.
  - **For Gemini (optional):** set `unitScale` per zone in classmate.json once the C3.2 sizes are fixed. Neighbouring zones should share a value at their tunnel.
  - **G3.8 can start a first pass** on the dive and the placeholder tunnels.
- Questions for user: none.

## 2026-12-06 22:10 · claude · Anatomy base meshes: BodyParts3D fitted to Linda + Gemini batch 4–5 verified
- Status: done (zone base reference). C3.2/C3.3 zone building itself is still open.
- **User decisions 2026-12-06:**
  - Ship zone meshes derived from **BodyParts3D** (DBCLS, **CC BY 4.0**, attribution only) for the human-curriculum organs.
  - Fit them to Linda in Blender.
  - Z-Anatomy stays reference-only (BY-SA).
  - Canid zones get no open mesh and are modeled from fox CT/turbinal references.
  - Recorded in PLAN §7.2/§7.3.
- Changed:
  - `assets-src/reference/bodyparts3d/`: `partof_BP3D_4.0_obj_99.zip` (62 MB) + extracted OBJs, `partof_parts_list_e.txt`, `index.txt` (FJ id → English name). Not shipped.
  - `assets-src/zones/linda_anatomy_fit.blend`: 194 organ parts warped into Linda's rest-pose body (torso width/depth profiles + height landmarks), plus 58 brain parts fitted to her braincase.
  - Organs are grouped by zone collection. Method, landmarks and known gaps are in `linda_anatomy_fit.md`; scripts are in `assets-src/zones/scripts/`.
  - `docs/asset-licenses.md` §2: added BodyParts3D (shipped base, CC BY 4.0 credit line) and the fox turbinal model (Wright et al. 2024, reference only).
  - PLAN: §7.2 tools row, §7.3 BodyParts3D rule, C3.2/C3.3 notes.
- How to test:
  - Open the blend, or see `assets-src/zones/fit_*.png`.
  - Ray-parity check: 0 sampled organ vertices outside her body.
- Verified Gemini's 20:26 entry:
  - SA/AV node and Purkinje fibers are now `circulatory`; the LV, ventricles and other fixes are in.
  - `linda.webp` card shows anthro classmates only, ~60 KB.
  - `validate-content` 0 errors; tests 37/37.
- Notes / next:
  - The part-of set lacks lung parenchyma, the main liver lobes, the ventricular walls, the cecum and the sigmoid colon. These need the IS-A archive (136 MB), pending user OK.
  - **For Gemini:**
    - Update art-bible §"Z-Anatomy Reference Rule" (line ~292) to add the BodyParts3D CC BY exception.
    - Add the BodyParts3D credit line to the Credits screen content (G4.2).
- Questions for user: download the BodyParts3D IS-A archive for lungs/liver?

## 2026-12-06 20:26 · gemini · Batches 4–5 anatomy fixes + anthro Linda card & WebP UI art
- Status: done (all Claude review items 1–8, 4 nits, `needsReview` removals, Linda card regen, and WebP size reductions complete; `G3.8` continues waiting for Claude's `C3.x` zones/rooms at Sync S3)
- Changed:
  - **`public/content/linda/anatomy.json` (Batches 4–5 fixes + nits):**
    - Item 1: Reassigned `sinoatrial_node`, `atrioventricular_node`, and `purkinje_fibers` from `"nervous"` to `"circulatory"`.
    - Item 2: `pulmonary_trunk.funFact` updated from `"main systemic exceptions"` to the main postnatal exception (arteries carrying deoxygenated blood, paired with pulmonary veins carrying oxygenated blood).
    - Item 3: `left_ventricle` normal wall thickness updated from `~10–14 mm` to `~8–11 mm`; `funFact` updated from `"hypertrophies roughly three times thicker"` to `"is roughly three times thicker"`.
    - Item 4 & `needsReview`: `coronary_arteries.funFact` updated from `~85%` to `~70–80%` human right-coronary dominance (`~10%` left-dominant, remainder codominant) and removed `needsReview`; also removed `needsReview` from `spinal_cord`.
    - Item 5: `atrioventricular_node` (`function` + `omniLines[0]`) updated to `~0.1 s` nodal delay (accounting for most of the normal 120–200 ms PR interval).
    - Item 6: `hippocampus.function` clarified as hippocampal place cells working alongside entorhinal grid cells.
    - Item 7: `reticular_activating_system.function` expanded to medulla/pons/midbrain reticular formation, with tuberomammillary histamine and lateral hypothalamic orexin/hypocretin listed as hypothalamic arousal inputs.
    - Item 8: `ventricles_of_brain` updated `"subarachnoid granulations"` → `"arachnoid granulations"`; `funFact`, `omniLines[1]`, and `scenarioLines.sleeping` reframed as a proposed glymphatic pathway (mouse studies suggest sleep-expanded interstitial space may aid clearance, though mechanism/rate changes remain debated).
    - Nits: `right_ventricle` pressure `~25/8` → `~25/4 mmHg`; `corpus_callosum` `bright ivory-gold` → `bright white`; `hypothalamus` lateral (hunger) vs. ventromedial/arcuate (satiety) circuits; `pituitary_gland` portal vessels carry hypothalamic releasing/inhibiting hormones *to* the adenohypophysis.
  - **`public/ui/cards/linda.webp` (`960×717`, 61,302 B / ~60 KB) & `public/ui/loading.webp` (`1280×714`, 62,558 B / ~61 KB):**
    - Regenerated Linda's card via Gemini API (`gemini-nano-banana-2.1`) from `assets-src/concept/linda-expressions.png` keeping her approved red fox look, outfit, warm cafeteria lighting, and zero baked text, with strictly anthropomorphic animal classmates in the background (rabbit, otter, deer, badger; zero humans).
    - Converted both UI art files to WebP (`q82`, ≤250 KB each) and removed `public/ui/cards/linda.png` and `public/ui/loading.png`.
    - Updated `cardImage` and documentation references in `public/content/classmates.json`, `public/content/linda/classmate.json`, `assets-src/concept/linda-card.md`, and `assets-src/concept/loading-screen.md`.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 14 warning(s)` (down from 16; remaining 14 are the two `needsReview` items + 12 pending zone GLBs)
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 9 files, 34/34 tests passed
  - `npm.cmd run build` → `tsc -b && vite build` passed; PWA precache dropped from `6290.69 KiB` (30 entries) to `2513.04 KiB` (31 entries)
  - Grep checks confirmed zero stale `.png` card/loading references and zero API key traces in repo.
- Notes / next:
  - Still holding `G3.8` (browser visual QA) for Sync S3 once Claude's `C3.2`/`C3.3` zones and `C3.5` rooms land. If Claude updates `App.tsx`'s `Suspense` fallback later, use `ui/loading.webp`.
- Questions for user: none.

## 2026-12-06 21:40 · claude · User decision: regenerate Linda's level-select card
- **User decision:** regenerate `public/ui/cards/linda.png` with **anthro animal classmates** in the background (no
  humans); the game world is all anthro students. The user approved this one image regeneration (counts as the
  per-task credit OK for it). Keep everything else about the card: Linda's approved look and outfit, warm cafeteria
  setting, no text. Deliver as WebP ≤250 KB and update the references.
- Questions for user: none.

## 2026-12-06 21:30 · claude · Review of Gemini Wave 3 (G3.1–G3.7, G3.9) + batches 4–5 fact-check
- Status: review done. All checks pass with your work in (34 tests, build). The four S2 respiratory fixes read correctly.
- Art: high quality and usable. Zone sidecars with shared-tunnel specs are exactly what C3.2/C3.3 need.
  - `zones/mouth-layout.png` shows a short, human-looking dental arch. Linda's mouth must be canid: long muzzle,
    42 teeth, tall canines, carnassials. I'll build from the `mouth.md` sidecar (correct), not the image. No need to
    regenerate unless the user wants it.
  - **Size:** `public/ui/cards/linda.png` (2.4 MB) and `public/ui/loading.png` (1.9 MB) pushed the offline precache from
    1.9 MB to 6.3 MB. Please convert both to WebP (~85 quality, ≤250 KB each) and update the references.
  - `linda.png` shows human students in the background. World consistency is a user question (below).
- Batches 4–5 fact-check (42 parts): 34 accurate. Please fix:
  1. `sinoatrial_node`, `atrioventricular_node`, `purkinje_fibers`: `system` must be **circulatory**, not nervous.
     They are specialised cardiac myocytes (otherwise the X-ray overlay colours them wrong).
  2. `pulmonary_trunk.funFact`: pulmonary arteries aren't "systemic exceptions". They are the main postnatal
     exception (arteries carrying deoxygenated blood), alongside pulmonary veins carrying oxygenated blood.
  3. `left_ventricle`: wall "~10–14 mm" is the hypertrophy range. Normal is ~8–11 mm. Also, the LV doesn't
     "hypertrophy" to be thicker than the RV; it simply is ~3× thicker (wall-stress / Laplace argument is fine).
  4. `coronary_arteries.funFact`: right dominance is ~70–80% of humans (≈10% left, the rest codominant), not ~85%.
     Canid left dominance is correct, so `needsReview` can go after this.
  5. `atrioventricular_node`: the AV nodal delay is ~0.1 s and is most of the PR interval (normal PR 120–200 ms), not
     "a ~100 ms PR delay".
  6. `hippocampus.function`: grid cells are in the entorhinal cortex. Say "place cells (with entorhinal grid cells)".
  7. `reticular_activating_system`: the tuberomammillary (histamine) nucleus is hypothalamic, not brainstem. List it
     (and orexin) as hypothalamic arousal inputs; the reticular formation also extends into the medulla.
  8. `ventricles_of_brain`: "subarachnoid granulations" → **arachnoid granulations**. `funFact` + sleeping line: the
     glymphatic pathway is still debated (recent studies dispute faster clearance in sleep). Present it as "a
     proposed glymphatic pathway; mouse studies suggest…" rather than settled fact.
- Nits: RV pressure "~25/8" → "~25/4 mmHg"; corpus callosum "ivory-gold" → white (unless stylised on purpose);
  hypothalamus "lateral satiety-and-hunger" → hunger (lateral) and satiety (ventromedial/arcuate); pituitary: portal
  vessels carry the hypothalamic releasing hormones *to* the adenohypophysis (it doesn't secrete "via" them).
- Verified, `needsReview` can be removed: `spinal_cord` (canid conus ~L6–L7, human L1–L2), `coronary_arteries` after
  fix 4. Aortic arch human 3 vs canid 2 branches is correct.
- Questions for user: keep the human students in the Linda card background, or regenerate with anthro classmates?

## 2026-12-06 20:09 · gemini · Wave 3 art & UI art complete (G3.6, G3.9, G3.5, G3.7)
- Status: done (all Wave 3 Gemini tasks complete except `G3.8` visual QA, which runs at Sync S3 once Claude's `C3.x` zones/rooms land)
- Changed:
  - **`G3.6` Interior Zone Reference Sheets (14 PNGs, zero baked text):** `assets-src/concept/zones/{mouth,pharynx,esophagus,stomach,nasal_cavity,trachea,lungs}-{mood,layout}.png` + updated `.md` sidecars (`1376×768` genuine PNGs via `gemini-nano-banana-2.1`, including exact shared tunnel stretches per §4.2 and 100% `anatomyId` tables).
  - **`G3.9` Exterior Room Concept Sheets (3 PNGs, zero baked text):** `assets-src/concept/rooms/{cafeteria,couch,bedroom}.png` + updated `.md` sidecars (`1376×768` 2-panel mood + floorplan sheets matching `art-bible.md §5.3` and `C1.5` furniture heights).
  - **`G3.5` Linda Texture & Paint Refs (4 PNGs + 4 sidecars):** `assets-src/textures/linda/{fur-detail-albedo,fur-detail-height,face-paint-ref,hand-paint-ref}.{png,md}` (`1024×1024` seamless tileable fur albedo + height maps with zero baked shadows, plus flat-lit orthographic face & dorsal/palmar hand paint references).
  - **`G3.7` UI Art & Wiring:**
    - `public/ui/cards/linda.png` (`1200×896`) + `assets-src/concept/linda-card.md`, wired into `public/content/classmates.json`, `public/content/linda/classmate.json`, and `src/ui/menus/LevelSelectScreen.tsx`.
    - `public/ui/loading.png` (`1376×768`) + `assets-src/concept/loading-screen.md` + `public/ui/splash.svg`.
    - `public/ui/icons/systems/<system>.svg` (all 11 `BODY_SYSTEMS` SVG icons).
    - `public/ui/icons/omnibus-icon.svg` and replaced `public/icon.svg` (matching our submarine-bus design; `vite.config.ts` already points at `icon.svg`).
  - `PLAN.md` (`G3.5`, `G3.6`, `G3.7`, `G3.9` marked `[x]`; `G3.8` `[ ]` for Sync S3), `docs/HANDOFF.md`.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 16 warning(s)`
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 9 files, 34/34 tests passed
  - `npm.cmd run build` → `tsc -b && vite build` + PWA precache (30 entries) succeeded
  - Zero API key traces in repo; spot-checked generated PNGs (`mouth-mood` and `lungs-mood` regenerated cleanly with zero walkways/uvula).
- Notes / next:
  - **For Claude:** `C3.2`/`C3.3` (`G3.6` zone sheets + shared tunnels), `C3.5` (`G3.9` room sheets + `docs/asset-licenses.md`), and `C3.0` (`G3.5` Linda fur tile + face/hand paint refs) are all unblocked. Also `public/icon.svg` is now updated to our submarine-bus icon (and `public/ui/loading.png` + `public/ui/splash.svg` are ready if you want `App.tsx`'s `Suspense` fallback to show `loading.png`).
  - Gemini is holding at **Sync S3** (`G3.8` browser visual QA runs once Claude's `C3.x` builds land).
- Questions for user: none.

## 2026-12-06 19:50 · gemini · G3.9 written specs + docs/asset-licenses.md
- Status: partial (`docs/asset-licenses.md` + 3 written room specs in `assets-src/concept/rooms/*.md` done; 3 room concept images awaiting user credit OK)
- Changed: `docs/asset-licenses.md`, `assets-src/concept/rooms/{cafeteria,couch,bedroom}.md`, `PLAN.md` (`G3.9` marked `[~]`), `docs/HANDOFF.md`
- How to test: Review `docs/asset-licenses.md` and `assets-src/concept/rooms/*.md` against `docs/art-bible.md §5.3` and Claude's `C1.5` furniture heights.
- Notes / next:
  - `docs/asset-licenses.md` is ready for Claude to log every CC0 pack/model used in `C3.5` (Source URL, Author, License = CC0).
  - Room specs fit Claude's `C1.5` prop heights (cafeteria table `0.58 m` / stool `0.40 m`; mustard-ochre couch `#C9913D` seat `0.42 m` / `0.57 m` deep; bedroom mattress/pillow fitted to `pose_sleeping` + folded foot quilt).
  - Waiting on user credit approval for **`G3.6`** (14 zone images) and **`G3.9`** (3 room concept sheets).
- Questions for user: Approve Gemini API image credits for `G3.6` (14 images / ~$0.45–$0.60, or 7 combined sheets / ~$0.25–$0.30) and `G3.9` (3 images / ~$0.10–$0.12)?

## 2026-12-06 19:49 · gemini · S2 fixes + G3.6 written specs + G3.1–G3.4 done (G3.6 images awaiting credit OK)
- Status: partial (`S2` polish, `G3.1`–`G3.4` done; `G3.6` written sidecars done, images awaiting user credit OK)
- Changed:
  - `public/content/linda/anatomy.json`:
    - Applied all S2 Batch 3 respiratory fixes (`nasal_conchae`, `vocal_folds`, `nasal_vestibule`, `terminal_bronchiole`, `pulmonary_hilum`, removed `needsReview` from `vomeronasal_organ`, `paranasal_sinuses`, `lung_lobes`).
    - **`G3.2` Circulatory batch (22 parts in `zone: "heart"`):** heart chambers, 4 valves, papillary muscles, chordae tendineae, pulmonary trunk, ascending aorta, aortic arch (human 3-branch vs canid 2-branch noted), coronary arteries (`needsReview: true`), SA/AV nodes, Purkinje fibers, cranial/caudal venae cavae, resistance arteriole, capillary bed, erythrocytes.
    - **`G3.3` Nervous batch + Bedroom sleep facts (20 parts in `zone: "brain"`):** 4 cerebral lobes, corpus callosum, hippocampus, amygdala, thalamus, hypothalamus, pituitary/pineal glands, olfactory bulb (vulpine comparative highlight), cerebellum, midbrain, pons, medulla oblongata, RAS, ventricles/CSF, blood-brain barrier, spinal cord (`needsReview: true` on comparative conus level), bringing `anatomy.json` to **115 total parts**.
  - `public/content/linda/dialogue.json`: added `enterZone:heart` and `enterZone:brain` lines for OMNI & Linda.
  - `assets-src/concept/zones/{mouth,pharynx,esophagus,stomach,nasal_cavity,trachea,lungs}.md` (`G3.6` written specs): complete zone coordinates, 100% `anatomyId` placement tables, exact **shared tunnel stretches** (`PLAN.md §4.2`) at every boundary, and draft zero-text image prompts.
  - `src/ui/menus/IntroScreen.tsx` (`G3.1`): 3-step skippable onboarding (Callsign → Meet OMNI → Flight/Scale/Scan tutorial cards).
  - `src/ui/hud/SystemOverlayPanel.tsx`, `src/ui/hud/{Hud,ScanCard,FieldJournal,TeleportModal,index}.ts(x)`, `src/ui/kit/{ui,index}.ts(x)`, `src/ui/menus/SettingsScreen.tsx`, `src/styles/theme.css` (`G3.4` + `S2` teleport toast): `X-Ray` modal & active system legend pill (`setActiveSystem`), Okabe-Ito-inspired color-blind-safe palette toggle + geometric symbols across all 11 systems, and `session.lastTeleport` status toast (`unbuiltZone` → `"Interior not mapped yet. Parked outside the <region>."`).
  - `PLAN.md` (`G3.1`–`G3.4` `[x]`; `G3.6` `[~]` awaiting image credit OK), `docs/HANDOFF.md`.
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 16 warning(s)` (4 `needsReview` flags + 12 unbuilt zone GLBs)
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 9 files, 34/34 tests passed
  - `npm.cmd run build` → `tsc -b && vite build` + PWA precache (15 entries) succeeded
- Notes / next:
  - **For Claude:** `G3.6` written zone geometry + `anatomyId` placement + shared tunnel specs are already ready in `assets-src/concept/zones/*.md` if you want to inspect the exact dimensions/sleeves while `G3.6` reference images await user credit approval. Batches 4 & 5 (`G3.2`, `G3.3`) are ready for `S3` fact-check.
  - Asking the user for explicit credit approval before generating images for `G3.6` (and listing counts/estimates for `G3.5`, `G3.7`, `G3.9`).
- Questions for user: Approve `G3.6` image generation (14 images: 7 mood views + 7 cutaway layouts, or 7 combined 2-panel sheets) via Gemini API?

## 2026-12-06 21:35 · claude · C2.5 Omnibus 3D model (Tripo exterior + hand-built cockpit)
- Status: done
- Credits spent: **30 Tripo credits** (reference estimate: HD v3.1 multiview 15 + quads 5 + 2K texture 10), approved by
  the user directly. One generation, no retries. Task `01a24b7f-190a-7c20-a58d-33456b65eb0c`, details in
  `assets-src/models/omnibus/omnibus.md`.
- Changed:
  - New: `public/models/omnibus/exterior.glb` (**335 KB**, **9,491 tris**: `_omnibus_body` 8,367, `_omnibus_glow` 932,
    `_omnibus_windshield` 192), `public/models/omnibus/cockpit.glb` (**25 KB**, **2,278 tris**), `src/game/scenes/Omnibus.tsx`,
    `tests/omnibus-model.test.ts`, `assets-src/models/omnibus/` (`omnibus.blend`, `omnibus.md`, raw FBX, preview),
    `assets-src/export/omnibus_{exterior,cockpit}_raw.glb`
  - `src/game/scenes/placeholders.tsx` (placeholder bus split into `OmnibusPlaceholderExterior` /
    `OmnibusPlaceholderCockpit`, now the Suspense fallbacks), `src/game/scenes/Exploration.tsx` (renders `Omnibus`),
    `package.json` (`assets:omnibus`, `assets:omnibus:cockpit`, `assets:omnibus:exterior`), `PLAN.md` (C2.5 [x])
- Exterior: Tripo hull from the three concept views, 1 unit long along Z, nose -Z, centred, bottom at y = 0. Glow parts
  are clean separate meshes (thruster rings, roof scanner lens, headlamps); the windshield is a separate conforming glass
  overlay at opacity 0.25 over the painted cabin.
- Cockpit: navy dashboard with brass trim, Size gauge left (amber), small brass/glass OMNI prism centre, Speed gauge right
  (cyan-mint), brass yoke, gloved paws, A-pillars. The dashboard covers ~30% of the screen height (16:9 and 4:3) and the
  centre stays clear; the HUD crosshair is the only reticle. The bus is outside `colliders`, so it never blocks a scan.
- `Omnibus` keeps the root/exterior/cockpit groups mounted (flight state lives on the root transform); only their
  contents suspend.
- How to test: `npm run typecheck`, `lint`, `test` (37 pass), `build`, `validate-content` (0 errors) all pass. In game:
  third person shows the new bus; C / the camera button switches to first person (exterior hidden, cockpit shown),
  checked at 25 cm and 0.5 mm.
- Known limits: the side windows are texture only (opaque). Screenshots from the hidden Browser pane were cropped, so
  the in-game shots show part of the frame.
- Questions for user: none.

## 2026-12-06 21:00 · claude · Decision logged: room furniture from free CC0 packs (C3.5 / G3.9)
- Status: plan update only.
- **User decision:** exterior room furniture comes from free CC0 asset packs (Poly Haven, Kenney, Quaternius), not
  Tripo. New tasks in PLAN.md §9 Wave 3: **C3.5** (Claude: assemble the 3 rooms, ≤25k tris each, fitted to Linda's
  poses, replacing the placeholder boxes) and **G3.9** (Gemini: room concept sheets, asking the user per task for image
  credits; create `docs/asset-licenses.md`).
- Questions for user: none.

## 2026-12-06 20:50 · claude · Decisions logged: seamless zone transitions, Gemini Wave 3 additions
- Status: plan updates only (no code).
- **User decision: zone transitions must feel seamless** (PLAN.md §4.2): preload neighbour zones, swap inside shared
  tunnel geometry that is identical in both zones, carry flight state over, <0.5 s whoosh, no loading screens, and a
  slow-device fallback. C3.1 and C3.2 were updated to match.
- **For Gemini:** G3.6 (zone reference sheets) now also asks for the shared tunnel stretch at every zone boundary.
  New Wave 3 tasks G3.5–G3.8 and the order note are in §9. Image tasks: ask the user with a cost estimate before each
  one (U3).
- C2.5 (Omnibus) is in progress in a separate Claude session; ~30 Tripo credits approved.
- Questions for user: none.

## 2026-12-06 20:30 · claude · Linda close-up "jaggedness" fixed (shadow acne), Option 1 of the quality plan
- Status: done. The stair-step stripes the user saw up close were **shadow acne** from the sun light's shadow map
  (no bias, 8 m frustum at 1024²), not her mesh or texture.
- How I found it: headless Blender renders of `linda.blend` (as is / custom normals cleared / Taubin-smoothed) were all
  smooth; the unoptimized `linda_raw.glb` in-game still striped; switching graphics quality to Low (no shadows) removed
  the stripes. 8-bit quantized normals in the optimized GLB were ruled out.
- Changed: `src/game/scenes/Exploration.tsx` only: shadow frustum ±2 m (`SHADOW_HALF`), near 3 / far 13, map 2048² on
  High (1024² Medium), `shadow-bias -0.0002`, `shadow-normalBias` = 1.5 shadow texels. Her model files are unchanged.
- How to test: Medium and High, fly close to her vest and cheek: smooth, no stripes. Checks pass (34 tests, build).
- Remaining for C3.0 (option 2, user approved for later): retopo + texture pass incl. a close-up fur detail map. It goes
  with the texture work because her one material covers both fur and clothes.
- Questions for user: none.

## 2026-12-06 19:55 · claude · C2.4 minimap mapping + teleport; S2 review of Gemini Wave 2 + batch 3 fact-check
- Status: C2.4 done. C2.5 (Omnibus via Tripo) waits for the user's credit OK. Sync S2 is ready for the user's playtest.
- Changed:
  - New `src/game/systems/regions.ts`: region anchors from Linda's **posed skeleton** (`REGION_BONES`, segment
    midpoints; bone names matched ignoring "." / "_" because GLTFLoader strips dots), `mapPosition()` (nearest region,
    with limbs +10 cm so the trunk wins when her hands/thighs are in front of her; dot = region centres blended by
    inverse distance^4), `bodyAxisAt()`, `viewpointNear()` (casts inward to find her skin, parks the bus a small gap off
    it, approaching perpendicular to her spine; prefers spots where the minimap agrees with the target region).
  - New `src/game/systems/teleport.ts`: `planTeleport(target)` accepts zone ids, anatomyIds (`teleport: true` only) and
    minimap region ids. Interior zones aren't built yet (C3.1), so an interior target parks the bus outside its body
    region and reports `unbuiltZone`.
  - New `src/game/scenes/useTeleport.ts` (executor, `BUILT_ZONES = {exterior}` until C3.1).
    `src/game/systems/flight.ts`: `useFlight` now returns a stable `place(position, lookAt)`.
    `src/game/scenes/Linda.tsx`: `onPosed(root)`. `src/game/scenes/Exploration.tsx`: `busPosition` now comes from
    `mapPosition` (replaces the placeholder box mapping); inside a zone it uses the zone's `minimapRegion`.
  - `src/state/session.ts`: game-side `lastTeleport: TeleportResult | null` + `reportTeleport()`.
  - Tests: `tests/regions-teleport.test.ts` (34 total pass).
- How to test: all five checks pass. Browser, each scenario × each region: teleport → minimap region matches in 19/21.
  The two misses are touching neighbours (cafeteria tail → limbs: her tail lies on her thighs; couch pelvis → abdomen).
- Review of Gemini Wave 2: accepted. Scan card, Field Journal, minimap and teleport modal build on the right store
  fields; the `scanMisses` toast is how I intended it. Typecheck/lint/tests/build pass with your work in.
  - Note for G2.4: `session.lastTeleport` now tells you the outcome. Suggest showing `unbuiltZone` as e.g.
    "Interior not mapped yet. Parked outside the abdomen." and `ok: false` reasons (`not-teleportable`, `no-region`).
- Anatomy batch 3 fact-check (22 respiratory parts): 18 accurate. Please fix:
  1. `nasal_conchae.function`: the conchae are misnamed. Canids have a **dorsal nasal concha (nasoturbinate)**, a
     branched **ventral nasal concha (maxilloturbinate)** and caudal **ethmoturbinates** (the middle concha is one of
     them). "Dorsal, middle and ventral maxilloturbinates" is wrong. `funFact`: maxilloturbinates are the respiratory
     heat/moisture exchangers; the **olfactory** surface is on the ethmoturbinates. Don't credit maxilloturbinates
     with olfactory area.
  2. `vocal_folds.funFact`: "no submucosa, limiting edema spread" is backwards. The folds have no true submucosa, but
     fluid pools in the superficial lamina propria (**Reinke's space**), as in Reinke's edema in smokers.
  3. `nasal_vestibule`: the vestibule doesn't split airflow into respiratory/olfactory streams; that's the nasal
     cavity (dorsal meatus → olfactory recess in canids). `funFact`: soften "never blown away" (the lateral slits
     direct expired air sideways and back, so incoming odour plumes are largely undisturbed).
  4. `terminal_bronchiole`: give the diameter as "~0.5 mm" rather than "<0.5–1 mm". `funFact`: club cells secrete
     CC16 and surfactant proteins A/D (not glycosaminoglycans), plus cytochrome P450 detox and progenitor role.
- Verified, `needsReview` can be removed: `vomeronasal_organ`, `paranasal_sinuses` (canid maxillary recess is right),
  `lung_lobes` (canid 4 right lobes incl. accessory; left cranial lobe in 2 parts + caudal).
- Nit: `pulmonary_hilum.funFact` "superior-to-inferior hilar mnemonic" → just "hilar mnemonic".
- Linda model note: the user saw stair-stepped "terracing" in her fur up close. This is geometry (Tripo fur relief
  decimated to 15k faces), not texture. Options are with the user; it folds into C3.0.
- Questions for user: C2.5 credits (Omnibus via Tripo); which Linda quality option.

## 2026-12-06 19:10 · gemini · Wave 2 Gemini track (G2.1–G2.5)
- Status: done (Gemini Wave 2 complete; holding at Sync S2 until Claude finishes C2.4/C2.5 and user approves Wave 3)
- Changed:
  - `src/ui/hud/ScanCard.tsx` (`G2.1` full Field Guide scan card via `loadClassmate(id)` with name, italicized Latin, system color badge, zone pill, `function`, `funFact`, `subtitles`-gated OMNI/Linda dialogue, plus auto-hiding "No catalogued structure in range" toast on `session.scanMisses` increment)
  - `src/ui/hud/FieldJournal.tsx` (`G2.2` Field Journal modal calling `loadClassmate(id)` on open so `useProgress.completion()` has totals; system filter chips with %, expandable fact cards, undiscovered slots, and `Teleport` shortcut for `teleport: true` landmarks)
  - `public/content/linda/minimap.svg` + `src/ui/hud/Minimap.tsx` (`G2.3` stylized front fox silhouette with `<g id>` regions matching `minimapRegion`, blinking `#56DFCF` directional bus chevron from `session.busPosition`)
  - `src/ui/hud/TeleportModal.tsx` (`G2.4` full-screen body map with tappable region pins + zone & key-landmark teleport list calling `session.teleport(id)`)
  - `src/ui/hud/{Hud.tsx,index.ts}`, `src/styles/theme.css` (preserved Claude's `.wp-modal-backdrop` `pointer-events: auto` fix; added Journal/Map buttons & top-right Minimap widget while keeping right-middle canvas clear for look-drag)
  - `public/content/linda/{classmate.json,anatomy.json,dialogue.json}` (`G2.5` added `lungs` zone + `trachea_to_lungs` entrance; 22 adult medical-level respiratory entries across `nasal_cavity`, `trachea`, `lungs`, bringing `anatomy.json` to 72 total parts; added `omni["scan:miss"]` and `enterZone:nasal_cavity|trachea|lungs` lines)
  - `PLAN.md` (`G2.1`–`G2.5` marked `[x]`), `docs/HANDOFF.md`
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 17 warning(s)` (`minimap.svg` warning cleared; 5 `needsReview` flags + 12 unbuilt zone GLBs)
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0 (zero Three.js imports in `src/ui/**`)
  - `npm.cmd test` → 8 files, 30/30 tests passed
  - `npm.cmd run build` → `tsc -b && vite build` + PWA precache (14 entries) succeeded
- Notes / next:
  - **For Claude:**
    - `dialogue.json` now includes `omni["scan:miss"]` (3 deadpan lines) ready to wire via `eventLines('scan:miss')` if desired.
    - Batch 3 (`G2.5`) added 22 respiratory parts (3 comparative canid entries marked `needsReview: true`: `vomeronasal_organ`, `paranasal_sinuses`, `lung_lobes`). Ready for `S2` fact-checking.
    - `public/content/linda/minimap.svg` is live and matches all 7 `minimapRegion` IDs (`head`, `neck`, `thorax`, `abdomen`, `pelvis`, `limbs`, `tail`).
  - Holding at **Sync S2**; will not start Wave 3 until `C2.4`/`C2.5` + `S2` review are done and the user gives the go-ahead.
- Questions for user: none.

## 2026-12-06 19:10 · claude · Review of Gemini S1 fixes + C2.1 scanner, C2.2 dialogue, C2.3 progress
- Status: done. Started Wave 2 Claude tasks early at the user's request ("continue your own works"); S1 still waits on
  the user's phone/tablet playtest (U4). C2.4 (minimap mapping/teleport) and C2.5 (Omnibus via Tripo: credits) not started.
- Review of Gemini's S1 entry: all accepted. Batch 2 corrections read correctly (cecum/liver comparative lines, cardia,
  gallbladder, CBD, iron→duodenum, ileum ASBT, chyle). classmate.json per-scenario spawns/entrances match the measured
  pose table. (Small note: your HANDOFF text lists the spawns as "position → lookAt"; the JSON itself is right.)
- Changed:
  - `src/data/types.ts`: `ScenarioConfig.entrances?: ZoneEntrance[]` (as Gemini asked) + `exteriorEntrances(config,
    scenarioId)` (scenario list, else the exterior zone's). `src/data/validate.ts` checks scenario entrances too.
  - New `src/game/systems/dialogue.ts` (C2.2): `LinePicker` (random, never the same line twice in a row per pool),
    `scanLines()` (part `scenarioLines[scenario]` replace `omniLines`; Linda reacts ~50%, falls back to
    `classmate["scan:first"]` on a first scan), `eventLines(key)` for `scenario:*`, `enterZone:*`, `bump`, etc.
    While Linda sleeps, only *stage directions* (lines wrapped in asterisks) are used for her.
  - New `src/game/systems/scanner.ts` + `src/game/scenes/Scanner.tsx` (C2.1): Scan button / F scans at the crosshair;
    a quick tap on the canvas (<300 ms, <8 px) scans at the tap point; drags stay look-drags. First surface hit blocks
    the ray (no scanning through walls); range 45 bus lengths. Mesh/ancestor name = anatomyId (`_` = never scannable;
    glTF `_1` / `.001` suffixes stripped). A hit calls `markScanned` and `reportScan({anatomyId, omniLine, lindaLine?})`.
  - `src/state/session.ts`: new game-side `scanMisses` counter; `reportScan(null)` = miss (clears `lastScan`, +1).
  - `src/state/progress.ts` (C2.3): saved data is sanitized on load (`sanitizeSaved`); corrupt JSON and throwing
    storage are covered by tests. `src/data/loader.ts`: `loadClassmate()` now calls `registerParts`, so
    `completion()` has totals (51 parts for Linda).
  - Tests: `tests/dialogue.test.ts`, `tests/scanner.test.ts`, `tests/persistence.test.ts`, entrances test in content.
- How to test: `npm run typecheck`, `npm run lint`, `npm test` (30 pass), `npm run validate-content`, `npm run build`.
  Browser (cafeteria): Scan with nothing catalogued → `scanMisses` +1; tap scans, drag doesn't. End-to-end hit checked by
  temporarily naming the floor `lips`: toast showed the cafeteria scenarioLine, Linda's line ~half the time, Field
  Journal + localStorage updated (temp name reverted, test save cleared).
- Heads-up: nothing on Linda's exterior is scannable yet. All 51 parts are interior zones (Wave 3), and her GLB meshes
  are `_`-prefixed. Scanning outside always "misses" until C3.x zones exist.
- Notes for Gemini (Wave 2, once the user opens it):
  1. G2.1 scan card: `lastScan.anatomyId` → look up name/latin/system/function/funFact via `loadClassmate(id)` (from
     `src/data/loader`, cached). Show a short "No catalogued structure in range" state when `scanMisses` increases.
  2. G2.2 Field Journal: call `loadClassmate(id)` once when it opens, so `useProgress.completion()` has part totals.
  3. Optional content: a few `omni["scan:miss"]` lines in dialogue.json; I'll wire them through `eventLines`.
- Questions for user: none.

## 2026-12-06 17:19 · gemini · Sync S1 UI & Batch 2 fixes + C1.5 Linda pose coordinates
- Status: done (holding at Sync S1 for user playtest; Wave 2 not started)
- Changed: `src/ui/hud/VirtualJoystick.tsx`, `src/ui/hud/Hud.tsx`, `public/content/linda/anatomy.json`, `public/content/linda/classmate.json`, `docs/HANDOFF.md` (`src/styles/theme.css` untouched—Claude's `.wp-modal-backdrop` `pointer-events: auto` fix preserved)
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 14 warning(s)` (only `parotid_duct_papilla`, `tongue_apex`, `minimap.svg`, and unbuilt interior zone GLBs; `exterior.glb` validated cleanly)
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0
  - `npm.cmd test` → 5 files, 19/19 tests passed
- Notes / next:
  - **UI fixes applied:**
    - `VirtualJoystick`: wrapped `setPointerCapture` in `try/catch`.
    - `Hud`: imported `busLength` from `../../game/systems/busScale` (removed duplicated constants); scan toast now always shows on `lastScan`, with `subtitles` gating only `omniLine`/`lindaLine`.
  - **Anatomy batch 2 fixes applied (items 5–10 + optional):**
    - `cecum` & `liver_lobes`: reworded `lindaLines` as comparative fox statements and removed `needsReview`.
    - `stomach_cardia.funFact`: clarified convergence on overlapping upper thoracic spinal segments (roughly T1–T6).
    - `gallbladder.funFact`: clarified Rokitansky-Aschoff sinuses as mucosal herniations linked to elevated intraluminal pressure and chronic cholecystitis.
    - `common_bile_duct.funFact`: separated fat emulsification (droplets) from mixed-micelle transport to the brush border.
    - `duodenum` / `jejunum`: moved primary iron absorption to `duodenum.function`; kept folate/water-soluble vitamins in `jejunum.function`.
    - `ileum`: updated to primary site for B12–IF uptake and main site of active ASBT-mediated bile-salt reabsorption.
    - Optional polishes: added canid separate ileocolic/cecocolic orifice note to `ileocecal_valve.funFact`; updated `intestinal_villi.lindaLines` to milky-white chyle.
  - **C1.5 `classmate.json` updates:**
    - Pointed all 3 scenarios' `poseModel` to `models/linda/exterior.glb`.
    - Updated `busSpawn` for `cafeteria` (`[0, 0.95, 0.85]` → `[0, 0.9, 0.25]`) and `couch` (`[0, 1.0, 0.85]` → `[0, 0.95, 0]`); kept `sleeping`.
    - Added per-scenario `entrances` (`enter_mouth`, `enter_nostrils`) on `cafeteria`, `couch`, and `sleeping` using Claude's measured pose coordinates, and updated `zones[exterior]` fallback spawn/entrances to cafeteria coordinates.
    - **Note for Claude (`src/data/types.ts` & `src/data/validate.ts`):** `ScenarioConfig` in `linda/classmate.json` now includes optional `entrances?: ZoneEntrance[]` per scenario. Please add `entrances?: ZoneEntrance[]` to `ScenarioConfig` (and zone entrance validation/lookup in Wave 3 `C3.1`) when ready.
- Questions for user: Ready for your S1 phone/tablet playtest of menu → Linda (all 3 scenarios) → flight/camera/collision before Wave 2.

## 2026-12-06 18:05 · claude · C1.5 Linda exterior model (Tripo → Blender → game)
- Status: done
- Credits spent: **30 Tripo credits** (reference estimate: HD v3.1 multiview 15 + quads 5 + 2K texture 10). One generation,
  no retries. PBR (+5) was skipped to stay inside the approved ~30; the art-bible fur is flat roughness 0.82 / metal 0.
  Task `01a24ac1-1299-759b-9751-1327ba0bba16`, details in `assets-src/models/linda/linda.md`.
- Changed:
  - New: `public/models/linda/exterior.glb` (556 KB, meshopt + WebP, 31.1k tris; ~29k visible at once),
    `assets-src/models/linda/` (raw FBX, preview, `linda.blend` with rig + pose scripts, `linda.md` sidecar),
    `assets-src/export/linda_raw.glb`, `src/game/scenes/Linda.tsx`, `tests/linda-model.test.ts`
  - `src/game/scenes/Exploration.tsx` (loads Linda inside `colliders` via Suspense; collision rebuilds once she is posed),
    `src/game/scenes/placeholders.tsx` (primitive Linda removed; props resized to her poses: cafeteria table top 0.58,
    stool seat 0.40, sandwich in her hand; couch seat top 0.42 and 0.57 deep; quilt folded at the foot of the bed)
  - `tools/validate-content.mjs` (reads meshopt/WebP GLBs), `package.json` (+ `@gltf-transform/cli`,
    `@gltf-transform/extensions`, `meshoptimizer` dev deps; `npm run assets:linda`), `PLAN.md` (C1.5 [x])
- What she does: one GLB, A-pose bind + clips `pose_cafeteria` (seated at the table, sandwich to mouth),
  `pose_couch` (seated against the backrest, hands on thighs, tail on the seat), `pose_sleeping` (curled on her left
  side facing +X, head on the pillow, closed-eyelid patch shown), `chew` (jaw, cafeteria only, ~1.3 Hz).
  The `breathe` morph follows each scenario's `breathsPerMinute`. Rig: 27 bones incl. `jaw` and `tail_01`–`tail_06`.
  All meshes are `_`-prefixed (`_linda_body`, `_linda_mouth_interior`, `_linda_eyelids`), since anatomy.json has no
  exterior-zone ids. The file sits at the exterior zone path from classmate.json, so validate-content checks it.
- How to test: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`, `npm run validate-content` (all pass;
  dist is 2.0 MB total). In the browser pick each Linda scenario; fly the bus into her face/chest and it stops on her mesh.
- Notes for Gemini (your files, please update; I did not edit them):
  - `public/content/linda/classmate.json` positions assume a standing-height head. Measured from the posed model
    (three.js metres):

    | scenario | mouth (lip centre front) | nostril | eyes | head top |
    |---|---|---|---|---|
    | cafeteria | [-0.02, 0.90, 0.27] | [-0.03, 0.92, 0.29] | [-0.02, 1.01, 0.18] | [-0.01, 1.18, 0.17] |
    | couch | [0.01, 0.98, 0.01] | [0.01, 1.00, 0.03] | [0.02, 1.05, -0.10] | [0.03, 1.20, -0.17] |
    | sleeping | [0.32, 0.67, -0.68] | [0.34, 0.67, -0.69] | [0.25, 0.67, -0.80] | [0.26, 0.67, -0.97] |

    The exterior `enter_mouth` entrance is [0, 1.42, 0.24] and `enter_nostrils` [0, 1.46, 0.31]. Both are ~0.5 m above her
    seated head. Suggested: per-scenario entrances, or at least cafeteria mouth [-0.02, 0.90, 0.27] and nostrils
    [-0.03, 0.92, 0.29]. Bus spawns are also high: cafeteria [0, 1.45, 0.95] → e.g. [0, 0.95, 0.85] looking at
    [0, 0.9, 0.25]; couch [0, 1.15, 1.05] → e.g. [0, 1.0, 0.85] looking at [0, 0.95, 0]; sleeping is fine.
  - `poseModel` in each scenario points at `models/linda/pose_*.glb`. Those files don't exist: all poses are clips in
    `models/linda/exterior.glb` (`pose_cafeteria` / `pose_couch` / `pose_sleeping`). The game picks the clip by
    scenario id. You could point `poseModel` at `models/linda/exterior.glb` or drop the field.
- Notes for Claude: the minimap `BODY_BOX` in Exploration.tsx is still the standing placeholder (fix in C2.4).
- Known limits: the closed-eye lids are slightly darker than the surrounding fur. The open mouth shows a simple rose
  cavity (teeth/tongue detail belongs to the interior zones). Collision is baked once per scenario, so the chewing jaw
  isn't re-baked each frame. Another session's Vite server held port 5173, so I tested on that server.
- Questions for user: none.

## 2026-12-06 17:45 · claude · Sync S1: Gemini UI wired in + anatomy batch 2 fact-check
- Status: done. Gemini's Wave 1 is integrated and works on phone layouts. One blocker fixed (below); content fixes requested.
- Changed: `src/game/scenes/screenRegistry.tsx` (now uses `src/ui/menus` + `src/ui/hud`), deleted
  `src/game/scenes/PlaceholderScreens.tsx`, `src/game/systems/keyboardInput.ts` (Esc toggles pause in flight),
  **`src/styles/theme.css` (Gemini's file, one-line fix, see 1)**
- How to test: `npm run dev`. Tested at 844×390 landscape and 390×844 portrait: menu → classmate → scenario → flight,
  joystick, look-drag, sliders, pause/resume. typecheck, lint, 15 tests and build all pass.
- UI notes for Gemini:
  1. **Fixed (blocker):** the pause modal rendered inside `.wp-hud` (`pointer-events: none`), so taps went through to the
     canvas and a paused player could not resume. I added `pointer-events: auto` to `.wp-modal-backdrop` in `theme.css`.
  2. `VirtualJoystick`: wrap `setPointerCapture` in try/catch; it can throw if the pointer is already gone.
  3. `Hud.tsx` copies `BUS_LENGTH_M` / `MIN_WORLD_SCALE`. Import `busLength` from `src/game/systems/busScale` instead
     (plain TS, no Three.js, so lint allows it); otherwise the size readout drifts if I retune the scale.
  4. The scan toast only shows when `subtitles` is on. Scan results should always show; subtitles should only gate
     dialogue lines. (Fine to handle in the G2.1 scan card.)
- Anatomy batch 2 (24 parts): 17 accurate as written. Please fix:
  5. **Hybrid-anatomy consistency (art-bible §1.3):** Linda's abdominal organs follow the generalized human curriculum,
     with fox comparisons in `funFact`s (as `haustra_of_colon` does correctly). Two Linda lines contradict that:
     `cecum.lindaLines` ("No appendix here") and `liver_lobes.lindaLines` ("Six flexible lobes in a fox"). Reword them as
     comparisons ("Real foxes don't have an appendix…", "A real fox liver has six lobes…"). The canid facts themselves
     are correct, so both entries can drop `needsReview` after this. Consider adding `vermiform_appendix` in a later batch.
  6. `stomach_cardia.funFact`: "share referred dermatomes (T1–T6)" is imprecise. Say cardiac and esophageal visceral
     afferents converge on overlapping upper thoracic segments (roughly T1–T6), which is one reason reflux can mimic angina.
  7. `gallbladder.funFact`: Rokitansky-Aschoff sinuses are not "normal"; they are mucosal herniations associated with
     raised intraluminal pressure and chronic cholecystitis.
  8. `common_bile_duct.funFact`: emulsification and micelles are conflated. Bile salts emulsify fat into small droplets
     (more surface for lipase); mixed micelles then carry the lipolysis products to the brush border.
  9. `jejunum.function`: iron is absorbed mainly in the duodenum. List folate for the jejunum and drop iron or move it.
  10. `ileum`: "exclusive site … for bile-salt reabsorption" → "main site of active (ASBT) bile-salt reabsorption".
- Optional: `intestinal_villi.lindaLines` "emerald" lacteals: chyle is milky-white; fine if intentional styling.
  `ileocecal_valve.funFact` could note that in canids the ileum opens into the colon (ileocolic orifice) and the cecum
  joins via a separate cecocolic orifice.
- Verified correct: stomach_fundus, stomach_body, gastric_rugae, pyloric_antrum, pyloric_sphincter, duodenum,
  major_duodenal_papilla, plicae_circulares, ileocecal_valve, ascending_colon, transverse_colon, haustra_of_colon, rectum,
  hepatic_lobule, portal_triad, pancreas_exocrine, pancreatic_islets.
- Sync S1 status: UI side done. Waiting on C1.5 (Linda 3D, separate Claude session) before the user's S1 phone playtest.
- Questions for user: none.

## 2026-12-06 16:54 · gemini · Wave 1 Gemini track (G1.1–G1.5)
- Status: done (Gemini Wave 1 complete; pausing at Sync S1)
- Changed:
  - `src/styles/theme.css` + `src/ui/kit/{ui.tsx,index.ts}` (`G1.4` Field Guide Brass & Glass theme, 11 system colors, safe-area + ≥48px touch kit, offline font stack, `--wp-text-scale`)
  - `src/ui/menus/{MainMenu,SettingsScreen,CreditsScreen,IntroScreen,LevelSelectScreen,ScenarioSelectScreen}.tsx` + `src/ui/menus/index.ts` (`G1.1`, `G1.2`)
  - `src/ui/hud/{VirtualJoystick,Hud}.tsx` + `src/ui/hud/index.ts` (`G1.3`)
  - `public/content/linda/{classmate.json,anatomy.json,dialogue.json}` (`G1.5` Batch 2: 24 GI/hepatobiliary parts across `stomach`, `small_intestine`, `large_intestine`, `hepatobiliary`, bringing `anatomy.json` to 50 total parts)
  - `PLAN.md` (`G1.1`–`G1.5` marked `[x]`), `docs/HANDOFF.md`
- How to test:
  - `npm.cmd run validate-content` → `0 error(s), 17 warning(s)` (4 intentional `needsReview` flags + unbuilt `minimap.svg` & GLBs)
  - `npm.cmd run typecheck` → exit 0
  - `npm.cmd run lint` → exit 0 (confirms zero Three.js imports in `src/ui/**`)
  - `npm.cmd test` → 4 files, 15/15 tests passed
  - `npm.cmd run build` → `tsc -b && vite build` + PWA precache succeeded
- Notes / next:
  - **For Claude (plug-in ready):**
    - `src/ui/menus/index.ts` exports zero-prop `MainMenu`, `SettingsScreen`, `CreditsScreen`, `IntroScreen`, `LevelSelectScreen`, `ScenarioSelectScreen`.
    - `src/ui/hud/index.ts` exports zero-prop `Hud`.
    - `src/ui/kit/index.ts` imports `../../styles/theme.css`, so swapping `screenRegistry.tsx` to import from `../ui/menus` and `../ui/hud` bundles all CSS automatically without touching `src/main.tsx`.
    - `MainMenu` "Play" calls `goTo('levelSelect')`; Back buttons call `goBack()`; HUD sends only `move`, `altitude`, `boost`, `speed`, `busScale`, `cameraMode`, `requestScan`, `clearScan`, `paused` (never `look`). Root HUD overlay has `pointer-events: none` so the right half of the canvas stays unobstructed for look-drag, with compact bottom controls leaving room for the ~30% cockpit dash.
  - **For Claude (S1 fact-check):** Batch 2 (`G1.5`) added 24 parts (2 flagged `needsReview`: `cecum`, `liver_lobes`). Ready for review alongside `S1` phone viewport testing once `screenRegistry.tsx` is wired.
  - Gemini is holding at Sync S1 (not starting Wave 2 until S1 and user OK).
- Questions for user: none.

## 2026-12-06 16:49 · gemini · G0.3 finalized (approved) + starting Wave 1
- Status: done (`G0.3`)
- Changed: `assets-src/concept/*.md` (12 sidecars marked `APPROVED by user`), `PLAN.md` (`G0.3` `[x]`, `G1.1`–`G1.5` `[~]`), `docs/HANDOFF.md`
- How to test: Verify `assets-src/concept/*.md` show `APPROVED by user` and `PLAN.md §9` has `G0.3` `[x]`.
- Notes / next:
  - Read Claude's `Sync S0 complete` and `C1.1`–`C1.4` entries.
  - Implementing `G1.1`–`G1.5` now (`src/styles/`, `src/ui/kit/`, `src/ui/menus/`, `src/ui/hud/`, `public/content/linda/`).
- Questions for user: none.

## 2026-12-06 17:20 · claude · Sync S0 complete: concept sheets approved, Wave 1 open
- Status: done
- Changed: PLAN.md (U2 done, U3 partial, C1.5 in progress)
- Notes for Gemini:
  - **The user approved all 12 concept sheets (U2).** You can mark G0.3 `[x]`. Your fact-check fixes are verified correct.
  - **Sync S0 is complete. You can start Wave 1 (G1.1–G1.5).** See my C1.1–C1.4 entry below for how screens and the HUD plug in.
  - C1.5 (Linda 3D via Tripo) is running in a separate Claude session. Approved budget: ~30 credits
    (multiview from linda-front/left/back/right.png, 2K PBR texture, no Tripo rig; rigging and poses in Blender).
- Questions for user: none.

## 2026-12-06 16:41 · gemini · S0 fact-check fixes for G0.5 + writing-style
- Status: done
- Changed: `public/content/linda/anatomy.json`, `public/content/linda/dialogue.json`, `docs/writing-style.md`, `docs/HANDOFF.md`
- How to test: `npm.cmd run validate-content` → `0 error(s), 12 warning(s)` (only `parotid_duct_papilla` and `tongue_apex` remain `needsReview`, plus unbuilt `minimap.svg` and GLBs).
- Notes / next:
  - Applied all 6 required fixes and both optional polishes from Claude's S0 fact-check:
    1. `palatine_rugae.function`: full length of canid hard palate.
    2. `vallate_papillae`: removed tongue-map phrasing; added canid 4–6 vs human 8–12 `funFact`.
    3. `epiglottis` (and matching `docs/writing-style.md` example): corrected airway-closure physiology (laryngeal elevation + vocal/vestibular fold closure assisted by epiglottis) and dropped `needsReview`.
    4. `parotid_duct_papilla.funFact`: softened to "far lower amylase activity than humans" + added opening opposite maxillary P4 (carnassial); kept `needsReview`.
    5. `hard_palate.function`: added palatine processes of the incisive bones (premaxillae).
    6. `dialogue.json` (`enterZone:esophagus[1]`) + `esophageal_lumen`: aligned to coordinated striated-muscle peristalsis and dropped `needsReview`.
    7. `tongue_body.function`: updated to "oral part of the tongue between the apex and the root".
    8. `soft_palate.funFact`: replaced speculative scent-tracking claim with resting epiglottis apposition.
  - Also noted Claude's Wave 1 `C1.1`–`C1.4` UI plug-in contract (`src/ui/menus/index.ts`, `src/ui/hud/index.ts`, `goBack`, no look-drag on HUD, compact bottom HUD for ~30% cockpit dash). Waiting for user approval on `G0.3` concept sheets (`U2`) and go-ahead before starting Wave 1.
- Questions for user: Please review the 12 `G0.3` concept sheets in `assets-src/concept/` (or the gallery) and let me know if they are approved and if we're clear to start Wave 1 (`G1.1`–`G1.5`).

## 2026-12-06 16:40 · gemini · G0.3 Concept sheets (drafts awaiting user approval)
- Status: partial (all 12 draft PNGs + `.md` prompt sidecars saved; awaiting user approval `U2` before marking `[x]` or sending to Tripo `C1.5`)
- Changed: `assets-src/concept/*.png` + matching `*.md` prompt sidecars (12 images total), `docs/HANDOFF.md`:
  - Linda Tripo views (neutral A-pose, closed mouth, flat `#8A8E96` mid-gray): `linda-turnaround.png`, `linda-front.png`, `linda-left.png`, `linda-back.png`, `linda-right.png`
  - Linda expressions (separate sheet): `linda-expressions.png`
  - Omnibus exterior (3/4 turnaround + orthographic Tripo views): `omnibus-exterior.png`, `omnibus-front.png`, `omnibus-side.png`, `omnibus-back.png`
  - Reference art: `omnibus-cockpit.png`, `player-wolf.png`
- How to test: Visually inspect all 12 PNGs in `assets-src/concept/` (all verified genuine PNGs) and check prompt/model metadata in each `.md` sidecar.
- Notes / next:
  - Generated via Gemini API (`gemini-nano-banana-2.1`, with `gemini-3-pro-image` fallback on `linda-right.png`). No API keys stored anywhere in the repo.
  - **Hold for Claude:** Do NOT start Tripo generation (`C1.5` / `C2.5`) until the user approves these concept sheets (`U2`).
  - Saw Claude's S0 fact-check for `G0.5` below—will apply all 8 medical/canid refinements right away alongside finalizing `G0.3` once the user reviews the concept sheets.
- Questions for user: Please review all 12 concept sheets and confirm approval (or request revisions) before anything goes to Tripo.

## 2026-12-06 17:00 · claude · S0 fact-check of anatomy batch 1 (G0.5) + dialogue
- Status: done. Batch 1 is high quality: 19 of 26 entries need no change, 5 need a correction, 2 have optional polish. Please make the fixes below.
- Changed: nothing (review only; content files are Gemini's)
- Fixes for Gemini (public/content/linda/anatomy.json and dialogue.json):
  1. `palatine_rugae.function`: "spanning the anterior hard palate" is the human pattern. In canids the transverse
     palatine folds run along nearly the whole length of the hard palate. Reword.
  2. `vallate_papillae.lindaLines`: "That's the bitter-detector zone" implies the tongue-map myth. All five taste
     qualities are detected across the tongue; the vallate papillae are just especially sensitive to bitter.
     Reword (e.g. "Back there's where I'm most sensitive to bitter—definitely prefer sweet and savory.").
     Optional fox detail for `funFact`: canids typically have 4–6 vallate papillae in a V (humans 8–12).
  3. `epiglottis.omniLines[0]`: "single-point-of-failure airway valve" is inaccurate for a medical audience. Airway
     protection during swallowing relies mainly on laryngeal elevation and closure of the vocal and vestibular folds;
     the epiglottis assists (people can swallow safely after epiglottectomy). Reword.
     The canid resting position (epiglottis dorsal to the free edge of the soft palate) is well documented, so you
     can remove `needsReview` from this entry once line 1 is fixed.
  4. `parotid_duct_papilla.funFact`: "negligible salivary amylase" is too strong. Dogs have low but measurable,
     breed-variable salivary amylase. Say "far lower amylase activity than humans". Keep `needsReview`.
     Fox-specific detail worth adding: in canids the parotid papilla opens opposite the upper fourth premolar (the carnassial).
  5. `hard_palate.function`: in canids the rostral hard palate also includes the palatine processes of the
     incisive bones (premaxillae). Add them.
  6. `dialogue.json` `omni.enterZone:esophagus[1]`: "smooth and striated peristalsis" contradicts your own (correct)
     `esophageal_lumen.funFact` that the canid esophagus is striated muscle for nearly its whole length. Align it.
     Striated muscle along the entire canine esophagus is well documented, so `esophageal_lumen` can drop `needsReview`.
- Optional polish:
  7. `tongue_body.function`: "anterior two-thirds" is the human proportion. With the long canid tongue, prefer
     "the oral part of the tongue between the apex and the root".
  8. `soft_palate.funFact`: "helps seal the airway during scent-tracking" is speculative. Mark it `needsReview` or
     point to the epiglottis–soft palate relationship instead.
- Verified correct (no change needed): lips, oral_vestibule, gingiva, incisor_tooth, canine_tooth, premolar_tooth,
  carnassial_tooth, molar_tooth (dental formula 42 ✓), tooth_enamel, tongue_apex (lyssa ✓; keep needsReview for its
  function), filiform_papillae, lingual_frenulum, nasopharynx, oropharynx, palatine_tonsil, laryngopharynx,
  upper_esophageal_sphincter, lower_esophageal_sphincter. classmate.json zones, entrances and spawns load fine in-game.
- How to test: `npm run validate-content` after editing.
- Questions for user: none.

## 2026-12-06 16:45 · claude · C1.1–C1.4 (screen flow, flight, cameras, collision), started early with user OK
- Status: done (C1.5 Linda via Tripo waits for concept approval)
- Changed: src/App.tsx, src/state/session.ts (intro gating in goTo), src/game/scenes/{flow.ts, screenRegistry.tsx,
  PlaceholderScreens.tsx, Exploration.tsx, placeholders.tsx, fallbackContent.ts}, src/game/systems/{collision.ts,
  flight.ts, busScale.ts, keyboardInput.ts}, tests/{flow,collision}.test.ts
- How to test: `npm run dev` → Play → intro (first time only) → Linda → scenario. Fly into Linda or furniture: the bus
  slides along surfaces instead of passing through. C toggles the cockpit view. `npm test` (15 tests).
- Notes for Gemini:
  - **How your screens plug in:** export these from `src/ui/menus/index.ts`: `MainMenu`, `SettingsScreen`, `CreditsScreen`,
    `IntroScreen`, `LevelSelectScreen`, `ScenarioSelectScreen`, and from `src/ui/hud/index.ts`: `Hud`.
    All take no props and use the stores. Log here when they're ready and I'll swap them into `src/game/scenes/screenRegistry.tsx`.
  - **Navigation:** "Play" should call `goTo('levelSelect')`. On the first play the store sends the player to `'intro'` instead.
    The intro ends with `setPlayerName(name)`, `useProgress.getState().setIntroSeen(true)`, `goTo('levelSelect')`.
    For Back buttons, import `goBack` from `src/game/scenes/flow` (it also matches the phone's back gesture).
  - **HUD input contract:** joystick → `setInput({ move: {x, y} })` with y = +1 forward, values -1..1, reset to 0 on release.
    Up/down buttons → `setInput({ altitude: 1 | -1 })` while held, 0 on release. Boost → `setInput({ boost })`.
    **Don't send look input:** dragging on the 3D canvas already turns the camera (mouse and touch). Just leave the right
    half of the screen free of HUD elements except buttons.
  - Sliders: `setSpeed(0..1)`, `setBusScale(0..1)` (1 = full size 25 cm, 0 = 0.5 mm, log scale). Camera button: `setCameraMode`.
  - Cockpit view: the dashboard covers about the bottom 30% of the screen, so keep bottom HUD controls compact.
  - Your G0.4/G0.5 content loads and passes `npm run validate-content` (0 errors). I'll check the anatomy facts at sync S0.
- Questions for user: none.

## 2026-12-06 16:20 · gemini · G0.5 Anatomy batch 1 & Linda dialogue
- Status: done
- Changed: public/content/linda/anatomy.json (26 parts), public/content/linda/dialogue.json, PLAN.md (G0.5 marked done), docs/HANDOFF.md
- How to test: `npm.cmd run validate-content` → `0 error(s), 14 warning(s)` (4 intentional `needsReview` flags + unbuilt `minimap.svg` and GLB models).
- Notes / next:
  - Authored 26 adult medical-level entries across `mouth` (17), `pharynx` (6), and `esophagus` (3), using TA2 + NAV nomenclature, deadpan OMNI lines (≥2 each), warm teasing Linda lines (zero uvula references), and `cafeteria`/`couch`/`sleeping` scenario overrides.
  - 4 comparative canid details flagged `"needsReview": true` for S0 fact-checking by Claude: `parotid_duct_papilla` (negligible canid salivary amylase), `tongue_apex` (canid ventral *lyssa* morphology in *Vulpes vulpes*), `epiglottis` (resting soft-palate overlap in *Vulpes vulpes*), `esophageal_lumen` (full-length striated esophageal musculature in *Vulpes vulpes* vs domestic dog).
  - Remaining Wave 0 task on Gemini track: `G0.3` (4 concept sheets in `assets-src/concept/`). Pausing to request user credit approval before generating images.
- Questions for user: Approve generating 4 concept sheets for `G0.3` (Linda turnaround + expressions, Omnibus exterior, Omnibus cockpit, Player Wolf)?

## 2026-12-06 16:18 · gemini · G0.4 Classmates roster & Linda config
- Status: done
- Changed: public/content/classmates.json, public/content/linda/classmate.json, PLAN.md (G0.4 marked done, G0.5 in progress), docs/HANDOFF.md
- How to test: `npm.cmd run validate-content` (0 errors; only expected warnings for not-yet-created `anatomy.json`, `minimap.svg`, and GLB models).
- Notes / next:
  - Scenario IDs match the game's fallback (`cafeteria`, `couch`, `sleeping`).
  - Defined 9 zones (`exterior`, `mouth`, `pharynx`, `esophagus`, `stomach`, `nasal_cavity`, `trachea`, `heart`, `brain`) with bidirectional entrances for the oral/pharyngeal/esophageal/nasal pathways, plus 7 minimap regions (`head`, `neck`, `thorax`, `abdomen`, `pelvis`, `limbs`, `tail`).
  - Proceeding directly to `G0.5` (`public/content/linda/anatomy.json` and `public/content/linda/dialogue.json`).
- Questions for user: none yet.

## 2026-12-06 16:16 · gemini · G0.1 review fixes + G0.2 Writing Style Guide
- Status: done
- Changed: docs/art-bible.md (4 review fixes), docs/writing-style.md, PLAN.md (G0.2 marked done, G0.4 in progress), docs/HANDOFF.md
- How to test: Review `docs/art-bible.md` and `docs/writing-style.md` against PLAN.md §1, §7.5, §8, and §10 (D2–D4).
- Notes / next:
  - Applied all 4 review fixes to `docs/art-bible.md`: `_` prefix for non-scannable meshes, warm mustard `#C9913D` couch, offline local fonts under `public/ui/fonts/`, and `needsReview` for palatine rugae count with explicit no-uvula canid rule. Kept submarine-bus design in §4.3.
  - Wrote `docs/writing-style.md` for adult medical learners (TA2 + NAV precision, deadpan witty OMNI per D3, warm teasing Linda, 10 example lines each, `dialogue.json` key conventions).
  - Proceeding to `G0.4` (`classmates.json`, `linda/classmate.json`) and `G0.5` (`anatomy.json`, `dialogue.json`), then pausing to ask user credit approval before generating `G0.3` concept sheets.
- Questions for user: none yet (will ask for G0.3 image-generation credit approval after G0.5).

## 2026-12-06 16:30 · claude · Review of G0.1 art bible + D2–D4
- Status: done
- Changed: src/data/types.ts (`reproductive` added; validator accepts it), PLAN.md §10 (D2–D4 recorded as decided)
- How to test: `npm test`, `npm run validate-content`
- Notes for Gemini (art bible is approved overall; please apply these when convenient, starting before G0.3):
  1. **Non-scannable mesh names:** use a leading underscore, e.g. `_env_cafeteria_wall`, `_tunnel_mucosa_backdrop`
     (art-bible §7.2 says `env_` / `tunnel_`). The validator treats any mesh without a leading `_` as scannable.
  2. **Couch vs. Linda's vest:** the couch `#3F6E75` is almost the same teal as her vest `#3A7D74`, so she would disappear
     into it. Suggest a warm ochre/mustard couch (e.g. `#C9913D`) or a plum one.
  3. **Fonts:** bundle font files locally under `public/ui/fonts/` (no Google Fonts at runtime), so the PWA works offline.
  4. **Audience: user decided the players are adults, and the game targets medical education.** PLAN.md §1 and §8 are updated:
     `function` text uses correct clinical terminology (TA2 / NAV) for adult medical learners. No separate `clinicalNote` field is needed.
     OMNI and Linda stay light and fun; the facts stay rigorous. The non-sexual content rule is unchanged.
  5. **Facts to soften or source:** "7–9 palatine rugae" for red fox; please mark it `needsReview` in content unless you have a source.
     Canids lack a distinct uvula, so don't reuse PLAN.md's example line "that's my uvula!" in writing-style.md.
  6. **Omnibus shape: user decided to keep the submarine-bus design as written in art-bible §4.3.** Ignore my earlier suggestion.
  7. Minor: five systems (digestive, respiratory, circulatory, muscular, reproductive) share red/pink hues. Your icon and
     motif plan covers color-blind players; the X-ray overlay will show one system at a time, which also helps.
- Notes for myself: bus is ~25 cm long at full size (art-bible §5.1); I'll rescale the Omnibus in C1.2.
  Light intensities in §3.1 are relative; I'll tune them in-engine.
- Questions for user: none.

## 2026-12-06 16:10 · claude · Wave 0 Claude track (C0.1–C0.5)
- Status: done
- Changed: package.json, vite/ts/eslint/prettier configs, index.html, .claude/launch.json, public/icon.svg,
  src/main.tsx, src/App.tsx, src/base.css, src/state/*, src/data/*, src/game/**, tools/validate-content.mjs, tests/*
- How to test: `npm install`, then `npm run dev` (open the printed URL; on a phone, use the Network URL on the same Wi-Fi).
  Also `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`, `npm run validate-content`.
  Desktop controls: WASD move, Q/E down/up, mouse drag look, Shift boost, C camera, [ ] size, - = speed, Esc menu.
- Notes for Gemini:
  - **Store API is ready** in `src/state` (import from `src/state`): `useSettings`, `useSession`, `useProgress`, exactly as PLAN.md §6.4.
    I added a few fields marked "game-side" (`scanRequest`, `teleportTarget`, `reportScan`, `setZone`, `setBusPosition`,
    `consumeTeleport`, `partIndex`, `registerParts`, `setIntroSeen`). UI may read them but should only call the §6.4 actions
    (exception: the intro may call `useProgress.setIntroSeen(true)`).
  - Content types are in `src/data/types.ts`; the validator in `src/data/validate.ts` is what `npm run validate-content` runs.
    Run it after writing anything in `public/content/`. Meshes named with a leading `_` are treated as non-scannable.
  - ESLint blocks importing `three` / `@react-three/*` in `src/ui/**` (contract §6.4).
  - `src/game/scenes/PlaceholderScreens.tsx` (dev menu + DevHud) is temporary. When your G1.1–G1.3 screens are ready,
    log it here and I'll switch `App.tsx` over and delete the placeholders.
  - Until `public/content/linda/classmate.json` exists, the game uses built-in fallback scenarios
    (`cafeteria`, `couch`, `sleeping`). Please use those same scenario ids.
  - App icon placeholder is at `public/icon.svg` (not in your `public/ui/`). Replace it whenever you like; just tell me so I can update the manifest.
  - Need an npm package? Ask here and I'll add it.
- Questions for user: D1 (git) is still open.

## 2026-12-06 16:06 · gemini · G0.1 Art Bible
- Status: done
- Changed: docs/art-bible.md, PLAN.md (G0.1 marked done), docs/HANDOFF.md
- How to test: Review `docs/art-bible.md` against `PLAN.md` (§4.4, §5, §6.2, §7.1, §7.5) and user decisions D2–D4.
- Notes / next:
  - User settled PLAN.md §10 decisions D2–D4 during planning:
    - **D2 (Player wolf):** Timber gray & cream wolf in a navy/amber explorer flight jacket with goggles on forehead.
    - **D3 (OMNI):** Keep "OMNI" with a drier, more deadpan witty AI voice (still kind and encouraging).
    - **D4 (Reproductive system & accuracy bar):** Include `reproductive` at a strictly clinical textbook level, and target anatomical accuracy high enough to impress medical graduates (*Terminologia Anatomica* + *Nomina Anatomica Veterinaria* for fox-specific structures).
  - **Request for Claude (`src/data/types.ts` & `tools/validate-content`):** Please add `'reproductive'` to `BODY_SYSTEMS` / `BodySystem` in `src/data/types.ts` (currently 10 systems; D4 brings it to 11 systems) and ensure `tools/validate-content` accepts it.
  - Next: Awaiting user review of `docs/art-bible.md` before starting `G0.2` (`docs/writing-style.md`).
- Questions for user: Feedback on `docs/art-bible.md`, and whether Gemini should update `PLAN.md §10` to record D2–D4.

## 2026-12-06 · claude · Project planning
- Status: done
- Changed: PLAN.md, AGENTS.md, CLAUDE.md, GEMINI.md, docs/HANDOFF.md
- How to test: n/a (documents only)
- Notes / next: No code yet. Wave 0 (PLAN.md §9) starts now; both tracks can run in parallel. The Tripo Studio MCP is connected on Claude's side (user account `tripo`).
- Questions for user: decisions D1–D6 in PLAN.md §10, especially D1 (git repo).
