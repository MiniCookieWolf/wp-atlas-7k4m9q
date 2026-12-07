import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BODY_SYSTEMS, type AnatomyDatabase } from '../src/data/types';
import {
  applyExteriorXray,
  applyZoneXray,
  resolveMeshSystem,
  SYSTEM_COLORS,
  xrayColorForMesh,
} from '../src/game/systems/xray';

const SAMPLE_ANATOMY: AnatomyDatabase = {
  stomach_body: {
    name: 'Body of stomach',
    system: 'digestive',
    zone: 'stomach',
    function: 'Stores and churns chyme.',
    omniLines: ['Line 1.', 'Line 2.'],
  },
  sinoatrial_node: {
    name: 'SA node',
    system: 'circulatory',
    zone: 'heart',
    function: 'Primary cardiac pacemaker.',
    omniLines: ['Line 1.', 'Line 2.'],
  },
};

describe('xray overlay lookup & rendering', () => {
  it('defines art-bible colours for every BODY_SYSTEMS entry', () => {
    for (const sys of BODY_SYSTEMS) {
      expect(SYSTEM_COLORS[sys]).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('resolves anatomyIds with GLB duplicate suffixes and skips _-prefixed architecture', () => {
    expect(resolveMeshSystem('stomach_body', SAMPLE_ANATOMY)).toBe('digestive');
    expect(resolveMeshSystem('stomach_body_1', SAMPLE_ANATOMY)).toBe('digestive');
    expect(resolveMeshSystem('sinoatrial_node.001', SAMPLE_ANATOMY)).toBe('circulatory');
    expect(resolveMeshSystem('_stomach_sleeve_cardia', SAMPLE_ANATOMY)).toBeNull();
    expect(resolveMeshSystem('unknown_mesh', SAMPLE_ANATOMY)).toBeNull();
    expect(xrayColorForMesh('stomach_body', SAMPLE_ANATOMY)).toBe(SYSTEM_COLORS.digestive);
    expect(xrayColorForMesh('_wall', SAMPLE_ANATOMY)).toBeNull();
  });

  it('tints matching zone meshes, dims others, and restores original materials cleanly', () => {
    const group = new THREE.Group();
    const sharedMat = new THREE.MeshStandardMaterial({ color: '#cccccc' });
    const stomachMesh = new THREE.Mesh(new THREE.BoxGeometry(), sharedMat);
    stomachMesh.name = 'stomach_body_1';
    const sleeveMesh = new THREE.Mesh(new THREE.BoxGeometry(), sharedMat);
    sleeveMesh.name = '_stomach_sleeve_cardia';
    group.add(stomachMesh, sleeveMesh);

    applyZoneXray(group, SAMPLE_ANATOMY, 'digestive');
    const stomachMat = stomachMesh.material as THREE.MeshStandardMaterial;
    const sleeveMat = sleeveMesh.material as THREE.MeshStandardMaterial;
    expect(stomachMat).not.toBe(sharedMat);
    expect(`#${stomachMat.color.getHexString()}`).toBe(SYSTEM_COLORS.digestive);
    expect(stomachMat.transparent).toBe(false);
    expect(sleeveMat.transparent).toBe(true);
    expect(sleeveMat.opacity).toBeCloseTo(0.25);

    applyZoneXray(group, SAMPLE_ANATOMY, null);
    expect(stomachMesh.material).toBe(sharedMat);
    expect(sleeveMesh.material).toBe(sharedMat);
    expect(sharedMat.transparent).toBe(false);
    expect(sharedMat.opacity).toBe(1);
  });

  it('applies semi-transparency to exterior Linda and restores on clear', () => {
    const group = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: '#c85a28' });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), furMat);
    mesh.name = '_linda_body';
    group.add(mesh);

    applyExteriorXray(group, 'circulatory');
    expect((mesh.material as THREE.MeshStandardMaterial).transparent).toBe(true);
    expect((mesh.material as THREE.MeshStandardMaterial).opacity).toBeCloseTo(0.32);

    applyExteriorXray(group, null);
    expect(mesh.material).toBe(furMat);
    expect(furMat.opacity).toBe(1);
  });
});
