import * as THREE from 'three';
import type { AnatomyDatabase } from '../../data/types';
import { resolveAnatomyId } from './scanner';

const HIGHLIGHT_COLOR = new THREE.Color('#18d8ff');
const PULSE_DURATION = 0.7;
const PULSE_GAP = 0.15;
const PULSE_COUNT = 3;
export const HIGHLIGHT_TOTAL_S = PULSE_COUNT * PULSE_DURATION + (PULSE_COUNT - 1) * PULSE_GAP;

interface PatchedTarget {
  mesh: THREE.Mesh;
  originalMaterial: THREE.Material | THREE.Material[];
  clonedMats: THREE.MeshStandardMaterial[];
  baseEmissive: THREE.Color[];
  baseIntensity: number[];
}

/**
 * Flashes every mesh matching an anatomyId with a futuristic cyan-blue emissive glow 3 times
 * over ~2.4 seconds, then cleanly restores the original shared materials.
 */
export class PartHighlighter {
  private patched: PatchedTarget[] = [];
  private elapsed = 0;
  private active = false;

  start(root: THREE.Object3D | null, anatomy: AnatomyDatabase, anatomyId: string): boolean {
    this.restore();
    if (!root || !anatomyId) return false;

    const matched: THREE.Mesh[] = [];
    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh || !m.visible) return;
      if (resolveAnatomyId(m, anatomy) === anatomyId) {
        matched.push(m);
      }
    });
    if (matched.length === 0) return false;

    for (const mesh of matched) {
      const orig = mesh.material;
      const list = Array.isArray(orig) ? orig : [orig];
      const clonedList: THREE.Material[] = [];
      const stdClones: THREE.MeshStandardMaterial[] = [];
      const baseEmissive: THREE.Color[] = [];
      const baseIntensity: number[] = [];

      for (const mat of list) {
        const clone = mat.clone();
        clonedList.push(clone);
        if ('emissive' in clone && clone.emissive instanceof THREE.Color) {
          const std = clone as THREE.MeshStandardMaterial;
          stdClones.push(std);
          baseEmissive.push(std.emissive.clone());
          baseIntensity.push(std.emissiveIntensity ?? 1);
        }
      }
      mesh.material = Array.isArray(orig) ? clonedList : clonedList[0]!;
      this.patched.push({
        mesh,
        originalMaterial: orig,
        clonedMats: stdClones,
        baseEmissive,
        baseIntensity,
      });
    }

    this.elapsed = 0;
    this.active = true;
    return true;
  }

  /** Advance the 3-pulse flash animation; returns true when finished and restored. */
  update(dt: number): boolean {
    if (!this.active) return true;
    this.elapsed += Math.min(Math.max(dt, 0), 0.1);
    if (this.elapsed >= HIGHLIGHT_TOTAL_S) {
      this.restore();
      return true;
    }

    const cycle = PULSE_DURATION + PULSE_GAP;
    const within = this.elapsed % cycle;
    const pulseAmt = within <= PULSE_DURATION ? Math.sin((within / PULSE_DURATION) * Math.PI) : 0;

    for (const target of this.patched) {
      target.clonedMats.forEach((mat, i) => {
        const baseE = target.baseEmissive[i]!;
        const baseI = target.baseIntensity[i]!;
        mat.emissive.copy(baseE).lerp(HIGHLIGHT_COLOR, pulseAmt * 0.92);
        mat.emissiveIntensity = baseI + pulseAmt * 1.45;
      });
    }
    return false;
  }

  restore(): void {
    for (const target of this.patched) {
      const cur = target.mesh.material;
      target.mesh.material = target.originalMaterial;
      const toDispose = Array.isArray(cur) ? cur : [cur];
      for (const m of toDispose) m.dispose();
    }
    this.patched = [];
    this.active = false;
    this.elapsed = 0;
  }
}
