// Fit the neutral four-view Tripo export to the existing exam-table skeleton.
import { bindTripo } from './vixen-skin.mjs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import * as T from 'three';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const d = await io.read('assets-src/models/vixen/rig-base.glb'),
  r = d.getRoot();
const skin = d.createSkin();
const joints = r
  .listNodes()
  .find((n) => n.getName() === '_vixen_body')
  .getSkin()
  .listJoints();
joints.forEach((n) => skin.addJoint(n));
skin.setInverseBindMatrices(
  d
    .createAccessor()
    .setBuffer(r.listBuffers()[0])
    .setType('MAT4')
    .setArray(
      new Float32Array(
        joints.flatMap((n) => new T.Matrix4().fromArray(n.getWorldMatrix()).invert().elements),
      ),
    ),
);
for (const a of r.listAnimations()) if (a.getName() !== 'pose_clinic') a.dispose();
for (const n of r.listNodes()) if (n.getMesh() && n.getName() !== '_vixen_eyelids') n.dispose();
const smooth = T.MathUtils.smoothstep;
function blend(a, b, t) {
  return { [a]: 1 - t, [b]: t };
}
function fit(raw) {
  const y = raw.y * 1.735,
    x = -raw.z * (1.59 + 0.1 * (1 - smooth(y, 1.15, 1.32))),
    ax = Math.abs(x);
  const z = (raw.x - 0.091 - 0.014 * smooth(y, 1.16, 1.31)) * 1.72;
  const p = new T.Vector3(x, y, z);
  const side = x > 0 ? '.L' : '.R';
  if (y > 1.19) return [p, blend('neck', 'head', smooth(y, 1.19, 1.31))];
  if (ax > 0.125 + Math.max(0, 1.12 - y) * 0.3 && y > 0.59) {
    if (y > 1.065)
      return [p, blend('chest', 'upper_arm' + side, smooth(ax, 0.125, 0.18) * (1 - smooth(y, 1.14, 1.19)))];
    if (y > 0.86) return [p, blend('forearm' + side, 'upper_arm' + side, smooth(y, 0.89, 1.025))];
    return [p, blend('hand' + side, 'forearm' + side, smooth(y, 0.75, 0.84))];
  }
  if (y > 0.81) {
    const dz =
      0.006 * smooth(z, 0, 0.12) * Math.exp(-(((y - 1.05) / 0.15) ** 2)) * (1 - smooth(ax, 0.1, 0.16));
    return [
      p,
      y > 0.96
        ? blend('spine', 'chest', smooth(y, 0.96, 1.06))
        : blend('hips', 'spine', smooth(y, 0.81, 0.96)),
      dz,
    ];
  }
  // Behind the legs the fur reaches forward to within 10 cm of the hips.
  if (z < -(0.087 + 0.07 * (1 - smooth(y, 0.27, 0.38))) && y < 0.79) {
    const rootWeight = smooth(-z, 0.1, 0.196) * (1 - smooth(y, 0.705, 0.79));

    const t = T.MathUtils.clamp((0.78 - y - z - 0.15) * 5.1, 0, 4.999);
    const k = Math.floor(t);
    const w = 1 - smooth(y, 0.63, 0.77) * (1 - rootWeight);
    const u = smooth(t - k, 0, 1);
    return [p, { hips: 1 - w, ['tail_0' + (k + 1)]: w * (1 - u), ['tail_0' + (k + 2)]: w * u }];
  }
  if (y > 0.61) return [p, blend('thigh' + side, 'hips', smooth(y, 0.65, 0.805))];
  if (y > 0.24) return [p, blend('shin' + side, 'thigh' + side, smooth(y, 0.36, 0.52))];
  return [p, blend('foot' + side, 'shin' + side, smooth(y, 0.08, 0.195))];
}
import { compactPrimitive } from '@gltf-transform/functions';
// Join coincident UV boundaries when testing connectivity. The raw export has
// a second, detached hand behind the tail. Keep the single continuous coat.
function islands(pos, idx) {
  const parents = new Map(),
    ids = [];
  function find(i) {
    while (ids[i] !== i) i = ids[i];
    return i;
  }
  for (let i = 0; i < pos.length / 3; i++) {
    const key = [0, 1, 2].map((j) => Math.round(pos[i * 3 + j] * 20000)).join();
    if (!parents.has(key)) parents.set(key, i);
    ids.push(parents.get(key));
  }
  for (let i = 0; i < idx.length; i += 3) {
    const a = find(idx[i]);
    ids[find(idx[i + 1])] = a;
    ids[find(idx[i + 2])] = a;
  }
  const parts = new Map();
  for (let i = 0; i < ids.length; i++) {
    const id = find(i);
    if (!parts.has(id)) parts.set(id, []);
    parts.get(id).push(i);
  }
  return [...parts.values()].sort((a, b) => b.length - a.length);
}
const source = await io.read('node_modules/vixen-clinic.glb');
const prim = source.getRoot().listMeshes()[0].listPrimitives()[0];
const indices = prim.getIndices(),
  parts = islands(prim.getAttribute('POSITION').getArray(), indices.getArray());
if (parts.length !== 2 || parts[1].length > 2000)
  throw Error('Inspect the new clinic export before discarding any islands');
const keep = new Set(parts[0]);
indices.setArray(indices.getArray().filter((i) => keep.has(i)));
compactPrimitive(prim);
bindTripo(d, source, skin, '_vixen_body_clinic', fit);
// Diffuse joint influence along the actual surface, including across UV seams.
// Avoids pulling a nearby ankle along with the tail in the supine pose.
const surface = r
  .listNodes()
  .find((n) => n.getName() === '_vixen_body_clinic')
  .getMesh()
  .listPrimitives()[0];
const pos = surface.getAttribute('POSITION'),
  js = surface.getAttribute('JOINTS_0'),
  ws = surface.getAttribute('WEIGHTS_0');
const edges = surface.getIndices().getArray(),
  groups = new Map();
const nodes = Array.from({ length: pos.getCount() }, (_, i) => {
  const key = pos
    .getElement(i, [])
    .map((x) => Math.round(x * 50000))
    .join();
  if (!groups.has(key)) groups.set(key, { id: i, adj: new Set() });
  return groups.get(key);
});
for (let i = 0; i < edges.length; i++) {
  const a = nodes[edges[i]],
    b = nodes[edges[i % 3 === 2 ? i - 2 : i + 1]];
  a.adj.add(b.id);
  b.adj.add(a.id);
}
for (let pass = 0; pass < 9; pass++) {
  for (const node of groups.values()) {
    const weights = new Map();
    for (const j of node.adj)
      for (let k = 4 * j; k < 4 * j + 4; k++) {
        const bone = js.getArray()[k],
          value = ws.getArray()[k];
        if (value) weights.set(bone, (weights.get(bone) ?? 0) + value);
      }
    const entries = [...weights].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = entries.reduce((total, e) => total + e[1], 0);
    node.joints = [0, 0, 0, 0];
    node.weights = [0, 0, 0, 0];
    entries.forEach(([id, value], i) => {
      node.joints[i] = id;
      node.weights[i] = value / sum;
    });
  }
  nodes.forEach((node, i) => {
    js.setElement(i, node.joints);
    ws.setElement(i, node.weights);
  });
}
for (const items of [r.listMeshes(), r.listSkins(), r.listMaterials(), r.listTextures(), r.listAccessors()])
  for (const item of items) if (item.listParents().every((parent) => parent === r)) item.dispose();
await io.write('public/models/vixen/clinic.glb', d);
