/** Omnibus length in world units (metres) at full size (art-bible §5.1: ~25 cm). */
export const BUS_LENGTH = 0.25;
/** Smallest size factor (slider 0). 0.25 m × 0.002 = 0.5 mm. */
export const MIN_WORLD_SCALE = 0.002;

const minimum = (zone?: string) =>
  zone === 'nephron' ? 0.000014 : zone === 'renal_vessels' ? 0.00008 : MIN_WORLD_SCALE;
export const renalCap = (zone: string) => (zone === 'nephron' ? 0.09 : zone === 'renal_vessels' ? 0.15 : 1);
/** Map the 0..1 size slider to a size factor (log scale: 1 → full size, 0 → MIN_WORLD_SCALE). */
export function worldScale(slider: number, zone?: string): number {
  const t = Math.min(1, Math.max(0, slider));
  return Math.exp(Math.log(minimum(zone)) * (1 - t));
}

/** Bus length in metres for a size slider value. */
export const busLength = (slider: number, zone?: string) => BUS_LENGTH * worldScale(slider, zone);

/** Collision sphere radius in metres (covers the cabin; nose and tail may graze walls). */
export const busRadius = (slider: number, zone?: string) => 0.3 * busLength(slider, zone);

/** Inverse of `busRadius(slider) / unit`: returns the largest `busScale` slider fitting inside `worldRadius`. */
export function busScaleForRadius(worldRadius: number, unit = 1, zone?: string): number {
  const factor = (worldRadius * unit) / (0.3 * BUS_LENGTH);
  if (factor >= 1) return 1;
  if (factor <= minimum(zone)) return 0;
  return Math.min(1, Math.max(0, 1 - Math.log(factor) / Math.log(minimum(zone))));
}

/** Cruise speed in metres/second: 1–10 bus lengths per second, ×2.5 with boost. */
export function flightSpeed(speedSlider: number, length: number, boost: boolean): number {
  const lengthsPerSecond = 1 + 9 * Math.min(1, Math.max(0, speedSlider));
  return lengthsPerSecond * length * (boost ? 2.5 : 1);
}
