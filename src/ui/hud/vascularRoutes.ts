// Schematic network of the authored bloodstream landmarks. Junctions are
// navigation points, not claims that arteries connect directly to veins.
export const ports: Record<string, [number, number, string]> = {
  brain: [190, 47, 'Brain'],
  heart: [198, 159, 'Heart'],
  lungs: [277, 135, 'Lungs'],
  integumentary: [66, 190, 'Skin'],
  hepatobiliary: [110, 236, 'Liver'],
  small_intestine: [119, 302, 'Intestine'],
  urinary: [264, 263, 'Kidneys'],
  reproductive_tract: [144, 365, 'Uterus'],
  musculoskeletal: [256, 443, 'Muscle'],
};
export const nodes: Record<string, [number, number]> = {
  ...Object.fromEntries(Object.entries(ports).map(([id, [x, y]]) => [id, [x, y] as [number, number]])),
  arch: [192, 116],
  svc: [163, 123],
  chest: [199, 207],
  hepatic: [199, 229],
  gut: [199, 278],
  renal: [199, 294],
  pelvis: [199, 329],
  return: [168, 211],
  kidneyReturn: [168, 312],
};
export const colors = { rich: '#ff626d', poor: '#55baff', portal: '#c290ff', plexus: '#ed91ce' };
export type Vessel = {
  id: string;
  type: keyof typeof colors;
  points: [number, number][];
  from: string;
  to: string;
};
function link(
  id: string,
  type: Vessel['type'],
  from: string,
  to: string,
  ...via: [number, number][]
): Vessel {
  return { id, type, from, to, points: [nodes[from]!, ...via, nodes[to]!] };
}
export const vessels = [
  link('thoracic_aorta', 'rich', 'heart', 'arch', [177, 147], [177, 121]),
  link('thoracic_aorta', 'rich', 'arch', 'chest', [213, 119], [215, 179]),
  link('internal_carotid_artery', 'rich', 'arch', 'brain', [200, 92], [210, 65]),
  link('internal_jugular_vein', 'poor', 'brain', 'svc', [168, 56], [161, 88]),
  link('superior_vena_cava', 'poor', 'svc', 'heart', [162, 155], [180, 165]),
  link('pulmonary_artery_branch', 'poor', 'heart', 'lungs', [229, 129], [255, 116]),
  link('pulmonary_vein_branch', 'rich', 'lungs', 'heart', [265, 161], [234, 171]),
  link('cutaneous_vascular_plexus', 'plexus', 'chest', 'integumentary', [145, 194], [98, 200]),
  link('abdominal_aorta', 'rich', 'chest', 'hepatic'),
  link('abdominal_aorta', 'rich', 'hepatic', 'gut'),
  link('abdominal_aorta', 'rich', 'gut', 'renal'),
  link('abdominal_aorta', 'rich', 'renal', 'pelvis'),
  link('celiac_hepatic_artery', 'rich', 'hepatic', 'hepatobiliary', [154, 240]),
  link('superior_mesenteric_artery', 'rich', 'gut', 'small_intestine', [152, 286]),
  link('hepatic_portal_vein', 'portal', 'small_intestine', 'hepatobiliary', [97, 280], [99, 255]),
  link('hepatic_vein', 'poor', 'hepatobiliary', 'return', [127, 218]),
  link('inferior_vena_cava', 'poor', 'kidneyReturn', 'return', [169, 276]),
  link('inferior_vena_cava', 'poor', 'return', 'heart', [171, 179]),
  link('renal_artery', 'rich', 'renal', 'urinary', [230, 271]),
  link('renal_vein', 'poor', 'urinary', 'kidneyReturn', [257, 289], [229, 310]),
  link('internal_iliac_uterine_artery', 'rich', 'pelvis', 'reproductive_tract', [164, 346]),
  link('femoral_nutrient_artery', 'rich', 'pelvis', 'musculoskeletal', [236, 358], [246, 400]),
];

export type Leg = { vessel: Vessel; reverse: boolean };
export function route(start: string, target: string): Leg[] {
  const queue = [{ at: start, legs: [] as Leg[] }];
  const seen = new Set([start]);
  for (const { at, legs } of queue) {
    if (at === target) return legs;
    for (const vessel of vessels) {
      if (vessel.from !== at && vessel.to !== at) continue;
      const reverse = vessel.to === at;
      const next = reverse ? vessel.from : vessel.to;
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push({ at: next, legs: [...legs, { vessel, reverse }] });
    }
  }
  return [];
}
export function toVessel(start: string, id: string): Leg[] {
  const vessel = vessels.find((v) => v.id === id);
  if (!vessel) return [];
  const a = route(start, vessel.from),
    b = route(start, vessel.to);
  const reverse = b.length < a.length;
  return [...(reverse ? b : a), { vessel, reverse }];
}
