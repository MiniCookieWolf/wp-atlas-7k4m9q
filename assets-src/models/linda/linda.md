# Linda exterior model (C1.5)

## Tripo generation (raw output)
- **Files:** `linda_tripo_raw.fbx` (native quad FBX, 2K color texture embedded), `linda_tripo_preview.webp` (Tripo preview render)
- **Tool:** Tripo Studio MCP, `tripo_multiview_to_model`
- **Date:** 2026-12-06
- **Task ID:** `01a24ac1-1299-759b-9751-1327ba0bba16`
- **Model ID:** `01a24ac2-2630-7ad3-a5e2-aaf00db5e2c5`
- **Idempotency key:** `wanderpaw-c15-linda-multiview-v1`
- **Model version:** HD v3.1 (`family: hd`, `model_version: v3.1-20260211`)
- **Options:** `quad: true`, `face_limit: 15000`, `texture: true`, `texture_quality: standard` (2K), `pbr: false`.
  No rigging, no detailed geometry, no delight, no parts.
- **Inputs (view mapping checked before submit):** front = `assets-src/concept/linda-front.png`,
  left = `linda-left.png` (her left side, facing image-left), back = `linda-back.png`, right = `linda-right.png`
  (her right side, facing image-right). All 896x1200 PNG, uploaded via image upload grants.
- **Credits (reference estimate):** HD multiview 15 + quads 5 + 2K texture 10 = **30**. PBR (+5) was skipped to stay
  in the approved ~30 budget; the art bible's fur material is flat roughness/metalness anyway.
- **Raw result:** 14,302 quads (28,618 tris), 1 material, 2048² JPEG base color. One main shell plus two tiny
  button fragments (deleted).

## Blender cleanup (`linda.blend`)
- Rotated to face −Y (three.js +Z), scaled to **1.65 m** (ear tips), feet at z = 0, centred on the feet.
- **Tail:** only joined to the body at its natural root (z 0.68–0.83 m); below that it is 5–10 cm clear of the
  trouser backs. It is separated by weights: tail vertices are driven only by a 6-bone tail chain, with a soft
  blend into `hips` at the root and no thigh influence.
- **Mouth:** muzzle bisected along the lip line and the edges in front of the mouth corners split so the jaw opens.
  `_linda_mouth_interior` (rose, 432 tris) fills the cavity: palate half on `head`, tongue/floor half on `jaw`.
- **Eyes:** the eyes are texture-only, so `_linda_eyelids` (2,080 tris) is a conforming closed-lid patch with a lash
  line. It reuses the fur texture via UVs and is only shown in the sleeping scenario.
- **Material `_linda_fur`:** base color texture, roughness 0.82, metalness 0 (art-bible §2.2 stylized fur).
- **Rig `LindaRig`** (custom armature, 27 bones): root, hips, spine, chest, neck, head, jaw, shoulder/upper_arm/
  forearm/hand L/R, thigh/shin/foot L/R, tail_01–tail_06. Bone heat weights, then hand-fixed tail and jaw weights.
- **Shape key** `breathe`: chest/upper-belly expansion (~1 cm at the sternum).
- **Actions:** `pose_cafeteria`, `pose_couch`, `pose_sleeping` (single-frame poses), `chew` (1 s jaw cycle).
  The exporter keys every bone in every action; the game filters the tracks (poses drop the jaw, chew keeps only the jaw).
- Pose scripts live in the .blend text blocks `linda_pose_lib` and `linda_poses` (aim-based, re-runnable).
  The `preview_props` collection holds the room boxes used to fit the poses; it is not exported.

## Export
1. Blender glTF export (selection: `LindaRig`, `_linda_body`, `_linda_mouth_interior`, `_linda_eyelids`;
   animation mode ACTIONS, shape keys on) → `assets-src/export/linda_raw.glb` (1.88 MB)
2. `npm run assets:linda` (gltf-transform optimize, meshopt + WebP, no simplify/join/flatten)
   → `public/models/linda/exterior.glb` (**556 KB**)
- **Final triangle count:** 31,119 (body 28,607 + eyelids 2,080 + mouth 432). About 29k are visible at once
  (lids are hidden outside the sleeping scenario).
