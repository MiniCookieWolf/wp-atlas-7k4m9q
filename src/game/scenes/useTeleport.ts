// C2.4 Teleport executor: consumes session.teleport(target) and moves the bus. Plan logic: systems/teleport.ts.
import { useEffect, type RefObject } from 'react';
import * as THREE from 'three';
import type { AnatomyDatabase, ClassmateConfig, Vec3 } from '../../data/types';
import { useProgress, useSession, useSettings } from '../../state';
import { busLength, busRadius } from '../systems/busScale';
import type { CollisionWorld } from '../systems/collision';
import { computeZoneLandmarkGoal } from '../systems/landmarkGoal';
import { getZoneNavGraph } from '../systems/navGraph';
import { bodyAxisAt, mapPosition, regionCentre, viewpointNear, type RegionAnchor } from '../systems/regions';
import { planTeleport } from '../systems/teleport';
import { zoneUnit } from '../systems/zones';

/**
 * Interior zones with real geometry: teleports go inside them. Others still park outside over their region (their
 * placeholder tunnels are only for flying through).
 */
export const BUILT_ZONES: ReadonlySet<string> = new Set([
  'exterior',
  'mouth',
  'pharynx',
  'esophagus',
  'stomach',
  'small_intestine',
  'large_intestine',
  'hepatobiliary',
  'nasal_cavity','nasal_complex','spermaceti_organ',
  'trachea',
  'lungs',
  'heart',
  'brain',
  'bloodstream',
  'renal_vessels','nephron','urinary','mammary',
  'musculoskeletal',
  'integumentary',
  'reproductive_tract','ear_canal_left','ear_canal_right','middle_ear_left','middle_ear_right',
]);

const toVec3 = (v: THREE.Vector3): Vec3 => [v.x, v.y, v.z];

export function useTeleport(opts: {
  classmateId: string;
  config: ClassmateConfig | null;
  anatomy: AnatomyDatabase;
  anchors: RefObject<RegionAnchor[]>;
  collision: CollisionWorld;
  colliders: RefObject<THREE.Group | null>;
  spawn: { position: Vec3; lookAt?: Vec3 };
  place: (position: Vec3, lookAt?: Vec3) => void;
}) {
  const { classmateId, config, anatomy, anchors, collision, colliders, spawn, place } = opts;

  useEffect(() => {
    if (!config) return;
    const extUnit = zoneUnit(config, 'exterior');
    const run = () => {
      const session = useSession.getState();
      const target = session.consumeTeleport();
      if (target === null) return;
      const plan = planTeleport(target, { config, anatomy, builtZones: BUILT_ZONES, allowAnyAnatomy: true });
      const fail = (reason: string) => session.reportTeleport({ target, ok: false, zoneId: session.zoneId, reason });

      if (plan.kind === 'fail') return fail(plan.reason);

      const debugUnlockAll = useSettings.getState().debugUnlockAll;
      const progress = useProgress.getState();

      if (plan.kind === 'zone') {
        if(classmateId==='maris' && session.scenarioId!=='clinic' && ['mammary','reproductive_tract'].includes(plan.zoneId))return fail('undiscovered');
        if (!debugUnlockAll && (config.zones.find(z=>z.id===plan.zoneId)?.teleport==='debug'||!progress.isZoneDiscovered(classmateId, plan.zoneId))) {
          return fail('undiscovered');
        }
        const sameZone = plan.zoneId === session.zoneId;
        if (!sameZone) session.setZone(plan.zoneId);
        if (plan.zoneId === 'exterior') {
          place(spawn.position, spawn.lookAt);
        } else {
          // setZone above already switched the flight scale (useZoneTransitions subscription); park at the zone spawn
          // or directly facing the requested anatomical part if already in that zone.
          const z = config.zones.find((zone) => zone.id === plan.zoneId);
          if (z) {
            if (sameZone && plan.anatomyId) {
              const unit = zoneUnit(config, plan.zoneId);
              const len = busLength(session.busScale,session.zoneId) / unit;
              const rad = busRadius(session.busScale,session.zoneId) / unit;
              const goal = computeZoneLandmarkGoal({
                colliders: colliders.current,
                collision,
                anatomyId: plan.anatomyId,
                scan: { anatomy, length: len },
                navGraph: getZoneNavGraph(z.id, classmateId),
                zoneId: z.id,
                zoneSpawnPos: z.spawn.position,
                zoneSpawnLookAt: z.spawn.lookAt,
                busPos: new THREE.Vector3(...z.spawn.position),
                standoff: Math.max(2.2 * len, 0.16),
                busRadius: rad,
              });
              place(toVec3(goal.pos), goal.aimAt ? toVec3(goal.aimAt) : z.spawn.lookAt);
            } else {
              place(z.spawn.position, z.spawn.lookAt);
            }
          }
        }
        return session.reportTeleport({ target, ok: true, zoneId: plan.zoneId });
      }

      if (plan.unbuiltZone && !debugUnlockAll && !progress.isZoneDiscovered(classmateId, plan.unbuiltZone)) {
        return fail('undiscovered');
      }

      // Region or exterior anatomy landmark: park just off the body surface looking at it.
      if (plan.anatomyId && session.zoneId === 'exterior') {
        const len = busLength(session.busScale) / extUnit;
        const rad = busRadius(session.busScale) / extUnit;
        const goal = computeZoneLandmarkGoal({
          colliders: colliders.current,
          collision,
          anatomyId: plan.anatomyId,
          zoneSpawnPos: spawn.position,
          zoneSpawnLookAt: spawn.lookAt,
          busPos: new THREE.Vector3(...spawn.position),
          standoff: Math.max(2.5 * len, 0.08 / extUnit),
          busRadius: rad,
        });
        if (goal.aimAt) {
          place(toVec3(goal.pos), toVec3(goal.aimAt));
          return session.reportTeleport({
            target,
            ok: true,
            zoneId: 'exterior',
            region: plan.region,
            ...(plan.unbuiltZone && { unbuiltZone: plan.unbuiltZone }),
          });
        }
      }

      const list = anchors.current ?? [];
      const centre = regionCentre(list, plan.region);
      if (!centre) return fail('no-region');
      const body = list.reduce((acc, a) => acc.add(a.position), new THREE.Vector3()).divideScalar(Math.max(1, list.length));
      const len = busLength(session.busScale) / extUnit;
      const view = viewpointNear(centre, {
        viewpoint: new THREE.Vector3(...spawn.position),
        bodyCentre: body,
        axis: bodyAxisAt(list, plan.region),
        gap: THREE.MathUtils.clamp(4 * len, 0.02 / extUnit, 0.15 / extUnit),
        radius: busRadius(session.busScale) / extUnit,
        collision,
        prefer: (p) => mapPosition(p, list, config.minimap.regions).region === plan.region,
      });
      if (session.zoneId !== 'exterior') session.setZone('exterior');
      place(toVec3(view.position), toVec3(view.lookAt));
      session.reportTeleport({
        target,
        ok: true,
        zoneId: 'exterior',
        region: plan.region,
        ...(plan.unbuiltZone && { unbuiltZone: plan.unbuiltZone }),
      });
    };
    run(); // a teleport requested before the scene was ready
    return useSession.subscribe((s, prev) => {
      if (s.teleportTarget !== null && s.teleportTarget !== prev.teleportTarget) run();
    });
  }, [classmateId, config, anatomy, anchors, collision, colliders, spawn, place]);
}
