import { useProgress } from '../state/progress';
import type { AnatomyDatabase, ClassmateConfig, ClassmateList, DialogueFile } from './types';
import { validateAnatomy, validateClassmateConfig, validateClassmateList, type Issue } from './validate';

/** Resolve a path under public/ against the deployed base URL. */
export const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

async function fetchJson(path: string): Promise<unknown> {
  const res = await fetch(assetUrl(path));
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

function report(issues: Issue[]) {
  for (const i of issues) (i.level === 'error' ? console.error : console.warn)(`[content] ${i.where}: ${i.message}`);
}

export async function loadClassmateList(): Promise<ClassmateList> {
  const data = await fetchJson('content/classmates.json');
  const issues = validateClassmateList(data);
  report(issues);
  if (issues.some((i) => i.level === 'error')) throw new Error('classmates.json is invalid (see console)');
  return data as ClassmateList;
}

export interface LoadedClassmate {
  config: ClassmateConfig;
  anatomy: AnatomyDatabase;
  dialogue: DialogueFile;
}

const cache = new Map<string, Promise<LoadedClassmate>>();

export function loadClassmate(id: string): Promise<LoadedClassmate> {
  let p = cache.get(id);
  if (!p) {
    p = (async () => {
      const base = `content/${id}`;
      const [config, anatomy, dialogue] = await Promise.all([
        fetchJson(`${base}/classmate.json`),
        fetchJson(`${base}/anatomy.json`).catch(() => ({})),
        fetchJson(`${base}/dialogue.json`).catch(() => ({})),
      ]);
      const cIssues = validateClassmateConfig(config, `${base}/classmate.json`);
      report(cIssues);
      if (cIssues.some((i) => i.level === 'error')) throw new Error(`${base}/classmate.json is invalid (see console)`);
      const cfg = config as ClassmateConfig;
      report(
        validateAnatomy(anatomy, {
          where: `${base}/anatomy.json`,
          zoneIds: new Set(['exterior', ...cfg.zones.map((z) => z.id)]),
          regionIds: new Set(cfg.minimap.regions.map((r) => r.id)),
        }),
      );
      const db = anatomy as AnatomyDatabase;
      // Field Journal totals: every catalogued part counts toward completion % (PLAN.md §4.5).
      useProgress.getState().registerParts(id, Object.fromEntries(Object.entries(db).map(([k, e]) => [k, e.system])));
      return { config: cfg, anatomy: db, dialogue: dialogue as DialogueFile };
    })();
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}
