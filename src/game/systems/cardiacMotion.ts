import * as T from 'three';
import { cardiacStore, cardiacCycle } from './cardiacClock';
import { RIGHT_HEART } from './cardiacRoute';

export function attachCardiac(scene: T.Object3D, bpm: number, refit: () => void) {
  const reset: Array<() => void> = [];
  const move: Array<(c: ReturnType<typeof cardiacCycle>) => void> = [];
  let beats = 0,
    last = 0;
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    if (o.name === 'erythrocytes') {
      const path = new T.CatmullRomCurve3(RIGHT_HEART.map((p) => new T.Vector3(...p)));
      const home = o.position.clone();
      move.push(() => o.position.copy(path.getPointAt((beats / 3) % 1)).sub(new T.Vector3(-1.62, 1.4, 0)));
      reset.push(() => o.position.copy(home));
    }

    const key = o.userData.drive as 'av' | 'outflow' | 'atrial' | 'ventricular';
    const source = o.geometry as T.BufferGeometry;
    if (!key || !source.getAttribute('_motion')) return;
    const g = source.clone();
    o.geometry = g;
    reset.push(() => {
      o.geometry = source;
      g.dispose();
    });
    function packed(name: string) {
      const attr = g.getAttribute(name);
      if (!attr) return;
      const data = new T.BufferAttribute(new Float32Array(attr.count * 3), 3);
      for (let i = 0; i < attr.count; i++) data.setXYZ(i, attr.getX(i), attr.getY(i), attr.getZ(i));
      g.setAttribute(name, data);
      return data;
    }
    const displacement = packed('_motion');
    if (!key || !displacement) return;
    const pos = packed('position')!;
    const base = pos.array.slice(),
      extra = packed('_tension');
    pos.setUsage(T.DynamicDrawUsage);
    move.push((c) => {
      const a = c[key];
      for (let i = 0; i < base.length; i++)
        pos.array[i] = base[i]! + a * displacement.array[i]! + (extra ? extra.array[i]! * c.ventricular : 0);
      pos.needsUpdate = true;
      if (key === 'av' || key === 'outflow') g.computeVertexNormals();
    });
    reset.push(() => {
      pos.array.set(base);
      pos.needsUpdate = true;
      g.computeVertexNormals();
    });
  });
  return {
    update(seconds: number) {
      beats += (((seconds - last) * bpm) / 60) * (cardiacStore.getState().slow ? 0.25 : 1);
      last = seconds;
      const cycle = cardiacCycle(beats);
      cardiacStore.setState({ ...cycle, bpm });
      for (const fn of move) fn(cycle);
      refit();
    },
    dispose() {
      reset.forEach((f) => f());
      cardiacStore.setState({ ...cardiacCycle(0), bpm: 0, slow: false });
    },
  };
}
