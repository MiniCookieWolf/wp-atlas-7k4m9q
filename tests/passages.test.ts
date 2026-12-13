/// <reference types="node" />
// @vitest-environment node
import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Vector3 as V, BoxGeometry, Mesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CollisionWorld } from '../src/game/systems/collision';
import { safeRejoin, routeAround, ProgressWatch } from '../src/game/systems/passage';
import { cardiacCycle } from '../src/game/systems/cardiacClock';
import { attachCardiac } from '../src/game/systems/cardiacMotion';
import { mealPosition, sampleMeal } from '../src/game/systems/lindaMeal';
import { buildSmoothZoneTrack, findZonePath } from '../src/game/systems/autopilot';
import type { ClassmateConfig } from '../src/data/types';
import config from '../public/content/linda/classmate.json';
import vixen from '../public/content/vixen/classmate.json';

const bounds = { min: [-10, -10, -10], max: [10, 10, 10] } as const;
async function load(id: string) {
  const b = readFileSync('public/models/linda/zones/' + id + '.glb');
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(b).buffer, '');
  const w = new CollisionWorld();
  w.build([scene]);
  return { w, scene };
}
it('checks the airway graph and samples real shipped clearance', async () => {
  for (const id of ['lungs', 'trachea', 'pharynx', 'mouth']) {
    const { w } = await load(id);
    const zone = config.zones.find((z) => z.id === id)!;
    const enter = zone.entrances.find(
      (e) =>
        e.to === ({ mouth: 'pharynx', pharynx: 'trachea', trachea: 'lungs' } as Record<string, string>)[id],
    );
    const exit = zone.entrances.find(
      (e) =>
        e.to === ({ lungs: 'trachea', trachea: 'pharynx', pharynx: 'mouth' } as Record<string, string>)[id],
    );
    const start = new V().fromArray(enter?.position ?? zone.spawn.position),
      end = new V().fromArray(exit?.position ?? zone.spawn.position);
    const pts = buildSmoothZoneTrack(id, start, end);
    const clipped = pts.filter((p, i) => !w.passageClear(pts[i - 1] ?? start, p, 0.045));
    expect.soft(clipped.length, id).toBe(0);
    w.dispose();
  }
}, 20000);
it('leaves a continuous path through both cervical openings into the uterus', async () => {
  const { w } = await load('reproductive_tract');
  const points = [
    new V(0, -3.3, -0.4),
    new V(0, -2.8, -0.4),
    new V(0, -1.4, -0.15),
    new V(),
    new V(0, 0.6, 0.15),
  ];
  for (let i = 1; i < points.length; i++) {
    expect(w.passageClear(points[i - 1]!, points[i]!, 0.1)).toBe(true);
  }
  w.dispose();
});
it('leaves the papilla open through the intestinal wall to the duct', async () => {
  const { w } = await load('small_intestine');
  const lip = new V(0.841, -0.139, -0.312);
  const duct = new V(0.077, -0.047, -0.779);
  const lumen = lip.clone().lerp(duct, -0.35);
  expect(w.passageClear(lumen, duct, 0.035)).toBe(true);
  w.dispose();
});
it('stages recovery and never phases into an obstruction', () => {
  const w = new CollisionWorld();
  w.build([new Mesh(new BoxGeometry(0.1, 1, 1))]);
  const start = new V(-1, 0, 0),
    end = new V(1, 0, 0);
  const box = {
    min: [...bounds.min] as [number, number, number],
    max: [...bounds.max] as [number, number, number],
  };
  expect(safeRejoin(w, start, [new V(), new V(14, 0, 0), end], 0, 0.08, box)).toBe(2);
  const search = routeAround(w, start, end, 0.08, box);
  let step = search.next();
  while (!step.done) step = search.next();
  const path = step.value!;
  expect(path.length).toBeGreaterThan(1);
  expect(path.every((p, i) => w.passageClear(path[i - 1] ?? start, p, 0.08))).toBe(true);
  const watch = new ProgressWatch();
  expect([0, 1.5, 1.5, 2].map((dt) => watch.observe(3, dt, 0.05))).toEqual([0, 1, 2, 3]);
  w.dispose();
});
it('keeps all chamber surfaces finite and valves mutually exclusive', async () => {
  const { scene, w } = await load('heart');
  for (const bpm of [54, 64, 68, 76]) {
    const heart = attachCardiac(scene, bpm, () => w.refit());
    w.build([scene]);
    for (const phase of [0, 0.05, 0.21, 0.43, 0.63, 0.94]) {
      const state = cardiacCycle(phase);
      expect(state.av * state.outflow).toBe(0);
      heart.update((phase * 60) / bpm);
      const valve = scene.getObjectByName('tricuspid_valve') as Mesh;
      expect(valve.geometry.attributes.position!.array.every(Number.isFinite)).toBe(true);
      expect(w.clearance(new V(-1.32, -0.05, 0), 0.24) > 0.125).toBe(state.av > 0.95);
    }
    heart.dispose();
  }
  w.dispose();
});
it('protects the airway during transfer', () => {
  for (let t = 0; t < 34; t += 0.04) {
    const f = sampleMeal(t),
      p = new V();
    expect(mealPosition('trachea', f, p)).toBe(false);
    if (mealPosition('pharynx', f, p) && p.y < 0) expect(p.z).toBeLessThan(0);
  }
});
it('connects all available zones without a direct ear shortcut', () => {
  for (const c of [config, vixen] as unknown as ClassmateConfig[]) {
    for (const sc of c.scenarios) {
      expect(sc.entrances?.some((e) => e.to === 'pharynx')).toBe(false);
      for (const a of c.zones)
        for (const b of c.zones)
          expect(findZonePath(c, sc.id, a.id, b.id), sc.id + a.id + b.id).not.toBeNull();
    }
  }
});
