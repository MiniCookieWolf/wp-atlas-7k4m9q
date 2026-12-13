// A canine bend and mirrored air chambers. Scene units are 5 mm.
// Anatomical orientation after UTCVM Otitis and NIDCD How Do We Hear.
import { Document, NodeIO } from '@gltf-transform/core';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const V = T.Vector3,
  io = new NodeIO(),
  folder = 'public/models/linda/zones/';
function oval(x, y, z, a, b, c) {
  return new T.SphereGeometry(a, 24, 16).scale(1, b / a, c / a).translate(x, y, z);
}
function tube(pts, r, curve = true) {
  const path = new T.CatmullRomCurve3(pts.map((p) => new V(...p)));
  const geo = new T.TubeGeometry(path, curve ? 60 : 16, 1, 32, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.floor(i / 33) / (curve ? 60 : 16);
    const mid = path.getPointAt(t),
      p = new V().fromBufferAttribute(pos, i);
    p.lerpVectors(mid, p, typeof r === 'number' ? r : r(t));
    pos.setXYZ(i, ...p);
  }
  geo.computeVertexNormals();
  return geo;
}
for (const side of ['left', 'right']) {
  const s = side === 'left' ? 1 : -1;
  for (const middle of [false, true]) {
    const doc = new Document(),
      scene = doc.createScene(),
      buffer = doc.createBuffer();
    function part(name, color, ...pieces) {
      const g = mergeGeometries(pieces),
        id = name + '_' + side;
      const material = doc
        .createMaterial(id)
        .setDoubleSided(true)
        .setBaseColorFactor([...new T.Color(color), 1])
        .setRoughnessFactor(0.53);
      const attr = (type, array) => doc.createAccessor().setType(type).setBuffer(buffer).setArray(array);
      const prim = doc
        .createPrimitive()
        .setAttribute('POSITION', attr('VEC3', g.attributes.position.array))
        .setAttribute('NORMAL', attr('VEC3', g.attributes.normal.array))
        .setIndices(attr('SCALAR', g.index.array))
        .setMaterial(material);
      scene.addChild(doc.createNode(id).setMesh(doc.createMesh(id).addPrimitive(prim)));
    }
    const drum = oval(0, 0, 0, 0.67, 0.67, 0.049);
    if (!middle) {
      part(
        'external_acoustic_meatus',
        '#bf7963',
        tube(
          [
            [s * 0.9, 4.4, 3.4],
            [s * 0.9, 3, 3.4],
            [s * 0.85, 1.35, 3.37],
            [s * 0.64, 0.38, 3.1],
            [s * 0.32, 0.04, 2.45],
            [0, 0, 1.2],
            [0, 0, 0],
          ],
          (t) => 0.62 + 0.26 * (1 - t) ** 4 + 0.012 * Math.sin(55 * t),
        ),
      );
      part('tympanic_membrane', '#d1af9c', drum);
      part(
        'cerumen',
        '#c48530',
        ...Array.from({ length: 9 }, (_, i) =>
          oval(
            s * (0.9 + 0.61 * Math.cos(i * 2)),
            2 + i * 0.18,
            3.4 + 0.61 * Math.sin(i * 2),
            0.12,
            0.18,
            0.09,
          ),
        ),
      );
      part(
        '_canal_hairs',
        '#653e33',
        ...Array.from({ length: 17 }, (_, i) =>
          tube(
            [
              [0.9 * s + 0.76 * Math.cos(i), 3.3 + 0.05 * i, 3.4 + 0.76 * Math.sin(i)],
              [0.9 * s + 0.49 * Math.cos(i), 3.17 + 0.05 * i, 3.4 + 0.49 * Math.sin(i)],
            ],
            0.012,
            false,
          ),
        ),
      );
    } else {
      part('_drum_back', '#d1af9c', drum);
      part(
        'tympanic_cavity',
        '#bd6061',
        tube(
          [
            [0, 0, 0],
            [0, 0, -0.55],
            [0, 0, -1.46],
            [-0.12 * s, -0.12, -2.2],
            [-0.45 * s, -0.48, -2.72],
          ],
          (t) => 0.63 + 0.65 * Math.sin(t * Math.PI) - 0.36 * t ** 4,
        ),
      );
      part(
        'auditory_tube',
        '#d58476',
        tube(
          [
            [-0.45 * s, -0.48, -2.72],
            [-0.73 * s, -0.79, -3.19],
            [-1.02 * s, -1.06, -4.38],
            [-1.2 * s, -1.2, -5.6],
          ],
          (t) => 0.27 - 0.105 * Math.sin(t * Math.PI),
        ),
      );
      part(
        'malleus',
        '#ffdfb2',
        oval(0, 0.45, -0.49, 0.19, 0.2, 0.22),
        tube(
          [
            [0, 0.45, -0.49],
            [0, 0.31, -0.25],
            [0, 0.01, -0.04],
          ],
          (t) => 0.092 - 0.04 * t,
          false,
        ),
      );
      part(
        'incus',
        '#ffe5c2',
        oval(0, 0.53, -0.87, 0.18, 0.15, 0.21),
        tube(
          [
            [0, 0.51, -0.87],
            [0.22 * s, 0.4, -1.24],
            [0.51 * s, 0.22, -1.42],
          ],
          0.068,
          false,
        ),
      );
      part(
        'stapes',
        '#ffd4a6',
        ...[-1, 1].map((j) =>
          tube(
            [
              [0.51 * s, 0.22, -1.42],
              [0.72 * s, 0.22 + j * 0.12, -1.42],
              [1.02 * s, 0.22 + j * 0.08, -1.42],
            ],
            0.037,
            false,
          ),
        ),
        oval(1.04 * s, 0.22, -1.42, 0.046, 0.17, 0.1),
      );
      part('oval_window', '#723c52', oval(1.09 * s, 0.22, -1.42, 0.064, 0.22, 0.14));
      part('round_window', '#8d4452', oval(1.08 * s, -0.25, -1.52, 0.072, 0.145, 0.14));
    }
    await io.write(folder + (middle ? 'middle_ear_' : 'ear_canal_') + side + '.glb', doc);
  }
}
// Remove the old detached auricle from the teaching skin model without re-encoding its buffers.
const file = folder + 'integumentary.glb';
const fs = await import('node:fs');
const data = fs.readFileSync(file),
  size = data.readUInt32LE(12),
  g = JSON.parse(data.subarray(20, 20 + size));
const index = g.nodes.findIndex((n) => n.name === 'pinna_auricle');
if (index >= 0) {
  const node = g.nodes[index];
  delete node.mesh;
  node.name = '_retired';
  for (const n of g.nodes) if (n.children) n.children = n.children.filter((i) => i !== index);
  for (const a of g.scenes) a.nodes = a.nodes.filter((i) => i !== index);
  const text = Buffer.from(JSON.stringify(g));
  const chunk = Buffer.alloc(Math.ceil(text.length / 4) * 4, 32);
  text.copy(chunk);
  const next = Buffer.concat([data.subarray(0, 20), chunk, data.subarray(20 + size)]);
  next.writeUInt32LE(next.length, 8);
  next.writeUInt32LE(chunk.length, 12);
  fs.writeFileSync(file, next);
}
