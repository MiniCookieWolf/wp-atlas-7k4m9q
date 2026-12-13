// Traveling smooth-muscle peristaltic wave for tubular digestive zones (esophagus, stomach, small/large intestine).
import * as THREE from 'three';
import { ZONE_RAILS } from './autopilot';

// Measure contraction phase along the folded bowel, never along a global axis
// that would reverse the wave every time a loop turns back on itself.
function centreline(id: string) {
  const points = ZONE_RAILS[id]!.map((p) => new THREE.Vector3(...p));
  let distance = 0;
  return points.slice(1).map((end, i) => {
    const start = points[i]!,
      dir = end.clone().sub(start),
      len = dir.length(),
      offset = distance;
    distance += len;
    return { start, dir: dir.normalize(), len, offset };
  });
}
const lines: Record<string, ReturnType<typeof centreline>> = {
  small_intestine: centreline('small_intestine'),
  large_intestine: centreline('large_intestine'),
  stomach: centreline('stomach'),
};
const diff = new THREE.Vector3();
export function wavePhase(params: PeristalsisParams, point: THREE.Vector3, radial?: THREE.Vector3) {
  const line = lines[params.zone ?? ''];
  if (!line) {
    const [x, y, z] = params.axis;
    return ((point.x * x + point.y * y + point.z * z) * params.waveNumber) / Math.hypot(x, y, z);
  }
  let nearest = Infinity,
    along = 0;
  for (const seg of line) {
    diff.subVectors(point, seg.start);
    const d = THREE.MathUtils.clamp(diff.dot(seg.dir), 0, seg.len);
    diff.addScaledVector(seg.dir, -d);
    const dist = diff.lengthSq();
    if (dist < nearest) {
      nearest = dist;
      along = seg.offset + d;
      radial?.copy(diff);
    }
  }
  return along * params.waveNumber;
}

export interface PeristalsisParams {
  active: boolean;
  zone?: string;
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
    zone: zoneId,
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
 * Drive tissue, scan surfaces and collision from the same travelling wave.
 */
export function attachPeristalsis(
  scene: THREE.Object3D,
  params: PeristalsisParams,
  refit?: () => void,
): PeristalsisHandle {
  if (!params.active) return NOOP_HANDLE;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return NOOP_HANDLE;
  }

  const axisVec = new THREE.Vector3(...params.axis).normalize();
  // One continuous deformation in world coordinates. Shared vertices receive
  // identical offsets even on separate, quantized meshes with different normals.
  scene.updateWorldMatrix(true, true);
  const centre = new THREE.Box3().setFromObject(scene).getCenter(new THREE.Vector3());
  const restore: Array<() => void> = [];
  const apply: Array<(s: number, c: number) => void> = [];
  const point = new THREE.Vector3();
  const radial = new THREE.Vector3();
  scene.traverse((obj) => {
    if (
      !(obj instanceof THREE.Mesh) ||
      obj instanceof THREE.SkinnedMesh ||
      obj instanceof THREE.InstancedMesh
    )
      return;
    const original = obj.geometry as THREE.BufferGeometry;
    const pos = original.getAttribute('position');
    if (!pos) return;
    const geo = original.clone();
    const local = new THREE.Matrix3().setFromMatrix4(obj.matrixWorld).invert();
    const base = new Float32Array(pos.count * 3);
    const sin = new Float32Array(base.length),
      cos = new Float32Array(base.length);
    for (let i = 0; i < pos.count; i++) {
      point.fromBufferAttribute(pos, i).toArray(base, i * 3);
      point.applyMatrix4(obj.matrixWorld).sub(centre);
      const along = point.dot(axisVec);
      radial.copy(point).addScaledVector(axisVec, -along);
      const phase = wavePhase(params, point.add(centre), radial);
      // Bound the excursion in zone units, including on very large loops.
      radial.multiplyScalar(params.amplitude / Math.sqrt(1 + radial.lengthSq())).applyMatrix3(local);

      point
        .copy(radial)
        .multiplyScalar(Math.sin(phase))
        .toArray(sin, i * 3);
      point
        .copy(radial)
        .multiplyScalar(Math.cos(phase))
        .toArray(cos, i * 3);
    }
    const attr = new THREE.BufferAttribute(base.slice(), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', attr);
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    const margin = params.amplitude * Math.sqrt(local.elements.reduce((sum, x) => sum + x * x, 0));
    geo.boundingSphere!.radius += margin;
    geo.boundingBox!.expandByScalar(margin);
    obj.geometry = geo;
    apply.push((s, c) => {
      for (let k = 0; k < base.length; k++) attr.array[k] = base[k]! + sin[k]! * c - cos[k]! * s;
      attr.needsUpdate = true;
    });
    restore.push(() => {
      obj.geometry = original;
      geo.dispose();
    });
  });
  let last = -Infinity;
  return {
    update(elapsedTime) {
      if (elapsedTime - last < 1 / 30) return;
      last = elapsedTime;
      const t = elapsedTime * params.frequency;
      const s = Math.sin(t),
        c = Math.cos(t);
      for (const deform of apply) deform(s, c);
      refit?.();
    },
    dispose() {
      for (const reset of restore) reset();
      restore.length = apply.length = 0;
    },
  };
}
