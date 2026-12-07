// C1.5: contract checks for the shipped Linda GLB (public/models/linda/exterior.glb).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { describe, expect, it } from 'vitest';

// vitest runs from the repo root
const GLB = 'public/models/linda/exterior.glb';

describe('Linda exterior GLB', async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const doc = await io.read(GLB);
  const root = doc.getRoot();

  it('has a pose clip per scenario plus a chew clip', () => {
    const names = root.listAnimations().map((a) => a.getName());
    for (const n of ['pose_cafeteria', 'pose_couch', 'pose_sleeping', 'pose_clinic', 'chew']) expect(names).toContain(n);
  });

  it('has a jaw bone and tail bones', () => {
    const nodes = root.listNodes().map((n) => n.getName());
    expect(nodes).toContain('jaw');
    expect(nodes.filter((n) => n.startsWith('tail_')).length).toBeGreaterThanOrEqual(4);
  });

  it('names every exterior mesh as non-scannable and keeps the breathe morph', () => {
    const meshNodes = root.listNodes().filter((n) => n.getMesh());
    for (const n of meshNodes) expect(n.getName().startsWith('_')).toBe(true);
    const body = root.listMeshes().find((m) => m.getName() === '_linda_body');
    expect((body?.getExtras() as { targetNames?: string[] }).targetNames).toContain('breathe');
  });

  it('stays within the mobile budget', () => {
    let tris = 0;
    for (const m of root.listMeshes())
      for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() ?? 0) / 3;
    expect(tris).toBeLessThan(40_000);
    for (const t of root.listTextures()) expect(Math.max(...(t.getSize() ?? [0]))).toBeLessThanOrEqual(2048);
  });
});
