// L1. Human-reference teaching surfaces. Tubular lengths and side branches are
// compressed to keep one representative fluid path flyable on a phone.
import * as T from 'three';
import { parts, rails, grid, oval, tube, save } from './anatomy-surfaces.mjs';
import { writeFileSync } from 'node:fs';
const { sin, cos, PI: pi } = Math,
  tau = 2 * pi,
  V = T.Vector3;
const red = '#b84755',
  vein = '#724d90',
  rose = '#d27172',
  peach = '#eeaa81',
  gold = '#efb67f';
// Arterial branch path. Afferent flow enters a looping capillary and meets
// the filtration window. The exit is a one-way simulation across the filter.
tube(
  'renal_vessels',
  [
    [0, 0, 6],
    [0, 0, 2],
    [1, 1, -3],
    [3, 5, -6],
    [3, 8, -9],
    [1, 10, -10],
    [-3, 10, -10],
    [-6, 12, -10],
    [-6, 16, -10],
    [-4, 18, -9],
    [-1, 18, -8],
    [1, 16, -8],
    [2, 15, -10],
    [2, 15, -14],
  ],
  [
    [0.14, 'renal_artery', red, 1.34],
    [0.27, 'renal_segmental_artery', '#bb4856', 1.13],
    [0.4, 'interlobar_artery', '#ce5562', 0.94],
    [0.54, 'arcuate_artery', red, 0.81],
    [0.71, 'cortical_radiate_artery', '#d15b65', 0.69],
    [0.82, 'afferent_arteriole', '#ce5061', 0.57],
    [1, 'glomerulus', '#bd526f', 0.46],
  ],
  240,
  32,
);
for (let i = 0; i < 5; i++) {
  const z = -9 - i * 0.91;
  tube(
    null,
    [
      [2.71, 15, z],
      [3.4, 15, z],
      [4, 16, z],
      [3, 17.5, z],
      [1.8, 17.5, z],
      [1.65, 17.1, z],
    ],
    [[1, 'glomerulus', red, 0.21]],
    24,
    12,
  );
}
tube(
  null,
  [
    [3, 16, -13],
    [4, 16, -14],
    [6, 17, -14],
    [8, 17, -16],
  ],
  [[1, 'efferent_arteriole', red, 0.34]],
  25,
  16,
);
for (let i = 0; i < 4; i++)
  tube(
    null,
    [
      [1.96, 1, -1],
      [2 + i, 1 + i, -1],
      [4 + i, 2 + i, -2],
      [6 + i, 1 + i, -4],
    ],
    [[1, 'renal_segmental_artery', red, 0.32]],
    18,
    12,
  );
grid('glomerular_filtration_barrier', '#ffbc99', 54, 14, (u, t) => [
  new V(2 + 0.465 * t * cos(tau * u), 15 + 0.465 * t * sin(tau * u), -13.88 + 0.035 * t * t),
  0.68 + 0.27 * cos(43 * t) * cos(tau * u * 17),
]);
for (let i = 0; i < 12; i++) {
  const a = (i * tau) / 12;
  tube(
    null,
    [
      [2 + 0.46 * cos(a), 15 + 0.46 * sin(a), -13.82],
      [2 + 0.28 * cos(a), 15 + 0.28 * sin(a), -13.81],
      [2 + 0.12 * cos(a + 0.31), 15 + 0.12 * sin(a + 0.31), -13.8],
    ],
    [[1, 'podocytes', '#fce4ba', 0.022]],
    10,
    8,
  );
}
await save('renal_vessels');
// Long-loop nephron. Tangential folds alternate depth to avoid self-crossings.
tube(
  'nephron',
  [
    [-8, 7, 4],
    [-8, 7, 0],
    [-8, 7, -3],
    [-10, 7, -5],
    [-13, 7, -4],
    [-14, 5, -1],
    [-12, 3, 1],
    [-9, 3, 1],
    [-7, 2, -1],
    [-6, -3, -1],
    [-6, -14, -1],
    [-5, -16, -1],
    [-3, -16, -1],
    [-2, -14, -1],
    [-2, -4, -1],
    [-2, 2, -1],
    [-3, 6, 1],
    [-5, 8, 2],
    [-5, 11, 1],
    [-2, 12, -1],
    [1, 10, -2],
    [2, 8, 0],
    [4, 7, 1],
    [6, 5, 1],
    [6, -4, 1],
    [6, -13, 1],
    [6, -18, 1],
  ],
  [
    [0.043, 'bowman_capsule', '#e9cfaa', 1.72],
    [0.069, 'urinary_pole', peach, 1.06],
    [0.193, 'proximal_convoluted_tubule', gold, 1.04],
    [0.242, 'proximal_straight_tubule', peach, 0.68],
    [0.391, 'loop_of_henle_descending_thin', '#ecac92', 0.52],
    [0.528, 'loop_of_henle_ascending_thin', '#fad09c', 0.52],
    [0.622, 'thick_ascending_limb', '#e5a28a', 0.77],
    [0.647, 'macula_densa', '#9d587e', 0.78],
    [0.74, 'distal_convoluted_tubule', '#ecab88', 0.85],
    [0.79, 'connecting_tubule', '#f4ba7b', 0.88],
    [0.949, 'collecting_duct', '#d99165', 1.04],
    [1, 'papillary_duct', '#f6ca89', 1.32],
  ],
  490,
  32,
);
oval('glomerular_filtration_barrier', rose, [-8, 7, 4], [1.74, 1.74, 0.22]);
for (let i = 0; i < 6; i++) {
  const x = -6.8 + i * 0.57;
  tube(
    null,
    [
      [x, 1, -2.25],
      [x, -5, -2.3],
      [x, -13, -2.6],
      [x + 0.26, -14, -2.6],
      [x + 0.41, -13, -2.6],
      [x + 0.41, -4, -2.3],
      [x + 0.41, 1, -2.25],
    ],
    [
      [0.51, 'vasa_recta', red, 0.085],
      [1, 'vasa_recta', vein, 0.088],
    ],
    60,
    8,
  );
}
for (let i = 0; i < 4; i++)
  tube(
    null,
    [
      [-6, 8, 4 + i * 0.34],
      [-10, 9, 3 + i * 0.34],
      [-13, 8, 1 + i * 0.34],
      [-15.5, 6, -1 + i * 0.34],
      [-14, 2, 1 + i * 0.34],
      [-10, 1, 2 + i * 0.34],
    ],
    [[1, 'peritubular_capillaries', i % 2 ? red : vein, 0.125]],
    45,
    10,
  );
oval('juxtaglomerular_apparatus', '#893e69', [-5.84, 8, 2.1], [0.37, 0.68, 0.73]);
tube(
  null,
  [
    [-6, 9.7, 4],
    [-6, 8.7, 3],
    [-6.3, 8, 2.5],
    [-6.55, 7.5, 2],
  ],
  [[1, 'afferent_arteriole', red, 0.24]],
  32,
  14,
);
await save('nephron');
// Paired open ducts enter real apertures on the posteroinferior wall.
// Circumference parameter uses 0 at posterior midline. Each ureter is
// continued through a matching, uncapped annular lip.
const wall = (i, j) => {
  const a = ((i - 64) * tau) / 128,
    b = (j / 80) * 3.03 - 1.46;
  const smooth = 1 - T.MathUtils.smoothstep(Math.abs(a), 0.35, 0.68);
  const fold =
    (1 - smooth * (1 - T.MathUtils.smoothstep(j, 29, 41))) *
    (0.19 * sin(19 * a + 3 * b) + 0.068 * sin(37 * a - 8 * b)) *
    sin((pi * j) / 80);
  return new V((10.6 + fold) * cos(b) * sin(a), 10 * sin(b), -(9.8 + fold) * cos(b) * cos(a));
};
const inside = (i, j, c) => i >= c - 2 && i < c + 2 && j >= 24 && j < 28;
const lining = new T.Color('#d58082'),
  triangle = new T.Color('#eba29a');
function mucosa(i, j) {
  const w =
    (1 - T.MathUtils.smoothstep(Math.abs(i - 64) - j * 0.279, -1.2, 2.5)) *
    (1 - T.MathUtils.smoothstep(j, 26, 32)) *
    T.MathUtils.smoothstep(j, 0, 4);
  return [
    wall(i, j),
    0.86 +
      0.065 * cos(0.91 * i + sin(j)) +
      0.051 * sin(j * 0.78 + cos(i * 0.84)) +
      0.042 * cos(i * 2.1 + j * 2.21),
    lining.clone().lerp(triangle, w),
  ];
}
const tag = (i, j) =>
  j < 3
    ? 'internal_urethral_orifice'
    : j >= 3 && j < 30 && Math.abs(i - 64) < 3 + j * 0.24
      ? 'bladder_trigone'
      : j > 68
        ? 'detrusor_muscle'
        : 'urinary_bladder';
for (let j = 0; j < 80; j++) {
  let i = 0;
  while (i < 128) {
    const id = tag(i, j);
    let end = i + 1;
    while (end < 128 && tag(end, j) === id) end++;
    grid(
      id,
      id === 'bladder_trigone' ? '#f2b29a' : id === 'detrusor_muscle' ? '#ad515a' : '#da8281',
      end - i,
      1,
      (u, v, k, l) => mucosa(i + k, j + l),
      (k) => inside(i + k, j, 57) || inside(i + k, j, 71),
    );
    i = end;
  }
}
for (const s of [-1, 1]) {
  const y = s === 1 ? 60 : 56,
    cx = s * 16;
  // Half-open renal cutaway. The cortex and pyramids occupy the section face.
  oval(s > 0 ? 'left_kidney' : 'right_kidney', '#893f52', [cx, y, -12], [8, 13.5, 4.5], 0, 0.5);
  oval('renal_cortex', '#ce7669', [cx, y, -11.95], [7.8, 13.1, 4], 0, 0.5);
  for (let i = 0; i < 9; i++) {
    const angle = -1.46 + (2.92 * i) / 8;
    grid('renal_medulla', '#ad575a', 18, 9, (u, t) => {
      const r = (1 - t) * 1.59 + 0.28;
      return [
        new V(
          cx + s * ((5.55 - 4.6 * t) * cos(angle) - r * sin(angle) * cos(tau * u)),
          y + (10.6 - 8.7 * t) * sin(angle) + r * cos(angle) * cos(tau * u),
          -11.95 + r * sin(tau * u),
        ),
        0.93 + 0.12 * sin(11 * tau * u),
      ];
    });
  }
  oval('adrenal_glands', '#e5b55f', [s * 13, y + 15, -12], [3.4, 1.45, 1.68], s * 0.22);
  const hole = s === 1 ? 71 : 57,
    port = wall(hole, 26);
  const pts = [
    [cx + s * 2, y + 2, -10],
    [cx, y + 1, -10],
    [s * 13, y, -10],
    [s * 10.4, y - 1, -10],
    [s * 9.1, y - 4, -10],
    [s * 8.2, y - 9, -10],
    [s * 8, y - 21, -10],
    [s * 7, 20, -8],
    [s * 7.5, 14, -8.5],
    [s * 8.4, 7, -11.5],
    [s * 7, 1, -12.7],
    [s * 5, -3, -11],
    port.toArray(),
  ];
  const key = s === 1 ? 'urinary' : 'contralateral';
  tube(
    key,
    pts,
    [
      [0.023, 'renal_papilla', '#edb38d', 0.69],
      [0.06, 'minor_calyx', '#d58270', 1.07],
      [0.095, 'major_calyx', peach, 1.27],
      [0.16, 'renal_pelvis', '#e4977d', 1.65],
      [0.197, 'ureteropelvic_junction', rose, 0.43],
      [0.704, 'ureters', '#e9aa88', 0.51, 0.117],
      [0.751, 'ureters', '#e9aa88', 0.412, 0.117],
      [0.915, 'ureters', '#e9aa88', 0.49, 0.117],
      [1, 'ureters', '#df907c', 0.425, 0.055],
    ],
    320,
    24,
  );
  const ring = parts.get('ureters').p.slice(-75);
  const border = [];
  for (let i = 0; i < 4; i++) border.push(mucosa(hole - 2 + i, 24));
  for (let i = 0; i < 4; i++) border.push(mucosa(hole + 2, 24 + i));
  for (let i = 0; i < 4; i++) border.push(mucosa(hole + 2 - i, 28));
  for (let i = 0; i < 4; i++) border.push(mucosa(hole - 2, 28 - i));
  function nearest(p) {
    return border.reduce((a, b, i) => (b[0].distanceTo(p) < border[a][0].distanceTo(p) ? i : a), 0);
  }
  const offset = nearest(new V(...ring.slice(0, 3)));
  const dir = (nearest(new V(...ring.slice(18, 21))) - offset + 16) % 16 < 8 ? 1 : -1;
  grid('ureteric_orifice', '#ec9c87', 48, 6, (u, v) => {
    const f = u * 24,
      h = Math.floor(f) % 24,
      a = new V().fromArray(ring, h * 3).lerp(new V().fromArray(ring, 3 * (h + 1)), f % 1);
    const k = (offset + dir * 16 * u + 32) % 16,
      edge = border[Math.floor(k)],
      next = border[(Math.floor(k) + 1) % 16],
      b = edge[0].clone().lerp(next[0], k % 1);
    const rim = new T.Color('#e79390');
    const outer = edge[2]
      .clone()
      .multiplyScalar(edge[1])
      .lerp(next[2].clone().multiplyScalar(next[1]), k % 1);
    const lift = sin(pi * v) ** 2;
    return [
      a.lerp(b, v).addScaledVector(new V(0, -0.015, 0.092), lift),
      1,
      rim.lerp(outer, T.MathUtils.smoothstep(v, 0.18, 0.84)),
    ];
  });
}
oval('spleen', '#803249', [29, 64, -16], [3, 9, 3], -0.18);
// Radial outlet, sewn to the bottom ring. The terminal cross section stays open.
grid('urethra', '#d27a7a', 128, 24, (u, v) => {
  const a = tau * (u - 0.5),
    q = T.MathUtils.smoothstep(v, 0, 0.19);
  const r = 0.77 + 0.044 * sin(9 * a + 3 * v);
  return [
    wall(128 * u, 0)
      .lerp(new V(r * sin(a), -10, -r * cos(a)), q)
      .setY(-10 * sin(1.46) - 9.8 * v)
      .add(new V(0, 0, 2.6 * v * v)),
    0.9 + 0.09 * cos(9 * a),
  ];
});
grid('external_urethral_orifice', '#e8948d', 128, 4, (u, v) => {
  const a = tau * (u - 0.5),
    r = 0.77 + 0.044 * sin(9 * a + 3) + 0.075 * sin(pi * v);
  return [new V(r * sin(a), -10 * sin(1.46) - 9.8 - 0.55 * v, 2.6 + 0.29 * v - r * cos(a))];
});
rails.outlet = [
  [0, -4, -5],
  [0, -7, -1],
  [0, -9.9, 0],
  [0, -12, 0.12],
  [0, -15, 0.67],
  [0, -18, 1.76],
  [0, -20.2, 2.85],
];
await save('urinary_route');
writeFileSync('src/game/systems/renalRails.json', JSON.stringify(rails) + '\n');
