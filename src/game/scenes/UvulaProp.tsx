// Swinging animated uvula prop (soft-palate pendant) driven by breathing airflow + live Omnibus collision physics.
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { useSession } from '../../state';
import { busRadius } from '../systems/busScale';
import { createUvulaState, stepUvulaPhysics } from '../systems/uvulaPhysics';

const downVec = new THREE.Vector3();
const fwdVec = new THREE.Vector3();
const rightVec = new THREE.Vector3();
const anchorWorld = new THREE.Vector3();
const busVel = new THREE.Vector3();

function buildUvulaGeometry(length: number, tipRadius: number): THREE.LatheGeometry {
  // Lathe revolves around +Y from y=0 upward; flip downward (-Y) along negative height!
  const pts: THREE.Vector2[] = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = base root (palate), 1 = rounded tip
    const y = -t * length;
    let r: number;
    if (t < 0.25) {
      // Flared soft-palate mucosal fold transitioning into narrow neck
      r = tipRadius * (1.28 - 0.52 * (t / 0.25));
    } else if (t < 0.8) {
      // Gentle plump teardrop swell
      const u = (t - 0.25) / 0.55;
      r = tipRadius * (0.76 + 0.26 * Math.sin(u * Math.PI * 0.85));
    } else {
      // Rounded hemispherical tip closing at r = 0
      const u = (t - 0.8) / 0.2;
      r = tipRadius * 0.92 * Math.cos(u * Math.PI * 0.5);
    }
    pts.push(new THREE.Vector2(Math.max(0, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

export function UvulaProp({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  length,
  tipRadius,
  breathsPerMinute = 14,
  busRoot,
  unitScale = 1,
  syncBone,
  boneLocalOffset,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  length: number;
  tipRadius: number;
  breathsPerMinute?: number;
  busRoot?: RefObject<THREE.Group | null>;
  /** Real metres per zone unit (1 on exterior, 0.016 in mouth zone). */
  unitScale?: number;
  /** Optional skeleton bone whose world matrix drives this uvula's base anchor (exterior maw). */
  syncBone?: RefObject<THREE.Object3D | null>;
  boneLocalOffset?: [number, number, number];
}) {
  const anchorRef = useRef<THREE.Group>(null);
  const swingRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const phys = useRef(createUvulaState());
  const prevBus = useRef<THREE.Vector3 | null>(null);

  const geometry = useMemo(() => buildUvulaGeometry(length, tipRadius), [length, tipRadius]);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#df6b77',
        roughness: 0.22,
        metalness: 0.02,
      }),
    [],
  );

  useEffect(() => {
    if (meshRef.current) {
      meshRef.current.userData.noCollide = true;
    }
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const anchor = anchorRef.current;
    const swing = swingRef.current;
    if (!anchor || !swing) return;

    const bone = syncBone?.current;
    if (bone) {
      bone.updateWorldMatrix(true, false);
      if (boneLocalOffset) {
        anchor.position.set(boneLocalOffset[0], boneLocalOffset[1], boneLocalOffset[2]).applyMatrix4(bone.matrixWorld);
      } else {
        anchor.position.setFromMatrixPosition(bone.matrixWorld);
      }
      anchor.quaternion.setFromRotationMatrix(bone.matrixWorld);
    }
    anchor.updateWorldMatrix(true, false);
    anchorWorld.setFromMatrixPosition(anchor.matrixWorld);
    downVec.set(0, -1, 0).transformDirection(anchor.matrixWorld).normalize();
    fwdVec.set(0, 0, 1).transformDirection(anchor.matrixWorld).normalize();
    rightVec.set(1, 0, 0).transformDirection(anchor.matrixWorld).normalize();

    const b = busRoot?.current;
    let bPos: THREE.Vector3 | null = null;
    let bRad = 0;
    if (b) {
      bPos = b.position;
      bRad = busRadius(useSession.getState().busScale) / Math.max(unitScale, 1e-4);
      if (prevBus.current && dt > 1e-5) {
        busVel.subVectors(b.position, prevBus.current).divideScalar(dt);
      } else {
        busVel.set(0, 0, 0);
      }
      if (!prevBus.current) prevBus.current = b.position.clone();
      else prevBus.current.copy(b.position);
    }

    const st = stepUvulaPhysics(phys.current, {
      dt,
      elapsedTime: clock.elapsedTime,
      breathsPerMinute,
      anchorWorld,
      downAxisWorld: downVec,
      forwardAxisWorld: fwdVec,
      rightAxisWorld: rightVec,
      length,
      tipRadius,
      busPos: bPos,
      busRadius: bRad,
      busVel,
    });

    // Pitch rotates around +X axis so -Y tip swings toward +Z/-Z; roll rotates around +Z so -Y tip swings +/-X.
    swing.rotation.set(-st.pitch, 0, st.roll);
  });

  return (
    <group ref={anchorRef} position={position} rotation={rotation}>
      <group ref={swingRef}>
        <mesh ref={meshRef} name="uvula" geometry={geometry} material={material} castShadow receiveShadow />
      </group>
    </group>
  );
}
