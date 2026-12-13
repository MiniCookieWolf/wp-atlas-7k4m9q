import * as T from 'three';
import rails from './renalRails.json';
export const tracks = Object.fromEntries(
  Object.entries(rails).map(([id, points]) => [id, points.map((p) => new T.Vector3().fromArray(p))]),
) as Record<keyof typeof rails, T.Vector3[]>;
export const wave = (time: number, right = false) => ((time + (right ? 6 : 0)) % 15) / 15;
export function pointOn(path: T.Vector3[], t: number, out: T.Vector3) {
  const i = T.MathUtils.clamp(t, 0, 1) * (path.length - 1),
    k = Math.floor(i);
  return out.copy(path[k]!).lerp(path[Math.min(path.length - 1, k + 1)]!, i - k);
}
const tangent = new T.Vector3();
export function current(id: string, position: T.Vector3, velocity: T.Vector3, speed: number) {
  if (id !== 'nephron' && id !== 'urinary') return;
  const path =
    id === 'nephron'
      ? tracks.nephron
      : position.y < -6
        ? tracks.outlet
        : position.x < 0
          ? tracks.contralateral
          : tracks.urinary;
  let best = Infinity,
    index = 0;
  for (let i = 0; i < path.length; i++) {
    const d = path[i]!.distanceToSquared(position);
    if (d < best) {
      best = d;
      index = i;
    }
  }
  if (best > (path === tracks.outlet ? 6 : 1.7) || index === path.length - 1) return;
  tangent.subVectors(path[index + 1]!, path[index]!).normalize();
  velocity.addScaledVector(tangent, speed * (path === tracks.outlet ? 0.38 : 0.12));
}
// Clamp the two end rings of every moving surface. Refit the collision mesh
// from the very same vertex positions that are rendered.
export function renalMotion(root: T.Object3D, refit: () => void) {
  const reset: (() => void)[] = [],
    write: ((t: number, fill: number, open: number) => void)[] = [];
  const temp = new T.Vector3();
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || !['ureters', 'urinary_bladder', 'urethra'].includes(o.name)) return;
    const source = o.geometry as T.BufferGeometry,
      geometry = source.clone();
    o.geometry = geometry;
    const base = source.getAttribute('position'),
      p = new T.BufferAttribute(new Float32Array(base.count * 3), 3);

    for (let i = 0; i < base.count; i++) p.setXYZ(i, base.getX(i), base.getY(i), base.getZ(i));
    geometry.setAttribute('position', p);
    p.setUsage(T.DynamicDrawUsage);
    const radial = new Float32Array(p.count * 3),
      fractions = new Float32Array(p.count),
      gate = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      temp.fromBufferAttribute(base, i);
      if (o.name === 'ureters') {
        const rail = temp.x < 0 ? tracks.contralateral : tracks.urinary;
        let best = Infinity,
          index = 0;
        for (let j = 0; j < rail.length; j++) {
          const d = rail[j]!.distanceToSquared(temp);
          if (d < best) {
            index = j;
            best = d;
          }
        }
        const f = index / (rail.length - 1);
        fractions[i] = f;
        gate[i] = T.MathUtils.smoothstep(f, 0.2, 0.24) * (1 - T.MathUtils.smoothstep(f, 0.96, 0.995));
        temp.sub(rail[index]!);
      } else if (o.name === 'urinary_bladder') {
        const a = Math.atan2(temp.x, -temp.z),
          b = Math.asin(T.MathUtils.clamp(temp.y / 10, -1, 1));
        gate[i] = T.MathUtils.smoothstep(temp.y, -4, 0) * (1 - T.MathUtils.smoothstep(temp.y, 6, 7.5));
        temp.set(temp.x - 10.6 * Math.cos(b) * Math.sin(a), 0, temp.z + 9.8 * Math.cos(b) * Math.cos(a));
      } else {
        const f = (-temp.y - 10 * Math.sin(1.46)) / 9.8;
        gate[i] = Math.sin(Math.PI * f) ** 2;
        temp.set(temp.x, 0, temp.z - 2.6 * f * f);
      }
      temp.toArray(radial, i * 3);
    }
    write.push((t, fill, open) => {
      const left = wave(t),
        right = wave(t, true);
      for (let i = 0; i < p.count; i++) {
        const delta = fractions[i]! - (base.getX(i) < 0 ? right : left);
        const w =
          gate[i]! *
          (o.name === 'ureters'
            ? -0.21 * Math.exp(-((delta / 0.037) ** 2)) + 0.115 * Math.exp(-(((delta - 0.059) / 0.042) ** 2))
            : o.name === 'urethra'
              ? -0.19 * (1 - open)
              : -0.77 * fill);
        p.setXYZ(
          i,
          base.getX(i) + radial[3 * i]! * w,
          base.getY(i) + radial[3 * i + 1]! * w,
          base.getZ(i) + radial[3 * i + 2]! * w,
        );
      }
      p.needsUpdate = true;
    });
    reset.push(() => {
      o.geometry = source;
      geometry.dispose();
    });
  });
  return {
    update(t: number, fill: number, open: number) {
      write.forEach((f) => f(t, fill, open));
      refit();
    },
    dispose() {
      reset.forEach((f) => f());
    },
  };
}
