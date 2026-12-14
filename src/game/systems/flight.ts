import {current as renalCurrent} from './renalMotion';
import { currentMeal } from '../scenes/EatingCycle';
import {buildTransit,carry,downstream,gravityStep,waveSpeed,supportTongue} from './transit';
import type {ClassmateConfig} from '../../data/types';
// C1.2 flight + C1.3 cameras (upgraded to full 360° 6-DOF quaternion flight + Autopilot unlocked free-look).
// Input comes only from useSession().input (keyboard/mouse adapter or Gemini's touch HUD).
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../../data/types';
import { useSession, useSettings } from '../../state';
import type { AutopilotDrive } from './autopilot';
import { autopilotSpeed, busLength, busRadius, flightSpeed } from './busScale';
import type { CollisionWorld } from './collision';
import {
  applyLocalLook,
  basisFromQuat,
  composeFreeLook,
  headingFromForward,
  orientationFromLookAt,
  steerQuaternionStabilized,
} from './flightOrientation';

export interface FlightBounds {
  min: Vec3;
  max: Vec3;
}

/**
 * Per-zone flight environment (C3.1), read every frame. `unit` = real metres per world unit (1 outside, e.g. 0.016
 * in a magnified interior zone); `hold` freezes the bus (waiting in a tunnel for the next zone); `fovKick` widens
 * the view during the transition whoosh (0..1).
 */
export interface FlightEnv {
  unit: number;
  bounds: FlightBounds;
  hold: boolean;
  fovKick: number;
  /** Velocity multiplier during `out` whoosh (0..1) so boosted flight doesn't shoot past open sleeves. */
  transitionDamp?: number;
}

export interface BusRig {
  root: RefObject<THREE.Group | null>; // positioned + rotated + scaled
  exterior: RefObject<THREE.Group | null>; // hidden in first person
  cockpit: RefObject<THREE.Group | null>; // shown in first person
}

const LOOK_RATE = 0.0045; // radians per input unit (pixels of drag)
const TURN_RATE = 2.1; // radians/sec for continuous pitch/yaw flight stick & keyboard
const ACCEL = 5; // velocity response (1/s)
const AUTOPILOT_TURN_RATE = 3.0; // smooth slerp responsiveness (1/s) without sudden camera whips
const THIRD = { distance: 3.2, height: 0.9, lookAhead: 2.5, fov: 62 }; // in bus lengths
const FIRST = { eye: new THREE.Vector3(0, 0.36, -0.2), fov: 72 }; // bus-local, in model units (1 = bus length)

const LOCAL_Z = new THREE.Vector3(0, 0, 1);
const IDENTITY_QUAT = new THREE.Quaternion();

const fwd = new THREE.Vector3();
const right = new THREE.Vector3();
const shipUp = new THREE.Vector3();
const camFwd = new THREE.Vector3();
const camRight = new THREE.Vector3();
const camUp = new THREE.Vector3();
const want = new THREE.Vector3();
const delta = new THREE.Vector3();
const normal = new THREE.Vector3();
const camWant = new THREE.Vector3();
const camTarget = new THREE.Vector3();
const boomDir = new THREE.Vector3();
const camQuat = new THREE.Quaternion();
const rollQuat = new THREE.Quaternion();
const levelQuat = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

export function useFlight(
  rig: BusRig,
  spawn: { position: Vec3; lookAt?: Vec3 },
  bounds: FlightBounds,
  collision: CollisionWorld,
  onMapUpdate?: (pos: THREE.Vector3, yaw: number) => void,
  env?: RefObject<FlightEnv>,
  autopilotDrive?: RefObject<AutopilotDrive | null>,
  config?:ClassmateConfig|null,
) {
  const st = useRef({
    quat: new THREE.Quaternion(),
    camOffsetQuat: new THREE.Quaternion(),
    roll: 0,
    vel: new THREE.Vector3(),
    len: 0,
    transit:null as null|ReturnType<typeof buildTransit>,
    mapTimer: 0,
    mode: '',
    snapCamera: true,
    camBoomDist: 0,
    camTargetSmooth: new THREE.Vector3(),
    camUpSmooth: new THREE.Vector3(0, 1, 0),
    lastFreeLookReset: 0,
    lastLevelCount: 0,
    levelTimer: 0,
  });

  /**
   * Put the bus at `position` facing `lookAt` (spawn, teleport, zone swap) and snap the camera. Stops the bus, unless
   * `carry`: then it keeps its speed in bus lengths per second, now along the new heading (seamless zone swap).
   */
  const busRoot = rig.root;
  const envRef = env;
  // Stable for the component's life (refs only), so effects can depend on it.
  // `travel`: direction for the carried velocity when it differs from the heading (a bus reversing through a portal).
  const [place] = useState(() => (position: Vec3, lookAt?: Vec3, carry = false, travel?: Vec3) => {
    const b = busRoot.current;
    if (!b) return;
    const s = st.current;
    const lengthsPerSecond = carry && s.len > 0 ? s.vel.length() / s.len : 0;
    s.transit=null;
    b.position.set(...position);
    const targetLook = lookAt ?? [0, position[1], 0];
    s.quat.copy(orientationFromLookAt(position, targetLook));
    if (!autopilotDrive?.current?.active) {
      s.camOffsetQuat.identity();
    }
    s.roll = 0;

    const look = new THREE.Vector3(...targetLook).sub(b.position);
    const len = busLength(useSession.getState().busScale,useSession.getState().zoneId) / (envRef?.current?.unit ?? 1);
    const dir = travel ? new THREE.Vector3(...travel) : look;
    if (lengthsPerSecond > 0 && dir.lengthSq() > 0) s.vel.copy(dir.normalize()).multiplyScalar(lengthsPerSecond * len);
    else s.vel.set(0, 0, 0);
    s.len = len;
    s.snapCamera = true;
  });

  useEffect(() => place(spawn.position, spawn.lookAt), [place, spawn]);

  useFrame((frame, rawDt) => {
    const b = rig.root.current;
    if (!b) return;
    const dt = Math.min(rawDt, 0.05);
    const camera = frame.camera as THREE.PerspectiveCamera;
    const session = useSession.getState();
    const settings = useSettings.getState();
    const s = st.current;
    if (session.paused) return;

    if (session.freeLookResetCount !== s.lastFreeLookReset) {
      s.lastFreeLookReset = session.freeLookResetCount;
      s.camOffsetQuat.identity();
    }
    if (session.levelHorizonCount !== s.lastLevelCount) {
      s.lastLevelCount = session.levelHorizonCount;
      s.levelTimer = 0.55;
      s.camOffsetQuat.identity();
    }

    const drive = autopilotDrive?.current ?? null;
    const autoActive = Boolean(drive?.active) && !session.photoMode;
    const lookFreeActive = autoActive || session.photoMode;

    // ---- Look & Pitch/Yaw Flight Stick ----
    // During Autopilot or Photo Mode, camera rotation orbits freely without moving the ship (both 1st & 3rd person).
    // During manual flight, pitch & yaw rotate the ship freely 360° with zero gimbal lock.
    const { look, turn, move, altitude, boost } = session.input;
    const invY = settings.invertY ? -1 : 1;
    let yawRate = 0;
    let totalYawDelta = 0;
    let totalPitchDelta = 0;

    if (look.x !== 0 || look.y !== 0) {
      const k = LOOK_RATE * settings.touchSensitivity;
      totalYawDelta += -look.x * k;
      totalPitchDelta += -look.y * k * invY;
      session.setInput({ look: { x: 0, y: 0 } });
    }
    if (turn.yaw !== 0 || turn.pitch !== 0) {
      const kTurn = TURN_RATE * dt * (0.65 + 0.55 * settings.touchSensitivity);
      totalYawDelta += -turn.yaw * kTurn;
      totalPitchDelta += turn.pitch * kTurn * invY;
    }

    if (totalYawDelta !== 0 || totalPitchDelta !== 0) {
      if (lookFreeActive) {
        applyLocalLook(s.camOffsetQuat, totalYawDelta, totalPitchDelta);
      } else {
        yawRate = totalYawDelta / Math.max(dt, 1e-3);
        applyLocalLook(s.quat, totalYawDelta, totalPitchDelta);
        s.levelTimer = 0;
      }
    }

    if ((s.levelTimer > 0 || session.holdingLevel || session.autoLevel) && !lookFreeActive) {
      if (s.levelTimer > 0) s.levelTimer = Math.max(0, s.levelTimer - dt);
      basisFromQuat(s.quat, fwd, right, shipUp);
      if (Math.abs(fwd.y) < 0.96) {
        levelQuat.copy(orientationFromLookAt([0, 0, 0], [fwd.x, fwd.y, fwd.z], UP));
        const rate = session.holdingLevel || s.levelTimer > 0 ? 12 : 7;
        s.quat.slerp(levelQuat, 1 - Math.exp(-dt * rate)).normalize();
      }
    }

    if (!lookFreeActive && s.camOffsetQuat.angleTo(IDENTITY_QUAT) > 1e-4) {
      s.camOffsetQuat.slerp(IDENTITY_QUAT, 1 - Math.exp(-dt * 8)).normalize();
    }

    // ---- Move ----
    const e = env?.current;
    const unit = e?.unit ?? 1;
    const box = e?.bounds ?? bounds;
    const len = busLength(session.busScale,session.zoneId) / unit;
    const radius = busRadius(session.busScale,session.zoneId) / unit;
    s.len = len;
    const manualSpeed = flightSpeed(session.speed, len, boost);
    const speed = autoActive
      ? autopilotSpeed(session.speed, len, unit, session.zoneId, boost, drive?.speedLimit)
      : manualSpeed;

    if (session.photoMode) {
      basisFromQuat(s.quat, fwd, right, shipUp);
      want.set(0, 0, 0);
    } else if (autoActive && drive?.direction && drive.direction.lengthSq() > 1e-6) {
      steerQuaternionStabilized(s.quat, drive.direction, dt, AUTOPILOT_TURN_RATE, 2.2);
      basisFromQuat(s.quat, fwd, right, shipUp);
      want.copy(drive.direction).normalize().multiplyScalar(speed * drive.throttle);
    } else if (autoActive && drive?.aimDirection && drive.aimDirection.lengthSq() > 1e-6) {
      steerQuaternionStabilized(s.quat, drive.aimDirection, dt, 5.5, 3.0);
      if (s.camOffsetQuat.angleTo(IDENTITY_QUAT) > 1e-4) {
        s.camOffsetQuat.slerp(IDENTITY_QUAT, 1 - Math.exp(-dt * 10)).normalize();
      }
      basisFromQuat(s.quat, fwd, right, shipUp);
      want.set(0, 0, 0);
    } else {
      basisFromQuat(s.quat, fwd, right, shipUp);
      want.copy(fwd).multiplyScalar(move.y).addScaledVector(right, move.x).addScaledVector(shipUp, altitude);
      if (want.lengthSq() > 1) want.normalize();
      want.multiplyScalar(speed);
    }

    if (
      !autoActive &&
      !session.photoMode &&
      (config?.zones.some((z) => z.id === 'nephron') ?? session.classmateId === 'linda') &&
      !session.gravityOn
    ) {
      renalCurrent(session.zoneId, b.position, want, manualSpeed);
    }
    const falling=session.gravityOn&&!autoActive;
    const next=falling&&session.naturalTransit?downstream(session.zoneId):undefined;
    if(falling && session.zoneId==='mouth' && collision.ready && !e?.hold && !session.photoMode){
      supportTongue(collision,b.position,radius,s.vel);
    }
    const pulse=next?waveSpeed(session.zoneId,session.scenarioId??'',currentMeal(frame.scene),b.position):0;
    const manual=Math.hypot(move.x,move.y,altitude)>.1;
    if(!next||manual)s.transit=null;
    else if(!s.transit){
      const exit=config?.zones.find(z=>z.id===session.zoneId)?.entrances?.find(en=>en.to===next);
      if(exit)s.transit=buildTransit(session.zoneId,b.position,new THREE.Vector3(...exit.position));
    }
    if(falling && s.transit && pulse>.01 && collision.ready && !session.photoMode && !e?.hold && dt>0){
      const stuck=carry(s.transit,collision,b.position,radius,box,dt,pulse,s.vel);
      if(stuck && session.busScale>.08)session.setBusScale(Math.max(.08,session.busScale-dt*.18));
    }else if(falling&&!collision.ready){
      s.vel.setScalar(0);
    }else if(falling){
      s.vel.x=THREE.MathUtils.damp(s.vel.x,want.x,ACCEL,dt);
      s.vel.z=THREE.MathUtils.damp(s.vel.z,want.z,ACCEL,dt);
      gravityStep(s.vel,dt,unit);
    }else s.vel.lerp(want, 1 - Math.exp(-dt * (autoActive ? 13 : ACCEL)));
    // Brake at the observation point. Residual cruise speed can carry the nose
    // through a thin landmark before the scanner has turned toward it.
    if (autoActive && drive?.aimDirection) s.vel.set(0, 0, 0);
    // Cap to the current size's speed, so momentum from a big bus can't fling a tiny one.
    if (!falling && s.vel.length() > speed * 1.05) s.vel.setLength(speed);

    if (e?.hold || session.photoMode) s.vel.set(0, 0, 0); // waiting in tunnel or paused in photo mode
    if (drive) drive.wallHitAge += dt;
    const damp = e?.transitionDamp !== undefined && e.transitionDamp < 1 ? e.transitionDamp : 1;
    delta.copy(s.vel).multiplyScalar(dt * damp);
    if (e?.hold || session.photoMode) {
      // stay put
    } else if (collision.ready) {
      normal.set(0, 0, 0);
      if (collision.moveHull(b.position, delta, fwd, radius, normal)) {
        // Slide: drop the velocity component going into the surface.
        if (normal.lengthSq() > 0.5) {
          const into = s.vel.dot(normal);
          if (into < 0) s.vel.addScaledVector(normal, -into);
        }
        if (drive) {
          if (normal.lengthSq() > 0.5) {
            if (!drive.lastWallNormal) drive.lastWallNormal = normal.clone();
            else drive.lastWallNormal.copy(normal);
          }
          drive.wallHitAge = 0;
        }
      }
    } else b.position.add(delta);

    // Safety net: never leave the level volume.
    b.position.x = THREE.MathUtils.clamp(b.position.x, box.min[0] + radius, box.max[0] - radius);
    b.position.y = THREE.MathUtils.clamp(b.position.y, box.min[1] + radius, box.max[1] - radius);
    b.position.z = THREE.MathUtils.clamp(b.position.z, box.min[2] + radius, box.max[2] - radius);

    // ---- Bus pose: full 360° orientation + gentle visual bank ----
    const targetRoll = THREE.MathUtils.clamp(-yawRate * 0.08 - move.x * 0.25, -0.5, 0.5);
    s.roll = THREE.MathUtils.lerp(s.roll, targetRoll, 1 - Math.exp(-dt * 6));
    rollQuat.setFromAxisAngle(LOCAL_Z, s.roll);
    b.scale.setScalar(len); // model is authored 1 unit long
    b.quaternion.copy(s.quat).multiply(rollQuat);

    // ---- Camera (both 1st & 3rd person respect full 360° pitch/yaw and unlocked free-look) ----
    composeFreeLook(s.quat, s.camOffsetQuat, camQuat);
    basisFromQuat(camQuat, camFwd, camRight, camUp);

    const first = session.cameraMode === 'first';
    if (s.mode !== session.cameraMode) {
      s.mode = session.cameraMode;
      s.snapCamera = true;
    }
    const hideBus =
      (session.uiHidden && settings.hideBusInCleanView) || (session.photoMode && session.photoHideBus);
    if (rig.exterior.current) rig.exterior.current.visible = !first && !hideBus;
    if (rig.cockpit.current) rig.cockpit.current.visible = first && !hideBus;
    camera.near = Math.max(1e-4, (first ? 0.04 : 0.1) * len);
    camera.far = Math.max(35, 300 * len);
    camera.fov = (session.photoMode ? session.photoFov : first ? FIRST.fov : THIRD.fov) + 28 * (e?.fovKick ?? 0);
    camera.updateProjectionMatrix();

    if (s.snapCamera || dt <= 0) {
      s.camUpSmooth.copy(camUp);
    } else {
      const upRate = autoActive ? 6.0 : 18.0;
      s.camUpSmooth.lerp(camUp, 1 - Math.exp(-dt * upRate));
      if (s.camUpSmooth.lengthSq() < 1e-6) s.camUpSmooth.copy(camUp);
      else s.camUpSmooth.normalize();
    }

    if (first) {
      camWant.copy(FIRST.eye).applyQuaternion(b.quaternion).multiplyScalar(len).add(b.position);
      camera.position.copy(camWant);
      if (autoActive) {
        camera.up.copy(s.camUpSmooth);
      } else {
        camera.up.copy(camUp);
        if (Math.abs(s.roll) > 1e-4) camera.up.applyAxisAngle(camFwd, -s.roll * 0.5);
      }
      camTarget.copy(camera.position).add(camFwd);
      camera.lookAt(camTarget);
    } else {
      camera.up.copy(s.camUpSmooth);
      camWant
        .copy(b.position)
        .addScaledVector(camFwd, -THIRD.distance * len)
        .addScaledVector(camUp, THIRD.height * len);
      boomDir.subVectors(camWant, b.position);
      const full = boomDir.length();
      if (full > 1e-6) boomDir.divideScalar(full);
      else boomDir.set(0, 0, 1);

      let targetBoom = full;
      // Keep the chase camera on the near side of walls/tissue, with damped pull-in/ease-out so lumens never cause pop jitter.
      if (collision.ready && full > 1e-6) {
        const free = collision.sweepDistance(b.position, camWant);
        if (free < full) targetBoom = Math.max(0.45 * len, free - 0.3 * len);
      }
      if (s.snapCamera || dt <= 0) {
        s.camBoomDist = targetBoom;
      } else {
        const boomRate = targetBoom < s.camBoomDist ? 16 : autoActive ? 3.2 : 6.0;
        s.camBoomDist = THREE.MathUtils.lerp(s.camBoomDist, targetBoom, 1 - Math.exp(-dt * boomRate));
      }
      camWant.copy(b.position).addScaledVector(boomDir, s.camBoomDist);

      const followRate = autoActive ? 6.5 : 10;
      if (s.snapCamera) camera.position.copy(camWant);
      else camera.position.lerp(camWant, 1 - Math.exp(-dt * followRate));

      const freeOrbit = lookFreeActive && s.camOffsetQuat.angleTo(IDENTITY_QUAT) > 0.02;
      if (freeOrbit) {
        camTarget.copy(b.position).addScaledVector(camUp, 0.25 * len);
      } else {
        camTarget.copy(b.position).addScaledVector(camFwd, THIRD.lookAhead * len);
      }
      if (s.snapCamera || dt <= 0) {
        s.camTargetSmooth.copy(camTarget);
      } else {
        const targetRate = autoActive ? 7.5 : 22;
        s.camTargetSmooth.lerp(camTarget, 1 - Math.exp(-dt * targetRate));
      }
      camera.lookAt(s.camTargetSmooth);
    }
    s.snapCamera = false;

    s.mapTimer += dt;
    if (s.mapTimer > 0.2) {
      s.mapTimer = 0;
      const yaw = headingFromForward(fwd);
      const pitchDeg = Math.round(Math.asin(THREE.MathUtils.clamp(fwd.y, -1, 1)) * (180 / Math.PI));
      const yawDeg = Math.round((((yaw * 180) / Math.PI) % 360 + 360) % 360);
      session.setBusAttitude({ pitchDeg, yawDeg });
      onMapUpdate?.(b.position, yaw);
    }
  });

  return place;
}
