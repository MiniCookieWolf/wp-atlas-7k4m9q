# Zone Reference Spec: `hepatobiliary` (Liver, Gallbladder & Pancreas)

- **Zone ID:** `hepatobiliary`
- **Target GLB:** `public/models/linda/zones/hepatobiliary.glb`
- **Primary System:** `digestive` (with `pancreatic_islets` as `endocrine`)
- **Minimap Region:** `abdomen`
- **Written Blueprint (for Claude `C3.2`):** Uses Couinaud segments `II–IX` fitted in `linda_anatomy_fit.blend` (`assets-src/zones/linda_anatomy_fit.md`), styled as a flyable stylized cutaway chamber linking hepatic lobules, biliary tree, and pancreatic ducts.

---

## 1. Zone Bounds, Palette & Lighting
- **Cavity Dimensions & Scale:** `unitScale: 0.012` (`1` zone unit = `1.2 cm`, smaller vessel/duct flight scale matching `maxBusScale: 0.14`).
- **Palette (`docs/art-bible.md §2.1`):**
  - Hepatic Parenchyma: `#8E3A36` / `#A84C44` (rich mahogany-coral)
  - Gallbladder & Bile Ducts (`system: "digestive"`): `#4A8E56` / `#C4B844` (olive-emerald biliary tint)
  - Exocrine Pancreas (`system: "digestive"`): `#E6B87A` (warm golden lobulated acini)
  - Pancreatic Islets (`system: "endocrine"`): `#D98C3E` / glowing warm amber vascularized clusters (distinguishes endocrine islets visually!)
  - Exponential Fog (`ZoneScene.zoneFog`): `#3D1D1A`

---

## 2. Spawn, Entrances & Shared Tunnel Stretches (`PLAN.md §4.2`)
- **Current `classmate.json` Spawn:** `position: [0, 0.6, 1.2]`, `lookAt: [0, 0, -0.4]` (update from `zones_config.json` on Blender export).
- **Exits / Entrances:**
  - `hepatobiliary_to_small_intestine` → `small_intestine` at `[-0.3, -1.1, 0.2]`, `radius: 0.3`
- **Shared Tunnel Stretches:**
  1. **`hepatobiliary ↔ small_intestine` (Common Biliary Sleeve):** `0.4` unit diameter circular duct (`0.8` units long) matching `small_intestine_to_hepatobiliary`.

---

## 3. Complete `anatomyId` Placement Table (7 Scannable Parts)

| `anatomyId` | System | Position inside zone | Relative Size | Shape & Silhouette Notes |
|---|---|---|---|---|
| `liver_lobes` | `digestive` | Vast arching mahogany dome filling superior/left-to-right ceiling | Spanning `~5.0` units overhead | Smooth lobulated hepatic ceiling divided by falciform/segmental clefts |
| `hepatic_lobule` | `digestive` | Exposed cutaway hexagonal array along inferior liver face | `~1.0` unit stylized hexagonal prisms | Clean museum-style hexagonal cords radiating around a central vein lumen |
| `portal_triad` | `digestive` | Three-vessel corner clusters framing `hepatic_lobule` corners | Clustered branches (`~0.15` unit tubes) | Distinct triad: blue portal venule, bright red hepatic arteriole, olive bile ductule |
| `gallbladder` | `digestive` | Pear-shaped green-tinted sac tucked beneath inferior right hepatic margin | `~1.4` unit pear-shaped chamber | Finely honeycombed velvety mucosa visible through an open fundic window |
| `common_bile_duct` | `digestive` | Confluent tubular channel descending from cystic/hepatic ducts to exit sleeve | `~2.2` unit olive-tinted duct | Spiral mucosal folds proximally narrowing into the duodenal exit tunnel |
| `pancreas_exocrine` | `digestive` | Lobulated golden-amber head & body nestled inferomedially beside entry | `~2.5` unit cobblestone-lobulated gland | Grape-like acinar clusters draining into central white-cream pancreatic duct |
| `pancreatic_islets` | `endocrine` | Scattered glowing amber endocrine cell islands embedded within `pancreas_exocrine` | `~0.25–0.35` unit vascularized nodules | Distinct rounded endocrine micro-organs highlighted warm `#D98C3E` |

- **Non-scannable meshes (`_` prefix):** `_hb_sleeve_duodenal`, `_hb_portal_backdrop`, `_collision_bounds`.
