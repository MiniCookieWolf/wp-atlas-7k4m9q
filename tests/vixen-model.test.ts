import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { expect, it } from 'vitest';

it('Vixen retains her rig and six clips within the mobile triangle budget', async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const root = (await io.read('public/models/vixen/exterior.glb')).getRoot();
  expect(root.listSkins().length).toBeGreaterThan(0);
  const lids = root.listMeshes().find((mesh) => mesh.getName() === '_vixen_eyelids');
  expect(lids?.getExtras().targetNames).toEqual(['blink']);
  expect(lids?.getWeights()).toEqual([0]);
  expect(root.listMaterials().some((m) => m.getName() === '_vixen_hoodie_lining')).toBe(true);
  expect(root.listAnimations().map((a) => a.getName())).toEqual(
    expect.arrayContaining(['pose_alley', 'pose_clinic', 'pose_nap', 'pose_bar', 'mouth_open', 'chew']),
  );
  const triangles = root
    .listMeshes()
    .flatMap((m) => m.listPrimitives())
    .reduce((sum, p) => sum + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION')!.getCount()) / 3, 0);
  expect(triangles).toBeGreaterThan(0);
  expect(triangles).toBeLessThanOrEqual(100000);
});
