// Advance an animation clip safely. Scenario poses are single-frame clips with zero duration; three.js wraps looping
// time with time / duration, so advancing one turns its time (and the posed bones) into NaN and the model vanishes.
// Zero-length clips are therefore held, never advanced.
import type { AnimationAction, AnimationMixer } from 'three';

export const HELD_CLIP_S = 1e-4;

export function isHeldClip(action: AnimationAction): boolean {
  return action.getClip().duration < HELD_CLIP_S;
}

/** Step `action` by `dt` seconds, or jump to `seek` seconds when given. Held (zero-length) clips stay on their pose. */
export function stepClip(mixer: AnimationMixer, action: AnimationAction, dt: number, seek: number | null = null): void {
  if (isHeldClip(action)) {
    action.time = 0;
    mixer.update(0);
    return;
  }
  if (seek !== null) {
    action.time = seek;
    mixer.update(0);
  } else if (dt !== 0) {
    mixer.update(dt);
  }
}
