// Run node tools/generate-vixen.mjs after updating Linda's anatomy, portals or models.
// Edit Vixen-specific copy here or in the hand-authored dialogue.json, never in generated JSON.
// --check verifies parity without writing. No paid services or Blender required.
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import fs from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const pub = fileURLToPath(new URL('../public/', import.meta.url));
const dest = join(pub, 'content', 'vixen');
const read = (name) => JSON.parse(fs.readFileSync(join(pub, 'content', 'linda', name + '.json'), 'utf8'));
const { zones, minimap, scenarios: source } = read('classmate');
const anatomy = read('anatomy');
const model = 'models/vixen/exterior.glb';
const data = fs.readFileSync(join(pub, model));
// Decode poses only. Do not require a browser WebP decoder to regenerate content.
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register((p) => ({
  name: 'ignoreTextures',
  beforeRoot() {
    p.json.meshes.forEach((m) => m.primitives.forEach((v) => delete v.material));
  },
}));
const { scene, animations } = await loader.parseAsync(
  data.buffer.slice(data.byteOffset, data.byteOffset + data.length),
  '',
);

const doors = source.find((s) => s.id === 'clinic').entrances;
const offsets = {
  enter_mouth: ['head', [0, 0.006, 0.17], 0.033],
  enter_nostril_left: ['head', [0.014, 0.047, 0.181], 0.012],
  enter_nostril_right: ['head', [-0.014, 0.047, 0.181], 0.012],
  enter_ear_left: ['head', [0.105, 0.218, 0.024], 0.041],
  enter_ear_right: ['head', [-0.105, 0.218, 0.024], 0.041],
  enter_integumentary: ['chest', [0.09, 0.074, 0.119], 0.045],
  enter_pelvis: ['hips', [0, 0.005, 0.18], 0.05],
};
function scenario(id, title, description, heartRateBpm, breathsPerMinute, position, lookAt) {
  const ambientAnimation = id === 'nap_bench' ? 'pose_nap' : 'pose_' + id;
  const mixer = new T.AnimationMixer(scene);
  mixer.clipAction(T.AnimationClip.findByName(animations, ambientAnimation)).play();
  mixer.update(0);
  scene.rotation.y = id === 'nap_bench' ? -Math.PI / 2 : 0;
  scene.updateMatrixWorld(true);
  const entrances = doors
    .filter((e) => id === 'clinic' || (e.id !== 'enter_pelvis' && e.to !== 'reproductive_tract'))
    .map((e) => {
      if (!offsets[e.id]) throw new Error('Add a Vixen bone offset for ' + e.id);
      const [bone, boneOffset, radius] = offsets[e.id];
      const position = scene
        .getObjectByName(bone)
        .localToWorld(new T.Vector3(...boneOffset))
        .toArray()
        .map((v) => +v.toFixed(5));
      return { ...e, bone, boneOffset, radius, position };
    });
  mixer.stopAllAction();
  return {
    id,
    title,
    description,
    heartRateBpm,
    breathsPerMinute,
    busSpawn: { position, lookAt },
    poseModel: model,
    ambientAnimation,
    entrances,
    ...(id === 'clinic' ? { roomModel: 'models/rooms/clinic.glb', unlockAtPercent: 10 } : {}),
  };
}
const scenarios = [
  scenario(
    'bar',
    'Night Bar',
    'Follow a sip from the mouth to the stomach, then trace absorption and liver metabolism.',
    78,
    16,
    [0.14, 1.09, 1.09],
    [-0.04, 0.993, 0.17],
  ),
  scenario(
    'alley',
    'Back-Alley Fire Escape',
    'Between shifts and meals. Investigate fasting motility and listen to the Rumbler.',
    74,
    15,
    [-0.26, 1.04, 1.06],
    [0, 0.96, 0.09],
  ),
  scenario(
    'nap_bench',
    'Bench Nap',
    'Trace a slower breath from the nose to the alveoli while Vixen sleeps.',
    56,
    10,
    [0.58, 0.96, 1.25],
    [0.75, 0.66, 0.15],
  ),
  scenario(
    'clinic',
    'Clinical Exam Table',
    'Compare systems on a clothed, supine volunteer. Vixen joins OMNI for the discussion.',
    66,
    12,
    [0.46, 1.56, 0.03],
    [0, 0.98, -0.7],
  ),
];
Object.assign(
  zones.find((z) => z.id === 'exterior'),
  { model, spawn: scenarios[0].busSpawn, entrances: scenarios[0].entrances },
);
const config = {
  id: 'vixen',
  displayName: 'Vixen',
  species: 'Street Wolf (Canis lupus)',
  personality: 'Night shift regular. Dry wit, sharp ears and a stomach she calls the Rumbler.',
  scenarios,
  zones,
  minimap,
};

// Human teaching anatomy with canid specializations. Keep explicit comparative
// species facts as comparisons rather than attributing fox anatomy to a wolf.
const adapt = (s) =>
  s
    .replaceAll('Linda', 'Vixen')
    .replace(/vulpine/gi, 'canid')
    .replace(/a fox's/g, "a wolf's")
    .replace(/a fox /g, 'a wolf ')
    .replace(/fox pawpads/g, 'wolf paw pads')
    .replace('right after cafeteria lunch', 'after a meal')
    .replace('during cafeteria lunch digestion', 'after a meal');
for (const e of Object.values(anatomy)) {
  delete e.lindaLines;
  delete e.sensationLines;
  delete e.scenarioLines;
  e.function = adapt(e.function);
  if (e.funFact) e.funFact = adapt(e.funFact);
  e.omniLines = e.omniLines.map(adapt);
}
anatomy.molar_tooth.omniLines[0] =
  'Compare the broad molar surfaces with the sharp shearing edges of the carnassials.';
anatomy.caudal_vertebrae.omniLines[1] =
  'Trace the mobile segments to the tip of the tail. Compare them with the fused elements of a human coccyx.';
anatomy.cecum.omniLines[0] =
  'Follow the ileum to the pouch at the start of the large intestine. This is the human teaching layout.';
anatomy.lips.funFact =
  'Compare the long oral opening on this wolf muzzle with the shorter opening in a human face.';
anatomy.pinna_auricle.omniLines = [
  'A mobile scoop for incoming sound.',
  'Follow the inner curve toward the external acoustic meatus.',
];
// Clinical background for the alcohol lesson: https://pmc.ncbi.nlm.nih.gov/articles/PMC10494618/
const lessons = {
  lips: [
    'The rim meets the lips before each sip. Watch for the seal.',
    'A glass, a lip seal and a surprising number of moving parts.',
  ],
  tongue_body: [
    'The tongue directs the sip toward the pharynx.',
    'A liquid still needs a coordinated swallow, OMNI.',
  ],
  esophageal_lumen: [
    'Follow a swallow toward the stomach. Gravity has help from the esophageal wall.',
    'My commute has fewer coordinated movements.',
  ],
  stomach_body: [
    'Some ethanol enters the bloodstream through the stomach lining. Continue to the small intestine.',
    'The Rumbler. My most vocal colleague.',
  ],
  jejunum: [
    'The small intestine is a major site of ethanol absorption. Follow the venous return toward the liver.',
    'So much surface area and I still have to eat between shifts.',
  ],
  liver_lobes: [
    'In the liver, alcohol dehydrogenase converts ethanol to acetaldehyde. Aldehyde dehydrogenase then converts acetaldehyde to acetate.',
    'Two enzymes, two steps. I put that one on a flash card.',
  ],
};
for (const [id, [line, reply]] of Object.entries(lessons)) {
  anatomy[id].scenarioLines = { bar: [line] };
  anatomy[id].lindaLines = [reply]; // Historical contract name for clinic responses
}
anatomy.stomach_body.scenarioLines.alley = [
  'Between meals, the migrating motor complex sweeps along the digestive tract.',
];
anatomy.tracheal_cartilages.scenarioLines = {
  nap_bench: ['Count the breaths between pauses. This resting scenario runs at ten per minute.'],
};
anatomy.carnassial_tooth.lindaLines = [
  'Upper fourth premolar, lower first molar. My favorite pair of shears.',
];

const files = { 'classmate.json': config, 'anatomy.json': anatomy };
const manifest = join(dest, 'generated.sha256.json');
const hashes = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, 'utf8')) : {};
const digest = (s) => createHash('sha256').update(s.replaceAll('\r\n', '\n')).digest('hex');
const check = process.argv.includes('--check');
for (const [name, data] of Object.entries(files)) {
  const path = join(dest, name);
  const previous = fs.existsSync(path) ? fs.readFileSync(path, 'utf8') : null;
  const next = JSON.stringify(data, null, 2) + '\n';
  if (previous !== null && digest(previous) !== hashes[name] && digest(previous) !== digest(next))
    throw new Error(
      'Preserved manual changes in ' +
        name +
        '. Transfer them to generate-vixen.mjs before restoring generated output.',
    );
  if (check && (previous === null || digest(previous) !== digest(next) || hashes[name] !== digest(next)))
    throw new Error('Regenerate ' + name);
  hashes[name] = digest(next);
  files[name] = next;
}
if (!check) {
  fs.mkdirSync(dest, { recursive: true });
  for (const [name, body] of Object.entries(files)) fs.writeFileSync(join(dest, name), body);
  fs.writeFileSync(manifest, JSON.stringify(hashes, null, 2) + '\n');
}
console.log(
  'Vixen:',
  scenarios.length,
  'scenarios,',
  zones.length,
  'zones,',
  Object.keys(anatomy).length,
  'parts',
);
