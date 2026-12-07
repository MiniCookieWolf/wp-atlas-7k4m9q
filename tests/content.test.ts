import { describe, expect, it } from 'vitest';
import { exteriorEntrances, type ClassmateConfig } from '../src/data/types';
import { validateAnatomy, validateClassmateConfig, validateClassmateList } from '../src/data/validate';

const classmate = {
  id: 'linda',
  displayName: 'Linda',
  species: 'Red fox',
  personality: 'Cunning but kind',
  scenarios: [{ id: 'couch', title: 'Couch' }],
  zones: [
    { id: 'mouth', title: 'Mouth', spawn: { position: [0, 0, 0] }, entrances: [{ id: 'to_esophagus', to: 'esophagus', position: [0, 0, -1], radius: 0.2 }] },
    { id: 'esophagus', title: 'Esophagus', spawn: { position: [0, 0, 0] } },
  ],
  minimap: { image: 'content/linda/minimap.svg', regions: [{ id: 'head', label: 'Head', center: [0.5, 0.1] }] },
};

describe('content validation', () => {
  it('accepts a valid classmate list and config', () => {
    expect(validateClassmateList({ classmates: [{ id: 'linda', displayName: 'Linda', species: 'Red fox', locked: false }] })).toEqual([]);
    expect(validateClassmateConfig(classmate)).toEqual([]);
  });

  it('rejects entrances to unknown zones', () => {
    const bad = structuredClone(classmate);
    bad.zones[0]!.entrances![0]!.to = 'stomach';
    expect(validateClassmateConfig(bad).some((i) => i.message.includes('unknown zone'))).toBe(true);
  });

  it('validates per-scenario entrances and prefers them over the exterior zone', () => {
    const withScenario = {
      ...structuredClone(classmate),
      scenarios: [{ id: 'couch', title: 'Couch', entrances: [{ id: 'enter_mouth', to: 'mouth', position: [0, 1, 0], radius: 0.08 }] }],
      zones: [...structuredClone(classmate).zones, { id: 'exterior', title: 'Exterior', spawn: { position: [0, 0, 0] }, entrances: [{ id: 'enter_mouth', to: 'mouth', position: [0, 2, 0], radius: 0.08 }] }],
    };
    expect(validateClassmateConfig(withScenario)).toEqual([]);
    const cfg = withScenario as unknown as ClassmateConfig;
    expect(exteriorEntrances(cfg, 'couch')[0]!.position).toEqual([0, 1, 0]);
    expect(exteriorEntrances(cfg, 'sleeping')[0]!.position).toEqual([0, 2, 0]);
    const bad = structuredClone(withScenario);
    bad.scenarios[0]!.entrances[0]!.to = 'stomach';
    expect(validateClassmateConfig(bad).some((i) => i.where === 'classmate.json' && i.message.startsWith('scenarios[0].entrances[0]'))).toBe(true);
  });

  it('validates anatomy entries against zones, regions and systems', () => {
    const zoneIds = new Set(['exterior', 'mouth']);
    const regionIds = new Set(['head']);
    const good = {
      tongue: {
        name: 'Tongue',
        system: 'digestive',
        zone: 'mouth',
        function: 'Moves food and senses taste.',
        funFact: 'Foxes lap water with a curled tongue.',
        omniLines: ['a', 'b'],
        minimapRegion: 'head',
      },
    };
    expect(validateAnatomy(good, { zoneIds, regionIds })).toEqual([]);

    const bad = { Tongue: { name: 'x', system: 'magic', zone: 'nowhere', function: 'f', omniLines: [] } };
    const errors = validateAnatomy(bad, { zoneIds, regionIds }).filter((i) => i.level === 'error').map((i) => i.message);
    expect(errors.some((m) => m.includes('snake_case'))).toBe(true);
    expect(errors.some((m) => m.includes('system must be'))).toBe(true);
    expect(errors.some((m) => m.includes('zone "nowhere"'))).toBe(true);
    expect(errors.some((m) => m.includes('omniLines'))).toBe(true);
  });
});
