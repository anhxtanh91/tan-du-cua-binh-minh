// Ảnh vân riêng của Aurelia: cờ mặt trời, cờ cú mèo của Veritas, tranh khảm mặt trời lát quảng trường.
import { defineTex } from '../map/townTex.js';

const { cos, sin, PI, hypot, atan2 } = Math;
const flag = (base, edge, light, draw) => (p, r, g) => {
  p(base, 0, 0, 32, 72); p(light, 3, 0, 3, 72); for (const x of [0, 31]) p(edge, x, 0, 1, 72); p(edge, 0, 0, 32, 2);
  draw(p);
  for (let i = 0; i < 16; i++) { g.clearRect(i, 72 - i * 0.6, 1, 12); g.clearRect(31 - i, 72 - i * 0.6, 1, 12); }
};
defineTex({
  sunflag: [32, 72, flag('e9dfc4', 'c8902c', 'f6efda', (p) => {
    for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) { const d = hypot(x - 12.5, y - 12.5), a = atan2(y - 12.5, x - 12.5); if (d < 6.5 || (d > 7.6 && d < 12.5 - 2.6 * Math.abs(sin(a * 4)) && cos(a * 8) > 0.1)) p(d < 4 ? 'f2c95a' : 'd0962c', 3 + x, 18 + y, 1, 1); }
    for (const y of [50, 54]) p('c8902c', 6, y, 20, 2);
  })],
  owlflag: [32, 72, flag('2c4a78', 'd8c890', '3a5c90', (p) => {
    const c = 'e6dcb4';
    for (let y = 0; y < 22; y++) { const w = y < 5 ? 14 - (y < 2 ? 4 : 0) : 16 - Math.abs(y - 12) * 0.5; p(c, 16 - w / 2, 16 + y, w, 1); } for (const e of [-1, 1]) { p(c, 16 + e * 6 - 1, 13, 3, 4); p('2c4a78', 16 + e * 4 - 2, 20, 4, 4); p('f2c95a', 16 + e * 4 - 1, 21, 2, 2); } p('c8902c', 15, 25, 2, 3);
    p(c, 6, 44, 9, 7); p(c, 17, 44, 9, 7); for (const y of [46, 48]) { p('7a88a8', 7, y, 7, 1); p('7a88a8', 18, y, 7, 1); }
  })],
  'kính vườn': [32, 64, (p, r) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) { const l = ((x + y * 0.6) % 22) < 5 ? 1.14 : 1, leaf = r() < 0.18 + y / 200; p(leaf ? ['6f9a62', '5d8a58', '88ac70'][Math.floor(r() * 3)] : 'a4c6bc', x, y, 1, 1, l); } p('eee8da', 0, 20, 32, 2); p('eee8da', 0, 42, 32, 2); p('eee8da', 15, 0, 2, 64); }],
  // một phần tư tấm khảm tròn, tâm ở góc dưới bên trái; bốn mảnh xoay quanh tâm ghép thành mặt trời
  'khảm mặt trời': [128, 128, (p, r) => {
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const d = hypot(x, 127 - y) / 126, a = atan2(127 - y, x), k = 0.94 + r() * 0.1;
      if (d > 1) continue;
      const ray = Math.abs(((a / (PI / 2)) * 4 + 0.5) % 1 - 0.5) * 2, thin = Math.abs(((a / (PI / 2)) * 4) % 1 - 0.5) * 2, long = d > 0.42 && ray < 1 - (d - 0.42) / 0.47, small = d > 0.42 && thin < 0.5 - (d - 0.42) / 0.5;
      let c = d < 0.4 ? 'cf9d3e' : long ? 'd4a146' : small ? 'b8703a' : d > 0.955 ? 'a87a34' : d > 0.9 ? 'eee6d2' : ((x >> 3) + (y >> 3)) % 2 ? 'ddd2ba' : 'd4c8ae';
      if ((d > 0.395 && d < 0.42) || (d > 0.89 && d < 0.905)) c = '8a6a3c';
      p((x % 8 === 7 || y % 8 === 7) && r() < 0.6 ? 'b5a684' : c, x, y, 1, 1, k);
    }
  }, 611],
});
