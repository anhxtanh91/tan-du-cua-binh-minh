// Lúc dựng bản web: đọc public/map/ch1.json, trải sẵn mọi cảnh (src/map/settle.js) rồi ghi dist/map/ch1.bin.gz, để người chơi khỏi phải tính lại mỗi lần mở game.
// Mã của game viết cho trình duyệt nên phải giả vài thứ nó đụng tới lúc nạp; các bước trải cảnh thì chỉ tính toán trên JSON.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { gzipSync } from 'node:zlib';
import { createServer } from 'vite';

const any = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : any()), apply: any, construct: any, set: () => true });

export async function packMap(root, out) {
  const fake = { window: globalThis, document: any(), location: { search: '', href: 'http://localhost/' }, AudioContext: any(), localStorage: any(), Image: any(), devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720, addEventListener() {}, removeEventListener() {} };
  const mine = Object.keys(fake).filter((k) => !(k in globalThis));
  for (const k of mine) globalThis[k] = fake[k];
  const server = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, watch: null, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const [{ settleMap }, { pack, unpack }, { encode, decode }] = await Promise.all(['settle', 'pack', 'mapFile'].map((n) => server.ssrLoadModule(`/src/map/${n}.js`)));
    const map = unpack(JSON.parse(readFileSync(join(root, 'public/map/ch1.json')))), full = JSON.parse(JSON.stringify(pack(settleMap(map, map)))), bytes = encode(full);
    // ghi sai một số là cả bản đồ hỏng: mở lại rồi so từng số với bản gốc
    if (!isDeepStrictEqual(JSON.parse(JSON.stringify(decode(bytes.buffer), (_, v) => (v instanceof Float64Array ? [...v] : v))), full)) throw new Error('ch1.bin.gz mở ra không khớp bản đồ gốc');
    const gz = gzipSync(bytes, { level: 9 });
    writeFileSync(join(out, 'map/ch1.bin.gz'), gz);
    console.log(`ch1.bin.gz: ${(gz.length / 1e6).toFixed(2)} MB`);
  } finally { await server.close(); for (const k of mine) delete globalThis[k]; }
}
