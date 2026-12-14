# Autopilot Issues & Failure Telemetry Log

This file is the source of truth for **Autopilot routing failures** and **in-lumen viewpoint defects**. AI agents should consult this log whenever debugging or upgrading Autopilot pathing.

---

## 1. Live Runtime Failure Telemetry

Whenever Autopilot enters `phase: 'unreachable'` in `src/game/scenes/useAutopilot.ts` (`plan.kind === 'fail'`, `hops === null`, or `result.failed` / `passage-blocked`), `recordAutopilotFailure` in `src/game/systems/autopilotTelemetry.ts` logs the exact failure state:

- **`localStorage` key:** `wanderpaw.autopilotFailures` (up to 100 deduplicated entries)
- **Console tag:** `[AutopilotFailure]`
- **Browser helper:** `window.__WANDERPAW_AUTOPILOT_FAILURES__` (`list()`, `markdown()`, `clear()`)
- **UI export:** **Settings → Debug → Autopilot Failure Log → Copy Agent Report** (copies a ready-to-paste markdown table with exact classmate, scenario, current zone, `[x, y, z]` Omnibus coordinates, `busScale`, target landmark/zone, destination zone, reason, and active waypoint).

---

## 2. Newly Reported Runtime Failures

| Timestamp | Version | Classmate / Scenario | Current Zone & Coordinates | Scale | Target (Dest Zone) | Reason | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| *(Paste exported rows from Settings → Debug → Copy Agent Report here)* | — | — | — | — | — | — | — |

---

## 3. Baseline Audit & Resolved Issues (`v0.9.19`)

### Resolved in `v0.9.19`
1. **Interior Autopilot exiting tubes/bronchi (`landmarkGoal.ts`):**
   - *Symptom:* `computeZoneLandmarkGoal` cast outside-in rays (`aimAt + dir * (diag + gap)`) inside tubular interiors, parking the Omnibus outside bronchus/airway walls to look inward.
   - *Fix:* Added `getZoneNavGraph` + `sampleNavGraphPoints` (`src/game/systems/navGraph.ts`) and `findInLumenRailGoal` (`src/game/systems/landmarkGoal.ts`) wired into `useAutopilot.ts` and `useTeleport.ts`. Inside every zone with a `navGraph`, viewpoints are sampled strictly along the lumen rail (plus short, wall-free offsets inside the same enclosed lumen) looking outward at verified target surfaces.
2. **Maris `trachea` ↔ `carina` ↔ main bronchi & `tracheal_bronchus` gaps (`tools/build-maris-zones.mjs`):**
   - *Symptom:* `_tracheal_lining` stopped flat at `z = 0`, branches started 1.0+ units away at `z = -1`, `carina` floated at `z = -1.31` in outer void, and `cartilage_rings` sat outside the tracheal lining (`r = 0.94` vs `0.90`).
   - *Fix:* Rebuilt `trachea` using `cutTube` + `cap` ostia-trimming intersections directly at `[0, 0, 0]` (`right_main_bronchus`, `left_main_bronchus`) and `[0, 0, 2]` (`tracheal_bronchus`), embedded `carina` seamlessly in the bifurcation saddle (`[0, 0, -0.62]`), nested `cartilage_rings` (`r = 0.87`) inside `_tracheal_lining` (`r = 0.92`), and capped all ends (`0%` void).
3. **Unenclosed Maris cavities & tube openings (`tools/build-maris-zones.mjs`):**
   - *Symptom:* Open ends and external walls caused high void percentages in `nasal_complex` (`20%`), `pharynx` (`18%`), `lungs` (`63%`), `spermaceti_organ` (`16%`), `brain` (`49%`), `hepatobiliary` (`67%`), `musculoskeletal` (`74%`), `integumentary` (`42%`), `middle_ear_*` (`58%`), `ear_canal_*` (`10%`), `reproductive_tract` (`20%`), and `mammary` (`15%`).
   - *Fix:* Added `cap`, `chamber`, and `cutTube` ostia across all 24 Maris interior GLBs (`0%–4%` void across all zones; every custom-zone static landmark directly scannable from inside the lumen).

### Known / Intentional Non-Bugs
- **Maris `whole_day` → `reproductive_tract` / `mammary`:** Intentionally restricted to the `clinic` exam scenario (`findZonePath` returns `null` when triggered outside `clinic`, e.g., queued directly or via stale bookmark).
- **Heart septum crossings:** Right and left heart sides do not cross the interventricular/interatrial septum; `useAutopilot.ts` intentionally routes out through `heart_to_pulmonary` or `heart_to_aorta` → `bloodstream` → return side.
- **`uvula` (Mouth):** Spawned dynamically at runtime by `src/game/scenes/Uvula.tsx` rather than baked statically into `mouth.glb`; in-lumen `computeZoneLandmarkGoal` safely parks at the nearest oral rail node (`m5..m7`) if static raycast finds no static mesh.
