// C3.2 Compress every raw interior zone (assets-src/export/zone_<id>_raw.glb) into public/models/linda/zones/<id>.glb.
// The raw GLBs come from assets-src/zones/scripts/build_zones.py (Blender).
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

const SRC = 'assets-src/export';
const OUT = 'public/models/linda/zones';
const zones = readdirSync(SRC)
  .map((f) => /^zone_(.+)_raw\.glb$/.exec(f)?.[1])
  .filter(Boolean);
if (zones.length === 0) console.log('no zone_<id>_raw.glb files in', SRC);
for (const id of zones) {
  const args = ['optimize', `${SRC}/zone_${id}_raw.glb`, `${OUT}/${id}.glb`, '--compress', 'meshopt',
    '--texture-compress', 'webp', '--texture-size', '2048',
    // keep one mesh per anatomyId (names are the scan contract) and the root's unitScale extras
    '--simplify', 'false', '--join', 'false', '--instance', 'false', '--flatten', 'false', '--palette', 'false'];
  console.log(`zone ${id}`);
  execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['gltf-transform', ...args], { stdio: 'inherit', shell: process.platform === 'win32' });
}
