# Wanderpaw Omnibus: Master Plan

> **Shared source of truth for every AI agent and human on this project.**
> Agents: Claude (Claude Code) and Gemini. Owner and final decision-maker: the user.
> Read this whole file before starting work. Update it when you finish a task (see §11).

---

## 1. Vision

**Wanderpaw Omnibus** is a web 3D anatomy-exploration game for phones, tablets and desktop.

- **Audience:** adults, with medical education in mind (students and graduates). Anatomy must be accurate enough for medical learners.

You play as a **wolf student** (the player names them) who pilots the **Omnibus**, a magic school bus that can shrink. You fly around and *inside* a classmate to learn anatomy: what each part is called, what it does, and how the body systems connect.

- **Tone:** playful, curious and warm, like a science museum with personality.
- **Look:** stylized 3D in a Pixar-like style: soft shapes, warm light, appealing characters. Anatomy is detailed and correct but readable, never gory.
- **Content rule (hard):** strictly clinical/medical educational and **non-sexual** — no bath, nudity, vore, or fetish framing. Anatomical exploration (mouth, nostrils, ear canals, clinical examination table) and reproductive textbook topics are presented strictly in a calm, respectful academic/medical setting.
- **Original IP:** never use "Magic School Bus", Ms. Frizzle or any other existing franchise's names, characters or art.

---

## 2. Characters

| Character | Role | Personality / notes |
|---|---|---|
| **Player** (wolf, custom name) | Student pilot | Silent or lightly voiced protagonist. Seen in the cockpit in first-person view. |
| **The Omnibus** | The shrinking bus | A vehicle with gauges for size and speed, plus a scanner. |
| **OMNI** (working name) | The bus's AI host | Witty, enthusiastic, makes puns and slightly over-dramatic comments, always accurate. Comments on everything the player scans. |
| **Linda** (anthro fox) | First classmate / level | Cunning but kind: teasing, clever, encouraging. Reacts to what's being explored ("Hey! That tickles, that's my uvula!"). |
| Empty slots | Future classmates | Show "Coming soon" cards. Every classmate is data-driven (see §6). |

---

## 3. Game flow

```
Boot → Main Menu ─┬─ Play → [first time] Intro Scene → Level Select → Scenario Select → Exploration
                  ├─ Settings
                  └─ Credits
```

1. **Main menu:** Play, Settings, Credits. Animated Omnibus in the background.
2. **Settings:** graphics quality (Low/Med/High), master/music/SFX volume, touch sensitivity, invert Y, default camera (1st/3rd person), subtitles on/off, text size, language (English for now), reset progress.
3. **Intro scene (first play only, skippable):** enter the player's name → meet OMNI → first look at the Omnibus → short tutorial on flying, shrinking and scanning.
4. **Level select:** classmate cards. Linda is unlocked; 3–5 locked slots.
5. **Scenario select (Linda):**
   - **Cafeteria:** Linda is eating. Fly into her mouth, watch the chewing (jaw, teeth, tongue), follow food down the esophagus.
   - **Couch:** Linda is sitting and relaxed. Idle breathing, normal heart rate.
   - **Bedroom:** Linda is asleep in bed. Slower breathing and heartbeat; scanning the brain shows sleep facts.
   - **Clinical Exam Table (`clinic`):** Linda lies supine on a clinical university anatomy exam table with unobstructed 360° external access to oral, nasal, and bilateral ear-canal (Eustachian) routes, plus calm resting clinical telemetry.
6. **Exploration:** the main loop (§4).

---

## 4. Exploration gameplay

### 4.1 Flying
- Free 3D flight. **Third-person** (chase camera) and **first-person** (cockpit) views, with a toggle button.
- **Speed slider** and **size slider**. Size runs from "outside" scale (bus parked next to Linda) down to "capillary" scale. Camera near-plane, speed and collision radius all scale with bus size.
- **Touch:** left virtual joystick moves; drag on the right side looks around; up/down buttons change altitude. **Desktop:** WASD + mouse, Q/E for down/up, Shift to boost.
- Soft collisions: the bus bumps off tissue walls and never clips through.

### 4.2 Two kinds of space
- **Exterior:** the full Linda model posed for the scenario, inside her room (cafeteria, couch, bedroom, or clinical exam lab).
- **Interior zones:** separate, hand-built "inside" environments, loaded on demand:
  `mouth → pharynx → esophagus → stomach → small intestine → large intestine`,
  `nasal cavity → trachea → bronchi → lungs/alveoli`,
  `heart (4 chambers) → aorta → major vessels → capillary bed`,
  `brain (lobes, cerebellum, brainstem)`, `skeleton view`, `muscle view`, plus more later.
- **Entrances:** mouth, nostrils and ears (at small sizes).
- **Seamless transitions (user decision, 2026-12-06):** moving between zones must *feel* continuous, with no loading screens and no stops.
  1. **Preload neighbours:** zones reachable from the current one load in the background; zones two or more steps away are unloaded (stay within the §5 memory budget).
  2. **Shared tunnel geometry:** the exit stretch of a zone and the entry stretch of the next are identical. The swap happens inside that shared stretch, so nothing visibly pops.
  3. **Continuous flight:** speed, heading, camera mode and bus size carry over; no snapping to a fixed spawn.
  4. A brief shrink/zoom "whoosh" (under 0.5 s) masks the swap. The exterior → first interior dive (e.g. into the mouth) may use a slightly longer dive effect for the scale change, but never a loading screen.
  5. **Fallback:** if a neighbour isn't loaded in time on a slow device, hold the bus in the shared tunnel with the whoosh until it is ready.
- Interiors are **not** real organ meshes seen from inside. They're level geometry styled to look like the organ. (A real organ mesh looks hollow and broken from inside.)

### 4.3 "Ask the Omnibus" scanner
- Aim with the crosshair (first-person) or tap (touch), then press **Scan**. A raycast finds the mesh, and its `anatomyId` is looked up in the anatomy database.
- A popup card shows: common name, Latin name, body system, function (1–3 sentences) and a fun fact.
- OMNI comments, and sometimes Linda reacts. Lines can depend on the scenario.
- The first scan of a part adds it to the **Field Journal**.

### 4.4 Navigation aids
- **Minimap (2D body map):** corner widget showing Linda's front silhouette, outlines of the current body system, and a blinking dot with a facing arrow for the bus. Tap to expand to full screen; tap a region to teleport there.
- **Teleport menu:** list of zones and landmarks you can jump to directly.
- **System overlay / X-ray:** switch the visible body system (skeletal, muscular, nervous, circulatory, respiratory, digestive, endocrine, lymphatic, urinary, integumentary).

### 4.5 Progress
- **Field Journal:** scanned parts grouped by system, with completion % per system and per classmate.
- Progress is saved in `localStorage`. Every read and write is wrapped in try/catch, and the game still runs if storage is unavailable.
- Optional later: quizzes, collectible "fact badges", guided tours.

### 4.6 Optional AI host mode (later)
- An "Ask OMNI anything" text box backed by an LLM API, grounded in the anatomy JSON. It's off by default and turned on in Settings.
- **The game must work fully offline without it.** All core commentary is written ahead of time in data files.
- API keys never ship in the client. Calls go through a small proxy, or the player brings their own key.

---

## 5. Tech stack and constraints

| Area | Choice |
|---|---|
| Language | TypeScript (strict) |
| Build | Vite |
| 3D | Three.js via **React Three Fiber** + **@react-three/drei** |
| UI | React (DOM overlay on top of the canvas) |
| State | Zustand |
| Physics / collision | Custom sphere-vs-mesh (BVH via `three-mesh-bvh`); Rapier only if needed |
| Post-processing | `@react-three/postprocessing` (bloom, light fog). Turned off on Low quality |
| Assets | glTF/GLB, Draco or meshopt geometry compression, KTX2 textures (`gltf-transform`) |
| Audio | Howler.js or Web Audio |
| Distribution | Static site + **PWA** (installable, works offline) |
| Testing | Vitest (logic), Playwright (smoke test at a mobile viewport) |

**Performance budget (mid-range phone):** 30+ FPS, ≤100k triangles on screen, ≤150 draw calls, textures ≤2048px (1024px on Low), each interior zone ≤8 MB compressed, first load ≤15 MB.

**Platform rules:** touch first; must work in portrait (simplified UI) and landscape (preferred); respect safe areas (notches); no hover-only interactions.

---

## 6. Architecture

### 6.1 Folder layout
```
/                       PLAN.md, CLAUDE.md, GEMINI.md, AGENTS.md, README.md
/docs/                  design notes, art bible, writing style guide
/src/
  main.tsx, App.tsx
  /game/                scenes, flight controller, cameras, zone loader
    /scenes/            MainMenu, Intro, LevelSelect, ScenarioSelect, Exploration
    /systems/           flight.ts, collision.ts, scanner.ts, teleport.ts, zones.ts
  /ui/                  React HUD: joystick, sliders, scan card, minimap, journal, menus
  /state/               zustand stores (settings, progress, session)
  /data/                loaders + TypeScript types for JSON content
  /audio/
/public/
  /content/
    classmates.json             list of classmates (Linda + locked slots)
    /linda/
      classmate.json            scenarios, zones, minimap config
      anatomy.json              part database (see §6.2)
      dialogue.json             OMNI + Linda lines
      minimap.svg               2D body map with region ids
  /models/
    /linda/                     exterior.glb, poses, zones/*.glb
    /omnibus/                   bus.glb, cockpit.glb
/assets-src/            SOURCE files (not shipped): .blend, Tripo raw outputs, concept art
/tools/                 asset pipeline scripts (gltf-transform, validation)
```

### 6.2 Anatomy data contract (`anatomy.json`)
Every scannable mesh in a GLB **must** be named with its `anatomyId`. This is the contract between art and code.

```jsonc
{
  "stomach_fundus": {
    "name": "Fundus of the stomach",
    "latin": "Fundus gastricus",
    "system": "digestive",            // one of the systems in §4.4
    "zone": "stomach",                 // interior zone id, or "exterior"
    "function": "The domed top of the stomach. It holds swallowed air and food before mixing.",
    "funFact": "...",
    "omniLines": ["..."],              // OMNI comments, one picked at random
    "lindaLines": ["..."],             // optional Linda reactions
    "scenarioLines": { "cafeteria": ["..."], "sleeping": ["..."] }, // optional
    "teleport": true,                  // appears in the teleport menu
    "minimapRegion": "abdomen"         // id of a region in minimap.svg
  }
}
```
- IDs use `snake_case`, are in English, and are unique per classmate. Prefer the Z-Anatomy / Terminologia Anatomica term for the name.
- Fox-specific parts (e.g. `carnassial_tooth`) should say so in `funFact`.
- A tool script (`/tools/validate-content`) checks that every mesh name in a GLB has an entry, and every entry with `"zone"` exists in some GLB.

### 6.3 Classmate config (`classmate.json`)
Contains: id, display name, species, personality blurb, card art, the scenarios list (id, title, pose GLB, room GLB, ambient animation, heart and breathing rate), interior zones (id, GLB, entrance points, spawn point), and minimap configuration. Adding a classmate means adding a folder. No code changes.

### 6.4 UI ⇄ game contract (Zustand stores)
The UI (Gemini) and the game (Claude) talk **only** through these stores. UI components never import Three.js; game code never renders DOM UI. Claude implements these in C0.2; until then Gemini can build against a mock with the same shape. To change this contract, propose it in HANDOFF.

```ts
// src/state/settings.ts: useSettings (persisted)
quality: 'low' | 'medium' | 'high'
volume: { master: number; music: number; sfx: number }   // 0..1
touchSensitivity: number; invertY: boolean
defaultCamera: 'third' | 'first'
subtitles: boolean; textScale: number                     // 1 = 100%
set(partial): void; resetProgress(): void

// src/state/session.ts: useSession (not persisted)
screen: 'menu' | 'settings' | 'credits' | 'intro' | 'levelSelect' | 'scenarioSelect' | 'exploration'
playerName: string
classmateId: string | null; scenarioId: string | null
cameraMode: 'third' | 'first'
speed: number          // 0..1 slider value
busScale: number       // 0..1 slider value (1 = full size, 0 = smallest)
input: { move: {x: number; y: number}; look: {x: number; y: number}; altitude: -1 | 0 | 1; boost: boolean }
zoneId: string         // 'exterior' or an interior zone id
busPosition: { region: string | null; mapX: number; mapY: number; heading: number } // for the minimap (0..1 map coords)
activeSystem: string | null   // x-ray overlay
lastScan: { anatomyId: string; omniLine: string; lindaLine?: string } | null
paused: boolean
// actions
goTo(screen): void; setPlayerName(n): void
selectClassmate(id): void; selectScenario(id): void
setCameraMode(m): void; setSpeed(v): void; setBusScale(v): void
setInput(partial): void; requestScan(): void; clearScan(): void
teleport(anatomyIdOrZoneId: string): void; setActiveSystem(s): void; setPaused(p): void

// src/state/progress.ts: useProgress (persisted)
introSeen: boolean
scanned: Record<string /*classmateId*/, string[] /*anatomyIds*/>
markScanned(classmateId, anatomyId): void
completion(classmateId, system?): number   // 0..1
```

---

## 7. Art and asset pipeline

### 7.1 Style bible (summary; full version in `/docs/art-bible.md`)
- Pixar-like: big readable shapes, soft rounded forms, warm key light plus cool rim light, gentle subsurface-like shading.
- Interiors: wet and glossy, a consistent color code per system (digestive = warm pink/peach, respiratory = soft rose/coral, circulatory = deep red/blue vessels, nervous = pale yellow/violet glow, skeletal = ivory). Bloom and soft fog add depth.
- Linda: slim anthro red fox, expressive eyes, big tail, casual school outfit. One consistent character sheet is the reference for every model.

### 7.2 Tools
| Step | Tool |
|---|---|
| Concept art / character sheet | Image AI (Gemini image, Midjourney, Flux, etc.): front/side/back turnaround of Linda and the Omnibus |
| Exterior 3D generation | **Tripo Studio** (MCP connected for Claude) and alternatives like Hunyuan3D, Meshy, Rodin |
| Retopology / cleanup / UVs | Blender |
| Rigging and poses | Tripo auto-rig or AccuRIG, then Blender for sit, sleep and eat poses plus chewing and breathing shape keys |
| Anatomy reference | **BodyParts3D** (DBCLS, **CC BY 4.0**: shippable base meshes for human-curriculum zones) and **Z-Anatomy** (**CC BY-SA 4.0**, reference only), see §7.3 |
| Interior zone modeling | Blender (curves → tubes, sculpted walls, inverted-normal rooms) |
| Optimization | `gltf-transform` (Draco/meshopt, KTX2, simplify), gltfpack |
| Blender automation | Blender MCP (available to Claude) |

### 7.3 Licensing rules
- **Z-Anatomy is CC BY-SA 4.0.** If we ship modified Z-Anatomy meshes, those meshes must also be released under CC BY-SA 4.0 with credit. **Default decision: use Z-Anatomy as visual reference only and model our own geometry**, so assets stay under the project's own license. Any asset derived from Z-Anatomy must be listed in `/docs/asset-licenses.md`.
- **BodyParts3D (DBCLS) is CC BY 4.0** (license page updated 2025-02-27; no share-alike). **User decision 2026-12-06: interior zone meshes for the human-curriculum organs (esophagus, stomach, intestines, hepatobiliary, trachea, lungs, heart, brain) may be built from BodyParts3D meshes**, refitted to Linda in Blender, and shipped under the project's own license with the credit line "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International" in `/docs/asset-licenses.md` and on the Credits screen. Raw downloads live in `/assets-src/reference/bodyparts3d/` (not shipped). Canid zones (mouth, nasal cavity, pharynx) have no shippable open mesh: model our own, using published fox CT/turbinal studies as reference only.
- Every third-party asset, font, sound and library gets an entry in `/docs/asset-licenses.md`.
- Raw AI-generated outputs go in `/assets-src/` and keep their prompt plus the tool and version used, in a sidecar `.md` file.

### 7.4 Pipeline steps
1. Concept sheet → approved by the user → `/assets-src/concept/`
2. Generate the 3D model → clean up in Blender → name meshes with `anatomyId`s → export GLB to `/assets-src/export/`
3. `npm run assets` → compressed GLB in `/public/models/` → `npm run validate-content`
4. Test in-game on a phone-sized viewport and check the performance budget.

### 7.5 Anatomy approach for an anthro fox
Linda is a **hybrid**: the torso and limbs use generalized mammal/human-like organ layout (easy to learn, matches human curriculum), while the **head, mouth, teeth, nose, ears and tail** follow red fox (canid) anatomy. Note the differences in the content (fun facts about carnassials, the vomeronasal organ, tail vertebrae, etc.).

---

## 8. Writing style (OMNI and Linda)
- OMNI: short (≤2 sentences), punny, excited, **factually correct**. No mocking the player.
- Linda: teasing but kind, sometimes embarrassed or ticklish, encourages learning. Never sexual or suggestive.
- Function text: written for adult medical learners. Use correct clinical terminology (TA2; NAV for fox-specific structures), concise and precise, with the plain-English name alongside. Characters' dialogue stays light; the facts stay rigorous.
- Every fact must be checkable. When unsure, mark it `"needsReview": true` in the JSON.

---

## 9. Roadmap: two parallel tracks

- [x] **V17 (codex)** Navigation recovery and validated paths.
- [x] **V18 (codex, geometry)** Cervical and duodenal passages.
- [x] **V19 (codex, hearing)** Ear anatomy, scanning and transit.
- [x] **V20 (codex, cardiac)** Heart reconstruction and physiology.
- [x] **V21 (codex, circulation)** Anatomical vascular atlas.
- [x] **V22 (codex, eating)** Linda's synchronized eating cycle.
- [x] **V23 (codex, Vixen)** Playable classmate, scenario integration and seamless 2D eyes on the head surface.
- [x] **V24 (codex)** Switchable gravity, wave-driven transit, attached epiglottis and laryngotracheal reconstruction.
- [x] **V26 (codex + gemini)** Vixen-specific oral cavity, scannable landmarks, responsive uvula, and per-classmate internal tissue palette.
- [x] **V25 (codex)** Classic hand and eye polish, Tripo paw and fur-covered clinic model. Alternate Studio redesign cancelled.

- [x] **V16 (codex)** Publish the v0.8.0 changelog and handoff on GitHub.
- [x] **V15 (codex)** Consolidate the V1–V14 release status, verification and remaining work for Gemini.
- [x] **V14 (codex)** Backfill the in-game changelog and keep release notes current for every game update.
- [x] **V13 (codex)** Night bar lighting, counter and glass finish, verify and publish the accumulated game update.
- [x] **V12 (codex)** One-handed drinking and a bittersweet expression based on Vixen's night bar concept.

- [x] **V11 (codex)** Animate Vixen lifting a beer glass, smiling and blushing. Preserve the cocktail for reuse.

- [x] **V10 (codex)** Test the reference cafeteria palette, practical lamps, ceiling and wall details in the playable scene.

- [x] **V6 (codex)** Repair Vixen's eye and back geometry and review the cafeteria reference.
- [x] **V7 (codex)** Match Vixen's expression sheet and replace noodles with an adult bar drink.
- [x] **V8 (codex)** Coordinate peristalsis and collision across tissue seams.
- [x] **V9 (codex)** Replace the bloodstream flight view with an interactive 2D vascular map.

- [x] **V3 (codex)** Improve autopilot approach visibility and final scanner aiming.
- [x] **V4 (codex)** Make flight progress readable on phones and focus interior lighting on scanned anatomy.
- [x] **V5 (codex)** Search the Atlas, filter discoveries and reference digestive anatomy corrections.

- [x] **V2 (codex)** Clean up Vixen's model and poses in Blender and verify the roster preview.

- [x] **V1 (codex)** Verify Tripo, review navigation and presentation, prepare Vixen's four-pose mobile model and preview.

Claude and Gemini work **at the same time** on separate tracks, in **waves**. Within a wave, each agent only touches the files it owns (§11.1), so they never collide. A **sync point** ends each wave: both agents log their work in `docs/HANDOFF.md`, review the other's work, and only then start the next wave. An agent that finishes early takes the next task in its own track, never the other agent's.

Status: `[ ]` todo · `[~]` in progress · `[x]` done · `[!]` blocked. IDs (C = Claude, G = Gemini, U = user) are used in HANDOFF entries.

### Wave 0: Foundation (no dependencies, start now)
| Claude track | Gemini track |
|---|---|
| [x] **C0.1** Scaffold: Vite + React + TS (strict) + R3F + drei + Zustand + ESLint/Prettier + Vitest; folder layout from §6.1 | [x] **G0.1** Write `docs/art-bible.md` (expand §7.1: palette per body system, lighting, character proportions, UI look) |
| [x] **C0.2** Write the state stores in `src/state/` and the content types in `src/data/types.ts`, **exactly following the contract in §6.4**. Do this first so Gemini can build UI against it | [x] **G0.2** Write `docs/writing-style.md` (expand §8: OMNI voice, Linda voice, 10 example lines each) |
| [x] **C0.3** Content loaders + `npm run validate-content` (checks JSON against types and GLB mesh names) | [x] **G0.3** Concept sheets: Linda turnaround (front/side/back + 3 expressions), the Omnibus (exterior + cockpit), player wolf. Save to `assets-src/concept/` with prompts. **User must approve before C1.5** |
| [x] **C0.4** PWA + mobile viewport + safe areas, deploy-ready `npm run build` | [x] **G0.4** `public/content/classmates.json` + `public/content/linda/classmate.json` (scenarios, zones, entrances) following §6.3 |
| [x] **C0.5** Placeholder exploration scene: Omnibus box, Linda capsule, one room | [x] **G0.5** Anatomy batch 1: `anatomy.json` + `dialogue.json` for **mouth, teeth, tongue, palate, pharynx, epiglottis, esophagus** (~25 parts) |

**Sync S0:** Claude logs the final store API; Gemini reviews it. Claude fact-checks batch 1. The user approves the concept sheets.

### Wave 1: Shell and flight
| Claude track | Gemini track |
|---|---|
| [x] **C1.1** Screen state machine + scene switching (menu → intro → level → scenario → exploration) in `src/game/scenes/` | [x] **G1.1** Main menu, Settings, Credits screens (`src/ui/menus/`), using `useSettings` / `useSession` |
| [x] **C1.2** Flight controller (velocity, damping, boost), speed and size scaling | [x] **G1.2** Level select (from `classmates.json`, locked slots) + Scenario select cards |
| [x] **C1.3** Third-person chase camera + first-person cockpit camera + toggle logic | [x] **G1.3** HUD controls in `src/ui/hud/`: virtual joystick, look-drag zone, altitude buttons, speed slider, size slider, camera toggle, scan button. They **only call store actions**; no Three.js imports |
| [x] **C1.4** Collision (`three-mesh-bvh`, sphere vs mesh, scaled radius) | [x] **G1.4** Shared UI kit: buttons, panels, cards, fonts, theme tokens (light/dark not needed; one game theme) |
| [x] **C1.5** Linda exterior via **Tripo** from the approved concept → Blender cleanup → rig → sit/sleep/eat poses (user OK on credits first) | [x] **G1.5** Anatomy batch 2: stomach, small/large intestine, liver, gallbladder, pancreas |

**Sync S1:** Claude wires the HUD into the flight controller and tests on a phone viewport. Gemini reviews the flight feel and camera code.

### Wave 2: Scanner, content and navigation
| Claude track | Gemini track |
|---|---|
| [x] **C2.1** Scanner: raycast from crosshair/tap → `anatomyId` → `session.scan()` | [x] **G2.1** Scan card UI (name, Latin, system badge, function, fun fact, OMNI line, Linda reaction) |
| [x] **C2.2** Dialogue engine: random pick, scenario overrides, no immediate repeats | [x] **G2.2** Field Journal UI (by system, % complete, revisit fact cards) |
| [x] **C2.3** Progress persistence (`localStorage` with try/catch) | [x] **G2.3** `minimap.svg` (Linda front silhouette, region ids matching `minimapRegion`) + minimap component, reading `session.busPosition` |
| [x] **C2.4** Player position → minimap region mapping; teleport logic | [x] **G2.4** Teleport menu UI + full-screen minimap with tap-to-teleport |
| [x] **C2.5** (claude, linda-tripo session) Omnibus 3D model via Tripo + cockpit interior; chewing + breathing animations on Linda | [x] **G2.5** Anatomy batch 3: respiratory (nose, trachea, bronchi, lungs, diaphragm) |

**Sync S2:** play the first full loop: menu → Linda → cafeteria → fly → scan the mouth. Both agents log bugs in HANDOFF.

### Wave 3: Interior zones
| Claude track | Gemini track |
|---|---|
| [ ] **C3.0** Linda exterior polish (Blender, no credits): open mouth/nostril geometry for the C3.1 entrances; modeled eyes (texture-only now) + matching lids; hand/finger cleanup for grips; texture pass (remove Tripo baked shading, repaint face/hands at higher res, tiling fur detail map for close-up shrunk views); LOD for low quality. Any Tripo retexture/PBR needs user OK on credits. (Close-up stripes were shadow acne, fixed 2026-12-06; mesh smoothing not needed) | [x] **G3.5** Texture references for C3.0: seamless tileable fur detail texture (albedo + height/normal, 1024², no baked lighting) and clean hi-res face/hand paint references matching the approved Linda sheets. Save to `assets-src/textures/linda/` with prompt sidecars. User OK on image credits first |
| [x] **C3.1** (claude) Zone loader + entrance triggers (mouth first), meeting the §4.2 seamless-transition rules: neighbour preloading/unloading, swap inside shared tunnel geometry, flight state carried over, <0.5 s whoosh, slow-device fallback | [x] **G3.1** Intro scene UI: name entry, meet OMNI, tutorial overlays (script from writing-style) |
| [x] **C3.2** (claude; esophagus + stomach 2026-12-06; mouth, pharynx, small/large intestine, hepatobiliary 2026-12-07) Interior zones: mouth → pharynx → esophagus → stomach (Blender, meshes named with `anatomyId`; esophagus/stomach start from the BodyParts3D organs already fitted to Linda in `assets-src/zones/linda_anatomy_fit.blend`, §7.3; matching shared tunnel stretches at every zone boundary, §4.2) | [x] **G3.2** Anatomy batch 4: circulatory (heart chambers, valves, aorta, vessels, blood cells) |
| [~] **C3.3** (claude) Respiratory zones: nasal cavity → trachea → bronchi → alveoli (trachea/bronchial tree from `linda_anatomy_fit.blend`; nasal cavity modeled from fox turbinal references) | [x] **G3.3** Anatomy batch 5: nervous (brain lobes, cerebellum, brainstem, spinal cord) + sleep facts for the bedroom scenario |
| [x] **C3.4** (gemini, via H4) X-ray / system overlay rendering | [x] **G3.4** System overlay toggle UI + system color legend; accessibility settings (text size, subtitles, color-blind-safe palette) |
| | [x] **G3.6** **Do first (unblocks C3.2/C3.3).** Interior zone reference sheets (image gen + written spec): for each zone in classmate.json (mouth, pharynx, esophagus, stomach, nasal_cavity, trachea, lungs), a fly-through mood view in the art-bible palette, plus a top-down/cutaway layout sketch. Each gets a sidecar `.md` listing every anatomyId in that zone with position ("left wall, 2/3 depth"), relative size and shape notes, and the spawn and entrance/exit spots. For every zone boundary, also describe the **shared tunnel stretch** (shape, length, lighting) that both zones must have identically for seamless transitions (§4.2). No text baked into images. `assets-src/concept/zones/`. User OK on image credits first |
| | [x] **G3.7** UI art: Linda's level-select card image, PWA icons + splash (replace `public/icon.svg`), system badge icons as SVG (one per BODY_SYSTEMS entry), loading-screen illustration. User OK on image credits first |
| [x] **C3.5** (claude 2026-12-07; Kenney CC0 Furniture + Food kits, `assets-src/rooms/scripts/build_rooms.py`, `npm run assets:rooms`) Exterior rooms (cafeteria, couch lounge, bedroom) from **free CC0 asset packs only** (user decision 2026-12-06: e.g. Poly Haven, Kenney, Quaternius; no Tripo credits). Restyle to art-bible §5.3 colours, assemble in Blender, ≤25k tris per room, keep seat/bed heights fitted to Linda's poses, colliders for small-scale flight, per-room lighting from art-bible §2. Export to `public/models/rooms/<scenario>.glb` (paths already in classmate.json) and replace the placeholder `Room` | [x] **G3.9** Room concept sheets (one per scenario: layout + mood, matching art-bible §5.3; ask the user per task for image credits). Create `docs/asset-licenses.md` and log every pack/model Claude uses (source URL, author, licence = CC0) |
| | [~] **G3.8** (gemini, pass 1) Visual QA at every sync from now on: use your browser agent at phone (390×844, 844×390) and tablet (768×1024) viewports. Tap every control, run each scenario, and compare screenshots against art-bible. Log a bug list in HANDOFF with screenshots in `docs/qa/` |

**Sync S3:** full digestive and respiratory tour works on a phone. Gemini fact-checks the zone labels; Claude fact-checks batches 4–5.

*Gemini Wave 3 order (plays to strengths: image generation, high-volume structured writing, UI, visual review):* G3.6 → G3.2 → G3.3 → G3.1 → G3.4 → G3.5 → G3.7 → G3.8 at S3. Content batches: run a self-check pass before handoff (each claim TA2-consistent, human vs canid clearly marked per art-bible §1.3), since Claude's reviews keep finding the same kinds of slips.

### Handover: Gemini is main worker (user decision 2026-12-06)
Claude is paused. Gemini takes the tasks below, in this order, and for them may edit the Claude-owned files listed in each task (temporary §11.1 exception). Rules stay the same: claim with `[~]`, keep §6 contracts (ask the user before changing one), keep `npm run typecheck`, `lint`, `test`, `build` and `node tools/validate-content.mjs` green, and log every change in HANDOFF. Credits (image/Tripo) still need the user's OK per task. Read `assets-src/zones/linda_anatomy_fit.md` and the newest Claude HANDOFF entries first.

| Task | Files Gemini may edit |
|---|---|
| [x] **H1** (gemini) Reproductive content batch: `anatomy.json` entries (system `reproductive`, clinical level, D4) for the meshes already modeled: `uterus`, `cervix_uteri`, `vagina`, `uterine_tube_left`, `uterine_tube_right`, `ovary_left`, `ovary_right` (per-side ids, like the existing left/right parts). Function, fun fact, ≥2 OMNI lines, human vs canid notes (art-bible §1.3). No zone is reachable yet; ask the user whether/where one should be | `public/content/**` |
| [x] **H2** (gemini) G3.8 pass 2: browser QA of the real esophagus → stomach zones (teleport Esophagus, Speed max, fly down through the lower sphincter: whoosh, arrival at the cardia). Check the HUD fixes at 390×844 / 844×390 / 768×1024. Log bugs + screenshots in `docs/qa/` | (QA only) |
| [x] **H3** (gemini) Zone feel fixes found in H2 and these known ones: (a) walls look washed-out white near the bus (headlight `pointLight` in `ZoneScene.tsx` too strong/close; tone it down or add a soft per-system emissive); (b) at the default size the esophagus takes ~1–2 min to fly; raise the default speed or the per-zone size floor in long zones; (c) shared-tunnel sleeves should not be scannable (they are `_`-prefixed, just verify) | `src/game/scenes/ZoneScene.tsx`, `src/game/scenes/Exploration.tsx` (lights/fog only), `src/ui/hud/**` |
| [x] **H4** (gemini) = **C3.4** X-ray / system overlay rendering, hooked to the G3.4 toggle. Inside zones: tint/outline each mesh by its anatomyId's `system` colour (art-bible §2.1), dim the other systems. Exterior: make Linda semi-transparent (organ overlay GLB from `linda_anatomy_fit.blend` comes later from Claude). Add a unit test for the anatomyId → system colour lookup | `src/game/scenes/**`, `src/game/systems/**` (new file), `tests/**` |
| [x] **H5** (gemini) = **C4.2** Audio engine (`src/audio/**`, Web Audio, no new npm packages): procedural heartbeat + breathing ambience whose rate/volume depend on the scenario (asleep slow, exercise fast) and the zone (louder near heart/lungs); scan blip, whoosh sound on zone transitions (hook: `whoosh` ref in `useZoneTransitions.ts`); master volume from settings. Combine with **G4.2** (free-license music/SFX, logged in `asset-licenses.md`) | `src/audio/**`, `src/game/scenes/useZoneTransitions.ts` (sound hook only), `src/game/scenes/Scanner.tsx` (sound hook only) |
| [x] **H6** (gemini) = **C4.4** Playwright smoke test at a phone viewport (menu → Linda → fly → scan the mouth → teleport Esophagus) + PWA offline check. You may add `@playwright/test` as a devDependency and an `npm run e2e` script | `package.json`, lockfile, `tests/e2e/**`, `playwright.config.ts` |
| [x] **H7** (gemini) Then your own track: G4.1 (batch 6), G4.3 (UI polish), G4.4 (full content review) | your files |
| [x] **H8** (claude, done as part of C3.2 on 2026-12-07) Optional, only if you can run Blender from the command line: mouth and pharynx zones (C3.2 remainder), following `assets-src/zones/scripts/build_zones.py` (run `blender -b assets-src/zones/linda_anatomy_fit.blend --python <script>`, then `npm run assets:zones`, copy spawn/entrances from `zones_config.json` into `classmate.json`). Canid head: model from fox references, not BodyParts3D (§7.3). Otherwise leave for Claude | `assets-src/zones/**`, `public/models/linda/zones/**`, `src/game/scenes/useTeleport.ts` (`BUILT_ZONES`) |
| [x] **H9** (gemini content; claude geometry `reproductive_tract.glb` 2026-12-07) Reproductive zone `reproductive_tract` (user decision 2026-06-12 -> 2026-12-06), clinical tone (D4). **Teleport-only** (Teleport menu / minimap, no exterior entrance) and framed as the oocyte's route: spawn beside the right ovary at the fimbriae → infundibulum → ampulla (fertilisation site) → isthmus → uterine cavity → ends at the internal os/cervical canal (no exit beyond the cervix; leave via Teleport). Gemini: add the zone to `classmate.json` (system `reproductive`, `model` `models/linda/zones/reproductive_tract.glb`, `unitScale` 0.01, placeholder spawn/entrances are fine), its minimap/teleport entry, HUD size range, and zone-label/OMNI tour content using the H1 ids. Until the GLB exists the game builds a placeholder tube from the zone's entrances to its spawn, so it is flyable now. Geometry: Claude builds it from the `reproductive_female` meshes in `linda_anatomy_fit.blend` when resumed (or Gemini via H8-style headless Blender), then updates spawn/entrances from `zones_config.json` and adds it to `BUILT_ZONES` | `public/content/**`, `src/ui/**` |

### Wave 4: Remaining zones and polish
| Claude track | Gemini track |
|---|---|
| [ ] **C4.1** Heart + vessel zones, brain zone, skeleton/muscle views | [x] **G4.1** (gemini, via H7) Anatomy batch 6: skeletal + muscular + fox-specific extras (tail, carnassials, whiskers) |
| [x] **C4.2** (gemini, via H5) Audio engine; heartbeat/breathing ambience changing per scenario | [x] **G4.2** (gemini, via H5) Source music/SFX (free licenses), log in `docs/asset-licenses.md`; Credits screen content |
| [x] **C4.3** (gemini) Quality tiers, post-processing, performance pass (budget §5) | [x] **G4.3** (gemini, via H7) UI polish: transitions, micro-animations, loading screens, empty states |
| [x] **C4.4** (gemini, via H6) Playwright smoke test at a phone viewport; PWA offline check | [x] **G4.4** (gemini, via H7) Full content review pass: every part has function, fun fact, ≥2 OMNI lines; flag `needsReview` |

**Sync S4:** release candidate. The user plays it on a phone and tablet.

### Wave 5: Later
| Claude track | Gemini track |
|---|---|
| [x] **C5.1** (gemini) Optional LLM "Ask OMNI anything" (§4.6) with a proxy | [x] **G5.1** (gemini) Quiz / badge / guided-tour UI and content |
| [x] **C5.2** (gemini) Tooling for adding classmates fast | [~] **G5.2** (gemini; written spec done in `docs/classmate-design-next.md`, concept art awaits user species choice + credit OK) Next classmate design (concept, personality, scenarios) |
| [x] **C5.3** (claude) Voice acting: every Comms line voiced locally with Chatterbox Turbo (distinct OMNI / Linda / Vixen timbres, expression-aware delivery), classmate voice slightly muffled inside interior zones; Animalese stays as the fallback. Ships with the next update (user 2026-12-13) | |
| [x] **C5.4** (claude) Gallery in the main menu: 3D model viewer (orbit/pan/zoom, auto-spin, animation clips with scrubber, idle morphs, wireframe, X-ray, lighting presets), reference-art browser with zoom lightbox and prompts, and an ornate per-character Voice-Over archive for every voiced line (user 2026-12-13) | |
| [x] **C5.5** (claude) v0.9.1: voice the new lines, Gallery phone-landscape layout, default A-pose in the Gallery (user 2026-12-13) | |
| [x] **C5.6** (claude) Vixen dialogue pass: aware clinic and unaware bar/alley/nap reactions for every zone, 90 clinic part answers and 67 part sensations, voiced with character-driven delivery tags (user 2026-12-13) | |
| [x] **C5.7** (claude) Vixen idle bar rambles (`ramble@bar` lines, `useIdleChatter` HUD hook) and a separate Voice Volume setting (user 2026-12-13) | |
| [x] **C5.8** (claude) Gallery Eyes control: Open / Blinking / Closed for Linda (`_linda_eyelids` mesh) and Vixen (`blink` morph); fixes Linda's eyes stuck closed in Gallery (user 2026-12-13) | |
| [x] **C5.9** (claude) Fix invisible collision wall in front of Vixen: quantized skinned meshes are now baked posed in `collision.ts` (user 2026-12-13) | |
| [x] **C5.10** (claude) Linda clinical exam model: Tripo HD v3.5 four-view build (4K textures) from the user's sheet, bound to her skeleton (`tools/build-linda-clinic.mjs`), used only in the clinic scenario and in Gallery (user 2026-12-13) | |
| [x] **C5.11** (claude) Settings "Check for Update" button: asks the service worker for a new build, installs it and reloads (`src/pwa/update.ts`) (user 2026-12-13) | |
| [x] **C5.12** (claude) Maris (sperm whale) classmate plan: `docs/classmate-maris-plan.md`, references in `assets-src/concept/maris/`. Open decisions D-M1 to D-M6 for the user (user 2026-12-13) | |
| [x] **C5.13** (claude) Linda clinic model blinks: `_linda_eyelids` built over the painted eyes in `tools/build-linda-clinic.mjs` (user 2026-12-13) | |
| [x] **C5.14** (claude) Maris base model: Tripo HD v3.5 multiview (4K) from her turnaround; master `assets-src/models/maris/tripo-maris-4k.glb` (git-ignored), record `tripo-maris.md`. Rigging is next (plan M4) (user 2026-12-13) | |
| [x] **C5.15** (claude) Maris Gallery preview: static 50 m model `public/models/maris/preview.glb` (`tools/prepare-maris-preview.mjs`), References → Maris; shipped in v0.9.5 (user 2026-12-13) | |
| [x] **C5.16** (claude) Maris wet/dry skin layer (`src/game/systems/wetness.ts` drying curve, `src/game/scenes/wetSkin.ts` shader) + Gallery Skin slider (user 2026-12-13) | |
| [x] **C5.17** (claude) Maris preview voices in Gallery → Voices: 42 lines in `public/content/maris/dialogue.json` (per §12 of `docs/classmate-maris-plan.md`), voiced with `refs/maris.wav`; portrait + cutout art; `VoiceId` gains `maris` | `public/content/maris/dialogue.json`, `public/voice/maris/**`, `tools/voice/extract-lines.mjs`, `src/ui/gallery/catalog.ts`, `src/audio/animalese.ts` |
| [x] **C5.18** (claude) Eye fixes + Maris art: Linda clinic eyelids rebuilt as smooth lids (`tools/linda-eyelids.mjs`), Vixen clinic lid-ridge white bleed repainted (`tools/fix-vixen-clinic-eyes.mjs`), Maris closed eyelids + Gallery blinking (`tools/build-maris-eyelids.mjs`), Maris refs/portraits in Gallery → References | `tools/{linda-eyelids,build-linda-clinic,fix-vixen-clinic-eyes,build-maris-eyelids}.mjs`, `public/models/{linda,vixen}/clinic.glb`, `public/models/maris/preview.glb`, `public/gallery/refs.json`, `public/gallery/refs/{maris,portraits}/**`, `src/game/scenes/GalleryViewer.tsx` |
| [x] **M14** (codex) Inspect Maris clinic rig and repair external oral geometry | |
| [x] **M13** (codex) Maris rig, articulated mouth, cetacean anatomy, clinical access and flight validation per docs/codex-maris-anatomy-handoff.md | |
| [x] **C5.19** (claude) Maris clinic body: Tripo 4K multiview from the base-body sheet, fitted to Codex's M13 rig with Blender bone-heat skin weights, flush tilted eyelids, Gallery entry | `assets-src/models/maris/tripo-clinic.md`, `tools/{prepare-maris-preview,build-maris-eyelids,build-maris-rig}.mjs`, `tools/maris-heat-weights.py`, `public/models/maris/clinic.glb`, `src/ui/gallery/catalog.ts` |
| [x] **L2** (codex) Optional clinic anatomy teaching overlays and mammary duct exploration, warmer renal palette and release | |
| [x] **L1** (codex) Linda anatomy overhaul + urinary tract route (bloodstream → renal vessels → glomerulus → nephron → calyces → ureter → bladder with flowing urine → urethra → exterior, plus exterior entrance). Brief: `docs/codex-linda-anatomy-overhaul.md` (user 2026-12-13). User decisions: exterior urinary + reproductive entrances clinic scenarios only; human kidney with fox trivia; teleport into these zones debug-only | `assets-src/zones/**`, `public/models/linda/zones/**`, `public/content/linda/**`, `src/game/systems/busScale.ts`, `src/game/systems/zones.ts` |

### User tasks
- [ ] **U1** Decide D1–D5 (§10)
- [x] **U2** Approve concept sheets (end of Wave 0): approved 2026-12-06
- [~] **U3** Approve Tripo / image generation credit spending: concept sheets approved; C1.5 Linda approved at ~30 credits (multiview + 2K PBR texture, no Tripo rig); C2.5 Omnibus approved up to ~30 credits (2026-12-06); Gemini image tasks G3.5–G3.7 approved in principle, but ask the user with a cost estimate before each task
- [ ] **U4** Playtest on phone and tablet at every sync point

---

## 10. Open decisions (the user decides; agents don't guess)
| # | Question | Status |
|---|---|---|
| D1 | Start a git repo for this project? | Open (recommended: yes) |
| D2 | Player wolf's default look (outfit, colors) | Decided: timber-gray and cream wolf, navy/amber flight jacket, goggles on forehead (details in docs/art-bible.md §4.2) |
| D3 | OMNI's final name and voice | Decided: keep the name "OMNI"; drier, deadpan wit, still kind and encouraging (overrides the "enthusiastic" note in §2 and §8) |
| D4 | Include the reproductive system at textbook level, or leave it out? | Decided: include `reproductive` at a strictly clinical textbook level; accuracy bar high enough for medical graduates (TA2 + NAV terms) **2026-12-06 (user): add a reachable reproductive zone**; route and access per §9 H9 |
| D5 | Hosting target (GitHub Pages, Netlify, itch.io…) | Decided: GitHub Pages auto-deploy (`minicookiewolf.github.io/wp-atlas-7k4m9q/`) |
| D6 | Who builds what | Decided: parallel tracks in §9, file ownership in §11.1 (the user can change it). **2026-12-06 (user):** Claude paused, Gemini is main worker; see §9 "Handover" for tasks and the temporary file-ownership exceptions. **2026-12-07 (user):** Gemini is Project Leader; assigns Claude's 3D/Blender queue in `docs/HANDOFF.md` while continuing non-Blender engineering |
| D7 | HUD X-Ray Overlay visibility | Deferred/hidden from HUD (2026-12-07 user): X-Ray button/overlay removed from active HUD until a dedicated volumetric shader pass makes it useful |

---

## 11. Collaboration protocol (Claude ⇄ Gemini)

### 11.1 Who owns which files
Each agent only **edits** files it owns. Both may **read** everything. To change a file the other agent owns, add a request to `docs/HANDOFF.md`.

| Owner | Files and folders | Areas |
|---|---|---|
| **Claude** | `src/game/**`, `src/state/**`, `src/data/**`, `src/audio/**`, `src/main.tsx`, `src/App.tsx`, `tools/**`, `public/models/**`, `assets-src/models/**`, `assets-src/zones/**`, `package.json`, lockfile, `vite.config.ts`, `tsconfig*.json`, test config, `tests/**` | Architecture, 3D systems, state, loaders, Tripo/Blender models, build, performance |
| **Gemini** | `src/ui/**`, `src/styles/**`, `public/content/**`, `public/ui/**` (icons, fonts, UI images), `assets-src/concept/**`, `docs/art-bible.md`, `docs/writing-style.md`, `docs/asset-licenses.md` | Screens, HUD, UI kit, anatomy content and dialogue, concept art, style docs |
| **Shared** | `PLAN.md` (each agent edits only its own task lines; other sections need the user's OK), `docs/HANDOFF.md` (append only) | |

- **Need a new npm package?** Gemini asks in HANDOFF; Claude adds it, so `package.json` never has conflicting edits.
- **Reviews:** at each sync point, Claude fact-checks Gemini's anatomy content, and Gemini reviews Claude's code for readability and UI integration.

### 11.2 Rules
1. **Read `PLAN.md` and the latest entries in `/docs/HANDOFF.md` before starting.**
2. **Claim before working:** change your task to `[~]` in §9 *before* editing code, so two agents never edit the same files at once.
3. **Stay in your files (§11.1) and your track (§9).** Don't start the next wave before its sync point. If you need a change in the other agent's files, write a request in `HANDOFF.md`.
4. **Follow the contracts** in §6 (folder layout, `anatomyId` naming, JSON schemas). To change a contract, propose it in `HANDOFF.md` and wait for the user's OK.
5. **When you finish a task:** mark it `[x]`, add a `HANDOFF.md` entry (what changed, files touched, how to test, anything left), and run the tests/validation.
6. **Don't silently rewrite the other agent's work.** Suggest changes in `HANDOFF.md` or make small fixes and log them.
7. **Decisions in §10 belong to the user.** Don't settle them yourself; ask.
8. **No secrets in the repo.** API keys go in `.env.local` (gitignored).
9. **Spend credits carefully:** Tripo and image generation cost credits. Get the user's OK before batch generation, and log each generation in `/assets-src/` with its prompt.

### 11.3 `HANDOFF.md` entry format
```
## YYYY-MM-DD HH:MM · <agent> · <task name>
- Status: done | partial | blocked
- Changed: <files/folders>
- How to test: <commands / steps>
- Notes / next: <anything the other agent needs to know>
- Questions for user: <if any>
```

---

## 12. Glossary
- **Omnibus:** the player's shrinking bus. **OMNI:** its AI host.
- **Zone:** a separately loaded interior environment (e.g. `stomach`).
- **anatomyId:** the snake_case id that links a mesh name to its `anatomy.json` entry.
- **Scenario:** Linda's situation (cafeteria / couch / sleeping), which changes her pose, animations and dialogue.
- **Exterior:** the normal-scale view of the whole classmate in a room.
