import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { AnatomyDatabase, AnatomyEntry } from '../src/data/types';
import type { ClassmateConfig, ZoneEntrance } from '../src/data/types';
import {
  castEntranceScan,
  castScan,
  castScanFromRay,
  chaseScanRay,
  formatEntranceDestination,
  resolveAnatomyId,
} from '../src/game/systems/scanner';
import { useSession } from '../src/state';

const part = (name: string): AnatomyEntry => ({ name, system: 'digestive', zone: 'mouth', function: 'f', omniLines: ['o'] });
const anatomy: AnatomyDatabase = { tongue_apex: part('Apex'), hard_palate: part('Palate') };

function box(name: string, z: number, parent?: THREE.Object3D) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.1));
  m.name = name;
  m.position.z = z;
  (parent ?? scene).add(m);
  return m;
}
const scene = new THREE.Group();
const camera = new THREE.PerspectiveCamera(60, 1, 0.01, 100);
camera.position.set(0, 0, 5);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();

it('the chase beam starts at the nose and hits the nearer landmark first', () => {
  const root = new THREE.Group();
  box('tongue_apex', -2, root);
  box('hard_palate', -4, root);
  root.updateMatrixWorld(true);
  const ray = chaseScanRay(camera, new THREE.Group(), 1);
  expect(ray.origin.z).toBeCloseTo(-0.48);
  expect(castScanFromRay(ray.origin, ray.direction, [root], anatomy, 45)?.anatomyId).toBe('tongue_apex');
});

describe('scanner', () => {
  it('resolves anatomyIds from mesh names, ancestors and glTF duplicate suffixes', () => {
    const g = new THREE.Group();
    g.name = 'hard_palate';
    const child = new THREE.Mesh();
    child.name = 'hard_palate_primitive';
    g.add(child);
    expect(resolveAnatomyId(child, anatomy)).toBe('hard_palate');
    const dup = new THREE.Mesh();
    dup.name = 'tongue_apex_1';
    expect(resolveAnatomyId(dup, anatomy)).toBe('tongue_apex');
    const hidden = new THREE.Mesh();
    hidden.name = '_linda_body';
    expect(resolveAnatomyId(hidden, anatomy)).toBeNull();
    const proto = new THREE.Mesh();
    proto.name = 'toString';
    expect(resolveAnatomyId(proto, anatomy)).toBeNull();
  });

  it('scans the first surface at the crosshair and does not see through walls', () => {
    scene.clear();
    box('tongue_apex', 0);
    scene.updateMatrixWorld(true);
    expect(castScan(camera, 0, 0, [scene], anatomy, 50)?.anatomyId).toBe('tongue_apex');
    expect(castScan(camera, 0, 0, [scene], anatomy, 2)).toBeNull(); // out of range
    box('_room_wall', 2);
    scene.updateMatrixWorld(true);
    const hit = castScan(camera, 0, 0, [scene], anatomy, 50);
    expect(hit?.anatomyId).toBeNull();
    expect(hit?.distance).toBeCloseTo(2.95, 2);
  });

  it('supports 3rd-person bus-origin scan rays and entrance destination labels', () => {
    scene.clear();
    box('tongue_apex', 0); // target ahead of bus
    box('_outer_cheek_wall', 3); // wall sitting between trailing camera (z=5) and bus (z=1)
    scene.updateMatrixWorld(true);

    // Camera ray hits outer wall behind bus
    expect(castScan(camera, 0, 0, [scene], anatomy, 50)?.anatomyId).toBeNull();
    // Bus-origin ray starts at bus nose (z=1) pointing -Z -> bypasses outer wall and hits tongue_apex cleanly
    const busHit = castScanFromRay(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1), [scene], anatomy, 50);
    expect(busHit?.anatomyId).toBe('tongue_apex');

    const entrances: ZoneEntrance[] = [
      { id: 'small_intestine_villi_to_bloodstream', to: 'bloodstream', position: [0, 0, 0.2], radius: 0.25 },
      { id: 'enter_nostril_left', to: 'nasal_cavity', position: [3, 0, 0], radius: 0.02 },
    ];
    const hit = castEntranceScan(new THREE.Vector3(0, 0, 1.5), new THREE.Vector3(0, 0, -1), entrances, 10);
    expect(hit?.entrance.id).toBe('small_intestine_villi_to_bloodstream');
    const cfg = { zones: [{ id: 'bloodstream', title: 'Bloodstream (Vascular System)' }] } as unknown as ClassmateConfig;
    expect(formatEntranceDestination(hit!.entrance, cfg)).toBe('Entrance → Bloodstream (Vascular System) (Intestinal Villus Capillary)');
  });

  it('a miss counts in scanMisses and clears the last scan', () => {
    const s = useSession.getState();
    s.reportScan({ anatomyId: 'tongue_apex', omniLine: 'o' });
    const before = useSession.getState().scanMisses;
    s.reportScan(null);
    expect(useSession.getState().lastScan).toBeNull();
    expect(useSession.getState().scanMisses).toBe(before + 1);
  });
});
