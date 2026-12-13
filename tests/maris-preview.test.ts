/// <reference types="node" />
// @vitest-environment node
// Maris's Gallery preview (tools/prepare-maris-preview.mjs + tools/build-maris-eyelids.mjs): 50 m tall, with a
// closed-eyelid mesh over each eye so the Gallery's Eyes control can blink her.
import { it, expect } from 'vitest';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Mesh, Vector3 } from 'three';

it('ships Maris at 50 m with closed eyelids on both sides of her head', async () => {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  const doc = await io.read('public/models/maris/preview.glb');
  for (const texture of doc.getRoot().listTextures()) texture.dispose();
  const bytes = await io.writeBinary(doc);
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer, '');
  scene.updateMatrixWorld(true);

  const size = new Box3().setFromObject(scene).getSize(new Vector3());
  expect(size.y).toBeCloseTo(50, 0);

  const lids = scene.getObjectByName('_maris_eyelids') as Mesh;
  expect(lids).toBeTruthy();
  expect(lids.geometry.getAttribute('color')).toBeTruthy();
  // one lid per eye: on the left and right of her head, at eye height (~43.6 m), facing out to the sides
  const pos = lids.geometry.getAttribute('position');
  const v = new Vector3();
  const sides = { left: 0, right: 0 };
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(lids.matrixWorld);
    expect(v.y).toBeGreaterThan(42);
    expect(v.y).toBeLessThan(45.5);
    expect(Math.abs(v.x)).toBeGreaterThan(2.5);
    if (v.x < 0) sides.left++;
    else sides.right++;
  }
  expect(sides.left).toBe(sides.right);
});
