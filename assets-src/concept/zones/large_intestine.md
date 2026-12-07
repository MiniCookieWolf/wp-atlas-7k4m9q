# Zone Reference Spec: `large_intestine` (Large Intestine)

- **Zone ID:** `large_intestine`
- **Target GLB:** `public/models/linda/zones/large_intestine.glb`
- **Primary System:** `digestive`
- **Minimap Region:** `abdomen`
- **Written Blueprint (for Claude `C3.2`):** Derived from `digestive_large_intestine` in `assets-src/zones/linda_anatomy_fit.blend` + hand-modeled `cecum` and sigmoid curve (`linda_anatomy_fit.md`).

---

## 1. Zone Bounds, Palette & Lighting
- **Cavity Dimensions & Scale:** `unitScale: 0.02` (`1` zone unit = `2 cm`). Wide sacculated colonic lumen (`~1.2–1.5` unit diameter, distinct from smooth/folded small intestine).
- **Palette (`docs/art-bible.md §2.1`):**
  - Colonic Mucosa: `#D87A6D` / `#C4685C` (slightly deeper rosy terracotta than small intestine; absence of villi)
  - Teniae Coli Ribbons: `#E6A496` (3 taut longitudinal smooth-muscle bands puckering the lumen)
  - Exponential Fog (`ZoneScene.zoneFog`): `#3D1D1A`

---

## 2. Spawn, Entrances & Shared Tunnel Stretches (`PLAN.md §4.2`)
- **Current `classmate.json` Spawn:** `position: [0.8, -0.8, 0.4]`, `lookAt: [0, 0.4, 0]` (update from `zones_config.json` on Blender export).
- **Exits / Entrances:**
  - `large_intestine_to_small_intestine` → `small_intestine` at `[0.95, -1.1, 0.5]`, `radius: 0.4`
- **Shared Tunnel Stretches:**
  1. **`large_intestine ↔ small_intestine` (Ileocecal Sleeve):** `0.75` unit circular sleeve (`1.0` unit long) matching `small_intestine_to_large_intestine`.

---

## 3. Complete `anatomyId` Placement Table (6 Scannable Parts)

| `anatomyId` | System | Position inside zone | Relative Size | Shape & Silhouette Notes |
|---|---|---|---|---|
| `ileocecal_valve` | `digestive` | Medial wall immediately inside the entry sleeve | `~0.6` unit bilabial slit-lip sphincter | Upper and lower mucosal lips protruding into cecum/ascending junction |
| `cecum` | `digestive` | Blind pouch inferior to `ileocecal_valve` (hand-modeled smooth cul-de-sac) | `~1.4` unit rounded pouch | Smooth cup-shaped blind chamber (`villi` absent) |
| `ascending_colon` | `digestive` | Superior vertical colonic leg rising from the cecal junction | `~3.0` unit sacculated ascending tube | Regularly pinched segments rising toward the right colic (hepatic) flexure |
| `transverse_colon` | `digestive` | Horizontal/sagging arch crossing from right flexure to descending turn | `~3.5` unit arching tube | Broad sacculated span looping gently anteriorly |
| `haustra_of_colon` | `digestive` | Bulging mucosal pockets + 3 longitudinal `teniae coli` bands along ascending/transverse walls | Prominent repeating `0.6` unit bulges + semilunar folds | Signature segmented colonic silhouette caused by shortened longitudinal muscle ribbons |
| `rectum` | `digestive` | Terminal straight non-haustrated chamber curving caudally at zone end | `~1.8` unit smooth dilated ampulla | Three curved transverse rectal folds (Houston valves); smooth terminal cul-de-sac (no exit beyond) |

- **Non-scannable meshes (`_` prefix):** `_li_sleeve_ileocecal`, `_collision_bounds`.
