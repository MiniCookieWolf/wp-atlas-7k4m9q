import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { AnatomyDatabase, AnatomyEntry, ClassmateConfig } from '../src/data/types';
import { CollisionWorld } from '../src/game/systems/collision';
import { anchorsFromSkeleton, mapPosition, viewpointNear, type RegionAnchor } from '../src/game/systems/regions';
import { planTeleport } from '../src/game/systems/teleport';

const regions = [
  { id: 'head', label: 'Head', center: [0.5, 0.1] as [number, number] },
  { id: 'thorax', label: 'Thorax', center: [0.5, 0.4] as [number, number] },
  { id: 'tail', label: 'Tail', center: [0.8, 0.7] as [number, number] },
];
const anchors: RegionAnchor[] = [
  { region: 'head', position: new THREE.Vector3(0, 1.5, 0) },
  { region: 'thorax', position: new THREE.Vector3(0, 1.1, 0) },
  { region: 'tail', position: new THREE.Vector3(0, 0.7, -0.4) },
];

describe('minimap mapping', () => {
  it('reads anchors from named bones in the posed skeleton', () => {
    const root = new THREE.Group();
    const head = new THREE.Bone();
    head.name = 'head';
    head.position.set(0, 1.4, 0.1);
    root.add(head);
    root.position.x = 2;
    expect(anchorsFromSkeleton(root, { head: ['head', 'missing'] })).toEqual([
      { region: 'head', position: new THREE.Vector3(2, 1.4, 0.1) },
    ]);
  });

  it('picks the nearest region and blends the dot between region centres', () => {
    const atHead = mapPosition(new THREE.Vector3(0, 1.5, 0.2), anchors, regions);
    expect(atHead.region).toBe('head');
    expect(atHead.mapY).toBeLessThan(0.15);
    const between = mapPosition(new THREE.Vector3(0, 1.3, 0.2), anchors, regions);
    expect(between.mapY).toBeGreaterThan(0.15);
    expect(between.mapY).toBeLessThan(0.35);
    expect(mapPosition(new THREE.Vector3(4, 1, 4), anchors, regions).region).toBeNull(); // across the room
    expect(mapPosition(new THREE.Vector3(), [], regions)).toEqual({ region: null, mapX: 0.5, mapY: 0.5 });
  });
});

describe('teleport planning', () => {
  const part = (zone: string, teleport: boolean, minimapRegion?: string): AnatomyEntry => ({
    name: zone, system: 'digestive', zone, function: 'f', omniLines: ['o'], teleport, minimapRegion,
  });
  const anatomy: AnatomyDatabase = {
    hard_palate: part('mouth', true, 'head'),
    gingiva: part('mouth', false, 'head'),
    whisker: part('exterior', true, 'head'),
  };
  const config = {
    zones: [
      { id: 'exterior', title: 'Exterior', spawn: { position: [0, 0, 0] }, minimapRegion: 'head' },
      { id: 'mouth', title: 'Mouth', spawn: { position: [0, 0, 0] }, minimapRegion: 'head' },
      { id: 'heart', title: 'Heart', spawn: { position: [0, 0, 0] }, minimapRegion: 'thorax' },
    ],
    minimap: { image: 'x.svg', regions },
  } as unknown as ClassmateConfig;
  const plan = (t: string, built = ['exterior']) => planTeleport(t, { config, anatomy, builtZones: new Set(built) });

  it('handles zones, landmarks and regions', () => {
    expect(plan('exterior')).toEqual({ kind: 'zone', zoneId: 'exterior' });
    expect(plan('heart')).toEqual({ kind: 'region', region: 'thorax', unbuiltZone: 'heart' });
    expect(plan('heart', ['exterior', 'heart'])).toEqual({ kind: 'zone', zoneId: 'heart' });
    expect(plan('hard_palate')).toEqual({ kind: 'region', region: 'head', anatomyId: 'hard_palate', unbuiltZone: 'mouth' });
    expect(plan('hard_palate', ['exterior', 'mouth'])).toEqual({ kind: 'zone', zoneId: 'mouth', anatomyId: 'hard_palate' });
    expect(plan('whisker')).toEqual({ kind: 'region', region: 'head', anatomyId: 'whisker' });
    expect(plan('tail')).toEqual({ kind: 'region', region: 'tail' });
    expect(plan('gingiva')).toEqual({ kind: 'fail', reason: 'not-teleportable' });
    expect(plan('nope')).toEqual({ kind: 'fail', reason: 'unknown-target' });
  });
});

describe('exterior viewpoint', () => {
  it('parks just off the body surface on the viewpoint side, looking at the region', () => {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 16)); // "chest", bone at its centre
    body.position.set(0, 1, 0);
    const world = new CollisionWorld();
    world.build([body]);
    const target = new THREE.Vector3(0, 1, 0);
    const v = viewpointNear(target, { viewpoint: new THREE.Vector3(0, 1, 3), bodyCentre: target, gap: 0.05, radius: 0.01, collision: world });
    expect(v.position.z).toBeGreaterThan(0.3); // outside the skin, on the viewer's side
    expect(v.position.z).toBeLessThan(0.4);
    expect(v.lookAt).toEqual(target);
    // A wall between the viewpoint and the body: it goes around instead of parking on the wall.
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 0.05));
    wall.position.set(0, 1, 0.8);
    world.build([body, wall]);
    const v2 = viewpointNear(target, { viewpoint: new THREE.Vector3(0, 1, 3), bodyCentre: new THREE.Vector3(0, 1, 0.5), gap: 0.05, radius: 0.01, collision: world });
    expect(v2.position.distanceTo(target)).toBeLessThan(0.45);
  });
});
