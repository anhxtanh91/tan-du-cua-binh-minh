// Ảnh vân của rừng Sylvalen, vẽ bằng mã theo kiểu pixel art: cụm lá, mái lá, vỏ cây cổ thụ, cửa vòm lá, dây rủ, nấm và hoa phát sáng.
// 'cụm lá', 'mái lá' vẽ màu nhạt để nhân với màu lá riêng của từng cây (TINTED trong city/batch.js).
import { defineTex } from '../map/townTex.js';

const { sin, cos, abs, hypot, floor, PI } = Math;
/** Cụm lá: nhiều nhúm tròn chồng nhau, lá chữ V dày kín, sáng ở vai trái trên. tones: tối → sáng; bloom: màu hoa lẫn trong lá. */
const clump = (tones, bloom, holes = 0.05) => (p, r) => {
  const B = [];
  for (let i = 0; i < 15; i++) { const a = r() * PI * 2, d = r() ** 0.6; B.push([48 + cos(a) * 31 * d, 35 + sin(a) * 19 * d, 11 + r() * 7]); }
  B.push([48, 36, 20]); B.sort((a, b) => a[1] - b[1]);
  for (const [x, y, R] of B) {
    for (let j = -R; j <= R; j++) { const w = Math.sqrt(R * R - j * j) * 0.94; p(tones[0], x - w, y + j * 0.92, w * 2, 1); }
    for (let i = 0; i < R * R * 0.95; i++) {
      const a = r() * PI * 2, d = Math.sqrt(r()) * (R + 1.5), u = cos(a) * d, v = sin(a) * d, l = (-u * 0.5 - v * 0.95) / R + (r() - 0.5) * 0.55, t = tones[l < -0.45 ? 0 : l < -0.02 ? 1 : l < 0.42 ? 2 : l < 0.8 ? 3 : 4];
      if (r() < holes && d > R * 0.8) continue;
      const X = x + u, Y = y + v * 0.92; p(t, X, Y, 1, 1); p(t, X - 1, Y - 1, 1, 1); p(t, X + 1, Y - 1, 1, 1); p(t, X, Y + 1, 1, 1, 0.86); if (l > 0.3) p(t, X - 2, Y - 2, 1, 1, 1.06);
    }
    if (bloom) for (let i = 0; i < 9; i++) { const a = r() * PI * 2, d = r() * R, c = bloom[floor(r() * bloom.length)]; p(c, x + cos(a) * d, y + sin(a) * d * 0.9, 2, 2); p(c, x + cos(a) * d, y + sin(a) * d * 0.9 - 1, 1, 1, 1.15); }
  }
};
/** Tấm lợp hình lá xếp vảy. */
const shingles = (cols, dark, vein) => (p, r) => {
  p(dark, 0, 0, 64, 64);
  for (let j = 0; j < 9; j++) for (let i = -1; i < 9; i++) {
    const x = i * 8 + (j % 2) * 4, y = j * 8 - 8, c = cols[floor(r() * cols.length)], k = 0.9 + r() * 0.2;
    for (const o of [0, 64]) for (let q = 0; q < 12; q++) { const w = q < 6 ? 7 : 7 - (q - 5) * 1.2; if (w > 0.4) p(c, x + 4 - w / 2 + (o && i > 6 ? -64 : 0), y + q, w, 1, k * (q > 8 ? 1.16 : 0.84 + q * 0.035)); }
    p(vein, x + 4, y + 2, 1, 8, k * 0.95); p('ffffff', x + 4, y + 11, 1, 1);
  }
};
/** Vỏ cây: rãnh dọc uốn lượn, mắt gỗ, rêu bám. */
const barkOf = (cols, dark, light, moss, mossy) => (p, r) => {
  p(cols[0], 0, 0, 64, 64);
  for (let x = 0; x < 64; x++) for (let y = 0; y < 64; y++) { const v = sin((x + 3 * sin(y * PI / 32) + 1.5 * sin(y * PI / 16 + 2)) * PI / 4) + 0.5 * sin((x * 3 + 2 * sin(y * PI / 16)) * PI / 16 + 1), n = r(); p(v < -0.85 ? dark : v < -0.3 ? cols[1] : v > 0.95 ? light : v > 0.4 ? cols[2] : cols[0], x, y, 1, 1, 0.94 + n * 0.12); }
  for (let i = 0; i < 26; i++) { const x = r() * 64, y = r() * 60; p(dark, x, y, 1, 3 + r() * 6); p(light, x + 1, y, 1, 2 + r() * 4); }
  for (const [x, y] of [[14, 20], [46, 47]]) { p(dark, x - 2, y - 3, 5, 7); p(cols[2], x - 1, y - 2, 3, 5); p(dark, x, y - 1, 1, 3); }
  for (let i = 0; i < mossy; i++) { const x = r() * 64, y = r() * 64; if (sin(x * 0.2 + 1) + sin(y * 0.1) > 0.3) { p(moss[floor(r() * moss.length)], x, y, 2, 1); p(moss[0], x, y + 1, 1, 1, 0.8); } }
};
/** Vòm lá nhọn: nửa bề rộng ở độ cao v (0 đáy, 1 đỉnh). */
export const ogee = (v) => (v < 0.45 ? 1 : Math.max(0, 1 - ((v - 0.45) / 0.55) ** 1.9));
const inArch = (x, y, w, h, m = 0) => { const v = 1 - (y + 0.5) / h; return abs(x + 0.5 - w / 2) < (w / 2 - m) * ogee(Math.min(1, v + (m * 1.4) / h)); };
const leafDoor = (p, r) => {
  for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) if (inArch(x, y, 32, 64)) {
    const e = !inArch(x, y, 32, 64, 3), g = floor(x / 5) % 2; p(e ? 'd8c48a' : g ? '6f5a3a' : '7b6442', x, y, 1, 1, e ? 0.9 + ((x + y) % 5) * 0.05 : 0.92 + r() * 0.14); if (!e && x % 5 === 0) p('4a3a24', x, y);
  }
  // cây bạc chạm giữa cửa
  for (let y = 16; y < 58; y++) p('cfe0c8', 15 + Math.round(sin(y * 0.3) * 0.6), y, 2, 1); for (const [y, l] of [[20, 5], [26, 8], [33, 9], [40, 8]]) for (const s of [-1, 1]) for (let i = 1; i < l; i++) { p('bcd4b4', 15.5 + s * i, y - i * 0.6, 1, 1); if (i % 3 === 2) p('a8e0b0', 15.5 + s * i, y - i * 0.6 - 2, 2, 2); }
  p('f2d98a', 22, 38, 2, 3);
};
/** Cửa sổ vòm lá, nan uốn như gân lá; ngoài vòm trong suốt. */
const leafPane = (glass, lead) => (p, r) => { for (let y = 0; y < 48; y++) for (let x = 0; x < 28; x++) if (inArch(x, y, 28, 48)) p(glass[floor(r() * glass.length)], x, y, 1, 1, 1.12 - (y / 48) * 0.35); for (let y = 0; y < 48; y++) for (let x = 0; x < 28; x++) if (inArch(x, y, 28, 48) && (!inArch(x, y, 28, 48, 2) || abs(x - 13.5) < 1 || abs((y + abs(x - 13.5) * 0.9) % 12) < 1)) p(lead, x, y); };
const roundPane = (p, r) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const u = x - 15.5, v = y - 15.5, d = hypot(u, v); if (d > 15.7) continue; const a = Math.atan2(v, u) + d * 0.09; p(d > 13 || abs(sin(a * 3)) < 0.13 ? '5a4426' : ['ffd88a', 'f8c76c', 'ffe7a8'][floor(r() * 3)], x, y, 1, 1, d > 13 ? 1 + (y < 12 ? 0.35 : 0) : 1.1 - d * 0.02); } };
/** Dây rủ từ trên xuống: n sợi dài ngắn, lá nhỏ, hoa màu bloom. */
const drops = (n, cols, bloom) => (p, r) => { for (let i = 0; i < n; i++) { const x0 = 3 + ((i + r() * 0.8) / n) * 58, L = 24 + r() * 68, a = r() * 6; for (let y = 0; y < L; y++) { const x = x0 + sin(y * 0.09 + a) * 1.6; p(cols[0], x, y); if (y % 4 === i % 4) p(cols[1 + floor(r() * (cols.length - 1))], x + (floor(y / 4) % 2 ? 1 : -2), y, 2, 2); } if (bloom) for (let q = 0; q < 4; q++) { const y = L * (0.4 + q * 0.19), x = x0 + sin(y * 0.09 + a) * 1.6; const c = bloom[floor(r() * bloom.length)]; p(c, x - 1, y, 3, 2); p(c, x, y + 2, 1, 1, 1.2); } } };
const fern = (cols) => (p, r) => { for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * 0.33, L = 27 - abs(i - 4) * 1.5; for (let t = 0; t < L; t++) { const x = 32 + cos(a) * t * 1.05, y = 39 + sin(a) * t + (t * t) * 0.017 * (1 + abs(i - 4) * 0.12), w = Math.max(0, 4.4 * (1 - t / L) + 0.6); p(cols[0], x, y); if (t % 2) for (const s of [-1, 1]) for (let q = 1; q < w; q++) p(cols[1 + ((q + i) % (cols.length - 1))], x - sin(a) * s * q - cos(a) * 0, y + cos(a) * s * q + q * 0.35, 1, 1, 0.9 + (t / L) * 0.3 + (s < 0 ? 0.08 : 0)); } } };
const bells = (cols, stem, n) => (p, r) => { for (let i = 0; i < n; i++) { const x0 = 6 + (i + 0.5) * (52 / n), h = 16 + r() * 20, k = (r() - 0.5) * 10; for (let t = 0; t < h; t++) p(stem, x0 + k * (t / h) ** 2, 47 - t); const x = x0 + k, y = 47 - h; for (const [w, q, c] of [[3, 0, 1], [5, 1, 0], [6, 2, 0], [7, 3, 1], [7, 4, 2]]) p(cols[c], x - w / 2, y + q, w, 1); p(cols[2], x - 1, y + 5, 2, 1); p(stem, x0 - 2, 44, 2, 3, 1.2); p(stem, x0 + 1, 42, 3, 2, 1.1); } };
const mushrooms = (cap, dot, stalk) => (p) => { for (const [x, y, w, h] of [[32, 18, 28, 26], [13, 30, 17, 14], [51, 27, 19, 17], [22, 36, 10, 9], [42, 37, 9, 8]]) { for (let q = 0; q < h; q++) p(stalk, x - w * 0.09, y + w * 0.34 + q, w * 0.18, 1, q < 4 ? 0.8 : 1); for (let v = 0; v < w * 0.4; v++) { const t = v / (w * 0.4), W = w * Math.sqrt(1 - (1 - t) ** 2); p(cap[t < 0.3 ? 2 : t < 0.72 ? 1 : 0], x - W / 2, y + v, W, 1); } for (const [a, b] of [[-0.25, 0.2], [0.1, 0.12], [0.27, 0.26], [-0.05, 0.29]]) p(dot, x + a * w, y + b * w, Math.max(1, w * 0.09), Math.max(1, w * 0.06)); } };
const wild = (p, r) => { for (let i = 0; i < 46; i++) { const x = 3 + r() * 58, h = 6 + r() * 17, k = (r() - 0.5) * 5; for (let t = 0; t < h; t++) p(['3f6e3a', '5a8a48', '6da053'][i % 3], x + k * (t / h) ** 2, 31 - t); } for (let i = 0; i < 17; i++) { const x = 5 + r() * 54, y = 6 + r() * 15, c = ['e8e4ff', 'c8a8f0', '9fd0f8', 'fff0b0', 'f8c8e0'][i % 5]; p(c, x - 1, y, 3, 1); p(c, x, y - 1, 1, 3); p('ffe070', x, y); } };
const pennant = (p, r) => { for (let y = 0; y < 72; y++) { const w = y < 52 ? 26 : 26 - (y - 52) * 1.3; if (w > 0) { p('2f5e4a', 16 - w / 2, y, w, 1, 0.94 + r() * 0.1); p('c9b36a', 16 - w / 2, y, 2, 1); p('c9b36a', 14 + w / 2, y, 2, 1); } } for (let v = 0; v < 22; v++) { const w = 13 * sin((v / 22) * PI) ** 0.8; p('dfeee2', 16 - w / 2, 18 + v, w, 1, 1.02 - v * 0.008); } for (let v = 0; v < 28; v++) p('5e8a74', 16, 18 + v); for (const v of [24, 29, 34]) for (let i = 1; i < 5; i++) for (const s of [-1, 1]) p('5e8a74', 16 + s * i, v - i * 0.6); };
const runes = (p) => { const L = [[[1, 0, 1, 12], [2, 2, 3, 1], [4, 3, 1, 3]], [[3, 0, 1, 12], [1, 3, 5, 1], [2, 8, 3, 1]], [[1, 0, 1, 7], [5, 0, 1, 7], [2, 6, 3, 1], [3, 7, 1, 5]], [[1, 5, 5, 1], [3, 0, 1, 12], [1, 1, 1, 4], [5, 6, 1, 4]]]; L.forEach((q, i) => q.forEach(([x, y, w, h]) => p('d8fff4', i * 8 + x, y + 2, w, h))); };
const rings = (p, r) => { p('b9976a', 0, 0, 64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const d = hypot(x - 31.5, y - 31.5) + sin(Math.atan2(y - 32, x - 32) * 5) * 1.2; p(d % 5 < 1.3 ? '8a6840' : d % 5 < 2.6 ? 'a78558' : 'c2a274', x, y, 1, 1, 0.95 + r() * 0.1); } };
const silk = (a, b) => (p, r) => { for (let y = 0; y < 40; y++) for (let x = 0; x < 64; x++) { const f = sin(x * 0.42) * 0.5 + 0.5; if (y > 36 - 3 * abs(sin(x * 0.2))) continue; p(f > 0.5 ? a : b, x, y, 1, 1, 0.82 + f * 0.24 + r() * 0.05); } };

defineTex({
  'cụm lá': [96, 72, clump(['5d7a55', '7f9f6c', 'a3c183', 'c8dc9c', 'e8f0b8']), 211], 'cụm hoa': [96, 72, clump(['6a7d68', '92a585', 'bccaa0', 'dfe2c4', 'f4f0dc'], ['fff4f8', 'f8d8ea', 'ffffff', 'e6c8f4']), 212],
  'mái lá': [64, 64, shingles(['b9cba0', 'a9bf92', 'c6d4ac', '9db388'], '5f7356', '8aa078'), 213],
  'vỏ cổ thụ': [64, 64, barkOf(['7a664c', '64523c', '8d785a'], '43362a', 'a58f6c', ['5f7a3e', '73904a', '4e6836'], 210), 214], 'vỏ bạc': [64, 64, barkOf(['b8bcb0', 'a2a89e', 'cdd0c4'], '757c78', 'e6e8dc', ['9ab09a', '88a08c'], 60), 215],
  'cửa lá': [32, 64, leafDoor, 216], 'kính lá': [28, 48, leafPane(['ffe0a0', 'ffd48a', 'f8c878'], '5c4a2c'), 217], 'kính trăng': [28, 48, leafPane(['bfeef0', 'a4dce8', 'd8fbf4'], '8f9a94'), 218], 'kính tròn': [32, 32, roundPane, 219],
  'dây rủ': [64, 96, drops(9, ['3c5a34', '4f7a42', '6b9a52', '3f6a3a']), 220], 'dây hoa': [64, 96, drops(9, ['4a6a44', '5f8a50', '7aa860'], ['d8c0ff', 'f4e0ff', 'b898f0', 'ffe8f8']), 221], 'dây sáng': [64, 96, drops(5, ['4f8f86', '6fc8b4', '58a898'], ['c8fff0', '9ff4e0', 'f0fff8']), 222],
  'dương xỉ': [64, 48, fern(['3a5a34', '4f7f42', '69a050', '5a8f4a']), 223], 'hoa chuông': [64, 48, bells(['8ff0e0', 'c4fff0', 'f4ffff'], '4a7a5a', 6), 224], 'nấm sáng': [64, 64, mushrooms(['3fa8b8', '6fdcd8', 'c0fff4'], 'f4ffff', 'cfe4d8'), 225], 'nấm đỏ': [64, 64, mushrooms(['8a3a30', 'b8503c', 'd87a58'], 'f8ecd8', 'e0d4bc'), 226],
  'hoa rừng': [64, 32, wild, 227], 'cờ lá': [32, 72, pennant, 228], 'chữ elf': [32, 16, runes, 229], 'vòng gỗ': [64, 64, rings, 230], 'lụa trăng': [64, 40, silk('c8d4f0', '9fb0dc'), 231], 'lụa lục': [64, 40, silk('8fc09a', '5f9474'), 232], 'lụa vàng': [64, 40, silk('ecd08c', 'c9a45c'), 233],
});
