import type { Ref } from 'react';
import * as THREE from 'three';

const V = THREE.Vector3,
  Q = THREE.Quaternion;
const X = new V(1, 0, 0),
  Z = new V(0, 0, 1);
const gripOrigin = new V(0, 0.697, 0.352);
const rest = new V(0.044, 0.673, 0.337);
const rim = new V(0, 0.166, -0.054);
const lip = new V(-0.0325, 0.9096, 0.255);
const smooth = THREE.MathUtils.smoothstep;

export function barTiming(seconds: number) {
  const t = seconds % 10.5;
  const lift = smooth(t, 2.6, 3.95) - smooth(t, 6.35, 7.65);
  const drinking = smooth(t, 3.85, 4.42) - smooth(t, 5.96, 6.42);
  const gulp = drinking * (0.5 - 0.5 * Math.cos((t - 4.08) * Math.PI * 3.1));
  return { lift, drinking, gulp };
}

export function BeerGlass({ ref }: { ref: Ref<THREE.Group> }) {
  return (
    <group ref={ref} position={rest}>
      <mesh position-y={0.084} renderOrder={2}>
        <cylinderGeometry args={[0.055, 0.045, 0.166, 48, 1, true]} />
        <meshStandardMaterial
          color="#d7f4fd"
          roughness={0.13}
          transparent
          opacity={0.14}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position-y={0.005}>
        <cylinderGeometry args={[0.045, 0.046, 0.012, 48]} />
        <meshStandardMaterial
          color="#d1e4ea"
          roughness={0.2}
          metalness={0.15}
          transparent
          opacity={0.46}
          depthWrite={false}
        />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position-y={0.166}>
        <torusGeometry args={[0.054, 0.0018, 8, 48]} />
        <meshStandardMaterial color="#e2f4ff" roughness={0.18} metalness={0.3} />
      </mesh>
      <mesh name="lager">
        <cylinderGeometry args={[0.051, 0.042, 0.124, 48]} />
        <meshStandardMaterial color="#e88b0d" emissive="#612400" roughness={0.3} />
      </mesh>
      <mesh name="foam">
        <cylinderGeometry args={[0.052, 0.051, 0.02, 48]} />
        <meshStandardMaterial color="#fff2ca" roughness={0.9} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.031, 0.084, 0.037]} rotation-z={-side * 0.037} renderOrder={3}>
          <capsuleGeometry args={[0.0017, 0.127, 4, 6]} />
          <meshBasicMaterial color="#fff9e6" transparent opacity={0.48} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

// The two liquid boundaries stay horizontal in world space as the glass tips.
function liquidLayer(mesh: THREE.Mesh, foam: boolean) {
  const attr = mesh.geometry.getAttribute('position');
  const initial = attr.clone();
  mesh.frustumCulled = false;
  return (angle: number, fill: number) => {
    const slope = Math.tan(angle);
    const surface = Math.min(fill, 0.165 - 0.052 * Math.abs(slope));
    for (let i = 0; i < attr.count; i++) {
      const top = initial.getY(i) > 0;
      const offset = foam ? (top ? 0 : 0.017) : 0.017;
      const y = !foam && !top ? 0.011 : Math.max(0.011, surface - offset + initial.getZ(i) * slope);
      const scale = (0.042 + 0.061 * y) / (foam ? (top ? 0.052 : 0.051) : top ? 0.051 : 0.042);
      attr.setXYZ(i, initial.getX(i) * scale, y, initial.getZ(i) * scale);
    }
    attr.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  };
}

// Derive a facial mask in head-local metres before skinning. The cloned
// material belongs only to this pose, leaving the GLB and other poses intact.
function barExpression(root: THREE.Object3D) {
  const strength = { value: 1 };
  const restore: Array<() => void> = [];
  root.traverse((obj) => {
    if (!(obj instanceof THREE.SkinnedMesh) || !obj.name.startsWith('_vixen_body')) return;
    const index = obj.skeleton.bones.findIndex((b) => b.name === 'head');
    if (index < 0) return;
    const toHead = obj.skeleton.boneInverses[index]!.clone().multiply(obj.bindMatrix);
    const geo = obj.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    if (
      !geo
        .boundingBox!.clone()
        .applyMatrix4(toHead)
        .intersectsBox(new THREE.Box3(new V(-0.13, -0.04, 0.035), new V(0.13, 0.1, 0.2)))
    )
      return;
    const original = obj.material as THREE.MeshStandardMaterial;
    const mat = original.clone();
    mat.customProgramCacheKey = () => 'vixen-bar-face-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.faceLocal = { value: toHead };
      shader.uniforms.faceRest = { value: toHead.clone().invert() };
      shader.uniforms.smile = strength;
      shader.vertexShader =
        'uniform mat4 faceLocal, faceRest; uniform float smile; varying vec3 cheek;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        vec3 p=(faceLocal*vec4(position,1.)).xyz;
        cheek=p;
        float lipY=.004+(.170-p.z)*.205;
        float corner=smoothstep(.008,.050,abs(p.x))*(1.-smoothstep(.053,.096,abs(p.x)));
        float weight=corner*smoothstep(.055,.094,p.z)*(1.-smoothstep(.011,.052,abs(p.y-lipY)));
        float browY = (p.y-.14)/.024;
        float brow = exp(-browY*browY) * smoothstep(.02,.056,p.z);
        float arch = (1.-smoothstep(.022,.078,abs(p.x))) * .022 - .006;
        float smileY = mix(.004,.014,smoothstep(-.04,.04,p.x));
        vec3 offset = vec3(sign(p.x)*.003,smileY,.001)*weight*smile;
        offset.y += brow * arch * (1.-smoothstep(.08,.105,abs(p.x)));
        transformed+=(faceRest*vec4(offset,0.)).xyz;`,
        );
      shader.fragmentShader =
        'varying vec3 cheek;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        vec3 d=(vec3(abs(cheek.x),cheek.yz)-vec3(.071,.050,.071))/vec3(.047,.025,.054);
        float tint=exp(-dot(d,d)*1.25);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.085,.10),.27*tint);
        float mouth = abs(cheek.y-(.004+(.170-cheek.z)*.205));
        float lipLine = (1.-smoothstep(.0008,.0026,mouth))*smoothstep(.083,.114,cheek.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.009,.015),0.72*lipLine);`,
        );
    };
    obj.material = mat;
    restore.push(() => {
      obj.material = original;
      mat.dispose();
    });
  });
  return { strength, dispose: () => restore.forEach((fn) => fn()) };
}

function turn(bone: THREE.Object3D, rotation: THREE.Quaternion) {
  const parent = bone.parent!.getWorldQuaternion(new Q());
  bone.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent));
  bone.updateWorldMatrix(false, true);
}

// Two-bone arm solve with the elbow constrained to the original bend plane.
function pintArm(root: THREE.Object3D) {
  const upper = root.getObjectByName('upper_armL')!;
  const lower = root.getObjectByName('forearmL')!;
  const hand = root.getObjectByName('handL')!;
  const shoulder = upper.getWorldPosition(new V()),
    elbow = lower.getWorldPosition(new V()),
    wrist = hand.getWorldPosition(new V());
  const a = elbow.distanceTo(shoulder),
    b = elbow.distanceTo(wrist);
  const pole = elbow.clone().sub(shoulder).normalize();
  const orientation = hand.getWorldQuaternion(new Q());
  const grip = wrist.clone().sub(root.parent!.getWorldPosition(new V())).sub(gripOrigin);
  grip.x += 0.009;
  grip.y += 0.012;
  return (position: THREE.Vector3, rotation: THREE.Quaternion) => {
    const target = grip.clone().applyQuaternion(rotation).add(position);
    const axis = target.clone().sub(shoulder);
    const dist = THREE.MathUtils.clamp(axis.length(), Math.abs(a - b) + 0.0001, a + b - 0.0001);
    axis.normalize();
    const along = (dist * dist + a * a - b * b) / (2 * dist);
    const bend = pole.clone().addScaledVector(axis, -pole.dot(axis)).normalize();
    const joint = shoulder
      .clone()
      .addScaledVector(axis, along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
    turn(upper, new Q().setFromUnitVectors(pole, joint.clone().sub(shoulder).normalize()));
    turn(
      lower,
      new Q().setFromUnitVectors(
        hand.getWorldPosition(new V()).sub(joint).normalize(),
        target.sub(joint).normalize(),
      ),
    );
    hand.quaternion.copy(lower.getWorldQuaternion(new Q()).invert()).multiply(rotation).multiply(orientation);
  };
}

export function createBarPerformance(root: THREE.Object3D, glass: THREE.Group) {
  const head = root.getObjectByName('head')!,
    jaw = root.getObjectByName('jaw')!;
  const bones = [
    head,
    jaw,
    ...['L', 'R'].flatMap((s) => ['upper_arm', 'forearm', 'hand'].map((n) => root.getObjectByName(n + s)!)),
  ];
  const base = bones.map((b) => b.quaternion.clone());
  const reset = () => bones.forEach((b, i) => b.quaternion.copy(base[i]!));
  const anchor = head.getWorldPosition(new V()).sub(root.parent!.getWorldPosition(new V()));
  const hold = pintArm(root);
  const upper = root.getObjectByName('upper_armR')!;
  const lower = root.getObjectByName('forearmR')!;
  const hand = root.getObjectByName('handR')!;
  const orientation = hand.getWorldQuaternion(new Q());
  const plant = new Q().setFromUnitVectors(
    lower.getWorldPosition(new V()).sub(upper.getWorldPosition(new V())).normalize(),
    new V(-0.035, -0.089, 0.195).normalize(),
  );
  const eyes = ['eyeL', 'eyeR'].map((name) => root.getObjectByName(name)!);
  const gaze = eyes.map((eye) => eye.quaternion.clone());
  const face = barExpression(root);
  const liquid = liquidLayer(glass.getObjectByName('lager') as THREE.Mesh, false);
  const foam = liquidLayer(glass.getObjectByName('foam') as THREE.Mesh, true);
  let time = 0;
  return {
    update(dt: number, sharedTime?: number) {
      time = sharedTime ?? time + Math.min(dt, 0.1);
      reset();
      root.updateWorldMatrix(true, true);
      const { lift, drinking, gulp } = barTiming(time);
      const tilt = 0.215 - 0.18 * lift + 0.022 * Math.sin(time * 1.25);
      const nod = 0.024 * Math.sin(time * 1.3) - 0.245 - 0.115 * lift - 0.24 * drinking - 0.046 * gulp;
      const headTurn = new Q()
        .setFromAxisAngle(Z, tilt)
        .multiply(new Q().setFromAxisAngle(new V(0, 1, 0), -0.21 * (1 - lift)))
        .multiply(new Q().setFromAxisAngle(X, nod));
      turn(head, headTurn);
      eyes.forEach((eye, i) => {
        eye.quaternion.copy(gaze[i]!);
        turn(eye, new Q().setFromAxisAngle(X, -0.09 + 0.16 * lift + 0.035 * Math.sin(time)));
      });
      turn(jaw, new Q().setFromAxisAngle(X, 0.013 + 0.065 * gulp));
      face.strength.value = 0.91 - 0.72 * lift + 0.09 * Math.sin(time * 1.25);
      const cycle = Math.floor(time / 10.5);
      const consumed = 1 - Math.exp(-0.65 * (cycle + smooth(time % 10.5, 4, 6.4)));
      const angle = -0.26 * lift - (0.51 + 0.13 * consumed) * drinking - 0.055 * gulp;
      glass.quaternion.setFromAxisAngle(X, angle);
      const contact = lip.clone().sub(anchor).applyQuaternion(headTurn).add(anchor);
      glass.position.copy(rest).lerp(contact.sub(rim.clone().applyQuaternion(glass.quaternion)), lift);
      glass.position.z += 0.035 * Math.sin(Math.PI * lift);
      glass.updateWorldMatrix(true, false);
      hold(glass.getWorldPosition(new V()), glass.quaternion);
      // Her right paw props up her cheek. Keep it clear of the pint even as
      // she straightens up, with the elbow anchored on the bar side.
      turn(upper, plant);
      const elbow = lower.getWorldPosition(new V());
      const direction = new V(0.128, 1, -0.093).normalize().applyAxisAngle(X, lift * 1.54);
      turn(
        lower,
        new Q().setFromUnitVectors(hand.getWorldPosition(new V()).sub(elbow).normalize(), direction),
      );
      hand.quaternion
        .copy(lower.getWorldQuaternion(new Q()).invert())
        .multiply(new Q().setFromAxisAngle(new V(0, 1, 0), 2.12 * (1 - lift)))
        .multiply(new Q().setFromAxisAngle(Z, 0.65 * (1 - lift)))
        .multiply(new Q().setFromAxisAngle(X, -1.04 + 1.7 * lift))
        .multiply(orientation);
      const fill = 0.149 - 0.045 * consumed;
      liquid(angle, fill);
      foam(angle, fill);
      return THREE.MathUtils.lerp(0.1 + 0.045 * Math.sin(time * 1.25), 1, drinking);
    },
    dispose() {
      reset();
      eyes.forEach((eye, i) => eye.quaternion.copy(gaze[i]!));
      face.dispose();
    },
  };
}
