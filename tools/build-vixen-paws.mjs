import { bindTripo } from './vixen-skin.mjs';
// V25. Rebuild only the Classic paws on the original Tripo rig.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import * as T from 'three';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const V = T.Vector3,
  C = T.Color,
  tau = Math.PI * 2;
const X = new V(1, 0, 0),
  Z = new V(0, 0, 1);
const at = (x, y, z) => new V(x, y, z);
const fur = '#826f79',
  shadow = '#514650',
  pad = '#372f39',
  coal = '#282630';
{
  const d = await io.read('assets-src/models/vixen/rig-base.glb'),
    r = d.getRoot(),
    scene = r.listScenes()[0],
    buf = r.listBuffers()[0];
  const node = (name) => r.listNodes().find((n) => n.getName() === name);
  const body = node('_vixen_body'),
    joints = body.getSkin().listJoints();
  const attr = (type, a) => d.createAccessor().setBuffer(buf).setType(type).setArray(a);
  const skin = d.createSkin();
  joints.forEach((n) => skin.addJoint(n));
  skin.setInverseBindMatrices(
    attr(
      'MAT4',
      new Float32Array(
        joints.flatMap((n) => new T.Matrix4().fromArray(n.getWorldMatrix()).invert().elements),
      ),
    ),
  );
  const joint = (name) => {
    const i = joints.findIndex((n) => n.getName() === name);
    if (i < 0) throw Error(name);
    return i;
  };
  {
    // The Tripo hands are six separately segmented chunks. Keep the cuffs and forearms.
    for (const p of body.getMesh().listPrimitives())
      if (/^tripo_part_(13|15|19|20|24|25)_/.test(p.getMaterial().getName()))
        body.getMesh().removePrimitive(p);
  }
  let points = [],
    colors = [],
    indices = [],
    bones = [],
    weights = [],
    bind = 'head',
    morph = [],
    mapper = null;
  function vertex(p, color) {
    const i = points.length / 3;
    points.push(...p.clone().multiplyScalar(0.001));
    const shade = color instanceof C ? color : new C(color);
    colors.push(...shade.toArray().map((v) => Math.min(255, Math.round(v * 255))));
    const [a, b, t] = typeof bind === 'function' ? bind(p) : [bind, bind, 0];
    bones.push(joint(a), joint(b), 0, 0);
    weights.push(1 - t, t, 0, 0);
    if (mapper) morph.push(...mapper(p).sub(p).multiplyScalar(0.001));
    return i;
  }
  function emit(name) {
    const geo = new T.BufferGeometry()
      .setAttribute('position', new T.Float32BufferAttribute(points, 3))
      .setIndex(indices);
    geo.computeVertexNormals();
    const mat = d.createMaterial(name).setMetallicFactor(0).setRoughnessFactor(0.68).setDoubleSided(true);
    const prim = d
      .createPrimitive()
      .setMaterial(mat)
      .setIndices(attr('SCALAR', geo.index.array))
      .setAttribute('POSITION', attr('VEC3', geo.attributes.position.array))
      .setAttribute('NORMAL', attr('VEC3', geo.attributes.normal.array))
      .setAttribute('COLOR_0', attr('VEC3', new Uint8Array(colors)).setNormalized(true))
      .setAttribute('JOINTS_0', attr('VEC4', new Uint8Array(bones)))
      .setAttribute('WEIGHTS_0', attr('VEC4', new Float32Array(weights)));
    const mesh = d.createMesh(name).addPrimitive(prim);
    if (morph.length && morph.length !== points.length) throw new Error(name + ' has incomplete morph data');
    if (![...points, ...morph, ...weights].every(Number.isFinite))
      throw new Error(name + ' has invalid positions');
    if (morph.length) {
      const goal = geo.clone();
      goal.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          points.map((x, i) => x + morph[i]),
          3,
        ),
      );
      goal.computeVertexNormals();
      const dn = goal.attributes.normal.array.map((x, i) => x - geo.attributes.normal.array[i]);
      prim.addTarget(
        d
          .createPrimitiveTarget(name.includes('paw') ? 'grip' : 'breathe')
          .setAttribute('POSITION', attr('VEC3', new Float32Array(morph)))
          .setAttribute('NORMAL', attr('VEC3', dn)),
      );
      mesh.setWeights([0]).setExtras({ targetNames: [name.includes('paw') ? 'grip' : 'breathe'] });
    }
    scene.addChild(d.createNode(name).setMesh(mesh).setSkin(skin));
    console.log(name, indices.length / 3);
    points = [];
    indices = [];
    colors = [];
    bones = [];
    weights = [];
    morph = [];
    mapper = null;
  }
  function surface(rows, n, fn, flip = false) {
    let last;
    for (let i = 0; i <= rows; i++) {
      const row = [];
      for (let j = 0; j < n; j++) row.push(vertex(...fn(i / rows, (j * tau) / n, i, j)));
      if (last)
        for (let j = 0; j < n; j++) {
          const k = (j + 1) % n;
          const face = [last[j], last[k], row[j], row[j], last[k], row[k]];
          indices.push(...(flip ? face.reverse() : face));
        }
      last = row;
    }
  }
  function oval(c, rad, col, steps = 12, q) {
    surface(Math.max(6, Math.floor(steps * 0.64)), steps, (t, a) => {
      const h = (t - 0.5) * Math.PI,
        r = Math.cos(h);
      const p = at(Math.sin(a) * r * rad[0], Math.sin(h) * rad[1], Math.cos(a) * r * rad[2]);
      if (q) p.applyQuaternion(q);
      return [p.add(c), col];
    });
  }
  function tube(path, radii, col, n = 10, steps = path.length * 2, axis = Z, detail = 0) {
    const line = new T.CatmullRomCurve3(path.map((p) => (Array.isArray(p) ? new V(...p) : p)));
    let centre, u, v;
    surface(steps, n, (t, a, i, j) => {
      if (!j) {
        centre = line.getPoint(t);
        const dir = line.getTangent(t);
        u = axis.clone().cross(dir);
        if (u.lengthSq() < 0.0001) u.copy(X).cross(dir);
        u.normalize();
        v = dir.clone().cross(u).normalize();
      }
      const h = t * (radii.length - 1),
        idx = Math.min(radii.length - 2, Math.floor(h));
      const radius = (k) => {
        const r = radii[k];
        return Array.isArray(r) ? r : [r, r];
      };
      const [w, d] = radius(idx).map((x, k) => T.MathUtils.lerp(x, radius(idx + 1)[k], h - idx));
      const rib = 1 + detail * 0.04 * Math.sin(7 * a + 3 * t);
      const p = centre
        .clone()
        .addScaledVector(u, w * Math.cos(a) * rib)
        .addScaledVector(v, d * Math.sin(a) * rib);
      return [p, typeof col === 'function' ? col(t, a, p) : col];
    });
  }
  function mix(a, b, t) {
    return new C(a).lerp(new C(b), T.MathUtils.clamp(t, 0, 1));
  }
  const restBasis = new T.Matrix4().extractRotation(
    new T.Matrix4().fromArray(node('hand.L').getWorldMatrix()),
  );
  const handRest = new T.Matrix4()
    .fromArray([0.798, 0.549, -0.248, 0, -0.253, 0.679, 0.69, 0, 0.547, -0.488, 0.68, 0, 0, 0, 0, 1])
    .invert();
  for (const s of [-1, 1]) {
    const side = s === 1 ? 'L' : 'R',
      wrist = at(s * 382, 775, -2);
    bind = 'hand.' + side;
    // u runs across the knuckles, v down the palm, h toward the pads.
    const down = at(s * 0.31, -0.94, 0.14).normalize(),
      across = at(0, 0, -1).cross(down).normalize().multiplyScalar(-s);
    const palm = down.clone().cross(across).normalize().multiplyScalar(-s);
    const local = (u, v, h) =>
      wrist.clone().addScaledVector(across, u).addScaledVector(down, v).addScaledVector(palm, h);
    if (s === -1) {
      const source = await io.read('node_modules/vixen-paw.glb');
      bindTripo(
        d,
        source,
        skin,
        '_vixen_paw_R',
        ({ x, y, z }) => {
          // Fold the export's duplicate bracelet and sleeve into the existing cuff.
          const taper = T.MathUtils.smoothstep(y, 0.265, 0.333);
          const point = local(
            -(z + 0.025) * 195 * taper,
            y > 0.328 ? (y - 0.328) * 199 : (y - 0.328) * 82,
            (x + 0.014) * 195 * taper,
          );
          return [point.multiplyScalar(0.001), { 'hand.R': 1 }];
        },
        true,
      );
    } else {
      let thumb = false;
      if (s === 1)
        mapper = (p) => {
          const rel = p.clone().sub(wrist),
            u = rel.dot(across),
            v = rel.dot(down),
            h = rel.dot(palm);

          const angle = thumb ? -0.08 - (v - 19) * 0.026 : -0.42 + v * 0.022;
          const r = 69 - h * (0.69 - 0.2 * T.MathUtils.smoothstep(v, 45, 80));
          const grip = at(r * Math.cos(angle) - 80, 22 - u * 0.91, r * Math.sin(angle) + 39);
          const contact = T.MathUtils.smoothstep(v, 0, 38);
          grip.lerp(at(-h, -u, v), 1 - contact);
          return grip.applyMatrix4(handRest).applyMatrix4(restBasis).add(wrist);
        };
      tube(
        [local(0, -20, 0), local(0, 4, 0), local(0, 33, 0), local(0, 57, 1), local(0, 72, 2)],
        [
          [23, 21],
          [25, 23],
          [36, 23],
          [39, 20],
          [29, 4],
        ],
        (t) => mix(shadow, fur, t * 1.55),
        22,
        12,
        palm,
      );
      for (let k = 0; k < 4; k++) {
        const x = (k - 1.5) * 18.7,
          end = [121, 129, 122, 108][k];
        const f = (t, h = 0) => local(x * (0.958 + 0.19 * t), 52 + (end - 52) * t, 2 + 15 * t * t + h);
        tube(
          [f(0), f(0.34), f(0.68), f(0.92), f(1)],
          [10.5, 10.2, 9.3, 8.7, 1],
          (t) => mix(fur, '#655763', t),
          12,
          10,
          palm,
        );
        tube([f(0.61, 7), f(0.77, 8), f(0.91, 6)], [1, 6, 1], pad, 9, 6, palm);
        tube([f(0.88, -3), f(1, -2), f(1.08, 2)], [4.6, 3.8, 0.2], coal, 8, 5, palm);
      }
      thumb = true;
      tube(
        [local(-17, 19, 1), local(-32, 34, 6), local(-45, 54, 14), local(-50, 71, 21), local(-48, 78, 26)],
        [15, 14, 12, 10, 1],
        fur,
        12,
        11,
        palm,
      );
      tube([local(-46, 68, 15), local(-51, 77, 21), local(-51, 82, 27)], [5, 4, 0.1], coal, 8, 5, palm);
      tube([local(-38, 55, 23), local(-42, 65, 28), local(-45, 73, 30)], [1, 7, 1], pad, 10, 7, palm);
      thumb = false;
      oval(local(-14, 26, 21), [11, 13, 6], pad, 14, new T.Quaternion().setFromUnitVectors(Z, palm));
      for (let k = -1; k <= 1; k++)
        oval(
          local(k * 16, 48 - Math.abs(k) * 3, 20),
          [14, 11, 6],
          pad,
          10,
          new T.Quaternion().setFromUnitVectors(Z, palm),
        );
    }
    // Round carpal volume bridges the skin and bracelet at extreme wrist angles.
    if (s === 1) mapper = (p) => p.clone();
    oval(wrist, [24, 24, 24], s === -1 ? shadow : fur, 16);
    {
      const shaft = at(s * 255, 960, -38)
        .sub(wrist)
        .normalize();
      bind = 'forearm.' + side;
      tube(
        [
          wrist.clone().addScaledVector(shaft, 74),
          wrist.clone().addScaledVector(shaft, 49),
          wrist.clone().addScaledVector(shaft, 23),
          wrist,
        ],
        [18, 23, 24, 23],
        (t) => mix(shadow, s === -1 ? '#514954' : fur, t),
        16,
        8,
      );
    }
    emit(s === -1 ? '_vixen_wrist_R' : '_vixen_paw_L');
  }

  // Remove only unreferenced resources. Animation targets and the original joint
  // hierarchy must stay in order, even when a clip is a single held frame.
  for (const items of [
    r.listMeshes(),
    r.listSkins(),
    r.listMaterials(),
    r.listTextures(),
    r.listAccessors(),
  ]) {
    for (const item of items) if (item.listParents().every((p) => p === r)) item.dispose();
  }
  await io.write('public/models/vixen/exterior.glb', d);
}
