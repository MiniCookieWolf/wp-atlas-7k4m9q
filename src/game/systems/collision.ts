// C1.4 Collision: the bus is a sphere that slides along a static BVH built from collider meshes.
// Colliders: every visible mesh under the objects passed to build(), except meshes named
// with a "_nocollide" prefix (e.g. tiny props) and anything with userData.noCollide = true.
import * as THREE from 'three';
import { MeshBVH, StaticGeometryGenerator, type HitPointInfo } from 'three-mesh-bvh';

const tmpHit: HitPointInfo = { point: new THREE.Vector3(), distance: 0, faceIndex: 0 };
const push = new THREE.Vector3();
const ray = new THREE.Ray();
const stepTarget = new THREE.Vector3();

/**
 * Meshopt/quantized GLBs store positions as normalized integers (-1..1) with the real scale in the node transform.
 * StaticGeometryGenerator keeps the source array type, so transformed positions would be clamped back to -1..1.
 * Give it a stand-in with float positions instead (same world matrix). Skinned meshes pass through unchanged.
 */
function floatPositions(m: THREE.Mesh): THREE.Mesh {
  const pos = m.geometry.getAttribute('position');
  if (!pos || (pos.array instanceof Float32Array && !pos.normalized) || (m as THREE.SkinnedMesh).isSkinnedMesh) return m;
  const g = new THREE.BufferGeometry();
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    out[i * 3] = pos.getX(i);
    out[i * 3 + 1] = pos.getY(i);
    out[i * 3 + 2] = pos.getZ(i);
  }
  g.setAttribute('position', new THREE.BufferAttribute(out, 3));
  if (m.geometry.index) g.setIndex(m.geometry.index);
  const proxy = new THREE.Mesh(g);
  proxy.matrixAutoUpdate = false;
  proxy.matrix.copy(m.matrixWorld);
  proxy.matrixWorld.copy(m.matrixWorld);
  return proxy;
}

export class CollisionWorld {
  private bvh: MeshBVH | null = null;
  private geometry: THREE.BufferGeometry | null = null;

  /** Bake the given hierarchies (world transforms applied) into one static BVH. */
  build(roots: THREE.Object3D[]): void {
    this.dispose();
    const keep: THREE.Mesh[] = [];
    for (const root of roots) {
      root.updateWorldMatrix(true, true);
      root.traverseVisible((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && !m.name.startsWith('_nocollide') && !m.userData.noCollide) keep.push(floatPositions(m));
      });
    }
    if (keep.length === 0) return;
    const gen = new StaticGeometryGenerator(keep);
    gen.attributes = ['position'];
    gen.useGroups = false;
    this.geometry = gen.generate();
    for (const m of keep) if (!m.parent) m.geometry.dispose(); // float stand-ins from floatPositions()
    this.bvh = new MeshBVH(this.geometry);
  }

  get ready(): boolean {
    return this.bvh !== null;
  }

  /**
   * Push a sphere out of all surfaces it overlaps. Mutates `center`.
   * Returns true if any contact happened (`normalOut` receives the last contact normal).
   */
  resolveSphere(center: THREE.Vector3, radius: number, normalOut?: THREE.Vector3, iterations = 4): boolean {
    if (!this.bvh) return false;
    let hit = false;
    for (let i = 0; i < iterations; i++) {
      const res = this.bvh.closestPointToPoint(center, tmpHit, 0, radius);
      if (!res || res.distance >= radius) break;
      hit = true;
      push.subVectors(center, res.point);
      const d = push.length();
      if (d < 1e-9) {
        // Exactly on the surface: use the triangle normal.
        const tri = new THREE.Triangle();
        const pos = this.geometry!.getAttribute('position');
        const idx = this.geometry!.getIndex();
        const f = res.faceIndex * 3;
        const a = idx ? idx.getX(f) : f;
        const b = idx ? idx.getX(f + 1) : f + 1;
        const c = idx ? idx.getX(f + 2) : f + 2;
        tri.setFromAttributeAndIndices(pos, a, b, c);
        tri.getNormal(push);
      } else push.divideScalar(d);
      center.addScaledVector(push, radius - d + 1e-5);
      normalOut?.copy(push);
    }
    return hit;
  }

  /**
   * Move a sphere from `from` by `delta`, in sub-steps so fast motion can't tunnel through thin walls.
   * Mutates `from` to the final position. Returns true if it touched anything.
   */
  moveSphere(from: THREE.Vector3, delta: THREE.Vector3, radius: number, normalOut?: THREE.Vector3): boolean {
    const len = delta.length();
    if (len < 1e-9) return this.resolveSphere(from, radius, normalOut);
    const steps = Math.min(32, Math.max(1, Math.ceil(len / (radius * 0.5))));
    const stepLen = len / steps;
    let hit = false;
    for (let i = 0; i < steps; i++) {
      // Guard: never step past a surface straight ahead, even when steps are longer than the radius.
      stepTarget.copy(from).addScaledVector(delta, 1 / steps);
      const free = this.bvh ? this.sweepDistance(from, stepTarget.addScaledVector(delta, radius / len)) : Infinity;
      const travel = Math.max(0, Math.min(stepLen, free - radius));
      if (travel < stepLen) hit = true;
      from.addScaledVector(delta, travel / len);
      if (this.resolveSphere(from, radius, normalOut)) hit = true;
    }
    return hit;
  }

  /** Distance along a segment before it hits geometry (for keeping the chase camera out of walls). */
  sweepDistance(origin: THREE.Vector3, target: THREE.Vector3): number {
    const full = origin.distanceTo(target);
    if (!this.bvh || full < 1e-6) return full;
    ray.origin.copy(origin);
    ray.direction.subVectors(target, origin).divideScalar(full);
    const hit = this.bvh.raycastFirst(ray, THREE.DoubleSide, 0, full);
    return hit ? hit.distance : full;
  }

  dispose(): void {
    this.geometry?.dispose();
    this.geometry = null;
    this.bvh = null;
  }
}
