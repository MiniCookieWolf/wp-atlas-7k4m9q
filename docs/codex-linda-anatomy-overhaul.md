# Codex brief: Linda anatomy overhaul + urinary tract level

- **Written by:** claude, 2026-12-13, at the user's request. **Owner:** codex. PLAN task **L1** (§9).
- **User's request (verbatim):** "Overhaul Linda's anatomy. Fix what's broken, clipping issues, anatomical inaccuracies (make it more accurate). Overhaul urinary track level, so the player can go from blood vessels to glomerulus, renal, ureter, bladder (with urine flowing) and urethra then out of body (add entrance too). Make sure it's all anatomically accurate."
- **Read first:** `AGENTS.md`, `PLAN.md` §6.4 (UI never imports three), §7.3–7.5 (anatomy approach), §8 (writing style), `docs/art-bible.md` §1.3 (hybrid boundary), `assets-src/zones/linda_anatomy_fit.md` (how organs were fitted).

## 0. Ground rules (do not break)

1. **Content rule (AGENTS.md #6):** clinical medical-education framing, non-sexual. The urinary route is taught as physiology (filtration, reabsorption, micturition reflex). No toilet humour, no bodily-function jokes, no exterior genital modelling: the exterior entrance is a **portal ring only** (§3.6).
2. **Hybrid anatomy (PLAN §7.5, art-bible §1.3):** Linda's **torso organs follow the generalized human (TA2) layout**, and the head, mouth, teeth, nose, ears and tail follow the red fox (NAV). Keep that. Where a fox differs (kidney lobation, calyces, kidney position, urethra length), say so in `funFact` / OMNI lines, do not silently mix. If you think a region should switch to fox anatomy, **ask the user** (it is a §10-level decision).
3. **Every fact checkable** (PLAN §8). Cite in your HANDOFF which textbook/atlas each number comes from. Anything uncertain gets `"needsReview": true`.
4. **Scan contract:** every scannable mesh is named with its `anatomyId` (duplicates may end `_1`, `_2`; `resolveAnatomyId` strips them). Helper meshes start with `_`. `npm run validate-content` must stay at 0 errors.
5. **Don't touch** other agents' in-flight work: Maris (`*maris*`, `wetSkin.ts`, `wetness.ts`), Vixen, `assets-src/voice/refs/maris.wav`. Claim **L1** in PLAN §9 before editing.
6. Linda's exterior entrances are bone-anchored (`bone` + `boneOffset`) and must work in **every scenario pose**, including the new Tripo clinic model (`public/models/linda/clinic.glb`, supine `pose_clinic`).

## 1. How the zones are built today

| Piece | Where |
| --- | --- |
| Organ source (BodyParts3D, warped to Linda) | `assets-src/zones/linda_anatomy_fit.blend` (+ `.md`) |
| Per-zone Blender builders | `assets-src/zones/scripts/build_<zone>.py` (helpers `bp3d_extract.py`, `zone_lib`) → `assets-src/export/zone_<id>_raw.glb` |
| Compress to the game | `npm run assets:zones` (`tools/build-zones.mjs`) → `public/models/linda/zones/<id>.glb` |
| Continuous passages / portals | `tools/build-passages.mjs` (V18 pattern: real openings, no capped tubes) |
| Zone config (spawn, entrances, `unitScale`) | `assets-src/zones/zones_config.json` → copy into `public/content/linda/classmate.json` |
| Anatomy text | `public/content/linda/anatomy.json`; dialogue `public/content/linda/dialogue.json` |
| Runtime | `src/game/systems/zones.ts`, `src/game/scenes/ZoneScene.tsx`, bus size `src/game/systems/busScale.ts` |

Each interior zone is its own level authored magnified (`unitScale` = real metres per zone unit).

## 2. Phase A: audit and fix what's broken (all zones)

### 2.1 Build an automated audit first (`tools/audit-linda-zones.mjs`, + a vitest)
Report per zone, and make the test fail on regressions:
- **Interpenetration:** triangle–triangle intersections between different scannable meshes (use `three-mesh-bvh` `intersectsGeometry`). Allow touching contact; flag penetration deeper than 0.5 mm real.
- **Organs outside their container:** sample vertices, ray-parity against the zone enclosure / lumen wall (same method as `scripts/parity.py`).
- **Flight clearance:** along the route between spawn → every entrance, sweep a sphere of `busRadius(maxBusScale)` and report blocking walls (the autopilot already has multi-ray avoidance; reuse its idea).
- **Dead ends:** an entrance whose position is inside a capped mesh or whose portal ring is not on an open lumen.
- **Mesh ↔ content:** scannable mesh with no `anatomy.json` entry and vice versa.

### 2.2 Already found (fix these)
- **Missing meshes** (validate-content warnings): `uvula` is not in `zones/mouth.glb` (the physics uvula is a runtime prop; give the zone a scannable `uvula` mesh or point the entry at the prop), `pinna_auricle` has no exterior mesh (exterior uses a scanner ear branch; make validate-content aware of it or add a named helper).
- **Urinary zone is a cutaway diorama, not a route** (`build_urinary.py`): the renal cortex is a squashed sphere *outside* the right kidney, the medulla is five loose cones in front of it, the renal pelvis is two spheres, the ureters and urethra are **capped** tubes, the trigone is a blob, the spleen sits in the zone, and an unused `_portal_to_exterior` ring is exported while `classmate.json` has no exterior entrance. Replaced by Phase C.
- **Wrong system in the urinary zone:** `spleen` (lymphatic) and `adrenal_glands` (endocrine) are in "Kidneys, Bladder & Spleen". Move the spleen to the bloodstream/lymphatic area (or keep it only as a labelled neighbour outside the route), keep adrenals only as neighbours on the superior renal poles. Rename the zone (§3).
- **Text inaccuracies in `anatomy.json`:**
  - `renal_artery`: "delivering … straight into renal glomeruli". Blood reaches glomeruli via segmental → interlobar → arcuate → cortical radiate (interlobular) arteries → afferent arterioles. Glomerular pressure is set by the balance of afferent and efferent arteriolar resistance, not "wide afferent arterioles".
  - `renal_pelvis` funFact: "propel filtrate" → by the calyces it is **urine**.
  - `renal_cortex` funFact: "radiant cortical labyrinths" is not a term; use cortical labyrinth vs medullary rays.
  - `urethra`: in the **female**, the internal urethral "sphincter" is not a discrete sphincter as in the male; continence relies on the bladder-neck smooth muscle, the striated urethral sphincter (rhabdosphincter) and urethral support. Rewrite.
  - Check all left/right kidney position facts against §3.7.
- **Duplicate suffix meshes** (`ileum_1`, `pyloric_sphincter_1`, `nasopharynx_1`, ovary/uterine tube `_1/_2`, hepatobiliary `_1`): fine for scanning, but check each is a real second part and not a duplicate, overlapping copy.
- **Known gaps** from the fit notes: no cecum or sigmoid colon in BodyParts3D; confirm the hand-built ones exist and sit correctly (cecum in the right iliac fossa, sigmoid in the left).

### 2.3 Accuracy pass (all zones)
Go zone by zone with an atlas: shape, position, relations, wall layers, lumen surface (rugae, plicae, haustra, villi, tracheal C-rings, alveoli). Check the fox regions too (42 teeth I3/3 C1/1 P4/4 M2/3 with P4/M1 carnassials, vomeronasal organ, turbinates). Log every change in HANDOFF with the source. Keep each zone within its triangle budget (`docs/art-bible.md` table).

## 3. Phase C: the urinary tract route

### 3.1 The route (one continuous trip, in order)
```
bloodstream (abdominal aorta)
 → renal artery → segmental → interlobar → arcuate → cortical radiate artery
 → afferent arteriole → GLOMERULUS (capillary tuft)
 ⇒ filtration barrier (phase) ⇒ Bowman's (urinary) space
 → urinary pole → proximal convoluted tubule → proximal straight tubule
 → descending thin limb → hairpin (loop of Henle) → ascending thin limb
 → thick ascending limb → macula densa (touching its own afferent/efferent arterioles = juxtaglomerular apparatus)
 → distal convoluted tubule → connecting tubule → cortical collecting duct
 → medullary collecting duct → papillary duct (of Bellini) → area cribrosa on the renal papilla
 → minor calyx → major calyx → renal pelvis → ureteropelvic junction
 → ureter (abdominal → crosses the iliac vessels at the pelvic brim → pelvic) → intramural (oblique) segment
 → ureteric orifice at the trigone → BLADDER (urine) → bladder neck / internal urethral orifice
 → female urethra → external urethral orifice (vestibule) → EXTERIOR
```
Reverse travel is allowed everywhere except through the filtration barrier (one-way, see §3.4).

### 3.2 Zones (proposal)
Split by scale, because the route spans 5 orders of magnitude:

| Zone id | Covers | Suggested `unitScale` | Notes |
| --- | --- | --- | --- |
| `renal_vessels` | renal artery → afferent arteriole (one representative branch path through one kidney, cutaway lobe around it) | ~0.001 | Branch only into the path you fly; show the other branches as stubs. |
| `nephron` | glomerulus → collecting duct → papillary duct (one juxtamedullary nephron, so the loop reaches the papilla) | ~0.00001 | Microscopic. Needs the bus-size change in §3.5. |
| `urinary` (rebuilt) | renal papilla/calyces → pelvis → ureter → bladder → urethra → exterior | ~0.004 for pelvis/ureter, bladder chamber at the same scale | Title: "Kidneys, Ureters & Bladder". |

Entrances: `bloodstream_to_urinary` becomes `bloodstream_to_renal_vessels`; `renal_vessels → nephron` at the afferent arteriole; `nephron → urinary` at the area cribrosa (papillary duct opening into a minor calyx); `urinary → exterior` at the external urethral orifice; `exterior → urinary` (§3.6). Keep each zone's back-entrance. Update minimap entries; Teleport rules are in §3.8.

### 3.3 Sizes to model (human reference, then fit to Linda's proportions)
Use these as the shape targets (convert with each zone's `unitScale`). Verify each against your atlas and note the source.

| Structure | Size (adult human) |
| --- | --- |
| Kidney | ~11 × 6 × 3 cm; cortex ~1 cm thick; 8–18 medullary pyramids, 7–14 minor calyces → 2–3 major calyces |
| Renal artery | ~5–6 mm diameter; segmental ~3 mm; interlobar ~1–2 mm; arcuate ~0.5–1 mm; cortical radiate ~0.1–0.3 mm |
| Afferent arteriole | lumen ~15–25 µm; efferent slightly narrower in cortical nephrons |
| Renal corpuscle | ~200 µm diameter; glomerular capillary lumen ~5–8 µm (red cell ~7.5 µm) |
| Filtration barrier | endothelial fenestrae ~70–100 nm; GBM ~300–350 nm; podocyte slit diaphragm ~25–40 nm |
| Proximal tubule | outer ~50–60 µm, brush-border lumen; ~14 mm long |
| Thin limbs | ~15–20 µm outer; long loops only in juxtamedullary nephrons (~15% of nephrons) |
| Thick ascending limb | ~25–35 µm; macula densa plaque where it meets its glomerulus |
| Collecting duct | ~40 µm cortical → papillary ducts ~100–200 µm |
| Ureter | ~25–30 cm long, ~3–4 mm lumen, stellate (folded) mucosa when empty; narrowings at the UPJ, pelvic brim and ureterovesical junction |
| Bladder | capacity ~400–600 mL; rugae when empty; smooth trigone between the 2 ureteric orifices (~2.5 cm apart) and internal urethral orifice |
| Female urethra | ~3.5–4 cm long, ~6 mm diameter; external orifice in the vestibule, anterior to the vaginal orifice |

Fox notes for content (not geometry, per §7.5): canid kidneys are **unipyramidal** with a single **renal crest** instead of papillae and **no calyces** (pelvic recesses instead); the right kidney lies **more cranial** than the left (opposite of humans); the female canid urethra is relatively longer and opens on the floor of the vestibule at a urethral tubercle.

### 3.4 Physiology to show (accurately)
- **Flow direction and speed:** blood fast in arteries, slow in the glomerular tuft; filtrate slow and steady in the tubules (show a gentle current that nudges the bus downstream; never stronger than full thrust).
- **Filtration (one-way phase portal):** the bus cannot fit through a 30 nm slit. Use the existing *phase* pattern (`phase_eardrum_*`, `maxBusScale` 0.01): OMNI explains the bus passes "as filtrate would", while **red cells and most albumin stay in the capillary** (size and negative charge selectivity). Animate RBCs bouncing back. GFR ~125 mL/min (~180 L/day) total.
- **Tubule surfaces:** brush border (microvilli) in the proximal tubule; smooth thin limbs; TAL cells; principal and intercalated cells in the collecting duct. Labels: PCT reabsorbs ~65% of filtered Na⁺ and water, plus glucose and amino acids; thin descending limb water-permeable, ascending limbs water-impermeable (countercurrent multiplier); ADH (vasopressin) inserts aquaporin-2 in the collecting duct. ~99% of filtrate is reabsorbed; urine ~1–2 L/day.
- **Peritubular capillaries / vasa recta** alongside the tubules (efferent arteriole continues into them), visible through the wall.
- **Ureter peristalsis:** contraction rings travelling down every ~10–20 s (1–5 waves/min) carrying urine boluses; the bus rides a bolus or is squeezed through. One-way valve effect at the oblique intramural segment.
- **Bladder with urine flowing:** a translucent straw-coloured urine volume with a moving surface; jets arriving from the ureteric orifices with each peristaltic wave; the level rises slowly. Rugae flatten as it fills. Trigone stays smooth.
- **Micturition (to exit):** clinical framing. On reaching the bladder neck, OMNI explains the reflex (stretch receptors → pelvic nerve → pontine micturition centre; parasympathetic detrusor contraction, relaxation of the urethral sphincters). The urethra opens and a steady flow carries the bus to the external orifice and out. No exterior animation of urination: the bus simply exits through the portal and the camera returns to the exterior view, as the other exits do.
- **Linda's reactions:** keep her teasing-but-kind voice, never crude. Unaware lines can be mild ("Did I really have three cups of tea?"). Aware/clinic lines can be clinical. No bathroom jokes.

### 3.5 Bus size for the microscopic zone
`busScale.ts`: full size 25 cm, smallest `MIN_WORLD_SCALE` 0.002 → **0.5 mm**. A glomerular capillary is ~7 µm, so the bus must reach **≈ 3–4 µm**. Add a per-zone minimum (e.g. `minWorldScale` on the zone config, default `MIN_WORLD_SCALE`) so only `nephron` (and `renal_vessels` down to ~20 µm) lets the slider go that small. Don't change other zones' feel. Update the HUD size readout so µm values read correctly, and autopilot `maxBusScale` math. Add tests.

### 3.6 Exterior entrance (external urethral orifice)
- Add `enter_urethra` on Linda's exterior → `urinary` (at the external urethral orifice), bone-anchored to `hips`, midline, with a small radius and low `maxBusScale`.
- Show **only the standard glowing portal ring**: no anatomical surface detail on the exterior model.
- **DECIDED (user, 2026-12-13):** the exterior entrances to the **urinary tract and the reproductive tract** are offered **only in the Clinical Exam Table scenario or a similar clinical level** (e.g. other classmates' clinic scenarios). They do not exist in everyday scenarios. Gate them with a per-entrance scenario list (e.g. `scenarios: ['clinic']` on the entrance), not by hiding the mesh.
- **Also add the reproductive one:** `enter_vagina` (exterior → `reproductive_tract`, at the vaginal orifice in the vestibule, posterior to the external urethral orifice), same portal-ring-only rule, same clinic gating. It enters the tract from below (vagina → cervical canal → uterus), so connect it to the existing H9 route (which currently ends at the internal os/cervical canal) and make the canal continuous. Clinical framing only, as the content rule requires.
- The inside → exterior **exits** (`urinary → exterior`, `reproductive_to_exterior`) work in every scenario.
- Check it in the supine `pose_clinic` with `clinic.glb` (its skeleton is the same as `exterior.glb`).

### 3.8 Teleport (DECIDED, user 2026-12-13)
- **No express teleport** into the urinary route in normal play. The player flies the route (from the bloodstream, or the clinic exterior entrance).
- Teleport into the urinary route zones (`renal_vessels`, `nephron`, `urinary`) and the `reproductive_tract` is available **only with Settings → Unlock All Teleports & Unlocks (Debug)** on. `src/game/scenes/useTeleport.ts` and the Atlas (`src/ui/hud/AtlasModal.tsx`) currently allow any *discovered* zone; add a debug-only flag for these zones (e.g. `teleport: 'debug'` in the zone config) rather than changing teleport for other zones.
- Note: the reproductive zone was previously **teleport-only** (H9). With the clinic entrance and debug-only teleport, it becomes reachable in normal play through the clinic entrance (and from the bloodstream, as now).

### 3.7 Positions to get right
- Kidneys retroperitoneal, T12–L3 level (human), hilum facing anteromedially; right kidney slightly lower than left (human, liver) and the adrenal on each superior pole.
- Renal vein anterior, artery behind it, pelvis most posterior at the hilum (V-A-P).
- Ureters run on the psoas, cross **anterior to the iliac vessels** at the pelvic brim, pass under the uterine artery near the cervix ("water under the bridge") before entering the bladder base.
- Bladder behind the pubic symphysis; in the female, the uterus lies on its superior/posterior surface and the vagina behind; urethra embedded in the anterior vaginal wall. Use the existing `reproductive_female` meshes for these relations; keep gaps, no interpenetration.

## 4. Content and voice
- New `anatomy.json` ids (system `urinary` unless noted; per-side ids where needed, like existing pairs): `renal_segmental_artery`, `interlobar_artery`, `arcuate_artery`, `cortical_radiate_artery`, `afferent_arteriole`, `efferent_arteriole`, `glomerulus` (glomerular capillary tuft), `glomerular_filtration_barrier`, `podocytes`, `bowman_capsule`, `juxtaglomerular_apparatus`, `macula_densa`, `proximal_convoluted_tubule`, `loop_of_henle_descending_thin`, `loop_of_henle_ascending_thin`, `thick_ascending_limb`, `distal_convoluted_tubule`, `collecting_duct`, `papillary_duct`, `renal_papilla`, `minor_calyx`, `major_calyx`, `ureteropelvic_junction`, `ureteric_orifice`, `detrusor_muscle`, `internal_urethral_orifice`, `external_urethral_orifice`, `vasa_recta` (circulatory), `peritubular_capillaries` (circulatory), `urine` (if scannable). Each: TA2 name, plain name, function, funFact (with the fox note where it differs), ≥2 OMNI lines.
- Update the old ones (§2.2), the zone title, minimap labels and the OMNI tour sequence for the route.
- Dialogue: Linda unaware/aware lines per new zone, scenario variants as the other zones have.
- Voices: after text changes run `node tools/voice/extract-lines.mjs` and the generator (see HANDOFF "Adding or editing lines").

## 5. Acceptance (definition of done)
- [ ] Audit tool + test: 0 penetrations > 0.5 mm, 0 organs outside containers, every entrance reachable with clearance, in all Linda zones.
- [ ] The full route §3.1 flies continuously with no capped tubes, both directions (except the one-way filtration phase), autopilot included.
- [ ] Urine visibly flows: tubule current, ureter peristalsis, ureteric jets, rising bladder level, flow out through the urethra.
- [ ] Exterior `enter_urethra` and `enter_vagina` work per §3.6, **clinic scenarios only** (incl. supine clinic pose); exits return to the exterior in every scenario.
- [ ] Teleport into the urinary route and reproductive tract only with Debug Unlock (§3.8); other zones' teleport unchanged.
- [ ] Bus reaches ~3–4 µm in `nephron` only; other zones unchanged.
- [ ] `anatomy.json` entries for every new mesh; corrections in §2.2 done; sources listed in HANDOFF; `needsReview` where unsure.
- [ ] `npm run validate-content` 0 errors (and the 4 current warnings resolved), typecheck, lint, all tests, build.
- [ ] Browser pass with screenshots in `docs/qa/` (not committed if large): each new zone, the filtration phase, bladder filling, exit.
- [ ] Changelog entry (player-facing), PLAN L1 `[x]`, HANDOFF entry signed `codex`. Push only when the user asks.

## 6. User decisions (2026-12-13)
1. **Exterior entrances** to the urinary **and** reproductive tracts: **Clinical Exam Table only, or a similar clinical level** (§3.6).
2. **Kidneys use the human reference** (multipyramidal, papillae, calyces) per PLAN §7.5, **with trivia about the fox differences** in funFacts / OMNI lines (unipyramidal kidney, single renal crest, no calyces, right kidney more cranial, longer female urethra).
3. **Teleport is debug-only** for these zones: no express teleport in normal play (§3.8).
