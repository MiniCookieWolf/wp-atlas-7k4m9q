#!/usr/bin/env node
// C5.2 CLI for scaffolding a new classmate starter pack cleanly under public/content/<id>/.
// Usage: node tools/new-classmate.mjs --id milo --name "Milo" --species "River Otter (Lontra canadensis)" [--dry-run]
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildClassmateFiles, validateNewClassmateOpts } from './classmate-scaffold.mjs';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') out.dryRun = true;
    else if (arg === '--id') out.id = argv[++i];
    else if (arg === '--name') out.displayName = argv[++i];
    else if (arg === '--species') out.species = argv[++i];
    else if (arg === '--personality') out.personality = argv[++i];
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const errors = validateNewClassmateOpts(args);
if (errors.length > 0) {
  console.error('Invalid classmate options:', errors.join('; '));
  console.error('Usage: node tools/new-classmate.mjs --id <snake_case> --name "<Name>" --species "<Species>" [--dry-run]');
  process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const targetDir = path.join(root, 'public/content', args.id);
const listPath = path.join(root, 'public/content/classmates.json');

const exists = await access(targetDir).then(
  () => true,
  () => false,
);
if (exists) {
  console.error(`Refusing to overwrite existing directory: ${targetDir}`);
  process.exit(1);
}

const files = buildClassmateFiles(args);
const roster = JSON.parse(await readFile(listPath, 'utf8'));
const idx = roster.classmates.findIndex((c) => c.locked && c.id.startsWith('coming_soon_'));
if (idx >= 0) roster.classmates[idx] = files.listEntry;
else roster.classmates.push(files.listEntry);

if (args.dryRun) {
  console.log(`[dry-run] Would create ${targetDir}/{classmate.json,anatomy.json,dialogue.json,minimap.svg}`);
  console.log(`[dry-run] Would update ${listPath} entry for "${args.id}" (${args.displayName})`);
  process.exit(0);
}

await mkdir(targetDir, { recursive: true });
await Promise.all([
  writeFile(path.join(targetDir, 'classmate.json'), `${JSON.stringify(files.config, null, 2)}\n`, 'utf8'),
  writeFile(path.join(targetDir, 'anatomy.json'), `${JSON.stringify(files.anatomy, null, 2)}\n`, 'utf8'),
  writeFile(path.join(targetDir, 'dialogue.json'), `${JSON.stringify(files.dialogue, null, 2)}\n`, 'utf8'),
  writeFile(path.join(targetDir, 'minimap.svg'), files.minimapSvg, 'utf8'),
  writeFile(listPath, `${JSON.stringify(roster, null, 2)}\n`, 'utf8'),
]);

console.log(`Created classmate starter pack for "${args.displayName}" in public/content/${args.id}/`);
console.log('Next: refine anatomy.json, run npm run validate-content, add models + cardImage.');
