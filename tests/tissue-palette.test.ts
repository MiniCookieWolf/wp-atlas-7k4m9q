// @vitest-environment node
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { AnatomyDatabase } from '../src/data/types';
import {
  applyClassmateTissueTone,
  fleshTintWeight,
  isIdentityTissueTone,
  resolveTissueTone,
  restoreClassmateTissueTone,
  shiftFogHex,
  shiftTissueColor,
  shouldTintZoneForClassmate,
} from '../src/game/systems/tissuePalette';
import { applyZoneXray } from '../src/game/systems/xray';

describe('tissuePalette', () => {
  it('resolves Linda as identity, Vixen as berry-rose, and generates deterministic tones for new classmates', () => {
    const linda = resolveTissueTone('linda');
    expect(isIdentityTissueTone(linda)).toBe(true);

    const vixen = resolveTissueTone('vixen');
    expect(isIdentityTissueTone(vixen)).toBe(false);
    expect(vixen.hueShiftDeg).toBeLessThan(0);

    const otterA = resolveTissueTone('river_otter_01');
    const otterB = resolveTissueTone('river_otter_01');
    expect(otterA).toEqual(otterB);
    expect(otterA.hueShiftDeg).toBeGreaterThanOrEqual(-18);
    expect(otterA.hueShiftDeg).toBeLessThanOrEqual(10);

    const custom = resolveTissueTone('linda', { hueShiftDeg: 9, saturationScale: 1.05 });
    expect(custom.hueShiftDeg).toBe(9);
    expect(custom.saturationScale).toBe(1.05);
    expect(custom.lightnessScale).toBe(1);
  });

  it('shifts coral mucosa into berry-rose while leaving teeth, bile, lymph, veins, and vivid blood untouched', () => {
    const vixen = resolveTissueTone('vixen');
    const hsl = { h: 0, s: 0, l: 0 };

    for (const fleshHex of ['#e88b7d', '#d47568', '#c96559']) {
      const shifted = shiftTissueColor(new THREE.Color(fleshHex), vixen);
      shifted.getHSL(hsl);
      const deg = (((hsl.h * 360) % 360) + 360) % 360;
      expect(deg).toBeGreaterThanOrEqual(345);
      expect(deg).toBeLessThanOrEqual(355);
    }

    for (const preservedHex of ['#efe7d6', '#c4a24a', '#4a8e56', '#56397a', '#8cd2e5', '#d92b38']) {
      const orig = new THREE.Color(preservedHex);
      const out = shiftTissueColor(orig, vixen);
      expect(fleshTintWeight(orig)).toBeLessThan(0.06);
      expect(out.r).toBeCloseTo(orig.r, 2);
      expect(out.g).toBeCloseTo(orig.g, 2);
      expect(out.b).toBeCloseTo(orig.b, 2);
    }
  });

  it('skips natively modeled character GLBs and tints reused shared GLBs', () => {
    expect(shouldTintZoneForClassmate('models/vixen/zones/mouth.glb', 'vixen')).toBe(false);
    expect(shouldTintZoneForClassmate('models/linda/zones/pharynx.glb', 'vixen')).toBe(true);
    expect(shouldTintZoneForClassmate('models/linda/zones/stomach.glb', 'vixen')).toBe(true);
    expect(shouldTintZoneForClassmate(undefined, 'vixen')).toBe(true);
  });

  it('applies idempotently across shared materials + vertex colors and restores cleanly with X-ray', () => {
    const sharedMat = new THREE.MeshStandardMaterial({ color: '#e88b7d' });
    const toothMat = new THREE.MeshStandardMaterial({ color: '#efe7d6' });

    const meshA = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), sharedMat);
    meshA.name = 'soft_palate';
    const meshB = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), sharedMat);
    meshB.name = 'pharyngeal_wall';
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), toothMat);
    tooth.name = 'molar_tooth';

    // Vertex-colored mesh (normalized Uint8 RGB like GLTF COLOR_0)
    const vcolGeo = new THREE.BufferGeometry();
    vcolGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
    const origRgb = new Uint8Array([232, 139, 125, 232, 139, 125, 239, 231, 214]);
    vcolGeo.setAttribute('color', new THREE.BufferAttribute(origRgb.slice(), 3, true));
    const vcolMesh = new THREE.Mesh(vcolGeo, new THREE.MeshStandardMaterial({ vertexColors: true }));
    vcolMesh.name = 'stomach_body';

    const root = new THREE.Group();
    root.add(meshA, meshB, tooth, vcolMesh);

    const vixen = resolveTissueTone('vixen');
    const expectedCoral = shiftTissueColor(new THREE.Color('#e88b7d'), vixen);

    // Calling twice on shared materials must not double-shift
    applyClassmateTissueTone(root, vixen);
    applyClassmateTissueTone(root, vixen);

    expect(sharedMat.color.getHexString()).toBe(expectedCoral.getHexString());
    expect(toothMat.color.getHexString()).toBe('efe7d6');

    const tintedAttr = vcolGeo.getAttribute('color').array as Uint8Array;
    expect(tintedAttr[0]).not.toBe(232); // flesh shifted
    expect(tintedAttr[6]).toBe(239); // ivory vertex preserved

    // Compose with X-ray overlay and verify toggle back preserves Vixen tint, then full restore resets to Linda
    const anatomy: AnatomyDatabase = {
      soft_palate: {
        name: 'Soft palate',
        system: 'digestive',
        zone: 'pharynx',
        function: 'Lifts on swallow',
        omniLines: ['Line 1', 'Line 2'],
      },
    };
    applyZoneXray(root, anatomy, 'digestive');
    applyZoneXray(root, anatomy, null);
    expect((meshA.material as THREE.MeshStandardMaterial).color.getHexString()).toBe(
      expectedCoral.getHexString(),
    );

    restoreClassmateTissueTone(root);
    expect(sharedMat.color.getHexString()).toBe('e88b7d');
    const restoredAttr = vcolGeo.getAttribute('color').array as Uint8Array;
    expect(Array.from(restoredAttr)).toEqual(Array.from(origRgb));

    expect(shiftFogHex('#3d1d1a', vixen)).not.toBe('#3d1d1a');
    expect(shiftFogHex('#3d1d1a', resolveTissueTone('linda'))).toBe('#3d1d1a');
  });
});

it('keeps packed positions intact when tinting Vixen and restoring the scene', () => {
  const data = new THREE.InterleavedBuffer(
    new Float32Array([0.82, 0.31, 0.21, 0.83, 0.52, 0.37, 0.79, 0.18, 0.5, 0.9, 0.6, 0.4]),
    6,
  );
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.InterleavedBufferAttribute(data, 3, 0);
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', new THREE.InterleavedBufferAttribute(data, 3, 3));
  const original = data.array.slice();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial());
  applyClassmateTissueTone(mesh, resolveTissueTone('vixen'));
  expect(data.array).toEqual(original);
  expect(geometry.getAttribute('color').getX(0)).not.toBe(original[3]);
  position.setX(1, 9);
  restoreClassmateTissueTone(mesh);
  expect(position.getX(1)).toBe(9);
  expect(geometry.getAttribute('color').getX(0)).toBe(original[3]);
});
