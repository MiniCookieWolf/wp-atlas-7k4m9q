import {marisRoutineStore,sampleMarisRoutine} from '../systems/marisRoutine';
import {RenalFlow} from './RenalFlow';
import {attachCardiac} from '../systems/cardiacMotion';
import {animateMealSurfaces} from '../systems/lindaMealSurfaces';
import {currentMeal, FoodPassage} from './EatingCycle';
// C3.1 Interior zone scene: the zone's GLB from the ZoneLibrary, or a placeholder tunnel while its model isn't built.
// Lit by a soft fill plus the Omnibus headlight (interiors have no sun).
import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type RefObject } from 'react';
import type { CollisionWorld } from '../systems/collision';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { AnatomyDatabase, BodySystem, TissueTone, ZoneConfig } from '../../data/types';
import { useSession } from '../../state';
import type { FlightBounds } from '../systems/flight';
import { attachPeristalsis, getPeristalsisParams, type PeristalsisHandle } from '../systems/peristalsis';
import {
  applyClassmateTissueTone,
  resolveTissueTone,
  restoreClassmateTissueTone,
  shiftFogHex,
  shouldTintZoneForClassmate,
  type ResolvedTissueTone,
} from '../systems/tissuePalette';
import { applyZoneXray } from '../systems/xray';
import type { ZoneLibrary } from '../systems/zoneLibrary';
import { UvulaProp } from './UvulaProp';

/** GLTF loader for zone models (meshopt-compressed by `npm run assets`). */
export function loadZoneGltf(url: string): Promise<THREE.Group> {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  return loader.loadAsync(url).then((g) => g.scene);
}

/** Art-bible §2 system tints for placeholder walls and interior fog/background. */
const SYSTEM_TINT: Partial<Record<BodySystem, string>> = {
  digestive: '#e98f7e',
  respiratory: '#e7a0a6',
  circulatory: '#9c2a3a',
  nervous: '#b9a3d9',
  skeletal: '#d9d0bd',
  muscular: '#b84c4c',
  integumentary: '#d4845a',
  urinary: '#d89b6e',
  reproductive: '#c48ea8',
};
export const zoneTint = (system?: BodySystem) => (system && SYSTEM_TINT[system]) ?? '#d98c86';

/** Art-bible §2.1 "Zone Fog Tint" column: the deep colour interiors fade into (fog + background). */
const SYSTEM_FOG: Partial<Record<BodySystem, string>> = {
  digestive: '#3d1d1a',
  respiratory: '#3a1c24',
  circulatory: '#29121b',
  nervous: '#1b1733',
  skeletal: '#24211c',
  muscular: '#2e1616',
  endocrine: '#302010',
  lymphatic: '#16291c',
  integumentary: '#2a1c17',
  urinary: '#2d2016',
  reproductive: '#2d1924',
};
export const zoneFog = (system?: BodySystem, tone?: ResolvedTissueTone) => {
  const base = (system && SYSTEM_FOG[system]) ?? '#2a0f14';
  return tone ? shiftFogHex(base, tone) : base;
};

/**
 * Stand-in level for a zone without a model: a tube from each entrance to the spawn, so every connection (and so the
 * loader and transitions) can be flown before the real zone is built. Rings mark the exits. Non-scannable (`_`).
 */
export function buildPlaceholderZone(zone: ZoneConfig): THREE.Group {
  const group = new THREE.Group();
  group.name = `_placeholder_${zone.id}`;
  const spawn = new THREE.Vector3(...zone.spawn.position);
  const wall = new THREE.MeshStandardMaterial({ color: zoneTint(zone.system), roughness: 0.35, side: THREE.BackSide });
  const ring = new THREE.MeshStandardMaterial({ color: '#fff2c4', emissive: '#ffd27a', emissiveIntensity: 0.8 });
  const capMat = new THREE.MeshStandardMaterial({ color: zoneTint(zone.system), roughness: 0.45, side: THREE.DoubleSide });
  const entrances = zone.entrances ?? [];
  if (entrances.length === 0) {
    // Teleport-only zones (e.g. reproductive_tract) still build a flyable placeholder corridor along spawn → lookAt.
    const target = new THREE.Vector3(...(zone.spawn.lookAt ?? [spawn.x, spawn.y, spawn.z - 2]));
    const dir = target.clone().sub(spawn);
    if (dir.lengthSq() < 1e-6) dir.set(0, 0, -2);
    const len = Math.max(dir.length(), 2.5);
    const fwd = dir.normalize();
    const r = 0.55;
    const start = spawn.clone().addScaledVector(fwd, -r * 1.4);
    const end = spawn.clone().addScaledVector(fwd, len + r * 1.2);
    const curve = new THREE.CatmullRomCurve3([start, spawn.clone(), spawn.clone().addScaledVector(fwd, len * 0.5), end]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, r, 20, false), wall);
    tube.name = `_tunnel_${zone.id}`;
    group.add(tube);
    for (const [tag, pt, face] of [
      ['start', start, fwd],
      ['end', end, fwd.clone().negate()],
    ] as const) {
      const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 1.05, 20), capMat);
      cap.name = `_cap_${zone.id}_${tag}`;
      cap.position.copy(pt);
      cap.lookAt(pt.clone().add(face));
      group.add(cap);
    }
    return group;
  }
  for (const e of entrances) {
    const at = new THREE.Vector3(...e.position);
    const out = at.clone().sub(spawn);
    if (out.lengthSq() < 1e-6) out.set(0, 0, 1);
    out.normalize();
    const r = Math.max(e.radius * 1.4, 0.35);
    // Overshoot both ends so tubes overlap at the spawn and the tunnel continues past the exit.
    const farEnd = at.clone().addScaledVector(out, r * 3);
    const curve = new THREE.CatmullRomCurve3([
      farEnd,
      at,
      spawn.clone().lerp(at, 0.5),
      spawn.clone().addScaledVector(out, -r * 0.8),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, r, 20, false), wall);
    tube.name = `_tunnel_${e.id}`;
    group.add(tube);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 1.05, 20), capMat);
    cap.name = `_cap_${e.id}`;
    cap.position.copy(farEnd);
    cap.lookAt(farEnd.clone().add(out));
    group.add(cap);
    const marker = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, r * 0.05, 8, 32), ring);
    marker.name = `_nocollide_exit_${e.id}`;
    marker.position.copy(at);
    marker.lookAt(at.clone().add(out));
    group.add(marker);
  }
  return group;
}

/** Exact world-space mesh bounding box of an interior zone scene (empty if nothing built). */
export function zoneMeshBox(scene: THREE.Object3D): THREE.Box3 {
  return new THREE.Box3().setFromObject(scene);
}

/** World-space bounds of a zone scene, with a tight margin (flight safety net). */
export function zoneBounds(scene: THREE.Object3D, margin = 0.15): FlightBounds {
  const box = zoneMeshBox(scene);
  if (box.isEmpty()) return { min: [-50, -50, -50], max: [50, 50, 50] };
  box.expandByScalar(margin);
  return { min: box.min.toArray() as FlightBounds['min'], max: box.max.toArray() as FlightBounds['max'] };
}

const EMPTY_ANATOMY: AnatomyDatabase = {};

export function ZoneScene({
  collision,
  zone,
  scenarioId = 'couch',heartRateBpm=68,
  library,
  busRoot,
  onReady,
  anatomy = EMPTY_ANATOMY,
  breathsPerMinute = 14,
  tissueTone,
}: {
  zone: ZoneConfig;
  collision: CollisionWorld;
  scenarioId?: string;heartRateBpm?:number;
  library: ZoneLibrary;
  busRoot: RefObject<THREE.Group | null>;
  /** Called once the zone's geometry is in the scene (collision rebuild, flight bounds). */
  onReady: (scene: THREE.Object3D) => void;
  anatomy?: AnatomyDatabase;
  breathsPerMinute?: number;
  tissueTone?: TissueTone;
}) {
  useSyncExternalStore(library.subscribe, library.getVersion);
  const activeSystem = useSession((s) => s.activeSystem) as BodySystem | null;
  const headlampOn = useSession((s) => s.headlampOn);
  const status = library.status(zone.id);
  const loaded = library.scene(zone.id);
  const placeholder = useMemo(() => (status === 'missing' ? buildPlaceholderZone(zone) : null), [status, zone]);
  const scene = loaded ?? placeholder;
  const classmateId = useSession((s) => s.classmateId) ?? 'linda';
  const whale=classmateId==='maris';
  const diveRate=marisRoutineStore(s=>whale&&scenarioId==='whole_day'?sampleMarisRoutine(s.hour).heartRateBpm:heartRateBpm);
  const urinary=zone.id==='urinary'&&(whale||zone.model?.endsWith('/urinary_route.glb'));
  const wolf = classmateId === 'vixen';
  const resolvedTone = useMemo(() => resolveTissueTone(classmateId, tissueTone), [classmateId, tissueTone]);
  const eating=scenarioId==='cafeteria'||scenarioId==='bar';
  const mealRef=useRef<ReturnType<typeof animateMealSurfaces>|null>(null);
  useLayoutEffect(()=>{
   if(whale||!scene||!['mouth','pharynx','trachea','esophagus'].includes(zone.id))return;
   const handle=animateMealSurfaces(scene,zone.id,()=>collision.refit());
   mealRef.current=handle;
   return ()=>{handle.dispose();mealRef.current=null};
  },[scene,zone.id,collision,whale]);
  const periRef = useRef<PeristalsisHandle | null>(null);

  useEffect(() => {
    if (scene) onReady(scene);
  }, [scene, onReady]);
  useLayoutEffect(() => {
    if (!scene) return;
    if(mealRef.current)return;
    const handle = zone.id==="heart"?attachCardiac(scene,diveRate,()=>collision.refit()):attachPeristalsis(scene, getPeristalsisParams(zone.id, scenarioId), () => collision.refit());
    periRef.current = handle;
    return () => {
      handle.dispose();
      periRef.current = null;
    };
  }, [scene, zone.id, scenarioId, collision,diveRate]);
  useLayoutEffect(() => {
    if (!scene || !shouldTintZoneForClassmate(zone.model, classmateId)) return;
    applyClassmateTissueTone(scene, resolvedTone);
    return () => restoreClassmateTissueTone(scene);
  }, [scene, zone.model, classmateId, resolvedTone]);
  useEffect(() => {
    if (!scene) return;
    applyZoneXray(scene, anatomy, activeSystem);
    return () => applyZoneXray(scene, anatomy, null);
  }, [scene, anatomy, activeSystem]);
  useEffect(
    () => () => {
      placeholder?.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
    },
    [placeholder],
  );

  const headlight = useRef<THREE.SpotLight>(null);
  const beamTarget = useMemo(() => new THREE.Object3D(), []);
  const elapsed = useRef(0);
  useFrame(({scene:world}, dt) => {
    if (useSession.getState().paused || useSession.getState().photoMode) return;
    if(whale && scene){
      const diving=scenarioId==='whole_day'&&sampleMarisRoutine(marisRoutineStore.getState().hour).submerged;
      for(const o of scene.children){
        if(o.name.startsWith('muscular_dive_seal'))o.scale.x=diving?.15:1;
        if(o.name==='alveolar_sphincters'||o.name==='unlobed_lung_parenchyma')o.scale.y=diving?.65:1;
        if(o.name==='echolocation_focus_zone')o.position.z=.38*Math.sin(elapsed.current*5);
        if(o.name==='aortic_bulb')o.position.z=.048*Math.sin(elapsed.current*diveRate*Math.PI/30);
      }
    }
    elapsed.current += Math.min(dt, .05);
    periRef.current?.update(zone.id==='heart'?elapsed.current:currentMeal(world).seconds);
    mealRef.current?.update(currentMeal(world));
    if(scene && (zone.id.startsWith('middle_ear')||zone.id.startsWith('ear_canal'))){
      const osc=Math.sin(elapsed.current*21);
      for(const child of scene.children){
        if(/tympanic_membrane|drum_back|malleus|incus|stapes/.test(child.name))child.position.z=osc*(child.name.includes('stapes')?.002:.006);
        if(child.name.startsWith('auditory_tube'))child.scale.x=1+.025*(eating?currentMeal(world).swallow:0);
      }
    }
  }, -2);
  useFrame(() => {
    const b = busRoot.current;
    const l = headlight.current;
    if (b && l) {
      l.position.copy(b.position);
      beamTarget.position.set(0, 0, -1).applyQuaternion(b.quaternion).add(b.position);
    }
  });


  return (
    <>
      <ambientLight color={resolvedTone.ambientColor} intensity={1.24} />
      <primitive object={beamTarget} />
      <spotLight ref={headlight} target={beamTarget} color="#fff4e5"
        intensity={headlampOn ? (urinary?1.85:3.2) : 0} angle={Math.PI / 3} penumbra={0.72} distance={urinary?19:6} decay={0} />
      {scene && <primitive object={scene} />}
      {zone.id === 'mammary' && <pointLight position={[0, 1, -3.4]} intensity={3} color="#ffdebc" distance={7} />}
      {scene &&
        (zone.id === 'renal_vessels' ||
          zone.id === 'nephron' ||
          (zone.id === 'urinary' && (whale||zone.model?.endsWith('/urinary_route.glb')))) && (
          <RenalFlow id={zone.id} scene={scene} collision={collision} bus={busRoot} />
        )}
      {eating && ['mouth','pharynx','esophagus','stomach','small_intestine'].includes(zone.id)&&<FoodPassage zone={zone.id} liquid={scenarioId==='bar'}/>}
      {zone.id === 'mouth' && (
        <UvulaProp
          position={whale?[0,.97,-2.77]:wolf ? [0, .715, -1.68] : [0, 0.56, -1.62]}
          followVelum={wolf}
          length={whale?.66:wolf ? .53 : .44}
          tipRadius={wolf ? .098 : .11}
          breathsPerMinute={breathsPerMinute}
          busRoot={busRoot}
          unitScale={zone.unitScale ?? 0.016}
          color={resolvedTone.uvulaColor}
        />
      )}
    </>
  );
}
