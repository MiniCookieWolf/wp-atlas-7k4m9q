# Visual QA Pass 2 — Real Esophagus & Stomach + HUD Fixes (`H2` / `G3.8`)

- **Date:** 2026-12-06
- **Build / Target:** `http://localhost:5173` (`C3.2` real `esophagus.glb` & `stomach.glb`, plus Pass 1 HUD fixes)
- **Viewports Tested:** Phone Portrait (`390×844`), Phone Landscape (`844×390`), Tablet (`768×1024`)
- **Console / Page Errors:** **0 console errors, 0 pageerrors**

## Flow & Check Matrix

| Check | Result | Evidence / Notes |
|---|---|---|
| `390×844` top HUD bar & button contrast | **PARTIAL FAIL** | Dark frosted buttons now crisp and readable, **but** top HUD bar wraps onto 2 rows and the `Size` slider card overlaps/occludes `X-Ray`, `Journal`, and `Map` ([`01-hud-fixes-390.png`](pass2/01-hud-fixes-390.png)). |
| `390×844` `Reproductive Tract` listed in Teleport | PASS | `Reproductive Tract (Oocyte Route)` appears cleanly in `Body Map & Teleport`. |
| Teleport to `esophagus.glb` (`390×844`) | PASS | Auto-bumped Speed to `85%`, Size capped at `6.0 mm`, `"Arrived at esophagus."` toast clear bottom-center ([`02-esophagus-real-390.png`](pass2/02-esophagus-real-390.png)). |
| Headlight wall wash-out (`esophagus` & `stomach`) | **BUG (Confirm H3a)** | Proximal mucosal walls blow out to pure white / pale cream near the Omnibus headlight `pointLight` ([`02-esophagus-real-390.png`](pass2/02-esophagus-real-390.png), [`03-stomach-real-390.png`](pass2/03-stomach-real-390.png)). |
| Scanner raycast inside `esophagus` & `stomach` | **FAIL (Scanner Reach Bug)** | Every `SCAN` attempt inside real zones returned `"No catalogued structure in range"` because `Scanner.tsx` uses real-metre `busLength` instead of dividing by `zoneUnit` (`0.02`, 50× too short). |
| Flight `esophagus` → `stomach` across LES | **FAIL** | At `6.0 mm` (zone default ceiling), bus exceeds `maxBusScale: 0.25` and wedges at narrowing; even at `500 µm` descending through the constriction failed to trigger the `stomach` swap. |
| Real `stomach.glb` inspection via Teleport (`390×844`) | PASS | Gastric rugae render cleanly with warm peach/amber-brown depth; misses stack over teleport toast if scanned immediately ([`03-stomach-real-390.png`](pass2/03-stomach-real-390.png)). |
| Phone Landscape (`844×390`) HUD & Modals | PASS | Single-row top bar; `Minimap` (`y=60..158`) clears `▲ Up` (`y=230.4`) with `72.4 px` gap; all modals open/close cleanly ([`04-stomach-landscape-844x390.png`](pass2/04-stomach-landscape-844x390.png)). |
| Tablet (`768×1024`) HUD & Modals | PASS | Clean single-row HUD with zero overlap or clipping ([`05-stomach-tablet-768x1024.png`](pass2/05-stomach-tablet-768x1024.png)). |

## Bugs & Feel Fixes Queued for H3 / G4.3
1. **[HUD `390×844` Overlap]** Top bar wraps row 2 (`X-Ray`, `Journal`, `Map`, `3rd`) at `y=60`, directly behind `.wp-hud-left-rail` (`Size` slider at `y=68`) and `.wp-hud-minimap-wrap`. Push left rail and minimap below row 2 on narrow viewports (`@media (max-width: 560px)`).
2. **[HUD `390×844` Bottom Pill Overlap]** `.wp-xray-legend` overlaps `Boost` at `390×844`, and `.wp-scan-miss-pill` + `.wp-teleport-toast` overlap each other when triggered back-to-back (`03-stomach-real-390.png`).
3. **[Zone Scanner Reach]** Divide `SCAN_RANGE_BUS_LENGTHS` world range by `env.current.unit` inside `Scanner.tsx` so scanning works inside magnified zones (`unitScale: 0.02` / `0.01`).
4. **[Headlight Wash-Out]** Tone down `ZoneScene.tsx` headlight `pointLight` intensity (`6` → `1.6`, bounded `distance={10}`, `decay={1.8}`) and raise ambient/hemisphere soft fill so rugae and longitudinal folds keep rich color right next to the bus.
5. **[Long-Zone Speed & Size Ceiling]** Raise `esophagus` / intestinal default speed (`0.95`) and keep `esophagus` slider ceiling at or friendly for `esophagus_to_stomach` (`maxBusScale: 0.25` or verify LES lumen bounds).
6. **[Escape Key with Open Modals]** Pressing `Escape` while X-Ray / Journal / Map modal is open triggers Pause behind/on top of the modal (queue for `G4.3` UI polish or `keyboardInput` guard).
