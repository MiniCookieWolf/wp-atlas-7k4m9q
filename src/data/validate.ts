// Pure validation of content JSON. Shared by the runtime loader, unit tests and tools/validate-content.
import { BODY_SYSTEMS, type AnatomyDatabase, type ClassmateConfig, type ClassmateList } from './types';

export interface Issue {
  level: 'error' | 'warning';
  where: string;
  message: string;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const isVec3 = (v: unknown) => Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number');
export const ANATOMY_ID = /^[a-z][a-z0-9_]*$/;
export const UNAWARE_FORBIDDEN_RE =
  /\b(omnibus|pilot|scanner|field journal|headlights?|hull|tour|miniature|shrink|size slider|teleport)\b/i;

export function validateClassmateList(data: unknown, where = 'classmates.json'): Issue[] {
  const issues: Issue[] = [];
  const err = (message: string) => issues.push({ level: 'error', where, message });
  if (!isObj(data) || !Array.isArray(data.classmates)) return [{ level: 'error', where, message: 'must be { "classmates": [...] }' }];
  const ids = new Set<string>();
  data.classmates.forEach((c, i) => {
    if (!isObj(c)) return err(`classmates[${i}] must be an object`);
    if (!isStr(c.id) || !ANATOMY_ID.test(c.id)) err(`classmates[${i}].id must be snake_case`);
    else if (ids.has(c.id)) err(`duplicate classmate id "${c.id}"`);
    else ids.add(c.id);
    if (!isStr(c.displayName)) err(`classmates[${i}].displayName is required`);
    if (!isStr(c.species)) err(`classmates[${i}].species is required`);
    if (typeof c.locked !== 'boolean') err(`classmates[${i}].locked must be true/false`);
  });
  return issues;
}

export function validateClassmateConfig(data: unknown, where = 'classmate.json'): Issue[] {
  const issues: Issue[] = [];
  const err = (message: string) => issues.push({ level: 'error', where, message });
  if (!isObj(data)) return [{ level: 'error', where, message: 'must be an object' }];
  for (const k of ['id', 'displayName', 'species', 'personality'] as const) if (!isStr(data[k])) err(`${k} is required`);
  if (data.sizeScale !== undefined && !(typeof data.sizeScale === 'number' && data.sizeScale > 0))
    err('sizeScale must be a positive number');
  if (!Array.isArray(data.scenarios) || data.scenarios.length === 0) err('scenarios must be a non-empty array');
  else
    data.scenarios.forEach((s, i) => {
      if (!isObj(s) || !isStr(s.id) || !isStr(s.title)) err(`scenarios[${i}] needs id and title`);
      else if (s.busSpawn !== undefined && (!isObj(s.busSpawn) || !isVec3(s.busSpawn.position)))
        err(`scenarios[${i}].busSpawn.position must be [x,y,z]`);
    });
  const zoneIds = new Set<string>(['exterior']);
  const checkEntrances = (list: unknown, at: string) => {
    if (list === undefined) return;
    if (!Array.isArray(list)) return err(`${at}.entrances must be an array`);
    list.forEach((e, j) => {
      if (!isObj(e) || !isStr(e.id) || !isStr(e.to) || !isVec3(e.position) || typeof e.radius !== 'number')
        err(`${at}.entrances[${j}] needs id, to, position [x,y,z], radius`);
      else {
        if (!zoneIds.has(e.to)) err(`${at}.entrances[${j}] leads to unknown zone "${e.to}"`);
        if (e.bone !== undefined && !isStr(e.bone)) err(`${at}.entrances[${j}].bone must be a non-empty string`);
        if (e.boneOffset !== undefined && !isVec3(e.boneOffset))
          err(`${at}.entrances[${j}].boneOffset must be [x,y,z]`);
          if (e.arrival !== undefined && (!isObj(e.arrival) || !isVec3(e.arrival.position) || !isVec3(e.arrival.lookAt)))
            err(`${at}.entrances[${j}].arrival needs position and lookAt`);
      }
    });
  };
  if (!Array.isArray(data.zones)) err('zones must be an array');
  else {
    data.zones.forEach((z, i) => {
      if (!isObj(z) || !isStr(z.id) || !isStr(z.title)) return err(`zones[${i}] needs id and title`);
      zoneIds.add(z.id);
      if (!isObj(z.spawn) || !isVec3(z.spawn.position)) err(`zones[${i}] (${z.id}) spawn.position must be [x,y,z]`);
      if (z.unitScale !== undefined && !(typeof z.unitScale === 'number' && z.unitScale > 0))
        err(`zones[${i}] (${z.id}) unitScale must be a positive number (real metres per zone unit)`);
    });
    data.zones.forEach((z, i) => {
      if (isObj(z)) checkEntrances(z.entrances, `zones[${i}]`);
    });
  }
  // Scenario entrances are exterior entrances for that pose; checked once all zone ids are known.
  if (Array.isArray(data.scenarios))
    data.scenarios.forEach((s, i) => {
      if (isObj(s)) checkEntrances(s.entrances, `scenarios[${i}]`);
    });
  if (!isObj(data.minimap) || !isStr(data.minimap.image) || !Array.isArray(data.minimap.regions))
    err('minimap needs image and regions');
  return issues;
}

export function validateAnatomy(
  data: unknown,
  opts: { where?: string; zoneIds?: Set<string>; regionIds?: Set<string> } = {},
): Issue[] {
  const where = opts.where ?? 'anatomy.json';
  const issues: Issue[] = [];
  const err = (id: string, message: string) => issues.push({ level: 'error', where: `${where} › ${id}`, message });
  const warn = (id: string, message: string) => issues.push({ level: 'warning', where: `${where} › ${id}`, message });
  if (!isObj(data)) return [{ level: 'error', where, message: 'must be an object keyed by anatomyId' }];
  for (const [id, e] of Object.entries(data)) {
    if (!ANATOMY_ID.test(id)) err(id, 'anatomyId must be snake_case (a-z, 0-9, _)');
    if (!isObj(e)) {
      err(id, 'entry must be an object');
      continue;
    }
    if (!isStr(e.name)) err(id, 'name is required');
    if (!(BODY_SYSTEMS as readonly unknown[]).includes(e.system)) err(id, `system must be one of: ${BODY_SYSTEMS.join(', ')}`);
    if (!isStr(e.zone)) err(id, 'zone is required');
    else if (opts.zoneIds && !opts.zoneIds.has(e.zone)) err(id, `zone "${e.zone}" is not defined in classmate.json`);
    if (!isStr(e.function)) err(id, 'function is required');
    if (!isStrArr(e.omniLines) || e.omniLines.length === 0) err(id, 'omniLines needs at least one line');
    else if (e.omniLines.length < 2) warn(id, 'fewer than 2 omniLines');
    if (e.lindaLines !== undefined && !isStrArr(e.lindaLines)) err(id, 'lindaLines must be a string array');
    if (e.sensationLines !== undefined) {
      if (!isStrArr(e.sensationLines)) err(id, 'sensationLines must be a string array');
      else {
        const leak = e.sensationLines.find((line) => UNAWARE_FORBIDDEN_RE.test(line));
        if (leak) err(id, `sensationLines must remain unaware of the Omnibus/pilot: "${leak}"`);
      }
    }
    if (e.scenarioLines !== undefined && (!isObj(e.scenarioLines) || !Object.values(e.scenarioLines).every(isStrArr)))
      err(id, 'scenarioLines must map scenarioId → string[]');
    if (e.funFact === undefined) warn(id, 'no funFact');
    if (e.minimapRegion !== undefined && opts.regionIds && !opts.regionIds.has(String(e.minimapRegion)))
      err(id, `minimapRegion "${String(e.minimapRegion)}" is not a region in classmate.json`);
    if (e.needsReview === true) warn(id, 'marked needsReview');
  }
  return issues;
}

export function validateDialogue(data: unknown, where = 'dialogue.json'): Issue[] {
  const issues: Issue[] = [];
  const err = (key: string, message: string) => issues.push({ level: 'error', where: `${where} › ${key}`, message });
  if (!isObj(data)) return [{ level: 'error', where, message: 'must be an object' }];

  for (const section of ['omni', 'classmate', 'classmateUnaware'] as const) {
    const bag = data[section];
    if (bag === undefined) continue;
    if (!isObj(bag)) {
      err(section, 'must be an object mapping event keys to string[]');
      continue;
    }
    for (const [key, val] of Object.entries(bag)) {
      if (!isStrArr(val)) {
        err(`${section}.${key}`, 'must be a string array');
        continue;
      }
      if (section === 'classmateUnaware') {
        const leak = val.find((line) => UNAWARE_FORBIDDEN_RE.test(line));
        if (leak) err(`${section}.${key}`, `unaware line leaks Omnibus/pilot terms: "${leak}"`);
      }
    }
  }
  return issues;
}

export const asAnatomy = (d: unknown) => d as AnatomyDatabase;
export const asClassmate = (d: unknown) => d as ClassmateConfig;
export const asClassmateList = (d: unknown) => d as ClassmateList;
