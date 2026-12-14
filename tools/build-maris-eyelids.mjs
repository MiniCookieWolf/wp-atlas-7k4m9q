// Maris Gallery preview: closed eyelids (`_maris_eyelids`) so the Gallery's Eyes control can blink her.
// Her eyes are painted on the sides of her head (whale-like, facing out and slightly forward), so each lid is
// built from a 3D eye centre and facing direction with the same smooth-lid builder as Linda's
// (tools/linda-eyelids.mjs). The model is 50 m tall; the lids are computed at Linda's scale (÷ SCALE) so the
// builder's millimetre clearances apply, then scaled back.
// Eye centres were found by ray-casting the painted irises in Blender (HANDOFF 2026-12-13, claude).
// Run after tools/prepare-maris-preview.mjs:  node --max-old-space-size=8192 tools/build-maris-eyelids.mjs
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import * as T from 'three';
import { buildEyelids } from './linda-eyelids.mjs';

// `clinic` builds the lids on the staged base-body mesh instead (then run tools/build-maris-rig.mjs clinic)
const CLINIC = process.argv[2] === 'clinic';
const FILE = CLINIC ? 'assets-src/models/maris/clinic-prepared.glb' : 'public/models/maris/preview.glb';
const SCALE = 50 / 1.65; // Maris 50 m ÷ Linda 1.65 m
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const d = await io.read(FILE),
  r = d.getRoot();
for (const n of r.listNodes().filter((n) => n.getName() === '_maris_eyelids')) {
  n.getMesh()?.dispose();
  n.dispose();
}
const body = r.listNodes().find((n) => n.getMesh() && n.getName() !== '_maris_eyelids');
const prim = body.getMesh().listPrimitives()[0];
const M = new T.Matrix4().fromArray(body.getWorldMatrix()),
  Mi = M.clone().invert(),
  Nm = new T.Matrix3().getNormalMatrix(M),
  Nmi = new T.Matrix3().getNormalMatrix(Mi);
const pa = prim.getAttribute('POSITION'),
  na = prim.getAttribute('NORMAL');
const P = new Float32Array(pa.getCount() * 3),
  N = new Float32Array(pa.getCount() * 3),
  v = new T.Vector3(),
  e = [];
for (let i = 0; i < pa.getCount(); i++) {
  v.fromArray(pa.getElement(i, e)).applyMatrix4(M).divideScalar(SCALE).toArray(P, 3 * i);
  v.fromArray(na.getElement(i, e)).applyMatrix3(Nm).normalize().toArray(N, 3 * i);
}
const uvA = prim.getAttribute('TEXCOORD_0'),
  UV = new Float32Array(uvA.getCount() * 2);
for (let i = 0; i < uvA.getCount(); i++) UV.set(uvA.getElement(i, [0, 0]), 2 * i);
const tex = await sharp(Buffer.from(prim.getMaterial().getBaseColorTexture().getImage()))
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

// preview: iris hit, nudged down/forward to the middle of the almond; clinic: centred on the almond in Blender renders
const EYE = (CLINIC ? [3.52, 43.62, 5.16] : [3.52, 43.56, 5.3]).map((x) => x / SCALE),
  TILT = CLINIC ? Number(process.env.TILT ?? 0.38) : 0, // clinic almond rises toward the back of the head
  DIR = [0.82, 0.17, 0.55];
const L = buildEyelids(
  { P, N, UV, I: prim.getIndices().getArray(), tex: { data: tex.data, width: tex.info.width, height: tex.info.height } },
  {
    eyes: [
      { centre: [-EYE[0], EYE[1], EYE[2]], dir: [-DIR[0], DIR[1], DIR[2]], tilt: -TILT },
      { centre: EYE, dir: DIR, tilt: TILT },
    ],
    a: CLINIC ? 0.036 : 0.037, // eye measured 1.86 × 1.58 m in Blender, plus a margin for the outline
    b: CLINIC ? 0.028 : 0.03,
    rimLift: 0.0003,
    rings: 20,
    segments: 96,
    lash: [24, 28, 40],
  },
);
// back to the body node's own space
const pos = new Float32Array(L.pos.length),
  nrm = new Float32Array(L.nrm.length);
for (let i = 0; i < L.pos.length; i += 3) {
  v.fromArray(L.pos, i).multiplyScalar(SCALE).applyMatrix4(Mi).toArray(pos, i);
  v.fromArray(L.nrm, i).applyMatrix3(Nmi).normalize().toArray(nrm, i);
}
const buf = r.listBuffers()[0];
const acc = (type, a) => d.createAccessor().setBuffer(buf).setType(type).setArray(a);
const mat = d.createMaterial('maris_eyelids').setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(0.55).setDoubleSided(true);
const lids = d
  .createPrimitive()
  .setMaterial(mat)
  .setIndices(acc('SCALAR', L.idx))
  .setAttribute('POSITION', acc('VEC3', pos))
  .setAttribute('NORMAL', acc('VEC3', nrm))
  .setAttribute('COLOR_0', acc('VEC4', L.col));
const node = d
  .createNode('_maris_eyelids')
  .setMesh(d.createMesh('_maris_eyelids').addPrimitive(lids))
  .setTranslation(body.getTranslation())
  .setRotation(body.getRotation())
  .setScale(body.getScale());
const parent = body.getParentNode();
if (parent) parent.addChild(node);
else r.listScenes()[0].addChild(node);
await io.write(FILE, d);
console.log('maris eyelids', { triangles: L.idx.length / 3, eyes: L.report.map((x) => `eyeball ${(x.bulgeMm * SCALE).toFixed(0)} mm`) });
