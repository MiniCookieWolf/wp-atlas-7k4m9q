// C2.5 Omnibus: GLB-backed bus (assets-src/models/omnibus/omnibus.blend → `npm run assets:omnibus`).
// Authored 1 unit long, nose toward -Z, origin at the centre; flight.ts positions/scales `rootRef` and toggles
// exterior (third person) / cockpit (first person). The root/exterior/cockpit groups stay mounted for the bus's
// whole life (flight state lives on the root's transform); only their contents suspend, with the primitive
// placeholder parts as fallbacks.
import { useGLTF } from '@react-three/drei';
import { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { assetUrl } from '../../data/loader';
import { useSession } from '../../state';
import { OmnibusPlaceholderCockpit, OmnibusPlaceholderExterior } from './placeholders';
import { PilotWolf } from './PilotWolf';

export const OMNIBUS_COCKPIT_GLB = assetUrl('models/omnibus/cockpit.glb');
/** Tripo exterior: `_omnibus_body` (textured hull), `_omnibus_glow` (thruster rings, scanner lens, headlamps),
 * `_omnibus_windshield` (glass overlay, opacity 0.25). Set to null to fall back to the placeholder hull. */
export const OMNIBUS_EXTERIOR_GLB: string | null = assetUrl('models/omnibus/exterior.glb');

/** Clone a GLB scene and set up its materials for the bus: glass draws after opaque parts, glow ignores tone mapping. */
function useBusModel(url: string, { shadows }: { shadows: boolean }) {
  const gltf = useGLTF(url, false, true);
  return useMemo(() => {
    const root = gltf.scene.clone(true);
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = shadows;
      m.receiveShadow = shadows;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats as THREE.MeshStandardMaterial[]) {
        if (mat.transparent) {
          mat.depthWrite = false;
          m.renderOrder = 1;
        }
        if (mat.name === '_glow') mat.toneMapped = false;
      }
    });
    return root;
  }, [gltf.scene, shadows]);
}

function CockpitModel() {
  // The cockpit sits a few cm from the eye: no shadows (they would only flicker at this scale).
  const model = useBusModel(OMNIBUS_COCKPIT_GLB, { shadows: false });
  return <primitive object={model} />;
}

function ExteriorModel({ url }: { url: string }) {
  const model = useBusModel(url, { shadows: true });
  return (
    <>
      <primitive object={model} />
      <PilotWolf />
    </>
  );
}

export function Omnibus({
  rootRef,
  exteriorRef,
  cockpitRef,
  sizeScale = 1,
}: {
  rootRef: React.Ref<THREE.Group>;
  exteriorRef: React.Ref<THREE.Group>;
  cockpitRef: React.Ref<THREE.Group>;
  sizeScale?: number;
}) {
  const headlampOn = useSession((s) => s.headlampOn);
  const phasing = useSession(s=>s.autopilot?.guidance==='phasing'&&s.autopilot.phase==='flying');
  const interior = useSession((s) => s.zoneId !== 'exterior');

  return (
    <group ref={rootRef}>
      {!interior && (
        <pointLight
          position={[0, 0.05, -0.6]}
          color="#fff3d6"
          intensity={headlampOn ? (sizeScale > 2 ? 4.5 : 0.55) : 0}
          distance={2.4 * sizeScale}
          decay={sizeScale > 2 ? 1.2 : 2}
        />
      )}
      <group ref={exteriorRef}>
        {phasing && <mesh scale={[.36,.37,.62]}>
          <sphereGeometry args={[1,20,12]} />
          <meshBasicMaterial color="#64f6ff" transparent opacity={.45} wireframe depthWrite={false} />
        </mesh>}
        {OMNIBUS_EXTERIOR_GLB ? (
          <Suspense fallback={<OmnibusPlaceholderExterior />}>
            <ExteriorModel url={OMNIBUS_EXTERIOR_GLB} />
          </Suspense>
        ) : (
          <OmnibusPlaceholderExterior />
        )}
      </group>
      <group ref={cockpitRef} visible={false}>
        <Suspense fallback={<OmnibusPlaceholderCockpit />}>
          <CockpitModel />
        </Suspense>
      </group>
    </group>
  );
}
