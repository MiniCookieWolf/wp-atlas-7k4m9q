// V18. Run node tools/build-passages.mjs --raw after the two Blender exports.
// Without --raw, rebuild from the checked-in passage GLBs, including their original
// upper uterine wall and the duodenal wall cutout. No other zone is read or written.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { BufferAttribute, BufferGeometry, Vector3 as V } from 'three';
import assert from 'node:assert/strict';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});
const raw = process.argv.includes('--raw');
const tau = Math.PI * 2;
const ring = (fn, count = 48) => Array.from({ length: count }, (_, i) => fn((tau * i) / count, i));
const key = (p) => p.toArray().map(Math.fround).join(',');

function faces(node) {
  const p = node.getMesh().listPrimitives()[0],
    pos = p.getAttribute('POSITION');
  assert.equal(pos.getComponentType(), 5126, 'Run with --raw on first generation');
  const points = Array.from({ length: pos.getCount() }, (_, i) => new V(...pos.getElement(i, [])));
  const indices = p.getIndices().getArray(),
    out = [];
  for (let i = 0; i < indices.length; i += 3)
    out.push([points[indices[i]], points[indices[i + 1]], points[indices[i + 2]]]);
  return out;
}

function join(out, a, b) {
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length;
    out.push([a[i], a[j], b[i]], [b[i], a[j], b[j]]);
  }
}

// Shared coordinates are emitted as identical float32 values even across scanner IDs.
// Quantizing each mesh independently would reopen holes during peristalsis.
async function build(zone, generate) {
  const dest = 'public/models/linda/zones/' + zone + '.glb';
  const doc = await io.read(raw ? 'assets-src/export/zone_' + zone + '_raw.glb' : dest);
  const root = doc.getRoot(),
    buffer = root.listBuffers()[0];
  const nodes = Object.fromEntries(root.listNodes().map((n) => [n.getName(), n]));
  const parent = nodes['_zone_' + zone];
  function emit(name, triangles, material, tint) {
    let node = nodes[name];
    if (!node) {
      node = doc.createNode(name).setMesh(doc.createMesh(name));
      node.getMesh().addPrimitive(doc.createPrimitive());
      parent.addChild(node);
    }
    const prim = node.getMesh().listPrimitives()[0];
    const positions = [],
      indices = [],
      ids = new Map();
    for (const tri of triangles)
      for (const point of tri) {
        const k = key(point);
        if (!ids.has(k)) {
          ids.set(k, ids.size);
          positions.push(...point.toArray());
        }
        indices.push(ids.get(k));
      }
    const geo = new BufferGeometry()
      .setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
      .setIndex(indices);
    geo.computeVertexNormals();
    const attr = (array, type) => doc.createAccessor('', buffer).setType(type).setArray(array);
    for (const semantic of prim.listSemantics()) prim.setAttribute(semantic, null);
    prim
      .setIndices(attr(geo.index.array, 'SCALAR'))
      .setAttribute('POSITION', attr(geo.attributes.position.array, 'VEC3'))
      .setAttribute('NORMAL', attr(geo.attributes.normal.array, 'VEC3'));
    const mat =
      root.listMaterials().find((m) => m.getName() === material) ??
      doc.createMaterial(material).setDoubleSided(true).setRoughnessFactor(0.36).setMetallicFactor(0);
    if (tint) mat.setBaseColorFactor([...tint, 1]);
    prim.setMaterial(mat);
  }
  generate(nodes, emit);
  // Blender shares indices between meshes. Dispose only after all replacements.
  for (const a of root.listAccessors()) {
    if (a.listParents().every((p) => p === root)) a.dispose();
  }
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  return [dest, doc];
}

function reproductive(nodes, emit) {
  // Use the actual tilted inlet of the uterine cavity. Reclassify one continuous
  // patch of lining instead of placing a solid ellipsoid in the flight path.
  const cavity = faces(nodes.uterus);
  if (!raw) cavity.push(...faces(nodes.endometrium));
  const inlet = new Map(),
    body = [],
    lining = [];
  for (const tri of cavity) {
    for (const p of tri) if (Math.abs(p.y + 0.25 * p.z) < 1e-5) inlet.set(key(p), p);
    const [x, y, z] = tri
      .reduce((sum, p) => sum.add(p), new V())
      .multiplyScalar(1 / 3)
      .toArray();
    (y > 0.52 && y < 3 && z > y * 0.25 && Math.abs(x) < 0.16 + 0.23 * y ? lining : body).push(tri);
  }
  const rim = [...inlet.values()].sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
  assert.equal(rim.length, 48);
  emit('uterus', body, 'zone_rt_endometrium');
  emit('endometrium', lining, 'zone_rt_tube_folds');

  // Fitted outer muscular layer. Stop below the cornua to leave both tubal ostia clear.
  const muscle = [];
  let previous;
  for (let i = 0; i <= 30; i++) {
    const f = i / 30,
      y = 0.13 + 2.78 * f;
    const row = ring(
      (a) =>
        new V(
          (0.47 + 1.32 * f ** 1.3) * Math.cos(a),
          y,
          y * 0.25 + (0.49 + 0.31 * Math.sin(f * Math.PI * 0.65)) * Math.sin(a),
        ),
    );
    if (previous) join(muscle, row, previous);
    previous = row;
  }
  emit('myometrium', muscle, 'zone_rt_endometrium', [0.61, 0.27, 0.36]);

  // The pelvic floor must surround the canal rather than span the lumen.
  const floor = [];
  const band = ring(
    (b) =>
      ring(
        (a) =>
          new V(
            (2.53 + 1.01 * Math.cos(b)) * Math.cos(a),
            -4.4 + 0.37 * Math.sin(b),
            0.19 + (1.78 + 0.72 * Math.cos(b)) * Math.sin(a),
          ),
      ),
    20,
  );
  band.forEach((row, i) => join(floor, row, band[(i + 1) % band.length]));
  emit('pelvic_floor_muscles', floor, 'zone_rt_tube');

  const vault = [],
    external = [],
    canal = [],
    internal = [];
  const ellipse = (y, z, w, d) => ring((a) => new V(w * Math.cos(a), y, z + d * Math.sin(a)));
  previous = undefined;
  for (let i = 0; i <= 120; i++) {
    const t = i / 120,
      y = -10.2 + 7.45 * t,
      z = 1.6 - 1.47 * t - 0.65 * t ** 3;
    const fold = 0.046 * Math.cos(14 * y) ** 6 * Math.sin(Math.PI * t) ** 0.5;
    const row = ellipse(y, z, 1.3 - fold, 0.8 - fold - 0.09 * t ** 6);
    if (previous) join(vault, previous, row);
    previous = row;
  }
  // Recess around the ectocervix, rounded lip and a patent external os.
  for (const [y, z, w, d] of [
    [-2.61, -0.5, 1.21, 0.68],
    [-2.59, -0.47, 1.04, 0.62],
    [-2.68, -0.43, 0.89, 0.55],
    [-2.86, -0.4, 0.76, 0.48],
    [-2.96, -0.4, 0.59, 0.4],
    [-2.97, -0.4, 0.43, 0.31],
    [-2.91, -0.4, 0.31, 0.224],
    [-2.8, -0.4, 0.248, 0.183],
  ]) {
    const row = ellipse(y, z, w, d);
    join(w > 0.59 ? vault : external, previous, row);
    previous = row;
  }
  emit('vagina', vault, 'zone_rt_vagina');
  // Oblique folds taper into each opening. Interpolate polar angle so the
  // last row matches the Blender tube's non-uniform ellipse parameterization.
  const offset = Math.atan2(rim[0].z, rim[0].x);
  const shift = Math.round((offset / tau) * 48);
  const end = ring((_, i) => rim[(i - shift + 48) % 48]);
  for (let i = 1; i <= 64; i++) {
    const t = i / 64,
      y = -2.8 + 2.8 * t,
      z = -0.4 * (1 - t) + 0.05 * Math.sin(Math.PI * t);
    const row = ring((a, j) => {
      const ridge = 0.035 * Math.max(0, Math.cos(8 * a + 29 * t * Math.sign(Math.sin(a)))) ** 4;
      const bulge = Math.sin(Math.PI * t) * (0.175 - ridge);
      const p = new V((0.248 + bulge) * Math.cos(a), y, z + (0.183 + 0.042 * t + bulge) * Math.sin(a));
      return p.lerp(end[j].clone().add(new V(0, y, z)), t ** 8);
    });
    join(i < 7 ? external : i > 57 ? internal : canal, previous, row);
    previous = row;
  }
  emit('external_cervical_os', external, 'rt_external_os', [0.87, 0.47, 0.54]);
  emit('cervix_uteri', canal, 'zone_rt_cervix');
  emit('internal_cervical_os', internal, 'rt_internal_os', [0.84, 0.54, 0.61]);
}

function intestinal(nodes, emit) {
  const origin = new V(0.841, -0.139, -0.312);
  const axis = new V(0.077, -0.047, -0.779).sub(origin).normalize();
  const u = new V(0, 1, 0).cross(axis).normalize();
  const v = u.clone().cross(axis);
  const at = (axial, x, y) =>
    origin.clone().addScaledVector(axis, axial).addScaledVector(u, x).addScaledVector(v, y);
  const angle = (p) => {
    const q = p.clone().sub(origin);
    return Math.atan2(q.dot(v), q.dot(u));
  };
  const wall = [];
  for (const [name, mat] of [
    ['duodenum', 'zone_si_duodenum'],
    ['plicae_circulares', 'zone_si_plicae'],
  ]) {
    const keep = faces(nodes[name]).filter((tri) => !raw || tri.some((p) => p.distanceTo(origin) > 0.395));
    wall.push(...keep);
    emit(name, keep, mat);
  }
  // Trace boundary edges across both folds and duodenum. The new hood shares
  // every perimeter edge, including the steps where a circular fold meets it.
  const edges = new Map();
  for (const tri of wall)
    for (let i = 0; i < 3; i++) {
      const a = tri[i],
        b = tri[(i + 1) % 3];
      if (a.distanceTo(origin) > 0.46 || b.distanceTo(origin) > 0.46) continue;
      const k = [key(a), key(b)].sort().join(':');
      if (edges.has(k)) edges.delete(k);
      else edges.set(k, [a, b]);
    }
  const adjacent = new Map();
  for (const [a, b] of edges.values())
    for (const [p, q] of [
      [a, b],
      [b, a],
    ]) {
      if (!adjacent.has(key(p))) adjacent.set(key(p), []);
      adjacent.get(key(p)).push(q);
    }
  for (const list of adjacent.values()) assert.equal(list.length, 2, 'Invalid wall cut');
  const perimeter = [edges.values().next().value[0]];
  while (perimeter.length < edges.size) {
    const next = adjacent
      .get(key(perimeter.at(-1)))
      .find((q) => perimeter.length === 1 || key(q) !== key(perimeter.at(-2)));
    assert.notEqual(key(next), key(perimeter[0]), 'Multiple cut boundaries');
    perimeter.push(next);
  }
  const signedArea = perimeter.reduce(
    (sum, p, i) =>
      sum +
      p
        .clone()
        .sub(origin)
        .cross(perimeter[(i + 1) % perimeter.length].clone().sub(origin))
        .dot(axis),
    0,
  );
  if (signedArea > 0) perimeter.reverse();
  const start = perimeter.indexOf(
    perimeter.reduce((a, b) => (Math.abs(angle(a)) < Math.abs(angle(b)) ? a : b)),
  );
  const boundary = perimeter.slice(start).concat(perimeter.slice(0, start));
  const hood = [],
    ampulla = [],
    bile = [],
    pancreatic = [];
  // Transition from the irregular wall to a smooth 48-point section. Merge
  // rings by increasing angular distance, keeping every boundary vertex.
  const oval = (s, w, h, dy = 0, crest = 0, dx = 0) =>
    ring((a) => at(s - crest * Math.max(0, Math.sin(a)) ** 2, w * Math.cos(a) + dx, h * Math.sin(a) + dy));
  const lip = oval(-0.136, 0.249, 0.269, 0.006, 0.025);
  let i = 0,
    j = 0;
  while (i < boundary.length || j < 48) {
    const a = boundary[i % boundary.length],
      b = lip[j % 48];
    let theta = angle(boundary[(i + 1) % boundary.length]);
    if (theta < 0) theta += tau;
    if (i < boundary.length && (j === 48 || (i + 1 < boundary.length && theta < (tau * (j + 1)) / 48))) {
      hood.push([a, boundary[++i % boundary.length], b]);
    } else {
      hood.push([b, a, lip[++j % 48]]);
    }
  }
  let prev = lip;
  for (const row of [
    oval(-0.157, 0.226, 0.24, 0.006, 0.044),
    oval(-0.174, 0.203, 0.211, 0, 0.056),
    oval(-0.187, 0.176, 0.18, -0.009, 0.061),
    oval(-0.19, 0.151, 0.143, -0.019, 0.053),
    oval(-0.177, 0.127, 0.113, -0.025, 0.041),
    oval(-0.155, 0.11, 0.092, -0.03, 0.017),
    oval(-0.125, 0.102, 0.086, -0.029),
    oval(-0.085, 0.11, 0.096, -0.022),
  ]) {
    join(hood, prev, row);
    prev = row;
  }
  for (const row of [
    oval(-0.035, 0.125, 0.114, -0.012),
    oval(0.055, 0.163, 0.143),
    oval(0.14, 0.19, 0.167, 0, 0, 0.014),
    oval(0.24, 0.21, 0.181, 0, 0, 0.034),
  ]) {
    join(ampulla, prev, row);
    prev = row;
  }
  // Two daughter lumens share one dividing ridge, without a disc across either.
  const divider = Array.from({ length: 7 }, (_, k) => prev[8].clone().lerp(prev[40], (k + 1) / 8));
  let main = prev.slice(8, 41).concat([...divider].reverse());
  let side = prev.slice(40).concat(prev.slice(0, 9), divider);
  for (const [s, r, x] of [
    [0.29, 0.159, -0.009],
    [0.38, 0.174, -0.005],
    [0.54, 0.19, 0],
    [0.76, 0.2, 0],
    [0.92, 0.2, 0],
    [1.08, 0.2, 0],
    [1.42, 0.2, 0],
  ]) {
    const row = ring((a) => at(s, x + r * Math.cos(a + Math.PI / 5), r * Math.sin(a + Math.PI / 5)), 40);
    join(bile, main, row);
    main = row;
  }
  for (const [s, r, x] of [
    [0.29, 0.065, 0.224],
    [0.38, 0.076, 0.28],
    [0.51, 0.08, 0.37],
    [0.65, 0.08, 0.49],
  ]) {
    const row = ring(
      (a) => at(s, x + r * Math.cos(a - (2 * Math.PI) / 3), r * Math.sin(a - (2 * Math.PI) / 3)),
      24,
    );
    join(pancreatic, side, row);
    side = row;
  }
  // Limited teaching cutaway, no unconfigured portal beyond the side branch.
  side.forEach((p, k) => pancreatic.push([p, side[(k + 1) % side.length], at(0.69, 0.55, 0)]));
  emit('major_duodenal_papilla', hood, 'zone_si_papilla', [0.94, 0.56, 0.42]);
  emit('hepatopancreatic_ampulla', ampulla, 'si_ampulla', [0.87, 0.57, 0.27]);
  emit('_si_sleeve_biliary', bile, 'zone_si_bile_sleeve');
  emit('main_pancreatic_duct', pancreatic, 'si_pancreatic_duct', [0.94, 0.77, 0.54]);
}
const outputs = [await build('reproductive_tract', reproductive), await build('small_intestine', intestinal)];
for (const [file, doc] of outputs) {
  await io.write(file, doc);
  console.log('Built', file);
}
