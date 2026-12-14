# Codex Handoff Plan: Maris Articulated Mouth, Rig & Comprehensive Cetacean Internal Anatomy

**Author:** `gemini` · **Target Agent:** `codex` · **Date:** 2026-12-14  
**References:**
- Character bible & anatomy design: [`docs/classmate-maris-plan.md`](classmate-maris-plan.md)
- Maris current runtime & routine: `src/game/scenes/MarisWorld.tsx`, `src/game/systems/marisRoutine.ts`
- Maris preview mesh & bone measurements: `public/models/maris/preview.glb` (`26.60 × 50.00 × 23.93 m`, standing at `[0, 0..50, 0]`, head front `+Z ≈ 11.97`, mouth center `[0, 43.0, 11.7]`, crown blowhole `[ -0.07.. -1.4, 50.0, 3.0 ]`)
- Content schemas & cross-check validator: `src/data/validate.ts`, `tools/validate-content.mjs`
- Autopilot pathing contracts: `src/game/systems/navGraph.ts`, `tests/nav-graph.test.ts`

---

## 0. Hard Design & Content Rules

1. **Non-sexual clinical education tone (`AGENTS.md #6`):** No nudity/bath/fetish framing. Maris wears her deep-navy (`#1D2E4A`) & ocean-teal (`#27838C`) one-piece swimsuit across every exterior scenario; reproductive anatomy appears strictly in `clinic` mode inside `reproductive_tract` and `mammary` as clean textbook diagrams/structures.
2. **Sperm whale hybrid constraints (`D-M1`..`D-M5`, `docs/classmate-maris-plan.md §5.8`):**
   - **50 m tall (`sizeScale = 30.3`)** in exterior (`public/models/maris/exterior.glb`, `clinic.glb`), with no facial nostrils on the box forehead (`_maris_body` smooth front face) and **single S-shaped dorsal blowhole** positioned top-front-left of midline.
   - **Teeth in BOTH upper and lower jaws (`D-M2`)**: tapered conical/peg cetacean teeth on a narrow mandible paired with matching erupted upper conical teeth + gingival sockets.
   - **Ears (`D-M4`)**: external lateral "shark-fin" pinnae (minimal cream inner tuft) leading to open ear canals in air + jaw `acoustic_fat` channel underwater.
   - **Skin (`D-M5`)**: smooth/finely wrinkled cetacean skin (no body fur), compatible with `applyWetSkin` in `src/game/scenes/wetSkin.ts`.

---

## 1. Deliverable A — Rigged Exterior & Articulated External Mouth (`public/models/maris/exterior.glb` & `clinic.glb`)

Upgrade `public/models/maris/preview.glb` (currently a static unrigged mesh + `_maris_eyelids`) into fully rigged `exterior.glb` and `clinic.glb` following the same Blender + `meshoptimizer` WebP pipeline used for Linda (`tools/build-linda-*.mjs`) and Vixen (`tools/build-vixen-*.mjs`).

### 1.1 Armature & Bones
Keep lowercase normalized bone keys matching `buildBoneLookup` / `MarisWorld.tsx` synthetic anchors:
- **Core spine & head:** `hips`, `spine`, `chest`, `neck`, `head`, **`jaw`** (pivoting at temporomandibular condyle near `[0, 42.5, 4.2]`).
- **Limbs (humanoid 5-finger / 5-toe):** `shoulder.{L,R}`, `upper_arm.{L,R}`, `forearm.{L,R}`, `hand.{L,R}`, `thigh.{L,R}`, `shin.{L,R}`, `foot.{L,R}`.
- **Cetacean tail & boneless flukes:** `tail_01` .. `tail_08`, `fluke_L`, `fluke_R` anchored from `hips` dorsal-sacrum opening (`tail` cut-out on swimsuit back).
- **Hair:** `hair_back`, `hair_L`, `hair_R` (optional gentle ocean drift in `ocean_hunt`).
- **Uvula physics bone (`_maris_uvula`):** 2–3 bone chain (`uvula_01`, `uvula_02`) driven identically to Linda's `src/game/scenes/UvulaProp.tsx` when looking inside her open exterior mouth!

### 1.2 Exterior Mouth Cavity + Uvula (`_maris_mouth_interior` & `_maris_uvula`)
Carve an articulated oral pocket inside `head`/`jaw` (`userData.noCollide = true` when jaw is closed, matching Linda `Linda.tsx#L73-L75`) so opening `jaw_open` exposes real depth from exterior:
- **Gingiva & Hard/Soft Palate:** Sculpted arched dark-slate-plum outer lip seal transitioning smoothly to whale mucosal tissue tone (`#a95d6d` / Maris `tissueTone` palette), palatal rugae, and curved posterior soft palate (`palatum_molle`).
- **Upper & Lower Erupted Conical Teeth (`D-M2`):** 18–24 pairs on narrow tapered lower mandible (`jaw` bone weighted) and matching erupted conical upper maxillary teeth (`head` bone weighted) + shallow palatal sockets. Avoid clipping between upper and lower crowns when `jaw_open = 0`.
- **Piston/Suction Tongue (`_maris_tongue`):** Weighted partially to `jaw`, broad posterior base and muscular central groove (adapted for squid suction feeding).
- **Pendulous Physics Uvula (`_maris_uvula`):** Hang cleanly from the free posterior edge of the soft palate at midline, shaded `#b8586e` (matching `tissueTone.uvulaColor`), clear of the tongue dorsum so flying into `enter_mouth` gives an unobstructed view of the swinging uvula and lateral faucial pillars (`palatoglossal_arch`, `palatopharyngeal_arch`).

### 1.3 Morph Targets & Pose Clips
Required shape keys on `_maris_body` (plus `_maris_eyelids`):
- `breathe`: subtle ventral chest/rib expansion (`+0.12 m` in 50 m units) synchronized with `breathsPerMinute`.
- `blink`: crisp closure for side-facing eyes (`_maris_eyelids` Laplace membrane).
- **`blowhole_open`**: muscular elliptical/S-slit valve dilation (`0` tight waterproof seal during `ocean_hunt`; `1` open dorsal airway aperture during surface exhalation/inhalation on beach & surf).
- **`jaw_open`**: lowers `jaw` + opens labial commissures cleanly for inspecting teeth, tongue, and swinging `_maris_uvula` from outside.

Required animation clips in `exterior.glb` / `clinic.glb`:
- `pose_beach_relax`: gently reclined beach posture, slight torso prop, slow periodic `jaw_open` sigh & `blowhole_open` breathing cycle (`3 breaths/min`).
- `pose_ocean_hunt`: streamlined horizontal swimming attitude (`tail_01..08` + `fluke` vertical cetacean undulation, `blowhole_open = 0` sealed tight, pectoral-arm sweep).
- `pose_beach_sleep`: peaceful supine rest on sand terrace, `blink = 1`, calm slow rib rise (`2 breaths/min`).
- `pose_clinic`: calm supine anatomical exam posture on the empty beach (`3 breaths/min`, slightly parted `jaw_open` and accessible `blowhole_open` valve so players can enter all exterior portals smoothly).

---

## 2. Deliverable B — Comprehensive Cetacean Internal Anatomical Models (`public/models/maris/zones/*.glb`)

Currently, `public/content/maris/classmate.json` mounts Linda's normalized interior zones as temporary stand-ins so every route is playable and passes `validate-content`. Replace each `zones[].model` with bespoke cetacean GLBs under `public/models/maris/zones/*.glb` (and update `public/content/maris/classmate.json` + `public/content/maris/anatomy.json` + `src/game/systems/navGraph.ts`).

> **Coordinate Scale Rule:** Author every interior zone at clean normalized metric units (comparable in engine radius to Linda's interior zones, using `unitScale` per zone so adjacent zones match at shared portals). All non-scannable shell/wall meshes **must** start with `_` (e.g. `_wall`, `_lumen_shell`). Every scannable mesh name (stripping trailing `_N` or `.NNN`) **must** match an `anatomy.json` key 1:1.

### 2.1 Signature New & Replaced Cetacean Head / Airway Zones

| Zone ID | Replacement GLB | Key Scannable Meshes (`anatomy.json` IDs) | Portal Connections & Teaching Focus |
| :--- | :--- | :--- | :--- |
| **`blowhole` / `nasal_complex`** *(replaces `nasal_cavity`)* | `public/models/maris/zones/nasal_complex.glb` | `blowhole_valve`, `vestibular_sac`, `left_nasal_passage`, `right_nasal_passage`, `nasal_plug`, `phonic_lips`, `distal_air_sac`, `frontal_air_sac`, `supracranial_basin` | **From `exterior` (`enter_blowhole`) → `nasal_complex` → `pharynx` (left passage only) OR `spermaceti_organ` (right passage via phonic lips).** Emphasize asymmetry: **no paired facial nostrils, no turbinates, no olfactory bulbs**. |
| **`spermaceti_organ`** *(NEW zone)* | `public/models/maris/zones/spermaceti_organ.glb` | `spermaceti_case`, `spermaceti_oil_chamber`, `junk_lenses`, `melonic_connective_septa`, `anterior_acoustic_lens`, `echolocation_focus_zone` | Accessed from `nasal_complex` (`phonic_lips` portal). Huge oil-filled acoustic resonator + stacked `junk` focusing lenses; semi-transparent inner membranes with `_nocollide` cutaway chambers so players can trace click bounce (`phonic_lips → case → frontal sac → junk → ocean`). |
| **`mouth`** | `public/models/maris/zones/mouth.glb` | `upper_conical_teeth`, `lower_mandibular_teeth`, `narrow_mandible`, `suction_tongue`, `hard_palate`, `soft_palate`, `uvula` *(runtime physics prop)*, `palatal_tooth_sockets`, `faucial_pillars` | Long narrow lower-jaw arcade (`D-M2` bilateral conical teeth), piston suction tongue, swinging soft palate + uvula, wide entry into `pharynx`. |
| **`pharynx`** | `public/models/maris/zones/pharynx.glb` | `goosebeak_larynx`, `arytenoid_cartilage_tube`, `epiglottic_spool`, `piriform_food_channels`, `palatopharyngeal_sphincter`, `cricopharyngeus` | **`goosebeak_larynx`** locks upward into `nasal_complex` left passage so **breathing and swallowing never cross**! Wide bilateral food grooves funnel squid past the goosebeak into `esophagus`. Portal branching: nasal ↔ trachea vs mouth ↔ esophagus. |
| **`ear_canal_left` & `ear_canal_right`** | `public/models/maris/zones/ear_canal_left.glb` (`_right.glb`) | `pinna_canal_inlet`, `muscular_dive_seal`, `ceruminous_plug_fold`, `external_auditory_meatus`, `tympanic_conus` | **Hybrid ear (`D-M4`):** open canal in air (`beach_relax`/`clinic`) that seals underwater (`muscular_dive_seal`). Connects exterior lateral ear to `middle_ear_{left,right}`. |
| **`middle_ear_left` & `middle_ear_right`** *(with acoustic jaw path!)* | `public/models/maris/zones/middle_ear_left.glb` (`_right.glb`) | `acoustic_fat_body`, `mandibular_pan_bone`, `tympanoperiotic_bulla`, `malleus`, `incus`, `stapes`, `tympanic_sinus_foam`, `cochlea_spiral`, `eustachian_orifice` | Portal from `ear_canal_*` AND lateral **acoustic fat tunnel** along the lower jaw (`mouth`/`exterior`), isolating the dense `tympanoperiotic_bulla` in foam-filled sinuses for underwater directional hearing. |

### 2.2 Cardiorespiratory & Dive Physiology Zones

| Zone ID | Replacement GLB | Key Scannable Meshes (`anatomy.json` IDs) | Anatomical & Flight Notes |
| :--- | :--- | :--- | :--- |
| **`trachea`** | `public/models/maris/zones/trachea.glb` | `cartilage_rings`, `tracheal_bronchus`, `carina`, `right_main_bronchus`, `left_main_bronchus` | Include distinct **cetacean tracheal bronchus** branching above the carina into the cranial right lung + thick reinforced cartilage sleeves. |
| **`lungs`** | `public/models/maris/zones/lungs.glb` | `unlobed_lung_parenchyma`, `reinforced_bronchioles`, `alveolar_sphincters`, `pleural_dome`, `pulmonary_capillary_bed` | Unlobed fusiform whale lungs with cartilage-stiffened terminal bronchioles and muscular `alveolar_sphincters` illustrating graded compression/collapse during `ocean_hunt` (prevents nitrogen narcosis / bends). Include `bloodstream` gas-exchange portal. |
| **`heart`** | `public/models/maris/zones/heart.glb` | `right_atrium`, `right_ventricle`, `left_atrium`, `left_ventricle`, `aortic_bulb`, `coronary_sulcus`, `thoracic_retia_mirabilia`, `tricuspid_valve`, `mitral_valve`, `aortic_valve`, `pulmonary_valve` | Massive broad ventricles + distensible **`aortic_bulb`** (Windkessel pressure reservoir maintaining diastolic flow during `8 BPM` dive bradycardia) + dorsal entrance/overview to **`thoracic_retia_mirabilia`** feeding `brain`. Syncs animated beat rate from `scenario.heartRateBpm` / `marisRoutine`. |
| **`brain`** | `public/models/maris/zones/brain.glb` | `cerebral_hemispheres` *(8 kg gyrencephalic cortex)*, `acoustic_auditory_cortex`, `cerebellum`, `brainstem`, `rete_caroticum_plexus`, `blood_brain_barrier`, `pituitary_gland` | Largest brain on Earth (~8 kg), heavily folded temporal/auditory lobes for echolocation processing, fed primarily by spinal/thoracic **retia mirabilia** (absence of classical internal carotid dominance). Accessible from `bloodstream` (`blood_brain_barrier` membrane portal) or cranial canal. |
| **`bloodstream`** *(2D/vascular overlay + portal hub)* | Uses `Maris` silhouette (`marisVascularSilhouette.ts` already shipped!) | Extend `vascularRoutes.ts` optionally with `retia_mirabilia` & `fluke_countercurrent` stops | Already has Maris's full-body blue whale-tail/box-head vascular silhouette SVG (`id: 'maris'`). |

### 2.3 Digestive, Renal, Musculoskeletal, Integumentary & Clinical Zones

| Zone ID | Replacement GLB | Key Scannable Meshes (`anatomy.json` IDs) | Anatomical & Flight Notes |
| :--- | :--- | :--- | :--- |
| **`esophagus`** | `public/models/maris/zones/esophagus.glb` | `esophageal_mucosa`, `muscularis_wall`, `lower_esophageal_sphincter` | Wide distensible bolus tube bypassing the `goosebeak_larynx`, sized cleanly for whole squid swallows. |
| **`stomach`** | `public/models/maris/zones/stomach.glb` | `forestomach_chamber`, `main_fundic_stomach`, `connecting_channel`, `pyloric_stomach`, `squid_beaks_cluster`, `gastric_rugae` | **Three-chambered cetacean stomach:** muscular non-glandular `forestomach` grinding chamber (with accumulated chitinous `squid_beaks_cluster`), glandular folded `main_fundic_stomach`, narrow `connecting_channel`, and `pyloric_stomach` leading to duodenum (`small_intestine`). |
| **`small_intestine` & `large_intestine`** | `small_intestine.glb`, `large_intestine.glb` | `duodenal_ampulla`, `jejunal_folds`, `intestinal_villi` *(soft barrier → bloodstream)*, `ileocolic_junction`, `colon_lumen`, `ambergris_concretion` *(educational specimen in `large_intestine`)* | Keep wide clean navigable centerline splines (`navGraph.ts`); highlight absence of caecum and ambergris formation around indigestible squid beaks. |
| **`hepatobiliary`** | `public/models/maris/zones/hepatobiliary.glb` | `bilobed_liver`, `hepatic_portal_sinus`, `pancreas`, `common_bile_duct`, `dive_spleen` | Emphasize absent gallbladder (or cetacean hepatic duct arrangement) and large contractile **spleen** releasing stored oxygenated RBCs at dive onset. |
| **`urinary`, `renal_vessels`, `nephron`** | `urinary.glb`, `renal_vessels.glb`, `nephron.glb` | `reniculate_lobules` *(hundreds of distinct grape-like mini-kidneys / reniculi)*, `renicular_calyces`, `ureters`, `urinary_bladder`, `urethra` | Distinct **reniculate ("bunch of grapes")** kidney morphology for extreme salt-water hyperosmotic urine concentration (each reniculus = tiny independent cortex + medulla + calyx). |
| **`integumentary`** | `public/models/maris/zones/integumentary.glb` | `epidermis_wrinkled_layer`, `blubber_hypodermis`, `collagen_fiber_lattice`, `subdermal_vasoconstrictor_plexus`, `fluke_countercurrent_vessels` | Thick laminated **blubber** fascia separating slate epidermis from near-black high-myoglobin musculature underneath. |
| **`musculoskeletal`** | `public/models/maris/zones/musculoskeletal.glb` | `spermaceti_supracranial_skull`, `floating_ribs`, `thoracic_vertebrae`, `humanoid_limb_bones`, `caudal_vertebrae`, `fibrous_fluke_core`, `myoglobin_epaxial_muscle` | Show **floating ribs** (allowing chest compression at depth), dark crimson-black **high-myoglobin (~7 g/100 g)** axial swimming muscles, caudal vertebrae stopping cleanly before **boneless dense fibrous tail flukes**. |
| **`reproductive_tract` & `mammary`** *(clinic only)* | `reproductive_tract.glb`, `mammary.glb` | `urogenital_slit`, `vaginal_mucosa_folds`, `cervix`, `bicornuate_uterus`, `uterine_horns`, `ovaries`; `mammary_slit`, `mammary_cistern`, `alveolar_lobules` | Strictly textbook academic cetacean anatomy (`clinic` only): folded cetacean vagina, **bicornuate uterus**, and recessed **paired mammary slits** alongside the urogenital slit (streamlined for hydrodynamics). |

---

## 3. Verification Requirements for Codex After Modeling

1. Place bespoke GLBs in `public/models/maris/` and `public/models/maris/zones/`, rebuild compressed assets (`npm run assets` if applicable), and wire paths in `public/content/maris/classmate.json` + matching IDs in `public/content/maris/anatomy.json`.
2. Add centerline navigation rails for every new/reshaped zone (`nasal_complex`, `spermaceti_organ`, reshaped `stomach`, `urinary`, etc.) in `src/game/systems/navGraph.ts`, extending `tests/nav-graph.test.ts` to assert zero obstructions and 100% autopilot completion across all Maris zones.
3. Add a dedicated rig + exterior mouth/uvula verification test `tests/maris-model.test.ts` (paralleling `tests/vixen-mouth.test.ts`, `tests/linda-clinic.test.ts`, and `tests/uvula-linda.test.ts`) verifying bone names, `blowhole_open`/`jaw_open`/`breathe`/`blink` morphs, `_maris_uvula` chain, and exterior mouth openness.
4. Run full verification cleanly: `npm run validate-content`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, and `npm run e2e`.
