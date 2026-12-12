import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { APP_VERSION, CHANGELOG } from '../src/data/changelog.ts';

const check = process.argv.includes('--check');
function sync(path, content) {
  const existing = existsSync(path) && readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
  if (existing === content) return;
  if (check) throw new Error(path + ' is out of date. Run npm run changelog.');
  writeFileSync(path, content);
}

const lines = ['# Wanderpaw Omnibus changelog', '', 'Find these notes in **Settings → View Changelog**.', ''];
let previous;
for (const { version, date, title, items } of CHANGELOG) {
  if (
    !/^\d+\.\d+\.\d+$/.test(version) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !title.trim() ||
    !items.length ||
    items.some((item) => !item.trim())
  ) {
    throw new Error('Incomplete changelog entry for ' + version);
  }
  if (
    previous &&
    (previous.version.localeCompare(version, 'en', { numeric: true }) <= 0 || previous.date < date)
  ) {
    throw new Error('List versions newest first. Check ' + version);
  }
  previous = { version, date };
  lines.push('## v' + version + ' · ' + title, '', date, '', ...items.map((item) => '- ' + item), '');
}
sync('CHANGELOG.md', lines.join('\n'));
for (const path of ['package.json', 'package-lock.json']) {
  const pkg = JSON.parse(readFileSync(path, 'utf8'));
  if (pkg.version === APP_VERSION && (path === 'package.json' || pkg.packages[''].version === APP_VERSION))
    continue;
  pkg.version = APP_VERSION;
  if (path === 'package-lock.json') pkg.packages[''].version = APP_VERSION;
  sync(path, JSON.stringify(pkg, null, 2) + '\n');
}
