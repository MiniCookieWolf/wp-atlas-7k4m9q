// C1.5 Linda exterior: Tripo mesh, cleaned/rigged/posed in Blender (assets-src/models/linda/linda.blend).
// One GLB holds the A-pose bind mesh + pose clips (pose_cafeteria / pose_couch / pose_sleeping) and a jaw-only `chew`
// clip. Layered procedural breathing, 6-bone tail wave, micro-motion, natural blinking, and an exterior physics uvula.
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { assetUrl } from '../../data/loader';
import type { BodySystem } from '../../data/types';
import { useSession } from '../../state';
import { ANIMATED_BONES, applyBoneOffsets, computeLindaProceduralOffsets } from '../systems/lindaAnimation';
import { applyExteriorXray } from '../systems/xray';
import { UvulaProp } from './UvulaProp';
import { LindaSandwich, sandwichGrip } from './LindaSandwich';
import { currentMeal } from './EatingCycle';

export const LINDA_GLB = assetUrl('models/linda/exterior.glb');
// Clinical exam table: fully fur-covered Tripo model on the same skeleton (tools/build-linda-clinic.mjs).
export const LINDA_CLINIC_GLB = assetUrl('models/linda/clinic.glb');

const POSE_CLIP: Record<string, string> = {
  cafeteria: 'pose_cafeteria',
  couch: 'pose_couch',
  sleeping: 'pose_sleeping',
  clinic: 'pose_clinic',
};

// The Blender exporter keys every bone in every action, so split by bone: poses never drive the jaw, chew only does.
const isJawTrack = (t: THREE.KeyframeTrack) => t.name.startsWith('jaw.');

function subClip(src: THREE.AnimationClip, keep: (t: THREE.KeyframeTrack) => boolean): THREE.AnimationClip {
  const clip = new THREE.AnimationClip(src.name, Math.max(src.duration, 1), src.tracks.filter(keep));
  return clip;
}

export function Linda({
  scenarioId,
  breathsPerMinute = 14,
  busRoot,
  onPosed,
}: {
  scenarioId: string;
  breathsPerMinute?: number;
  busRoot?: RefObject<THREE.Group | null>;
  /** Called once the pose is applied (collision rebuild, region anchors from the posed skeleton). */
  onPosed?: (root: THREE.Object3D) => void;
}) {
  const gltf = useGLTF(scenarioId === 'clinic' ? LINDA_CLINIC_GLB : LINDA_GLB, false, true);
  const root = useMemo(() => cloneSkinned(gltf.scene), [gltf.scene]);
  const mixer = useMemo(() => new THREE.AnimationMixer(root), [root]);
  const activeSystem = useSession((s) => s.activeSystem) as BodySystem | null;
  const headBoneRef = useRef<THREE.Object3D | null>(null);
  const eyelidsRef = useRef<THREE.Object3D | null>(null);
  const prop=useRef<THREE.Group>(null);
  const grip=useRef<ReturnType<typeof sandwichGrip>>(undefined);
  const jaw=useRef<THREE.AnimationAction|null>(null);
  const animBonesRef = useRef<Map<string, { bone: THREE.Object3D; baseQuat: THREE.Quaternion }>>(new Map());

  useEffect(() => {
    applyExteriorXray(root, activeSystem);
    return () => applyExteriorXray(root, null);
  }, [root, activeSystem]);

  const body = useMemo(() => {
    let found: THREE.SkinnedMesh | null = null;
    root.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        // Mouth interior (static at closed jaw) and blink eyelids must never bake invisible collision walls
        if (m.name === '_linda_mouth_interior' || m.name === '_linda_eyelids') {
          m.userData.noCollide = true;
        }
      }
      if (m.isSkinnedMesh && m.name.startsWith('_linda_body')) found = m;
    });
    return found as THREE.SkinnedMesh | null;
  }, [root]);
  const breatheIndex = body?.morphTargetDictionary?.breathe ?? -1;

  useLayoutEffect(() => {
    mixer.stopAllAction();
    const poseSrc = THREE.AnimationClip.findByName(gltf.animations, POSE_CLIP[scenarioId] ?? 'pose_couch');
    if (poseSrc) mixer.clipAction(subClip(poseSrc, (t) => !isJawTrack(t))).play();
    const chewSrc = THREE.AnimationClip.findByName(gltf.animations, 'chew');
    if (chewSrc && scenarioId === 'cafeteria') {
      jaw.current=mixer.clipAction(subClip(chewSrc, isJawTrack)).play();
      jaw.current.paused=true;
    }

    const eyelids = root.getObjectByName('_linda_eyelids') ?? null;
    eyelidsRef.current = eyelids;
    if (eyelids) eyelids.visible = scenarioId === 'sleeping';

    headBoneRef.current = root.getObjectByName('head') ?? null;

    mixer.update(0);
    root.updateMatrixWorld(true);
    if (scenarioId==='cafeteria') grip.current=sandwichGrip(root);

    // Capture posed base quaternions before procedural offsets run
    const boneMap = new Map<string, { bone: THREE.Object3D; baseQuat: THREE.Quaternion }>();
    for (const name of ANIMATED_BONES) {
      const bone = root.getObjectByName(name);
      if (bone) boneMap.set(name, { bone, baseQuat: bone.quaternion.clone() });
    }
    animBonesRef.current = boneMap;

    root.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (m.isSkinnedMesh) {
        m.skeleton.update();
        m.computeBoundingSphere(); // posed bounds (the sleeping pose is far from the bind pose)
        m.computeBoundingBox();
      }
    });
    onPosed?.(root);
    return () => {
      grip.current?.reset();
      grip.current=undefined;
      jaw.current=null;
      mixer.stopAllAction();
    };
  }, [gltf.animations, mixer, root, scenarioId, onPosed]);

  useFrame(({ clock,scene }, dt) => {
    const meal=scenarioId==='cafeteria'?currentMeal(scene):undefined;
    if (meal && jaw.current) jaw.current.time=Math.acos(1-2*meal.jaw)/(2*Math.PI);
    mixer.update(dt);

    const time=meal?.seconds??clock.elapsedTime;
    const frame = computeLindaProceduralOffsets(scenarioId, time, breathsPerMinute);
    if(meal){
      const head=frame.bones.head!;
      head.rx=.016*Math.sin(time*.8)+.119*meal.look+.052*meal.lift+.028*meal.jaw-.036*meal.swallow;
      head.ry+=.092*meal.look;
      head.rz+=.017*meal.lateral;
      frame.bones.neck!.rx+=.052*meal.lift-.061*meal.protect;
    }
    applyBoneOffsets(animBonesRef.current, frame.bones);
    if(meal&&prop.current)grip.current?.update(prop.current,meal);
    if (eyelidsRef.current) eyelidsRef.current.visible = frame.blinkClosed;

    if (body?.morphTargetInfluences && breatheIndex >= 0) {
      body.morphTargetInfluences[breatheIndex] = frame.breatheWeight;
    }
    root.updateMatrixWorld(true);
  });

  return (
    <>
      <primitive object={root} />
      {scenarioId==='cafeteria'&&<LindaSandwich prop={prop}/>}
      <UvulaProp
        length={0.015}
        tipRadius={0.0038}
        breathsPerMinute={breathsPerMinute}
        busRoot={busRoot}
        unitScale={1}
        syncBone={headBoneRef}
        boneLocalOffset={[0, 0.082, -0.112]}
      />
    </>
  );
}
