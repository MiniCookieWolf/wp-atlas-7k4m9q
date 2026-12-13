// Original wolf teaching model. +Z toward lips, Y up, 16 mm per zone unit.
// All geometry shares zone coordinates so jaw, tongue and collision use one frame.
import { NodeIO, Document } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder } from 'meshoptimizer';
import * as T from 'three';
import { mkdirSync } from 'node:fs';
const doc = new Document(),
  scene = doc.createScene(),
  buffer = doc.createBuffer();
let lower = 0;
const parts = new Map(),
  pi = Math.PI,
  { sin, cos, sqrt, abs } = Math,
  smooth = T.MathUtils.smoothstep;
const palette = {
  lips: '#674053',
  oral_vestibule: '#ac5269',
  _floor: '#903b53',
  _throat: '#81354e',
  hard_palate: '#d18182',
  palatine_rugae: '#bb596c',
  gingiva: '#c46676',
  parotid_duct_papilla: '#ec9393',
  _duct: '#652a44',
  oral_velum: '#c36073',
  _arch: '#a7435f',
  tongue_apex: '#de7286',
  tongue_body: '#d46a80',
  lingual_frenulum: '#e78f94',
  filiform_papillae: '#ee9b9e',
  fungiform_papillae: '#b72f50',
  vallate_papillae: '#ed9094',
  foliate_papillae: '#cd485d',
  tooth_enamel: '#fff6df',
};
function patch(id, cols, rows, sample) {
  if (!parts.has(id)) parts.set(id, { p: [], c: [], idx: [], jaw: [] });
  const { p, c, idx, jaw } = parts.get(id),
    start = p.length / 3;
  const base = new T.Color(palette[id] ?? '#f7e5ca');
  const cheek = new T.Color(palette.oral_vestibule);
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const [x, y, z, light = 1] = sample(i / cols, j / rows);
      p.push(x, y, z);
      jaw.push(lower);
      const l =
        light *
        (id.includes('tooth')
          ? 1
          : 0.95 + 0.038 * sin(14 * z + 5 * x) * cos(11 * y - 9 * x) + 0.025 * cos(24 * x - 7 * z));
      const color =
        id === 'oral_velum' || id === 'hard_palate' || id === '_floor'
          ? base.clone().lerp(cheek, smooth(abs(x) / profile(z).width, 0.51, 0.695))
          : base;
      c.push(...color.toArray().map((v) => Math.round(255 * Math.min(1, v * l))));
      const a = start + j * (cols + 1) + i,
        b = a + cols + 1;
      if (j < rows && i < cols) idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
}
function oval(id, x, y, z, w, h, d, n = 12, tilt = 0) {
  patch(id, n, Math.max(5, n / 2), (u, v) => {
    const a = u * 2 * pi,
      b = (v - 0.5) * pi;
    return [
      x + w * cos(a) * cos(b),
      y + h * sin(b),
      z + d * sin(a) * cos(b) + tilt * sin(b),
      0.9 + 0.1 * cos(b),
    ];
  });
}
const profile = (z) => {
  const rear = smooth(z, -2.22, -0.74),
    front = smooth(z, 0.05, 2.55);
  const width = 0.55 + 0.8 * rear - 0.75 * front;
  const top = 0.53 + 0.49 * rear - 0.48 * front,
    low = -0.36 - 0.46 * rear + 0.56 * front;
  return { width, top, low, mid: (top + low) / 2, r: (top - low) / 2 };
};
function surface(x, z, sign = 1) {
  const { mid, r, width } = profile(z);
  return mid + sign * r * sqrt(Math.max(0, 1 - (x / width) ** 2));
}
// Continuous cheek vault. Each sector shares its edge samples with its neighbours.
for (const [z0, z1, kind] of [
  [-2.95, -2.14, '_throat'],
  [-2.14, -1.04, 'oral_velum'],
  [-1.04, 2.22, 'hard_palate'],
  [2.22, 3.15, 'lips'],
]) {
  for (const [a, id] of [
    [-0.25, 'oral_vestibule'],
    [0.25, kind],
    [0.75, 'oral_vestibule'],
    [1.25, '_floor'],
  ]) {
    patch(kind === 'lips' || kind === '_throat' ? kind : id, 16, Math.ceil((z1 - z0) * 18), (u, v) => {
      const z = z0 + (z1 - z0) * v,
        { mid, r, width } = profile(z),
        ang = (a + 0.5 * u) * pi;
      const lip = kind === 'lips' ? 0.075 * sin(v * pi) ** 4 : 0;
      return [
        (width - lip) * cos(ang),
        mid + (r - lip) * sin(ang),
        z,
        0.83 + 0.15 * cos(ang * 4) + 0.09 * sin(z * 5),
      ];
    });
  }
}
// Transverse paired rugae with a narrow median raphe.
for (const side of [-1, 1]) {
  for (let i = 0; i < 10; i++) {
    const z0 = 1.69 - 0.262 * i;
    patch('palatine_rugae', 12, 24, (u, v) => {
      const x = side * (0.014 + v * profile(z0).width * 0.61),
        z = z0 - 0.12 * v * v + 0.048 * sin(2 * pi * u);
      return [x, surface(x, z) - 0.053 * cos(2 * pi * u) * (0.25 + 0.75 * sin(pi * v)), z];
    });
  }
  // Palatoglossal folds frame the opening, leaving the middle clear for flight.
  patch('_arch', 16, 28, (u, v) => {
    const a = v * pi * 0.58,
      z = -1.68 + 0.16 * sin(a),
      { width, r, mid } = profile(z);
    const q = 1 - smooth(v, 0.65, 1);
    return [
      side * (width - 0.073 * q * cos(u * 2 * pi)) * sin(a),
      mid + (r - 0.073 * q * cos(u * 2 * pi)) * cos(a),
      z + 0.092 * q * sin(u * 2 * pi),
    ];
  });
  const z = -0.41,
    { width, r, mid } = profile(z),
    x = side * width * sqrt(1 - ((0.21 - mid) / r) ** 2);
  oval('parotid_duct_papilla', x, 0.21, z, 0.106, 0.087, 0.109, 18);
  oval('_duct', x - side * 0.103, 0.21, z, 0.008, 0.018, 0.021);
}
const clamp = T.MathUtils.clamp;
const arch = (z) =>
  0.79 -
  0.352 * smooth(z, -0.44, 1.62) -
  0.38 * smooth(z, 1.62, 2.08) -
  0.225 * (1 - smooth(z, -1.69, -0.95));

// Continuous U-shaped jaw horseshoe: side cheek arches (|t| > 0.22) join smoothly into a rounded anterior
// incisor curve at x = 0, z = +2.02 so the front gums never pinch, split, or expose incisor roots.
const FRONT_Z = 1.62;
const FRONT_W = arch(FRONT_Z);
const FRONT_REACH = 0.4;
const REAR_SPAN = FRONT_Z - -1.47;
const FRONT_T = 0.22;

function jawPoint(t) {
  const at = abs(t);
  const s = t < 0 ? -1 : 1;
  if (at <= FRONT_T) {
    const theta = (t / FRONT_T) * (pi * 0.5);
    return [FRONT_W * sin(theta), FRONT_Z + FRONT_REACH * cos(theta)];
  }
  const u = (at - FRONT_T) / (1 - FRONT_T);
  const z = FRONT_Z - u * REAR_SPAN;
  return [s * arch(z), z];
}

function jawFrame(t) {
  const eps = 0.002;
  const [x1, z1] = jawPoint(clamp(t - eps, -1, 1));
  const [x2, z2] = jawPoint(clamp(t + eps, -1, 1));
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz) || 1;
  const tx = dx / len;
  const tz = dz / len;
  // Clockwise sweep from right molar (-1) -> anterior apex (0) -> left molar (+1) yields outward normal (-tz, tx).
  const [cx, cz] = jawPoint(t);
  return { cx, cz, nx: -tz, nz: tx };
}

function roofSurface(x, z, up) {
  const w = profile(z).width * 0.94;
  return surface(clamp(x, -w, w), z, up);
}

for (const up of [-1, 1]) {
  lower = up < 0 ? 1 : 0;
  const sideClear = up > 0 ? 0.195 : 0.165;
  const marginAt = (x, z, t) =>
    roofSurface(x, z, up) - up * (sideClear - 0.012 * cos(t * 28 * pi));

  // Continuous horseshoe alveolar ridge (gingiva) seating cleanly into palate/vestibule/floor.
  patch('gingiva', 24, 150, (u, v) => {
    const t = -1 + 2 * v;
    const { cx, cz, nx, nz } = jawFrame(t);
    const a = 2 * pi * u;
    const ca = cos(a);
    const sa = sin(a);
    const frontMix = 1 - smooth(abs(t), 0.14, 0.34);
    const outDist = ca >= 0 ? (0.142 - 0.018 * frontMix) : (0.118 - 0.014 * frontMix);
    const px = cx + nx * (outDist * ca);
    const pz = cz + nz * (outDist * ca);
    const roofY = roofSurface(px, pz, up) + up * 0.055;
    const cuffY = marginAt(cx, cz, t);
    const midY = (roofY + cuffY) * 0.5;
    const halfH = Math.max(0.06, Math.abs(roofY - cuffY) * 0.5);
    const py =
      sa >= 0
        ? midY + up * (halfH * sin(Math.min(pi * 0.5, a)))
        : cuffY + up * (halfH * (1 + sa));
    return [px, py, pz, 0.88 + 0.12 * ca];
  });

  // 6 upper + 6 lower incisors packed neatly across the rounded anterior arc ahead of the canines.
  for (const s of [-1, 1]) {
    for (const [idx, ti] of [0.025, 0.068, 0.115].entries()) {
      const { cx, cz, nx, nz } = jawFrame(s * ti);
      const sock = marginAt(cx, cz, s * ti) + up * 0.052;
      const crownH = up > 0 ? 0.155 + idx * 0.018 : 0.135 + idx * 0.014;
      const wSide = 0.030 + idx * 0.0035;
      const dOut = 0.038 + idx * 0.003;
      const tx = nz;
      const tz = -nx;
      patch('incisor_tooth', 16, 10, (u, v) => {
        const a = 2 * pi * u;
        const taper = Math.pow(1 - v ** 4, 0.38);
        const du = wSide * cos(a) * taper;
        const dv = dOut * sin(a) * taper;
        return [
          cx + tx * du + nx * dv,
          sock - up * crownH * v,
          cz + tz * du + nz * dv,
          0.76 + 0.24 * smooth(v, 0, 0.45),
        ];
      });
    }
  }

  for (const s of [-1, 1]) {
    const neck = (z) => roofSurface(s * arch(z), z, up) - up * sideClear;
    // I 3/3, C 1/1, P 4/4, M 2/3 per side. P4 above and M1 below form the shears.
    function cusp(id, z, w, d, h, bend = 0, offset = 0) {
      const base = neck(z) + up * 0.055;
      patch(id, 16, 10, (u, t) => {
        const a = 2 * pi * u,
          taper = Math.pow(1 - t ** 1.8, 0.69);
        return [
          s * (arch(z) + offset + w * cos(a) * taper),
          base - up * h * t,
          z + d * sin(a) * taper - bend * t * t,
          0.72 + 0.28 * smooth(t, 0, 0.55),
        ];
      });
    }
    const canine = up > 0 ? 1.49 : 1.664;
    const [canX, canZ] = up > 0 ? [s * arch(canine), canine] : jawPoint(s * 0.203);
    const canSock = roofSurface(canX, canZ, up) - up * (sideClear - 0.055);
    patch('canine_tooth', 16, 10, (u, t) => {
      const a = 2 * pi * u;
      const taper = Math.pow(1 - t ** 1.8, 0.69);
      return [
        canX + s * (0.104 * cos(a) * taper),
        canSock - up * (up > 0 ? 0.435 : 0.365) * t,
        canZ + 0.131 * sin(a) * taper - 0.098 * t * t,
        0.72 + 0.28 * smooth(t, 0, 0.55),
      ];
    });
    // A visible enamel window on the lingual face of each canine.
    patch('tooth_enamel', 10, 10, (u, v) => {
      const a = pi + (u - 0.5) * 1.45,
        t = 0.26 + 0.48 * v,
        q = Math.pow(1 - t ** 1.8, 0.69);
      return [
        canX + s * (0.107 * cos(a) * q),
        canSock - up * (up > 0 ? 0.435 : 0.365) * t,
        canZ + 0.134 * sin(a) * q - 0.098 * t * t,
      ];
    });
    for (const [i, z] of (up > 0 ? [1.09, 0.75, 0.37, -0.12] : [1.19, 0.87, 0.54, 0.194, -0.305]).entries()) {
      const shear = up > 0 ? i === 3 : i === 4,
        id = shear ? 'carnassial_tooth' : 'premolar_tooth';
      cusp(id, z, 0.102, shear ? 0.214 : 0.142, shear ? 0.43 : 0.235 + i * 0.026, 0.038);
      if (i > 0) cusp(id, z - (shear ? 0.156 : 0.103), 0.08, 0.084, shear ? 0.293 : 0.163);
    }
    for (const z of up > 0 ? [-0.64, -1.045] : [-0.773, -1.098]) {
      for (const k of [-1, 1]) cusp('molar_tooth', z, 0.078, 0.152, 0.225 - 0.025 * k, 0, k * 0.056);
    }
  }
}
// Rounded tongue with a longitudinal sulcus and a raised root.
const breadth = (z) => 0.485 * sqrt(Math.max(0, 1 - ((z + 0.1) / 1.83) ** 4));
const dorsal = (x, z) =>
  -0.466 +
  0.258 * smooth(breadth(z), 0, 0.31) * sqrt(Math.max(0, 1 - (x / Math.max(0.001, breadth(z))) ** 2)) -
  0.032 * Math.exp(-950 * x * x) * smooth(breadth(z) - abs(x), 0, 0.05) -
  0.045 * smooth(z, 0.7, 1.73);
for (const [a, b, id] of [
  [-1.93, 0.82, 'tongue_body'],
  [0.82, 1.73, 'tongue_apex'],
]) {
  patch(id, 48, Math.ceil((b - a) * 23), (u, v) => {
    const z = a + v * (b - a),
      ang = pi * 2 * u,
      x = breadth(z) * cos(ang);
    // Thin the mobile tip and preserve a flight corridor under it to the frenulum.
    const lift = smooth(z, 0.33, 1.03);
    const edge = dorsal(breadth(z), z) + lift * 0.095;
    const bottom = edge + T.MathUtils.lerp(0.204, 0.058, lift) * sin(ang) * smooth(breadth(z), 0, 0.31);
    const top = dorsal(x, z) + lift * 0.095 * (1 - smooth(sin(ang), 0, 0.86));
    return [x, sin(ang) > 0 ? top : bottom, z];
  });
}
oval('lingual_frenulum', 0, -0.581, 0.935, 0.027, 0.214, 0.389, 20);
for (let row = 0; row < 21; row++)
  for (let i = -5; i <= 5; i++) {
    const z = -0.92 + 0.114 * row,
      x = (i + 0.32 * sin(row * 3 + i)) * 0.065;
    if (abs(x) < 0.03 || abs(x) > breadth(z) * 0.85) continue;
    const taste = (i + row * 3) % 7 === 0;
    oval(
      taste ? 'fungiform_papillae' : 'filiform_papillae',
      x,
      dorsal(x, z),
      z,
      taste ? 0.033 : 0.015,
      taste ? 0.027 : 0.039,
      taste ? 0.034 : 0.018,
      6,
      taste ? 0 : -0.018,
    );
  }
for (const side of [-1, 1]) {
  for (let i = 0; i < 3; i++) {
    const x = side * (0.12 + 0.093 * i),
      z = -1.51 + 0.164 * i;
    oval('vallate_papillae', x, dorsal(x, z), z, 0.059, 0.052, 0.063, 16);
    patch('vallate_papillae', 20, 8, (u, v) => {
      const a = 2 * pi * u,
        b = 2 * pi * v,
        q = 0.08 + 0.014 * cos(b),
        xx = x + q * cos(a),
        zz = z + q * sin(a);
      return [xx, dorsal(xx, zz) + 0.018 * sin(b), zz];
    });
  }
  for (let i = 0; i < 6; i++) {
    const z = -1.18 + 0.071 * i,
      x = side * breadth(z) * 0.949;
    oval('foliate_papillae', x, -0.39, z, 0.046, 0.089, 0.024, 12, -0.018);
  }
}
let count = 0;
const attr = (type, data) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(data);
for (const [id, { p, c, idx, jaw }] of parts) {
  const geo = new T.BufferGeometry()
    .setAttribute('position', new T.Float32BufferAttribute(p, 3))
    .setIndex(idx);
  geo.computeVertexNormals();
  const roughness = id.includes('tooth')
    ? 0.18
    : id === 'lips'
      ? 0.48
      : id === 'filiform_papillae'
        ? 0.46
        : 0.28;
  const mat = doc
    .createMaterial(id)
    .setMetallicFactor(0)
    .setDoubleSided(true)
    .setRoughnessFactor(roughness);
  const prim = doc
    .createPrimitive()
    .setMaterial(mat)
    .setIndices(attr('SCALAR', geo.index.array))
    .setAttribute('POSITION', attr('VEC3', geo.attributes.position.array))
    .setAttribute('NORMAL', attr('VEC3', geo.attributes.normal.array))
    .setAttribute('COLOR_0', attr('VEC3', new Uint8Array(c)).setNormalized(true));
  if (id.includes('tooth')) prim.setAttribute('_LOWER', attr('SCALAR', new Float32Array(jaw)));
  scene.addChild(doc.createNode(id).setMesh(doc.createMesh(id).addPrimitive(prim)));
  count += idx.length / 3;
}
mkdirSync('public/models/vixen/zones', { recursive: true });
await MeshoptEncoder.ready;
doc
  .createExtension(EXTMeshoptCompression)
  .setRequired(true)
  .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
  .write('public/models/vixen/zones/mouth.glb', doc);
console.log(parts.size, 'surfaces', count, 'triangles');
