// Usage: node --max-old-space-size=8192 tools/prepare-vixen-tripo.mjs clinic (or paw).
// Input is the original Tripo export. Never overwrite the high-poly source.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { simplify, dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { Matrix4, Vector3, Box3 } from 'three';
const kind = process.argv[2];
if (!['paw', 'clinic'].includes(kind)) throw Error('Specify clinic or paw');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const src = 'assets-src/models/vixen/tripo-' + kind + '-4k.glb';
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
for (const t of root.listTextures()) {
  const size = kind === 'clinic' ? 2048 : 768;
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
await io.write('node_modules/vixen-' + kind + '.glb', doc);
