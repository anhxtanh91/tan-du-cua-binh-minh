// Mẫu vật của làng Bến Thuyền Gió: phần lớn lấy từ bộ nhà sàn của F2 (map/stilts.js), ở đây ghép thêm sàn đúng cỡ của từng chỗ, mái thấp khi nhà hạ xuống, quầy hàng, thuyền lưới, đồ biển.
import { roundLid } from '../city/walls.js';
import { PARTS, STILTS } from '../map/stilts.js';
import { DECKS, STEPS, WALKS, legs } from './plan.js';

const { bam, knot, straw, hut, twinHut, vine, pennant, rail, rug, deck, steps, planks, pot, basket, heap, ROPE } = PARTS, PI = Math.PI, HALF = PI / 2;
const rnd = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };

/** Nhà che Kael hạ xuống: nắp tròn đậy thân nhà, trên phủ mái rơm thấp. */
const low = (k, R, r) => { roundLid(k, 0, 0.3, 0, R + 0.1); straw(k, 0.02, r * 0.94, 0.42, r * 0.5, { seed: 5, bulge: 0.06, pre: 'thấp:' }); straw(k, 0.32, r * 0.62, 0.72, 0.08, { seed: 9, bulge: 0.05, t: 1.05, pre: 'thấp:' }); };
const RUGS = ['rugred', 'ruggreen', 'rugred'];
/** Chuỗi vỏ ốc, phao thuỷ tinh treo bên cửa. */
const shells = (k, x, y, z) => { for (let j = 0; j < 3; j++) { const h = 0.5 + rnd(j + x) * 0.3; k.bar(ROPE, [x + j * 0.14, y, z], [x + j * 0.14, y - h, z], 0.01, { n: 4 }); for (let i = 1; i < 4; i++) k.lump('cloth', x + j * 0.14, y - (h * i) / 3.2, z, 0.045, 0.04, 0.045, { t: ['#f3e6d2', '#e9b9a0', '#cfe3df'][(i + j) % 3], n: 0 }); } };
const buoy = (k, x, y, z, r = 0.16) => { k.lump('#5fb7a6', x, y, z, r, r, r, { n: 1 }); for (const a of [0, PI / 2]) k.at(x, y, z, a, () => { for (let i = 0; i < 8; i++) { const p = (i / 8) * PI * 2, q = ((i + 1) / 8) * PI * 2, R = r + 0.012; k.bar(ROPE, [Math.cos(p) * R, Math.sin(p) * R, 0], [Math.cos(q) * R, Math.sin(q) * R, 0], 0.012, { n: 4 }); } }); };
const HOUSE = {
  'nhà rộng': (v) => (k) => { hut(k, 'rộng', 0, { rug: RUGS[v] }); if (v === 1) vine(k, 0.9, 2.1, 1.72, 0.5); if (v === 2) pennant(k, -1.35, 1.72, 1.35); low(k, 1.72, 2.62); },
  'nhà xoè': (v) => (k) => { hut(k, 'xoè', 0, { rug: RUGS[v] }); PARTS.crown(k, 3.0, 0.3); if (v === 1) pennant(k, 1.35, 1.72, 1.35); shells(k, -0.98, 1.62, 1.66); low(k, 1.72, 2.62); },
  'nhà vòm': (v) => (k) => { hut(k, 'vòm', 0, { rug: RUGS[(v + 1) % 3] }); if (v !== 1) vine(k, v ? -0.6 : 0.5, 2.35, 1.42, v ? -0.4 : 0.35); if (v === 1) pennant(k, -1.3, 1.6, 0.95); low(k, 1.42, 2.08); },
};
/** Nhà có tên: thân như nhà thường, thêm đồ nghề trước cửa. */
const NAMED = {
  'nhà trưởng làng': (k) => { twinHut(k, 0, { rug: false }); rug(k, 0, 0.012, 2.45, 2.6, 1.1, 'rugred'); for (const e of [-1, 1]) { pennant(k, e * 1.25, 1.75, 1.5); k.lathe('cloth', e * 1.3, 0, 2.05, [[0.12, 0], [0.24, 0.2], [0.2, 0.42], [0.1, 0.56], [0.15, 0.66], [0, 0.6]], { n: 10, t: '#e9eef0' }); } low(k, 1.72, 2.66); },
  'nhà hải đồ': (k) => { twinHut(k, 0, { rug: 'ruggreen' }); bam(k, [1.5, 0, 1.35], [1.5, 1.05, 1.35], 0.05); k.bar('#c79a42', [1.2, 0.98, 1.5], [1.85, 1.3, 1.2], 0.07, { top: 0.05, n: 8 }); k.at(-1.5, 0.55, 1.35, 0.3, () => { k.box('beam', 0, 0, 0, 0.9, 0.06, 0.6, { grain: 1, t: 1.2 }); k.box('cloth', 0, 0.065, 0, 0.72, 0.012, 0.46, { t: '#e8d9b0' }); k.box('#4c7f94', -0.1, 0.078, 0.02, 0.3, 0.004, 0.24); for (const s of [-1, 1]) bam(k, [s * 0.36, -0.55, 0], [s * 0.36, 0, 0], 0.04); }); low(k, 1.72, 2.66); },
  'quán cá nướng': (k) => { hut(k, 'xoè', 0, { rug: 'rugred' }); PARTS.crown(k, 3.0, 0.3); k.at(1.55, 0, 1.6, 0.35, () => { bam(k, [-0.7, 1.55, 0], [0.7, 1.55, 0], 0.04); for (let i = 0; i < 4; i++) k.card('fish', -0.45 + i * 0.3, 1.04, 0.02, 0.22, 0.5, { t: [1.2, 0.8, 0.5] }); for (const s of [-1, 1]) bam(k, [s * 0.62, 0, 0], [s * 0.62, 1.62, 0], 0.045); }); k.steam(-0.5, 3.3, 0); low(k, 1.72, 2.62); },
  'nhà thuốc biển': (k) => { hut(k, 'vòm', 0, { rug: 'ruggreen' }); vine(k, 0.5, 2.35, 1.42, 0.35, 1.5, 1.7); k.at(-1.25, 0, 1.25, -0.5, () => { for (let i = 0; i < 3; i++) { k.box('deckold', 0, 0.3 + i * 0.32, 0, 0.8, 0.05, 0.26, { grain: 1 }); for (let j = 0; j < 4; j++) pot(k, -0.28 + j * 0.19, 0.35 + i * 0.32, 0, 0.34, ['#5f9c8e', '#c7683c', '#e9e2cc', '#6b7fa8'][(i + j) % 4]); } for (const s of [-1, 1]) bam(k, [s * 0.42, 0, 0], [s * 0.42, 1.15, 0], 0.035); }); low(k, 1.42, 2.08); },
  'xưởng thuyền': (k) => { hut(k, 'xoè', 0, { rug: false }); PARTS.crown(k, 3.0, 0.3); for (let i = 0; i < 4; i++) k.box('deckold', 1.75 + i * 0.07, 0, 1.2 - i * 0.05, 0.05, 1.7 + rnd(i) * 0.3, 0.2, { grain: 1, rz: -0.12, t: 1 + rnd(i) * 0.3 }); k.at(-1.6, 0, 1.6, 0.4, () => { for (const s of [-1, 1]) bam(k, [s * 0.4, 0, 0.15], [s * 0.3, 0.6, 0], 0.04); k.box('deckold', 0, 0.6, 0, 1, 0.07, 0.24, { grain: 1 }); k.box('#8b8f96', 0.12, 0.67, 0, 0.42, 0.02, 0.1); }); low(k, 1.72, 2.62); },
  'nhà lưới': (k) => { hut(k, 'rộng', 0, { rug: RUGS[1] }); net(k, 1.45, 1.75, 1.28, 0.75, 1.1, 1.2); for (let i = 0; i < 4; i++) buoy(k, -1.5 + (i % 2) * 0.28, 0.17 + (i > 1) * 0.27, 1.45 + (i % 2) * 0.12, 0.15); low(k, 1.72, 2.62); },
};
/** Tấm lưới rủ từ xà cao y, tâm (x, z), rộng w, buông h. */
function net(k, x, y, z, ry, w, h) {
  k.at(x, y, z, ry, () => {
    const nx = Math.round(w / 0.19), ny = Math.round(h / 0.19), P = (i, j) => { const u = i / nx - 0.5, v = j / ny; return [u * w * (1 - 0.12 * v), -v * h - 0.14 * Math.sin((i / nx) * PI * 3) * (1 - v) * 0.5, 0.06 * Math.sin(i * 1.3 + j) + 0.16 * v]; };
    for (let i = 0; i <= nx; i++) for (let j = 0; j < ny; j++) k.bar('#b8a988', P(i, j), P(i, j + 1), 0.0085, { n: 3 });
    for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) k.bar('#b8a988', P(i, j), P(i + 1, j), 0.0085, { n: 3 });
    for (let i = 0; i <= nx; i += 2) k.lump('cloth', ...P(i, ny), 0.05, 0.05, 0.05, { t: i % 4 ? '#c0553a' : '#e2d3ad', n: 0 });
  });
}
const fishAt = (k, x, y, z, ry, t) => k.at(x, y, z, ry, () => { k.lump('cloth', 0, 0, 0, 0.17, 0.045, 0.065, { t }); k.lump('cloth', -0.19, 0, 0, 0.05, 0.02, 0.08, { t }); k.lump('#1c1a18', 0.12, 0.03, 0.04, 0.014, 0.014, 0.014, { n: 0 }); });
const FISH = ['#7fa4b4', '#d98a5e', '#c8ccd0', '#5f7f9c', '#d8b45c'];
/** Quầy có dù rơm che; goods bày hàng lên mặt bàn cao 0,58 m. */
const stall = (goods) => (k) => {
  k.at(0, 0, -0.45, 0, () => STILTS['dù rơm'](k));
  k.box('deckold', 0, 0.5, 0, 2.1, 0.08, 0.86, { grain: 1, t: 1.05 }); k.box('beam', 0, 0.34, 0.36, 1.96, 0.16, 0.06, { grain: 1, t: 1.2 });
  for (const s of [-1, 1]) for (const z of [-0.33, 0.33]) bam(k, [s * 0.92, 0, z], [s * 0.92, 0.5, z], 0.06);
  k.box('cloth', 0, 0.36, 0.44, 1.9, 0.2, 0.012, { t: '#b8493a' }); for (let i = 0; i < 6; i++) k.box('cloth', -0.8 + i * 0.32, 0.36, 0.448, 0.12, 0.2, 0.012, { t: '#efe3c4' });
  goods(k);
};
const cloths = ['#3f7f86', '#b43a2f', '#e0b04c', '#8c3f5c', '#5a7a48', '#d9c9a0'];
const BITS = {
  'quầy quả': (k) => { k.at(0, 0, -0.5, 0, () => STILTS['dù rơm'](k)); STILTS['quầy trái cây'](k); },
  'quầy cá': stall((k) => { k.box('#d7e4e6', 0, 0.58, 0, 1.9, 0.05, 0.72); for (let i = 0; i < 14; i++) fishAt(k, -0.78 + (i % 7) * 0.26, 0.67, -0.17 + (i > 6) * 0.33, HALF + (rnd(i) - 0.5) * 0.5, FISH[i % 5]); basket(k, 0.86, 0.58, 0.05, 0.2, 0.16); }),
  'quầy gốm': stall((k) => { for (let i = 0; i < 7; i++) pot(k, -0.84 + i * 0.28, 0.58, (i % 2) * 0.3 - 0.15, 0.7 + rnd(i) * 0.4, ['#b5542f', '#7a8f98', '#e4d6b4', '#4f8f86'][i % 4]); for (let i = 0; i < 3; i++) k.lathe('cloth', -0.5 + i * 0.5, 0.58, 0.28, [[0.06, 0], [0.17, 0.07], [0.15, 0.08], [0, 0.03]], { n: 10, t: '#d8c3a0' }); }),
  'quầy vải': stall((k) => { for (let i = 0; i < 6; i++) { k.at(-0.78 + i * 0.31, 0.65, -0.05, HALF, () => k.bar('cloth', [-0.32, 0, 0], [0.32, 0, 0], 0.09, { n: 9, t: cloths[i] })); if (i < 5) k.at(-0.62 + i * 0.31, 0.79, -0.05, HALF, () => k.bar('cloth', [-0.3, 0, 0], [0.3, 0, 0], 0.08, { n: 9, t: cloths[(i + 3) % 6] })); } }),
  /** Bếp đá, vỉ cá, khói. */
  'bếp cá': (k) => {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; k.lump('rock', Math.sin(a) * 0.5, 0.08, Math.cos(a) * 0.5, 0.15, 0.13, 0.13, { rough: 0.3, seed: i + 2, t: 0.85 }); }
    k.lathe('#2a211c', 0, 0, 0, [[0.46, 0], [0.4, 0.05], [0, 0.07]], { n: 12 }); for (const a of [0.3, 1.4, 2.5]) k.bar('log', [Math.cos(a) * -0.32, 0.1, Math.sin(a) * -0.32], [Math.cos(a) * 0.32, 0.16, Math.sin(a) * 0.32], 0.055, { t: 0.6 });
    for (const a of [0.2, 1.8]) k.at(0, 0.08, 0, a, () => k.card('fire', 0, 0, 0, 0.5, 0.55));
    for (const s of [-1, 1]) { bam(k, [s * 0.62, 0, -0.12], [s * 0.62, 0.86, 0], 0.03); bam(k, [s * 0.62, 0, 0.12], [s * 0.62, 0.86, 0], 0.03); } bam(k, [-0.75, 0.82, 0], [0.75, 0.82, 0], 0.025);
    for (let i = 0; i < 4; i++) k.at(-0.4 + i * 0.27, 0.62, 0, 0, () => { k.bar(ROPE, [0, 0, 0], [0, 0.2, 0], 0.008, { n: 3 }); k.at(0, -0.1, 0, 0, () => k.card('fish', 0, -0.12, 0, 0.16, 0.3, { t: [1.2, 0.75, 0.42] })); });
    k.steam(0, 0.9, 0);
  },
  'lưới phơi': (k) => { for (const s of [-1, 1]) { bam(k, [s * 1.4, -0.1, 0], [s * 1.4, 2.0, 0], 0.055); knot(k, s * 1.4, 1.86, 0); } bam(k, [-1.6, 1.86, 0], [1.6, 1.86, 0], 0.045); net(k, 0, 1.84, 0.02, 0, 2.6, 1.5); },
  'giỏ cá': (k) => { basket(k, 0, 0, 0, 0.33, 0.28); for (let i = 0; i < 7; i++) fishAt(k, Math.sin(i * 2.4) * 0.14, 0.3 + (i > 4) * 0.06, Math.cos(i * 2.4) * 0.14, i * 1.1, FISH[i % 5]); },
  'sọt cua': (k) => { for (let q = 0; q < 2; q++) k.at(q * 0.18, q * 0.36, 0, q * 0.5, () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; k.bar('bamboo', [Math.sin(a) * 0.27, 0, Math.cos(a) * 0.27], [Math.sin(a) * 0.17, 0.34, Math.cos(a) * 0.17], 0.018, { n: 4 }); } for (const [h, r] of [[0.02, 0.28], [0.18, 0.24], [0.34, 0.18]]) k.lathe('wicker', 0, h, 0, [[r - 0.02, 0], [r + 0.02, 0.02], [r - 0.02, 0.04]], { n: 11 }); k.lump('#c24e2e', 0, 0.08, 0, 0.13, 0.06, 0.1); }); },
  'cuộn thừng': (k) => { for (let i = 0; i < 3; i++) k.lathe('cloth', (i - 1) * 0.03, i * 0.09, (i % 2) * 0.03, [[0.2, 0], [0.3 - i * 0.02, 0.02], [0.32 - i * 0.02, 0.05], [0.3 - i * 0.02, 0.08], [0.2, 0.1]], { n: 13, t: ROPE }); },
  'chum nước': (k) => { k.lathe('cloth', 0, 0, 0, [[0.2, 0], [0.33, 0.2], [0.35, 0.42], [0.24, 0.62], [0.27, 0.68], [0.2, 0.68], [0, 0.55]], { n: 13, t: '#9a5a3a' }); k.lathe('cloth', 0, 0.44, 0, [[0.352, 0], [0.345, 0.04], [0.33, 0.07]], { n: 13, t: '#e3cfa0' }); k.lathe('clap', 0.05, 0.68, 0, [[0.29, 0], [0.29, 0.03], [0, 0.05]], { n: 10 }); },
  'vỏ ốc to': (k) => { const n = 13; for (let i = 0; i < n; i++) { const u = i / n, a = u * PI * 5, r = 0.2 * (1 - u); k.lump('cloth', Math.sin(a) * r * 0.7 + u * 0.28, 0.14 + Math.cos(a) * r * 0.5 + 0.02, u * 0.1, 0.17 * (1 - u * 0.82), 0.17 * (1 - u * 0.82), 0.17 * (1 - u * 0.82), { t: i % 2 ? '#f0dcc4' : '#e6b08e', n: 1 }); } k.lump('#c9705c', -0.15, 0.13, 0.11, 0.09, 0.11, 0.05); },
  'mái chèo': (k) => { for (let i = 0; i < 3; i++) k.at((i - 1) * 0.16, 0.03 + i * 0.03, 0, (i - 1) * 0.18, () => { k.bar('bamboo', [0, 0, -0.75], [0, 0, 0.45], 0.028, { n: 5 }); k.box('deckold', 0, -0.015, 0.68, 0.18, 0.03, 0.5, { grain: 1, t: 1.15 }); }); },
  'xô câu': (k) => { k.barrel(0, 0, 0.36); fishAt(k, 0, 0.33, 0, 0.5, FISH[0]); k.bar('bamboo', [0.2, 0, 0.05], [0.5, 1.5, 0.75], 0.018, { n: 4 }); k.bar('#e8e8e0', [0.5, 1.5, 0.75], [0.55, 0.1, 1.15], 0.005, { n: 3 }); },
  'chong chóng': (k) => { bam(k, [0, -0.1, 0], [0, 3.1, 0], 0.06); k.at(0, 3.0, 0.12, 0, () => { k.lump('beam', 0, 0, 0, 0.09); for (let i = 0; i < 6; i++) k.turn((i / 6) * PI * 2, () => { bam(k, [0, 0, 0], [0, 0.78, 0], 0.018); k.slab('cloth', [[0.02, 0.16], [0.02, 0.76], [0.27, 0.68], [0.17, 0.2]].reverse(), 0, 0.014, { t: cloths[i] }); }); }); for (let i = 0; i < 3; i++) k.slab('cloth', [[0, 0], [0.5, 0.05], [0.5, -0.02], [0, -0.16]], -0.01, 0.012, { x: 0.04, y: 2.45 - i * 0.28, t: cloths[(i * 2 + 1) % 6] }); },
  /** Khung tre treo chuỗi vỏ ốc kêu lanh canh khi có gió. */
  'chuông ốc': (k) => { for (const s of [-1, 1]) bam(k, [s * 0.5, -0.1, 0], [s * 0.5, 1.95, 0], 0.045); bam(k, [-0.68, 1.85, 0], [0.68, 1.85, 0], 0.04); for (const x of [-0.42, 0.02]) shells(k, x, 1.84, 0); buoy(k, -0.03, 1.02, 0.02, 0.11); },
  /** Cổng vào làng: hai cột tre, xà cong, cờ vải nhỏ và vỏ ốc; không đề chữ. */
  'cổng gió': (k) => {
    for (const s of [-1, 1]) { bam(k, [s * 1.75, -2.6, 0], [s * 1.75, 3.1, 0], 0.1); bam(k, [s * 1.95, -2.6, -0.2], [s * 1.8, 2.5, -0.05], 0.07); for (const h of [0.5, 1.6, 2.7]) knot(k, s * 1.75, h, 0, 0.15); }
    bam(k, [-2.3, 2.95, 0], [0, 3.35, 0], 0.09); bam(k, [0, 3.35, 0], [2.3, 2.95, 0], 0.09); bam(k, [-1.9, 2.62, 0], [1.9, 2.62, 0], 0.06);
    for (let i = 0; i < 9; i++) { const x = -1.52 + i * 0.38; k.slab('cloth', [[-0.15, 0], [0, -0.42], [0.15, 0]], -0.008, 0.016, { x, y: 2.6, t: cloths[i % 6] }); }
    k.at(0, 0, 0.05, 0, () => { k.lump('#c79a42', 0, 3.42, 0, 0.17); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; k.bar('#c79a42', [Math.cos(a) * 0.2, 3.42 + Math.sin(a) * 0.2, 0], [Math.cos(a) * 0.33, 3.42 + Math.sin(a) * 0.33, 0], 0.024, { top: 0.008, n: 4 }); } });
  },
  /** Chòi canh bốn cột, sàn trên cao có lan can, mái rơm nhỏ, thang tre. */
  'chòi cao': (k) => {
    const H = 2.7;
    for (const a of [-1, 1]) for (const b of [-1, 1]) { bam(k, [a * 1.15, 0, b * 1.05], [a * 0.92, H + 1.75, b * 0.85], 0.085); for (const h of [1.2, H]) knot(k, a * (1.15 - 0.05 * h), h, b * (1.05 - 0.045 * h), 0.12); }
    for (const b of [-1, 1]) { bam(k, [-1.1, 0.5, b], [1, H - 0.2, b * 0.9], 0.05); bam(k, [1.1, 0.5, b], [-1, H - 0.2, b * 0.9], 0.05); }
    for (let i = 0; i < 8; i++) k.box('deckold', -1.12 + i * 0.32, H, 0, 0.29, 0.09, 2.3, { grain: 1, t: 0.85 + rnd(i) * 0.3 });
    k.box('#3a2817', 0, H - 0.05, 0, 2.4, 0.04, 2.2); for (const b of [-1, 1]) { rail(k, -1.1, b * 1.02, 1.1, b * 1.02, H + 0.08); rail(k, b * 1.12, -1, b * 1.12, 1, H + 0.08); }
    straw(k, H + 1.55, 1.75, H + 2.15, 0.95, { seed: 71 }); straw(k, H + 1.98, 1.18, H + 2.72, 0.12, { seed: 77 }); PARTS.crown(k, H + 2.66, 0.18);
    for (const s of [-1, 1]) bam(k, [s * 0.32, 0, 1.75], [s * 0.3, H + 0.6, 1.08], 0.045); for (let i = 1; i < 9; i++) bam(k, [-0.42, i * 0.33, 1.75 - i * 0.075], [0.42, i * 0.33, 1.75 - i * 0.075], 0.032);
    PARTS.seaLamp(k, 0, H + 0.95, 0.3); pennant(k, 1.0, H + 1.2, 0.8);
  },
  'thuyền lưới': (k) => { STILTS['xuồng con'](k); k.at(-0.1, 0.12, 0, 0, () => { for (let i = 0; i < 12; i++) k.lump('#a99a78', Math.sin(i * 2.4) * 0.42, 0.06 + rnd(i) * 0.1, Math.cos(i * 2.4) * 0.2, 0.2, 0.1, 0.13, { rough: 0.6, seed: i }); for (let i = 0; i < 5; i++) k.lump('cloth', -0.4 + i * 0.2, 0.2, 0.12 - (i % 2) * 0.25, 0.055, 0.055, 0.055, { t: '#c0553a', n: 0 }); }); bam(k, [1.05, 0.05, 0], [1.05, 1.25, 0], 0.03); PARTS.seaLamp(k, 1.05, 0.62, 0.16); },
  /** Thuyền một buồm tam giác, có phao đỡ một bên. */
  'thuyền buồm nhỏ': (k) => {
    const L = 5, sec = k.hull('deckold', L, 1.05, 0.5, 0.2, { t: 0.95, in: 0.6, sharp: true, rim: 0.05, rt: 1.15 }); k.deck(sec, 0.08, 1);
    bam(k, [0.35, 0, 0], [0.35, 3.9, 0], 0.055); bam(k, [-1.5, 0.95, 0.03], [1.25, 4.2, 0.03], 0.035); bam(k, [-1.5, 0.95, 0.03], [1.2, 0.75, 0.03], 0.035);
    k.slab('sailstripe', [[-1.45, 1.0], [1.16, 0.8], [1.22, 4.1]], 0.02, 0.012, { t: '#f3dcae' });
    for (const x of [-0.7, 0.9]) bam(k, [x, 0.42, -0.2], [x, 0.2, 1.55], 0.035); k.bar('log', [-1.2, 0.02, 1.55], [1.5, 0.02, 1.55], 0.1, { top: 0.06, t: 1.1 });
    basket(k, -1.2, 0.1, 0, 0.25); heap(k, -1.2, 0.3, 0, 0.2, 'dừa', 7, 0.09);
  },
  'thuyền úp': (k) => { k.at(0, 0.52, 0, 0, () => { const old = k.M.clone(); k.M.multiply(k.M.clone().identity().makeRotationX(PI)); k.hull('deckold', 3.6, 0.95, 0.42, 0.18, { t: 0.95, in: 0.5, sharp: true, rim: 0.045, rt: 1.1 }); k.M.copy(old); }); for (const x of [-0.9, 0.9]) k.bar('log', [x, 0.06, -0.6], [x, 0.06, 0.6], 0.09); k.at(0.4, 0, 0.75, 0, () => { k.barrel(0, 0, 0.4); }); },
  'cây cọ cao': STILTS['cây cọ cao'], 'cây cọ nghiêng': STILTS['cây cọ nghiêng'], 'cây cọ': STILTS['cây cọ'], 'bụi cọ': STILTS['bụi cọ'],
  'phao lưới': (k) => { for (let i = 0; i < 6; i++) { const a = i * 0.32; k.lump('cloth', i * 0.42 - 1, 0.03, Math.sin(a * 2) * 0.35, 0.09, 0.08, 0.09, { t: i % 2 ? '#c0553a' : '#e8dcc0', n: 1 }); if (i) k.bar(ROPE, [i * 0.42 - 1.42, 0.02, Math.sin((i - 1) * 0.64) * 0.35], [i * 0.42 - 1, 0.02, Math.sin(a * 2) * 0.35], 0.012, { n: 3 }); } bam(k, [1.15, -0.4, 0], [1.2, 0.9, 0], 0.022); k.slab('cloth', [[0, 0], [0.32, -0.1], [0, -0.22]].reverse(), 0, 0.012, { x: 1.2, y: 0.88, t: '#b43a2f' }); },
  'sao biển': (k) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; k.bar('cloth', [0, 0.02, 0], [Math.sin(a) * 0.13, 0.012, Math.cos(a) * 0.13], 0.035, { top: 0.01, n: 5, t: '#d9774a' }); } k.lump('#efe2cc', 0.32, 0.02, 0.16, 0.06, 0.03, 0.05); k.lump('#e3b7a4', -0.22, 0.02, 0.24, 0.05, 0.03, 0.05); },
  'đá biển': (k) => { for (const [x, z, s] of [[0, 0, 0.55], [0.6, 0.2, 0.36], [-0.5, 0.25, 0.3], [0.15, -0.45, 0.34]]) k.lump('rock', x, s * 0.2, z, s, s * 0.62, s * 0.86, { rough: 0.35, seed: x * 7 + 3, n: 2, t: 0.95 }); k.lump('#6f8a4c', -0.1, 0.33, 0.05, 0.3, 0.06, 0.24, { rough: 0.4 }); },
  'đá biển nhỏ': (k) => { for (const [x, z, s] of [[0, 0, 0.32], [0.35, 0.12, 0.2], [-0.25, 0.2, 0.17]]) k.lump('rock', x, s * 0.2, z, s, s * 0.6, s * 0.9, { rough: 0.35, seed: x * 5 + 1, t: 1.05 }); },
  'lan can': (k) => rail(k, -1.05, 0, 1.05, 0, 0),
};
const REUSE = { 'dây phơi': 0, 'cờ làng chài': 0, 'giá phơi vải': 0, 'dù rơm': 0, 'ghế nằm': 0, 'dây cá khô': 0, 'đống hàng': 0, 'bình gốm': 0, 'bình sứ': 0, 'thùng trái cây': 0, 'giỏ trái cây': 0, 'rương gỗ': 0, 'thảm đỏ': 0, 'thảm xanh': 0, 'cột đèn tre': 0, 'đèn kính xanh': 0, 'gò cọ': 0, 'cọc neo': 0, 'xuồng con': 0, 'thuyền trái cây': 0 };

export function models(b) {
  DECKS.forEach((d, i) => b.define(`sàn ${i}`, (k) => { deck(k, 0, 0, d.w, d.d, d.y, { seed: i * 7 + 3 }); k.box('#3a2817', 0, d.y - 0.15, 0, d.w - 0.08, 0.03, d.d - 0.08); }));
  STEPS.forEach((q, i) => b.define(`thang ${i}`, (k) => steps(k, 0, 0, q.y0, q.y1, q.w)));
  WALKS.forEach((w, i) => legs(w).forEach((q, j) => b.define(`ván ${i} ${j}`, (k) => planks(k, 0, 0, q.l, w.w, w.y - 0.012 - (j % 2) * 0.012, i * 5 + j))));
  for (const id in HOUSE) for (let v = 0; v < 3; v++) b.define(`${id} ${v}`, HOUSE[id](v));
  for (const id in NAMED) b.define(id, NAMED[id]);
  for (const id in REUSE) b.define(id, (k) => STILTS[id](k));
  for (const id in BITS) b.define(id, BITS[id]);
}
