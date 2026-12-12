import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Bake the repeated trim and furniture details into two batches, including the
// fixtures in the room collision bake so a small bus can fly between them.
function buildCafeteria() {
  const pieces: THREE.BufferGeometry[] = [];
  const bulbs: THREE.BufferGeometry[] = [];
  function add(g: THREE.BufferGeometry, c: string, x: number, y: number, z: number) {
    g.translate(x, y, z);
    const color = new THREE.Color(c);
    const attr = new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 3), 3);
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, color.r, color.g, color.b);
    g.setAttribute('color', attr);
    pieces.push(g);
  }
  const box = (c: string, x: number, y: number, z: number, w: number, h: number, d: number) =>
    add(new THREE.BoxGeometry(w, h, d), c, x, y, z);
  const boards = ['#9d6844', '#a67551', '#976544', '#956342'];
  for (let i = 0; i < 40; i++) box(boards[i % 4]!, 0, 4, -4.875 + i * 0.25, 10, 0.05, 0.25);
  for (let i = -4; i <= 4; i += 2) box('#64402a', i, 3.9, 0, 0.13, 0.18, 10);
  for (const z of [-3.1, 0, 3.1]) box('#71452a', 0, 3.84, z, 10, 0.18, 0.16);
  for (let i = -4.8; i < 5; i += 0.24) {
    box('#688065', i, 0.5, -4.947, 0.019, 1, 0.025);
    box('#688065', -4.947, 0.5, i, 0.025, 1, 0.019);
    box('#688065', 4.947, 0.5, i, 0.025, 1, 0.019);
  }
  for (const x of [-3, 0, 3])
    for (const z of [-2, 2]) {
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.73, 8), '#392d29', x, 3.59, z);
      add(new THREE.CylinderGeometry(0.075, 0.292, 0.188, 24), '#50443b', x, 3.19, z);
      bulbs.push(new THREE.CylinderGeometry(0.269, 0.262, 0.018, 24).translate(x, 3.09, z));
      bulbs.push(new THREE.SphereGeometry(0.078, 12, 8).translate(x, 3.074, z));
    }
  // Cork notice board and three framed, illustrated lunch specials.
  box('#654630', 2.63, 2.15, -4.936, 2.58, 1.48, 0.11);
  box('#b88051', 2.63, 2.15, -4.872, 2.44, 1.33, 0.025);
  for (let i = 0; i < 6; i++) {
    const x = 1.85 + (i % 3) * 0.77,
      y = i < 3 ? 2.43 : 1.85;
    add(
      new THREE.BoxGeometry(0.46, 0.46, 0.012).rotateZ(0.09 * Math.sin(i * 3.6)),
      ['#f8e5aa', '#e7adb0', '#acdace'][i % 3]!,
      x,
      y,
      -4.85,
    );
    box('#843c28', x, y + 0.205, -4.83, 0.042, 0.042, 0.02);
    for (let j = 0; j < 3; j++)
      box('#756851', x, y + 0.09 - j * 0.075, -4.839, 0.31 - j * 0.025, 0.016, 0.008);
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.69 + 0.68 * i;
    box('#704733', x, 2.18, -4.933, 0.57, 0.86, 0.06);
    box('#f8e5be', x, 2.18, -4.893, 0.5, 0.79, 0.025);
    box(['#b14332', '#688244', '#b76b33'][i]!, x, 2.46, -4.872, 0.48, 0.16, 0.012);
    add(
      new THREE.CylinderGeometry(0.145, 0.145, 0.02, 18).rotateX(Math.PI / 2),
      ['#bc5834', '#80a35b', '#d69638'][i]!,
      x,
      2.17,
      -4.865,
    );
    box('#875f45', x, 1.92, -4.866, 0.28, 0.03, 0.018);
  }
  return [mergeGeometries(pieces), mergeGeometries(bulbs)] as const;
}
export function CafeteriaDetails() {
  const [room, lit] = useMemo(() => buildCafeteria(), []);
  return (
    <>
      <mesh name="_cafeteria_trim" geometry={room} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.82} />
      </mesh>
      <mesh name="_cafeteria_diffusers" geometry={lit}>
        <meshBasicMaterial color="#fff4d9" toneMapped={false} />
      </mesh>
    </>
  );
}
