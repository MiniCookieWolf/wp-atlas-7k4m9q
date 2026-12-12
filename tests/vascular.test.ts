import { expect, it } from 'vitest';
import anatomy from '../public/content/linda/anatomy.json';
import linda from '../public/content/linda/classmate.json';
import { ports, vessels, route, toVessel } from '../src/ui/hud/vascularRoutes';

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
