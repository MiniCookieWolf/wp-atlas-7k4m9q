// Landmark target lookup & unobstructed line-of-sight standoff computation for Autopilot & Teleport aiming.
import * as THREE from 'three';
import type { Vec3 } from '../../data/types';
import type { CollisionWorld } from './collision';

const DUP_SUFFIX = /(?:_\d+|\.\d{3})$/;

/** Find the first visible mesh or group in `root` matching `anatomyId` (including duplicate glTF suffixes). */
export function findAnatomyObject(root: THREE.Object3D | null, anatomyId: string): THREE.Object3D | null {
  if (!root) return null;
  let found: THREE.Object3D | null = null;
  root.traverse((obj) => {
    if (found) return;
    const base = obj.name.replace(DUP_SUFFIX, '');
    if (obj.name === anatomyId || obj.name.startsWith(`${anatomyId}__`) || base === anatomyId) {
      found = obj;
    }
  });
  return found;
}

const CAND_OFFSETS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0, 1],
  [0, 0, -1],
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0.7, 0.4, 0.6],
  [-0.7, 0.4, 0.6],
  [0.7, 0.4, -0.6],
  [-0.7, 0.4, -0.6],
];

/**
 * Compute an unobstructed standoff viewpoint `pos` and exact mesh target center `aimAt` so Autopilot / Teleport
 * arrives with the center crosshair pointed squarely at `anatomyId`.
 */
export function computeZoneLandmarkGoal(opts: {
  colliders: THREE.Object3D | null;
  collision: CollisionWorld;
  anatomyId?: string;
  zoneSpawnPos: Vec3;
  zoneSpawnLookAt?: Vec3;
  busPos: THREE.Vector3;
  standoff: number;
  busRadius: number;
}): { pos: THREE.Vector3; aimAt: THREE.Vector3 | null } {
  const { colliders, collision, anatomyId, zoneSpawnPos, zoneSpawnLookAt, busPos, standoff, busRadius } = opts;
  const spawnV = new THREE.Vector3(...zoneSpawnPos);

  if (anatomyId) {
    const obj = findAnatomyObject(colliders, anatomyId);
    if (obj) {
      const box = new THREE.Box3().setFromObject(obj);
      if (!box.isEmpty()) {
        const aimAt = box.getCenter(new THREE.Vector3());
        const diag = box.getSize(new THREE.Vector3()).length();
        const dist = THREE.MathUtils.clamp(Math.max(standoff, diag * 0.48), 0.18, 1.8);

        const candidates: THREE.Vector3[] = [];
        for (const origin of [spawnV, busPos]) {
          const d = origin.clone().sub(aimAt);
          if (d.lengthSq() > 1e-6) candidates.push(d.normalize());
        }
        for (const [cx, cy, cz] of CAND_OFFSETS) {
          candidates.push(new THREE.Vector3(cx, cy, cz).normalize());
        }

        let bestPos = aimAt.clone().addScaledVector(candidates[0]!, dist);
        let bestScore = -Infinity;

        for (let i = 0; i < candidates.length; i++) {
          const dir = candidates[i]!;
          const cand = aimAt.clone().addScaledVector(dir, dist);
          let clearance = dist;
          if (collision.ready) {
            // Sweep from candidate back toward aimAt and slightly outward to verify free room around the bus.
            const back = cand.clone().addScaledVector(dir, busRadius * 1.6);
            const freeOut = collision.sweepDistance(cand, back);
            const freeAim = collision.sweepDistance(cand, aimAt);
            // Prefer directions with clean line-of-sight nearly all the way to the mesh surface.
            clearance = freeAim + Math.min(freeOut, busRadius * 1.6);
          }
          const spawnBias = i === 0 ? 0.18 : i === 1 ? 0.12 : 0;
          const score = clearance + spawnBias;
          if (score > bestScore) {
            bestScore = score;
            bestPos = cand;
          }
        }
        return { pos: bestPos, aimAt };
      }
    }
  }

  if (zoneSpawnLookAt) {
    const lookV = new THREE.Vector3(...zoneSpawnLookAt);
    if (busPos.distanceTo(spawnV) > 0.5) {
      return { pos: spawnV, aimAt: lookV };
    }
    const dir = lookV.clone().sub(spawnV);
    const dist = dir.length();
    if (dist < 0.2) return { pos: spawnV, aimAt: lookV };
    dir.normalize();
    return { pos: spawnV.clone().addScaledVector(dir, Math.min(dist * 0.7, 2.2)), aimAt: lookV };
  }
  return { pos: spawnV, aimAt: null };
}
