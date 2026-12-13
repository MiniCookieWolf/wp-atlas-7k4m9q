// Closed eyelids for Linda's clinical model (`_linda_eyelids`, shown while her eyes are shut).
// Her eyes are painted into the Tripo texture over a bulging eyeball, so a lid copied from the surface looked like
// a domed patch with jagged triangle edges. Instead, each lid is a clean elliptical membrane:
//  - a polar grid laid in the plane of the eye, ray-cast onto the face to find the skin under it;
//  - its rim sits on the skin just outside the painted eye, and the inside is a smooth (Laplace) surface between
//    the rims, raised only as much as needed to clear the eyeball, so the lid reads as a soft closed eye;
//  - its colour is the fur just outside the rim, blended inward, with a curved dark lash line.
// Inspected and tuned with Blender renders (HANDOFF 2026-12-13, claude).
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const lin = (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);

/**
 * @param {object} s body surface in rig rest space: P, N, UV, J, W (flat arrays), I (indices), tex {data, width, height} (RGB)
 * @param {object} o eyes: [{x, y, tilt}], a, b (half-width/height of the lid in the eye plane, m)
 */
export function buildEyelids(s, o) {
  const { P, N, UV, J, W, I, tex } = s;
  const K = o.rings ?? 12,
    S = o.segments ?? 64;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
  geo.setIndex(new T.BufferAttribute(new Uint32Array(I), 1));
  const bvh = new MeshBVH(geo);
  const GI = geo.index.array; // MeshBVH reorders the index buffer: hits refer to this order, not to I
  const V = (i) => new T.Vector3(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
  const sample = (u, v) => {
    const x = Math.min(tex.width - 1, Math.max(0, Math.round(u * tex.width - 0.5))),
      y = Math.min(tex.height - 1, Math.max(0, Math.round(v * tex.height - 0.5)));
    const k = (y * tex.width + x) * 3;
    return [tex.data[k], tex.data[k + 1], tex.data[k + 2]];
  };
  const tri = new T.Triangle(),
    bary = new T.Vector3();
  // skin under a point: ray from outside along -n, returns the hit and its UV / skin weights
  const probe = (origin, n) => {
    const hit = bvh.raycastFirst(new T.Ray(origin, n.clone().negate()), T.DoubleSide);
    if (!hit) return null;
    const f = hit.faceIndex * 3,
      ids = [GI[f], GI[f + 1], GI[f + 2]];
    tri.set(V(ids[0]), V(ids[1]), V(ids[2])).getBarycoord(hit.point, bary);
    const w = [bary.x, bary.y, bary.z];
    const uv = [0, 1].map((k) => ids.reduce((t, id, m) => t + UV[2 * id + k] * w[m], 0));
    const near = ids[w.indexOf(Math.max(...w))];
    const nrm = new T.Vector3();
    ids.forEach((id, m) => nrm.addScaledVector(new T.Vector3(N[3 * id], N[3 * id + 1], N[3 * id + 2]), w[m]));
    return { point: hit.point, uv, near, nrm: nrm.normalize() };
  };

  const pos = [],
    js = [],
    ws = [],
    skinN = [],
    eyeN = [],
    rimT = [],
    col = [],
    idx = [],
    report = [];
  for (const eye of o.eyes) {
    // eye frame: average normal of the front-facing skin inside the eye
    const n = new T.Vector3(),
      c = new T.Vector3();
    let count = 0;
    // eyes are given either as a front-projection centre {x, y} (forward-facing eyes) or as a 3D centre and the
    // direction the eye faces {centre, dir} (side-facing eyes, e.g. Maris)
    const at = eye.centre && new T.Vector3(...eye.centre),
      dir = eye.dir && new T.Vector3(...eye.dir).normalize();
    for (let i = 0; i < P.length / 3; i++) {
      if (at) {
        if (V(i).distanceTo(at) > Math.max(o.a, o.b) || N[3 * i] * dir.x + N[3 * i + 1] * dir.y + N[3 * i + 2] * dir.z < 0.2) continue;
      } else {
        const dx = (P[3 * i] - eye.x) / o.a,
          dy = (P[3 * i + 1] - eye.y) / o.b;
        if (dx * dx + dy * dy > 1 || P[3 * i + 2] < 0.02 || N[3 * i + 2] < 0.1) continue;
      }
      n.x += N[3 * i];
      n.y += N[3 * i + 1];
      n.z += N[3 * i + 2];
      c.add(V(i));
      count++;
    }
    n.normalize();
    c.divideScalar(count);
    if (at) c.copy(at); // a given centre wins: dense lash geometry would pull the average off the eye
    const e1 = new T.Vector3(1, 0, 0).projectOnPlane(n).normalize().applyAxisAngle(n, eye.tilt ?? 0);
    const e2 = new T.Vector3().crossVectors(n, e1).normalize();
    if (e2.y < 0) e2.negate();
    const flat = (r, th) => c.clone().addScaledVector(e1, o.a * r * Math.cos(th)).addScaledVector(e2, o.b * r * Math.sin(th));
    const ring = (k) => (k === 0 ? [0] : [...Array(S).keys()]);
    // grid cells: g[k][j] -> { h (height along n), col, near, r, th }
    const g = [];
    for (let k = 0; k <= K; k++) {
      g.push(
        ring(k).map((j) => {
          const r = k / K,
            th = (j / S) * Math.PI * 2;
          const p = probe(flat(r, th).addScaledVector(n, 0.08), n);
          return {
            r,
            th,
            hs: p ? p.point.clone().sub(c).dot(n) : 0,
            ns: p ? p.nrm : n.clone(),
            near: p ? p.near : 0,
          };
        }),
      );
    }
    // rim colour: fur just outside the painted eye outline. Median of three radii, then a median along the ring,
    // so stray dark texels (outline, brow edge) never reach the lid edge
    const med = (list) => [0, 1, 2].map((m) => list.map((q) => q[m]).sort((x, y) => x - y)[list.length >> 1]);
    const ringCol = g[K].map((cell) =>
      med(
        (o.rimColour ?? [1.25, 1.35, 1.45]).map((rr) => {
          const q = probe(flat(rr, cell.th).addScaledVector(n, 0.08), n);
          return q ? sample(...q.uv).map(lin) : [0.5, 0.2, 0.05];
        }),
      ),
    );
    const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    g[K].forEach((cell, j) => {
      const fur = med([...Array(9).keys()].map((m) => ringCol[(j + m - 4 + S) % S]));
      // match the skin exactly at the rim unless that texel is part of the painted outline
      const q = probe(flat(1, cell.th).addScaledVector(n, 0.08), n);
      const here = q ? sample(...q.uv).map(lin) : fur;
      cell.rim = lum(here) > 0.97 * lum(fur) ? here : fur;
    });
    // Laplace membrane between the rims for height and colour (rim values fixed)
    for (const cell of g.flat()) {
      cell.h = g[K][0].hs;
      cell.c = [...g[K][0].rim];
    }
    for (const cell of g[K]) {
      cell.h = cell.hs + (o.rimLift ?? 0.0002);
      cell.c = cell.rim;
    }
    const nb = (k, j) => {
      if (k === 0) return g[1];
      const out = [g[k][(j + 1) % S], g[k][(j + S - 1) % S], g[k + 1][j], k === 1 ? g[0][0] : g[k - 1][j]];
      return out;
    };
    for (let it = 0; it < 600; it++)
      for (let k = 0; k < K; k++)
        g[k].forEach((cell, j) => {
          const list = nb(k, j);
          cell.h = list.reduce((t, q) => t + q.h, 0) / list.length;
          cell.c = [0, 1, 2].map((m) => list.reduce((t, q) => t + q.c[m], 0) / list.length);
        });
    // lift just enough to clear the eyeball, then relax so the lift has no creases
    const clear = o.clearance ?? 0.0012;
    let bulge = 0;
    for (const cell of g.flat()) {
      bulge = Math.max(bulge, cell.hs - cell.h);
      cell.h = Math.max(cell.h + (o.dome ?? 0.001) * (1 - cell.r * cell.r), cell.hs + clear);
    }
    for (let it = 0; it < 40; it++)
      for (let k = 0; k < K; k++)
        g[k].forEach((cell, j) => {
          const list = nb(k, j);
          cell.h = Math.max(list.reduce((t, q) => t + q.h, 0) / list.length, cell.hs + clear);
        });
    report.push({ x: eye.x ?? eye.centre[0], bulgeMm: +(bulge * 1000).toFixed(1) });
    // vertices
    const base = pos.length / 3;
    const id = (k, j) => base + (k === 0 ? 0 : 1 + (k - 1) * S + j);
    for (let k = 0; k <= K; k++)
      g[k].forEach((cell) => {
        const p = flat(cell.r, cell.th).addScaledVector(n, cell.h);
        pos.push(p.x, p.y, p.z);
        skinN.push(cell.ns);
        rimT.push(T.MathUtils.smoothstep(cell.r, 0.7, 1));
        if (J) {
          js.push(...J.slice(4 * cell.near, 4 * cell.near + 4));
          ws.push(...W.slice(4 * cell.near, 4 * cell.near + 4));
        }
        eyeN.push(n);
        // closed-lid lash line: a thin arc that curves down in the middle, fading at the corners
        const u = cell.r * Math.cos(cell.th),
          v = cell.r * Math.sin(cell.th);
        const crease = -0.12 - 0.2 * (1 - u * u);
        const t = Math.max(0, 1 - Math.abs(v - crease) / 0.1) * (1 - T.MathUtils.smoothstep(Math.abs(u), 0.82, 0.98));
        const lash = (o.lash ?? [38, 22, 16]).map(lin);
        const shade = 1 - 0.12 * Math.max(0, 1 - Math.abs(v - crease - 0.18) / 0.25); // soft shadow above the lashes
        const tone = 1 - (o.innerShade ?? 0.06) * (1 - cell.r * cell.r); // lids sit a touch darker than the brow
        col.push(...cell.c.map((f, m) => f * shade * tone + (lash[m] - f * shade * tone) * t), 1);
      });
    for (let j = 0; j < S; j++) idx.push(id(0, 0), id(1, j), id(1, (j + 1) % S));
    for (let k = 1; k < K; k++)
      for (let j = 0; j < S; j++) {
        const a = id(k, j),
          b = id(k, (j + 1) % S),
          cc = id(k + 1, j),
          d = id(k + 1, (j + 1) % S);
        idx.push(a, cc, b, b, cc, d);
      }
  }
  // orient triangles outward and compute smooth normals
  const pv = (i) => new T.Vector3(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]);
  const nrm = new Float32Array(pos.length);
  for (let f = 0; f < idx.length; f += 3) {
    const [a, b, cc] = [pv(idx[f]), pv(idx[f + 1]), pv(idx[f + 2])];
    const fn = new T.Vector3().crossVectors(b.clone().sub(a), cc.clone().sub(a));
    if (fn.dot(eyeN[idx[f]]) < 0) {
      [idx[f + 1], idx[f + 2]] = [idx[f + 2], idx[f + 1]];
      fn.negate();
    }
    for (const i of [idx[f], idx[f + 1], idx[f + 2]]) for (let m = 0; m < 3; m++) nrm[3 * i + m] += fn.getComponent(m);
  }
  // blend toward the skin's own normal near the rim so the lid edge shades like the face around it
  for (let i = 0; i < nrm.length / 3; i++) {
    const v = new T.Vector3(nrm[3 * i], nrm[3 * i + 1], nrm[3 * i + 2]).normalize().lerp(skinN[i], rimT[i]).normalize();
    nrm[3 * i] = v.x;
    nrm[3 * i + 1] = v.y;
    nrm[3 * i + 2] = v.z;
  }
  return { pos: new Float32Array(pos), nrm, js: new Uint16Array(js), ws: new Float32Array(ws), col: new Float32Array(col), idx: new Uint32Array(idx), report };
}
