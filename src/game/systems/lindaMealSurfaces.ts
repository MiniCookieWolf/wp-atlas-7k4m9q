import * as T from 'three';
import { mealRoutes, type MealFrame } from './lindaMeal';

const clamp = T.MathUtils.clamp;
const smooth = T.MathUtils.smoothstep;

// A displacement field shared across the lower arch, cheek walls and tongue.
// Quantized meshes have different local spaces, so coefficients are authored in zone units.
function motion(name: string, p: T.Vector3, lower?: number) {
  const { x, y, z } = p;
  const zero = new T.Vector3();
  if (name === 'soft_palate')
    return [new T.Vector3(0, 0.34, -0.22).multiplyScalar(1 - smooth(z, 0.3, 0.95)), zero, zero];
  if (name === 'vocal_folds' || name === 'vestibular_folds') {
    const seal =
      name === 'vocal_folds'
        ? smooth(y, 1.975, 2.04) * (1 - smooth(y, 2.1, 2.155))
        : smooth(y, 2.34, 2.415) * (1 - smooth(y, 2.415, 2.47));
    return [new T.Vector3(-x * seal, 0, 0), zero, zero];
  }
  const tongue = /tongue|papillae|frenulum/.test(name);
  const tooth = /tooth/.test(name);
  const weight = tooth ? (lower ?? (y < 0.085 ? 1 : 0)) : 1 - smooth(y, -0.24, 0.28);
  const hinge = weight * smooth(z, -1.96, 2.55);
  return [
    new T.Vector3(0, -0.27 * hinge, -0.018 * hinge),
    new T.Vector3((tongue ? 0.067 : 0.034) * hinge, tongue ? 0.04 * x : 0, 0),
    tongue ? new T.Vector3(0, 0.16 * smooth(y, -0.68, -0.22), -0.14 * hinge) : zero,
  ];
}

const esPath = mealRoutes.esophagus.getSpacedPoints(200);
function radialAt(point: T.Vector3) {
  let i = 1;
  while (i < esPath.length - 1 && esPath[i]!.y > point.y) i++;
  const a = esPath[i - 1]!,
    b = esPath[i]!;
  const t = clamp((point.y - a.y) / (b.y - a.y), 0, 1);
  return { radial: point.clone().sub(a.clone().lerp(b, t)).setY(0), u: (i - 1 + t) / 200 };
}

export function animateMealSurfaces(root: T.Object3D, zone: string, refit: () => void) {
  const apply: Array<(f: MealFrame) => void> = [];
  const cleanup: Array<() => void> = [];
  root.updateWorldMatrix(true, true);
  root.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return;
    const name = mesh.name;
    if (!(
      zone === 'mouth' ||
      (zone === 'pharynx' && ['soft_palate', 'epiglottis'].includes(name)) ||
      (zone === 'trachea' && ['vocal_folds', 'vestibular_folds'].includes(name)) ||
      zone === 'esophagus'
    ))
      return;
    const original = mesh.geometry as T.BufferGeometry;
    const position = original.getAttribute('position');
    if (!position) return;
    const geo = original.clone();
    // Keep the petiole fixed at the anterior collar, rotating the entire leaf
    // instead of interpolating its endpoints through the centre of the inlet.
    if (name === 'epiglottis') {
      const hinge = new T.Vector3(0, -1.7, 0.45)
        .addScaledVector(new T.Vector3(0, 1, -0.35).normalize(), 0.365)
        .addScaledVector(new T.Vector3(0, 0.35, 1).normalize(), 0.334);
      const axis = new T.Vector3(1, 0, 0),
        inverse = mesh.matrixWorld.clone().invert();
      const points = Array.from({ length: position.count }, (_, i) =>
        new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).sub(hinge),
      );
      const attr = new T.BufferAttribute(new Float32Array(position.count * 3), 3).setUsage(
        T.DynamicDrawUsage,
      );
      const p = new T.Vector3();
      const rotate = (f: number) => {
        points.forEach((point, i) => {
          p.copy(point)
            .applyAxisAngle(axis, -1.24 * f)
            .add(hinge)
            .applyMatrix4(inverse);
          attr.setXYZ(i, p.x, p.y, p.z);
        });
        attr.needsUpdate = true;
        geo.computeVertexNormals();
      };
      geo.setAttribute('position', attr);
      rotate(0);
      geo.computeBoundingSphere();
      geo.boundingSphere!.radius += 1;
      mesh.geometry = geo;
      apply.push((frame) => rotate(frame.protect));
      cleanup.push(() => {
        mesh.geometry = original;
        geo.dispose();
      });
      return;
    }
    const lower = geo.getAttribute('_lower');
    const velum = name === 'oral_velum' || name === '_arch';
    const local = new T.Matrix3().setFromMatrix4(mesh.matrixWorld).invert();
    const base = new Float32Array(position.count * 3);
    const d1 = new Float32Array(base.length),
      d2 = new Float32Array(base.length),
      d3 = new Float32Array(base.length);
    const u = new Float32Array(position.count);
    const point = new T.Vector3();
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).toArray(base, i * 3);
      point.applyMatrix4(mesh.matrixWorld);
      if (zone === 'esophagus') {
        const sample = radialAt(point);
        sample.radial.applyMatrix3(local).toArray(d1, i * 3);
        u[i] = sample.u;
      } else {
        const [a, b, c] = motion(name, point, lower?.getX(i));
        if (velum)
          a!
            .set(0, 0.145, 0)
            .multiplyScalar(
              (1 - smooth(Math.abs(point.z + 1.68), 0.12, 0.245)) *
                (1 - smooth(Math.abs(point.x), 0.13, 0.39)) *
                smooth(point.y, 0.25, 0.48),
            );
        a!.applyMatrix3(local).toArray(d1, i * 3);
        b!.applyMatrix3(local).toArray(d2, i * 3);
        c!.applyMatrix3(local).toArray(d3, i * 3);
        u[i] = smooth(point.z, -1.8, 1.45);
      }
    }
    const attr = new T.BufferAttribute(base.slice(), 3).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position', attr);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const margin = 0.75 * Math.sqrt(local.elements.reduce((sum, x) => sum + x * x, 0));
    geo.boundingSphere!.radius += margin;
    geo.boundingBox!.expandByScalar(margin);
    mesh.geometry = geo;
    apply.push((frame) => {
      const oral = zone === 'mouth';
      const closure = zone === 'trachea' ? frame.protect : frame.swallow;
      for (let i = 0; i < position.count; i++) {
        let a = velum ? frame.swallow : oral ? frame.jaw : closure;
        let c = 0;
        if (zone === 'esophagus') {
          // Dilation at the bolus and a narrowing immediately behind it, including both sphincters.
          const delta = u[i]! - frame.esophagus;
          a =
            0.14 * (1 - smooth(Math.abs(delta), 0, 0.076)) -
            0.225 * (1 - smooth(Math.abs(delta + 0.086), 0, 0.063));
        } else if (oral && frame.tongue > 0) {
          c = frame.tongue * (1 - smooth(Math.abs(frame.transfer - 0.54 * (1 - u[i]!)), 0.06, 0.37));
        }
        for (let j = i * 3; j < i * 3 + 3; j++)
          attr.array[j] = base[j]! + a * d1[j]! + frame.lateral * d2[j]! + c * d3[j]!;
      }
      attr.needsUpdate = true;
      if (zone === 'trachea') geo.computeVertexNormals();
    });
    cleanup.push(() => {
      mesh.geometry = original;
      geo.dispose();
    });
  });
  let last = -Infinity,
    moving = true;
  return {
    update(frame: MealFrame) {
      if (!apply.length || frame.seconds - last < 1 / 30) return;
      const active =
        zone === 'mouth' ||
        (zone === 'esophagus' ? frame.esophagus >= -0.09 && frame.esophagus <= 1.16 : frame.swallow > 0);
      if (!active && !moving) return;
      moving = active;
      last = frame.seconds;
      for (const draw of apply) draw(frame);
      refit();
    },
    dispose() {
      for (const reset of cleanup) reset();
    },
  };
}
