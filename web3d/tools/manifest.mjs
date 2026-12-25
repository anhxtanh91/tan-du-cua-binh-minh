// Ghi public/assets/manifest.json: danh sách ảnh, âm thanh có thật, để game hỏi "có file này không" mà không phải tải thử.
import { readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets');
const names = readdirSync(dir, { recursive: true }).map((n) => n.replaceAll('\\', '/')).filter((n) => /\.(png|jpe?g|webp|wav|ogg|mp3)$/i.test(n)).sort();
writeFileSync(join(dir, 'manifest.json'), JSON.stringify(names));
console.log(`assets: ${names.length} file`);
