import { Suspense, useMemo, useRef, type RefObject } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Group, Vector3 } from 'three';
import { assetUrl } from '../../data/loader';
import type { ZoneEntrance } from '../../data/types';
import { useSettings } from '../../state';
import { bindSurfaceVertex, sampleSurfaceBinding, type SurfaceBinding } from '../systems/clinicSurface';
import { resolveEntrancePosition, type BoneLookup } from '../systems/zones';

interface Props {
  entrances: ZoneEntrance[];
  bones: RefObject<BoneLookup>;
}

// Visual teaching sections live outside the collision group. The ship can still
// use each aperture with either layer disabled, including in clean view.
function Section({
  entrance,
  other,
  bones,
  mirrored = false,
}: {
  entrance: ZoneEntrance;
  other?: ZoneEntrance;
  bones: Props['bones'];
  mirrored?: boolean;
}) {
  const ref = useRef<Group>(null);
  const { scene } = useGLTF(assetUrl('models/linda/zones/clinic_' + (other ? 'pelvis' : 'mammary') + '.glb'));
  const model = useMemo(() => scene.clone(), [scene]);
  const delta = useMemo(() => new Vector3(), []);
  const tmpPos = useMemo(() => new Vector3(), []);
  const bindingRef = useRef<SurfaceBinding | null>(null);
  const anchor = useMemo(
    () =>
      mirrored && entrance.boneOffset
        ? {
            ...entrance,
            boneOffset: [-entrance.boneOffset[0], entrance.boneOffset[1], entrance.boneOffset[2]] as [
              number,
              number,
              number,
            ],
          }
        : entrance,
    [entrance, mirrored],
  );
  useFrame(() => {
    const root = ref.current;
    if (!root) return;
    if (other) {
      resolveEntrancePosition(anchor, bones.current, root.position);
      resolveEntrancePosition(other, bones.current, delta).sub(root.position);
      root.position.addScaledVector(delta, 0.5);
      root.scale.y = delta.length() / 0.046;
      root.rotation.x = Math.atan2(-delta.z, -delta.y);
      root.scale.x = -1;
    } else {
      const chestKey = anchor.bone?.toLowerCase().replace(/[^a-z0-9]/g, '');
      const chestBone = chestKey ? bones.current?.get(chestKey) : undefined;
      if (chestBone && bindingRef.current?.chestBone !== chestBone) {
        resolveEntrancePosition(anchor, bones.current, tmpPos);
        bindingRef.current = bindSurfaceVertex(chestBone, tmpPos);
      }
      if (bindingRef.current && sampleSurfaceBinding(bindingRef.current, root.position, root.quaternion, 0.0004)) {
        root.scale.set(1, 1, 1);
      } else {
        resolveEntrancePosition(anchor, bones.current, root.position);
        root.rotation.set(-Math.PI / 2, 0, 0);
        root.scale.set(1, 1, 1);
      }
    }
  });
  return (
    <group ref={ref} name={other ? 'clinic_pelvis' : mirrored ? 'clinic_pair' : 'clinic_duct'}>
      <primitive object={model} dispose={null} />
    </group>
  );
}

export function ClinicAnatomy({ entrances, bones }: Props) {
  const pelvic = useSettings((s) => s.clinicPelvis);
  const glands = useSettings((s) => s.clinicMammary);
  const u = entrances.find((e) => e.to === 'urinary'),
    v = entrances.find((e) => e.to === 'reproductive_tract'),
    m = entrances.find((e) => e.to === 'mammary');
  return (
    <Suspense fallback={null}>
      {pelvic && u && v && <Section entrance={u} other={v} bones={bones} />}
      {glands && m && (
        <>
          <Section entrance={m} bones={bones} />
          <Section entrance={m} bones={bones} mirrored />
        </>
      )}
    </Suspense>
  );
}
