import * as THREE from 'three';
import { expect, it } from 'vitest';
import { CollisionWorld } from '../src/game/systems/collision';
import { computeZoneLandmarkGoal } from '../src/game/systems/landmarkGoal';
import type { ZoneNavGraph } from '../src/game/systems/navGraph';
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

it('stays strictly inside an enclosed tube navGraph when aiming at the inner bronchus wall', () => {
  const tubeGeo = new THREE.CylinderGeometry(0.74, 0.74, 4, 24, 1, true);
  tubeGeo.rotateX(Math.PI / 2);
  const bronchus = new THREE.Mesh(
    tubeGeo,
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
  );
  bronchus.name = 'right_main_bronchus';
  const root = new THREE.Group();
  root.add(bronchus);
  root.updateMatrixWorld(true);

  const collision = new CollisionWorld();
  collision.build([root]);
  const bronchusDb: AnatomyDatabase = {
    right_main_bronchus: {
      name: 'Right main bronchus',
      zone: 'trachea',
      system: 'respiratory',
      function: 'Conducts air.',
      omniLines: ['Right main bronchus.'],
    },
  };
  const graph: ZoneNavGraph = {
    nodes: [
      { id: 'm0', pos: [0, 0, 1.5] },
      { id: 'm1', pos: [0, 0, 0] },
      { id: 'm2', pos: [0, 0, -1.5] },
    ],
    edges: [
      { a: 'm0', b: 'm1' },
      { a: 'm1', b: 'm2' },
    ],
  };
  const len = 0.25;
  const goal = computeZoneLandmarkGoal({
    colliders: root,
    collision,
    anatomyId: 'right_main_bronchus',
    scan: { anatomy: bronchusDb, length: len },
    navGraph: graph,
    zoneId: 'trachea',
    zoneSpawnPos: [0, 0, 1.5],
    busPos: new THREE.Vector3(0, 0, 1.5),
    standoff: 0.55,
    busRadius: 0.3 * len,
  });
  expect(goal.verified).toBe(true);
  // Radial distance from the lumen centerline must stay well inside the 0.74 cylinder wall.
  expect(Math.hypot(goal.pos.x, goal.pos.y)).toBeLessThan(0.5);
  const dir = goal.aimAt!.clone().sub(goal.pos).normalize();
  const hit = castScanFromRay(goal.pos, dir, [root], bronchusDb, len * SCAN_RANGE_BUS_LENGTHS);
  expect(hit?.anatomyId).toBe('right_main_bronchus');
  collision.dispose();
});
