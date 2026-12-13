import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CollisionWorld } from '../src/game/systems/collision';

function worldWithFloorAndWall() {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2));
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.05, 4, 10));
  wall.position.set(2, 2, 0);
  const root = new THREE.Group().add(floor, wall);
  const w = new CollisionWorld();
  w.build([root]);
  return w;
}

describe('CollisionWorld', () => {
  it('keeps both ends clear when the bus turns beside a wall', () => {
    const world = worldWithFloorAndWall();
    for (const sign of [1, -1]) {
      const p = new THREE.Vector3(1.85, 1, 0);
      const n = new THREE.Vector3();
      expect(world.moveHull(p, new THREE.Vector3(), new THREE.Vector3(sign, 0, 0), 0.1, n)).toBe(true);
      expect(p.x + 0.166).toBeLessThan(1.975);
      expect(n.x).toBeLessThan(-.99);
    }
    world.dispose();
  });
  it('pushes a sphere out of the floor', () => {
    const w = worldWithFloorAndWall();
    const p = new THREE.Vector3(0, 0.05, 0);
    const n = new THREE.Vector3();
    expect(w.resolveSphere(p, 0.2, n)).toBe(true);
    expect(p.y).toBeCloseTo(0.2, 3);
    expect(n.y).toBeGreaterThan(0.99);
  });

  it('does not tunnel through a thin wall at high speed', () => {
    const w = worldWithFloorAndWall();
    const p = new THREE.Vector3(0, 1, 0);
    w.moveSphere(p, new THREE.Vector3(5, 0, 0), 0.1);
    expect(p.x).toBeLessThan(2);
    expect(p.x).toBeCloseTo(2 - 0.025 - 0.1, 2);
  });

  it('measures camera sweep distance to the wall', () => {
    const w = worldWithFloorAndWall();
    const d = w.sweepDistance(new THREE.Vector3(0, 1, 0), new THREE.Vector3(4, 1, 0));
    expect(d).toBeCloseTo(2 - 0.025, 2);
  });

  it('leaves free space alone', () => {
    const w = worldWithFloorAndWall();
    const p = new THREE.Vector3(0, 1, 0);
    expect(w.resolveSphere(p, 0.2)).toBe(false);
    expect(p.toArray()).toEqual([0, 1, 0]);
  });

  it('slides smoothly along angled and curved interior walls without stalling', () => {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 6, 32, 1, true));
    cyl.geometry.scale(-1, 1, 1);
    const w = new CollisionWorld();
    w.build([cyl]);
    const pos = new THREE.Vector3(0.48, 0, 0);
    const vel = new THREE.Vector3(0.7, -0.7, 0).normalize().multiplyScalar(0.5);
    const normal = new THREE.Vector3();
    for (let i = 0; i < 45; i++) {
      normal.set(0, 0, 0);
      if (w.moveSphere(pos, vel.clone().multiplyScalar(1 / 60), 0.02, normal) && normal.lengthSq() > 0.5) {
        const into = vel.dot(normal);
        if (into < 0) vel.addScaledVector(normal, -into);
      }
    }
    expect(pos.y).toBeLessThan(-0.2);
  });

  it('excludes intestinal_villi and translucent cutaway meshes from collision while keeping barriers solid', () => {
    const villi = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    villi.name = 'intestinal_villi';
    const cutaway = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5 }),
    );
    cutaway.name = 'left_ventricle';
    cutaway.position.set(2, 0, 0);
    const barrier = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.18 }),
    );
    barrier.name = '_repro_cervical_stop_barrier';
    barrier.position.set(-2, 0, 0);

    const w = new CollisionWorld();
    w.build([new THREE.Group().add(villi, cutaway, barrier)]);
    // Touch each box face at z = 0.45 (face is at z = 0.5): villi & cutaway are excluded; barrier blocks.
    expect(w.resolveSphere(new THREE.Vector3(0, 0, 0.45), 0.1)).toBe(false);
    expect(w.resolveSphere(new THREE.Vector3(2, 0, 0.45), 0.1)).toBe(false);
    expect(w.resolveSphere(new THREE.Vector3(-2, 0, 0.45), 0.1)).toBe(true);
  });

  it('bakes a quantized skinned mesh where it is drawn (no sliver walls)', () => {
    // a 1 m quad stored as int16-normalized positions, scaled by its node, then moved 2 m by its bone
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Int16Array([-32767, 0, 0, 32767, 0, 0, 0, 32767, 0]), 3, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(12), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array([255, 0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0]), 4, true));
    const bone = new THREE.Bone();
    const mesh = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial());
    mesh.scale.setScalar(0.5);
    const root = new THREE.Group();
    root.add(bone, mesh);
    root.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton([bone]));
    bone.position.set(0, 0, 2);
    const world = new CollisionWorld();
    world.build([root]);
    // drawn triangle: x -0.5..0.5, y 0..0.5 at z 2. Nothing may remain at the bind position (z 0).
    expect(world.clearance(new THREE.Vector3(0, 0.1, 2.05), 0.2)).toBeCloseTo(0.05, 3);
    expect(world.clearance(new THREE.Vector3(0, 0.1, 0), 0.5)).toBeGreaterThanOrEqual(0.5);
  });
});

