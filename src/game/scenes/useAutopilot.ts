// Autopilot scene controller: consumes session.startAutopilot(target), plans multi-zone portal routes,
// auto-adjusts busScale for narrow portals, and drives flight.ts while keeping camera free-look unlocked.
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { AnatomyDatabase, ClassmateConfig, ScenarioId, Vec3 } from '../../data/types';
import { useSession } from '../../state';
import {
  computePortalScaleTarget,
  computeSteeringStep,
  findZonePath,
  resolveAutopilotPlan,
  type AutopilotDrive,
  type AutopilotPlan,
} from '../systems/autopilot';
import { busLength, busRadius } from '../systems/busScale';
import type { CollisionWorld } from '../systems/collision';
import type { FlightEnv } from '../systems/flight';
import { bodyAxisAt, mapPosition, regionCentre, viewpointNear, type RegionAnchor } from '../systems/regions';
import { BUILT_ZONES } from './useTeleport';

function findAnatomyObject(root: THREE.Object3D | null, anatomyId: string): THREE.Object3D | null {
  if (!root) return null;
  let found: THREE.Object3D | null = null;
  root.traverse((obj) => {
    if (found) return;
    if (obj.name === anatomyId || obj.name.startsWith(`${anatomyId}__`)) {
      found = obj;
    }
  });
  return found;
}

function computeZoneLandmarkGoal(
  colliders: THREE.Object3D | null,
  anatomyId: string | undefined,
  zoneSpawnPos: Vec3,
  zoneSpawnLookAt: Vec3 | undefined,
  busPos: THREE.Vector3,
  standoff: number,
): THREE.Vector3 {
  const spawnV = new THREE.Vector3(...zoneSpawnPos);
  if (anatomyId) {
    const obj = findAnatomyObject(colliders, anatomyId);
    if (obj) {
      const box = new THREE.Box3().setFromObject(obj);
      if (!box.isEmpty()) {
        const center = box.getCenter(new THREE.Vector3());
        const approachDir = spawnV.clone().sub(center);
        if (approachDir.lengthSq() < 1e-6) approachDir.subVectors(busPos, center);
        if (approachDir.lengthSq() < 1e-6) approachDir.set(0, 0, 1);
        approachDir.normalize();
        const size = box.getSize(new THREE.Vector3()).length() * 0.35;
        return center.clone().addScaledVector(approachDir, Math.min(Math.max(standoff, size * 0.5), 1.8));
      }
    }
  }
  // If we started far from spawn (e.g. entered from a portal), cruise to spawn;
  // if already near spawn (e.g. bridged into a teleport-only zone), glide forward along lookAt.
  if (busPos.distanceTo(spawnV) > 0.5 || !zoneSpawnLookAt) {
    return spawnV;
  }
  const lookV = new THREE.Vector3(...zoneSpawnLookAt);
  const dir = lookV.clone().sub(spawnV);
  const dist = dir.length();
  if (dist < 0.2) return spawnV;
  dir.normalize();
  return spawnV.clone().addScaledVector(dir, Math.min(dist * 0.7, 2.2));
}

export function useAutopilot(opts: {
  config: ClassmateConfig | null;
  anatomy: AnatomyDatabase;
  scenarioId: ScenarioId;
  anchors: RefObject<RegionAnchor[]>;
  collision: CollisionWorld;
  colliders: RefObject<THREE.Group | null>;
  busRoot: RefObject<THREE.Group | null>;
  spawn: { position: Vec3; lookAt?: Vec3 };
  place: (position: Vec3, lookAt?: Vec3, carry?: boolean, travel?: Vec3) => void;
  env: RefObject<FlightEnv>;
  drive: RefObject<AutopilotDrive>;
}) {
  const { config, anatomy, scenarioId, anchors, collision, colliders, busRoot, spawn, place, env, drive } = opts;
  const activePlan = useRef<AutopilotPlan | null>(null);
  const cachedGoal = useRef<{ zone: string; target: string; pos: THREE.Vector3 } | null>(null);

  useEffect(() => {
    if (!config) return;
    const startFromQueue = () => {
      const session = useSession.getState();
      const target = session.consumeAutopilotTarget();
      if (target === null) return;

      const plan = resolveAutopilotPlan(target, {
        config,
        anatomy,
        scenarioId,
        currentZone: session.zoneId,
        builtZones: BUILT_ZONES,
      });

      cachedGoal.current = null;

      if (plan.kind === 'fail') {
        activePlan.current = null;
        drive.current.active = false;
        drive.current.direction = null;
        session.reportAutopilot({
          target,
          label: target,
          phase: 'unreachable',
          zonePath: [],
          destinationZone: session.zoneId,
          reason: plan.reason,
        });
        return;
      }

      if (plan.kind === 'bridge' && plan.destZone !== session.zoneId) {
        session.setZone(plan.destZone);
        if (plan.destZone === 'exterior') {
          place(spawn.position, spawn.lookAt);
        } else {
          const z = config.zones.find((item) => item.id === plan.destZone);
          if (z) place(z.spawn.position, z.spawn.lookAt);
        }
      }

      activePlan.current = plan;
      drive.current.active = true;
      drive.current.direction = null;
      drive.current.throttle = 1;

      const zonePath =
        plan.kind === 'route'
          ? [session.zoneId, ...plan.hops.map((h) => h.toZone)]
          : [plan.destZone];

      session.reportAutopilot({
        target: plan.target,
        label: plan.label,
        phase: 'flying',
        zonePath,
        destinationZone: plan.destZone,
      });
    };

    startFromQueue();
    return useSession.subscribe((s, prev) => {
      if (s.autopilotTarget !== null && s.autopilotTarget !== prev.autopilotTarget) {
        startFromQueue();
      }
    });
  }, [config, anatomy, scenarioId, spawn, place, drive]);

  useFrame((_, rawDt) => {
    const plan = activePlan.current;
    const b = busRoot.current;
    if (!plan || plan.kind === 'fail' || !b || !config) {
      if (drive.current.active) {
        drive.current.active = false;
        drive.current.direction = null;
      }
      return;
    }

    const session = useSession.getState();
    if (session.paused) return;

    if (!session.autopilot || session.autopilot.phase !== 'flying') {
      activePlan.current = null;
      drive.current.active = false;
      drive.current.direction = null;
      return;
    }

    // Manual flight movement disengages Autopilot immediately; camera look / speed / scan keep running.
    const { move, altitude } = session.input;
    if (Math.hypot(move.x, move.y) > 0.15 || altitude !== 0) {
      activePlan.current = null;
      drive.current.active = false;
      drive.current.direction = null;
      session.cancelAutopilot();
      return;
    }

    const dt = Math.min(rawDt, 0.05);
    if (env.current?.hold) {
      drive.current.active = true;
      drive.current.direction = null;
      return;
    }

    const hops = findZonePath(config, scenarioId, session.zoneId, plan.destZone, BUILT_ZONES);
    if (hops === null) {
      activePlan.current = null;
      drive.current.active = false;
      drive.current.direction = null;
      session.reportAutopilot({
        target: plan.target,
        label: plan.label,
        phase: 'unreachable',
        zonePath: [session.zoneId],
        destinationZone: plan.destZone,
        reason: 'no-path',
      });
      return;
    }

    const wallNormal = drive.current.wallHitAge < 0.35 ? drive.current.lastWallNormal : null;

    if (hops.length > 0) {
      const nextHop = hops[0]!;
      const nextScale = computePortalScaleTarget(session.busScale, nextHop.entrance.maxBusScale, dt);
      if (nextScale !== null) session.setBusScale(nextScale);

      const portalPos = new THREE.Vector3(...nextHop.entrance.position);
      const arrivalRadius = Math.max(nextHop.entrance.radius * 0.25, 0.01);
      const slowdownDist = Math.max(nextHop.entrance.radius * 2.5, 0.25);
      const step = computeSteeringStep(b.position, portalPos, arrivalRadius, slowdownDist, wallNormal);
      const oversizedNearPortal =
        nextHop.entrance.maxBusScale !== undefined &&
        session.busScale > nextHop.entrance.maxBusScale &&
        step.distance < nextHop.entrance.radius * 3;
      drive.current.active = true;
      drive.current.direction = step.direction;
      drive.current.throttle = oversizedNearPortal ? 0.15 : Math.max(step.throttle, 0.55); // wait briefly to finish shrinking before sphincter
      return;
    }

    // In destination zone: steer to final landmark / viewpoint / spawn.
    const unit = env.current?.unit ?? 1;
    const len = busLength(session.busScale) / unit;

    let goalPos: THREE.Vector3 | null =
      cachedGoal.current && cachedGoal.current.zone === session.zoneId && cachedGoal.current.target === plan.target
        ? cachedGoal.current.pos
        : null;

    if (!goalPos) {
      if (plan.destZone === 'exterior' && plan.region) {
        const list = anchors.current ?? [];
        const centre = regionCentre(list, plan.region);
        if (centre) {
          const body = list
            .reduce((acc, a) => acc.add(a.position), new THREE.Vector3())
            .divideScalar(Math.max(1, list.length));
          const view = viewpointNear(centre, {
            viewpoint: new THREE.Vector3(...spawn.position),
            bodyCentre: body,
            axis: bodyAxisAt(list, plan.region),
            gap: THREE.MathUtils.clamp(4 * len, 0.02, 0.15),
            radius: busRadius(session.busScale),
            collision,
            prefer: (p) => mapPosition(p, list, config.minimap.regions).region === plan.region,
          });
          goalPos = view.position;
        }
      }

      if (!goalPos) {
        if (plan.destZone === 'exterior') {
          goalPos = new THREE.Vector3(...spawn.position);
        } else {
          const zone = config.zones.find((z) => z.id === plan.destZone);
          if (zone) {
            goalPos = computeZoneLandmarkGoal(
              colliders.current,
              plan.anatomyId,
              zone.spawn.position,
              zone.spawn.lookAt,
              b.position,
              Math.max(2.2 * len, 0.15),
            );
          } else {
            goalPos = b.position.clone();
          }
        }
      }

      cachedGoal.current = { zone: session.zoneId, target: plan.target, pos: goalPos };
    }

    const arrivalRadius = plan.destZone === 'exterior' ? Math.max(1.4 * len, 0.06) : Math.max(1.8 * len, 0.12);
    const slowdownDist = arrivalRadius * 3;
    const step = computeSteeringStep(b.position, goalPos, arrivalRadius, slowdownDist, wallNormal);

    if (step.arrived) {
      activePlan.current = null;
      drive.current.active = false;
      drive.current.direction = null;
      session.reportAutopilot({
        target: plan.target,
        label: plan.label,
        phase: 'arrived',
        zonePath: [plan.destZone],
        destinationZone: plan.destZone,
      });
      return;
    }

    drive.current.active = true;
    drive.current.direction = step.direction;
    drive.current.throttle = step.throttle;
  });
}
