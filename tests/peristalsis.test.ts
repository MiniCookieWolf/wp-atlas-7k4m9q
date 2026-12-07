import { describe, expect, it } from 'vitest';
import { getPeristalsisParams } from '../src/game/systems/peristalsis';

describe('Digestive peristalsis wave parameters', () => {
  it('activates only on tubular digestive tracts and scales cleanly per scenario', () => {
    for (const z of ['esophagus', 'stomach', 'small_intestine', 'large_intestine']) {
      const cafe = getPeristalsisParams(z, 'cafeteria');
      const couch = getPeristalsisParams(z, 'couch');
      const sleep = getPeristalsisParams(z, 'sleeping');
      expect(cafe.active).toBe(true);
      expect(couch.active).toBe(true);
      expect(sleep.active).toBe(true);
      expect(cafe.frequency).toBeGreaterThan(couch.frequency);
      expect(cafe.amplitude).toBeGreaterThan(sleep.amplitude);
    }

    expect(getPeristalsisParams('heart', 'cafeteria').active).toBe(false);
    expect(getPeristalsisParams('brain', 'clinic').active).toBe(false);
    expect(getPeristalsisParams('exterior', 'couch').active).toBe(false);
  });
});
