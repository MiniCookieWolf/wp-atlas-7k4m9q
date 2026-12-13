import { describe, expect, it } from 'vitest';
import { shouldMuffle, MUFFLE_HZ } from '../src/audio/voice';
import { voiceKey, normaliseVoiceText } from '../src/audio/voiceKey';
// @ts-expect-error plain ESM build tool without types
import { voiceKey as toolKey } from '../tools/voice/voice-key.mjs';

describe('voice acting', () => {
  it('runtime clip keys match the offline line extractor', () => {
    for (const [v, t] of [
      ['omni', 'Entering the oral cavity.'],
      ['linda', "*wrinkles her nose* Huh...  sudden itch\n up high."],
      ['vixen', 'Easy—the Rumbler bites back.'],
    ] as const) {
      expect(voiceKey(v, t)).toBe(toolKey(v, t));
    }
    expect(voiceKey('omni', ' a  b ')).toBe(voiceKey('omni', 'a b'));
    expect(voiceKey('omni', 'a')).not.toBe(voiceKey('linda', 'a'));
    expect(normaliseVoiceText('  x \n y ')).toBe('x y');
  });

  it('muffles only classmate voices heard from inside an interior zone', () => {
    expect(shouldMuffle('linda', 'stomach')).toBe(true);
    expect(shouldMuffle('vixen', 'mouth')).toBe(true);
    expect(shouldMuffle('linda', 'exterior')).toBe(false);
    expect(shouldMuffle('omni', 'stomach')).toBe(false);
    expect(MUFFLE_HZ).toBeGreaterThan(2000); // "just a little": speech stays intelligible
  });
});
