import * as THREE from 'three';
import type { TissueTone } from '../../data/types';

export interface ResolvedTissueTone {
  hueShiftDeg: number;
  saturationScale: number;
  lightnessScale: number;
  uvulaColor: string;
  ambientColor: string;
  fogHueShiftDeg: number;
}

const DEFAULT_TONE: ResolvedTissueTone = {
  hueShiftDeg: 0,
  saturationScale: 1,
  lightnessScale: 1,
  uvulaColor: '#df6b77',
  ambientColor: '#fff1e9',
  fogHueShiftDeg: 0,
};

/** Signature internal mucosa tones keyed by classmate id so shared zone GLBs render distinctly per host. */
export const CLASSMATE_TISSUE_TONES: Readonly<Record<string, ResolvedTissueTone>> = {
  linda: DEFAULT_TONE,
  vixen: {
    hueShiftDeg: -16,
    saturationScale: 0.96,
    lightnessScale: 0.85,
    uvulaColor: '#cc6177',
    ambientColor: '#f8edf3',
    fogHueShiftDeg: -14,
  },
  maris: {
    hueShiftDeg: -10,
    saturationScale: 0.92,
    lightnessScale: 0.78,
    uvulaColor: '#b8586e',
    ambientColor: '#f0ecf5',
    fogHueShiftDeg: -10,
  },
};

function hashClassmateId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shiftHexColor(hex: string, hueShiftDeg: number, satScale: number, lightScale: number): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  const h = (((hsl.h + hueShiftDeg / 360) % 1) + 1) % 1;
  const s = THREE.MathUtils.clamp(hsl.s * satScale, 0, 1);
  const l = THREE.MathUtils.clamp(hsl.l * lightScale, 0, 1);
  c.setHSL(h, s, l);
  return `#${c.getHexString()}`;
}

/**
 * Resolve the runtime internal tissue tone for a classmate. Explicit `override` wins, then curated
 * `CLASSMATE_TISSUE_TONES`, and unknown future classmates receive a deterministic natural flesh-pink variation.
 */
export function resolveTissueTone(classmateId: string, override?: TissueTone): ResolvedTissueTone {
  const curated = CLASSMATE_TISSUE_TONES[classmateId];
  if (curated && !override) return curated;
  if (override) {
    const base = curated ?? DEFAULT_TONE;
    const hueShiftDeg = override.hueShiftDeg;
    const saturationScale = override.saturationScale ?? base.saturationScale;
    const lightnessScale = override.lightnessScale ?? base.lightnessScale;
    return {
      hueShiftDeg,
      saturationScale,
      lightnessScale,
      uvulaColor:
        override.uvulaColor ??
        shiftHexColor(DEFAULT_TONE.uvulaColor, hueShiftDeg, saturationScale, lightnessScale),
      ambientColor:
        override.ambientColor ?? shiftHexColor(DEFAULT_TONE.ambientColor, hueShiftDeg * 0.5, 1, 1),
      fogHueShiftDeg: override.fogHueShiftDeg ?? Math.round(hueShiftDeg * 0.85),
    };
  }

  // Deterministic subtle variation for unconfigured future classmates.
  const h = hashClassmateId(classmateId);
  const u1 = ((h & 0xff) / 255);
  const u2 = (((h >>> 8) & 0xff) / 255);
  const u3 = (((h >>> 16) & 0xff) / 255);
  const hueShiftDeg = Math.round(-18 + u1 * 28); // [-18, +10]
  const saturationScale = +(0.92 + u2 * 0.14).toFixed(3); // [0.92, 1.06]
  const lightnessScale = +(0.86 + u3 * 0.19).toFixed(3); // [0.86, 1.05]
  return {
    hueShiftDeg,
    saturationScale,
    lightnessScale,
    uvulaColor: shiftHexColor(DEFAULT_TONE.uvulaColor, hueShiftDeg, saturationScale, lightnessScale),
    ambientColor: shiftHexColor(DEFAULT_TONE.ambientColor, hueShiftDeg * 0.5, 1, 1),
    fogHueShiftDeg: Math.round(hueShiftDeg * 0.85),
  };
}

/** True when the resolved tone is a strict no-op (warm coral baseline). */
export function isIdentityTissueTone(tone: ResolvedTissueTone): boolean {
  return (
    Math.abs(tone.hueShiftDeg) < 1e-4 &&
    Math.abs(tone.saturationScale - 1) < 1e-4 &&
    Math.abs(tone.lightnessScale - 1) < 1e-4
  );
}

/**
 * Skip per-classmate re-tinting when a zone already uses a character-specific GLB under `models/<id>/`
 * (e.g. `models/vixen/zones/mouth.glb`); apply it to all shared/reused GLBs and placeholders.
 */
export function shouldTintZoneForClassmate(zoneModel: string | undefined, classmateId: string): boolean {
  if (!zoneModel) return true;
  const clean = zoneModel.replace(/^\/+/, '');
  return !clean.startsWith(`models/${classmateId}/`);
}

const hslTmp = { h: 0, s: 0, l: 0 };

/**
 * Returns 0..1 weight indicating whether `color` belongs to mucosal / visceral coral-pink flesh rather than
 * tooth enamel, bone, bile, nerve yellow, green lymph, blue/violet veins, or vivid arterial crimson.
 */
export function fleshTintWeight(color: THREE.Color): number {
  color.getHSL(hslTmp);
  const hDeg = (((hslTmp.h * 360) % 360) + 360) % 360;

  let wHue = 0;
  if (hDeg >= 332 || hDeg <= 16) {
    wHue = 1;
  } else if (hDeg > 16 && hDeg < 30) {
    wHue = 1 - THREE.MathUtils.smoothstep(hDeg, 16, 30);
  } else if (hDeg > 315 && hDeg < 332) {
    wHue = THREE.MathUtils.smoothstep(hDeg, 315, 332);
  }
  if (wHue <= 0) return 0;

  // Exclude low-saturation greys/whites and ultra-saturated bright arterial reds.
  const wSatLow = THREE.MathUtils.smoothstep(hslTmp.s, 0.08, 0.18);
  const wSatHigh = 1 - THREE.MathUtils.smoothstep(hslTmp.s, 0.84, 0.94);
  // Exclude near-black shadows and bright ivory/white highlights.
  const wLightLow = THREE.MathUtils.smoothstep(hslTmp.l, 0.03, 0.08);
  const wLightHigh = 1 - THREE.MathUtils.smoothstep(hslTmp.l, 0.76, 0.86);

  return THREE.MathUtils.clamp(wHue * wSatLow * wSatHigh * wLightLow * wLightHigh, 0, 1);
}

/** Compute the classmate-shifted tissue color without mutating `color` (unless `target === color`). */
export function shiftTissueColor(
  color: THREE.Color,
  tone: ResolvedTissueTone,
  target = new THREE.Color(),
): THREE.Color {
  if (isIdentityTissueTone(tone)) return target.copy(color);
  const w = fleshTintWeight(color);
  if (w <= 1e-4) return target.copy(color);

  color.getHSL(hslTmp);
  const h = (((hslTmp.h + (tone.hueShiftDeg / 360) * w) % 1) + 1) % 1;
  const s = THREE.MathUtils.clamp(hslTmp.s * THREE.MathUtils.lerp(1, tone.saturationScale, w), 0, 1);
  const l = THREE.MathUtils.clamp(hslTmp.l * THREE.MathUtils.lerp(1, tone.lightnessScale, w), 0, 1);
  return target.setHSL(h, s, l);
}

/** Shift an interior fog/background color subtly toward the classmate's mucosal palette. */
export function shiftFogHex(hex: string, tone: ResolvedTissueTone): string {
  if (Math.abs(tone.fogHueShiftDeg) < 1e-4) return hex;
  const c = new THREE.Color(hex);
  c.getHSL(hslTmp);
  const hDeg = (((hslTmp.h * 360) % 360) + 360) % 360;
  // Only warm/reddish fog tones need alignment; preserve cool blue/green system accents.
  const weight = hDeg >= 300 || hDeg <= 35 ? 1 : 0.35;
  const h = (((hslTmp.h + (tone.fogHueShiftDeg / 360) * weight) % 1) + 1) % 1;
  c.setHSL(h, hslTmp.s, hslTmp.l);
  return `#${c.getHexString()}`;
}

interface MaterialTissueUserData {
  __tissueOrigColor?: THREE.Color;
}

interface GeometryTissueUserData {
  __tissueOrigVCol?: ArrayLike<number>;
}

function collectMeshMaterials(mesh: THREE.Mesh): THREE.Material[] {
  const xrayOrig = (mesh.userData as { __xrayOrig?: THREE.Material | THREE.Material[] }).__xrayOrig;
  const source = xrayOrig ?? mesh.material;
  return Array.isArray(source) ? source : [source];
}

const colorScratch = new THREE.Color();
const outScratch = new THREE.Color();

/**
 * Apply classmate-specific flesh shading across a zone scene's materials and vertex-color buffers.
 * Caches pristine originals in `userData` so calling repeatedly is idempotent and restoring leaves
 * cached `ZoneLibrary` GLB scenes completely clean for other classmates.
 */
export function applyClassmateTissueTone(root: THREE.Object3D, tone: ResolvedTissueTone): void {
  if (isIdentityTissueTone(tone)) {
    restoreClassmateTissueTone(root);
    return;
  }

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.name.startsWith('_nocollide_exit_')) return;

    for (const mat of collectMeshMaterials(mesh)) {
      if (!mat) continue;
      const std = mat as THREE.MeshStandardMaterial;
      if (std.color?.isColor) {
        const ud = mat.userData as MaterialTissueUserData;
        if (!ud.__tissueOrigColor) {
          ud.__tissueOrigColor = std.color.clone();
        }
        shiftTissueColor(ud.__tissueOrigColor, tone, std.color);
      }
    }

    let vcol = mesh.geometry?.getAttribute?.('color');
    // GLB may pack color bytes alongside position and normal floats. Never
    // tint the whole shared array or restore a stale snapshot over live geometry.
    if (vcol instanceof THREE.InterleavedBufferAttribute) {
      const { array, count, itemSize, data, offset, normalized } = vcol;
      const packed = array.slice(0, count * itemSize);
      for (let i = 0; i < count; i++) {
        const start = i * data.stride + offset;
        packed.set(array.subarray(start, start + itemSize), i * itemSize);
      }
      vcol = new THREE.BufferAttribute(packed, itemSize, normalized);
      mesh.geometry.setAttribute('color', vcol);
    }
    if (vcol && (vcol.itemSize === 3 || vcol.itemSize === 4)) {
      const gud = mesh.geometry.userData as GeometryTissueUserData;
      const arr = vcol.array as Float32Array | Uint8Array | Uint16Array;
      if (!gud.__tissueOrigVCol) {
        gud.__tissueOrigVCol = arr.slice();
      }
      const orig = gud.__tissueOrigVCol;
      const isNormalizedInt = !(arr instanceof Float32Array);
      const maxVal = arr instanceof Uint16Array ? 65535 : 255;
      const stride = vcol.itemSize;
      for (let i = 0; i < vcol.count; i++) {
        const base = i * stride;
        const r = orig[base]!;
        const g = orig[base + 1]!;
        const b = orig[base + 2]!;
        if (isNormalizedInt) {
          colorScratch.setRGB(r / maxVal, g / maxVal, b / maxVal);
          shiftTissueColor(colorScratch, tone, outScratch);
          arr[base] = Math.round(THREE.MathUtils.clamp(outScratch.r, 0, 1) * maxVal);
          arr[base + 1] = Math.round(THREE.MathUtils.clamp(outScratch.g, 0, 1) * maxVal);
          arr[base + 2] = Math.round(THREE.MathUtils.clamp(outScratch.b, 0, 1) * maxVal);
        } else {
          colorScratch.setRGB(r, g, b);
          shiftTissueColor(colorScratch, tone, outScratch);
          arr[base] = outScratch.r;
          arr[base + 1] = outScratch.g;
          arr[base + 2] = outScratch.b;
        }
      }
      vcol.needsUpdate = true;
    }
  });
}

/** Restore exact original GLB material and vertex colors cached before per-classmate tissue shading. */
export function restoreClassmateTissueTone(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;

    for (const mat of collectMeshMaterials(mesh)) {
      if (!mat) continue;
      const std = mat as THREE.MeshStandardMaterial;
      const ud = mat.userData as MaterialTissueUserData;
      if (ud.__tissueOrigColor && std.color?.isColor) {
        std.color.copy(ud.__tissueOrigColor);
        delete ud.__tissueOrigColor;
      }
    }

    const vcol = mesh.geometry?.getAttribute?.('color');
    if (vcol) {
      const gud = mesh.geometry.userData as GeometryTissueUserData;
      if (gud.__tissueOrigVCol) {
        const arr = vcol.array as Float32Array | Uint8Array | Uint16Array;
        const orig = gud.__tissueOrigVCol;
        for (let i = 0; i < orig.length; i++) {
          arr[i] = orig[i]!;
        }
        vcol.needsUpdate = true;
        delete gud.__tissueOrigVCol;
      }
    }
  });
}
