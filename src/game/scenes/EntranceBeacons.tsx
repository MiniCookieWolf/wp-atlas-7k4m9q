import {marisRoutineStore,sampleMarisRoutine} from '../systems/marisRoutine';
// Renders entrance beacons ONLY when the user holds SCAN / F, flashing brightly then smoothly fading to invisible.
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ClassmateConfig, ScenarioId, ZoneEntrance } from '../../data/types';
import { useSession } from '../../state';
import { entrancesOf, resolveEntrancePosition, type BoneLookup } from '../systems/zones';

const SPARKLE_COUNT = 12;
const HIGHLIGHT_DURATION_S = 6.5;
const FADE_OUT_S = 2.8;
const posTmp = new THREE.Vector3();

interface BeaconProps {
  entrance: ZoneEntrance;
  pulseStart: React.RefObject<number>;
  characterBones?: React.RefObject<BoneLookup>;
}

function PortalBeacon({ entrance, pulseStart, characterBones }: BeaconProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const pingRef = useRef<THREE.Mesh>(null);
  const sparklesRef = useRef<THREE.InstancedMesh>(null);
  const camera = useThree((s) => s.camera);

  const ringGeo = useMemo(() => new THREE.RingGeometry(0.68, 0.96, 32), []);
  const pingGeo = useMemo(() => new THREE.RingGeometry(0.84, 1.0, 32), []);
  const moteGeo = useMemo(() => new THREE.OctahedronGeometry(0.085, 0), []);

  const ringMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#56dfcf',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );

  const pingMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffd166',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );

  const moteMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffe28a',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const moteSeeds = useMemo(
    () =>
      Array.from({ length: SPARKLE_COUNT }, (_, i) => ({
        angle: (i / SPARKLE_COUNT) * Math.PI * 2,
        radial: 0.72 + (i % 3) * 0.24,
        speed: 1.15 + (i % 4) * 0.28,
        bobAmp: 0.18 + (i % 3) * 0.08,
        phase: i * 1.37,
      })),
    [],
  );

  useEffect(() => {
    if (ringRef.current) ringRef.current.userData.noCollide = true;
    if (pingRef.current) pingRef.current.userData.noCollide = true;
    if (sparklesRef.current) sparklesRef.current.userData.noCollide = true;
    return () => {
      ringGeo.dispose();
      pingGeo.dispose();
      moteGeo.dispose();
      ringMat.dispose();
      pingMat.dispose();
      moteMat.dispose();
    };
  }, [ringGeo, pingGeo, moteGeo, ringMat, pingMat, moteMat]);

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;
    const t = clock.elapsedTime;
    const sincePulse = pulseStart.current >= 0 ? t - pulseStart.current : Infinity;
    const active = sincePulse >= 0 && sincePulse < HIGHLIGHT_DURATION_S;

    if (!active) {
      g.visible = false;
      ringMat.opacity = 0;
      pingMat.opacity = 0;
      moteMat.opacity = 0;
      return;
    }

    g.visible = true;
    if (entrance.bone && characterBones?.current) {
      g.position.copy(resolveEntrancePosition(entrance, characterBones.current, posTmp));
    }
    const fadeIn = Math.min(1, sincePulse / 0.18);
    const fadeOut = Math.min(1, Math.max(0, (HIGHLIGHT_DURATION_S - sincePulse) / FADE_OUT_S));
    const envelope = fadeIn * fadeOut * fadeOut;

    if (ringRef.current) {
      ringRef.current.quaternion.copy(camera.quaternion);
      ringRef.current.scale.setScalar(1 + 0.14 * Math.sin(t * 5.2));
      ringMat.opacity = 0.85 * envelope;
    }

    if (pingRef.current) {
      pingRef.current.quaternion.copy(camera.quaternion);
      if (sincePulse < 1.35) {
        const p = sincePulse / 1.35;
        pingRef.current.visible = true;
        pingRef.current.scale.setScalar(0.7 + p * 1.9);
        pingMat.opacity = (1 - p) * 0.9 * fadeOut;
      } else {
        pingRef.current.visible = false;
        pingMat.opacity = 0;
      }
    }

    if (sparklesRef.current) {
      const m = sparklesRef.current;
      moteMat.opacity = 0.92 * envelope;
      for (let i = 0; i < SPARKLE_COUNT; i += 1) {
        const s = moteSeeds[i]!;
        const ang = s.angle + t * s.speed * 1.45;
        const r = s.radial * (0.95 + 0.18 * Math.sin(t * 4.5 + s.phase));
        const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 8.5 + s.phase));
        const baseScale = 1.25 * (0.4 + 0.6 * fadeOut);
        dummy.position.set(
          Math.cos(ang) * r,
          Math.sin(t * 2.4 + s.phase) * s.bobAmp,
          Math.sin(ang) * r,
        );
        dummy.rotation.set(t * 2.1 + s.phase, t * 1.7, 0);
        dummy.scale.setScalar(baseScale * twinkle);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={groupRef} position={entrance.position} scale={entrance.radius} visible={false}>
      <mesh ref={ringRef} geometry={ringGeo} material={ringMat} renderOrder={4} />
      <mesh ref={pingRef} geometry={pingGeo} material={pingMat} renderOrder={4} visible={false} />
      <instancedMesh
        ref={sparklesRef}
        args={[moteGeo, moteMat, SPARKLE_COUNT]}
        renderOrder={5}
        frustumCulled={false}
      />
    </group>
  );
}

export function EntranceBeacons({
  config,
  scenarioId,
  zoneId,
  characterBones,
}: {
  config: ClassmateConfig | null;
  scenarioId: ScenarioId;
  zoneId: string;
  characterBones?: React.RefObject<BoneLookup>;
}) {
  const uiHidden = useSession((s) => s.uiHidden);
  const photoMode = useSession((s) => s.photoMode);
  const pulseStart = useRef<number>(-100);
  const triggerQueued = useRef(false);

  useEffect(() => {
    return useSession.subscribe((s, prev) => {
      if (s.entrancePulseCount !== prev.entrancePulseCount) {
        triggerQueued.current = true;
      }
    });
  }, []);

  useFrame(({ clock }) => {
    if (triggerQueued.current) {
      triggerQueued.current = false;
      pulseStart.current = clock.elapsedTime;
    }
  });

  const dive=marisRoutineStore(s=>config?.id==='maris' && scenarioId==='whole_day' && sampleMarisRoutine(s.hour).submerged);
  const entrances = useMemo(() => {
    void dive;
    if (!config) return [];
    return entrancesOf(config, scenarioId, zoneId).filter(
      (en) => en.to === 'exterior' || config.zones.some((z) => z.id === en.to),
    );
  }, [config, scenarioId, zoneId,dive]);

  if (uiHidden || photoMode || entrances.length === 0) return null;

  return (
    <group name="entrance_beacons">
      {entrances.map((entrance) => (
        <PortalBeacon key={`${zoneId}:${entrance.id}`} entrance={entrance} pulseStart={pulseStart} characterBones={characterBones} />
      ))}
    </group>
  );
}
