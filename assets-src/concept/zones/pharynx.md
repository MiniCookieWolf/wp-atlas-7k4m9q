# Zone Reference Spec: `pharynx` (Pharynx)

- **Zone ID:** `pharynx`
- **Target GLB:** `public/models/linda/zones/pharynx.glb`
- **Primary System:** `digestive` (shared aerodigestive crossroads with `respiratory` + `lymphatic`)
- **Minimap Region:** `neck`
- **Image Assets (DRAFT — awaiting user credit OK):**
  - `assets-src/concept/zones/pharynx-mood.png`
  - `assets-src/concept/zones/pharynx-layout.png`

---

## 1. Zone Bounds, Palette & Lighting
- **Overall Cavity Dimensions:** Vertical-to-angled 3-tier crossroads vault (`~4.8 m` tall Y from `+2.4` nasopharynx down to `-2.1` esophageal/laryngeal split, `~1.8 m` X-width, `~2.4 m` Z-depth).
- **Palette (`docs/art-bible.md §2.1`):**
  - Oropharynx / Laryngopharynx Mucosa: `#E88B7D` / `#C96559` (Digestive Peach-Terracotta)
  - Nasopharynx & Epiglottis Highlight: `#F09CA8` (Respiratory Soft Rose)
  - Palatine Tonsils (`lymphatic`): `#74B87E` subtle sage-rose tint / pale lymphoid crypts
  - Exponential Fog: `#3A1C24`
- **Lighting:** Soft warm-peach light from the oral entry (`+Z`), cool airy rose light descending from the superior nasopharynx (`+Y`), and subtle rim glow outlining the epiglottis edge and dual exits below.

---

## 2. Spawn, Entrances & Shared Tunnel Stretches (`PLAN.md §4.2`)
- **Default Spawn (`classmate.json`):** `position: [0, 1.2, 0.9]`, `lookAt: [0, -0.4, -0.2]`
- **Exits / Entrances:**
  - `pharynx_to_mouth` → `mouth` at `[0, 1.35, 1.4]`, `radius: 0.45`
  - `pharynx_to_nasal` → `nasal_cavity` at `[0, 2.1, 0.6]`, `radius: 0.4`, `maxBusScale: 0.25`
  - `pharynx_to_esophagus` → `esophagus` at `[0, -1.8, -0.25]`, `radius: 0.4`, `maxBusScale: 0.25`
  - `pharynx_to_trachea` → `trachea` at `[0, -1.6, 0.35]`, `radius: 0.35`, `maxBusScale: 0.22`
- **Shared Tunnel Stretches (4 exact boundary sleeves):**
  1. **`pharynx ↔ mouth` (Faucial Isthmus):** Identical `1.1 × 0.95 m` arched ovoid sleeve (`1.0 m` long along `+Z` centered at `[0, 1.35, 1.4]`, matching `mouth` exit `[0, 0.05, -2.4]` via zone local transform).
  2. **`pharynx ↔ nasal_cavity` (Choanal / Nasopharyngeal Sleeve):** Rounded-rectangular arch (`0.95 m` wide × `0.75 m` tall, `0.9 m` long angled up-forward along `[0, +2.1, +0.6]`), soft rose-coral mucosa `#E68C96`.
  3. **`pharynx ↔ esophagus` (Pharyngoesophageal / UES Sleeve):** Collapsible star-pleated circular tube (`0.75 m` diameter, `0.9 m` long extending downward at `[0, -1.8, -0.25]`), terracotta-peach `#C96559`, matching top of `esophagus` identically.
  4. **`pharynx ↔ trachea` (Laryngeal Inlet Sleeve):** Rigid rounded-triangular airway tube (`0.70 m` diameter, `0.9 m` long descending anteriorly at `[0, -1.6, +0.35]`), soft rose `#F09CA8`, matching top of `trachea` identically.

---

## 3. Complete `anatomyId` Placement Table (6 Scannable Parts)

| `anatomyId` | System | Position inside zone | Relative Size | Shape & Silhouette Notes |
|---|---|---|---|---|
| `soft_palate` | `digestive` | Anterior roof separating nasopharynx above from oropharynx below (`Y = +1.55`, `Z = +0.8` to `0.0`) | Wide arched curtain (`1.3 m` wide) | Smooth fibromuscular arch ending in a smooth caudal free border (**no uvula** per canid NAV!) |
| `nasopharynx` | `respiratory` | Upper vault above `soft_palate` (`Y = +1.7` to `+2.2`, `Z = +0.4` to `-0.4`) | Spacious upper chamber | Domed ciliated vault with paired lateral auditory (Eustachian) tube orifices |
| `oropharynx` | `digestive` | Mid-level central chamber behind oral entry (`Y = +0.5` to `+1.4`, `Z = +0.6` to `-0.4`) | Main central cavern | Smooth curved dorsal & lateral pharyngeal constrictor walls |
| `palatine_tonsil` | `lymphatic` | Left & right lateral tonsillar fossae (`X = ±0.72`, `Y = +1.05`, `Z = +0.55`) | Medium ovoids (`0.32 m` tall) | Distinct pitted/crypt-textured ovoid cushions between anterior & posterior pillars |
| `laryngopharynx` | `digestive` | Lower chamber behind epiglottis (`Y = -0.3` to `-1.4`, `Z = -0.2` to `-0.5`) | Funneling lower vault | Paired smooth lateral piriform recesses flanking the laryngeal prominence |
| `epiglottis` | `respiratory` | Anteroinferior midline projecting upward toward `soft_palate` edge (`X = 0`, `Y = -0.65`, `Z = +0.25`) | Prominent hero flap (`0.55 m` tall) | Leaf-shaped curved cartilage flap with glossy mucosa, clearly guarding the anterior tracheal inlet |

- **Non-scannable meshes (`_` prefix):** `_pharynx_outer_shell`, `_sleeve_mouth`, `_sleeve_nasal`, `_sleeve_esophagus`, `_sleeve_trachea`, `_collision_bounds`.

---

## 4. Planned Image Prompts (Draft — awaiting user credit OK)
1. **Mood View (`pharynx-mood.png`, 16:9):**
   > `Stylized Pixar-like 3D interior concept art inside a spacious vertical biological crossroads chamber (the pharynx), warm science-museum aesthetic, zero gore. Warm peach-coral (#E88B7D) and rose (#F09CA8) wet glossy mucosa with soft ambient glow. Overhead, a smooth arched fibromuscular curtain (soft palate with a clean smooth curved edge, NO hanging uvula) divides an airy upper chamber from the main vault. On the left and right side walls sit paired ovoid textured mucosal cushions in muted rose-sage. Below in the foreground, a graceful leaf-shaped elastic cartilage flap (epiglottis) rises cleanly between two rounded descending tunnels—an anterior airway portal tinted soft rose and a posterior pleated digestive portal tinted warm peach. Soft depth fog (#3A1C24), NO text, NO labels, NO arrows.`
2. **Cutaway Layout Sketch (`pharynx-layout.png`, 16:9):**
   > `Clean 3D sagittal cutaway architectural diagram of a multi-level pharyngeal crossroads chamber on a dark slate background (#1C2536). Shows four clean tubular entrance/exit sleeves: upper-front nasal sleeve, mid-front oral sleeve, lower-front trachea sleeve, and lower-rear esophagus sleeve. Inside the cutaway vault: curved upper soft palate shelf (smooth edge, no uvula), pitted lateral tonsil cushion on the far wall, lateral piriform gutter channels, and the prominent leaf-shaped epiglottis standing before the front lower airway exit. Clean stylized geometry, even lighting, NO text, NO labels, NO arrows.`
