# Zone Reference Spec: `nasal_cavity` (Nasal Cavity)

- **Zone ID:** `nasal_cavity`
- **Target GLB:** `public/models/linda/zones/nasal_cavity.glb`
- **Primary System:** `respiratory` (with `nervous` olfactory structures)
- **Minimap Region:** `head`
- **Image Assets (DRAFT — awaiting user credit OK):**
  - `assets-src/concept/zones/nasal_cavity-mood.png`
  - `assets-src/concept/zones/nasal_cavity-layout.png`

---

## 1. Zone Bounds, Palette & Lighting
- **Overall Cavity Dimensions:** Elongated canid rostral dual-corridor chamber (`~4.6 m` Z-depth from `+2.3` rhinarium/nostrils to `-2.3` choanae, `~1.9 m` X-width split down `X = 0` by the nasal septum, `~1.5 m` Y-height).
- **Palette (`docs/art-bible.md §2.1`):**
  - Respiratory Turbinate Mucosa: `#F09CA8` (Soft Rose) / `#D16E80` (Alveolar Berry)
  - Rhinarium Frame: `#2D2628` (dark slate-charcoal external portal rim)
  - Olfactory Epithelium & Vomeronasal Accent (`nervous`): `#F2D15B` (warm golden-amber mucosal shimmer on dorsal ethmoturbinates!)
  - Exponential Fog: `#3A1C24`
- **Lighting:** Cool daylight filtering through `+Z` nostril slits, warm rose vascular bounce across the coiled maxilloturbinates, and a soft golden-myelin glow (`#FFF3A8`) highlighting the dorsal olfactory recess.

---

## 2. Spawn, Entrances & Shared Tunnel Stretches (`PLAN.md §4.2`)
- **Default Spawn (`classmate.json`):** `position: [0, 0.05, 1.5]`, `lookAt: [0, 0, -1.5]` (note: keep flight lanes clear through both left and right nasal fossae, e.g., `X = ±0.45`)
- **Exits / Entrances:**
  - `nasal_to_exterior` → `exterior` at `[0, 0.05, 2.2]`, `radius: 0.35`
  - `nasal_to_pharynx` → `pharynx` at `[0, -0.1, -2.0]`, `radius: 0.4`
- **Shared Tunnel Stretches:**
  1. **`exterior ↔ nasal_cavity` (Nostril / Vestibular Funnel):** Rounded paired-to-merged entry sleeve (`0.8 m` span across `Z = +2.3` to `+1.7`), dark rhinarium rim transitioning to pale squamous vestibule.
  2. **`nasal_cavity ↔ pharynx` (Choanal / Nasopharyngeal Sleeve):** `0.95 × 0.75 m` rounded-rectangular arch (`0.9 m` long from `Z = -1.6` to `-2.5`, centered at `[0, -0.1, -2.0]`), matching `pharynx_to_nasal` identically.

---

## 3. Complete `anatomyId` Placement Table (7 Scannable Parts)

| `anatomyId` | System | Position inside zone | Relative Size | Shape & Silhouette Notes |
|---|---|---|---|---|
| `rhinarium` | `respiratory` | External anterior entry rim at `Z = +2.25` | Medium (`1.1 m` collar) | Dark pigmented `#2D2628` textured pad framing the paired comma-shaped nostril portals |
| `nasal_vestibule` | `respiratory` | Anterior dilated entry chamber (`Z = +1.6` to `+2.1`, `X = ±0.4`) | Medium (`0.75 m` alcoves) | Smooth pale-rose squamous entry chambers with curved alar cartilage wall ridges |
| `nasal_septum` | `respiratory` | Vertical sagittal partition along `X = 0` (`Z = +1.7` to `-1.6`, stopping clear of spawn `[0, 0.05, 1.5]` or parting cleanly behind `+1.35`) | Long thin median wall (`0.14 m` thick) | Crisp smooth median divider; leave `Z > +1.4` open at vestibule confluence so spawn isn't inside the wall! |
| `nasal_conchae` | `respiratory` | Lateral walls projecting inward (`X = ±0.35` to `±0.85`, `Z = +1.1` to `-0.9`) | Large intricate scrolls | Distinct multi-layered canid spiral maxilloturbinates (ventral) & dorsal nasoturbinate shelves; preserve clear flight lanes |
| `olfactory_epithelium` | `nervous` | Dorsal caudal recess & caudal ethmoturbinates (`Y = +0.42` to `+0.7`, `Z = -0.5` to `-1.5`) | Medium-large dorsal dome | Warm golden-rose ribbed roof distinct from pink respiratory turbinates below |
| `vomeronasal_organ` | `nervous` | Paired ventral tubes flanking base of `nasal_septum` (`X = ±0.16`, `Y = -0.45`, `Z = +1.2` to `+0.2`) | Small paired cylinders (`0.18 m` OD) | Twin slender amber-tinted tubes along the floor beside the septum |
| `paranasal_sinuses` | `respiratory` | Upper lateral/dorsal alcoves opening off dorsal meatus (`X = ±0.75`, `Y = +0.52`, `Z = -0.4` to `-1.2`) | Paired vaulted pockets | Distinct smooth echoey dome alcoves with rounded ostium openings above the conchae |

- **Non-scannable meshes (`_` prefix):** `_nasal_outer_shell`, `_nasal_sleeve_front`, `_nasal_sleeve_choana`, `_collision_bounds`.

---

## 4. Planned Image Prompts (Draft — awaiting user credit OK)
1. **Mood View (`nasal_cavity-mood.png`, 16:9):**
   > `Stylized Pixar-like 3D interior concept art inside an elongated canid nasal cavity corridor, warm science-museum aesthetic, zero gore. Soft rose-pink (#F09CA8) and berry (#D16E80) wet glossy mucosa. A smooth vertical midline septum divides the space into twin mirror corridors. Along the outer walls, elaborate spiraled scroll-like turbinate shelves curl gracefully like delicate living coral while leaving a clear central flight path. High along the back ceiling, golden-amber tinted olfactory folds (#F2D15B) glow softly, and along the lower septum base sit a pair of slender amber tubular ridges. Soft rose depth fog (#3A1C24), NO text, NO labels, NO arrows.`
2. **Cutaway Layout Sketch (`nasal_cavity-layout.png`, 16:9):**
   > `Clean 3D top-down isometric cutaway architectural diagram of an elongated red-fox nasal cavity level layout on a dark slate background (#1C2536). Roof sliced away cleanly to show: dark textured rhinarium entry rim on the left, paired anterior vestibule pockets, central sagittal nasal septum dividing left and right airways, intricately scrolled lateral maxilloturbinate shelves, golden-highlighted dorsal-rear olfactory ethmoturbinate recess, small paired floor tubes along the septum base, upper lateral sinus pockets, and rear choanal exit sleeve on the right. Even lighting, NO text, NO labels, NO arrows.`
