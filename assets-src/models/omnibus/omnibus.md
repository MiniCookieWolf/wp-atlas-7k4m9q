# Omnibus models (C2.5)

## Cockpit (hand-built, no credits) — done
- **Source:** `omnibus.blend` (Blender 5.3). The `FPCam` camera is the first-person eye (bus-local three.js
  (0, 0.36, -0.2) = Blender (0, 0.2, 0.36), looking +Y, vertical FOV 72°, as `FIRST` in `src/game/systems/flight.ts`).
- **Units:** bus-local, the bus is 1 unit long, nose toward three.js -Z (Blender +Y). Origin = bus centre; flight.ts
  scales the root by the bus length, so the cockpit scales with it.
- **Meshes (all `_`-prefixed, so nothing is scannable or treated as anatomy):**
  - `_cockpit` (opaque, 2,206 tris): navy dashboard with brass trim, Size gauge (left, amber arc) and Speed gauge
    (right) with ivory faces and needles, brass OMNI base, brass yoke, gloved paws with jacket sleeves, A-pillars.
  - `_cockpit_glow` (64 tris, `_glow` #56DFCF emissive): Speed gauge arc + OMNI core.
  - `_cockpit_glass` (8 tris, `_cockpit_glass` #9FD8FF alpha 0.35): the small OMNI prism.
  - Total: **2,278 tris**.
- **Framing:** dashboard top at ~30% of screen height (16:9 and 4:3), A-pillars at the edges, centre clear. The HUD
  already draws the crosshair, so the cockpit has no reticle of its own.
- **Export:** glTF (selection `_cockpit*`, +Y up, no animation) → `assets-src/export/omnibus_cockpit_raw.glb` (65 KB)
  → `npm run assets:omnibus:cockpit` → `public/models/omnibus/cockpit.glb` (**25 KB**, meshopt).

## Exterior (Tripo multiview) — done

### Tripo generation (raw output)
- **Files:** `omnibus_tripo_raw.fbx` (native quad FBX, 2K color texture embedded), `omnibus_tripo_preview.webp`
- **Tool:** Tripo Studio MCP, `tripo_multiview_to_model`, approved by the user directly (2026-12-06)
- **Task ID:** `01a24b7f-190a-7c20-a58d-33456b65eb0c` · **Model ID:** `01a24b80-a97e-7bc3-a76b-0e6e0a9abe09`
- **Idempotency key:** `wanderpaw-c25-omnibus-multiview-v1`
- **Model version:** HD v3.1 (`family: hd`, `model_version: v3.1-20260211`)
- **Options:** `quad: true`, `face_limit: 4500`, `texture: true`, `texture_quality: standard` (2K), `pbr: false`.
  No rigging, no detailed geometry, no parts.
- **Inputs:** front = `assets-src/concept/omnibus-front.png`, left = `omnibus-side.png` (the bus's left flank, nose
  toward image-left), back = `omnibus-back.png`. Each was squared onto a 1376² neutral (138,142,150) canvas with the
  roof line aligned, and background flood-filled only from the border (so window glass stays).
  `omnibus-exterior.png` was a visual reference only.
- **Credits (reference estimate):** HD multiview 15 + quads 5 + 2K texture 10 = **30**. One generation, no retries.
- **Raw result:** 4,837 quads (9,620 tris), 1 material, 2048² base color. One main shell plus 25 small islands
  (ladder rungs/rails, kept).

### Blender cleanup (`omnibus.blend`)
- Rotated nose to Blender +Y (three.js -Z), scaled to **1 unit long** (bumper to thruster tail), centred on X/Y,
  bottom at z = 0 (three.js y = 0). Height 0.53, width 0.65 including thrusters.
- `_omnibus_body` (8,367 tris): Tripo hull, collapse-decimated 0.87. Material `_omnibus_hull` (texture, roughness 0.55).
- `_omnibus_glow` (932 tris, `_glow` #56DFCF emissive): hand-fitted torus rings at both glow bands of each thruster
  (texture-sampled positions), roof scanner lens disc, two headlamp discs. Face-level separation from the texture was
  too ragged (thin bands on coarse quads), so these are clean separate meshes sitting on the painted glow.
- `_omnibus_windshield` (192 tris, `_omnibus_glass` #9FD8FF, alpha **0.25**, blended): a conforming glass overlay
  raycast onto the windshield rectangle and offset 3 mm out. The painted cabin interior shows through it, so there
  is no see-through hole into an empty hull.
- **Total: 9,491 tris.**

### Export
- glTF (selection `_omnibus_*`, +Y up) → `assets-src/export/omnibus_exterior_raw.glb` (696 KB)
  → `npm run assets:omnibus:exterior` → `public/models/omnibus/exterior.glb` (**335 KB**, meshopt + WebP 2K).
- `tests/omnibus-model.test.ts` checks the contract (length, centring, bottom, nose direction, names, glass alpha,
  tri and texture budgets) for both GLBs.
