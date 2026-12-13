// @vitest-environment node
import { readFileSync } from 'node:fs';
import {
  Bone,
  Box3,
  BufferAttribute,
  BufferGeometry,
  Group,
  MeshBasicMaterial,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Vector3,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import { bindSurfaceVertex, sampleSurfaceBinding } from '../src/game/systems/clinicSurface';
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

it('keeps clinic_mammary.glb compact with only surface areola and nipple meshes', async () => {
  const bytes = readFileSync('public/models/linda/zones/clinic_mammary.glb');
  const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const gltf = await new Promise<{ scene: import('three').Group }>((resolve, reject) =>
    new GLTFLoader().parse(ab, '', resolve, reject),
  );
  const names: string[] = [];
  gltf.scene.traverse((obj) => {
    if ('isMesh' in obj && obj.isMesh) names.push(obj.name);
  });
  expect(names.sort()).toEqual(['_areola', '_nipple']);
  for (const forbidden of ['_adipose', '_ducts', '_lobules', '_duct_outlets']) {
    expect(names).not.toContain(forbidden);
  }
  const size = new Box3().setFromObject(gltf.scene).getSize(new Vector3());
  expect(size.x).toBeLessThanOrEqual(0.05);
  expect(size.y).toBeLessThanOrEqual(0.05);
  expect(size.z).toBeLessThanOrEqual(0.015);
});

it('tracks live morphed breathing height and outward normal via clinicSurface', () => {
  const geo = new BufferGeometry();
  const positions = new Float32Array([
    -0.1, 0, -0.1,
    0.1, 0, -0.1,
    0.1, 0, 0.1,
    -0.1, 0, 0.1,
  ]);
  const skinIndices = new Uint16Array([
    0, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ]);
  const skinWeights = new Float32Array([
    1, 0, 0, 0,
    1, 0, 0, 0,
    1, 0, 0, 0,
    1, 0, 0, 0,
  ]);
  const morphDelta = new Float32Array([
    0, 0.006, 0,
    0, 0.006, 0,
    0, 0.006, 0,
    0, 0.006, 0,
  ]);
  geo.setAttribute('position', new BufferAttribute(positions, 3));
  geo.setAttribute('skinIndex', new BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new BufferAttribute(skinWeights, 4));
  geo.setIndex([0, 2, 1, 0, 3, 2]);
  geo.morphAttributes.position = [new BufferAttribute(morphDelta, 3)];

  const bone = new Bone();
  bone.name = 'chest';
  const skeleton = new Skeleton([bone]);
  const mesh = new SkinnedMesh(geo, new MeshBasicMaterial());
  mesh.morphTargetDictionary = { breathe: 0 };
  mesh.morphTargetInfluences = [0];
  mesh.bind(skeleton);

  // Decoy rig-nested SkinnedMesh without `breathe` morph (mirrors _vixen_eyelids / _linda_mouth_interior under *Rig)
  const decoyGeo = new BufferGeometry();
  decoyGeo.setAttribute('position', new BufferAttribute(new Float32Array([0, 5, 0, 0.1, 5, 0, 0, 5, 0.1]), 3));
  decoyGeo.setAttribute('skinIndex', new BufferAttribute(new Uint16Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 4));
  decoyGeo.setAttribute('skinWeight', new BufferAttribute(new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]), 4));
  const decoy = new SkinnedMesh(decoyGeo, new MeshBasicMaterial());
  decoy.bind(skeleton);

  const rig = new Group();
  rig.name = 'LindaRig';
  rig.add(bone);
  rig.add(decoy);

  const root = new Group();
  root.add(rig);
  root.add(mesh);
  root.updateMatrixWorld(true);

  const binding = bindSurfaceVertex(bone, new Vector3(0.09, 0, 0.09));
  expect(binding).not.toBeNull();
  expect(binding!.mesh).toBe(mesh);
  expect(binding!.apexIndex).toBe(2);

  const pos0 = new Vector3();
  const quat0 = new Quaternion();
  expect(sampleSurfaceBinding(binding!, pos0, quat0, 0.0004)).toBe(true);
  expect(pos0.y).toBeCloseTo(0.0004, 4);
  const up0 = new Vector3(0, 0, 1).applyQuaternion(quat0);
  expect(up0.x).toBeCloseTo(0, 4);
  expect(up0.y).toBeCloseTo(1, 4);
  expect(up0.z).toBeCloseTo(0, 4);

  mesh.morphTargetInfluences[0] = 1;
  const pos1 = new Vector3();
  const quat1 = new Quaternion();
  expect(sampleSurfaceBinding(binding!, pos1, quat1, 0.0004)).toBe(true);
  expect(pos1.y - pos0.y).toBeCloseTo(0.006, 4);
  const up1 = new Vector3(0, 0, 1).applyQuaternion(quat1);
  expect(up1.y).toBeCloseTo(1, 4);
});
