// Pure physics model for a fleshy swinging uvula: sinusoidal breathing airflow torque,
// damped spring pendulum recovery, and sphere-vs-capsule collision with the Omnibus.
import * as THREE from 'three';

export interface UvulaPhysicsState {
  /** Pitch rotation (radians): positive swings tip toward +forwardAxisWorld. */
  pitch: number;
  /** Lateral roll rotation (radians): positive swings tip toward +rightAxisWorld. */
  roll: number;
  vPitch: number;
  vRoll: number;
}

export interface UvulaStepOptions {
  dt: number;
  elapsedTime: number;
  breathsPerMinute: number;
  anchorWorld: THREE.Vector3;
  downAxisWorld: THREE.Vector3;
  forwardAxisWorld: THREE.Vector3;
  rightAxisWorld: THREE.Vector3;
  length: number;
  tipRadius: number;
  busPos?: THREE.Vector3 | null;
  busRadius?: number;
  sampled?: boolean;
  busVel?: THREE.Vector3 | null;
}

const MAX_ANGLE = 0.95; // ~54 deg soft anatomical swing stop
const SPRING_K = 18; // gentle fleshy spring return (1/s^2)
const DAMPING = 3.2; // viscous mucosal damping (1/s)

const tmpTipDir = new THREE.Vector3();
const tmpTipWorld = new THREE.Vector3();
const tmpSeg = new THREE.Vector3();
const tmpToBus = new THREE.Vector3();
const tmpClosest = new THREE.Vector3();
const samplePos = new THREE.Vector3();
const tmpPush = new THREE.Vector3();

export function createUvulaState(): UvulaPhysicsState {
  return { pitch: 0, roll: 0, vPitch: 0, vRoll: 0 };
}

/**
 * Advance the uvula pendulum by `dt`: combines gentle breathing airflow sway, damped pendulum restoring
 * forces, and Omnibus collision physics when the bus touches the uvula capsule. Mutates and returns `state`.
 */
export function stepUvulaPhysics(state: UvulaPhysicsState, opts: UvulaStepOptions): UvulaPhysicsState {
  const dt = Math.min(Math.max(opts.dt, 0), 0.05);
  if (dt <= 0) return state;

  // Sample a fast hull's swept path, including the first contact on a slow frame.
  if (!opts.sampled && opts.busPos && opts.busVel && opts.tipRadius > 0) {
    const count = Math.min(24, Math.ceil((opts.busVel.length() * dt) / (opts.tipRadius * 0.5)));
    if (count > 1) {
      const start = opts.busPos.clone().addScaledVector(opts.busVel, -dt);
      for (let i = 1; i <= count; i++) {
        samplePos.lerpVectors(start, opts.busPos, i / count);
        stepUvulaPhysics(state, {
          ...opts,
          dt: dt / count,
          elapsedTime: opts.elapsedTime - dt * (1 - i / count),
          busPos: samplePos,
          sampled: true,
        });
      }
      return state;
    }
  }
  const {
    elapsedTime,
    breathsPerMinute,
    anchorWorld,
    downAxisWorld,
    forwardAxisWorld,
    rightAxisWorld,
    length,
    tipRadius,
    busPos,
    busRadius = 0,
    busVel,
  } = opts;

  // 1) Slow sinusoidal breathing airflow torque (inhale draws uvula backward; exhale flutters slightly forward)
  const breathHz = Math.max(4, breathsPerMinute) / 60;
  const phase = elapsedTime * breathHz * Math.PI * 2;
  const breathTorquePitch = -2.4 * Math.sin(phase) - 0.55 * Math.sin(phase * 2.0 + 0.4);
  const breathTorqueRoll = 0.75 * Math.cos(phase * 0.5 + 0.8);

  // 2) Semi-implicit Euler spring-damper integration
  const accPitch = breathTorquePitch - SPRING_K * state.pitch - DAMPING * state.vPitch;
  const accRoll = breathTorqueRoll - SPRING_K * state.roll - DAMPING * state.vRoll;

  state.vPitch += accPitch * dt;
  state.vRoll += accRoll * dt;
  state.pitch += state.vPitch * dt;
  state.roll += state.vRoll * dt;

  // 3) Sphere-vs-capsule collision with the Omnibus
  if (busPos && busRadius > 0 && length > 1e-6) {
    tmpTipDir
      .copy(downAxisWorld)
      .multiplyScalar(Math.cos(state.pitch) * Math.cos(state.roll))
      .addScaledVector(forwardAxisWorld, Math.sin(state.pitch) * Math.cos(state.roll))
      .addScaledVector(rightAxisWorld, Math.sin(state.roll))
      .normalize();
    tmpTipWorld.copy(anchorWorld).addScaledVector(tmpTipDir, length - tipRadius * 0.65);

    tmpSeg.subVectors(tmpTipWorld, anchorWorld);
    const segLenSq = tmpSeg.lengthSq();
    const t =
      segLenSq > 1e-10
        ? THREE.MathUtils.clamp(tmpToBus.subVectors(busPos, anchorWorld).dot(tmpSeg) / segLenSq, 0.15, 1)
        : 1;
    tmpClosest.copy(anchorWorld).addScaledVector(tmpSeg, t);

    tmpPush.subVectors(tmpClosest, busPos);
    const dist = tmpPush.length();
    const minDist = busRadius + tipRadius;
    if (dist < minDist) {
      if (dist > 1e-6) tmpPush.divideScalar(dist);
      else tmpPush.copy(forwardAxisWorld);

      // Blend radial push away from bus with bus travel momentum for lively reactive deflection
      if (busVel && busVel.lengthSq() > 1e-6) {
        tmpPush.addScaledVector(busVel.clone().normalize(), 0.55).normalize();
      }

      const overlap = (minDist - dist) / Math.max(length, 1e-4);
      const impulse = Math.min(8.5, 2.2 + overlap * 16) * Math.min(1, 60 * dt);
      const hitPitch = tmpPush.dot(forwardAxisWorld);
      const hitRoll = tmpPush.dot(rightAxisWorld);

      state.vPitch += hitPitch * impulse;
      state.vRoll += hitRoll * impulse;
      state.pitch += hitPitch * Math.min(0.28, overlap * 0.45);
      state.roll += hitRoll * Math.min(0.28, overlap * 0.45);
    }
  }

  // Soft anatomical angular stops
  if (state.pitch > MAX_ANGLE) {
    state.pitch = MAX_ANGLE;
    if (state.vPitch > 0) state.vPitch *= -0.25;
  } else if (state.pitch < -MAX_ANGLE) {
    state.pitch = -MAX_ANGLE;
    if (state.vPitch < 0) state.vPitch *= -0.25;
  }
  if (state.roll > MAX_ANGLE) {
    state.roll = MAX_ANGLE;
    if (state.vRoll > 0) state.vRoll *= -0.25;
  } else if (state.roll < -MAX_ANGLE) {
    state.roll = -MAX_ANGLE;
    if (state.vRoll < 0) state.vRoll *= -0.25;
  }

  return state;
}
