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
    cardImage: `ui/scenarios/${id}.webp`,
    heartRateBpm,
    breathsPerMinute,
    busSpawn: { position, lookAt },
    poseModel: id === 'clinic' ? 'models/vixen/clinic.glb' : model,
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
    'Compare systems on a supine volunteer. Vixen joins OMNI for the discussion.',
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
  cardImage: 'ui/cards/vixen.webp',
  tissueTone: {
    hueShiftDeg: -16,
    saturationScale: 0.96,
    lightnessScale: 0.85,
    uvulaColor: '#cc6177',
    ambientColor: '#f8edf3',
    fogHueShiftDeg: -14,
  },
  scenarios,
  zones,
  minimap: {
    ...minimap,
    image: 'content/vixen/minimap.svg',
  },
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

// Vixen's own reactions per part. clinic = aware exam-table answers (stored as lindaLines, the historical contract
// name); feel = unaware sensation lines for bar / alley (only *stage directions* survive in nap_bench). She is a dry,
// tired night-shift wolf who is quietly the sharpest person in the room on gut physiology. Keep facts exact.
const vixenLines = {
  lips: { feel: ['*licks her lips* Tingly. Weird.'] },
  incisor_tooth: {
    clinic: ['Small front teeth. Great for nibbling and grooming. Terrible for opening packages.'],
  },
  canine_tooth: {
    clinic: ['Long roots, curved crowns. Built for gripping, not bottle caps. Ask my dentist.'],
    feel: ['*runs her tongue over a fang* Tooth feels off. Did I chip it on that bottle?'],
  },
  molar_tooth: { feel: ['Dull throb in my back teeth. Grinding them in my sleep again.'] },
  gingiva: { feel: ["Gums feel sore. I should floss. I won't."] },
  parotid_duct_papilla: {
    clinic: ['Parotid opening. Smell food and it starts pumping saliva. Pavlov would love me.'],
    feel: ["Mouth's watering. Somebody's frying onions nearby."],
  },
  tongue_apex: {
    clinic: ['Tip of the tongue. Lapping, tasting and pulling faces at customers.'],
    feel: ["Tip of my tongue's tingling. Hot sauce from earlier?"],
  },
  tongue_body: { feel: ['*works her tongue around* Something tastes like metal.'] },
  filiform_papillae: {
    clinic: ['Those rough little spikes give the tongue grip. Texture, not taste. No taste buds on them.'],
  },
  vallate_papillae: {
    clinic: [
      'The big ring of papillae at the back. Packed with taste buds, which is why a bitter finish hangs on.',
    ],
  },
  hard_palate: { feel: ["Roof of my mouth's itchy. Too-hot coffee. Again."] },
  palatine_rugae: {
    clinic: [
      'Ridges on the palate. They help the tongue grip food. And yes, I burned them on pizza last week.',
    ],
  },
  soft_palate: {
    clinic: ['Soft palate lifts when I swallow so nothing goes up my nose. Mostly.'],
    feel: ['*coughs* Tickle at the back of my throat.'],
  },
  nasopharynx: { feel: ["*snorts* Something's stuck behind my nose."] },
  oropharynx: { feel: ["*swallows hard* Throat's dry."] },
  palatine_tonsil: {
    clinic: ['Tonsils. Lymphoid tissue checking IDs at the door.'],
    feel: ["Throat's a little raw. Please don't be a cold."],
  },
  epiglottis: {
    clinic: [
      'Epiglottis. It tips back over the airway when I swallow, but the larynx lifting does the real bouncing.',
    ],
    feel: ['*coughs* Something went down the wrong pipe.'],
  },
  upper_esophageal_sphincter: {
    clinic: ['Upper sphincter. Closed by default, opens for a swallow. Strict door policy.'],
    feel: ['Lump in my throat. Not emotional. Just weird.'],
  },
  esophageal_lumen: { feel: ['*swallows* That went down slow.'] },
  lower_esophageal_sphincter: {
    clinic: ['Lower sphincter. Relax it at the wrong time and you get heartburn. Alcohol makes it sloppier.'],
    feel: ["*thumps her sternum* Heartburn. Should've eaten first."],
  },
  stomach_cardia: { feel: ['Burning right under my sternum. Wonderful.'] },
  stomach_fundus: {
    clinic: ["Fundus. That's where the gas bubble sits. Explains a lot about my evenings."],
    feel: ['*hiccups* Excuse me.'],
  },
  stomach_body: { feel: ['*glares down at her stomach* Oh, real subtle.', '*stomach gurgles*'] },
  gastric_rugae: {
    clinic: [
      'Rugae. The stomach folds up when empty and smooths out after a big meal. Rarely an issue for me.',
    ],
    feel: ['Stomach feels hollow and cranky.'],
  },
  pyloric_antrum: { feel: ['*groans quietly* Churning. Lots of churning.'] },
  pyloric_sphincter: {
    clinic: [
      'Pylorus. Lets food through in small squirts. Fatty food slows it down. Fries before beer, people.',
    ],
    feel: ["Something's cramping, just right of center."],
  },
  duodenum: {
    clinic: ['Duodenum. Bile and pancreatic juice show up here and neutralize the acid. Teamwork.'],
    feel: ["Something's gurgling just under my ribs."],
  },
  jejunum: { feel: ["Belly's busy. At least something in me is working."] },
  plicae_circulares: {
    clinic: ['Circular folds. They slow things down so absorption can happen. Like the line at last call.'],
  },
  intestinal_villi: {
    clinic: [
      'Villi. Tiny finger-like folds that multiply the surface area. Fold, fold, fold, like a bar towel.',
    ],
  },
  ileum: { clinic: ['Ileum. Vitamin B12 and bile salts get taken back here. The recycling program.'] },
  ileocecal_valve: {
    clinic: ['Ileocecal valve. One-way door into the large intestine.'],
    feel: ['Low right-side twinge. Weird.'],
  },
  cecum: { feel: ['Gurgle, lower right. Okay then.'] },
  transverse_colon: {
    clinic: ['The colon pulls water back out. Skip the water at the bar and this is who pays.'],
  },
  haustra_of_colon: {
    clinic: ["Haustra. The colon's little pouches. From in here, it looks like a row of bar stools."],
  },
  rectum: { clinic: ['Rectum. Textbook terms. Moving on.'] },
  hepatic_lobule: {
    clinic: ['Lobules. Tiny processing units. Blood flows toward the center, bile flows the other way.'],
  },
  portal_triad: {
    clinic: ['Portal triad. Artery, vein, bile duct. The classic trio, like beer, fries and regret.'],
  },
  gallbladder: {
    clinic: ['Gallbladder. Stores and concentrates bile, then squeezes it out when fat shows up.'],
    feel: ['*presses under her right ribs* Ugh. Too greasy.'],
  },
  pancreas_exocrine: {
    clinic: ['Pancreas. Digestive enzymes plus bicarbonate to cancel the acid. Unsung hero.'],
  },
  pancreatic_islets: {
    clinic: ['Islets. Insulin and glucagon. The reason skipping dinner makes me shaky and cranky.'],
  },
  rhinarium: {
    clinic: ['The wet nose. Moisture helps scent molecules stick. Also makes it cold in winter.'],
    feel: ['*nose twitches*'],
  },
  nasal_septum: { feel: ['*sneezes* Ugh. Dust.'] },
  nasal_conchae: {
    clinic: [
      'Scroll bones. They warm and filter air before it hits the lungs. City air needs all the help it can get.',
    ],
    feel: ['*sniffs* Stuffy. Annoying.'],
  },
  olfactory_epithelium: {
    clinic: [
      'Smell receptors. A canid nose carries far more than a human one. I can smell who skipped a shower from the door.',
    ],
    feel: ["*sniffs deeply* Rain's coming. I can smell it."],
  },
  vomeronasal_organ: {
    clinic: ["Vomeronasal organ. Picks up chemical signals. In humans it's mostly vestigial."],
  },
  paranasal_sinuses: { feel: ['Pressure behind my eyes. Sinuses or sleep debt. Probably both.'] },
  vocal_folds: {
    clinic: ["Vocal folds. That's what you're hearing right now. Rasp included, no extra charge."],
    feel: ['*clears her throat* Voice is going. Too much yelling at last call.'],
  },
  cricoid_cartilage: {
    clinic: ['Cricoid. The only complete cartilage ring in the airway. Clinicians use it as a landmark.'],
  },
  tracheal_cartilages: { feel: ['Throat feels tight.'] },
  carina_of_trachea: {
    clinic: ["Carina. Tickle that and I'll cough so hard you'll want a seatbelt."],
    feel: ["*coughs hard* Okay. Okay. I'm fine."],
  },
  thyroid_gland: { clinic: ["Thyroid. Sets the metabolic pace. Mine's permanently on night shift."] },
  alveolar_sac: { clinic: ['Alveoli. Oxygen crosses into my blood here. Walls thinner than my patience.'] },
  visceral_pleura: {
    clinic: ['Pleura. Slick layers so the lungs slide when I breathe. No friction, no drama.'],
  },
  lung_lobes: { feel: ['*deep breath* Chest feels heavy.'] },
  diaphragm: {
    clinic: ['Diaphragm. Main breathing muscle. Also the reason hiccups exist.'],
    feel: ['*hiccups* Oh, great. Hiccups.'],
  },
  right_atrium: { feel: ['*presses a paw to her chest* Fluttery.'] },
  sinoatrial_node: {
    clinic: ['SA node. My built-in pacemaker. Coffee leans on it pretty hard.'],
    feel: ['Heart just skipped. Too much coffee.'],
  },
  mitral_valve: { clinic: ['Mitral valve. Two leaflets. Its closing is part of the first heart sound.'] },
  left_ventricle: {
    clinic: [
      'Left ventricle. Thickest wall in the heart. Pushes blood around the whole body, all night, no breaks.',
    ],
  },
  coronary_arteries: { clinic: ['Coronary arteries. The heart feeds itself first. Smart.'] },
  aortic_valve: { feel: ['Chest flutters. Weird.'] },
  erythrocytes: { clinic: ['Red blood cells. No nucleus, all hemoglobin. Pure delivery drivers.'] },
  hepatic_portal_vein: {
    clinic: ['Portal vein. Everything I absorb, beer included, gets checked by the liver first.'],
  },
  internal_carotid_artery: { feel: ['Pulse is thumping in my neck.'] },
  cutaneous_vascular_plexus: {
    clinic: ["Skin vessels. Alcohol opens them up. That's why I go warm and flushed after a pint."],
    feel: ["Face feels warm. It's the room. Definitely the room."],
  },
  frontal_lobe: { feel: ['Headache, right behind the forehead. Ugh.'] },
  hippocampus: {
    clinic: [
      'Hippocampus. Memory formation. Enough alcohol blocks it, which is why some nights have blank pages.',
    ],
  },
  amygdala: { clinic: ['Amygdala. Threat detector. Working the door late at night keeps it busy.'] },
  hypothalamus: {
    clinic: ['Hypothalamus. Hunger, thirst, temperature and sleep. Basically my whole job description.'],
  },
  pineal_gland: {
    clinic: ["Pineal gland. Melatonin. It thinks I should be asleep right now. It's not wrong."],
  },
  olfactory_bulb: { clinic: ['Olfactory bulb. Big one, for a canid. My nose has its own office upstairs.'] },
  cerebellum: {
    clinic: ['Cerebellum. Balance and coordination. First thing to get sloppy after a few drinks.'],
  },
  medulla_oblongata: {
    clinic: ['Medulla. Breathing, heart rate, the vomiting reflex. Respect the medulla.'],
  },
  reticular_activating_system: {
    clinic: ['Reticular activating system. The part keeping me awake. Running on fumes.'],
  },
  left_kidney: {
    clinic: ['Kidneys. Alcohol blocks ADH, so they let more water go. Hence the restroom line.'],
  },
  right_kidney: { clinic: ['Kidneys. They filter my blood all day long. No overtime pay.'] },
  urinary_bladder: { clinic: ['Bladder. Stretchy storage. Moving on, professionally.'] },
  adrenal_glands: {
    clinic: ['Adrenals. Adrenaline and cortisol. Closing time with a rowdy crowd lights these right up.'],
    feel: ['Sudden jolt of energy. Weird.'],
  },
  mandible: { clinic: ['Mandible. Long jaw, strong hinge. Built for grip.'] },
  masseter_muscle: {
    clinic: ["Masseter. Big chewing muscle. Mine's strong from biting back comments."],
    feel: ["Jaw's sore. Clenching again."],
  },
  temporalis_muscle: { feel: ['Temples are throbbing. Tension headache.'] },
  cervical_vertebrae: { feel: ['*cracks her neck* Stiff.'] },
  thoracic_rib_cage: { feel: ['Rib aches when I breathe in. Slept wrong.'] },
  caudal_vertebrae: {
    clinic: ['Tail vertebrae. Lots of small, mobile bones. Humans get a fused coccyx. Tough luck.'],
    feel: ["*tail twitches* Tail's jumpy tonight."],
  },
  biceps_brachii: {
    clinic: ['Biceps. Lifting crates, lifting pints. Same muscle.'],
    feel: ["Arm's sore from hauling crates."],
  },
  quadriceps_femoris: { feel: ['Legs ache. Twelve hours standing will do that.'] },
  bone_marrow: { clinic: ['Bone marrow. Makes new blood cells every day. Night shift, like me.'] },
  mystacial_vibrissae: {
    clinic: ["Whiskers. Touch sensors at the follicle. Brush one and I'll know."],
    feel: ['*whiskers twitch* Something brushed my whiskers.'],
  },
  digital_footpads: {
    clinic: ["Paw pads. Thick, tough skin. I walk over more broken glass than I'd like."],
    feel: ['Paws itch. These boots run too warm.'],
  },
  hair_follicle: { feel: ["Fur's prickling. Static from this hoodie."] },
  eccrine_sweat_gland: {
    clinic: ['In canids, most sweat glands sit in the paw pads. Panting does the real cooling.'],
  },
  sebaceous_gland: {
    clinic: ["Oil glands. They keep the coat water-resistant. That's why I don't fully drown in the rain."],
  },
  pinna_auricle: {
    clinic: ["Ears swivel independently. I've followed three conversations at once behind the bar."],
    feel: ['*ear swivels* Thought I heard my name.', '*ear flicks*'],
  },
  uterus: { clinic: ['Uterus. Muscular organ. Textbook terms only, OMNI.'] },
  ovary_left: { clinic: ['Ovaries. Hormones and follicles. Next structure.'] },
  ovary_right: { clinic: ['Ovaries. Hormones and follicles. Next structure.'] },
  cervix_uteri: { clinic: ['Cervix. Connects the uterus to the vagina. Moving on.'] },
  pelvic_floor_muscles: { clinic: ['Pelvic floor. The muscles holding everything up. Underrated.'] },
};
for (const side of ['left', 'right']) {
  Object.assign(vixenLines, {
    [`external_acoustic_meatus_${side}`]: {
      clinic: ['A canid ear canal runs down, then turns inward. Makes it a pain to clean.'],
      feel: ['*ear flicks* Buzzing in my ear.'],
    },
    [`cerumen_${side}`]: {
      clinic: ["Earwax. It's protective. I'm not embarrassed. You're embarrassed."],
      feel: ['Ear itches. Deep in.'],
    },
    [`tympanic_membrane_${side}`]: {
      clinic: ["Eardrum. Thin as paper. Please don't knock."],
      feel: ['*shakes her head* Ear feels plugged.'],
    },
    [`stapes_${side}`]: {
      clinic: ['Stapes. Smallest bone in my body. Pushes on the oval window like a tiny doorman.'],
      feel: ["Ear's ringing. Stood too close to the speakers."],
    },
    [`auditory_tube_${side}`]: {
      clinic: ['Auditory tube. Equalizes pressure. Swallow or yawn and it opens.'],
      feel: ['*yawns* Ears popped.'],
    },
    [`tympanic_cavity_${side}`]: { feel: ["Ear feels full. Like I'm underwater."] },
  });
}
for (const [id, { clinic = [], feel = [] }] of Object.entries(vixenLines)) {
  if (!anatomy[id]) throw new Error('vixenLines: unknown part ' + id);
  if (clinic.length) anatomy[id].lindaLines = [...(anatomy[id].lindaLines ?? []), ...clinic];
  if (feel.length) anatomy[id].sensationLines = [...(anatomy[id].sensationLines ?? []), ...feel];
}

// Vixen has a dedicated wolf vault, with a comparative human uvula in the simulation.
Object.assign(
  zones.find((z) => z.id === 'mouth'),
  { model: 'models/vixen/zones/mouth.glb', title: 'Oral Cavity · Vixen' },
);
Object.assign(
  zones.find((z) => z.id === 'mouth').entrances.find((e) => e.to === 'pharynx'),
  { position: [0, 0.05, -2.69], radius: 0.42 },
);
for (const [id, name, latin, description, line] of [
  [
    'fungiform_papillae',
    'Fungiform papillae',
    'Papillae fungiformes',
    'Rounded gustatory papillae scattered among the mechanical filiform papillae, especially near the tongue tip. Taste buds in their epithelium sample dissolved molecules.',
    'Look for the round red caps among the fine spikes. Those caps contain taste buds.',
  ],
  [
    'foliate_papillae',
    'Foliate papillae',
    'Papillae foliatae',
    'Parallel mucosal folds along the rear sides of the tongue. Taste buds lie in the walls of the grooves between folds.',
    'These short rows mark the sides of the tongue near its root. The grooves shelter taste buds.',
  ],
  [
    'oral_velum',
    'Soft palate · oral surface',
    'Palatum molle',
    'The flexible continuation of the hard palate rises during swallowing to help separate the nasal passage from the throat. The simulation adds a human uvula for comparison.',
    'Watch the flexible roof rise during a swallow. Follow the opening beneath it to the pharynx.',
  ],
])
  anatomy[id] = {
    name,
    latin,
    zone: 'mouth',
    system: 'digestive',
    function: description,
    omniLines: [line],
    teleport: false,
    minimapRegion: 'head',
  };
for (const [key, fact, tip] of [
  [
    'fungiform_papillae',
    'Fungiform means mushroom-shaped. The rounded top is broader than its base.',
    'Compare a smooth dome with the nearby pointed filiform papillae, which grip food.',
  ],
  [
    'foliate_papillae',
    'Foliate means leaf-like. The folds increase the surface available for taste buds.',
    'Look on the opposite side of the tongue for a matching row of folds.',
  ],
  [
    'oral_velum',
    'Unlike the bony hard palate, this flexible partition contains skeletal muscle.',
    'Fly forward along the roof to find the firm ridges of the hard palate.',
  ],
]) {
  anatomy[key].funFact = fact;
  anatomy[key].omniLines.push(tip);
}
anatomy.uvula.function =
  'Human comparison model attached to the soft palate. The uvula rises with the palate during swallowing. Gentle contact with the ship displaces it temporarily.';
anatomy.uvula.omniLines = [
  'This hanging structure is a human comparison feature. Wolves normally have a smooth soft palate.',
  'Try a gentle bump near the tip, then back away to watch the swing settle.',
];
anatomy.soft_palate.omniLines[0] =
  'The soft palate lifts during swallowing. The hanging uvula in this lesson illustrates the human comparison.';
for (const [id, clinic, feel] of [
  [
    'fungiform_papillae',
    ['Little red mushrooms near the tip. Sweet, salty, sour, bitter — those are my flavor detectors.'],
    ['Tongue feels buzzy near the tip. Salt rim on the glass?'],
  ],
  [
    'foliate_papillae',
    ['Leaf-shaped folds tucked at the back edges. Sour stuff hits there first.'],
    ['*winces slightly* Sharp tang along the back edges of my tongue.'],
  ],
  [
    'oral_velum',
    ['My soft palate lifts cleanly without a uvula. That extra pendant is just your textbook overlay.'],
    ['*swallows* Soft palate twitched. Dry bar air.'],
  ],
  [
    'uvula',
    ['Wait — did you attach a human uvula to my soft palate? Flattered, I guess.'],
    [],
  ],
]) {
  if (clinic.length) anatomy[id].lindaLines = [...(anatomy[id].lindaLines ?? []), ...clinic];
  if (feel.length) anatomy[id].sensationLines = [...(anatomy[id].sensationLines ?? []), ...feel];
}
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
