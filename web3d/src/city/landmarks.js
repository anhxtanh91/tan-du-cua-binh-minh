// Công trình lớn, tàu và đồ đường phố của thành Aethelport. Mặt trước quay về +z, gốc ở giữa chân.
import { SLUM_BITS } from './slum.js';
import * as THREE from 'three';
import { GOLD, IRON } from '../map/town.js';
import { propFn } from '../map/props.js';
import { colonnade, hip, house, pediment, rnd, sign } from './homes.js';

const PI = Math.PI, HALF = PI / 2;
export const steps = (k, w, z, n = 4, h = 0.16, mat = 'ashlar') => { for (let i = 0; i < n; i++) k.box(mat, 0, 0, z + (n - i) * 0.17, w + (n - i) * 0.34, h * (i + 1), (n - i) * 0.34, { t: 0.96 + i * 0.03 }); };
export const dome = (k, mat, x, y, z, r, h = r, o = {}) => { const pts = []; for (let i = 0; i <= 9; i++) { const a = (i / 9) * HALF; pts.push([Math.cos(a) * r, Math.sin(a) * h]); } k.lathe(mat, x, y, z, pts, { n: o.n ?? 18 }); k.rod(GOLD, x, y + h - 0.05, z, 0.05 + r * 0.02, r * 0.3); k.lump(GOLD, x, y + h + r * 0.3, z, 0.09 + r * 0.03); };
export const spire = (k, x, y, z, r, h, mat = 'slates', n = 8) => { k.lathe(mat, x, y, z, [[r, 0], [r * 0.5, h * 0.42], [0.06, h], [0, h]], { n }); k.rod(GOLD, x, y + h - 0.1, z, 0.05, 1); k.box(GOLD, x, y + h + 0.45, z, 0.5, 0.09, 0.09); };
export const windowsRow = (k, xs, y, z, o) => { for (const x of xs) k.window(x, y, z, typeof o === 'function' ? o(x) : o); };
export const span = (n, w) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * (w / n));

// ------------------------------------------------------------------ vòng ngoài
/** Lầu Đèn Đỏ: ba tầng gỗ sơn son, hiên cột, đèn lồng, rèm. */
function redHouse(k) {
  const w = 10.5, d = 6, f = d / 2;
  k.box('clap', 0, 0, 0, w, 3, d, { t: [1.25, 0.75, 0.7] }); k.box('wash', 0, 3, 0, w, 2.7, d, { t: '#c98a7a' }); k.box('wash', 0, 5.7, -0.4, w - 2.4, 2.4, d - 0.8, { t: '#d8a08c' }); k.box('rock', 0, 0, 0, w + 0.16, 0.35, d + 0.16);
  // hiên hai tầng có lan can và rèm đỏ
  for (const y of [0, 3]) for (const x of [-5.1, -2.6, 2.6, 5.1]) { k.box('beam', x, y, f + 1.35, 0.2, 2.9, 0.2, { grain: 1, t: [1.7, 0.7, 0.6] }); }
  k.box('beam', 0, 2.82, f + 0.7, w + 0.5, 0.2, 1.7, { grain: 1, t: [1.6, 0.75, 0.65] });
  for (let i = 0; i <= 34; i++) k.box('beam', -5.1 + i * 0.3, 3.02, f + 1.4, 0.05, 0.62, 0.05, { t: [1.7, 0.8, 0.7] }); k.box('beam', 0, 3.62, f + 1.4, w - 0.1, 0.09, 0.12, { grain: 1, t: [1.9, 0.9, 0.7] });
  k.box('roof', 0, 5.72, f + 0.75, w + 0.9, 0.12, 2, { rx: 0.3, t: 0.95 }); k.box('beam', 0, 5.36, f + 1.62, w + 0.9, 0.14, 0.12, { grain: 1, t: [1.6, 0.7, 0.6] });
  k.door(0, f, { mat: 'doorwood', frame: 'beam', w: 1.5, h: 1.75, arch: 0.35 }); k.card('swag', 0, 1.95, f + 0.3, 2.6, 0.65);
  windowsRow(k, [-3.9, -2.1, 2.1, 3.9], 0.95, f, { frame: 'beam', glass: 'redpane', w: 0.85, h: 1.28 });
  windowsRow(k, [-3.9, -1.9, 0, 1.9, 3.9], 3.75, f, { frame: 'beam', glass: 'redpane', w: 0.8, h: 1.2 }); for (const x of [-3.9, -1.9, 1.9, 3.9]) k.card('swag', x, 4.85, f + 0.22, 1.3, 0.42);
  windowsRow(k, [-2.4, 0, 2.4], 6.3, f - 0.4, { frame: 'beam', glass: 'redpane', w: 0.7, h: 1, box: true });
  hip(k, 'roof', 0, 8.1, -0.4, w - 1.6, d, 2.1, 0.6); for (const s of [-1, 1]) k.chimney(s * 3, 8.6, -1.4, 1.6);
  for (const x of [-3.85, -1.3, 1.3, 3.85]) for (const y of [2.05, 4.75]) { k.bar(IRON, [x, y + 0.75, f + 1.4], [x, y + 0.5, f + 1.4], 0.015, { n: 4 }); for (const a of [0, HALF]) k.at(x, y, f + 1.4, a, () => k.card('redlamp', 0, 0, 0, 0.42, 0.52)); }
  for (const x of [-1.3, 1.3, -3.9, 3.9]) k.lights.push({ n: { col: [1, 0.35, 0.25, 1], e: 1.3, r: 5, att: 1 }, p: new THREE.Vector3(x, 2.2, f + 1.8) });
  sign(k, 'Lầu Đèn Đỏ', 0, 5.72, f + 1.86, 3.6, 1.1);
}
const tavernOf = (text, seed, o = {}) => (k) => {
  house(k, { w: 8, d: 5.6, floors: [2.95, 2.4], ground: o.ground ?? 'rock', upper: 'wash', timber: true, pitch: 2.8, frame: 'beam', dorm: 3, jet: 0.4, seed, door: -0.05, glass: 'warm', chim: 2, shut: '#7a3a2c', lamp: true });
  sign(k, text, 0, 2.62, 3.36, 3.4, 1.05); k.barrel(-3.5, 3.4); k.barrel(-2.85, 3.5, 0.9); k.at(0, 0.74, 0, 0, () => k.barrel(-3.2, 3.42, 0.85)); k.barrel(3.4, 3.4, 1.05);
  k.box('plank', 2.1, 0.42, 3.55, 1.7, 0.08, 0.4, { grain: 1 }); for (const s of [-0.7, 0.7]) k.box('beam', 2.1 + s, 0, 3.55, 0.1, 0.42, 0.34);
};
function warehouse(k) {
  const w = 11, d = 8, f = d / 2, H = 4.4;
  k.box('brick', 0, 0, 0, w, H, d, { t: 1.1 }); k.box('rock', 0, 0, 0, w + 0.2, 0.7, d + 0.2, { t: 0.8 });
  for (const s of [1, -1]) k.slab('brick', [[-w / 2, H], [w / 2, H], [w / 2 - 2.2, H + 2.1], [-w / 2 + 2.2, H + 2.1]].slice(0, 4), s * f - 0.1, 0.2, { t: 1.1 });
  k.gable('roof', 0, H, 0, d, w, 3, { over: 0.4, ends: 0.1 });
  // đầu hồi giữa có cửa tời hàng
  k.at(0, 0, 0.4, 0, () => { k.box('brick', 0, 0, f - 0.4, 4.4, H + 2, 0.9); k.slab('brick', [[-2.2, H + 2], [2.2, H + 2], [0, H + 4]], f - 0.85, 0.9); k.at(0, H + 2, f - 1.4, HALF, () => k.gable('roof', 0, 0, 0, 4.4, 3, 2, { over: 0.3, ends: 0.2 })); const q = f + 0.06; k.card('gateleaf', 0, 0.1, q, 3, 3.1); k.box('beam', 0, 3.2, q + 0.03, 3.5, 0.24, 0.2, { grain: 1 }); k.card('gateleaf', 0, 3.9, q, 1.7, 1.8); k.box('beam', 0, H + 2.35, q + 0.6, 0.18, 0.2, 1.5, { grain: 1 }); k.bar('#6d5a3c', [0, H + 2.35, q + 1.2], [0, 3, q + 1.2], 0.02, { n: 4 }); k.crate(0, 2.3, q + 1.2, 0.7, 0.4); });
  for (const s of [-1, 1]) { windowsRow(k, [s * 3.9], 1.5, f, { frame: 'rock', glass: 'arched', w: 0.8, h: 1.1 }); k.box('rock', s * (w / 2 - 0.15), 0, f + 0.05, 0.4, H, 0.2, { t: 0.8 }); k.crate(s * 4.5, 0, f + 0.75, 0.75, s * 0.2); k.crate(s * 3.7, 0, f + 0.8, 0.65, -0.1); }
}
const warehouseOf = (text) => (k) => { warehouse(k); sign(k, text, 0, 3.42, 4.62, 2.7, 0.44 * 2); };
/** Chợ cá: nhà lồng mái ngói, cột gỗ, quầy đá. */
function fishHall(k) {
  const w = 15, d = 8, H = 3.6;
  k.box('ashlar', 0, 0, 0, w + 0.8, 0.16, d + 0.8);
  for (const x of span(5, w + 2.4)) for (const z of [-d / 2 + 0.4, 0, d / 2 - 0.4]) { k.box('rock', x, 0.16, z, 0.5, 0.5, 0.5); k.box('beam', x, 0.66, z, 0.28, H - 0.6, 0.28, { grain: 1 }); for (const s of [-1, 1]) k.bar('beam', [x, H - 0.9, z], [x + s * 0.8, H - 0.05, z], 0.07); }
  k.gable('roof', 0, H + 0.1, 0, d + 0.4, w, 2.6, { over: 0.5, ends: 0.4 }); k.at(0, H + 2.1, 0, 0, () => { k.box('beam', 0, 0, 0, 4.2, 0.9, 1.8, { grain: 1 }); k.gable('roof', 0, 0.9, 0, 1.8, 4.2, 0.9, { over: 0.3, ends: 0.2 }); });
  for (const s of [-1, 1]) k.at(s * (w / 2), H + 0.1, 0, HALF, () => k.slab('clap', [[-d / 2, 0], [d / 2, 0], [0, 2.5]], -0.05, 0.1));
  for (const x of span(4, w)) for (const z of [-1.9, 2]) { k.box('marble', x, 0.16, z, 2.4, 0.75, 1.1, { t: 0.9 }); k.box('#cfe0e6', x, 0.91, z, 2.3, 0.05, 1); for (let i = 0; i < 6; i++) k.at(x - 0.95 + i * 0.38, 0.99, z, 0, () => k.lump(['#9fb4c0', '#c98a6a', '#7f97a6'][i % 3], 0, 0, 0, 0.12, 0.05, 0.36)); }
  sign(k, 'Chợ Cá', 0, H - 0.1, d / 2 + 0.36, 3.4, 1);
}
/** Xưởng đóng tàu: khung sườn tàu trên giá, lán xẻ gỗ. */
function shipyard(k) {
  const L = 16;
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.bar('beam', [-7 + i * 2.2, 0, s * 2.7], [-7 + i * 2.2, 1.7, s * 1.7], 0.12);
  k.box('beam', 0, 0.7, 0, L, 0.4, 0.4, { grain: 1 });
  for (let i = 0; i < 13; i++) { const u = i / 12, x = -L / 2 + 0.8 + u * (L - 1.4), W = 2.5 * Math.sin(Math.min(1, u * 1.25 + 0.28) * HALF) * (u > 0.7 ? Math.cos((u - 0.7) * 4.6) : 1), H = 3.1 + (u - 0.45) ** 2 * 4; let p = [x, 0.9, 0]; for (const s of [-1, 1]) { p = [x, 0.9, 0]; for (let q = 1; q <= 5; q++) { const a = (q / 5) * HALF, n = [x, 0.9 + (1 - Math.cos(a)) * H, s * Math.sin(a) * Math.max(0.12, W)]; k.bar('beam', p, n, 0.09, { t: 1.15, n: 5 }); p = n; } } }
  const sec = k.hull('plank', L * 0.98, 5.1, 2.1, -0.95, { t: 1.12, rim: 0.1 }); void sec;
  k.bar('beam', [L / 2 - 1, 1, 0], [L / 2 + 1.1, 5.2, 0], 0.16);
  for (const s of [-1, 1]) { k.box('plank', 0, 2, s * 3.6, L * 0.8, 0.08, 0.9, { grain: 1 }); for (let i = 0; i < 6; i++) k.rod('log', -6 + i * 2.4, 0, s * 4, 0.08, 3.4); }
  k.at(-11.2, 0, 0, 0, () => { for (const x of [-1.8, 1.8]) for (const z of [-2, 2]) k.box('beam', x, 0, z, 0.22, 2.7, 0.22, { grain: 1 }); k.gable('roof', 0, 2.7, 0, 4.4, 4, 1.5, { over: 0.3, ends: 0.3 }); for (let i = 0; i < 5; i++) k.bar('log', [-1.5, 0.2 + (i > 2 ? 0.32 : 0), -1.2 + (i % 3) * 0.36], [1.6, 0.2 + (i > 2 ? 0.32 : 0), -1.2 + (i % 3) * 0.36], 0.16); k.box('plank', 0, 0.7, 1, 2.4, 0.1, 0.7, { grain: 1 }); for (const x of [-1, 1]) k.box('beam', x, 0, 1, 0.12, 0.7, 0.6); });
  sign(k, 'Xưởng Đóng Tàu', -11.2, 2.4, 2.56, 3.4, 0.95);
}
/** Sở Thuế Quan và Sở Chỉ Huy Vệ Binh: nhà đá có lỗ châu mai như ảnh mẫu thành phố. */
const fort = (text, flag, w = 11, wall = 'ashlar') => (k) => {
  const d = 7, f = d / 2, H = 6;
  k.box(wall, 0, 0, 0, w, H, d); k.box('rock', 0, 0, 0, w + 0.3, 0.8, d + 0.3, { t: 0.85 }); k.box('rock', 0, H - 0.3, 0, w + 0.5, 0.3, d + 0.5);
  const n = Math.round(w / 1.3); for (let i = 0; i < n; i++) { k.box(wall, -w / 2 + ((i + 0.5) * w) / n, H, f + 0.1, w / n * 0.58, 0.85, 0.4); k.box('rock', -w / 2 + ((i + 0.5) * w) / n, H + 0.85, f + 0.1, w / n * 0.66, 0.1, 0.5); } k.box(wall, 0, H, f + 0.1, w, 0.35, 0.36);
  hip(k, 'slates', 0, H + 0.35, -0.5, w - 0.6, d - 0.8, 2.9, 0.9); for (const x of span(2, w * 0.9)) k.dormer(x, H + 0.95, f - 1.1, wall, 'slates', 1);
  k.at(0, 0, 0, 0, () => k.door(0, f, { mat: 'gateleaf', frame: 'rock', w: 2, h: 1.7, arch: 0.75 }));
  for (const s of [-1, 1]) { k.lantern(s * 1.65, 1.7, f + 0.05); k.window(s * 2.8, 1.35, f, { frame: 'rock', glass: 'archwarm', w: 0.6, h: 1.24 }); if (w > 9) k.window(s * 4.3, 1.35, f, { frame: 'rock', glass: 'archwarm', w: 0.6, h: 1.24 }); k.window(s * 1.05, 4.15, f, { frame: 'rock', glass: 'archwarm', w: 0.5, h: 1.1 }); k.box(IRON, s * 2.9, 5.5, f + 0.2, 1.5, 0.06, 0.06); k.card(flag, s * 2.9, 2.85, f + 0.24, 1.3, 2.7); }
  sign(k, text, 0, 2.95, f + 0.2, 3.2, 1.05); k.card('crest', 0, 4.9, f + 0.12, 0.7, 0.82);
};
/** Nhà Tế Bần: nhà nguyện nhỏ phát cháo cho dân nghèo. */
function almshouse(k) {
  const w = 6, d = 8, f = d / 2, H = 3.4;
  k.box('rock', 0, 0, 0, w, H, d, { t: 1.1 }); k.at(0, H, 0, HALF, () => k.gable('roof', 0, 0, 0, w, d, 2.8, { over: 0.35, ends: 0.25 })); for (const s of [1, -1]) k.slab('rock', [[-w / 2, H], [w / 2, H], [0, H + 2.75]], s * f - 0.1, 0.2, { t: 1.1 });
  k.door(0, f, { mat: 'doorwood', frame: 'quoin', w: 1.3, h: 1.55, arch: 0.55 }); for (const s of [-1, 1]) k.card('lancet', s * 1.95, 0.85, f + 0.03, 0.7, 1.4); k.card('rose', 0, 3.1, f + 0.13, 1.4, 1.4);
  k.box('rock', 0, H + 2.2, f - 0.7, 1.4, 1.6, 1.4, { t: 1.05 }); k.box('dark', 0, H + 2.5, f + 0.01, 0.6, 0.9, 0.04); k.lump(GOLD, 0, H + 2.8, f + 0.02, 0.2, 0.24, 0.1); spire(k, 0, H + 3.8, f - 0.7, 1.15, 2.3);
  sign(k, 'Nhà Tế Bần', 0, 2.42, f + 0.18, 2.4, 0.72); k.at(2.7, 0, f + 1.1, 0, () => { k.lathe(IRON, 0, 0.3, 0, [[0.2, 0], [0.5, 0.2], [0.52, 0.55], [0.46, 0.55]], { n: 10 }); k.rod('cloth', 0, 0.78, 0, 0.45, 0.02, { t: '#c9a86a', n: 10 }); k.fire(0, 0, 0, 0.7, 3); });
}
/** Lò nấu rượu, xưởng nhuộm: nhà gạch có thùng lớn. */
function brewery(k) {
  house(k, { w: 7.4, d: 5.4, floors: [3, 2.2], ground: 'brick', upper: 'clap', pitch: 2.5, frame: 'beam', dorm: 2, seed: 41, chim: 2, glass: 'warm', door: -0.7 });
  for (const x of [4.9, 6.9]) { k.rod('plank', x, 0.4, 0.4, 0.85, 1.1, { top: 0.95, n: 14 }); k.rod('plank', x, 1.5, 0.4, 0.95, 1.1, { top: 0.8, n: 14 }); for (const y of [0.55, 1.45, 2.4]) k.rod(IRON, x, y, 0.4, 0.97, 0.09, { n: 14 }); k.box('beam', x, 0, 0.4, 1.6, 0.4, 1.3); } k.bar('#b0703a', [4.9, 2.6, 0.4], [6.9, 2.6, 0.4], 0.07); k.bar('#b0703a', [3.6, 2.2, 0.4], [4.9, 2.6, 0.4], 0.07);
  sign(k, 'Hầm Rượu|Say Sóng', 0.4, 2.55, 2.92, 3, 1);
}
function stable(k) {
  const w = 10, d = 5, f = d / 2, H = 2.7;
  k.box('plank', 0, 0, -f + 0.1, w, H, 0.2, { t: 0.9 }); for (const x of [-w / 2, w / 2]) k.box('plank', x, 0, 0, 0.2, H, d, { t: 0.85 });
  for (let i = 0; i <= 4; i++) { const x = -w / 2 + (i * w) / 4; k.box('beam', x, 0, f, 0.24, H, 0.24, { grain: 1 }); if (i < 4) { k.box('plank', x + w / 8, 0.05, f, w / 4 - 0.3, 1.1, 0.1, { t: 1.05 }); k.box('beam', x + w / 8, 1.12, f, w / 4 - 0.2, 0.12, 0.16, { grain: 1 }); k.box('dark', x + w / 8, 1.2, f - 0.9, w / 4 - 0.2, 1.5, 0.02); k.lump('thatch', x + w / 8, 0.8, f - 0.6, 0.6, 0.5, 0.4, { rough: 0.3, seed: i }); } }
  k.gable('roof', 0, H, 0, d, w, 2.1, { over: 0.45, ends: 0.3 }); for (const s of [-1, 1]) k.at(s * (w / 2), H, 0, HALF, () => k.slab('clap', [[-f, 0], [f, 0], [0, 2.05]], -0.05, 0.1)); sign(k, 'Chuồng Ngựa', 0, 1.62, f + 0.56, 2.8, 0.85);
}

// ------------------------------------------------------------------ vòng giữa
function bank(k) {
  const w = 14, d = 9, f = d / 2, H = 6.6;
  k.box('white', 0, 0, 0, w, H, d); k.box('ashlar', 0, 0, 0, w + 0.4, 0.75, d + 0.4); k.cornice('white', H - 0.15, w, d, 0.4, 0.35); steps(k, 9, f + 1.7, 5, 0.15, 'white');
  k.box('white', 0, 0, f + 0.9, 9.2, 0.75, 1.9); colonnade(k, -4, 4, f + 1.45, 0.75, 4.5, 6, 0.3); pediment(k, 9, 5.25, f + 0.85, 1.9, 1.9, 'white', 'crest');
  k.at(0, 0.72, 0, 0, () => k.door(0, f, { mat: 'gateleaf', frame: 'sandstone', w: 1.7, h: 2, arch: 0.7 })); windowsRow(k, [-2.9, 2.9], 1.75, f, { glass: 'archwarm', w: 0.9, h: 1.8, frame: 'sandstone' });
  for (const s of [-1, 1]) { windowsRow(k, [s * 5.7], 1.6, f, { glass: 'archwarm', w: 0.95, h: 1.9, frame: 'sandstone' }); windowsRow(k, [s * 5.7], 4.2, f, { glass: 'arched', w: 0.8, h: 1.2, frame: 'sandstone' }); k.at(s * 5.5, 0, f + 1.2, 0, () => { k.box('white', 0, 0, 0, 1.2, 1.1, 1.2); k.lump('gilt', 0, 1.5, 0, 0.5); k.lump('gilt', 0, 2.1, 0.05, 0.28); }); }
  k.lathe('white', 0, H + 0.2, -0.5, [[3, 0], [2.9, 1.3], [3.1, 1.5]], { n: 20 }); dome(k, 'copper', 0, H + 1.7, -0.5, 3, 2.7, { n: 20 }); hip(k, 'slates', 0, H + 0.22, 0, w + 0.4, d + 0.4, 1, 2.6);
  k.box('gilt', 0, 4.98, f + 1.86, 6.4, 0.5, 0.06); k.card('biển:Ngân Hàng Hoàng Kim', 0, 3.75, f + 0.12, 4.6, 1.3);
}
/** Nhà Tắm Hơi: hồ nước nóng lộ thiên giữa hai chái mái vòm đồng, lát gạch xanh, hơi nước bốc. */
function bathhouse(k) {
  const w = 17, d = 11, f = d / 2;
  k.at(0, 0, -2.6, 0, () => { k.box('sandstone', 0, 0, 0, w, 4.2, 5.6); k.cornice('white', 4.05, w, 5.6, 0.3, 0.25); k.box('blueblock', 0, 0, 0, w + 0.1, 0.9, 5.7, { t: [0.9, 1.3, 1.5] }); for (const [x, r] of [[0, 2.7], [-5.6, 1.9], [5.6, 1.9]]) { k.lathe('sandstone', x, 4.2, 0, [[r, 0], [r - 0.05, 0.9], [r + 0.15, 1.05]], { n: 18 }); dome(k, 'copper', x, 5.2, 0, r, r * 0.92); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.5; k.at(x, 4.35, 0, a, () => k.card('archwarm', 0, 0, r + 0.02, 0.4, 0.6)); } }
    k.at(0, 0, 2.8, 0, () => { const s = new THREE.Shape(); s.moveTo(-1.5, 0); s.lineTo(1.5, 0); s.lineTo(1.5, 2.2); s.absellipse(0, 2.2, 1.5, 1.4, 0, PI, false); s.lineTo(-1.5, 0); k.slab('white', s, 0, 0.35); k.door(0, 0.35, { frame: 'sandstone', w: 1.5, h: 1.7, arch: 0.75 }); windowsRow(k, [-7, -5.3, -3.6, 3.6, 5.3, 7], 1.2, 0, { glass: 'archwarm', w: 0.75, h: 1.4, frame: 'white' }); sign(k, 'Nhà Tắm Hơi', 0, 3.75, 0.45, 3.8, 1.1); }); });
  // hồ nước nóng trước nhà, hàng cột bao quanh
  for (const s of [-1, 1]) k.at(s * 5.3, 0, 2.9, 0, () => { k.box('white', 0, 0, 0, 5.4, 0.42, 4.2); k.box('blueblock', 0, 0.02, 0, 4.7, 0.42, 3.5, { t: [0.7, 1.5, 1.8] }); k.box('nước:#4fb0b8', 0, 0.4, 0, 4.5, 0.05, 3.3); for (const x of [-2.5, 2.5]) for (const z of [-1.9, 1.9]) { k.rod('white', x, 0.42, z, 0.17, 2.3, { top: 0.14, n: 10 }); k.box('white', x, 2.72, z, 0.45, 0.2, 0.45); } for (const z of [-1.9, 1.9]) k.box('white', 0, 2.9, z, 5.6, 0.22, 0.4); for (const x of [-2.5, 2.5]) k.box('white', x, 2.9, 0, 0.4, 0.22, 4.2); for (let i = 0; i < 6; i++) k.box('beam', -2.2 + i * 0.88, 3.1, 0, 0.1, 0.12, 4.4); k.card('ivy', -2.5, 1, 2.12, 0.8, 2.2); });
}
function guildhall(k) {
  const w = 13, d = 7.4, f = d / 2;
  k.box('stone', 0, 0, 0, w, 3.2, d); k.box('wash', 0, 3.2, 0.2, w + 0.3, 2.7, d + 0.4); k.box('rock', 0, 0, 0, w + 0.2, 0.4, d + 0.2);
  for (const x of span(5, w)) if (Math.abs(x) > 0.1) windowsRow(k, [x], 0.9, f, { frame: 'rock', glass: 'archwarm', w: 1.3, h: 1.6 });
  k.door(0, f, { mat: 'gateleaf', frame: 'rock', w: 1.8, h: 1.8, arch: 0.7 });
  for (let i = 0; i <= 12; i++) k.box('beam', -w / 2 + (i * w) / 12, 3.2, f + 0.42, 0.16, 2.7, 0.1, { grain: 1 }); for (const y of [3.1, 4, 5.75]) k.box('beam', 0, y, f + 0.42, w + 0.4, 0.18, 0.12, { grain: 1 });
  windowsRow(k, span(6, w), 4.3, f + 0.4, { frame: 'beam', glass: 'warm', w: 0.85, h: 1.15, box: true });
  k.gable('roof', 0, 5.95, 0.2, d + 0.4, w, 3.2, { over: 0.4, ends: 0.2, trim: 'beam' }); for (const s of [-1, 1]) k.at(s * (w / 2 + 0.05), 5.95, 0.2, HALF, () => k.slab('wash', [[-f - 0.2, 0], [f + 0.2, 0], [0, 3.1]], -0.06, 0.12)); for (const x of [-4.4, 4.4]) k.dormer(x, 6.5, f - 0.2, 'wash', 'roof', 1.2);
  // tháp đồng hồ
  k.at(0, 0, 1.1, 0, () => { k.box('stone', 0, 5.6, 0, 3.4, 6.6, 3.4); k.quoins('pale', 3.4, 3.4, 5.6, 12); k.cornice('pale', 12, 3.4, 3.4, 0.35, 0.3); for (const a of [0, HALF, PI, -HALF]) k.at(0, 0, 0, a, () => { k.box('rock', 0, 8.9, 1.72, 2.6, 2.6, 0.12); k.card('clock', 0, 9.05, 1.8, 2.3, 2.3); k.box('dark', 0, 12.6, 1.35, 1.3, 1.5, 0.04); }); for (const x of [-1.3, 1.3]) for (const z of [-1.3, 1.3]) k.box('pale', x, 12.3, z, 0.4, 2.1, 0.4); k.lump(GOLD, 0, 13.4, 0, 0.55, 0.6, 0.55); k.box('pale', 0, 14.3, 0, 3.5, 0.25, 3.5); spire(k, 0, 14.5, 0, 2.3, 5, 'copper', 4); });
  sign(k, 'Thương Hội Aethelport', 0, 2.92, f + 0.5, 4.6, 1.05);
}
/** Đại Thánh Đường Bình Minh: hai tháp chuông, cửa hoa hồng, trụ chống bay. */
function cathedral(k) {
  const w = 9, d = 20, f = d / 2, H = 9;
  k.box('ashlar', 0, 0, 0, w, H, d); k.box('rock', 0, 0, 0, w + 6.4, 0.5, d + 0.5, { t: 0.95 }); k.at(0, H, 0, HALF, () => k.gable('slates', 0, 0, 0, w, d, 4.6, { over: 0.4, ends: 0.1, trim: 'pale' })); k.slab('ashlar', [[-w / 2, H], [w / 2, H], [0, H + 4.5]], f - 0.2, 0.25);
  for (const s of [-1, 1]) { k.box('ashlar', s * (w / 2 + 1.5), 0, -1, 3, 4.6, d - 5); k.box('slates', s * (w / 2 + 1.55), 4.95, -1, 3.6, 0.14, d - 4.8, { rz: -s * 0.32 }); for (let i = 0; i < 5; i++) { const z = -8 + i * 3.4; k.at(s * (w / 2 + 3.02), 0, z + 1.7, s * HALF, () => k.card('lancet', 0, 1.2, 0, 1, 2.6)); k.at(s * (w / 2 + 0.02), 0, z + 1.7, s * HALF, () => k.card('lancet', 0, 5.7, 0, 1.1, 2.7)); k.box('pale', s * (w / 2 + 3.2), 0, z, 0.7, 6.2, 0.6); spire(k, s * (w / 2 + 3.2), 6.2, z, 0.42, 1.5, 'pale', 4); k.bar('pale', [s * (w / 2 + 3.1), 5.7, z], [s * (w / 2), 7.9, z], 0.2, { n: 5 }); } }
  // mặt tiền
  for (const s of [-1, 1]) k.at(s * (w / 2 + 0.3), 0, f - 1.2, 0, () => { k.box('ashlar', 0, 0, 0, 3.6, 14, 3.6); for (const y of [4.6, 9.2, 13.8]) k.cornice('pale', y, 3.6, 3.6, 0.25, 0.2); k.quoins('pale', 3.6, 3.6, 0.5, 13.6); k.card('lancet', 0, 5.4, 1.83, 1.3, 3.2); k.card('lancet', 0, 1.1, 1.83, 1.2, 2.6); for (const a of [0, HALF, -HALF]) k.at(0, 0, 0, a, () => { k.box('dark', 0, 10.2, 1.81, 1.4, 2.7, 0.04); k.lump(GOLD, 0, 11.4, 1.7, 0.42, 0.5, 0.2); }); for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) spire(k, x, 14.1, z, 0.35, 1.8, 'pale', 4); spire(k, 0, 14.1, 0, 2, 7.5, 'slates', 8); });
  k.box('pale', 0, 4.5, f + 0.1, w - 2.6, 0.3, 0.5); k.card('rose', 0, 5.1, f + 0.12, 4, 4); k.card('sunwave', 0, 9.7, f + 0.1, 1.5, 2);
  for (const [r, q] of [[1.75, 0], [1.45, 0.2]]) for (let i = 0; i < 13; i++) { const a = ((i + 0.5) / 13) * PI; k.box('pale', Math.cos(a) * r, 2.3 + Math.sin(a) * r - 0.2, f + 0.45 - q, 0.44, 0.44, 0.5, { rz: a }); } k.box('pale', -1.75, 0, f + 0.4, 0.5, 2.3, 0.6); k.box('pale', 1.75, 0, f + 0.4, 0.5, 2.3, 0.6); k.door(0, f + 0.06, { mat: 'gateleaf', frame: 'pale', w: 2.3, h: 2, arch: 1.1 }); steps(k, 6, f + 0.5, 4);
}
function academy(k) {
  const w = 16, d = 8, f = d / 2;
  k.box('sandstone', 0, 0, 0, w, 6, d); k.box('rock', 0, 0, 0, w + 0.3, 0.6, d + 0.3); k.cornice('white', 3, w, d, 0.22, 0.16); k.cornice('white', 5.85, w, d, 0.32, 0.3); hip(k, 'slates', 0, 6.1, 0, w + 0.8, d + 0.8, 2.4, 1.6);
  windowsRow(k, [-6.8, -5, -3.2, 3.2, 5, 6.8], 1.1, f, { glass: 'arched', w: 0.95, h: 1.5, frame: 'white' }); windowsRow(k, [-6.8, -5, -3.2, 3.2, 5, 6.8], 3.65, f, { glass: 'archwarm', w: 0.95, h: 1.55, frame: 'white' });
  k.box('sandstone', 0, 0, f + 0.3, 4.4, 7, 1.4); pediment(k, 4.4, 7, f + 0.3, 1.4, 1.5, 'white', 'clock'); k.door(0, f + 1, { mat: 'doorwood', frame: 'white', w: 1.6, h: 1.85, arch: 0.75 }); k.card('archwarm', 0, 4.4, f + 1.03, 1.8, 2.3); sign(k, 'Học Viện|& Thư Viện', 0, 3.05, f + 1.1, 3.6, 1.15); for (const s of [-1, 1]) { colonnade(k, s * 1.95, s * 1.96, f + 1.15, 0, 6.9, 2, 0.26); }
  // tháp thiên văn
  k.at(-5.8, 0, -1.2, 0, () => { k.lathe('sandstone', 0, 5.6, 0, [[2.1, 0], [2, 4], [2.3, 4.3], [2.3, 4.6]], { n: 16 }); dome(k, 'copper', 0, 10.2, 0, 2.2, 2); k.bar('gilt', [0, 11.2, 0.8], [0.6, 12.8, 2.9], 0.24, { top: 0.32, n: 10 }); for (const a of [-0.8, 0, 0.8]) k.at(0, 0, 0, a, () => k.window(0, 7.6, 2.02, { glass: 'archwarm', w: 0.6, h: 1.2, frame: 'white' })); });
}
function theatre(k) {
  const w = 13, d = 9, f = d / 2;
  k.box('wash', 0, 0, 0, w, 6.2, d, { t: '#d8a890' }); k.box('rock', 0, 0, 0, w + 0.3, 0.6, d + 0.3); k.cornice('white', 6, w, d, 0.4, 0.35); hip(k, 'roof', 0, 6.4, 0, w + 0.8, d + 0.8, 2.8, 1.4);
  for (const x of [-5.2, -2.6, 0, 2.6, 5.2]) { const s = new THREE.Shape(); s.moveTo(-0.95, 0); s.lineTo(0.95, 0); s.lineTo(0.95, 1.9); s.absellipse(0, 1.9, 0.95, 0.9, 0, PI, false); s.lineTo(-0.95, 0); k.slab('white', s, f, 0.18, { x }); if (Math.abs(x) < 3) k.door(x, f + 0.18, { mat: 'doorwood', frame: 'sandstone', w: 1.05, h: 1.45, arch: 0.45 }); else k.window(x, 0.9, f + 0.18, { glass: 'archwarm', w: 0.9, h: 1.14, frame: 'sandstone' }); k.window(x, 3.9, f, { glass: 'redpane', w: 0.95, h: 1.5, ped: true, frame: 'white' }); k.card('swag', x, 5.35, f + 0.22, 1.7, 0.5); }
  k.box('white', 0, 3.1, f + 0.5, w + 0.2, 0.22, 1.1); for (let i = 0; i <= 22; i++) k.rod('white', -6.4 + i * 0.58, 3.32, f + 0.95, 0.07, 0.5, { n: 6 }); k.box('white', 0, 3.82, f + 0.95, w + 0.2, 0.12, 0.24);
  pediment(k, 6, 6.3, f + 0.3, 1.6, 0.8, 'white', null); for (const s of [-1, 1]) k.lump('gilt', s * 0.55, 7.15, f + 0.78, 0.42, 0.5, 0.16); sign(k, 'Nhà Hát Sóng Bạc', 0, 2.55, f + 1.12, 4.4, 1.1); for (const s of [-1, 1]) k.card('banner', s * 6.2, 2.9, f + 0.4, 0.75, 2.9);
}
function royalSmith(k) {
  house(k, { w: 6.4, d: 5.2, floors: [3.1], ground: 'stone', upper: 'wash', ridge: 'z', pitch: 3, frame: 'beam', roof: 'slates', door: -0.75, seed: 51, chim: 1 });
  k.at(4.9, 0, 0.2, 0, () => { for (const x of [-1.6, 1.6]) k.box('beam', x, 0, 2.1, 0.22, 2.6, 0.22, { grain: 1 }); k.box('stone', 0, 0, -1.6, 3.4, 2.8, 0.4); k.box('slates', 0, 3, 0.3, 4, 0.14, 4.7, { rx: 0.22 }); k.box('rock', -0.2, 0, -0.9, 1.8, 1.1, 1.1); k.box('dark', -0.2, 0.5, -0.34, 1, 0.5, 0.04); k.fire(-0.2, 1.05, -0.8, 1.2, 6); k.at(0.9, 0, 0.9, 0.3, () => propFn('đe rèn')(k)); k.chimney(-0.2, 2.6, -1.2, 2.2); }); sign(k, 'Tiệm Rèn|Hoàng Gia', 0.9, 2.45, 2.75, 2.8, 1.05); k.box('plank', 1.2, 0.95, 2.66, 2.1, 1.2, 0.08, { t: 0.7 }); for (let i = 0; i < 4; i++) k.sword(0.55 + i * 0.44, 1.1, 2.74, i);
}
const innOf = (text, seed) => (k) => { house(k, { w: 9, d: 5.4, floors: [3, 2.5, 2.4], ground: 'ashlar', timber: true, pitch: 2.4, frame: 'beam', roof: 'slates', dorm: 3, jet: 0.35, boxes: 2, seed, door: 0, glass: 'warm', chim: 2, shut: '#5a3c28' }); sign(k, text, 0, 2.62, 3.24, 3.8, 1.2); k.box('plank', 2.4, 0.42, 3.4, 1.7, 0.08, 0.4, { grain: 1 }); for (const s of [-0.7, 0.7]) k.box('beam', 2.4 + s, 0, 3.4, 0.1, 0.42, 0.34); for (const x of [-1.1, 1.1]) k.at(x * 1.15, 0, 3.15, 0, () => { k.lathe('tile', 0, 0, 0, [[0.2, 0], [0.32, 0.4], [0.26, 0.4]], { n: 9 }); k.lump('greens', 0, 0.62, 0, 0.36, 0.34, 0.36); k.card('flowers', 0, 0.5, 0.3, 0.7, 0.4); }); };

// ------------------------------------------------------------------ vòng trong
/** Hoàng cung: khối giữa có vòm vàng, hai cánh, bốn tháp mái xanh, thềm lớn. */
function palace(k) {
  const W = 40, d = 11, f = d / 2, H = 8.6;
  k.box('white', 0, 0, 0, W, H, d); k.box('ashlar', 0, 0, 0, W + 0.5, 0.9, d + 0.5); for (const y of [4.2, H - 0.2]) k.cornice('sandstone', y, W, d, 0.35, y > 5 ? 0.45 : 0.22);
  hip(k, 'slates', 0, H + 0.2, 0, W + 1.2, d + 1.2, 3.4, 1.8); k.box('gilt', 0, H + 3.62, 0, W - 8, 0.2, 0.2);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s * (6.6 + i * 2.1); k.window(x, 1.5, f, { glass: 'archwarm', w: 0.95, h: 2, ped: true, frame: 'sandstone' }); k.window(x, 5, f, { glass: i % 2 ? 'arched' : 'archwarm', w: 0.95, h: 1.9, frame: 'sandstone', box: true }); if (i % 2) k.dormer(x, H + 0.8, f - 0.2, 'white', 'slates', 1.3); k.box('sandstone', x + s * 1.05, 0.9, f + 0.08, 0.36, H - 1.1, 0.2); if (i % 3 === 1) k.card('crownflag', x + s * 1.05, 4.9, f + 0.24, 1.2, 3.1); }
  // sảnh giữa: hàng cột cao, trán vàng, vòm lớn
  k.box('white', 0, 0, 1.4, 11, 10.4, d + 1); k.cornice('sandstone', 10.2, 11, d + 1, 0.4, 0.3); const F = f + 1.9;
  for (let i = 0; i < 6; i++) k.box('white', 0, 0, F + 1.2, 12 + i * 0.8, 1 - i * 0.165, 2.6 + i * 0.8, { t: 1 }); colonnade(k, -4.6, 4.6, F + 1.7, 1, 7.4, 6, 0.42); k.box('white', 0, 8.4, F + 0.9, 11.2, 0.3, 2.4); pediment(k, 11, 8.6, F + 0.9, 2.6, 2.4, 'white', 'crest'); k.box('gilt', 0, 8.72, F + 2.24, 10.4, 0.34, 0.06);
  k.at(0, 0.95, 0, 0, () => k.door(0, F, { mat: 'gateleaf', frame: 'gilt', w: 2.4, h: 2.6, arch: 1.1 })); for (const x of [-3.6, 3.6]) { k.window(x, 2.6, F, { glass: 'archwarm', w: 1.2, h: 2.4, frame: 'sandstone' }); } for (const x of [-3.6, 0, 3.6]) k.window(x, 6, F, { glass: 'archwarm', w: 1.1, h: 1.6, frame: 'sandstone' });
  k.lathe('white', 0, 10.6, 1, [[4.4, 0], [4.2, 2.2], [4.6, 2.5], [4.6, 2.8]], { n: 24 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; k.at(0, 10.9, 1, a, () => { k.card('archwarm', 0, 0, 4.36, 0.85, 1.6); }); k.rod('sandstone', Math.sin(a + 0.26) * 4.4, 10.6, 1 + Math.cos(a + 0.26) * 4.4, 0.16, 2.2, { n: 7 }); } dome(k, 'gilt', 0, 13.3, 1, 4.3, 4.2, { n: 24 });
  for (const [x, z, h, r] of [[-W / 2, f - 0.6, 12.5, 2.3], [W / 2, f - 0.6, 12.5, 2.3], [-W / 2, -f + 0.6, 14.5, 2.3], [W / 2, -f + 0.6, 14.5, 2.3], [-7.4, 1.4, 15.5, 1.7], [7.4, 1.4, 15.5, 1.7]]) k.at(x, 0, z, 0, () => { k.lathe('white', 0, 0, 0, [[r + 0.35, 0], [r + 0.3, 0.9], [r, 1], [r - 0.05, h - 1], [r + 0.4, h - 0.4], [r + 0.4, h], [0, h]], { n: 16 }); k.lathe('gilt', 0, h - 0.5, 0, [[r + 0.42, 0], [r + 0.46, 0.2], [r + 0.42, 0.36]], { n: 16 }); k.lathe('slates', 0, h, 0, [[r + 0.6, 0], [r * 0.62, 2.6], [0.08, 6.6], [0, 6.6]], { n: 16, t: [0.55, 0.75, 1.1] }); k.rod(GOLD, 0, h + 6.4, 0, 0.07, 1.4); k.slab('cloth', [[0, 0], [0, 0.8], [1.7, 0.4]], 0, 0.03, { x: 0.05, y: h + 6.9, t: '#8a2c4c' }); for (let y = 2.2; y < h - 2; y += 3.1) for (const a of [-0.5, 0.5]) k.at(0, y, 0, a, () => k.window(0, 0, r, { glass: 'archwarm', w: 0.5, h: 1.2, frame: 'sandstone' })); });
}
/** Tượng vua cưỡi ngựa trên bệ cao. */
function kingStatue(k) {
  k.lathe('white', 0, 0, 0, [[3.2, 0], [3.2, 0.3], [2.7, 0.3], [2.7, 0.6], [2.2, 0.6]], { n: 8 }); k.box('white', 0, 0.6, 0, 1.7, 2, 3); k.box('sandstone', 0, 2.6, 0, 2, 0.24, 3.3); k.box('gilt', 0, 1.2, 1.52, 1.2, 0.8, 0.05);
  const t = 'copper'; k.at(0, 2.84, 0, 0, () => { k.lump(t, 0, 1.55, 0, 0.5, 0.55, 1.05); k.bar(t, [0, 1.8, 0.75], [0, 2.6, 1.35], 0.3, { top: 0.2 }); k.lump(t, 0, 2.7, 1.6, 0.2, 0.22, 0.45); for (const [x, z, a] of [[-0.28, -0.7, 0], [0.28, -0.7, 0], [-0.28, 0.75, 0], [0.28, 0.75, 1]]) { k.bar(t, [x, 1.3, z], a ? [x, 1.1, z + 0.6] : [x, 0.05, z], 0.13, { top: 0.09 }); if (a) k.bar(t, [x, 1.1, z + 0.6], [x, 0.6, z + 0.5], 0.09); } k.bar(t, [0, 1.8, -0.95], [0, 0.8, -1.35], 0.13, { top: 0.05 }); k.lathe(t, 0, 2, 0, [[0.34, 0], [0.3, 0.5], [0.38, 0.9], [0.12, 1.05]], { n: 9 }); k.lump(t, 0, 3.25, 0, 0.2, 0.25, 0.2); k.lathe('gilt', 0, 3.4, 0, [[0.2, 0], [0.24, 0.2], [0.2, 0.2]], { n: 8 }); k.bar(t, [0.35, 2.85, 0.05], [0.75, 3.4, 0.5], 0.1); k.bar('gilt', [0.75, 3.2, 0.45], [0.95, 5, 0.75], 0.045, { top: 0.02 }); });
}

// ------------------------------------------------------------------ tàu lớn
/** Thuyền buồm ba cột của hải quân và thương đoàn. furled: buồm cuộn khi đậu bến. */
const galleon = (furled, trim) => (k) => {
  const L = 21, W = 6, H = 3.6, wood = { t: 0.78 };
  const sec = k.hull('plank', L, W, H, 1, { ...wood, rim: 0.16 });
  k.deck(sec, 1.6, 0);
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) for (const [j, c, r] of [[3, trim, 0.13], [2, '#2b2c31', 0.07]]) { const a = sec(i)[j], b = sec(i + 1)[j]; k.bar(j === 3 ? 'cloth' : c, [a[0], a[1] - (j === 3 ? 0.28 : 0), a[2] * s * 1.01], [b[0], b[1] - (j === 3 ? 0.28 : 0), b[2] * s * 1.01], r, j === 3 ? { t: c } : {}); }
  // lầu đuôi hai tầng, dãy cửa sổ kính, đèn đuôi
  k.box('plank', -7.7, 1.8, 0, 5, 2, 5, { grain: 1, t: 0.95 }); k.box('cloth', -7.7, 3.7, 0, 5.3, 0.22, 5.3, { t: trim }); k.box('plank', -8.7, 3.9, 0, 3, 1.8, 4.4, { grain: 1, t: 1.02 }); k.box('cloth', -8.7, 5.65, 0, 3.3, 0.2, 4.7, { t: trim });
  k.at(-10.28, 0, 0, -HALF, () => { for (const y of [2.2, 4.25]) for (const x of [-1.5, -0.5, 0.5, 1.5]) k.window(x, y, 0, { glass: 'warm', frame: 'beam', w: 0.62, h: 0.85 }); k.box('gilt', 0, 3.5, 0.08, 4.6, 0.12, 0.12); k.card('crest', 0, 1.1, 0.15, 0.9, 1); });
  for (const s of [-1, 1]) { k.at(-7.7, 0, s * 2.52, s > 0 ? 0 : PI, () => { for (const x of [-1.6, -0.5, 0.6, 1.7]) k.window(x, 2.45, 0, { glass: 'warm', frame: 'beam', w: 0.5, h: 0.7 }); }); for (let i = 0; i < 5; i++) { k.box('dark', -3.6 + i * 1.75, 0.75, s * (W / 2 - 0.02 - (i > 3 ? 0.25 : 0)), 0.55, 0.5, 0.22); k.box('cloth', -3.6 + i * 1.75, 1.25, s * (W / 2 + 0.12 - (i > 3 ? 0.25 : 0)), 0.62, 0.08, 0.4, { t: trim, rx: s * -0.5 }); } for (const [y, x0, x1, z] of [[5.85, -10.2, -7.2, 2.15], [3.92, -7.2, -5.2, 2.4]]) { k.bar('beam', [x0, y + 0.55, s * z], [x1, y + 0.55, s * z], 0.06); for (let x = x0; x <= x1; x += 0.42) k.rod('beam', x, y, s * z, 0.04, 0.55, { n: 5 }); } }
  k.at(-10.1, 6, 0, 0, () => k.lantern(0, 0.35, -0.24)); k.at(-5.18, 1.7, 0, HALF, () => { k.card('doorwood', 0, 0, 0.03, 0.8, 1.5); });
  // ba cột, mỗi cột hai buồm vuông
  k.furled = furled; const sail = propFn('__buồm');
  for (const [x, h, w, mark] of [[-6, 11, 4.4, 0], [-0.8, 14.5, 6.4, 1], [4.6, 12.5, 5.4, 0]]) { const y0 = x < -5 ? 5.6 : 1.6; k.rod('log', x, y0, 0, 0.26, h - y0 + 1, { top: 0.12 }); k.lathe('beam', x, h * 0.66, 0, [[0.5, 0], [0.62, 0.35], [0.56, 0.35]], { n: 10 }); for (const [a, b, q] of [[y0 + 1.6, h * 0.62, 1], [h * 0.68, h * 0.94, 0.74]]) { if (b - a < 1) continue; const z = (w / 2) * q; sail(k, mark && q === 1 ? 'sailmark' : 'sail', [[x + 0.3, a, z], [x + 0.3, a, -z], [x + 0.28, b, -z * 0.94], [x + 0.28, b, z * 0.94]], [0.95, 0, 0], { yard: [[x + 0.22, b, -z - 0.3], [x + 0.22, b, z + 0.3], 0.1], roll: 0.24 }); } for (const s of [-1, 1]) for (const e of [-0.8, 0, 0.8]) k.bar('#5d4c33', [x, h * 0.64, 0], [x + e, 2.9, s * 2.75], 0.024, { n: 4 }); k.slab('cloth', [[0, 0], [0, 0.6], [-1.8, 0.3]], 0, 0.03, { x, y: h + 0.4, t: trim }); }
  k.bar('log', [9.2, 3.6, 0], [14, 6, 0], 0.17, { top: 0.08 }); sail(k, 'sail', [[13.6, 5.9, 0], [5.4, 4.2, 0.2], [4.8, 11, 0], [4.85, 11.1, 0]], [0, 0, 0.8], { roll: 0.2 }); k.lump('gilt', 10.4, 3.4, 0, 0.6, 0.4, 0.3);
  for (const [x, z] of [[1.8, 1.4], [2.5, 0.9], [2, -1.5]]) k.crate(x, 1.66, z, 0.75, x); k.at(-3, 1.66, 1.6, 0, () => k.barrel(0, 0, 1)); k.at(-3.6, 1.66, 1.8, 0, () => k.barrel(0, 0, 1));
};

// ------------------------------------------------------------------ đồ đường phố
function lampPost(k) { k.lathe(IRON, 0, 0, 0, [[0.24, 0], [0.22, 0.22], [0.12, 0.34], [0.07, 0.6]], { n: 8 }); k.rod(IRON, 0, 0.5, 0, 0.06, 2.5, { top: 0.045 }); k.lathe(IRON, 0, 2.05, 0, [[0.05, 0], [0.11, 0.07], [0.05, 0.14]], { n: 8 }); k.bar(IRON, [-0.3, 2.75, 0], [0.3, 2.75, 0], 0.025); k.box(IRON, 0, 3, 0, 0.3, 0.05, 0.3); k.box('lamp', 0, 3.05, 0, 0.22, 0.4, 0.22); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(IRON, a * 0.12, 3.04, b * 0.12, 0.035, 0.44, 0.035); k.rod(IRON, 0, 3.47, 0, 0.24, 0.2, { top: 0.04, n: 4 }); k.lump(IRON, 0, 3.72, 0, 0.05); }
function brazier(k) { for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; k.bar('beam', [Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4], [Math.sin(a) * -0.1, 1.05, Math.cos(a) * -0.1], 0.045); } k.lathe(IRON, 0, 0.95, 0, [[0.12, 0], [0.34, 0.26], [0.3, 0.26]], { n: 9 }); for (const a of [0, HALF]) k.at(0, 1.1, 0, a + 0.4, () => k.card('fire', 0, 0, 0, 0.55, 0.75)); }
function bench(k) { k.box('plank', 0, 0.42, 0.05, 1.7, 0.07, 0.42, { grain: 1 }); k.box('plank', 0, 0.62, -0.18, 1.7, 0.4, 0.06, { grain: 1, rx: -0.12 }); for (const s of [-0.72, 0.72]) { k.box(IRON, s, 0, 0.18, 0.06, 0.44, 0.06); k.box(IRON, s, 0, -0.16, 0.06, 1, 0.06); k.box(IRON, s, 0.4, 0, 0.06, 0.05, 0.4); } }
function noticeBoard(k) { for (const s of [-0.95, 0.95]) k.box('beam', s, 0, 0, 0.14, 2, 0.14, { grain: 1 }); k.box('beam', 0, 0.75, 0, 1.9, 1.12, 0.1, { grain: 1 }); k.card('notice', 0, 0.8, 0.06, 1.75, 1.02); k.at(0, 1.95, 0, 0, () => k.gable('roof', 0, 0, 0, 0.5, 2, 0.3, { over: 0.14, ends: 0.1 })); }
const buntings = (len) => (k) => { for (const s of [-1, 1]) { k.rod('beam', s * len / 2, 0, 0, 0.09, 4.6, { top: 0.07 }); k.lump(GOLD, s * len / 2, 4.65, 0, 0.11); k.box('rock', s * len / 2, 0, 0, 0.42, 0.35, 0.42); } k.card('bunting', 0, 3.5, 0, len, len / 6.4, { rep: 1 }); };
function laundryLine(k) { for (const s of [-1, 1]) k.rod('log', s * 1.9, 0, 0, 0.06, 2.3); k.bar('#6d5a3c', [-1.9, 2.15, 0], [1.9, 2.15, 0], 0.015, { n: 4 }); k.card('laundry', 0, 1.1, 0, 3.4, 1.05); }
function rubbish(k) { for (let i = 0; i < 7; i++) k.lump(['driftwood', 'patch', 'mudwall', 'rock'][i % 4], (rnd(i) - 0.5) * 1.3, 0.12, (rnd(i + 5) - 0.5) * 0.7, 0.28, 0.18, 0.24, { rough: 0.6, seed: i }); k.box('driftwood', 0.2, 0.1, 0.1, 1.3, 0.08, 0.2, { ry: 0.5, rz: 0.3 }); k.box('greyplank', -0.4, 0.05, 0.3, 0.5, 0.45, 0.45, { ry: 0.4, rz: 0.2 }); }
function hedge(k) { k.box('lawnedge', 0, 0, 0, 3, 0.85, 0.62, { t: 0.95 }); k.box('lawnedge', 0, 0.8, 0, 3.05, 0.14, 0.7, { t: 1.2 }); }
function topiary(k) { k.box('white', 0, 0, 0, 0.85, 0.55, 0.85); k.rod('bark', 0, 0.5, 0, 0.08, 0.5); k.lump('lawnedge', 0, 1.35, 0, 0.62, 0.62, 0.62); k.lump('lawnedge', 0, 2.2, 0, 0.42, 0.42, 0.42, { t: 1.1 }); }
function ironFence(k) { k.box('ashlar', 0, 0, 0, 4, 0.3, 0.3); k.card('irons', 0, 0.3, 0, 4, 1.15, { rep: 4 }); k.box('ashlar', -2, 0, 0, 0.4, 1.6, 0.4); k.box('pale', -2, 1.6, 0, 0.5, 0.12, 0.5); }
function woodFence(k) { for (let i = 0; i < 9; i++) k.box('greyplank', -1.6 + i * 0.4, 0, 0, 0.3, 1.05 + rnd(i) * 0.3, 0.06, { grain: 1, t: 0.85 + rnd(i + 2) * 0.3 }); for (const y of [0.3, 0.85]) k.box('driftwood', 0, y, -0.06, 3.6, 0.1, 0.07, { grain: 1 }); }
function bollard(k) { k.lathe(IRON, 0, 0, 0, [[0.26, 0], [0.18, 0.14], [0.16, 0.5], [0.26, 0.62], [0.22, 0.74], [0, 0.76]], { n: 10 }); k.card('ropecoil', 0.55, 0.03, 0, 0.7, 0.7, { rx: -HALF }); }
const tree = (img, w, h, foot = 0) => (k) => { k.face = true; k.card('ảnh:' + img, 0, -foot, 0, w, h); };
const boatRack = (k) => { k.at(0, 0.55, 0, 0, () => propFn('thuyền chèo')(k)); k.float = false; for (const x of [-0.9, 0.9]) { k.box('beam', x, 0, 0, 0.14, 0.3, 1.4); } };
function cargoStack(k) { for (const [x, y, z, s, r] of [[-0.9, 0, 0, 0.95, 0.05], [0.12, 0, 0.05, 0.9, -0.08], [-0.45, 0.95, 0, 0.85, 0.2], [1.1, 0, 0.1, 0.7, 0.3]]) k.crate(x, y, z, s, r); k.sack(0.4, 0.9, 0); k.sack(-1.7, 0, 0.35); k.sack(-1.5, 0, 0.75, 0.9); k.barrel(1.75, 0.2); }
function planterBox(k) { propFn('bồn hoa')(k); }
/** Bờ hào: tường đá dựng xuống nước, mặt +z quay ra nước. */
const moatBank = (k) => { k.box('bigblock', 0, -4, -0.4, 8.1, 3.95, 0.8); k.box('ashlar', 0, -0.08, -0.4, 8.1, 0.26, 1.1); };
/** Thân bến xây vòm cuốn: cứ 4 m một nhịp, nước luồn suốt qua gầm; mặt vòm viền đá xếp hình quạt, chân trụ có mũi rẽ nước. */
function vaults(k, len, W) {
  const R = 1.55, foot = -1.3, rise = 0.9, s = new THREE.Shape();
  s.moveTo(-len / 2, -0.14); s.lineTo(-len / 2, -4);
  for (let x = -len / 2 + 2; x < len / 2; x += 4) { s.lineTo(x - R, -4); s.lineTo(x - R, foot); s.absellipse(x, foot, R, rise, Math.PI, 0, true); s.lineTo(x + R, -4); }
  s.lineTo(len / 2, -4); s.lineTo(len / 2, -0.14);
  k.slab('bigblock', s, -W / 2, W, { t: 0.9 });
  for (const e of [-1, 1]) for (let x = -len / 2 + 2; x < len / 2; x += 4) {
    const n = 11;
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI, c = Math.cos(a), q = Math.sin(a), key = i === (n - 1) / 2; k.box('pale', x + c * (R + 0.13), foot + q * (rise + 0.13) - 0.22, e * (W / 2 + (key ? 0.07 : 0.03)), 0.27, 0.44, 0.2, { rz: Math.atan2(q / rise, c / R), t: key ? 1.05 : 0.8 + (i % 2) * 0.12 }); }
    k.rod('bigblock', x + 2, -4, e * (W / 2), 0.4, 3.1, { n: 8 }); k.lathe('ashlar', x + 2, -0.9, e * (W / 2), [[0.46, 0], [0.46, 0.1], [0, 0.42]], { n: 8 });
  }
}
/** Bến đá nhô ra biển: mặt lát đá, mép gờ, thang, cọc buộc. len dọc theo x. */
const pier = (len, W = 6) => (k) => { vaults(k, len, W); k.box('ashlar', 0, -0.16, 0, len + 0.1, 0.18, W + 0.3); for (const s of [-1, 1]) { k.box('rock', 0, 0, s * (W / 2), len, 0.16, 0.34, { t: 0.95 }); for (let x = -len / 2 + 2; x < len / 2; x += 4) { k.lathe(IRON, x, 0.1, s * (W / 2 - 0.55), [[0.22, 0], [0.15, 0.12], [0.14, 0.42], [0.22, 0.52], [0, 0.62]], { n: 8 }); k.rod('log', x + 2, -3, s * (W / 2 + 0.2), 0.16, 3.5); } } };
const quay = (k) => { k.box('bigblock', 0, -4, 0, 1.2, 3.9, 8); k.box('ashlar', 0.1, -0.1, 0, 1.5, 0.22, 8); for (const z of [-2, 2]) k.rod('log', -0.72, -3, z, 0.17, 3.5); };
const bridgeStone = (k) => { const L = 14, W = 7.4; k.box('bigblock', 0, -0.9, 0, W, 0.86, L); for (const s of [-1, 1]) { k.box('ashlar', s * (W / 2 - 0.25), -0.1, 0, 0.5, 1, L); k.box('pale', s * (W / 2 - 0.25), 0.9, 0, 0.66, 0.16, L + 0.1); for (const z of [-L / 2, 0, L / 2]) { k.box('ashlar', s * (W / 2 - 0.25), 0, z, 0.8, 1.5, 0.8); k.box('pale', s * (W / 2 - 0.25), 1.5, z, 0.95, 0.14, 0.95); } } for (const z of [-2.2, 2.2]) k.box('bigblock', 0, -4, z, W, 3.2, 1.3); };
/** Tường chắn hai bên dốc lên cổng trong. h: độ chênh, len: dài. */
const rampSide = (h, len) => (k) => { const s = [[0, -0.6], [len, -0.6], [len, h + 0.75], [0, 0.75]]; k.slab('ashlar', s, -0.47, 0.94); k.box('pale', len / 2, h / 2 + 0.72, 0, Math.hypot(len, h), 0.16, 1.1, { rz: Math.atan2(h, len) }); };

/** Công trình đứng riêng: [rộng, sâu, hàm dựng]. */
export const LANDMARKS = {
  'lầu đèn đỏ': [11.4, 6.2, redHouse], 'rượu mỏ neo': [8.6, 5.6, tavernOf('Quán Rượu|Mỏ Neo', 31)], 'rượu cá voi': [8.6, 5.6, tavernOf('Quán Rượu|Cá Voi Say', 32, { ground: 'brick' })], 'rượu gãy chèo': [8.6, 5.6, tavernOf('Quán|Gãy Chèo', 33, { ground: 'mudwall' })],
  'hầm rượu': [15.4, 5.4, brewery], 'kho 1': [11.4, 8.2, warehouseOf('Kho Hàng 1')], 'kho 2': [11.4, 8.2, warehouseOf('Kho Hàng 2')], 'kho 3': [11.4, 8.2, warehouseOf('Kho Hàng 3')],
  'chợ cá': [15.6, 8.4, fishHall, 'mở'], 'xưởng tàu': [28, 9, shipyard], 'thuế quan': [11.4, 7, fort('Sở Thuế Quan', 'anchorflag')], 'vệ binh': [11.4, 7, fort('Sở Chỉ Huy|Vệ Binh', 'anchorflag')], 'cấm vệ': [11.4, 7, fort('Cấm Vệ|Hoàng Gia', 'crownflag', 11, 'white')],
  'tế bần': [6.6, 8.2, almshouse], 'chuồng ngựa': [10.4, 5, stable],
  'ngân hàng': [14.4, 9, bank], 'tắm hơi': [17.4, 11, bathhouse], 'thương hội': [13.4, 7.6, guildhall], 'thánh đường': [15.8, 20, cathedral], 'học viện': [16.6, 8.2, academy], 'nhà hát': [13.4, 9.2, theatre], 'rèn hoàng gia': [11, 5.4, royalSmith],
  'trọ cảng': [9.4, 5.6, innOf('Nhà Trọ|Cảng Biển', 61)], 'trọ lữ khách': [9.4, 5.6, innOf('Quán Trọ|Lữ Khách', 62)],
  'hoàng cung': [45, 12, palace],
};
const old = (name) => (k) => propFn(name)(k);
export const PROPS = {
  'tượng vua': kingStatue, 'đèn đường': lampPost, 'chậu lửa': brazier, 'ghế': bench, 'bảng tin': noticeBoard, 'dây cờ': buntings(9.4), 'dây phơi': laundryLine, 'rác': rubbish, ...SLUM_BITS, 'giậu': hedge, 'cây cảnh': topiary, 'rào sắt': ironFence, 'rào ván': woodFence, 'cọc tàu': bollard, 'thuyền úp': boatRack, 'đống hàng': cargoStack, 'bồn hoa': planterBox,
  'cây sồi': tree('env/tree_oak.png', 4.6, 5.3, 0.1), 'cây dương': tree('env/tree_birch.png', 2.9, 4.8, 0.1), 'cây quả': tree('env/tree_fruit.png', 3.6, 4.3, 0.1), 'cây thông': tree('hd2d/octo/pine_0.png', 3.4, 7.8, 0.1), 'cây thông to': tree('hd2d/octo/pine_2.png', 4, 9.3, 0.1), 'anh đào': tree('hd2d/octo/dawn_cherry.png', 5.6, 5.6, 0.35), 'bụi': tree('env/bush.png', 1.4, 1.2, 0.05), 'khóm cỏ': tree('hd2d/octo/grass_clump.png', 1.2, 0.8, 0.08), 'liễu tím': tree('env/tree_willow.png', 3.6, 4.2, 0.1),
  'bến đá': pier(16), 'mép cảng': quay, 'cầu hào': bridgeStone, 'bờ hào': moatBank, 'dốc giữa': rampSide(2.4, 12), 'dốc trong': rampSide(2.8, 12),
  'tàu chiến': galleon(true, '#24508a'), 'tàu buôn': galleon(true, '#8f3a30'), 'tàu ra khơi': galleon(false, '#24508a'),
};
for (const n of ['tàu lớn cuộn', 'tàu lớn', 'thuyền buồm cuộn', 'thuyền buồm', 'thuyền rồng cuộn', 'thuyền chèo', 'bè gỗ', 'hải đăng', 'cần cẩu', 'giá lưới', 'giá cá', 'mỏ neo', 'xe bò', 'cỏ khô', 'đống củi', 'sạp rau', 'sạp cá', 'sạp bánh', 'sạp vải', 'sạp vũ khí', 'lều bói', 'đài phun', 'tượng hiệp sĩ', 'chòi nghỉ', 'giếng mái', 'bàn ăn', 'chồng thùng', 'chồng hòm', 'biển gỗ', 'máng nước', 'cối xay gió', 'nhà kho', 'nhà tranh', 'ruộng lúa', 'ruộng rau', 'cầu cảng 8', 'mộ', 'hình nộm', 'bia tập', 'bù nhìn', 'giàn nho', 'chuồng gà', 'xích đu']) PROPS[n] = old(n);
