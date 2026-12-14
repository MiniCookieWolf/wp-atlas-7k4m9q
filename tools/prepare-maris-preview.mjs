// Maris Gallery preview (static, unrigged): simplify the Tripo master for the web, WebP textures, face +Z, stand
// on y = 0 and scale to her canon 50 m height. Source record: assets-src/models/maris/tripo-maris.md.
// Usage: node --max-old-space-size=8192 tools/prepare-maris-preview.mjs
// Clinic body (base-body sheet, assets-src/models/maris/tripo-clinic.md): add `clinic`. It writes the staged
// assets-src/models/maris/clinic-prepared.glb, which tools/build-maris-rig.mjs clinic turns into clinic.glb.
// Then add her closed eyelids: node --max-old-space-size=8192 tools/build-maris-eyelids.mjs
import { mkdirSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { simplify, dequantize, flatten, prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { Box3, Matrix4, Quaternion, Vector3 } from 'three';

const HEIGHT = 50; // metres (docs/classmate-maris-plan.md §10)
const LIMIT = 80000; // triangles
const YAW = -Math.PI / 2; // Tripo exports face +X; the game faces +Z

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const CLINIC = process.argv[2] === 'clinic';
const SOURCE = CLINIC ? 'assets-src/models/maris/tripo-clinic-4k.glb' : 'assets-src/models/maris/tripo-maris-4k.glb',
  OUT = CLINIC ? 'assets-src/models/maris/clinic-prepared.glb' : 'public/models/maris/preview.glb';
const doc = await io.read(SOURCE),
  root = doc.getRoot();
const count = () =>
  root
    .listMeshes()
    .flatMap((m) => m.listPrimitives())
    .reduce((a, p) => a + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0);
console.log('input triangles', count());

// colour map stays 4K (the user asked for 4K textures); normal and other maps at 2K
const colour = new Set(root.listMaterials().map((m) => m.getBaseColorTexture()).filter(Boolean));
for (const t of root.listTextures()) {
  const size = colour.has(t) ? 4096 : 2048;
  const image = await sharp(t.getImage())
    .resize(size, size, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer();
  t.setImage(image).setMimeType('image/webp');
}
await doc.transform(
  flatten(),
  dequantize(),
  simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, LIMIT / count()), error: 0.004 }),
  prune(),
);
console.log('simplified triangles', count());

// bounds after turning to +Z, then one root transform: scale to 50 m, feet on y = 0, centred on x/z
const turn = new Matrix4().makeRotationY(YAW),
  box = new Box3(),
  v = new Vector3();
for (const n of root.listNodes()) {
  if (!n.getMesh()) continue;
  const m = turn.clone().multiply(new Matrix4().fromArray(n.getWorldMatrix()));
  for (const p of n.getMesh().listPrimitives()) {
    const pos = p.getAttribute('POSITION');
    for (let i = 0; i < pos.getCount(); i++) box.expandByPoint(v.fromArray(pos.getElement(i, [])).applyMatrix4(m));
  }
}
const s = HEIGHT / (box.max.y - box.min.y);
const centre = box.getCenter(new Vector3());
const placed = new Matrix4()
  .makeTranslation(-centre.x * s, -box.min.y * s, -centre.z * s)
  .multiply(new Matrix4().makeScale(s, s, s))
  .multiply(turn);
const scene = root.listScenes()[0];
const maris = doc.createNode('_maris_preview');
const [t, q, sc] = [new Vector3(), new Quaternion(), new Vector3()];
placed.decompose(t, q, sc);
maris.setTranslation(t.toArray()).setRotation(q.toArray()).setScale(sc.toArray());
for (const n of scene.listChildren()) {
  scene.removeChild(n);
  maris.addChild(n);
}
scene.addChild(maris);
// Tripo's roughness map reads as glossy plastic; a flat satin finish keeps a slightly wet whale-skin look
for (const m of root.listMaterials())
  m.setDoubleSided(true).setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(0.55);
await doc.transform(prune());

doc.createExtension(EXTTextureWebP).setRequired(true);
mkdirSync('public/models/maris', { recursive: true });
await io.write(OUT, doc);
console.log('wrote ' + OUT, {
  scale: s.toFixed(3),
  size: box.getSize(new Vector3()).multiplyScalar(s).toArray().map((x) => +x.toFixed(2)),
});
