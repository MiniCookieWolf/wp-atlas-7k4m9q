// C5.2 Pure classmate scaffolding helpers (schema-compatible with src/data/validate.ts).
export const SNAKE_CASE_ID = /^[a-z][a-z0-9_]*$/;

export function validateNewClassmateOpts(opts) {
  const errors = [];
  if (!opts.id || !SNAKE_CASE_ID.test(opts.id)) errors.push('id must be snake_case (a-z, 0-9, _)');
  if (!opts.displayName || !opts.displayName.trim()) errors.push('displayName is required');
  if (!opts.species || !opts.species.trim()) errors.push('species is required');
  return errors;
}

export function buildClassmateFiles(opts) {
  const id = opts.id.trim();
  const displayName = opts.displayName.trim();
  const species = opts.species.trim();
  const personality =
    opts.personality?.trim() ||
    `Curious and helpful ${species} anatomy student volunteering for a guided Omnibus field tour.`;

  const listEntry = {
    id,
    displayName,
    species,
    locked: false,
    cardImage: `ui/cards/${id}.webp`,
  };

  const config = {
    id,
    displayName,
    species,
    personality,
    cardImage: `ui/cards/${id}.webp`,
    scenarios: [
      {
        id: 'cafeteria',
        title: 'Cafeteria',
        description: `${displayName} is having lunch. Explore active mastication and digestion.`,
        poseModel: `models/${id}/exterior.glb`,
        roomModel: 'models/rooms/cafeteria.glb',
        ambientAnimation: 'chew_cycle',
        heartRateBpm: 74,
        breathsPerMinute: 14,
        busSpawn: { position: [0, 0.95, 0.85], lookAt: [0, 0.9, 0.25] },
        entrances: [
          { id: 'enter_mouth', to: 'mouth', position: [0, 0.9, 0.25], radius: 0.08, maxBusScale: 0.35 },
        ],
      },
      {
        id: 'couch',
        title: 'Couch Lounge',
        description: `${displayName} is resting calmly with baseline physiological rhythms.`,
        poseModel: `models/${id}/exterior.glb`,
        roomModel: 'models/rooms/couch.glb',
        ambientAnimation: 'idle_breathe',
        heartRateBpm: 64,
        breathsPerMinute: 12,
        busSpawn: { position: [0, 1.0, 0.85], lookAt: [0, 0.95, 0] },
        entrances: [
          { id: 'enter_mouth', to: 'mouth', position: [0, 0.98, 0.05], radius: 0.08, maxBusScale: 0.35 },
        ],
      },
      {
        id: 'sleeping',
        title: 'Bedroom',
        description: `${displayName} is asleep with slower heart and respiratory rates.`,
        poseModel: `models/${id}/exterior.glb`,
        roomModel: 'models/rooms/bedroom.glb',
        ambientAnimation: 'sleep_breathe',
        heartRateBpm: 52,
        breathsPerMinute: 9,
        busSpawn: { position: [0, 0.85, 0.8], lookAt: [0, 0.7, 0] },
        entrances: [
          { id: 'enter_mouth', to: 'mouth', position: [0, 0.72, 0.08], radius: 0.08, maxBusScale: 0.35 },
        ],
      },
    ],
    zones: [
      {
        id: 'mouth',
        title: 'Oral Cavity',
        model: `models/${id}/zones/mouth.glb`,
        system: 'digestive',
        unitScale: 0.016,
        spawn: { position: [0, 0.1, 1.8], lookAt: [0, 0, -1.5] },
        entrances: [{ id: 'mouth_to_exterior', to: 'exterior', position: [0, 0.1, 2.5], radius: 0.45 }],
        minimapRegion: 'head',
      },
    ],
    minimap: {
      image: `content/${id}/minimap.svg`,
      regions: [
        { id: 'head', label: 'Head & Oral Cavity', center: [0.5, 0.14] },
        { id: 'neck', label: 'Neck', center: [0.5, 0.25] },
        { id: 'thorax', label: 'Thorax', center: [0.5, 0.38] },
        { id: 'abdomen', label: 'Abdomen', center: [0.5, 0.52] },
        { id: 'pelvis', label: 'Pelvis', center: [0.5, 0.64] },
        { id: 'limbs', label: 'Limbs', center: [0.35, 0.8] },
      ],
    },
  };

  const anatomy = {
    lips: {
      name: 'Lips',
      latin: 'Labia oris',
      system: 'digestive',
      zone: 'mouth',
      function:
        'Paired muscular oral folds bounding the oral fissure (rima oris) that seal the anterior oral cavity during mastication and fluid intake.',
      funFact: `Species-specific labial mobility in ${species} reflects feeding and grooming specialization.`,
      omniLines: [
        `Oral portal ahead—mind ${displayName}'s orbicularis oris seal on entry.`,
        'Labial sensory afferents monitor food temperature and texture immediately.',
      ],
      lindaLines: ['Smooth entrance right ahead—come on in!'],
      teleport: true,
      minimapRegion: 'head',
      needsReview: true,
    },
    incisor_tooth: {
      name: 'Incisor tooth',
      latin: 'Dens incisivus',
      system: 'digestive',
      zone: 'mouth',
      function:
        'Anterior prehensile tooth anchored in an alveolar gomphosis by the periodontal ligament for biting and cropping.',
      funFact: `Dental morphology and occlusal wear in ${species} match its ecological diet.`,
      omniLines: [
        'Enamel crown over dentin core, anchored via periodontal mechanoreceptors.',
        'Check occlusal alignment along the anterior dental arcade.',
      ],
      lindaLines: ['Careful around the front teeth!'],
      teleport: false,
      minimapRegion: 'head',
      needsReview: true,
    },
  };

  const dialogue = {
    omni: {
      'enterZone:mouth': [
        `Entering ${displayName}'s oral cavity (${species}).`,
        'Oral tour active—scan landmarks cleanly to build the Field Journal.',
      ],
      'scan:miss': ['No catalogued structure in range. Aim directly at a named landmark.'],
    },
    classmate: {
      'scenario:cafeteria': [`Ready for the anatomy tour whenever you are—just watch out for lunch!`],
    },
  };

  const minimapSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 220" role="img" aria-label="${displayName} body map">
  <rect width="120" height="220" rx="14" fill="#141c2c"/>
  <g fill="#23304d" stroke="#c4833e" stroke-width="2">
    <circle id="head" cx="60" cy="34" r="20"/>
    <rect id="neck" x="50" y="54" width="20" height="16" rx="4"/>
    <rect id="thorax" x="34" y="70" width="52" height="44" rx="12"/>
    <rect id="abdomen" x="36" y="114" width="48" height="36" rx="10"/>
    <rect id="pelvis" x="38" y="150" width="44" height="22" rx="8"/>
    <g id="limbs">
      <rect x="20" y="74" width="12" height="58" rx="6"/>
      <rect x="88" y="74" width="12" height="58" rx="6"/>
      <rect x="40" y="172" width="14" height="36" rx="6"/>
      <rect x="66" y="172" width="14" height="36" rx="6"/>
    </g>
  </g>
</svg>
`;

  return { listEntry, config, anatomy, dialogue, minimapSvg };
}
