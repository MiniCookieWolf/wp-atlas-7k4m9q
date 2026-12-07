// Autopilot scene controller: plans multi-zone portal routes, follows open-lumen centerline rails,
// runs multi-ray obstacle avoidance, dynamically tunes busScale for narrow passages, and prevents ping-ponging.
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { AnatomyDatabase, ClassmateConfig, ScenarioId, Vec3 } from '../../data/types';
import { useSession } from '../../state';
import {
  chooseObstacleAvoidDirection,
  computePortalScaleTarget,
  computeSteeringStep,
  findZonePath,
  getAutopilotCruiseScale,
  getZoneNavWaypoints,
  resolveAutopilotPlan,
  type AutopilotDrive,
  type AutopilotPlan,
} from '../systems/autopilot';
import { busLength, busRadius } from '../systems/busScale';
import type { CollisionWorld } from '../systems/collision';
import type { FlightEnv } from '../systems/flight';
import { bodyAxisAt, mapPosition, regionCentre, viewpointNear, type RegionAnchor } from '../systems/regions';
import { BUILT_ZONES } from './useTeleport';

const fwdTmp = new THREE.Vector3();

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
  const cachedGoal = useRef<{ zone: string; target: string; finalPos: THREE.Vector3; waypoints: THREE.Vector3[]; idx: number } | null>(null);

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
        drive.current.targetNextZone = null;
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
      drive.current.targetNextZone = plan.kind === 'route' ? (plan.hops[0]?.toZone ?? null) : null;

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
        drive.current.targetNextZone = null;
      }
      return;
    }

    const session = useSession.getState();
    if (session.paused) return;

    if (!session.autopilot || session.autopilot.phase !== 'flying') {
      activePlan.current = null;
      drive.current.active = false;
      drive.current.direction = null;
      drive.current.targetNextZone = null;
      return;
    }

    // Manual flight movement disengages Autopilot immediately; camera look / speed / scan keep running.
    const { move, altitude } = session.input;
    if (Math.hypot(move.x, move.y) > 0.15 || altitude !== 0) {
      activePlan.current = null;
      drive.current.active = false;
      drive.current.direction = null;
      drive.current.targetNextZone = null;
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
      drive.current.targetNextZone = null;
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

    const wallRubbing = drive.current.wallHitAge < 0.45;
    const wallNormal = drive.current.wallHitAge < 0.35 ? drive.current.lastWallNormal : null;
    const unit = env.current?.unit ?? 1;
    const len = busLength(session.busScale) / unit;
    const radius = busRadius(session.busScale) / unit;
    const curFwd = b.getWorldDirection(fwdTmp).negate().normalize();

    if (hops.length > 0) {
      const nextHop = hops[0]!;
      drive.current.targetNextZone = nextHop.toZone;

      const portalPos = new THREE.Vector3(...nextHop.entrance.position);
      const distToPortal = b.position.distanceTo(portalPos);

      // Dynamic Autopilot sizing: shrink smoothly for tight interior passages, wall contact, or upcoming portal limit
      const desiredScale = getAutopilotCruiseScale(session.zoneId, nextHop.entrance.maxBusScale, wallRubbing);
      const shouldShrinkNow = session.zoneId !== 'exterior' || distToPortal < 1.35 || wallRubbing;
      if (shouldShrinkNow && session.busScale > desiredScale + 0.005) {
        const nextScale = THREE.MathUtils.lerp(session.busScale, desiredScale, 1 - Math.exp(-dt * 5.5));
        session.setBusScale(nextScale);
      } else {
        const portalScale = computePortalScaleTarget(session.busScale, nextHop.entrance.maxBusScale, dt);
        if (portalScale !== null && shouldShrinkNow) session.setBusScale(portalScale);
      }

      // Compute / reuse centerline waypoint sequence toward the portal inside current interior zone
      if (!cachedGoal.current || cachedGoal.current.zone !== session.zoneId || cachedGoal.current.target !== `hop:${nextHop.toZone}`) {
        const wps =
          session.zoneId !== 'exterior'
            ? getZoneNavWaypoints(session.zoneId, b.position, portalPos)
            : [portalPos.clone()];
        cachedGoal.current = {
          zone: session.zoneId,
          target: `hop:${nextHop.toZone}`,
          finalPos: portalPos.clone(),
          waypoints: wps,
          idx: 0,
        };
      }

      const cg = cachedGoal.current;
      let subGoal = cg.waypoints[Math.min(cg.idx, cg.waypoints.length - 1)]!;
      if (cg.idx < cg.waypoints.length - 1 && b.position.distanceTo(subGoal) <= Math.max(0.45, 2.2 * len)) {
        cg.idx += 1;
        subGoal = cg.waypoints[cg.idx]!;
      }

      const isFinalSubGoal = cg.idx === cg.waypoints.length - 1;
      const arrivalRadius = isFinalSubGoal ? Math.max(nextHop.entrance.radius * 0.25, 0.01) : 0.25;
      const slowdownDist = isFinalSubGoal ? Math.max(nextHop.entrance.radius * 2.2, 0.25) : 0;
      const step = computeSteeringStep(b.position, subGoal, arrivalRadius, slowdownDist, wallNormal);

      // Multi-ray whisker probe avoids wall traps while keeping trajectory pointed along centerline/portal
      const avoidDir = chooseObstacleAvoidDirection(
        b.position,
        subGoal,
        curFwd,
        collision,
        Math.max(4.5 * len, radius * 4.5, 0.35),
        radius,
      );
      const steerDir = step.direction.lengthSq() > 0.1 ? avoidDir.lerp(step.direction, 0.35).normalize() : avoidDir;

      const oversizedNearPortal =
        nextHop.entrance.maxBusScale !== undefined &&
        session.busScale > nextHop.entrance.maxBusScale &&
        distToPortal < nextHop.entrance.radius * 3;
      drive.current.active = true;
      drive.current.direction = steerDir;
      drive.current.throttle = oversizedNearPortal ? 0.15 : Math.max(step.throttle, 0.65);
      return;
    }

    // Already inside destination zone: steer along centerline to final landmark / viewpoint / spawn.
    drive.current.targetNextZone = null;

    if (!cachedGoal.current || cachedGoal.current.zone !== session.zoneId || cachedGoal.current.target !== plan.target) {
      let finalPos: THREE.Vector3 | null = null;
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
            radius,
            collision,
            prefer: (p) => mapPosition(p, list, config.minimap.regions).region === plan.region,
          });
          finalPos = view.position;
        }
      }
      if (!finalPos) {
        if (plan.destZone === 'exterior') {
          finalPos = new THREE.Vector3(...spawn.position);
        } else {
          const zone = config.zones.find((z) => z.id === plan.destZone);
          finalPos = zone
            ? computeZoneLandmarkGoal(
                colliders.current,
                plan.anatomyId,
                zone.spawn.position,
                zone.spawn.lookAt,
                b.position,
                Math.max(2.2 * len, 0.15),
              )
            : b.position.clone();
        }
      }
      const wps =
        session.zoneId !== 'exterior'
          ? getZoneNavWaypoints(session.zoneId, b.position, finalPos)
          : [finalPos.clone()];
      cachedGoal.current = { zone: session.zoneId, target: plan.target, finalPos, waypoints: wps, idx: 0 };
    }

    // Auto-size comfortably inside final zone if oversized or rubbing a tight passage
    const desiredFinalScale = getAutopilotCruiseScale(session.zoneId, undefined, wallRubbing);
    if (session.zoneId !== 'exterior' && session.busScale > desiredFinalScale + 0.005) {
      session.setBusScale(THREE.MathUtils.lerp(session.busScale, desiredFinalScale, 1 - Math.exp(-dt * 4)));
    }

    const cg = cachedGoal.current;
    let subGoal = cg.waypoints[Math.min(cg.idx, cg.waypoints.length - 1)]!;
    if (cg.idx < cg.waypoints.length - 1 && b.position.distanceTo(subGoal) <= Math.max(0.45, 2.2 * len)) {
      cg.idx += 1;
      subGoal = cg.waypoints[cg.idx]!;
    }

    const isFinalSubGoal = cg.idx === cg.waypoints.length - 1;
    const arrivalRadius = isFinalSubGoal
      ? plan.destZone === 'exterior'
        ? Math.max(1.4 * len, 0.06)
        : Math.max(1.8 * len, 0.12)
      : 0.28;
    const slowdownDist = isFinalSubGoal ? arrivalRadius * 3 : 0;
    const step = computeSteeringStep(b.position, subGoal, arrivalRadius, slowdownDist, wallNormal);

    if (isFinalSubGoal && step.arrived) {
      activePlan.current = null;
      drive.current.active = false;
      drive.current.direction = null;
      drive.current.targetNextZone = null;
      session.reportAutopilot({
        target: plan.target,
        label: plan.label,
        phase: 'arrived',
        zonePath: [plan.destZone],
        destinationZone: plan.destZone,
      });
      return;
    }

    const avoidDir = chooseObstacleAvoidDirection(
      b.position,
      subGoal,
      curFwd,
      collision,
      Math.max(4.5 * len, radius * 4.5, 0.35),
      radius,
    );
    drive.current.active = true;
    drive.current.direction = avoidDir;
    drive.current.throttle = step.throttle;
  });
}
