// C3.5 Exterior rooms: the scenario's room GLB (public/models/rooms/*.glb, built by assets-src/rooms/scripts/
// build_rooms.py from CC0 Kenney packs) with the primitive placeholder room as its loading fallback. Every room mesh is a
// collider except `_nocollide_*` ones. Per-room practical lights per the room specs in
// assets-src/concept/rooms/*.md (the sun/hemisphere rig stays in Exploration).
import { useGLTF } from '@react-three/drei';
import { Suspense, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { assetUrl } from '../../data/loader';
import type { ScenarioConfig } from '../../data/types';
import { Room } from './placeholders';
import { CafeteriaDetails } from './CafeteriaDetails';

/** Room meshes that receive shadows only (large flat shell pieces). */
const SHELL = /^room_(floor|wall|wainscot|rail|rug)/;

function RoomLights({ kind }: { kind: string }) {
  if (kind === 'couch') {
    // warm brass floor lamp beside the sofa
    return <pointLight position={[1.55, 1.45, -0.35]} color="#ffdca8" intensity={2.2} distance={4.5} decay={2} />;
  }
  if (kind === 'sleeping') {
    return (
      <>
        {/* bedside planet nightlight on her face and pillow */}
        <pointLight position={[-0.95, 0.78, -0.75]} color="#ffc982" intensity={1.4} distance={2.6} decay={2} />
        {/* cool moonlight through the window beside the bed */}
        <directionalLight position={[2.2, 2.6, -1.0]} color="#9bb8eb" intensity={0.45} />
      </>
    );
  }
  if (kind === 'clinic') {
    return (
      <>
        {/* Articulated overhead examination lamp over Linda's torso/head */}
        <pointLight position={[0, 2.35, -0.25]} color="#fff7ea" intensity={2.8} distance={5.5} decay={2} />
        {/* Frosted clinical daylight window fill */}
        <directionalLight position={[-4.2, 2.5, 0.8]} color="#e8f6ff" intensity={0.45} />
      </>
    );
  }
  // cafeteria: daylight bounce from the left window
  return <directionalLight position={[2.5, -0.6, 4.0]} color="#fff1d6" intensity={0.85} />;
}

function RoomModel({ url, kind, onReady }: { url: string; kind: string; onReady?: () => void }) {
  const gltf = useGLTF(url, false, true);
  const scene = useMemo(() => {
    const root = gltf.scene.clone(true);
    // The cafeteria export includes a fixed sandwich. Linda now carries the animated one.
    if (kind === 'cafeteria') root.getObjectByName('_nocollide_sandwich')?.removeFromParent();
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.receiveShadow = true;
      m.castShadow = !SHELL.test(m.name);
    });
    return root;
  }, [gltf.scene,kind]);
  useEffect(() => {
    onReady?.();
  }, [scene, onReady]);
  return (
    <>
      <primitive object={scene} />
      {kind === 'cafeteria' && <CafeteriaDetails />}
      <RoomLights kind={kind} />
    </>
  );
}

/** The scenario's room: its GLB when `roomModel` is set, else (and while loading) the placeholder. */
export function RoomScene({ scenario, onReady }: { scenario: ScenarioConfig; onReady?: () => void }) {
  if (!scenario.roomModel) return <Room kind={scenario.id} />;
  return (
    <Suspense fallback={<Room kind={scenario.id} />}>
      <RoomModel url={assetUrl(scenario.roomModel)} kind={scenario.id} onReady={onReady} />
    </Suspense>
  );
}
