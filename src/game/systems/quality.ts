// C4.3 Quality presets & performance budget telemetry (PLAN.md §5).
import type { Quality } from '../../state';

export interface QualityPreset {
  quality: Quality;
  dpr: [number, number];
  antialias: boolean;
  shadows: boolean;
  shadowMapSize: 512 | 1024 | 2048;
  fogNear: number;
  fogFar: number;
  toneMappingExposure: number;
}

export const PERF_BUDGET = {
  minFps: 30,
  maxDrawCalls: 80,
  maxTriangles: 150_000,
} as const;

export const QUALITY_PRESETS: Record<Quality, QualityPreset> = {
  low: {
    quality: 'low',
    dpr: [1, 1],
    antialias: false,
    shadows: false,
    shadowMapSize: 512,
    fogNear: 2.5,
    fogFar: 13,
    toneMappingExposure: 1.0,
  },
  medium: {
    quality: 'medium',
    dpr: [1, 1.5],
    antialias: true,
    shadows: true,
    shadowMapSize: 1024,
    fogNear: 3,
    fogFar: 18,
    toneMappingExposure: 1.04,
  },
  high: {
    quality: 'high',
    dpr: [1, 2],
    antialias: true,
    shadows: true,
    shadowMapSize: 2048,
    fogNear: 3.5,
    fogFar: 22,
    toneMappingExposure: 1.06,
  },
};

/** Resolve rendering & shadow settings for a given `Quality` tier. */
export function getQualityPreset(quality: Quality): QualityPreset {
  return QUALITY_PRESETS[quality] ?? QUALITY_PRESETS.medium;
}

export interface PerfSample {
  fps: number;
  drawCalls: number;
  triangles: number;
}

/** Check runtime metrics against `PLAN.md §5` mobile performance budgets. */
export function evaluatePerfBudget(sample: PerfSample): { withinBudget: boolean; issues: string[] } {
  const issues: string[] = [];
  if (sample.fps < PERF_BUDGET.minFps) issues.push(`fps ${sample.fps.toFixed(1)} < ${PERF_BUDGET.minFps}`);
  if (sample.drawCalls > PERF_BUDGET.maxDrawCalls)
    issues.push(`drawCalls ${sample.drawCalls} > ${PERF_BUDGET.maxDrawCalls}`);
  if (sample.triangles > PERF_BUDGET.maxTriangles)
    issues.push(`triangles ${sample.triangles} > ${PERF_BUDGET.maxTriangles}`);
  return { withinBudget: issues.length === 0, issues };
}
