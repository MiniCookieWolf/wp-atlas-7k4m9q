import * as THREE from 'three';
import { expect, it } from 'vitest';
import { CollisionWorld } from '../src/game/systems/collision';
import { computeZoneLandmarkGoal } from '../src/game/systems/landmarkGoal';
import { castScanFromRay, SCAN_RANGE_BUS_LENGTHS } from '../src/game/systems/scanner';
import type { AnatomyDatabase } from '../src/data/types';

const anatomy: AnatomyDatabase = {
  tongue: { name: 'Tongue', zone: 'mouth', system: 'digestive', function: 'Taste', omniLines: ['Taste'] },
};

function approach(length: number, blocked = false) {
  const root = new THREE.Group();
  const target = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1));
  target.name = 'tongue';
  const hidden = target.clone();
  hidden.visible = false;
  hidden.position.x = 4;
  root.add(hidden, target);
  if (blocked) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.01));
    wall.name = '_wall';
    wall.position.z = 0.1;
    root.add(wall);
  }
  root.updateMatrixWorld(true);
  const collision = new CollisionWorld();
  collision.build([root]);
  const goal = computeZoneLandmarkGoal({
    colliders: root,
    collision,
    anatomyId: 'tongue',
    scan: { anatomy, length },
    zoneSpawnPos: [0, 0, 1],
    busPos: new THREE.Vector3(0, 0, 1),
    standoff: 0.16,
    busRadius: 0.3 * length,
  });
  expect(goal.verified).toBe(true);
  const dir = goal.aimAt!.clone().sub(goal.pos).normalize();
  const hit = castScanFromRay(goal.pos, dir, [root], anatomy, length * SCAN_RANGE_BUS_LENGTHS);
  expect(hit?.anatomyId).toBe('tongue');
  expect(hit!.point.distanceTo(goal.aimAt!)).toBeLessThan(1e-6);
  collision.dispose();
  return goal;
}

it('uses the near surface and skips hidden duplicates', () => {
  expect(approach(0.02).aimAt!.z).toBeCloseTo(0.05);
});

it('finds another scan angle when the direct beam meets a wall', () => {
  const { pos } = approach(0.02, true);
  expect(Math.hypot(pos.x, pos.y)).toBeGreaterThan(0.05);
});

it('keeps a minimum-size bus within scanner range', () => {
  const { pos, aimAt } = approach(0.0005);
  expect(pos.distanceTo(aimAt!)).toBeLessThan(0.0005 * SCAN_RANGE_BUS_LENGTHS);
});
