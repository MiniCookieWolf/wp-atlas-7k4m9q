# Zone Reference Spec: `reproductive_tract` (Female Reproductive Tract — Oocyte Route)

- **Zone ID:** `reproductive_tract`
- **Target GLB:** `public/models/linda/zones/reproductive_tract.glb`
- **Primary System:** `reproductive`
- **Minimap Region:** `pelvis`
- **Access Rule (`PLAN.md §9 H9`):** **Teleport-only** (no exterior entrance, no exit beyond the cervix; player leaves via Body Map & Teleport). Strict clinical textbook framing (`D4`).
- **Written Blueprint (for Claude `P3`):** Built directly from `reproductive_female` collection in `assets-src/zones/linda_anatomy_fit.blend` (`scripts/repro.py`, already fitted between bladder and rectum).

---

## 1. Zone Bounds, Palette & Lighting
- **Cavity Dimensions & Scale:** `unitScale: 0.01` (`1` zone unit = `1 cm`). Hollowed mucosal route following the oocyte from the right fimbriae/ovary through the folded tubal ampulla and isthmus into the triangular uterine cavity, terminating cleanly at the endocervical canal (`cervix_uteri`). Left ovary/tube and exterior vaginal vault are visible through clean cutaway/semi-translucent anatomical windows or adjoining pelvis context so all 7 `anatomyId`s are scannable.
- **Palette (`docs/art-bible.md §2.1`):**
  - Endometrium & Tubal Mucosa: `#C985A2` / `#B57C99` (clinical muted rose-mauve)
  - Fibromuscular Cervical Collar: `#D8A8BD` (paler fibrous pink-cream)
  - Ovarian Cortex / Follicular Showcase: `#E3C7A8` with translucent pale follicles
  - Exponential Fog (`ZoneScene.zoneFog`): `#2D1924`

---

## 2. Spawn & Navigation (`PLAN.md §9 H9`)
- **Current `classmate.json` Spawn:** `position: [2.8, 0.7, 0.2]`, `lookAt: [0, -1.6, -0.3]` (at the right ovarian fimbriae looking medially into `uterine_tube_right`; update exact coords from `zones_config.json` when generated from Blender!).
- **Entrances:** `[]` (teleport-only). Do NOT connect `cervix_uteri` to any exit portal; terminal internal/external os stays closed as a smooth textbook boundary.

---

## 3. Complete `anatomyId` Placement Table (7 Per-Side Scannable Parts)

| `anatomyId` | System | Position inside zone | Notes / Geometry |
|---|---|---|---|
| `ovary_right` | `reproductive` | Immediately beside the spawn at the lateral right pelvic wall | Smooth almond-shaped cortex with maturing follicular bumps next to right fimbriae |
| `uterine_tube_right` | `reproductive` | Primary flight corridor from spawn medially to right uterine horn | Fringed fimbriae opening into dilated longitudinal-folded ampulla, tapering through narrow isthmus |
| `uterus` | `reproductive` | Central pear-shaped triangular cavity receiving both tubes | Anteverted clinical chamber (3-layer wall thickness visible at ostia cutaways) |
| `cervix_uteri` | `reproductive` | Narrow fibromuscular inferior neck terminating the uterine tour route | Dense circular collagen collar + longitudinal mucosal folds (pinnate endocervical canal; closed distal boundary) |
| `vagina` | `reproductive` | Distal external/cutaway pelvic canal positioned inferior to `cervix_uteri` | Visible/scannable past the cervical external os through a clean glass/window barrier (blocks flight beyond cervix per `H9`!) |
| `uterine_tube_left` | `reproductive` | Symmetric left tubal conduit extending laterally from left uterine cornu | Flyable or scannable off the left horn of `uterus` |
| `ovary_left` | `reproductive` | Lateral left gonad adjacent to left fimbriae | Matches `ovary_right` silhouette on left pelvic wall |

- **Non-scannable meshes (`_` prefix):** `_ovarian_ligament_left`, `_ovarian_ligament_right`, `_repro_cervical_stop_barrier`, `_collision_bounds`.
