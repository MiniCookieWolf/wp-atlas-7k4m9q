// Placeholder art: primitive Omnibus (Suspense fallback for Omnibus.tsx) and rooms (Linda is a GLB since C1.5).
// Room props are sized to Linda's poses (seat tops ~0.40–0.42 m; she is 1.65 m standing).
import * as THREE from 'three';

const hull = { color: '#e89b2d', roughness: 0.45 } as const;
const teal = { color: '#266973', roughness: 0.5 } as const;
const brass = { color: '#c4833e', roughness: 0.35, metalness: 0.6 } as const;
const glow = { color: '#56dfcf', emissive: '#56dfcf', emissiveIntensity: 1.2, toneMapped: false } as const;

/** Submarine-bus placeholder (art-bible §4.3). Authored 1 unit long, nose toward -Z. Suspense fallback for Omnibus.tsx. */
export function OmnibusPlaceholder({
  rootRef,
  exteriorRef,
  cockpitRef,
}: {
  rootRef: React.Ref<THREE.Group>;
  exteriorRef: React.Ref<THREE.Group>;
  cockpitRef: React.Ref<THREE.Group>;
}) {
  return (
    <group ref={rootRef}>
      <group ref={exteriorRef}>
        <OmnibusPlaceholderExterior />
      </group>
      <group ref={cockpitRef} visible={false}>
        <OmnibusPlaceholderCockpit />
      </group>
    </group>
  );
}

export function OmnibusPlaceholderExterior() {
  return (
    <>
      <mesh castShadow position={[0, 0.2, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.19, 0.55, 8, 20]} />
        <meshStandardMaterial {...hull} />
      </mesh>
      <mesh position={[0, 0.27, -0.3]} scale={[1, 0.8, 1.2]}>
        <sphereGeometry args={[0.17, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#9fd8ff" roughness={0.05} transparent opacity={0.45} />
      </mesh>
      <mesh position={[0, 0.06, 0.05]} rotation={[Math.PI / 2, 0, 0]} scale={[1.08, 1, 0.5]}>
        <capsuleGeometry args={[0.17, 0.5, 6, 16]} />
        <meshStandardMaterial {...teal} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.24, 0.12, 0.3]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.06, 0.07, 0.22, 16]} />
            <meshStandardMaterial {...teal} />
          </mesh>
          <mesh position={[0, 0, 0.1]}>
            <torusGeometry args={[0.075, 0.012, 8, 24]} />
            <meshStandardMaterial {...glow} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.4, -0.18]}>
        <sphereGeometry args={[0.025, 12, 8]} />
        <meshStandardMaterial {...glow} />
      </mesh>
    </>
  );
}

/** First-person cockpit placeholder: dashboard fills the lower ~30% of the view (art-bible §4.3). */
export function OmnibusPlaceholderCockpit() {
  return (
    <>
      <mesh position={[0, 0.235, -0.38]} rotation={[-0.5, 0, 0]}>
        <boxGeometry args={[0.42, 0.04, 0.16]} />
        <meshStandardMaterial color="#243a5e" roughness={0.6} />
      </mesh>
      {[-0.13, 0.13].map((x) => (
        <mesh key={x} position={[x, 0.258, -0.39]} rotation={[-0.5, 0, 0]}>
          <ringGeometry args={[0.018, 0.024, 24]} />
          <meshStandardMaterial {...glow} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, 0.245, -0.4]}>
        <octahedronGeometry args={[0.009]} />
        <meshStandardMaterial {...glow} />
      </mesh>
      <mesh position={[0, 0.25, -0.29]} rotation={[0.9, 0, 0]}>
        <torusGeometry args={[0.04, 0.007, 8, 24, Math.PI]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.2, 0.4, -0.36]} rotation={[0, 0, side * -0.25]}>
          <boxGeometry args={[0.015, 0.3, 0.015]} />
          <meshStandardMaterial {...brass} />
        </mesh>
      ))}
    </>
  );
}

export function Room({ kind }: { kind: string }) {
  const wall = kind === 'cafeteria' ? '#e9e2cf' : kind === 'sleeping' ? '#4a5a8c' : '#d8c7b0';
  const floor = kind === 'cafeteria' ? '#b7c4c9' : '#a77b55';
  return (
    <group>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color={floor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 2, -5]} receiveShadow>
        <planeGeometry args={[10, 4]} />
        <meshStandardMaterial color={wall} />
      </mesh>
      <mesh position={[-5, 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[10, 4]} />
        <meshStandardMaterial color={wall} />
      </mesh>
      <mesh position={[5, 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[10, 4]} />
        <meshStandardMaterial color={wall} />
      </mesh>
      {kind === 'cafeteria' && (
        <group>
          {/* table: top at 0.58, front edge at z 0.3 */}
          <mesh castShadow receiveShadow position={[0, 0.555, 0.7]}>
            <boxGeometry args={[1.6, 0.05, 0.8]} />
            <meshStandardMaterial color="#dfc39b" />
          </mesh>
          <mesh position={[0, 0.265, 0.7]}>
            <boxGeometry args={[0.1, 0.53, 0.1]} />
            <meshStandardMaterial color="#888" />
          </mesh>
          <mesh castShadow position={[0, 0.59, 0.62]}>
            <boxGeometry args={[0.45, 0.02, 0.32]} />
            <meshStandardMaterial color="#e05d5d" />
          </mesh>
          {/* stool: seat top at 0.40 */}
          <mesh castShadow receiveShadow position={[0, 0.36, 0]}>
            <boxGeometry args={[0.5, 0.08, 0.38]} />
            <meshStandardMaterial color="#6b8fa3" />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[0.08, 0.32, 0.08]} />
            <meshStandardMaterial color="#888" />
          </mesh>
          {/* sandwich held in Linda's raised right hand (pose_cafeteria) */}
          <group position={[-0.04, 0.855, 0.33]} rotation={[0.3, 0.2, 0.1]}>
            <mesh name="_nocollide_sandwich_bread">
              <boxGeometry args={[0.075, 0.032, 0.06]} />
              <meshStandardMaterial color="#e8c48a" roughness={0.9} />
            </mesh>
            <mesh name="_nocollide_sandwich_filling">
              <boxGeometry args={[0.079, 0.01, 0.064]} />
              <meshStandardMaterial color="#7fb069" roughness={0.8} />
            </mesh>
          </group>
        </group>
      )}
      {kind === 'couch' && (
        <group>
          {/* seat top at 0.42, front edge at z 0.17; backrest front face at z -0.24 */}
          <mesh castShadow receiveShadow position={[0, 0.21, -0.115]}>
            <boxGeometry args={[2, 0.42, 0.57]} />
            <meshStandardMaterial color="#c9913d" roughness={1} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0.7, -0.32]}>
            <boxGeometry args={[2, 0.56, 0.16]} />
            <meshStandardMaterial color="#c9913d" roughness={1} />
          </mesh>
        </group>
      )}
      {kind === 'sleeping' && (
        <group>
          <mesh castShadow receiveShadow position={[0, 0.25, 0]}>
            <boxGeometry args={[1.2, 0.5, 2.2]} />
            <meshStandardMaterial color="#f0ece4" />
          </mesh>
          <mesh castShadow position={[0, 0.55, -0.85]}>
            <boxGeometry args={[0.7, 0.14, 0.35]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          {/* folded quilt at the foot of the bed (art-bible §5.3) */}
          <mesh castShadow position={[0, 0.53, 0.92]}>
            <boxGeometry args={[1.22, 0.06, 0.34]} />
            <meshStandardMaterial color="#6fa8c9" />
          </mesh>
        </group>
      )}
    </group>
  );
}
