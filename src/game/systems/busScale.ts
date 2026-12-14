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

/** Cruise speed in metres/second: 1–10 bus lengths/s up to 100%, up to 20 bus lengths/s at 200%, ×2.5 with boost. */
export function flightSpeed(speedSlider: number, length: number, boost: boolean): number {
  const s = Math.min(2, Math.max(0, speedSlider));
  const lengthsPerSecond = s <= 1 ? 1 + 9 * s : 10 * s;
  return lengthsPerSecond * length * (boost ? 2.5 : 1);
}

/** Smooth speed multiplier for Autopilot flight (0.35× at 0%, 1.0× at 50%, 1.67× at 100%, 3.0× at 200%, ×2.5 boost). */
export function autopilotSpeedMultiplier(speedSlider: number, boost = false): number {
  const s = Math.min(2, Math.max(0, speedSlider));
  const base = s <= 0.5 ? 0.35 + (s / 0.5) * 0.65 : 1 + ((s - 0.5) * 2) / 1.5;
  return base * (boost ? 2.5 : 1);
}

/** Autopilot cruise speed in world units/sec, scaling smoothly with the Speed slider (0..2) and boost. */
export function autopilotSpeed(
  speedSlider: number,
  length: number,
  unit: number,
  zoneId: string,
  boost: boolean,
  speedLimit?: number,
): number {
  const manual = flightSpeed(speedSlider, length, boost);
  const mult = autopilotSpeedMultiplier(speedSlider, boost);
  const zoneBase = (zoneId === 'exterior' ? 0.34 / unit : 1.15) * mult;
  const desired = Math.max(manual, zoneBase);
  return speedLimit !== undefined ? Math.min(speedLimit, desired) : desired;
}
