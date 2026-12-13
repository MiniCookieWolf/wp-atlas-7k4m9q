import { useVixenEyes } from './vixenEyes';
import type { ScenarioConfig } from '../../data/types';
import { currentMeal } from './EatingCycle';
import { useSession } from '../../state';
import { RoomScene } from './RoomModel';
import { VixenRoom } from './VixenRoom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { assetUrl } from '../../data/loader';

import { NightBar } from './NightBar';
import { BeerGlass, createBarPerformance } from './BeerGlass';

export const vixenPoses = {
  alley: 'pose_alley',
  bar: 'pose_bar',
  nap_bench: 'pose_nap',
  clinic: 'pose_clinic',
};

const breathsPerMinute = { alley: 15, bar: 16, nap_bench: 10, clinic: 12 };

function Model({
  pose,
  portrait,
  onPosed,
}: {
  onPosed?: (o: THREE.Object3D) => void;
  pose: keyof typeof vixenPoses;
  portrait: boolean;
}) {
  const beer = useRef<THREE.Group>(null);
  const bar = useRef<ReturnType<typeof createBarPerformance> | null>(null);
  const { scene, animations } = useGLTF(
    assetUrl(pose === 'clinic' ? 'models/vixen/clinic.glb' : 'models/vixen/exterior.glb'),
    false,
    true,
  );
  const root = useMemo(() => clone(scene), [scene]);

  const channels = useMemo(() => {
    const channels: { values: number[]; index: number; name: string }[] = [];
    root.traverse((mesh) => {
      if (!(mesh instanceof THREE.Mesh)) return;
      for (const name of ['blink', 'breathe']) {
        const index = mesh.morphTargetDictionary?.[name];
        if (index !== undefined && mesh.morphTargetInfluences)
          channels.push({ values: mesh.morphTargetInfluences, index, name });
      }
    });
    return channels;
  }, [root]);
  const mixer = useMemo(() => new THREE.AnimationMixer(root), [root]);
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const clip = THREE.AnimationClip.findByName(animations, vixenPoses[pose]);
    if (!clip) return;
    mixer.clipAction(clip).reset().play();
    mixer.update(0);
    const grip = root.getObjectByName('_vixen_paw_L') as THREE.Mesh;
    if (grip?.morphTargetInfluences) grip.morphTargetInfluences[0] = pose === 'bar' ? 1 : 0;
    const pivot = root.parent!;
    pivot.position.set(0, 0, 0);
    pivot.rotation.set(
      !onPosed && pose === 'clinic' ? Math.PI / 2 : 0,
      pose === 'nap_bench' ? -Math.PI / 2 : 0,
      0,
    );
    pivot.updateMatrixWorld(true);
    root.traverse((o) => {
      if (o.name === '_vixen_uvula') o.visible = false;
      if (o instanceof THREE.SkinnedMesh) {
        o.skeleton.update();
        o.computeBoundingBox();
        o.computeBoundingSphere();
      }
    });
    const bounds = new THREE.Box3().setFromObject(root, true);
    const centre = bounds.getCenter(new THREE.Vector3());
    const extent = bounds.getSize(new THREE.Vector3());
    const width = pose === 'bar' || pose === 'alley' ? Math.max(extent.x, extent.z) : extent.x;
    let distance =
      (1.18 * Math.max(extent.y, (width * size.height) / size.width)) / (2 * Math.tan(Math.PI / 9)) +
      extent.z / 2;
    if (portrait) {
      const face = root.getObjectByName('_vixen_eyelids');
      if (face) {
        new THREE.Box3().setFromObject(face, true).getCenter(centre);
        centre.y -= 0.048;
        centre.z -= 0.055;
        distance = Math.max(1.04, (0.62 * size.height) / size.width);
        if (pose === 'bar') {
          centre.y -= 0.055;
          distance *= 1.11;
        }
      }
    }
    if (onPosed) onPosed(root);
    else {
      pivot.position.copy(centre).negate();
      camera.position.set(0, 0, distance);
      camera.lookAt(0, 0, 0);
    }
    if (pose === 'bar' && beer.current) bar.current = createBarPerformance(root, beer.current);
    return () => {
      bar.current?.dispose();
      bar.current = null;
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    };
  }, [camera, size, pose, portrait, root, mixer, animations, onPosed]);
  useVixenEyes(root, pose + String(portrait), size);
  useFrame(({ clock, scene: world }, dt) => {
    if (onPosed && useSession.getState().paused) return;
    // These pose clips are single held frames. Only the procedural performance advances.
    const squint = bar.current?.update(dt, onPosed ? currentMeal(world).seconds : undefined) ?? 0;
    const phase = clock.elapsedTime * (Math.PI / 30) * breathsPerMinute[pose];
    const wink = Math.max(0, 1 - Math.abs((clock.elapsedTime % 4.8) - 3.6) / 0.13);
    for (const { values, index, name } of channels)
      values[index] =
        name === 'blink' ? (pose === 'nap_bench' ? 1 : Math.max(wink, squint)) : 0.5 - 0.5 * Math.cos(phase);
  });
  return (
    <group>
      <primitive object={root} />
      {pose === 'bar' && (
        <>
          <BeerGlass ref={beer} />
          <NightBar />
        </>
      )}
    </group>
  );
}

export function VixenWorld({
  scenario,
  onPosed,
  onReady,
}: {
  scenario: ScenarioConfig;
  onPosed: (o: THREE.Object3D) => void;
  onReady: () => void;
}) {
  return (
    <>
      <Model pose={scenario.id as keyof typeof vixenPoses} portrait={false} onPosed={onPosed} />
      {scenario.id === 'clinic' ? (
        <RoomScene scenario={scenario} onReady={onReady} />
      ) : (
        <VixenRoom kind={scenario.id} />
      )}
    </>
  );
}

export default function VixenPreview({
  pose,
  portrait,
}: {
  pose: keyof typeof vixenPoses;
  portrait: boolean;
}) {
  return (
    <Canvas camera={{ fov: 40, near: 0.01, far: 40 }} dpr={[1, 2]} gl={{ antialias: true }}>
      <color attach="background" args={['#393343']} />
      <hemisphereLight args={['#fff6ec', '#9da4ce', 1.65]} />
      <directionalLight position={[-3, 4, 5]} intensity={2.55} color="#ffecd6" />
      <directionalLight position={[3, 2, -3]} intensity={3.4} color="#ffcfad" />
      <Model pose={pose} portrait={portrait} />
      <OrbitControls
        key={pose + String(portrait)}
        enablePan={false}
        minDistance={portrait ? 0.38 : 0.52}
        maxDistance={10}
      />
    </Canvas>
  );
}
