import * as T from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
const { sin, cos, PI: pi } = Math,
  tau = 2 * pi,
  V = T.Vector3;
const rails = {},
  path = 'public/models/linda/zones/';
let parts = new Map();
function grid(id, color, m, n, point, skip = () => false) {
  if (!parts.has(id)) parts.set(id, { p: [], c: [], indices: [] });
  const { p, c, indices } = parts.get(id),
    start = p.length / 3,
    base = new T.Color(color);
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= m; i++) {
      const [v, l = 1, shade = base] = point(i / m, j / n, i, j);
      p.push(...v);
      c.push(...shade.toArray().map((x) => Math.round(255 * T.MathUtils.clamp(l * x, 0, 1))));
      const a = start + j * (m + 1) + i,
        b = a + m + 1;
      if (i < m && j < n && !skip(i, j)) indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
}
function oval(id, color, center, size, turn = 0, cut = 1) {
  grid(id, color, 28, 16, (u, v) => {
    const a = tau * ((1 - cut) / 2 + cut * u) + pi / 2,
      b = (v - 0.5) * pi;
    const p = new V(size[0] * cos(a) * cos(b), size[1] * sin(b), size[2] * sin(a) * cos(b));
    if (id.includes('kidney'))
      p.x +=
        Math.sign(center[0]) *
        size[0] *
        0.39 *
        Math.exp(-13 * sin(b) ** 2) *
        Math.max(0, -cos(a) * Math.sign(center[0]));
    return [
      p.applyAxisAngle(new V(0, 0, 1), turn).add(new V(...center)),
      0.89 + 0.075 * cos(a * 7) * cos(b * 12) + 0.07 * sin(b),
    ];
  });
}
function tube(key, pts, sections, steps = 160, sides = 24) {
  const curve = new T.CatmullRomCurve3(pts.map((p) => new V(...p)));
  const frames = curve.computeFrenetFrames(steps, false);
  const vs = curve.getSpacedPoints(steps);
  if (key) rails[key] = vs.map((v) => v.toArray().map((x) => +x.toFixed(5)));
  let first = 0,
    r0 = sections[0][3];
  for (const [stop, id, color, r, fold = 0.024] of sections) {
    const end = Math.round(stop * steps);
    grid(id, color, sides, end - first, (u, v, i, j) => {
      const k = first + j,
        a = tau * u,
        t = k / steps,
        b = frames.binormals[k],
        n = frames.normals[k];

      const ridge = sin(a * 7 + 9 * t) + 0.3 * cos(14 * a + 18 * t);
      const detail = sin(13 * a + cos(72 * t)) * cos(370 * t);
      const rr =
        T.MathUtils.lerp(r0, r, T.MathUtils.smoothstep(v, 0, 1)) * (1 + fold * ridge + 0.012 * detail);
      return [
        vs[k]
          .clone()
          .addScaledVector(n, rr * cos(a))
          .addScaledVector(b, rr * sin(a)),
        0.88 + 0.09 * ridge + 0.085 * detail + 0.046 * sin(19 * a + sin(t * 141)),
      ];
    });
    if (id === 'proximal_convoluted_tubule') {
      for (let k = first + 1; k < end; k++)
        for (let i = 0; i < 14; i++) {
          const a = (tau * (i + 0.4 * sin(k * 4))) / 14,
            rr = T.MathUtils.lerp(r0, r, (k - first) / (end - first));
          const axis = frames.normals[k]
            .clone()
            .multiplyScalar(cos(a))
            .addScaledVector(frames.binormals[k], sin(a));
          const mid = vs[k].clone().addScaledVector(axis, rr);
          const side = new V().crossVectors(axis, frames.tangents[k]);
          grid(id, '#ffce91', 5, 1, (u, v) => [
            mid
              .clone()
              .addScaledVector(axis, 0.07 - v * 0.17)
              .addScaledVector(side, 0.032 * cos(tau * u) * (1 - v))
              .addScaledVector(frames.tangents[k], 0.032 * sin(tau * u) * (1 - v)),
          ]);
        }
    }
    first = end;
    r0 = r;
  }
}
async function save(id, folder = path, translucent = []) {
  const d = new Document(),
    buf = d.createBuffer(),
    scene = d.createScene(),
    attr = (t, a) => d.createAccessor().setBuffer(buf).setType(t).setArray(a);
  let total = 0;
  for (const [name, { p, c, indices }] of parts) {
    const g = new T.BufferGeometry()
      .setAttribute('position', new T.Float32BufferAttribute(p, 3))
      .setIndex(indices);
    g.computeVertexNormals();
    const mat = d.createMaterial(name).setDoubleSided(true).setMetallicFactor(0).setRoughnessFactor(0.52);
    if (
      [
        'bowman_capsule',
        'loop_of_henle_descending_thin',
        'loop_of_henle_ascending_thin',
        'glomerular_filtration_barrier',
      ].includes(name) ||
      translucent.includes(name)
    )
      mat.setAlphaMode('BLEND').setBaseColorFactor([1, 1, 1, 0.56]);
    const prim = d
      .createPrimitive()
      .setMaterial(mat)
      .setAttribute('POSITION', attr('VEC3', g.attributes.position.array))
      .setAttribute('NORMAL', attr('VEC3', g.attributes.normal.array))
      .setAttribute('COLOR_0', attr('VEC3', new Uint8Array(c)).setNormalized(true))
      .setIndices(attr('SCALAR', g.index.array));
    scene.addChild(d.createNode(name).setMesh(d.createMesh(name).addPrimitive(prim)));
    total += indices.length / 3;
  }
  await new NodeIO().write(folder + id + '.glb', d);
  console.log(id, parts.size, total);
  parts = new Map();
}
export { parts, rails, grid, oval, tube, save };
