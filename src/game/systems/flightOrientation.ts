// Pure 6-DOF quaternion orientation helpers for unrestricted 360° spaceship pitch/yaw,
// smooth Autopilot steering, and unlocked camera free-look (used in both 1st and 3rd person).
import * as THREE from 'three';
import type { Vec3 } from '../../data/types';

const LOCAL_FWD = new THREE.Vector3(0, 0, -1);
const LOCAL_RIGHT = new THREE.Vector3(1, 0, 0);
const LOCAL_UP = new THREE.Vector3(0, 1, 0);
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const FALLBACK_UP = new THREE.Vector3(0, 0, 1);

const tmpYaw = new THREE.Quaternion();
const tmpPitch = new THREE.Quaternion();
const tmpSteer = new THREE.Quaternion();
const tmpTargetQuat = new THREE.Quaternion();
const tmpDir = new THREE.Vector3();
const tmpCurFwd = new THREE.Vector3();
const tmpAxis = new THREE.Vector3();
const tmpX = new THREE.Vector3();
const tmpY = new THREE.Vector3();
const tmpZ = new THREE.Vector3();
const tmpMat = new THREE.Matrix4();

/**
 * Post-multiply incremental local yaw (around ship-local Y) and local pitch (around ship-local X).
 * No pitch clamping: supports continuous 360° vertical loops and 360° horizontal yaw without gimbal lock.
 */
export function applyLocalLook(quat: THREE.Quaternion, yawDelta: number, pitchDelta: number): THREE.Quaternion {
  if (yawDelta !== 0) {
    tmpYaw.setFromAxisAngle(LOCAL_UP, yawDelta);
    quat.multiply(tmpYaw);
  }
  if (pitchDelta !== 0) {
    tmpPitch.setFromAxisAngle(LOCAL_RIGHT, pitchDelta);
    quat.multiply(tmpPitch);
  }
  return quat.normalize();
}

/**
 * Build a ship orientation quaternion at `from` facing `to` (along local -Z),
 * safely handling straight-up / straight-down spawns without NaN.
 */
export function orientationFromLookAt(from: Vec3, to: Vec3, up: THREE.Vector3 = WORLD_UP): THREE.Quaternion {
  tmpDir.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  if (tmpDir.lengthSq() < 1e-10) tmpDir.set(0, 0, -1);
  else tmpDir.normalize();

  const refUp = Math.abs(tmpDir.dot(up)) > 0.999 ? FALLBACK_UP : up;
  tmpZ.copy(tmpDir).negate(); // local +Z points away from target
  tmpX.crossVectors(refUp, tmpZ).normalize();
  tmpY.crossVectors(tmpZ, tmpX).normalize();
  tmpMat.makeBasis(tmpX, tmpY, tmpZ);
  return new THREE.Quaternion().setFromRotationMatrix(tmpMat).normalize();
}

/** Extract ship-local forward (-Z), right (+X), and up (+Y) unit vectors from `quat`. */
export function basisFromQuat(
  quat: THREE.Quaternion,
  outFwd: THREE.Vector3,
  outRight: THREE.Vector3,
  outUp: THREE.Vector3,
): void {
  outFwd.copy(LOCAL_FWD).applyQuaternion(quat).normalize();
  outRight.copy(LOCAL_RIGHT).applyQuaternion(quat).normalize();
  outUp.copy(LOCAL_UP).applyQuaternion(quat).normalize();
}

/** Compute 2D minimap heading angle (radians, 0 = facing -Z / up on map) from a forward vector. */
export function headingFromForward(fwd: THREE.Vector3): number {
  return Math.atan2(-fwd.x, -fwd.z);
}

/**
 * Smoothly slerp `current` ship orientation toward `desiredDir` (world-space direction)
 * using the shortest arc, safely handling 180° opposite directions around the ship's local up axis.
 */
export function steerQuaternionToward(
  current: THREE.Quaternion,
  desiredDir: THREE.Vector3,
  dt: number,
  turnRate: number,
): THREE.Quaternion {
  if (desiredDir.lengthSq() < 1e-10 || dt <= 0) return current;
  tmpDir.copy(desiredDir).normalize();
  tmpCurFwd.copy(LOCAL_FWD).applyQuaternion(current).normalize();
  const dot = THREE.MathUtils.clamp(tmpCurFwd.dot(tmpDir), -1, 1);

  if (dot > 0.99999) return current;
  if (dot < -0.99999) {
    tmpAxis.copy(LOCAL_UP).applyQuaternion(current).normalize();
    tmpSteer.setFromAxisAngle(tmpAxis, Math.PI);
  } else {
    tmpSteer.setFromUnitVectors(tmpCurFwd, tmpDir);
  }

  tmpTargetQuat.copy(tmpSteer).multiply(current).normalize();
  const alpha = 1 - Math.exp(-dt * turnRate);
  return current.slerp(tmpTargetQuat, alpha).normalize();
}

const tmpLevelFwd = new THREE.Vector3();
const tmpLevelX = new THREE.Vector3();
const tmpLevelY = new THREE.Vector3();
const tmpLevelZ = new THREE.Vector3();
const tmpLevelMat = new THREE.Matrix4();
const tmpLevelQuat = new THREE.Quaternion();

/**
 * Smoothly steer `current` toward `desiredDir` while gently aligning ship-up toward world-up
 * whenever pitch is away from vertical poles, preventing nausea-inducing roll drift over long curves.
 */
export function steerQuaternionStabilized(
  current: THREE.Quaternion,
  desiredDir: THREE.Vector3,
  dt: number,
  turnRate: number,
  levelRate = 2.4,
): THREE.Quaternion {
  if (desiredDir.lengthSq() < 1e-10 || dt <= 0) return current;
  steerQuaternionToward(current, desiredDir, dt, turnRate);
  tmpLevelFwd.copy(LOCAL_FWD).applyQuaternion(current).normalize();
  const absY = Math.abs(tmpLevelFwd.y);
  if (absY < 0.92 && levelRate > 0) {
    tmpLevelZ.copy(tmpLevelFwd).negate();
    tmpLevelX.crossVectors(WORLD_UP, tmpLevelZ);
    if (tmpLevelX.lengthSq() > 1e-8) {
      tmpLevelX.normalize();
      tmpLevelY.crossVectors(tmpLevelZ, tmpLevelX).normalize();
      tmpLevelMat.makeBasis(tmpLevelX, tmpLevelY, tmpLevelZ);
      tmpLevelQuat.setFromRotationMatrix(tmpLevelMat).normalize();
      const horizonWeight = THREE.MathUtils.smoothstep(0.92 - absY, 0, 0.25);
      const levelAlpha = 1 - Math.exp(-dt * levelRate * horizonWeight);
      current.slerp(tmpLevelQuat, levelAlpha).normalize();
    }
  }
  return current;
}

/** Combine ship orientation and camera free-look offset (`shipQuat * camOffsetQuat`). */
export function composeFreeLook(
  shipQuat: THREE.Quaternion,
  camOffsetQuat: THREE.Quaternion,
  out: THREE.Quaternion,
): THREE.Quaternion {
  return out.copy(shipQuat).multiply(camOffsetQuat).normalize();
}
