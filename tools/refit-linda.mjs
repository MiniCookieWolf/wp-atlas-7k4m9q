// Correct imported BodyParts3D axis order and origin in legacy exports.
// Keep source GLBs unmodified. See docs/asset-licenses.md for attribution.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import * as T from 'three';
import fs from 'node:fs';
import { MeshBVH } from 'three-mesh-bvh';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const base = 'public/models/linda/zones/';
const name = 'public/content/linda/classmate.json',
  config = JSON.parse(fs.readFileSync(name));
for (const id of ['musculoskeletal', 'lungs', 'reproductive_tract', 'trachea', 'brain']) {
  const doc = await io.read(base + id + '.glb');
  await doc.transform(dequantize());
  const root = doc.getRoot(),
    node = (key) => root.listNodes().find((n) => n.getName() === key);
  let skull;
  const pleura = node('visceral_pleura');
  if (pleura) {
    // A thin translucent offset of the parenchymal surface replaces the detached sphere.
    const original = pleura.getMesh().listPrimitives()[0].getMaterial(),
      lobes = node('lung_lobes');
    const copy = doc.createMesh('visceral_pleura');
    for (const primitive of lobes.getMesh().listPrimitives()) {
      const p = primitive.clone().setMaterial(original);
      for (const key of ['POSITION', 'NORMAL']) p.setAttribute(key, primitive.getAttribute(key).clone());
      copy.addPrimitive(p);
    }
    pleura.setMesh(copy).setMatrix(lobes.getMatrix());
  }
  for (const n of root.listNodes()) {
    const key = n.getName();
    if (key === '_portal_to_exterior' || key === '_portal_to_heart') {
      n.dispose();
      continue;
    }
    if (!n.getMesh() || key.startsWith('_')) continue;
    const matrix = new T.Matrix4().fromArray(n.getWorldMatrix());
    for (const p of n.getMesh().listPrimitives()) {
      const attr = p.getAttribute('POSITION'),
        pos = new Float32Array(attr.getCount() * 3);
      for (let i = 0; i < attr.getCount(); i++) {
        const v = new T.Vector3().fromArray(attr.getElement(i, [])).applyMatrix4(matrix);
        const { x, y, z } = v;
        // The manually modelled tail is in zone space but its sacral base came
        // from the same displaced skeletal collection as the skull and ribs.
        if (id === 'musculoskeletal' && y < -15) v.set(-x, -z - 21.52, -y - 24.05);
        // Follow the lateral contour of the cranium instead of embedding
        // two ellipsoids through it. Keep the superficial muscle thickness.
        if (key === 'temporalis_muscle') {
          const side = Math.sign(v.x);
          const hit = skull.raycastFirst(
            new T.Ray(new T.Vector3(side * 3, v.y, v.z), new T.Vector3(-side, 0, 0)),
            T.DoubleSide,
          );
          const surface = hit ? Math.abs(hit.point.x) : 0.95;
          v.x = side * (surface + 0.013 + (Math.abs(v.x) - 1.03) * 0.76);
        }
        // Preserve follicles and the corpus luteum as a unit with the ovary.
        if (/^(ovary_|ovarian_follicle|corpus_luteum)/.test(key)) {
          v.x -= Math.sign(x) * 0.19;
          v.y -= 0.1;
        }
        // Seat the isthmus anterior to the tracheal wall.
        if (key === 'thyroid_gland' || key === 'parathyroid_glands') v.z += 0.09;
        // Keep the imported ventricular cast in place. Fit the simplified
        // teaching meshes around the midline and the ventricular roof.
        if (key === 'corpus_callosum') {
          v.y += 0.1 + 0.52 * Math.exp(-((z + 1.75) ** 2) / 1.1);
          v.x *= 0.84;
        }
        if (key === 'thalamus') {
          v.x = Math.sign(x) * (0.57 + 0.81 * (Math.abs(x) - 0.52));
          v.y = 0.63 + (y - 0.65) * 0.9;
        }
        if (key === 'reticular_activating_system') v.z -= 0.074 * T.MathUtils.smoothstep(y, -1.3, -0.35);
        if (key === 'pituitary_gland') v.y -= 0.1;
        if (key === 'amygdala') v.z += 0.02;
        if (key === 'thymus') v.set(x * 0.63, (y + 59.39) * 0.86 + 2.58, (z + 49.61) * 0.38 + 1.17);
        if (['lung_lobes', 'visceral_pleura', 'lobar_bronchus'].includes(key))
          v.set(x * 0.765, y * 0.58 - 0.21, z * 0.49 - 1.86);
        if (key === 'diaphragm') v.set(x * 0.87, y * 0.348 - 2.63, z * 0.621 - 0.57);
        if (key === 'visceral_pleura')
          v.addScaledVector(
            new T.Vector3().fromArray(p.getAttribute('NORMAL').getElement(i, [])).transformDirection(matrix),
            0.023,
          );
        v.toArray(pos, i * 3);
      }
      const g = new T.BufferGeometry()
        .setAttribute('position', new T.BufferAttribute(pos, 3))
        .setIndex(new T.BufferAttribute(p.getIndices().getArray(), 1));
      g.computeVertexNormals();
      if (key === 'cranium') skull = new MeshBVH(g, { indirect: true });
      for (const k of ['position', 'normal'])
        p.setAttribute(
          k.toUpperCase(),
          doc
            .createAccessor()
            .setType('VEC3')
            .setArray(g.attributes[k].array)
            .setBuffer(root.listBuffers()[0]),
        );
    }
    n.setMatrix(new T.Matrix4().elements);
  }
  await doc.transform(prune());
  const out = id + '_fit.glb';
  await io.write(base + out, doc);
  config.zones.find((z) => z.id === id).model = 'models/linda/zones/' + out;
}
fs.writeFileSync(name, JSON.stringify(config, null, 2) + '\n');
