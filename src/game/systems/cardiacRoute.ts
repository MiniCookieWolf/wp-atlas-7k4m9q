import type { Vec3 } from '../../data/types';

// Patient right appears on the viewer's left. +Z is anterior.
export const RIGHT_HEART: Vec3[] = [
  [-1.32, 2.95, 0],
  [-1.32, 1.4, 0],
  [-1.32, 0.38, 0],
  [-1.32, 0, 0],
  [-1.32, -0.52, 0],
  [-1.32, -1.45, 0],
  [-1.25, -2.3, 0.35],
  [-1.08, -2.65, 1.2],
  [-0.91, -2.3, 2.05],
  [-0.84, -1.45, 2.4],
  [-0.84, -0.48, 2.4],
  [-0.84, 0, 2.4],
  [-0.84, 0.48, 2.4],
  [-0.84, 1.55, 2.4],
  [-0.84, 2.35, 2.4],
];
export const LEFT_HEART: Vec3[] = [
  [1.32, 1.4, -1.6],
  [1.32, 1.4, 0],
  ...RIGHT_HEART.slice(2, 14).map(([x, y, z]): Vec3 => [-x, y, z]),
  [0.84, 2.05, 2.4],
  [1.1, 2.69, 2.4],
  [1.74, 2.95, 2.4],
  [2.38, 2.69, 2.4],
  [2.64, 2.05, 2.4],
  [2.64, 1.4, 2.4],
];
export const PULMONARY_RETURN = { position: LEFT_HEART[1]!, lookAt: LEFT_HEART[3]! };
export const SYSTEMIC_RETURN = { position: RIGHT_HEART[1]!, lookAt: RIGHT_HEART[3]! };

export const HEART_GATES = [
  { id: 'tricuspid_valve', position: RIGHT_HEART[3]!, kind: 'av' },
  { id: 'pulmonary_valve', position: RIGHT_HEART[11]!, kind: 'outflow' },
  { id: 'mitral_valve', position: LEFT_HEART[3]!, kind: 'av' },
  { id: 'aortic_valve', position: LEFT_HEART[11]!, kind: 'outflow' },
] as const;

// Default to systemic venous arrival for shared structures and general tours.
export function leftHeartTarget(id: string) {
  return [
    'left_atrium',
    'mitral_valve',
    'left_ventricle',
    'aortic_valve',
    'ascending_aorta',
    'aortic_arch',
    'coronary_arteries',
  ].includes(id);
}
