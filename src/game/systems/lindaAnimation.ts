// Lively multi-bone procedural animation offsets layered cleanly on top of Linda's Blender pose clips:
// breathing chest/shoulder lift, 6-bone organic fox-tail sway, scenario micro-motion, and natural blinking.
import * as THREE from 'three';

export interface BoneOffset {
  rx: number;
  ry: number;
  rz: number;
}

export interface LindaProceduralFrame {
  breatheWeight: number;
  blinkClosed: boolean;
  bones: Record<string, BoneOffset>;
}

const TAIL_BONES = ['tail_01', 'tail_02', 'tail_03', 'tail_04', 'tail_05', 'tail_06'] as const;

export const ANIMATED_BONES = [
  'spine',
  'chest',
  'neck',
  'head',
  'shoulder.L',
  'shoulder.R',
  'forearm.R',
  ...TAIL_BONES,
] as const;

/**
 * Compute per-bone local Euler offsets (radians), breathe morph weight (`0..1`),
 * and eyelid blink state for `scenarioId` at `elapsedTime`.
 */
export function computeLindaProceduralOffsets(
  scenarioId: string,
  elapsedTime: number,
  breathsPerMinute = 14,
): LindaProceduralFrame {
  const bpm = Math.max(4, breathsPerMinute);
  const breathPhase = (elapsedTime * bpm * Math.PI * 2) / 60;
  // Slightly asymmetric inhale/exhale curve (snappier inhale, soft long exhale pause)
  const rawBreath = 0.5 - 0.5 * Math.cos(breathPhase);
  const breatheWeight = Math.pow(rawBreath, 0.85);
  const breathCentered = breatheWeight - 0.5;

  const isSleep = scenarioId === 'sleeping';
  const isClinic = scenarioId === 'clinic';
  const isCafe = scenarioId === 'cafeteria';

  // Natural eye blink in awake scenarios (~150 ms blink every 4.4 s; sleeping keeps eyes closed)
  const blinkCycle = elapsedTime % 4.4;
  const blinkClosed = isSleep || (blinkCycle >= 4.18 && blinkCycle <= 4.33);

  const spineAmp = isSleep ? 0.036 : isClinic ? 0.030 : 0.022;
  const chestAmp = isSleep ? 0.044 : isClinic ? 0.036 : 0.028;
  const shoulderAmp = isSleep ? 0.042 : isClinic ? 0.030 : 0.022;

  const bones: Record<string, BoneOffset> = {
    spine: {
      rx: -breathCentered * spineAmp,
      ry: isSleep || isClinic ? 0 : Math.sin(elapsedTime * 0.45) * 0.015,
      rz: isSleep || isClinic ? 0 : Math.cos(elapsedTime * 0.35) * 0.012,
    },
    chest: {
      rx: -breathCentered * chestAmp,
      ry: isSleep || isClinic ? 0 : Math.sin(elapsedTime * 0.65 + 0.4) * 0.018,
      rz: isSleep || isClinic ? 0 : Math.sin(elapsedTime * 0.42) * 0.015,
    },
    neck: {
      rx: breathCentered * (isSleep ? 0.02 : isClinic ? 0.012 : 0.016),
      ry: isSleep ? Math.sin(breathPhase * 0.5) * 0.015 : isClinic ? Math.sin(elapsedTime * 0.4) * 0.016 : Math.sin(elapsedTime * 0.55) * 0.045,
      rz: isSleep || isClinic ? 0 : Math.cos(elapsedTime * 0.38) * 0.022,
    },
    head: {
      rx: isCafe
        ? Math.sin(elapsedTime * 1.3 * Math.PI * 2) * 0.032 + Math.sin(elapsedTime * 0.8) * 0.02
        : isSleep
          ? breathCentered * 0.028
          : isClinic
            ? breathCentered * 0.016
            : Math.sin(elapsedTime * 0.72) * 0.028,
      ry: isSleep ? 0 : isClinic ? Math.sin(elapsedTime * 0.38 + 0.4) * 0.024 : Math.sin(elapsedTime * 0.48 + 0.7) * 0.065,
      rz: isSleep ? Math.sin(breathPhase) * 0.012 : isClinic ? Math.sin(elapsedTime * 0.28) * 0.014 : Math.sin(elapsedTime * 0.35 + 1.1) * 0.032,
    },
    'shoulder.L': {
      rx: breathCentered * shoulderAmp,
      ry: 0,
      rz: breathCentered * shoulderAmp * 0.75,
    },
    'shoulder.R': {
      rx: breathCentered * shoulderAmp,
      ry: 0,
      rz: -breathCentered * shoulderAmp * 0.75,
    },
    'forearm.R': isCafe
      ? {
          rx: Math.sin(elapsedTime * 0.65 * Math.PI * 2) * 0.042,
          ry: 0,
          rz: Math.cos(elapsedTime * 0.65 * Math.PI * 2) * 0.024,
        }
      : { rx: 0, ry: 0, rz: 0 },
  };

  // Travelling tail wave across all 6 chain segments
  const tailFreq = isCafe ? 2.1 : isSleep ? Math.max(0.5, bpm / 30) : 1.35;
  const tailAmp = isCafe ? 0.068 : isSleep ? 0.022 : 0.052;
  for (let i = 0; i < TAIL_BONES.length; i++) {
    const name = TAIL_BONES[i]!;
    const segGain = 0.65 + i * 0.14;
    const phase = elapsedTime * tailFreq - i * 0.55;
    bones[name] = {
      rx: Math.sin(phase * 0.75 + 0.5) * tailAmp * 0.45 * segGain,
      ry: 0,
      rz: Math.sin(phase) * tailAmp * segGain,
    };
  }

  return { breatheWeight, blinkClosed, bones };
}

const tmpEuler = new THREE.Euler();
const tmpOffsetQuat = new THREE.Quaternion();

/** Apply computed bone offsets non-destructively onto captured rest-pose quaternions. */
export function applyBoneOffsets(
  boneMap: Map<string, { bone: THREE.Object3D; baseQuat: THREE.Quaternion }>,
  offsets: Record<string, BoneOffset>,
): void {
  for (const [name, entry] of boneMap) {
    const o = offsets[name];
    if (!o) continue;
    tmpEuler.set(o.rx, o.ry, o.rz, 'XYZ');
    tmpOffsetQuat.setFromEuler(tmpEuler);
    entry.bone.quaternion.copy(entry.baseQuat).multiply(tmpOffsetQuat);
  }
}
