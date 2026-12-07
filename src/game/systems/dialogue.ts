// C2.2 Dialogue engine: picks OMNI / classmate lines for scans and events. Pure TS (no Three.js, no DOM).
// Rules (PLAN.md §4.3, docs/writing-style.md §3–4):
// - A part's scenarioLines[scenarioId] (OMNI voice) replace its omniLines in that scenario.
// - Random pick, but never the same line twice in a row for the same pool.
// - Linda only reacts sometimes. While she is asleep only *stage directions* (lines wrapped in asterisks) are used.
import type { AnatomyEntry, DialogueFile, ScenarioId } from '../../data/types';

export type Rng = () => number;

/** Scenarios where the classmate is unconscious and must not talk. */
const SILENT_SCENARIOS = new Set<ScenarioId>(['sleeping']);
/** Chance Linda adds a reaction to a part scan. */
export const LINDA_REACTION_CHANCE = 0.5;

const isStageDirection = (l: string) => /^\*.*\*$/.test(l.trim());
/** Classmate lines allowed in this scenario. */
function classmatePool(lines: readonly string[] | undefined, scenarioId: ScenarioId | null) {
  return scenarioId !== null && SILENT_SCENARIOS.has(scenarioId) ? lines?.filter(isStageDirection) : lines;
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
    lindaLine =
      picker.pick(`linda:${anatomyId}`, classmatePool(entry.lindaLines, scenarioId)) ??
      (firstScan
        ? picker.pick('classmate:scan:first', classmatePool(dialogue?.classmate?.['scan:first'], scenarioId))
        : undefined);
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
  const classmateLine =
    opts.withClassmate === false
      ? undefined
      : picker.pick(`classmate:${key}`, classmatePool(dialogue?.classmate?.[key], opts.scenarioId));
  return { omniLine, classmateLine };
}
