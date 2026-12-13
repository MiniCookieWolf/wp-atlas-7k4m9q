// C1.4 Collision: the bus is a sphere that slides along a static BVH built from collider meshes.
// Colliders: every visible mesh under the objects passed to build(), except meshes named
// with a "_nocollide" prefix (e.g. tiny props) and anything with userData.noCollide = true.
import * as THREE from 'three';
import { MeshBVH, StaticGeometryGenerator, type HitPointInfo } from 'three-mesh-bvh';

const tmpHit: HitPointInfo = { point: new THREE.Vector3(), distance: 0, faceIndex: 0 };
const push = new THREE.Vector3();
const ray = new THREE.Ray();
const stepTarget = new THREE.Vector3();
const remStep = new THREE.Vector3();
const hitNorm = new THREE.Vector3();
const endCentre = new THREE.Vector3();
const endOffset = new THREE.Vector3();

function isSoftOrCutawayMesh(m: THREE.Mesh): boolean {
  if (m.name === 'intestinal_villi' || m.name.startsWith('intestinal_villi_')) return true;
  if (m.name.startsWith('loop_of_henle_') || m.name==='bowman_capsule' || m.name.includes('barrier')) return false;
  const mat = Array.isArray(m.material) ? m.material[0] : m.material;
  return Boolean(mat && mat.transparent && mat.opacity < 0.85);
}

/**
 * Meshopt/quantized GLBs store positions as normalized integers (-1..1) with the real scale in the node transform.
 * StaticGeometryGenerator keeps the source array type, so transformed positions would be clamped back to -1..1.
 * Give it a stand-in with float positions instead (same world matrix); quantized skinned meshes get their posed shape.
 */
function floatPositions(m: THREE.Mesh): THREE.Mesh {
  const pos = m.geometry.getAttribute('position');
  if (!pos || (pos.array instanceof Float32Array && !pos.normalized)) return m;
  // Quantized skinned meshes (e.g. Vixen since her meshopt re-export) would be skinned by the generator straight into
  // the int16 array: wrapped, clamped vertices became invisible sliver walls in front of her. Bake the posed shape
  // here instead: getVertexPosition applies morphs and skinning exactly as rendered, in the mesh's local space.
  const skinned = (m as THREE.SkinnedMesh).isSkinnedMesh ? (m as THREE.SkinnedMesh) : null;
  if (skinned) skinned.skeleton.update();
  const g = new THREE.BufferGeometry();
  const out = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    if (skinned) skinned.getVertexPosition(i, v);
    else v.fromBufferAttribute(pos, i);
    out[i * 3] = v.x;
    out[i * 3 + 1] = v.y;
    out[i * 3 + 2] = v.z;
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
  private generator: StaticGeometryGenerator | null = null;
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
        if (m.isMesh && !m.name.startsWith('_nocollide') && !m.userData.noCollide && !isSoftOrCutawayMesh(m)) {
          keep.push(floatPositions(m));
        }
      });
    }
    if (keep.length === 0) return;
    const gen = new StaticGeometryGenerator(keep);
    gen.attributes = ['position'];
    gen.useGroups = false;
    this.geometry = gen.generate();
    if (keep.some(m => m.geometry.getAttribute('position') instanceof THREE.BufferAttribute &&
        (m.geometry.getAttribute('position') as THREE.BufferAttribute).usage === THREE.DynamicDrawUsage)) {
      this.generator = gen;
    }
    for (const m of keep) if (!m.parent) m.geometry.dispose(); // float stand-ins from floatPositions()
    this.bvh = new MeshBVH(this.geometry);
  }

  get ready(): boolean {
    return this.bvh !== null;
  }

  /** Exact minimum distance within a bounded neighbourhood, for route clearance. */
  clearance(center: THREE.Vector3, limit: number): number {
    return this.bvh?.closestPointToPoint(center, tmpHit, 0, limit)?.distance ?? limit;
  }

  /** A ray alone misses walls that graze the side of the hull. */
  passageClear(from: THREE.Vector3, to: THREE.Vector3, radius: number): boolean {
    if (!this.bvh) return true;
    if (this.sweepDistance(from, to) + 1e-6 < from.distanceTo(to)) return false;
    const segment = new THREE.Line3(from, to);
    const bounds = new THREE.Box3().setFromPoints([from,to]).expandByScalar(radius);
    return !this.bvh.shapecast({
      intersectsBounds: box => bounds.intersectsBox(box),
      intersectsTriangle: tri => tri.closestPointToSegment(segment) < radius,
    });
  }

  refit() {
    if (!this.generator || !this.geometry || !this.bvh) return;
    this.generator.generate(this.geometry);
    this.bvh.refit();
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
    const steps = Math.min(32, Math.max(1, Math.ceil(len / (radius * 0.4))));
    remStep.copy(delta).divideScalar(steps);
    let hit = false;
    for (let i = 0; i < steps; i++) {
      const stepLen = remStep.length();
      if (stepLen < 1e-9) break;
      // Anti-tunnel guard only if a single sub-step is still fast relative to the bus radius.
      if (this.bvh && stepLen > radius * 0.55) {
        stepTarget.copy(from).add(remStep).addScaledVector(remStep, radius / stepLen);
        const free = this.sweepDistance(from, stepTarget);
        const allowed = Math.max(0, free - radius);
        if (allowed < stepLen) {
          from.addScaledVector(remStep, allowed / stepLen);
          hit = true;
        } else {
          from.add(remStep);
        }
      } else {
        from.add(remStep);
      }

      hitNorm.set(0, 0, 0);
      if (this.resolveSphere(from, radius, hitNorm)) {
        hit = true;
        if (hitNorm.lengthSq() > 0.5) {
          normalOut?.copy(hitNorm);
          // Project out the inward velocity component from remaining sub-steps so curved walls slide fluidly.
          const into = remStep.dot(hitNorm);
          if (into < 0) remStep.addScaledVector(hitNorm, -into);
        }
      }
    }
    return hit;
  }

  /** The two end spheres overlap the cabin, covering the nose and tail when turning. */
  moveHull(position: THREE.Vector3, delta: THREE.Vector3, forward: THREE.Vector3,
    radius: number, normal: THREE.Vector3): boolean {
    let contact = this.moveSphere(position, delta, radius, normal);
    if (!this.bvh) return contact;
    for (let side = 1; side >= -1; side -= 2) {
      endOffset.copy(forward).multiplyScalar(side * radius * .8);
      endCentre.copy(position).add(endOffset);
      if (this.resolveSphere(endCentre, radius * .87, normal)) {
        position.copy(endCentre).sub(endOffset);
        contact = true;
      }
    }
    if (contact) this.resolveSphere(position, radius, normal);
    return contact;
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
    this.generator = null;
    this.geometry?.dispose();
    this.geometry = null;
    this.bvh = null;
  }
}
