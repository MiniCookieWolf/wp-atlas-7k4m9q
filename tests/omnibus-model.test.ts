// C2.5: contract checks for the shipped Omnibus GLBs (public/models/omnibus/{exterior,cockpit}.glb).
import { getBounds, NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { describe, expect, it } from 'vitest';

const tris = (doc: Document) => {
  let n = 0;
  for (const m of doc.getRoot().listMeshes())
    for (const p of m.listPrimitives()) n += (p.getIndices()?.getCount() ?? 0) / 3;
  return n;
};
const meshNames = (doc: Document) =>
  doc
    .getRoot()
    .listNodes()
    .filter((n) => n.getMesh())
    .map((n) => n.getName());

describe('Omnibus GLBs', async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const exterior = await io.read('public/models/omnibus/exterior.glb');
  const cockpit = await io.read('public/models/omnibus/cockpit.glb');

  it('exterior: 1 unit long along Z, centred, bottom at y≈0, nose toward -Z', () => {
    const scene = exterior.getRoot().getDefaultScene() ?? exterior.getRoot().listScenes()[0];
    if (!scene) throw new Error('no scene');
    const [x0 = 0, y0 = 0, z0 = 0] = getBounds(scene).min;
    const [x1 = 0, , z1 = 0] = getBounds(scene).max;
    expect(z1 - z0).toBeCloseTo(1, 2);
    expect((z0 + z1) / 2).toBeCloseTo(0, 2);
    expect(Math.abs((x0 + x1) / 2)).toBeLessThan(0.02);
    expect(Math.abs(y0)).toBeLessThan(0.01);
    const ws = exterior
      .getRoot()
      .listNodes()
      .find((n) => n.getName() === '_omnibus_windshield');
    if (!ws) throw new Error('no _omnibus_windshield');
    // Windshield centre in world space (meshopt quantization moves the dequantize transform onto the node).
    const pos = ws.getMesh()?.listPrimitives()[0]?.getAttribute('POSITION');
    if (!pos) throw new Error('windshield has no positions');
    const [lx = 0, ly = 0, lz = 0] = pos.getMin([]);
    const [hx = 0, hy = 0, hz = 0] = pos.getMax([]);
    const m = ws.getWorldMatrix();
    const worldZ = m[2] * ((lx + hx) / 2) + m[6] * ((ly + hy) / 2) + m[10] * ((lz + hz) / 2) + m[14];
    expect(worldZ).toBeLessThan(-0.3);
  });

  it('exterior: separate glow + transparent windshield/windows + cabin, non-scannable names, mobile budget', () => {
    const names = meshNames(exterior);
    for (const n of names) expect(n.startsWith('_')).toBe(true);
    expect(names).toEqual(
      expect.arrayContaining(['_omnibus_body', '_omnibus_cabin', '_omnibus_glow', '_omnibus_windows', '_omnibus_windshield']),
    );
    const glass = exterior
      .getRoot()
      .listMaterials()
      .find((m) => m.getName() === '_omnibus_glass');
    expect(glass?.getAlphaMode()).toBe('BLEND');
    expect(glass?.getAlpha()).toBeCloseTo(0.25, 2);
    expect(tris(exterior)).toBeLessThanOrEqual(10_000);
    for (const t of exterior.getRoot().listTextures())
      expect(Math.max(...(t.getSize() ?? [0]))).toBeLessThanOrEqual(2048);
  });

  it('cockpit: non-scannable names and small', () => {
    const names = meshNames(cockpit);
    for (const n of names) expect(n.startsWith('_')).toBe(true);
    expect(names).toEqual(expect.arrayContaining(['_cockpit', '_cockpit_glow']));
    expect(tris(cockpit)).toBeLessThan(4_000);
  });
});
