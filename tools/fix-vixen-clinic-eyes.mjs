// Vixen's clinical model: remove the white eye paint that bled onto her heavy upper-lid ridges.
// The Tripo texture painted sclera white onto the downward-facing edge of each lid ridge (most visible at the
// outer corners). This repaints those faces, in texture space, with the ridge's own dark colour.
// Faces picked (found and checked with Blender renders, HANDOFF 2026-12-13 claude): within 6 cm of an eye centre,
// average texel light and grey (sclera-like), facing downward (normal.y < -0.3) and above the eye centre.
// Run after tools/build-vixen-clinic.mjs:  node tools/fix-vixen-clinic-eyes.mjs
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import * as T from 'three';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const FILE = 'public/models/vixen/clinic.glb';
const d = await io.read(FILE),
  r = d.getRoot();
const node = (name) => r.listNodes().find((n) => n.getName() === name);
const prim = node('_vixen_body_clinic').getMesh().listPrimitives()[0];
// positions are quantized: the dequantize transform lives in each skin's inverse bind matrices
const dequantOf = (n) =>
  new T.Matrix4()
    .fromArray(n.getSkin().listJoints()[0].getWorldMatrix())
    .multiply(new T.Matrix4().fromArray(n.getSkin().getInverseBindMatrices().getElement(0, [])));
const read = (n, name) => {
  const p = n.getMesh().listPrimitives()[0],
    a = p.getAttribute(name),
    m = dequantOf(n),
    nm = new T.Matrix3().getNormalMatrix(m),
    out = new Float32Array(a.getCount() * a.getElementSize()),
    v = new T.Vector3(),
    e = [];
  for (let i = 0; i < a.getCount(); i++) {
    a.getElement(i, e);
    if (name === 'POSITION') v.fromArray(e).applyMatrix4(m).toArray(out, 3 * i);
    else if (name === 'NORMAL') v.fromArray(e).applyMatrix3(nm).normalize().toArray(out, 3 * i);
    else out.set(e, i * e.length);
  }
  return out;
};
const bodyNode = node('_vixen_body_clinic');
const P = read(bodyNode, 'POSITION'),
  N = read(bodyNode, 'NORMAL'),
  UV = read(bodyNode, 'TEXCOORD_0'),
  I = prim.getIndices().getArray();
const texture = prim.getMaterial().getBaseColorTexture();
const { data, info } = await sharp(Buffer.from(texture.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const Wd = info.width,
  Ht = info.height;

// eye centres from the closed-lid mesh (one per side)
const L = read(node('_vixen_eyelids'), 'POSITION');
const eyes = [-1, 1].map((side) => {
  const c = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < L.length; i += 3)
    if (Math.sign(L[i]) === side) {
      c[0] += L[i];
      c[1] += L[i + 1];
      c[2] += L[i + 2];
      n++;
    }
  return c.map((v) => v / n);
});

const texel = (u, v) => {
  const x = Math.min(Wd - 1, Math.max(0, Math.floor(u * Wd))),
    y = Math.min(Ht - 1, Math.max(0, Math.floor(v * Ht)));
  const k = (y * Wd + x) * 3;
  return [data[k] / 255, data[k + 1] / 255, data[k + 2] / 255];
};
const faces = { bleed: [], ridge: [] };
for (let f = 0; f < I.length; f += 3) {
  const ids = [I[f], I[f + 1], I[f + 2]];
  const c = [0, 1, 2].map((k) => ids.reduce((t, i) => t + P[3 * i + k], 0) / 3);
  const eye = eyes.find((e) => Math.hypot(c[0] - e[0], c[1] - e[1], c[2] - e[2]) < 0.06);
  if (!eye || c[1] <= eye[1] - 0.004) continue;
  const ny = ids.reduce((t, i) => t + N[3 * i + 1], 0) / 3;
  if (ny >= -0.3) continue;
  const col = ids.map((i) => texel(UV[2 * i], UV[2 * i + 1])).reduce((a, b) => a.map((v, k) => v + b[k] / 3), [0, 0, 0]);
  const lum = (col[0] + col[1] + col[2]) / 3,
    sat = Math.max(...col) - Math.min(...col);
  if (lum > 0.55 && sat < 0.2) faces.bleed.push(ids);
  else if (lum < 0.35) faces.ridge.push(col);
}
if (!faces.bleed.length || !faces.ridge.length) throw new Error(`no lid faces found (${faces.bleed.length} bleed, ${faces.ridge.length} ridge)`);
const ridge = [0, 1, 2].map((k) => faces.ridge.map((c) => c[k]).sort((a, b) => a - b)[faces.ridge.length >> 1]);

// rasterise the bleed faces into a mask, grow it 2 px and feather it 2 px
const mask = new Float32Array(Wd * Ht);
for (const ids of faces.bleed) {
  const p = ids.map((i) => [UV[2 * i] * Wd, UV[2 * i + 1] * Ht]);
  const [x0, x1] = [Math.floor(Math.min(...p.map((q) => q[0]))) - 3, Math.ceil(Math.max(...p.map((q) => q[0]))) + 3];
  const [y0, y1] = [Math.floor(Math.min(...p.map((q) => q[1]))) - 3, Math.ceil(Math.max(...p.map((q) => q[1]))) + 3];
  const area = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]);
  if (Math.abs(area) < 1e-9) continue;
  for (let y = Math.max(0, y0); y <= Math.min(Ht - 1, y1); y++)
    for (let x = Math.max(0, x0); x <= Math.min(Wd - 1, x1); x++) {
      const px = x + 0.5,
        py = y + 0.5;
      const w1 = ((p[1][0] - px) * (p[2][1] - py) - (p[2][0] - px) * (p[1][1] - py)) / area,
        w2 = ((p[2][0] - px) * (p[0][1] - py) - (p[0][0] - px) * (p[2][1] - py)) / area,
        w3 = 1 - w1 - w2;
      if (Math.min(w1, w2, w3) > -0.02) mask[y * Wd + x] = 1;
    }
}
const grow = (m, radius, soft) => {
  const out = new Float32Array(m.length);
  for (let y = 0; y < Ht; y++)
    for (let x = 0; x < Wd; x++) {
      let best = m[y * Wd + x];
      if (best < 1)
        for (let dy = -radius; dy <= radius; dy++)
          for (let dx = -radius; dx <= radius; dx++) {
            const xx = x + dx,
              yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= Wd || yy >= Ht) continue;
            const v = m[yy * Wd + xx];
            if (!v) continue;
            const dist = Math.hypot(dx, dy);
            best = Math.max(best, soft ? v * Math.max(0, 1 - dist / (radius + 1)) : dist <= radius ? v : 0);
          }
      out[y * Wd + x] = best;
    }
  return out;
};
const grown = grow(grow(mask, 2, false), 2, true);
let painted = 0;
const out = Buffer.from(data);
for (let i = 0; i < grown.length; i++) {
  const t = grown[i];
  if (!t) continue;
  painted++;
  for (let k = 0; k < 3; k++) out[3 * i + k] = Math.round(data[3 * i + k] * (1 - t) + ridge[k] * 255 * t);
}
const webp = await sharp(out, { raw: { width: Wd, height: Ht, channels: 3 } }).webp({ quality: 91 }).toBuffer();
texture.setImage(new Uint8Array(webp));
await io.write(FILE, d);
console.log('vixen clinic eyes', { bleedFaces: faces.bleed.length, ridgeColour: ridge.map((v) => Math.round(v * 255)), pixels: painted });
