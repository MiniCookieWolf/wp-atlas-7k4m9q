# Zone Reference Spec: `small_intestine` (Small Intestine)

- **Zone ID:** `small_intestine`
- **Target GLB:** `public/models/linda/zones/small_intestine.glb`
- **Primary System:** `digestive`
- **Minimap Region:** `abdomen`
- **Written Blueprint (for Claude `C3.2`):** Derived from `digestive_small_intestine` in `assets-src/zones/linda_anatomy_fit.blend` (BodyParts3D `CC BY 4.0`).

---

## 1. Zone Bounds, Palette & Lighting
- **Cavity Dimensions & Scale:** `unitScale: 0.02` (`1` zone unit = `2 cm`), curving duodenal C-loop transitioning smoothly into folded jejunal and distal ileal segments (`~0.8–1.0` unit lumen diameter; ~6–8 units total traversable path).
- **Palette (`docs/art-bible.md §2.1`):**
  - Velvety Small-Intestinal Mucosa: `#E88B7D` / `#F0A899`
  - Peyer's Patches (Lymphoid Nodules in Ileum): `#74B87E` / `#E2C298` cream-sage raised lymphoid plaques
  - Biliary Papilla Accent: `#D9AD4E` (subtle bile tint near major duodenal papilla)
  - Exponential Fog (`ZoneScene.zoneFog`): `#3D1D1A` (range `3–18` units)

---

## 2. Spawn, Entrances & Shared Tunnel Stretches (`PLAN.md §4.2`)
- **Current `classmate.json` Spawn:** `position: [0, 0.8, 0.9]`, `lookAt: [0, 0, -0.6]` (update from `zones_config.json` on Blender export).
- **Exits / Entrances:**
  - `small_intestine_to_stomach` → `stomach` at `[-0.5, 1.3, 1.2]`, `radius: 0.4`
  - `small_intestine_to_hepatobiliary` → `hepatobiliary` at `[0.45, 0.55, 0.35]`, `radius: 0.25`, `maxBusScale: 0.14`
  - `small_intestine_to_large_intestine` → `large_intestine` at `[0.9, -1.35, -0.8]`, `radius: 0.4`, `maxBusScale: 0.22`
- **Shared Tunnel Stretches:**
  1. **`small_intestine ↔ stomach` (Pyloric Sleeve):** `0.8` unit diameter circular sleeve (`1.0` unit long) matching `_stomach_sleeve_pylorus` from `stomach.glb`.
  2. **`small_intestine ↔ hepatobiliary` (Biliary Orifice Sleeve):** narrow `0.4` unit circular duct branching off `major_duodenal_papilla` (`maxBusScale: 0.14`).
  3. **`small_intestine ↔ large_intestine` (Ileocecal Sleeve):** `0.75` unit diameter circular sleeve (`1.0` unit long) matching `large_intestine` entry.

---

## 3. Complete `anatomyId` Placement Table (6 Scannable Parts)

| `anatomyId` | System | Position inside zone | Relative Size | Shape & Silhouette Notes |
|---|---|---|---|---|
| `duodenum` | `digestive` | Proximal C-shaped loop immediately past the pyloric sleeve | Smooth `~2.5` unit curved corridor | Smooth proximal bulb tapering into circular mucosal folds |
| `major_duodenal_papilla` | `digestive` | Posteromedial wall of descending `duodenum` (right beside biliary portal) | `0.35` unit raised nipple-like papilla | Hooded mucosal elevation framing the narrow opening to `hepatobiliary` |
| `jejunum` | `digestive` | Mid-corridor wide-lumen segment | `~3.0` unit wide looped tube | Thick, deeply folded muscular wall |
| `plicae_circulares` | `digestive` | Encircling inner wall throughout `duodenum` and thickest in `jejunum` | Concentric crescent ridges (`0.08–0.12` tall) | Permanently projecting spiral/circular mucosal shelves (do not smooth out!) |
| `intestinal_villi` | `digestive` | Clustered carpeted patches crowning `plicae_circulares` | Soft velvety micro-tuft clusters | Dense undulating carpet suggesting ~600× surface amplification |
| `ileum` | `digestive` | Distal thinner corridor approaching `ileocecal` exit | `~2.5` unit narrowing tube | Fewer plicae folds, punctuated by raised oval Peyer's patch aggregates |

- **Non-scannable meshes (`_` prefix):** `_si_sleeve_pylorus`, `_si_sleeve_biliary`, `_si_sleeve_ileocecal`, `_collision_bounds`.
