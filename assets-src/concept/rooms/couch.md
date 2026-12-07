# Room Reference Spec: `couch` (Couch Lounge)

- **Scenario ID:** `couch`
- **Target GLB:** `public/models/rooms/couch.glb`
- **Triangle Budget:** ≤25,000 tris (`docs/art-bible.md §5.3`)
- **Image Sheet (DRAFT — awaiting user credit OK):** `assets-src/concept/rooms/couch.png`

---

## 1. Furniture Dimensions & Fit to Linda (`C1.5`)
- **Linda's Pose (`pose_couch`):** Seated relaxed against backrest, hands on thighs, tail resting on seat (`lip front [0.01, 0.98, 0.01]`, head top `Y ≈ 1.20 m`).
- **Fitted Props (`docs/HANDOFF.md C1.5`):**
  - **Sofa Seat Cushion Top:** `Y = 0.42 m`, seat depth `0.57 m` (so Linda's pelvis rests cleanly on the cushion and her back touches the backrest cushion).
  - **Sofa Color (`art-bible.md §5.3` fix):** **Warm Mustard-Ochre (`#C9913D`)** upholstered fabric — chosen specifically so Linda's sage-teal sweater vest (`#3A7D74`) and rust-orange fur (`#D4622A`) stand out crisply!
  - **Accent Props:** Folded cream-and-plum (`#F4ECE0` / `#7C536E`) knitted throw blanket draped over one armrest, low walnut coffee table (`Y = 0.36 m`, pushed forward to `Z ≈ +1.15` or slightly to the side so `busSpawn` at `[0, 1.0, 0.85]` is clear), warm brass floor lamp, and softly detailed botanical/anatomy wall posters.
- **Bus Spawn (`classmate.json`):** `position: [0, 1.0, 0.85]`, `lookAt: [0, 0.95, 0]`.

---

## 2. Palette & Lighting (`docs/art-bible.md §3.1, §5.3`)
- **Palette:** Mustard-ochre sofa (`#C9913D`), warm cream & muted plum throw/cushions (`#F4ECE0`, `#7C536E`), warm oak floor (`#B88B5E`), deep slate-blue area rug (`#344259`), soft warm-taupe lounge walls (`#D8CFC2`).
- **Lighting:** Golden late-afternoon lamp + window key (`#FFDCA8`, ~3800K), soft lavender-slate indoor fill (`#A7B4D9`), warm peach rim (`#FFB98A`).

---

## 3. Planned Image Prompt (Draft — awaiting user credit OK)
- **Combined Sheet (`couch.png`, 16:9):**
  > `Stylized Pixar-like 3D environment concept sheet for a cozy student lounge room, split cleanly into two panels side-by-side on a dark slate border (#1C2536): Left large panel (2/3 width) shows a warm golden-afternoon eye-level mood view of a plush warm mustard-ochre fabric sofa (#C9913D) draped with a folded cream-and-plum knit throw blanket, sitting on a slate-blue woven rug over warm oak floorboards, flanked by a glowing brass floor lamp and a low wooden coffee table with a mug, warm taupe walls with framed softly blurred botanical prints behind. Right panel (1/3 width) shows a clean top-down architectural floorplan sketch of the lounge showing the sofa, rug, lamp, coffee table, and clear open center space. Warm animation studio aesthetic, NO characters, NO text, NO labels, NO numbers, NO watermarks.`
