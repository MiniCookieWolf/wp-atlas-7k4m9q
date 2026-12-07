// C2.4 Teleport executor: consumes session.teleport(target) and moves the bus. Plan logic: systems/teleport.ts.
import { useEffect, type RefObject } from 'react';
import * as THREE from 'three';
import type { AnatomyDatabase, ClassmateConfig, Vec3 } from '../../data/types';
import { useSession } from '../../state';
import { busLength, busRadius } from '../systems/busScale';
import type { CollisionWorld } from '../systems/collision';
import { bodyAxisAt, mapPosition, regionCentre, viewpointNear, type RegionAnchor } from '../systems/regions';
import { planTeleport } from '../systems/teleport';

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
  'nasal_cavity',
  'reproductive_tract',
]);

const toVec3 = (v: THREE.Vector3): Vec3 => [v.x, v.y, v.z];

export function useTeleport(opts: {
  config: ClassmateConfig | null;
  anatomy: AnatomyDatabase;
  anchors: RefObject<RegionAnchor[]>;
  collision: CollisionWorld;
  spawn: { position: Vec3; lookAt?: Vec3 };
  place: (position: Vec3, lookAt?: Vec3) => void;
}) {
  const { config, anatomy, anchors, collision, spawn, place } = opts;

  useEffect(() => {
    if (!config) return;
    const run = () => {
      const session = useSession.getState();
      const target = session.consumeTeleport();
      if (target === null) return;
      const plan = planTeleport(target, { config, anatomy, builtZones: BUILT_ZONES });
      const fail = (reason: string) => session.reportTeleport({ target, ok: false, zoneId: session.zoneId, reason });

      if (plan.kind === 'fail') return fail(plan.reason);
      if (plan.kind === 'zone') {
        if (plan.zoneId !== session.zoneId) session.setZone(plan.zoneId);
        if (plan.zoneId === 'exterior') place(spawn.position, spawn.lookAt);
        else {
          // setZone above already switched the flight scale (useZoneTransitions subscription); park at the zone spawn.
          const z = config.zones.find((zone) => zone.id === plan.zoneId);
          if (z) place(z.spawn.position, z.spawn.lookAt);
        }
        return session.reportTeleport({ target, ok: true, zoneId: plan.zoneId });
      }

      // Region: park just off the body surface over that region, looking at it.
      const list = anchors.current ?? [];
      const centre = regionCentre(list, plan.region);
      if (!centre) return fail('no-region');
      const body = list.reduce((acc, a) => acc.add(a.position), new THREE.Vector3()).divideScalar(Math.max(1, list.length));
      const len = busLength(session.busScale);
      const view = viewpointNear(centre, {
        viewpoint: new THREE.Vector3(...spawn.position),
        bodyCentre: body,
        axis: bodyAxisAt(list, plan.region),
        gap: THREE.MathUtils.clamp(4 * len, 0.02, 0.15),
        radius: busRadius(session.busScale),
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
  }, [config, anatomy, anchors, collision, spawn, place]);
}
