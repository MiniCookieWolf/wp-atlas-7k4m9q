// Pure Autopilot route planning & steering math (no React).
import * as THREE from 'three';
import type { AnatomyDatabase, ClassmateConfig, ScenarioId, ZoneEntrance } from '../../data/types';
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
  | { kind: 'fail'; reason: 'unknown-target' | 'not-teleportable' | 'no-region' };

export interface AutopilotDrive {
  active: boolean;
  /** Unit direction in current world space to steer & fly toward, or null when holding at portal. */
  direction: THREE.Vector3 | null;
  /** Throttle factor 0..1 applied on top of flightSpeed(session.speed, len, boost). */
  throttle: number;
  /** Set by flight collision when hitting a surface, so autopilot can glide around walls. */
  lastWallNormal: THREE.Vector3 | null;
  /** Seconds elapsed since the last wall contact. */
  wallHitAge: number;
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
  const tp = planTeleport(target, { config, anatomy, builtZones });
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
  const desired = Math.max(0.02, maxBusScale * 0.88);
  if (currentScale <= desired + 0.002) return null;
  return THREE.MathUtils.lerp(currentScale, desired, 1 - Math.exp(-dt * 8));
}

const tmpDelta = new THREE.Vector3();
const tmpDir = new THREE.Vector3();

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
