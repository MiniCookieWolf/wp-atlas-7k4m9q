# Zone Reference Spec: `heart` (Heart & Cardiac Chambers)

- **Zone ID:** `heart`
- **Target GLB:** `public/models/linda/zones/heart.glb`
- **Primary System:** `circulatory` (note: SA node, AV node & Purkinje fibers are ALSO `circulatory`!)
- **Minimap Region:** `thorax`
- **Written Blueprint (for Claude `C4.1`):** Derived from `circulatory_heart` + IS-A ventricular wall fitted in `assets-src/zones/linda_anatomy_fit.blend` (`linda_anatomy_fit.md`), plus stylized internal chambers, valves, conduction tracks, and an adjacent stylized great-vessel/capillary alcove so all 22 `heart`-zone IDs are scannable cleanly.

---

## 1. Zone Bounds, Palette & Lighting
- **Cavity Dimensions & Scale:** `unitScale: 0.015` (`1` zone unit = `1.5 cm`). Central four-chamber cardiac atrium/ventricle complex (`~5–6` units wide) connected via open valvular passages into an ascending aortic arch alcove and capillary-bed showcase alcove.
- **Palette (`docs/art-bible.md §2.1`):**
  - Right-Side Venous Endocardium: `#7E263A` (deep burgundy-cobalt tint)
  - Left-Side Oxygenated Endocardium: `#C73642` / `#DE4854` (vibrant oxygenated crimson)
  - Valve Leaflets & Chordae Tendineae: `#F3E7DA` (pearlescent ivory collagen)
  - Conduction System (SA/AV/Purkinje): `#F2C96B` soft warm amber-gold tracks along endocardium
  - Exponential Fog (`ZoneScene.zoneFog`): `#29121B`

---

## 2. Spawn & Entrances
- **Current `classmate.json` Spawn:** `position: [0, 0.8, 0.8]`, `lookAt: [0, 0, 0]` (teleport zone in current graph).

---

## 3. Complete `anatomyId` Placement Table (22 Scannable Parts)

| `anatomyId` | System | Position inside zone | Notes / Geometry |
|---|---|---|---|
| `superior_vena_cava` | `circulatory` | Superior dorsal venous conduit entering `right_atrium` | Wide valveless cobalt-red inflow tube |
| `inferior_vena_cava` | `circulatory` | Inferior dorsal venous conduit entering `right_atrium` | Large venous portal below crista terminalis |
| `right_atrium` | `circulatory` | Right dorsal chamber wall & pectinate-muscle auricle | Deep burgundy chamber receiving SVC + IVC |
| `sinoatrial_node` | `circulatory` | Upper crista terminalis near `superior_vena_cava` ostium | Glowing amber-gold subepicardial pacemaker nodule |
| `atrioventricular_node` | `circulatory` | Posteroinferior interatrial septum (triangle of Koch) | Compact amber-gold relay node above tricuspid annulus |
| `tricuspid_valve` | `circulatory` | Right AV orifice between `right_atrium` and `right_ventricle` | 3 ivory-white semitranslucent leaflets open enough for flight |
| `right_ventricle` | `circulatory` | Crescentic thin-walled anterior-right chamber (`~4 mm` scaled wall) | Trabeculae carneae + moderator band bridge |
| `pulmonary_valve` | `circulatory` | Apex of RV infundibulum leading into `pulmonary_trunk` | 3 pocket-shaped semilunar cusps |
| `pulmonary_trunk` | `circulatory` | Wide bifurcating arterial trunk arching superiorly | Smooth elastic walls splitting left & right |
| `left_atrium` | `circulatory` | Smooth-walled posterior chamber fed by 4 pulmonary veins | Bright crimson oxygenated inflow |
| `mitral_valve` | `circulatory` | Left AV orifice between `left_atrium` and `left_ventricle` | 2 stout ivory leaflets (anterior & posterior) |
| `left_ventricle` | `circulatory` | Thick-walled conical chamber (`~3×` RV thickness) | Fine trabeculae + thick muscular apex |
| `papillary_muscles` | `circulatory` | Conical muscular pillars projecting from LV & RV floors | 2 stout left pillars, 3 smaller right pillars |
| `chordae_tendineae` | `circulatory` | Tensile pearlescent cords linking `papillary_muscles` to AV valve margins | Fan-like collagen strings (leave wide flight lanes!) |
| `purkinje_fibers` | `circulatory` | Subendocardial golden branching network lining LV & RV apex/walls | Glowing branching tracks ascending from apex to base |
| `aortic_valve` | `circulatory` | LV outflow tract below `ascending_aorta` | 3 cusps flanked by dilated sinuses of Valsalva |
| `ascending_aorta` | `circulatory` | Elastic arterial conduit rising from aortic root | Thick corrugated elastic wall |
| `coronary_arteries` | `circulatory` | Twin epicardial vessels arising just above `aortic_valve` sinuses | Viewed cleanly from translucent aortic window |
| `aortic_arch` | `circulatory` | Superior curving arch with **two canid primary branches** (long brachiocephalic + left subclavian!) | Visual comparative detail per `anatomy.json` |
| `systemic_arteriole` | `circulatory` | Tapering smooth-muscle-ringed alcove off distal `aortic_arch` | Smooth muscular resistance cuff |
| `capillary_bed` | `circulatory` | Open delicate crimson-to-violet microvascular mesh lattice beyond `systemic_arteriole` | Single-cell endothelial tubes scaled for `500 µm` Omnibus |
| `erythrocytes` | `circulatory` | Floating biconcave-disc red blood cells gliding slowly along lumen currents | Non-colliding (`_nocollide_` child collider or outer surface) |

- **Non-scannable meshes (`_` prefix):** `_heart_septum_core`, `_heart_pericardial_shell`, `_collision_bounds`.
