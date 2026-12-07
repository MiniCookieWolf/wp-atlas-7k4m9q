import { describe, expect, it } from 'vitest';
import { audioEngine, computeAudioParams, effectiveGains } from '../src/audio';

describe('procedural Web Audio engine', () => {
  it('paces heart and breath rates by scenario and scales gain by zone', () => {
    const sleepExt = computeAudioParams({ scenarioId: 'sleeping', zoneId: 'exterior' });
    const cafeHeart = computeAudioParams({ scenarioId: 'cafeteria', zoneId: 'heart', heartRateBpm: 76, breathsPerMinute: 15 });
    const lungsParams = computeAudioParams({ scenarioId: 'couch', zoneId: 'lungs' });

    expect(sleepExt.bpm).toBeLessThan(cafeHeart.bpm);
    expect(sleepExt.breathsPerMin).toBeLessThan(cafeHeart.breathsPerMin);
    expect(cafeHeart.heartGain).toBeGreaterThan(sleepExt.heartGain);
    expect(lungsParams.breathGain).toBeGreaterThan(sleepExt.breathGain);
  });

  it('respects master/music/sfx sliders and mutes ambience when paused', () => {
    const active = effectiveGains({ master: 0.5, music: 0.6, sfx: 0.8 }, false);
    expect(active.ambience).toBeCloseTo(0.3);
    expect(active.sfx).toBeCloseTo(0.4);

    const paused = effectiveGains({ master: 1, music: 1, sfx: 1 }, true);
    expect(paused.ambience).toBe(0);
    expect(paused.sfx).toBe(1);
  });

  it('safely no-ops without throwing when AudioContext is unavailable', () => {
    expect(() => audioEngine.unlock()).not.toThrow();
    expect(() => audioEngine.playScan(true)).not.toThrow();
    expect(() => audioEngine.playScan(false)).not.toThrow();
    expect(() => audioEngine.setWhoosh(0.75)).not.toThrow();
    expect(() =>
      audioEngine.step(0.016, computeAudioParams({ zoneId: 'heart' }), { master: 0.8, music: 0.6, sfx: 0.8 }, false),
    ).not.toThrow();
  });
});
