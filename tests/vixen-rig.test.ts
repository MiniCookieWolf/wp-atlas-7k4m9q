/// <reference types="node" />
// @vitest-environment node
import { it, expect } from 'vitest';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AnimationMixer, CylinderGeometry, Group, Mesh, SkinnedMesh, Vector3 } from 'three';
import { createBarPerformance } from '../src/game/scenes/BeerGlass';

it.each(['exterior'])(
  'keeps both paws rigged and the %s grip on the moving pint',
  async (name) => {
    await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
    const io = new NodeIO()
      .registerExtensions(ALL_EXTENSIONS)
      .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
    const doc = await io.read('public/models/vixen/' + name + '.glb');
    // Skip browser-only image decoding in this headless geometry check.
    for (const tex of doc.getRoot().listTextures()) tex.dispose();
    const bytes = await io.writeBinary(doc);
    const { scene, animations } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(Uint8Array.from(bytes).buffer, '');
    const group = new Group(),
      glass = new Group();
    group.add(scene, glass);
    for (const id of ['lager', 'foam']) {
      const m = new Mesh(new CylinderGeometry());
      m.name = id;
      glass.add(m);
    }
    scene.traverse((o) => {
      if (!(o instanceof SkinnedMesh)) return;
      for (const attr of o.geometry.morphAttributes.position ?? []) {
        expect(attr.count, o.name).toBe(o.geometry.attributes.position!.count);
        expect(Array.from(attr.array).every(Number.isFinite), o.name).toBe(true);
      }
    });
    const mixer = new AnimationMixer(scene);
    expect(animations.filter((a) => a.name.startsWith('pose_'))).toHaveLength(4);
    mixer.clipAction(animations.find((a) => a.name === 'pose_bar')!).play();
    mixer.update(0);
    group.updateMatrixWorld(true);
    const hand = scene.getObjectByName('_vixen_paw_L') as SkinnedMesh;
    expect(scene.getObjectByName('_vixen_paw_R')).toBeInstanceOf(SkinnedMesh);
    expect(hand.morphTargetDictionary?.grip).toBe(0);
    hand.morphTargetInfluences![0] = 1;
    const bar = createBarPerformance(scene, glass);
    let initial: Vector3[] = [];
    for (const t of [0, 3.1, 4.8, 5.7, 7, 9]) {
      bar.update(0.05, t);
      group.updateMatrixWorld(true);
      hand.skeleton.update();
      const sample = [330, 570, 700].map((i) => glass.worldToLocal(hand.getVertexPosition(i, new Vector3())));
      if (t === 0) initial = sample;
      sample.forEach((p, i) => {
        expect(Math.hypot(p.x, p.z)).toBeLessThan(0.08);
        expect(Math.hypot(p.x, p.z)).toBeGreaterThan(0.046);
        expect(p.distanceTo(initial[i]!)).toBeLessThan(0.003);
      });
    }
    bar.dispose();
  },
  15000,
);

it('keeps the clinic coat intact in the exam pose and exposes the breathing track', async () => {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  const doc = await io.read('public/models/vixen/clinic.glb');
  for (const texture of doc.getRoot().listTextures()) texture.dispose();
  const bytes = await io.writeBinary(doc);
  const { scene, animations } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(bytes).buffer, '');
  const mixer = new AnimationMixer(scene);
  mixer.clipAction(animations.find((a) => a.name === 'pose_clinic')!).play();
  mixer.update(0);
  scene.updateMatrixWorld(true);
  const mesh = scene.getObjectByName('_vixen_body_clinic') as SkinnedMesh;
  mesh.skeleton.update();
  expect(mesh.morphTargetDictionary?.breathe).toBe(0);
  const index = mesh.geometry.index!;
  const points = Array.from({ length: mesh.geometry.getAttribute('position').count }, (_, i) =>
    mesh.getVertexPosition(i, new Vector3()),
  );
  let max = 0;
  for (let i = 0; i < index.count; i++) {
    const a = index.getX(i),
      b = index.getX(i % 3 === 2 ? i - 2 : i + 1);
    max = Math.max(max, points[a]!.distanceTo(points[b]!));
  }
  // An ankle bound to the tail caused 44 cm spikes on the original export.
  expect(max).toBeLessThan(0.11);
});
