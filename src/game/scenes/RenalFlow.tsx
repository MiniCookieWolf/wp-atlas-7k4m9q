import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef, type RefObject } from 'react';
import * as T from 'three';
import { useSession } from '../../state';
import { tracks, pointOn, renalMotion, wave } from '../systems/renalMotion';
import type { CollisionWorld } from '../systems/collision';
const dummy = new T.Object3D(),
  pos = new T.Vector3();
const ignore = () => {};
export function RenalFlow({
  id,
  scene,
  collision,
  bus,
}: {
  id: 'renal_vessels' | 'nephron' | 'urinary';
  scene: T.Object3D;
  collision: CollisionWorld;
  bus: RefObject<T.Group | null>;
}) {
  const particles = useRef<T.InstancedMesh>(null),
    water = useRef<T.Mesh>(null),
    liquid = useRef<T.Mesh>(null);
  const motion = useRef<ReturnType<typeof renalMotion> | null>(null);
  const clock = useRef(0),
    last = useRef(-1),
    fill = useRef(0.24),
    open = useRef(0);
  const blood = id === 'renal_vessels',
    large = id === 'urinary';
  useLayoutEffect(() => {
    if (!large) return;
    const handle = renalMotion(scene, () => collision.refit());
    motion.current = handle;
    return () => {
      handle.dispose();
      motion.current = null;
    };
  }, [large, scene, collision]);
  useFrame((_, dt) => {
    const s = useSession.getState(),
      m = particles.current;
    if (s.paused || s.photoMode || !m) return;
    const t = (clock.current += Math.min(dt, 0.08));
    if (large) {
      const y = bus.current?.position.y ?? 0;
      open.current = T.MathUtils.damp(open.current, y < -8 ? 1 : 0, 3, dt);
      fill.current = T.MathUtils.clamp(fill.current + dt * (0.009 - 0.16 * open.current), 0.045, 0.91);
      if (t - last.current > 0.08) {
        motion.current?.update(t, fill.current, open.current);
        last.current = t;
      }
      const level = -9 + fill.current * 16,
        r = Math.sqrt(1 - (level / 10) ** 2);
      if (water.current) {
        water.current.position.y = level + 0.024 * Math.sin(t * 2);
        water.current.scale.set(10.35 * r, 9.58 * r, 1);
      }
      if (liquid.current) {
        liquid.current.position.y = (level - 9.75) / 2;
        liquid.current.scale.set(9 * r, (level + 9.75) / 2, 8.5 * r);
      }
    }
    for (let i = 0; i < m.count; i++) {
      const q = (i * 0.61803399 + t * (blood ? 0.089 : large ? 0.06667 : 0.035)) % 1;
      let size = blood ? 0.048 : large ? 0.038 : 0.032;
      if (large && i < 40) {
        const right = i % 2 === 1,
          age = wave(t, right);
        const f = (age - 0.9) * 10 + (i % 20) * 0.023;
        const start = (right ? tracks.contralateral : tracks.urinary).at(-1)!;
        pos.copy(start);
        pos.x *= 1 - f * 0.64;
        pos.y -= f * 2.9 + f * f;
        pos.z += f * 5;
        size = f < 0 || f > 1 ? 0 : 0.072 - 0.023 * f;
      } else if (large && i < 72) {
        pointOn(tracks.outlet, q, pos);
        size *= open.current;
      } else {
        const path = large && i % 2 ? tracks.contralateral : tracks[id];
        // Cells slow down at the tuft and turn away before the filter.
        const f = blood
          ? q < 0.66
            ? q * 1.22
            : 0.8052 + 0.17 * Math.sin((((q - 0.66) / 0.34) * Math.PI) / 1.57)
          : q;
        pointOn(path, f, pos);
      }
      pos.x += 0.135 * Math.sin(i * 7 + t * 1.2);
      pos.z += 0.098 * Math.cos(i * 11 + t);
      dummy.position.copy(pos);
      dummy.rotation.set(t + i, i * 0.23, t * 0.34);
      dummy.scale.set(size, blood ? size * 0.38 : size, size);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, -1);
  return (
    <>
      {large && <pointLight position={[0, 3, 1]} intensity={47} distance={19} color="#ffedcb" />}
      <instancedMesh
        name="_nocollide_flow"
        raycast={ignore}
        ref={particles}
        args={[undefined, undefined, large ? 250 : blood ? 74 : 100]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 10, 6]} />
        <meshStandardMaterial
          color={blood ? '#d92743' : '#ffe8a2'}
          emissive={blood ? '#5e0712' : '#8c5b19'}
          transparent={!blood}
          opacity={blood ? 1 : 0.69}
          depthWrite={blood}
        />
      </instancedMesh>
      {large && (
        <>
          <mesh name="_nocollide_surface" raycast={ignore} ref={water} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1, 72]} />
            <meshStandardMaterial
              color="#ffd367"
              transparent
              opacity={0.38}
              roughness={0.2}
              side={T.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh name="_nocollide_volume" raycast={ignore} ref={liquid}>
            <sphereGeometry args={[1, 40, 22]} />
            <meshBasicMaterial
              color="#e7ae39"
              transparent
              opacity={0.13}
              side={T.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </>
      )}
    </>
  );
}
