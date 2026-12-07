// Renders sparkly highlight beacons at active zone entrances (pulsing brightly for 10s whenever SCAN is pressed).
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ClassmateConfig, ScenarioId, ZoneEntrance } from '../../data/types';
import { useSession } from '../../state';
import { entrancesOf } from '../systems/zones';

const SPARKLE_COUNT = 12;
const HIGHLIGHT_DURATION_S = 10;

interface BeaconProps {
  entrance: ZoneEntrance;
  pulseStart: React.RefObject<number>;
}

function PortalBeacon({ entrance, pulseStart }: BeaconProps) {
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
        opacity: 0.16,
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
        opacity: 0.35,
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
    const t = clock.elapsedTime;
    const sinceScan = pulseStart.current >= 0 ? t - pulseStart.current : Infinity;
    const active = sinceScan >= 0 && sinceScan < HIGHLIGHT_DURATION_S;
    const fade = active ? Math.min(1, (HIGHLIGHT_DURATION_S - sinceScan) / 1.8) : 0;

    if (ringRef.current) {
      ringRef.current.quaternion.copy(camera.quaternion);
      const pulse = active ? 1 + 0.14 * Math.sin(t * 5.2) : 1 + 0.04 * Math.sin(t * 2.0);
      ringRef.current.scale.setScalar(pulse);
      ringMat.opacity = active ? 0.28 + 0.56 * fade : 0.14;
      ringMat.color.set(active ? '#56dfcf' : '#7ae7db');
    }

    if (pingRef.current) {
      pingRef.current.quaternion.copy(camera.quaternion);
      if (active && sinceScan < 1.35) {
        const p = sinceScan / 1.35;
        pingRef.current.visible = true;
        pingRef.current.scale.setScalar(0.7 + p * 1.9);
        pingMat.opacity = (1 - p) * 0.9;
      } else {
        pingRef.current.visible = false;
        pingMat.opacity = 0;
      }
    }

    if (sparklesRef.current) {
      const m = sparklesRef.current;
      moteMat.opacity = active ? 0.35 + 0.65 * fade : 0.22;
      for (let i = 0; i < SPARKLE_COUNT; i += 1) {
        const s = moteSeeds[i]!;
        const ang = s.angle + t * s.speed * (active ? 1.45 : 0.55);
        const r = s.radial * (active ? 0.95 + 0.18 * Math.sin(t * 4.5 + s.phase) : 0.85);
        const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * (active ? 8.5 : 3.2) + s.phase));
        const baseScale = active ? 1.25 * (0.65 + 0.35 * fade) : 0.48;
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
    <group ref={groupRef} position={entrance.position} scale={entrance.radius}>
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
}: {
  config: ClassmateConfig | null;
  scenarioId: ScenarioId;
  zoneId: string;
}) {
  const uiHidden = useSession((s) => s.uiHidden);
  const pulseStart = useRef<number>(-100);
  const triggerQueued = useRef(false);

  useEffect(() => {
    return useSession.subscribe((s, prev) => {
      if (s.scanRequest !== prev.scanRequest) {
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

  const entrances = useMemo(() => {
    if (!config) return [];
    return entrancesOf(config, scenarioId, zoneId).filter(
      (en) => en.to === 'exterior' || config.zones.some((z) => z.id === en.to),
    );
  }, [config, scenarioId, zoneId]);

  if (uiHidden || entrances.length === 0) return null;

  return (
    <group name="entrance_beacons">
      {entrances.map((entrance) => (
        <PortalBeacon key={`${zoneId}:${entrance.id}`} entrance={entrance} pulseStart={pulseStart} />
      ))}
    </group>
  );
}
