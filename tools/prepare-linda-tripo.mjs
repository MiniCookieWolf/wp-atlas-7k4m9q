// Usage: node --max-old-space-size=8192 tools/prepare-linda-tripo.mjs (after saving the Tripo export, see
// assets-src/models/linda/tripo-clinic.md). Adapted from prepare-vixen-tripo.mjs.
// Input is the original Tripo export. Never overwrite the high-poly source.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { simplify, dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { Matrix4, Vector3, Box3 } from 'three';
const kind = 'clinic';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const src = 'assets-src/models/linda/tripo-' + kind + '-4k.glb';
const doc = await io.read(src),
  root = doc.getRoot();
const count = () =>
  root
    .listMeshes()
    .flatMap((m) => m.listPrimitives())
    .reduce((a, p) => a + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0);
const limit = kind === 'clinic' ? 72000 : 8500;
console.log(
  'input',
  count(),
  root.listMeshes().length,
  root.listTextures().map((t) => t.getSize()),
);
// The user asked for 4K: keep the colour map at 4096 px; normal and other maps at 2048 px.
const colour = new Set(root.listMaterials().map((m) => m.getBaseColorTexture()).filter(Boolean));
for (const t of root.listTextures()) {
  const size = colour.has(t) ? 4096 : 2048;
  const image = await sharp(t.getImage())
    .resize(size, size, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 91 })
    .toBuffer();
  t.setImage(image).setMimeType('image/webp');
}
await doc.transform(
  dequantize(),
  simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, limit / count()), error: 0.004 }),
);
console.log('simplified', count());
for (const n of root.listNodes()) {
  if (!n.getMesh()) continue;
  const mat = new Matrix4().fromArray(n.getWorldMatrix()),
    box = new Box3(),
    v = new Vector3();
  for (const p of n.getMesh().listPrimitives()) {
    const pos = p.getAttribute('POSITION');
    for (let i = 0; i < pos.getCount(); i++)
      box.expandByPoint(v.fromArray(pos.getElement(i, [])).applyMatrix4(mat));
  }
  console.log(n.getName(), box.min.toArray(), box.max.toArray());
}
doc.createExtension(EXTTextureWebP).setRequired(true);
await io.write('node_modules/linda-' + kind + '.glb', doc);
