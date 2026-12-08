// 3rd-person stylized Wolf Pilot seated inside the Omnibus cabin (all parts `_`-prefixed: non-scannable).
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useSession } from '../../state';

export function PilotWolf() {
  const headRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);

  const mats = useMemo(
    () => ({
      furGray: new THREE.MeshStandardMaterial({ color: '#6e7b8f', roughness: 0.72 }),
      furDark: new THREE.MeshStandardMaterial({ color: '#455064', roughness: 0.75 }),
      cream: new THREE.MeshStandardMaterial({ color: '#efe7d8', roughness: 0.76 }),
      jacket: new THREE.MeshStandardMaterial({ color: '#1f3554', roughness: 0.65 }),
      trim: new THREE.MeshStandardMaterial({ color: '#b56c35', roughness: 0.6 }),
      gloves: new THREE.MeshStandardMaterial({ color: '#272c38', roughness: 0.55 }),
      nose: new THREE.MeshStandardMaterial({ color: '#171a21', roughness: 0.32 }),
      eye: new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: '#e89d2c', emissiveIntensity: 0.25, roughness: 0.25 }),
      goggleFrame: new THREE.MeshStandardMaterial({ color: '#a87d44', metalness: 0.6, roughness: 0.35 }),
      goggleLens: new THREE.MeshStandardMaterial({ color: '#56dfcf', emissive: '#2fb8ab', emissiveIntensity: 0.45, roughness: 0.15 }),
      yoke: new THREE.MeshStandardMaterial({ color: '#d4a656', metalness: 0.7, roughness: 0.3 }),
    }),
    [],
  );

  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => m.dispose());
    },
    [mats],
  );

  useFrame(({ clock }) => {
    const { input, paused } = useSession.getState();
    const t = clock.elapsedTime;
    if (bodyRef.current && !paused) {
      bodyRef.current.position.y = 0.22 + Math.sin(t * 2.4) * 0.0025;
    }
    if (headRef.current && !paused) {
      const steerYaw = THREE.MathUtils.clamp(-input.move.x * 0.24 - input.turn.yaw * 0.18, -0.35, 0.35);
      const steerPitch = THREE.MathUtils.clamp(input.turn.pitch * 0.14 + input.altitude * 0.08, -0.2, 0.2);
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, steerYaw, 0.14);
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, steerPitch, 0.14);
    }
  });

  return (
    <group name="_pilot_wolf_root">
      {/* Compact brass steering yoke ahead of the driver chest */}
      <mesh name="_pilot_yoke" position={[0, 0.255, -0.155]} rotation={[0.25, 0, 0]} material={mats.yoke}>
        <torusGeometry args={[0.042, 0.006, 8, 20, Math.PI * 1.15]} />
      </mesh>

      <group ref={bodyRef} name="_pilot_body" position={[0, 0.22, -0.025]}>
        {/* Flight jacket torso & leather collar */}
        <mesh name="_pilot_torso" position={[0, 0.015, 0]} scale={[1.15, 1.0, 0.85]} material={mats.jacket}>
          <capsuleGeometry args={[0.042, 0.045, 6, 12]} />
        </mesh>
        <mesh name="_pilot_collar" position={[0, 0.062, -0.005]} rotation={[0.18, 0, 0]} material={mats.trim}>
          <torusGeometry args={[0.036, 0.0085, 8, 16]} />
        </mesh>
        <mesh name="_pilot_chest_fur" position={[0, 0.03, -0.032]} material={mats.cream}>
          <sphereGeometry args={[0.024, 10, 8]} />
        </mesh>

        {/* Left & Right sleeved arms reaching toward yoke with gloved paws */}
        <mesh name="_pilot_arm_l" position={[-0.048, 0.028, -0.055]} rotation={[1.25, 0, -0.22]} material={mats.jacket}>
          <capsuleGeometry args={[0.014, 0.07, 4, 8]} />
        </mesh>
        <mesh name="_pilot_arm_r" position={[0.048, 0.028, -0.055]} rotation={[1.25, 0, 0.22]} material={mats.jacket}>
          <capsuleGeometry args={[0.014, 0.07, 4, 8]} />
        </mesh>
        <mesh name="_pilot_paw_l" position={[-0.036, 0.034, -0.105]} material={mats.gloves}>
          <sphereGeometry args={[0.015, 8, 8]} />
        </mesh>
        <mesh name="_pilot_paw_r" position={[0.036, 0.034, -0.105]} material={mats.gloves}>
          <sphereGeometry args={[0.015, 8, 8]} />
        </mesh>

        {/* Articulated Wolf Head */}
        <group ref={headRef} name="_pilot_head" position={[0, 0.1, -0.01]}>
          <mesh name="_pilot_skull" scale={[1.05, 0.96, 1.02]} material={mats.furGray}>
            <sphereGeometry args={[0.044, 14, 12]} />
          </mesh>
          {/* Side cheek tufts */}
          <mesh name="_pilot_cheek_l" position={[-0.038, -0.008, -0.006]} scale={[0.7, 0.65, 0.9]} material={mats.cream}>
            <sphereGeometry args={[0.022, 10, 8]} />
          </mesh>
          <mesh name="_pilot_cheek_r" position={[0.038, -0.008, -0.006]} scale={[0.7, 0.65, 0.9]} material={mats.cream}>
            <sphereGeometry args={[0.022, 10, 8]} />
          </mesh>
          {/* Tapered wolf muzzle + cream chin + dark nose */}
          <mesh name="_pilot_muzzle" position={[0, -0.009, -0.048]} rotation={[-Math.PI / 2, 0, 0]} material={mats.furDark}>
            <coneGeometry args={[0.022, 0.046, 10]} />
          </mesh>
          <mesh name="_pilot_muzzle_under" position={[0, -0.016, -0.044]} scale={[0.95, 0.55, 1.35]} material={mats.cream}>
            <sphereGeometry args={[0.016, 10, 8]} />
          </mesh>
          <mesh name="_pilot_nose" position={[0, -0.004, -0.07]} material={mats.nose}>
            <sphereGeometry args={[0.0075, 8, 8]} />
          </mesh>

          {/* Expressive amber wolf eyes */}
          <mesh name="_pilot_eye_l" position={[-0.018, 0.009, -0.039]} material={mats.eye}>
            <sphereGeometry args={[0.0062, 8, 8]} />
          </mesh>
          <mesh name="_pilot_eye_r" position={[0.018, 0.009, -0.039]} material={mats.eye}>
            <sphereGeometry args={[0.0062, 8, 8]} />
          </mesh>

          {/* Pointed wolf ears + cream inner triangles */}
          <mesh name="_pilot_ear_l" position={[-0.028, 0.048, 0.002]} rotation={[0.08, 0, 0.24]} material={mats.furGray}>
            <coneGeometry args={[0.016, 0.042, 6]} />
          </mesh>
          <mesh name="_pilot_ear_in_l" position={[-0.027, 0.046, -0.005]} rotation={[0.08, 0, 0.24]} material={mats.cream}>
            <coneGeometry args={[0.009, 0.028, 6]} />
          </mesh>
          <mesh name="_pilot_ear_r" position={[0.028, 0.048, 0.002]} rotation={[0.08, 0, -0.24]} material={mats.furGray}>
            <coneGeometry args={[0.016, 0.042, 6]} />
          </mesh>
          <mesh name="_pilot_ear_in_r" position={[0.027, 0.046, -0.005]} rotation={[0.08, 0, -0.24]} material={mats.cream}>
            <coneGeometry args={[0.009, 0.028, 6]} />
          </mesh>

          {/* Signature cyan aviator goggles resting on brow */}
          <mesh name="_pilot_goggle_strap" position={[0, 0.026, 0.002]} rotation={[0.25, 0, 0]} material={mats.gloves}>
            <torusGeometry args={[0.043, 0.004, 6, 18]} />
          </mesh>
          <mesh name="_pilot_goggle_l" position={[-0.018, 0.027, -0.036]} rotation={[0.35, 0, 0]} material={mats.goggleLens}>
            <cylinderGeometry args={[0.012, 0.012, 0.008, 12]} />
          </mesh>
          <mesh name="_pilot_goggle_r" position={[0.018, 0.027, -0.036]} rotation={[0.35, 0, 0]} material={mats.goggleLens}>
            <cylinderGeometry args={[0.012, 0.012, 0.008, 12]} />
          </mesh>
          <mesh name="_pilot_goggle_bridge" position={[0, 0.027, -0.039]} material={mats.goggleFrame}>
            <boxGeometry args={[0.014, 0.005, 0.006]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
