// Chép đúng những ảnh bản three.js dùng từ thư mục assets/ của bản Godot vào public/assets/.
// Ảnh gốc vẫn chỉ nằm một chỗ (assets/), public/ không đưa vào git.
import { cpSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..', '..', 'assets');
const dst = join(here, '..', 'public', 'assets');

const FILES = [
  'anim8/kael.png',
  'env/bush.png', 'env/fern.png', 'env/flower.png', 'env/rock.png', 'env/rock2.png', 'env/stone.png', 'env/sign.png',
  'hd2d/octo/pine_0.png', 'hd2d/octo/pine_1.png', 'hd2d/octo/pine_2.png', 'hd2d/octo/pine_3.png',
  'hd2d/octo/grass_clump.png', 'hd2d/octo/grass_top.png', 'hd2d/octo/gravel_path.png', 'hd2d/octo/cliff_roots.png',
  'hd2d/octo/grass_lip.png', 'hd2d/octo/grass_fringe.png', 'hd2d/octo/log_bark.png',
  'hd2d/octo/tower_ruin.png', 'hd2d/octo/patrol_corpse.png',
  'hd2d/bridge/plank_0.png', 'hd2d/bridge/plank_1.png', 'hd2d/bridge/plank_2.png', 'hd2d/bridge/plank_3.png',
  'hd2d/bridge/rope.png',
];

let n = 0;
for (const f of FILES) {
  const a = join(src, f);
  if (!existsSync(a)) { console.warn('thiếu ảnh:', f); continue; }
  const b = join(dst, f);
  mkdirSync(dirname(b), { recursive: true });
  cpSync(a, b);
  n++;
}
console.log(`đã chép ${n}/${FILES.length} ảnh vào public/assets`);
