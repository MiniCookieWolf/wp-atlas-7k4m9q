# Maris · base model source record

Maris (sperm whale) in her swimsuit, A-pose, built from the user's turnaround sheet
([maris-turnaround.jpg](../../concept/maris/maris-turnaround.jpg), 2026-12-13). No text prompt.
Design and anatomy rules: [docs/classmate-maris-plan.md](../../../docs/classmate-maris-plan.md).

| Input | Tripo task | Model | Generation |
| --- | --- | --- | --- |
| Sheet split into front, left, back, right ([tripo-views/](../../concept/maris/tripo-views/)): each figure isolated on flat grey, same scale, padded square, floor shadows removed, the top-down head inset masked out | 01a26fac-5713-78b1-a501-2f8321a77b9c | 01a26fb0-6f4d-7ccb-b98b-2f933d67999b | Multiview, HD v3.5 (`v3.5-20261108`), detailed geometry, 4K PBR textures |

Export: task 01a26fb1-aa50-7e02-be08-c6b185c2aff7 (GLB, 4096 textures, meshopt) saved as
`assets-src/models/maris/tripo-maris-4k.glb`: 28 MB, one mesh, 4.92 M triangles, three 4096² JPEG maps.
Kept out of git (`.gitignore`), like Linda's and Vixen's masters. Preview: `maris_tripo_preview.webp`.

Documented reference cost for these settings is about 65 credits (not a verified account charge).

## Next (plan §7, M4–M5)

1. Prepare like Linda (`tools/prepare-linda-tripo.mjs`): simplify for the web, WebP textures.
2. Rig: humanoid skeleton plus a tail chain and fluke bone; blowhole open/close, jaw and blink (eyes are painted,
   so lids follow the Linda clinic approach in `tools/build-linda-clinic.mjs`).
3. Scale 50 m in her scenes, with the Omnibus sized up (plan §10).
