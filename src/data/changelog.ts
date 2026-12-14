export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  items: string[];
}

export const CHANGELOG: ReadonlyArray<ChangelogEntry> = [
  {
    version: '0.9.19',
    date: '2026-12-14',
    title: 'Enclosed Maris Interiors, In-Lumen Autopilot, 900+ New Vixen & Maris Voicelines, Telemetry & 25% Unlocks',
    items: [
      'Enclosed all 24 Maris internal models with seamless lumen junctions—removing gaps between trachea, carina, tracheal bronchus, and left/right main bronchi, moving cartilage rings inside the lumen, and capping and sealing airway, ear, cranial, hepatobiliary, integumentary, musculoskeletal, and pelvic chambers.',
      'Redesigned interior Autopilot viewpoints so the Omnibus stays strictly inside the lumen along navigation rails (never flying outside a bronchus, tube, or organ wall to scan it).',
      'Added persistent Autopilot Failure Telemetry (`wanderpaw.autopilotFailures` / Settings → Debug → Copy Agent Report) and `docs/AUTOPILOT_ISSUES.md` recording unreachable coordinates, active zone, and target details.',
      'Authored and voice-acted 913 new character-authentic lines with Chatterbox Turbo across Vixen (+331 lines covering 100% of her anatomical scans plus alley, bar, and clinic chatter) and Maris (+582 lines covering 100% of her 200 anatomical scans with double variations on every Respiratory part plus coastal and clinic chatter).',
      'Lowered classmate unlock thresholds from 50% to 25% discovery so Vixen and Maris unlock sooner.',
    ],
  },
  {
    version: '0.9.18',
    date: '2026-12-14',
    title: 'Compact Routine HUD, Auto-Tour Scan Cleanup, Sleeping Whispers & Classmate Guided Tours',
    items: [
      'Replaced the Whole Day with Maris routine container box with a minimal, boxless floating clock/heart-rate readout and slim icon shortcuts that also respect Hide UI and Photo Mode.',
      'Automatic Tour Mode now keeps the Scan Card popup closed while auto-scanning so only manual scans open it, leaving the 3D view and subtitles clear.',
      'When Maris is asleep on the beach, she no longer speaks awake dialogue—replacing speech with soft drowsy hums and whispery murmurs with sleepy expressions and Chatterbox voice lines.',
      'Made Field Atlas Guided Tours, achievement badges, and Scan Card classmate speaker labels aware of the active classmate—removing Linda/vulpine wording on Maris and Vixen and adding cetacean Guided Tours for Maris.',
    ],
  },
  {
    version: '0.9.17',
    date: '2026-12-14',
    title: 'Maris Walking & Swimming Routine, Atlas Auto-Tour & Complete Voice Pass',
    items: [
      'Upgraded Whole Day with Maris with articulated beach walking/wading (`pose_walk`), streamlined head-first deep-ocean swimming (`pose_ocean_hunt`), a quick Walk shortcut on the Routine HUD, and live routine transition Comms.',
      'Added Automatic Tour Mode in the Field Atlas: select and queue organ systems in any order (or launch any Guided Tour hands-free) so Autopilot flies to each landmark, scans automatically, waits for OMNI and classmate voice acting/dialogue to finish, and advances.',
      'Synced Autopilot flight speed across 3D corridors and 2D Bloodstream X-Ray transits with the HUD Flight Speed slider and Boost control.',
      'Completed full Chatterbox Turbo voice acting coverage across all 3,644 OMNI, Linda, Vixen, and Maris lines—including Maris’s 200 cetacean scan notes, all 25 zones, and routine phases.',
    ],
  },
  {
    version: '0.9.16',
    date: '2026-12-14',
    title: 'Maris · clinic mouth repair',
    items: [
      'Maris’s inner cheeks and tongue now follow her jaw during the clinical exam.',
      'Refitted the teeth and gums and cleared the view from the mouth entrance to the uvula.',
    ],
  },
  {
    version: '0.9.15',
    date: '2026-12-14',
    title: 'Maris · clinical exam model',
    items: [
      'Maris has her own clinical exam model, built in 4K from her base-body reference, for the clinical exam level.',
      'Her rig now bends smoothly: skin weights computed in Blender keep her arms, legs, tail and flukes from stretching when she moves.',
      'Her eyes close cleanly on the clinical model when she blinks or sleeps.',
      'See her in Gallery → Maris · Clinical exam, with all her poses and the Open, Blinking and Closed eye controls.',
    ],
  },
  {
    version: '0.9.14',
    date: '2026-12-14',
    title: 'Maris · from blowhole to flukes',
    items: [
      'Maris breathes, opens her jaw and swims with an articulated tail. Look for her single blowhole and the two rows of teeth unique to her hybrid design.',
      'Follow the left airway to the larynx or explore the acoustic path through the phonic lips, spermaceti organ and jaw fats.',
      'Explore three gastric chambers, clustered kidney lobules, dive physiology and the boneless flukes. Clinical sections are available only during the empty-beach exam.',
    ],
  },
  {
    version: '0.9.13',
    date: '2026-12-14',
    title: 'Vixen Upgraded Internal Models & Renal Route',
    items: [
      'Upgraded Vixen’s shared internal zones (trachea, lungs, brain, musculoskeletal, reproductive tract, and bilateral urinary route) to Codex’s refined anatomy models, automatically tinted to Vixen’s rose-violet mucosa tone while preserving her custom wolf oral cavity and uvula.',
      'Unlocked the full multi-stage renal filtration tour (`renal_vessels` → `nephron` → `urinary_route`), Vascular X-Ray renal route, and kidney filtrate flow for Vixen with 32 new renal/urinary entries and Vixen-voiced lines.',
    ],
  },
  {
    version: '0.9.12',
    date: '2026-12-14',
    title: 'Playable Maris, Whole Day Routine & 200% Omnibus Speed',
    items: [
      'Unlocked Maris (50 m sperm whale hybrid) on the Roster with proportionally scaled 7.6 m-to-1.5 cm exterior Omnibus sizing and ocean-warm lighting.',
      'Added Whole Day with Maris featuring a live 24-hour day/night coastal cycle: morning sun lounging on the sandy beach, afternoon deep-ocean dive hunting schooling fish and giant squids with echolocation pulses, and moonlit sleep ashore.',
      'Added Clinical Exam · Empty Beach with Maris resting supine on a vast, empty sunlit beach for 360° anatomical exploration.',
      'Extended the Flight Speed HUD slider up to 200% and added Maris’s remaining roster card, teasing/sleepy Comms portraits, and scenario art.',
    ],
  },
  {
    version: '0.9.11',
    date: '2026-12-13',
    title: 'Cleaner eyes for Linda and Vixen, Maris blinks',
    items: [
      "Linda's clinical model now closes her eyes with smooth, flush eyelids instead of the old domed patches with jagged edges.",
      "Fixed the white streaks along Vixen's upper eyelids and at the outer corners of her eyes on her clinical model.",
      'Maris blinks: try Open, Blinking and Closed under Eyes in Gallery → Maris · Preview.',
      'Gallery → References → Maris now has her front, back and side views plus the Coastal Shallows and Abyssal Blue scene art, and her portraits are under Comms portraits.',
    ],
  },
  {
    version: '0.9.10',
    date: '2026-12-13',
    title: 'Flush Clinical Areola & Nipple Surface Model',
    items: [
      'Replaced the protruding external cutaway duct/lobule/fat-pad geometry on the clinical mammary model with a simple, compact surface areola and nipple model sitting strictly on the exterior chest surface.',
      'Re-centered mammary anchor coordinates on Linda’s and Vixen’s breast domes and added live morphed/skinned surface tracking so the external areola and nipple stay welded flush to the breathing breast contour during the clinical exam pose.',
      'Updated the Settings toggle description to clarify that internal ductal and lobular anatomy remains inside the mammary zone.',
    ],
  },
  {
    version: '0.9.9',
    date: '2026-12-13',
    title: 'Smoother Autopilot, Invisible Pathing Nodes & Auto-Sizing',
    items: [
      'Overhauled Autopilot with clearance-verified invisible navigation node networks across every organ interior (including multi-branch hubs, ear canals, nasal passages, renal vessels, nephron, urinary, and mammary ducts) plus an exterior orbital approach network around classmates and room obstacles.',
      'Replaced choppy whisker-switching and wall-bouncing turns with smooth pure-pursuit steering, horizon-stabilized attitude control, and a damped chase camera to eliminate jitter and motion sickness.',
      'Added proactive bidirectional automatic bus sizing that shrinks smoothly ahead of narrow passages, eardrums, filtration barriers, and tight portals, then scales back comfortably in open chambers.',
    ],
  },
  {
    version: '0.9.8',
    date: '2026-12-13',
    title: 'Linda’s renal route and clinical anatomy',
    items: [
      'Fly from the vascular map through a renal artery. Shrink fully at the glomerular filter to simulate filtration and enter a long-loop nephron.',
      'Follow the collecting duct through the calyces and a moving ureter to the bladder. Watch the two ureteric jets and follow the outlet back outside.',
      'In Settings, switch on pelvic anatomy or mammary glands for Linda and Vixen in the clinic. Hold Scan to find the openings even with both models hidden.',
      'Follow the mammary duct cutaway to the terminal branches and lobules. Scan each structure for its function.',
      'Linda’s renal route and reproductive tract, and both mammary maps, require Debug Unlock for direct teleport.',
      'Warmer peach and gold tones highlight the nephron and ureters. Adjusted the fit of Linda’s lungs, skeleton, brain, thyroid and ovaries.',
      'Fixed a color effect that distorted some of Vixen’s shared anatomy models.',
    ],
  },
  {
    version: '0.9.7',
    date: '2026-12-13',
    title: 'Hear Maris in the Gallery',
    items: [
      'Maris has a voice: 42 voiced lines in Gallery → Voices, from beach-side chatter and quiet deep-dive murmurs to her clinic tour of blowhole, spermaceti organ, jaw-bone hearing and blubber.',
    ],
  },
  {
    version: '0.9.6',
    date: '2026-12-13',
    title: 'Maris wet and dry skin, plus clearer voice acting',
    items: [
      'Maris now has wet and dry skin: glossy and a little darker fresh out of the water, turning matte in patches as she dries in the air. Try the new Skin slider and the 💧 splash button in Gallery → Maris · Preview.',
      'Voiced Vixen’s newest oral cavity landmarks (fungiform papillae, foliate papillae, soft palate oral surface and human uvula comparison) along with the newest OMNI notices.',
      'Polished 40 existing Linda, Vixen and OMNI Comms clips by removing stacked delivery tags, softening Vixen’s dry wit to understated chuckles and fixing pronunciation.',
    ],
  },
  {
    version: '0.9.5',
    date: '2026-12-13',
    title: 'Meet Maris (preview) and Linda blinks on the exam table',
    items: [
      'Preview of the next classmate, Maris: a gentle 50 m sperm whale. See her full-height 3D model in Gallery → Maris · Preview, and her reference sheet and beach art in Gallery → References → Maris. She is not playable yet.',
      "Linda's clinical exam model now blinks naturally on the exam table, and the Gallery's Open, Blinking and Closed eye options work for her clinical model too.",
    ],
  },
  {
    version: '0.9.4',
    date: '2026-12-13',
    title: 'Vixen vascular silhouette and smoother front gums',
    items: [
      'Rebuilt Vixen’s upper and lower front gingiva as a continuous rounded horseshoe ridge with balanced wolf incisors seated ahead of her canines, removing the front root gap and clipping.',
      'Vixen’s Vascular X-ray now renders her own wolf front silhouette (pointed ears, ear cuffs, swept bangs and tail) paired with a custom wolf skeletal and visceral X-ray overlay.',
      'Linda has a new clinical exam model on the exam table: a fully fur-covered sculpt with 4K textures, built from her new reference sheet. Compare it in Gallery → Linda · Clinical exam.',
      'New Check for Update button in Settings, under the version number: it looks for the newest version right away, installs it and reloads the game.',
    ],
  },
  {
    version: '0.9.3',
    date: '2026-12-13',
    title: 'Inside Vixen’s mouth',
    items: [
      'Explore Vixen’s own dental arches, ridged palate and tongue. Scan all 18 familiar landmarks plus fungiform papillae, foliate papillae and the oral surface of the soft palate.',
      'Shared interior zones now adapt per classmate at runtime, giving Vixen a cohesive cool berry-rose tissue palette from her throat through the digestive and respiratory tracts without duplicating maps.',
      'Bump the comparative human uvula to see it swing and settle. It rises with the palate during swallowing. The throat transition now starts beyond it.',
      'Removed the invisible wall in front of Vixen. You can now fly right up to her on the nap bench, at the bar and in the alley.',
      'New Vixen base turnaround in Gallery → References: her front, side and back body reference used for modelling.',
      'Vixen now has her own Night Bar roster card portrait, custom wolf body-map SVG, and four Comms expression portraits (warm, teasing, curious, asleep).',
      'Added illustrated scenario cards for every Linda and Vixen location.',
    ],
  },
  {
    version: '0.9.2',
    date: '2026-12-13',
    title: 'Vixen, gravity and the airway',
    items: [
      'Classic Vixen has soft plum eyeshadow and rebuilt paws with separate fingers, pads, claws and a one-handed pint grip.',
      'Vixen has a dedicated clinic model based on her four-view reference, with a continuous fur coat and breathing motion on the exam table.',
      'Tap the falling icon below Speed to switch off anti-gravity. Hold it to toggle Natural peristalsis path. The default follows swallows and contractions from the mouth through the digestive tract, then restores hover outside.',
      'The epiglottis now pivots from the inlet and seals during swallowing. The new voice box has moving true and false folds. Follow the C-shaped supports and flexible back wall down to the branching bronchi.',
      'Vixen now reacts across all 22 zones. At the bar, on the fire escape and in her sleep, she blames each odd twinge on coffee, cold steel, sleep debt or the Rumbler.',
      'On the clinic table she answers questions on 90 body parts, with dry jokes and sharp physiology, including what alcohol does to the liver, kidneys and brain.',
      'Her delivery changes with each line: she groans at heartburn, sighs at the night shift, laughs at her own jokes and cheers up over a pint.',
      'At the Night Bar, Vixen now rambles to herself between sips about her landlord, her regulars, a pigeon named Gerald and life on the night shift.',
      'New Voice Volume slider in Settings controls spoken dialogue separately from sound effects.',
      'Fixed the Gallery model disappearing after you choose a scenario pose. Poses now hold in place while you orbit around them.',
      'Fixed Linda showing closed eyes in the Gallery. A new Eyes control sets Linda and Vixen to Open, Blinking or Closed.',
    ],
  },
  {
    version: '0.9.1',
    date: '2026-12-13',
    title: 'More voices and a landscape Gallery',
    items: [
      'Voiced the newest Comms lines, including Vixen’s new scenario lines and Linda’s ear and middle-ear reactions.',
      'The Gallery now fits phones held sideways. The model list, viewer and details sit side by side, and the voice archive keeps the character art beside the line list.',
      'Characters in the Gallery open in their default A-pose. Pick a scenario pose or animation from the list.',
    ],
  },
  {
    version: '0.9.0',
    date: '2026-12-13',
    title: 'Vixen, new flight paths, voices and Gallery',
    items: [
      'Explore Vixen’s four scenarios and shared interior atlas. Her eyes and blinking lashes are now painted directly onto her face, removing the extra eyelid outlines.',
      'Autopilot checks hull clearance, reroutes around obstructions and can phase to a clear waypoint when stuck. The lung passage to the mouth is open.',
      'Fly through either ear canal, shrink to cross the eardrum and follow the auditory tube to the pharynx. The cervical canal and major duodenal papilla now have continuous openings.',
      'Explore a beating four-chamber heart, slow the valve cycle and follow circulation on a zoomable vascular map with a slimmer silhouette.',
      'Linda’s sandwich bites, chewing and swallowing now follow one clock from the cafeteria into the digestive tract.',
      'OMNI, Linda and Vixen now have distinct voices for recorded Comms lines. Delivery follows the expression shown in the portrait, from OMNI’s dry cockpit calm to Linda’s teasing and curious reactions.',
      'Sighs, chuckles, sniffs and throat-clears in stage directions are voiced. Sleeping lines become a soft murmur.',
      'Inside an interior zone, your classmate’s voice reaches the cockpit through her body, so it sounds a little muffled. OMNI stays clear over the cockpit speakers.',
      'Subtitles now type in time with the voice. Voice clips download as you hear them and stay available offline afterwards.',
      'New Gallery in the main menu. Orbit, pan and zoom around every 3D model, play and scrub character animations, and see inside interior zones with X-ray.',
      'Browse all 44 concept sheets and reference boards in the Gallery, with zoom, pan and the prompt behind each image.',
      'Replay any voice line in the Gallery’s Voices archive. Lines are sorted by character and category, with search and Play all.',
    ],
  },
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
