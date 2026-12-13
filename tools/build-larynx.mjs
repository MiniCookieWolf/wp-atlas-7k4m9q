// Run after exporting pharynx. The inlet and the motion rig share an anterior hinge.
// Geometry references and scale compromises are documented in docs/HANDOFF.md (V24).
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import {
  Vector3 as V,
  MathUtils,
  Color,
  BufferGeometry,
  BufferAttribute,
  SphereGeometry,
  TubeGeometry,
  CatmullRomCurve3,
} from 'three';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const path = 'public/models/linda/zones/';
const tau = 2 * Math.PI,
  seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
function writer(doc) {
  const root = doc.getRoot(),
    scene = root.listScenes()[0] ?? doc.createScene(),
    buffer = root.listBuffers()[0] ?? doc.createBuffer();
  const parts = new Map();
  function piece(id, color, g) {
    const attr = (array, type) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const prim = doc.createPrimitive().setIndices(attr(g.index.array, 'SCALAR'));
    for (const name of ['position', 'normal'])
      prim.setAttribute(name.toUpperCase(), attr(g.attributes[name].array, 'VEC3'));
    prim.setMaterial(
      doc
        .createMaterial(id)
        .setDoubleSided(true)
        .setMetallicFactor(0)
        .setRoughnessFactor(0.49)
        .setBaseColorFactor([...new Color(color), 1]),
    );
    scene.addChild(doc.createNode(id).setMesh(doc.createMesh(id).addPrimitive(prim)));
  }
  function strip(id, color, a, b) {
    if (!parts.has(id)) parts.set(id, { color, points: [], index: [], keys: new Map() });
    const { points, index, keys } = parts.get(id);
    const put = (p) => {
      if (!keys.has(p)) {
        keys.set(p, points.length / 3);
        points.push(...p);
      }
      index.push(keys.get(p));
    };
    for (let i = 1; i < a.length; i++) [a[i - 1], b[i - 1], a[i], a[i], b[i - 1], b[i]].forEach(put);
  }
  function finish() {
    for (const [id, { color, points, index }] of parts) {
      const g = new BufferGeometry()
        .setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
        .setIndex(index);
      g.computeVertexNormals();
      piece(id, color, g);
    }
  }
  return { piece, strip, finish };
}
const doc = new Document(),
  { piece, strip, finish } = writer(doc);
const closed = (a) => [...a, a[0]];
const N = 64;
let prev;
// Positive Z is anterior. Paired medial shelves narrow anteriorly to the commissure.
// Duplicate edge coordinates at the boundaries so no independent floating plates are needed.
for (const [y, w, d, slope, id, c] of [
  [3.22, 0.37, 0.36, 0],
  [2.85, 0.38, 0.36, 0],
  [2.65, 0.48, 0.39, 0],
  [2.54, 0.49, 0.395, 0],
  [2.47, 0.37, 0.37, 0.14, 'vestibular_folds', '#e39185'],
  [2.415, 0.235, 0.336, 0.33, 'vestibular_folds', '#efa199'],
  [2.34, 0.31, 0.357, 0.26, 'vestibular_folds', '#e39185'],
  [2.28, 0.45, 0.386, 0],
  [2.21, 0.43, 0.38, 0],
  [2.155, 0.268, 0.348, 0.48, 'vocal_folds', '#ffe1bb'],
  [2.1, 0.153, 0.327, 0.69, 'vocal_folds', '#ffe1bb'],
  [2.04, 0.19, 0.33, 0.65, 'vocal_folds', '#ffe1bb'],
  [1.975, 0.34, 0.36, 0.24, 'vocal_folds', '#ffe1bb'],
  [1.87, 0.448, 0.405, 0],
  [1.78, 0.47, 0.445, 0, 'cricoid_cartilage', '#e7a19c'],
  [1.65, 0.475, 0.445, 0, 'cricoid_cartilage', '#e7a19c'],
  [1.57, 0.49, 0.47, 0, 'cricoid_cartilage', '#e7a19c'],
]) {
  const row = seq(N, (i) => {
    const a = (tau * i) / N;
    // The paired arytenoid prominences border the posterior glottis.
    const bump = Math.exp(-(((y - 2.34) / 0.18) ** 2) - ((Math.abs(i - 32) - 6) / 3.2) ** 2);
    return new V(
      Math.sin(a) * (w - 0.039 * bump) * (1 - slope * Math.cos(a)),
      y,
      Math.cos(a) * d + 0.068 * bump + Math.max(0, y - 2.65) * 0.28,
    );
  });
  if (prev) strip(id ?? 'trachea_lumen', c ?? '#cb6e69', closed(prev), closed(row));
  prev = row;
}
// Corrugated mucosal relief over 18 C-shaped supports. The posterior chord is continuous and compliant.
for (let k = 0; k <= 18 * 8; k++) {
  const phase = k % 8;
  const row = seq(N, (i) => {
    const a = (tau * i) / N,
      back = Math.max(0, Math.min(1, (Math.abs(i - 32) - 7) / 3));
    const r = 0.504 - 0.025 * back * Math.sin((Math.PI * phase) / 8) ** 4;
    return new V(
      Math.sin(a) * r,
      1.5 - k * 0.025,
      Math.max(
        -0.39 + 0.014 * Math.cos((Math.PI * phase) / 4) * Math.max(0, 1 - Math.abs(i - 32) / 7),
        Math.cos(a) * r,
      ),
    );
  });
  for (let i = 0; i < N; i++) {
    const posterior = i >= 25 && i < 39;
    const ridge = k > 0 && phase >= 3 && phase <= 6;
    const next = (i + 1) % N;
    strip(
      posterior ? 'trachealis_muscle' : ridge ? 'tracheal_cartilages' : 'trachea_lumen',
      posterior ? '#b95050' : ridge ? '#e8968b' : '#d67470',
      [prev[i], prev[next]],
      [row[i], row[next]],
    );
  }
  prev = row;
}
// Two half rings share a curved sagittal ridge. No cap across either bronchus.
const bridge = seq(17, (i) =>
  prev[0]
    .clone()
    .lerp(prev[32], i / 16)
    .add(new V(0, -0.18 * Math.sin((Math.PI * i) / 16), 0)),
);
for (const s of [-1, 1]) {
  let last = [...seq(33, (i) => prev[(s * i + 64) % 64]), ...bridge.slice(1, -1).reverse()];
  for (let k = 1; k <= 24; k++) {
    const t = k / 24,
      ang = s === -1 ? 0.41 : 0.77,
      r = (s === -1 ? 0.31 : 0.266) + 0.009 * Math.cos(t * 10 * Math.PI);
    const row = seq(48, (i) => {
      const a = (tau * i) / 48,
        side = Math.sin(a) * r;
      return new V(
        s * (0.428 + t * Math.sin(ang) + side * Math.cos(ang)),
        -2.74 - t * Math.cos(ang) + side * Math.sin(ang),
        Math.cos(a) * r,
      );
    });
    const key = k === 1 ? 'carina_of_trachea' : 'main_bronchus';
    const next = k === 1 ? row.map((p, i) => last[i].clone().lerp(p, 0.43)) : row;
    strip(key, k === 1 ? '#da827d' : '#ce746d', closed(last), closed(next));
    last = next;
  }
}
// Outer thyroid shield and gland lie outside the airway wall.
for (const s of [-1, 1]) {
  let last;
  for (let k = 0; k <= 16; k++) {
    const a = (k / 16) * 2.26;
    const row = seq(
      10,
      (j) =>
        new V(s * Math.sin(a) * 0.58, 1.89 + (j / 9) * (0.67 - 0.17 * Math.exp(-a * 6)), Math.cos(a) * 0.566),
    );
    if (last) strip('thyroid_cartilage', '#b1a2a4', last, row);
    last = row;
  }
}
function ell(x, y, z, w, h, d) {
  return new SphereGeometry(1, 24, 14).scale(w, h, d).translate(x, y, z);
}
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
piece(
  'thyroid_gland',
  '#ac4a45',
  mergeGeometries([
    ell(0, 1.16, 0.58, 0.57, 0.135, 0.065),
    ...[-1, 1].map((s) => ell(s * 0.596, 1.22, 0.244, 0.19, 0.542, 0.315)),
  ]),
);
piece(
  'parathyroid_glands',
  '#f3bf72',
  mergeGeometries(
    [-1, 1].flatMap((s) => [0.98, 1.49].map((y) => ell(s * 0.623, y, -0.044, 0.055, 0.089, 0.04))),
  ),
);
finish();
await io.write(path + 'trachea.glb', doc);

const ph = await io.read(path + 'pharynx.glb'),
  root = ph.getRoot();
for (const node of root.listNodes())
  if (['epiglottis', '_inlet_collar', '_petiole'].includes(node.getName())) {
    const mesh = node.getMesh();
    node.dispose();
    mesh.dispose();
  }
for (const a of [...root.listAccessors(), ...root.listMaterials()])
  if (a.listParents().every((p) => p === root)) a.dispose();
const out = writer(ph);
// Anchor to the anterior rim of the existing oblique sleeve. Build the leaf in
// its open pose. The runtime inverts this rotation for a flush seal.
const inward = new V(0, 1, -0.35).normalize(),
  front = new V(0, 0.35, 1).normalize();
const hub = new V(0, -1.7, 0.45).addScaledVector(inward, 0.365);
const hinge = hub.clone().addScaledVector(front, 0.334);
const collar = seq(49, (i) =>
  hub
    .clone()
    .addScaledVector(front, 0.337 * Math.cos((i * tau) / 48))
    .add(new V(0.337 * Math.sin((i * tau) / 48), 0, 0)),
);
out.piece(
  '_inlet_collar',
  '#d67b75',
  new TubeGeometry(new CatmullRomCurve3(collar.slice(0, -1), true), 64, 0.044, 12, true),
);
// The petiole intersects both the leaf and anterior wall at every angle.
out.piece('_petiole', '#d77c76', ell(...hinge, 0.105, 0.093, 0.086));
const blade = ell(0, 0, 0, 0.375, 0.039, 0.377);
const pos = blade.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const a = new V().fromBufferAttribute(pos, i);
  // Taper only near the root, leaving overlap across the inlet.
  a.x *= 1 - 0.27 * MathUtils.smoothstep(a.z, 0.148, 0.365);
  a.y += 0.018 * (a.x / 0.375) ** 2;
  const p = hub
    .clone()
    .addScaledVector(front, a.z)
    .addScaledVector(inward, a.y + 0.044)
    .add(new V(a.x, 0, 0));
  p.sub(hinge)
    .applyAxisAngle(new V(1, 0, 0), 1.24)
    .add(hinge);
  pos.setXYZ(i, ...p);
}
blade.computeVertexNormals();
out.piece('epiglottis', '#ee9996', blade);
await io.write(path + 'pharynx.glb', ph);
