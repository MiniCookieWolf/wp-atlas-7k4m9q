# Zone Reference Spec: `lungs` (Lungs, Bronchioles & Alveoli)

- **Zone ID:** `lungs`
- **Target GLB:** `public/models/linda/zones/lungs.glb`
- **Primary System:** `respiratory` (with `muscular` diaphragm)
- **Minimap Region:** `thorax`
- **Image Assets (DRAFT — awaiting user credit OK):**
  - `assets-src/concept/zones/lungs-mood.png`
  - `assets-src/concept/zones/lungs-layout.png`

---

## 1. Zone Bounds, Palette & Lighting
- **Overall Cavity Dimensions:** Dual-scale thoracic chamber (`~4.6 m` X-width, `~4.0 m` Y-height from `+2.0` hilar entry down to `-1.9` domed diaphragm floor, `~3.2 m` Z-depth) featuring an open pleural/hilar overview cavern on one side seamlessly branching into a zoomed alveolar-sac grape-cluster showcase gallery (`busScale ~ 0.02–0.18`).
- **Palette (`docs/art-bible.md §2.1`):**
  - Airway & Alveolar Rose: `#F09CA8` / `#FFE0E6` (Airway Pink)
  - Visceral Pleura / Lobes: `#E891A0` glossy moist serosa
  - Capillary Wrap Hint: `#C73642` / `#3A6FB8` delicate glowing vessel net over alveoli
  - Diaphragm (`muscular`): `#B84C4C` (Striated Brick) + `#E2CFC9` (Central Trefoil Tendon)
  - Exponential Fog: `#3A1C24`
- **Lighting:** Soft warm museum dome light from superior `+Y`, glowing rosy-coral bounce through translucent alveolar walls (fake-SSS glow), and a subtle cool-crimson capillary rim tracing the alveolar clusters.

---

## 2. Spawn, Entrances & Shared Tunnel Stretches (`PLAN.md §4.2`)
- **Default Spawn (`classmate.json`):** `position: [0, 1.1, 0.8]`, `lookAt: [0, 0, -0.4]`
- **Exits / Entrances:**
  - `lungs_to_trachea` → `trachea` at `[0, 1.8, 0]`, `radius: 0.4`
- **Shared Tunnel Stretch — `lungs ↔ trachea` (Main Bronchial Entry Sleeve):**
  - **Shape & Cross-section:** Convergent bronchial entry sleeve (`0.9 m` vertical span around `Y = +1.4` to `+2.2`, centered at `[0, 1.8, 0]`), matching `trachea_to_lungs` identically.

---

## 3. Complete `anatomyId` Placement Table (8 Scannable Parts)

| `anatomyId` | System | Position inside zone | Relative Size | Shape & Silhouette Notes |
|---|---|---|---|---|
| `pulmonary_hilum` | `respiratory` | Upper-medial root gateway (`X = ±0.55`, `Y = +1.05`, `Z = -0.1`) | Medium (`0.9 m` bundle) | Recessed medial gateway framing bronchus + crimson artery + cobalt vein |
| `lobar_bronchus` | `respiratory` | Primary-to-secondary branching corridors (`X = ±0.8`, `Y = +0.75`, `Z = +0.1`) | Medium tubes (`0.45 m` OD) | Branching rose airway tubes with sparse cartilage plates & helical smooth-muscle bands |
| `terminal_bronchiole` | `respiratory` | Distal smooth-walled narrowing tubes (`X = ±1.05`, `Y = +0.15`, `Z = +0.25`) | Narrow tubes (`0.24 m` OD) | Smooth, cartilage-free tubular branches leading into acinar clusters |
| `respiratory_bronchiole` | `respiratory` | Transitional stems studded with early alveolar buds (`X = ±1.15`, `Y = -0.25`, `Z = +0.3`) | Fine stems (`0.22 m` OD) | Short branching passages dotted with single spherical alveolar outpouchings |
| `alveolar_sac` | `respiratory` | Hero grape-like translucent sac clusters (`X = ±1.2`, `Y = -0.65`, `Z = +0.4` and showcase cluster `[0, -0.35, -0.5]`) | Large hero cluster (`0.95 m` span) | Translucent, glowing airway-pink (`#FFE0E6`) bubble clusters wrapped in delicate red-blue capillary mesh |
| `lung_lobes` | `respiratory` | Outer sculpted right (3-lobe) & left (2-lobe + cardiac notch) pulmonary silhouettes framing lateral walls (`X = ±1.75`, `Y = +0.2`) | Large sculpted flanks | Smooth rounded lobar masses clearly separated by deep interlobar fissures |
| `visceral_pleura` | `respiratory` | Glossy outer translucent serosal sheen layer wrapping `lung_lobes` (`X = ±1.55`, `Y = +0.35`, `Z = +0.6`) | Thin outer wrap patch | Distinct ultra-glossy translucent serosal sheet bridging across lobe surfaces |
| `diaphragm` | `muscular` | Floor partition spanning `Y = -1.55` across `X = -1.9` to `+1.9` | Very large floor dome (`3.8 m` span) | Arched brick-red (`#B84C4C`) radial muscle dome with a pale `#E2CFC9` central trefoil tendon |

- **Non-scannable meshes (`_` prefix):** `_lungs_thoracic_backdrop`, `_lungs_sleeve_trachea`, `_surfactant_shimmer`, `_collision_bounds`.

---

## 4. Planned Image Prompts (Draft — awaiting user credit OK)
1. **Mood View (`lungs-mood.png`, 16:9):**
   > `Stylized Pixar-like 3D interior concept art inside a purely biological thoracic lung chamber, zero gore (NO walkways, NO railings, NO tiny people, NO architecture). Translucent glowing soft-rose (#F09CA8) and airway-pink (#FFE0E6) branching bronchial tubes taper into lush grape-like clusters of glowing, semi-translucent alveolar sacs wrapped delicately in fine red and blue capillary ribbons. Flanking the chamber are smooth glossy rose pulmonary lobes separated by crisp fissures, resting upon a sweeping dome-shaped floor of striated brick-red muscle (#B84C4C) with a pale pearlescent trefoil central tendon (#E2CFC9). Warm luminous fake-subsurface glow, gentle rose depth fog (#3A1C24), NO text, NO labels, NO arrows.`
2. **Cutaway Layout Sketch (`lungs-layout.png`, 16:9):**
   > `Clean 3D front cutaway architectural diagram of the lungs and diaphragm interior level layout on a dark slate background (#1C2536). Shows: top central bronchial entry sleeve, left and right medial pulmonary hila with airway and vessel roots, branching lobar bronchi tapering into cartilage-free terminal bronchioles, budded respiratory bronchioles, prominent grape-like alveolar sac clusters, outer fissured lung lobes wrapped in a glossy outer pleural layer, and the broad arched muscular diaphragm dome with central pale tendon forming the floor. Even lighting, NO text, NO labels, NO arrows.`
