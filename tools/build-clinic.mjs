// Schematic human reference sections in local metres. +Y points anteriorly
// on the pelvic relief, superiorly on the thorax. +Z faces the viewer.
import { Vector3 } from 'three';
import { grid, oval, tube, save } from './anatomy-surfaces.mjs';
import fs from 'node:fs';
const { cos, sin, PI } = Math,
  tau = 2 * PI;
function rim(id, color, y, w, h, d) {
  grid(id, color, 48, 10, (u, v) => {
    const a = tau * u,
      b = tau * v,
      r = 1 + 0.22 * cos(b);
    return [new Vector3(r * w * cos(a), y + r * h * sin(a), d + 0.0016 * sin(b)), 0.88 + 0.11 * sin(b)];
  });
}
for (const s of [-1, 1]) {
  for (const inner of [false, true]) {
    const h = inner ? 0.044 : 0.059,
      w = inner ? 0.015 : 0.027;
    grid(inner ? '_labia_minora' : '_labia_majora', inner ? '#cc8078' : '#b76e64', 16, 36, (u, v) => {
      const a = tau * u,
        b = PI * v,
        t = sin(b);
      return [
        new Vector3(
          s * t * (w + (inner ? 0.0038 : 0.009) * cos(a)),
          h * cos(b) - 0.001,
          (inner ? 0.006 : 0.002) + t * (inner ? 0.006 : 0.009) * sin(a),
        ),
        0.87 + 0.12 * sin(a),
      ];
    });
  }
}
oval('_vestibule', '#934957', [0, 0, 0], [0.019, 0.046, 0.004]);
oval('_clitoral_glans', '#e39986', [0, 0.04, 0.007], [0.004, 0.005, 0.004]);
rim('_external_urethral_orifice', '#f1bd68', 0.023, 0.004, 0.0045, 0.006);
rim('_vaginal_orifice', '#e6a2a8', -0.023, 0.009, 0.012, 0.006);
await save('clinic_pelvis');
function branch(name, color, pts, r) {
  tube(null, pts, [[1, name, color, r, 0.012]], 10, 8);
}
// Cutaway with separate duct trees, terminal clusters and an adipose bed.
grid('_adipose', '#d59951', 48, 18, (u, v) => {
  const a = tau * u,
    r = v * 0.079;
  return [
    new Vector3(cos(a) * r, sin(a) * r * 0.93, -0.043 * v * v - 0.009),
    0.82 + 0.11 * cos(8 * a + v) * sin(13 * v),
  ];
});
for (let i = 0; i < 10; i++) {
  const a = (tau * i) / 10;
  const p = (r, t = 0, z = 0) => [r * cos(a + t), r * sin(a + t) * 0.93, -0.043 * (r / 0.079) ** 2 + z];
  branch('_ducts', '#ffe1a9', [p(0.004), p(0.021, 0.08), p(0.039)], 0.002);
  for (const s of [-1, 1]) {
    branch('_ducts', '#ffe1a9', [p(0.039), p(0.048, s * 0.1), p(0.059, s * 0.15)], 0.0014);
    for (let j = 0; j < 5; j++) {
      const t = s * 0.15 + 0.082 * sin((j * tau) / 5);
      const r = 0.061 + 0.006 * cos((j * tau) / 5);
      grid('_lobules', '#d98781', 9, 7, (u, v) => {
        const b = PI * v;
        return [
          new Vector3(...p(r, t)).add(
            new Vector3(0.005 * cos(tau * u) * sin(b), 0.005 * sin(tau * u) * sin(b), 0.005 * cos(b)),
          ),
          0.86 + 0.14 * cos(b),
        ];
      });
    }
  }
}
rim('_duct_outlets', '#ffcc8c', 0, 0.006, 0.006, 0.002);
await save('clinic_mammary');
// Enlarged longitudinal cutaway. One main duct opens into a terminal
// duct-lobular unit. The viewing window is a deliberate dissection.
grid(
  'lactiferous_duct',
  '#e9ac92',
  56,
  84,
  (u, v) => {
    const a = tau * u,
      r = 1.44 - 0.49 * v + 0.07 * cos(9 * a + v * 5) + 0.034 * sin(v * 100 + 6 * a);
    return [
      new Vector3(r * cos(a), r * sin(a), 6 - 9 * v),
      0.85 + 0.09 * cos(9 * a + v * 5) + 0.06 * sin(90 * v),
    ];
  },
  (i, j) => j >= 22 && j < 78 && i >= 7 && i < 21,
);
for (let i = 0; i < 7; i++) {
  const a = (tau * i) / 7;
  const p = (r, z, t = 0) => [r * cos(a + t), r * sin(a + t), z];
  branch('terminal_duct', '#f5c680', [p(0.94, -2.975), p(1.35, -4, 0.12), p(2, -5.17)], 0.25);
  for (let j = 0; j < 5; j++) {
    const b = (j * tau) / 5;
    const center = p(2 + 0.41 * cos(b), -5.28 + 0.15 * sin(b), 0.22 * sin(b));
    oval('mammary_lobule', '#ce787a', center, [0.39, 0.39, 0.48]);
  }
}
await save('mammary');
const read = (f) => JSON.parse(fs.readFileSync(f)),
  write = (f, x) => fs.writeFileSync(f, JSON.stringify(x, null, 2) + '\n');
const zone = {
  id: 'mammary',
  title: 'Mammary gland · duct cutaway',
  model: 'models/linda/zones/mammary.glb',
  system: 'reproductive',
  unitScale: 0.001,
  spawn: { position: [0, 0, 3.8], lookAt: [0, 0, -3] },
  entrances: [{ id: 'mammary_to_exterior', to: 'exterior', position: [0, 0, 5.86], radius: 1.22 }],
  minimapRegion: 'thorax',
  teleport: 'debug',
};
for (const who of ['linda', 'vixen']) {
  const root = 'public/content/' + who + '/',
    f = root + 'classmate.json',
    c = read(f),
    v = who === 'vixen';
  const clinic = c.scenarios.find((s) => s.id === 'clinic');
  c.zones = c.zones.filter((z) => z.id !== 'mammary').concat(zone);
  clinic.entrances = clinic.entrances.filter((e) => e.to !== 'mammary');
  if (v) {
    const u = c.zones.find((z) => z.id === 'urinary');
    clinic.entrances = clinic.entrances.filter((e) => !['urinary', 'reproductive_tract'].includes(e.to));
    clinic.entrances.push(
      {
        id: 'enter_urethra',
        bone: 'hips',
        boneOffset: [0, -0.075, 0.084],
        position: [0, 0.979, -0.145],
        radius: 0.017,
        maxBusScale: 0.27,
        to: 'urinary',
        arrival: u.spawn,
      },
      {
        id: 'enter_vagina',
        bone: 'hips',
        boneOffset: [0, -0.091, 0.04],
        position: [0, 0.935, -0.129],
        radius: 0.019,
        maxBusScale: 0.27,
        to: 'reproductive_tract',
        arrival: c.zones.find((z) => z.id === 'reproductive_tract').spawn,
      },
    );
    if (!u.entrances.some((e) => e.to === 'exterior'))
      u.entrances.push({ id: 'urinary_to_exterior', to: 'exterior', position: [0, 2.2, 5.2], radius: 0.48 });
  }
  clinic.entrances.push({
    id: 'enter_mammary',
    bone: 'chest',
    boneOffset: v ? [-0.077, 0.025, 0.175] : [-0.077, 0.009, -0.159],
    position: v ? [-0.077, 1.075, -0.52] : [0.077, 1.05, -0.48],
    to: 'mammary',
    radius: 0.021,
    maxBusScale: 0.17,
    arrival: zone.spawn,
  });
  write(f, c);
  const af = root + 'anatomy.json',
    db = read(af);
  for (const [id, name, latin, fn, fact] of [
    [
      'lactiferous_duct',
      'Lactiferous duct',
      'Ductus lactifer',
      'Carries milk toward an opening on the nipple during lactation.',
      'The open window here is a teaching cutaway through the duct wall.',
    ],
    [
      'terminal_duct',
      'Terminal duct',
      'Ductulus terminalis',
      'Drains a lobule into the branching duct system.',
      'A terminal duct and its lobule form a functional unit.',
    ],
    [
      'mammary_lobule',
      'Mammary lobule',
      'Lobulus glandulae mammariae',
      'Contains glandular units that produce milk during lactation.',
      'Myoepithelial cells contract around secretory units to help eject milk.',
    ],
  ])
    db[id] = {
      name,
      latin,
      system: 'reproductive',
      zone: 'mammary',
      function: fn,
      funFact: fact,
      omniLines: [name + '. ' + fn, fact],
      minimapRegion: 'thorax',
      teleport: false,
    };
  write(af, db);
  const df = root + 'dialogue.json',
    dialogue = read(df);
  dialogue.omni['enterZone:mammary'] = [
    'Mammary duct cutaway. Follow the terminal branches toward the lobules.',
  ];
  dialogue.classmate['enterZone:mammary'] = [
    v
      ? 'A branching duct system. I can follow that on the monitor.'
      : 'Try tracing one duct all the way back to its lobule.',
  ];
  dialogue.classmateUnaware['enterZone:mammary'] = ['Just taking a slow breath.'];
  dialogue.classmateUnaware['scanZone:mammary'] = ['Everything feels quiet.'];
  write(df, dialogue);
}
