import { marisRoutineStore } from '../src/game/systems/marisRoutine';
import { entrancesOf } from '../src/game/systems/zones';
// @vitest-environment node
import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { AnimationMixer, Raycaster, SkinnedMesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { buildBoneLookup } from '../src/game/systems/zones';
import { findZonePath } from '../src/game/systems/autopilot';
import type { ClassmateConfig } from '../src/data/types';
import maris from '../public/content/maris/classmate.json';

const globals = globalThis as unknown as { self: unknown; createImageBitmap: unknown };
globals.self ??= globalThis;
globals.createImageBitmap ??= async () => ({ width: 1, height: 1, close() {} });
const cfg = maris as ClassmateConfig;
for (const s of cfg.scenarios) {
  it(
    s.id + ' loads a skinned whale with animated jaw, blowhole, uvula and flukes',
    async () => {
      const { scene, animations } = await new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .parseAsync(Uint8Array.from(readFileSync('public/' + s.poseModel)).buffer, '');
      const bones = buildBoneLookup(scene);
      for (const id of [
        'head',
        'chest',
        'hips',
        'jaw',
        'uvula01',
        'uvula02',
        'tail01',
        'tail08',
        'flukel',
        'fluker',
        'upperarml',
        'footr',
      ])
        expect(bones.get(id), id).toBeDefined();
      expect(bones.get('uvula02')?.parent).toBe(bones.get('uvula01'));
      const body = scene.getObjectByName('_maris_body') as SkinnedMesh;
      expect(body.isSkinnedMesh).toBe(true);
      expect(Object.keys(body.morphTargetDictionary!)).toEqual([
        'jaw_open',
        'breathe',
        'blink',
        'blowhole_open',
      ]);
      // Feet and abdomen can project as far forward as the lip plane.
      // A mouth morph must never capture them.
      const base = body.geometry.getAttribute('position');
      const jaw = body.geometry.morphAttributes.position![0]!;
      for (let i = 0; i < base.count; i++)
        if (base.getY(i) < 38 && (jaw.getY(i) || jaw.getZ(i))) throw Error('Jaw weighting outside the head');
      const lower = scene.getObjectByName('_maris_lower_teeth') as SkinnedMesh;
      const top = scene.getObjectByName('_maris_upper_teeth') as SkinnedMesh;
      for (const o of [lower, top]) expect(o.geometry.attributes.position!.count).toBe(38 * 11 * 6);
      expect((scene.getObjectByName('_maris_uvula') as SkinnedMesh).isSkinnedMesh).toBe(true);
      const tip = (m: SkinnedMesh) =>
        m.getVertexPosition(m.geometry.attributes.position!.count - 1, new Vector3());
      const mix = new AnimationMixer(scene);
      const pose = (id: string, t: number) => {
        mix.stopAllAction();
        const clip = animations.find((a) => a.name === 'pose_' + id)!;
        mix.clipAction(clip).play();
        mix.setTime(t);
        scene.updateMatrixWorld(true);
      };
      pose('beach_sleep', 2);
      const closed = tip(lower);
      expect(body.morphTargetInfluences![2]).toBe(1);
      pose('clinic', 1);
      expect(tip(lower).y).toBeLessThan(closed.y - 0.65);
      expect(tip(top).y - tip(lower).y).toBeGreaterThan(0.6);
      expect(body.morphTargetInfluences![3]).toBeGreaterThan(0.7);
      if (s.id === 'clinic') {
        const cheeks = scene.getObjectByName('_maris_cheeks') as SkinnedMesh;
        const tongue = scene.getObjectByName('_maris_tongue') as SkinnedMesh;
        const head = bones.get('head')!;
        const door = s.entrances!.find((e) => e.id === 'enter_mouth')!;
        for (const time of [0, 2.5, 5]) {
          pose('clinic', time);
          for (const part of [cheeks, tongue]) {
            expect(part.morphTargetInfluences![0]).toBeCloseTo(body.morphTargetInfluences![0]!);
          }
          const start = head.localToWorld(new Vector3().fromArray(door.boneOffset!));
          const target = head.localToWorld(new Vector3(0, -3.7, 1.5));
          const ray = new Raycaster(start, target.sub(start).normalize(), 0, 5);
          const hit = ray.intersectObject(scene).at(0);
          expect(hit?.object.name).toBe('_maris_uvula');
        }
      }
      pose('beach_relax', 5);
      expect(body.morphTargetInfluences![1]).toBeGreaterThan(0.95);
      pose('ocean_hunt', 1);
      expect(body.morphTargetInfluences![3]).toBe(0);
      const q = bones.get('tail04')!.quaternion.clone();
      pose('ocean_hunt', 1.8);
      expect(bones.get('tail04')!.quaternion.angleTo(q)).toBeGreaterThan(0.01);
    },
    30000,
  );
}
it('keeps clinical sections isolated while permitting outward travel and connecting all other zones', () => {
  for (const s of cfg.scenarios)
    for (const z of cfg.zones) {
      const route = findZonePath(cfg, s.id, 'exterior', z.id);
      if (s.id !== 'clinic' && ['mammary', 'reproductive_tract'].includes(z.id)) expect(route).toBeNull();
      else expect(route, z.id).not.toBeNull();
      if (z.id !== 'exterior') expect(z.model).toBe('models/maris/zones/' + z.id + '.glb');
      expect(findZonePath(cfg, s.id, z.id, 'exterior'), z.id).not.toBeNull();
    }
});

it('uses the jaw on a dive and restores both canals in air', () => {
  const routine = marisRoutineStore.getState();
  try {
    routine.setPhase('ocean_hunt');
    const atSea = entrancesOf(cfg, 'whole_day', 'exterior');
    expect(atSea.filter((e) => e.bone === 'jaw').map((e) => e.to)).toEqual([
      'middle_ear_left',
      'middle_ear_right',
    ]);
    expect(atSea.some((e) => e.to.startsWith('ear_canal'))).toBe(false);
    routine.setPhase('beach_sleep');
    expect(
      entrancesOf(cfg, 'whole_day', 'exterior').filter((e) => e.to.startsWith('ear_canal')),
    ).toHaveLength(2);
  } finally {
    routine.reset();
  }
});
