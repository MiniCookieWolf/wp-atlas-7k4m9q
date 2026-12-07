// H4 (= C3.4) X-Ray / system overlay rendering helpers.
// Matches art-bible §2.1 body-system palette and preserves original GLB materials losslessly.
import * as THREE from 'three';
import type { AnatomyDatabase, BodySystem } from '../../data/types';

/** Art-bible §2.1 palette for all 11 body systems. */
export const SYSTEM_COLORS: Record<BodySystem, string> = {
  digestive: '#e88b7d',
  respiratory: '#f09ca8',
  circulatory: '#c73642',
  nervous: '#f2d15b',
  skeletal: '#efe8d8',
  muscular: '#b84c4c',
  endocrine: '#d98c3e',
  lymphatic: '#74b87e',
  urinary: '#d9ad4e',
  integumentary: '#d4622a',
  reproductive: '#b57c99',
};

const DUP_SUFFIX = /(?:_\d+|\.\d{3})$/;

/** Look up an object's or ancestor's BodySystem from `anatomy` (strips duplicate GLB suffixes, skips `_` names). */
export function resolveMeshSystem(meshName: string, anatomy: AnatomyDatabase): BodySystem | null {
  if (!meshName || meshName.startsWith('_')) return null;
  if (Object.hasOwn(anatomy, meshName)) return anatomy[meshName]!.system;
  const base = meshName.replace(DUP_SUFFIX, '');
  if (base !== meshName && Object.hasOwn(anatomy, base)) return anatomy[base]!.system;
  return null;
}

/** Return the art-bible X-ray tint hex for `meshName`, or `null` when non-scannable / uncatalogued. */
export function xrayColorForMesh(meshName: string, anatomy: AnatomyDatabase): string | null {
  const sys = resolveMeshSystem(meshName, anatomy);
  return sys ? SYSTEM_COLORS[sys] : null;
}

function resolveObjectSystem(obj: THREE.Object3D, anatomy: AnatomyDatabase): BodySystem | null {
  for (let o: THREE.Object3D | null = obj; o; o = o.parent) {
    const sys = resolveMeshSystem(o.name, anatomy);
    if (sys) return sys;
  }
  return null;
}

type Mat = THREE.Material;

function getOrCreateXrayMaterials(mesh: THREE.Mesh): Mat[] {
  const saved = mesh.userData as { __xrayOrig?: Mat | Mat[]; __xrayClone?: Mat[] };
  if (!saved.__xrayOrig) saved.__xrayOrig = mesh.material;
  if (!saved.__xrayClone) {
    const src = Array.isArray(saved.__xrayOrig) ? saved.__xrayOrig : [saved.__xrayOrig];
    saved.__xrayClone = src.map((m) => m.clone());
  }
  mesh.material = Array.isArray(saved.__xrayOrig) ? saved.__xrayClone : saved.__xrayClone[0]!;
  return saved.__xrayClone;
}

function restoreMaterials(mesh: THREE.Mesh): void {
  const saved = mesh.userData as { __xrayOrig?: Mat | Mat[]; __xrayClone?: Mat[] };
  if (!saved.__xrayOrig) return;
  mesh.material = saved.__xrayOrig;
  if (saved.__xrayClone) {
    for (const m of saved.__xrayClone) m.dispose();
    delete saved.__xrayClone;
  }
  delete saved.__xrayOrig;
}

function setMatColor(m: Mat, hex: string, emissiveIntensity: number): void {
  const std = m as THREE.MeshStandardMaterial;
  if (std.color?.isColor) std.color.set(hex);
  if (std.emissive?.isColor) {
    std.emissive.set(hex);
    std.emissiveIntensity = emissiveIntensity;
  }
  std.transparent = false;
  std.opacity = 1;
  std.depthWrite = true;
  std.needsUpdate = true;
}

function dimMaterial(m: Mat, opacity: number): void {
  const std = m as THREE.MeshStandardMaterial;
  if (std.emissive?.isColor) {
    std.emissive.setHex(0x000000);
    std.emissiveIntensity = 0;
  }
  std.transparent = true;
  std.opacity = opacity;
  std.depthWrite = false;
  std.needsUpdate = true;
}

/**
 * Inside interior zones: highlight meshes matching `activeSystem` in their system colour and fade non-matching
 * geometry; restore original materials cleanly when `activeSystem === null`.
 */
export function applyZoneXray(root: THREE.Object3D, anatomy: AnatomyDatabase, activeSystem: BodySystem | null): void {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (!activeSystem) {
      restoreMaterials(mesh);
      return;
    }
    const sys = resolveObjectSystem(mesh, anatomy);
    const mats = getOrCreateXrayMaterials(mesh);
    if (sys === activeSystem) {
      for (const m of mats) setMatColor(m, SYSTEM_COLORS[sys], 0.45);
    } else {
      for (const m of mats) dimMaterial(m, 0.25);
    }
  });
}

/**
 * Exterior view: make Linda semi-transparent (`opacity = 0.32`) while any X-ray system overlay is active, restoring
 * her opaque materials cleanly when X-ray turns off.
 */
export function applyExteriorXray(root: THREE.Object3D, activeSystem: BodySystem | null): void {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (!activeSystem) {
      restoreMaterials(mesh);
      return;
    }
    const mats = getOrCreateXrayMaterials(mesh);
    for (const m of mats) {
      m.transparent = true;
      m.opacity = 0.32;
      m.depthWrite = false;
      m.needsUpdate = true;
    }
  });
}
