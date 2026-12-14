import {marisRoutineStore,sampleMarisRoutine} from './marisRoutine';
// C3.1 Zone graph + seamless transitions (PLAN.md §4.2). Pure logic; the scene side is useZoneTransitions/ZoneScene.
//
// Each interior zone is its own level in its own coordinates, authored magnified (`unitScale` real metres per zone
// unit). Flying into an entrance sphere starts a short "whoosh"; at its peak the zones swap and the bus comes out of
// the matching entrance on the other side (the shared tunnel stretch), keeping its speed in bus lengths per second.
import * as THREE from 'three';
import { exteriorEntrances, type ClassmateConfig, type ScenarioId, type Vec3, type ZoneEntrance } from '../../data/types';

/** Real metres per zone unit when a zone doesn't say (mouth: ~5 units ≈ 8 cm of Linda). */
export const DEFAULT_ZONE_UNIT = 0.016;
/** Whoosh ramp up to the swap, and back down after it (s). Together under the 0.5 s budget. */
export const WHOOSH_OUT = 0.2;
export const WHOOSH_IN = 0.25;
/** Re-arm an arrival entrance once the bus is this many radii away from it. */
const REARM = 1.2;
/** Disarmed entrance still fires if the bus heads back out through its centre (exterior / default). */
const BACK_OUT = 0.2;
/** Wider capture factor inside interior zones so flying near open sleeve walls never slips past the portal. */
export const INTERIOR_CAPTURE_SCALE = 1.45;
/** Outer halo multiplier on exterior entrances so manual warps trigger cleanly outside the lip/nostril surface before clipping. */
export const EXTERIOR_CAPTURE_SCALE = 1.55;

const tmpSegAB = new THREE.Vector3();
const tmpSegAP = new THREE.Vector3();
const tmpProj = new THREE.Vector3();
const tmpPortal = new THREE.Vector3();
const tmpOut = new THREE.Vector3();
const tmpBox = new THREE.Box3();

/** Closest distance from `point` to the finite line segment `[a, b]`. */
export function distanceToSegment(point: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3): number {
  tmpSegAB.subVectors(b, a);
  const lenSq = tmpSegAB.lengthSq();
  if (lenSq < 1e-10) return point.distanceTo(b);
  tmpSegAP.subVectors(point, a);
  const t = THREE.MathUtils.clamp(tmpSegAP.dot(tmpSegAB) / lenSq, 0, 1);
  tmpProj.copy(a).addScaledVector(tmpSegAB, t);
  return point.distanceTo(tmpProj);
}

export interface FindEntranceOptions {
  /** Previous frame bus position for swept-segment portal detection (stops high-speed tunneling). */
  prevPos?: THREE.Vector3 | null;
  /** True inside interior zones so sleeve walls capture reliably and reverse-outs don't slip past. */
  isInterior?: boolean;
  /** Interior zone spawn position, used to detect crossing outward past a disarmed portal plane. */
  zoneSpawn?: Vec3 | null;
  /** Optional zone id to ignore (prevents Autopilot ping-ponging back into a just-exited zone). */
  ignoreToZone?: string | null;
  /** Exterior bus collision radius (adds nose clearance so manual warps trigger right before clipping into surfaces). */
  busRadius?: number;
}

export interface FindEntranceResult {
  hit: ZoneEntrance | null;
  disarmed: string | null;
  tooBig: ZoneEntrance | null;
}

export function zoneUnit(config: ClassmateConfig | null, zoneId: string): number {
  if (zoneId === 'exterior') return 1 / (config?.sizeScale ?? 1);
  return config?.zones.find((z) => z.id === zoneId)?.unitScale ?? DEFAULT_ZONE_UNIT;
}

export type BoneLookup = Map<string, THREE.Object3D>;

const normalizeBoneKey = (n: string) => n.replace(/[._]/g, '').toLowerCase();

/** Collect all skeleton bones from a posed character root, keyed case-insensitively without `.` or `_`. */
export function buildBoneLookup(root: THREE.Object3D | null): BoneLookup {
  const map: BoneLookup = new Map();
  if (!root) return map;
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    if ((o as THREE.Bone).isBone) {
      const k = normalizeBoneKey(o.name);
      if (!map.has(k)) map.set(k, o);
    }
  });
  return map;
}

/** Resolve an entrance's live world position, locking onto its bound skeleton bone if present. */
export function resolveEntrancePosition(
  entrance: ZoneEntrance,
  bones?: BoneLookup | null,
  out = new THREE.Vector3(),
): THREE.Vector3 {
  if (entrance.bone && bones && bones.size > 0) {
    const bone = bones.get(normalizeBoneKey(entrance.bone));
    if (bone) {
      bone.updateWorldMatrix(true, false);
      const off = entrance.boneOffset ?? [0, 0, 0];
      out.set(off[0], off[1], off[2]);
      return bone.localToWorld(out);
    }
  }
  return out.set(entrance.position[0], entrance.position[1], entrance.position[2]);
}

/** Entrances of a zone; the exterior's depend on the scenario pose. */
export function entrancesOf(config: ClassmateConfig | null, scenarioId: ScenarioId, zoneId: string): ZoneEntrance[] {
  if (!config) return [];
  if (zoneId === 'exterior') {
    const doors=exteriorEntrances(config,scenarioId);
    if(config.id!=='maris'||scenarioId!=='whole_day'||!sampleMarisRoutine(marisRoutineStore.getState().hour).submerged)return doors;
    // The hybrid pinnae seal on a dive. Use the mandibular fat channels
    // on the corresponding sides instead, including for scanner and autopilot.
    return doors.map((e):ZoneEntrance=>{
      if(!e.id.startsWith('enter_ear_'))return e;
      const left=e.id.endsWith('left'),side=left?'left':'right',sign=left?1:-1;
      return {...e,id:'enter_acoustic_fat_'+side,to:'middle_ear_'+side,bone:'jaw',
        boneOffset:[sign*2.26,-.84,1.5],radius:.63,
        arrival:{position:[sign*3.54,0,0],lookAt:[0,0,0]}};
    });
  }
  return config.zones.find((z) => z.id === zoneId)?.entrances ?? [];
}

/** Like `entrancesOf`, resolving bone-bound exterior entrances to their live world positions. */
export function resolveZoneEntrances(
  config: ClassmateConfig | null,
  scenarioId: ScenarioId,
  zoneId: string,
  bones?: BoneLookup | null,
): ZoneEntrance[] {
  const raw = entrancesOf(config, scenarioId, zoneId);
  if (zoneId !== 'exterior' || !bones || bones.size === 0) return raw;
  const tmp = new THREE.Vector3();
  return raw.map((e) => {
    if (!e.bone) return e;
    resolveEntrancePosition(e, bones, tmp);
    return { ...e, position: [tmp.x, tmp.y, tmp.z] as Vec3 };
  });
}

/** Interior zones to keep in memory: the current one plus every zone one entrance away (never two steps). */
export function keepLoaded(config: ClassmateConfig | null, scenarioId: ScenarioId, zoneId: string): Set<string> {
  const keep = new Set<string>();
  if (zoneId !== 'exterior') keep.add(zoneId);
  for (const e of entrancesOf(config, scenarioId, zoneId)) if (e.to !== 'exterior') keep.add(e.to);
  return keep;
}

/**
 * The entrance the bus crossed into, if it is small enough to use it. `disarmed` (the entrance the bus just came out
 * of) is ignored until the bus has left it; also reports `tooBig` when the bus hits an entrance oversized.
 */
export function findEntrance(
  pos: THREE.Vector3,
  busScale: number,
  list: ZoneEntrance[],
  disarmed: string | null,
  opts?: FindEntranceOptions,
): FindEntranceResult {
  const isInterior = Boolean(opts?.isInterior);
  const captureScale = isInterior ? INTERIOR_CAPTURE_SCALE : EXTERIOR_CAPTURE_SCALE;
  const radiusPadding = !isInterior ? (opts?.busRadius ?? 0) * 0.85 : 0;
  const ignoreTo = opts?.ignoreToZone ?? null;
  let still = disarmed;
  let hit: ZoneEntrance | null = null;
  let bestHitDist = Infinity;
  let tooBig: ZoneEntrance | null = null;
  let bestTooBigDist = Infinity;

  for (const e of list) {
    tmpPortal.set(e.position[0], e.position[1], e.position[2]);
    const endDist = pos.distanceTo(tmpPortal);
    const segDist = opts?.prevPos ? distanceToSegment(tmpPortal, opts.prevPos, pos) : endDist;
    const captureRadius = e.radius * captureScale + radiusPadding;
    const fits = busScale <= (e.maxBusScale ?? 1);
    const ignored = ignoreTo !== null && e.to === ignoreTo;

    if (e.id === disarmed) {
      if (endDist > captureRadius * REARM) {
        still = null;
      } else if (!ignored) {
        const backOutRadius = isInterior ? e.radius * 0.45 : e.radius * BACK_OUT;
        let crossedOut = segDist <= backOutRadius;
        if (!crossedOut && isInterior && opts?.zoneSpawn) {
          tmpOut.set(
            e.position[0] - opts.zoneSpawn[0],
            e.position[1] - opts.zoneSpawn[1],
            e.position[2] - opts.zoneSpawn[2],
          );
          if (tmpOut.lengthSq() > 1e-8) {
            tmpOut.normalize();
            const pastPlane =
              (pos.x - e.position[0]) * tmpOut.x +
              (pos.y - e.position[1]) * tmpOut.y +
              (pos.z - e.position[2]) * tmpOut.z;
            if (pastPlane >= 0 && segDist <= captureRadius * 1.15) {
              crossedOut = true;
            }
          }
        }
        if (crossedOut) {
          if (fits && segDist < bestHitDist) {
            hit = e;
            bestHitDist = segDist;
            still = null;
          } else if (!fits && segDist < bestTooBigDist) {
            tooBig = e;
            bestTooBigDist = segDist;
          }
        }
      }
      continue;
    }

    if (ignored) continue;

    if (segDist <= captureRadius) {
      if (fits && segDist < bestHitDist) {
        hit = e;
        bestHitDist = segDist;
      } else if (!fits && segDist < bestTooBigDist) {
        tooBig = e;
        bestTooBigDist = segDist;
      }
    }
  }
  return { hit, disarmed: still, tooBig };
}

/**
 * Interior OOB guard: if `pos` leaves the tight organ `meshBox` (+0.15 margin), check if it slipped past an
 * open portal sleeve (`kind: 'portal'`) so we can still transition cleanly, or escaped elsewhere (`kind: 'oob'`).
 */
export function checkInteriorBounds(
  pos: THREE.Vector3,
  meshBox: THREE.Box3,
  entrances: ZoneEntrance[],
): { kind: 'inside' } | { kind: 'portal'; entrance: ZoneEntrance } | { kind: 'oob' } {
  if (meshBox.isEmpty()) return { kind: 'inside' };
  tmpBox.copy(meshBox).expandByScalar(0.15);
  if (tmpBox.containsPoint(pos)) return { kind: 'inside' };

  let best: ZoneEntrance | null = null;
  let bestDist = Infinity;
  for (const e of entrances) {
    tmpPortal.set(e.position[0], e.position[1], e.position[2]);
    const d = pos.distanceTo(tmpPortal);
    if (d <= Math.max(e.radius * 3.0, 1.2) && d < bestDist) {
      bestDist = d;
      best = e;
    }
  }
  if (best) return { kind: 'portal', entrance: best };
  return { kind: 'oob' };
}

/** Safe rear exterior coordinates when exiting out of the distal large intestine. */
export function rearExteriorArrival(scenarioId: ScenarioId): { position: Vec3; lookAt: Vec3; entranceId: null } {
  if (scenarioId === 'sleeping') {
    return { position: [-0.36, 0.72, -0.34], lookAt: [-0.75, 0.72, -0.34], entranceId: null };
  }
  if (scenarioId === 'couch') {
    return { position: [0.02, 0.74, -0.52], lookAt: [0.02, 0.74, -0.92], entranceId: null };
  }
  if (scenarioId === 'clinic') {
    return { position: [0.24, 0.96, -0.05], lookAt: [0.58, 0.96, -0.05], entranceId: null };
  }
  return { position: [0.02, 0.56, -0.36], lookAt: [0.02, 0.56, -0.78], entranceId: null };
}

/**
 * Where the bus comes out after moving from zone `from` into zone `to`: just inside the entrance of `to` that leads
 * back to `from`, heading into the zone (toward its spawn). Falls back to rear exit or spawn itself.
 */
export function arrival(
  config: ClassmateConfig | null,
  scenarioId: ScenarioId,
  from: string,
  to: string,
  spawnOf: (zoneId: string) => { position: Vec3; lookAt?: Vec3 },
  fromEntranceId?: string | null,
  bones?: BoneLookup | null,
): { position: Vec3; lookAt: Vec3; entranceId: string | null } {
  if (from === 'large_intestine' && to === 'exterior') {
    const hips = bones?.get('hips');
    if (hips) {
      hips.updateWorldMatrix(true, false);
      const pos = hips.localToWorld(new THREE.Vector3(0, -0.02, 0.24));
      const look = hips.localToWorld(new THREE.Vector3(0, -0.02, 0.64));
      return {
        position: [pos.x, pos.y, pos.z],
        lookAt: [look.x, look.y, look.z],
        entranceId: null,
      };
    }
    return rearExteriorArrival(scenarioId);
  }
  const spawn = spawnOf(to);
  const candidates = resolveZoneEntrances(config, scenarioId, to, bones).filter((e) => e.to === from);
  let back = candidates[0];
  if (candidates.length > 1 && fromEntranceId) {
    if (fromEntranceId.endsWith('_left')) {
      back = candidates.find((e) => e.id.endsWith('_left')) ?? back;
    } else if (fromEntranceId.endsWith('_right')) {
      back = candidates.find((e) => e.id.endsWith('_right')) ?? back;
    }
  }
  const landing = fromEntranceId && resolveZoneEntrances(config, scenarioId, from, bones)
    .find(e => e.id === fromEntranceId && e.to === to)?.arrival;
  if (landing) return { ...landing, entranceId: back?.id ?? null };
  if (!back) {
    const p = new THREE.Vector3(...spawn.position);
    const look = spawn.lookAt ? new THREE.Vector3(...spawn.lookAt) : p.clone().add(new THREE.Vector3(0, 0, -1));
    return { position: p.toArray() as Vec3, lookAt: look.toArray() as Vec3, entranceId: null };
  }
  const at = new THREE.Vector3(...back.position);
  const dir = new THREE.Vector3(...spawn.position).sub(at);
  if (dir.lengthSq() < 1e-9) dir.set(0, 0, -1);
  dir.normalize();
  const position = at.clone().addScaledVector(dir, back.radius * 0.5);
  return {
    position: position.toArray() as Vec3,
    lookAt: position.clone().add(dir).toArray() as Vec3,
    entranceId: back.id,
  };
}

export type TransitionPhase = 'idle' | 'out' | 'hold' | 'in';
export interface TransitionState {
  phase: TransitionPhase;
  t: number;
  target: string | null;
}
export const IDLE: TransitionState = { phase: 'idle', t: 0, target: null };

/**
 * Advance the transition by `dt`. `hit` = entrance the bus is in this frame (idle only). `ready(zone)` = that zone's
 * scene can be shown now. Returns the new state, the whoosh strength 0..1 and, on the swap frame, the zone to switch to.
 * Slow device: if the target isn't ready at the whoosh peak, stay in `hold` (bus held in the tunnel) until it is.
 */
export function stepTransition(
  s: TransitionState,
  dt: number,
  hit: ZoneEntrance | null,
  ready: (zoneId: string) => boolean,
): { state: TransitionState; whoosh: number; swap?: string } {
  switch (s.phase) {
    case 'idle':
      return hit ? { state: { phase: 'out', t: 0, target: hit.to }, whoosh: 0 } : { state: s, whoosh: 0 };
    case 'out':
    case 'hold': {
      const t = s.t + dt;
      if (s.phase === 'out' && t < WHOOSH_OUT) return { state: { ...s, t }, whoosh: t / WHOOSH_OUT };
      if (s.target !== null && ready(s.target))
        return { state: { phase: 'in', t: 0, target: null }, whoosh: 1, swap: s.target };
      return { state: { ...s, phase: 'hold', t }, whoosh: 1 };
    }
    case 'in': {
      const t = s.t + dt;
      if (t >= WHOOSH_IN) return { state: IDLE, whoosh: 0 };
      return { state: { ...s, t }, whoosh: 1 - t / WHOOSH_IN };
    }
  }
}
