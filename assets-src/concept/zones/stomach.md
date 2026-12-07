# Zone Reference Spec: `stomach` (Stomach)

- **Zone ID:** `stomach`
- **Target GLB:** `public/models/linda/zones/stomach.glb`
- **Primary System:** `digestive`
- **Minimap Region:** `abdomen`
- **Image Assets (DRAFT — awaiting user credit OK):**
  - `assets-src/concept/zones/stomach-mood.png`
  - `assets-src/concept/zones/stomach-layout.png`

---

## 1. Zone Bounds, Palette & Lighting
- **Overall Cavity Dimensions:** Sweeping J-shaped cavernous chamber (`~4.2 m` X-span from `-1.2` greater curvature to `+1.6` pylorus, `~3.8 m` Y-height from `+2.1` fundus dome down to `-1.4` antrum, `~2.4 m` Z-depth).
- **Palette (`docs/art-bible.md §2.1`):**
  - Gastric Columnar Mucosa: `#D97064` / `#C96559` (richer terracotta-coral than esophagus!)
  - Rugal Fold Highlights: `#E88B7D` / `#FFD2B8`
  - Pyloric Muscular Ring: `#B8584D`
  - Exponential Fog: `#3D1D1A`
- **Lighting:** Warm cathedral-like bounce from the superior cardia/fundus, soft amber-coral rim lighting tracing the meandering rugal ridges, and gentle shimmering mucosal highlights (avoiding harsh green/acid horror tones; keep a warm clean science-museum mood).

---

## 2. Spawn, Entrances & Shared Tunnel Stretches (`PLAN.md §4.2`)
- **Default Spawn (`classmate.json`):** `position: [0, 1.4, 0]`, `lookAt: [0, -0.5, 0]`
- **Exits / Entrances:**
  - `stomach_to_esophagus` → `esophagus` at `[-0.3, 1.9, 0]`, `radius: 0.4`
  - `stomach_to_small_intestine` → `small_intestine` at `[1.35, -0.9, 0]`, `radius: 0.4`, `maxBusScale: 0.22`
- **Shared Tunnel Stretches:**
  1. **`stomach ↔ esophagus` (Cardia Entry Sleeve):** `0.85 m` diameter circular vertical sleeve (`1.0 m` long centered at `[-0.3, 1.9, 0]`), matching `esophagus_to_stomach` identically.
  2. **`stomach ↔ small_intestine` (Pyloric Canal Sleeve):** `0.70 m` diameter smooth circular horizontal sleeve (`0.9 m` long extending along `+X` centered at `[1.35, -0.9, 0]`), ready to connect cleanly to `small_intestine` (`duodenum`).

---

## 3. Complete `anatomyId` Placement Table (6 Scannable Parts)

| `anatomyId` | System | Position inside zone | Relative Size | Shape & Silhouette Notes |
|---|---|---|---|---|
| `stomach_cardia` | `digestive` | Proximal collar encircling the esophageal orifice (`[-0.3, +1.55, 0]`) | Medium (`1.0 m` ring collar) | Distinct smoother pale-coral collar immediately below the scalloped Z-line junction |
| `stomach_fundus` | `digestive` | Superior-left domed vault above cardia level (`[-0.85, +1.75, 0]`) | Large (`1.6 m` dome) | Smooth rounded upper cupola with gentler, sparser folds |
| `stomach_body` | `digestive` | Central vertical-to-curving main chamber (`[0.0, +0.2, 0]`) | Very large (`2.2 m` wide) | Broad sweeping lesser (right/medial) and greater (left/lateral) curved walls |
| `gastric_rugae` | `digestive` | Raised tortuous ridges lining `stomach_body` & lesser curvature (`[0.0, -0.1, ±0.7]`) | Bold longitudinal folds (`0.15 m` tall) | Distinct, thick, wavy longitudinal mucosal folds plus straighter ridges along the lesser curvature |
| `pyloric_antrum` | `digestive` | Distal funneling chamber curving right (`[+0.65, -0.85, 0]`) | Medium-large (`1.3 m` wide) | Smoother, thick-walled muscular funnel tapering steadily toward the pylorus |
| `pyloric_sphincter` | `digestive` | Narrowed exit ring at `[+1.15, -0.9, 0]` before the duodenal sleeve | Compact muscular ring (`0.85 m` OD) | Pronounced, thick, glossy circular sphincter orifice separating stomach from small intestine |

- **Non-scannable meshes (`_` prefix):** `_stomach_outer_shell`, `_stomach_sleeve_cardia`, `_stomach_sleeve_pylorus`, `_gastric_fluid_shimmer`, `_collision_bounds`.

---

## 4. Planned Image Prompts (Draft — awaiting user credit OK)
1. **Mood View (`stomach-mood.png`, 16:9):**
   > `Stylized Pixar-like 3D interior concept art inside a grand J-shaped biological cavern (the stomach), warm science-museum aesthetic, zero gore. Rich warm terracotta-coral (#C96559) and peach (#E88B7D) wet glossy columnar mucosa sculpted into thick, undulating longitudinal ridges (gastric rugae) sweeping along the curved walls. High overhead on the left rises a softly lit domed ceiling (fundus), while to the lower right the chamber narrows into a smooth muscular funnel ending in a distinct circular muscular ring opening (pyloric sphincter). Warm apricot rim lighting (#FFD2B8), subtle golden shimmer on the floor, soft atmospheric depth fog (#3D1D1A). NO text, NO labels, NO arrows.`
2. **Cutaway Layout Sketch (`stomach-layout.png`, 16:9):**
   > `Clean 3D front cutaway architectural diagram of a J-shaped stomach interior zone on a dark slate background (#1C2536). Front wall cleanly sliced open to reveal: upper-left esophageal entry sleeve, cardia collar, upper domed fundus cupola, broad central gastric body lined with wavy longitudinal rugal folds (and straighter folds along the inner lesser curvature), funnel-shaped pyloric antrum curving right, thick circular pyloric sphincter ring, and straight horizontal exit sleeve to the duodenum. Crisp museum geometry, even studio lighting, NO text, NO labels, NO arrows.`
