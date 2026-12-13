// Geometric triage. Contacts on shared boundaries are intentional in many
// anatomical models. Only report sampled depth for closed, two-manifold meshes.
import { readFileSync, writeFileSync } from 'node:fs';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const read = (f) => JSON.parse(readFileSync('public/content/linda/' + f + '.json'));
const db = read('anatomy'),
  report = {};
const dir = new T.Vector3(0.172, 0.359, 0.981).normalize();
function closed(g) {
  const keys = [],
    edges = new Set(),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    keys.push(
      new T.Vector3()
        .fromBufferAttribute(p, i)
        .toArray()
        .map((x) => Math.round(x * 1e5))
        .join(),
    );
  const idx = g.index.array;
  for (let i = 0; i < idx.length; i++) {
    const a = keys[idx[i]],
      b = keys[idx[i % 3 === 2 ? i - 2 : i + 1]],
      k = a < b ? a + ':' + b : b + ':' + a;
    if (a !== b && !edges.delete(k)) edges.add(k);
  }
  return edges.size === 0;
}
function probe(a, b) {
  if (!b.closed) return 0;
  const p = a.g.attributes.position,
    v = new T.Vector3();
  let depth = 0;
  for (let i = 0; i < p.count; i += Math.max(1, Math.floor(p.count / 90))) {
    v.fromBufferAttribute(p, i);
    if (b.box.containsPoint(v) && b.tree.raycast(new T.Ray(v, dir), T.DoubleSide).length % 2)
      depth = Math.max(depth, b.tree.closestPointToPoint(v).distance);
  }
  return depth;
}
for (const z of read('classmate').zones) {
  if (!z.model || z.id === 'exterior') continue;
  const doc = await io.read('public/' + z.model),
    items = [],
    pairs = [],
    suspects = [],
    ids = new Set(),
    scale = z.unitScale ?? 0.016;
  for (const n of doc.getRoot().listNodes()) {
    if (!n.getMesh()) continue;
    for (const p of n.getMesh().listPrimitives()) {
      const a = p.getAttribute('POSITION'),
        pos = new Float32Array(3 * a.getCount());
      for (let i = 0; i < a.getCount(); i++) pos.set(a.getElement(i, []), i * 3);
      const g = new T.BufferGeometry()
        .setAttribute('position', new T.BufferAttribute(pos, 3))
        .setIndex(new T.BufferAttribute(p.getIndices().getArray().slice(), 1))
        .applyMatrix4(new T.Matrix4().fromArray(n.getWorldMatrix()));
      g.computeBoundingBox();
      const id = n.getName().replace(/_\d+$/, '');
      ids.add(id);
      g.boundsTree = new MeshBVH(g);
      items.push({ id, g, tree: g.boundsTree, box: g.boundingBox, closed: closed(g) });
    }
  }
  for (const [i, a] of items.entries())
    for (const b of items.slice(0, i)) {
      if (a.id === b.id || a.id.startsWith('_') || b.id.startsWith('_') || !a.box.intersectsBox(b.box))
        continue;
      if (!a.tree.intersectsGeometry(b.g, new T.Matrix4())) continue;
      const key = a.id + '/' + b.id;
      pairs.push(key);
      const mm = 1000 * scale * Math.max(probe(a, b), probe(b, a));
      if (mm > 0.5) suspects.push([key, +mm.toFixed(2)]);
    }
  const enclosure = items.find((o) => o.id === '_zone_enclosure');
  const outside = [];
  if (enclosure)
    for (const o of items) {
      if (o.id.startsWith('_')) continue;
      const attr = o.g.attributes.position;
      let misses = 0,
        samples = 0;
      for (let i = 0; i < attr.count; i += Math.max(1, Math.floor(attr.count / 100))) {
        const v = new T.Vector3().fromBufferAttribute(attr, i);
        samples++;
        if (
          !enclosure.box.containsPoint(v) ||
          enclosure.tree.raycast(new T.Ray(v, dir), T.DoubleSide).length % 2 === 0
        )
          misses++;
      }
      if (misses) outside.push([o.id, misses, samples]);
    }
  const portals = (z.entrances ?? []).map((e) => {
    const v = new T.Vector3(...e.position),
      start = new T.Vector3(...z.spawn.position);
    const clearance = Math.min(...items.map((o) => o.tree.closestPointToPoint(v).distance));
    const radius =
      (0.075 *
        Math.pow(
          z.id === 'nephron' ? 0.000014 : z.id === 'renal_vessels' ? 0.00008 : 0.002,
          1 - (e.maxBusScale ?? 0.15),
        )) /
      scale;
    const ray = new T.Ray(start, v.clone().sub(start).normalize());
    const direct = items.every((o) => !o.tree.raycastFirst(ray, T.DoubleSide, 0, v.distanceTo(start)));
    return {
      id: e.id,
      clearanceMM: +(clearance * scale * 1000).toFixed(4),
      phase: /eardrum|phase_filtration/.test(e.id),
      fits: clearance > radius,
      straightSight: direct,
    };
  });
  const missing = Object.keys(db).filter((id) => db[id].zone === z.id && !ids.has(id) && id !== 'uvula');
  report[z.id] = {
    triangles: items.reduce((n, o) => n + o.g.index.count / 3, 0),
    missing,
    outside,
    portals,
    contacts: pairs,
    sampledOverlapMM: suspects,
  };
  console.log(
    z.id,
    missing.length,
    'missing,',
    suspects.length,
    'overlap candidates,',
    portals.filter((e) => !e.fits).length,
    'tight portals',
  );
}
writeFileSync('docs/qa/linda-audit.json', JSON.stringify(report, null, 2) + '\n');
