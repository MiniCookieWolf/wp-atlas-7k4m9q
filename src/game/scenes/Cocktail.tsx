import { useMemo } from 'react';
import * as THREE from 'three';

// Amber cocktail with ice, a citrus wheel and a bent straw reaching the muzzle.
export function Cocktail() {
  const straw = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.012, 0.125, 0),
        new THREE.Vector3(-0.015, 0.175, -0.008),
        new THREE.Vector3(-0.023, 0.196, -0.052),
        new THREE.Vector3(-0.0325, 0.2126, -0.093),
      ]),
    [],
  );
  return (
    <group position={[0, 0.697, 0.352]}>
      <mesh position-y={0.083}>
        <cylinderGeometry args={[0.055, 0.046, 0.166, 40]} />
        <meshStandardMaterial
          color="#bce9fc"
          transparent
          opacity={0.23}
          roughness={0.11}
          depthWrite={false}
        />
      </mesh>
      <mesh position-y={0.077}>
        <cylinderGeometry args={[0.051, 0.043, 0.13, 40]} />
        <meshStandardMaterial color="#c26117" roughness={0.23} />
      </mesh>
      {[0.006, 0.165].map((h, i) => (
        <mesh key={h} position-y={h} rotation-x={Math.PI / 2}>
          <torusGeometry args={[i ? 0.054 : 0.044, i ? 0.002 : 0.005, 8, 36]} />
          <meshStandardMaterial color="#c2dcdf" metalness={0.45} roughness={0.2} />
        </mesh>
      ))}
      <group position={[0.046, 0.163, 0.008]} rotation={[Math.PI / 2, 0.45, 0]}>
        <mesh>
          <cylinderGeometry args={[0.03, 0.03, 0.008, 32]} />
          <meshStandardMaterial color="#ec801e" />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.027, 0.027, 0.0084, 32]} />
          <meshStandardMaterial color="#ffecaa" />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i}>
            <cylinderGeometry args={[0.024, 0.024, 0.009, 8, 1, false, (i * Math.PI) / 4, 0.7]} />
            <meshStandardMaterial color={i % 2 ? '#ffae36' : '#ff9929'} />
          </mesh>
        ))}
      </group>
      <mesh>
        <tubeGeometry args={[straw, 22, 0.003, 8, false]} />
        <meshStandardMaterial color="#421534" />
      </mesh>
      {[-1, 1].map((i) => (
        <mesh key={i} position={[i * 0.018, 0.14, i * 0.013]} rotation={[0.3, 0.5, i * 0.3]}>
          <boxGeometry args={[0.027, 0.026, 0.028]} />
          <meshStandardMaterial color="#f5e7ba" roughness={0.12} />
        </mesh>
      ))}
    </group>
  );
}
