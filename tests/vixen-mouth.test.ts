/// <reference types="node" />
// @vitest-environment node
import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { Mesh, Vector3 as V, Raycaster } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { animateMealSurfaces } from '../src/game/systems/lindaMealSurfaces';
import { sampleMeal } from '../src/game/systems/lindaMeal';
import { CollisionWorld } from '../src/game/systems/collision';
import { createUvulaState, stepUvulaPhysics } from '../src/game/systems/uvulaPhysics';
import { shouldTintZoneForClassmate } from '../src/game/systems/tissuePalette';
import linda from '../public/content/linda/anatomy.json';
import vixen from '../public/content/vixen/anatomy.json';
import config from '../public/content/vixen/classmate.json';

it('covers the full Linda oral scan list in Vixen’s own map and keeps the center route open', async () => {
  const zone = config.zones.find((z) => z.id === 'mouth')!;
  expect(zone.model).toBe('models/vixen/zones/mouth.glb');
  const portal = zone.entrances.find((e) => e.to === 'pharynx')!;
  expect(-1.68 - portal.position[2]!).toBeGreaterThan(portal.radius * 1.45 + 0.25);
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.parseAsync(
    Uint8Array.from(readFileSync('public/' + zone.model)).buffer,
    '',
  );
  const ids = Object.entries(vixen)
    .filter(([, v]) => v.zone === 'mouth')
    .map(([id]) => id);
  for (const [id, e] of Object.entries(linda)) if (e.zone === 'mouth') expect(ids).toContain(id);
  for (const id of ids) if (id !== 'uvula') expect(scene.getObjectByName(id), id).toBeInstanceOf(Mesh);
  expect(scene.getObjectByName('uvula')).toBeUndefined(); // dynamic component only
  const underTongue = new Raycaster(new V(0.19, -0.534, 0.94), new V(-1, 0, 0));
  expect(underTongue.intersectObject(scene)[0]?.object.name).toBe('lingual_frenulum');
  const world = new CollisionWorld();
  const handle = animateMealSurfaces(scene, 'mouth', () => world.refit());
  world.build([scene]);
  for (const swallow of [0, 1]) {
    handle.update({
      ...sampleMeal(swallow + 1),
      swallow,
      jaw: swallow,
      tongue: swallow,
      lateral: 0,
      transfer: 0.45,
    });
    const roof = scene.getObjectByName('oral_velum')!;
    const hit = new Raycaster(new V(0, 0, -1.68), new V(0, 1, 0)).intersectObject(roof)[0]!;
    expect(hit.point.y).toBeCloseTo(0.715 + 0.145 * swallow, 1);
    expect(world.passageClear(new V(0, 0.08, 2.5), new V(0, 0.05, -2.69), 0.04)).toBe(true);
  }
  world.dispose();
  handle.dispose();
});

it('responds to a fast crossing between frames and recovers toward breathing motion', () => {
  const state = createUvulaState(),
    rest = createUvulaState();
  const opts = {
    dt: 0.05,
    elapsedTime: 0,
    breathsPerMinute: 14,
    anchorWorld: new V(0, 0.715, -1.68),
    downAxisWorld: new V(0, -1, 0),
    forwardAxisWorld: new V(0, 0, 1),
    rightAxisWorld: new V(1, 0, 0),
    length: 0.53,
    tipRadius: 0.098,
  };
  stepUvulaPhysics(state, {
    ...opts,
    busPos: new V(0.24, 0.24, -1.68),
    busVel: new V(9.6, 0, 0),
    busRadius: 0.04,
  });
  expect(state.roll).toBeGreaterThan(0.05);
  for (let i = 1; i <= 90; i++) {
    opts.elapsedTime = i * opts.dt;
    stepUvulaPhysics(state, opts);
    stepUvulaPhysics(rest, opts);
  }
  expect(Math.abs(state.roll - rest.roll)).toBeLessThan(0.01);
});

it('upgrades Vixen internals to Codex fit/renal models with Vixen tissue tinting while keeping her custom mouth', () => {
  const byId = new Map(config.zones.map((z) => [z.id, z]));
  expect(byId.get('mouth')?.model).toBe('models/vixen/zones/mouth.glb');
  expect(shouldTintZoneForClassmate(byId.get('mouth')?.model, 'vixen')).toBe(false);

  for (const [id, model] of [
    ['trachea', 'models/linda/zones/trachea_fit.glb'],
    ['lungs', 'models/linda/zones/lungs_fit.glb'],
    ['brain', 'models/linda/zones/brain_fit.glb'],
    ['reproductive_tract', 'models/linda/zones/reproductive_tract_fit.glb'],
    ['musculoskeletal', 'models/linda/zones/musculoskeletal_fit.glb'],
    ['urinary', 'models/linda/zones/urinary_route.glb'],
    ['renal_vessels', 'models/linda/zones/renal_vessels.glb'],
    ['nephron', 'models/linda/zones/nephron.glb'],
  ] as const) {
    const zone = byId.get(id);
    expect(zone?.model, id).toBe(model);
    expect(shouldTintZoneForClassmate(zone?.model, 'vixen'), id).toBe(true);
  }
  expect(byId.get('urinary')?.unitScale).toBe(0.004);
  expect(byId.get('bloodstream')?.entrances.some((e) => e.to === 'renal_vessels')).toBe(true);
});
