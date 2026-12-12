import { expect, it } from 'vitest';
import { barTiming } from '../src/game/scenes/BeerGlass';

it('rests between drinks and takes several gulps only after lifting the glass', () => {
  expect(barTiming(0).lift).toBe(0);
  expect(barTiming(9).lift).toBe(0);
  let peaks = 0;
  let previous = 0;
  for (let step = 0; step < 1050; step++) {
    const { gulp, lift, drinking } = barTiming(step / 100);
    if (gulp > 0.1) expect(lift).toBeCloseTo(1, 2);
    if (gulp > 0.7 && previous <= 0.7) peaks++;
    expect(gulp).toBeLessThanOrEqual(drinking);
    previous = gulp;
  }
  expect(peaks).toBe(3);
  expect(barTiming(10.5)).toEqual(barTiming(0));
});
