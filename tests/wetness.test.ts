import { describe, expect, it } from 'vitest';
import { DRY_HALF_LIFE_S, DRY_LOOK, SOAK_S, WET_LOOK, stepWetness, wetLook, wetnessAfter } from '../src/game/systems/wetness';

describe('wet / dry skin (Maris)', () => {
  it('loses half its wetness every half-life out of the water', () => {
    expect(wetnessAfter(1, DRY_HALF_LIFE_S)).toBeCloseTo(0.5, 5);
    expect(wetnessAfter(1, 2 * DRY_HALF_LIFE_S)).toBeCloseTo(0.25, 5);
    // stepping in small frames matches one big step
    let w = 1;
    for (let t = 0; t < DRY_HALF_LIFE_S; t += 0.1) w = stepWetness(w, 0.1, false);
    expect(w).toBeCloseTo(0.5, 2);
  });

  it('soaks to fully wet quickly in the water and never leaves 0..1', () => {
    expect(stepWetness(0, SOAK_S / 2, true)).toBeCloseTo(0.5, 5);
    expect(stepWetness(0.9, 10, true)).toBe(1);
    expect(stepWetness(0, 10, false)).toBe(0);
  });

  it('is glossy and darker when wet, matte when dry', () => {
    expect(wetLook(1).roughness).toBeCloseTo(WET_LOOK.roughness, 6);
    expect(wetLook(1).albedo).toBeCloseTo(WET_LOOK.albedo, 6);
    expect(wetLook(0)).toEqual(DRY_LOOK);
    expect(wetLook(1).roughness).toBeLessThan(wetLook(0.5).roughness);
    expect(wetLook(0.5).roughness).toBeLessThan(wetLook(0).roughness);
  });
});
