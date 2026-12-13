// Linda's clinical exam model: bind the four-view Tripo export (prepared by tools/prepare-linda-tripo.mjs) to her
// existing skeleton, keep only the exam pose, and write public/models/linda/clinic.glb. Source record:
// assets-src/models/linda/tripo-clinic.md. Pattern follows tools/build-vixen-clinic.mjs.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import * as T from 'three';
import { bindTripo } from './vixen-skin.mjs';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

// ---- the game rig: positions are quantized and the dequantize transform lives in the inverse bind matrices ----
const d = await io.read('public/models/linda/exterior.glb'),
  r = d.getRoot();
const body = r.listNodes().find((n) => n.getName() === '_linda_body');
const oldSkin = body.getSkin(),
  joints = oldSkin.listJoints();
const world = (n) => new T.Matrix4().fromArray(n.getWorldMatrix());
// each skinned mesh carries its own quantization scale in its skin's inverse bind matrices
const dequantOf = (n) =>
  world(n.getSkin().listJoints()[0]).multiply(new T.Matrix4().fromArray(n.getSkin().getInverseBindMatrices().getElement(0, [])));

const skin = d.createSkin();
joints.forEach((n) => skin.addJoint(n));
skin.setInverseBindMatrices(
  d
    .createAccessor()
    .setBuffer(r.listBuffers()[0])
    .setType('MAT4')
    .setArray(new Float32Array(joints.flatMap((n) => world(n).invert().elements))),
);

// Keep the mouth interior (scanner and mouth portal look-in) with real-unit positions on the new skin.
const KEEP = new Set(process.env.LINDA_KEEP?.split(',') ?? ['_linda_mouth_interior']);
for (const n of r.listNodes()) {
  if (!n.getMesh()) continue;
  if (!KEEP.has(n.getName())) {
    n.dispose();
    continue;
  }
  const dequant = dequantOf(n);
  for (const p of n.getMesh().listPrimitives()) {
    const a = p.getAttribute('POSITION'),
      v = new T.Vector3(),
      out = new Float32Array(a.getCount() * 3);
    for (let i = 0; i < a.getCount(); i++) v.fromArray(a.getElement(i, [])).applyMatrix4(dequant).toArray(out, 3 * i);
    p.setAttribute('POSITION', d.createAccessor().setBuffer(r.listBuffers()[0]).setType('VEC3').setArray(out));
    for (const t of p.listTargets()) t.dispose();
    const nrm = p.getAttribute('NORMAL');
    if (nrm) {
      const nm = new T.Matrix3().getNormalMatrix(dequant),
        o = new Float32Array(nrm.getCount() * 3);
      for (let i = 0; i < nrm.getCount(); i++) v.fromArray(nrm.getElement(i, [])).applyMatrix3(nm).normalize().toArray(o, 3 * i);
      p.setAttribute('NORMAL', d.createAccessor().setBuffer(r.listBuffers()[0]).setType('VEC3').setArray(o));
    }
  }
  n.setSkin(skin);
}
for (const a of r.listAnimations()) if (a.getName() !== 'pose_clinic') a.dispose();

// ---- bone segments in the rest pose (Linda faces +Z, feet at y = 0) ----
const pos = new Map(joints.map((n) => [n.getName(), new T.Vector3().setFromMatrixPosition(world(n))]));
const CHILD = {
  hips: 'spine', spine: 'chest', chest: 'neck', neck: 'head', head: null,
  'shoulder.L': 'upper_arm.L', 'upper_arm.L': 'forearm.L', 'forearm.L': 'hand.L', 'hand.L': null,
  'shoulder.R': 'upper_arm.R', 'upper_arm.R': 'forearm.R', 'forearm.R': 'hand.R', 'hand.R': null,
  'thigh.L': 'shin.L', 'shin.L': 'foot.L', 'foot.L': null,
  'thigh.R': 'shin.R', 'shin.R': 'foot.R', 'foot.R': null,
  tail_01: 'tail_02', tail_02: 'tail_03', tail_03: 'tail_04', tail_04: 'tail_05', tail_05: 'tail_06', tail_06: null,
};
const TIP = { head: [0, 0.4, 0.05], 'hand.L': [0.07, -0.12, 0], 'hand.R': [-0.07, -0.12, 0], 'foot.L': [0, -0.1, 0.12], 'foot.R': [0, -0.1, 0.12], tail_06: [0.05, 0.02, -0.12] };
const segs = Object.entries(CHILD).map(([name, child]) => {
  const a = pos.get(name);
  const b = child ? pos.get(child) : a.clone().add(new T.Vector3(...TIP[name]));
  return { name, line: new T.Line3(a, b) };
});
const limbOf = (name) => (name.startsWith('tail') ? 'tail' : name.endsWith('.L') ? 'L' : name.endsWith('.R') ? 'R' : 'core');

// ---- map the Tripo surface into rig space ----
const source = await io.read('node_modules/linda-clinic.glb');
const all = [];
for (const n of source.getRoot().listNodes()) {
  if (!n.getMesh()) continue;
  const m = world(n);
  for (const p of n.getMesh().listPrimitives()) {
    const a = p.getAttribute('POSITION');
    for (let i = 0; i < a.getCount(); i += 7) all.push(new T.Vector3().fromArray(a.getElement(i, [])).applyMatrix4(m));
  }
}
// Tripo exports face +X (see the Vixen record); turn to +Z, then scale to Linda's 1.65 m and stand on y = 0.
const YAW = Number(process.env.LINDA_YAW ?? -Math.PI / 2);
const turn = new T.Matrix4().makeRotationY(YAW);
const box = new T.Box3().setFromPoints(all.map((v) => v.clone().applyMatrix4(turn)));
const scale = 1.65 / (box.max.y - box.min.y);
const chestBand = all
  .map((v) => v.clone().applyMatrix4(turn))
  .filter((v) => (v.y - box.min.y) * scale > 0.95 && (v.y - box.min.y) * scale < 1.05);
const cx = chestBand.reduce((s, v) => s + v.x, 0) / chestBand.length,
  cz = chestBand.reduce((s, v) => s + v.z, 0) / chestBand.length;
const toRig = new T.Matrix4()
  .makeTranslation(0, 0, pos.get('chest').z)
  .multiply(new T.Matrix4().makeScale(scale, scale, scale))
  .multiply(new T.Matrix4().makeTranslation(-cx, -box.min.y, -cz))
  .multiply(turn);

const closest = new T.Vector3();
function fit(raw) {
  const p = raw.clone().applyMatrix4(toRig);
  // nearest segments, limited to the vertex's own limb so a hand never binds to a thigh or the tail to a leg
  // The A-pose tail hangs behind the calves, nearer the leg bones than its own chain. Measured on this export: the
  // backs of the legs stay within z > -0.10 m, the tail reaches z -0.58 m between y 0.15 and 0.85 m.
  const tail = p.y > 0.12 && p.y < 0.86 && p.z < -(0.115 + 0.05 * T.MathUtils.smoothstep(p.y, 0.68, 0.82));
  const ranked = segs
    .filter((s) => (limbOf(s.name) === 'tail') === tail || (tail && s.name === 'hips'))
    .map((s) => ({ s, d: s.line.closestPointToPoint(p, true, closest).distanceTo(p) }))
    .sort((a, b) => a.d - b.d);
  const limb = limbOf(ranked[0].s.name);
  const near = ranked.filter((x) => limbOf(x.s.name) === limb || limbOf(x.s.name) === 'core').slice(0, 2);
  const w0 = 1 / Math.max(near[0].d, 0.004) ** 3,
    w1 = near[1] ? 1 / Math.max(near[1].d, 0.004) ** 3 : 0;
  const weights = { [near[0].s.name]: w0 / (w0 + w1) };
  if (near[1]) weights[near[1].s.name] = w1 / (w0 + w1);
  // breathing: chest and belly front swell a few mm
  const dz = 0.006 * T.MathUtils.smoothstep(p.y, 0.8, 0.95) * (1 - T.MathUtils.smoothstep(p.y, 1.1, 1.2)) *
    T.MathUtils.smoothstep(p.z, -0.02, 0.06);
  return [p, weights, dz];
}
bindTripo(d, source, skin, '_linda_body_clinic', fit);

// Diffuse joint influence along the surface (across UV seams) so joints bend smoothly. Same pass as Vixen's.
const surface = r.listNodes().find((n) => n.getName() === '_linda_body_clinic').getMesh();
for (const prim of surface.listPrimitives()) {
  const P = prim.getAttribute('POSITION'),
    js = prim.getAttribute('JOINTS_0'),
    ws = prim.getAttribute('WEIGHTS_0');
  const edges = prim.getIndices().getArray(),
    groups = new Map();
  const nodes = Array.from({ length: P.getCount() }, (_, i) => {
    const key = P.getElement(i, []).map((x) => Math.round(x * 50000)).join();
    if (!groups.has(key)) groups.set(key, { id: i, adj: new Set() });
    return groups.get(key);
  });
  for (let i = 0; i < edges.length; i++) {
    const a = nodes[edges[i]],
      b = nodes[edges[i % 3 === 2 ? i - 2 : i + 1]];
    a.adj.add(b.id);
    b.adj.add(a.id);
  }
  for (let pass = 0; pass < Number(process.env.LINDA_SMOOTH ?? 6); pass++) {
    for (const node of groups.values()) {
      const weights = new Map();
      for (const j of [node.id, ...node.adj])
        for (let k = 4 * j; k < 4 * j + 4; k++) {
          const bone = js.getArray()[k],
            value = ws.getArray()[k];
          if (value) weights.set(bone, (weights.get(bone) ?? 0) + value);
        }
      const entries = [...weights].sort((a, b) => b[1] - a[1]).slice(0, 4);
      const sum = entries.reduce((t, e) => t + e[1], 0);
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
}

// ---- closed eyelids (`_linda_eyelids`): the game and Gallery show this mesh while her eyes are shut ----
// The eyes are painted into the Tripo texture, so the lids are a copy of the surface over each eye, lifted 1.5 mm
// along the normal and coloured as fur with a curved dark lash line. Eye ellipses were measured in a front
// projection of this export (rig metres): centres x -0.066 / 0.093, y 1.405; half-size 0.05 × 0.033.
const EYES = [
  { x: -0.066, y: 1.405 },
  { x: 0.093, y: 1.405 },
];
const EYE_A = 0.05,
  EYE_B = 0.033;
const FUR = [190, 86, 36],
  LASH = [38, 22, 16];
const lin = (c) => ((c / 255) <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
{
  const prim = surface.listPrimitives()[0];
  const P = prim.getAttribute('POSITION').getArray(),
    N = prim.getAttribute('NORMAL').getArray(),
    J = prim.getAttribute('JOINTS_0').getArray(),
    W = prim.getAttribute('WEIGHTS_0').getArray(),
    I = prim.getIndices().getArray();
  const eyeOf = (x, y) => EYES.findIndex((e) => ((x - e.x) / EYE_A) ** 2 + ((y - e.y) / EYE_B) ** 2 <= 1.15);
  const remap = new Map(),
    pos = [],
    nrm = [],
    js = [],
    ws = [],
    col = [],
    idx = [];
  const vert = (i) => {
    if (remap.has(i)) return remap.get(i);
    const [x, y, z] = [P[3 * i], P[3 * i + 1], P[3 * i + 2]],
      n = [N[3 * i], N[3 * i + 1], N[3 * i + 2]];
    pos.push(x + n[0] * 0.0015, y + n[1] * 0.0015, z + n[2] * 0.0015);
    nrm.push(...n);
    js.push(...J.slice(4 * i, 4 * i + 4));
    ws.push(...W.slice(4 * i, 4 * i + 4));
    const e = EYES.reduce((best, c) => (Math.abs(x - c.x) < Math.abs(x - best.x) ? c : best));
    const u = (x - e.x) / EYE_A,
      v = (y - e.y) / EYE_B;
    const crease = -0.2 - 0.22 * (1 - u * u); // closed-lid line curves down in the middle
    const t = Math.max(0, 1 - Math.abs(v - crease) / 0.13) * (1 - T.MathUtils.smoothstep(Math.abs(u), 0.8, 1.05));
    col.push(...FUR.map((f, k) => lin(f + (LASH[k] - f) * t)), 1);
    remap.set(i, pos.length / 3 - 1);
    return pos.length / 3 - 1;
  };
  for (let f = 0; f < I.length; f += 3) {
    const tri = [I[f], I[f + 1], I[f + 2]];
    const cx = tri.reduce((s, i) => s + P[3 * i], 0) / 3,
      cy = tri.reduce((s, i) => s + P[3 * i + 1], 0) / 3,
      cz = tri.reduce((s, i) => s + P[3 * i + 2], 0) / 3,
      nz = tri.reduce((s, i) => s + N[3 * i + 2], 0) / 3;
    if (cz < 0.02 || nz < 0.1 || eyeOf(cx, cy) < 0) continue;
    idx.push(...tri.map(vert));
  }
  const buf = r.listBuffers()[0];
  const acc = (type, a) => d.createAccessor().setBuffer(buf).setType(type).setArray(a);
  const lidMat = d.createMaterial('linda_eyelids').setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(0.94).setDoubleSided(true);
  const lids = d
    .createPrimitive()
    .setMaterial(lidMat)
    .setIndices(acc('SCALAR', new Uint32Array(idx)))
    .setAttribute('POSITION', acc('VEC3', new Float32Array(pos)))
    .setAttribute('NORMAL', acc('VEC3', new Float32Array(nrm)))
    .setAttribute('JOINTS_0', acc('VEC4', new Uint16Array(js)))
    .setAttribute('WEIGHTS_0', acc('VEC4', new Float32Array(ws)))
    .setAttribute('COLOR_0', acc('VEC4', new Float32Array(col)));
  r.listScenes()[0].addChild(d.createNode('_linda_eyelids').setMesh(d.createMesh('_linda_eyelids').addPrimitive(lids)).setSkin(skin));
  console.log('eyelids', { triangles: idx.length / 3, vertices: pos.length / 3 });
}

for (const items of [r.listMeshes(), r.listSkins(), r.listMaterials(), r.listTextures(), r.listAccessors()])
  for (const item of items) if (item.listParents().every((parent) => parent === r)) item.dispose();
await io.write('public/models/linda/clinic.glb', d);
console.log('wrote public/models/linda/clinic.glb', { scale: scale.toFixed(4), yaw: YAW.toFixed(3) });
