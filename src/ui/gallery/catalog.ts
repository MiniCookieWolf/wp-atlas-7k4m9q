// Gallery catalogue (C5.4): every shipped 3D model the player can inspect, grouped like an in-game codex.
// Reference art comes from public/gallery/refs.json (tools/gallery/build-refs.py); voice clips from
// public/voice/index.json (tools/voice/extract-lines.mjs).

export type ModelGroup = 'Characters' | 'The Omnibus' | 'Rooms' | 'Interior zones';

export interface GalleryModel {
  id: string;
  title: string;
  group: ModelGroup;
  path: string; // under public/
  blurb: string;
  /** Interior zones are modelled as lumen walls seen from inside: render both faces in the viewer. */
  doubleSided?: boolean;
  /** Mesh names hidden in the viewer (game-only helpers). */
  hide?: string[];
  /** Skin with a wet / dry layer (Maris): the viewer shows a Wetness slider. */
  wetSkin?: boolean;
}

const zone = (id: string, title: string, blurb: string): GalleryModel => ({
  id: `zone-${id}`,
  title,
  group: 'Interior zones',
  path: `models/linda/zones/${id}${['brain','trachea','lungs','musculoskeletal','reproductive_tract'].includes(id)?'_fit':''}.glb`,
  blurb,
  doubleSided: true,
});

export const GALLERY_MODELS: GalleryModel[] = [
  {
    id: 'linda',
    title: 'Linda',
    group: 'Characters',
    path: 'models/linda/exterior.glb',
    blurb:
      'Red fox classmate and the first patient-volunteer. Rigged with scenario poses, a chewing cycle and a breathing morph.',
  },
  {
    id: 'linda-clinic',
    title: 'Linda · Clinical exam',
    group: 'Characters',
    path: 'models/linda/clinic.glb',
    blurb:
      'Clinical reference model with a full fur coat, built from a four-view sheet with 4K textures. Select the exam pose to inspect the supine posture.',
  },
  {
    id: 'vixen',
    title: 'Vixen',
    group: 'Characters',
    path: 'models/vixen/exterior.glb',
    blurb:
      'Street wolf and night-shift regular. Rigged with four scenario poses, chewing, mouth opening, breathing and blinking.',
    hide: ['_vixen_uvula'],
  },
  {
    id: 'vixen-clinic',
    title: 'Vixen · Clinical exam',
    group: 'Characters',
    path: 'models/vixen/clinic.glb',
    blurb:
      'Clinical reference model with a full fur coat. Select the exam pose to inspect the supine posture.',
  },
  {
    id: 'maris-clinic',
    title: 'Maris · Clinical exam',
    group: 'Characters',
    path: 'models/maris/clinic.glb',
    wetSkin: true,
    blurb:
      'Clinical reference model of Maris, built in 4K from her base-body turnaround. It shares her full rig (jaw, blowhole, tail and flukes) with skin weights computed in Blender. Select the exam pose to inspect the clinical posture.',
  },
  {
    id: 'maris-preview',
    title: 'Maris · Preview',
    group: 'Characters',
    path: 'models/maris/preview.glb',
    wetSkin: true,
    blurb:
      'Coming classmate: a 50 m sperm whale, shown at full height. Built from her four-view reference sheet with 4K textures. Her skin is glossy when wet and turns matte as she dries in the air, and she blinks (try the Eyes control). Still a static preview: rigging, her blowhole and her scenes come next.',
  },
  {
    id: 'omnibus',
    title: 'Omnibus exterior',
    group: 'The Omnibus',
    path: 'models/omnibus/exterior.glb',
    blurb: 'The shrinking explorer submarine-bus, home of OMNI.',
  },
  {
    id: 'cockpit',
    title: 'Omnibus cockpit',
    group: 'The Omnibus',
    path: 'models/omnibus/cockpit.glb',
    blurb: 'Pilot seat, canopy and console seen in first-person flight.',
  },
  {
    id: 'room-cafeteria',
    title: 'Cafeteria',
    group: 'Rooms',
    path: 'models/rooms/cafeteria.glb',
    blurb: 'Lunch-break scenario room.',
  },
  {
    id: 'room-couch',
    title: 'Couch lounge',
    group: 'Rooms',
    path: 'models/rooms/couch.glb',
    blurb: 'Couch scenario room.',
  },
  {
    id: 'room-bedroom',
    title: 'Bedroom',
    group: 'Rooms',
    path: 'models/rooms/bedroom.glb',
    blurb: 'Sleeping scenario room.',
  },
  {
    id: 'room-clinic',
    title: 'Clinic',
    group: 'Rooms',
    path: 'models/rooms/clinic.glb',
    blurb: 'Clinical exam table scenario room.',
  },
  zone('mouth', 'Oral cavity', 'Teeth, tongue, palate and the carnassial pair.'),
  zone('nasal_cavity', 'Nasal cavity', 'Turbinates and the olfactory roof.'),
  zone('pharynx', 'Pharynx', 'The crossroads of airway and food passage.'),
  zone('trachea', 'Trachea', 'Cartilage rings down to the carina.'),
  zone('lungs', 'Lungs', 'Bronchial tree and lobes.'),
  zone('ear_canal_left', 'Left ear canal', 'Vertical and horizontal passages to the eardrum.'),
  zone('ear_canal_right', 'Right ear canal', 'Vertical and horizontal passages to the eardrum.'),
  zone('middle_ear_left', 'Left middle ear', 'Ossicles and auditory tube.'),
  zone('middle_ear_right', 'Right middle ear', 'Ossicles and auditory tube.'),
  zone('heart', 'Heart', 'Four chambers, valves and great vessels.'),
  zone('bloodstream', 'Bloodstream', 'Vascular corridors linking the organs.'),
  zone('brain', 'Brain', 'Lobes, ventricles, cerebellum and brainstem.'),
  zone('esophagus', 'Esophagus', 'Muscular tube to the stomach.'),
  zone('stomach', 'Stomach', 'Rugae, antrum and pylorus.'),
  zone('small_intestine', 'Small intestine', 'Duodenum to ileum, villi and ducts.'),
  zone('large_intestine', 'Large intestine', 'Caecum, colon and haustra.'),
  zone('hepatobiliary', 'Liver and biliary tree', 'Liver, gallbladder and bile ducts.'),
  zone('renal_vessels','Renal vessels','Arterial branches and the glomerular filter.'),
  zone('mammary','Mammary gland','A duct cutaway, terminal branches and lobules.'),
  zone('nephron','Nephron','Follow the tubular loop into a collecting duct.'),
  zone('urinary_route','Urinary tract','Paired kidneys, open ureters, bladder and urethra.'),
  zone('reproductive_tract', 'Reproductive tract', 'Clinical textbook-level internal reproductive anatomy.'),
  zone('musculoskeletal', 'Musculoskeletal', 'Skeleton and major muscle groups.'),
  zone('integumentary', 'Integumentary', 'Skin layers, follicles, whiskers and pawpads.'),
];

export interface GalleryRef {
  id: string;
  group: string;
  groupTitle: string;
  title: string;
  src: string;
  thumb: string;
  width: number;
  height: number;
  tool: string | null;
  generated: string | null;
  prompt: string | null;
}

export interface VoiceEntry {
  k: string; // clip key
  v: 'omni' | 'linda' | 'vixen' | 'maris';
  t: string; // subtitle text
  e: string; // expression
  c: string; // category
  n: string; // title
}

export const VOICE_CAST: {
  id: VoiceEntry['v'];
  name: string;
  role: string;
  voice: string;
  portrait: string;
  art: string;
  accent: string;
}[] = [
  {
    id: 'omni',
    name: 'OMNI',
    role: 'Omnibus onboard AI',
    voice: 'Young, laid-back, bone-dry humour over the cockpit speaker.',
    portrait: 'ui/portraits/omni-deadpan.webp',
    art: 'gallery/refs/omnibus/cutout/omnibus-front.webp',
    accent: '#56dfcf',
  },
  {
    id: 'linda',
    name: 'Linda',
    role: 'Red fox · classmate',
    voice: 'Warm, clever and teasing; curious about every tickle.',
    portrait: 'ui/portraits/linda-warm.webp',
    art: 'gallery/refs/linda/cutout/linda-front.webp',
    accent: '#e8893a',
  },
  {
    id: 'vixen',
    name: 'Vixen',
    role: 'Street wolf · night-shift regular',
    voice: 'Low, smooth and sultry, with a tired dry wit.',
    portrait: 'ui/portraits/vixen-warm.webp',
    art: 'gallery/refs/vixen/cutout/vixen-front.webp',
    accent: '#b58cff',
  },
  {
    id: 'maris',
    name: 'Maris',
    role: 'Sperm whale · preview voice',
    voice: 'Deep, calm contralto; warm and unhurried, softly amused.',
    portrait: 'ui/portraits/maris-warm.webp',
    art: 'gallery/refs/maris/cutout/maris-front.webp',
    accent: '#3fb8c9',
  },
];

export const VOICE_CATEGORY_ORDER = [
  'Scenarios',
  'Arrivals',
  'Chatter',
  'Clinic chat',
  'Sensations',
  'Field notes',
  'System notices',
];

// ---- model viewer contract (UI panel ⇄ src/game/scenes/GalleryViewer.tsx) ----
export type GalleryLighting = 'studio' | 'warm' | 'night';
/** Character eyes in the viewer: open with no blink, idle blinking, or closed. */
export type GalleryEyes = 'open' | 'blink' | 'closed';

export interface ModelStats {
  meshes: number;
  triangles: number;
  size: [number, number, number];
  clips: { name: string; duration: number }[];
  morphs: string[];
  skinned: boolean; // rigged: the rest (bind) pose can be shown
  eyes: boolean; // has eyelids (mesh or blink morph): the Eyes control applies
}

/** Pseudo clip: the rig's rest/bind pose (the A-pose the characters were modelled and rigged in). */
export const REST_POSE = '__rest_pose';

export interface GalleryPlayback {
  clip: string | null;
  playing: boolean;
  speed: number;
  seek: number | null; // seconds requested by the scrubber
}

export interface GalleryViewerProps {
  model: GalleryModel;
  playback: GalleryPlayback;
  idleLife: boolean;
  eyes: GalleryEyes;
  /** 0 dry .. 1 wet, for models with `wetSkin` */
  wetness: number;
  wireframe: boolean;
  xray: boolean;
  spin: boolean;
  lighting: GalleryLighting;
  frameToken: number;
  onStats: (s: ModelStats) => void;
  onTime: (t: number) => void;
}
