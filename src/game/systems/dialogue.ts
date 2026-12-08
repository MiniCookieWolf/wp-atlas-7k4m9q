// C2.2 Dialogue engine: picks OMNI / classmate lines for scans and events. Pure TS (no Three.js, no DOM).
// Rules (PLAN.md §4.3, docs/writing-style.md §3–4):
// - A part's scenarioLines[scenarioId] (OMNI voice) replace its omniLines in that scenario.
// - Random pick, but never the same line twice in a row for the same pool.
// - Aware vs Unaware classmate mode:
//   * Aware (`clinic` exam table): classmate knows OMNI & the pilot are inside and discusses anatomy directly.
//   * Unaware (all non-clinic scenarios): classmate is unaware anyone is inside and only reacts to physical sensations.
//   * Silent (`sleeping`, `nap_bench`): only *stage directions* (wrapped in asterisks) are allowed on events; silent on scans.
import type { AnatomyEntry, DialogueFile, ScenarioId } from '../../data/types';

export type Rng = () => number;

/** Scenarios where the classmate is consciously aware that the Omnibus is inside them. */
export const AWARE_SCENARIOS = new Set<ScenarioId>(['clinic']);
/** Scenarios where the classmate is unconscious/asleep and must not speak aloud. */
export const SILENT_SCENARIOS = new Set<ScenarioId>(['sleeping', 'nap_bench']);
/** Chance the classmate reacts to a part scan. */
export const LINDA_REACTION_CHANCE = 0.5;

export function isAwareScenario(scenarioId: ScenarioId | null): boolean {
  return scenarioId !== null && AWARE_SCENARIOS.has(scenarioId);
}

const isStageDirection = (l: string) => /^\*.*\*$/.test(l.trim());
/** Classmate lines allowed in this scenario (stage directions only when sleeping). */
function classmatePool(lines: readonly string[] | undefined, scenarioId: ScenarioId | null) {
  return scenarioId !== null && SILENT_SCENARIOS.has(scenarioId) ? lines?.filter(isStageDirection) : lines;
}

function pickUnaware(
  picker: LinePicker,
  map: Record<string, string[]> | undefined,
  keys: readonly string[],
  scenarioId: ScenarioId | null,
): string | undefined {
  if (!map) return undefined;
  for (const k of keys) {
    if (scenarioId) {
      const scKey = `${k}@${scenarioId}`;
      const picked = picker.pick(`unaware:${scKey}`, classmatePool(map[scKey], scenarioId));
      if (picked) return picked;
    }
    const picked = picker.pick(`unaware:${k}`, classmatePool(map[k], scenarioId));
    if (picked) return picked;
  }
  return undefined;
}

export class LinePicker {
  private last = new Map<string, string>();
  constructor(private rng: Rng = Math.random) {}

  /** Random line from `lines`, avoiding the previous pick for `poolKey` when there is a choice. */
  pick(poolKey: string, lines: readonly string[] | undefined): string | undefined {
    const pool = (lines ?? []).filter((l) => l.trim().length > 0);
    if (pool.length === 0) return undefined;
    const prev = this.last.get(poolKey);
    const options = pool.length > 1 && prev !== undefined ? pool.filter((l) => l !== prev) : pool;
    const line = options[Math.min(options.length - 1, Math.floor(this.rng() * options.length))]!;
    this.last.set(poolKey, line);
    return line;
  }

  chance(p: number): boolean {
    return this.rng() < p;
  }

  reset(): void {
    this.last.clear();
  }
}

export interface ScanLines {
  omniLine: string;
  lindaLine?: string;
}

/** Lines for scanning one part. `firstScan` = not yet in the Field Journal. */
export function scanLines(
  picker: LinePicker,
  anatomyId: string,
  entry: AnatomyEntry,
  opts: { scenarioId: ScenarioId | null; firstScan: boolean; dialogue?: DialogueFile },
): ScanLines {
  const { scenarioId, firstScan, dialogue } = opts;
  const scenarioPool = scenarioId ? entry.scenarioLines?.[scenarioId] : undefined;
  const omniLine =
    (scenarioPool?.length ? picker.pick(`part:${anatomyId}:${scenarioId}`, scenarioPool) : undefined) ??
    picker.pick(`part:${anatomyId}`, entry.omniLines) ??
    picker.pick(firstScan ? 'omni:scan:first' : 'omni:scan:repeat', dialogue?.omni?.[firstScan ? 'scan:first' : 'scan:repeat']) ??
    entry.name;

  let lindaLine: string | undefined;
  if (picker.chance(LINDA_REACTION_CHANCE)) {
    if (isAwareScenario(scenarioId)) {
      lindaLine =
        picker.pick(`linda:${anatomyId}`, entry.lindaLines) ??
        (firstScan ? picker.pick('classmate:scan:first', dialogue?.classmate?.['scan:first']) : undefined);
    } else if (scenarioId !== null && SILENT_SCENARIOS.has(scenarioId)) {
      lindaLine = picker.pick(`sensation:${anatomyId}`, classmatePool(entry.sensationLines, scenarioId));
    } else {
      const fallbackKeys = [`scanZone:${entry.zone}`, `scanSystem:${entry.system}`];
      if (firstScan) fallbackKeys.push('scan:first');
      lindaLine =
        picker.pick(`sensation:${anatomyId}`, entry.sensationLines) ??
        pickUnaware(picker, dialogue?.classmateUnaware, fallbackKeys, scenarioId);
    }
  }
  return lindaLine ? { omniLine, lindaLine } : { omniLine };
}

/** Lines for a general event key from dialogue.json, e.g. `scenario:cafeteria`, `enterZone:mouth`, `bump`. */
export function eventLines(
  picker: LinePicker,
  dialogue: DialogueFile | undefined,
  key: string,
  opts: { scenarioId: ScenarioId | null; withClassmate?: boolean } = { scenarioId: null },
): { omniLine?: string; classmateLine?: string } {
  const omniLine = picker.pick(`omni:${key}`, dialogue?.omni?.[key]);
  let classmateLine: string | undefined;
  if (opts.withClassmate !== false) {
    if (isAwareScenario(opts.scenarioId)) {
      classmateLine = picker.pick(`classmate:${key}`, dialogue?.classmate?.[key]);
    } else if (opts.scenarioId !== null && SILENT_SCENARIOS.has(opts.scenarioId)) {
      classmateLine =
        pickUnaware(picker, dialogue?.classmateUnaware, [key], opts.scenarioId) ??
        picker.pick(`classmate:${key}`, classmatePool(dialogue?.classmate?.[key], opts.scenarioId));
    } else {
      classmateLine = pickUnaware(picker, dialogue?.classmateUnaware, [key], opts.scenarioId);
    }
  }
  return { omniLine, classmateLine };
}
