import { useMemo, type RefObject } from 'react';
import { Group, Object3D, Quaternion, Shape, Vector3, MathUtils } from 'three';
import type { MealFrame } from '../systems/lindaMeal';

function turnTo(joint: Object3D, child: Object3D, target: Vector3) {
  const parent = joint.parent!.getWorldQuaternion(new Quaternion());
  const origin = joint.getWorldPosition(new Vector3());
  const from = child.getWorldPosition(new Vector3()).sub(origin).normalize();
  const turn = new Quaternion().setFromUnitVectors(from, target.clone().sub(origin).normalize());
  joint.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
  joint.updateWorldMatrix(false, true);
}

// Linda's mitten-like paw has one hand joint and no separate finger bones.
// Keep the palm offset measured in pose_cafeteria, solving back from the moving muzzle.
export function sandwichGrip(root: Object3D) {
  const arm = root.getObjectByName('upper_armR'),
    lower = root.getObjectByName('forearmR'),
    hand = root.getObjectByName('handR'),
    head = root.getObjectByName('head');
  if (!arm || !lower || !hand || !head) return;
  const joints = [arm, lower, hand];
  const rest = joints.map((j) => j.quaternion.clone());
  const wristRotation = hand.getWorldQuaternion(new Quaternion());
  const elbow = lower.getWorldPosition(new Vector3());
  const a = arm.getWorldPosition(new Vector3()).distanceTo(elbow);
  const b = hand.getWorldPosition(new Vector3()).distanceTo(elbow);
  function reset() {
    joints.forEach((j, i) => j.quaternion.copy(rest[i]!));
  }
  return {
    reset,
    update(prop: Group, f: MealFrame) {
      reset();
      const lift = f.lift;
      const lips = head.localToWorld(new Vector3(-0.008, 0.08, -0.198));
      const center = new Vector3(-0.098, 0.736 + 0.003 * Math.sin(2 * f.t), 0.369).lerp(
        lips.add(new Vector3(f.side * 0.012, -0.002, 0.031)),
        lift,
      );
      center.z += 0.049 * Math.sin(Math.PI * lift);
      prop.position.copy(center);
      prop.rotation.set(-0.21 + 0.27 * lift, 0.16 * f.side * lift, 0.1 - 0.08 * lift);
      prop.children[0]!.visible = f.t < 0;
      prop.children[1]!.visible = f.t >= 0;
      const target = center.clone().add(new Vector3(-0.049, -0.071, -0.05).applyQuaternion(prop.quaternion));
      const origin = arm.getWorldPosition(new Vector3());
      const line = target.clone().sub(origin);
      const dist = MathUtils.clamp(line.length(), Math.abs(a - b) + 0.001, a + b - 0.001);
      line.normalize();
      const along = (dist * dist + a * a - b * b) / (2 * dist);
      const pole = elbow.clone().sub(origin);
      pole.x -= 0.06;
      pole.addScaledVector(line, -pole.dot(line)).setLength(Math.sqrt(Math.max(0, a * a - along * along)));
      const bend = origin.clone().addScaledVector(line, along).add(pole);
      turnTo(arm, lower, bend);
      turnTo(lower, hand, target);
      hand.quaternion
        .copy(lower.getWorldQuaternion(new Quaternion()).invert())
        .multiply(prop.quaternion)
        .multiply(wristRotation);
      prop.position.add(hand.getWorldPosition(new Vector3()).sub(target));
    },
  };
}

function Bread({ bitten }: { bitten: boolean }) {
  const shape = useMemo(() => {
    const s = new Shape();
    s.moveTo(-0.042, -0.034);
    s.lineTo(0.042, -0.034);
    s.lineTo(0.042, 0.033);
    if (bitten) {
      s.lineTo(0.021, 0.033);
      for (let i = 0; i < 4; i++)
        s.quadraticCurveTo(
          0.015 - i * 0.012,
          0.015 - 0.012 * Math.sin((i * Math.PI) / 3),
          0.009 - i * 0.012,
          i === 3 ? 0.033 : 0.023,
        );
    }
    s.lineTo(-0.042, 0.033);
    s.closePath();
    return s;
  }, [bitten]);
  return (
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.018, 0]}>
      {(['#d49145', '#648442', '#dc6243', '#ffce60', '#efb65e'] as const).map((color, i) => {
        const depth = [0.009, 0.003, 0.006, 0.003, 0.01][i]!;
        return (
          <mesh
            key={color}
            name="_nocollide_lunch"
            castShadow
            position-z={[0, 0.01, 0.014, 0.021, 0.025][i]!}
          >
            <extrudeGeometry
              args={[
                shape,
                {
                  depth,
                  bevelSegments: 2,
                  bevelSize: i === 1 ? 0.003 : 0.001,
                  bevelThickness: 0.0007,
                  curveSegments: 4,
                },
              ]}
            />
            <meshStandardMaterial color={color} roughness={0.85} />
          </mesh>
        );
      })}
    </group>
  );
}
export function LindaSandwich({ prop }: { prop: RefObject<Group | null> }) {
  return (
    <group ref={prop} position={[-0.04, 0.84, 0.33]}>
      <Bread bitten={false} />
      <Bread bitten />
    </group>
  );
}
