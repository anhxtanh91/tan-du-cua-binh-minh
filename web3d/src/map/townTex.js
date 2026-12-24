// Ảnh pixel cho nhà phố, tường gỗ, cầu (map/town.js): vẽ bằng mã lên canvas, 32 điểm ảnh mỗi mét như nhà trong làng.
import * as THREE from 'three';

const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const hex = (h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
const css = (c, k = 1) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')})`;

function canvas(w, h, draw, seed = 7) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  // p(màu, x, y, rộng, cao, đậm nhạt): tô một hình chữ nhật điểm ảnh
  const p = (col, x, y, a = 1, b = 1, k = 1) => { g.fillStyle = typeof col === 'string' ? css(hex(col), k) : css(col, k); g.fillRect(Math.round(x), Math.round(y), a, b); };
  draw(p, rng(seed), g);
  return c;
}
/** Khối xây so le: hàng cao rh, viên rộng bw±, mạch vữa tối, cạnh trên sáng, cạnh dưới tối. */
const masonry = (cols, mortar, rh, bw, jit) => (p, r) => {
  p(mortar, 0, 0, 64, 64);
  for (let y = 0, k = 0; y < 64; y += rh, k++) {
    let x = k % 2 ? -bw / 2 : 0;
    const x0 = x, cuts = [];
    while (x < x0 + 64 - bw * 0.6) { cuts.push(x); x += bw + Math.round((r() - 0.5) * jit); }
    cuts.push(x0 + 64);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const c = cols[Math.floor(r() * cols.length)], w = Math.round(cuts[i + 1]) - Math.round(cuts[i]) - 1, h = rh - 1, s = 0.9 + r() * 0.2, dots = [];
      for (let q = 0; q < (w * h) / 14; q++) dots.push([Math.floor(r() * w), 1 + Math.floor(r() * Math.max(1, h - 2)), 0.86 + r() * 0.24]);
      for (const o of [0, 64, -64]) {
        const X = Math.round(cuts[i]) + o;
        if (X > 63 || X + w < 0) continue;
        p(c, X, y, w, h, s);
        p(c, X, y, w, 1, s * 1.18); p(c, X, y, 1, h, s * 1.08);
        p(c, X, y + h - 1, w, 1, s * 0.76); p(c, X + w - 1, y, 1, h, s * 0.84);
        for (const [a, b, d] of dots) p(c, X + a, y + b, 1, 1, s * d);
      }
    }
  }
};
const planks = (cols, n) => (p, r) => {
  const w = 64 / n;
  for (let i = 0; i < n; i++) {
    const c = cols[i % cols.length], s = 0.9 + r() * 0.2;
    p(c, i * w, 0, w, 64, s);
    for (let q = 0; q < w * 1.6; q++) { const x = i * w + Math.floor(r() * w), y = Math.floor(r() * 64), l = 6 + Math.floor(r() * 26), k = s * (r() < 0.5 ? 0.82 : 1.12); for (const o of [0, -64]) p(c, x, y + o, 1, l, k); }
    p(c, i * w, 0, 1, 64, s * 1.15); p(c, (i + 1) * w - 1, 0, 1, 64, s * 0.5);
  }
};
const tiles = (cols, dark, tw, th) => (p, r) => {
  p(dark, 0, 0, 64, 64);
  for (let y = 0, k = 0; y < 64; y += th, k++) for (let i = 0; i <= 64 / tw; i++) {
    const X = i * tw + (k % 2 ? -tw / 2 : 0), c = cols[Math.floor(r() * cols.length)], s = 0.88 + r() * 0.26;
    if (i === 64 / tw && k % 2 === 0) continue;
    const wrap = k % 2 && i === 64 / tw ? null : c;
    if (!wrap) continue;
    for (const o of k % 2 && i === 0 ? [0, 64] : [0]) {
      p(c, X + o, y, tw - 1, th - 2, s); p(c, X + o + 1, y + th - 2, tw - 3, 1, s * 0.9);
      p(c, X + o, y, tw - 1, 1, s * 0.62); p(c, X + o + 1, y + th - 4, tw - 3, 1, s * 1.25); p(c, X + o + tw - 2, y + 1, 1, th - 3, s * 0.78);
    }
  }
};
const mirror = (g, w, h) => { g.save(); g.translate(w, 0); g.scale(-1, 1); g.drawImage(g.canvas, 0, 0, w / 2, h, 0, 0, w / 2, h); g.restore(); };
/** Cửa sơn xanh chạm hoa văn dây lá, nắm đồng. */
const door = (base, line, deep) => (p, r, g) => {
  p(base, 0, 0, 32, 64);
  for (let y = 0; y < 64; y++) p(base, 0, y, 32, 1, 1.12 - y * 0.005);
  p(deep, 0, 0, 2, 64); p(deep, 0, 62, 32, 2);
  p(line, 3, 4, 1, 57, 0.8); p(line, 3, 60, 13, 1, 0.8); p(line, 3, 32, 13, 1, 0.8);
  const curl = (x, y, s) => { for (const [a, b] of [[0, 0], [1, -1], [2, -2], [3, -2], [4, -1], [4, 0], [3, 1], [2, 1], [0, 1], [-1, 2], [-1, 3], [0, 4], [1, 5]]) { p(deep, x + a, y + b * s + 1, 1, 1); p(line, x + a, y + b * s, 1, 1); } };
  curl(8, 12, 1); curl(8, 26, -1); curl(8, 40, 1); curl(8, 54, -1);
  p(line, 14, 8, 2, 20, 0.95); p(line, 14, 36, 2, 22, 0.95); p(line, 12, 17, 4, 2); p(line, 12, 46, 4, 2); p(line, 10, 32, 6, 2, 1.1);
  mirror(g, 32, 64);
  p('e8bf5a', 26, 33, 2, 5); p('fff0b0', 26, 33, 1, 2);
};
const plankDoor = (p, r) => {
  for (let i = 0; i < 5; i++) { p(['4a3426', '553c2b', '463124', '584030', '4c3627'][i], 1 + i * 6, 0, 6, 64); p('21160f', 1 + i * 6, 0, 1, 64); for (let q = 0; q < 6; q++) p('6a4d38', 3 + i * 6 + Math.floor(r() * 3), Math.floor(r() * 50), 1, 5 + r() * 9); }
  p('21160f', 0, 0, 1, 64); p('21160f', 31, 0, 1, 64);
  for (const y of [14, 46]) { p('2c2b2e', 1, y, 26, 4); p('5b5a60', 1, y, 26, 1); for (let x = 4; x < 26; x += 6) p('9a98a0', x, y + 1, 2, 2); }
  p('c9a24e', 26, 31, 2, 4);
};
/** Kính cửa sổ: trời xanh hắt lên kính, nẹp chia ô, rèm hai bên. warm: trong nhà có đèn. */
const pane = (cols, bar, nx, ny, curtain) => (p, r) => {
  for (let y = 0; y < 40; y++) { const k = y / 39, a = hex(cols[0]), b = hex(cols[1]); p(a.map((v, i) => v + (b[i] - v) * k), 0, y, 28, 1); }
  if (curtain) for (let y = 0; y < 40; y++) { const w = y < 24 ? 7 - Math.floor(y / 6) : 3 + Math.floor((y - 24) / 8); p(curtain, 1, y, w, 1, 0.92 + (y % 5) * 0.03); p(curtain, 27 - w, y, w, 1, 0.8 + (y % 5) * 0.03); }
  for (let i = 0; i < 9; i++) { p(cols[2], 5 + i, 14 - i, 2, 1); p(cols[2], 16 + Math.floor(i * 0.7), 33 - i, 1, 1); }
  for (let i = 0; i <= nx; i++) { const x = Math.min(26, Math.round((i * 26) / nx)); p(bar, x, 0, 2, 40); p(bar, x + 1, 0, 1, 40, 0.7); }
  for (let i = 0; i <= ny; i++) { const y = Math.min(38, Math.round((i * 38) / ny)); p(bar, 0, y, 28, 1, 1.15); p(bar, 0, y + 1, 28, 1, 0.75); }
};
const glyphs = (p, r, col, x, y, n) => { for (let i = 0; i < n; i++) { const X = x + i * 4; p(col, X, y, 1, 4); if (r() < 0.6) p(col, X + 1, y, 2, 1); if (r() < 0.6) p(col, X + 2, y + 1, 1, 3); if (r() < 0.5) p(col, X + 1, y + 2, 1, 1); if (r() < 0.5) p(col, X + 1, y + 3, 2, 1); } };
const leaf = (p, r, cols, n, w, h, dens) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h; if (!dens(x / w, y / h, r())) continue; const c = cols[Math.floor(r() * cols.length)]; p(c, x, y, 3, 2); p(c, x + 1, y - 1, 1, 1, 1.2); p(c, x + 1, y + 1, 2, 1, 0.6); } };

const DRAW = {
  stone: [64, 64, masonry(['9c8f74', 'a89a7c', '8f8269', 'b0a285', '968a72'], '5a5142', 16, 21, 6), 3],
  pale: [64, 64, masonry(['d8caa4', 'cfc09a', 'dfd2b0', 'c6b790'], '9a8c6c', 16, 32, 0), 5],
  brick: [64, 64, masonry(['6e4238', '7a4a3d', '64392f', '83513f', '5b3631'], '33231f', 8, 16, 0), 11],
  slate: [64, 64, masonry(['4d5260', '555b6a', '474b58', '5e6472'], '2a2c35', 16, 24, 6), 13],
  quoin: [64, 64, masonry(['a98a63', '9b7c58', 'b69670', '8e7050'], '54402e', 16, 32, 0), 17],
  rock: [64, 64, masonry(['8b8a84', '98968e', '7d7c78', 'a3a096', '73726f'], '45443f', 13, 17, 8), 19],
  plaster: [64, 64, (p, r) => { p('e6dcc4', 0, 0, 64, 64); for (let i = 0; i < 260; i++) p('e6dcc4', Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 3), 1, 0.92 + r() * 0.13); for (let i = 0; i < 7; i++) p('d3c5a6', Math.floor(r() * 54), Math.floor(r() * 60), 6 + r() * 5, 2, 0.98); }, 23],
  beam: [64, 64, planks(['5b3d2a', '65452f', '543827'], 4), 29],
  plank: [64, 64, planks(['8a6440', '7b5838', '94703f', '80603f', '8d693f', '75543a'], 8), 31],
  log: [64, 64, planks(['7a5a3c', '6d5036', '84633f', '725439'], 4), 37],
  tile: [64, 64, tiles(['9a6238', 'a86f41', '8b5631', 'b57e4c', '94603c'], '3c2417', 8, 8), 41],
  tilegrey: [64, 64, tiles(['7c6a5c', '8a7767', '6e5d51', '958272', '746152'], '332922', 8, 8), 43],
  door: [32, 64, door('2f7f7c', '7fd0bd', '123f45')],
  doorwood: [32, 64, plankDoor, 9],
  blue: [28, 40, pane(['35506f', '8fb2c6', 'cfe4ea'], 'cdb98e', 2, 3, 'd9cbb4')],
  warm: [28, 40, pane(['e39a45', 'ffdf96', 'fff3cc'], '5a3c28', 3, 4, null)],
  shop: [40, 48, (p, r) => { p('14161c', 0, 0, 40, 48); for (let i = 0; i < 48; i++) p('23303a', 0, i, 40, 1, 1.2 - i * 0.012); for (let i = 0; i < 12; i++) p('4d6470', 6 + i, 20 - i, 3, 1); for (const [y, n] of [[12, 6], [22, 7], [28, 5], [36, 6]]) glyphs(p, r, 'd8b768', 20 - n * 2, y, n); p('b9975a', 0, 0, 40, 1); p('b9975a', 0, 0, 1, 48); p('6e5530', 39, 0, 1, 48); p('6e5530', 0, 47, 40, 1); }, 47],
  sign: [56, 28, (p, r) => { p('6b4c1c', 0, 0, 56, 28); p('c79a42', 1, 1, 54, 26); p('f0cf7a', 1, 1, 54, 1); p('8a6526', 4, 4, 48, 20); p('d9ae54', 5, 5, 46, 18); glyphs(p, r, '4a3210', 11, 8, 9); glyphs(p, r, '4a3210', 9, 15, 10); }, 53],
  crest: [24, 28, (p) => { p('d9b45a', 0, 0, 24, 24); p('d9b45a', 3, 24, 18, 2); p('d9b45a', 8, 26, 8, 2); p('27416f', 2, 2, 20, 20); p('27416f', 5, 22, 14, 2); p('4a6aa3', 2, 2, 20, 1); for (const [x, y, w, h] of [[11, 5, 2, 14], [8, 8, 8, 2], [6, 15, 3, 2], [15, 15, 3, 2], [8, 17, 8, 2], [10, 4, 4, 2]]) p('eef0e6', x, y, w, h); }],
  awning: [32, 32, (p) => { for (let i = 0; i < 4; i++) { const c = i % 2 ? 'efe3bf' : '2f8a4f'; p(c, i * 8, 0, 8, 32); p(c, i * 8, 0, 1, 32, 1.15); p(c, i * 8 + 7, 0, 1, 32, 0.8); } }],
  fringe: [32, 12, (p) => { for (let i = 0; i < 4; i++) { const c = i % 2 ? 'efe3bf' : '2f8a4f'; p(c, i * 8, 0, 8, 7, 0.9); p(c, i * 8 + 1, 7, 6, 2, 0.8); p(c, i * 8 + 2, 9, 4, 1, 0.65); } }],
  flowers: [40, 16, (p, r) => { leaf(p, r, ['3f7a35', '558f3e', '2f5f2e'], 150, 38, 14, (x, y, k) => y > 0.35 || k < 0.35); for (let i = 0; i < 26; i++) { const x = r() * 36, y = 1 + r() * 9, c = ['ef5f94', 'f58ab0', 'd93f74', 'fbd0dc'][Math.floor(r() * 4)]; p(c, x, y, 3, 3); p(c, x, y + 2, 3, 1, 0.75); p('ffe48a', x + 1, y + 1); } }, 59],
  ivy: [48, 96, (p, r) => leaf(p, r, ['2f5c32', '3f7440', '528a48', '274b2c'], 1500, 45, 93, (x, y, k) => Math.abs(x - 0.45 - 0.18 * Math.sin(y * 7)) < 0.12 + y * 0.3 - (k > 0.8 ? 0.1 : 0)), 61],
  banner: [24, 96, (p, r, g) => { p('7c1f33', 0, 0, 24, 84); p('9a2c42', 2, 0, 3, 84); p('5d1426', 19, 0, 5, 84); for (let i = 0; i < 12; i++) p('7c1f33', i, 84 + 0, 1, 11 - i); mirrorTail(p); p('d9ae54', 0, 0, 24, 2); p('d9ae54', 1, 2, 1, 82, 0.9); p('d9ae54', 22, 2, 1, 82, 0.8); for (let y = 12; y < 78; y += 16) { p('d9ae54', 11, y, 2, 8); p('d9ae54', 9, y + 3, 6, 2); p('f0cf7a', 11, y + 3, 2, 2); } }],
  swag: [64, 20, (p) => { for (let x = 0; x < 64; x++) { const u = Math.abs(((x % 32) - 15.5) / 15.5), h = Math.round(16 - u * u * 9); for (let y = 0; y < h; y++) p('a02a3e', x, y, 1, 1, 0.75 + 0.35 * Math.abs(Math.sin((y + u * 6) * 0.9)) - (y > h - 3 ? 0.2 : 0)); p('d9ae54', x, h, 1, 1); } }],
  clock: [40, 40, (p, r, g) => { const d = (R, c, k = 1) => { for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (Math.hypot(x - 19.5, y - 19.5) < R) p(c, x, y, 1, 1, k * (1.15 - (x + y) * 0.007)); }; d(20, '8d8878'); d(17, '5e5b52'); d(15, 'a7a28e'); d(11, '6a665a'); d(9, '8f8a78'); for (let i = 0; i < 12; i++) p('3a3831', 19 + 13 * Math.cos(i * 0.5236), 19 + 13 * Math.sin(i * 0.5236), 2, 2); p('d9ae54', 19, 11, 2, 9); p('d9ae54', 19, 19, 7, 2); }],
};
/** Nền dệt sáng màu, nhân với màu tint lúc dựng. */
const weave = (k0, k1) => (p, r) => { for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) p('f4efe4', x, y, 2, 2, ((x + y) / 2) % 2 ? k0 + r() * 0.05 : k1 + r() * 0.05); for (let i = 0; i < 9; i++) { const x = Math.floor(r() * 64); p('f4efe4', x, 0, 1, 64, 0.84); } };
const stripes = (a, b) => (p) => { for (let i = 0; i < 4; i++) { const c = i % 2 ? b : a; p(c, i * 16, 0, 16, 64); p(c, i * 16, 0, 1, 64, 1.14); p(c, i * 16 + 15, 0, 1, 64, 0.8); for (let y = 0; y < 64; y += 5) p(c, i * 16 + ((y * 7) % 13), y, 3, 1, 0.92); } };
const fringe = (a, b) => (p) => { for (let i = 0; i < 4; i++) { const c = i % 2 ? b : a; p(c, i * 8, 0, 8, 7, 0.9); p(c, i * 8 + 1, 7, 6, 2, 0.8); p(c, i * 8 + 2, 9, 4, 1, 0.65); } };
const sailCloth = (mark) => (p, r) => {
  p('ece2c8', 0, 0, 64, 64); for (let i = 0; i < 90; i++) p('ece2c8', Math.floor(r() * 60), Math.floor(r() * 64), 4, 1, 0.9 + r() * 0.12);
  for (let x = 0; x < 64; x += 11) { p('c9bb98', x, 0, 1, 64); p('f8f1dd', x + 1, 0, 1, 64); } for (let y = 9; y < 64; y += 18) { p('bdae8a', 0, y, 64, 1); for (let x = 3; x < 64; x += 6) p('8d7a55', x, y - 1, 1, 3); }
  if (mark) for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const d = Math.hypot(x - 31.5, y - 31.5), a = Math.atan2(y - 31.5, x - 31.5); if (d < 9 || (d > 11 && d < 19 && Math.cos(a * 8) > 0.25 + (d - 11) * 0.07)) p(d < 9 && d > 7 ? '8a2430' : 'b8393c', x, y, 1, 1, 1.05 - y * 0.003); }
};
Object.assign(DRAW, {
  // đá tự nhiên: mảng xám đậm nhạt, vết nứt, đốm địa y; nối liền bốn phía
  boulder: [64, 64, (p, r) => {
    const put = (c, x, y, w = 1, h = 1, k = 1) => { for (const a of [0, -64]) for (const b of [0, -64]) p(c, (Math.floor(x) & 63) + a, (Math.floor(y) & 63) + b, w, h, k); };
    p('8b8881', 0, 0, 64, 64);
    for (let i = 0; i < 260; i++) put(['95928a', '827f78', '9d9a91', '7a7771', '8f8a80'][Math.floor(r() * 5)], r() * 64, r() * 64, 3 + Math.floor(r() * 7), 1 + Math.floor(r() * 3));
    for (let i = 0; i < 9; i++) { let x = r() * 64, y = r() * 64, a = r() * 6.28; for (let q = 0, n = 8 + r() * 16; q < n; q++) { put('55524d', x, y); put('a9a69c', x, y + 1); a += (r() - 0.5) * 0.9; x += Math.cos(a) * 1.1; y += Math.sin(a) * 0.8; } }
    for (let i = 0; i < 70; i++) put(['b0ada3', '6b6862'][i % 2], r() * 64, r() * 64, 1 + (i % 3 === 0), 1);
    for (let i = 0; i < 7; i++) { const x = r() * 64, y = r() * 64; for (let q = 0; q < 9; q++) put('9da183', x + (r() - 0.5) * 6, y + (r() - 0.5) * 5, 2, 1); }
  }, 113],
  castle: [64, 64, masonry(['8f8c86', '9c9890', '85827c', 'a5a198', '7a7873'], '4b4943', 16, 26, 8), 67],
  marble: [64, 64, (p, r) => { masonry(['cfcabb', 'd9d4c6', 'c4bfb0', 'dedacd'], '8f8a7c', 32, 64, 0)(p, r); for (let i = 0; i < 7; i++) { let x = r() * 64, y = r() * 64; for (let q = 0; q < 14; q++) { p('a49e8f', ((x % 64) + 64) % 64, ((y % 64) + 64) % 64, 2, 1); x += r() * 3 - 0.6; y += r() * 2; } } for (let i = 0; i < 26; i++) p('7f8a62', Math.floor(r() * 62), Math.floor(r() * 64), 2, 1); }, 71],
  thatch: [64, 64, (p, r) => { p('b08d4c', 0, 0, 64, 64); for (let i = 0; i < 620; i++) { const x = Math.floor(r() * 64), y = Math.floor(r() * 64), c = ['c8a55e', 'a07d40', 'd9b970', '8d6c36', 'b8964f'][Math.floor(r() * 5)], l = 4 + Math.floor(r() * 8); for (const o of [0, -64]) p(c, x, y + o, 1, l); } for (let y = 12; y < 64; y += 16) for (let x = 0; x < 64; x++) p('6d522a', x, y + Math.floor(r() * 3), 1, 2, 0.9 + r() * 0.3); }, 73],
  soil: [64, 64, (p, r) => { p('5f4430', 0, 0, 64, 64); for (let i = 0; i < 420; i++) p(['6e5038', '523a28', '7a5a40', '49331f'][Math.floor(r() * 4)], Math.floor(r() * 63), Math.floor(r() * 63), 1 + Math.floor(r() * 3), 1); }, 79],
  cloth: [64, 64, weave(0.97, 0.9), 83],
  paper: [64, 64, (p) => { for (let y = 0; y < 64; y++) p('fff2cf', 0, y, 64, 1, y % 6 ? 1.02 : 0.72); }],
  sail: [64, 64, sailCloth(false), 89], sailmark: [64, 64, sailCloth(true), 89],
  sailstripe: [64, 64, (p, r) => { sailCloth(false)(p, r); for (let x = 0; x < 64; x += 16) for (let y = 0; y < 64; y++) p('b0383a', x, y, 8, 1, 0.92 + ((x + y * 7) % 5) * 0.035); for (let y = 8; y < 64; y += 18) p('8d7a55', 0, y, 64, 1); }, 89],
  stripered: [64, 64, stripes('b23a3a', 'f0e4c4')], stripeblue: [64, 64, stripes('2f6a94', 'f0e4c4')], fringered: [32, 12, fringe('b23a3a', 'f0e4c4')], fringeblue: [32, 12, fringe('2f6a94', 'f0e4c4')],
  net: [48, 48, (p) => { for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if ((x + y) % 8 === 0 || (x - y + 48) % 8 === 0) p('9c8a5e', x, y, 1, 1, (x + y) % 16 ? 1 : 1.25); p('6d5a3c', 0, 0, 48, 2); }],
  fish: [12, 26, (p) => { [2, 4, 6, 7, 8, 8, 8, 8, 8, 7, 7, 6, 5, 4, 3, 2, 2, 4, 6, 8, 8].forEach((w, y) => { const x = 6 - w / 2; p('7f97a6', x, y + 2, w, 1); p('c9d6da', x, y + 2, Math.max(1, w / 3), 1); p('4c6272', x + w - Math.max(1, w / 4), y + 2, Math.max(1, w / 4), 1); }); p('14181c', 7, 5, 1, 1); p('6d5a3c', 5, 0, 1, 3); }],
  wheat: [48, 48, (p, r) => { for (let i = 0; i < 60; i++) { const x = Math.floor(r() * 46), h = 26 + Math.floor(r() * 18), c = ['c9a040', 'dbb650', 'b08a34'][i % 3]; p(c, x, 48 - h, 1, h, 0.85); for (let j = 0; j < 9; j++) p('e8c766', x - 1 + (j % 2) * 2, 48 - h + j, 1, 1, 1.05 - j * 0.03); p('f3dc8c', x, 47 - h, 1, 9); } }, 97],
  greens: [48, 20, (p, r) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 40; j++) { const a = r() * 6.28, d = r() * 5.5; p(['5f9a42', '7bb552', '487d36', '94c766'][Math.floor(r() * 4)], 6 + i * 12 + Math.cos(a) * d - 1, 13 + Math.sin(a) * d * 0.9, 2, 2); } }, 101],
  fire: [24, 32, (p) => { [2, 2, 3, 3, 4, 5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 15, 16, 16, 16, 15, 14, 12, 10].forEach((w, i) => { const y = 6 + i, x = 12 - w / 2 + Math.round(Math.sin(i * 0.7) * 1.6); p('e2521f', x, y, w, 1); if (w > 5) p('ff9a2e', x + 2, y, w - 4, 1); if (w > 9) p('ffe07a', x + 4, y, w - 8, 1); }); for (const [x, y] of [[5, 10], [18, 6], [16, 1], [8, 4]]) p('ff9a2e', x, y, 1, 2); }],
  splash: [12, 48, (p, r) => { for (let y = 0; y < 48; y++) for (let x = 2; x < 10; x++) if (r() < 0.62 + y * 0.004) p(['bfe4ec', 'e8f7fa', '8fcbd8'][Math.floor(r() * 3)], x, y, 1, 2); }, 103],
  bull: [40, 40, (p) => { for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const d = Math.hypot(x - 19.5, y - 19.5); if (d < 20) p(d < 4 ? 'd9ae54' : Math.floor((d - 4) / 4) % 2 ? 'efe6cf' : 'b8393c', x, y, 1, 1, 1.08 - (x + y) * 0.003); } }],
  rune: [16, 22, (p) => { for (const [x, y, w, h] of [[7, 2, 2, 18], [3, 6, 5, 2], [3, 6, 2, 5], [9, 12, 4, 2], [11, 8, 2, 5], [5, 17, 6, 2]]) p('7fe3ff', x, y, w, h); }],
  runering: [48, 48, (p) => { for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const d = Math.hypot(x - 23.5, y - 23.5), a = Math.atan2(y - 23.5, x - 23.5); if ((d > 21 && d < 23) || (d > 14 && d < 15.5) || (d > 16.5 && d < 20 && Math.sin(a * 9 + Math.floor(d)) > 0.55) || (d < 14 && Math.abs(Math.sin(a * 2.5)) < 0.09)) p('7fe3ff', x, y); } }],
  portal: [64, 64, (p, r) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const d = Math.hypot(x - 31.5, y - 31.5), a = Math.atan2(y - 31.5, x - 31.5), v = Math.sin(a * 3 + d * 0.32) + (r() - 0.5) * 0.35; p(d < 5 ? 'f3ecff' : v > 0.6 ? 'b9a2ff' : v > 0 ? '7a5be0' : v > -0.6 ? '4a34a8' : '2a1c70', x, y); } }, 107],
  crystal: [64, 64, (p, r) => { for (let y = 0; y < 64; y++) p('66b9ec', 0, y, 64, 1, 0.8 + 0.35 * Math.abs(Math.sin(y * 0.11))); for (let i = 0; i < 40; i++) { const x = Math.floor(r() * 60), y = Math.floor(r() * 56); for (let q = 0; q < 6; q++) p(i % 3 ? 'a6e2ff' : '3d86c9', x + q, y + q, 1, 2); } }, 109],
});
// ------------------------------------------------------------ làng chài nhà sàn (map/stilts.js)
/** Ván cũ phơi nắng: vàng rơm, thớ dọc, đầu đinh và vết nứt sẫm. */
const deckOld = (p, r) => {
  for (let i = 0; i < 4; i++) {
    const c = ['b98d4e', 'a87d42', 'c69b5a', 'b0854a'][i], x0 = i * 16;
    p(c, x0, 0, 16, 64);
    for (let q = 0; q < 42; q++) { const x = x0 + Math.floor(r() * 16), y = Math.floor(r() * 64), l = 5 + Math.floor(r() * 24), k = r() < 0.55 ? 0.76 + r() * 0.12 : 1.1 + r() * 0.12; for (const o of [0, -64]) p(c, x, y + o, 1, l, k); }
    for (let q = 0; q < 2; q++) { const x = x0 + 3 + Math.floor(r() * 10), y = Math.floor(r() * 50); p('5b3d20', x, y, 1, 7 + Math.floor(r() * 8)); p('6b4926', x + 1, y + 2, 1, 4); }
    p(c, x0, 0, 1, 64, 1.16); p(c, x0 + 15, 0, 1, 64, 0.7);
  }
};
const rugArt = (base, deep, line) => (p) => {
  p(base, 0, 0, 64, 40); p('efe0b4', 0, 0, 3, 40); p('efe0b4', 61, 0, 3, 40); for (let y = 1; y < 40; y += 2) { p(deep, 0, y, 3, 1); p(deep, 61, y, 3, 1); }
  p(deep, 5, 2, 54, 36); p(base, 7, 4, 50, 32); p(line, 9, 6, 46, 1); p(line, 9, 33, 46, 1); p(line, 9, 6, 1, 28); p(line, 54, 6, 1, 28);
  for (const cx of [18, 32, 46]) for (let q = 0; q < 8; q++) { p(q % 3 ? line : 'f3e6bd', cx - q, 12 + q, 1, 1); p(line, cx + q, 12 + q, 1, 1); p(line, cx - q, 27 - q, 1, 1); p(q % 3 ? line : 'f3e6bd', cx + q, 27 - q, 1, 1); if (q < 3) p('f3e6bd', cx - q, 17 + q, q * 2 + 1, 5 - q * 2 > 0 ? 5 - q * 2 : 1); }
};
Object.assign(DRAW, {
  deckold: [64, 64, deckOld, 211],
  straw: [64, 64, (p, r) => { p('8a693b', 0, 0, 64, 64); for (let i = 0; i < 900; i++) { const x = Math.floor(r() * 64), y = Math.floor(r() * 64), l = 5 + Math.floor(r() * 14), c = ['a5824a', '6d5029', 'bb9858', '58401f', '94733f', 'c9a868'][Math.floor(r() * 6)]; for (const o of [0, -64]) p(c, x, y + o, 1, l); } }, 213],
  fringestraw: [32, 16, (p, r) => { for (let x = 0; x < 32; x++) { const l = 5 + Math.floor(r() * 11), c = ['a5824a', '7a5a2e', 'c2a05e', '8f6e3b'][Math.floor(r() * 4)]; p(c, x, 0, 1, l); p(c, x, l - 2, 1, 2, 1.25); } }, 215],
  bamboo: [64, 64, (p, r) => { for (let x = 0; x < 64; x++) { const k = 0.8 + 0.34 * Math.sin(((x % 32) / 32) * Math.PI); p('bfa053', x, 0, 1, 64, k + (r() - 0.5) * 0.08); } for (let i = 0; i < 40; i++) p(['a98b41', 'd3b667', '94803c'][i % 3], Math.floor(r() * 64), Math.floor(r() * 56), 1, 4 + Math.floor(r() * 9)); for (const y of [6, 26, 47]) { p('5f4a22', 0, y, 64, 1); p('8a7034', 0, y + 1, 64, 1); p('dcc27a', 0, y - 1, 64, 1); } }, 217],
  clap: [64, 64, (p, r) => { for (let i = 0; i < 6; i++) { const y = Math.round((i * 64) / 6), h = Math.round(((i + 1) * 64) / 6) - y, c = ['7a5230', '6c4729', '865c37', '734d2d', '805733', '68442a'][i]; p(c, 0, y, 64, h); for (let q = 0; q < 26; q++) { const x = Math.floor(r() * 64), l = 6 + Math.floor(r() * 22), k = r() < 0.5 ? 0.8 : 1.15, Y = y + 1 + Math.floor(r() * (h - 2)); for (const o of [0, -64]) p(c, x + o, Y, l, 1, k); } p(c, 0, y, 64, 1, 1.3); p('2c1b10', 0, y + h - 1, 64, 1); } }, 219],
  carved: [64, 64, (p, r) => { for (let x = 0; x < 64; x += 2) p('b27a42', x, 0, 2, 64, 0.88 + r() * 0.26); for (let i = 0; i < 60; i++) p(['8f5d30', 'cf9857'][i % 2], Math.floor(r() * 64), Math.floor(r() * 58), 1, 5 + Math.floor(r() * 8)); for (let y = 8; y < 64; y += 16) for (let x = 0; x < 64; x += 8) { p('6e4522', x, y, 4, 1); p('6e4522', x + 4, y + 3, 4, 1); p('d9a765', x, y + 1, 4, 1); } }, 221],
  wicker: [64, 64, (p) => { for (let y = 0; y < 64; y += 4) for (let x = 0; x < 64; x += 4) { const a = ((x + y) / 4) % 2; p(a ? 'c79a54' : 'a87b3e', x, y, 4, 3); p('7a5527', x, y + 3, 4, 1); if (a) p('dfb870', x, y, 3, 1); } }],
  curtain: [32, 48, (p) => { for (let y = 0; y < 48; y++) { const open = y < 6 ? 0 : Math.min(5, Math.floor((y - 6) / 7)); for (let x = 0; x < 32; x++) { if (Math.abs(x - 15.5) < open) continue; const c = ['4e7d4a', 'e6d9ad', '4e7d4a', 'e6d9ad', 'b5492f', 'e6d9ad'][Math.floor(x / 3) % 6]; p(c, x, y, 1, 1, 0.78 + 0.3 * Math.abs(Math.sin(x * 0.55 + (y > 6 ? 0.25 : 0)))); } } p('7a3b26', 0, 0, 32, 3); p('d9ae54', 0, 3, 32, 1); for (const x of [1, 24]) p('d9ae54', x, 30, 7, 2); }],
  sunwave: [48, 64, (p) => {
    p('e2cfa4', 0, 0, 48, 64); p('8d3f56', 0, 0, 48, 4); p('8d3f56', 0, 60, 48, 4); p('8d3f56', 0, 0, 3, 64); p('8d3f56', 45, 0, 3, 64); p('2f7a80', 5, 6, 38, 1); p('2f7a80', 5, 57, 38, 1); p('2f7a80', 5, 6, 1, 52); p('2f7a80', 42, 6, 1, 52);
    for (let y = 8; y < 40; y++) for (let x = 7; x < 41; x++) { const d = Math.hypot(x - 23.5, y - 24), a = Math.atan2(y - 24, x - 23.5); if (d < 7) p(d < 4 ? 'f0b84a' : 'd9853a', x, y); else if (d > 8.5 && d < 15 && Math.cos(a * 12) > (d - 8.5) * 0.14) p('b84a38', x, y); }
    for (let x = 6; x < 42; x++) for (const [y0, c] of [[43, '2f7a80'], [47, '4b9aa0'], [51, '2f7a80']]) p(c, x, Math.round(y0 + 1.6 * Math.sin(x * 0.55 + y0)), 1, 2);
  }],
  rugred: [64, 40, rugArt('a3322f', '6d1d24', 'd9a04a')], ruggreen: [64, 40, rugArt('4f8a68', '285a4c', 'c9d28a')],
  palmleaf: [64, 32, (p, r) => { for (let x = 1; x < 64; x++) { const u = x / 63, w = 15 * Math.min(1, u * 5 + 0.15) * (1 - u ** 3) + 1; if (x % 4 !== 3) for (let q = 1; q < w; q++) for (const s of [-1, 1]) { const X = x + Math.floor(q * 0.55), c = ['4c7a2c', '5f8f35', '3d6625', '76a544'][(x >> 2) % 4]; if (X < 64) p(c, X, 15.5 + s * q, 1, 1, 0.9 + q * 0.02 + (x % 4 === 0 ? 0.18 : 0)); } } p('a9b05a', 0, 15, 62, 2); }, 223],
});
function mirrorTail(p) { for (let i = 0; i < 12; i++) p('6b192c', 23 - i, 84, 1, 11 - i); }

/** Thêm ảnh vân của nơi khác (city/cityTex.js), cùng dạng [rộng, cao, vẽ(p, r, g), hạt giống]. */
export const defineTex = (list) => Object.assign(DRAW, list);
export { masonry, planks, tiles, pane, leaf };
/** Canvas gốc của một ảnh vân. */
export const drawTex = (name) => { const [w, h, draw, seed] = DRAW[name]; return canvas(w, h, draw, seed); };
export const hasTex = (name) => name in DRAW;

const cache = new Map();
/** Kiểu lặp (vân tường, mái, ván) hoặc một hình trọn vẹn (cửa, biển, hoa). */
export function townTex(name) {
  if (cache.has(name)) return cache.get(name);
  const [w, h, draw, seed] = DRAW[name], t = new THREE.CanvasTexture(canvas(w, h, draw, seed));
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  if ((w === 64 && h === 64) || /^(fringe|awning|wheat|greens)/.test(name)) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  cache.set(name, t);
  return t;
}
