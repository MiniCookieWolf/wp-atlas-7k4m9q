// C3.1 Seamless zone transitions (PLAN.md §4.2): preload neighbours, swept entrance triggers, auto-shrink/OOB guard, whoosh, swap.
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../audio';
import { assetUrl } from '../../data/loader';
import type { ClassmateConfig, ScenarioId, Vec3 } from '../../data/types';
import { useSession } from '../../state';
import type { FlightBounds, FlightEnv } from '../systems/flight';
import type { ZoneLibrary } from '../systems/zoneLibrary';
import {
  arrival,
  checkInteriorBounds,
  entrancesOf,
  findEntrance,
  IDLE,
  keepLoaded,
  stepTransition,
  zoneUnit,
  type TransitionState,
} from '../systems/zones';

/** Flight bounds while a zone's geometry isn't in yet (replaced by the zone's own box once it is). */
const fwdTmp = new THREE.Vector3();
const OPEN_BOUNDS: FlightBounds = { min: [-500, -500, -500], max: [500, 500, 500] };

function modelUrl(config: ClassmateConfig, zoneId: string): string | undefined {
  const model = config.zones.find((z) => z.id === zoneId)?.model;
  return model ? assetUrl(model) : undefined;
}

export function useZoneTransitions(opts: {
  config: ClassmateConfig | null;
  scenarioId: ScenarioId;
  library: ZoneLibrary;
  env: RefObject<FlightEnv>;
  busRoot: RefObject<THREE.Group | null>;
  place: (position: Vec3, lookAt?: Vec3, carry?: boolean, travel?: Vec3) => void;
  exteriorSpawn: { position: Vec3; lookAt?: Vec3 };
  roomBounds: FlightBounds;
  /** Whoosh strength 0..1 for the overlay. */
  whoosh: RefObject<number>;
  /** Tight interior mesh bounding box (used as an OOB safety net when away from portals). */
  meshBox?: RefObject<{ zoneId: string; box: THREE.Box3 } | null>;
}) {
  const { config, scenarioId, library, env, busRoot, place, exteriorSpawn, roomBounds, whoosh, meshBox } = opts;
  const state = useRef<TransitionState>(IDLE);
  const disarmed = useRef<string | null>(null);
  const last = useRef<THREE.Vector3 | null>(null);
  const lastSafePos = useRef<THREE.Vector3 | null>(null);
  const reversing = useRef(false);

  // Zone changes (walk-in, teleport, scenario reset): set scale + bounds synchronously (before the caller places the
  // bus), keep the zone and its neighbours loaded, free the rest.
  useEffect(() => {
    const apply = (zoneId: string) => {
      lastSafePos.current = null;
      last.current = null;
      const e = env.current;
      if (e) {
        e.unit = zoneUnit(config, zoneId);
        e.bounds = zoneId === 'exterior' ? roomBounds : OPEN_BOUNDS;
        e.transitionDamp = 1;
      }
      if (!config) return;
      const keep = keepLoaded(config, scenarioId, zoneId);
      for (const id of keep) library.request(id, modelUrl(config, id));
      library.retain(keep);
    };
    apply(useSession.getState().zoneId);
    return useSession.subscribe((s, prev) => {
      if (s.zoneId !== prev.zoneId) apply(s.zoneId);
    });
  }, [config, scenarioId, library, env, roomBounds]);

  useFrame((_, rawDt) => {
    const b = busRoot.current;
    const e = env.current;
    if (!b || !e || !config) return;
    const session = useSession.getState();
    if (session.paused) return;
    const dt = Math.min(rawDt, 0.05);

    const prevPos = last.current ? last.current.clone() : null;
    if (!last.current) last.current = b.position.clone();
    else {
      const moved = b.position.clone().sub(last.current);
      if (moved.lengthSq() > 1e-12 && (state.current.phase === 'idle' || state.current.phase === 'in')) {
        const nose = b.getWorldDirection(fwdTmp).negate(); // model nose is local -Z
        reversing.current = moved.dot(nose) < 0;
      }
      last.current.copy(b.position);
    }

    const isInterior = session.zoneId !== 'exterior';
    const currentZoneCfg = isInterior ? config.zones.find((z) => z.id === session.zoneId) : undefined;
    const zoneSpawn = currentZoneCfg?.spawn.position ?? null;
    const list = entrancesOf(config, scenarioId, session.zoneId).filter(
      (en) => en.to === 'exterior' || config.zones.some((z) => z.id === en.to),
    );

    let hit = null;
    const phase = state.current.phase;
    if (phase === 'idle' || phase === 'in') {
      const found = findEntrance(b.position, session.busScale, list, disarmed.current, {
        prevPos,
        isInterior,
        zoneSpawn,
      });
      disarmed.current = found.disarmed;
      let candidate = found.hit;
      // Inside interiors, open sleeves lead straight out of geometry; auto-shrink to fit portal if oversized.
      if (!candidate && isInterior && found.tooBig) {
        session.setBusScale(Math.max(0.02, (found.tooBig.maxBusScale ?? 0.25) * 0.92));
        candidate = found.tooBig;
      }
      if (candidate) {
        hit = candidate;
        if (phase === 'in') state.current = IDLE;
      }
    }

    // Tight interior OOB guard: catches sleeve wall grazing that slips past a portal OR wall clipping into void.
    if (
      !hit &&
      state.current.phase === 'idle' &&
      isInterior &&
      meshBox?.current &&
      meshBox.current.zoneId === session.zoneId &&
      !meshBox.current.box.isEmpty()
    ) {
      const guard = checkInteriorBounds(b.position, meshBox.current.box, list);
      if (guard.kind === 'inside') {
        if (!lastSafePos.current) lastSafePos.current = b.position.clone();
        else lastSafePos.current.copy(b.position);
      } else if (guard.kind === 'portal') {
        if (guard.entrance.maxBusScale !== undefined && session.busScale > guard.entrance.maxBusScale) {
          session.setBusScale(Math.max(0.02, guard.entrance.maxBusScale * 0.92));
        }
        hit = guard.entrance;
      } else {
        const safeV = lastSafePos.current ?? (zoneSpawn ? new THREE.Vector3(...zoneSpawn) : null);
        if (safeV) {
          place([safeV.x, safeV.y, safeV.z], currentZoneCfg?.spawn.lookAt, false);
          last.current = null;
        }
      }
    }

    const ready = (id: string) => {
      if (id === 'exterior') return true;
      library.request(id, modelUrl(config, id)); // no-op unless it was freed meanwhile
      return library.isReady(id);
    };
    const step = stepTransition(state.current, dt, hit, ready);
    state.current = step.state;
    whoosh.current = step.whoosh;
    audioEngine.setWhoosh(step.whoosh);
    e.fovKick = step.whoosh;
    e.hold = step.state.phase === 'hold';
    e.transitionDamp = step.state.phase === 'out' ? 0.18 : 1;

    if (step.swap) {
      const from = session.zoneId;
      const spawnOf = (id: string) =>
        id === 'exterior' ? exteriorSpawn : (config.zones.find((z) => z.id === id)?.spawn ?? exteriorSpawn);
      const a = arrival(config, scenarioId, from, step.swap, spawnOf);
      session.setZone(step.swap); // → scale, bounds, preloading (subscription above)
      if (reversing.current) {
        // Face back out of the zone, keep moving in.
        const p = a.position;
        const ahead = a.lookAt;
        const behind: Vec3 = [2 * p[0] - ahead[0], 2 * p[1] - ahead[1], 2 * p[2] - ahead[2]];
        place(p, behind, true, [ahead[0] - p[0], ahead[1] - p[1], ahead[2] - p[2]]);
      } else place(a.position, a.lookAt, true);
      last.current = null;
      lastSafePos.current = null;
      disarmed.current = a.entranceId;
      e.transitionDamp = 1;
    }
  });
}
