# Maris · clinic body source record

Maris's base body for the clinical exam level, built from the user's base-body turnaround
([maris-clinic-turnaround.jpg](../../concept/maris/maris-clinic-turnaround.jpg), 2026-12-14). No text prompt.

| Input | Tripo task | Model | Generation |
| --- | --- | --- | --- |
| Sheet split into front, left, back, right ([clinic-views/](../../concept/maris/clinic-views/)): each figure masked onto flat grey at one shared scale, padded square, floor shadows and the top-down head inset removed | 01a2743b-0d69-7a1a-b8ad-e92c2fd9329a | 01a2743e-fa11-717c-9f2d-d81d1d06b445 | Multiview, HD v3.5 (`v3.5-20261108`), detailed geometry, 4K PBR textures |

Export task 01a2743f-5022-7618-a899-3fcadca1b58a (GLB, 4096 textures) saved as `tripo-clinic-4k.glb` (28 MB), kept
out of git. Documented reference cost for these settings is about 65 credits (not a verified account charge).

## Build (run in order)

1. `node --max-old-space-size=8192 tools/prepare-maris-preview.mjs clinic`: 80k triangles, WebP textures, 50 m,
   staged as `clinic-prepared.glb` (git-ignored). It lands within a few centimetres of the swimsuit preview, so
   Codex's head features (lip line, teeth, blowhole valve) fit unchanged.
2. `node --max-old-space-size=8192 tools/build-maris-eyelids.mjs clinic`: closed lids, centred and tilted on her
   almond eyes.
3. `node --max-old-space-size=8192 tools/build-maris-rig.mjs clinic`: Codex's 35-joint rig, clips and morphs, with
   the body skinned by Blender bone heat (`tools/maris-heat-weights.py`, run headless; set `BLENDER` if
   Blender is not at `D:/Steam/steamapps/common/Blender/blender.exe`). Writes `public/models/maris/clinic.glb`.
