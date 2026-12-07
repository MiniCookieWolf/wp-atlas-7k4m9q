// C3.1 Transition "whoosh": radial streaks and a warm flash drawn over the view while zones swap (PLAN.md §4.2).
// Strength comes from a ref (0..1) written by useZoneTransitions every frame; nothing renders when it is 0.
import { Hud, OrthographicCamera } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const fragmentShader = /* glsl */ `
  uniform float uAmount;
  uniform float uTime;
  uniform float uAspect;
  varying vec2 vUv;
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    float r = length(p);
    float a = atan(p.y, p.x);
    float lane = floor((a + 3.14159) * 30.0);
    float streak = smoothstep(0.55, 1.0, fract(hash(lane) + r * 1.5 - uTime * (2.0 + hash(lane + 7.0) * 3.0)));
    float edge = smoothstep(0.12, 0.8, r);
    float alpha = uAmount * (edge * (0.35 + 0.65 * streak) + 0.35 * uAmount * (1.0 - edge));
    vec3 color = mix(vec3(1.0, 0.86, 0.74), vec3(1.0, 0.62, 0.58), edge);
    gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.92));
  }
`;

export function Whoosh({ amount }: { amount: RefObject<number> }) {
  const mesh = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: { uAmount: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    [],
  );
  useFrame(({ clock, size }) => {
    const a = amount.current ?? 0;
    const u = material.uniforms;
    u.uAmount!.value = a;
    u.uTime!.value = clock.elapsedTime;
    u.uAspect!.value = size.width / Math.max(1, size.height);
    if (mesh.current) mesh.current.visible = a > 0.001;
  });
  return (
    <Hud>
      <OrthographicCamera makeDefault position={[0, 0, 1]} />
      <mesh ref={mesh} material={material} frustumCulled={false} visible={false}>
        <planeGeometry args={[2, 2]} />
      </mesh>
    </Hud>
  );
}
