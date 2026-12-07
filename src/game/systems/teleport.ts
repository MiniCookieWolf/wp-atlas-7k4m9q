// C2.4 Teleport planning: what does session.teleport(target) mean? Pure (no Three.js).
// Targets (PLAN.md §6.4): a zone id, an anatomyId with `teleport: true`, or a minimap region id (map taps).
import type { AnatomyDatabase, ClassmateConfig } from '../../data/types';

export type TeleportPlan =
  /** Park outside the body over a region (exterior). `unbuiltZone` = the real destination is an interior zone not built yet. */
  | { kind: 'region'; region: string; anatomyId?: string; unbuiltZone?: string }
  /** Go to a zone's spawn ('exterior' = the scenario's bus spawn). `anatomyId` = landmark to face once zones exist. */
  | { kind: 'zone'; zoneId: string; anatomyId?: string }
  | { kind: 'fail'; reason: 'unknown-target' | 'not-teleportable' | 'no-region' | 'undiscovered' };

export function planTeleport(
  target: string,
  ctx: { config: ClassmateConfig; anatomy: AnatomyDatabase; builtZones: ReadonlySet<string>; allowAnyAnatomy?: boolean },
): TeleportPlan {
  const { config, anatomy, builtZones, allowAnyAnatomy = false } = ctx;
  const regionIds = new Set(config.minimap.regions.map((r) => r.id));
  const zoneById = new Map(config.zones.map((z) => [z.id, z]));

  const toZone = (zoneId: string, anatomyId?: string, region?: string): TeleportPlan => {
    if (zoneId === 'exterior' && !anatomyId) return { kind: 'zone', zoneId };
    if (builtZones.has(zoneId) && zoneId !== 'exterior') return { kind: 'zone', zoneId, ...(anatomyId && { anatomyId }) };
    const r = region ?? zoneById.get(zoneId)?.minimapRegion;
    if (!r || !regionIds.has(r)) return { kind: 'fail', reason: 'no-region' };
    return {
      kind: 'region',
      region: r,
      ...(anatomyId && { anatomyId }),
      ...(zoneId !== 'exterior' && { unbuiltZone: zoneId }),
    };
  };

  if (target === 'exterior' || zoneById.has(target)) return toZone(target);
  if (Object.hasOwn(anatomy, target)) {
    const e = anatomy[target]!;
    if (!allowAnyAnatomy && !e.teleport) return { kind: 'fail', reason: 'not-teleportable' };
    return toZone(e.zone, target, e.minimapRegion);
  }
  if (regionIds.has(target)) return { kind: 'region', region: target };
  return { kind: 'fail', reason: 'unknown-target' };
}
