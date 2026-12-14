import { APP_VERSION } from '../../data/changelog';
import type { Vec3 } from '../../data/types';

export const AUTOPILOT_FAILURE_STORAGE_KEY = 'wanderpaw.autopilotFailures';
const MAX_STORED_FAILURES = 100;
const DEDUPE_WINDOW_MS = 5000;

export interface AutopilotFailureRecord {
  id: string;
  timestamp: string;
  appVersion: string;
  classmateId: string;
  scenarioId: string;
  zoneId: string;
  busPosition: Vec3;
  busScale: number;
  target: string;
  label: string;
  destinationZone: string;
  anatomyId?: string;
  reason: string;
  zonePath: string[];
  activeWaypoint?: Vec3;
}

export interface RecordAutopilotFailureInput {
  classmateId: string;
  scenarioId: string;
  zoneId: string;
  busPosition: Vec3;
  busScale: number;
  target: string;
  label: string;
  destinationZone: string;
  anatomyId?: string;
  reason: string;
  zonePath: string[];
  activeWaypoint?: Vec3;
}

const round3 = (n: number): number => Math.round(n * 1000) / 1000;
const roundVec3 = (v: Vec3): Vec3 => [round3(v[0]), round3(v[1]), round3(v[2])];

function safeGetStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function getAutopilotFailures(): AutopilotFailureRecord[] {
  const store = safeGetStorage();
  if (!store) return [];
  try {
    const raw = store.getItem(AUTOPILOT_FAILURE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AutopilotFailureRecord[]) : [];
  } catch {
    return [];
  }
}

function saveAutopilotFailures(records: AutopilotFailureRecord[]): void {
  const store = safeGetStorage();
  if (!store) return;
  try {
    store.setItem(AUTOPILOT_FAILURE_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore quota or storage restriction failures cleanly.
  }
}

export function clearAutopilotFailures(): void {
  const store = safeGetStorage();
  if (!store) return;
  try {
    store.removeItem(AUTOPILOT_FAILURE_STORAGE_KEY);
  } catch {
    // Ignore storage restriction failures cleanly.
  }
}

export function formatAutopilotFailuresMarkdown(records: readonly AutopilotFailureRecord[] = getAutopilotFailures()): string {
  if (records.length === 0) {
    return '# Autopilot Failure Telemetry Log\n\nNo Autopilot routing failures recorded yet.\n';
  }
  const lines: string[] = [
    '# Autopilot Failure Telemetry Log',
    '',
    `Recorded ${records.length} routing failure(s). Use exact zone, coordinate, scale, and target details below to reproduce and fix pathing gaps.`,
    '',
    '| Timestamp | Version | Classmate / Scenario | Current Zone & Coordinates | Scale | Target (Dest Zone) | Reason | Active Waypoint |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ];
  for (const r of records) {
    const posStr = `[${r.busPosition.join(', ')}]`;
    const wpStr = r.activeWaypoint ? `[${r.activeWaypoint.join(', ')}]` : '—';
    const dest = r.anatomyId ? `${r.target} / ${r.anatomyId} (${r.destinationZone})` : `${r.target} (${r.destinationZone})`;
    lines.push(
      `| ${r.timestamp} | v${r.appVersion} | ${r.classmateId} / ${r.scenarioId} | ${r.zoneId} @ ${posStr} | ${r.busScale} | ${dest} | ${r.reason} | ${wpStr} |`,
    );
  }
  lines.push('');
  return lines.join('\n');
}

function publishWindowHelper(): void {
  if (typeof window === 'undefined') return;
  const g = window as unknown as {
    __WANDERPAW_AUTOPILOT_FAILURES__?: {
      list: () => AutopilotFailureRecord[];
      markdown: () => string;
      clear: () => void;
    };
  };
  g.__WANDERPAW_AUTOPILOT_FAILURES__ = {
    list: () => getAutopilotFailures(),
    markdown: () => formatAutopilotFailuresMarkdown(),
    clear: () => clearAutopilotFailures(),
  };
}

/**
 * Record an Autopilot routing failure (`phase: 'unreachable'`) with exact Omnibus location & target metadata,
 * deduplicated within 5 s, persisted to `localStorage`, and exposed for bug-fixing agents.
 */
export function recordAutopilotFailure(input: RecordAutopilotFailureInput): AutopilotFailureRecord {
  publishWindowHelper();
  const nowMs = Date.now();
  const existing = getAutopilotFailures();

  const duplicate = existing.find((r) => {
    const age = nowMs - Date.parse(r.timestamp);
    return (
      Number.isFinite(age) &&
      age >= 0 &&
      age < DEDUPE_WINDOW_MS &&
      r.classmateId === input.classmateId &&
      r.scenarioId === input.scenarioId &&
      r.zoneId === input.zoneId &&
      r.target === input.target &&
      r.reason === input.reason
    );
  });
  if (duplicate) return duplicate;

  const entry: AutopilotFailureRecord = {
    id: `${nowMs.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date(nowMs).toISOString(),
    appVersion: APP_VERSION,
    classmateId: input.classmateId,
    scenarioId: input.scenarioId,
    zoneId: input.zoneId,
    busPosition: roundVec3(input.busPosition),
    busScale: round3(input.busScale),
    target: input.target,
    label: input.label,
    destinationZone: input.destinationZone,
    ...(input.anatomyId ? { anatomyId: input.anatomyId } : {}),
    reason: input.reason,
    zonePath: [...input.zonePath],
    ...(input.activeWaypoint ? { activeWaypoint: roundVec3(input.activeWaypoint) } : {}),
  };

  const next = [...existing, entry].slice(-MAX_STORED_FAILURES);
  saveAutopilotFailures(next);
  console.warn('[AutopilotFailure]', JSON.stringify(entry));
  return entry;
}

publishWindowHelper();
