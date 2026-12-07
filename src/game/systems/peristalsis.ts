// Traveling smooth-muscle peristaltic wave shader for tubular digestive zones (esophagus, stomach, small/large intestine).
import * as THREE from 'three';

export interface PeristalsisParams {
  active: boolean;
  amplitude: number;
  frequency: number;
  waveNumber: number;
  axis: [number, number, number];
}

const INACTIVE: PeristalsisParams = {
  active: false,
  amplitude: 0,
  frequency: 0,
  waveNumber: 0,
  axis: [0, -1, 0],
};

const ZONE_BASE: Record<string, Omit<PeristalsisParams, 'active'>> = {
  esophagus: { axis: [0, -1, 0], waveNumber: 1.5, amplitude: 0.022, frequency: 1.8 },
  stomach: { axis: [0.6, -0.8, -0.2], waveNumber: 1.1, amplitude: 0.028, frequency: 1.25 },
  small_intestine: { axis: [0.2, -0.4, 0.9], waveNumber: 2.2, amplitude: 0.018, frequency: 1.6 },
  large_intestine: { axis: [-0.8, 0.2, -0.4], waveNumber: 0.9, amplitude: 0.024, frequency: 0.9 },
};

/** Compute subtle peristaltic contraction parameters scaled to Linda's active scenario. */
export function getPeristalsisParams(zoneId: string, scenarioId: string): PeristalsisParams {
  const base = ZONE_BASE[zoneId];
  if (!base) return INACTIVE;
  const speedMul = scenarioId === 'cafeteria' ? 1.35 : scenarioId === 'sleeping' ? 0.6 : 1.0;
  const ampMul = scenarioId === 'cafeteria' ? 1.3 : scenarioId === 'sleeping' ? 0.65 : 1.0;
  return {
    active: true,
    axis: base.axis,
    waveNumber: base.waveNumber,
    amplitude: base.amplitude * ampMul,
    frequency: base.frequency * speedMul,
  };
}

export interface PeristalsisHandle {
  update(elapsedTime: number): void;
  dispose(): void;
}

const NOOP_HANDLE: PeristalsisHandle = {
  update() {},
  dispose() {},
};

/**
 * Attach a subtle visual vertex-shader peristaltic ripple along `params.axis` without touching CollisionWorld.
 */
export function attachPeristalsis(scene: THREE.Object3D, params: PeristalsisParams): PeristalsisHandle {
  if (!params.active) return NOOP_HANDLE;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return NOOP_HANDLE;
  }

  const axisVec = new THREE.Vector3(...params.axis).normalize();
  const uniforms = {
    uPeriTime: { value: 0 },
    uPeriAmp: { value: params.amplitude },
    uPeriWave: { value: params.waveNumber },
    uPeriAxis: { value: axisVec },
  };

  const patched = new Set<THREE.Material>();
  scene.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (!m.isMesh) return;
    if (m.name.startsWith('_nocollide') || m.name === 'intestinal_villi' || m.name.startsWith('intestinal_villi_')) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      if (!mat || patched.has(mat) || !(mat instanceof THREE.MeshStandardMaterial)) continue;
      patched.add(mat);
      const prevCompile = mat.onBeforeCompile;
      const cacheKey = `peristalsis_${axisVec.x.toFixed(2)}_${axisVec.y.toFixed(2)}_${axisVec.z.toFixed(2)}`;
      mat.customProgramCacheKey = () => cacheKey;
      mat.onBeforeCompile = (shader, renderer) => {
        prevCompile?.call(mat, shader, renderer);
        shader.uniforms.uPeriTime = uniforms.uPeriTime;
        shader.uniforms.uPeriAmp = uniforms.uPeriAmp;
        shader.uniforms.uPeriWave = uniforms.uPeriWave;
        shader.uniforms.uPeriAxis = uniforms.uPeriAxis;
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
uniform float uPeriTime;
uniform float uPeriAmp;
uniform float uPeriWave;
uniform vec3 uPeriAxis;`,
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
float periWave = sin(dot(transformed, uPeriAxis) * uPeriWave - uPeriTime);
transformed += objectNormal * (periWave * uPeriAmp);`,
          );
      };
      mat.needsUpdate = true;
    }
  });

  return {
    update(elapsedTime: number) {
      uniforms.uPeriTime.value = elapsedTime * params.frequency;
    },
    dispose() {
      uniforms.uPeriAmp.value = 0;
    },
  };
}
