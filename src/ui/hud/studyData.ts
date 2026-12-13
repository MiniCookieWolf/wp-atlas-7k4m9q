// G5.1 Guided tours, clinical quiz generator, and achievement badges (pure logic; zero Three.js imports).
import type { AnatomyDatabase, BodySystem } from '../../data/types';

export interface GuidedTour {
  id: string;
  title: string;
  subtitle: string;
  system: BodySystem;
  stops: string[];
}

export const GUIDED_TOURS: GuidedTour[] = [
  {
    id:'renal_route',
    title:'Blood to urine',
    subtitle:'Follow glomerular filtration, tubular transport and urinary drainage in Linda.',
    system:'urinary',
    stops:['renal_segmental_artery','afferent_arteriole','glomerulus','bowman_capsule','proximal_convoluted_tubule','loop_of_henle_descending_thin','thick_ascending_limb','distal_convoluted_tubule','collecting_duct','papillary_duct','renal_papilla','renal_pelvis','ureters','urinary_bladder','urethra'],
  },
  {
    id: 'swallow_gastric',
    title: 'Swallow & Gastric Transit',
    subtitle: 'Mastication to gastric churning (Cafeteria route)',
    system: 'digestive',
    stops: [
      'incisor_tooth',
      'carnassial_tooth',
      'palatine_rugae',
      'epiglottis',
      'esophageal_lumen',
      'lower_esophageal_sphincter',
      'stomach_cardia',
      'gastric_rugae',
      'pyloric_sphincter',
    ],
  },
  {
    id: 'airway_alveoli',
    title: 'Airway to Alveoli',
    subtitle: 'Vulpine turbinates down to the blood–air barrier',
    system: 'respiratory',
    stops: [
      'nasal_vestibule',
      'nasal_conchae',
      'vocal_folds',
      'tracheal_cartilages',
      'carina_of_trachea',
      'alveolar_sac',
    ],
  },
  {
    id: 'cardiac_sleep',
    title: 'Cardiac & Sleep Neuroanatomy',
    subtitle: 'Pacemaker conduction and nocturnal brain housekeeping',
    system: 'circulatory',
    stops: [
      'sinoatrial_node',
      'atrioventricular_node',
      'left_ventricle',
      'aortic_arch',
      'pineal_gland',
      'hippocampus',
      'ventricles_of_brain',
    ],
  },
  {
    id: 'oocyte_route',
    title: 'Pelvic Reproductive Tour',
    subtitle: 'Vaginal canal through cervix and uterus to uterine tube & ovary',
    system: 'reproductive',
    stops: ['vagina', 'cervix_uteri', 'uterus', 'uterine_tube_right', 'ovary_right'],
  },
];

export interface QuizQuestion {
  id: string;
  anatomyId: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

function seededNext(state: number): number {
  return (state * 1664525 + 1013904223) >>> 0;
}

function shuffleWithSeed<T>(items: T[], seed: number): T[] {
  const out = [...items];
  let s = seed >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    s = seededNext(s);
    const j = s % (i + 1);
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

function firstSentence(text: string): string {
  const m = text.match(/^[^.!?]+[.!?]/);
  return (m ? m[0] : text).trim();
}

/** Build 4-option clinical multiple-choice questions directly from `anatomy.json`. */
export function buildQuizQuestions(
  anatomy: AnatomyDatabase,
  systemFilter: BodySystem | 'all' = 'all',
  count = 5,
  seed = 42,
): QuizQuestion[] {
  const allEntries = Object.entries(anatomy);
  const pool = allEntries.filter(
    ([, e]) => (systemFilter === 'all' || e.system === systemFilter) && Boolean(e.name && e.function),
  );
  if (allEntries.length < 4 || pool.length === 0) return [];

  const chosen = shuffleWithSeed(pool, seed).slice(0, Math.min(count, pool.length));
  const allNames = Array.from(new Set(allEntries.map(([, e]) => e.name)));

  return chosen.map(([id, entry], idx) => {
    const useLatin = Boolean(entry.latin && entry.latin !== entry.name && idx % 2 === 1);
    const prompt = useLatin
      ? `Which anatomical structure corresponds to the clinical Latin term "${entry.latin}"?`
      : `Which structure matches this description: "${firstSentence(entry.function)}"`;

    const distractors = shuffleWithSeed(
      allNames.filter((n) => n !== entry.name),
      seed + idx * 97 + 13,
    ).slice(0, 3);
    const options = shuffleWithSeed([entry.name, ...distractors], seed + idx * 31 + 7);
    const correctIndex = options.indexOf(entry.name);

    return {
      id: `quiz_${id}_${idx}`,
      anatomyId: id,
      prompt,
      options,
      correctIndex,
      explanation: entry.funFact ?? firstSentence(entry.function),
    };
  });
}

export interface FactBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  current: number;
  target: number;
}

const VULPINE_IDS = [
  'carnassial_tooth',
  'vomeronasal_organ',
  'caudal_vertebrae',
  'mystacial_vibrissae',
  'pinna_auricle',
];

/** Compute achievement badges from scanned `anatomyId`s against `anatomy`. */
export function computeBadges(scannedIds: readonly string[], anatomy: AnatomyDatabase): FactBadge[] {
  const scanned = new Set(scannedIds);
  const allEntries = Object.entries(anatomy);
  const countInSystem = (sys: BodySystem) =>
    allEntries.filter(([id, e]) => e.system === sys && scanned.has(id)).length;
  const totalInSystem = (sys: BodySystem) => allEntries.filter(([, e]) => e.system === sys).length;

  const vulpineCount = VULPINE_IDS.filter((id) => scanned.has(id)).length;
  const totalCount = allEntries.length;
  const cardioNeuro = countInSystem('circulatory') + countInSystem('nervous');

  return [
    {
      id: 'first_scan',
      title: 'First Field Scan',
      description: 'Catalogue your very first anatomical landmark.',
      unlocked: scanned.size >= 1,
      current: Math.min(scanned.size, 1),
      target: 1,
    },
    {
      id: 'digestive_nav',
      title: 'Digestive Navigator',
      description: 'Scan 10 digestive structures across the GI tour.',
      unlocked: countInSystem('digestive') >= Math.min(10, totalInSystem('digestive')),
      current: Math.min(countInSystem('digestive'), Math.min(10, totalInSystem('digestive'))),
      target: Math.min(10, Math.max(1, totalInSystem('digestive'))),
    },
    {
      id: 'pulmonary_pilot',
      title: 'Pulmonary Pilot',
      description: 'Scan 6 respiratory landmarks from muzzle to alveoli.',
      unlocked: countInSystem('respiratory') >= Math.min(6, totalInSystem('respiratory')),
      current: Math.min(countInSystem('respiratory'), Math.min(6, totalInSystem('respiratory'))),
      target: Math.min(6, Math.max(1, totalInSystem('respiratory'))),
    },
    {
      id: 'cardio_neuro',
      title: 'Cardio-Neuro Fellow',
      description: 'Scan 8 cardiovascular and nervous system landmarks.',
      unlocked: cardioNeuro >= 8,
      current: Math.min(cardioNeuro, 8),
      target: 8,
    },
    {
      id: 'fox_comparative',
      title: 'Comparative Fox Anatomist',
      description: 'Scan 3 vulpine comparative structures (carnassials, VNO, tail, whiskers, pinna).',
      unlocked: vulpineCount >= 3,
      current: Math.min(vulpineCount, 3),
      target: 3,
    },
    {
      id: 'master_anatomist',
      title: 'Master Anatomist',
      description: 'Catalogue at least 50% of Linda’s complete atlas.',
      unlocked: totalCount > 0 && scanned.size >= Math.ceil(totalCount * 0.5),
      current: Math.min(scanned.size, Math.max(1, Math.ceil(totalCount * 0.5))),
      target: Math.max(1, Math.ceil(totalCount * 0.5)),
    },
  ];
}
