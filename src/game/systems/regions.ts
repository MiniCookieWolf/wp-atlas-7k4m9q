// C2.4 Body regions: minimap mapping + exterior teleport viewpoints.
// Region anchors come from the classmate's skeleton, so they follow every pose (sitting, curled up asleep...).
import * as THREE from 'three';
import type { MinimapRegion } from '../../data/types';
import type { CollisionWorld } from './collision';

/** Minimap region id → bones standing for it (Linda's rig). Matched ignoring "." and "_" (GLTFLoader strips dots). */
export const REGION_BONES: Record<string, string[]> = {
  head: ['head', 'jaw'],
  neck: ['neck'],
  thorax: ['chest'],
  abdomen: ['spine'],
  pelvis: ['hips'],
  limbs: ['hand.L', 'hand.R', 'forearm.L', 'forearm.R', 'thigh.L', 'thigh.R', 'shin.L', 'shin.R', 'foot.L', 'foot.R'],
  tail: ['tail_02', 'tail_04', 'tail_06'],
};

export interface RegionAnchor {
  region: string;
  position: THREE.Vector3;
}

/**
 * World positions of each region's bones under `root` (call after the pose is applied). A bone's origin is the joint
 * at its top (the chest bone starts near the shoulders), so each anchor is the middle of the bone's segment: halfway
 * to its first child bone, when it has one.
 */
export function anchorsFromSkeleton(root: THREE.Object3D, bones: Record<string, string[]> = REGION_BONES): RegionAnchor[] {
  root.updateWorldMatrix(true, true);
  const key = (n: string) => n.replace(/[._]/g, '').toLowerCase();
  const byKey = new Map<string, THREE.Object3D>();
  root.traverse((o) => {
    if ((o as THREE.Bone).isBone && !byKey.has(key(o.name))) byKey.set(key(o.name), o);
  });
  const out: RegionAnchor[] = [];
  for (const [region, names] of Object.entries(bones))
    for (const name of names) {
      const bone = byKey.get(key(name));
      if (!bone) continue;
      const position = bone.getWorldPosition(new THREE.Vector3());
      const child = bone.children.find((c) => (c as THREE.Bone).isBone);
      if (child) position.lerp(child.getWorldPosition(new THREE.Vector3()), 0.5);
      out.push({ region, position });
    }
  return out;
}

/**
 * Extra distance (m) for regions that wrap around the trunk: seated, her hands and thighs sit in front of her belly,
 * and asleep she is curled around them. The trunk region wins unless the bus is clearly at the limb.
 */
export const REGION_BIAS: Record<string, number> = { limbs: 0.1 };

/** Bus farther than this (m) from every anchor is "in the room", not over a body region. */
export const REGION_MAX_DISTANCE = 0.6;

/**
 * Map a world position onto the 2D minimap: nearest region, plus a dot position blended between region centres by
 * inverse distance^4 (smooth as the bus moves from head to neck to chest).
 */
export function mapPosition(
  p: THREE.Vector3,
  anchors: RegionAnchor[],
  regions: MinimapRegion[],
): { region: string | null; mapX: number; mapY: number } {
  const best = new Map<string, number>();
  for (const a of anchors) {
    const d = a.position.distanceTo(p) + (REGION_BIAS[a.region] ?? 0);
    if (d < (best.get(a.region) ?? Infinity)) best.set(a.region, d);
  }
  let region: string | null = null;
  let nearest = Infinity;
  let wx = 0;
  let wy = 0;
  let wsum = 0;
  for (const r of regions) {
    const d = best.get(r.id);
    if (d === undefined) continue;
    if (d < nearest) {
      nearest = d;
      region = r.id;
    }
    const d2 = d * d;
    const w = 1 / (d2 * d2 + 1e-8); // inverse 4th power: sits on the nearest region, blends near borders
    wx += w * r.center[0];
    wy += w * r.center[1];
    wsum += w;
  }
  if (wsum === 0) return { region: null, mapX: 0.5, mapY: 0.5 };
  return { region: nearest <= REGION_MAX_DISTANCE ? region : null, mapX: wx / wsum, mapY: wy / wsum };
}

/** Regions along the spine, head to tail end, used for the local body axis. */
const SPINE_ORDER = ['head', 'neck', 'thorax', 'abdomen', 'pelvis', 'tail'];

/** Direction of the body's long axis at `region` (from its spine neighbours), or null for limbs/unknown. */
export function bodyAxisAt(anchors: RegionAnchor[], region: string): THREE.Vector3 | null {
  const i = SPINE_ORDER.indexOf(region);
  if (i < 0) return null;
  const at = (j: number) => (j >= 0 && j < SPINE_ORDER.length ? regionCentre(anchors, SPINE_ORDER[j]!) : null);
  const a = at(i - 1) ?? at(i);
  const b = at(i + 1) ?? at(i);
  if (!a || !b) return null;
  const axis = a.sub(b);
  return axis.lengthSq() > 1e-8 ? axis.normalize() : null;
}

/** Centre of a region's anchors, or null if the skeleton has none. */
export function regionCentre(anchors: RegionAnchor[], region: string): THREE.Vector3 | null {
  const pts = anchors.filter((a) => a.region === region);
  if (pts.length === 0) return null;
  return pts.reduce((acc, a) => acc.add(a.position), new THREE.Vector3()).divideScalar(pts.length);
}

/** How far outside the body the inward ray starts (m). */
const PROBE_FROM = 1.5;
/** A first hit within this distance (m) of the target bone counts as the target's own skin, not furniture. */
const SKIN_DEPTH = 0.35;

/**
 * A spot `gap` metres off the body surface over `target` (a bone inside the body), looking at it.
 * Tries the direction toward the scenario's viewpoint first, then away from the body, then sideways/up; for each, a
 * ray cast inward from outside finds the first surface. Keeps the first direction whose surface is the target's own
 * skin (not a table or wall) and where the bus fits.
 */
export function viewpointNear(
  target: THREE.Vector3,
  opts: {
    viewpoint: THREE.Vector3;
    bodyCentre: THREE.Vector3;
    /** Local body long axis; the approach is perpendicular to it (default: vertical, i.e. approach level). */
    axis?: THREE.Vector3 | null;
    gap: number;
    radius: number;
    collision?: CollisionWorld;
    /** Prefer spots this accepts (e.g. the minimap agrees the bus is over the target region). */
    prefer?: (position: THREE.Vector3) => boolean;
  },
): { position: THREE.Vector3; lookAt: THREE.Vector3 } {
  const { viewpoint, bodyCentre, gap, radius, collision } = opts;
  const axis = opts.axis ?? THREE.Object3D.DEFAULT_UP;
  const up = THREE.Object3D.DEFAULT_UP;
  // Perpendicular to the body axis: regions are only ~10 cm apart along the spine, so approaching at a slant would
  // park the bus over the neighbouring region (seated: approach level; asleep on her side: approach across her).
  const toView = viewpoint.clone().sub(target);
  toView.addScaledVector(axis, -toView.dot(axis));
  if (toView.lengthSq() < 1e-6) toView.set(0, 0, 1);
  toView.normalize();
  const outward = target.clone().sub(bodyCentre);
  outward.addScaledVector(axis, -outward.dot(axis));
  if (outward.lengthSq() < 1e-6) outward.copy(toView);
  outward.normalize();
  const side = new THREE.Vector3().crossVectors(toView, axis).normalize();
  const dirs = [
    toView,
    outward,
    toView.clone().add(outward).normalize(),
    toView.clone().addScaledVector(up, 0.8).normalize(),
    side,
    side.clone().negate(),
    up.clone(),
  ].filter((d) => d.lengthSq() > 1e-6);

  if (!collision?.ready) return { position: target.clone().addScaledVector(dirs[0]!, gap + 0.2), lookAt: target.clone() };

  let best: { pos: THREE.Vector3; score: number } | null = null;
  for (const d of dirs) {
    const far = target.clone().addScaledVector(d, PROBE_FROM);
    const hit = collision.sweepDistance(far, target);
    const surface = far.clone().lerp(target, hit / PROBE_FROM);
    const pos = surface.clone().addScaledVector(d, gap + radius);
    const overlapped = collision.resolveSphere(pos, radius);
    const onTarget = surface.distanceTo(target) <= SKIN_DEPTH;
    const preferred = opts.prefer?.(pos) ?? true;
    const score = (preferred ? 4 : 0) + (onTarget ? 2 : 0) - (overlapped ? 1 : 0);
    if (!best || score > best.score) best = { pos, score };
    if (preferred && onTarget && !overlapped) break;
  }
  return { position: best!.pos, lookAt: target.clone() };
}
