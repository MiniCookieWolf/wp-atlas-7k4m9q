// Content types: the data contract between content files (public/content) and game code.
// Source of truth: PLAN.md §6.2 and §6.3. Change only by proposal in docs/HANDOFF.md.

export const BODY_SYSTEMS = [
  'skeletal',
  'muscular',
  'nervous',
  'circulatory',
  'respiratory',
  'digestive',
  'endocrine',
  'lymphatic',
  'urinary',
  'integumentary',
  'reproductive', // D4: clinical textbook level only
] as const;
export type BodySystem = (typeof BODY_SYSTEMS)[number];

export type ScenarioId = string; // e.g. 'cafeteria' | 'couch' | 'sleeping'

/** One scannable anatomical part. Key in anatomy.json = anatomyId = GLB mesh name. */
export interface AnatomyEntry {
  name: string;
  latin?: string;
  system: BodySystem;
  /** Interior zone id, or 'exterior'. */
  zone: string;
  function: string;
  funFact?: string;
  omniLines: string[];
  lindaLines?: string[];
  /** Non-clinic physical-sensation lines when the classmate is unaware of the Omnibus. */
  sensationLines?: string[];
  scenarioLines?: Record<ScenarioId, string[]>;
  teleport?: boolean;
  minimapRegion?: string;
  needsReview?: boolean;
}
export type AnatomyDatabase = Record<string, AnatomyEntry>;

/** dialogue.json: general (non-part) lines for OMNI and the classmate. */
export interface DialogueFile {
  omni?: Record<string, string[]>; // e.g. { "enterZone:stomach": [...], "idle": [...] }
  classmate?: Record<string, string[]>;
  /** Non-clinic unaware sensation/personality lines keyed by event/zone/system (with optional `@scenarioId`). */
  classmateUnaware?: Record<string, string[]>;
}

/** classmates.json: the level-select list. */
export interface ClassmateListEntry {
  id: string;
  displayName: string;
  species: string;
  locked: boolean;
  cardImage?: string; // path under public/
  /** Optional discovery threshold on another classmate required to unlock this classmate. */
  unlockAfter?: { classmateId: string; percent: number };
}
export interface ClassmateList {
  classmates: ClassmateListEntry[];
}

export type Vec3 = [number, number, number];

export interface ScenarioConfig {
  id: ScenarioId;
  title: string;
  description?: string;
  cardImage?: string;
  poseModel?: string; // GLB path under public/
  roomModel?: string;
  ambientAnimation?: string;
  heartRateBpm?: number;
  breathsPerMinute?: number;
  /** Optional minimum anatomy discovery percentage (0..100) on this classmate required to unlock this scenario. */
  unlockAtPercent?: number;
  busSpawn?: { position: Vec3; lookAt?: Vec3 };
  /** Exterior entrances for this pose (mouth, nostrils...). Overrides the exterior zone's entrances. */
  entrances?: ZoneEntrance[];
}

export interface ZoneEntrance {
  id: string;
  /** Zone the entrance leads to. */
  to: string;
  /** Position in the source zone (exterior: relative to classmate root). */
  /** Position in the source zone (exterior: fallback relative to classmate root). */
  position: Vec3;
  /** Optional skeleton bone name to track dynamically across poses and animations. */
  bone?: string;
  /** Local-space [x, y, z] offset relative to `bone` (defaults to [0, 0, 0]). */
  boneOffset?: Vec3;
  radius: number;
  /** Bus must be at or below this busScale (0..1) to enter. */
  maxBusScale?: number;
  /** Optional destination-local landing for curved or asymmetric passages. */
  arrival?: { position: Vec3; lookAt: Vec3 };
}

export interface ZoneConfig {
  teleport?: 'debug';
  id: string;
  title: string;
  model?: string; // GLB path under public/
  system?: BodySystem;
  spawn: { position: Vec3; lookAt?: Vec3 };
  entrances?: ZoneEntrance[];
  minimapRegion?: string;
  /**
   * Real metres per zone unit (C3.1). Interior zones are authored magnified: e.g. 0.016 means 1 zone unit = 1.6 cm of
   * Linda. The bus keeps its real size, so it looks bigger or smaller per zone. Default DEFAULT_ZONE_UNIT.
   * Neighbouring zones should share it at their common tunnel so the swap doesn't change the bus size.
   */
  unitScale?: number;
}

export interface MinimapRegion {
  id: string;
  label: string;
  /** Map coordinates 0..1 (x right, y down) of the region's center. */
  center: [number, number];
}

export interface TissueTone {
  hueShiftDeg: number;
  saturationScale?: number;
  lightnessScale?: number;
  uvulaColor?: string;
  ambientColor?: string;
  fogHueShiftDeg?: number;
}

export interface ClassmateConfig {
  id: string;
  displayName: string;
  species: string;
  personality: string;
  sizeScale?: number;
  cardImage?: string;
  tissueTone?: TissueTone;
  scenarios: ScenarioConfig[];
  zones: ZoneConfig[];
  minimap: {
    image: string; // e.g. 'content/linda/minimap.svg'
    regions: MinimapRegion[];
  };
}

/** Exterior entrances for a scenario: its own pose-specific list, else the exterior zone's. */
export function exteriorEntrances(config: ClassmateConfig, scenarioId: ScenarioId): ZoneEntrance[] {
  const scenario = config.scenarios.find((s) => s.id === scenarioId);
  return scenario?.entrances ?? config.zones.find((z) => z.id === 'exterior')?.entrances ?? [];
}
