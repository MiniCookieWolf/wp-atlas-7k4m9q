import { Vector3, MathUtils } from 'three';
import { getZoneNavWaypoints } from './autopilot';
import { mealRoutes, type MealFrame } from './lindaMeal';
import { followPassage, type RouteTrack } from './passage';
import type { FlightBounds } from './flight';
import type { CollisionWorld } from './collision';
import { getPeristalsisParams, wavePhase } from './peristalsis';

const order = ['mouth', 'pharynx', 'esophagus', 'stomach', 'small_intestine', 'large_intestine', 'exterior'];
export function downstream(zone: string) {
  const i = order.indexOf(zone);
  return i < 0 ? undefined : order[i + 1];
}

// SI acceleration outside. In magnified interiors use effective gravity and higher
// viscous drag so a submillimetre hull cannot fall across a whole room in a frame.
export function gravityStep(v: Vector3, dt: number, unit: number) {
  const drag = unit === 1 ? 0.45 : 4;
  const terminal = unit === 1 ? 9.81 / drag : 1.85;
  v.y = MathUtils.damp(v.y, -terminal, drag, dt);
}

export function buildTransit(zone: string, from: Vector3, end: Vector3): RouteTrack {
  const curve = zone === 'pharynx' ? mealRoutes.pharynx : zone === 'esophagus' ? mealRoutes.esophagus : null;
  let waypoints: Vector3[];
  if (curve) {
    const pts = curve.getSpacedPoints(zone === 'pharynx' ? 16 : 42);
    const nearest = pts.reduce(
      (best, p, i) => (from.distanceToSquared(p) < from.distanceToSquared(pts[best]!) ? i : best),
      0,
    );
    waypoints = pts.slice(Math.min(pts.length - 1, nearest + 1));
  } else {
    waypoints = getZoneNavWaypoints(zone, from, end);
  }
  return { idx: 0, waypoints, finalPos: end };
}

export function waveSpeed(zone: string, scenario: string, frame: MealFrame, p: Vector3) {
  if (zone === 'mouth') return 5.4 * Math.max(frame.tongue, frame.swallow);
  // A small residual drift keeps the ship in the posterior channel between pulses.
  if (zone === 'pharynx') return .38 + 4.22 * frame.swallow;
  if (zone === 'esophagus') return frame.esophagus >= -0.09 && frame.esophagus <= 1.1 ? 2.55 : 0.16;
  const params = getPeristalsisParams(zone, scenario);
  const phase = wavePhase(params, p);
  const pulse = 0.5 + 0.5 * Math.sin(frame.seconds * params.frequency - phase + 0.35);
  return (0.19 + 1.92 * pulse ** 2) * Math.min(1.3, params.frequency);
}

// A moving tongue can cross a microscopic hull between two rendered frames.
// Cast down from the oral lumen after deformation, before integrating gravity.
// This also bridges small gaps between the papillae and the floor of the mouth.
const above = new Vector3(),
  below = new Vector3();
export function supportTongue(world: CollisionWorld, pos: Vector3, radius: number, vel: Vector3) {
  if (Math.abs(pos.x) > 0.84 || pos.z > 2.31 || pos.z < -2.42 || pos.y > 0.12) return;
  above.set(pos.x, 0.135, pos.z);
  below.set(pos.x, -0.72, pos.z);
  const surface = above.y - world.sweepDistance(above, below);
  const bottom = surface + radius * 1.12;
  if (pos.y < bottom) {
    pos.y = bottom;
    vel.y = Math.max(0, vel.y);
  }
}

// Only advance the recovery timer during active propulsion. Quiet intervals
// between swallows are intentional. Reuse the hull-clearance search on bends.
export function carry(
  track: RouteTrack,
  world: CollisionWorld,
  pos: Vector3,
  radius: number,
  bounds: FlightBounds,
  dt: number,
  speed: number,
  vel: Vector3,
) {
  const step = followPassage(track, world, pos, radius, bounds, dt, true);
  if (step.landing) pos.copy(step.landing);
  if (step.failed) track.nav = undefined;
  const target = track.waypoints[track.idx]!;
  const aim = target.clone().sub(pos);
  const rate = Math.min(speed, aim.length() / dt);
  vel.lerp(aim.normalize().multiplyScalar(rate), 1 - Math.exp(-19 * dt));
  return step.shrink || step.failed;
}
