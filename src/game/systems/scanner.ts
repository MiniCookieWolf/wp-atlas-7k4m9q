// C2.1 Scanner: ray from the crosshair (screen centre) or a tap → first surface hit → anatomyId.
// GLB mesh names are anatomyIds (PLAN.md §6.2). Names starting with "_" are never scannable, and the first surface
// hit blocks the ray, so you can't scan through a wall.
import * as THREE from 'three';
import type { AnatomyDatabase } from '../../data/types';

/** glTF loaders make duplicate names unique with a suffix ("lips_1", "lips.001"); strip it when looking up. */
const DUP_SUFFIX = /(?:_\d+|\.\d{3})$/;

/** The anatomyId of an object: its own name or the nearest ancestor's that is in the database. */
export function resolveAnatomyId(object: THREE.Object3D | null, anatomy: AnatomyDatabase): string | null {
  for (let o = object; o; o = o.parent) {
    const name = o.name;
    if (!name || name.startsWith('_')) continue;
    if (Object.hasOwn(anatomy, name)) return name;
    const base = name.replace(DUP_SUFFIX, '');
    if (base !== name && Object.hasOwn(anatomy, base)) return base;
  }
  return null;
}

export interface ScanHit {
  anatomyId: string | null;
  distance: number;
  point: THREE.Vector3;
}

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

/**
 * Cast from `camera` through normalized device coords (0,0 = crosshair) against `roots`.
 * Returns the first visible surface within `maxDistance`, or null when the beam hits nothing.
 */
export function castScan(
  camera: THREE.Camera,
  ndcX: number,
  ndcY: number,
  roots: THREE.Object3D[],
  anatomy: AnatomyDatabase,
  maxDistance: number,
): ScanHit | null {
  ndc.set(ndcX, ndcY);
  raycaster.setFromCamera(ndc, camera);
  raycaster.far = maxDistance;
  for (const hit of raycaster.intersectObjects(roots, true)) {
    if (!isVisible(hit.object)) continue;
    return { anatomyId: resolveAnatomyId(hit.object, anatomy), distance: hit.distance, point: hit.point.clone() };
  }
  return null;
}

function isVisible(o: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

/** A pointer press counts as a tap (not a look-drag) if it is short and barely moves. */
export const TAP_MAX_MS = 300;
export const TAP_MAX_PX = 8;
