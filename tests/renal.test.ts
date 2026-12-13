import { renalMotion } from '../src/game/systems/renalMotion';
// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Vector3 as V } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CollisionWorld } from '../src/game/systems/collision';
import { busRadius, busLength, busScaleForRadius } from '../src/game/systems/busScale';
import rails from '../src/game/systems/renalRails.json';
import config from '../public/content/linda/classmate.json';
import { findZonePath } from '../src/game/systems/autopilot';
import type { ClassmateConfig } from '../src/data/types';

it('changes scale only inside the renal route', () => {
  expect(busLength(0)).toBeCloseTo(0.0005, 8);
  expect(busLength(0, 'nephron')).toBeCloseTo(0.0000035, 9);
  expect(busScaleForRadius(busRadius(0.08, 'nephron'), 1, 'nephron')).toBeCloseTo(0.08, 6);
});
it('keeps pelvic entrances clinical, blocks direct teleport and directs filtration one way', () => {
  const c = config as ClassmateConfig;
  for (const scenario of c.scenarios) {
    const entrances = (scenario.entrances ?? []).filter((e) =>
      ['enter_vagina', 'enter_urethra'].includes(e.id),
    );
    expect(entrances.length).toBe(scenario.id === 'clinic' ? 2 : 0);
  }
  for (const id of ['renal_vessels', 'nephron', 'urinary', 'reproductive_tract'])
    expect(c.zones.find((z) => z.id === id)?.teleport).toBe('debug');
  expect(findZonePath(c, 'couch', 'bloodstream', 'urinary')?.map((x) => x.toZone)).toEqual([
    'renal_vessels',
    'nephron',
    'urinary',
  ]);
  expect(c.zones.find((z) => z.id === 'nephron')!.entrances?.some((e) => e.to === 'renal_vessels')).toBe(
    false,
  );
});
for (const id of ['renal_vessels', 'nephron', 'urinary', 'contralateral'] as const)
  it('sweeps the real lumen ' + id, async () => {
    const zone = config.zones.find((z) => z.id === (id === 'contralateral' ? 'urinary' : id))!;
    const bytes = Uint8Array.from(readFileSync('public/' + zone.model));
    const { scene } = await new GLTFLoader().parseAsync(bytes.buffer, '');
    const w = new CollisionWorld();
    const handle = zone.id === 'urinary' ? renalMotion(scene, () => w.refit()) : null;
    w.build([scene]);
    const pts = rails[id].map((p) => new V().fromArray(p));
    if (zone.id === 'urinary') pts.push(...rails.outlet.map((p) => new V().fromArray(p)));
    const radius =
      busRadius(id === 'nephron' ? 0.09 : id === 'renal_vessels' ? 0.12 : 0.27, zone.id) / zone.unitScale!;
    const hits: number[] = [];
    for (const time of handle ? [0, 3, 8, 13] : [0]) {
      handle?.update(time, time / 15, time > 8 ? 1 : 0);
      for (let i = id === 'nephron' ? 9 : 1; i < pts.length - (id === 'renal_vessels' ? 3 : 0); i++) {
        if (!w.passageClear(pts[i - 1]!, pts[i]!, radius)) hits.push(i);
      }
    }
    handle?.dispose();
    w.dispose();
    expect(hits).toEqual([]);
  });
