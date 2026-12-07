# Zone Reference Spec: `mouth` (Oral Cavity)

- **Zone ID:** `mouth`
- **Target GLB:** `public/models/linda/zones/mouth.glb`
- **Primary System:** `digestive`
- **Minimap Region:** `head`
- **Image Assets (DRAFT — awaiting user credit OK):**
  - `assets-src/concept/zones/mouth-mood.png`
  - `assets-src/concept/zones/mouth-layout.png`

---

## 1. Zone Bounds, Palette & Lighting
- **Overall Cavity Dimensions:** Elongated canid oral vault (`~5.2 m` Z-depth from `+2.6` rostral labial vestibule to `-2.6` faucial isthmus, `~2.4 m` X-width tapering rostrally, `~1.8 m` Y-height; built at interior zone scale where `busScale ~ 0.25–0.35` feels like flying inside a warm vaulted cavern).
- **Palette (`docs/art-bible.md §2.1`):**
  - Primary Mucosa: `#E88B7D` (Warm Peach-Coral)
  - Secondary / Gingiva & Rugae: `#C96559` (Terracotta Mucosa)
  - Enamel / Dentin: `#F8F4EC` / `#E8DFC8`
  - Accent / Salivary Specular: `#FFD2B8`
  - Exponential Fog (`FogExp2`): `#3D1D1A`
- **Materials:** Wet mucosa (`roughness: 0.22`, `clearcoat: 0.65`), Tooth enamel (`roughness: 0.16`, `clearcoat: 0.75`), Striated tongue muscle (`roughness: 0.48`, `clearcoat: 0.15`).
- **Lighting:** Warm hemisphere (`#FFD2B8` sky / `#3D1D1A` ground), soft directional oral-entrance key light shining from `+Z` (the open lips), subtle cool rim from `-Z` fauces.

---

## 2. Spawn, Entrances & Shared Tunnel Stretches (`PLAN.md §4.2`)
- **Default Spawn (`classmate.json`):** `position: [0, 0.1, 1.8]`, `lookAt: [0, 0, -1.5]`
- **Exits / Entrances:**
  - `mouth_to_exterior` → `exterior` at `[0, 0.1, 2.5]`, `radius: 0.45`
  - `mouth_to_pharynx` → `pharynx` at `[0, 0.05, -2.4]`, `radius: 0.5`, `maxBusScale: 0.3`
- **Shared Tunnel Stretch — `exterior ↔ mouth` (Labial / Oral Entrance Funnel):**
  - **Shape & Cross-section:** Rounded horizontal oval (`1.2 m` wide × `0.85 m` tall) framed by `_mouth_entrance_funnel`.
  - **Length & Span:** `0.9 m` straight axial sleeve from `Z = +2.6` to `+1.7` (matches exterior open-mouth funnel in `C3.0`).
  - **Lighting & Material:** Warm peach-coral wet mucosa (`#E88B7D`, `roughness: 0.24`), smooth gradient fade into warm exterior daylight at `+Z`.
- **Shared Tunnel Stretch — `mouth ↔ pharynx` (Faucial Isthmus Sleeve):**
  - **Shape & Cross-section:** Smooth arched ovoid tunnel (`1.1 m` wide × `0.95 m` tall, flat ventral tongue-base floor, smooth soft-palate arch above) — **must match `pharynx` entry sleeve identically**.
  - **Length & Span:** `1.0 m` straight Z-aligned sleeve (`Z = -2.0` to `-3.0` in `mouth`, corresponding to `Z = +1.7` to `+0.7` in `pharynx`, centered at `Y = 0.05`).
  - **Lighting & Material:** Muted terracotta-peach mucosa (`#D47568`, `roughness: 0.22`), neutral warm fog `#3D1D1A` with zero abrupt props inside the `1.0 m` swap window.

---

## 3. Complete `anatomyId` Placement Table (17 Scannable Parts)
All scannable meshes MUST be named identically to the `anatomyId` below; non-scannable walls/props use leading `_`.

| `anatomyId` | System | Position inside zone | Relative Size | Shape & Silhouette Notes |
|---|---|---|---|---|
| `lips` | `digestive` | Anterior portal framing `Z = +2.3` to `+2.6`, upper & lower arch | Large (`1.6 m` wide rim) | Rounded musculomembranous labial folds framing the entrance |
| `oral_vestibule` | `digestive` | Lateral cheek corridors (`X = ±0.95`, `Z = +1.6` to `-0.8`) | Long curved troughs | Smooth buccal mucosal wall shelves outside the dental arches |
| `gingiva` | `digestive` | Upper & lower alveolar ridges (`Z = +2.0` to `-1.4`, `X = ±0.65`) | Continuous horseshoe collar | Scalloped mucoperiosteum collars hugging each tooth neck |
| `parotid_duct_papilla` | `digestive` | Right & left buccal mucosa opposite upper P4 (`X = ±1.05`, `Y = +0.2`, `Z = -0.35`) | Small (`0.14 m` diameter) | Distinct raised mucosal papilla with central pinhole dimple |
| `incisor_tooth` | `digestive` | Rostral arcade apex (`Z = +1.85` to `+2.05`, upper & lower, 6 per arch) | Small-medium (`0.18 m` tall) | Chisel-crowned anterior teeth with subtle spacing |
| `canine_tooth` | `digestive` | Anterolateral corners (`X = ±0.48`, `Z = +1.45`, upper & lower) | Tall hero landmark (`0.42 m` tall) | Prominent conical recurved fangs; clear flight clearance between left/right |
| `premolar_tooth` | `digestive` | Mid-lateral arcade (`X = ±0.58`, `Z = +0.9` to `0.0`, P1–P3) | Medium (`0.22 m` tall) | Multi-cusped compressed triangular crowns |
| `carnassial_tooth` | `digestive` | Posterior-mid lateral arcade (`X = ±0.68`, `Z = -0.35`, upper P4 / lower M1) | Large hero landmark (`0.38 m` long) | Broad blade-like shearing crown pair; prominent focal silhouette |
| `molar_tooth` | `digestive` | Caudal arcade (`X = ±0.72`, `Z = -0.9` to `-1.3`) | Medium-broad (`0.26 m` wide) | Broad multi-cusped crushing basins |
| `tooth_enamel` | `digestive` | Glossy outer crown cap layer on representative hero teeth (canine/carnassial cap) | Thin outer crown shell | Ultra-glossy `#F8F4EC` outer enamel cap distinct from cervical gingiva |
| `tongue_apex` | `digestive` | Floor, rostral 1/3 (`Z = +1.5` to `+0.7`, `Y = -0.38`) | Medium (`0.55 m` wide) | Tapered, gently upturned rounded anterior tongue tip |
| `tongue_body` | `digestive` | Floor, middle-to-caudal 2/3 (`Z = +0.7` to `-1.6`, `Y = -0.32`) | Very large (`0.85 m` wide) | Broad muscular dorsal mound with shallow median sulcus |
| `filiform_papillae` | `digestive` | Dorsal surface patch on `tongue_body` (`Z = +0.8` to `-0.8`, `Y = -0.22`) | Raised texture patch (`0.6 × 1.2 m`) | Distinct cluster of fine caudally-angled conical surface ridges |
| `vallate_papillae` | `digestive` | Posterior dorsal tongue in a V-row (`Z = -1.25` to `-1.55`, `Y = -0.22`, 4–6 domes) | Small-medium (`0.12 m` domes) | Prominent dome papillae each ringed by a crisp circular moat trench |
| `lingual_frenulum` | `digestive` | Ventral midline beneath `tongue_apex` (`X = 0`, `Y = -0.58`, `Z = +1.1`) | Thin midline fold (`0.25 m`) | Crisp vertical mucosal web connecting ventral tongue to mouth floor |
| `hard_palate` | `digestive` | Roof vault (`Y = +0.72`, `Z = +1.7` to `-1.2`) | Wide arched ceiling | Rigid pale-pink keratinized vaulted roof with central incisive papilla |
| `palatine_rugae` | `digestive` | Transverse ridges across the `hard_palate` (`Y = +0.66`, `Z = +1.5` to `-0.8`) | 8–10 transverse ribs | Distinct scalloped transverse ridges running along the canid hard palate |

- **Non-scannable meshes (`_` prefix):** `_mouth_mucosa_shell`, `_mouth_entrance_funnel`, `_fauces_tunnel_sleeve`, `_tongue_base_filler`, `_collision_bounds`.

---

## 4. Planned Image Prompts (Draft — awaiting user credit OK)
1. **Mood View (`mouth-mood.png`, 16:9):**
   > `Stylized Pixar-like 3D interior environment concept art looking down the inside of an anthropomorphic red fox's wide open oral cavity, clean purely biological anatomical environment (NO boardwalks, NO railings, NO tiny people, NO furniture). Warm peach-coral (#E88B7D) and terracotta (#C96559) wet glossy mucosa with soft subsurface-like glow. Along the arched ceiling: a pale pink hard palate crossed by prominent curved transverse palatine rugae ridges, ending posteriorly in a smooth curved soft-palate arch with NO hanging uvula. Along the floor: an unbroken broad velvety-pink muscular tongue with fine dorsal texture and a V-shaped row of dome papillae at the back. Flanking left and right walls: clean glossy ivory-white heterodont canid teeth including prominent conical fangs at the front and large blade-like carnassial teeth mid-way back, anchored in healthy pink gums. Soft golden-peach light streaming from behind the camera, warm atmospheric depth fog (#3D1D1A) toward the rounded arch leading to the throat. Zero gore, NO text, NO labels, NO arrows, NO UI.`
2. **Cutaway Layout Sketch (`mouth-layout.png`, 16:9):**
   > `Clean 3D architectural cutaway diorama diagram (sagittal + top-down isometric cutaway) of the oral cavity interior level layout on a dark slate studio background (#1C2536). Shows the rounded peach-coral mucosal vault (#E88B7D) cut open cleanly on one side to reveal: front oval lip entrance tunnel on the left, upper and lower dental arches with incisors, large canines, premolars, carnassials, and molars, ribbed hard palate roof above, curved tongue mound with ventral frenulum below, small raised buccal papilla on the cheek wall, and a straight cylindrical exit sleeve on the right leading into the pharynx. Clean readable geometric forms, even studio lighting, NO text, NO numbers, NO labels, NO leader lines.`
