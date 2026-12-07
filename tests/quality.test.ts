import { describe, expect, it } from 'vitest';
import { evaluatePerfBudget, getQualityPreset, PERF_BUDGET, QUALITY_PRESETS } from '../src/game/systems/quality';

describe('quality presets & performance budget', () => {
  it('defines low, medium, and high presets with monotonic fidelity scaling', () => {
    const low = getQualityPreset('low');
    const med = getQualityPreset('medium');
    const high = getQualityPreset('high');

    expect(low).toBe(QUALITY_PRESETS.low);
    expect(low.antialias).toBe(false);
    expect(low.shadows).toBe(false);
    expect(low.dpr[1]).toBe(1);

    expect(med.antialias).toBe(true);
    expect(med.shadows).toBe(true);
    expect(med.dpr[1]).toBeGreaterThan(low.dpr[1]);
    expect(high.dpr[1]).toBeGreaterThan(med.dpr[1]);
    expect(low.shadowMapSize).toBeLessThan(med.shadowMapSize);
    expect(med.shadowMapSize).toBeLessThan(high.shadowMapSize);
    expect(low.fogFar).toBeLessThan(med.fogFar);
    expect(med.fogFar).toBeLessThan(high.fogFar);
  });

  it('evaluates runtime frame metrics against PLAN.md §5 budget', () => {
    expect(evaluatePerfBudget({ fps: 60, drawCalls: 42, triangles: 80_000 })).toEqual({
      withinBudget: true,
      issues: [],
    });

    const over = evaluatePerfBudget({
      fps: PERF_BUDGET.minFps - 5,
      drawCalls: PERF_BUDGET.maxDrawCalls + 10,
      triangles: PERF_BUDGET.maxTriangles + 1,
    });
    expect(over.withinBudget).toBe(false);
    expect(over.issues).toHaveLength(3);
  });
});
