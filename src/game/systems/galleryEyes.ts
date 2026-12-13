// Gallery eye states (C5.8): open (no blink), idle blinking, or closed. Characters close their eyes two ways:
// Linda shows a separate `_linda_eyelids` mesh, Vixen drives a `blink` morph target. Both read eyeClosure().
import type { GalleryEyes } from '../../ui/gallery/catalog';

export const BLINK_PERIOD_S = 4.2;
const BLINK_AT_S = 3.2; // when in each period the lids are fully shut
const BLINK_HALF_S = 0.12; // half the blink length

/** How shut the eyes are at `t` seconds: 0 open, 1 closed. */
export function eyeClosure(mode: GalleryEyes, t: number): number {
  if (mode === 'closed') return 1;
  if (mode === 'open') return 0;
  const phase = ((t % BLINK_PERIOD_S) + BLINK_PERIOD_S) % BLINK_PERIOD_S;
  return Math.max(0, 1 - Math.abs(phase - BLINK_AT_S) / BLINK_HALF_S);
}

/** A lid mesh can only be on or off: it shows once the eyes are past half shut. */
export const lidsShown = (closure: number) => closure >= 0.5;
