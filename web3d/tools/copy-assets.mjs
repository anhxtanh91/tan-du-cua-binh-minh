// Chép ảnh/âm thanh từ thư mục assets/ của bản Godot vào public/assets/ (bỏ assets/source và các file .import).
// Ảnh gốc vẫn chỉ nằm một chỗ (assets/); public/ không đưa vào git. Chỉ chép file mới hoặc đã đổi.
import { cpSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..', '..', 'assets');
const dst = join(here, '..', 'public', 'assets');
const SKIP_DIRS = new Set(['source']);
const KEEP = /\.(png|jpe?g|webp|wav|ogg|mp3)$/i;

let copied = 0, total = 0;
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const a = join(dir, name);
    const st = statSync(a);
    if (st.isDirectory()) {
      if (dir === src && SKIP_DIRS.has(name)) continue;
      walk(a);
    } else if (KEEP.test(name)) {
      total++;
      const b = join(dst, relative(src, a));
      if (existsSync(b) && statSync(b).mtimeMs >= st.mtimeMs && statSync(b).size === st.size) continue;
      mkdirSync(dirname(b), { recursive: true });
      cpSync(a, b, { preserveTimestamps: true });
      copied++;
    }
  }
}
walk(src);
console.log(`assets: ${total} file, chép mới ${copied}`);
