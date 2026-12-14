/// <reference types="node" />
// @vitest-environment node
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { describe, expect, it } from 'vitest';
import lindaConfigJson from '../public/content/linda/classmate.json';
import vixenConfigJson from '../public/content/vixen/classmate.json';
import type { AnatomyDatabase, ClassmateConfig } from '../src/data/types';
import {
  computeAdaptiveAutopilotScale,
  findZonePath,
  resolveAutopilotPlan,
  smoothSteerDirection,
} from '../src/game/systems/autopilot';
import { busLength, busRadius } from '../src/game/systems/busScale';
import { CollisionWorld } from '../src/game/systems/collision';
import { computeZoneLandmarkGoal } from '../src/game/systems/landmarkGoal';
import {
  MARIS_NAV_GRAPHS,
  ZONE_NAV_GRAPHS,
  findZoneGraphPath,
  getZoneNavGraph,
  sampleNavGraphPoints,
  samplePurePursuit,
  smoothVerifiedPath,
} from '../src/game/systems/navGraph';
import { followPassage, type RouteTrack } from '../src/game/systems/passage';
import { INTERIOR_CAPTURE_SCALE, arrival } from '../src/game/systems/zones';

// Three.js GLTFLoader touches global self / createImageBitmap when parsing textures in Node.
const g = globalThis as unknown as { self?: unknown; createImageBitmap?: unknown };
g.self ??= globalThis;
g.createImageBitmap ??= async () => ({ width: 1, height: 1, close() {} });

const lindaConfig = lindaConfigJson as unknown as ClassmateConfig;
const vixenConfig = vixenConfigJson as unknown as ClassmateConfig;

async function loadCollisionZone(glbPath: string) {
  const buf = readFileSync(glbPath);
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(buf).buffer, '');
  const world = new CollisionWorld();
  world.build([scene]);
  const box = new THREE.Box3().setFromObject(scene);
  return {
    scene,
    world,
    bounds: {
      min: box.min.toArray() as [number, number, number],
      max: box.max.toArray() as [number, number, number],
    },
  };
}

describe('Real-GLB Invisible Navigation Node Networks', () => {
  it('keeps every non-membrane node and edge unobstructed across all 20 Linda interior GLBs and Vixen mouth', async () => {
    const targets: Array<{ label: string; zoneId: string; glb: string }> = lindaConfig.zones
      .filter((z) => z.model && z.id !== 'exterior' && z.id !== 'bloodstream')
      .map((z) => ({ label: `linda:${z.id}`, zoneId: z.id, glb: `public/${z.model}` }));
    const vixenMouth = vixenConfig.zones.find((z) => z.id === 'mouth');
    if (vixenMouth?.model) {
      targets.push({ label: 'vixen:mouth', zoneId: 'mouth', glb: `public/${vixenMouth.model}` });
    }

    for (const target of targets) {
      const graph = ZONE_NAV_GRAPHS[target.zoneId];
      expect(graph, `Missing graph for ${target.label}`).toBeDefined();
      const { world } = await loadCollisionZone(target.glb);
      const zCfg = lindaConfig.zones.find((item) => item.id === target.zoneId);
      const unit = zCfg?.unitScale ?? 0.016;
      const nodeMap = new Map(graph!.nodes.map((n) => [n.id, n]));

      for (const n of graph!.nodes) {
        const vec = new THREE.Vector3(...n.pos);
        const testR =
          target.zoneId === 'renal_vessels' ||
          target.zoneId === 'nephron' ||
          target.zoneId === 'urinary' ||
          target.zoneId === 'mammary'
            ? busRadius(n.maxScale ?? 0.12, target.zoneId) / unit
            : Math.min(0.035, n.maxScale && n.maxScale <= 0.02 ? 0.01 : 0.03);
        const clr = world.clearance(vec, 2);
        expect.soft(clr, `${target.label} node ${n.id} clearance ${clr.toFixed(3)}`).toBeGreaterThanOrEqual(testR);
      }

      for (const e of graph!.edges) {
        if (e.membrane) continue;
        const a = nodeMap.get(e.a)!;
        const b = nodeMap.get(e.b)!;
        const fallbackScale = target.zoneId === 'mammary' ? 0.12 : 1;
        const capScale = Math.min(a.maxScale ?? fallbackScale, b.maxScale ?? fallbackScale);
        const edgeR =
          target.zoneId === 'renal_vessels' ||
          target.zoneId === 'nephron' ||
          target.zoneId === 'urinary' ||
          target.zoneId === 'mammary'
            ? busRadius(capScale, target.zoneId) / unit
            : capScale <= 0.14
              ? 0.024
              : 0.035;
        const ok = world.passageClear(new THREE.Vector3(...a.pos), new THREE.Vector3(...b.pos), edgeR);
        expect.soft(ok, `${target.label} edge ${e.a}->${e.b} (r=${edgeR.toFixed(3)})`).toBe(true);
      }
      world.dispose();
    }
  }, 45000);

  it('connects portals and smoothed corners cleanly without clipping walls in every multi-branch zone', async () => {
    const multiBranchZones = [
      'mouth',
      'pharynx',
      'nasal_cavity',
      'esophagus',
      'stomach',
      'small_intestine',
      'large_intestine',
      'hepatobiliary',
      'trachea',
      'lungs',
      'brain',
      'renal_vessels',
      'nephron',
      'urinary',
      'mammary',
      'ear_canal_left',
      'middle_ear_left',
      'reproductive_tract',
    ];
    for (const zoneId of multiBranchZones) {
      const z = lindaConfig.zones.find((item) => item.id === zoneId)!;
      const { world } = await loadCollisionZone(`public/${z.model}`);
      const spawn = new THREE.Vector3(...z.spawn.position);
      const isMicroUnit =
        zoneId === 'renal_vessels' ||
        zoneId === 'nephron' ||
        zoneId === 'urinary' ||
        zoneId === 'mammary';
      const baseR = isMicroUnit
        ? busRadius(
            zoneId === 'nephron' ? 0.08 : zoneId === 'urinary' ? 0.22 : 0.12,
            zoneId,
          ) / (z.unitScale ?? 0.016)
        : 0.025;

      for (const portal of z.entrances ?? []) {
        const portalPos = new THREE.Vector3(...portal.position);
        const rProbe =
          isMicroUnit && portal.maxBusScale !== undefined
            ? busRadius(Math.min(portal.maxBusScale, 0.008), zoneId) / (z.unitScale ?? 0.016)
            : baseR;
        const path = findZoneGraphPath(zoneId, spawn, portalPos, {
          collision: world,
          radius: rProbe,
          portalId: portal.id,
          allowMembrane: true,
        });
        expect(path.length, `${zoneId}->${portal.id}`).toBeGreaterThan(0);

        const smoothed = smoothVerifiedPath(path, spawn, world, baseR);
        expect(smoothed.length, `${zoneId}->${portal.id} smoothed`).toBeGreaterThan(0);

        let prev = spawn;
        for (let i = 0; i < smoothed.length; i++) {
          const cur = smoothed[i]!;
          if (!cur.membrane) {
            const segR = isMicroUnit
              ? busRadius(cur.maxScale ?? 0.12, zoneId) / (z.unitScale ?? 0.016)
              : cur.maxScale && cur.maxScale <= 0.02
                ? 0.012
                : 0.024;
            expect.soft(world.passageClear(prev, cur.pos, segR), `${zoneId}->${portal.id} seg ${i}`).toBe(true);
          }
          prev = cur.pos;
        }
      }
      world.dispose();
    }
  }, 45000);

  it('flies simulated multi-branch autopilot routes smoothly with zero recoveries and automatic size adaptation', async () => {
    const routes: Array<{
      zone: string;
      fromZone?: string;
      toPortalId: string;
      initScale: number;
      expectMinEndScale?: number;
      expectMaxEndScale?: number;
    }> = [
      { zone: 'pharynx', fromZone: 'mouth', toPortalId: 'pharynx_to_esophagus', initScale: 0.22 },
      { zone: 'pharynx', fromZone: 'mouth', toPortalId: 'pharynx_to_trachea', initScale: 0.22 },
      { zone: 'pharynx', fromZone: 'mouth', toPortalId: 'pharynx_to_nasal', initScale: 0.22 },
      { zone: 'pharynx', fromZone: 'mouth', toPortalId: 'pharynx_to_auditory_tube_left', initScale: 0.22, expectMaxEndScale: 0.145 },
      { zone: 'esophagus', fromZone: 'pharynx', toPortalId: 'esophagus_to_stomach', initScale: 0.22 },
      { zone: 'stomach', fromZone: 'esophagus', toPortalId: 'stomach_to_small_intestine', initScale: 0.22 },
      { zone: 'small_intestine', fromZone: 'stomach', toPortalId: 'small_intestine_to_hepatobiliary', initScale: 0.22, expectMaxEndScale: 0.135 },
      { zone: 'small_intestine', fromZone: 'stomach', toPortalId: 'small_intestine_to_large_intestine', initScale: 0.16 },
      { zone: 'trachea', fromZone: 'pharynx', toPortalId: 'trachea_to_left_lung', initScale: 0.18 },
      { zone: 'nasal_cavity', fromZone: 'exterior', toPortalId: 'nasal_to_brain', initScale: 0.24 },
      { zone: 'renal_vessels', fromZone: 'bloodstream', toPortalId: 'phase_filtration', initScale: 0.14, expectMaxEndScale: 0.01 },
      { zone: 'nephron', toPortalId: 'nephron_to_urinary', initScale: 0.08 },
      { zone: 'urinary', fromZone: 'nephron', toPortalId: 'urinary_to_exterior', initScale: 0.22 },
      { zone: 'mammary', toPortalId: 'mammary_to_exterior', initScale: 0.12 },
      { zone: 'ear_canal_left', fromZone: 'exterior', toPortalId: 'phase_eardrum_left', initScale: 0.35, expectMaxEndScale: 0.01 },
      { zone: 'middle_ear_left', fromZone: 'ear_canal_left', toPortalId: 'auditory_tube_to_pharynx_left', initScale: 0.008, expectMinEndScale: 0.08 },
    ];

    const spawnOf = (id: string) => lindaConfig.zones.find((z) => z.id === id)!.spawn;
    const dt = 1 / 30;

    for (const r of routes) {
      const z = lindaConfig.zones.find((item) => item.id === r.zone)!;
      const portal = z.entrances!.find((e) => e.id === r.toPortalId)!;
      const { world, bounds } = await loadCollisionZone(`public/${z.model}`);
      const unit = z.unitScale ?? 0.016;

      const startSpec = r.fromZone ? arrival(lindaConfig, 'cafeteria', r.fromZone, r.zone, spawnOf) : z.spawn;
      const pos = new THREE.Vector3(...startSpec.position);
      const goal = new THREE.Vector3(...portal.position);
      let scale = r.initScale;

      const initRadius = Math.min(busRadius(scale, r.zone) / unit, 0.035);
      const meta = smoothVerifiedPath(
        findZoneGraphPath(r.zone, pos, goal, { collision: world, radius: initRadius, portalId: portal.id }),
        pos,
        world,
        initRadius,
      );
      const track: RouteTrack = {
        idx: 0,
        waypoints: meta.map((m) => m.pos),
        finalPos: goal,
        meta,
      };

      const captureR = portal.radius * INTERIOR_CAPTURE_SCALE;
      let prevDir: THREE.Vector3 | null = startSpec.lookAt
        ? new THREE.Vector3(...startSpec.lookAt).sub(pos).normalize()
        : new THREE.Vector3(0, 0, -1);
      let maxStepAngle = 0;
      const normal = new THREE.Vector3();
      const delta = new THREE.Vector3();
      let arrived = false;

      for (let step = 0; step < 30 * 90; step++) {
        if (pos.distanceTo(goal) <= captureR && (portal.maxBusScale === undefined || scale <= portal.maxBusScale)) {
          arrived = true;
          break;
        }
        const adapted = computeAdaptiveAutopilotScale({
          zoneId: r.zone,
          currentScale: scale,
          unit,
          pos,
          waypoints: track.waypoints,
          wpIdx: track.idx,
          meta: track.meta,
          collision: world,
          nextHopMaxBusScale: portal.maxBusScale,
          distToPortal: pos.distanceTo(goal),
          dt,
        });
        if (adapted !== null) scale = adapted;

        const len = busLength(scale, r.zone) / unit;
        const radius = busRadius(scale, r.zone) / unit;
        const stepRes = followPassage(track, world, pos, radius, bounds, dt, false);
        expect.soft(stepRes.failed, `${r.zone}:${r.toPortalId} failed`).not.toBe(true);

        const lookahead = THREE.MathUtils.clamp(2.8 * len, 0.22, 0.78);
        const pursuit = samplePurePursuit(track.waypoints, track.idx, pos, lookahead, track.meta);
        track.idx = pursuit.nextIdx;

        const rawDir = pursuit.target.clone().sub(pos);
        if (rawDir.lengthSq() < 1e-8) rawDir.copy(prevDir);
        const nextDir = smoothSteerDirection(prevDir, rawDir.normalize(), dt, 2.8, 7.0);
        const dAng = prevDir.angleTo(nextDir);
        if (dAng > maxStepAngle) maxStepAngle = dAng;
        prevDir = nextDir;

        const speed = Math.max(4.5 * len, 0.7);
        const bend = THREE.MathUtils.clamp(0.5 + 0.5 * pursuit.bendCos, 0.5, 1);
        delta.copy(nextDir).multiplyScalar(speed * bend * dt);
        normal.setScalar(0);
        world.moveHull(pos, delta, nextDir, radius, normal);
      }

      expect(arrived, `${r.zone} -> ${r.toPortalId} did not reach captureR=${captureR}`).toBe(true);
      expect(track.nav?.recoveries ?? 0, `${r.zone} -> ${r.toPortalId} recoveries`).toBe(0);
      // Bounded smooth turn rate guarantees zero flip-flop camera jerk (< 0.11 rad per 33 ms frame).
      expect(maxStepAngle, `${r.zone} -> ${r.toPortalId} maxStepAngle`).toBeLessThan(0.11);
      if (r.expectMaxEndScale !== undefined) {
        expect(scale, `${r.zone} -> ${r.toPortalId} shrink scale`).toBeLessThanOrEqual(r.expectMaxEndScale);
      }
      if (r.expectMinEndScale !== undefined) {
        expect(scale, `${r.zone} -> ${r.toPortalId} grow scale`).toBeGreaterThanOrEqual(r.expectMinEndScale);
      }
      world.dispose();
    }
  }, 60000);
});

it('flies every Maris rail and reaches each clinical and routine portal',async()=>{
 const cfg=JSON.parse(readFileSync('public/content/maris/classmate.json','utf8')) as ClassmateConfig;
 for(const z of cfg.zones){
   if(z.id==='exterior'||z.id==='bloodstream')continue;
   const graph=MARIS_NAV_GRAPHS[z.id]??ZONE_NAV_GRAPHS[z.id]!;
   expect(graph,z.id).toBeDefined();
   const {world}=await loadCollisionZone('public/'+z.model);
   const at=(id:string)=>new THREE.Vector3(...graph.nodes.find(n=>n.id===id)!.pos);
   const radius=busRadius(.06,z.id)/z.unitScale!;
   for(const e of graph.edges){
     if(e.membrane)continue;
     expect.soft(world.passageClear(at(e.a),at(e.b),radius),z.id+' '+e.a+' '+e.b).toBe(true);
   }
   for(const gate of z.entrances??[]){
     const pos=new THREE.Vector3(...gate.position);
     const from=new THREE.Vector3(...(gate.id==='heart_to_aorta'? [1.32,1.4,0] as const:z.spawn.position));
     const route=findZoneGraphPath(z.id,from,pos,{classmateId:'maris',radius,collision:world,portalId:gate.id,allowMembrane:true});
     expect.soft(route.at(-1)?.pos.distanceTo(pos),gate.id).toBeLessThan(.15);
     // Replay a miniaturised hull along the planner's smoothed route. Heart
     // valves use the cardiac gate controller, not a rigid static collision wall.
     const current=from.clone(),normal=new THREE.Vector3();
     const r=busRadius(Math.min(.06,gate.maxBusScale??.06),z.id)/z.unitScale!;
     const points=smoothVerifiedPath(route,from,world,r);
     for(const step of points){
       if(step.membrane){current.copy(step.pos);continue}
       const d=step.pos.clone().sub(current);
       if(d.lengthSq()<1e-10)continue;
       const heading=d.clone().normalize(),count=Math.ceil(d.length()/.075);
       d.divideScalar(count);
       for(let k=0;k<count;k++)world.moveHull(current,d.clone(),heading,r,normal);
     }
     expect.soft(current.distanceTo(pos),gate.id+' simulated arrival').toBeLessThan(gate.radius*INTERIOR_CAPTURE_SCALE);

   }
   world.dispose();
 }
},45000);

it('keeps every Maris interior enclosed with zero carina/bronchus gaps and plans in-lumen scan viewpoints', async () => {
  const cfg = JSON.parse(readFileSync('public/content/maris/classmate.json', 'utf8')) as ClassmateConfig;
  const ana = JSON.parse(readFileSync('public/content/maris/anatomy.json', 'utf8')) as AnatomyDatabase;
  const probeDirs: THREE.Vector3[] = [];
  for (let ix = -1; ix <= 1; ix++)
    for (let iy = -1; iy <= 1; iy++)
      for (let iz = -1; iz <= 1; iz++)
        if (ix || iy || iz) probeDirs.push(new THREE.Vector3(ix, iy, iz).normalize());
  const ray = new THREE.Raycaster();

  const customZones = cfg.zones.filter(
    (z) => !['exterior', 'bloodstream', 'urinary', 'renal_vessels', 'nephron', 'heart'].includes(z.id),
  );
  for (const z of customZones) {
    const graph = getZoneNavGraph(z.id, 'maris')!;
    const { scene, world } = await loadCollisionZone(`public/${z.model}`);
    scene.updateMatrixWorld(true);
    const pts = sampleNavGraphPoints(graph, { zoneId: z.id, maxStep: 0.9 });
    let voidRays = 0;
    let totalRays = 0;
    for (const p of pts) {
      for (const d of probeDirs) {
        totalRays++;
        ray.set(p, d);
        ray.far = 50;
        if (ray.intersectObject(scene, true).length === 0) voidRays++;
      }
    }
    const voidPct = voidRays / Math.max(1, totalRays);
    expect(voidPct, `${z.id} voidPct=${(voidPct * 100).toFixed(1)}%`).toBeLessThanOrEqual(0.02);

    const len = busLength(0.16, z.id) / z.unitScale!;
    const rad = busRadius(0.16, z.id) / z.unitScale!;
    const railPts = sampleNavGraphPoints(graph, { zoneId: z.id, maxStep: 0.45 });
    const parts = Object.entries(ana).filter(([, e]) => e.zone === z.id && e.name);
    for (const [id] of parts) {
      if (id === 'uvula') continue; // Runtime dynamic mesh in Mouth
      const goal = computeZoneLandmarkGoal({
        colliders: scene,
        collision: world,
        anatomyId: id,
        scan: { anatomy: ana, length: len },
        navGraph: graph,
        zoneId: z.id,
        zoneSpawnPos: z.spawn.position,
        zoneSpawnLookAt: z.spawn.lookAt,
        busPos: new THREE.Vector3(...z.spawn.position),
        standoff: Math.max(2.2 * len, 0.16),
        busRadius: rad,
      });
      expect(goal.verified, `${z.id}:${id} verified`).toBe(true);
      let nearestRail = railPts[0]!;
      let minRailDist = Infinity;
      for (const rp of railPts) {
        const d = goal.pos.distanceTo(rp);
        if (d < minRailDist) {
          minRailDist = d;
          nearestRail = rp;
        }
      }
      expect(minRailDist, `${z.id}:${id} too far from lumen rail`).toBeLessThanOrEqual(0.5);
      if (minRailDist > 0.02) {
        expect(world.passageClear(nearestRail, goal.pos, rad), `${z.id}:${id} crossed lumen wall`).toBe(true);
      }
    }
    world.dispose();
  }
}, 90000);

it('routes cleanly across reachable scenarios for Linda, Vixen, and Maris (baseline for AUTOPILOT_ISSUES.md)', () => {
  const scenariosFor = (c: ClassmateConfig) => c.scenarios.map((s) => s.id);
  const marisCfg = JSON.parse(readFileSync('public/content/maris/classmate.json', 'utf8')) as ClassmateConfig;
  const built = new Set(lindaConfig.zones.map((z) => z.id).concat(marisCfg.zones.map((z) => z.id)).concat(['exterior']));
  const dummyAnatomy = {} as AnatomyDatabase;

  for (const cfg of [lindaConfig, vixenConfig, marisCfg]) {
    for (const sc of scenariosFor(cfg)) {
      for (const z of cfg.zones) {
        const plan = resolveAutopilotPlan(z.id, {
          config: cfg,
          anatomy: dummyAnatomy,
          scenarioId: sc,
          currentZone: 'exterior',
          builtZones: built,
        });
        expect(plan.kind, `${cfg.id}/${sc} exterior -> ${z.id}`).not.toBe('fail');

        const marisClinicalRestricted = cfg.id === 'maris' && sc !== 'clinic' && ['mammary', 'reproductive_tract'].includes(z.id);
        const nonClinicDebugRestricted = cfg.id !== 'maris' && sc !== 'clinic' && z.teleport === 'debug';
        const pathFromExt = findZonePath(cfg, sc, 'exterior', z.id, built);
        if (marisClinicalRestricted || nonClinicDebugRestricted) {
          // Clinical/debug zones are either unreachable outside clinic or use resolveAutopilotPlan bridge.
          expect(pathFromExt === null || plan.kind === 'route').toBe(true);
        } else {
          expect(pathFromExt, `${cfg.id}/${sc} exterior -> ${z.id}`).not.toBeNull();
          expect(findZonePath(cfg, sc, z.id, 'exterior', built), `${cfg.id}/${sc} ${z.id} -> exterior`).not.toBeNull();
        }
      }
    }
  }
});
