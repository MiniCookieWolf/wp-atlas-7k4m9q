# Vixen · Classic and clinic source record

The original clothed Tripo rig is preserved in `rig-base.glb`. The user cancelled the alternate Studio sculpt. The new clinic asset is a fully fur-covered adult character in the clinical examination setting, using the supplied neutral turnaround. No new text prompt was used.

| Input | Tripo task | Generation |
| --- | --- | --- |
| [Clinic turnaround](../../concept/vixen/refs/vixen-clinic-turnaround.jpg) | 01a26ed0-1c87-7a0a-8ccd-ef37cc4a9285 | Four views, front, left, back and right, in sheet order |
| [Paw sheet](../../concept/vixen/vixen-paws-ref.png) | 01a26ed0-016b-778d-9377-b4d8ee1f8dc5 | Single hand, palm view with pads |

Both use Tripo HD v3.5 (20261108), detailed geometry and 4K PBR textures. The account declined 8K at preflight. The two accepted tasks have a combined reference estimate of 130 credits, not a verified account charge. Keep the original exports local as `tripo-clinic-4k.glb` and `tripo-paw-4k.glb` in this folder.

For web processing run `node --max-old-space-size=8192 tools/prepare-vixen-tripo.mjs clinic` and repeat with `paw`. This stages smaller meshes under node_modules. The playable assets ship under public/models/vixen.

Run `node tools/build-vixen-paws.mjs` and `node tools/build-vixen-clinic.mjs` after preparation. The original clinic master contains a detached duplicate hand. The clinic builder removes it before skinning. Use the game asset for inspection. The Classic right hand uses the Tripo paw, while the left uses a fitted grip morph with authored pads.
