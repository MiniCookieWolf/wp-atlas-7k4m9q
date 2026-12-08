import { describe, expect, it } from 'vitest';
import lindaAnatomyJson from '../public/content/linda/anatomy.json';
import lindaConfigJson from '../public/content/linda/classmate.json';
import lindaDialogueJson from '../public/content/linda/dialogue.json';
import { BODY_SYSTEMS, type AnatomyEntry, type ClassmateConfig, type DialogueFile } from '../src/data/types';
import { UNAWARE_FORBIDDEN_RE, validateAnatomy, validateDialogue } from '../src/data/validate';
import { eventLines, isAwareScenario, LinePicker, scanLines } from '../src/game/systems/dialogue';

/** Deterministic RNG cycling through the given values. */
const seq = (...v: number[]) => {
  let i = 0;
  return () => v[i++ % v.length]!;
};

const lips: AnatomyEntry = {
  name: 'Lips',
  system: 'digestive',
  zone: 'mouth',
  function: 'f',
  omniLines: ['o1', 'o2', 'o3'],
  lindaLines: ['aware clinic line'],
  sensationLines: ['Huh, tiny tingle on my lip!'],
  scenarioLines: { cafeteria: ['cafe1'] },
};

const dialogue: DialogueFile = {
  omni: { 'scan:first': ['first'], 'enterZone:mouth': ['m1', 'm2'] },
  classmate: {
    'scan:first': ['nice find'],
    'enterZone:mouth': ['aware mouth greeting'],
    'scenario:sleeping': ['*snores softly*', 'Hi there!'],
  },
  classmateUnaware: {
    'enterZone:mouth': ['Huh, mouth feels weirdly tingly.'],
    'enterZone:mouth@cafeteria': ['Wait, did a crumb tickle my palate?'],
    'scanZone:mouth': ['zone mouth sensation'],
    'scanZone:mouth@cafeteria': ['cafe mouth sensation'],
    'scanSystem:digestive': ['digestive sensation'],
    'scan:first': ['unaware first sensation'],
    'scenario:sleeping': ['*breathes slowly, fast asleep*'],
  },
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

  it('uses aware classmate dialogue in clinic mode only', () => {
    expect(isAwareScenario('clinic')).toBe(true);
    expect(isAwareScenario('cafeteria')).toBe(false);
    expect(isAwareScenario('couch')).toBe(false);

    expect(scanLines(new LinePicker(seq(0)), 'lips', lips, { scenarioId: 'clinic', firstScan: true }).lindaLine).toBe(
      'aware clinic line',
    );
    expect(scanLines(new LinePicker(seq(0.99)), 'lips', lips, { scenarioId: 'clinic', firstScan: true }).lindaLine).toBeUndefined();

    const noLinda = { ...lips, lindaLines: undefined };
    const fallback = scanLines(new LinePicker(seq(0)), 'lips', noLinda, { scenarioId: 'clinic', firstScan: true, dialogue });
    expect(fallback.lindaLine).toBe('nice find');

    const ev = eventLines(new LinePicker(seq(0)), dialogue, 'enterZone:mouth', { scenarioId: 'clinic' });
    expect(ev.omniLine).toBe('m1');
    expect(ev.classmateLine).toBe('aware mouth greeting');
  });

  it('uses unaware physical sensation reactions outside clinic and never leaks aware lines', () => {
    // Part-level sensationLines takes priority
    const hit = scanLines(new LinePicker(seq(0)), 'lips', lips, { scenarioId: 'couch', firstScan: true, dialogue });
    expect(hit.lindaLine).toBe('Huh, tiny tingle on my lip!');

    // Priority fallback without sensationLines: scanZone@scenario -> scanZone -> scanSystem -> scan:first
    const noSensation: AnatomyEntry = { ...lips, sensationLines: undefined };
    expect(
      scanLines(new LinePicker(seq(0)), 'lips', noSensation, { scenarioId: 'cafeteria', firstScan: true, dialogue }).lindaLine,
    ).toBe('cafe mouth sensation');
    expect(
      scanLines(new LinePicker(seq(0)), 'lips', noSensation, { scenarioId: 'couch', firstScan: true, dialogue }).lindaLine,
    ).toBe('zone mouth sensation');

    const otherZone: AnatomyEntry = { ...noSensation, zone: 'esophagus' };
    expect(
      scanLines(new LinePicker(seq(0)), 'esophagus_mid', otherZone, { scenarioId: 'couch', firstScan: true, dialogue }).lindaLine,
    ).toBe('digestive sensation');

    const otherSys: AnatomyEntry = { ...otherZone, system: 'nervous' };
    expect(
      scanLines(new LinePicker(seq(0)), 'nerve_x', otherSys, { scenarioId: 'couch', firstScan: true, dialogue }).lindaLine,
    ).toBe('unaware first sensation');
    expect(
      scanLines(new LinePicker(seq(0)), 'nerve_x', otherSys, { scenarioId: 'couch', firstScan: false, dialogue }).lindaLine,
    ).toBeUndefined();

    // Even when classmateUnaware is empty, never falls back to aware lindaLines or dialogue.classmate
    expect(scanLines(new LinePicker(seq(0)), 'lips', noSensation, { scenarioId: 'cafeteria', firstScan: true }).lindaLine).toBeUndefined();
    expect(
      eventLines(new LinePicker(seq(0)), { omni: dialogue.omni, classmate: dialogue.classmate }, 'enterZone:mouth', {
        scenarioId: 'couch',
      }).classmateLine,
    ).toBeUndefined();

    // Event lines prefer @scenario override when present
    expect(eventLines(new LinePicker(seq(0)), dialogue, 'enterZone:mouth', { scenarioId: 'cafeteria' }).classmateLine).toBe(
      'Wait, did a crumb tickle my palate?',
    );
    expect(eventLines(new LinePicker(seq(0)), dialogue, 'enterZone:mouth', { scenarioId: 'couch' }).classmateLine).toBe(
      'Huh, mouth feels weirdly tingly.',
    );
  });

  it('restricts sleeping and nap_bench to stage directions on events and silence on normal scans', () => {
    expect(scanLines(new LinePicker(seq(0)), 'lips', lips, { scenarioId: 'sleeping', firstScan: true, dialogue }).lindaLine).toBeUndefined();
    expect(scanLines(new LinePicker(seq(0)), 'lips', lips, { scenarioId: 'nap_bench', firstScan: true, dialogue }).lindaLine).toBeUndefined();

    const asleep = eventLines(new LinePicker(seq(0.9)), dialogue, 'scenario:sleeping', { scenarioId: 'sleeping' });
    expect(asleep.classmateLine).toBe('*breathes slowly, fast asleep*');

    // Stage directions only even if only dialogue.classmate holds sleeping cue
    const legacyOnly: DialogueFile = { classmate: dialogue.classmate };
    const legacyAsleep = eventLines(new LinePicker(seq(0.9)), legacyOnly, 'scenario:sleeping', { scenarioId: 'sleeping' });
    expect(legacyAsleep.classmateLine).toBe('*snores softly*');
  });

  it('audits live Linda dialogue.json and anatomy.json for unaware completeness and zero leaks', () => {
    const cfg = lindaConfigJson as unknown as ClassmateConfig;
    const dlg = lindaDialogueJson as unknown as DialogueFile;
    const ana = lindaAnatomyJson as unknown as Record<string, AnatomyEntry>;

    expect(validateDialogue(dlg).filter((i) => i.level === 'error')).toEqual([]);
    const zoneIds = new Set(['exterior', ...cfg.zones.map((z) => z.id)]);
    const regionIds = new Set(cfg.minimap.regions.map((r) => r.id));
    expect(validateAnatomy(ana, { zoneIds, regionIds }).filter((i) => i.level === 'error')).toEqual([]);

    for (const z of zoneIds) {
      expect(dlg.omni?.[`enterZone:${z}`]?.length, `omni enterZone:${z}`).toBeGreaterThan(0);
      expect(dlg.classmate?.[`enterZone:${z}`]?.length, `classmate enterZone:${z}`).toBeGreaterThan(0);
      expect(dlg.classmateUnaware?.[`enterZone:${z}`]?.length, `classmateUnaware enterZone:${z}`).toBeGreaterThan(0);
      if (z !== 'exterior') {
        expect(dlg.classmateUnaware?.[`scanZone:${z}`]?.length, `classmateUnaware scanZone:${z}`).toBeGreaterThan(0);
      }
    }
    for (const sys of BODY_SYSTEMS) {
      expect(dlg.classmateUnaware?.[`scanSystem:${sys}`]?.length, `classmateUnaware scanSystem:${sys}`).toBeGreaterThan(0);
    }

    for (const [k, lines] of Object.entries(dlg.classmateUnaware ?? {})) {
      const isSleepKey = k === 'scenario:sleeping' || k.endsWith('@sleeping') || k.endsWith('@nap_bench');
      for (const line of lines) {
        expect(line).not.toMatch(UNAWARE_FORBIDDEN_RE);
        if (!isSleepKey) {
          expect(/^\*.*\*$/.test(line.trim()), `awake key ${k} must not look like sleeping stage direction: ${line}`).toBe(false);
        }
      }
    }
  });
});
