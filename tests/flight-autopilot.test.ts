import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import lindaAnatomyJson from '../public/content/linda/anatomy.json';
import lindaConfigJson from '../public/content/linda/classmate.json';
import type { AnatomyDatabase, ClassmateConfig } from '../src/data/types';
import {
  computePortalScaleTarget,
  computeSteeringStep,
  findZonePath,
  resolveAutopilotPlan,
} from '../src/game/systems/autopilot';
import {
  applyLocalLook,
  basisFromQuat,
  composeFreeLook,
  headingFromForward,
  orientationFromLookAt,
  steerQuaternionToward,
} from '../src/game/systems/flightOrientation';
import { useSession } from '../src/state';

const builtZones = new Set([
  'exterior',
  'mouth',
  'pharynx',
  'esophagus',
  'stomach',
  'small_intestine',
  'large_intestine',
  'hepatobiliary',
  'reproductive_tract',
]);

function loadLindaContent(): { config: ClassmateConfig; anatomy: AnatomyDatabase } {
  return {
    config: lindaConfigJson as unknown as ClassmateConfig,
    anatomy: lindaAnatomyJson as unknown as AnatomyDatabase,
  };
}

describe('Unrestricted 360° quaternion flight orientation', () => {
  it('supports a full 360° vertical pitch loop without clamping or gimbal lock', () => {
    const q = new THREE.Quaternion();
    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();

    const step = (Math.PI * 2) / 36;
    // Pitch up 90° -> forward points straight up (+Y), local up points +Z
    for (let i = 0; i < 9; i++) applyLocalLook(q, 0, step);
    basisFromQuat(q, fwd, right, up);
    expect(fwd.y).toBeCloseTo(1, 5);
    expect(q.length()).toBeCloseTo(1, 6);

    // Pitch another 90° (180° total, inverted) -> forward points +Z, local up flips to -Y
    for (let i = 0; i < 9; i++) applyLocalLook(q, 0, step);
    basisFromQuat(q, fwd, right, up);
    expect(fwd.z).toBeCloseTo(1, 5);
    expect(up.y).toBeCloseTo(-1, 5);

    // Complete the 360° pitch loop -> returns cleanly to forward -Z, up +Y
    for (let i = 0; i < 18; i++) applyLocalLook(q, 0, step);
    basisFromQuat(q, fwd, right, up);
    expect(fwd.z).toBeCloseTo(-1, 5);
    expect(up.y).toBeCloseTo(1, 5);
    expect(q.length()).toBeCloseTo(1, 6);
  });

  it('supports full 360° local yaw and safe vertical lookAt initialization', () => {
    const q = orientationFromLookAt([0, 0, 0], [0, 5, 0]);
    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    basisFromQuat(q, fwd, right, up);
    expect(Number.isNaN(q.x)).toBe(false);
    expect(fwd.y).toBeCloseTo(1, 5);

    const flat = orientationFromLookAt([0, 1, 2], [0, 1, 0]);
    for (let i = 0; i < 36; i++) applyLocalLook(flat, (Math.PI * 2) / 36, 0);
    basisFromQuat(flat, fwd, right, up);
    expect(headingFromForward(fwd)).toBeCloseTo(0, 4);
  });

  it('keeps ship quaternion untouched when free-look camera offset rotates 360° (1st & 3rd person)', () => {
    const shipQuat = orientationFromLookAt([0, 0, 1], [0, 0, 0]);
    const shipBefore = shipQuat.clone();
    const camOffset = new THREE.Quaternion();

    // Orbit/look 90° right and 120° up in unlocked free-look mode
    applyLocalLook(camOffset, -Math.PI / 2, Math.PI * (2 / 3));
    const camQuat = composeFreeLook(shipQuat, camOffset, new THREE.Quaternion());

    expect(shipQuat.equals(shipBefore)).toBe(true);
    const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camQuat);
    const shipFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(shipQuat);
    expect(camFwd.distanceTo(shipFwd)).toBeGreaterThan(1.0);
  });

  it('steers smoothly toward any target direction including 180° opposite', () => {
    const q = new THREE.Quaternion();
    const target = new THREE.Vector3(0, 0, 1); // directly behind initial -Z heading
    for (let i = 0; i < 60; i++) {
      steerQuaternionToward(q, target, 0.05, 5);
    }
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    expect(fwd.z).toBeGreaterThan(0.99);
    expect(Number.isNaN(q.x)).toBe(false);
  });
});

describe('Autopilot multi-zone BFS, scaling & steering', () => {
  const { config, anatomy } = loadLindaContent();

  it('routes across portals from exterior to stomach and back to exterior', () => {
    const toStomach = findZonePath(config, 'cafeteria', 'exterior', 'stomach', builtZones);
    expect(toStomach?.map((h) => h.toZone)).toEqual(['mouth', 'pharynx', 'esophagus', 'stomach']);

    const toExterior = findZonePath(config, 'cafeteria', 'stomach', 'exterior', builtZones);
    expect(toExterior?.map((h) => h.toZone)).toEqual(['esophagus', 'pharynx', 'mouth', 'exterior']);
  });

  it('resolves connected zones/landmarks as route and disconnected reproductive_tract as bridge', () => {
    const planStomach = resolveAutopilotPlan('pyloric_sphincter', {
      config,
      anatomy,
      scenarioId: 'cafeteria',
      currentZone: 'exterior',
      builtZones,
    });
    expect(planStomach.kind).toBe('route');
    if (planStomach.kind === 'route') {
      expect(planStomach.destZone).toBe('stomach');
      expect(planStomach.hops.map((h) => h.toZone)).toEqual(['mouth', 'pharynx', 'esophagus', 'stomach']);
    }

    const planRepro = resolveAutopilotPlan('reproductive_tract', {
      config,
      anatomy,
      scenarioId: 'cafeteria',
      currentZone: 'exterior',
      builtZones,
    });
    expect(planRepro.kind).toBe('bridge');
    if (planRepro.kind === 'bridge') {
      expect(planRepro.destZone).toBe('reproductive_tract');
    }
  });

  it('shrinks oversized busScale smoothly toward portal maxBusScale and slides around walls', () => {
    const shrunk = computePortalScaleTarget(1.0, 0.35, 0.05);
    expect(shrunk).not.toBeNull();
    expect(shrunk!).toBeLessThan(1.0);
    expect(computePortalScaleTarget(0.2, 0.35, 0.05)).toBeNull();

    const step = computeSteeringStep(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -5),
      0.2,
      1.0,
      new THREE.Vector3(0, 1, 0.9).normalize(),
    );
    expect(step.arrived).toBe(false);
    expect(step.direction.length()).toBeCloseTo(1, 5);
    expect(step.direction.y).toBeGreaterThan(0.1);
  });
});

describe('Session store Autopilot actions', () => {
  beforeEach(() => {
    useSession.getState().goTo('exploration');
  });

  it('queues, cancels, resets free-look, and clears autopilot on manual teleport', () => {
    const s = useSession;
    s.getState().startAutopilot('stomach');
    expect(s.getState().consumeAutopilotTarget()).toBe('stomach');
    expect(s.getState().consumeAutopilotTarget()).toBeNull();

    s.getState().reportAutopilot({
      target: 'stomach',
      label: 'Stomach',
      phase: 'flying',
      zonePath: ['exterior', 'mouth', 'pharynx', 'esophagus', 'stomach'],
      destinationZone: 'stomach',
    });

    const beforeReset = s.getState().freeLookResetCount;
    s.getState().resetFreeLook();
    expect(s.getState().freeLookResetCount).toBe(beforeReset + 1);

    s.getState().cancelAutopilot();
    expect(s.getState().autopilot?.phase).toBe('cancelled');

    s.getState().startAutopilot('mouth');
    s.getState().teleport('esophagus');
    expect(s.getState().autopilotTarget).toBeNull();
    expect(s.getState().teleportTarget).toBe('esophagus');
  });
});
