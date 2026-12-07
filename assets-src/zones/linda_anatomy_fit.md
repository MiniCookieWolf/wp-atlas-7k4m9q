# Linda anatomy fit (BodyParts3D → Linda)

Base reference for interior zones C3.2/C3.3 (PLAN.md §7.3, user decision 2026-12-06).

- **Source:** BodyParts3D v4.0, part-of tree, 99% reduced OBJs (`assets-src/reference/bodyparts3d/`).
  Credit: "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International".
  Each object keeps `bp3d_id`, `bp3d_name` and `license` custom properties.
- **File:** `linda_anatomy_fit.blend`. Linda's `exterior.glb` is in rest pose in the `linda_reference` collection, with one collection per zone/system
  (`digestive_*`, `respiratory_*`, `circulatory_heart`, `nervous_brain`, `reference_diaphragm`).
- **How the torso was fitted** (`scripts/profile.py`, `scripts/fit.py`):
  1. Measured torso width, depth and front-back centre every 1 cm on the BodyParts3D skin and on Linda (rays from the body axis, smoothed over 5 cm).
     Arms and tail are clamped out.
  2. Mapped heights piecewise-linearly through matching landmarks: crotch (0.746 → 0.662 m), shoulder line / neck base (1.34 → 1.17 m), narrowest neck (1.41 → 1.22 m).
  3. Scaled each vertex's x/y by the ratio of Linda's and the human's width/depth at that level, re-centred front-to-back.
     Anisotropy is limited to ±12% so organ shapes stay textbook-recognisable.
  4. Left/right and front/back conventions match: +X = her left, −Y = anterior. Nothing is mirrored; the stomach is on her left.
- **Brain** (`scripts/brain.py`): uniform scale, never larger than human (s = 1.0). Centred in the braincase found by an inscribed-sphere search behind the eyes, at z ≥ 1.41 m.
  The brainstem runs down into the neck.
- **Check** (`scripts/parity.py`): 0 sampled organ vertices outside her body, by ray parity.
  `check.py`'s nearest-face test flags some trachea/heart points, but those are false positives from the inner layers of her sweater and collar.
- **IS-A additions** (`scripts/fit_isa.py`, same warp via `scripts/warp.py`):
  - Ventricular wall (heart).
  - Liver as hepatovenous (Couinaud) segments II–IX (hepatobiliary).
  - Spleen, kidneys and urinary bladder (`reference_abdomen`).
- **Lungs:** BodyParts3D has no lung parenchyma in either tree. The five lobes (`lung_*_lobe`) are built around their own segmental bronchial trees, so lobe = the territory of its bronchi, as in the textbook definition:
  - Metaball volume around the bronchi, trimmed to sit 1.2 cm inside her chest wall, above the diaphragm dome and clear of the heart and great vessels.
  - Fissures come from each vertex yielding to a neighbouring lobe whose bronchi are closer.
  - Right lung: upper, middle and lower lobes (horizontal and oblique fissures). Left lung: upper (with lingula) and lower lobes.
  - Ray-parity check: 1 of 6,650 lung samples is outside (at the apex by the neck root). Heart, liver and abdominal parts: 0 outside.
  - Renders: `lobes_left.png`, `lobes_right.png`.
- **Still missing:** cecum and sigmoid colon (in neither tree); model them by hand in C3.2.
- **Next (zone building):** these are outer organ surfaces in Linda's proportions. Per zone: duplicate → offset inward → flip normals to a lumen.
  Then add the surface detail (gastric rugae, plicae circulares, haustra, tracheal rings), retopologise to the zone budget, name meshes with anatomyIds, and add the shared tunnel stretches (§4.2).
- **Female internal reproductive tract** (`scripts/repro.py`, collection `reproductive_female`): BodyParts3D's model is male, so the tract is our own geometry built from textbook dimensions (clinical level, PLAN §10 D4):
  - Parts: `vagina`, `cervix_uteri`, `uterus` (anteverted/anteflexed, ~7.5 cm), `uterine_tube_left/right`, `ovary_left/right`, `_ovarian_ligament_left/right`.
  - Placed in the BodyParts3D frame between bladder and rectum (gaps measured there), then warped to Linda with `warp.py` like everything else.
  - The bowel and bladder yield 3 mm around the tract; the tract is then seated against the bladder and rectum with a 1.5 mm gap. Remaining overlap: vagina–bladder 1%, cervix–bladder 1.9% of vertices.
  - Renders: `pelvis_front.png`, `pelvis_side.png`, `pelvis_sagittal.png` (Workbench; `scripts/pelvis.py`, `sagittal` hides the colon).
- **Zones built from this file** (`scripts/build_zones.py`): `esophagus.blend`, `stomach.blend` → `assets-src/export/zone_<id>_raw.glb` → `npm run assets:zones` → `public/models/linda/zones/<id>.glb`.
  Spawn/entrance coordinates are written to `zones_config.json` and copied into `classmate.json`. Preview cutaways: `scripts/zone_preview.py`.
- Scripts: `profile.py`, `fit.py`, `warp.py`, `brain.py`, `fit_isa.py`, `lobes.py`, `repro.py`, `parity.py`, `check.py` (EEVEE, heavy: prefer `pelvis.py`-style Workbench renders), `landmarks.py`, `build_zones.py`, `zone_preview.py`.
- Renders: `fit_front.png`, `fit_side.png`, `fit_head_front.png`, `fit_head_side.png`.
