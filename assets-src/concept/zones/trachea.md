# Zone Reference Spec: `trachea` (Trachea & Main Bronchi)

- **Zone ID:** `trachea`
- **Target GLB:** `public/models/linda/zones/trachea.glb`
- **Primary System:** `respiratory`
- **Minimap Region:** `thorax` (upper larynx spans `neck` → `thorax`)
- **Image Assets (DRAFT — awaiting user credit OK):**
  - `assets-src/concept/zones/trachea-mood.png`
  - `assets-src/concept/zones/trachea-layout.png`

---

## 1. Zone Bounds, Palette & Lighting
- **Overall Cavity Dimensions:** Vertical ribbed cylindrical airway descending to a Y-shaped bifurcation (`~5.8 m` Y-height from `+3.0` laryngeal inlet down to `-2.8` main bronchi; `~1.1 m` tracheal bore widening to `~1.6 m` across the carinal fork).
- **Palette (`docs/art-bible.md §2.1`):**
  - Respiratory Mucosa: `#F09CA8` (Soft Rose) / `#D16E80`
  - Hyaline Cartilage Rings (translucent through mucosa): `#C9D9E6` / `#EFE8D8`
  - Posterior Trachealis Muscle Band: `#B84C4C` / `#D9787E` (distinct dorsal striated texture)
  - Exponential Fog: `#3A1C24`
- **Lighting:** Cool airy highlight descending from the open glottis above (`+Y`), crisp specular catchlights along each C-ring arch, and warm directional glow illuminating the sharp sagittal keel of the carina below.

---

## 2. Spawn, Entrances & Shared Tunnel Stretches (`PLAN.md §4.2`)
- **Default Spawn (`classmate.json`):** `position: [0, 2.2, 0]`, `lookAt: [0, -1.0, 0]`
- **Exits / Entrances:**
  - `trachea_to_pharynx` → `pharynx` at `[0, 2.8, 0]`, `radius: 0.35`
  - `trachea_to_lungs` → `lungs` at `[0, -2.5, 0]`, `radius: 0.4`, `maxBusScale: 0.2`
- **Shared Tunnel Stretches:**
  1. **`trachea ↔ pharynx` (Laryngeal Inlet Sleeve):** `0.70 m` diameter rounded-triangular sleeve (`0.9 m` long from `Y = +3.1` to `+2.2`, centered at `[0, 2.8, 0]`), matching `pharynx_to_trachea` identically.
  2. **`trachea ↔ lungs` (Bronchial Entry Sleeve):** Paired-to-convergent main bronchus transition (`0.9 m` vertical span around `Y = -2.2` to `-3.0`, centered at `[0, -2.5, 0]`), matching `lungs_to_trachea` top entry identically.

---

## 3. Complete `anatomyId` Placement Table (7 Scannable Parts)

| `anatomyId` | System | Position inside zone | Relative Size | Shape & Silhouette Notes |
|---|---|---|---|---|
| `thyroid_cartilage` | `respiratory` | Uppermost laryngeal frame (`Y = +2.35` to `+2.75`) | Wide upper collar (`1.15 m` wide) | Shield-shaped hyaline cartilage collar visible through smooth upper laryngeal wall + complete cricoid ring just below |
| `vocal_folds` | `respiratory` | Paired horizontal folds at `Y = +2.05` (`X = ±0.26`, leaving a central `~0.42 m` glottal gap) | Crisp paired bands (`0.55 m` long) | Pale pearlescent V-shaped true vocal cords converging anteriorly (`+Z`), clearly distinct from surrounding rose mucosa |
| `trachea_lumen` | `respiratory` | Inner mucosal lining cylinder (`Y = +1.7` to `-1.6`, anterior/lateral walls) | Main shaft (`3.3 m` tall) | Glossy soft-rose ciliated mucosal lining with subtle shimmering mucociliary wave lines |
| `tracheal_cartilages` | `respiratory` | Series of ~12–14 raised C-shaped ribs wrapping anterior & lateral walls (`Y = +1.6` to `-1.5`, open at `-Z`) | Raised semicircular ribs (`0.08 m` thick) | Iconic pale pearl-blue/ivory C-rings clearly visible beneath the glossy rose mucosa |
| `trachealis_muscle` | `respiratory` | Flat-to-slightly-convex dorsal wall (`Z = -0.48`, `Y = +1.6` to `-1.5`) bridging the open C-ring gaps | Vertical strip (`0.42 m` wide × `3.1 m` tall) | Distinct longitudinally/transversely striated smooth-muscle band where cartilage rings stop |
| `carina_of_trachea` | `respiratory` | Central bifurcation keel at `Y = -1.85`, `[0, -1.85, 0]` | Hero ridge (`0.75 m` long Z) | Crisp, pale-ivory-rimmed sagittal keel splitting the airway cleanly into left and right bronchi |
| `main_bronchus` | `respiratory` | Left & right diverging tubes below the carina (`X = ±0.45`, `Y = -1.95` to `-2.6`) | Twin `0.62 m` tubes | Right bronchus slightly wider and steeper; supported by irregular cartilage plates |

- **Non-scannable meshes (`_` prefix):** `_trachea_sleeve_top`, `_trachea_sleeve_bottom`, `_cilia_motes`, `_collision_bounds`.

---

## 4. Planned Image Prompts (Draft — awaiting user credit OK)
1. **Mood View (`trachea-mood.png`, 16:9):**
   > `Stylized Pixar-like 3D interior view looking downward inside a luminous vertical airway tunnel (the trachea), warm science-museum aesthetic, zero gore. Glossy soft-rose (#F09CA8) and berry (#D16E80) wet mucosa supported by prominent, translucent pearl-ivory C-shaped cartilage rings wrapping the front and side walls. Along the back wall, a smooth flat strip of deeper pink striated muscle bridges the open ends of the C-rings. High above in soft backlight sit a pair of pale pearlescent V-shaped vocal folds, and deep below the tunnel splits cleanly across a crisp central keel ridge (carina) into two diverging bronchial passages. Soft rose depth fog (#3A1C24), NO text, NO labels, NO arrows.`
2. **Cutaway Layout Sketch (`trachea-layout.png`, 16:9):**
   > `Clean 3D front cutaway architectural diagram of the larynx, trachea, and main bronchi on a dark slate background (#1C2536). Front wall cleanly sliced open vertically to show: top laryngeal sleeve, shield-like upper cartilage collar, paired V-shaped pale vocal folds, cylindrical tracheal lumen with evenly stacked pale C-shaped cartilage rings and flat posterior trachealis muscle band on the back wall, sharp central carina bifurcation ridge, and left/right diverging main bronchi leading into the bottom exit sleeve. Even lighting, NO text, NO labels, NO arrows.`
