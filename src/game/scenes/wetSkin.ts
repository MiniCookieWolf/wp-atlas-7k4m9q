// Wet / dry skin layer for MeshStandardMaterial (Maris). One uniform, uWet (0 dry .. 1 wet), drives a glossy,
// slightly darker surface. Drying is uneven: a soft object-space noise decides which patches dry first, and the
// lower body stays wet a little longer (water runs down). Curve and look values: src/game/systems/wetness.ts.
import * as THREE from 'three';
import { DRY_LOOK, WET_LOOK } from '../systems/wetness';

export interface WetSkin {
  uniform: { value: number };
}

/** Add the wet layer to `material` (mutates it; pass a private clone). */
export function applyWetSkin(material: THREE.MeshStandardMaterial, wetness = 1): WetSkin {
  const uniform = { value: wetness };
  material.roughnessMap = null;
  material.metalnessMap = null;
  material.metalness = 0;
  material.roughness = DRY_LOOK.roughness;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWet = uniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWetPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWetPos = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWetPos;
uniform float uWet;
float wetHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float wetNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wetHash(i), wetHash(i + vec3(1, 0, 0)), f.x), mix(wetHash(i + vec3(0, 1, 0)), wetHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(wetHash(i + vec3(0, 0, 1)), wetHash(i + vec3(1, 0, 1)), f.x), mix(wetHash(i + vec3(0, 1, 1)), wetHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float wetLocal() {
  // patch threshold 0..1; positions are in model units (about 1 unit tall before the node scale)
  vec3 p = vWetPos * 9.0;
  float n = 0.6 * wetNoise(p) + 0.4 * wetNoise(p * 2.7);
  float low = 1.0 - smoothstep(-0.5, 0.5, vWetPos.y); // lower body dries last
  float threshold = clamp(0.85 * n + 0.1 - 0.12 * low, 0.0, 1.0);
  return smoothstep(threshold - 0.12, threshold + 0.12, uWet * 1.12);
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
float wetAmount = wetLocal();
diffuseColor.rgb *= mix(1.0, ${WET_LOOK.albedo.toFixed(3)}, wetAmount);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, ${WET_LOOK.roughness.toFixed(3)}, wetAmount);`,
      );
  };
  material.customProgramCacheKey = () => 'wet-skin';
  material.needsUpdate = true;
  return { uniform };
}
