// The teaching cutaway superimposes the enlarged acinus and solid lung lobes.
// Cut a passage through the lobe shells at the route to the tracheal sleeve.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { Vector3, Line3, Matrix4, TubeGeometry, CatmullRomCurve3, Ray } from 'three';
import { ExtendedTriangle } from 'three-mesh-bvh';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const file = 'public/models/linda/zones/lungs.glb';
const doc = await io.read(file);
const root = doc.getRoot();
if (root.listNodes().some((n) => n.getName() === '_bronchial_sleeve')) process.exit(0);
const lobe = root.listNodes().find((n) => n.getName() === 'lung_lobes');
const mat = new Matrix4().fromArray(lobe.getWorldMatrix());
const prim = lobe.getMesh().listPrimitives()[0],
  idx = prim.getIndices(),
  pos = prim.getAttribute('POSITION');
const verts = Array.from({ length: pos.getCount() }, (_, k) =>
  new Vector3(...pos.getElement(k, [])).applyMatrix4(mat),
);
const a = new Vector3(0, 1, 3.6),
  b = new Vector3(0, 4.4, 0.4);
const center = new Line3(a, b);
const ray = new Ray(a, b.clone().sub(a).normalize());
const kept = [];
const indices = idx.getArray();
for (let i = 0; i < indices.length; i += 3) {
  const tri = new ExtendedTriangle(verts[indices[i]], verts[indices[i + 1]], verts[indices[i + 2]]);
  const hit = ray.intersectTriangle(tri.a, tri.b, tri.c, false, new Vector3());
  if ((hit && hit.distanceTo(a) < center.distance()) || tri.closestPointToSegment(center) < 0.29) continue;
  kept.push(indices[i], indices[i + 1], indices[i + 2]);
}
console.log('Cleared triangles', (indices.length - kept.length) / 3);
idx.setArray(new indices.constructor(kept));
const g = new TubeGeometry(
  new CatmullRomCurve3([0.19, 0.45, 0.74, 0.94].map((t) => center.at(t, new Vector3()))),
  75,
  0.35,
  36,
  false,
);
const p = g.attributes.position;
for (let i = 0; i < p.count; i++) {
  const t = Math.floor(i / 37) / 75;
  const v = new Vector3().fromBufferAttribute(p, i);
  const mid = center.closestPointToPoint(v, true, new Vector3());
  v.sub(mid)
    .multiplyScalar(1 + 0.027 * Math.cos(t * 110) + 0.33 * Math.pow(2 * t - 1, 6))
    .add(mid);
  p.setXYZ(i, ...v);
}
g.computeVertexNormals();
const attr = (type, arr) => doc.createAccessor().setType(type).setBuffer(root.listBuffers()[0]).setArray(arr);
const wall = doc
  .createMaterial('bronchial mucosa')
  .setBaseColorFactor([0.68, 0.25, 0.22, 1])
  .setRoughnessFactor(0.52)
  .setDoubleSided(true);
const piece = doc
  .createPrimitive()
  .setAttribute('POSITION', attr('VEC3', p.array))
  .setAttribute('NORMAL', attr('VEC3', g.attributes.normal.array))
  .setIndices(attr('SCALAR', g.index.array))
  .setMaterial(wall);
root
  .listScenes()[0]
  .addChild(
    doc.createNode('_bronchial_sleeve').setMesh(doc.createMesh('_bronchial_sleeve').addPrimitive(piece)),
  );
doc
  .createExtension(EXTMeshoptCompression)
  .setRequired(true)
  .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(file, doc);
