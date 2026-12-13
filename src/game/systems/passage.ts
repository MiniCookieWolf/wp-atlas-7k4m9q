import { Vector3 as V } from 'three';
import type { CollisionWorld } from './collision';
import type { FlightBounds } from './flight';
import type { NavWaypoint } from './navGraph';

type Sample = { p: V; cost: number; score: number; parent?: Sample };
type Field = Pick<CollisionWorld, 'clearance' | 'passageClear'>;
const axes = [
  new V(1, 0, 0),
  new V(0, 1, 0),
  new V(0, 0, 1),
  new V(-1, 0, 0),
  new V(0, -1, 0),
  new V(0, 0, -1),
];

function inside(p: V, box: FlightBounds, r: number) {
  return (
    p.x >= box.min[0] + r &&
    p.x <= box.max[0] - r &&
    p.y >= box.min[1] + r &&
    p.y <= box.max[1] - r &&
    p.z >= box.min[2] + r &&
    p.z <= box.max[2] - r
  );
}

/** Bounded A* in the current collision volume. Each edge is a swept sphere.
 * The generator yields regularly so a closed wall cannot stall a phone frame. */
export function* routeAround(
  field: Field,
  from: V,
  goal: V,
  r: number,
  box: FlightBounds,
  fine = false,
): Generator<void, V[] | null> {
  const step = Math.max(r * 1.2, Math.min(from.distanceTo(goal) / 9, r * (fine ? 2.2 : 5)));
  const open: Sample[] = [{ p: from.clone(), cost: 0, score: 0 }];
  const costs = new Map<string, number>();
  const key = (p: V) => [p.x - from.x, p.y - from.y, p.z - from.z].map((x) => Math.round(x / step)).join(',');
  costs.set(key(from), 0);
  let budget = performance.now();
  for (let n = 0; open.length && n < (fine ? 580 : 320); n++) {
    if (performance.now() - budget > 2 || n % 24 === 23) {
      yield;
      budget = performance.now();
    }
    let best = 0;
    for (let j = 1; j < open.length; j++) if (open[j]!.score < open[best]!.score) best = j;
    const node = open.splice(best, 1)[0]!;
    if (node.cost > costs.get(key(node.p))!) continue;
    if (field.passageClear(node.p, goal, r)) {
      const path = [goal.clone()];
      for (let at: Sample | undefined = node; at?.parent; at = at.parent) path.unshift(at.p);
      // String pulling is allowed only when the whole chord fits.
      const simple: V[] = [];
      let p = from;
      for (let i = 0; i < path.length; i++) {
        while (i + 1 < path.length && field.passageClear(p, path[i + 1]!, r)) i++;
        p = path[i]!;
        simple.push(p);
      }
      return simple;
    }
    for (const dir of axes) {
      const p = node.p.clone().addScaledVector(dir, step);
      if (!inside(p, box, r)) continue;
      const id = key(p);
      if ((costs.get(id) ?? Infinity) <= node.cost + step) continue;
      const gap = field.clearance(p, 3 * r);
      if (gap < r || !field.passageClear(node.p, p, r)) continue;
      const cost = node.cost + step * (1 + (0.14 * r) / gap);
      if (cost >= (costs.get(id) ?? Infinity)) continue;
      costs.set(id, cost);
      open.push({ p, cost, score: cost + p.distanceTo(goal), parent: node });
    }
  }
  return null;
}

/** Only rejoin an existing route, inside the current zone, at a point
 * with room for the entire hull in any orientation and a clear departure. */
export function safeRejoin(field: Field, from: V, points: V[], idx: number, r: number, box: FlightBounds) {
  const clearance = r * 1.75;
  for (let i = idx; i < points.length; i++) {
    const p = points[i]!;
    if (
      from.distanceTo(p) < clearance ||
      !inside(p, box, clearance) ||
      field.clearance(p, clearance) < clearance
    )
      continue;
    const next = points[i + 1];
    if (
      next &&
      !field.passageClear(
        p,
        p.clone().lerp(next, Math.min(1, (2 * r) / Math.max(0.0001, p.distanceTo(next)))),
        r,
      )
    )
      continue;
    return i;
  }
  return -1;
}

export class ProgressWatch {
  best = Infinity;
  age = 0;
  stage = 0;
  observe(remaining: number, dt: number, threshold: number) {
    if (remaining + threshold < this.best) {
      this.best = remaining;
      this.age = 0;
      this.stage = 0;
    } else this.age += dt;
    const stage = this.age >= 5 ? 3 : this.age >= 3 ? 2 : this.age >= 1.5 ? 1 : 0;
    if (stage <= this.stage) return 0;
    this.stage = stage;
    return stage;
  }
}

export interface RouteTrack {
  idx: number;
  waypoints: V[];
  finalPos: V;
  meta?: NavWaypoint[];
  smoothedDir?: V | null;
  nav?: {
    watch: ProgressWatch;
    search?: ReturnType<typeof routeAround>;
    through: number;
    lastProbe: number;
    phase: number;
    recoveries: number;
  };
}

export function followPassage(
  track: RouteTrack,
  field: Field,
  pos: V,
  radius: number,
  bounds: FlightBounds,
  dt: number,
  allowPhase: boolean,
) {
  const nav = (track.nav ??= {
    watch: new ProgressWatch(),
    through: 0,
    lastProbe: 0,
    phase: 0,
    recoveries: 0,
  });
  const pts = track.waypoints;
  // Only look ahead around a bend if the entire chord is clear; never skip past a membrane gate.
  let advanced = false;
  while (track.idx < pts.length - 1) {
    if (track.meta?.[track.idx]?.membrane) break;
    const d = pos.distanceTo(pts[track.idx]!);
    if (
      d > Math.max(radius * 1.6, 0.035) &&
      (d > radius * 7 || !field.passageClear(pos, pts[track.idx + 1]!, radius * 1.08))
    )
      break;
    track.idx++;
    advanced = true;
  }
  if (advanced) {
    nav.search = undefined;
    nav.lastProbe = 0;
    nav.watch = new ProgressWatch();
  }
  const target = pts[track.idx]!;
  const distance = pos.distanceTo(target);
  nav.lastProbe -= dt;
  nav.phase = Math.max(0, nav.phase - dt);
  const stage = nav.watch.observe(distance, dt, Math.max(radius * 0.75, 0.016));
  if (stage === 3) {
    // Closed valves and intact membranes are never implicit shortcuts.
    const i = allowPhase && nav.recoveries < 8 ? safeRejoin(field, pos, pts, track.idx, radius, bounds) : -1;
    if (i < 0) return { failed: true };
    nav.recoveries++;
    nav.phase = 0.85;
    nav.watch = new ProgressWatch();
    nav.search = undefined;
    track.idx = i;
    return { landing: pts[i]!, facing: pts[i + 1] ?? pts[i]!.clone().multiplyScalar(2).sub(pos) };
  }
  if (stage || (!nav.search && nav.lastProbe <= 0)) {
    nav.lastProbe = 0.45;
    if (!track.meta?.[track.idx]?.membrane && (stage || !field.passageClear(pos, target, radius))) {
      const n = stage === 2 ? 9 : 4;
      let i = Math.min(pts.length - 1, track.idx + n);
      for (; i > track.idx && field.clearance(pts[i]!, radius) < radius; i--) {
        /* skip occluded samples */
      }
      nav.through = i;
      nav.search = routeAround(field, pos.clone(), pts[i]!.clone(), radius, bounds, stage === 2);
    }
  }
  if (nav.search) {
    const result = nav.search.next();
    if (result.done) {
      nav.search = undefined;
      if (result.value && field.passageClear(pos, result.value[0]!, radius)) {
        const replaced = nav.through - track.idx + 1;
        pts.splice(track.idx, replaced, ...result.value);
        if (track.meta) {
          track.meta.splice(
            track.idx,
            replaced,
            ...result.value.map((p) => ({ pos: p.clone() })),
          );
        }
        // Preserve stalled time. Replanning alone is not actual progress.
        nav.watch.best = Math.min(nav.watch.best, pos.distanceTo(pts[track.idx]!));
      }
    }
  }
  return {
    guidance:
      nav.phase > 0
        ? ('phasing' as const)
        : nav.search || nav.watch.age >= 1.5
          ? ('rerouting' as const)
          : undefined,
    shrink: nav.watch.age >= 1.5,
  };
}
