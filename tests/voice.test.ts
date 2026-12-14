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

describe('voice settings and idle chatter', () => {
  it('has its own volume slider that defaults to full and survives old saves', async () => {
    const { defaultSettings, useSettings } = await import('../src/state/settings');
    expect(defaultSettings.volume.voice).toBe(1);
    const persist = useSettings.persist.getOptions();
    const migrated = persist.migrate!({ volume: { master: 0.5, music: 0.2, sfx: 0.3 } }, 1) as typeof defaultSettings;
    expect(migrated.volume).toEqual({ master: 0.5, music: 0.2, sfx: 0.3, voice: 1 });
  });

  it('Vixen rambles across awake scenarios (bar, alley, clinic) and stays silent when sleeping', async () => {
    const { eventLines, LinePicker } = await import('../src/game/systems/dialogue');
    const dialogue = (await import('../public/content/vixen/dialogue.json')).default;
    const picker = new LinePicker(() => 0.3);
    expect(eventLines(picker, dialogue, 'ramble', { scenarioId: 'bar' }).classmateLine).toBeTruthy();
    expect(eventLines(picker, dialogue, 'ramble', { scenarioId: 'clinic' }).classmateLine).toBeTruthy();
    expect(eventLines(picker, dialogue, 'ramble', { scenarioId: 'alley' }).classmateLine).toBeTruthy();
    expect(eventLines(picker, dialogue, 'ramble', { scenarioId: 'nap_bench' }).classmateLine).toBeUndefined();
  });
});
