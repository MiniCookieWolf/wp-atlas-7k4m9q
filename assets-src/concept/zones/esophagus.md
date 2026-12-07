# Zone Reference Spec: `esophagus` (Esophagus)

- **Zone ID:** `esophagus`
- **Target GLB:** `public/models/linda/zones/esophagus.glb`
- **Primary System:** `digestive`
- **Minimap Region:** `thorax`
- **Image Assets (DRAFT — awaiting user credit OK):**
  - `assets-src/concept/zones/esophagus-mood.png`
  - `assets-src/concept/zones/esophagus-layout.png`

---

## 1. Zone Bounds, Palette & Lighting
- **Overall Cavity Dimensions:** Vertical-to-gentle-S-curved muscular corridor (`~7.0 m` Y-span from `+3.5` pharyngoesophageal junction down to `-3.5` esophagogastric junction; `~0.9–1.2 m` internal diameter with subtle star-shaped longitudinal mucosal folds).
- **Palette (`docs/art-bible.md §2.1`):**
  - Pale Squamous Esophageal Mucosa: `#E88B7D` / `#EAB0A2` (noticeably paler warm-peach than stomach mucosa so the Z-line contrast pops!)
  - Muscular Sphincters: `#C96559` (Terracotta Mucosa)
  - Accent / Peristaltic Specular: `#FFD2B8`
  - Exponential Fog: `#3D1D1A`
- **Lighting:** Soft warm vertical gradient from superior `+Y`, gentle pulsing warm ring highlight around the upper and lower sphincters, and soft depth fog hiding the distant curve.

---

## 2. Spawn, Entrances & Shared Tunnel Stretches (`PLAN.md §4.2`)
- **Default Spawn (`classmate.json`):** `position: [0, 2.5, 0]`, `lookAt: [0, -1.0, 0]`
- **Exits / Entrances:**
  - `esophagus_to_pharynx` → `pharynx` at `[0, 3.1, 0]`, `radius: 0.4`
  - `esophagus_to_stomach` → `stomach` at `[0, -3.2, 0.15]`, `radius: 0.45`, `maxBusScale: 0.25`
- **Shared Tunnel Stretches:**
  1. **`esophagus ↔ pharynx` (Upper Sleeve):** `0.75 m` diameter pleated circular vertical sleeve (`0.9 m` long from `Y = +3.5` to `+2.6`, centered at `[0, 3.1, 0]`), matching `pharynx_to_esophagus` identically.
  2. **`esophagus ↔ stomach` (Lower Esophagogastric Sleeve):** `0.85 m` diameter circular sleeve (`1.0 m` long from `Y = -2.7` to `-3.7`, centered at `[0, -3.2, 0.15]`), transitioning smoothly at the pale-to-coral Z-line into `stomach` top entry.

---

## 3. Complete `anatomyId` Placement Table (3 Scannable Parts)

| `anatomyId` | System | Position inside zone | Relative Size | Shape & Silhouette Notes |
|---|---|---|---|---|
| `upper_esophageal_sphincter` | `digestive` | Superior collar at `Y = +2.3` to `+2.7`, encircling the lumen | Thickened `1.0 m` muscular collar | Prominent pale-terracotta constricted muscular ring immediately below the pharynx sleeve |
| `esophageal_lumen` | `digestive` | Main shaft spanning `Y = +2.2` to `-2.3` | Long `4.5 m` fluted cylinder | Gently curved tubular wall sculpted with 6–8 smooth longitudinal mucosal pleats |
| `lower_esophageal_sphincter` | `digestive` | Inferior collar at `Y = -2.4` to `-2.9`, `Z = +0.15` | Thickened `1.1 m` junction ring | Tapered muscular pinch-ring marked by a crisp scalloped color boundary (Z-line transition to deep coral stomach) |

- **Non-scannable meshes (`_` prefix):** `_esophagus_sleeve_top`, `_esophagus_sleeve_bottom`, `_esophagus_peristalsis_guide`, `_collision_bounds`.

---

## 4. Planned Image Prompts (Draft — awaiting user credit OK)
1. **Mood View (`esophagus-mood.png`, 16:9):**
   > `Stylized Pixar-like 3D interior view looking straight down a luminous, vertically descending biological tunnel (the esophagus), warm science-museum aesthetic, zero gore. Pale warm-peach (#EAB0A2) and coral (#E88B7D) wet glossy stratified squamous mucosa sculpted into soft, continuous longitudinal folded pleats curving gently downward. A subtle muscular ring constricts slightly in the upper foreground, while far below a softly glowing scalloped color shift hints at the stomach entrance. Warm apricot specular highlights (#FFD2B8) and gentle terracotta depth fog (#3D1D1A). NO text, NO labels, NO arrows.`
2. **Cutaway Layout Sketch (`esophagus-layout.png`, 16:9):**
   > `Clean 3D longitudinal cutaway diagram of the esophagus tube standing vertically on a dark slate background (#1C2536). Half of the cylindrical wall is cleanly sliced away to show: straight cylindrical top entry sleeve, thickened muscular collar of the upper esophageal sphincter, long fluted internal mucosal pleats running down the central lumen, thickened lower esophageal sphincter ring with a wavy scalloped mucosal color transition, and straight bottom exit sleeve into the stomach. Crisp museum styling, even lighting, NO text, NO labels, NO arrows.`
