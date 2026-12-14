import type { AnatomyDatabase, BodySystem, ClassmateConfig, ScenarioId } from '../../data/types';
import { findZonePath } from './autopilot';

export type AutoTourStage = 'flying' | 'scanning' | 'waiting_dialogue' | 'completed';

export interface AutoTourState {
  active: boolean;
  systemQueue: BodySystem[];
  stops: string[];
  currentIndex: number;
  unscannedOnly: boolean;
  stage: AutoTourStage;
  currentLabel: string;
  currentSystem: BodySystem | null;
  scannedCount: number;
  skippedCount: number;
}

export interface SystemCounts {
  total: number;
  unscanned: number;
}

/** Return the set of anatomical zones reachable from exterior under this classmate & scenario. */
export function getReachableZones(
  config: ClassmateConfig,
  scenarioId: ScenarioId,
  builtZones: ReadonlySet<string>,
): Set<string> {
  const reachable = new Set<string>(['exterior']);
  for (const z of config.zones) {
    if (!builtZones.has(z.id)) continue;
    if (findZonePath(config, scenarioId, 'exterior', z.id, builtZones) !== null) {
      reachable.add(z.id);
    }
  }
  return reachable;
}

/** Count total and unscanned reachable landmarks per BodySystem, and assemble an ordered Auto-Tour stop queue. */
export function buildAutoTourStops(opts: {
  systemQueue: readonly BodySystem[];
  config: ClassmateConfig;
  anatomy: AnatomyDatabase;
  scenarioId: ScenarioId;
  builtZones: ReadonlySet<string>;
  scannedIds?: ReadonlySet<string>;
  unscannedOnly?: boolean;
}): {
  stops: string[];
  countsBySystem: Partial<Record<BodySystem, SystemCounts>>;
} {
  const { systemQueue, config, anatomy, scenarioId, builtZones, scannedIds, unscannedOnly = false } = opts;
  const reachable = getReachableZones(config, scenarioId, builtZones);

  const zoneOrder = new Map<string, number>([['exterior', 0]]);
  config.zones.forEach((z, idx) => zoneOrder.set(z.id, idx + 1));

  const countsBySystem: Partial<Record<BodySystem, SystemCounts>> = {};
  const entries = Object.entries(anatomy).filter(([, e]) => reachable.has(e.zone));

  for (const [id, entry] of entries) {
    const bucket = (countsBySystem[entry.system] ??= { total: 0, unscanned: 0 });
    bucket.total += 1;
    if (!scannedIds?.has(id)) bucket.unscanned += 1;
  }

  const stops: string[] = [];
  const seen = new Set<string>();
  const indexedEntries = entries.map((item, idx) => ({ id: item[0], entry: item[1], idx }));

  for (const system of systemQueue) {
    const matches = indexedEntries
      .filter(({ id, entry }) => entry.system === system && (!unscannedOnly || !scannedIds?.has(id)))
      .sort((a, b) => {
        const za = zoneOrder.get(a.entry.zone) ?? 999;
        const zb = zoneOrder.get(b.entry.zone) ?? 999;
        return za !== zb ? za - zb : a.idx - b.idx;
      });
    for (const { id } of matches) {
      if (seen.has(id)) continue;
      seen.add(id);
      stops.push(id);
    }
  }

  return { stops, countsBySystem };
}

/** Construct an initial AutoTourState from a non-empty list of landmark IDs, else null. */
export function createAutoTourState(opts: {
  systemQueue: readonly BodySystem[];
  stops: readonly string[];
  anatomy: AnatomyDatabase;
  unscannedOnly?: boolean;
}): AutoTourState | null {
  const { systemQueue, stops, anatomy, unscannedOnly = false } = opts;
  if (stops.length === 0) return null;
  const firstId = stops[0]!;
  const entry = anatomy[firstId];
  return {
    active: true,
    systemQueue: [...systemQueue],
    stops: [...stops],
    currentIndex: 0,
    unscannedOnly,
    stage: 'flying',
    currentLabel: entry?.name ?? firstId.replace(/_/g, ' '),
    currentSystem: entry?.system ?? systemQueue[0] ?? null,
    scannedCount: 0,
    skippedCount: 0,
  };
}
