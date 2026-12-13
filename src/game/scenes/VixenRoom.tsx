import { useMemo } from 'react';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Batch by material to keep the room affordable alongside the character.
function build(kind: string) {
  const bar = kind === 'bar',
    nap = kind === 'nap_bench';
  const pieces = new Map<string, T.BufferGeometry[]>();
  function add(color: string, g: T.BufferGeometry) {
    const group = pieces.get(color) ?? [];
    group.push(g);
    pieces.set(color, group);
  }
  const box = (color: string, x: number, y: number, z: number, w: number, h: number, d: number) =>
    add(color, new T.BoxGeometry(w, h, d).translate(x, y, z));
  const wood = '#673e36',
    iron = '#272638',
    gold = '#b77440',
    warm = '#ffca73';
  box(iron, 0, -0.06, 0, 10, 0.12, 10);
  for (let i = 0; i < 22; i++) box(bar ? wood : '#48353e', 0, 0.12 + i * 0.24, -2.4, 10, 0.228, 0.15);
  if (bar) {
    for (const z of [-2.2, 2.65])
      for (const y of [0.7, 1.36, 2.02]) {
        box(wood, 0, y, z, 8, 0.08, 0.4);
        box(gold, 0, y, z + Math.sign(-z) * 0.2, 8, 0.018, 0.012);
        for (let i = 0; i < 24; i++) {
          const x = i * 0.32 - 3.7,
            h = 0.19 + 0.07 * Math.cos(i * 7);
          const glass = ['#315b56', '#874929', '#406578', '#915839'][i % 4]!;
          add(glass, new T.CylinderGeometry(0.057, 0.063, h, 10).translate(x, y + 0.04 + h / 2, z));
          add(glass, new T.CylinderGeometry(0.021, 0.053, 0.11, 10).translate(x, y + h + 0.09, z));
          box('#d7ba87', x, y + 0.12, z, 0.09, 0.075, 0.118);
        }
      }
    for (const x of [-1.65, 0, 1.65]) {
      box(wood, x, 0.24, -0.08, 0.42, 0.4, 0.43);
      box(wood, x, 0.315, 0.435, 1.16, 0.63, 0.24);
      if (x) box(wood, x, 0.645, 0.396, 2.05, 0.05, 0.47);
      box(iron, x, 3, 0, 0.026, 2, 0.026);
      add(iron, new T.CylinderGeometry(0.057, 0.22, 0.18, 18).translate(x, 2.04, 0));
      add(warm, new T.SphereGeometry(0.092, 14, 8).translate(x, 1.95, 0));
    }
  } else {
    for (const x of [-2, 1.65]) {
      box(iron, x, 1.85, -2.25, 1.28, 1.63, 0.11);
      for (const d of [-0.29, 0.29])
        for (const y of [1.47, 2.24]) box('#ffd18a', x + d, y, -2.185, 0.52, 0.7, 0.02);
    }
    for (let i = 0; i < 19; i++) box(iron, -3, 0.28 + i * 0.2, -1.84, 0.74, 0.046, 0.38);
    for (const x of [-3.37, -2.63]) box(iron, x, 2, -1.84, 0.054, 4, 0.062);
    for (let i = 0; i < 5; i++) box(wood, nap ? 0.53 : 0, 0.418, -0.26 + i * 0.11, 2.5, 0.057, 0.1);
    for (const x of [-0.54, 0.92]) box(iron, x, 0.2, -0.07, 0.14, 0.4, 0.44);
  }
  return Array.from(pieces, ([color, parts]) => {
    const geometry = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    return { geometry, color, lit: color === warm || color === '#ffd18a' };
  });
}
export function VixenRoom({ kind }: { kind: string }) {
  const parts = useMemo(() => build(kind), [kind]);
  return (
    <group>
      {parts.map(({ geometry, color, lit }) => (
        <mesh key={color} geometry={geometry}>
          <meshStandardMaterial color={color} emissive={lit ? color : '#000000'} roughness={0.62} />
        </mesh>
      ))}
      <pointLight position={[0, 1.9, 0.42]} color="#ffcd90" intensity={1.8} distance={4} />
      <pointLight position={[-1, 1.8, -1.4]} color="#9985ff" intensity={2} distance={4} />
    </group>
  );
}
