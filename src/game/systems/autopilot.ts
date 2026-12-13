import {RIGHT_HEART,LEFT_HEART} from './cardiacRoute';
// Pure Autopilot route planning, centerline waypoints, dynamic sizing, and multi-ray obstacle avoidance (no React).
import * as THREE from 'three';
import type { AnatomyDatabase, ClassmateConfig, ScenarioId, Vec3, ZoneEntrance } from '../../data/types';
import type { CollisionWorld } from './collision';
import { planTeleport } from './teleport';
import { entrancesOf } from './zones';

export interface ZoneHop {
  fromZone: string;
  toZone: string;
  entrance: ZoneEntrance;
}

export type AutopilotPlan =
  | {
      kind: 'route';
      target: string;
      label: string;
      destZone: string;
      hops: ZoneHop[];
      region?: string;
      anatomyId?: string;
      unbuiltZone?: string;
    }
  | {
      kind: 'bridge';
      target: string;
      label: string;
      destZone: string;
      region?: string;
      anatomyId?: string;
    }
  | { kind: 'fail'; reason: 'unknown-target' | 'not-teleportable' | 'no-region' | 'undiscovered' };

export interface AutopilotDrive {
  active: boolean;
  /** Unit direction in current world space to steer & fly toward, or null when holding at portal. */
  direction: THREE.Vector3 | null;
  /** Optional unit direction to rotate nose/crosshair toward once arrived near the target landmark. */
  aimDirection?: THREE.Vector3 | null;
  /** Throttle factor 0..1 applied on top of flightSpeed(session.speed, len, boost). */
  throttle: number;
  /** Set by flight collision when hitting a surface, so autopilot can glide around walls. */
  lastWallNormal: THREE.Vector3 | null;
  /** Seconds elapsed since the last wall contact. */
  wallHitAge: number;
  /** Active immediate next-hop zone id, used by useZoneTransitions to block accidental portal ping-pong. */
  targetNextZone?: string | null;
  /** Suppress the portal sweep over a discontinuous phase step. */
  phaseStep?: boolean;
  /** Avoid overshooting a turn while flying at microscopic scale. */
  speedLimit?: number;
}

const ZONE_CRUISE_SCALES: Record<string, number> = {
  exterior: 1.0,
  mouth: 0.24,
  pharynx: 0.18,
  nasal_cavity: 0.18,
  esophagus: 0.18,
  stomach: 0.24,
  small_intestine: 0.16,
  large_intestine: 0.24,
  hepatobiliary: 0.16,
  trachea: 0.16,
  lungs: 0.18,
  heart: 0.16,
  brain: 0.16,
  bloodstream: 0.16,
  urinary: 0.18,
  musculoskeletal: 0.28,
  integumentary: 0.18,
  reproductive_tract: 0.18,
};

export const ZONE_RAILS: Record<string, Vec3[]> = {
  mouth: [
    [0, 0.08, 1.8],
    [0, 0.06, -1.6],
  ],
  nasal_cavity: [
    [0.42, 0.05, 2.0],
    [0.4, 0.02, 1.15],
    [0.4, -0.02, 0.0],
    [0.36, -0.08, -1.35],
    [0, -0.1, -1.85],
  ],
  pharynx: [
   [0,1.35,1.4],[-.125,.015,-.114],[0,-.79,.075],[0,-1.29,.307],[0,-1.7,.45],
  ],
  esophagus: [
    [0.04, 2.2, -0.15],
    [-0.1, 0.5, 0.7],
    [-0.35, -4.0, 0.3],
    [-0.82, -8.5, -1.4],
  ],
  stomach: [
    [-.21,1.68,.22],[-.45,1.57,-.53],[-.97,1.36,-1.59],[-1.02,.18,-1.63],
    [-.35,-.58,-1.65],[.38,-.66,-1.53],[1.145,-.74,-1.139]
  ],
  small_intestine: [
    [-1.8, 1.8, 0.4],
    [-1.3, 1.8, 0.4],
    [-0.4, 1.9, 0.3],
    [0.7, 1.75, 0.1],
    [1.3, 0.9, 0.0],
    [1.35, -0.2, 0.0],
    [1.0, -1.35, 0.05],
    [-0.1, -1.75, 0.2],
    [-1.2, -1.3, 0.2],
    [-1.6, -0.2, 0.3],
    [-1.2, 0.6, 1.6],
    [0.1, 0.9, 2.3],
    [1.5, 0.3, 2.1],
    [1.5, -0.9, 2.6],
    [0.2, -1.4, 3.3],
    [-1.3, -0.6, 3.6],
    [-1.2, 0.8, 4.5],
    [0.2, 1.0, 5.2],
    [1.4, 0.0, 5.0],
    [1.7, -1.3, 4.4],
    [1.7, -2.4, 4.2],
    [1.7, -2.9, 4.2],
  ],
  large_intestine: [
    [-0.2, -1.45, 0.35],
    [1.6, -1.5, 0.0],
    [1.6, 0.4, 0.1],
    [1.6, 2.0, 0.2],
    [1.0, 3.5, 0.6],
    [0.0, 3.2, 1.4],
    [-1.2, 3.4, 1.0],
    [-2.4, 3.8, 0.1],
    [-2.8, 2.2, -0.2],
    [-2.6, -0.6, -0.3],
    [-1.8, -2.4, -0.6],
    [-0.8, -3.6, -0.9],
    [-0.25, -5.2, -1.0],
  ],
  hepatobiliary: [
    [0.3, -4.1, 0.9],
    [0.3, -2.0, 0.9],
    [0.35, 0.4, 0.85],
    [0.3, 2.0, 2.4],
  ],
  trachea: [
    [0,2.85,.1],[0,2.54,0],[0,2.09,0],[0,1.66,0],[0,-1.6,0],[-.14,-2.05,0],[-.36,-2.54,0],[-.51,-2.92,0],
  ],
  lungs: [
    [0,4.4,.4],[0,2.7,2],[0,1,3.6],[0,.2,2.2],[-.5,-.5,2.6],
  ],
  heart: RIGHT_HEART,
  brain: [
    [0, 1.6, -4.2],
    [0, 0.6, -4.2],
    [0, 0.4, -2.0],
    [0, 0.3, 0.0],
  ],
  urinary: [
    [0, 2.6, 4.4],
    [0, 1.8, 3.4],
    [0, 0.8, 1.8],
    [0, 0.2, 0.6],
  ],
  musculoskeletal: [
    [0, 3.0, 8.2],
    [0, 2.4, 5.2],
    [0, 1.2, 2.0],
  ],
  integumentary: [
    [0, 1.6, 4.8],
    [0, 0.8, 2.4],
    [0, 0.2, 0.4],
  ],
  reproductive_tract: [
    [0.0, -9.8, 1.5],
    [0.0, -6.5, 0.9],
    [0.0, -2.8, -0.4],
    [0.0, -1.4, -0.18],
    [0.0, 0.0, 0.0],
    [0.0, 1.8, 0.45],
    [1.2, 0.1, 0.0],
    [3.6, 0.4, -0.2],
    [6.5, 4.5, -0.6],
    [8.6, 4.2, -1.4],
    [9.1, 1.5, -1.5],
  ],
  bloodstream: [
    [0.0, -4.0, 0.0],
    [0.0, -2.0, 0.0],
    [0.0, 0.0, 0.0],
    [0.0, 2.0, 0.0],
    [0.0, 3.7, -0.1],
    [0.0, 5.6, -0.1],
  ],
};

/**
 * Compute ideal target `busScale` for Autopilot in `zoneId`: automatically shrinks for tight passages,
 * wall rubs (`wallRubbing`), and narrow upcoming portal thresholds (`nextHopMaxBusScale`).
 */
export function getAutopilotCruiseScale(
  zoneId: string,
  nextHopMaxBusScale: number | undefined,
  wallRubbing = false,
): number {
  let target = ZONE_CRUISE_SCALES[zoneId] ?? 0.2;
  if (wallRubbing) target = Math.min(target, zoneId === 'exterior' ? 0.35 : 0.11);
  if (nextHopMaxBusScale !== undefined) {
    target = Math.min(target, nextHopMaxBusScale * 0.85);
  }
  return THREE.MathUtils.clamp(target, 0, 1);
}

/**
 * Compute ordered open-lumen centerline waypoints from `fromPos` to `goalPos` inside `zoneId`
 * (handles both forward and reverse traversal so Autopilot routes around septa, palates, and curves).
 */
export function getZoneNavWaypoints(zoneId: string, fromPos: THREE.Vector3, goalPos: THREE.Vector3): THREE.Vector3[] {
  if (zoneId === 'nasal_cavity') {
    const leftRail = [
      new THREE.Vector3(-0.42, 0.05, 2.0),
      new THREE.Vector3(-0.4, 0.02, 1.15),
      new THREE.Vector3(-0.4, -0.02, 0.0),
      new THREE.Vector3(-0.36, -0.08, -1.35),
      new THREE.Vector3(0, -0.1, -1.85),
    ];
    const rightRail = [
      new THREE.Vector3(0.42, 0.05, 2.0),
      new THREE.Vector3(0.4, 0.02, 1.15),
      new THREE.Vector3(0.4, -0.02, 0.0),
      new THREE.Vector3(0.36, -0.08, -1.35),
      new THREE.Vector3(0, -0.1, -1.85),
    ];
    // If crossing laterally across the nasal septum anteriorly, route cleanly through the open posterior choanae!
    if (fromPos.x * goalPos.x < -0.02 && Math.max(fromPos.z, goalPos.z) > -1.3) {
      const firstSide = fromPos.x < 0 ? leftRail : rightRail;
      const secondSide = goalPos.x < 0 ? leftRail : rightRail;
      const pA = getRailSlice(firstSide, fromPos, firstSide[4]!);
      const pB = getRailSlice(secondSide, secondSide[4]!, goalPos);
      return [...pA, ...pB, goalPos.clone()];
    }
    const chosen = fromPos.x < -0.05 || goalPos.x < -0.05 ? leftRail : rightRail;
    return [...getRailSlice(chosen, fromPos, goalPos), goalPos.clone()];
  }

  const side=zoneId.endsWith('_left')?1:-1;
  const rail:Vec3[]|undefined= zoneId.startsWith('ear_canal_')?
   [[side*.9,4,3.4],[side*.9,2,3.4],[side*.85,1.35,3.37],[side*.64,.38,3.1],[side*.32,.04,2.45],[0,0,1.2],[0,-.26,.04]]:
   zoneId.startsWith('middle_ear_')?[[0,-.26,-.04],[0,-.26,-.55],[0,-.25,-1.46],[-side*.12,-.12,-2.2],[-side*.45,-.48,-2.72],[-side*.73,-.79,-3.19],[-side*1.02,-1.06,-4.38],[-side*1.2,-1.2,-5.5]]:
   zoneId==='heart'&&fromPos.x>0 ? LEFT_HEART:ZONE_RAILS[zoneId];
  if (!rail || rail.length === 0) return [goalPos.clone()];

  const pts = rail.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  return [...getRailSlice(pts, fromPos, goalPos), goalPos.clone()];
}

function getRailSlice(pts: THREE.Vector3[], fromPos: THREE.Vector3, goalPos: THREE.Vector3): THREE.Vector3[] {
  let startIdx = 0;
  let endIdx = 0;
  let bestStart = Infinity;
  let bestEnd = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const ds = pts[i]!.distanceToSquared(fromPos);
    if (ds < bestStart) {
      bestStart = ds;
      startIdx = i;
    }
    const de = pts[i]!.distanceToSquared(goalPos);
    if (de < bestEnd) {
      bestEnd = de;
      endIdx = i;
    }
  }

  const out: THREE.Vector3[] = [];
  const step = startIdx <= endIdx ? 1 : -1;
  for (let i = startIdx; ; i += step) {
    const p = pts[i]!;
    // Skip waypoints too close to start or practically identical to goal
    if (p.distanceTo(fromPos) > 0.35 && p.distanceTo(goalPos) > 0.4) {
      out.push(p);
    }
    if (i === endIdx) break;
  }
  return out;
}

/**
 * Sample a smooth centripetal Catmull-Rom invisible rail track along `zoneId`'s open lumen from
 * `fromPos` to `goalPos`, eliminating sharp corners and wall-scraping transitions.
 */
export function buildSmoothZoneTrack(
  zoneId: string,
  fromPos: THREE.Vector3,
  goalPos: THREE.Vector3,
  stepDist = 0.38,
): THREE.Vector3[] {
  const raw = getZoneNavWaypoints(zoneId, fromPos, goalPos);
  const ctrl: THREE.Vector3[] = [fromPos.clone()];
  for (const p of raw) {
    if (p.distanceTo(ctrl[ctrl.length - 1]!) > 0.08) ctrl.push(p.clone());
  }
  if (ctrl.length < 2) return [goalPos.clone()];
  if (ctrl.length === 2) return [goalPos.clone()];
  const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal', 0.5);
  const len = curve.getLength();
  const segments = Math.min(48, Math.max(4, Math.ceil(len / Math.max(stepDist, 0.15))));
  const pts: THREE.Vector3[] = [];
  for (let i = 1; i <= segments; i++) {
    pts.push(curve.getPoint(i / segments));
  }
  return pts;
}

/**
 * Build a smooth curved flight track in exterior space that arcs cleanly around `bodyCentre`
 * whenever a direct flight chord from `fromPos` to `goalPos` would intersect Linda's body.
 */
export function buildExteriorSafeTrack(
  fromPos: THREE.Vector3,
  goalPos: THREE.Vector3,
  bodyCentre: THREE.Vector3 | null,
  clearance = 0.48,
): THREE.Vector3[] {
  if (!bodyCentre) return [goalPos.clone()];
  const seg = goalPos.clone().sub(fromPos);
  const segLenSq = seg.lengthSq();
  if (segLenSq < 1e-6) return [goalPos.clone()];

  const toBody = bodyCentre.clone().sub(fromPos);
  const t = THREE.MathUtils.clamp(toBody.dot(seg) / segLenSq, 0, 1);
  // Skip arc diversion only when practically adjacent to the portal itself
  if (t > 0.92 && fromPos.distanceTo(goalPos) < clearance) {
    return [goalPos.clone()];
  }
  const closest = fromPos.clone().addScaledVector(seg, t);
  const segDir = seg.clone().normalize();
  const radial = closest.clone().sub(bodyCentre);
  // Force lateral component orthogonal to travel axis so head-on chords never fold back through bodyCentre.
  radial.addScaledVector(segDir, -radial.dot(segDir));
  const dist = closest.distanceTo(bodyCentre);
  if (dist >= clearance) return [goalPos.clone()];

  if (radial.lengthSq() < 1e-4) {
    const up = new THREE.Vector3(0, 1, 0);
    radial.crossVectors(segDir, Math.abs(segDir.y) < 0.9 ? up : new THREE.Vector3(0, 0, 1));
    radial.y += 0.25;
  }
  radial.normalize();

  const arcR = clearance + 0.18;
  const p1 = bodyCentre.clone().addScaledVector(radial, arcR).addScaledVector(segDir, -clearance * 0.45);
  const p2 = bodyCentre.clone().addScaledVector(radial, arcR).addScaledVector(segDir, clearance * 0.45);
  if (p1.y < 0.25) p1.y = 0.35;
  if (p2.y < 0.25) p2.y = 0.35;

  const curve = new THREE.CatmullRomCurve3([fromPos.clone(), p1, p2, goalPos.clone()], false, 'centripetal', 0.5);
  const out: THREE.Vector3[] = [];
  for (let i = 1; i <= 12; i++) out.push(curve.getPoint(i / 12));
  return out;
}

/**
 * Shortest portal chain from `fromZone` to `toZone` using BFS over `entrancesOf`.
 * Returns `[]` if already in `toZone`, or `null` if disconnected (e.g. teleport-only zone).
 */
export function findZonePath(
  config: ClassmateConfig,
  scenarioId: ScenarioId,
  fromZone: string,
  toZone: string,
  builtZones?: ReadonlySet<string>,
): ZoneHop[] | null {
  if (fromZone === toZone) return [];
  const zoneIds = new Set(config.zones.map((z) => z.id));
  const visited = new Set<string>([fromZone]);
  const queue: Array<{ zone: string; path: ZoneHop[] }> = [{ zone: fromZone, path: [] }];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const entrances = entrancesOf(config, scenarioId, cur.zone);
    for (const entrance of entrances) {
      const next = entrance.to;
      if (visited.has(next)) continue;
      if (next !== 'exterior' && !zoneIds.has(next)) continue;
      if (builtZones && next !== toZone && next !== 'exterior' && !builtZones.has(next)) continue;
      const nextPath = [...cur.path, { fromZone: cur.zone, toZone: next, entrance }];
      if (next === toZone) return nextPath;
      visited.add(next);
      queue.push({ zone: next, path: nextPath });
    }
  }
  return null;
}

/**
 * Resolve any teleport/map target (zoneId, anatomyId, or minimapRegion) into an Autopilot route.
 * Uses `kind: 'route'` when reachable via portals (or already in destination), or `kind: 'bridge'`
 * when the target lies in a teleport-only / disconnected zone.
 */
export function resolveAutopilotPlan(
  target: string,
  ctx: {
    config: ClassmateConfig;
    anatomy: AnatomyDatabase;
    scenarioId: ScenarioId;
    currentZone: string;
    builtZones: ReadonlySet<string>;
  },
): AutopilotPlan {
  const { config, anatomy, scenarioId, currentZone, builtZones } = ctx;
  const tp = planTeleport(target, { config, anatomy, builtZones, allowAnyAnatomy: true });
  if (tp.kind === 'fail') return { kind: 'fail', reason: tp.reason };

  const destZone = tp.kind === 'zone' ? tp.zoneId : 'exterior';
  const label =
    anatomy[target]?.name ?? config.zones.find((z) => z.id === target)?.title ?? target.replace(/_/g, ' ');
  const hops = findZonePath(config, scenarioId, currentZone, destZone, builtZones);

  const meta = {
    ...(tp.kind === 'region' && { region: tp.region }),
    ...(tp.kind === 'region' && tp.unbuiltZone && { unbuiltZone: tp.unbuiltZone }),
    ...(tp.anatomyId && { anatomyId: tp.anatomyId }),
  };

  if (hops !== null) {
    return { kind: 'route', target, label, destZone, hops, ...meta };
  }
  return { kind: 'bridge', target, label, destZone, ...meta };
}

/**
 * Smoothly shrink `busScale` when approaching a portal whose `maxBusScale` is smaller than the current bus.
 * Returns `null` if no scaling change is needed.
 */
export function computePortalScaleTarget(
  currentScale: number,
  maxBusScale: number | undefined,
  dt: number,
): number | null {
  if (maxBusScale === undefined || dt <= 0) return null;
  const desired = Math.max(0, maxBusScale * 0.78);
  if (currentScale <= desired + 0.002) return null;
  return THREE.MathUtils.lerp(currentScale, desired, 1 - Math.exp(-dt * 8));
}

const tmpDelta = new THREE.Vector3();
const tmpDir = new THREE.Vector3();
const tmpU = new THREE.Vector3();
const tmpV = new THREE.Vector3();
const tmpCand = new THREE.Vector3();
const tmpRayEnd = new THREE.Vector3();

const WHISKER_ANGLES: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0.42, 0],
  [-0.42, 0],
  [0, 0.42],
  [0, -0.42],
  [0.85, 0],
  [-0.85, 0],
  [0, 0.85],
  [0, -0.85],
];

/**
 * Multi-ray forward whisker probe: selects the unobstructed direction best aligned with `goalPos`,
 * preventing walls or curved obstacles from derailing Autopilot away from its target.
 */
export function chooseObstacleAvoidDirection(
  busPos: THREE.Vector3,
  goalPos: THREE.Vector3,
  curForward: THREE.Vector3,
  collision: CollisionWorld,
  probeDist: number,
  radius: number,
): THREE.Vector3 {
  tmpDir.subVectors(goalPos, busPos);
  if (tmpDir.lengthSq() < 1e-10) return curForward.clone().normalize();
  tmpDir.normalize();

  if (!collision.ready || probeDist <= 1e-6) return tmpDir.clone();

  // Build stable orthogonal basis (tmpDir, tmpU, tmpV)
  const ref = Math.abs(tmpDir.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  tmpU.crossVectors(ref, tmpDir).normalize();
  tmpV.crossVectors(tmpDir, tmpU).normalize();

  let bestDir = tmpDir.clone();
  let bestScore = -Infinity;

  for (const [ax, ay] of WHISKER_ANGLES) {
    tmpCand
      .copy(tmpDir)
      .multiplyScalar(Math.cos(ax) * Math.cos(ay))
      .addScaledVector(tmpU, Math.sin(ax))
      .addScaledVector(tmpV, Math.cos(ax) * Math.sin(ay))
      .normalize();

    tmpRayEnd.copy(busPos).addScaledVector(tmpCand, probeDist);
    const hitDist = collision.sweepDistance(busPos, tmpRayEnd);
    const clearance = THREE.MathUtils.clamp(hitDist / probeDist, 0, 1);
    const alignGoal = tmpCand.dot(tmpDir);
    const alignCur = tmpCand.dot(curForward);
    const blockedPenalty = hitDist < radius * 1.6 || hitDist < probeDist * 0.55 ? -1.8 : 0;
    const score = clearance * 2.6 + alignGoal * 0.85 + alignCur * 0.15 + blockedPenalty;

    if (score > bestScore) {
      bestScore = score;
      bestDir = tmpCand.clone();
    }
  }
  return bestDir;
}

/**
 * Compute desired world-space steering unit vector & throttle toward `goalPos`,
 * gently deflecting along `wallNormal` when sliding against curved tissue/walls.
 */
export function computeSteeringStep(
  busPos: THREE.Vector3,
  goalPos: THREE.Vector3,
  arrivalRadius: number,
  slowdownDist: number,
  wallNormal?: THREE.Vector3 | null,
): { arrived: boolean; direction: THREE.Vector3; throttle: number; distance: number } {
  tmpDelta.subVectors(goalPos, busPos);
  const distance = tmpDelta.length();
  if (distance <= arrivalRadius) {
    return { arrived: true, direction: new THREE.Vector3(0, 0, 0), throttle: 0, distance };
  }
  tmpDir.copy(tmpDelta).divideScalar(distance);
  if (wallNormal && wallNormal.lengthSq() > 0.5) {
    const into = tmpDir.dot(wallNormal);
    if (into < 0.25) {
      tmpDir.addScaledVector(wallNormal, 0.45 - into).normalize();
    }
  }
  const throttle = slowdownDist > 0 && distance < slowdownDist ? THREE.MathUtils.clamp(distance / slowdownDist, 0.28, 1) : 1;
  return { arrived: false, direction: tmpDir.clone(), throttle, distance };
}
