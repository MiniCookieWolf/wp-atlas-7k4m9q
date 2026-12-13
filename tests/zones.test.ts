// C3.1 zone graph, transitions and library.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { exteriorEntrances, type ClassmateConfig, type ScenarioId } from '../src/data/types';
import lindaConfigJson from '../public/content/linda/classmate.json';
import { validateClassmateConfig } from '../src/data/validate';
import { ZoneLibrary } from '../src/game/systems/zoneLibrary';
import {
  arrival,
  buildBoneLookup,
  checkInteriorBounds,
  DEFAULT_ZONE_UNIT,
  findEntrance,
  IDLE,
  keepLoaded,
  rearExteriorArrival,
  resolveZoneEntrances,
  stepTransition,
  WHOOSH_IN,
  WHOOSH_OUT,
  zoneUnit,
  type TransitionState,
} from '../src/game/systems/zones';

const config = {
  id: 'test',
  displayName: 'Test',
  species: 'fox',
  personality: '',
  scenarios: [
    { id: 'couch', title: 'Couch', busSpawn: { position: [0, 1, 1] } },
    {
      id: 'sleeping',
      title: 'Asleep',
      entrances: [{ id: 'enter_mouth', to: 'mouth', position: [1, 0, 0], radius: 0.1, maxBusScale: 0.35 }],
    },
  ],
  zones: [
    {
      id: 'exterior',
      title: 'Exterior',
      spawn: { position: [0, 1, 1] },
      entrances: [{ id: 'enter_mouth', to: 'mouth', position: [0, 1, 0.3], radius: 0.1, maxBusScale: 0.35 }],
    },
    {
      id: 'mouth',
      title: 'Mouth',
      spawn: { position: [0, 0, 2] },
      entrances: [
        { id: 'mouth_to_exterior', to: 'exterior', position: [0, 0, 3], radius: 0.5 },
        { id: 'mouth_to_pharynx', to: 'pharynx', position: [0, 0, -3], radius: 0.5, maxBusScale: 0.3 },
      ],
    },
    {
      id: 'pharynx',
      title: 'Pharynx',
      unitScale: 0.01,
      spawn: { position: [0, 1, 0] },
      entrances: [
        { id: 'pharynx_to_mouth', to: 'mouth', position: [0, 2, 0], radius: 0.4 },
        { id: 'pharynx_to_esophagus', to: 'esophagus', position: [0, -2, 0], radius: 0.4 },
      ],
    },
    { id: 'esophagus', title: 'Esophagus', spawn: { position: [0, 0, 0] } },
  ],
  minimap: { image: '', regions: [] },
} as unknown as ClassmateConfig;

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

describe('zone graph', () => {
  it('scale: exterior is real size, zones default or override', () => {
    expect(zoneUnit(config, 'exterior')).toBe(1);
    expect(zoneUnit(config, 'mouth')).toBe(DEFAULT_ZONE_UNIT);
    expect(zoneUnit(config, 'pharynx')).toBe(0.01);
  });

  it('keeps the current zone and its direct neighbours only', () => {
    expect([...keepLoaded(config, 'couch', 'exterior')]).toEqual(['mouth']);
    expect([...keepLoaded(config, 'couch', 'mouth')].sort()).toEqual(['mouth', 'pharynx']);
    // esophagus is two steps from the mouth: not preloaded there, but it is from the pharynx
    expect(keepLoaded(config, 'couch', 'mouth').has('esophagus')).toBe(false);
    expect([...keepLoaded(config, 'couch', 'pharynx')].sort()).toEqual(['esophagus', 'mouth', 'pharynx']);
  });

  it('entrances need the bus inside the sphere and small enough', () => {
    const list = config.zones[0]!.entrances!;
    expect(findEntrance(v(0, 1, 0.35), 0.3, list, null).hit?.to).toBe('mouth');
    expect(findEntrance(v(0, 1, 0.35), 0.5, list, null).hit).toBeNull(); // too big
    expect(findEntrance(v(0, 1, 0.6), 0.3, list, null).hit).toBeNull(); // too far
  });

  it('the entrance the bus arrived through re-arms only after leaving it', () => {
    const list = config.zones[1]!.entrances!;
    let r = findEntrance(v(0, 0, 2.8), 0.2, list, 'mouth_to_exterior');
    expect(r.hit).toBeNull();
    expect(r.disarmed).toBe('mouth_to_exterior');
    r = findEntrance(v(0, 0, 1), 0.2, list, r.disarmed);
    expect(r.disarmed).toBeNull();
    expect(findEntrance(v(0, 0, 2.8), 0.2, list, r.disarmed).hit?.id).toBe('mouth_to_exterior');
  });

  it('a disarmed entrance still fires when the bus heads back out through its centre', () => {
    const list = config.zones[1]!.entrances!;
    // arrived at z = 2.75 (0.5 radius inside); reversing straight back out reaches the centre at z = 3
    const r = findEntrance(v(0, 0, 2.95), 0.2, list, 'mouth_to_exterior');
    expect(r.hit?.id).toBe('mouth_to_exterior');
    expect(r.disarmed).toBeNull();
  });

  it('arrives just inside the entrance leading back, heading toward the zone spawn', () => {
    const spawnOf = (id: string) => config.zones.find((z) => z.id === id)!.spawn;
    const a = arrival(config, 'couch', 'exterior', 'mouth', spawnOf);
    expect(a.entranceId).toBe('mouth_to_exterior');
    expect(a.position[2]).toBeCloseTo(2.75); // 3 - radius/2, toward spawn (z=2)
    expect(a.lookAt[2]).toBeLessThan(a.position[2]); // heading -z, into the mouth
    // Back out to the exterior: the pose's mouth entrance, heading toward the bus spawn
    const out = arrival(config, 'sleeping', 'mouth', 'exterior', () => ({ position: [3, 0, 0] }));
    expect(out.entranceId).toBe('enter_mouth');
    expect(out.position[0]).toBeGreaterThan(1);
  });

  it('falls back to the spawn when there is no way back', () => {
    const a = arrival(config, 'couch', 'pharynx', 'esophagus', (id) => config.zones.find((z) => z.id === id)!.spawn);
    expect(a.entranceId).toBeNull();
    expect(a.position).toEqual([0, 0, 0]);
  });

  it('catches high-speed swept tunneling and wide interior sleeve wall hugging', () => {
    const smallPortal = [{ id: 'si_to_hb', to: 'hepatobiliary', position: [0, 0, 0] as [number, number, number], radius: 0.18, maxBusScale: 0.25 }];
    // Single fast frame skips completely from z=+0.5 across z=0 to z=-0.5
    const swept = findEntrance(v(0, 0, -0.5), 0.2, smallPortal, null, { prevPos: v(0, 0, 0.5), isInterior: true });
    expect(swept.hit?.id).toBe('si_to_hb');

    // Interior wall-hugging off-center at 1.3 * r still captures inside open sleeves
    const hugged = findEntrance(v(0.23, 0, 0), 0.2, smallPortal, null, { isInterior: true });
    expect(hugged.hit?.id).toBe('si_to_hb');
  });

  it('reports tooBig when oversized at a portal and detects off-center disarmed interior back-outs', () => {
    const list = config.zones[1]!.entrances!;
    // Over maxBusScale at mouth_to_pharynx (z=-3, r=0.5, maxBusScale=0.3)
    const oversized = findEntrance(v(0, 0, -3), 0.5, list, null, { isInterior: true });
    expect(oversized.hit).toBeNull();
    expect(oversized.tooBig?.id).toBe('mouth_to_pharynx');

    // Off-center reverse back-out past the mouth_to_exterior portal plane (z > 3, spawn at z=2)
    const backOut = findEntrance(v(0.25, 0, 3.15), 0.2, list, 'mouth_to_exterior', {
      prevPos: v(0.25, 0, 2.85),
      isInterior: true,
      zoneSpawn: [0, 0, 2],
    });
    expect(backOut.hit?.id).toBe('mouth_to_exterior');
    expect(backOut.disarmed).toBeNull();
  });

  it('interior OOB guard routes escaped sleeve positions through nearest portal and rescues wall clips', () => {
    const meshBox = new THREE.Box3(v(-2, -1, -2.5), v(2, 1, 2.5));
    const list = config.zones[1]!.entrances!; // mouth_to_exterior at [0,0,3], mouth_to_pharynx at [0,0,-2]
    expect(checkInteriorBounds(v(0, 0, 0), meshBox, list).kind).toBe('inside');

    // Slipped out past open mouth sleeve (z=3.4) -> transitions via mouth_to_exterior
    const escapedPortal = checkInteriorBounds(v(0, 0, 3.4), meshBox, list);
    expect(escapedPortal.kind).toBe('portal');
    if (escapedPortal.kind === 'portal') expect(escapedPortal.entrance.id).toBe('mouth_to_exterior');

    // Clipped out through side wall far from portals (x=5) -> oob rescue
    expect(checkInteriorBounds(v(5, 0, 0), meshBox, list).kind).toBe('oob');
  });

  it('picks the closest matching entrance (so nostrils work independently of mouth)', () => {
    const overlap = [
      { id: 'enter_mouth', to: 'mouth', position: [0, 0, 0] as [number, number, number], radius: 0.1, maxBusScale: 0.68 },
      { id: 'enter_nostrils', to: 'nasal_cavity', position: [0, 0.03, 0.06] as [number, number, number], radius: 0.08, maxBusScale: 0.52 },
    ];
    // Bus at nostril center -> chooses enter_nostrils instead of earlier array entry enter_mouth
    const nearNostril = findEntrance(v(0, 0.03, 0.06), 0.45, overlap, null);
    expect(nearNostril.hit?.id).toBe('enter_nostrils');

    // Oversized at mouth triggers tooBig cleanly
    const tooBigMouth = findEntrance(v(0, 0, 0), 0.9, overlap, null);
    expect(tooBigMouth.hit).toBeNull();
    expect(tooBigMouth.tooBig?.id).toBe('enter_mouth');
  });

  it('matches real classmate.json exterior entrances across all 4 scenarios without nostril overlap, plus bloodstream & vaginal repro routes', () => {
    const linda = lindaConfigJson as unknown as ClassmateConfig;
    for (const sc of ['cafeteria', 'couch', 'sleeping', 'clinic'] as ScenarioId[]) {
      const list = exteriorEntrances(linda, sc);
      for (const e of list) {
        expect(e.bone, `${sc}.${e.id} missing bone`).toBeTruthy();
        expect(e.boneOffset, `${sc}.${e.id} missing boneOffset`).toHaveLength(3);
      }
      const mouth = list.find((e) => e.id === 'enter_mouth')!;
      const nostrilL = list.find((e) => e.id === 'enter_nostril_left')!;
      const nostrilR = list.find((e) => e.id === 'enter_nostril_right')!;
      expect(findEntrance(v(...mouth.position), 0.62, list, null).hit?.to).toBe('mouth');
      expect(findEntrance(v(...nostrilL.position), 0.45, list, null).hit?.id).toBe('enter_nostril_left');
      expect(findEntrance(v(...nostrilR.position), 0.45, list, null).hit?.id).toBe('enter_nostril_right');

      // Left & right nostrils must be strictly separated (no overlapping portal spheres)
      const dist = v(...nostrilL.position).distanceTo(v(...nostrilR.position));
      expect(dist).toBeGreaterThan(nostrilL.radius + nostrilR.radius);

      // No unrealistic direct exterior shortcuts to heart or brain
      expect(list.some((e) => e.to === 'heart' || e.to === 'brain')).toBe(false);
    }

    const leftArrive = arrival(linda, 'clinic', 'exterior', 'nasal_cavity', () => ({ position: [0.42, 0.05, 1.5] }), 'enter_nostril_left');
    const rightArrive = arrival(linda, 'clinic', 'exterior', 'nasal_cavity', () => ({ position: [0.42, 0.05, 1.5] }), 'enter_nostril_right');
    expect(leftArrive.entranceId).toBe('nasal_to_exterior_left');
    expect(rightArrive.entranceId).toBe('nasal_to_exterior_right');
    expect(leftArrive.position[0]).toBeLessThan(0);
    expect(rightArrive.position[0]).toBeGreaterThan(0);

    // Reproductive tract arrives cranially at the inferior vaginal orifice (not fallopian tube)
    const reproArrive = arrival(linda, 'clinic', 'exterior', 'reproductive_tract', () => ({ position: [0, -8.8, 1.3] }), 'enter_pelvis');
    expect(reproArrive.entranceId).toBe('reproductive_to_exterior');
    expect(reproArrive.position[1]).toBeLessThan(-8);

    const clinicList = exteriorEntrances(linda, 'clinic');
    const earL = clinicList.find((e) => e.id === 'enter_ear_left')!;
    const earR = clinicList.find((e) => e.id === 'enter_ear_right')!;
    expect(findEntrance(v(...earL.position), 0.4, clinicList, null).hit?.id).toBe('enter_ear_left');
    expect(findEntrance(v(...earR.position), 0.4, clinicList, null).hit?.id).toBe('enter_ear_right');
    expect(findEntrance(v(...earL.position), 0.4, clinicList, null).hit?.to).toBe('ear_canal_left');
    expect(findEntrance(v(...earR.position), 0.4, clinicList, null).hit?.to).toBe('ear_canal_right');

    const rear = arrival(linda, 'cafeteria', 'large_intestine', 'exterior', () => ({ position: [0, 1, 1] }));
    expect(rear).toEqual(rearExteriorArrival('cafeteria'));
  });

  it('tracks external entrances rigidly on character skeleton bones across arbitrary transforms', () => {
    const linda = lindaConfigJson as unknown as ClassmateConfig;
    const skelRoot = new THREE.Group();
    const headBone = new THREE.Bone();
    headBone.name = 'head';
    headBone.position.set(1.2, 0.85, -0.6);
    headBone.rotation.set(0, Math.PI / 2, 0); // +90 deg yaw: bone local -Z points along world -X
    const hipsBone = new THREE.Bone();
    hipsBone.name = 'hips';
    hipsBone.position.set(0.9, 0.5, -0.4);
    skelRoot.add(headBone, hipsBone);

    const bones = buildBoneLookup(skelRoot);
    const live = resolveZoneEntrances(linda, 'couch', 'exterior', bones);
    const mouth = live.find((e) => e.id === 'enter_mouth')!;
    const nosL = live.find((e) => e.id === 'enter_nostril_left')!;
    const nosR = live.find((e) => e.id === 'enter_nostril_right')!;

    expect(mouth.position[0]).toBeCloseTo(1.2 - 0.165, 3);
    expect(mouth.position[1]).toBeCloseTo(0.85 + 0.069, 3);
    expect(mouth.position[2]).toBeCloseTo(-0.6, 3);

    expect(v(...nosL.position).distanceTo(v(...nosR.position))).toBeGreaterThan(nosL.radius + nosR.radius);

    const rearFromHips = arrival(linda, 'couch', 'large_intestine', 'exterior', () => ({ position: [0, 0, 0] }), null, bones);
    expect(rearFromHips.position[2]).toBeCloseTo(-0.4 + 0.24, 3);
  });

  it('captures exterior entrances just outside the surface when busRadius is supplied', () => {
    const list = config.zones[0]!.entrances!; // enter_mouth at (0, 1, 0.3), radius 0.1, maxBusScale 0.35
    // At z = 0.46 (0.16 away from center, outside 0.1 radius), busRadius=0.05 adds nose clearance -> captures cleanly!
    expect(findEntrance(v(0, 1, 0.46), 0.3, list, null, { busRadius: 0.05 }).hit?.to).toBe('mouth');
  });
});

describe('transition state machine', () => {
  const hit = config.zones[1]!.entrances![1]!;
  const run = (ready: boolean, seconds: number) => {
    let s: TransitionState = stepTransition(IDLE, 0, hit, () => ready).state;
    let swap: string | undefined;
    let whoosh = 0;
    for (let t = 0; t < seconds; t += 1 / 60) {
      const r = stepTransition(s, 1 / 60, null, () => ready);
      s = r.state;
      whoosh = r.whoosh;
      swap ??= r.swap;
    }
    return { s, swap, whoosh };
  };

  it('swaps at the whoosh peak and finishes under 0.5 s', () => {
    expect(WHOOSH_OUT + WHOOSH_IN).toBeLessThan(0.5);
    const mid = run(true, WHOOSH_OUT + 0.02);
    expect(mid.swap).toBe('pharynx');
    expect(mid.s.phase).toBe('in');
    const done = run(true, WHOOSH_OUT + WHOOSH_IN + 0.05);
    expect(done.s.phase).toBe('idle');
    expect(done.whoosh).toBe(0);
  });

  it('holds in the tunnel while the next zone is not loaded', () => {
    const r = run(false, 2);
    expect(r.swap).toBeUndefined();
    expect(r.s.phase).toBe('hold');
    expect(r.whoosh).toBe(1);
    expect(stepTransition(r.s, 1 / 60, null, () => true).swap).toBe('pharynx');
  });
});

describe('zone library', () => {
  const group = () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()));
    return g;
  };

  it('loads, reports missing models, and frees zones not kept', async () => {
    const lib = new ZoneLibrary((url) => (url.includes('bad') ? Promise.reject(new Error('404')) : Promise.resolve(group())));
    lib.request('mouth', 'models/mouth.glb');
    lib.request('pharynx', 'models/bad.glb');
    lib.request('esophagus', undefined);
    expect(lib.status('mouth')).toBe('loading');
    expect(lib.isReady('mouth')).toBe(false);
    expect(lib.status('esophagus')).toBe('missing');
    await new Promise((r) => setTimeout(r, 0));
    expect(lib.status('mouth')).toBe('ready');
    expect(lib.status('pharynx')).toBe('missing');
    expect(lib.isReady('pharynx')).toBe(true); // placeholder shows instead

    let disposed = 0;
    const mesh = lib.scene('mouth')!.children[0] as THREE.Mesh;
    mesh.geometry.addEventListener('dispose', () => disposed++);
    lib.retain(new Set(['pharynx']));
    expect(lib.held()).toEqual(['pharynx']);
    expect(disposed).toBe(1);
  });

  it('drops a zone that finishes loading after it was released', async () => {
    let resolve!: (g: THREE.Group) => void;
    const lib = new ZoneLibrary(() => new Promise((r) => (resolve = r)));
    lib.request('mouth', 'm.glb');
    lib.retain(new Set());
    const g = group();
    let disposed = false;
    (g.children[0] as THREE.Mesh).geometry.addEventListener('dispose', () => (disposed = true));
    resolve(g);
    await new Promise((r) => setTimeout(r, 0));
    expect(lib.status('mouth')).toBeUndefined();
    expect(disposed).toBe(true);
  });
});

describe('collision with quantized (meshopt) zone meshes', () => {
  it('uses the real, transformed positions, not the -1..1 stored ones', async () => {
    const { CollisionWorld } = await import('../src/game/systems/collision');
    const g = new THREE.BufferGeometry();
    // a quad at x = +-1 stored as normalized int16, scaled x5 by the node like gltf-transform's quantize
    const q = new Int16Array([-32767, -32767, 0, 32767, -32767, 0, 32767, 32767, 0, -32767, 32767, 0]);
    g.setAttribute('position', new THREE.BufferAttribute(q, 3, true));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const mesh = new THREE.Mesh(g);
    mesh.scale.setScalar(5);
    const root = new THREE.Group();
    root.add(mesh);
    const world = new CollisionWorld();
    world.build([root]);
    const p = new THREE.Vector3(4, 4, 0.1);
    expect(world.resolveSphere(p, 0.5)).toBe(true); // a clamped -1..1 copy would be far from (4, 4)
    expect(p.z).toBeCloseTo(0.5, 2);
  });
});

describe('content: zone unitScale', () => {
  it('rejects a non-positive unitScale', () => {
    const bad = structuredClone(config) as unknown as { zones: { unitScale?: number }[] };
    bad.zones[1]!.unitScale = 0;
    const issues = validateClassmateConfig(bad);
    expect(issues.some((i) => i.level === 'error' && i.message.includes('unitScale'))).toBe(true);
  });
});
