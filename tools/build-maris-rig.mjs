// M13. Bake the preview's authored scale once, then work in exterior metres.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { dequantize, prune } from '@gltf-transform/functions';
import * as T from 'three';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { grid, oval, parts, tube } from './anatomy-surfaces.mjs';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
// `node tools/build-maris-rig.mjs` rigs the swimsuit preview into exterior.glb. `... clinic` rigs the base-body
// clinic mesh (tools/prepare-maris-preview.mjs clinic + build-maris-eyelids.mjs clinic) into clinic.glb.
const CLINIC = process.argv[2] === 'clinic';
const BLENDER = process.env.BLENDER ?? 'D:/Steam/steamapps/common/Blender/blender.exe';
const path = 'public/models/maris/',
  d = await io.read(CLINIC ? 'assets-src/models/maris/clinic-prepared.glb' : path + 'preview.glb');
await d.transform(dequantize());
const root = d.getRoot(),
  scene = root.listScenes()[0],
  buffer = root.listBuffers()[0];
const V = T.Vector3,
  { sin, cos, PI, abs, min, max } = Math,
  smooth = T.MathUtils.smoothstep,
  tau = 2 * PI;
const acc = (type, array) => d.createAccessor().setBuffer(buffer).setType(type).setArray(array);
const skin = d.createSkin('Maris'),
  bones = {},
  bind = [];
function bone(id, parent, x, y, z) {
  const point = new V(x, y, z),
    n = d.createNode(id).setTranslation(
      point
        .clone()
        .sub(bones[parent]?.point ?? new V())
        .toArray(),
    );
  (bones[parent]?.n ?? scene).addChild(n);
  bones[id] = { point, n, parent, i: skin.listJoints().length };
  skin.addJoint(n);
  bind.push(...new T.Matrix4().makeTranslation(-x, -y, -z).elements);
}
bone('hips', null, 0, 25, 2.5);
bone('spine', 'hips', 0, 29, 3.5);
bone('chest', 'spine', 0, 34, 4);
bone('neck', 'chest', 0, 38.5, 2.5);
bone('head', 'neck', 0, 44.5, 4.5);
bone('jaw', 'head', 0, 41.8, 5.55);
bone('uvula_01', 'head', 0, 41.35, 6.02);
bone('uvula_02', 'uvula_01', 0, 41.05, 6.02);
bone('hair_back', 'head', 0, 42, -0.3);
let parent = 'hips';
for (let i = 1; i <= 8; i++) {
  const name = 'tail_0' + i;
  bone(name, parent, 0, 26 - 2.3 * i, 2 - 1.46 * i);
  parent = name;
}
for (const side of ['L', 'R']) {
  const s = side === 'L' ? 1 : -1;
  bone('hair_' + side, 'head', s * 4, 43, 3);
  bone('fluke_' + side, parent, s * 1.2, 7, -10);
  for (const [key, p, x, y, z] of [
    ['shoulder', 'chest', 3.4, 35, 4],
    ['upper_arm', 'shoulder', 5.3, 34, 4],
    ['forearm', 'upper_arm', 6.9, 28, 4],
    ['hand', 'forearm', 8.1, 22, 4],
    ['thigh', 'hips', 2.6, 23, 3],
    ['shin', 'thigh', 2.8, 13, 3],
    ['foot', 'shin', 2.8, 3, 3],
  ])
    bone(key + '.' + side, ['hips', 'chest'].includes(p) ? p : p + '.' + side, s * x, y, z);
}
skin.setSkeleton(bones.hips.n).setInverseBindMatrices(acc('MAT4', new Float32Array(bind)));
function weights([x, y, z]) {
  const s = x > 0 ? 'L' : 'R',
    ax = abs(x);
  const chain = (pairs) => {
    for (let i = 1; i < pairs.length; i++)
      if (y < pairs[i][0]) return [pairs[i - 1][1], pairs[i][1], smooth(y, pairs[i - 1][0], pairs[i][0])];
    return [pairs.at(-1)[1]];
  };
  // The rear leg and flukes overlap in frontal projection. Blend at
  // the sacrum and use the actual gap between the shins and flukes.
  if (y < 25 && z < -0.65 && y > 2.9) {
    const tail = chain([
      [5, 'fluke_' + s],
      ...Array.from({ length: 8 }, (_, i) => [26 - 2.3 * (8 - i), 'tail_0' + (8 - i)]),
      [25, 'hips'],
    ]);
    return [...tail.slice(0, 2), tail[2] ?? 0, 1 - smooth(z, -2.4, -0.65)];
  }
  if (y > 34 && z < 1.6) return ['head', 'hair_back', 1 - smooth(y, 35, 43)];
  if (y > 35 && y < 42 && ax > 4.5) return ['head', 'hair_' + s, 1 - smooth(y, 36, 42)];
  if (ax > 5.3 && y < 35 && y > 17)
    return chain([
      [21, 'hand.' + s],
      [23, 'forearm.' + s],
      [27, 'forearm.' + s],
      [30, 'upper_arm.' + s],
      [33, 'shoulder.' + s],
      [35, 'chest'],
    ]);
  return chain([
    [2, 'foot.' + s],
    [4, 'shin.' + s],
    [12, 'shin.' + s],
    [15, 'thigh.' + s],
    [21, 'thigh.' + s],
    [25, 'hips'],
    [29, 'spine'],
    [34, 'chest'],
    [37, 'neck'],
    [39, 'head'],
  ]);
}
function rig(n, p, fn) {
  const J = [],
    W = [],
    a = p.getAttribute('POSITION');
  for (let i = 0; i < a.getCount(); i++) {
    const [u, v = u, w = 0, strength = 1] = fn(a.getElement(i, []));
    J.push(bones[u].i, bones[v].i, bones.hips.i, 0);
    W.push((1 - w) * strength, w * strength, 1 - strength, 0);
  }
  p.setAttribute('JOINTS_0', acc('VEC4', new Uint16Array(J))).setAttribute(
    'WEIGHTS_0',
    acc('VEC4', new Float32Array(W)),
  );
  n.setSkin(skin);
}
// Clinic body: Blender bone-heat weights (tools/maris-heat-weights.py) over the same skeleton. Each bone runs from
// its joint to the mean of its children; chain ends get an explicit tip. Jaw and uvula stay out (the jaw is a morph).
const TIPS = {
  head: [0, 49, 4.5],
  hair_back: [0, 35, -1.2],
  hair_L: [4.6, 37, 2.6],
  hair_R: [-4.6, 37, 2.6],
  'hand.L': [9.2, 18.5, 4],
  'hand.R': [-9.2, 18.5, 4],
  'foot.L': [2.8, 0.6, 6.2],
  'foot.R': [-2.8, 0.6, 6.2],
  fluke_L: [4.6, 4, -12],
  fluke_R: [-4.6, 4, -12],
  jaw: [0, 40.6, 8.6],
  uvula_02: [0, 40.7, 6.02],
};
function heatRig(n, p, fallback) {
  const list = Object.entries(bones).sort((a, b) => a[1].i - b[1].i);
  const tip = (name, b) => {
    if (TIPS[name]) return TIPS[name];
    const kids = list.filter(
      ([k, c]) => c.parent === name && !/^(jaw|uvula|hair|fluke|shoulder|thigh)/.test(k),
    );
    const pts = kids.length ? kids : list.filter(([, c]) => c.parent === name);
    return pts
      .reduce((m, [, c]) => m.add(c.point), new V())
      .divideScalar(pts.length)
      .toArray();
  };
  const dir = fs.mkdtempSync(join(tmpdir(), 'maris-heat-')),
    input = join(dir, 'in.json'),
    output = join(dir, 'out.bin');
  // glTF splits vertices along texture seams; weld them so bone heat sees one connected skin
  const src = p.getAttribute('POSITION').getArray(),
    weld = new Map(),
    slot = new Int32Array(src.length / 3),
    verts = [];
  for (let i = 0; i < slot.length; i++) {
    const key = [0, 1, 2].map((k) => Math.round(src[i * 3 + k] * 1e4)).join();
    if (!weld.has(key)) {
      weld.set(key, verts.length / 3);
      verts.push(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]);
    }
    slot[i] = weld.get(key);
  }
  fs.writeFileSync(
    input,
    JSON.stringify({
      verts,
      tris: Array.from(p.getIndices().getArray(), (j) => slot[j]),
      bones: list.map(([name, b]) => ({
        name,
        parent: b.parent,
        head: b.point.toArray(),
        tail: tip(name, b),
        deform: !/^(jaw|uvula)/.test(name),
      })),
    }),
  );
  const run = spawnSync(
    BLENDER,
    ['-b', '--factory-startup', '-P', 'tools/maris-heat-weights.py', '--', input, output],
    {
      encoding: 'utf8',
    },
  );
  const line = run.stdout?.split('\n').find((l) => l.startsWith('maris heat weights'));
  if (!line) throw Error('Blender heat weighting failed\n' + (run.stderr || run.stdout || run.error));
  console.log(line);
  const buf = fs.readFileSync(output),
    count = p.getAttribute('POSITION').getCount(),
    J = new Uint16Array(count * 4),
    W = new Float32Array(count * 4);
  if (!process.env.KEEP_HEAT) fs.rmSync(dir, { recursive: true, force: true });
  else console.log('heat files kept in', dir);
  const a = p.getAttribute('POSITION');
  for (let i = 0; i < count; i++) {
    // Keep the split lip locked to the head like the adjoining oral lining.
    const [x, y, z] = a.getElement(i, []);
    if (z > 5.4 && abs(x) < 3.65 && abs(y - lip(z)) < 0.12) {
      J[i * 4] = bones.head.i;
      W[i * 4] = 1;
      continue;
    }
    const o = slot[i] * 24;
    const w = [0, 1, 2, 3].map((k) => buf.readFloatLE(o + 8 + 4 * k));
    if (w[0] > 0) {
      for (let k = 0; k < 4; k++) {
        J[i * 4 + k] = buf.readUInt16LE(o + 2 * k);
        W[i * 4 + k] = w[k];
      }
      continue;
    }
    const [u, v = u, t = 0, strength = 1] = fallback(a.getElement(i, []));
    J.set([bones[u].i, bones[v].i, bones.hips.i, 0], i * 4);
    W.set([(1 - t) * strength, t * strength, 1 - strength, 0], i * 4);
  }
  p.setAttribute('JOINTS_0', acc('VEC4', J)).setAttribute('WEIGHTS_0', acc('VEC4', W));
  n.setSkin(skin);
}
const morphs = [];
function keys(n, p, names, arrays) {
  n.getMesh()
    .setExtras({ targetNames: names })
    .setWeights(names.map(() => 0));
  for (const [i, a] of arrays.entries())
    p.addTarget(d.createPrimitiveTarget(names[i]).setAttribute('POSITION', acc('VEC3', new Float32Array(a))));
  morphs.push([n, names]);
}
const lip = (z) => 40.54 + 1.24 * (1 - smooth(z, 5.45, 8.54)) + 0.12 * sin((z - 7) * 1.6);
const turn = (v) => {
  const [x, y, z] = v,
    a = 0.46 * smooth(z, 5.52, 7.3) * smooth(y, 38, 39.12),
    dy = y - 41.8,
    dz = z - 5.55;
  return [0, dy * (cos(a) - 1) - dz * sin(a), dy * sin(a) + dz * (cos(a) - 1)];
};
const cheekMotion = [];
const nodes = root.listNodes().filter((n) => n.getMesh());
for (const n of nodes) {
  const p = n.getMesh().listPrimitives()[0],
    isLid = n.getName() === '_maris_eyelids';
  const matrix = new T.Matrix4().fromArray(n.getWorldMatrix()),
    norm = new T.Matrix3().getNormalMatrix(matrix);
  n.getParentNode()?.removeChild(n);
  scene.addChild(n);
  n.setMatrix(new T.Matrix4().elements);
  const P = p.getAttribute('POSITION'),
    N = p.getAttribute('NORMAL'),
    uv = p.getAttribute('TEXCOORD_0');
  const verts = Array.from({ length: P.getCount() }, (_, i) => {
    const v = new V(...P.getElement(i, [])).applyMatrix4(matrix);
    return [
      ...v,
      ...new V(...N.getElement(i, [])).applyMatrix3(norm).normalize(),
      ...(uv?.getElement(i, []) ?? []),
    ];
  });
  if (isLid) {
    p.setAttribute(
      'POSITION',
      acc('VEC3', new Float32Array(verts.flatMap((v) => v.slice(0, 3)))),
    ).setAttribute('NORMAL', acc('VEC3', new Float32Array(verts.flatMap((v) => v.slice(3, 6)))));
    const delta = verts.flatMap(([x]) => [Math.sign(x) * 0.54, 0, 0.28]);
    p.setAttribute(
      'POSITION',
      acc('VEC3', new Float32Array(verts.flatMap((v) => v.slice(0, 3)).map((x, i) => x - delta[i]))),
    );
    keys(n, p, ['blink'], [delta]);
    rig(n, p, () => ['head']);
    continue;
  }
  n.setName('_maris_body');
  n.getMesh().setName(n.getName());
  const out = [],
    index = [],
    lookup = new Map(),
    jaw = [],
    chest = [],
    blink = [],
    vent = [];
  function emit(v, low) {
    const [x, y, z] = v,
      key = v.join(',') + low;
    if (lookup.has(key)) return lookup.get(key);
    const i = out.length;
    const drop = low ? 0.65 * smooth(y, 38.15, 39.25) * smooth(z, 6.7, 9.1) * smooth(lip(z) - y, 0, 0.29) : 0;
    out.push([x, y - drop, z, ...v.slice(3)]);
    lookup.set(key, i);
    jaw.push(...(low ? turn([x, y - drop, z]) : [0, 0, 0]));
    chest.push(0, 0, 0.12 * smooth(z, 4, 7) * smooth(y, 27, 31) * (1 - smooth(y, 33, 36)));
    // the clinic lids sit flush on the face, so the face must not move under them; the lid alone closes the eye
    blink.push(
      0,
      CLINIC
        ? 0
        : (43.56 - y) * 0.24 * Math.exp(-(((abs(x) - 3.52) ** 2 + (y - 43.56) ** 2 + (z - 5.3) ** 2) * 2.6)),
      0,
    );
    const a = x + 1.04,
      b = z - 8.38;
    vent.push(0, -0.21 * Math.exp(-a * a * 1.8 - b * b * 5) * smooth(y, 47, 48), 0);
    return i;
  }
  const indices = p.getIndices().getArray();
  // Split only triangles straddling the lip line. Duplicate the seam with
  // interpolated UVs so the original painted smile closes exactly.
  for (let i = 0; i < indices.length; i += 3) {
    const tri = Array.from(indices.slice(i, i + 3), (j) => verts[j]);
    const signed = tri.map((v) => v[1] - lip(v[2]));
    const split =
      tri.some((v) => v[2] > 5.52 && abs(v[0]) < 3.7) && Math.max(...signed) > 0 && Math.min(...signed) < 0;
    if (!split) {
      index.push(...tri.map((v) => emit(v, v[1] > 38 && v[1] < lip(v[2]) && abs(v[0]) < 3.75)));
      continue;
    }
    const edge = [];
    for (const low of [false, true]) {
      const poly = [];
      for (let j = 0; j < 3; j++) {
        const k = (j + 1) % 3;
        if (signed[j] < 0 === low) poly.push(emit(tri[j], low));
        if (signed[j] < 0 !== signed[k] < 0) {
          const t = signed[j] / (signed[j] - signed[k]),
            v = tri[j].map((x, h) => x + (tri[k][h] - x) * t);
          poly.push(emit(v, low));
          if (!low) edge.push(v);
        }
      }
      for (let j = 2; j < poly.length; j++) index.push(poly[0], poly[j - 1], poly[j]);
    }
    if (edge.length !== 2 || edge.some((v) => v[2] < 5.48)) continue;
    if (CLINIC) {
      // Both surfaces must converge on a single height at the hinge.
      // Carrying the height of each lip sample inward creates a folded fan.
      const lining = (u, t, low) => {
        const [x, y, z] = edge[u],
          depth = z + (5.55 - z) * t;
        const rise = low ? 40.02 - lip(depth) : 0.36;
        const h = lip(depth) + (y - lip(z)) * (1 - t) + rise * smooth(t, 0, 0.41);
        return new V(x * (1 - t), h, depth);
      };
      for (const low of [false, true]) {
        grid(
          low ? '_maris_oral_floor' : '_maris_mouth_interior',
          low ? '#a45061' : '#a55968',
          1,
          18,
          (u, t) => [lining(u, t, low), 0.78 - 0.68 * smooth(t, 0.18, 1)],
        );
      }
      // Close the corners at the actual cut edges. The outer folds roll
      // inward towards the buccal walls as the jaw opens.
      if (edge.some((v) => v[2] < 7.42)) {
        grid('_maris_cheeks', '#984d60', 1, 8, (u, v) => {
          const [x, y, z] = edge[u];
          const fold = sin(PI * v) * smooth(z, 5.52, 6.95);
          const [dx, dy, dz] = turn([x, y, z]);
          cheekMotion.push(dx - Math.sign(x) * 0.37 * fold, dy * v, dz * v - 0.24 * fold);
          return [new V(x - Math.sign(x) * 0.04 * fold, y, z), 0.42 + 0.2 * fold];
        });
      }
      continue;
    }
    for (const low of [false, true]) {
      grid(low ? '_maris_oral_floor' : '_maris_mouth_interior', low ? '#a24f61' : '#a95d6d', 1, 6, (u, t) => {
        const [x, y, z] = edge[u],
          v = new V(x * (1 - t), y + (low ? -0.29 : 0.33) * sin(t * 1.57), z + (5.55 - z) * t);
        return [v, 0.62 + 0.26 * sin(t * PI)];
      });
    }
  }
  for (const [key, start, count] of [
    ['POSITION', 0, 3],
    ['NORMAL', 3, 3],
    ['TEXCOORD_0', 6, 2],
  ])
    p.setAttribute(
      key,
      acc('VEC' + count, new Float32Array(out.flatMap((v) => v.slice(start, start + count)))),
    );
  p.setIndices(acc('SCALAR', new Uint32Array(index)));
  if (CLINIC) heatRig(n, p, weights);
  else rig(n, p, weights);
  keys(n, p, ['jaw_open', 'breathe', 'blink', 'blowhole_open'], [jaw, chest, blink, vent]);
}
const rod = (name, col, points, r) => tube(null, points, [[1, name, col, r, 0.008]], 14, 8);
// Root the arcades in the gum ridges, inside the taper of the clinical snout.
const arcade = (t) => (CLINIC ? 1.52 - 0.73 * t * t : 1.6 - 0.66 * t * t);
if (CLINIC) {
  oval('_maris_pharynx', '#2b0c1d', [0, 40.91, 5.53], [2.67, 1.4, 0.3]);
}
for (const s of [-1, 1]) {
  if (CLINIC) {
    // Continuous buccal wall. Blend the jaw displacement up to the
    // stationary palate, returning the rear edge behind the pillars.
    grid('_maris_cheeks', '#8d445a', 32, 14, (u, v) => {
      const z = 5.53 + 2.2 * u;
      const x = 1.12 + 0.8 * smooth(u, 0, 0.45) + 0.24 * smooth(u, 0.64, 1);
      const height = 1 - smooth(u, 0.7, 1);
      const bottom = lip(z) - (lip(z) - 40.22 - 0.2 * smooth(u, 0, 0.55)) * height;
      const top = lip(z) + 0.42 * height;
      const point = new V(s * (x + 0.09 * sin(PI * v) * height), top + (bottom - top) * v, z);
      cheekMotion.push(...turn([point.x, bottom, z]).map((d) => d * v));
      return [point, (0.23 + 0.36 * sin(PI * v)) * (0.4 + 0.6 * u)];
    });
    // Rounded alveolar process under the lower arcade.
    grid('_maris_mandible', '#a45162', 36, 12, (t, v) => {
      const z = 6.32 + 2.76 * t;
      const width = 0.1 + 0.12 * sin(v * PI);
      const y = lip(z) - 0.2;
      return [
        new V(s * arcade(t) + width * cos(v * PI), y - (y - 39.87) * sin(v * PI), z),
        0.64 - 0.4 * sin(v * PI),
      ];
    });
  }
  for (let j = 0; j < 19; j++) {
    const t = j / 19,
      z = 6.36 + 2.67 * t,
      x = s * arcade(t),
      y = lip(z);
    for (const up of [false, true]) {
      const h = up ? 1 : -1;
      grid(up ? '_maris_upper_teeth' : '_maris_lower_teeth', '#fff0d2', 10, 5, (u, v) => [
        new V(
          x + (up ? s * (CLINIC ? 0.075 : 0.148) : 0) + 0.063 * cos(tau * u) * (1 - v * (CLINIC ? 1 : 0.78)),
          y + h * (CLINIC ? 0.23 - 0.36 * v : 0.14 - 0.32 * v),
          z + 0.061 * sin(tau * u) * (1 - v * (CLINIC ? 1 : 0.78)) + (up ? 0.07 : 0),
        ),
        0.84 + 0.15 * v,
      ]);
      if (up) ovalSocket(x, y, z);
    }
  }
  function ovalSocket(x, y, z) {
    grid('_maris_sockets', '#864556', 8, 3, (u, v) => [
      new V(x + 0.09 * cos(tau * u), y + 0.14 + v * 0.06, z + 0.09 * sin(tau * u)),
    ]);
  }
  for (const h of [-1, 1])
    rod(
      h === 1 ? '_maris_maxilla' : '_maris_mandible',
      '#bb6c79',
      Array.from({ length: 14 }, (_, i) => {
        const t = i / 13,
          z = 6.36 + 2.67 * t;
        return [s * arcade(t), lip(z) + h * 0.21, z];
      }),
      0.15,
    );
  rod(
    '_maris_pillars',
    '#a55066',
    [
      [s * 0.49, 41.57, 6.01],
      [s * 1.52, 41.49, 6.2],
      [s * 1.65, 40.99, 6.47],
    ],
    0.18,
  );
}
for (let j = 0; j < 8; j++) {
  const z = 6.5 + j * 0.325;
  rod(
    '_maris_rugae',
    '#c27a87',
    [
      [CLINIC ? -arcade(j / 8) : -1.5, lip(z) + 0.3, z],
      [0, lip(z) + 0.31, z + 0.13],
      [CLINIC ? arcade(j / 8) : 1.5, lip(z) + 0.3, z],
    ],
    0.054,
  );
}
oval('_maris_soft_palate', '#ac516b', [0, 41.58, 6.04], [1.58, 0.26, 0.54]);
oval('_maris_uvula', '#b8586e', [0, CLINIC ? 41.05 : 41, 6.02], [0.135, CLINIC ? 0.45 : 0.395, 0.14]);
grid('_maris_tongue', '#bc6279', 32, 32, (u, v) => {
  if (CLINIC) {
    const taper = Math.sqrt(1 - v ** 5);
    const x = (1.29 - 0.65 * v * v) * taper * sin(u * tau);
    const y = 40.08 + 0.28 * (1 - v) ** 2 + taper * (0.21 * cos(u * tau) - 0.045 * Math.exp(-x * x * 14));
    return [new V(x, y, 5.66 + 3.46 * v), 0.24 + 0.55 * v + 0.12 * cos(u * tau)];
  }
  const z = 6.38 + 2.72 * v,
    x = 1.33 * sin(u * tau) * (1 - 0.43 * v * v);
  return [
    new V(x, lip(z) - 0.21 + 0.22 * cos(u * tau) - 0.075 * Math.exp(-x * x * 10), z),
    0.82 + 0.12 * cos(u * tau),
  ];
});
// S valve on the exposed crown. A dark recessed lining sits below two mobile lips.
const body = scene
  .listChildren()
  .find((n) => n.getName() === '_maris_body')
  .getMesh()
  .listPrimitives()[0];
const surf = new T.Mesh(
  new T.BufferGeometry()
    .setAttribute('position', new T.BufferAttribute(body.getAttribute('POSITION').getArray(), 3))
    .setIndex(new T.BufferAttribute(body.getIndices().getArray(), 1)),
  new T.MeshBasicMaterial({ side: T.DoubleSide }),
);
const valve = [];
for (let j = 0; j <= 36; j++) {
  const u = j / 36,
    x = -1.04 + 1.82 * (u - 0.5),
    z = 8.38 + 0.14 * sin(tau * u);
  const hit = new T.Raycaster(new V(x, 54, z), new V(0, -1, 0)).intersectObject(surf)[0];
  valve.push([x, hit.point.y, z]);
}
console.log('valve', valve[18]);
for (const s of [-1, 1])
  grid('_maris_blowhole', '#46536b', 36, 9, (u, v, i) => {
    const [x, y, z] = valve[i];
    return [
      new V(x, y + 0.038 + sin(pi(v)) * 0.065, z + s * (0.012 + 0.24 * v) * sin(PI * u)),
      0.32 + v * 0.67,
    ];
  });
function pi(x) {
  return PI * x;
}
grid('_maris_airway', '#211b32', 36, 2, (u, v, i) => {
  const [x, y, z] = valve[i];
  return [new V(x, y + 0.021, z + (v - 0.5) * 0.66 * sin(PI * u))];
});
for (const [name, { p, c, indices }] of parts) {
  const g = new T.BufferGeometry()
    .setAttribute('position', new T.Float32BufferAttribute(p, 3))
    .setIndex(indices);
  // The corner strips fold almost flat in bind pose. Compute their
  // shading at the clinical resting aperture to avoid inverted highlights.
  if (name === '_maris_cheeks') {
    const bind = g.getAttribute('position');
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        p.map((x, i) => x + 0.72 * cheekMotion[i]),
        3,
      ),
    );
    g.computeVertexNormals();
    g.setAttribute('position', bind);
  } else g.computeVertexNormals();
  const pr = d
    .createPrimitive()
    .setAttribute('POSITION', acc('VEC3', g.attributes.position.array))
    .setAttribute('COLOR_0', acc('VEC3', new Uint8Array(c)).setNormalized(true))
    .setAttribute('NORMAL', acc('VEC3', g.attributes.normal.array))
    .setIndices(acc('SCALAR', g.index.array))
    .setMaterial(
      d
        .createMaterial(name)
        .setDoubleSided(true)
        .setMetallicFactor(0)
        .setRoughnessFactor(CLINIC && name === '_maris_pharynx' ? 1 : 0.52),
    );
  const n = d.createNode(name).setMesh(d.createMesh(name).addPrimitive(pr));
  scene.addChild(n);
  const low = ['_maris_oral_floor', '_maris_tongue', '_maris_lower_teeth', '_maris_mandible'].includes(name);
  rig(n, pr, ([, y]) =>
    name === '_maris_uvula'
      ? ['uvula_02', 'uvula_01', smooth(y, 40.94, 41.24)]
      : [low && !CLINIC && name !== '_maris_oral_floor' ? 'jaw' : 'head'],
  );
  if (name === '_maris_oral_floor' || (CLINIC && low))
    keys(
      n,
      pr,
      ['jaw_open'],
      [Array.from({ length: p.length / 3 }, (_, i) => turn(p.slice(i * 3, i * 3 + 3))).flat()],
    );
  if (name === '_maris_cheeks') keys(n, pr, ['jaw_open'], [cheekMotion]);
  if (name === '_maris_blowhole')
    keys(
      n,
      pr,
      ['blowhole_open'],
      [
        p.map((_, i) =>
          i % 3 === 2 ? (i / 3 < 370 ? -1 : 1) * 0.21 * sin(PI * ((Math.floor(i / 3) % 37) / 36)) : 0,
        ),
      ],
    );
}
for (const mode of ['beach_relax', 'beach_sleep', 'ocean_hunt', 'walk', 'clinic']) {
  const swim = mode === 'ocean_hunt',
    sleep = mode === 'beach_sleep',
    walk = mode === 'walk',
    clinic = mode === 'clinic',
    duration = walk ? 2.4 : swim ? 6 : sleep ? 30 : 20;
  const clip = d.createAnimation('pose_' + mode),
    times = Array.from({ length: 121 }, (_, i) => (duration * i) / 120),
    input = acc('SCALAR', new Float32Array(times));
  const add = (n, path, values) => {
    const sampler = d
      .createAnimationSampler()
      .setInput(input)
      .setOutput(acc(path === 'weights' ? 'SCALAR' : 'VEC4', new Float32Array(values)));
    clip
      .addSampler(sampler)
      .addChannel(d.createAnimationChannel().setSampler(sampler).setTargetNode(n).setTargetPath(path));
  };
  const mouth = (t) =>
    clinic
      ? 0.72 + 0.06 * cos((tau * t) / duration)
      : sleep
        ? 0.03
        : walk
          ? 0.05
          : 0.04 + 0.92 * Math.max(0, cos((tau * t) / duration)) ** 6;
  const values = (t) => ({
    jaw_open: mouth(t),
    breathe: swim ? 0 : 0.5 + 0.5 * sin((t * tau) / duration),
    blowhole_open: swim ? 0 : clinic ? 0.85 : walk ? 0.08 : Math.max(0, cos((t * tau) / duration)) ** 4,
    blink: sleep ? 1 : Math.max(0, 1 - Math.abs((t % 5) - 4.5) * 6),
  });
  for (const [n, names] of morphs)
    add(
      n,
      'weights',
      times.flatMap((t) => names.map((k) => values(t)[k])),
    );
  for (const [key, { n }] of Object.entries(bones)) {
    if (
      !/^(hips|spine|chest|neck|head|jaw|tail_|fluke_|hair_|upper_arm|forearm|thigh|shin|foot|uvula_)/.test(
        key,
      )
    )
      continue;
    add(
      n,
      'rotation',
      times.flatMap((t) => {
        const phase = (t * tau) / duration;
        const sideL = key.endsWith('.L') || key.endsWith('_L');
        const s = sideL ? 1 : -1;
        const gait = sideL ? phase : phase + PI;
        let angle = 0;
        if (key === 'jaw') angle = 0.46 * mouth(t);
        if (key === 'chest' && mode === 'beach_relax') angle = 0.085;
        if (walk) {
          if (key === 'hips') {
            return new T.Quaternion()
              .setFromEuler(new T.Euler(0, 0.06 * sin(phase), 0.035 * sin(phase)))
              .toArray();
          }
          if (key === 'spine' || key === 'chest') {
            return new T.Quaternion()
              .setFromEuler(new T.Euler(0.03, -0.05 * sin(phase), -0.025 * sin(phase)))
              .toArray();
          }
          if (key.startsWith('thigh.')) angle = 0.34 * sin(gait);
          if (key.startsWith('shin.')) angle = max(0, -sin(gait - 0.55)) * 0.48;
          if (key.startsWith('foot.')) angle = -0.14 * sin(gait);
          if (key.startsWith('upper_arm.')) {
            return new T.Quaternion().setFromEuler(new T.Euler(-0.28 * sin(gait), 0, s * 0.12)).toArray();
          }
          if (key.startsWith('forearm.')) angle = -0.26 - 0.14 * max(0, sin(gait));
          if (key.startsWith('tail_')) {
            const idx = Number(key.at(-1));
            const lift = idx <= 3 ? 0.18 : 0.04;
            return new T.Quaternion()
              .setFromEuler(new T.Euler(lift + 0.03 * sin(phase), 0.06 * sin(phase - idx * 0.35), 0))
              .toArray();
          }
          if (key.startsWith('fluke')) {
            return new T.Quaternion().setFromEuler(new T.Euler(0.08 * sin(phase - 1.5), 0, 0)).toArray();
          }
          if (key.startsWith('hair_')) angle = 0.04 * sin(phase * 2 + 0.4);
          if (key.startsWith('uvula_')) angle = 0.08 * sin(phase * 3);
          return new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), angle).toArray();
        }
        // Fan the resting tail to the side instead of driving it through the sand.
        if (!swim && ['tail_01', 'tail_02', 'tail_03'].includes(key)) {
          return new T.Quaternion().setFromEuler(new T.Euler(-0.146, -0.223, 0.075)).toArray();
        }
        if (swim && key.startsWith('tail_')) angle = 0.077 * sin(phase * 2 - Number(key.at(-1)) * 0.52);
        if (swim && key.startsWith('fluke')) angle = 0.18 * sin(phase * 2 - 4.9);
        if (swim && key.startsWith('upper_arm')) angle = 0.14 * sin(phase * 2);
        if (swim && key.startsWith('forearm.')) angle = -0.12 + 0.08 * sin(phase * 2 + 0.5);
        if (swim && key.startsWith('thigh.')) angle = 0.08 * sin(phase * 2 - 0.8);
        if (swim && key.startsWith('shin.')) angle = 0.14 + 0.08 * sin(phase * 2 - 1.3);
        if (swim && key.startsWith('foot.')) angle = 0.38 + 0.06 * sin(phase * 2 - 1.6);
        if (swim && key.startsWith('hair_')) angle = 0.048 * sin(phase * 2 + 0.6);
        if (key.startsWith('uvula_')) angle = 0.08 * sin(phase * 3);
        return new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), angle).toArray();
      }),
    );
  }
}
await d.transform(prune());
await io.write(path + (CLINIC ? 'clinic.glb' : 'exterior.glb'), d);
