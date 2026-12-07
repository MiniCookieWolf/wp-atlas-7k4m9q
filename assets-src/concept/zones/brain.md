# Zone Reference Spec: `brain` (Brain & Cranial Cavity)

- **Zone ID:** `brain`
- **Target GLB:** `public/models/linda/zones/brain.glb`
- **Primary System:** `nervous` (with `pituitary_gland` & `pineal_gland` as `endocrine`)
- **Minimap Region:** `head`
- **Written Blueprint (for Claude `C4.1`):** Derived from `nervous_brain` fitted into Linda's braincase in `assets-src/zones/linda_anatomy_fit.blend` (`linda_anatomy_fit.md`), opened along an anatomical mid-sagittal & lateral subarachnoid flight corridor so all 20 `brain`-zone IDs can be flown around and scanned cleanly.

---

## 1. Zone Bounds, Palette & Lighting
- **Cavity Dimensions & Scale:** `unitScale: 0.015` (`1` zone unit = `1.5 cm`). Flight traverses the longitudinal/subarachnoid space around gyral cortex, dips into the lateral/third/fourth ventricles, and views deep diencephalic & brainstem landmarks.
- **Palette (`docs/art-bible.md §2.1`):**
  - Cortical Gray Matter & Gyri: `#D8B7C2` / `#E6C8AE` (soft rose-ivory cortex)
  - White Matter (`corpus_callosum`): `#F7F3E9` (bright clean white!)
  - Neural Activity / Reticular Glow: `#F2D15B` (soft golden synaptic sparks)
  - Endocrine Hubs (`pituitary_gland`, `pineal_gland`): `#D98C3E`
  - Exponential Fog (`ZoneScene.zoneFog`): `#1B1733` (deep indigo CSF twilight)

---

## 2. Spawn & Entrances
- **Current `classmate.json` Spawn:** `position: [0, 0.3, 1.4]`, `lookAt: [0, 0, 0]` (teleport zone).

---

## 3. Complete `anatomyId` Placement Table (20 Scannable Parts)

| `anatomyId` | System | Position inside zone | Notes / Geometry |
|---|---|---|---|
| `frontal_lobe` | `nervous` | Rostral anterior gyri superior to olfactory fossa | Folded cortical gyri behind orbital plate |
| `parietal_lobe` | `nervous` | Dorsomedial & lateral post-central gyri | Broad vaulted cortical hemisphere wall |
| `temporal_lobe` | `nervous` | Ventrolateral lobe beneath lateral sulcus | Houses medial `hippocampus` & `amygdala` cutaway |
| `occipital_lobe` | `nervous` | Caudal pole above `cerebellum` tentorium | Folded visual pole facing caudally |
| `olfactory_bulb` | `nervous` | **Large protruding rostral vulpine bulbs** on cribriform floor | Emphasize comparative fox size! |
| `corpus_callosum` | `nervous` | Sweeping **bright white** commissural arch bridging midline | Distinct rostrum, genu, body, splenium |
| `ventricles_of_brain` | `nervous` | Translucent luminous pale-cyan CSF chambers beneath `corpus_callosum` | Lateral ventricles + cerebral aqueduct + 4th ventricle |
| `thalamus` | `nervous` | Paired egg-shaped diencephalic hubs flanking third ventricle | Smooth warm ovoid gray masses |
| `hypothalamus` | `nervous` | Funnel-shaped ventral floor below `thalamus` | Tapered triangular base |
| `pituitary_gland` | `endocrine` | Pea-sized amber-gold sphere suspended in sella turcica below optic chiasm | Clear infundibular stalk connection |
| `pineal_gland` | `endocrine` | Small pine-cone amber nodule projecting dorsally from 3rd ventricle roof | Seated right above midbrain colliculi |
| `hippocampus` | `nervous` | Curved seahorse-shaped allocortical arch inside medial `temporal_lobe` | Cutaway window in medial temporal wall |
| `amygdala` | `nervous` | Almond-shaped pale-gold nucleus directly anterior to `hippocampus` | Adjacent medial temporal cluster |
| `blood_brain_barrier` | `nervous` | Microvascular capillary cuff wrapped in astrocytic end-feet in cutaway showcase niche | Tight-junction capillary tube showcase |
| `cerebellum` | `nervous` | Tightly foliated hindbrain lobe posterior to `pons` | Fine horizontal parallel folia ("arbor vitae" cutaway) |
| `midbrain` | `nervous` | Rostral brainstem segment showing dorsal corpora quadrigemina (4 bumps) | Compact bridge beneath diencephalon |
| `pons` | `nervous` | Smooth ventral bulging bridge anterior to `cerebellum` | Rounded transverse fiber bulge |
| `medulla_oblongata` | `nervous` | Tapered caudal brainstem descending toward foramen magnum | Shows ventral pyramids |
| `reticular_activating_system` | `nervous` | Luminous golden ascending fiber lattice running through `medulla`/`pons`/`midbrain` | Faint glowing ascending projections |
| `spinal_cord` | `nervous` | Cylindrical white-matter cord exiting caudally with inner butterfly gray-matter cross-section | Visible cutaway at base of foramen magnum |

- **Non-scannable meshes (`_` prefix):** `_cranial_dura_shell`, `_tentorium_cerebelli`, `_collision_bounds`.
