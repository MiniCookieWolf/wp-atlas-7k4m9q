# Room Reference Spec: `cafeteria` (Cafeteria)

- **Scenario ID:** `cafeteria`
- **Target GLB:** `public/models/rooms/cafeteria.glb`
- **Triangle Budget:** ≤25,000 tris (`docs/art-bible.md §5.3`)
- **Image Sheet (DRAFT — awaiting user credit OK):** `assets-src/concept/rooms/cafeteria.png`

---

## 1. Furniture Dimensions & Fit to Linda (`C1.5`)
- **Linda's Pose (`pose_cafeteria`):** Seated upright eating a sandwich (`hand/sandwich` near mouth; lip front `[-0.02, 0.90, 0.27]`, head top `Y ≈ 1.18 m`).
- **Fitted Props (`docs/HANDOFF.md C1.5`):**
  - **Stool / Chair Seat Top:** `Y = 0.40 m` (positioned cleanly beneath Linda's pelvis/thighs at `Z ≈ -0.05`).
  - **Birch Tabletop Top Surface:** `Y = 0.58 m` (in front of Linda at `Z ≈ +0.35`, extending generously for Omnibus approach and resting props).
  - **Tabletop Props:** Ceramic lunch tray (`#F4ECE0` cream with `#3A7D74` edge trim), crisp red-orange apple, half-eaten sandwich matching Linda's hand prop, water glass — all with solid convex/mesh colliders for small-scale Omnibus flight!
- **Bus Spawn (`classmate.json`):** `position: [0, 0.95, 0.85]`, `lookAt: [0, 0.90, 0.25]`. Keep the flight corridor between `Z = +0.3` and `+1.2` completely unobstructed by hanging lamps!

---

## 2. Palette & Lighting (`docs/art-bible.md §3.1, §5.3`)
- **Palette:** Warm birch wood tabletop (`#DFC39B`), muted sage-and-cream dining wall (`#B8C8BC` lower wainscoting / `#F4ECE0` upper plaster), warm terracotta/amber floor tiles (`#C98C62`), brushed brass window frames (`#C4833E`).
- **Lighting:** Warm midday window sunlight key (`#FFF1D6`, ~4800K, directional from front-left window), cool daylight bounce fill (`#B8D6F5`), crisp sky rim (`#C7E4FF`) separating Linda's rust-orange fur and dark-teal sweater vest from the background.

---

## 3. Planned Image Prompt (Draft — awaiting user credit OK)
- **Combined Sheet (`cafeteria.png`, 16:9):**
  > `Stylized Pixar-like 3D environment concept sheet for a cozy university cafeteria corner, split cleanly into two panels side-by-side on a dark slate border (#1C2536): Left large panel (2/3 width) shows a warm sunlit eye-level mood view of a small birch wood café table and round wooden stool set beside a large tall window streaming bright warm midday daylight (#FFF1D6) with soft sky bounce (#B8D6F5), muted sage-green wainscoting and warm cream plaster walls, a ceramic lunch tray with a fresh apple and glass of water on the table, and softly blurred background café tables. Right panel (1/3 width) shows a clean top-down architectural floorplan sketch of the room footprint showing the central table, stool, window wall, and unobstructed approach space in front of the table. Warm science-museum animation aesthetic, NO characters, NO text, NO labels, NO numbers, NO watermarks.`
