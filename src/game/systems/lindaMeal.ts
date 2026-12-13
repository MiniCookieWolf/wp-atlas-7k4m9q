import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';

const smooth = MathUtils.smoothstep;
const bell = (x: number, a: number, b: number, c: number, d: number) =>
  smooth(x, a, b) * (1 - smooth(x, c, d));
const bites = [
  { length: 16, chews: 8, side: 1 },
  { length: 18, chews: 10, side: -1 },
] as const;
export const mealPeriod = bites[0].length + bites[1].length;

// Seconds from the teeth meeting. Variable chew speed, with a final pause for transfer.
// Components sample the same timeline even if a zone loads during a swallow.
function biteAt(t: number, index: number) {
  const { chews, side } = bites[index]!;
  const duration = chews * 0.7;
  const progress = MathUtils.clamp((t - 0.28) / duration, 0, 1);
  const cycles = chews * progress + 0.13 * Math.sin(progress * Math.PI * 4);
  const chewing = Math.sin(Math.PI * cycles) ** 2 * (0.79 - 0.32 * progress);
  const transfer = t - duration - 0.5;
  const lift = bell(t, -1.65, -0.26, 0.03, 1.24);
  const bite = bell(t, -0.74, -0.28, -0.19, 0.025);
  const release = transfer - 0.68;
  return {
    index,
    side,
    t,
    lift,
    bite,
    transfer,
    release,
    progress,
    look: bell(t, -2, -0.95, -0.76, -0.18),
    jaw: Math.max(bite, chewing),
    lateral: side * Math.sin(2 * Math.PI * cycles) * (1 - progress * 0.65),
    swallow: bell(release, -0.25, 0.12, 0.87, 1.18),
    protect: bell(release, -0.18, 0.11, 0.96, 1.16),
    tongue: bell(transfer, -0.28, 0.22, 0.53, 0.8),
    esophagus: (release - 0.98) / 5.6,
    gastric: release - 6.58,
  };
}
export function sampleMeal(seconds: number) {
  const phase = ((seconds % mealPeriod) + mealPeriod) % mealPeriod;
  const second = phase >= bites[0].length;
  const t = phase - (second ? bites[0].length : 0) - 2.3;
  return {
    seconds,
    ...biteAt(t, second ? 1 : 0),
    previous: biteAt(t + (second ? bites[0].length : bites[1].length), second ? 0 : 1),
  };
}
export type MealFrame = ReturnType<typeof sampleMeal>;
export function gastricAge(frame: MealFrame) {
  return frame.gastric >= 0 ? frame.gastric : frame.previous.gastric;
}

// Zone coordinates use the shared sleeves at both ends. The posterior branch
// of the pharynx leads to the esophagus, never to the anterior airway.
function curve(...points: [number, number, number][]) {
  return new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
}
export const mealRoutes = {
  pharynx: curve(
    [0, 1.35, 1.4],
    [0, 1.23, 0.5],
    [0, 0.9, -0.16],
    [0, 0.04, -0.32],
    [0, -1.12, -0.39],
    [0, -1.9, -0.45],
  ),
  esophagus: curve(
    [0.046, 3.054, -0.238],
    [-0.045, 2, 0.3],
    [-0.103, 1, 0.766],
    [-0.108, 0, 0.99],
    [-0.09, -1.5, 1.205],
    [-0.065, -3, 1.16],
    [-0.07, -4, 0.991],
    [-0.104, -5, 0.712],
    [-0.189, -6, 0.312],
    [-0.33, -7, -0.192],
    [-0.512, -8, -0.735],
    [-0.701, -8.5, -1.158],
    [-0.905, -9.187, -1.631],
  ),
  stomach: curve(
    [-0.145, 1.914, 0.367],
    [-.21,1.68,.22],[-.45,1.57,-.53],[-.97,1.36,-1.59],[-1.02,.18,-1.63],
    [-1.42, -0.62, -1.18],
    [-1.98, -0.85, -1.39],
    [-1.63, -0.48, -1.87],
    [-0.72, -0.53, -2.02],
    [-0.08, -0.7, -1.95],
  ),
  small_intestine: curve(
    [-1.805, 1.794, 0.406],
    [-1.3, 1.8, 0.4],
    [-0.4, 1.9, 0.3],
    [0.7, 1.75, 0.1],
    [1.3, 0.9, 0],
    [1.35, -0.2, 0],
    [1, -1.35, 0.05],
    [-0.1, -1.75, 0.2],
    [-1.2, -1.3, 0.2],
    [-1.6, -0.2, 0.3],
    [-1.2, 0.6, 1.6],
    [0.1, 0.9, 2.3],
  ),
};

export function mealPosition(zone: string, frame: MealFrame, target: Vector3): boolean {
  const { t, side, transfer, release, progress, lateral, esophagus } = frame;
  switch (zone) {
    case 'mouth': {
      const inMouth = smooth(t, -0.22, 0.86);
      const back = smooth(transfer, -0.1, 0.68);
      target.set(
        (side * 0.51 * inMouth * (1 - smooth(progress, 0.73, 1)) + 0.06 * lateral) * (1 - back),
        0.095 - 0.08 * inMouth + 0.075 * frame.jaw + 0.08 * frame.tongue,
        2.65 - 2.91 * inMouth - 0.42 * progress - 1.72 * back,
      );
      return t >= -0.22 && release < 0;
    }
    case 'pharynx':
      if (release < 0 || release >= 0.98) return false;
      mealRoutes.pharynx.getPointAt(release / 0.98, target);
      return true;
    case 'esophagus':
      if (esophagus < 0 || esophagus >= 1) return false;
      mealRoutes.esophagus.getPointAt(esophagus, target);
      return true;
    case 'stomach': {
      const age = gastricAge(frame);
      if (age < 0 || age > 8) return false;
      mealRoutes.stomach.getPointAt(
        age < 1.5 ? (0.48 * age) / 1.5 : 0.48 + (0.52 * (age - 1.5)) / 6.5,
        target,
      );
      return true;
    }
    case 'small_intestine': {
      // Separate, pre-digested contents. A new bite doesn't become chyme in seconds.
      const pulse = frame.seconds % 7.5;
      mealRoutes.small_intestine.getPointAt(Math.min(1, pulse / 7), target);
      return pulse < 7;
    }
    default:
      return false;
  }
}
