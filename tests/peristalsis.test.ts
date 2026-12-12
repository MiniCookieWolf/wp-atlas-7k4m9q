import { describe, expect, it } from 'vitest';
import { attachPeristalsis, getPeristalsisParams } from '../src/game/systems/peristalsis';
import * as THREE from 'three';
import { CollisionWorld } from '../src/game/systems/collision';

it('keeps adjacent transformed surfaces sealed and refits collision to the moving wall', () => {
  const group = new THREE.Group();
  const a = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 2));
  a.position.set(-1, 0, 1);
  b.scale.x = 2;
  b.position.set(1, 0, 1);
  group.add(a, b);
  const world = new CollisionWorld();
  const original = a.geometry;
  const wave = attachPeristalsis(group, getPeristalsisParams('esophagus', 'cafeteria'), () => world.refit());
  world.build([group]);
  const vertex = (m: THREE.Mesh, i: number) =>
    new THREE.Vector3()
      .fromBufferAttribute(m.geometry.getAttribute('position'), i)
      .applyMatrix4(m.matrixWorld);
  for (const t of [0.23, 0.7, 1.4, 2.1]) {
    wave.update(t);
    expect(vertex(a, 1).distanceTo(vertex(b, 0))).toBeLessThan(1e-6);
    const centre = vertex(a, 1).lerp(vertex(a, 2), 0.5);
    const dist = world.sweepDistance(
      new THREE.Vector3(centre.x, centre.y, 0),
      new THREE.Vector3(centre.x, centre.y, 2),
    );
    expect(dist).toBeCloseTo(centre.z, 5);
  }
  wave.dispose();
  world.dispose();
  expect(a.geometry).toBe(original);
});

describe('Digestive peristalsis wave parameters', () => {
  it('activates only on tubular digestive tracts and scales cleanly per scenario', () => {
    for (const z of ['esophagus', 'stomach', 'small_intestine', 'large_intestine']) {
      const cafe = getPeristalsisParams(z, 'cafeteria');
      const couch = getPeristalsisParams(z, 'couch');
      const sleep = getPeristalsisParams(z, 'sleeping');
      expect(cafe.active).toBe(true);
      expect(couch.active).toBe(true);
      expect(sleep.active).toBe(true);
      expect(cafe.frequency).toBeGreaterThan(couch.frequency);
      expect(cafe.amplitude).toBeGreaterThan(sleep.amplitude);
    }

    expect(getPeristalsisParams('heart', 'cafeteria').active).toBe(false);
    expect(getPeristalsisParams('brain', 'clinic').active).toBe(false);
    expect(getPeristalsisParams('exterior', 'couch').active).toBe(false);
  });
});
