import { busLength } from '../../game/systems/busScale';

export interface ZoneScaleRange {
  min: number;
  max: number;
}

/**
 * Anatomically sensible bus-size slider bounds (`0..1` log scale matching `busScale.ts`) per zone.
 * Every zone's ceiling stays at or above the `maxBusScale` thresholds needed to enter or exit it.
 */
export const ZONE_SCALE_LIMITS: Record<string, ZoneScaleRange> = {
  exterior: { min: 0, max: 1 }, // 500 µm – 25.0 cm
  stomach: { min: 0, max: 0.55 }, // 500 µm – 1.5 cm
  large_intestine: { min: 0, max: 0.45 }, // 500 µm – 8.2 mm
  heart: { min: 0, max: 0.5 }, // 500 µm – 1.1 cm
  bloodstream: { min: 0, max: 0.3 }, // 500 µm – 3.2 mm
  mouth: { min: 0, max: 0.35 }, // 500 µm – 4.4 mm
  small_intestine: { min: 0, max: 0.25 }, // 500 µm – 2.4 mm
  brain: { min: 0, max: 0.4 }, // 500 µm – 6.0 mm
  pharynx: { min: 0, max: 0.3 }, // 500 µm – 3.2 mm
  esophagus: { min: 0, max: 0.25 }, // 500 µm – 2.4 mm (fits lumen & LES portal)
  trachea: { min: 0, max: 0.25 }, // 500 µm – 2.4 mm
  nasal_cavity: { min: 0, max: 0.3 }, // 500 µm – 3.2 mm
  hepatobiliary: { min: 0, max: 0.25 }, // 500 µm – 2.4 mm
  lungs: { min: 0, max: 0.25 }, // 500 µm – 2.4 mm
  nephron:{min:0,max:.09}, renal_vessels:{min:0,max:.15},
  urinary: { min: 0, max: 0.29 }, // 500 µm – 4.4 mm
  musculoskeletal: { min: 0, max: 0.5 }, // 500 µm – 1.1 cm
  integumentary: { min: 0, max: 0.3 }, // 500 µm – 3.2 mm
  reproductive_tract: { min: 0, max: 0.3 }, // 500 µm – 3.2 mm
};

const DEFAULT_INTERIOR_RANGE: ZoneScaleRange = { min: 0, max: 0.3 };

/** Return the allowed size slider range `[min, max]` for a zone id. */
export function getZoneScaleRange(zoneId: string): ZoneScaleRange {
  return ZONE_SCALE_LIMITS[zoneId] ?? DEFAULT_INTERIOR_RANGE;
}

/** Minimum default Speed slider (`0..1`) applied on entering long tubular zones so travel feels brisk without Boost. */
export const ZONE_MIN_DEFAULT_SPEED: Record<string, number> = {
  esophagus: 0.96,
  small_intestine: 0.96,
  large_intestine: 0.96,
  trachea: 0.86,
};

/** Return the minimum default speed slider (`0..1`) when entering `zoneId`, or `null` if none. */
export function getZoneDefaultSpeed(zoneId: string): number | null {
  return ZONE_MIN_DEFAULT_SPEED[zoneId] ?? null;
}

/** Format a size slider value (`0..1`) as real-world Omnibus length in `m`, `cm`, `mm`, or `µm`. */
export function formatBusLength(slider: number, zoneId?: string, sizeScale = 1): string {
  const meters = busLength(slider, zoneId) * sizeScale;
  if (meters >= 1) return `${meters.toFixed(1)} m`;
  if (meters >= 0.01) return `${(meters * 100).toFixed(1)} cm`;
  if (meters >= 0.001) return `${(meters * 1000).toFixed(1)} mm`;
  return `${Math.round(meters * 1_000_000)} µm`;
}
