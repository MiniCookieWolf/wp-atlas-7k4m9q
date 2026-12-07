import { describe, expect, it } from 'vitest';
import type { AnatomyEntry, DialogueFile } from '../src/data/types';
import { eventLines, LinePicker, scanLines } from '../src/game/systems/dialogue';

/** Deterministic RNG cycling through the given values. */
const seq = (...v: number[]) => {
  let i = 0;
  return () => v[i++ % v.length]!;
};

const lips: AnatomyEntry = {
  name: 'Lips',
  system: 'digestive',
  zone: 'exterior',
  function: 'f',
  omniLines: ['o1', 'o2', 'o3'],
  lindaLines: ['l1'],
  scenarioLines: { cafeteria: ['cafe1'] },
};
const dialogue: DialogueFile = {
  omni: { 'scan:first': ['first'], 'enterZone:mouth': ['m1', 'm2'] },
  classmate: { 'scan:first': ['nice find'], 'scenario:sleeping': ['*snores softly*', 'Hi there!'] },
};

describe('dialogue engine', () => {
  it('never repeats the same line twice in a row', () => {
    const p = new LinePicker(seq(0, 0, 0, 0, 0.99, 0.5, 0));
    let prev = '';
    for (let i = 0; i < 20; i++) {
      const line = p.pick('k', ['a', 'b', 'c'])!;
      expect(line).not.toBe(prev);
      prev = line;
    }
  });

  it('uses scenario overrides for OMNI, else the part lines', () => {
    const p = new LinePicker(seq(0.9));
    expect(scanLines(p, 'lips', lips, { scenarioId: 'cafeteria', firstScan: true }).omniLine).toBe('cafe1');
    expect(['o1', 'o2', 'o3']).toContain(scanLines(p, 'lips', lips, { scenarioId: 'couch', firstScan: true }).omniLine);
  });

  it('Linda reacts sometimes, falls back to her first-scan cheer, and only uses stage directions while asleep', () => {
    expect(scanLines(new LinePicker(seq(0)), 'lips', lips, { scenarioId: 'couch', firstScan: true }).lindaLine).toBe('l1');
    expect(scanLines(new LinePicker(seq(0.99)), 'lips', lips, { scenarioId: 'couch', firstScan: true }).lindaLine).toBeUndefined();
    const noLinda = { ...lips, lindaLines: undefined };
    const r = scanLines(new LinePicker(seq(0)), 'lips', noLinda, { scenarioId: 'couch', firstScan: true, dialogue });
    expect(r.lindaLine).toBe('nice find');
    expect(scanLines(new LinePicker(seq(0)), 'lips', lips, { scenarioId: 'sleeping', firstScan: true }).lindaLine).toBeUndefined();
    const asleep = eventLines(new LinePicker(seq(0.9)), dialogue, 'scenario:sleeping', { scenarioId: 'sleeping' });
    expect(asleep.classmateLine).toBe('*snores softly*');
  });

  it('event lines come from dialogue.json keys', () => {
    const r = eventLines(new LinePicker(seq(0)), dialogue, 'enterZone:mouth', { scenarioId: 'couch' });
    expect(r.omniLine).toBe('m1');
    expect(r.classmateLine).toBeUndefined();
  });
});
