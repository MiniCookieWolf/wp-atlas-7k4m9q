// @vitest-environment node
import { expect, it } from 'vitest';
import linda from '../public/content/linda/classmate.json';
import vixen from '../public/content/vixen/classmate.json';
import audit from '../docs/qa/linda-audit.json';
import { defaultSettings } from '../src/state/settings';
import { entrancesOf, arrival } from '../src/game/systems/zones';
import type { ClassmateConfig } from '../src/data/types';

it('starts with both teaching layers hidden', () => {
  expect(defaultSettings.clinicMammary).toBe(false);
  expect(defaultSettings.clinicPelvis).toBe(false);
});
for (const config of [linda, vixen] as ClassmateConfig[]) {
  it(config.id + ' has three distinct clinic entries with return paths', () => {
    for (const scenario of config.scenarios) {
      const doors = entrancesOf(config, scenario.id, 'exterior').filter((e) =>
        ['mammary', 'urinary', 'reproductive_tract'].includes(e.to),
      );
      if (scenario.id !== 'clinic') {
        expect(doors).toHaveLength(0);
        continue;
      }
      expect(doors.map((e) => e.to).sort()).toEqual(['mammary', 'reproductive_tract', 'urinary']);
      for (const e of doors) {
        expect(e.bone).toBe(e.to === 'mammary' ? 'chest' : 'hips');
        expect(entrancesOf(config, scenario.id, e.to).some((x) => x.to === 'exterior')).toBe(true);
        const a = arrival(config, scenario.id, e.to, 'exterior', () => ({ position: [0, 0, 0] }));
        expect(a.entranceId).toBe(e.id);
        for (const other of doors.filter((d) => d !== e))
          expect(Math.hypot(...other.position.map((x, i) => x - e.position[i]!))).toBeGreaterThan(
            e.radius + other.radius,
          );
      }
    }
  });
}
it('audits every Linda interior, including the clinical maps', () => {
  expect(Object.keys(audit).sort()).toEqual(
    linda.zones
      .map((z) => z.id)
      .filter((z) => z !== 'exterior')
      .sort(),
  );
  for (const [id, result] of Object.entries(audit)) {
    expect(result.missing, id).toEqual([]);
    expect(result.outside, id).toEqual([]);
    expect(
      result.portals.filter((p) => !p.phase && !p.fits),
      id,
    ).toEqual([]);
    if (['renal_vessels', 'nephron', 'urinary', 'mammary'].includes(id))
      expect(result.sampledOverlapMM, id).toEqual([]);
  }
});
