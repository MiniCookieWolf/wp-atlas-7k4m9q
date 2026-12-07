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
});
