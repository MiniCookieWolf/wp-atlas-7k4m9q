#!/usr/bin/env node
// Validates public/content/** and checks GLB mesh names against anatomy.json (PLAN.md §6.2).
// Usage: npm run validate-content
// Meshes whose names start with "_" (e.g. "_collision", "_floor") are non-scannable and ignored.
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const exists = (p) =>
  access(p).then(
    () => true,
    () => false,
  );
const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));

// Load the shared TS validators through Vite so tools and runtime use one implementation.
const vite = await createServer({
  root,
  logLevel: 'silent',
  server: { middlewareMode: true },
  appType: 'custom',
});
const v = await vite.ssrLoadModule('/src/data/validate.ts');
await vite.close();

const issues = [];
const add = (list) => issues.push(...list);
const error = (where, message) => issues.push({ level: 'error', where, message });
const warning = (where, message) => issues.push({ level: 'warning', where, message });

const listPath = path.join(pub, 'content/classmates.json');
if (!(await exists(listPath))) {
  warning('public/content/classmates.json', 'not found yet (Gemini task G0.4)');
} else {
  const list = await readJson(listPath).catch((e) => error('classmates.json', `invalid JSON: ${e.message}`));
  add(v.validateClassmateList(list));
  await MeshoptDecoder.ready;
  // Shipped GLBs are meshopt/WebP compressed (npm run assets), so register those extensions.
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  for (const c of list?.classmates ?? []) {
    if (c.locked) continue;
    const base = `public/content/${c.id}`;
    const cfgPath = path.join(root, base, 'classmate.json');
    if (!(await exists(cfgPath))) {
      error(`${base}/classmate.json`, 'missing for an unlocked classmate');
      continue;
    }
    const cfg = await readJson(cfgPath).catch((e) =>
      error(`${base}/classmate.json`, `invalid JSON: ${e.message}`),
    );
    if (!cfg) continue;
    add(v.validateClassmateConfig(cfg, `${base}/classmate.json`));
    const zoneIds = new Set(['exterior', ...(cfg.zones ?? []).map((z) => z.id)]);
    const regionIds = new Set((cfg.minimap?.regions ?? []).map((r) => r.id));

    const anaPath = path.join(root, base, 'anatomy.json');
    let anatomy = {};
    if (await exists(anaPath)) {
      anatomy =
        (await readJson(anaPath).catch((e) => error(`${base}/anatomy.json`, `invalid JSON: ${e.message}`))) ??
        {};
      add(v.validateAnatomy(anatomy, { where: `${base}/anatomy.json`, zoneIds, regionIds }));
    } else warning(`${base}/anatomy.json`, 'not found yet');

    const dlgPath = path.join(root, base, 'dialogue.json');
    if (await exists(dlgPath)) {
      const dlg = await readJson(dlgPath).catch((e) => error(`${base}/dialogue.json`, `invalid JSON: ${e.message}`));
      if (dlg) add(v.validateDialogue(dlg, `${base}/dialogue.json`));
    }

    if (cfg.minimap?.image && !(await exists(path.join(pub, cfg.minimap.image))))
      warning(`${base}/classmate.json`, `minimap image "${cfg.minimap.image}" not found yet`);

    // GLB ⇄ anatomy cross-check, per zone that has a model.
    for (const z of cfg.zones ?? []) {
      if (!z.model) continue;
      const glb = path.join(pub, z.model);
      if (!(await exists(glb))) {
        warning(`zone ${z.id}`, `model "${z.model}" not built yet`);
        continue;
      }
      const doc = await io.read(glb);
      const names = new Set(
        doc
          .getRoot()
          .listNodes()
          .filter((n) => n.getMesh())
          // same suffix rules as the in-game scanner: "stomach_body_1" / "stomach_body.001" are extra pieces of one part
          .map((n) => n.getName().replace(/(\.\d{3}|_\d+)$/, ''))
          .filter((n) => n && !n.startsWith('_')),
      );
      for (const n of names)
        if (!anatomy[n])
          error(`${z.model}`, `mesh "${n}" has no anatomy.json entry (prefix with "_" if not scannable)`);
      for (const [id, e] of Object.entries(anatomy))
        if (e.zone === z.id && !names.has(id))
          warning(`${base}/anatomy.json › ${id}`, `no mesh named "${id}" in ${z.model}`);
    }
  }
}

const errors = issues.filter((i) => i.level === 'error');
const warnings = issues.filter((i) => i.level === 'warning');
for (const i of warnings) console.log(`  warn  ${i.where}: ${i.message}`);
for (const i of errors) console.log(`  ERROR ${i.where}: ${i.message}`);
console.log(`\nvalidate-content: ${errors.length} error(s), ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
