import { describe, expect, it } from 'vitest';
import {
  audioEngine,
  buildStageMask,
  computeAudioParams,
  computeCharDelayMs,
  computeSyllablePlan,
  effectiveGains,
  resolveVoiceId,
  shouldTriggerSyllable,
} from '../src/audio';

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
    const active = effectiveGains({ master: 0.5, music: 0.6, sfx: 0.8, voice: 1 }, false);
    expect(active.ambience).toBeCloseTo(0.3);
    expect(active.sfx).toBeCloseTo(0.4);

    const paused = effectiveGains({ master: 1, music: 1, sfx: 1, voice: 1 }, true);
    expect(paused.ambience).toBe(0);
    expect(paused.sfx).toBe(1);
  });

  it('safely no-ops without throwing when AudioContext is unavailable', () => {
    expect(() => audioEngine.unlock()).not.toThrow();
    expect(() => audioEngine.playScan(true)).not.toThrow();
    expect(() => audioEngine.playScan(false)).not.toThrow();
    expect(() => audioEngine.setWhoosh(0.75)).not.toThrow();
    const syllable = computeSyllablePlan({
      text: 'Hello there?',
      index: 1,
      voiceId: 'linda',
      expression: 'curious',
      inStage: false,
    });
    expect(syllable).not.toBeNull();
    expect(() => audioEngine.playSpeechSyllable(syllable!)).not.toThrow();
    expect(() =>
      audioEngine.step(0.016, computeAudioParams({ zoneId: 'heart' }), { master: 0.8, music: 0.6, sfx: 0.8, voice: 1 }, false),
    ).not.toThrow();
  });
});

describe('Animalese speech timing & intonation planner', () => {
  it('resolves distinct character voices and pauses longer at punctuation and stage directions', () => {
    expect(resolveVoiceId('omni', 'OMNI')).toBe('omni');
    expect(resolveVoiceId('classmate', 'Linda')).toBe('linda');
    expect(resolveVoiceId('classmate', 'Vixen')).toBe('vixen');

    const line = '*blinks* Weird, right? Yes.';
    const mask = buildStageMask(line);
    expect(mask[0]).toBe(true);
    expect(mask[7]).toBe(true); // closing '*'
    expect(mask[9]).toBe(false); // 'W' in Weird

    expect(computeCharDelayMs(line, 7, 'linda', true)).toBe(190); // stage pause before spoken text
    expect(computeCharDelayMs(line, 14, 'linda', false)).toBe(165); // ',' pause
    expect(computeCharDelayMs(line, 21, 'linda', false)).toBe(290); // '?' pause
    expect(computeCharDelayMs('Wait... huh?', 4, 'linda', false)).toBe(145); // ellipsis beat
  });

  it('produces silent stage directions, rising question pitch, and distinct speaker registers', () => {
    const silent = computeSyllablePlan({
      text: '*blinks twice* What was that?',
      index: 3,
      voiceId: 'linda',
      expression: 'curious',
      inStage: true,
    });
    expect(silent).toBeNull();

    const sleepy = computeSyllablePlan({
      text: 'Sleeping quietly.',
      index: 2,
      voiceId: 'linda',
      expression: 'sleepy',
      inStage: false,
    });
    expect(sleepy).toBeNull();

    const qText = 'Why did my nose flutter?';
    const qEarly = computeSyllablePlan({ text: qText, index: 0, voiceId: 'linda', expression: 'curious', inStage: false });
    const qLate = computeSyllablePlan({
      text: qText,
      index: qText.length - 2,
      voiceId: 'linda',
      expression: 'curious',
      inStage: false,
    });
    expect(qEarly).not.toBeNull();
    expect(qLate).not.toBeNull();
    expect(qLate!.freqEnd).toBeGreaterThan(qEarly!.freqStart);

    const omniSample = computeSyllablePlan({ text: 'Sample test.', index: 1, voiceId: 'omni', expression: 'deadpan', inStage: false });
    const vixenSample = computeSyllablePlan({ text: 'Sample test.', index: 1, voiceId: 'vixen', expression: 'warm', inStage: false });
    const lindaSample = computeSyllablePlan({ text: 'Sample test.', index: 1, voiceId: 'linda', expression: 'warm', inStage: false });
    expect(lindaSample!.freqStart).toBeGreaterThan(vixenSample!.freqStart);
    expect(vixenSample!.freqStart).toBeGreaterThan(omniSample!.freqStart);

    expect(shouldTriggerSyllable(' ', 2, 100)).toBe(false);
    expect(shouldTriggerSyllable('a', 1, 40)).toBe(true);
    expect(shouldTriggerSyllable('t', 2, 40)).toBe(false);
    expect(shouldTriggerSyllable('t', 2, 60)).toBe(true);
  });
});
