/// <reference types="node" />
// @vitest-environment node
// Linda's clinical exam model (tools/build-linda-clinic.mjs): the Tripo coat stays intact in the exam pose,
// keeps her skeleton, breathing track and hidden mouth interior, and the tail moves with the tail chain.
import { it, expect } from 'vitest';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AnimationMixer, Box3, SkinnedMesh, Vector3 } from 'three';

it('keeps Linda’s clinic coat intact in the exam pose', async () => {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  const doc = await io.read('public/models/linda/clinic.glb');
  for (const texture of doc.getRoot().listTextures()) texture.dispose();
  const bytes = await io.writeBinary(doc);
  const { scene, animations } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(bytes).buffer, '');
  expect(animations.map((a) => a.name)).toEqual(['pose_clinic']);
  expect(scene.getObjectByName('_linda_mouth_interior')).toBeTruthy();

  const mesh = scene.getObjectByName('_linda_body_clinic') as SkinnedMesh;
  expect(mesh.morphTargetDictionary?.breathe).toBe(0);
  // rest pose: standing, 1.65 m to the ear tips like the everyday model
  const rest = new Box3().setFromObject(mesh, true);
  expect(rest.max.y - rest.min.y).toBeCloseTo(1.65, 2);

  const mixer = new AnimationMixer(scene);
  mixer.clipAction(animations[0]!).play();
  mixer.update(0);
  scene.updateMatrixWorld(true);
  mesh.skeleton.update();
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
  // a tail bound to the calves (first build) or a limb bound to the wrong bone stretches edges across the body
  expect(max).toBeLessThan(0.11);

  // closed eyelids for blinking: skinned to the same skeleton and sitting over the eyes on the face, in the exam pose
  const lids = scene.getObjectByName('_linda_eyelids') as SkinnedMesh;
  expect(lids?.isSkinnedMesh).toBe(true);
  expect(lids.skeleton.bones.length).toBe(mesh.skeleton.bones.length);
  const head = mesh.skeleton.getBoneByName('head')!.getWorldPosition(new Vector3());
  const lid = lids.getVertexPosition(0, new Vector3());
  expect(lid.distanceTo(head)).toBeLessThan(0.25);
}, 20000);
