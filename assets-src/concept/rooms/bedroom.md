# Room Reference Spec: `bedroom` (Bedroom — `sleeping`)

- **Scenario ID:** `sleeping`
- **Target GLB:** `public/models/rooms/bedroom.glb`
- **Triangle Budget:** ≤25,000 tris (`docs/art-bible.md §5.3`)
- **Image Sheet (DRAFT — awaiting user credit OK):** `assets-src/concept/rooms/bedroom.png`

---

## 1. Furniture Dimensions & Fit to Linda (`C1.5`)
- **Linda's Pose (`pose_sleeping`):** Curled on her left side facing `+X`, head resting on the pillow (`lip front [0.32, 0.67, -0.68]`, head top `[0.26, 0.67, -0.97]`).
- **Fitted Props (`docs/HANDOFF.md C1.5`):**
  - **Bed / Mattress Top & Pillow:** Fitted directly under Linda's curled sleeping height (`mattress top ~Y = 0.50 m`, soft cream pillow cradling her head at `Y ≈ 0.56–0.67 m`, `Z ≈ -0.85`).
  - **Folded Patchwork Quilt:** Folded cleanly at the foot of the bed (`Z > +0.3`) in slate-blue & amber-ochre (`#344259`, `#D98C3E`, `#F4ECE0`) so it never clips Linda's curled tail or legs.
  - **Bedside Table & Nightlight:** Warm wood nightstand (`X ≈ -0.85`, `Z ≈ -0.9`) holding a soft glowing amber star/planet nightlight (`#FFC982`), plus tall curtained window casting gentle moonlight.
- **Bus Spawn (`classmate.json`):** `position: [0.7, 0.95, 0.85]`, `lookAt: [0, 0.65, 0]`.

---

## 2. Palette & Lighting (`docs/art-bible.md §3.1, §5.3`)
- **Palette:** Warm walnut/honey wood bedframe (`#8A5E3B`), soft cream sheets & pillow (`#F4ECE0`), slate-blue & amber quilt (`#344259`, `#E89B2D`), muted twilight-indigo bedroom walls (`#3C4A6B`), soft sage-gray curtains.
- **Lighting:** Cool serene moonlight key (`#9BB8EB`, ~7000K) angling through the window, deep indigo shadow fill (`#343E66`), and warm bedside nightlight bounce (`#FFC982`) illuminating Linda's face and pillow gently.

---

## 3. Planned Image Prompt (Draft — awaiting user credit OK)
- **Combined Sheet (`bedroom.png`, 16:9):**
  > `Stylized Pixar-like 3D environment concept sheet for a tranquil moonlit university student bedroom, split cleanly into two panels side-by-side on a dark slate border (#1C2536): Left large panel (2/3 width) shows a serene night-time eye-level mood view of a cozy honey-wood single bed with soft cream sheets, a plump pillow at the headboard, and a slate-blue and amber patchwork quilt folded neatly at the foot of the bed. Beside the headboard sits a small wooden nightstand with a warm glowing amber planet-shaped nightlight (#FFC982), while cool blue moonlight (#9BB8EB) filters through soft sheer window drapes across twilight-indigo walls (#3C4A6B). Right panel (1/3 width) shows a clean top-down architectural floorplan sketch showing the bed, pillow, folded quilt, nightstand, and window wall. Warm animation studio aesthetic, NO characters, NO text, NO labels, NO numbers, NO watermarks.`
