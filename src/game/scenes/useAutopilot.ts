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
  chooseObstacleAvoidDirection,
  computeAdaptiveAutopilotScale,
  computeSteeringStep,
  findZonePath,
  resolveAutopilotPlan,
  smoothSteerDirection,
  type AutopilotDrive,
  type AutopilotPlan,
} from '../systems/autopilot';
import { autopilotSpeedMultiplier, busLength, busRadius } from '../systems/busScale';
import { recordAutopilotFailure } from '../systems/autopilotTelemetry';
import type { CollisionWorld } from '../systems/collision';
import type { FlightEnv } from '../systems/flight';
import { computeZoneLandmarkGoal, findScanPatch } from '../systems/landmarkGoal';
import {
  buildExteriorNodeTrack,
  findZoneGraphPath,
  getZoneNavGraph,
  samplePurePursuit,
  smoothVerifiedPath,
  type NavWaypoint,
} from '../systems/navGraph';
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
  const cachedGoal = useRef<
    (RouteTrack & {
      zone: string;
      target: string;
      finalPos: THREE.Vector3;
      aimAt: THREE.Vector3 | null;
      aimTimer: number;
      verified: boolean;
      retried?: boolean;
      waypoints: THREE.Vector3[];
      meta: NavWaypoint[];
      smoothedDir: THREE.Vector3 | null;
      idx: number;
    }) | null
  >(null);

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
        const pos = busRoot.current?.position;
        recordAutopilotFailure({
          classmateId: config.id,
          scenarioId,
          zoneId: session.zoneId,
          busPosition: pos ? [pos.x, pos.y, pos.z] : [0, 0, 0],
          busScale: session.busScale,
          target,
          label: target,
          destinationZone: session.zoneId,
          reason: plan.reason,
          zonePath: [session.zoneId],
        });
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
  }, [config, anatomy, scenarioId, spawn, place, drive, busRoot]);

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
      recordAutopilotFailure({
        classmateId: config.id,
        scenarioId,
        zoneId: session.zoneId,
        busPosition: [b.position.x, b.position.y, b.position.z],
        busScale: session.busScale,
        target: plan.target,
        label: plan.label,
        destinationZone: plan.destZone,
        anatomyId: plan.anatomyId,
        reason: 'no-path',
        zonePath: [session.zoneId],
      });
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
    const wallRubbing = drive.current.wallHitAge < 0.35;
    const unit = env.current?.unit ?? 1;
    const extScale = session.zoneId === 'exterior' ? 1 / unit : 1;
    const len = busLength(session.busScale,session.zoneId) / unit;
    const radius = busRadius(session.busScale,session.zoneId) / unit;
    const curFwd = b.getWorldDirection(fwdTmp).negate().normalize();

    const buildTrackMeta = (goalPos: THREE.Vector3, portalId?: string, allowMembrane = false): NavWaypoint[] => {
      if (session.zoneId === 'exterior') {
        return buildExteriorNodeTrack(b.position, goalPos, {
          anchors: anchors.current ?? [],
          collision,
          radius,
          bounds: env.current?.bounds,
          worldScale: extScale,
        });
      }
      const raw = findZoneGraphPath(session.zoneId, b.position, goalPos, {
        classmateId:config.id,
        collision,
        radius,
        portalId,
        allowMembrane,
      });
      return smoothVerifiedPath(raw, b.position, collision, radius);
    };

    const computeSmoothHeading = (
      cg: NonNullable<typeof cachedGoal.current>,
      subGoal: THREE.Vector3,
      isFinal: boolean,
    ): { steerDir: THREE.Vector3; bendCos: number; avoiding: boolean } => {
      const distToSub = b.position.distanceTo(subGoal);
      const baseLookahead =
        session.zoneId === 'exterior'
          ? THREE.MathUtils.clamp(3.2 * len, 0.25 * extScale, 0.85 * extScale)
          : THREE.MathUtils.clamp(2.8 * len, 0.22, 0.78);
      const lookahead = isFinal ? Math.min(baseLookahead, Math.max(distToSub, 0.08)) : baseLookahead;

      const pursuit = samplePurePursuit(cg.waypoints, cg.idx, b.position, lookahead, cg.meta);
      cg.idx = pursuit.nextIdx;

      const anchorGoal = cg.waypoints[cg.idx] ?? subGoal;
      const rawDir = pursuit.target.clone().sub(b.position);
      if (rawDir.lengthSq() < 1e-8) rawDir.subVectors(anchorGoal, b.position);
      if (rawDir.lengthSq() < 1e-8) rawDir.copy(curFwd);
      else rawDir.normalize();

      // If rubbing against a curved wall, blend gently back toward the corridor node instead of wall-normal bouncing.
      if (wallRubbing) {
        const pull = anchorGoal.clone().sub(b.position);
        if (pull.lengthSq() > 1e-6) {
          rawDir.lerp(pull.normalize(), 0.25).normalize();
        }
      }

      // Only nudge gently if something genuinely blocks right ahead and passage A* isn't already rerouting.
      let avoiding = false;
      if (collision.ready && !cg.nav?.search && !cg.meta[cg.idx]?.membrane && distToSub > radius * 2) {
        const probeDist = Math.max(2.2 * len, radius * 2.8, 0.2);
        const probeEnd = b.position.clone().addScaledVector(rawDir, probeDist);
        const free = collision.sweepDistance(b.position, probeEnd);
        if (free < radius * 1.45) {
          const avoidDir = chooseObstacleAvoidDirection(b.position, pursuit.target, curFwd, collision, probeDist, radius);
          rawDir.lerp(avoidDir, 0.3).normalize();
          avoiding = true;
        }
      }

      const smoothed = smoothSteerDirection(cg.smoothedDir, rawDir, dt, 2.8, 7.0);
      cg.smoothedDir = smoothed.clone();
      return { steerDir: smoothed, bendCos: pursuit.bendCos, avoiding };
    };

    const navigate = (cg: NonNullable<typeof cachedGoal.current>, portalMaxScale?: number) => {
      if (!collision.ready) {
        drive.current.direction = null;
        drive.current.throttle = 0;
        return true;
      }
      if ((session.zoneId === 'trachea' || session.zoneId === 'pharynx') && currentMeal(scene).protect > 0.01) {
        drive.current.direction = null;
        drive.current.aimDirection = null;
        drive.current.throttle = 0;
        if (session.autopilot?.guidance !== 'waiting') {
          session.reportAutopilot({ ...session.autopilot!, guidance: 'waiting' });
        }
        return true;
      }
      if (session.zoneId === 'heart') {
        const c = cardiacStore.getState();
        const next = cg.waypoints[cg.idx]!;
        for (const gate of HEART_GATES) {
          const [x, , z] = gate.position;
          const forward = gate.kind === 'av' ? -1 : 1;
          const pre = -b.position.y * forward;
          if (
            Math.hypot(b.position.x - x, b.position.z - z) > 0.45 ||
            pre < 0.03 ||
            pre > 0.29 ||
            next.y * forward < b.position.y * forward
          )
            continue;
          if (c[gate.kind] < 0.76) {
            drive.current.direction = null;
            drive.current.throttle = 0;
            drive.current.aimDirection = new THREE.Vector3(0, forward, 0);
            if (session.autopilot?.guidance !== 'waiting') {
              session.reportAutopilot({ ...session.autopilot!, guidance: 'waiting' });
            }
            return true;
          }
        }
      }

      // Clean crossing across anatomical membranes (villi, uterine wall) once aligned at the luminal standoff.
      const activeMeta = cg.meta[cg.idx];
      if (activeMeta?.membrane && session.zoneId !== 'heart') {
        const targetPos = activeMeta.pos;
        const sizeReady = portalMaxScale === undefined || session.busScale <= portalMaxScale;
        if (!sizeReady) {
          drive.current.direction = null;
          drive.current.throttle = 0;
          if (session.autopilot?.guidance !== 'phasing') {
            session.reportAutopilot({ ...session.autopilot!, guidance: 'phasing' });
          }
          return true;
        }
        if (
          b.position.distanceTo(targetPos) < 2.5 &&
          !collision.passageClear(b.position, targetPos, Math.min(radius, 0.02))
        ) {
          const nextPt = cg.waypoints[cg.idx + 1] ?? targetPos.clone().multiplyScalar(2).sub(b.position);
          drive.current.phaseStep = true;
          drive.current.direction = null;
          drive.current.throttle = 0;
          drive.current.wallHitAge = Infinity;
          if (session.autopilot?.guidance !== 'phasing') {
            session.reportAutopilot({ ...session.autopilot!, guidance: 'phasing' });
          }
          place(targetPos.toArray() as Vec3, nextPt.toArray() as Vec3);
          return true;
        }
      }

      const result = followPassage(
        cg,
        collision,
        b.position,
        radius,
        env.current.bounds,
        Math.min(rawDt, 0.22),
        session.zoneId !== 'heart' && !session.zoneId.includes('ear_'),
      );
      if (result.failed) {
        drive.current.active = false;
        activePlan.current = null;
        const activeWp = cg.waypoints[cg.idx];
        recordAutopilotFailure({
          classmateId: config.id,
          scenarioId,
          zoneId: session.zoneId,
          busPosition: [b.position.x, b.position.y, b.position.z],
          busScale: session.busScale,
          target: plan.target,
          label: plan.label,
          destinationZone: plan.destZone,
          anatomyId: plan.anatomyId,
          reason: 'passage-blocked',
          zonePath: session.autopilot?.zonePath ?? [session.zoneId],
          activeWaypoint: activeWp ? [activeWp.x, activeWp.y, activeWp.z] : undefined,
        });
        session.reportAutopilot({ ...session.autopilot!, phase: 'unreachable', guidance: undefined, reason: 'no-path' });
        return true;
      }
      const guidance = result.landing ? 'phasing' : result.guidance;
      const previous = session.autopilot!.guidance;
      if (guidance !== previous && (guidance || previous === 'phasing' || previous === 'rerouting' || previous === 'waiting')) {
        session.reportAutopilot({ ...session.autopilot!, guidance });
      }
      if (result.landing) {
        drive.current.phaseStep = true;
        drive.current.direction = null;
        drive.current.throttle = 0;
        drive.current.wallHitAge = Infinity;
        place(result.landing.toArray(), result.facing.toArray());
        return true;
      }
      if (result.shrink && session.busScale > 0) {
        session.setBusScale(Math.max(0, session.busScale - dt * 0.13));
      }
      const speedMult = autopilotSpeedMultiplier(session.speed, session.input.boost);
      drive.current.speedLimit = Math.max(3 * len * speedMult, 7 * speedMult * b.position.distanceTo(cg.waypoints[cg.idx]!));
      return false;
    };

    if (hops.length > 0) {
      const nextHop = hops[0]!;
      drive.current.targetNextZone = nextHop.toZone;

      const portalPos = resolveEntrancePosition(nextHop.entrance, characterBones?.current);
      const distToPortal = b.position.distanceTo(portalPos);

      if (!cachedGoal.current || cachedGoal.current.zone !== session.zoneId || cachedGoal.current.target !== `hop:${nextHop.toZone}`) {
        const meta = buildTrackMeta(portalPos, nextHop.entrance.id, true);
        cachedGoal.current = {
          zone: session.zoneId,
          target: `hop:${nextHop.toZone}`,
          finalPos: portalPos.clone(),
          aimAt: null,
          aimTimer: 0,
          verified: false,
          waypoints: meta.map((w) => w.pos),
          meta,
          smoothedDir: null,
          idx: 0,
        };
      } else if (session.zoneId === 'exterior' && cachedGoal.current.finalPos.distanceTo(portalPos) > 0.015 * extScale) {
        cachedGoal.current.finalPos.copy(portalPos);
        const wps = cachedGoal.current.waypoints;
        if (wps.length > 0) wps[wps.length - 1]!.copy(portalPos);
        const meta = cachedGoal.current.meta;
        if (meta.length > 0) meta[meta.length - 1]!.pos.copy(portalPos);
      }

      const cg = cachedGoal.current!;

      // Proactive bidirectional automatic sizing for upcoming corridor & portal clearances.
      const adaptedScale = computeAdaptiveAutopilotScale({
        zoneId: session.zoneId,
        currentScale: session.busScale,
        unit,
        pos: b.position,
        waypoints: cg.waypoints,
        wpIdx: cg.idx,
        meta: cg.meta,
        collision,
        nextHopMaxBusScale: nextHop.entrance.maxBusScale,
        distToPortal,
        dt,
        wallRubbing,
      });
      if (adaptedScale !== null) session.setBusScale(adaptedScale);

      if (navigate(cg, nextHop.entrance.maxBusScale)) return;
      const subGoal = cg.waypoints[Math.min(cg.idx, cg.waypoints.length - 1)]!;

      const isFinalSubGoal = cg.idx === cg.waypoints.length - 1;
      const arrivalRadius = isFinalSubGoal ? Math.max(nextHop.entrance.radius * 0.25, 0.01) : radius;
      const slowdownDist = isFinalSubGoal ? Math.max(nextHop.entrance.radius * 2.2, 0.25) : 0;
      const step = computeSteeringStep(b.position, subGoal, arrivalRadius, slowdownDist, null);

      const { steerDir, bendCos } = computeSmoothHeading(cg, subGoal, isFinalSubGoal);
      const bendScale = THREE.MathUtils.clamp(0.5 + 0.5 * bendCos, 0.48, 1.0);

      const oversizedNearPortal =
        nextHop.entrance.maxBusScale !== undefined &&
        session.busScale > nextHop.entrance.maxBusScale &&
        distToPortal < nextHop.entrance.radius * 3;
      drive.current.active = true;
      drive.current.direction = steerDir;
      drive.current.aimDirection = null;
      drive.current.throttle = oversizedNearPortal ? 0.15 : Math.max(step.throttle * bendScale, 0.52);
      return;
    }

    // Already inside destination zone: steer along verified node graph to final landmark / viewpoint / spawn.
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
              standoff: Math.max(2.5 * len, 0.08 * extScale),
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
              gap: THREE.MathUtils.clamp(4 * len, 0.02 * extScale, 0.15 * extScale),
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
              navGraph: getZoneNavGraph(zone.id, config.id),
              zoneId: zone.id,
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
      const meta = buildTrackMeta(finalPos, undefined, false);
      cachedGoal.current = {
        zone: session.zoneId,
        target: plan.target,
        finalPos,
        aimAt,
        aimTimer: 0,
        verified,
        waypoints: meta.map((w) => w.pos),
        meta,
        smoothedDir: null,
        idx: 0,
      };
    }

    const cg = cachedGoal.current!;

    // Auto-size adaptively for destination lumen clearance (shrinking in tight channels, scaling comfortably in chambers).
    const adaptedFinalScale = computeAdaptiveAutopilotScale({
      zoneId: session.zoneId,
      currentScale: session.busScale,
      unit,
      pos: b.position,
      waypoints: cg.waypoints,
      wpIdx: cg.idx,
      meta: cg.meta,
      collision,
      dt,
      wallRubbing,
    });
    if (adaptedFinalScale !== null) session.setBusScale(adaptedFinalScale);

    if (!cg.retried && cg.aimTimer === 0 && navigate(cg)) return;
    const subGoal = cg.waypoints[Math.min(cg.idx, cg.waypoints.length - 1)]!;

    const isFinalSubGoal = cg.idx === cg.waypoints.length - 1;
    let arrivalRadius = isFinalSubGoal
      ? plan.destZone === 'exterior'
        ? Math.max(1.4 * len, 0.06 * extScale)
        : Math.max(1.8 * len, 0.14)
      : radius;
    if (isFinalSubGoal && cg.verified && cg.aimAt && !cg.retried) {
      arrivalRadius = Math.min(arrivalRadius, cg.finalPos.distanceTo(cg.aimAt) * 0.2);
    }
    const slowdownDist = isFinalSubGoal ? Math.max(arrivalRadius * 3, len * 2) : 0;
    const step = computeSteeringStep(b.position, subGoal, arrivalRadius, slowdownDist, null);

    // Quantize the straight-line distance to avoid re-rendering the HUD on every frame.
    const lengths = b.position.distanceTo(cg.finalPos) / len;
    const quantum = lengths > 50 ? 10 : lengths > 10 ? 5 : 1;
    const distanceLengths = Math.ceil(lengths / quantum) * quantum;
    const guide = (guidance: 'approach' | 'aiming' | 'avoiding') => {
      const ap = session.autopilot;
      if (ap?.guidance === 'phasing' || ap?.guidance === 'rerouting' || cg.nav?.phase || cg.nav?.search) return;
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
          if (cg.verified && curFwd.dot(aimDir) > 0.94) {
            const beam =
              session.cameraMode === 'third'
                ? chaseScanRay(camera, b, len)
                : { origin: camera.position, direction: camera.getWorldDirection(new THREE.Vector3()) };
            const desired = cg.aimAt.clone().sub(beam.origin).normalize();
            aimDir.copy(curFwd).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(beam.direction, desired));
          }
          const aligned = curFwd.angleTo(aimDir) <= (cg.verified ? 0.006 : 0.04);
          if ((!aligned || (cg.verified && cg.aimTimer < 0.24)) && cg.aimTimer < 1.5) {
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
        const hit =
          session.cameraMode === 'third'
            ? castScanFromRay(ray.origin, ray.direction, roots, anatomy, range)
            : castScan(camera, 0, 0, roots, anatomy, range);
        scanReady = hit?.anatomyId === plan.anatomyId;
        if (!scanReady && !cg.retried) {
          cg.retried = true;
          const third = session.cameraMode === 'third';
          const patch = findScanPatch(
            third ? ray.origin : camera.position,
            third ? ray.direction : camera.getWorldDirection(new THREE.Vector3()),
            colliders.current,
            anatomy,
            plan.anatomyId,
            range,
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

    const { steerDir, bendCos, avoiding } = computeSmoothHeading(cg, subGoal, isFinalSubGoal);
    const bendScale = THREE.MathUtils.clamp(0.5 + 0.5 * bendCos, 0.48, 1.0);
    guide(avoiding ? 'avoiding' : 'approach');
    drive.current.active = true;
    drive.current.direction = steerDir;
    drive.current.aimDirection = null;
    drive.current.throttle = step.throttle * bendScale;
  });
}
