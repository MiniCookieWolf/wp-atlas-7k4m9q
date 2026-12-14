// M13. A sectioned teaching atlas. Flight paths and portals use the same
// coordinates as the surfaces. Long structures are compressed for readability.
import fs from 'node:fs';
import * as T from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { mergeDocuments, prune, unpartition } from '@gltf-transform/functions';
import { grid, oval, tube, parts, save } from './anatomy-surfaces.mjs';
const folder = 'public/models/maris/zones/',
  content = 'public/content/maris/';
fs.mkdirSync(folder, { recursive: true });
const read = (f) => JSON.parse(fs.readFileSync(f)),
  write = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 2) + '\n');
const cfg = read(content + 'classmate.json'),
  db = {},
  graphs = {},
  core = read('public/content/linda/anatomy.json');
const { sin, cos, PI, exp } = Math,
  V = T.Vector3,
  tau = PI * 2;
const coral = '#bd6579',
  plum = '#813f61',
  rose = '#dd8391',
  bone = '#ffe1b3',
  fat = '#e7b369',
  blood = '#bb3951',
  vein = '#755ba4',
  slate = '#52688d';
const title = (id) => id.replaceAll('_', ' ').replace(/^./, (x) => x.toUpperCase());
const get = (id) => cfg.zones.find((z) => z.id === id);
let zone, graph;
function begin(id, label, system, region, unit = 0.018) {
  zone = get(id) ?? { id };
  if (!get(id)) cfg.zones.push(zone);
  Object.assign(zone, {
    title: label,
    system,
    minimapRegion: region,
    model: 'models/maris/zones/' + id + '.glb',
    unitScale: unit,
    entrances: [],
  });
  graph = graphs[id] = { nodes: [], edges: [] };
}
function rail(points, join) {
  let prev = join;
  for (const pos of points) {
    const id = 'm' + graph.nodes.length;
    graph.nodes.push({ id, pos, maxScale: 0.16 });
    if (prev !== undefined) graph.edges.push({ a: 'm' + prev, b: id });
    prev = graph.nodes.length - 1;
  }
}
function gate(to, i, id = zone.id + '_to_' + to, r = 0.39, limit = 0.24) {
  const node = graph.nodes.at(i);
  node.portals = [id];
  zone.entrances.push({ id, to, position: node.pos, radius: r, maxBusScale: limit });
}
function scan(id, description, extra) {
  const [fn, fact] = description.split('|');
  db[id] = {
    name: title(id),
    zone: zone.id,
    system: zone.system,
    minimapRegion: zone.minimapRegion,
    function: fn,
    funFact: fact,
    omniLines: [title(id) + '. ' + fn, fact ?? fn],
    ...extra,
  };
}
function bead(id, color, c, r) {
  grid(id, color, 12, 8, (u, v) => {
    const a = u * tau,
      b = (v - 0.5) * PI;
    return [
      new V(c[0] + r[0] * cos(a) * cos(b), c[1] + r[1] * sin(b), c[2] + r[2] * sin(a) * cos(b)),
      0.84 + 0.11 * sin(b),
    ];
  });
}
function cord(id, c, points, r, n = 18) {
  tube(null, points, [[1, id, c, r, 0.009]], n, 10);
}
function hoop(id, c, x, y, z, w, h, r = 0.055) {
  grid(id, c, 36, 8, (u, v) => [
    new V(
      x + (w + r * cos(tau * v)) * cos(tau * u),
      y + (h + r * cos(tau * v)) * sin(tau * u),
      z + r * sin(tau * v),
    ),
    0.89 + 0.09 * sin(u * tau),
  ]);
}
function cluster(id, c, center, count, scale) {
  for (let i = 0; i < count; i++) {
    const y = ((i + 0.5) * 2) / count - 1,
      r = Math.sqrt(1 - y * y),
      a = 2.4 * i;
    bead(
      id,
      c,
      [center[0] + scale * r * cos(a), center[1] + scale * y, center[2] + scale * r * sin(a)],
      Array(3).fill(scale * 0.39),
    );
  }
}
const axis = (z = 4, n = 8, x = 0) => Array.from({ length: n + 1 }, (_, i) => [x, 0, z * (1 - (i * 2) / n)]);
async function finish(notes, alpha = [], spawn = 1) {
  for (const [id, note] of Object.entries(notes)) scan(id, note);
  for (const id of parts.keys())
    if (!id.startsWith('_') && db[id]?.zone !== zone.id) throw Error(zone.id + ': ' + id);
  zone.spawn = { position: graph.nodes[spawn].pos, lookAt: graph.nodes[spawn + 1].pos };
  await save(zone.id, folder, alpha);
}
cfg.zones = cfg.zones.filter((z) => z.id !== 'nasal_cavity');
for (const s of cfg.scenarios) {
  s.poseModel = 'models/maris/' + (s.id === 'clinic' ? 'clinic' : 'exterior') + '.glb';
  for (const e of s.entrances) {
    if (e.id === 'enter_blowhole')
      Object.assign(e, { to: 'nasal_complex', boneOffset: [-1.04, 3.82, 3.88], radius: 0.84 });
    if (e.id === 'enter_mouth')
      Object.assign(e, { boneOffset: [0, -4.45, 4.85], radius: 0.82, maxBusScale: 0.46 });
    if (e.id.startsWith('enter_ear')) e.boneOffset = [e.id.endsWith('left') ? 5.68 : -5.68, -2.16, -4.07];
    if (e.id === 'enter_pelvis') {
      e.radius = 1.04;
      e.boneOffset = [0, -3.2, 3.6];
    }
    if (e.id === 'enter_mammary') {
      e.radius = 0.8;
      e.boneOffset = [-2.1, -2.75, 3.35];
    }
  }
}
get('exterior').entrances = cfg.scenarios[0].entrances;
begin('mouth', 'Mandibular arcade', 'digestive', 'head');
rail(axis(4));
gate('exterior', 0);
gate('pharynx', 8);
for (const s of [-1, 1]) {
  const side = s > 0 ? 'left' : 'right';
  rail([[s * 0.93, 0, -1.3]], 5);
  gate('middle_ear_' + side, -1, 'jaw_fat_' + side, 0.24, 0.15);
  cord(
    'narrow_mandible',
    bone,
    [
      [s * 0.65, -0.83, 4],
      [s * 1, -0.84, 1],
      [s * 1.4, -0.85, -3.8],
    ],
    0.2,
  );
  for (let j = 0; j < 20; j++) {
    const z = 3.68 - j * 0.32,
      x = s * (0.68 + 0.034 * j);
    for (const h of [-1, 1]) {
      const k = h < 0 ? 'lower_mandibular_teeth' : 'upper_conical_teeth';
      grid(k, bone, 14, 7, (u, v) => [
        new V(
          x + 0.098 * cos(tau * u) * (1 - v * 0.93),
          h * (0.72 - 0.43 * v),
          z + 0.092 * sin(tau * u) * (1 - v * 0.93) + h * 0.075,
        ),
        0.72 + v * 0.25,
      ]);
    }
    hoop('palatal_tooth_sockets', plum, x, 0.72, z, 0.104, 0.08, 0.024);
  }
  for (const dz of [0, 0.39])
    cord(
      'faucial_pillars',
      coral,
      [
        [s * 0.32, 0.79, -2.8 - dz],
        [s * 1.13, 0.21, -2.97 - dz],
        [s * 1.19, -0.64, -3.31 - dz],
      ],
      0.116,
    );
}
grid('suction_tongue', rose, 44, 54, (u, v) => {
  const a = tau * u,
    x = (0.56 + 0.52 * v) * cos(a);
  return [
    new V(x, -0.79 + 0.28 * sin(a) - 0.076 * exp(-x * x * 32), 3.84 - v * 7.4),
    0.88 + 0.055 * sin(63 * u) * cos(121 * v),
  ];
});
for (const soft of [false, true])
  grid(soft ? 'soft_palate' : 'hard_palate', soft ? coral : '#d99088', 42, 34, (u, v) => {
    const a = PI * u;
    return [
      new V(
        (soft ? 1.68 : 1.09 + 0.59 * v) * cos(a),
        0.49 + 0.53 * sin(a) + 0.04 * cos(v * 74),
        soft ? -2 - 2 * v : 4 - 6 * v,
      ),
      0.76 + 0.11 * cos(74 * v),
    ];
  });
for (const s of [-1, 1])
  grid('_cheek', plum, 26, 44, (u, v) => [
    new V(s * (1.1 + 0.59 * v + 0.19 * sin(PI * u)), 0.5 - 1.56 * u, 4 - 8 * v),
  ]);
await finish({
  upper_conical_teeth:
    'These erupted upper teeth are a Maris hybrid feature.|Real sperm whales generally lack visible upper teeth.',
  lower_mandibular_teeth:
    'Conical lower teeth line the narrow mandible.|Real sperm whales can capture squid by suction.',
  palatal_tooth_sockets:
    'These recesses mark the opposing arcade.|In sperm whales, lower teeth fit into upper sockets.',
  narrow_mandible:
    'The lower jaw supports the tooth rows.|Its posterior fat bodies also conduct underwater sound.',
  suction_tongue: 'Tongue retraction increases oral volume and draws prey inward.',
  hard_palate: 'The bony palate braces the oral roof.',
  soft_palate: 'The muscular rear palate borders the pharynx.',
  faucial_pillars: 'Paired folds frame the passage into the pharynx.',
  uvula:
    'This mobile palatal landmark is part of the hybrid teaching model.|It swings when touched by the Omnibus.',
});
begin('nasal_complex', 'Blowhole and nasal complex', 'respiratory', 'head');
rail([
  [0, 0, 4],
  [0, 0, 3],
  [0, 0, 2],
  [0.66, 0, 1],
  [0.9, 0, -1],
  [1, 0, -3],
]);
rail(
  [
    [-0.83, 0, 0.96],
    [-1.35, 0, -0.65],
    [-1.6, 0, -2.3],
  ],
  2,
);
gate('exterior', 0);
gate('pharynx', 5);
gate('spermaceti_organ', 8, 'phonic_lips_to_case');
tube(
  null,
  graph.nodes.slice(0, 3).map((n) => n.pos),
  [
    [0.27, 'blowhole_valve', slate, 0.84],
    [1, 'vestibular_sac', coral, 1.18],
  ],
  32,
);
for (const s of [-1, 1]) {
  const left = s > 0;
  tube(
    null,
    graph.nodes.slice(left ? 3 : 6, left ? 6 : 9).map((n) => n.pos),
    [[1, left ? 'left_nasal_passage' : 'right_nasal_passage', left ? rose : plum, left ? 0.79 : 0.58, 0.048]],
    48,
  );
  oval('nasal_plug', plum, [s * 0.95, 0.76, 1.85], [0.31, 0.26, 0.49]);
  oval('phonic_lips', coral, [-1.6 + s * 0.53, 0, -2.18], [0.14, 0.58, 0.24]);
}
oval('distal_air_sac', slate, [-2.6, 0.62, -1], [0.76, 0.63, 0.91]);
oval('frontal_air_sac', slate, [-2.2, 1.45, -2.6], [1.12, 0.37, 1.01]);
oval('supracranial_basin', bone, [0, -1.6, -0.8], [3, 0.26, 2.4]);
await finish(
  {
    blowhole_valve: 'The single blowhole lies left of the midline.|It seals during a dive.',
    vestibular_sac: 'The vestibule leads into asymmetrical passageways.',
    left_nasal_passage: 'This is the principal route for respiratory air.',
    right_nasal_passage: 'This branch supplies the sound production apparatus.',
    nasal_plug: 'Muscle controls airflow through the nasal complex.',
    phonic_lips: 'Pulses of air drive tissue vibration to generate clicks.',
    distal_air_sac: 'An air interface near the sound source helps redirect acoustic energy.',
    frontal_air_sac: 'This posterior interface reflects sound toward the front of the head.',
    supracranial_basin: 'The skull supports the specialized nasal tissues.',
  },
  ['right_nasal_passage', 'left_nasal_passage'],
);
begin('spermaceti_organ', 'Spermaceti and acoustic lenses', 'nervous', 'head');
rail(axis(5, 10));
gate('nasal_complex', 0, 'case_to_phonic_lips');
tube(null, axis(5, 4), [[1, 'spermaceti_case', bone, 1.76]], 48);
tube(null, axis(4.81, 4), [[1, 'spermaceti_oil_chamber', fat, 1.42]], 64);
for (let j = 0; j < 11; j++) {
  const z = 3.94 - j * 0.76;
  oval('junk_lenses', j % 2 ? fat : bone, [0, -1.18, z], [1.12, 0.54, 0.27], -0.08);
  hoop('melonic_connective_septa', rose, 0, -1.18, z + 0.29, 1.13, 0.55);
}
hoop('anterior_acoustic_lens', fat, 0, 0, 4.9, 1.12, 1.19, 0.19);
for (let i = 0; i < 6; i++)
  hoop('echolocation_focus_zone', '#5ed8dc', 0, 0, 4 - i * 0.31, 0.58 + i * 0.08, 0.58 + i * 0.08, 0.015);
await finish(
  {
    spermaceti_case: 'A connective tissue case surrounds the spermaceti organ.',
    spermaceti_oil_chamber: 'Sound propagates through the wax-rich organ toward the frontal sac.',
    junk_lenses: 'Stacked fat bodies below the case help shape outgoing clicks.',
    melonic_connective_septa: 'Fibrous partitions separate acoustic fat bodies.',
    anterior_acoustic_lens: 'The anterior fat complex helps direct acoustic energy.',
    echolocation_focus_zone:
      'These rings illustrate a directional sound beam.|They are a teaching aid, not a tissue.',
  },
  ['spermaceti_case', 'spermaceti_oil_chamber'],
);
begin('pharynx', 'Goosebeak and paired food channels', 'respiratory', 'neck');
// A central air conduit with a lateral food channel on each side.
// The links between lumina are simulated cross-sections, never food flow.
rail([
  [0, 0, 3.8],
  [0, 0, 2.6],
  [1.43, 0, 1.44],
  [1.57, 0, 0],
  [1.4, 0, -1.52],
  [0, 0, -2.74],
  [0, 0, -3.86],
]);
rail(
  [
    [-1.43, 0, 1.44],
    [-1.57, 0, 0],
    [-1.4, 0, -1.52],
  ],
  1,
);
graph.edges.push({ a: 'm9', b: 'm5' });
rail([
  [0, 2.9, 0],
  [0, 1.7, 0],
  [0, 0, 0],
  [0, -1.68, 0],
  [0, -2.9, 0],
]);
graph.edges.push({ a: 'm12', b: 'm3', membrane: true });
for (const s of [-1, 1]) {
  tube(
    null,
    [
      [0, 0, 2.48],
      [s * 1.43, 0, 1.44],
      [s * 1.57, 0, 0],
      [s * 1.4, 0, -1.52],
      [0, 0, -2.6],
    ],
    [[1, 'piriform_food_channels', coral, 0.69]],
    60,
    24,
  );
  rail([[s * 0.34, 2.19, 0]], 11);
  gate(
    'middle_ear_' + (s > 0 ? 'left' : 'right'),
    -1,
    'pharynx_to_auditory_tube_' + (s > 0 ? 'left' : 'right'),
    0.26,
  );
}
tube(
  null,
  [
    [0, 2.98, 0],
    [0, 0, 0],
    [0, -3, 0],
  ],
  [
    [0.23, 'epiglottic_spool', rose, 0.58],
    [0.56, 'goosebeak_larynx', bone, 0.52],
    [1, 'arytenoid_cartilage_tube', coral, 0.64],
  ],
  54,
);
hoop('cricopharyngeus', rose, 0, 0, -3.5, 0.82, 0.13 + 0.69, 0.14);
tube(
  null,
  [
    [0, 1.6, 0],
    [0, 2, 0],
  ],
  [[1, 'palatopharyngeal_sphincter', plum, 0.75]],
  8,
);
gate('mouth', 0);
gate('esophagus', 6);
gate('nasal_complex', 10);
gate('trachea', 14);
await finish(
  {
    epiglottic_spool: 'The elongated epiglottis contributes to the projecting larynx.',
    goosebeak_larynx:
      'The laryngeal projection fits into the nasal route.|The model separates the air and food passages.',
    arytenoid_cartilage_tube: 'The arytenoid cartilages support the airway.',
    piriform_food_channels: 'Prey can travel on either side of the larynx.',
    cricopharyngeus: 'Muscle regulates entry into the esophagus.',
    palatopharyngeal_sphincter: 'This muscular ring embraces the laryngeal projection.',
  },
  ['goosebeak_larynx', 'piriform_food_channels'],
);

for (const side of ['left', 'right']) {
  const s = side === 'left' ? 1 : -1,
    ear = 'ear_canal_' + side,
    mid = 'middle_ear_' + side;
  const suffix = (key) => key + (s < 0 ? '_right' : '');
  const sided = (notes) => Object.fromEntries(Object.entries(notes).map(([k, v]) => [suffix(k), v]));
  begin(ear, title(side) + ' ear canal', 'nervous', 'head', 0.007);
  const pts = [
    [s, 1, 3],
    [s * 0.76, 0.6, 2],
    [s * 0.4, 0, 1],
    [0, 0, 0],
    [0, -0.25, -1],
    [0, -0.25, -2.5],
  ];
  rail(pts);
  gate('exterior', 0, 'canal_to_exterior_' + side);
  gate(mid, 5, 'phase_eardrum_' + side, 0.31, 0.025);
  tube(
    null,
    pts,
    [
      [0.18, suffix('pinna_canal_inlet'), slate, 0.82],
      [0.34, suffix('muscular_dive_seal'), coral, 0.65],
      [0.53, suffix('ceruminous_plug_fold'), fat, 0.62, 0.13],
      [1, suffix('external_auditory_meatus'), rose, 0.56],
    ],
    72,
  );
  oval(suffix('tympanic_conus'), bone, [0, -0.25, -2.86], [0.57, 0.57, 0.095]);
  await finish(
    sided({
      pinna_canal_inlet:
        'Maris has external pinnae for hearing on land.|Real whales lack external ear flaps.',
      muscular_dive_seal: 'This hybrid canal narrows underwater. Use the jaw pathway instead.',
      ceruminous_plug_fold: 'Wax accumulates in cetacean ear canals.',
      external_auditory_meatus: 'This hybrid passage conducts sound in air.',
      tympanic_conus: 'The membrane marks the boundary of the middle ear.|Crossing it is simulated.',
    }),
  );
  begin(mid, title(side) + ' ear and jaw receiver', 'nervous', 'head', 0.007);
  rail(axis(3, 6));
  rail(
    [
      [s * 1.45, 0, 0],
      [s * 2.55, 0, 0],
      [s * 4, 0, 0],
    ],
    3,
  );
  gate(ear, 0, 'return_eardrum_' + side, 0.37, 0.025);
  gate('pharynx', 6, 'auditory_tube_to_pharynx_' + side);
  gate('mouth', 9, 'acoustic_fat_to_mouth_' + side);
  tube(
    null,
    [
      [s * 1, 0, 0],
      [s * 4, 0, 0],
    ],
    [[1, suffix('acoustic_fat_body'), fat, 0.71]],
    36,
  );
  oval(suffix('mandibular_pan_bone'), bone, [s * 2.51, -0.78, 0], [1.54, 0.14, 0.69]);
  oval(suffix('tympanoperiotic_bulla'), bone, [0, -1.25, 0], [1.38, 0.52, 1.8]);
  for (let j = 0; j < 3; j++) {
    const x = s * (0.81 - j * 0.51);
    cord(
      suffix(['malleus', 'incus', 'stapes'][j]),
      bone,
      [
        [x + 0.24 * s, 0.96, 1.5 - j * 0.53],
        [x, 0.79, 1.3 - j * 0.53],
        [x - 0.25 * s, 0.97, 0.98 - j * 0.53],
      ],
      0.105,
    );
  }
  for (let i = 0; i < 26; i++)
    bead(
      suffix('tympanic_sinus_foam'),
      slate,
      [sin(i * 4) * 1.4, -1.78 + 0.13 * cos(i), i * 0.136 - 1.7],
      [0.26, 0.24, 0.23],
    );
  cord(
    suffix('cochlea_spiral'),
    fat,
    Array.from({ length: 54 }, (_, i) => [
      -s * 1.23,
      0.31 + (0.69 - i * 0.011) * cos(i * 0.31),
      (0.69 - i * 0.011) * sin(i * 0.31),
    ]),
    0.089,
    94,
  );
  hoop(suffix('eustachian_orifice'), rose, 0, 0, -2.85, 0.72, 0.72, 0.14);
  await finish(
    sided({
      acoustic_fat_body: 'Specialized fats transmit underwater vibrations toward the ear.',
      mandibular_pan_bone: 'The thin jaw wall borders the acoustic fat body.',
      tympanoperiotic_bulla: 'Dense bones enclose the hearing apparatus.',
      malleus: 'The hammer transfers vibration to the incus.',
      incus: 'The anvil links malleus and stapes.',
      stapes: 'The stirrup acts at the oval window.',
      tympanic_sinus_foam: 'The surrounding sinus system helps isolate the ear acoustically.',
      cochlea_spiral: 'Sensory cells convert mechanical vibration into nerve signals.',
      eustachian_orifice: 'The auditory tube connects with the pharynx.',
    }),
    [suffix('acoustic_fat_body')],
  );
}
begin('trachea', 'Reinforced airway and tracheal bronchus', 'respiratory', 'neck');
rail([
  [0, 0, 4],
  [0, 0, 3],
  [0, 0, 2],
  [0, 0, 1],
  [0, 0, 0],
  [-0.86, 0, -1],
  [-1.51, 0, -2],
  [-1.78, 0, -3],
]);
rail(
  [
    [0.86, 0, -1],
    [1.51, 0, -2],
    [1.78, 0, -3],
  ],
  4,
);
rail(
  [
    [-1.02, 0, 1.56],
    [-2.17, 0, 0.91],
    [-3.03, 0, 0.27],
  ],
  2,
);
gate('pharynx', 0);
gate('lungs', 7, 'trachea_to_lungs');
gate('lungs', 10, 'trachea_to_left_lung');
gate('lungs', 13, 'tracheal_bronchus_to_lungs');
grid(
  '_tracheal_lining',
  rose,
  56,
  48,
  (u, v) => [new V(0.9 * cos(tau * u), 0.9 * sin(tau * u), 4.2 * (1 - v))],
  (i, j) => i >= 21 && i < 35 && j >= 21 && j < 38,
);
for (let j = 0; j < 14; j++)
  if (j < 6 || j > 11) hoop('cartilage_rings', bone, 0, 0, 4.11 - j * 0.29, 0.94, 0.94, 0.085);
for (const [i, k] of [
  [5, 'right_main_bronchus'],
  [8, 'left_main_bronchus'],
  [11, 'tracheal_bronchus'],
])
  tube(
    null,
    graph.nodes.slice(i, i + 3).map((n) => n.pos),
    [[1, k, coral, i === 11 ? 0.55 : 0.74, 0.044]],
    38,
  );
oval('carina', rose, [0, -0.04, -1.31], [0.14, 0.69, 0.58]);
await finish({
  cartilage_rings: 'Cartilage resists airway collapse.',
  tracheal_bronchus: 'A separate branch leaves above the main fork for the right lung.',
  right_main_bronchus: 'This branch supplies the right lung.',
  left_main_bronchus: 'This branch supplies the left lung.',
  carina: 'A ridge divides the main bronchial entrances.',
});
begin('lungs', 'Dive lung and terminal airways', 'respiratory', 'thorax');
rail(axis());
gate('trachea', 0);
gate('bloodstream', 8, 'lungs_alveoli_to_bloodstream');
for (const s of [-1, 1]) {
  oval('unlobed_lung_parenchyma', coral, [s * 2.38, 0.08, -0.55], [1.38, 1.6, 3.6], s * 0.16);
  oval('pleural_dome', rose, [s * 2.38, 0.08, 2.1], [1.08, 1.1, 0.98]);
  for (let j = 0; j < 6; j++)
    cord(
      'reinforced_bronchioles',
      bone,
      [
        [s * 0.77, 0, 2.4 - j * 0.8],
        [s * 1.43, 0.22 * cos(j), 2 - j * 0.8],
        [s * 2.1, sin(j) * 0.79, 1 - j * 0.8],
      ],
      0.12,
    );
}
for (let j = 0; j < 8; j++) hoop('alveolar_sphincters', rose, 0, 0, 1.8 - 0.61 * j, 1.01, 0.94, 0.086);
for (let i = 0; i < 10; i++)
  cord(
    'pulmonary_capillary_bed',
    i % 2 ? blood : vein,
    Array.from({ length: 20 }, (_, j) => [
      1.04 * cos(j * 0.36),
      1.04 * sin(j * 0.36),
      -3.94 + i * 0.17 + 0.062 * cos(j * 3),
    ]),
    0.053,
    32,
  );
await finish(
  {
    unlobed_lung_parenchyma:
      'The lung tissue contains compressible air spaces.|Compression at depth can limit nitrogen uptake but does not eliminate diving risks.',
    pleural_dome: 'A serous covering permits sliding during ventilation.',
    reinforced_bronchioles: 'Support extends into small cetacean airways.',
    alveolar_sphincters:
      'These rings illustrate muscular control of distal airways.|The narrowing during a dive is schematic.',
    pulmonary_capillary_bed: 'Blood exchanges gases across thin tissue barriers.',
  },
  ['unlobed_lung_parenchyma'],
);
begin('brain', 'Auditory cortex and cranial circulation', 'nervous', 'head');
rail(axis());
gate('bloodstream', 0, 'brain_bbb_to_bloodstream');
gate('bloodstream', 8, 'brain_to_retia');
for (const s of [-1, 1]) {
  grid('cerebral_hemispheres', '#ce9497', 108, 68, (u, v) => {
    const a = tau * u,
      b = PI * v,
      fold = 0.113 * sin(31 * a + 2 * sin(b * 12)) * sin(b * 26 + sin(6 * a));
    return [
      new V(
        s * 2.85 + (1.93 + fold) * sin(b) * cos(a),
        0.77 + (1.99 + fold) * cos(b),
        (3.24 + fold) * sin(b) * sin(a),
      ),
      0.78 + fold * 1.85,
    ];
  });
  for (let j = 0; j < 8; j++)
    cord(
      'acoustic_auditory_cortex',
      '#cd7394',
      [
        [s * 1.12, 0.39 + j * 0.1, -0.8],
        [s * 0.94, 0.28 + j * 0.1, 0.03],
        [s * 1.17, 0.4 + j * 0.1, 0.77],
      ],
      0.049,
    );
  for (let j = 0; j < 12; j++)
    bead('cerebellum', rose, [s * 0.97, -1.19, -1.3 - 0.14 * j], [0.8, 0.71, 0.118]);
  for (let j = 0; j < 10; j++)
    cord(
      'rete_caroticum_plexus',
      j % 2 ? blood : vein,
      [
        [s * (0.65 + j * 0.084), -1, 2.99],
        [s * 1.21, -1.35 + j * 0.06, 1.4],
        [s * (0.7 + j * 0.13), -1.21, -0.42],
      ],
      0.041,
    );
}
oval('brainstem', bone, [0, -1.71, -1.1], [0.54, 0.54, 2.27]);
oval('pituitary_gland', '#b880a7', [0, -1.02, 1.37], [0.29, 0.23, 0.26]);
hoop('blood_brain_barrier', vein, 0, 0, 3.72, 0.91, 0.91, 0.12);
await finish({
  cerebral_hemispheres: 'Deep folds increase cortical surface area.',
  acoustic_auditory_cortex: 'Auditory circuits process returning echoes.',
  cerebellum: 'The cerebellum coordinates movement.',
  brainstem: 'Brainstem circuits regulate vital functions.',
  pituitary_gland: 'This endocrine gland releases hormones under hypothalamic control.',
  rete_caroticum_plexus: 'Arterial networks may buffer pressure changes associated with swimming.',
  blood_brain_barrier:
    'Specialized capillaries regulate exchange with nervous tissue.|The portal simulates crossing this barrier.',
});
begin('esophagus', 'Expandable esophagus', 'digestive', 'neck');
const es = [
  [0, 0, 4],
  [0.2, 0, 2],
  [0.36, -0.06, 0],
  [0, 0, -2],
  [-0.3, 0, -4],
];
rail(es);
gate('pharynx', 0);
gate('stomach', 4);
tube(
  null,
  es,
  [
    [0.8, 'esophageal_mucosa', rose, 1.11, 0.121],
    [1, 'lower_esophageal_sphincter', plum, 0.67],
  ],
  108,
  46,
);
for (let j = 0; j < 16; j++) hoop('muscularis_wall', coral, 0.2, -0.01, 3.7 - j * 0.4, 1.19, 1.19, 0.11);
await finish(
  {
    esophageal_mucosa: 'Longitudinal folds allow expansion around prey.',
    muscularis_wall: 'Coordinated contractions propel prey toward the stomach.',
    lower_esophageal_sphincter: 'The distal muscular boundary helps limit reflux.',
  },
  ['esophageal_mucosa'],
);
begin('stomach', 'Three gastric chambers', 'digestive', 'abdomen');
rail(axis(7, 14));
gate('esophagus', 0);
gate('small_intestine', 14);
const widths = [0.89, 2.4, 2.53, 1.69, 0.89, 1.83, 2.12, 2, 1.68, 0.7, 0.64, 1.46, 1.76, 1.51, 0.85];
tube(
  null,
  axis(7, 4),
  widths.map((r, i) => [
    (i + 1) / 15,
    i <= 4
      ? 'forestomach_chamber'
      : i <= 8
        ? 'main_fundic_stomach'
        : i <= 10
          ? 'connecting_channel'
          : 'pyloric_stomach',
    [rose, coral, plum, '#ca8177'][i <= 4 ? 0 : i <= 8 ? 1 : i <= 10 ? 2 : 3],
    r,
    i > 4 && i < 9 ? 0.12 : 0.046,
  ]),
  180,
  54,
);
for (let i = 0; i < 13; i++) {
  const a = (tau * i) / 13;
  cord(
    'gastric_rugae',
    rose,
    [
      [1.22 * cos(a), 1.22 * sin(a), 1.7],
      [1.65 * cos(a + 0.11), 1.65 * sin(a + 0.11), 0.63],
      [1.27 * cos(a), 1.27 * sin(a), -0.65],
    ],
    0.088,
  );
}
for (let j = 0; j < 16; j++) {
  const x = ((j % 4) - 1.5) * 0.31,
    z = 4.24 + 0.29 * Math.floor(j / 4);
  grid('squid_beaks_cluster', '#653940', 10, 6, (u, v) => [
    new V(
      x + 0.15 * (1 - v) * cos(u * tau) + 0.16 * v * v,
      -1.97 + v * 0.46,
      z + 0.12 * (1 - v) * sin(u * tau),
    ),
  ]);
}
await finish({
  forestomach_chamber: 'This muscular first chamber handles mechanical breakdown.',
  main_fundic_stomach: 'Glandular tissue supplies digestive secretions.',
  connecting_channel: 'A narrow passage joins glandular chambers.',
  pyloric_stomach: 'This chamber regulates delivery to the duodenum.',
  gastric_rugae: 'Folds allow the stomach to distend.',
  squid_beaks_cluster: 'Hard squid beaks resist digestion.',
});
for (const small of [true, false]) {
  begin(
    small ? 'small_intestine' : 'large_intestine',
    small ? 'Small intestine and villi' : 'Colon and ambergris specimen',
    'digestive',
    'abdomen',
  );
  const pts = Array.from({ length: 26 }, (_, i) => [
    1.58 * sin(i * 0.44),
    0.53 * cos(i * 0.31),
    9 - i * 0.72,
  ]);
  rail(pts);
  gate(small ? 'stomach' : 'small_intestine', 0);
  gate(small ? 'large_intestine' : 'exterior', 25);
  if (small) {
    gate('hepatobiliary', 4);
    gate('bloodstream', 15, 'small_intestine_villi_to_bloodstream');
    tube(
      null,
      pts,
      [
        [0.2, 'duodenal_ampulla', rose, 1.03],
        [0.92, 'jejunal_folds', '#dc907e', 0.87, 0.093],
        [1, 'ileocolic_junction', coral, 0.71],
      ],
      220,
      36,
    );
    for (let j = 8; j < 22; j++)
      for (let i = 0; i < 10; i++) {
        const [x, y, z] = pts[j],
          a = (i * tau) / 10;
        bead('intestinal_villi', '#ecac85', [x + 0.68 * cos(a), y + 0.68 * sin(a), z], [0.061, 0.122, 0.06]);
      }
    await finish({
      duodenal_ampulla: 'The model marks the entry of digestive secretions.',
      jejunal_folds: 'Mucosal folds increase absorptive surface area.',
      intestinal_villi: 'Nutrients cross the epithelium to enter blood or lymph.',
      ileocolic_junction: 'This transition leads into the large intestine without a prominent cecal pouch.',
    });
  } else {
    tube(null, pts, [[1, 'colon_lumen', coral, 1.28, 0.09]], 198, 44);
    cluster('ambergris_concretion', '#ae916d', [0.76, -0.81, 3.85], 17, 0.26);
    await finish({
      colon_lumen: 'The large intestine reclaims water and electrolytes.',
      ambergris_concretion:
        'This teaching specimen illustrates a rare intestinal concretion.|One hypothesis links ambergris to indigestible prey fragments.',
    });
  }
}
begin('hepatobiliary', 'Liver and associated organs', 'digestive', 'abdomen');
rail(axis());
gate('small_intestine', 0);
gate('bloodstream', 8);
for (const s of [-1, 1]) oval('bilobed_liver', '#904258', [s * 2.58, 0.63, 0.29], [1.81, 1.9, 2.7], s * 0.17);
cord(
  'hepatic_portal_sinus',
  vein,
  [
    [1.31, -0.87, 2.9],
    [1.12, -0.27, 0.5],
    [1.26, 0.51, -2.9],
  ],
  0.25,
);
cord(
  'common_bile_duct',
  fat,
  [
    [-1.1, -0.84, 3.5],
    [-1.43, -0.34, 1.03],
    [-1, 0.1, -0.81],
  ],
  0.16,
);
for (let i = 0; i < 17; i++)
  bead('pancreas', fat, [0.34 * sin(i), -1.41, 0.19 * i - 0.8], [0.51, 0.28, 0.25]);
oval('dive_spleen', plum, [-1.5, -1.1, -2.4], [0.91, 0.61, 1.24]);
await finish({
  bilobed_liver: 'The liver processes absorbed nutrients and produces bile.',
  hepatic_portal_sinus: 'Portal blood delivers nutrients from the gut.',
  common_bile_duct: 'Bile drains toward the intestine.|This cetacean model has no gallbladder.',
  pancreas: 'The pancreas provides digestive enzymes and endocrine hormones.',
  dive_spleen:
    'Splenic tissue filters blood and participates in immune responses.|Blood storage capacity differs among diving mammals.',
});
begin('integumentary', 'Skin, blubber and heat exchange', 'integumentary', 'limbs');
rail(axis());
gate('exterior', 0);
gate('musculoskeletal', 8);
gate('bloodstream', 4);
for (const s of [-1, 1]) {
  for (const [name, color, y] of [
    ['epidermis_wrinkled_layer', slate, 1.81],
    ['blubber_hypodermis', fat, 2.15],
    ['_deep_muscle', '#5a233b', 2.76],
  ]) {
    grid(name, color, 56, 64, (u, v) => [
      new V(7 * u - 3.5, s * (y + 0.09 * sin(51 * u + cos(15 * v)) + 0.04 * cos(88 * v)), 8 * v - 4),
      0.86 + 0.09 * cos(51 * u + cos(15 * v)),
    ]);
  }
  for (let i = 0; i < 28; i++)
    cord(
      'collagen_fiber_lattice',
      bone,
      [
        [-3, s * 1.53, i * 0.25 - 3.8],
        [0, s * 1.62, i * 0.25 - 3.53],
        [3, s * 1.51, i * 0.25 - 3.2],
      ],
      0.022,
    );
  for (let i = 0; i < 12; i++)
    cord(
      'subdermal_vasoconstrictor_plexus',
      i % 2 ? blood : vein,
      [
        [i * 0.41 - 2.4, s * 1.41, 3.6],
        [i * 0.41 - 2.2, s * 1.26, 0],
        [i * 0.41 - 2.46, s * 1.39, -3.6],
      ],
      0.037,
    );
  cord(
    'fluke_countercurrent_vessels',
    s > 0 ? blood : vein,
    [
      [1.2, s * 0.13, 3.8],
      [1.46, s * 0.13, 0],
      [1.11, s * 0.13, -3.8],
    ],
    0.12,
  );
}
await finish({
  epidermis_wrinkled_layer: 'The outer skin forms a protective barrier.',
  blubber_hypodermis: 'Blubber provides insulation and energy storage.',
  collagen_fiber_lattice: 'Collagen resists tension in the skin.',
  subdermal_vasoconstrictor_plexus: 'Blood flow near the skin changes heat loss.',
  fluke_countercurrent_vessels: 'Adjacent arteries and veins transfer heat between opposing flows.',
});
begin('musculoskeletal', 'Axial skeleton and flukes', 'skeletal', 'limbs', 0.036);
rail(axis(6, 12));
gate('bloodstream', 0);
gate('integumentary', 12);
oval('spermaceti_supracranial_skull', bone, [0, 2.23, 4.34], [2.12, 1.2, 1.7], 0, 0.54);
for (let i = 0; i < 20; i++) {
  const z = 3.3 - 0.41 * i;
  bead(i < 10 ? 'thoracic_vertebrae' : 'caudal_vertebrae', bone, [0, 1.19, z], [0.33, 0.31, 0.24]);
  for (const s of [-1, 1]) {
    if (i < 10)
      cord(
        'floating_ribs',
        bone,
        [
          [0, 1.32, z],
          [s * 1.57, 1.17, z],
          [s * 1.94, -0.2, z],
          [s * 1.21, -1.23, z],
        ],
        0.084,
      );
  }
}
for (const s of [-1, 1]) {
  cord(
    'humanoid_limb_bones',
    bone,
    [
      [s * 1.76, 1.02, 3],
      [s * 3, 0.21, 1],
      [s * 3.49, -1.42, -0.48],
    ],
    0.21,
  );
  oval('myoglobin_epaxial_muscle', '#672137', [s * 0.74, 1.86, -1.42], [0.6, 0.57, 3.54]);
  grid('fibrous_fluke_core', slate, 32, 28, (u, v) => [
    new V(s * v * 3.65, 1.13 + 0.19 * sin(tau * u) * (1 - v), -5.11 + cos(tau * u) * (1 - v) + 0.68 * v),
  ]);
}
await finish({
  spermaceti_supracranial_skull: 'The cranial basin supports acoustic tissues.',
  floating_ribs: 'Flexible rib attachments accommodate changes in chest volume.',
  thoracic_vertebrae: 'These vertebrae articulate with ribs.',
  humanoid_limb_bones: 'Maris has hybrid limbs.|Real whales lack weight-bearing hind limbs.',
  caudal_vertebrae: 'The tail vertebrae transmit swimming forces.',
  fibrous_fluke_core: 'Dense connective tissue supports the flukes without bones.',
  myoglobin_epaxial_muscle: 'Myoglobin binds oxygen in swimming muscle.',
});
begin('reproductive_tract', 'Clinical section · uterine horns', 'reproductive', 'pelvis');
zone.teleport = 'debug';
rail([
  [0, 0, 4],
  [0, 0, 3],
  [0, 0, 2],
  [0, 0, 1],
  [0, 0, 0],
  [0, 0, -1],
  [0, 0, -2],
]);
gate('exterior', 0, 'reproductive_to_exterior');
tube(
  null,
  [
    [0, 0, 4.16],
    [0, 0, -1.98],
  ],
  [
    [0.09, 'urogenital_slit', plum, 0.83],
    [0.49, 'vaginal_mucosa_folds', rose, 1.02, 0.14],
    [0.67, 'cervix', coral, 0.58],
    [1, 'bicornuate_uterus', rose, 1.29],
  ],
  96,
  38,
);
for (const s of [-1, 1]) {
  const branch = [
    [s * 0.59, 0, -2.56],
    [s * 1.47, 0, -3.08],
    [s * 2.3, 0.48, -4.22],
  ];
  rail(branch, 6);
  tube(null, branch, [[1, 'uterine_horns', coral, 0.58]], 38);
  oval('ovaries', fat, [s * 2.92, 0.91, -4.93], [0.46, 0.32, 0.57]);
}
await finish({
  urogenital_slit: 'The external fold protects the urogenital openings.',
  vaginal_mucosa_folds: 'Mucosal folds line this muscular passage.',
  cervix: 'The cervical canal connects the vagina and uterine body.',
  bicornuate_uterus: 'The short uterine body branches into paired horns.',
  uterine_horns: 'Each horn extends toward an oviduct.',
  ovaries: 'Ovaries produce oocytes and secrete hormones.',
});
begin('mammary', 'Clinical section · mammary gland', 'reproductive', 'pelvis', 0.006);
zone.teleport = 'debug';
rail(axis());
gate('exterior', 0);
tube(
  null,
  axis(4, 4),
  [
    [0.22, 'mammary_slit', slate, 0.74],
    [0.76, 'mammary_cistern', rose, 1.24],
    [1, '_duct', coral, 0.83],
  ],
  68,
);
for (let i = 0; i < 8; i++) {
  const a = (tau * i) / 8;
  cord(
    '_duct',
    fat,
    [
      [0.81 * cos(a), 0.81 * sin(a), -2.9],
      [1.48 * cos(a), 1.48 * sin(a), -3.31],
      [2.1 * cos(a), 2.1 * sin(a), -3.96],
    ],
    0.12,
  );
  cluster('alveolar_lobules', rose, [2.1 * cos(a), 2.1 * sin(a), -4], 15, 0.44);
}
await finish(
  {
    mammary_slit: 'Paired recesses flank the urogenital region in female cetaceans.',
    mammary_cistern: 'This enlarged teaching section illustrates a collecting space for milk.',
    alveolar_lobules: 'Secretory units drain into branching mammary ducts.',
  },
  ['mammary_cistern'],
);
// Preserve the calibrated cardiac motion attributes and nephron centerlines
// from the shared mammalian simulation. Replace species-specific anatomy.
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const original = read('public/content/linda/classmate.json');
for (const id of ['urinary', 'renal_vessels', 'nephron', 'heart', 'bloodstream']) {
  zone = get(id);
  const source = original.zones.find((z) => z.id === id);
  const d = await io.read('public/' + source.model),
    r = d.getRoot();
  zone.model = 'models/maris/zones/' + id + '.glb';
  zone.entrances = source.entrances.filter((e) => e.to !== 'reproductive_tract');
  if (id === 'urinary') {
    zone.title = 'Reniculate kidneys and urinary tract';
    for (const n of r.listNodes())
      if (['right_kidney', 'left_kidney', 'renal_cortex', 'renal_medulla', 'spleen'].includes(n.getName()))
        n.dispose();
    for (const s of [-1, 1]) {
      const y = s === 1 ? 60 : 56;
      for (let i = 0; i < 132; i++) {
        const a = i * 2.4,
          rho = Math.sqrt(i / 132);
        const x = s * 21 + rho * cos(a) * 7.8,
          t = y + rho * sin(a) * 12.52;
        const z = -14.2 + 1.28 * rho;
        bead('reniculate_lobules', i % 3 ? '#98485b' : '#ae5263', [x, t, z], [0.91, 1.13, 1.16]);
        if (i % 6 === 0)
          cord(
            'renicular_calyces',
            fat,
            [
              [x, t, z + 0.69],
              [x * 0.74 + s * 3.5, t * 0.68 + y * 0.32, -12.06],
              [s * 15.5, y, -11.38],
            ],
            0.102,
            9,
          );
      }
    }
    scan(
      'reniculate_lobules',
      'Many small reniculi form each kidney.|Each has its own cortex and medullary tissue. Counts here are illustrative.',
    );
    scan('renicular_calyces', 'Small collecting spaces drain the individual reniculi.');
  }
  if (id === 'heart') {
    for (const s of [-1, 1])
      for (let j = 0; j < 18; j++) {
        const x = s * (0.61 + j * 0.13);
        cord(
          'thoracic_retia_mirabilia',
          j % 3 ? blood : coral,
          [
            [x, -1.9, -3.7],
            [x + s * 0.22, 0.3, -3.7],
            [x, 2, -3.6],
            [x * 0.62, 3.7, -3.21],
          ],
          0.046,
        );
      }
    grid('aortic_bulb', blood, 38, 16, (u, v) => {
      const r = 0.71 + 0.13 * sin(v * PI);
      return [new V(2.64 + r * cos(tau * u), 1.32 + 0.66 * v, 2.4 + r * sin(tau * u))];
    });
    cord(
      'coronary_sulcus',
      fat,
      [
        [-3, 0.42, -2.47],
        [0, 0.14, -2.65],
        [3, 0.32, -2.58],
      ],
      0.14,
    );
    scan('aortic_bulb', 'The elastic arterial wall stores energy during ejection and recoils between beats.');
    scan('thoracic_retia_mirabilia', 'These arterial networks may damp pressure pulses during swimming.');
    scan('coronary_sulcus', 'This groove marks the boundary between atria and ventricles.');
    // The retia feed the brain through the vascular map, never across the septum.
  }
  if (id === 'bloodstream') {
    for (const s of [-1, 1])
      for (let i = 0; i < 8; i++)
        cord(
          'fluke_vascular_plexus',
          i % 2 ? blood : vein,
          [
            [s * 5, 2, i * 0.19],
            [s * 5.4, 0, i * 0.19],
            [s * 5, -2, i * 0.19],
          ],
          0.065,
        );
    scan('fluke_vascular_plexus', 'Arteries and veins exchange heat in the flukes.');
  }
  if (id === 'nephron' || id === 'renal_vessels') {
    const key = id === 'nephron' ? 'renicular_vasa_recta' : 'renicular_arteries';
    for (let i = 0; i < 10; i++)
      cord(
        key,
        i % 2 ? blood : vein,
        [
          [10 + i * 0.2, 8, 1],
          [10 + i * 0.2, -7, 1],
          [10 + i * 0.2, -9, 0.04],
          [10 + i * 0.2, 6, -1],
        ],
        0.067,
      );
    scan(
      key,
      id === 'nephron'
        ? 'These vessels help maintain medullary concentration gradients.'
        : 'Arterial branches supply individual kidney lobules.',
    );
  }
  if (parts.size) {
    await save(id, folder);
    const patch = await io.read(folder + id + '.glb'),
      map = mergeDocuments(d, patch),
      other = map.get(patch.getRoot().listScenes()[0]);
    for (const n of other.listChildren()) r.listScenes()[0].addChild(n);
    other.dispose();
  }
  for (const n of r.listNodes()) {
    const name = n.getName().replace(/_\d+$/, '');
    if (name === 'internal_iliac_uterine_artery') {
      n.dispose();
      continue;
    }
    if (!n.getMesh() || name.startsWith('_') || db[name]) continue;
    const e = core[name];
    if (!e) throw Error('no description ' + name);
    const neutral = e.function.replace(/Linda/g, 'Maris');
    db[name] = {
      name: e.name,
      latin: e.latin,
      zone: id,
      system: e.system,
      minimapRegion: zone.minimapRegion,
      function: neutral,
      omniLines: [e.name + '. ' + neutral],
    };
  }
  await d.transform(unpartition(), prune());
  await io.write(folder + id + '.glb', d);
}
get('exterior').title = 'Maris · exterior';
// Pair each scan with a second landmark from the same dissection.
for (const [id, entry] of Object.entries(db)) {
  const related = Object.values(db).filter((e) => e.zone === entry.zone);
  const neighbor = related[(related.indexOf(entry) + 1) % related.length];
  const source = core[id]?.funFact;
  const safe =
    source &&
    !/linda|fox|canid|human|dog|cat |renal crest|gallbladder|biped|bovine|inferior mesenteric|olfactory|hindlimb|femoral|mammary|uterine|nasal cavity|four limbs/i.test(
      source,
    );
  entry.funFact ??= safe ? source : 'Nearby on this map — ' + neighbor.name + '. ' + neighbor.function;
  entry.omniLines = [entry.omniLines[0], entry.funFact];
}
write(content + 'classmate.json', cfg);
write(content + 'anatomy.json', db);
write('src/game/systems/marisRails.json', graphs);
