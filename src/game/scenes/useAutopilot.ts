import {currentMeal} from './EatingCycle';
import {HEART_GATES, leftHeartTarget} from '../systems/cardiacRoute';
import {cardiacStore} from '../systems/cardiacClock';
import { followPassage, type RouteTrack } from '../systems/passage';
// Autopilot scene controller: plans multi-zone portal routes, follows open-lumen centerline rails,
// runs multi-ray obstacle avoidance, dynamically tunes busScale for narrow passages, and prevents ping-ponging.
import { castScan, castScanFromRay, chaseScanRay, SCAN_RANGE_BUS_LENGTHS } from '../systems/scanner';
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { AnatomyDatabase, ClassmateConfig, ScenarioId, Vec3 } from '../../data/types';
import { useSession } from '../../state';
import {
  buildExteriorSafeTrack,
  buildSmoothZoneTrack,
  chooseObstacleAvoidDirection,
  computePortalScaleTarget,
  computeSteeringStep,
  findZonePath,
  getAutopilotCruiseScale,
  resolveAutopilotPlan,
  type AutopilotDrive,
  type AutopilotPlan,
} from '../systems/autopilot';
import { busLength, busRadius } from '../systems/busScale';
import type { CollisionWorld } from '../systems/collision';
import type { FlightEnv } from '../systems/flight';
import { computeZoneLandmarkGoal, findScanPatch } from '../systems/landmarkGoal';
import { bodyAxisAt, mapPosition, regionCentre, viewpointNear, type RegionAnchor } from '../systems/regions';
import { resolveEntrancePosition, type BoneLookup } from '../systems/zones';
import { BUILT_ZONES } from './useTeleport';

const fwdTmp = new THREE.Vector3();

export function useAutopilot(opts: {
  config: ClassmateConfig | null;
  anatomy: AnatomyDatabase;
  scenarioId: ScenarioId;
  anchors: RefObject<RegionAnchor[]>;
  characterBones?: RefObject<BoneLookup>;
  collision: CollisionWorld;
  colliders: RefObject<THREE.Group | null>;
  busRoot: RefObject<THREE.Group | null>;
  spawn: { position: Vec3; lookAt?: Vec3 };
  place: (position: Vec3, lookAt?: Vec3, carry?: boolean, travel?: Vec3) => void;
  env: RefObject<FlightEnv>;
  drive: RefObject<AutopilotDrive>;
}) {
  const { config, anatomy, scenarioId, anchors, characterBones, collision, colliders, busRoot, spawn, place, env, drive } = opts;
  const activePlan = useRef<AutopilotPlan | null>(null);
  const cachedGoal = useRef<RouteTrack & {
    zone: string;
    target: string;
    finalPos: THREE.Vector3;
    aimAt: THREE.Vector3 | null;
    aimTimer: number;
    verified: boolean;
    retried?: boolean;
    waypoints: THREE.Vector3[];
    idx: number;
  } | null>(null);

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
      drive.current.aimDirection = null;

      if (plan.kind === 'fail') {
        activePlan.current = null;
        drive.current.active = false;
        drive.current.direction = null;
        drive.current.aimDirection = null;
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

  useFrame(({ camera,scene }, rawDt) => {
    const plan = activePlan.current;
    const b = busRoot.current;
    if (!plan || plan.kind === 'fail' || !b || !config) {
      if (drive.current.active) {
        drive.current.active = false;
        drive.current.direction = null;
        drive.current.aimDirection = null;
        drive.current.targetNextZone = null;
      }
      return;
    }

    const session = useSession.getState();
    if (session.paused || session.photoMode) return;

    if (!session.autopilot || session.autopilot.phase !== 'flying') {
      activePlan.current = null;
      drive.current.active = false;
      drive.current.direction = null;
      drive.current.aimDirection = null;
      drive.current.targetNextZone = null;
      return;
    }

    // Manual flight movement disengages Autopilot immediately; camera look / speed / scan keep running.
    const { move, altitude } = session.input;
    if (Math.hypot(move.x, move.y) > 0.15 || altitude !== 0) {
      activePlan.current = null;
      drive.current.active = false;
      drive.current.direction = null;
      drive.current.aimDirection = null;
      drive.current.targetNextZone = null;
      session.cancelAutopilot();
      return;
    }

    const dt = Math.min(rawDt, 0.05);
    if (env.current?.hold) {
      drive.current.active = true;
      drive.current.direction = null;
      drive.current.aimDirection = null;
      return;
    }

    const hops = findZonePath(config, scenarioId, session.zoneId, plan.destZone, BUILT_ZONES);
    if (hops === null) {
      activePlan.current = null;
      drive.current.active = false;
      drive.current.direction = null;
      drive.current.aimDirection = null;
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

    if(session.zoneId==='heart'){
      // No route crosses the septum. Leave via the appropriate outflow and
      // return through the pulmonary or systemic side of the vascular map.
      const left=b.position.x>0;
      const opposite=plan.destZone==='heart'&&plan.anatomyId && leftHeartTarget(plan.anatomyId)!==left;
      if(opposite||hops.length){
        const entrance=config.zones.find(z=>z.id==='heart')?.entrances?.find(e=>e.id===(left?'heart_to_aorta':'heart_to_pulmonary'));
        if(entrance)hops[0]={fromZone:'heart',toZone:'bloodstream',entrance};
        if(opposite && session.autopilot.zonePath.join('/')!=='heart/bloodstream/heart'){
          session.reportAutopilot({...session.autopilot,zonePath:['heart','bloodstream','heart']});
        }
      }
    }
    const wallRubbing = drive.current.wallHitAge < 0.45;
    const wallNormal = drive.current.wallHitAge < 0.35 ? drive.current.lastWallNormal : null;
    const unit = env.current?.unit ?? 1;
    const len = busLength(session.busScale) / unit;
    const radius = busRadius(session.busScale) / unit;
    const curFwd = b.getWorldDirection(fwdTmp).negate().normalize();

    const navigate = (cg: RouteTrack) => {
      if (!collision.ready) {
        drive.current.direction = null;
        drive.current.throttle = 0;
        return true;
      }
      if((session.zoneId==='trachea'||session.zoneId==='pharynx') && currentMeal(scene).protect>.01){
        drive.current.direction=null;
        drive.current.aimDirection=null;
        drive.current.throttle=0;
        if(session.autopilot?.guidance!=='waiting')session.reportAutopilot({...session.autopilot!,guidance:'waiting'});
        return true;
      }
      if(session.zoneId==='heart'){
        const c=cardiacStore.getState();
        const next=cg.waypoints[cg.idx]!;
        for(const gate of HEART_GATES){
          const [x,,z]=gate.position;
          const forward=gate.kind==='av'?-1:1;
          const pre=-b.position.y*forward;
          if(Math.hypot(b.position.x-x,b.position.z-z)>.45||pre<.03||pre>.29||next.y*forward<b.position.y*forward)continue;
          if(c[gate.kind]<.76){
            drive.current.direction=null;
            drive.current.throttle=0;
            drive.current.aimDirection=new THREE.Vector3(0,forward,0);
            if(session.autopilot?.guidance!=='waiting')session.reportAutopilot({...session.autopilot!,guidance:'waiting'});
            return true;
          }
        }
      }
      const result = followPassage(cg,collision,b.position,radius,env.current.bounds,Math.min(rawDt,.22),session.zoneId!=='heart' && !session.zoneId.includes('ear_'));
      if (result.failed) {
        drive.current.active=false;
        activePlan.current=null;
        session.reportAutopilot({...session.autopilot!,phase:'unreachable',guidance:undefined,reason:'no-path'});
        return true;
      }
      const guidance=result.landing?'phasing':result.guidance;
      const previous=session.autopilot!.guidance;
      if(guidance!==previous && (guidance || previous==='phasing'||previous==='rerouting'||previous==='waiting')){
        session.reportAutopilot({...session.autopilot!,guidance});
      }
      if(result.landing){
        drive.current.phaseStep=true;
        drive.current.direction=null;
        drive.current.throttle=0;
        drive.current.wallHitAge=Infinity;
        place(result.landing.toArray(),result.facing.toArray());
        return true;
      }
      if(result.shrink && session.busScale>0){
        session.setBusScale(Math.max(0,session.busScale-dt*.13));
      }
      drive.current.speedLimit=Math.max(3*len,7*b.position.distanceTo(cg.waypoints[cg.idx]!));
      return false;
    };
    if (hops.length > 0) {
      const nextHop = hops[0]!;
      drive.current.targetNextZone = nextHop.toZone;

      const portalPos = resolveEntrancePosition(nextHop.entrance, characterBones?.current);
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

      // Compute / reuse smooth invisible Catmull-Rom spline track toward the portal inside current zone
      if (!cachedGoal.current || cachedGoal.current.zone !== session.zoneId || cachedGoal.current.target !== `hop:${nextHop.toZone}`) {
        const list = anchors.current ?? [];
        const bodyCentre =
          list.length > 0
            ? list.reduce((acc, a) => acc.add(a.position), new THREE.Vector3()).divideScalar(list.length)
            : null;
        const wps =
          session.zoneId !== 'exterior'
            ? buildSmoothZoneTrack(session.zoneId, b.position, portalPos)
            : buildExteriorSafeTrack(b.position, portalPos, bodyCentre);
        cachedGoal.current = {
          zone: session.zoneId,
          target: `hop:${nextHop.toZone}`,
          finalPos: portalPos.clone(),
          aimAt: null,
          aimTimer: 0,
          verified: false,
          waypoints: wps,
          idx: 0,
        };
      } else if (session.zoneId === 'exterior' && cachedGoal.current.finalPos.distanceTo(portalPos) > 0.015) {
        cachedGoal.current.finalPos.copy(portalPos);
        const wps = cachedGoal.current.waypoints;
        if (wps.length > 0) wps[wps.length - 1]!.copy(portalPos);
      }

      const cg = cachedGoal.current;
      if (navigate(cg)) return;
      const subGoal = cg.waypoints[Math.min(cg.idx, cg.waypoints.length - 1)]!;

      const isFinalSubGoal = cg.idx === cg.waypoints.length - 1;
      const arrivalRadius = isFinalSubGoal ? Math.max(nextHop.entrance.radius * 0.25, 0.01) : radius;
      const slowdownDist = isFinalSubGoal ? Math.max(nextHop.entrance.radius * 2.2, 0.25) : 0;
      const step = computeSteeringStep(b.position, subGoal, arrivalRadius, slowdownDist, wallNormal);

      // Glide smoothly along the spline track; only invoke whisker avoidance if an obstacle actually intrudes right ahead.
      let steerDir = step.direction.lengthSq() > 0.1 ? step.direction.clone().normalize() : curFwd.clone();
      const probeDist = Math.max(3.5 * len, radius * 3.8, 0.28);
      if (collision.ready && steerDir.lengthSq() > 0.1) {
        const probeEnd = b.position.clone().addScaledVector(steerDir, probeDist);
        const free = collision.sweepDistance(b.position, probeEnd);
        if (free < radius * 2.4) {
          const avoidDir = chooseObstacleAvoidDirection(b.position, subGoal, curFwd, collision, probeDist, radius);
          steerDir = avoidDir.lerp(steerDir, 0.45).normalize();
        }
      }

      const oversizedNearPortal =
        nextHop.entrance.maxBusScale !== undefined &&
        session.busScale > nextHop.entrance.maxBusScale &&
        distToPortal < nextHop.entrance.radius * 3;
      drive.current.active = true;
      drive.current.direction = steerDir;
      drive.current.aimDirection = null;
      drive.current.throttle = oversizedNearPortal ? 0.15 : Math.max(step.throttle, 0.65);
      return;
    }

    // Already inside destination zone: steer along centerline to final landmark / viewpoint / spawn.
    drive.current.targetNextZone = null;

    if (!cachedGoal.current || cachedGoal.current.zone !== session.zoneId || cachedGoal.current.target !== plan.target) {
      let finalPos: THREE.Vector3 | null = null;
      let verified = false;
      let aimAt: THREE.Vector3 | null = null;
      if (plan.destZone === 'exterior' && (plan.anatomyId || plan.region)) {
        const landmarkGoal = plan.anatomyId
          ? computeZoneLandmarkGoal({
              colliders: colliders.current,
              collision,
              anatomyId: plan.anatomyId,
              scan: { anatomy, length: len },
              zoneSpawnPos: spawn.position,
              zoneSpawnLookAt: spawn.lookAt,
              busPos: b.position,
              standoff: Math.max(2.5 * len, 0.08),
              busRadius: radius,
            })
          : null;
        if (landmarkGoal?.aimAt) {
          finalPos = landmarkGoal.pos;
          verified = !!landmarkGoal.verified;
          aimAt = landmarkGoal.aimAt;
        } else if (plan.region) {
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
            aimAt = view.lookAt;
          }
        }
      }
      if (!finalPos) {
        if (plan.destZone === 'exterior') {
          finalPos = new THREE.Vector3(...spawn.position);
          aimAt = spawn.lookAt ? new THREE.Vector3(...spawn.lookAt) : null;
        } else {
          const zone = config.zones.find((z) => z.id === plan.destZone);
          if (zone) {
            const landmark = computeZoneLandmarkGoal({
              colliders: colliders.current,
              collision,
              anatomyId: plan.anatomyId,
              scan: { anatomy, length: len },
              zoneSpawnPos: zone.spawn.position,
              zoneSpawnLookAt: zone.spawn.lookAt,
              busPos: b.position,
              standoff: Math.max(2.2 * len, 0.16),
              busRadius: radius,
            });
            finalPos = landmark.pos;
            verified = !!landmark.verified;
            aimAt = landmark.aimAt;
          } else {
            finalPos = b.position.clone();
          }
        }
      }
      const list = anchors.current ?? [];
      const bodyCentre =
        list.length > 0
          ? list.reduce((acc, a) => acc.add(a.position), new THREE.Vector3()).divideScalar(list.length)
          : null;
      const wps =
        session.zoneId !== 'exterior'
          ? buildSmoothZoneTrack(session.zoneId, b.position, finalPos)
          : buildExteriorSafeTrack(b.position, finalPos, bodyCentre);
      cachedGoal.current = {
        zone: session.zoneId,
        target: plan.target,
        finalPos,
        aimAt,
        aimTimer: 0,
        verified,
        waypoints: wps,
        idx: 0,
      };
    }

    // Auto-size comfortably inside final zone if oversized or rubbing a tight passage
    const desiredFinalScale = getAutopilotCruiseScale(session.zoneId, undefined, wallRubbing);
    if (session.zoneId !== 'exterior' && session.busScale > desiredFinalScale + 0.005) {
      session.setBusScale(THREE.MathUtils.lerp(session.busScale, desiredFinalScale, 1 - Math.exp(-dt * 4)));
    }

    const cg = cachedGoal.current;
    if (!cg.retried && cg.aimTimer===0 && navigate(cg)) return;
    const subGoal = cg.waypoints[Math.min(cg.idx, cg.waypoints.length - 1)]!;

    const isFinalSubGoal = cg.idx === cg.waypoints.length - 1;
    let arrivalRadius = isFinalSubGoal
      ? plan.destZone === 'exterior'
        ? Math.max(1.4 * len, 0.06)
        : Math.max(1.8 * len, 0.14)
      : radius;
    if (isFinalSubGoal && cg.verified && cg.aimAt && !cg.retried) {
      arrivalRadius = Math.min(arrivalRadius, cg.finalPos.distanceTo(cg.aimAt) * .2);
    }
    const slowdownDist = isFinalSubGoal ? Math.max(arrivalRadius * 3, len * 2) : 0;
    const step = computeSteeringStep(b.position, subGoal, arrivalRadius, slowdownDist, wallNormal);

    // Quantize the straight-line distance to avoid re-rendering the HUD on every frame.
    const lengths = b.position.distanceTo(cg.finalPos) / len;
    const quantum = lengths > 50 ? 10 : lengths > 10 ? 5 : 1;
    const distanceLengths = Math.ceil(lengths / quantum) * quantum;
    const guide = (guidance: 'approach' | 'aiming' | 'avoiding') => {
      const ap = session.autopilot;
      if (ap?.guidance==='phasing'||ap?.guidance==='rerouting'||cg.nav?.phase||cg.nav?.search) return;
      if (ap && (ap.guidance !== guidance || ap.distanceLengths !== distanceLengths))
        session.reportAutopilot({ ...ap, guidance, distanceLengths });
    };

    if (isFinalSubGoal && (step.arrived || cg.retried)) {
      if (cg.aimAt) {
        const aimDir = cg.aimAt.clone().sub(b.position);
        if (aimDir.lengthSq() > 1e-8) {
          aimDir.normalize();
          // Correct the actual beam error once facing the target. The cockpit eye
          // is above the bus centre and the chase camera trails during turns.
          if (cg.verified && curFwd.dot(aimDir) > .94) {
            const beam = session.cameraMode === 'third'
              ? chaseScanRay(camera, b, len)
              : { origin: camera.position, direction: camera.getWorldDirection(new THREE.Vector3()) };
            const desired = cg.aimAt.clone().sub(beam.origin).normalize();
            aimDir.copy(curFwd).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(beam.direction, desired));
          }
          const aligned = curFwd.angleTo(aimDir) <= (cg.verified ? .006 : .04);
          if ((!aligned || (cg.verified && cg.aimTimer < .24)) && cg.aimTimer < 1.5) {
            cg.aimTimer += dt;
            guide('aiming');
            drive.current.active = true;
            drive.current.direction = null;
            drive.current.aimDirection = aimDir;
            drive.current.throttle = 0;
            return;
          }
        }
      }
      // Confirm actual visibility from the scanner, including occluding walls and chase-camera parallax.
      let scanReady = false;
      if (plan.anatomyId && colliders.current) {
        camera.updateMatrixWorld();
        const roots = [colliders.current];
        const range = SCAN_RANGE_BUS_LENGTHS * len;
        const ray = chaseScanRay(camera, b, len);
        const hit = session.cameraMode === 'third'
          ? castScanFromRay(ray.origin, ray.direction, roots, anatomy, range)
          : castScan(camera, 0, 0, roots, anatomy, range);
        scanReady = hit?.anatomyId === plan.anatomyId;
        if (!scanReady && !cg.retried) {
          cg.retried = true;
          const third = session.cameraMode === 'third';
          const patch = findScanPatch(
            third ? ray.origin : camera.position,
            third ? ray.direction : camera.getWorldDirection(new THREE.Vector3()),
            colliders.current, anatomy, plan.anatomyId, range,
          );
          if (patch) {
            cg.aimAt = patch;
            cg.aimTimer = 0;
            cg.verified = true;
            drive.current.direction = null;
            drive.current.throttle = 0;
            drive.current.aimDirection = patch.clone().sub(b.position).normalize();
            guide('aiming');
            return;
          }
        }
      }
      activePlan.current = null;
      drive.current.active = false;
      drive.current.direction = null;
      drive.current.aimDirection = null;
      drive.current.targetNextZone = null;
      session.levelHorizon();
      if (plan.anatomyId) session.flashAnatomyPart(plan.anatomyId);
      session.reportAutopilot({
        target: plan.target,
        label: plan.label,
        phase: 'arrived',
        reason: plan.anatomyId ? (scanReady ? 'scan-ready' : 'manual-aim') : undefined,
        zonePath: [plan.destZone],
        destinationZone: plan.destZone,
      });
      return;
    }

    let steerDir = step.direction.lengthSq() > 0.1 ? step.direction.clone().normalize() : curFwd.clone();
    const probeDist = Math.max(3.5 * len, radius * 3.8, 0.28);
    let avoiding = false;
    if (collision.ready && steerDir.lengthSq() > 0.1) {
      const probeEnd = b.position.clone().addScaledVector(steerDir, probeDist);
      const free = collision.sweepDistance(b.position, probeEnd);
      if (free < radius * 2.4) {
        const avoidDir = chooseObstacleAvoidDirection(b.position, subGoal, curFwd, collision, probeDist, radius);
        steerDir = avoidDir.lerp(steerDir, 0.45).normalize();
        avoiding = true;
      }
    }
    guide(avoiding ? 'avoiding' : 'approach');
    drive.current.active = true;
    drive.current.direction = steerDir;
    drive.current.aimDirection = null;
    drive.current.throttle = step.throttle;
  });
}
