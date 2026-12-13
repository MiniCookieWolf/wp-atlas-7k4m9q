import { useVixenEyes } from './vixenEyes';
// Gallery 3D viewer (C5.4), driven by src/ui/gallery/ModelGallery.tsx. Orbit (drag), pan (right-drag / two
// fingers), zoom (wheel / pinch), auto-spin, play and scrub animation clips, idle morphs, wireframe, lighting.
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { assetUrl } from '../../data/loader';
import { stepClip } from '../systems/clipPlayback';
import { eyeClosure, lidsShown } from '../systems/galleryEyes';
import { applyWetSkin, type WetSkin } from './wetSkin';
import { REST_POSE, type GalleryLighting, type GalleryViewerProps } from '../../ui/gallery/catalog';

const LIGHTS: Record<
  GalleryLighting,
  { bg: string; hemi: [string, string, number]; key: [string, number]; rim: [string, number] }
> = {
  studio: { bg: '#2b2f3a', hemi: ['#ffffff', '#8890a8', 1.5], key: ['#ffffff', 2.4], rim: ['#cfe3ff', 2.2] },
  warm: { bg: '#3a2f2a', hemi: ['#fff1de', '#a08a7a', 1.6], key: ['#ffd9b0', 2.6], rim: ['#ffb98a', 2.6] },
  night: { bg: '#141826', hemi: ['#9fb4ff', '#2a2440', 0.9], key: ['#c8d4ff', 1.6], rim: ['#b58cff', 3.2] },
};

const materialsOf = (o: THREE.Mesh) => (Array.isArray(o.material) ? o.material : [o.material]);

function Model({
  model,
  playback,
  idleLife,
  eyes,
  wetness,
  wireframe,
  xray,
  frameToken,
  onStats,
  onTime,
}: Omit<GalleryViewerProps, 'spin' | 'lighting'>) {
  const { scene, animations } = useGLTF(assetUrl(model.path), false, true);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;

  // private copy: the game shares useGLTF's cache, so clone the scene and its materials
  const { root, wet } = useMemo(() => {
    const wet: WetSkin[] = [];
    const r = clone(scene);
    r.traverse((o) => {
      if (model.hide?.includes(o.name)) o.visible = false;
      if (o instanceof THREE.Mesh) {
        const cloned = materialsOf(o).map((m) => {
          const c = m.clone();
          if (model.doubleSided) c.side = THREE.DoubleSide;
          if (model.wetSkin && c instanceof THREE.MeshStandardMaterial) wet.push(applyWetSkin(c));
          return c;
        });
        o.material = Array.isArray(o.material) ? cloned : cloned[0]!;
        o.frustumCulled = false;
      }
    });
    return { root: r, wet };
  }, [scene, model]);
  useVixenEyes(root);
  useEffect(
    () => () =>
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) materialsOf(o).forEach((m) => m.dispose());
      }),
    [root],
  );

  // every node's transform as loaded: the rig's rest (A-)pose. Restored for "Default A-pose" and before each clip so
  // a clip never inherits leftovers from the previous one. (skeleton.pose() is not used: it rebuilds the top bone
  // without its parent armature's transform and threw the whole rig out of view.)
  const rest = useMemo(() => {
    const list: { o: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3 }[] = [];
    root.traverse((o) => list.push({ o, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }));
    return list;
  }, [root]);
  const mixer = useMemo(() => new THREE.AnimationMixer(root), [root]);
  const action = useRef<THREE.AnimationAction | null>(null);
  const morphs = useMemo(() => {
    const list: { values: number[]; index: number; name: string }[] = [];
    root.traverse((m) => {
      if (!(m instanceof THREE.Mesh) || !m.morphTargetDictionary || !m.morphTargetInfluences) return;
      for (const [name, index] of Object.entries(m.morphTargetDictionary))
        list.push({ values: m.morphTargetInfluences, index, name });
    });
    return list;
  }, [root]);
  // Linda's and Maris's eyelids are a separate mesh shown only while the eyes are shut; Vixen uses the blink morph
  const lidMeshes = useMemo(() => {
    const list: THREE.Object3D[] = [];
    root.traverse((o) => {
      if (o.name === '_linda_eyelids' || o.name === '_maris_eyelids') list.push(o);
    });
    return list;
  }, [root]);

  useLayoutEffect(() => {
    let tris = 0;
    let meshes = 0;
    root.traverse((o) => {
      if (o instanceof THREE.Mesh && o.visible) {
        meshes += 1;
        const g = o.geometry as THREE.BufferGeometry;
        tris += (g.index ? g.index.count : (g.attributes.position?.count ?? 0)) / 3;
      }
    });
    const box = new THREE.Box3().setFromObject(root, true).getSize(new THREE.Vector3());
    onStats({
      meshes,
      triangles: Math.round(tris),
      size: [box.x, box.y, box.z],
      clips: animations.map((a) => ({ name: a.name, duration: a.duration })),
      morphs: [...new Set(morphs.map((m) => m.name))],
      skinned: (() => {
        let s = false;
        root.traverse((o) => {
          if (o instanceof THREE.SkinnedMesh) s = true;
        });
        return s;
      })(),
      eyes: lidMeshes.length > 0 || morphs.some((m) => m.name === 'blink'),
    });
  }, [root, animations, morphs, lidMeshes, onStats]);

  useLayoutEffect(() => {
    mixer.stopAllAction();
    action.current = null;
    for (const { o, p, q, s } of rest) {
      o.position.copy(p);
      o.quaternion.copy(q);
      o.scale.copy(s);
    }
    const clip =
      playback.clip && playback.clip !== REST_POSE ? THREE.AnimationClip.findByName(animations, playback.clip) : null;
    if (clip) {
      const a = mixer.clipAction(clip);
      a.reset().play();
      action.current = a;
      mixer.update(0);
    }
    root.updateMatrixWorld(true);
    return () => {
      mixer.stopAllAction();
    };
  }, [playback.clip, animations, mixer, root, rest]);

  // fit the model in view on load and whenever "Frame" is pressed; clip changes keep the user's view
  useLayoutEffect(() => {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh) {
        o.skeleton.update();
        o.computeBoundingBox();
      }
    });
    const box = new THREE.Box3().setFromObject(root, true);
    if (box.isEmpty()) return;
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const dist = (sphere.radius / Math.sin((camera.fov * Math.PI) / 360)) * 1.05;
    camera.position.copy(sphere.center).addScaledVector(new THREE.Vector3(0.55, 0.32, 1).normalize(), dist);
    camera.near = Math.max(0.001, dist / 500);
    camera.far = dist * 50;
    camera.updateProjectionMatrix();
    if (controls) {
      controls.target.copy(sphere.center);
      controls.minDistance = sphere.radius * 0.05;
      controls.maxDistance = dist * 6;
      controls.update();
    }
  }, [root, camera, controls, frameToken]);

  useEffect(() => {
    root.traverse((o) => {
      if (o instanceof THREE.Mesh)
        materialsOf(o).forEach((m) => {
          if ('wireframe' in m) (m as THREE.MeshStandardMaterial).wireframe = wireframe;
        });
    });
  }, [root, wireframe]);

  // X-ray: see-through surfaces so structures inside a zone's lumen walls stay visible from outside
  useEffect(() => {
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      materialsOf(o).forEach((m) => {
        const base = (m.userData.galleryOpacity ??= {
          opacity: m.opacity,
          transparent: m.transparent,
          depthWrite: m.depthWrite,
        });
        m.transparent = xray || base.transparent;
        m.opacity = xray ? Math.min(base.opacity, 0.32) : base.opacity;
        m.depthWrite = xray ? false : base.depthWrite;
        m.needsUpdate = true;
      });
    });
  }, [root, xray]);

  const lastReport = useRef(0);
  useFrame(({ clock }, dt) => {
    const a = action.current;
    if (a) {
      stepClip(mixer, a, playback.playing ? dt * playback.speed : 0, playback.seek);
      if (clock.elapsedTime - lastReport.current > 0.08) {
        lastReport.current = clock.elapsedTime;
        const d = a.getClip().duration;
        onTime(d > 0 && Number.isFinite(a.time) ? a.time % d : 0);
      }
    }
    const t = clock.elapsedTime;
    const closure = eyeClosure(eyes, t);
    for (const { values, index, name } of morphs) {
      if (name === 'blink') values[index] = closure;
      else if (!idleLife) values[index] = 0;
      else if (name === 'breathe') values[index] = 0.5 - 0.5 * Math.cos(t * (Math.PI / 30) * 14);
    }
    for (const lids of lidMeshes) lids.visible = lidsShown(closure);
    for (const w of wet) w.uniform.value = wetness;
  });

  return <primitive object={root} />;
}

export default function GalleryViewer({ spin, lighting, ...props }: GalleryViewerProps) {
  const l = LIGHTS[lighting];
  return (
    <Canvas
      camera={{ fov: 40, near: 0.01, far: 100, position: [0, 1, 3] }}
      dpr={[1, 2]}
      gl={{ antialias: true }}
    >
      <color attach="background" args={[l.bg]} />
      <hemisphereLight args={l.hemi} />
      <directionalLight position={[-3, 4, 5]} intensity={l.key[1]} color={l.key[0]} />
      <directionalLight position={[3, 2, -4]} intensity={l.rim[1]} color={l.rim[0]} />
      <Suspense fallback={null}>
        <Model key={props.model.id} {...props} />
      </Suspense>
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        screenSpacePanning
        autoRotate={spin}
        autoRotateSpeed={1.6}
      />
    </Canvas>
  );
}
