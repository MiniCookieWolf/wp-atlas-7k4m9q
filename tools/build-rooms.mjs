// C3.5 Compress the raw exterior rooms (assets-src/export/room_<scenario>_raw.glb, from
// assets-src/rooms/scripts/build_rooms.py) into public/models/rooms/<file>.glb (paths used by classmate.json roomModel).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';

const SRC = 'assets-src/export';
const OUT = 'public/models/rooms';
const ROOMS = { cafeteria: 'cafeteria', couch: 'couch', sleeping: 'bedroom', clinic: 'clinic' };
mkdirSync(OUT, { recursive: true });
for (const [scenario, file] of Object.entries(ROOMS)) {
  const src = `${SRC}/room_${scenario}_raw.glb`;
  if (!existsSync(src)) {
    console.log('missing', src);
    continue;
  }
  const args = ['optimize', src, `${OUT}/${file}.glb`, '--compress', 'meshopt',
    '--texture-compress', 'webp', '--texture-size', '512',
    // keep named meshes (`_nocollide_*` prefixes are read by the collision builder)
    '--simplify', 'false', '--join', 'false', '--instance', 'false', '--flatten', 'false', '--palette', 'false'];
  console.log(`room ${scenario} -> ${file}.glb`);
  execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['gltf-transform', ...args], { stdio: 'inherit', shell: process.platform === 'win32' });
}
