// Landmark target lookup & unobstructed line-of-sight standoff computation for Autopilot & Teleport aiming.
import * as THREE from 'three';
import type { AnatomyDatabase, Vec3 } from '../../data/types';
import { castScanFromRay, SCAN_RANGE_BUS_LENGTHS } from './scanner';
import type { CollisionWorld } from './collision';

const DUP_SUFFIX = /(?:_\d+|\.\d{3})$/;

/** One bounded search around the beam when a ridge obscures the planned surface. */
export function findScanPatch(
  origin: THREE.Vector3,
  forward: THREE.Vector3,
  root: THREE.Object3D,
  anatomy: AnatomyDatabase,
  target: string,
  range: number,
): THREE.Vector3 | null {
  const right = new THREE.Vector3(Math.abs(forward.y) > 0.95 ? 1 : 0, Math.abs(forward.y) > 0.95 ? 0 : 1, 0)
    .cross(forward)
    .normalize();
  const up = new THREE.Vector3().crossVectors(forward, right);
  const roots = [root];
  for (const radius of [0.38, 0.65, 0.14, 1]) {
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const dir = forward
        .clone()
        .addScaledVector(up, radius * Math.cos(angle))
        .addScaledVector(right, radius * Math.sin(angle))
        .normalize();
      const hit = castScanFromRay(origin, dir, roots, anatomy, range);
      if (hit?.anatomyId === target) return hit.point;
    }
  }
  return null;
}

/** Find the first visible mesh or group in `root` matching `anatomyId` (including duplicate glTF suffixes). */
export function findAnatomyObject(root: THREE.Object3D | null, anatomyId: string): THREE.Object3D | null {
  if (!root) return null;
  let found: THREE.Object3D | null = null;
  root.traverseVisible((obj) => {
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
  scan?: { anatomy: AnatomyDatabase; length: number };
  zoneSpawnPos: Vec3;
  zoneSpawnLookAt?: Vec3;
  busPos: THREE.Vector3;
  standoff: number;
  busRadius: number;
}): { pos: THREE.Vector3; aimAt: THREE.Vector3 | null; verified?: boolean } {
  const { colliders, collision, anatomyId, zoneSpawnPos, zoneSpawnLookAt, busPos, standoff, busRadius } =
    opts;
  const spawnV = new THREE.Vector3(...zoneSpawnPos);

  if (anatomyId) {
    const obj = findAnatomyObject(colliders, anatomyId);
    if (obj) {
      // Approach the bladder wall from inside its lumen. A ray from the
      // outside can stop the ship behind the ureter or in the pelvic cutaway.
      if(colliders?.getObjectByName('ureteric_orifice') && opts.scan){
        const viewpoints:Record<string,[Vec3,Vec3]>={
          urinary_bladder:[[0,-3,-4.8],[0,-3,-11]],
          bladder_trigone:[[0,-6,-5.9],[0,-6,-10]],
          ureteric_orifice:[[2.7,-4.6,-6.8],[3.175,-4.58,-8.22]],
          detrusor_muscle:[[0,7,0],[0,11,0]],
          internal_urethral_orifice:[[0,-8.1,0],[1.6,-10,0]],
          urethra:[[0,-14,.46],[1,-14,.46]],
          ureters:[[8.2,51,-10],[9.3,51,-10]]
        };
        const target=viewpoints[anatomyId];
        if(target){
          const pos=new THREE.Vector3(...target[0]),aimAt=new THREE.Vector3(...target[1]);
          const hit=castScanFromRay(pos,aimAt.clone().sub(pos).normalize(),[colliders],opts.scan.anatomy,opts.scan.length*SCAN_RANGE_BUS_LENGTHS);
          return {pos,aimAt:hit?.anatomyId===anatomyId?hit.point:aimAt,verified:hit?.anatomyId===anatomyId};
        }
      }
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

        // Test the actual surface, since the box centre can be inside a wall or empty space.
        // Only run on route creation. Prefer the current approach over crossing the landmark.
        if (opts.scan && colliders) {
          const { anatomy, length } = opts.scan;
          const range = length * SCAN_RANGE_BUS_LENGTHS;
          const gap = THREE.MathUtils.clamp(standoff, 4 * length, range * 0.65);
          const ray = new THREE.Raycaster();
          const approach = busPos.clone().sub(aimAt);
          const nearFirst = candidates.slice().sort((a, b) => b.dot(approach) - a.dot(approach));
          let detour: { pos: THREE.Vector3; aimAt: THREE.Vector3; verified: true } | undefined;
          for (const dir of nearFirst) {
            const inward = dir.clone().negate();
            ray.set(aimAt.clone().addScaledVector(dir, diag + gap), inward);
            const surface = ray.intersectObject(obj, true)[0];
            if (!surface) continue;
            const pos = surface.point.clone().addScaledVector(dir, gap);
            if (collision.ready && collision.resolveSphere(pos.clone(), busRadius * 1.2)) continue;
            const hit = castScanFromRay(pos, inward, [colliders], anatomy, range);
            if (hit?.anatomyId !== anatomyId || hit.distance < length) continue;
            if (collision.ready && collision.sweepDistance(busPos, pos) + 1e-5 < busPos.distanceTo(pos)) {
              detour ??= { pos, aimAt: hit.point, verified: true };
              continue;
            }
            return { pos, aimAt: hit.point, verified: true };
          }
          if (detour) return detour;
        }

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
