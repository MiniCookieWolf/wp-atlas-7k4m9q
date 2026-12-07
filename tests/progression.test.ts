import { beforeEach, describe, expect, it } from 'vitest';
import classmatesJson from '../public/content/classmates.json';
import lindaAnatomyJson from '../public/content/linda/anatomy.json';
import lindaConfigJson from '../public/content/linda/classmate.json';
import { APP_VERSION, CHANGELOG } from '../src/data/changelog';
import { BODY_SYSTEMS, type AnatomyDatabase, type BodySystem, type ClassmateConfig, type ClassmateList } from '../src/data/types';
import { planTeleport } from '../src/game/systems/teleport';
import { sanitizeSaved, useProgress, useSession, useSettings } from '../src/state';

describe('Discovery progression, debug override & milestone thresholds', () => {
  beforeEach(() => {
    useProgress.getState().reset();
    useSettings.getState().set({ debugUnlockAll: false });
  });

  it('tracks discoveredZones per classmate with exterior always discovered and resets cleanly', () => {
    const p = useProgress.getState();
    expect(p.isZoneDiscovered('linda', 'exterior')).toBe(true);
    expect(p.isZoneDiscovered('linda', 'esophagus')).toBe(false);

    p.markZoneDiscovered('linda', 'esophagus');
    p.markZoneDiscovered('linda', 'esophagus');
    expect(useProgress.getState().isZoneDiscovered('linda', 'esophagus')).toBe(true);
    expect(useProgress.getState().discoveredZones.linda).toEqual(['esophagus']);

    const sanitized = sanitizeSaved({
      introSeen: true,
      scanned: { linda: ['uvula', 'uvula', 42] },
      discoveredZones: { linda: ['mouth', 'stomach', 'mouth'] },
    });
    expect(sanitized.scanned?.linda).toEqual(['uvula']);
    expect(sanitized.discoveredZones?.linda).toEqual(['mouth', 'stomach']);

    useProgress.getState().reset();
    expect(useProgress.getState().isZoneDiscovered('linda', 'esophagus')).toBe(false);
    expect(useProgress.getState().discoveredZones).toEqual({});
  });

  it('enforces 10% clinical exam table unlock and 50% next classmate unlock', () => {
    const config = lindaConfigJson as unknown as ClassmateConfig;
    const anatomy = lindaAnatomyJson as unknown as AnatomyDatabase;
    const roster = classmatesJson as unknown as ClassmateList;

    const clinic = config.scenarios.find((s) => s.id === 'clinic');
    expect(clinic?.unlockAtPercent).toBe(10);

    const c2 = roster.classmates.find((c) => c.id === 'coming_soon_1');
    expect(c2?.unlockAfter).toEqual({ classmateId: 'linda', percent: 50 });

    const parts: Record<string, BodySystem> = {};
    for (const [id, e] of Object.entries(anatomy)) parts[id] = e.system;
    useProgress.getState().registerParts('linda', parts);
    const ids = Object.keys(parts);

    const n10 = Math.ceil(ids.length * 0.1);
    for (let i = 0; i < n10; i++) useProgress.getState().markScanned('linda', ids[i]!);
    expect(Math.round(useProgress.getState().completion('linda') * 100)).toBeGreaterThanOrEqual(10);

    const n50 = Math.ceil(ids.length * 0.5);
    for (let i = n10; i < n50; i++) useProgress.getState().markScanned('linda', ids[i]!);
    expect(Math.round(useProgress.getState().completion('linda') * 100)).toBeGreaterThanOrEqual(50);
  });

  it('allows any anatomy part in Body Map navigation when allowAnyAnatomy is true', () => {
    const config = lindaConfigJson as unknown as ClassmateConfig;
    const anatomy = lindaAnatomyJson as unknown as AnatomyDatabase;
    const built = new Set(config.zones.map((z) => z.id).concat('exterior'));

    for (const partId of ['uvula', 'gingiva', 'sinoatrial_node', 'hippocampus', 'left_kidney']) {
      const plan = planTeleport(partId, { config, anatomy, builtZones: built, allowAnyAnatomy: true });
      expect(plan.kind).toBe('zone');
    }
  });

  it('supports toggling the Omnibus headlamp and ships version + changelog entries', () => {
    expect(useSession.getState().headlampOn).toBe(true);
    useSession.getState().toggleHeadlamp();
    expect(useSession.getState().headlampOn).toBe(false);
    useSession.getState().toggleHeadlamp();
    expect(useSession.getState().headlampOn).toBe(true);

    expect(APP_VERSION.length).toBeGreaterThan(0);
    expect(CHANGELOG.length).toBeGreaterThan(0);
    expect(CHANGELOG[0]?.version).toBe(APP_VERSION);
  });

  it('covers all 11 body systems inside built interior zones and has Vixen slotted at 50%', () => {
    const config = lindaConfigJson as unknown as ClassmateConfig;
    const anatomy = lindaAnatomyJson as unknown as AnatomyDatabase;
    const roster = classmatesJson as unknown as ClassmateList;

    const interiorZoneIds = new Set(config.zones.filter((z) => z.id !== 'exterior' && Boolean(z.model)).map((z) => z.id));
    for (const sys of BODY_SYSTEMS) {
      const partsInBuilt = Object.values(anatomy).filter((e) => e.system === sys && interiorZoneIds.has(e.zone));
      expect(partsInBuilt.length, `system=${sys}`).toBeGreaterThan(0);
    }

    const vixen = roster.classmates.find((c) => c.id === 'coming_soon_1');
    expect(vixen?.displayName).toBe('Vixen');
    expect(vixen?.unlockAfter).toEqual({ classmateId: 'linda', percent: 50 });
  });
});
