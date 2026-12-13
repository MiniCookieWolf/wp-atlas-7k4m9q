// Run after assets:zones. This procedural model supersedes the old imported shell.
// Patient right = -X, superior = +Y, anterior = +Z. Coordinates in zone units.
// Course of circulation: https://www.nhlbi.nih.gov/health/heart/blood-flow
import { Document, NodeIO } from '@gltf-transform/core';
import { Vector3 as V, Color, BufferGeometry, Float32BufferAttribute, CatmullRomCurve3 } from 'three';

const doc = new Document(),
  scene = doc.createScene('heart'),
  buffer = doc.createBuffer();
const parts = new Map(),
  tau = 2 * Math.PI,
  N = 48;
const red = '#b24b50',
  rose = '#bb636b',
  purple = '#914966',
  gold = '#f1bf79';
function part(name, color, drive = '') {
  if (!parts.has(name)) parts.set(name, { name, color, drive, p: [], d: [], indices: [] });
  return parts.get(name);
}
const vec = (a) => new V(...a);
function vertex(m, p, d = new V()) {
  m.p.push(...p);
  m.d.push(...d);
  return m.p.length / 3 - 1;
}
function join(m, a, b, skip = () => false, wrap = true) {
  for (let j = 0; j < a.length - (wrap ? 0 : 1); j++) {
    if (skip(j)) continue;
    const k = (j + 1) % a.length;
    m.indices.push(a[j], a[k], b[j], b[j], a[k], b[k]);
  }
}
const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const radial = (theta) => new V(Math.cos(theta), 0, Math.sin(theta));
const scale = (v, s) => v.clone().multiplyScalar(s);
function line(m, points, radii, deltas = [], n = 8) {
  let prev, axis;
  points.forEach((p, i) => {
    const t = points[Math.min(points.length - 1, i + 1)]
      .clone()
      .sub(points[Math.max(0, i - 1)])
      .normalize();
    axis ??= Math.abs(t.x) < 0.9 ? new V(1, 0, 0) : new V(0, 0, 1);
    axis.addScaledVector(t, -axis.dot(t)).normalize();
    const ring = list(n, (j) =>
      vertex(
        m,
        p.clone().addScaledVector(axis.clone().applyAxisAngle(t, (tau * j) / n), radii[i]),
        deltas[i],
      ),
    );
    if (prev) join(m, prev, ring);
    prev = ring;
  });
}
// Keep the first and last ring of every chamber fixed at its valve annulus.
// Cut branch openings out of the wall and extrude their actual rim vertices.
function chamber(m, rows, ports = []) {
  const rings = rows.map(([p, r, tilt, shrink = 0], i) => {
    const axis = new V(0, Math.sin(tilt), Math.cos(tilt));
    return list(N, (j) => {
      const a = (tau * j) / N;
      const relief = 1 + 0.013 * Math.sin(7 * a + i * 0.71) + 0.009 * Math.sin(13 * a - i * 0.37);
      const offset = scale(axis, Math.sin(a))
        .add(new V(Math.cos(a), 0, 0))
        .multiplyScalar(r * (i === 0 || i === rows.length - 1 ? 1 : relief));
      return vertex(m, p.clone().add(offset), scale(offset, -shrink));
    });
  });
  for (let i = 0; i < rows.length - 1; i++)
    join(m, rings[i], rings[i + 1], (j) => ports.some(([u, v, l, h]) => i >= u && i < v && j >= l && j < h));
  for (const [u, v, l, h, direction, length] of ports) {
    const rim = [];
    for (let j = l; j < h; j++) rim.push(rings[u][j]);
    for (let i = u; i < v; i++) rim.push(rings[i][h % N]);
    for (let j = h; j > l; j--) rim.push(rings[v][j % N]);
    for (let i = v; i > u; i--) rim.push(rings[i][l]);
    let prev = rim;
    for (const f of [0.28, 0.7, 1]) {
      const ring = rim.map((k) =>
        vertex(
          m,
          new V().fromArray(m.p, 3 * k).addScaledVector(direction, length * f),
          new V().fromArray(m.d, 3 * k).multiplyScalar(1 - f),
        ),
      );
      join(m, prev, ring);
      prev = ring;
    }
    join(
      m,
      prev,
      prev.map(() => prev[0]),
    );
  }
  return rings;
}
function valve(name, x, z, count, r, dir) {
  const av = dir < 0,
    m = part(name, av ? '#f5ba9c' : '#f4ccac', av ? 'av' : 'outflow');
  const anchors = [];
  for (let k = 0; k < count; k++) {
    let prev;
    for (let j = 0; j <= 6; j++) {
      const f = j / 6;
      const ring = list(17, (i) => {
        const a = (tau * (k + i / 16)) / count;
        const bulge = Math.sin((Math.PI * i) / 16);
        const p = new V(x, dir * f * (0.065 + 0.12 * (1 - f) * bulge), z).addScaledVector(
          radial(a),
          r * (1 - f),
        );
        const end = new V(x, dir * f * r * (0.71 + 0.2 * bulge), z).addScaledVector(
          radial(a),
          r * (1 - f * (0.13 + 0.14 * bulge)),
        );
        const d = end.sub(p);
        if (j === 5 && (i === 5 || i === 11)) anchors.push({ p, d, a });
        return vertex(m, p, d);
      });
      if (prev) join(m, prev, ring, undefined, false);
      prev = ring;
    }
  }
  return anchors;
}
for (const side of [-1, 1]) {
  const right = side < 0,
    x = side * 1.32,
    ox = side * 0.84,
    prefix = right ? 'right' : 'left',
    r = right ? 0.72 : 0.64;
  const atrium = part(prefix + '_atrium', right ? purple : rose, 'atrial');
  const rows = list(17, (i) => {
    const t = i / 16;
    return [
      new V(x, 2.8 * (1 - t), 0),
      i === 16 ? r : (right ? 0.5 : 0.19) + (right ? 0.67 : 0.94) * Math.sin(Math.PI * t) ** 0.68,
      0,
      0.12 * Math.sin(Math.PI * t),
    ];
  });
  // Inferior caval inlet and four posterior venous ostia, respectively.
  const ports = right
    ? [[10, 14, 21, 27, new V(-0.44, -0.9, 0), 1.65]]
    : [
        [5, 8, 30, 34],
        [5, 8, 38, 42],
        [9, 12, 30, 34],
        [9, 12, 38, 42],
      ].map((a) => [...a, new V(0, 0, -1), 1.1]);
  const rings = chamber(atrium, rows, ports);
  if (right)
    chamber(part('_superior_vena_cava', purple), [
      [new V(x, 3.7, 0), 0.47, 0],
      [new V(x, 2.8, 0), 0.5, 0],
    ]);
  else
    join(
      atrium,
      rings[0],
      rings[0].map(() => rings[0][0]),
    );
  if (right) {
    for (const [id, i, j] of [
      ['sinoatrial_node', 1, 18],
      ['atrioventricular_node', 14, 2],
    ]) {
      const p = new V().fromArray(atrium.p, 3 * rings[i][j]);
      line(
        part(id, gold, 'atrial'),
        [-0.17, 0, 0.17].map((y) => p.clone().add(new V(0, y, 0))),
        [0.025, 0.1, 0.025],
        Array(3).fill(new V().fromArray(atrium.d, 3 * rings[i][j])),
        14,
      );
    }
    for (let j = 14; j <= 26; j += 2) {
      const indices = rings.slice(3, 10).map((row) => row[j]);
      line(
        part('pectinate_muscles', '#c97885', 'atrial'),
        indices.map((k) => new V().fromArray(atrium.p, 3 * k)),
        [0.01, 0.045, 0.06, 0.05, 0.04, 0.03, 0.01],
        indices.map((k) => new V().fromArray(atrium.d, 3 * k)),
      );
    }
  }
  const anchors = valve(right ? 'tricuspid_valve' : 'mitral_valve', x, 0, right ? 3 : 2, r, -1);
  const vent = part(prefix + '_ventricle', right ? '#a65165' : red, 'ventricular');
  const vr = list(9, (i) => [
    new V(x, (-1.45 * i) / 8, 0),
    r + (1.07 - r) * Math.sin((i * Math.PI) / 16),
    0,
    0.18 * Math.sin((i * Math.PI) / 16),
  ]);
  for (let i = 1; i <= 20; i++) {
    const a = (Math.PI * i) / 20;
    vr.push([
      new V(side * (1.08 + 0.24 * Math.cos(a)), -1.45 - 1.2 * Math.sin(a), 1.2 * (1 - Math.cos(a))),
      1.07 - (0.45 * (1 - Math.cos(a))) / 2,
      a,
      0.19 - (0.08 * (1 - Math.cos(a))) / 2,
    ]);
  }
  for (let i = 1; i <= 8; i++)
    vr.push([new V(ox, -1.45 * (1 - i / 8), 2.4), 0.62 - (0.16 * i) / 8, Math.PI, 0.11 * (1 - i / 8)]);
  const wall = chamber(vent, vr);
  // Outer myocardium, with a thicker ventricular shell on the patient's left.
  chamber(
    part('_' + prefix + '_myocardium', '#8e3345', 'ventricular'),
    vr.map(([p, r, a, w], i) => [p, r + (right ? 0.09 : 0.21) * Math.sin((Math.PI * i) / 36), a, w]),
  );
  for (let j = 0; j < N; j += 3) {
    const indices = wall.slice(4, 26).map((row, i) => row[(j + Math.round(2 * Math.sin(i * 0.21)) + N) % N]);
    const points = indices.map((k) => new V().fromArray(vent.p, k * 3));
    const motion = indices.map((k) => new V().fromArray(vent.d, k * 3));
    line(
      part('trabeculae_carneae', '#c5686b', 'ventricular'),
      points,
      points.map((_, i) => 0.013 + 0.055 * Math.sin((Math.PI * i) / 21)),
      motion,
    );
    if (j % 9 === 0)
      line(
        part('purkinje_fibers', gold, 'ventricular'),
        points.map((p, i) => p.clone().addScaledVector(motion[i], 0.36)),
        points.map(() => 0.017),
        motion,
        5,
      );
  }
  const tips = [];
  for (let i = 0; i < (right ? 3 : 2); i++) {
    const a = (tau * (i + 0.5)) / (right ? 3 : 2),
      d = radial(a);
    const base = new V(x, -1.7, 0).addScaledVector(d, 1.05);
    const tip = new V(x, -0.98, 0).addScaledVector(d, 0.69);
    const delta = scale(d, -0.145);
    line(
      part('papillary_muscles', '#cf746c', 'ventricular'),
      [base, base.clone().lerp(tip, 0.68), tip, tip.clone().add(new V(0, 0.06, 0))],
      [0.21, 0.14, 0.08, 0.002],
      [delta, delta, delta, delta],
      14,
    );
    tips.push({ tip, delta });
  }
  const cords = part('chordae_tendineae', '#ffe0b1', 'av');
  // Each cusp shares tensile support with the adjacent papillary group.
  for (const [i, { p, d }] of anchors.entries()) {
    const { tip, delta } = tips[Math.ceil(i / 2) % tips.length];
    const start = cords.p.length;
    line(cords, [tip, p], [0.018, 0.011], [new V(), d], 6);
    cords.secondary ??= [];
    cords.secondary.push(...list(6, () => delta.toArray()).flat(), ...Array(18).fill(0));
    if (cords.secondary.length !== start + 36) throw Error('Chord registration');
  }
  valve(right ? 'pulmonary_valve' : 'aortic_valve', ox, 2.4, 3, 0.46, 1);
  const artery = part(right ? 'pulmonary_trunk' : 'ascending_aorta', right ? purple : red);
  const end = right ? 2.99 : 2.05;
  const root = list(13, (i) => [
    new V(ox, (end * i) / 12, 2.4),
    0.46 + 0.085 * Math.sin(Math.PI * Math.min(1, i / 5)),
    Math.PI,
  ]);
  chamber(
    artery,
    root,
    right ? [[8, 11, 21, 27, new V(-1, 0.15, 0), 1.2]] : [[1, 3, 10, 14, new V(0, 0, -1), 0.35]],
  );
  if (!right) {
    const arch = list(21, (i) => {
      const a = (Math.PI * i) / 20;
      return [new V(1.74 - 0.9 * Math.cos(a), 2.05 + 0.9 * Math.sin(a), 2.4), 0.46, Math.PI];
    });
    // Rotate the arch's ring basis around Z rather than around X.
    const m = part('aortic_arch', '#c35556');
    arch.push([new V(2.64, 0.86, 2.4), 0.46, Math.PI]);
    let prev;
    arch.forEach(([p, r], i) => {
      const a = (Math.min(i, 20) * Math.PI) / 20;
      const ring = list(N, (j) =>
        vertex(
          m,
          p
            .clone()
            .addScaledVector(new V(Math.cos(a), -Math.sin(a), 0), r * Math.cos((tau * j) / N))
            .add(new V(0, 0, -r * Math.sin((tau * j) / N))),
        ),
      );
      if (prev) join(m, prev, ring);
      prev = ring;
    });
    const coronary = part('coronary_arteries', '#da6961');
    const path = new CatmullRomCurve3(
      [
        [0.84, 0.34, 1.74],
        [0.65, 0.34, 1.35],
        [0.24, -0.25, 1.23],
        [0.15, -1.38, 1.27],
        [0.06, -2.48, 1.32],
      ].map(vec),
    ).getPoints(24);
    line(
      coronary,
      path,
      path.map((_, i) => 0.14 - (0.078 * i) / 24),
      [],
      14,
    );
    const start = path.at(-1);
    line(
      part('systemic_arteriole', '#ef8372'),
      [start, new V(0.04, -2.75, 1.32), new V(0.02, -2.87, 1.32)],
      [0.062, 0.046, 0.026],
    );
    for (let i = -3; i <= 3; i++) {
      line(
        part('capillary_bed', '#eb9b9e'),
        [
          new V(0.02, -2.87, 1.32),
          new V(0, -2.99, 1.32 + i * 0.11),
          new V(-0.04, -3.21, 1.32 + i * 0.09),
          new V(-0.05, -3.33, 1.32),
        ],
        [0.014, 0.014, 0.014, 0.014],
      );
    }
  }
}
// A biconcave disc, instanced as a stream at runtime.
const cell = part('erythrocytes', '#ed5246');
let prev;
for (const [r, y] of [
  [0, 0.011],
  [0.035, 0.017],
  [0.054, 0.025],
  [0.068, 0.015],
  [0.072, 0],
  [0.068, -0.015],
  [0.054, -0.025],
  [0.035, -0.017],
  [0, -0.011],
]) {
  const ring = list(14, (i) =>
    vertex(cell, new V(-1.62, 1.4 + y, 0).addScaledVector(radial((i * tau) / 14), r)),
  );
  if (prev) join(cell, prev, ring);
  prev = ring;
}
function attribute(type, array) {
  return doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
}
let triangles = 0;
for (const { name, color, p, d, drive, indices, secondary } of parts.values()) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const c = new Color(color);
  const mat = doc
    .createMaterial(name)
    .setDoubleSided(true)
    .setBaseColorFactor([...c, 1])
    .setEmissiveFactor(c.clone().multiplyScalar(0.16).toArray())
    .setRoughnessFactor(0.52);
  const prim = doc
    .createPrimitive()
    .setMaterial(mat)
    .setAttribute('POSITION', attribute('VEC3', g.attributes.position.array))
    .setAttribute('NORMAL', attribute('VEC3', g.attributes.normal.array))
    .setIndices(attribute('SCALAR', new Uint16Array(indices)));
  if (drive) prim.setAttribute('_MOTION', attribute('VEC3', new Float32Array(d)));
  if (secondary) prim.setAttribute('_TENSION', attribute('VEC3', new Float32Array(secondary)));
  const mesh = doc.createMesh(name).addPrimitive(prim);
  scene.addChild(
    doc
      .createNode(name)
      .setMesh(mesh)
      .setExtras({ drive, noCollide: name === 'erythrocytes' || name.endsWith('myocardium') }),
  );
  triangles += indices.length / 3;
}
await new NodeIO().write('public/models/linda/zones/heart.glb', doc);
console.log(parts.size, 'cardiac meshes,', triangles, 'triangles');
