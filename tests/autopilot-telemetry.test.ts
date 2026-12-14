import { beforeEach, describe, expect, it } from 'vitest';
import {
  AUTOPILOT_FAILURE_STORAGE_KEY,
  clearAutopilotFailures,
  formatAutopilotFailuresMarkdown,
  getAutopilotFailures,
  recordAutopilotFailure,
} from '../src/game/systems/autopilotTelemetry';

describe('autopilot failure telemetry', () => {
  beforeEach(() => {
    clearAutopilotFailures();
  });

  it('records coordinates, rounds values, deduplicates identical bursts, and formats markdown report', () => {
    const first = recordAutopilotFailure({
      classmateId: 'maris',
      scenarioId: 'whole_day',
      zoneId: 'trachea',
      busPosition: [0.123456, -0.55555, 2.98765],
      busScale: 0.1604,
      target: 'mammary',
      label: 'Mammary gland',
      destinationZone: 'mammary',
      reason: 'no-path',
      zonePath: ['trachea'],
      activeWaypoint: [-0.86123, 0, -1.0004],
    });

    expect(first.busPosition).toEqual([0.123, -0.556, 2.988]);
    expect(first.busScale).toBe(0.16);
    expect(first.activeWaypoint).toEqual([-0.861, 0, -1]);

    // Identical failure inside the 5 s dedupe window reuses existing entry.
    const dup = recordAutopilotFailure({
      classmateId: 'maris',
      scenarioId: 'whole_day',
      zoneId: 'trachea',
      busPosition: [0.2, -0.5, 2.9],
      busScale: 0.16,
      target: 'mammary',
      label: 'Mammary gland',
      destinationZone: 'mammary',
      reason: 'no-path',
      zonePath: ['trachea'],
    });
    expect(dup.id).toBe(first.id);

    const list = getAutopilotFailures();
    expect(list).toHaveLength(1);
    expect(localStorage.getItem(AUTOPILOT_FAILURE_STORAGE_KEY)).toContain('trachea');

    const md = formatAutopilotFailuresMarkdown();
    expect(md).toContain('maris / whole_day');
    expect(md).toContain('trachea @ [0.123, -0.556, 2.988]');
    expect(md).toContain('mammary (mammary)');
    expect(md).toContain('no-path');

    clearAutopilotFailures();
    expect(getAutopilotFailures()).toEqual([]);
  });
});
