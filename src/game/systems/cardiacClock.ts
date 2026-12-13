import { createStore } from 'zustand/vanilla';

// Normalized educational timing. One cycle starts at AV closure (S1).
// https://www.ncbi.nlm.nih.gov/books/NBK596723/
export function smooth(t: number) {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}
export function cardiacCycle(beats: number) {
  const phase = beats - Math.floor(beats);
  const ramp = (a: number, b: number) => smooth((phase - a) / (b - a));
  return {
    phase,
    label:
      phase < 0.08
        ? 'Isovolumetric contraction'
        : phase < 0.4
          ? 'Ventricular ejection'
          : phase < 0.48
            ? 'Isovolumetric relaxation'
            : phase < 0.86
              ? 'Ventricular filling'
              : 'Atrial systole',
    av: ramp(0.48, 0.535) * (1 - ramp(0.95, 1)),
    outflow: ramp(0.08, 0.13) * (1 - ramp(0.35, 0.4)),
    atrial: ramp(0.86, 1) + 1 - ramp(0.02, 0.32),
    ventricular: ramp(0.08, 0.4) * (1 - 0.81 * ramp(0.48, 0.78) - 0.19 * ramp(0.86, 1)),
    s1: Math.floor(beats),
    s2: Math.floor(beats - 0.4),
  };
}
export const cardiacStore = createStore(() => ({ ...cardiacCycle(0), bpm: 0, slow: false }));
