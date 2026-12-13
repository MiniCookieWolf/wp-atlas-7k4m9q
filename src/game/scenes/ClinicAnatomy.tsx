import { Suspense, useMemo, useRef, type RefObject } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Group, Vector3 } from 'three';
import { assetUrl } from '../../data/loader';
import type { ZoneEntrance } from '../../data/types';
import { useSettings } from '../../state';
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
    resolveEntrancePosition(anchor, bones.current, root.position);
    if (other) {
      resolveEntrancePosition(other, bones.current, delta).sub(root.position);
      root.position.addScaledVector(delta, 0.5);
      root.scale.y = delta.length() / 0.046;
      root.rotation.x = Math.atan2(-delta.z, -delta.y);
      root.scale.x = -1;
    } else {
      root.rotation.x = -Math.PI / 2;
      root.scale.set(0.89, 0.89, 0.78);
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
