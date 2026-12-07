/** Omnibus length in world units (metres) at full size (art-bible §5.1: ~25 cm). */
export const BUS_LENGTH = 0.25;
/** Smallest size factor (slider 0). 0.25 m × 0.002 = 0.5 mm. */
export const MIN_WORLD_SCALE = 0.002;

/** Map the 0..1 size slider to a size factor (log scale: 1 → full size, 0 → MIN_WORLD_SCALE). */
export function worldScale(slider: number): number {
  const t = Math.min(1, Math.max(0, slider));
  return Math.exp(Math.log(MIN_WORLD_SCALE) * (1 - t));
}

/** Bus length in metres for a size slider value. */
export const busLength = (slider: number) => BUS_LENGTH * worldScale(slider);

/** Collision sphere radius in metres (covers the cabin; nose and tail may graze walls). */
export const busRadius = (slider: number) => 0.3 * busLength(slider);

/** Cruise speed in metres/second: 1–10 bus lengths per second, ×2.5 with boost. */
export function flightSpeed(speedSlider: number, length: number, boost: boolean): number {
  const lengthsPerSecond = 1 + 9 * Math.min(1, Math.max(0, speedSlider));
  return lengthsPerSecond * length * (boost ? 2.5 : 1);
}
