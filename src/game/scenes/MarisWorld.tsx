import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ScenarioConfig } from '../../data/types';
import { assetUrl } from '../../data/loader';
import { useSession } from '../../state';
import { marisRoutineStore, marisTerrainY, sampleMarisRoutine } from '../systems/marisRoutine';
import { stepWetness } from '../systems/wetness';
import { applyWetSkin, type WetSkin } from './wetSkin';

const SQUID_SWIM_PATHS = [
  { cx: -28, cy: -62, cz: -135, rx: 32, rz: 28, speed: 0.22, phase: 0.4, scale: 1.1 },
  { cx: 34, cy: -74, cz: -158, rx: 38, rz: 30, speed: -0.18, phase: 1.9, scale: 1.25 },
  { cx: -6, cy: -52, cz: -115, rx: 24, rz: 22, speed: 0.26, phase: 3.7, scale: 0.95 },
  { cx: 18, cy: -86, cz: -182, rx: 42, rz: 26, speed: -0.15, phase: 5.1, scale: 1.18 },
];

const FISH_COUNT = 120;
const STAR_COUNT = 420;

const cSandDry = new THREE.Color('#e6cc96');
const cSandWet = new THREE.Color('#b49668');
const cShelf = new THREE.Color('#2d7d92');
const cAbyss = new THREE.Color('#0c2238');
const tmpColor = new THREE.Color();
const tmpSky = new THREE.Color();
const tmpFog = new THREE.Color();
const tmpUwBg = new THREE.Color('#063452');
const tmpDeepBg = new THREE.Color('#021324');
const dummyObj = new THREE.Object3D();

function buildBeachSeabedGeometry(): THREE.BufferGeometry {
  const width = 560;
  const depth = 560;
  const segX = 112;
  const segZ = 112;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  // Shift along Z so terrain runs from z = -290 (deep trench) to z = +270 (beach dunes)
  geo.translate(0, 0, -10);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = marisTerrainY(x, z);
    pos.setY(i, y);

    if (y >= 0.9) {
      tmpColor.copy(cSandDry);
    } else if (y >= -1.2) {
      const t = THREE.MathUtils.clamp((0.9 - y) / 2.1, 0, 1);
      tmpColor.copy(cSandDry).lerp(cSandWet, t);
    } else if (y >= -24) {
      const t = THREE.MathUtils.clamp((-1.2 - y) / 22.8, 0, 1);
      tmpColor.copy(cSandWet).lerp(cShelf, t);
    } else {
      const t = THREE.MathUtils.clamp((-24 - y) / 85, 0, 1);
      tmpColor.copy(cShelf).lerp(cAbyss, t);
    }
    // Slight subtle natural sand/rock grain variation
    const grain = 0.95 + 0.05 * Math.sin(x * 0.19 + z * 0.23);
    colors[i * 3] = tmpColor.r * grain;
    colors[i * 3 + 1] = tmpColor.g * grain;
    colors[i * 3 + 2] = tmpColor.b * grain;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildStarfieldGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    // Deterministic Fibonacci hemisphere well above ocean/beach horizon
    const theta = i * 2.3999632;
    const u = ((i + 0.5) / STAR_COUNT) * 0.86 + 0.14;
    const r = 240;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    positions[i * 3] = Math.cos(theta) * s * r;
    positions[i * 3 + 1] = u * r + 10;
    positions[i * 3 + 2] = Math.sin(theta) * s * r - 20;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return geo;
}

function GiantSquid({ cx, cy, cz, rx, rz, speed, phase, scale }: (typeof SQUID_SWIM_PATHS)[number]) {
  const rootRef = useRef<THREE.Group>(null);
  const armRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame(({ clock }) => {
    const g = rootRef.current;
    if (!g) return;
    const t = clock.elapsedTime * speed + phase;
    const x = cx + Math.cos(t) * rx;
    const z = cz + Math.sin(t) * rz;
    const y = cy + Math.sin(t * 2.3) * 4.5;
    const dx = -Math.sin(t) * rx * speed;
    const dz = Math.cos(t) * rz * speed;
    g.position.set(x, y, z);
    g.rotation.y = Math.atan2(dx, dz);
    g.rotation.x = Math.sin(t * 2.3) * 0.08;

    for (let i = 0; i < armRefs.current.length; i++) {
      const arm = armRefs.current[i];
      if (!arm) continue;
      arm.rotation.x = Math.sin(clock.elapsedTime * 2.8 + i * 0.9 + phase) * 0.24;
      arm.rotation.y = Math.cos(clock.elapsedTime * 2.2 + i * 1.1) * 0.16;
    }
  });

  return (
    <group ref={rootRef} scale={scale} name="_nocollide_giant_squid">
      {/* Torpedo mantle */}
      <mesh name="_nocollide_squid_mantle" position={[0, 0, -1.8]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[1.15, 7.2, 12]} />
        <meshStandardMaterial color="#a93b4d" roughness={0.38} emissive="#2a0a14" />
      </mesh>
      {/* Arrow tail fin */}
      <mesh
        name="_nocollide_squid_fin"
        position={[0, 0, -5.0]}
        rotation={[0, Math.PI / 4, 0]}
        scale={[1.8, 0.16, 1.8]}
      >
        <boxGeometry args={[1.6, 1, 1.6]} />
        <meshStandardMaterial color="#8f2d3e" roughness={0.42} />
      </mesh>
      {/* Head + glowing deep-sea eyes */}
      <mesh name="_nocollide_squid_head" position={[0, 0, 2.0]}>
        <sphereGeometry args={[1.05, 12, 10]} />
        <meshStandardMaterial color="#963244" roughness={0.4} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} name="_nocollide_squid_eye" position={[side * 0.85, 0.18, 2.15]}>
          <sphereGeometry args={[0.28, 8, 8]} />
          <meshStandardMaterial
            color="#d8f4ff"
            emissive="#5ac8e8"
            emissiveIntensity={0.65}
            roughness={0.15}
          />
        </mesh>
      ))}
      {/* 8 arms + 2 longer feeding tentacles */}
      {Array.from({ length: 8 }, (_, i) => {
        const ang = (i / 8) * Math.PI * 2;
        const isFeeding = i === 1 || i === 5;
        const len = isFeeding ? 7.8 : 4.6;
        return (
          <group
            key={i}
            ref={(el) => {
              armRefs.current[i] = el;
            }}
            position={[Math.cos(ang) * 0.58, Math.sin(ang) * 0.58, 2.6]}
          >
            <mesh name="_nocollide_squid_arm" position={[0, 0, len * 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
              <coneGeometry args={[isFeeding ? 0.18 : 0.24, len, 7]} />
              <meshStandardMaterial color={isFeeding ? '#cf6274' : '#a93b4d'} roughness={0.42} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function FishSchools() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const specs = useMemo(
    () =>
      Array.from({ length: FISH_COUNT }, (_, i) => ({
        school: i % 4,
        cx: ((i % 4) - 1.5) * 34,
        cy: -16 - (i % 4) * 14,
        cz: -55 - (i % 4) * 28,
        radius: 10 + (i % 9) * 1.9,
        yOff: ((i % 7) - 3) * 1.4,
        speed: 0.35 + (i % 5) * 0.08,
        phase: (i * 0.53) % (Math.PI * 2),
        scale: 0.85 + (i % 4) * 0.25,
      })),
    [],
  );

  useFrame(({ clock }) => {
    const inst = meshRef.current;
    if (!inst) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < FISH_COUNT; i++) {
      const f = specs[i]!;
      const ang = t * f.speed + f.phase;
      const x = f.cx + Math.cos(ang) * f.radius;
      const z = f.cz + Math.sin(ang) * f.radius * 0.8;
      const y = f.cy + f.yOff + Math.sin(t * 1.6 + f.phase) * 1.1;
      dummyObj.position.set(x, y, z);
      dummyObj.rotation.set(0, Math.atan2(-Math.sin(ang), Math.cos(ang) * 0.8), 0);
      dummyObj.scale.set(f.scale * 0.45, f.scale * 0.38, f.scale * 1.35);
      dummyObj.updateMatrix();
      inst.setMatrixAt(i, dummyObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, FISH_COUNT]}
      name="_nocollide_fish_school"
      frustumCulled={false}
    >
      <octahedronGeometry args={[0.9, 0]} />
      <meshStandardMaterial color="#8fd8ec" metalness={0.35} roughness={0.28} emissive="#12445c" />
    </instancedMesh>
  );
}

export function MarisWorld({
  busRoot,
  scenario,
  onPosed,
  onReady,
}: {
  busRoot: React.RefObject<THREE.Group | null>;
  scenario: ScenarioConfig;
  onPosed?: (root: THREE.Object3D) => void;
  onReady?: () => void;
}) {
  const gltf = useGLTF(assetUrl(scenario.poseModel!), false, true);
  const interior = useSession((s) => s.zoneId !== 'exterior');
  const { scene: threeScene, camera } = useThree();
  const root = useMemo(() => clone(gltf.scene), [gltf.scene]);
  const rig = useMemo(() => {
    const mixer = new THREE.AnimationMixer(root);
    const actions = new Map(gltf.animations.map((clip) => [clip.name, mixer.clipAction(clip)]));
    return {
      mixer,
      actions,
      active: null as THREE.AnimationAction | null,
      tip: root.getObjectByName('uvula_02'),
      body: root.getObjectByName('_maris_body') as THREE.Mesh,
      point: new THREE.Vector3(),
      swing: 0,
      speed: 0,
    };
  }, [root, gltf.animations]);
  const marisGroupRef = useRef<THREE.Group>(null);
  const eyelidsRef = useRef<THREE.Object3D | null>(null);
  const wetLayersRef = useRef<WetSkin[]>([]);
  const wetnessRef = useRef(scenario.id === 'clinic' ? 0.08 : 0.2);
  const lastJumpNonceRef = useRef(marisRoutineStore.getState().jumpNonce);

  const terrainGeo = useMemo(() => buildBeachSeabedGeometry(), []);
  const starGeo = useMemo(() => buildStarfieldGeometry(), []);
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const moonRef = useRef<THREE.Mesh>(null);
  const starPointsRef = useRef<THREE.Points>(null);
  const sonarRingRef = useRef<THREE.Mesh>(null);

  const isWholeDay = scenario.id === 'whole_day';
  const isClinic = scenario.id === 'clinic';

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      starGeo.dispose();
    };
  }, [terrainGeo, starGeo]);

  useLayoutEffect(() => {
    const group = marisGroupRef.current;
    if (!group) return;

    // Reset routine on scenario mount
    if (isWholeDay) {
      marisRoutineStore.getState().reset();
    }

    const wetLayers: WetSkin[] = [];
    const seenMats = new Set<THREE.MeshStandardMaterial>();
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      // Moving Maris in whole_day must not bake static ghost walls at her starting beach location
      if (isWholeDay || m.name !== '_maris_body') {
        m.userData.noCollide = true;
      } else {
        m.userData.noCollide = false;
      }
      if (m.name === '_maris_eyelids') {
        eyelidsRef.current = m;
        m.visible = false;
        return;
      }
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const cloned = mats.map((src) => {
        const std = src as THREE.MeshStandardMaterial;
        if (!std || !std.isMeshStandardMaterial) return src;
        if (seenMats.has(std)) return std;
        const priv = std.clone();
        seenMats.add(priv);
        wetLayers.push(applyWetSkin(priv, wetnessRef.current));
        return priv;
      });
      m.material = Array.isArray(m.material) ? cloned : cloned[0]!;
    });
    wetLayersRef.current = wetLayers;

    // Apply initial pose transform immediately so collision BVH & skeleton anchors start aligned
    group.rotation.order = 'YXZ';
    if (isClinic) {
      group.position.set(0, 6.2, 88);
      group.rotation.set(-Math.PI / 2, 0, 0);
    } else {
      const s = sampleMarisRoutine(marisRoutineStore.getState().hour);
      group.position.set(s.position[0], s.position[1], s.position[2]);
      group.rotation.set(s.rotation[0], s.rotation[1], s.rotation[2]);
    }
    // Bake static clinical collision in the resting pose, not the closed bind pose.
    if (isClinic) {
      const action = rig.actions.get('pose_clinic');
      if (action) {
        action.play();
        rig.mixer.update(0);
        rig.active = action;
      }
    }
    group.updateMatrixWorld(true);
    onPosed?.(group);
    onReady?.();
  }, [root, isWholeDay, isClinic, onPosed, onReady, rig]);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.08);
    const session = useSession.getState();
    const zoneId = session.zoneId;
    const paused = session.paused || session.photoMode;
    const group = marisGroupRef.current;

    if (isWholeDay && !paused && zoneId === 'exterior') {
      marisRoutineStore.getState().step(dt);
    }

    const routineState = marisRoutineStore.getState();
    const jumped = isWholeDay && routineState.jumpNonce !== lastJumpNonceRef.current;
    if (jumped) lastJumpNonceRef.current = routineState.jumpNonce;

    const routine = isWholeDay
      ? sampleMarisRoutine(routineState.hour)
      : {
          phase: 'beach_relax' as const,
          activity: 'beach_relax' as const,
          animClip: 'pose_beach_relax' as const,
          walking: false,
          label: 'Clinical Beach',
          hour: 11.5,
          clockLabel: '11:30',
          sunElevation: 0.9,
          skyColor: '#82cdf5',
          fogColor: '#a6dbf8',
          sunColor: '#fff2d8',
          sunIntensity: 1.75,
          hemiSky: '#fff5e4',
          hemiGround: '#4c718a',
          hemiIntensity: 0.92,
          starOpacity: 0,
          heartRateBpm: scenario.heartRateBpm ?? 16,
          breathsPerMinute: scenario.breathsPerMinute ?? 3,
          submerged: false,
          eyesClosed: false,
          position: [0, 6.2, 88] as [number, number, number],
          rotation: [-Math.PI / 2, 0, 0] as [number, number, number],
          huntPulse: 0,
        };

    // Update Maris transform + gait/breathing/swim micro-motion + wetness + blinking
    if (group) {
      const t = clock.elapsedTime;
      const breathWave = Math.sin((t * Math.max(1, routine.breathsPerMinute) * Math.PI * 2) / 60);
      const yLift = routine.walking
        ? Math.abs(Math.sin((t * Math.PI * 2) / 2.4)) * 0.35
        : routine.submerged
          ? Math.sin(t * 1.4) * 0.65
          : breathWave * 0.14;
      group.rotation.order = 'YXZ';
      group.position.set(routine.position[0], routine.position[1] + yLift, routine.position[2]);
      group.rotation.set(
        routine.rotation[0] + (routine.submerged && !routine.walking ? Math.sin(t * 2.1) * 0.035 : 0),
        routine.rotation[1],
        routine.rotation[2] + (routine.submerged && !routine.walking ? Math.cos(t * 1.5) * 0.04 : 0),
      );
      group.updateMatrixWorld(true);
    }

    const action = rig.actions.get(isClinic ? 'pose_clinic' : routine.animClip);
    if (action && action !== rig.active) {
      rig.active?.fadeOut(0.45);
      action.reset().fadeIn(0.45).play();
      rig.active = action;
    }
    if (!paused && !interior) {
      rig.mixer.update(dt);
      if (rig.tip && busRoot.current) {
        const p = rig.tip.worldToLocal(rig.point.copy(busRoot.current.position));
        const force = p.length() < 0.52 ? -Math.sign(p.x || 0.01) * 24 : 0;
        rig.speed += (force - 36 * rig.swing - 5 * rig.speed) * dt;
        rig.swing = THREE.MathUtils.clamp(rig.swing + rig.speed * dt, -0.72, 0.72);
        rig.tip.rotation.z = rig.swing;
      }
    }
    if (eyelidsRef.current) {
      const blinkCycle = clock.elapsedTime % 4.6;
      const blinking = blinkCycle >= 4.32 && blinkCycle <= 4.48;
      eyelidsRef.current.visible = routine.eyesClosed || blinking;
      const lidWeights = (eyelidsRef.current as THREE.Mesh).morphTargetInfluences;
      if (lidWeights) lidWeights[0] = eyelidsRef.current.visible ? 1 : 0;
      const influences = rig.body.morphTargetInfluences;
      if (influences) influences[2] = eyelidsRef.current.visible ? 1 : 0;
    }

    wetnessRef.current = jumped
      ? routine.submerged
        ? 1
        : 0.14
      : stepWetness(wetnessRef.current, dt, routine.submerged);
    for (const layer of wetLayersRef.current) {
      layer.uniform.value = wetnessRef.current;
    }

    // Sonar pulse visual in ocean_hunt
    if (sonarRingRef.current && group) {
      if (routine.huntPulse > 0.02) {
        sonarRingRef.current.visible = true;
        const p = 1 - routine.huntPulse;
        const scale = 2 + p * 32;
        sonarRingRef.current.scale.set(scale, scale, 1);
        const mat = sonarRingRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = routine.huntPulse * 0.55;
      } else {
        sonarRingRef.current.visible = false;
      }
    }

    // Day/night sky + underwater lighting blend (only outside interior zones)
    if (zoneId === 'exterior') {
      const depth = Math.max(0, -camera.position.y);
      const uwBlend = THREE.MathUtils.clamp(depth / 6, 0, 1);
      const deepBlend = THREE.MathUtils.clamp((depth - 20) / 70, 0, 1);

      tmpSky.set(routine.skyColor);
      tmpFog.set(routine.fogColor);
      tmpColor.copy(tmpUwBg).lerp(tmpDeepBg, deepBlend);
      tmpSky.lerp(tmpColor, uwBlend);
      tmpFog.lerp(tmpColor, uwBlend);

      if (threeScene.background instanceof THREE.Color) {
        threeScene.background.copy(tmpSky);
      } else {
        threeScene.background = tmpSky.clone();
      }
      const fog = threeScene.fog as THREE.Fog | null;
      if (fog && fog.isFog) {
        fog.color.copy(tmpFog);
        fog.near = THREE.MathUtils.lerp(180, 12, uwBlend);
        fog.far = THREE.MathUtils.lerp(560, 170, uwBlend);
      }

      if (sunLightRef.current) {
        sunLightRef.current.color.set(routine.sunColor).lerp(tmpColor, uwBlend * 0.65);
        sunLightRef.current.intensity = routine.sunIntensity * (1 - uwBlend * 0.55);
        const sunAng = ((routine.hour - 6.5) / 24) * Math.PI * 2;
        sunLightRef.current.position.set(Math.cos(sunAng) * 140, Math.max(22, Math.sin(sunAng) * 160), 60);
      }
      if (hemiLightRef.current) {
        hemiLightRef.current.color.set(routine.hemiSky);
        hemiLightRef.current.groundColor.set(routine.hemiGround);
        hemiLightRef.current.intensity = routine.hemiIntensity + uwBlend * 0.74;
        if (routine.eyesClosed) {
          hemiLightRef.current.color.set('#93ade6');
          hemiLightRef.current.groundColor.set('#637c99');
        }
      }
      if (starPointsRef.current) {
        const starMat = starPointsRef.current.material as THREE.PointsMaterial;
        const opacity = routine.starOpacity * (1 - uwBlend);
        starPointsRef.current.visible = opacity > 0.02;
        starMat.opacity = opacity;
      }
      if (moonRef.current) {
        const opacity = routine.starOpacity * (1 - uwBlend);
        moonRef.current.visible = opacity > 0.02;
        const mat = moonRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = opacity;
      }
    }
  });

  return (
    <group>
      {/* Dynamic day/night sky & underwater ocean fog driven live in useFrame */}
      {!interior && <fog attach="fog" args={['#9fd4f6', 180, 560]} />}
      <directionalLight position={[-48, -22, -80]} color="#9fd7ff" intensity={0.72} />
      <hemisphereLight ref={hemiLightRef} args={['#fff4e0', '#52738c', 0.92]} />
      <directionalLight ref={sunLightRef} position={[70, 130, 80]} intensity={1.75} color="#fff0cf" />

      {/* Coastal beach + deep ocean seabed terrain (collidable so the bus stays above sand/seafloor) */}
      <mesh name="_maris_beach_terrain" geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.9} metalness={0.02} />
      </mesh>

      {/* Ocean water surface at y = 0 (non-collidable so the bus dives straight underwater) */}
      <mesh name="_nocollide_ocean_surface" position={[0, 0, -145]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[560, 290, 1, 1]} />
        <meshStandardMaterial
          color="#1f8aa8"
          roughness={0.14}
          metalness={0.1}
          transparent
          opacity={0.54}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Deep-ocean marine life + night sky elements (only in Whole Day with Maris, never empty clinic beach) */}
      {isWholeDay && (
        <>
          <FishSchools />
          {SQUID_SWIM_PATHS.map((sq, idx) => (
            <GiantSquid key={idx} {...sq} />
          ))}
          <points ref={starPointsRef} geometry={starGeo} name="_nocollide_stars" frustumCulled={false}>
            <pointsMaterial
              color="#e6f2ff"
              size={1.6}
              sizeAttenuation
              transparent
              opacity={0}
              depthWrite={false}
            />
          </points>
          <mesh ref={moonRef} position={[-145, 68, -105]} name="_nocollide_moon" visible={false}>
            <sphereGeometry args={[9, 18, 14]} />
            <meshBasicMaterial color="#f5f8ff" transparent opacity={0} />
          </mesh>
        </>
      )}

      {/* Maris 50 m model + articulated skeleton + echolocation pulse ring */}
      <group ref={marisGroupRef} name="maris_body_root">
        <primitive object={root} dispose={null} />
        {isWholeDay && (
          <mesh
            ref={sonarRingRef}
            name="_nocollide_echolocation_pulse"
            position={[0, 46, 12.5]}
            visible={false}
          >
            <ringGeometry args={[0.82, 1.0, 28]} />
            <meshBasicMaterial
              color="#6ce8ff"
              transparent
              opacity={0}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}
