// Tạc sẵn các bức tượng ở Dawnlight, Sylvalen và Aurelia ra public/map/statues.bin. Chạy lại sau khi sửa tools/statues: node tools/bake-statues.mjs
import { writeFileSync } from 'node:fs';
import * as LIST from './statues/statues.js';

const head = {}, body = [];
let at = 0;
const push = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - (b.length % 4)) % 4); body.push(b, pad); const o = at; at += b.length + pad.length; return o; };
for (const id of ['human', 'elf', 'dwarf', 'lion', 'aelion', 'guardian']) {
  head[id] = LIST[id]().map(({ P, N, C, F }) => {
    if (P.length > 65535) throw new Error(`${id}: ${P.length} đỉnh, vượt 65535`);
    const lo = [0, 1, 2].map((q) => Math.min(...P.map((p) => p[q]))), size = [0, 1, 2].map((q) => Math.max(...P.map((p) => p[q])) - lo[q]);
    return {
      n: P.length, f: F.length, lo, size,
      pos: push(Uint16Array.from(P.flatMap((p) => p.map((v, q) => Math.round(((v - lo[q]) / size[q]) * 65535))))),
      nor: push(Int8Array.from(N.flat(), (v) => Math.round(v * 127))),
      col: push(Uint8Array.from(C.flat(), (v) => Math.max(0, Math.min(255, Math.round(v * 200))))),
      idx: push(Uint16Array.from(F)),
    };
  });
  console.log(id, head[id].map((m) => m.f / 3 + ' mặt').join(', '));
}
let text = JSON.stringify(head);
text += ' '.repeat((4 - (Buffer.byteLength(text) % 4)) % 4);
const size = Buffer.alloc(4);
size.writeUInt32LE(text.length);
writeFileSync(new URL('../public/map/statues.bin', import.meta.url), Buffer.concat([size, Buffer.from(text), ...body]));
