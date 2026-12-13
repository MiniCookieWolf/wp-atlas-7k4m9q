import { describe, expect, it } from 'vitest';
import { BLINK_PERIOD_S, eyeClosure, lidsShown } from '../src/game/systems/galleryEyes';

describe('gallery eye states', () => {
  const samples = Array.from({ length: 500 }, (_, i) => (i / 500) * BLINK_PERIOD_S * 3);

  it('open never blinks and closed stays shut', () => {
    expect(samples.every((t) => eyeClosure('open', t) === 0)).toBe(true);
    expect(samples.every((t) => eyeClosure('closed', t) === 1)).toBe(true);
    expect(lidsShown(eyeClosure('open', 3.2))).toBe(false);
    expect(lidsShown(eyeClosure('closed', 0))).toBe(true);
  });

  it('blinking is mostly open with a brief full close each period', () => {
    expect(eyeClosure('blink', 0)).toBe(0);
    expect(eyeClosure('blink', 3.2)).toBeCloseTo(1);
    expect(eyeClosure('blink', 3.2 + BLINK_PERIOD_S)).toBeCloseTo(1);
    const shut = samples.filter((t) => lidsShown(eyeClosure('blink', t))).length / samples.length;
    expect(shut).toBeGreaterThan(0);
    expect(shut).toBeLessThan(0.05);
  });
});
