export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  items: string[];
}

export const CHANGELOG: ReadonlyArray<ChangelogEntry> = [
  {
    version: '0.8.0',
    date: '2026-12-13',
    title: 'Vascular map and Vixen’s night bar',
    items: [
      'Navigate the bloodstream on a color-coded 2D map. Follow the Omnibus marker between 17 vessel landmarks and nine organ exits.',
      'Search the Field Atlas and filter for anatomy you haven’t scanned yet.',
      'Autopilot now checks the scanner’s line of sight and looks for a clear approach around obstacles.',
      'Digestive surfaces, scan targets and collision boundaries now move together. Collision checks also cover the nose and tail of the bus.',
      'Updated the atlas notes on liver anatomy, bile salts and duct openings. Added pendant lights, ceiling beams and wall details to the cafeteria.',
      'Switch between portrait and full-body views in Vixen’s roster preview. Her eyes, hair and jacket have been refined, and she now lifts a pint one-handed in a softly lit bar. Vixen is still preview-only.',
      'The version shown in Settings now follows the latest changelog entry.',
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-12',
    title: 'Meet Vixen',
    items: [
      'Added a rotating 3D roster preview of Vixen with four animated poses.',
      'Improved scanner alignment when autopilot arrives at an anatomical target.',
    ],
  },
  {
    version: '0.6.1',
    date: '2026-12-08',
    title: 'Bone-Attached External Entrances',
    items: [
      'Attached every external character entrance (mouth, left/right nostrils, auditory ear canals, dermal skin/fur pore, and clinical vaginal entry) directly to live skeleton bones so portals stay locked to exact body spots across every pose, scenario, and animation.',
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-08',
    title: 'Bloodstream Highway, 3rd-Person Wolf Pilot, Photo Mode & Realism Overhaul',
    items: [
      'Added the organ-to-organ Bloodstream (Vascular System) zone connecting Heart, Lungs (alveolar capillaries), Brain (Blood–Brain Barrier), Small Intestine (villi & hepatic portal vein), Liver, Kidneys, Pelvis, Bone Marrow, and Dermis.',
      'Rebuilt Reproductive Tract traversal cranially from the true vaginal canal upward through cervix, uterus, and uterine tubes, and removed unrealistic exterior shortcuts to deep organs (Brain now requires Nasal Cribriform Plate or Blood–Brain Barrier even on Clinical Exam Table).',
      'Fixed Omnibus side and rear windows with modeled interior cabin + added 3rd-person animated Wolf Pilot at the controls.',
      'Added Photo Mode (P / 📷) with adjustable FOV, Bus On/Off toggle, hideable controls, and PNG snapshot capture.',
      'Guided Tours now gate Jump behind Debug Teleport, re-level bus rotation on arrival, and flash destination anatomy meshes futuristic blue 3×.',
      'Entrances stay hidden until holding SCAN (or F), tapping SCAN on an aimed entrance shows where it leads in the upper HUD, nostrils no longer overlap, and 3rd-person scanning fires from the Omnibus nose.',
      'Corrected Classmate #2 (Vixen) species profile from fox to wolf (Canis lupus).',
    ],
  },
  {
    version: '0.5.1',
    date: '2026-12-08',
    title: 'AAA Center Subtitles, Animalese Voice & Unaware Sensation Dialogue',
    items: [
      'Replaced the side Comms dropdown with a centered AAA-style subtitle bar featuring character expression portraits, natural typing pauses, procedural Animalese voice chirps with intonation curves, auto-collapse into a small Comms pill, and a Comms Log modal.',
      'Outside the Clinical Exam Table scenario, classmates are now unaware the Omnibus is inside and react naturally to physical sensations (sneezes, flutters, ear pops, stomach rumbles, muscle twitches) tailored to their personality.',
      'Clinical Exam Table (`clinic`) retains full conscious anatomy banter between the classmate and OMNI.',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-07',
    title: 'Peristalsis, Dual-Nostril Nasal Map & All 11 Systems Explorable',
    items: [
      'Added subtle traveling peristaltic wave animations across esophagus, stomach, small intestine, and large intestine (synced to active scenario).',
      'Rebuilt Nasal Cavity with two separate anterior nostrils (Left & Right Nares) converging cleanly through turbinate corridors into the nasopharynx.',
      'Built Skeleton & Musculature and Skin/Fur/Sensory Integument zones plus endocrine (thyroid, parathyroids, adrenals) and lymphatic (thymus, mediastinal nodes, thoracic duct, bone marrow) structures so all 11/11 body systems are explorable.',
      'Archived Vixen (Classmate #2, unlocked at 50%) lore and turnaround reference sheet for Phase 3.',
    ],
  },
  {
    version: '0.4.0',
    date: '2026-12-07',
    title: 'Field Atlas, BodyParts3D Expansion & Flight Polish',
    items: [
      'Unified Field Atlas modal combining interactive Body Map, area/part navigation, checklist checkmarks, tours, quiz, and badges.',
      'Smooth invisible Catmull-Rom Autopilot tracks with crosshair-guided aiming straight at any selected anatomical part.',
      'Built five new interior zones from fitted BodyParts3D reference anatomy: Trachea & Bronchi, Lungs & Alveoli, Heart, Brain, and Kidneys/Bladder/Spleen.',
      'Added discovery-gated Instant Teleport, 10% Clinical Exam Table unlock, 50% next-classmate milestone, and Settings Debug Override ("Are you sure?").',
      'Added bus headlamp on/off toggle (☀/☾ and G key), fixed uvula scanning, fixed curved-wall interior slide stalls, and 0% fade on Hide UI.',
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-07',
    title: 'Clinical Table, PWA & Mobile Landscape',
    items: [
      'Added Clinical Exam Table scenario with supine resting physiology and bilateral auditory routes.',
      'Added installable Chrome Mobile PWA manifest, icons, and offline cache support.',
      'Added UI Size scaling slider, in-game Settings menu, Clean View Hide UI toggle, and SCAN entrance sparkle beacons.',
    ],
  },
  {
    version: '0.2.0',
    date: '2026-12-07',
    title: '360° Flight, Autopilot & Character Portraits',
    items: [
      'Upgraded flight to unrestricted 360° 6-DOF quaternion navigation and Autopilot unlocked 360° free-look.',
      'Added side-chat Comms feed with Linda & OMNI expression portraits.',
      'Added live airflow-driven swinging uvula physics.',
    ],
  },
  {
    version: '0.1.0',
    date: '2026-12-06',
    title: 'Initial Omnibus Exploration Prototype',
    items: [
      'Interactive 3D tour around Linda across Cafeteria, Couch, and Bedroom scenarios.',
      'Seamless zone transitions through digestive and nasal cavities with interactive Field Journal & scanner.',
    ],
  },
];

export const APP_VERSION = CHANGELOG[0]!.version;
