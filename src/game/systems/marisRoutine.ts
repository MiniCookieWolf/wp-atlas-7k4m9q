import { create } from 'zustand';
import type { Vec3 } from '../../data/types';

export type MarisRoutinePhase = 'beach_relax' | 'ocean_hunt' | 'beach_sleep';
export type MarisRoutineActivity =
  | 'beach_relax'
  | 'walk_to_sea'
  | 'ocean_hunt'
  | 'walk_to_beach'
  | 'beach_sleep';
export type MarisAnimClip = 'pose_beach_relax' | 'pose_walk' | 'pose_ocean_hunt' | 'pose_beach_sleep';

/** 180 real seconds = 24 in-game hours (each major phase lasts ~50-75 s if unpaused). */
export const CYCLE_DURATION_SECONDS = 180;
export const INITIAL_MARIS_HOUR = 9.5; // 09:30 sunny morning
export const WALK_TO_SEA_HOUR = 13.32; // mid-walk down the sandy shore into the surf

export interface MarisRoutineSample {
  phase: MarisRoutinePhase;
  activity: MarisRoutineActivity;
  animClip: MarisAnimClip;
  walking: boolean;
  label: string;
  hour: number;
  clockLabel: string;
  /** 0..1 approximate solar altitude above horizon (> 0 day, <= 0 night). */
  sunElevation: number;
  skyColor: string;
  fogColor: string;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  starOpacity: number;
  heartRateBpm: number;
  breathsPerMinute: number;
  submerged: boolean;
  eyesClosed: boolean;
  position: Vec3;
  rotation: Vec3;
  /** 0..1 pulse envelope for deep-ocean echolocation click visualization. */
  huntPulse: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpVec3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const lerpAngle = (a: number, b: number, t: number): number => {
  const diff = ((((b - a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * clamp01(t);
};

function lerpHex(hexA: string, hexB: string, t: number): string {
  const u = clamp01(t);
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, u));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, u));
  const bl = Math.round(lerp(a & 255, b & 255, u));
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

/** Shared bathymetry + sandy beach heightfield (metres; ocean surface sits at y = 0). */
export function marisTerrainY(x: number, z: number): number {
  if (z >= 105) {
    // Upper coastal dunes rising gently behind the beach terrace
    const d = (z - 105) / 140;
    return 2.0 + 11.5 * d * d + 1.2 * Math.sin(x * 0.035) * d;
  }
  if (z >= 35) {
    // Broad flat sunlit beach terrace so Maris's 50 m body rests evenly on warm dry sand
    const gentleSide = Math.max(0, Math.abs(x) - 36) * 0.04;
    return 2.0 + gentleSide;
  }
  if (z >= 0) {
    // Shoreline slope down to the surf line (z = 0, y = 0)
    const t = 1 - z / 35;
    return 2.0 * (1 - t * t);
  }
  if (z >= -55) {
    // Sunlit shallow shelf dropping down to -24 m
    const t = -z / 55;
    return -24 * smoothstep(0, 1, t) + 1.4 * Math.sin(x * 0.05) * t;
  }
  // Deep ocean trench / hunting basin (-24 m down to -125 m)
  const t = clamp01((-z - 55) / 150);
  return -24 - 100 * Math.pow(t, 0.85) + 3.2 * Math.sin(x * 0.04) * Math.cos(z * 0.03);
}

export function formatRoutineClock(hour: number): string {
  const norm = ((hour % 24) + 24) % 24;
  const hh = Math.floor(norm);
  const mm = Math.floor((norm - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function routinePhaseAt(hour: number): MarisRoutinePhase {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 13.5 && h < 20.5) return 'ocean_hunt';
  if (h >= 6.5 && h < 13.5) return 'beach_relax';
  return 'beach_sleep';
}

/** True while Maris is currently asleep on the beach in Whole Day with Maris. */
export function isMarisSleeping(
  classmateId: string | null | undefined,
  scenarioId: string | null | undefined,
): boolean {
  return (
    classmateId === 'maris' &&
    scenarioId === 'whole_day' &&
    sampleMarisRoutine(marisRoutineStore.getState().hour).eyesClosed
  );
}

const PHASE_START_HOUR: Record<MarisRoutinePhase, number> = {
  beach_relax: 9.5,
  ocean_hunt: 16.5,
  beach_sleep: 23.0,
};

const ACTIVITY_LABELS: Record<MarisRoutineActivity, string> = {
  beach_relax: 'Relaxing on the Beach',
  walk_to_sea: 'Walking to the Ocean',
  ocean_hunt: 'Deep Ocean Hunt',
  walk_to_beach: 'Walking Ashore',
  beach_sleep: 'Sleeping on the Beach',
};

const WALK_X_SEA = 0;
const DEEP_CENTER_Z = -138;
const DEEP_RX = 26;
const DEEP_RZ = 32;

function swimOrbit(u: number): { pos: Vec3; rot: Vec3 } {
  // 1.5 turns so entry (u = 0, th = 0) heads straight -Z (yaw = PI) and exit (u = 1, th = 3*PI) heads straight +Z (yaw = 0).
  const th = clamp01(u) * Math.PI * 3;
  const x = DEEP_RX * Math.cos(th);
  const y = -58 + 9 * Math.sin(th * 2);
  const z = DEEP_CENTER_Z - DEEP_RZ * Math.sin(th);
  const vx = -DEEP_RX * Math.sin(th) * Math.PI * 3;
  const vy = 18 * Math.cos(th * 2) * Math.PI * 3;
  const vz = -DEEP_RZ * Math.cos(th) * Math.PI * 3;
  const horiz = Math.max(0.01, Math.hypot(vx, vz));
  const yaw = Math.atan2(vx, vz);
  const divePitch = Math.max(-0.36, Math.min(0.36, Math.atan2(-vy, horiz)));
  const roll = -0.14 * Math.sin(th * 2);
  return {
    pos: [x, y, z],
    rot: [Math.PI / 2 + divePitch, yaw, roll],
  };
}

/** Sample full day/night sky, vitals, and Maris pose/walk/swim path at fractional clock `hour` (0..24). */
export function sampleMarisRoutine(hour: number): MarisRoutineSample {
  const h = ((hour % 24) + 24) % 24;
  const phase = routinePhaseAt(h);
  const clockLabel = formatRoutineClock(h);

  // Smooth solar elevation: peaks at 13:00 (+1), horizons near 06:00 and 19:30, midnight ~ -1
  const sunRad = ((h - 6.5) / 24) * Math.PI * 2;
  const sunElevation = Math.sin(sunRad);
  const dayFactor = smoothstep(-0.18, 0.25, sunElevation);
  const duskFactor = smoothstep(-0.28, 0.0, sunElevation) * (1 - smoothstep(0.0, 0.36, sunElevation));

  let skyColor = lerpHex('#09132b', '#74bff2', dayFactor);
  skyColor = lerpHex(skyColor, '#eb8c5e', duskFactor * 0.85);
  let fogColor = lerpHex('#0c1833', '#9fd4f6', dayFactor);
  fogColor = lerpHex(fogColor, '#d88b6b', duskFactor * 0.72);
  let sunColor = lerpHex('#8aa6e8', '#fff0cf', dayFactor);
  sunColor = lerpHex(sunColor, '#ff9a52', duskFactor * 0.85);

  const sunIntensity = lerp(0.75, 1.85, dayFactor);
  const hemiSky = lerpHex('#5673ad', '#fff4e0', dayFactor);
  const hemiGround = lerpHex('#24344d', '#52738c', dayFactor);
  const hemiIntensity = lerp(0.82, 0.95, dayFactor);
  const starOpacity = smoothstep(0.05, -0.35, sunElevation);

  // Key anchor poses & terrain-hugging waypoints (YXZ Euler order: pitchX, yawY, rollZ)
  const beachSupinePos: Vec3 = [0, 6.2, 88];
  const relaxRot: Vec3 = [-Math.PI / 2 + 0.14, 0, 0];
  const sleepRot: Vec3 = [-Math.PI / 2, 0, 0];
  const shoreTopPos: Vec3 = [WALK_X_SEA, marisTerrainY(WALK_X_SEA, 74), 74];
  const wadePos: Vec3 = [WALK_X_SEA, marisTerrainY(WALK_X_SEA, -18), -18];
  const standSeaRot: Vec3 = [0, Math.PI, 0];
  const standBeachRot: Vec3 = [0, 0, 0];
  const swimStart = swimOrbit(0);
  const swimEnd = swimOrbit(1);

  let activity: MarisRoutineActivity = phase;
  let animClip: MarisAnimClip = `pose_${phase}` as MarisAnimClip;
  let walking = false;
  let submerged = false;
  let position: Vec3 = beachSupinePos;
  let rotation: Vec3 = phase === 'beach_sleep' ? sleepRot : relaxRot;

  if (h >= 13.0 && h < 13.15) {
    // Stand upright from beach relax and turn toward the ocean
    const t = smoothstep(13.0, 13.15, h);
    activity = 'walk_to_sea';
    animClip = 'pose_walk';
    walking = true;
    position = lerpVec3(beachSupinePos, shoreTopPos, t);
    rotation = [lerp(relaxRot[0], 0, t), lerpAngle(0, Math.PI, t), 0];
  } else if (h >= 13.15 && h < 13.5) {
    // Walk down the beach slope and wade into the surf
    const t = clamp01((h - 13.15) / 0.35);
    const z = lerp(74, -18, t);
    const x = 2.4 * Math.sin(t * Math.PI);
    activity = 'walk_to_sea';
    animClip = 'pose_walk';
    walking = true;
    position = [x, marisTerrainY(x, z), z];
    rotation = [0, Math.PI - 0.08 * Math.cos(t * Math.PI), 0];
    submerged = z < -6;
  } else if (h >= 13.5 && h < 13.75) {
    // Pitch forward from wading into a streamlined ocean dive
    const t = smoothstep(13.5, 13.75, h);
    activity = 'ocean_hunt';
    animClip = 'pose_ocean_hunt';
    submerged = true;
    position = lerpVec3(wadePos, swimStart.pos, t);
    rotation = [
      lerp(0, swimStart.rot[0], t),
      lerpAngle(standSeaRot[1], swimStart.rot[1], t),
      lerp(0, swimStart.rot[2], t),
    ];
  } else if (h >= 13.75 && h < 20.0) {
    // Deep ocean swimming & hunting circuit
    const u = (h - 13.75) / (20.0 - 13.75);
    const swim = swimOrbit(u);
    activity = 'ocean_hunt';
    animClip = 'pose_ocean_hunt';
    submerged = true;
    position = swim.pos;
    rotation = swim.rot;
  } else if (h >= 20.0 && h < 20.25) {
    // Surface and pitch upright toward the surf line
    const t = smoothstep(20.0, 20.25, h);
    activity = 'walk_to_beach';
    animClip = 'pose_ocean_hunt';
    submerged = t < 0.72;
    position = lerpVec3(swimEnd.pos, wadePos, t);
    rotation = [
      lerp(swimEnd.rot[0], 0, t),
      lerpAngle(swimEnd.rot[1], standBeachRot[1], t),
      lerp(swimEnd.rot[2], 0, t),
    ];
  } else if (h >= 20.25 && h < 20.6) {
    // Wade ashore and walk back up the sandy beach terrace
    const t = clamp01((h - 20.25) / 0.35);
    const z = lerp(-18, 74, t);
    const x = -2.2 * Math.sin(t * Math.PI);
    activity = 'walk_to_beach';
    animClip = 'pose_walk';
    walking = true;
    submerged = z < -6;
    position = [x, marisTerrainY(x, z), z];
    rotation = [0, 0.08 * Math.cos(t * Math.PI), 0];
  } else if (h >= 20.6 && h < 20.75) {
    // Settle gracefully down onto the moonlit beach terrace
    const t = smoothstep(20.6, 20.75, h);
    activity = 'walk_to_beach';
    animClip = 'pose_walk';
    walking = true;
    position = lerpVec3(shoreTopPos, beachSupinePos, t);
    rotation = [lerp(0, sleepRot[0], t), 0, 0];
  }

  const eyesClosed = phase === 'beach_sleep' && activity === 'beach_sleep';
  const heartRateBpm = submerged ? 8 : walking ? 26 : phase === 'beach_sleep' ? 12 : 18;
  const breathsPerMinute = submerged ? 0 : walking ? 5 : phase === 'beach_sleep' ? 2 : 3;

  const clickPhase = ((h * 3600) % 4.5) / 4.5;
  const huntPulse = submerged && activity === 'ocean_hunt' ? Math.max(0, 1 - clickPhase * 3.2) : 0;

  return {
    phase,
    activity,
    animClip,
    walking,
    label: ACTIVITY_LABELS[activity],
    hour: h,
    clockLabel,
    sunElevation,
    skyColor,
    fogColor,
    sunColor,
    sunIntensity,
    hemiSky,
    hemiGround,
    hemiIntensity,
    starOpacity,
    heartRateBpm,
    breathsPerMinute,
    submerged,
    eyesClosed,
    position,
    rotation,
    huntPulse,
  };
}

/** Ideal viewing vantage for the 7.6 m Omnibus beside Maris in each routine phase. */
export function vantageForMarisSample(sample: MarisRoutineSample): { position: Vec3; lookAt: Vec3 } {
  const [mx, my, mz] = sample.position;
  if (sample.walking) {
    // 3/4 coastal vantage framing Maris walking upright on the beach/surf slope
    return {
      position: [mx + 42, Math.max(my + 22, 10), mz - 26],
      lookAt: [mx, my + 24, mz],
    };
  }
  if (sample.submerged) {
    // 3/4 underwater vantage ahead of Maris along her swim direction so head & tail frame beside squids
    const yaw = sample.rotation[1];
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    const rightX = fwdZ;
    const rightZ = -fwdX;
    return {
      position: [mx + fwdX * 36 + rightX * 32, my + 6, mz + fwdZ * 36 + rightZ * 32],
      lookAt: [mx + fwdX * 6, my, mz + fwdZ * 6],
    };
  }
  // Low coastal horizon angle so sand, surf, Maris, and the day/starlit ocean horizon all frame together
  return {
    position: [mx + 30, my + 12, mz - 28],
    lookAt: [mx, my + 2, mz - 42],
  };
}

export interface MarisRoutineStore {
  hour: number;
  paused: boolean;
  jumpNonce: number;
  step(dt: number): void;
  setPhase(phase: MarisRoutinePhase): void;
  setHour(hour: number): void;
  togglePaused(): void;
  reset(): void;
}

export const marisRoutineStore = create<MarisRoutineStore>((set) => ({
  hour: INITIAL_MARIS_HOUR,
  paused: false,
  jumpNonce: 0,
  step: (dt) =>
    set((s) => {
      if (s.paused || dt <= 0) return s;
      const dHours = (Math.min(dt, 0.1) / CYCLE_DURATION_SECONDS) * 24;
      return { hour: (s.hour + dHours) % 24 };
    }),
  setPhase: (phase) =>
    set((s) => ({
      hour: PHASE_START_HOUR[phase],
      jumpNonce: s.jumpNonce + 1,
    })),
  setHour: (hour) =>
    set((s) => ({
      hour: ((hour % 24) + 24) % 24,
      jumpNonce: s.jumpNonce + 1,
    })),
  togglePaused: () => set((s) => ({ paused: !s.paused })),
  reset: () => set({ hour: INITIAL_MARIS_HOUR, paused: false, jumpNonce: 0 }),
}));
