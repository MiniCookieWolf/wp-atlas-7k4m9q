# Linda · Clinical exam model source record

Fully fur-covered adult Linda for the clinical exam table, built from the user-supplied four-view sheet
([linda-clinic-turnaround.jpg](../../concept/linda/refs/linda-clinic-turnaround.jpg), 2026-12-13). No text prompt.
The everyday clothed rig in `linda.blend` / `public/models/linda/exterior.glb` is unchanged and stays in use
in every other scenario.

| Input | Tripo task | Generation |
| --- | --- | --- |
| Sheet split into front, left, back, right (each figure isolated on the sheet grey, padded square) | 01a26f4f-62ad-741c-b99d-fdab30e26e67 | Multiview, HD v3.5 (`v3.5-20261108`), detailed geometry, 4K PBR textures |

Documented reference cost for this setting is about 65 credits (not a verified account charge).

## Rebuild

1. Save the Tripo export as `assets-src/models/linda/tripo-clinic-4k.glb` (keep out of git, like Vixen's master).
2. `node --max-old-space-size=8192 tools/prepare-linda-tripo.mjs` stages `node_modules/linda-clinic.glb`.
3. `node tools/build-linda-clinic.mjs` binds it to Linda's existing skeleton (weights from nearest bones,
   smoothed along the surface), keeps her mouth interior and only the `pose_clinic` clip, and writes
   `public/models/linda/clinic.glb`. `src/game/scenes/Linda.tsx` loads it only for the `clinic` scenario.
