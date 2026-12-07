import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { AnatomyDatabase, AnatomyEntry } from '../src/data/types';
import { castScan, resolveAnatomyId } from '../src/game/systems/scanner';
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

  it('a miss counts in scanMisses and clears the last scan', () => {
    const s = useSession.getState();
    s.reportScan({ anatomyId: 'tongue_apex', omniLine: 'o' });
    const before = useSession.getState().scanMisses;
    s.reportScan(null);
    expect(useSession.getState().lastScan).toBeNull();
    expect(useSession.getState().scanMisses).toBe(before + 1);
  });
});
