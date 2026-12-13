import { describe, expect, it } from 'vitest';
import anatomy from '../public/content/linda/anatomy.json';
import linda from '../public/content/linda/classmate.json';
import { network, ports, vessels, route, toVessel } from '../src/ui/hud/vascularRoutes';
import { getVascularSilhouette } from '../src/ui/hud/vascularSilhouettes';

it('covers every authored bloodstream landmark and organ portal', () => {
  const parts = Object.entries(anatomy)
    .filter(([, e]) => e.zone === 'bloodstream')
    .map(([id]) => id);
  const exits = linda.zones.find((z) => z.id === 'bloodstream')!.entrances!;
  expect(new Set(vessels.map((v) => v.id))).toEqual(new Set(parts));
  expect(Object.keys(ports).sort()).toEqual(exits.map((e) => e.to).sort());
  for (const from of Object.keys(ports)) {
    for (const part of parts) expect(toVessel(from, part).at(-1)?.vessel.id).toBe(part);
    for (const exit of exits) {
      let node = from;
      for (const { vessel, reverse } of route(from, exit.to)) {
        expect(reverse ? vessel.to : vessel.from).toBe(node);
        node = reverse ? vessel.from : vessel.to;
      }
      expect(node).toBe(exit.to);
    }
  }
});

function parseOutlinePoints(path: string): Array<[number, number]> {
  const nums = path.match(/-?\d+(?:\.\d+)?/g) ?? [];
  const pts: Array<[number, number]> = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    pts.push([Number(nums[i]), Number(nums[i + 1])]);
  }
  return pts;
}

function pointInPoly(px: number, py: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

describe('vascularSilhouettes', () => {
  it('provides distinct silhouette and wolf X-ray for Vixen and keeps Linda fallback intact', () => {
    const lindaBody = getVascularSilhouette('linda');
    const vixenBody = getVascularSilhouette('vixen');
    const fallbackBody = getVascularSilhouette('unknown_classmate');

    expect(lindaBody.id).toBe('linda');
    expect(fallbackBody).toEqual(lindaBody);
    expect(vixenBody.id).toBe('vixen');
    expect(vixenBody.outline).not.toBe(lindaBody.outline);
    expect(vixenBody.accents).toBeTruthy();
    expect(vixenBody.xray.skull).toBeTruthy();
    expect(vixenBody.xray.tailBones).toBeTruthy();
    expect(vixenBody.xray.bones).not.toBe(lindaBody.xray.bones);
  });

  it('encloses every blood vessel point and organ port inside Vixen’s silhouette', () => {
    const vixenPoly = parseOutlinePoints(getVascularSilhouette('vixen').outline);
    expect(vixenPoly.length).toBeGreaterThan(50);

    for (const [key, [x, y]] of Object.entries(ports)) {
      expect(pointInPoly(x, y, vixenPoly), `port ${key} (${x},${y})`).toBe(true);
    }
    for (const v of network) {
      for (const [x, y] of v.points) {
        expect(pointInPoly(x, y, vixenPoly), `vessel ${v.id} (${x},${y})`).toBe(true);
      }
    }
  });

  it('provides unique whale X-ray and enclosed silhouette for Maris', () => {
    const lindaBody = getVascularSilhouette('linda');
    const marisBody = getVascularSilhouette('maris');
    expect(marisBody.id).toBe('maris');
    expect(marisBody.outline).not.toBe(lindaBody.outline);
    expect(marisBody.accents).toBeTruthy();
    expect(marisBody.xray.skull).toBeTruthy();
    expect(marisBody.xray.tailBones).toBeTruthy();

    const marisPoly = parseOutlinePoints(marisBody.outline);
    expect(marisPoly.length).toBeGreaterThan(50);
    for (const [key, [x, y]] of Object.entries(ports)) {
      expect(pointInPoly(x, y, marisPoly), `maris port ${key} (${x},${y})`).toBe(true);
    }
    for (const v of network) {
      for (const [x, y] of v.points) {
        expect(pointInPoly(x, y, marisPoly), `maris vessel ${v.id} (${x},${y})`).toBe(true);
      }
    }
  });
});
