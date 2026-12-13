/// <reference types="node" />
// @vitest-environment node
import { buildTransit, carry, downstream, gravityStep, supportTongue, waveSpeed } from '../src/game/systems/transit';
import { arrival, INTERIOR_CAPTURE_SCALE } from '../src/game/systems/zones';
import { animateMealSurfaces } from '../src/game/systems/lindaMealSurfaces';
import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Vector3 as V, BoxGeometry, Mesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CollisionWorld } from '../src/game/systems/collision';
import { safeRejoin, routeAround, ProgressWatch } from '../src/game/systems/passage';
import { cardiacCycle } from '../src/game/systems/cardiacClock';
import { attachCardiac } from '../src/game/systems/cardiacMotion';
import { mealRoutes, mealPosition, sampleMeal } from '../src/game/systems/lindaMeal';
import { buildSmoothZoneTrack, findZonePath } from '../src/game/systems/autopilot';
import type { ClassmateConfig } from '../src/data/types';
import config from '../public/content/linda/classmate.json';
import vixen from '../public/content/vixen/classmate.json';

const bounds: import('../src/game/systems/flight').FlightBounds = { min: [-10, -10, -10], max: [10, 10, 10] };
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
        for (const b of c.zones) {
          const path = findZonePath(c, sc.id, a.id, b.id);
          if (b.id === 'mammary' && a.id !== b.id && sc.id !== 'clinic') {
            expect(path, 'the mammary duct is clinic-only').toBeNull();
          } else expect(path, sc.id + a.id + b.id).not.toBeNull();
        }
    }
  }
});

it.each(['pharynx', 'trachea'])(
  'opens, seals and reopens the %s airway with live collisions',
  async (zone) => {
    const { w, scene } = await load(zone);
    const anim = animateMealSurfaces(scene, zone, () => w.refit());
    w.build([scene]);
    const inlet = zone === 'pharynx';
    const center = inlet
      ? new V(0, -1.7, 0.45).addScaledVector(new V(0, 1, -0.35).normalize(), 0.365)
      : new V(0, 2.27, 0);
    const axis = inlet ? new V(0, 1, -0.35).normalize() : new V(0, 1, 0);
    const front = new V(1, 0, 0).cross(axis);
    const clear = (x = 0, z = 0, r = 0.035) => {
      const p = center.clone().addScaledVector(front, z);
      p.x = x;
      const len = inlet ? 0.21 : 0.36;
      return w.passageClear(p.clone().addScaledVector(axis, len), p.clone().addScaledVector(axis, -len), r);
    };
    expect(clear()).toBe(true);
    anim.update(sampleMeal(9.56));
    for (let x = -0.28; x <= 0.28; x += 0.035)
      for (let z = -0.28; z <= 0.28; z += 0.035) {
        if (Math.hypot(x, z) < 0.286) expect(clear(x, z, 0.001), [x, z].join(',')).toBe(false);
      }
    anim.update(sampleMeal(11));
    expect(clear()).toBe(true);
    anim.dispose();
    w.dispose();
  },
);

it('accelerates downward at a frame-independent rate and limits interior fall speed', () => {
  const slow = new V(1, 0, 2),
    fast = slow.clone();
  for (let i = 0; i < 30; i++) gravityStep(slow, 1 / 30, 1);
  for (let i = 0; i < 120; i++) gravityStep(fast, 1 / 120, 1);
  expect(slow.y).toBeLessThan(-7);
  expect(slow.distanceTo(fast)).toBeLessThan(1e-6);
  expect(slow.x).toBe(1);
  const tiny = new V();
  gravityStep(tiny, 3, 0.02);
  expect(tiny.y).toBeGreaterThanOrEqual(-1.85);
  expect(waveSpeed('mouth', 'cafeteria', sampleMeal(3), tiny)).toBe(0);
  expect(waveSpeed('mouth', 'cafeteria', sampleMeal(8.9), tiny)).toBeGreaterThan(4);
});
it('runs downstream to the exit without selecting a side branch', async () => {
  const cfg = config as unknown as ClassmateConfig;
  let zone = 'mouth',
    time = 3,
    prev = '';
  const dt = 1 / 30;
  const spawn = (id: string) => cfg.zones.find((z) => z.id === id)!.spawn;
  while (zone !== 'exterior') {
    const next = downstream(zone)!;
    const { w } = await load(zone);
    const pos = new V(
      ...(prev ? arrival(cfg, 'cafeteria', prev, zone, spawn).position : spawn(zone).position),
    );
    const en = cfg.zones.find((z) => z.id === zone)!.entrances!.find((e) => e.to === next)!;
    const end = new V(...en.position);
    const track = buildTransit(zone, pos, end),
      vel = new V(),
      normal = new V(),
      delta = new V(),
      dir = new V(0, 0, -1);
    const start = time;
    while (time - start < 85 && pos.distanceTo(end) > en.radius * INTERIOR_CAPTURE_SCALE) {
      const pulse = waveSpeed(zone, 'cafeteria', sampleMeal(time), pos);
      if (pulse > 0.01) carry(track, w, pos, 0.032, bounds, dt, pulse, vel);
      else gravityStep(vel, dt, 0.016);
      normal.setScalar(0);
      w.moveHull(pos, delta.copy(vel).multiplyScalar(dt), dir, 0.032, normal);
      if (vel.dot(normal) < 0) vel.addScaledVector(normal, -vel.dot(normal));
      time += dt;
    }
    expect(track.nav?.recoveries, zone).toBe(0);
    expect(pos.distanceTo(end), zone).toBeLessThanOrEqual(en.radius * INTERIOR_CAPTURE_SCALE);
    w.dispose();
    prev = zone;
    zone = next;
  }
}, 20000);

it('keeps gastric transit and the food trajectory clear of folds', async () => {
  const { w } = await load('stomach');
  const pts = mealRoutes.stomach.getSpacedPoints(64);
  for (let i = 1; i < pts.length; i++)
    expect(w.passageClear(pts[i - 1]!, pts[i]!, 0.05), String(i)).toBe(true);
  w.dispose();
});

it('catches a tiny hull when the animated tongue has crossed its position',async()=>{
 const {w,scene}=await load('mouth');
 const anim=animateMealSurfaces(scene,'mouth',()=>w.refit());
 w.build([scene]);
 const pos=new V(0,-1.5,1.32),vel=new V(0,-1,0);
 for(const t of [3,5,8.9]){
 anim.update(sampleMeal(t));supportTongue(w,pos,.0094,vel);
 expect(pos.y).toBeGreaterThan(-.72);
 expect(vel.y).toBeGreaterThanOrEqual(0);
 }
 anim.dispose();w.dispose();
});
