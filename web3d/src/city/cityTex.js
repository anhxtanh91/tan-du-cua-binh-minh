// Ảnh vân riêng của thành phố (vẽ bằng mã, 32 điểm ảnh mỗi mét như map/townTex.js) và mảng ảnh gộp mọi vân vào một texture:
// cả thành phố dùng chung một vật liệu nên mỗi kiểu nhà chỉ tốn một lệnh vẽ dù đứng ở trăm chỗ (city/batch.js).
import * as THREE from 'three';
import { slimTex } from '../engine/quality.js';
import { BASE } from '../materials.js';
import { defineTex, drawTex, hasTex, leaf, masonry, pane, planks, tiles } from '../map/townTex.js';

const SIZE = 256;
const speck = (p, r, base, cols, n, w = 64, h = 64) => { p(base, 0, 0, w, h); for (let i = 0; i < n; i++) p(cols[Math.floor(r() * cols.length)], Math.floor(r() * w), Math.floor(r() * h), 1 + Math.floor(r() * 3), 1); };
/** Vòm nhọn hoặc tròn của cửa sổ nhà thờ, nhà lớn: ngoài vòm trong suốt. */
const lancet = (glass, bar, round) => (p, r, g) => {
  for (let y = 0; y < 64; y++) for (let x = 0; x < 28; x++) {
    const dx = Math.abs(x - 13.5), top = round ? 14 - Math.sqrt(Math.max(0, 196 - dx * dx)) : dx * dx * 0.115;
    if (y < top) continue;
    const c = glass[(Math.floor(x / 5) * 3 + Math.floor(y / 6) * 5 + (r() < 0.12 ? 1 : 0)) % glass.length];
    p(c, x, y, 1, 1, 1.12 - y * 0.004 + (r() - 0.5) * 0.08);
    if (y < top + 2 || x < 1 || x > 26 || y > 62) p(bar, x, y, 1, 1);
  }
  for (const x of [9, 18]) for (let y = 6; y < 64; y++) p(bar, x, y, 1, 1);
  for (let y = 12; y < 64; y += 9) p(bar, 1, y, 26, 1);
  g.globalCompositeOperation = 'destination-in'; g.beginPath();
  if (round) { g.arc(14, 14, 14, Math.PI, 0); g.lineTo(28, 64); g.lineTo(0, 64); } else { g.moveTo(0, 21); g.quadraticCurveTo(4, 5, 14, 0); g.quadraticCurveTo(24, 5, 28, 21); g.lineTo(28, 64); g.lineTo(0, 64); }
  g.fill(); g.globalCompositeOperation = 'source-over';
};
const goods = (cols) => (p, r) => {
  for (let y = 0; y < 40; y++) p('3a2a1e', 0, y, 64, 1, 1.25 - y * 0.012);
  for (const y of [13, 26, 38]) { p('8a6440', 0, y, 64, 2); p('4a3222', 0, y + 2, 64, 1); for (let x = 2; x < 60;) { const w = 3 + Math.floor(r() * 4), h = 4 + Math.floor(r() * 5), c = cols[Math.floor(r() * cols.length)]; p(c, x, y - h, w, h); p(c, x, y - h, 1, h, 1.3); p(c, x + 1, y - h - 1, Math.max(1, w - 2), 1, 0.8); x += w + 1 + Math.floor(r() * 2); } }
  for (const x of [0, 21, 42, 62]) p('4a3222', x, 0, 2, 40);
};
const cloth = (cols) => (p, r) => { for (let x = 0; x < 64; x += 16) { const c = cols[(x / 16) % cols.length], w = 11 + Math.floor(r() * 3), h = 16 + Math.floor(r() * 12); for (let y = 2; y < h; y++) p(c, x + 1, y, w, 1, 0.92 + 0.12 * Math.sin(y * 0.6 + x)); p(c, x + 1, 2, 1, h - 2, 1.15); p(c, x + w, 2, 1, h - 2, 0.75); } p('5d4c33', 0, 1, 64, 1); };

/** Vải rách: sờn mép, thủng lỗ, vá miếng khác màu. */
const rags = (cols, patch) => (p, r) => {
  const holes = Array.from({ length: 6 }, () => [r() * 64, 8 + r() * 56, 2 + r() * 5]), hem = Array.from({ length: 64 }, () => 0);
  let h = 6; for (let x = 0; x < 64; x++) { h = Math.max(0, Math.min(17, h + (r() - 0.5) * 7)); hem[x] = h; }
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    if (y > 63 - hem[x] || (x < 2 || x > 61) && r() < 0.5 || holes.some(([a, b, c]) => Math.hypot((x - a) * 1.5, y - b) < c + r())) continue;
    p(cols[Math.floor(r() * cols.length)], x, y, 1, 1, 0.86 + 0.16 * Math.sin(x * 0.45 + Math.sin(y * 0.1)) + ((x + y * 2) % 7 ? 0 : -0.06));
  }
  for (const [x, y, w, k] of [[8, 14, 13, 11], [38, 30, 15, 12]]) { p(patch, x, y, w, k); for (let i = 0; i < w; i += 3) { p('2e261e', x + i, y - 1, 1, 2); p('2e261e', x + i, y + k - 1, 1, 2); } }
};
defineTex({
  'rách nâu': [64, 64, rags(['8f7a5a', '877252', '978263'], '5f6a52'), 171], 'rách đỏ': [64, 64, rags(['85493c', '7d4437', '8d5142'], '9a8560'), 173], 'rách xanh': [64, 64, rags(['5d6c74', '56656d', '66757c'], '8a5a44'), 175],
  // mái: màu trung tính, nhân với màu mái của từng căn
  roof: [64, 64, tiles(['cfc9bf', 'dcd6cc', 'bdb6ab', 'e6e0d6', 'c6bfb4'], '6d665f', 8, 8), 41],
  slates: [64, 64, tiles(['c7ccd6', 'd6dbe4', 'b4bac6', 'e0e4ec', 'bec4cf'], '5f6570', 8, 6), 47],
  // tường quét vôi: nhân với màu tường của từng căn
  wash: [64, 64, (p, r) => { speck(p, r, 'ece6da', ['e2dbcd', 'f4efe5', 'd8d0c0', 'ebe3d4'], 300); for (let i = 0; i < 5; i++) { let x = r() * 60, y = r() * 60; for (let q = 0; q < 7; q++) { p('bfb5a2', x, y, 1, 1); x += r() * 2 - 0.6; y += 1; } } }, 23],
  // vữa bong lộ gạch và khung tre của nhà ổ chuột
  mudwall: [64, 64, (p, r) => { speck(p, r, '9a8464', ['8d785a', 'a89272', '7f6b4f', 'a38c6a'], 420); for (let i = 0; i < 4; i++) { const x = r() * 50, y = r() * 50; for (let q = 0; q < 40; q++) { const a = r() * 6.3, d = r() * 7; p(['6e5a42', '7d5140'][q % 2], x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, 3, 1); } } for (let i = 0; i < 6; i++) p('5b4a36', r() * 60, r() * 40, 1, 6 + r() * 12); }, 131],
  greyplank: [64, 64, planks(['736a5e', '655c51', '81776a', '5c544a', '6d6458', '7a6f60'], 8), 133],
  driftwood: [64, 64, planks(['8a7a64', '75664f', '96866e', '6a5c48'], 4), 137],
  patch: [64, 64, (p, r) => { speck(p, r, '8c7a5c', ['82704f', '96845f', '7a694c'], 200); for (const [x, y, w, h, c] of [[6, 8, 18, 14, '6f7a5a'], [34, 4, 20, 18, '8f5a44'], [14, 34, 22, 18, '5d6b7a'], [42, 38, 16, 20, 'a08a54']]) { p(c, x, y, w, h); p(c, x, y, w, 1, 1.2); for (let i = 0; i < w; i += 3) { p('d8c9a2', x + i, y - 1, 1, 2); p('d8c9a2', x + i, y + h - 1, 1, 2); } } }, 139],
  sandstone: [64, 64, masonry(['d9c49a', 'cdb78c', 'e2cfa8', 'c4ad81', 'd4be93'], '8d7a58', 16, 28, 4), 141],
  ashlar: [64, 64, masonry(['b9b4a8', 'c4bfb3', 'aeaa9f', 'ccc7bb'], '7a766c', 16, 32, 0), 143],
  bigblock: [64, 64, masonry(['8a877f', '96928a', '7f7c75', 'a09c93', '757269'], '3f3d38', 16, 32, 10), 145],
  blueblock: [64, 64, masonry(['737c8c', '7f8898', '687181', '8b94a3'], '3b414d', 16, 24, 6), 147],
  white: [64, 64, (p, r) => { masonry(['ece7db', 'f3efe5', 'e4dece', 'f7f4ec'], 'bdb5a2', 32, 64, 0)(p, r); }, 149],
  copper: [64, 64, (p, r) => { for (let x = 0; x < 64; x += 8) { p('5fa391', x, 0, 8, 64, 0.94 + r() * 0.1); p('8cc7b2', x, 0, 1, 64); p('3f7466', x + 7, 0, 1, 64); } for (let i = 0; i < 60; i++) p(['6fb39f', '4d8c7b', '8a7a50'][i % 3], r() * 62, r() * 60, 1, 2 + r() * 5); }, 151],
  gilt: [64, 64, (p, r) => { for (let y = 0; y < 64; y++) p('d9a93f', 0, y, 64, 1, 0.9 + 0.2 * Math.abs(Math.sin(y * 0.2))); for (let i = 0; i < 90; i++) p(['f3d27a', 'b98625'][i % 2], r() * 62, r() * 62, 2, 1); }, 153],
  lancet: [28, 64, lancet(['3f6fa8', '4f8f9a', '7a4f96', 'c79a42', '3a5a8c', 'a8434a'], '2c2a30', false), 157],
  arched: [28, 64, lancet(['4a6884', '6f93a8', '587a94'], 'cbb98f', true), 159],
  archwarm: [28, 64, lancet(['f0b860', 'ffdc92', 'e8a448'], '5a3c28', true), 161],
  rose: [48, 48, (p) => { for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const d = Math.hypot(x - 23.5, y - 23.5), a = Math.atan2(y - 23.5, x - 23.5) + Math.PI, k = Math.floor((a / (Math.PI * 2)) * 12); if (d > 23.6) continue; const bar = d > 21.5 || Math.abs(d - 13) < 0.8 || Math.abs(d - 5) < 0.8 || (d > 5 && Math.abs(((a / (Math.PI * 2)) * 12) % 1 - 0.5) > 0.46); p(bar ? '3a343c' : d < 5 ? 'f7dc8a' : ['d9a93f', '3f6fa8', 'a8434a', '4f8f9a'][(k + (d > 13 ? 1 : 0)) % 4], x, y, 1, 1, 1.15 - d * 0.008); } }],
  wares: [64, 40, goods(['c9a24e', '8f4a3a', '4f7a8a', 'd8c9a2', '6f8f4e'])], potions: [64, 40, goods(['5fb0c8', 'b05fc8', '6fc86a', 'e07a5a', 'e8d06a'])], books: [64, 40, goods(['8c2f45', '2f5f8c', '4f7a43', 'b8893c', '6a4a86'])],
  breadshelf: [64, 40, goods(['d9a35a', 'c98a42', 'e8bf7a', 'b87a3a'])], jewels: [64, 40, goods(['f0d27a', 'e8f0f4', '7fd0e8', 'e87a8a'])],
  laundry: [64, 32, cloth(['e8e0cc', '8f9fb0', 'b0705a', 'd8c890'])], bunting: [128, 20, (p) => { for (let i = 0; i < 8; i++) { const x = i * 16, sag = Math.round(5 * Math.sin(((i + 0.5) / 8) * Math.PI)), c = ['b8393c', '2f6a94', 'd9a93f', '3f8a5a'][i % 4]; p('5d4c33', x, sag, 16, 1); for (let q = 0; q < 11; q++) { const w = Math.max(1, 11 - q); p(c, x + 8 - w / 2, sag + 1 + q, w, 1, 1 - q * 0.02); } p('f3e6bd', x + 6, sag + 4, 3, 2); } }],
  irons: [32, 48, (p) => { for (const y of [6, 38]) p('2c2d33', 0, y, 32, 2); for (let x = 3; x < 32; x += 8) { p('2c2d33', x, 2, 2, 46); p('4a4c55', x, 2, 1, 46); p('2c2d33', x - 1, 0, 4, 3); } }],
  portcullis: [48, 64, (p) => { for (let x = 3; x < 48; x += 8) { p('3a3430', x, 0, 3, 61); p('5d544c', x, 0, 1, 61); p('3a3430', x + 1, 61, 1, 3); } for (let y = 5; y < 60; y += 10) { p('3a3430', 0, y, 48, 3); p('5d544c', 0, y, 48, 1); } }],
  gateleaf: [48, 64, (p, r) => { planks(['5d4430', '553d2a', '664b35', '4e3826'], 8)((c, x, y, a, b, k) => p(c, x, y, a, b, k), r); for (const y of [8, 30, 52]) { p('33343a', 0, y, 48, 5); p('5b5d66', 0, y, 48, 1); for (let x = 3; x < 48; x += 7) p('8b8d96', x, y + 2, 2, 2); } }, 163],
  anchorflag: [32, 72, (p, r, g) => { p('24508a', 0, 0, 32, 72); p('d9a93f', 0, 0, 32, 2); p('d9a93f', 1, 0, 1, 66); p('d9a93f', 30, 0, 1, 66); p('3465a4', 3, 3, 3, 64); const c = 'e8c25a'; p(c, 15, 18, 3, 28); p(c, 10, 23, 13, 2); for (let a = 0; a < 16; a++) { p(c, 16 + Math.cos((a / 16) * 6.28) * 4, 14 + Math.sin((a / 16) * 6.28) * 4, 2, 2); } for (let a = 0; a <= 14; a++) { const t = (a / 14) * Math.PI; p(c, 16 + Math.cos(t) * 10, 37 + Math.sin(t) * 9, 2, 3); } p(c, 4, 34, 4, 3); p(c, 25, 34, 4, 3); for (let i = 0; i < 9; i++) p(c, 16, 50 + i, 1, 1); g.clearRect(0, 0, 0, 0); for (let i = 0; i < 16; i++) { g.clearRect(i, 72 - i * 0.6, 1, 12); g.clearRect(31 - i, 72 - i * 0.6, 1, 12); } }],
  crownflag: [32, 72, (p) => { p('6b1f3a', 0, 0, 32, 72); p('8a2c4c', 3, 0, 3, 72); for (const x of [0, 31]) p('e8c25a', x, 0, 1, 72); p('e8c25a', 0, 0, 32, 2); p('e8c25a', 0, 69, 32, 3); const c = 'f0cf6a'; p(c, 8, 36, 17, 4); p(c, 8, 24, 3, 12); p(c, 15, 21, 3, 15); p(c, 22, 24, 3, 12); p(c, 11, 31, 11, 5); for (const [x, y] of [[8, 21], [15, 18], [22, 21]]) p('fff0b0', x, y, 3, 2); for (let a = 0; a < 12; a++) p(c, 16 + Math.cos((a / 12) * 6.28) * 9, 52 + Math.sin((a / 12) * 6.28) * 7, 2, 1); }],
  redlamp: [16, 20, (p) => { for (let y = 0; y < 20; y++) { const w = y < 2 || y > 17 ? 6 : 14 - Math.abs(y - 9.5) * 0.7; p(y < 2 || y > 17 ? 'c79a42' : 'd8402f', 8 - w / 2, y, w, 1, 1.15 - Math.abs(y - 9) * 0.02); if (y > 2 && y < 18) p('ff8a5a', 5, y, 2, 1); } }],
  redpane: [28, 40, pane(['8a2436', 'e06a5a', 'ffc48a'], '4a2028', 3, 4, null)], 
  dark: [16, 16, (p) => p('17151a', 0, 0, 16, 16)],
  notice: [48, 32, (p, r) => { p('6b4c30', 0, 0, 48, 32); for (let i = 0; i < 9; i++) { const x = 2 + (i % 5) * 9, y = 3 + Math.floor(i / 5) * 14; p('eadfbe', x, y, 7, 10, 0.92 + r() * 0.12); for (let q = 2; q < 9; q += 2) p('8a7a5c', x + 1, y + q, 3 + r() * 3, 1); p('b8393c', x + 3, y, 1, 1); } }],
  lawnedge: [32, 32, (p, r) => leaf(p, r, ['3f7a3a', '55933f', '6fae4c', '2f6433'], 260, 30, 30, () => true), 167],
  bark: [64, 64, planks(['6a5140', '5c4636', '755b48'], 4), 169],
  // ngựa kéo xe nhìn ngang, đầu quay sang phải, đã thắng yên
  ngựa: [80, 67, (p) => {
    const M = new Map(), set = (x, y, c) => { if (x >= 0 && y >= 0 && x < 80 && y < 67) M.set(Math.round(y) * 80 + Math.round(x), c); }, W = { b: ['a8683a', '8f5630', '744425'], m: ['3a261c', '2c1c15', '221510'] };
    const blob = (x0, y0, r0, x1, y1, r1, w, k = 1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1; for (let i = 0; i <= n; i++) { const t = i / n, X = x0 + (x1 - x0) * t, Y = y0 + (y1 - y0) * t, R = r0 + (r1 - r0) * t; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= R * R) { const q = (y + x * -0.25) / R; set(X + x, Y + y, W[w][k === 0 ? 2 : q < -0.35 ? 0 : q < 0.45 ? 1 : 2]); } } };
    for (const [x, a] of [[21, -2], [51, 2]]) { blob(x, 38, 5, x + a, 50, 2.6, 'b', 0); blob(x + a, 50, 2.4, x + a - 1, 61, 1.8, 'b', 0); blob(x + a - 1, 62, 2, x + a, 64, 2.2, 'm', 0); }
    blob(14, 27, 3, 7, 34, 3, 'm'); blob(7, 34, 3, 6, 50, 1.6, 'm');
    blob(20, 31, 10.5, 36, 32, 9.5, 'b'); blob(36, 32, 9.5, 51, 31, 10, 'b');
    blob(54, 27, 8, 63, 13, 4.6, 'b'); blob(64, 11, 4.6, 73, 19, 3, 'b');
    for (const [x, a] of [[17, -1], [54, 1]]) { blob(x, 38, 5.6, x + a, 50, 2.8, 'b'); blob(x + a, 50, 2.6, x + a, 61, 1.9, 'b'); blob(x + a, 62, 2.1, x + a + 1, 64, 2.3, 'm'); }
    blob(60, 6, 2.4, 48, 21, 3, 'm'); blob(62, 6, 1.8, 66, 10, 1.4, 'm'); blob(61, 5, 1.6, 60, 2, 0.9, 'b');
    set(67, 11, '1a1210'); set(68, 11, 'f4ead8'); for (const [x, y] of [[74, 19], [73, 22]]) set(x, y, '3a261c'); for (let i = 0; i < 4; i++) set(70 + i, 14 + i, 'e8dcc4');
    for (let y = 21; y < 42; y++) { set(46 + (y - 21) * 0.1, y, '4a2f20'); set(47 + (y - 21) * 0.1, y, '7a5236'); } for (let y = 13; y < 40; y++) { const x = 57 - Math.abs(y - 26) * 0.18; for (const d of [0, 1, 2]) set(x + d, y, d === 1 ? 'c79a42' : '4a2f20'); }
    for (let x = 14; x < 56; x++) set(x, 31, '4a2f20'); for (let i = 0; i < 9; i++) set(62 + i * 0.4, 10 + i, '4a2f20');
    for (const [k, c] of M) p(c, k % 80, Math.floor(k / 80), 1, 1);
    for (const k of M.keys()) for (const d of [1, -1, 80, -80]) if (!M.has(k + d)) p('241610', (k + d) % 80, Math.floor((k + d) / 80), 1, 1);
  }],
  ropecoil: [32, 32, (p) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x - 15.5, y - 15.5); if (d < 15.5) p(Math.floor(d / 2.2) % 2 ? 'b59a66' : '8d7648', x, y); } }],
});

/** Biển hiệu gỗ có chữ, dựng khi cần: 'biển:Tên|Dòng hai'. flip: lật ngang sẵn khi biển nằm trong nhóm lật x (townsite.js) và canvas không soi gương. */
function signCanvas(text, flip = false) {
  const c = document.createElement('canvas'), W = 256, H = 256, lines = text.split('|');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#4a3020'; g.fillRect(0, 0, W, H); g.fillStyle = '#7a5434'; g.fillRect(6, 20, W - 12, H - 40);
  g.fillStyle = '#6b482c'; for (let y = 34; y < H - 20; y += 44) g.fillRect(6, y, W - 12, 5);
  g.fillStyle = '#c79a42'; for (const [x, y] of [[14, 40], [W - 24, 40], [14, H - 62], [W - 24, H - 62]]) g.fillRect(x, y, 10, 22);
  // bảng rộng gấp ba cao nên chữ vẽ kéo cao ba lần
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const size = lines.length > 1 ? 30 : 42;
  g.save(); g.scale(1, 3);
  lines.forEach((t, i) => {
    g.font = `700 ${size}px "Noto Serif", "Segoe UI", "Noto Sans", serif`;
    const w = g.measureText(t).width, k = Math.min(1, 212 / w), y = H / 6 + (i - (lines.length - 1) / 2) * (size + 1) + 1;
    g.save(); g.translate(W / 2, y); g.scale(flip ? -k : k, 1);
    g.fillStyle = '#2a170c'; g.fillText(t, flip ? -1.5 : 1.5, 1.5); g.fillStyle = '#ffe9b4'; g.fillText(t, 0, 0); g.restore();
  });
  g.restore();
  return c;
}

/** Mọi ảnh vân xếp thành các lớp của một DataArrayTexture; id(tên) xin một lớp, done() mới tải lên máy. */
export class TexArray {
  constructor({ flipSigns = false } = {}) { this.list = []; this.map = new Map(); this.imgs = new Map(); this.flipSigns = flipSigns; }
  /** Ảnh có sẵn của game (cây, bụi) làm lớp 'ảnh:đường dẫn'. Ảnh to 512 x 512 thì gọi từng phần tư, 'ảnh:đường dẫn#0' tới '#3' (trái trên, phải trên, trái dưới, phải dưới), để nét pixel còn nguyên. */
  async load(paths) { await Promise.all(paths.map((q) => new Promise((res, rej) => { const i = new Image(); i.onload = () => { this.imgs.set('ảnh:' + q, i); res(); }; i.onerror = rej; i.src = BASE + q; }))); }
  id(name) {
    if (this.map.has(name)) return this.map.get(name);
    const [whole, part] = name.split('#'), quarter = part !== undefined && this.imgs.has(whole) ? this.imgs.get(whole) : null;
    let src;
    if (name === 'trắng') { src = document.createElement('canvas'); src.width = src.height = 4; const g = src.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); } else if (name.startsWith('biển:')) src = signCanvas(name.slice(5), this.flipSigns); else if (quarter) src = quarter; else if (this.imgs.has(name)) src = this.imgs.get(name); else if (hasTex(name)) src = drawTex(name); else throw new Error('thiếu ảnh vân ' + name);
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = name.startsWith('biển:');
    // lật dọc: DataArrayTexture không có flipY
    g.translate(0, SIZE); g.scale(1, -1);
    if (quarter) g.drawImage(src, (part % 2) * SIZE, (part >> 1) * SIZE, SIZE, SIZE, 0, 0, SIZE, SIZE); else g.drawImage(src, 0, 0, SIZE, SIZE);
    const n = this.list.push(g.getImageData(0, 0, SIZE, SIZE).data) - 1;
    this.map.set(name, n);
    return n;
  }
  done() {
    const data = new Uint8Array(SIZE * SIZE * 4 * this.list.length);
    this.list.forEach((d, i) => data.set(d, i * SIZE * SIZE * 4));
    const t = new THREE.DataArrayTexture(data, SIZE, SIZE, this.list.length);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    this.list = [];
    return slimTex(t);
  }
}
