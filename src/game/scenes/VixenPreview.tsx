import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { assetUrl } from '../../data/loader';

export const vixenPoses = {
  alley: 'pose_alley',
  noodle_stall: 'pose_noodle',
  nap_bench: 'pose_nap',
  clinic: 'pose_clinic',
};

const breathsPerMinute = { alley: 15, noodle_stall: 16, nap_bench: 10, clinic: 12 };

// Centre between the two palms in the exported pose_noodle clip, in metres.
function NoodleBowl() {
  const profile = useMemo(
    () => [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.041, 0),
      new THREE.Vector2(0.043, 0.009),
      new THREE.Vector2(0.065, 0.022),
      new THREE.Vector2(0.083, 0.048),
      new THREE.Vector2(0.092, 0.078),
      new THREE.Vector2(0.086, 0.078),
      new THREE.Vector2(0.08, 0.062),
      new THREE.Vector2(0, 0.062),
    ],
    [],
  );
  return (
    <group position={[0, 0.69, 0.347]}>
      <mesh>
        <latheGeometry args={[profile, 40]} />
        <meshStandardMaterial color="#bb4934" roughness={0.33} />
      </mesh>
      <mesh position-y={0.077} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.089, 0.004, 8, 40]} />
        <meshStandardMaterial color="#ffe1ae" />
      </mesh>
      <mesh position-y={0.065} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.083, 40]} />
        <meshStandardMaterial color="#a05825" roughness={0.2} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[(i - 1) * 0.029, 0.067, 0]} rotation={[Math.PI / 2, 0.08 * i, i]}>
          <torusKnotGeometry args={[0.024, 0.0025, 64, 6, 2, 3]} />
          <meshStandardMaterial color="#ffd387" />
        </mesh>
      ))}
    </group>
  );
}

function Model({ pose }: { pose: keyof typeof vixenPoses }) {
  const { scene, animations } = useGLTF(assetUrl('models/vixen/exterior.glb'), false, true);
  const root = useMemo(() => clone(scene), [scene]);
  const breath = useMemo(() => {
    const channels: { values: number[]; index: number }[] = [];
    root.traverse((mesh) => {
      if (!(mesh instanceof THREE.Mesh)) return;
      const index = mesh.morphTargetDictionary?.breathe;
      if (index !== undefined && mesh.morphTargetInfluences)
        channels.push({ values: mesh.morphTargetInfluences, index });
    });
    return channels;
  }, [root]);
  const mixer = useMemo(() => new THREE.AnimationMixer(root), [root]);
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const clip = THREE.AnimationClip.findByName(animations, vixenPoses[pose]);
    const chew = THREE.AnimationClip.findByName(animations, 'chew');
    if (!clip) return;
    const jaw = (track: THREE.KeyframeTrack) => track.name.startsWith('jaw.');
    const eating = pose === 'noodle_stall' && chew;
    mixer
      .clipAction(
        new THREE.AnimationClip(
          'pose',
          1,
          clip.tracks.filter((t) => !eating || !jaw(t)),
        ),
      )
      .play();
    if (eating)
      mixer.clipAction(new THREE.AnimationClip('bite', chew.duration, chew.tracks.filter(jaw))).play();
    mixer.update(0);
    const pivot = root.parent!;
    pivot.position.set(0, 0, 0);
    pivot.rotation.set(pose === 'clinic' ? Math.PI / 2 : 0, pose === 'nap_bench' ? -Math.PI / 2 : 0, 0);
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
    const width = pose === 'noodle_stall' || pose === 'alley' ? Math.max(extent.x, extent.z) : extent.x;
    const distance =
      (1.18 * Math.max(extent.y, (width * size.height) / size.width)) / (2 * Math.tan(Math.PI / 9)) +
      extent.z / 2;
    pivot.position.copy(centre).negate();
    camera.position.set(0, 0, distance);
    camera.lookAt(0, 0, 0);
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    };
  }, [camera, size, pose, root, mixer, animations]);
  useFrame(({ clock }, dt) => {
    mixer.update(dt);
    const phase = clock.elapsedTime * (Math.PI / 30) * breathsPerMinute[pose];
    for (const { values, index } of breath) values[index] = 0.5 - 0.5 * Math.cos(phase);
  });
  return (
    <group>
      <primitive object={root} />
      {pose === 'noodle_stall' && <NoodleBowl />}
    </group>
  );
}

export default function VixenPreview({ pose }: { pose: keyof typeof vixenPoses }) {
  return (
    <Canvas camera={{ fov: 40, near: 0.01, far: 40 }} dpr={[1, 1.5]}>
      <color attach="background" args={['#26354b']} />
      <hemisphereLight args={['#fff6ec', '#9da4ce', 1.65]} />
      <directionalLight position={[3, 4, 4]} intensity={2.1} color="#ffecd6" />
      <directionalLight position={[-3, 2, -3]} intensity={3} color="#b1eaff" />
      <Model pose={pose} />
      <OrbitControls key={pose} enablePan={false} minDistance={0.25} maxDistance={10} />
    </Canvas>
  );
}
