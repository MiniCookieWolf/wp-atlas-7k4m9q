// Bind an optimized Tripo surface to the existing Vixen skeleton. Bake axis and
// unit changes into geometry, so existing scenario clips and portals stay valid.
import { copyToDocument } from '@gltf-transform/functions';
import { EXTTextureWebP } from '@gltf-transform/extensions';
import { Vector3, Matrix4, BufferGeometry, BufferAttribute } from 'three';

export function bindTripo(doc, source, skin, name, map, flip = false) {
  const root = doc.getRoot(),
    buf = root.listBuffers()[0],
    scene = root.listScenes()[0];
  doc.createExtension(EXTTextureWebP).setRequired(true);
  const attr = (type, array) => doc.createAccessor().setBuffer(buf).setType(type).setArray(array);
  const bones = new Map(skin.listJoints().map((n, i) => [n.getName(), i]));
  const mats = copyToDocument(doc, source, source.getRoot().listMaterials());
  const mesh = doc.createMesh(name);
  for (const node of source.getRoot().listNodes()) {
    if (!node.getMesh()) continue;
    const matrix = new Matrix4().fromArray(node.getWorldMatrix());
    for (const src of node.getMesh().listPrimitives()) {
      const a = src.getAttribute('POSITION'),
        uv = src.getAttribute('TEXCOORD_0');
      const pos = new Float32Array(a.getCount() * 3),
        tex = new Float32Array(a.getCount() * 2);
      const js = new Uint8Array(a.getCount() * 4),
        ws = new Float32Array(js.length);
      const breath = new Float32Array(pos.length);
      const v = new Vector3();
      for (let i = 0; i < a.getCount(); i++) {
        const raw = v.fromArray(a.getElement(i, [])).applyMatrix4(matrix);
        const [p, weights, dz = 0] = map(raw);
        p.toArray(pos, i * 3);
        if (uv) tex.set(uv.getElement(i, []), 2 * i);
        let j = 0,
          total = 0;
        for (const [id, w] of Object.entries(weights)) {
          if (!bones.has(id) || j > 3 || w < 0) throw Error('Invalid weight ' + id);
          js[i * 4 + j] = bones.get(id);
          ws[i * 4 + j] = w;
          total += w;
          j++;
        }
        if (Math.abs(total - 1) > 1e-4) throw Error('Weights do not sum to one');
        breath[3 * i + 2] = dz;
      }
      const idx = src.getIndices().getArray().slice();
      if (flip) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
      const geo = new BufferGeometry()
        .setAttribute('position', new BufferAttribute(pos, 3))
        .setIndex(new BufferAttribute(idx, 1));
      geo.computeVertexNormals();
      if (!pos.every(Number.isFinite) || !geo.attributes.normal.array.every(Number.isFinite))
        throw Error('Invalid surface ' + name);
      const mat = mats.get(src.getMaterial());
      mat
        .setMetallicRoughnessTexture(null)
        .setMetallicFactor(0)
        .setRoughnessFactor(0.94)
        .setDoubleSided(true);
      mat.setNormalScale(0.4);
      const prim = doc
        .createPrimitive()
        .setMaterial(mat)
        .setIndices(attr('SCALAR', idx))
        .setAttribute('POSITION', attr('VEC3', pos))
        .setAttribute('NORMAL', attr('VEC3', geo.attributes.normal.array))
        .setAttribute('JOINTS_0', attr('VEC4', js))
        .setAttribute('WEIGHTS_0', attr('VEC4', ws))
        .setAttribute('TEXCOORD_0', attr('VEC2', tex));
      if (name.includes('clinic')) {
        prim.addTarget(doc.createPrimitiveTarget('breathe').setAttribute('POSITION', attr('VEC3', breath)));
        mesh.setWeights([0]).setExtras({ targetNames: ['breathe'] });
      }
      mesh.addPrimitive(prim);
    }
  }
  scene.addChild(doc.createNode(name).setMesh(mesh).setSkin(skin));
}
