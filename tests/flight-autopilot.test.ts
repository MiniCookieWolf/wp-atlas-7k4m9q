import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import lindaAnatomyJson from '../public/content/linda/anatomy.json';
import lindaConfigJson from '../public/content/linda/classmate.json';
import type { AnatomyDatabase, ClassmateConfig } from '../src/data/types';
import {
  buildExteriorSafeTrack,
  buildSmoothZoneTrack,
  chooseObstacleAvoidDirection,
  computePortalScaleTarget,
  computeSteeringStep,
  findZonePath,
  getAutopilotCruiseScale,
  getZoneNavWaypoints,
  resolveAutopilotPlan,
} from '../src/game/systems/autopilot';
import { CollisionWorld } from '../src/game/systems/collision';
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
  'nasal_cavity',
  'trachea',
  'lungs',
  'heart',
  'brain',
  'bloodstream',
  'urinary',
  'musculoskeletal',
  'integumentary',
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

  it('routes across portals from exterior to stomach, nasal_cavity to esophagus, and out the rear exit', () => {
    const toStomach = findZonePath(config, 'cafeteria', 'exterior', 'stomach', builtZones);
    expect(toStomach?.map((h) => h.toZone)).toEqual(['mouth', 'pharynx', 'esophagus', 'stomach']);

    const nasalToEso = findZonePath(config, 'cafeteria', 'nasal_cavity', 'esophagus', builtZones);
    expect(nasalToEso?.map((h) => h.toZone)).toEqual(['pharynx', 'esophagus']);

    // Shortest route out to exterior from stomach now flows downstream out the distal large intestine exit!
    const toExterior = findZonePath(config, 'cafeteria', 'stomach', 'exterior', builtZones);
    expect(toExterior?.map((h) => h.toZone)).toEqual(['small_intestine', 'large_intestine', 'exterior']);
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
    expect(planRepro.kind).toBe('route');
    if (planRepro.kind === 'route') {
      expect(planRepro.destZone).toBe('reproductive_tract');
    }

    // Realistic anatomical routing: Brain via nasal cribriform or bloodstream (even in clinic), Heart via bloodstream, Small Intestine villi -> bloodstream!
    const clinicBrain = findZonePath(config, 'clinic', 'exterior', 'brain', builtZones);
    expect(clinicBrain?.map((h) => h.toZone)).toEqual(['nasal_cavity', 'brain']);

    const clinicHeart = findZonePath(config, 'clinic', 'exterior', 'heart', builtZones);
    expect(clinicHeart).not.toBeNull();
    expect(clinicHeart!.length).toBeGreaterThanOrEqual(3);
    expect(clinicHeart!.slice(-2).map((h) => h.toZone)).toEqual(['bloodstream', 'heart']);

    const cafeHeart = findZonePath(config, 'cafeteria', 'exterior', 'heart', builtZones);
    expect(cafeHeart?.map((h) => h.toZone)).toEqual(['integumentary', 'bloodstream', 'heart']);

    const villiToHeart = findZonePath(config, 'cafeteria', 'small_intestine', 'heart', builtZones);
    expect(villiToHeart?.map((h) => h.toZone)).toEqual(['bloodstream', 'heart']);

    // Every single built interior zone must be reachable from exterior across ALL 4 scenarios without Instant Teleport.
    for (const sc of config.scenarios) {
      for (const zId of builtZones) {
        if (zId === 'exterior') continue;
        const route = findZonePath(config, sc.id, 'exterior', zId, builtZones);
        expect(route, `scenario=${sc.id} zone=${zId}`).not.toBeNull();
      }
    }

    // Any anatomical part across all 11 systems resolves cleanly as a route.
    for (const partId of ['uvula', 'gingiva', 'sinoatrial_node', 'thoracic_aorta', 'hepatic_portal_vein', 'hippocampus', 'left_kidney', 'thyroid_gland', 'thymus', 'cranium', 'epidermis', 'vagina', 'endometrium']) {
      const planPart = resolveAutopilotPlan(partId, {
        config,
        anatomy,
        scenarioId: 'clinic',
        currentZone: 'exterior',
        builtZones,
      });
      expect(planPart.kind, partId).toBe('route');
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

  it('provides centerline rails around nasal_septum / soft_palate, dynamic passage sizing, and whisker avoidance', () => {
    const nasalRight = getZoneNavWaypoints('nasal_cavity', new THREE.Vector3(0.42, 0.05, 1.9), new THREE.Vector3(0, -0.1, -2.0));
    expect(nasalRight.length).toBeGreaterThan(1);
    expect(nasalRight[0]!.x).toBeGreaterThan(0.25); // steers along right meatus clear of septum

    const nasalLeft = getZoneNavWaypoints('nasal_cavity', new THREE.Vector3(-0.42, 0.05, 1.9), new THREE.Vector3(0, -0.1, -2.0));
    expect(nasalLeft.length).toBeGreaterThan(1);
    expect(nasalLeft[0]!.x).toBeLessThan(-0.25); // steers along left meatus clear of septum

    const nasalCross = getZoneNavWaypoints('nasal_cavity', new THREE.Vector3(-0.42, 0.05, 1.5), new THREE.Vector3(0.42, 0.05, 1.5));
    expect(nasalCross.some((p) => p.z < -1.2)).toBe(true); // crosses around open posterior choana instead of clipping septum

    const pharWps = getZoneNavWaypoints('pharynx', new THREE.Vector3(0, 2.0, 0.5), new THREE.Vector3(0, -1.9, -0.45));
    expect(pharWps.length).toBeGreaterThan(1);
    expect(pharWps.some((p) => p.z < 0)).toBe(true); // passes cleanly behind shortened soft_palate

    expect(getAutopilotCruiseScale('esophagus', 0.25, false)).toBeLessThanOrEqual(0.18);
    expect(getAutopilotCruiseScale('stomach', undefined, true)).toBeLessThanOrEqual(0.11);

    // Narrow pillar ahead at z=-0.45: whisker probe steers clearly around instead of straight into box
    const wall = new CollisionWorld();
    const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.2), new THREE.MeshBasicMaterial());
    boxMesh.position.set(0, 0, -0.45);
    wall.build([boxMesh]);
    const dir = chooseObstacleAvoidDirection(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -3),
      new THREE.Vector3(0, 0, -1),
      wall,
      1.5,
      0.1,
    );
    expect(Math.hypot(dir.x, dir.y)).toBeGreaterThan(0.2);

    // Smooth spline track generator produces finely spaced points inside small_intestine and safe arc on exterior
    const siTrack = buildSmoothZoneTrack('small_intestine', new THREE.Vector3(-1.8, 1.8, 0.4), new THREE.Vector3(1.7, -2.9, 4.2));
    expect(siTrack.length).toBeGreaterThan(15);
    expect(siTrack.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z))).toBe(true);

    const extArc = buildExteriorSafeTrack(new THREE.Vector3(0, 0.9, 1.0), new THREE.Vector3(0, 0.9, -1.0), new THREE.Vector3(0, 0.9, 0.0), 0.5);
    expect(extArc.length).toBeGreaterThan(5);
    // Mid-track stays safely clear of body center (0, 0.9, 0) instead of cutting straight through Linda
    const minBodyDist = Math.min(...extArc.map((p) => p.distanceTo(new THREE.Vector3(0, 0.9, 0))));
    expect(minBodyDist).toBeGreaterThan(0.42);
  });
});

describe('Session store Autopilot & hold/toggle Level actions', () => {
  beforeEach(() => {
    useSession.getState().goTo('exploration');
  });

  it('queues, cancels, resets free-look, toggles autoLevel, and tracks holdingLevel', () => {
    const s = useSession;
    expect(s.getState().autoLevel).toBe(false);
    expect(s.getState().holdingLevel).toBe(false);
    s.getState().setHoldingLevel(true);
    expect(s.getState().holdingLevel).toBe(true);
    s.getState().toggleAutoLevel();
    expect(s.getState().autoLevel).toBe(true);
    s.getState().toggleAutoLevel();
    expect(s.getState().autoLevel).toBe(false);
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
