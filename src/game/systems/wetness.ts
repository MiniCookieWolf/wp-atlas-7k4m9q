// Wet / dry skin (Maris): wetness 0 (dry) .. 1 (just out of the water). Pure maths, no three.js, so the UI
// (Gallery slider) and the game share one drying curve. Rendering lives in src/game/scenes/wetSkin.ts.

/** Seconds out of the water for her skin to lose half its remaining wetness. */
export const DRY_HALF_LIFE_S = 45;
/** Seconds in the water to go from fully dry to fully wet. */
export const SOAK_S = 1.5;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Advance wetness by `dt` seconds: soaks quickly while submerged, dries exponentially in the air. */
export function stepWetness(wetness: number, dt: number, submerged: boolean): number {
  if (submerged) return clamp01(wetness + dt / SOAK_S);
  return clamp01(wetness * 0.5 ** (dt / DRY_HALF_LIFE_S));
}

/** Wetness after `seconds` out of the water, starting from `start`. */
export const wetnessAfter = (start: number, seconds: number) => stepWetness(start, seconds, false);

export interface WetLook {
  /** surface roughness: matte when dry, glossy when wet */
  roughness: number;
  /** albedo multiplier: wet skin reads darker */
  albedo: number;
}

export const DRY_LOOK: WetLook = { roughness: 0.72, albedo: 1 };
export const WET_LOOK: WetLook = { roughness: 0.1, albedo: 0.8 };

/** Look for a given wetness (the shader also varies it in patches, so drying is uneven). */
export function wetLook(wetness: number): WetLook {
  const w = clamp01(wetness);
  return {
    roughness: DRY_LOOK.roughness + (WET_LOOK.roughness - DRY_LOOK.roughness) * w,
    albedo: DRY_LOOK.albedo + (WET_LOOK.albedo - DRY_LOOK.albedo) * w,
  };
}
