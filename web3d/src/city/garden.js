// Cây xanh, vườn tược và đồ đạc lấp các khoảng trống của thành phố. Chỗ nào còn trống thì xem trên lưới 0,5 m: lối đi, chân nhà,
// chỗ đứng của dân được giữ lại trước, phần còn lại trồng cây, xếp luống rau, đặt ghế... tuỳ khu.
import { propFn } from '../map/props.js';
import { goodsAt } from './port.js';
import { SHOPS } from './homes.js';

const HALF = Math.PI / 2, rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const flowers = (k, x, y, z, w, n, t = 1) => { for (let i = 0; i < n; i++) k.card('flowers', x + ((i + 0.5) / n - 0.5) * w, y, z + (i % 2) * 0.05, (w / n) * 1.25, 0.46, { t: t * (0.9 + (i % 3) * 0.1) }); };
const img = (k, name, x, y, z, w, h) => k.card('ảnh:' + name, x, y, z, w, h);

/** Cây trong bồn đá vuông, có hoa quanh gốc. */
const potTree = (name, w, h, foot) => (k) => {
  for (const s of [-1, 1]) { k.box('ashlar', 0, 0, s * 0.72, 1.7, 0.34, 0.26); k.box('ashlar', s * 0.72, 0, 0, 0.26, 0.34, 1.2); }
  k.box('soil', 0, 0, 0, 1.3, 0.24, 1.3);
  img(k, name, 0, 0.22 - foot, 0, w, h);
  flowers(k, 0, 0.2, 0.42, 1.1, 2);
};
/** Luống hoa viền cỏ xén. */
const bed = (w, d) => (k) => {
  k.box('soil', 0, 0, 0, w, 0.14, d);
  for (const s of [-1, 1]) { k.box('lawnedge', 0, 0, s * (d / 2), w + 0.24, 0.34, 0.24); k.box('lawnedge', s * (w / 2), 0, 0, 0.24, 0.34, d); }
  for (let j = 0; j < Math.round(d / 0.42); j++) flowers(k, 0, 0.12, -d / 2 + 0.3 + j * 0.42, w - 0.3, Math.round(w / 0.62), 0.9 + (j % 2) * 0.16);
};
/** Ô vườn hoàng gia: giậu xén thành hình thoi trong khung vuông, bốn góc trồng hoa, giữa là cây xén tròn. */
function knot(k) {
  const L = 4.6;
  k.box('soil', 0, 0, 0, L, 0.08, L);
  for (const s of [-1, 1]) { k.box('lawnedge', 0, 0, s * L / 2, L + 0.36, 0.52, 0.36); k.box('lawnedge', s * L / 2, 0, 0, 0.36, 0.52, L); }
  for (let i = 0; i < 4; i++) k.at(0, 0, 0, Math.PI / 4 + i * HALF, () => k.box('lawnedge', 0, 0, L * 0.35, L * 0.7, 0.42, 0.28, { t: 1.12 }));
  for (const x of [-1, 1]) for (const z of [-1, 1]) { flowers(k, x * 1.7, 0.06, z * 1.75, 0.95, 2); flowers(k, x * 1.35, 0.06, z * 1.95 - 0.25, 0.7, 1, 1.15); }
  for (const z of [-0.75, 0.75]) flowers(k, 0, 0.06, z, 1.5, 3, 1.1);
  k.lathe('marble', 0, 0, 0, [[0.42, 0], [0.34, 0.2], [0.44, 0.5], [0, 0.5]], { n: 10 });
  k.lump('lawnedge', 0, 0.95, 0, 0.55, 0.55, 0.55); k.lump('lawnedge', 0, 1.65, 0, 0.36, 0.36, 0.36, { t: 1.12 });
}
/** Giàn dây leo đi qua được. */
function pergola(k) {
  for (const x of [-1.6, 0, 1.6]) for (const z of [-0.9, 0.9]) { k.rod('pale', x, 0, z, 0.1, 2.5); k.box('ashlar', x, 0, z, 0.34, 0.24, 0.34); }
  for (const z of [-0.9, 0.9]) k.box('beam', 0, 2.5, z, 4, 0.12, 0.14, { grain: 1 });
  for (let i = 0; i < 9; i++) k.box('beam', -1.8 + i * 0.45, 2.62, 0, 0.1, 0.1, 2.4, { grain: 1 });
  for (let i = 0; i < 4; i++) { k.card('ivy', -1.5 + i, 1.7, 1, 1.15, 1.1, { t: 1.1 }); k.lump('lawnedge', -1.5 + i, 2.78, (i % 2 - 0.5) * 0.9, 0.62, 0.16, 0.6); flowers(k, -1.5 + i, 2.2, 1.04, 0.8, 1, 1.1); }
  k.box('plank', 0, 0.42, -0.5, 2.2, 0.07, 0.42, { grain: 1 }); for (const s of [-0.9, 0.9]) k.box('rock', s, 0, -0.5, 0.2, 0.42, 0.36);
}
/** Vòm hoa hồng. */
function roseArch(k) {
  for (const s of [-1, 1]) for (const z of [-0.25, 0.25]) k.rod('pale', s * 0.95, 0, z, 0.05, 2.1);
  for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI, x = -Math.cos(a) * 0.95, y = 2.05 + Math.sin(a) * 0.6; k.lump('lawnedge', x, y, 0, 0.3, 0.26, 0.4, { seed: i }); flowers(k, x, y - 0.22, 0.42, 0.42, 1, 1.1); }
  for (const s of [-1, 1]) { k.card('ivy', s * 0.95, 0, 0.3, 0.6, 2); flowers(k, s * 0.95, 0.7, 0.34, 0.45, 1); flowers(k, s * 0.95, 1.4, 0.34, 0.45, 1); }
}
/** Mảnh vườn nhà: rào thấp có cửa, luống rau, giàn đậu, hoa. */
function kitchen(k) {
  const W = 5.4, D = 3.6;
  const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.42), ry = Math.abs(x1 - x0) > 0.1 ? 0 : HALF; for (let i = 0; i <= n; i++) k.box('greyplank', x0 + ((x1 - x0) * i) / n, 0, z0 + ((z1 - z0) * i) / n, 0.16, 0.66 + rnd(i + x0) * 0.12, 0.05, { ry, grain: 1, t: 0.9 + rnd(i) * 0.25 }); for (const y of [0.2, 0.5]) k.box('driftwood', (x0 + x1) / 2, y, (z0 + z1) / 2, L, 0.07, 0.05, { ry, grain: 1 }); };
  fence(-W / 2, -D / 2, W / 2, -D / 2); fence(-W / 2, -D / 2, -W / 2, D / 2); fence(W / 2, -D / 2, W / 2, D / 2); fence(-W / 2, D / 2, 0.9, D / 2); fence(1.9, D / 2, W / 2, D / 2);
  for (const [x, z] of [[-1.55, -0.85], [-1.55, 0.7], [0.75, -0.85]]) { k.box('soil', x, 0, z, 1.9, 0.16, 1.1); for (const q of [-0.3, 0.05, 0.4]) k.card('greens', x, 0.14, z + q, 1.8, 0.36, { rep: 1.2, t: 0.95 + q * 0.4 }); }
  for (let i = 0; i < 3; i++) { k.bar('log', [1.9 + i * 0.3, 0, -1.3], [2.05 + i * 0.15, 1.6, -1.1], 0.025, { n: 4 }); } k.card('ivy', 2.1, 0.05, -1.05, 0.95, 1.5);
  flowers(k, -1, 0, D / 2 + 0.18, 3, 5); flowers(k, 0.7, 0, 0.7, 0.8, 1); k.barrel(2.25, 0.4, 0.85);
}
/** Chậu cây đất nung trước cửa. */
const pots = (seed) => (k) => { for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.42, s = 0.8 + rnd(seed + i) * 0.4; k.lathe('#a45a3a', x, 0, (i % 2) * 0.12, [[0.12 * s, 0], [0.19 * s, 0.26 * s], [0.21 * s, 0.3 * s], [0, 0.28 * s]], { n: 8, t: 1 }); if ((i + seed) % 3) flowers(k, x, 0.24 * s, (i % 2) * 0.12, 0.5, 1); else k.lump('lawnedge', x, 0.42 * s, (i % 2) * 0.12, 0.2, 0.26, 0.2); } };
/** Dây leo bám một góc mặt nhà. */
const creeper = (seed) => (k) => { k.card('ivy', 0, 0, 0, 0.95, 2.3); k.card('ivy', 0.28 * seed, 1.15, 0.02, 0.8, 1.5, { t: 1.15 }); if (seed > 0) for (let i = 0; i < 3; i++) flowers(k, (i % 2) * 0.3 - 0.1, 0.5 + i * 0.7, 0.05, 0.42, 1, 1.05); };
function shrubs(k) { img(k, 'env/bush.png', -0.55, -0.05, -0.15, 1.4, 1.2); img(k, 'env/bush.png', 0.6, -0.05, 0.05, 1.2, 1); flowers(k, 0, 0, 0.35, 1.5, 3); }
function terrace(k) { for (const x of [-1.1, 1.1]) { k.rod('plank', x, 0.66, 0, 0.46, 0.06, { n: 12 }); k.rod('beam', x, 0, 0, 0.07, 0.68); for (const s of [-1, 1]) { k.rod('plank', x + s * 0.68, 0.36, 0.05, 0.2, 0.05, { n: 9 }); k.rod('beam', x + s * 0.68, 0, 0.05, 0.05, 0.38); } k.lathe('#a45a3a', x - 0.12, 0.72, 0.05, [[0.05, 0], [0.09, 0.08], [0.05, 0.2], [0, 0.2]], { n: 7 }); k.rod('plank', x + 0.16, 0.72, 0.1, 0.06, 0.12, { n: 7 }); } }
/** Gờ đá vỉa hè: đoạn thẳng 2 m và góc bo tròn. */
const kerb = (k) => { k.box('ashlar', 0, -0.1, 0, 2, 0.2, 0.24, { t: 1.12 }); for (const x of [-1, 0]) k.box('rock', x + 0.01, -0.1, 0.005, 0.03, 0.205, 0.245, { t: 0.55 }); };
const kerbCorner = (k) => { for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * HALF; k.box('ashlar', -Math.sin(a) * 0.9, -0.1, Math.cos(a) * 0.9, 0.27, 0.2, 0.24, { ry: -a, t: 1.12 }); } k.box('ashlar', -0.9, -0.1, -0.5, 0.24, 0.2, 1, { t: 1.12 }); };
function grate(k) { k.box('#1a1b20', 0, -0.03, 0, 0.8, 0.045, 0.42); for (let i = 0; i < 6; i++) k.box('#5a5d66', -0.32 + i * 0.128, -0.02, 0, 0.05, 0.05, 0.42); for (const z of [-0.21, 0.21]) k.box('#5a5d66', 0, -0.02, z, 0.84, 0.05, 0.06); }
/** Nhà bắc qua hẻm: dưới là vòm đá cho người đi, trên là một tầng gỗ có mái. */
function archHouse(k) {
  const D = 3.4;
  for (const s of [-1, 1]) { k.box('ashlar', s * 1.84, 0, 0, 0.32, 2.7, D); for (const z of [-1, 1]) k.box('rock', s * 1.8, 0, z * (D / 2), 0.44, 0.5, 0.2); }
  const A = []; for (let i = 0; i <= 10; i++) { const a = Math.PI - (i / 10) * Math.PI; A.push([Math.cos(a) * 1.68, 1.75 + Math.sin(a) * 1.05]); }
  const face = [[-2, 3.05], [-2, 1.75], ...A, [2, 1.75], [2, 3.05]];
  for (const z of [-D / 2, D / 2 - 0.3]) k.slab('ashlar', face, z, 0.3);
  k.box('beam', 0, 2.95, 0, 4, 0.16, D + 0.2, { grain: 1 });
  k.box('wash', 0, 3.1, 0, 4, 2.1, D);
  for (const x of [-1.9, -0.65, 0.65, 1.9]) k.box('beam', x, 3.1, D / 2 + 0.02, 0.14, 2.1, 0.08, { grain: 1 });
  k.box('beam', 0, 5.1, D / 2 + 0.02, 4, 0.14, 0.1, { grain: 1 }); k.box('beam', 0, 3.95, D / 2 + 0.01, 4, 0.09, 0.06, { grain: 1 });
  for (const x of [-1.27, 0, 1.27]) k.window(x, 3.75, D / 2 + 0.03, { w: 0.62, h: 0.95 });
  k.gable('roof', 0, 5.2, 0, D, 4, 1.5, { over: 0.3 });
  k.card('ivy', -1.75, 0.4, D / 2 + 0.06, 0.8, 2.4);
}
const flagLine = (k) => { k.card('bunting', 0, 3.2, 0, 4.1, 0.75, { rep: 0.5 }); };
/** Xe chở hàng mui vải, có hoặc không có ngựa kéo. */
const wagon = (horse) => (k) => {
  const x = horse ? -1.3 : 0;
  k.at(x, 0, 0, 0, () => {
    k.box('plank', 0, 0.7, 0, 3, 0.1, 1.4, { grain: 1 }); for (const s of [-1, 1]) { k.box('plank', 0, 0.8, s * 0.7, 3, 0.5, 0.07, { grain: 1, t: 1.05 }); for (const q of [-1.4, -0.5, 0.5, 1.4]) k.box('beam', q, 0.66, s * 0.75, 0.1, 0.72, 0.07, { grain: 1 }); for (const q of [-0.95, 0.95]) k.wheel(q, 0.52, s * 0.86, 0.52); }
    const pts = [], hole = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; pts.push([Math.cos(a) * 0.82, 1.28 + Math.sin(a) * 1.15]); hole.push([Math.cos(a) * 0.68, 1.3 + Math.sin(a) * 0.98]); }
    k.at(0, 0, 0, HALF, () => { k.slab('cloth', pts, -1.45, 2.9, { t: '#e6dcc0' }); for (const z of [-1.47, 1.46]) k.slab('#2a2018', hole, z, 0.02); });
    for (const q of [-1.42, -0.5, 0.45, 1.4]) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI, b = ((i + 1) / 10) * Math.PI, R = 0.845; k.bar('cloth', [q, 1.28 + Math.sin(a) * 1.18, Math.cos(a) * R], [q, 1.28 + Math.sin(b) * 1.18, Math.cos(b) * R], 0.035, { n: 4, t: '#b9ab86' }); }
    k.box('plank', 1.62, 0.95, 0, 0.35, 0.07, 1.2, { grain: 1 });
    for (const s of [-1, 1]) k.bar('beam', [1.5, 0.75, s * 0.4], [horse ? 3.6 : 2.7, horse ? 0.95 : 0.12, s * 0.36], 0.045);
  });
  if (horse) { k.card('ngựa', 1.75, -0.04, 0.02, 2.5, 2.1); k.bar('#4a3424', [0.2, 1.35, 0.1], [2.3, 1.45, 0.1], 0.015, { n: 4 }); }
};
/** Bến đá nhỏ có cọc buộc và bậc xuống nước. */
function jetty(k) { k.box('bigblock', 0, -4, 0, 2.6, 3.86, 4.6); k.box('ashlar', 0, -0.16, 0, 2.8, 0.18, 4.8); for (const s of [-1, 1]) for (const z of [-0.4, 1.9]) k.rod('log', s * 1.1, 0, z, 0.13, 0.65); for (let i = 0; i < 4; i++) k.box('ashlar', 0, -0.4 - i * 0.26, 2.55 + i * 0.3, 2, 0.26, 0.32); }
const casks = (k) => { k.barrel(-0.18, 0, 0.95); k.barrel(0.42, 0.12, 0.8); };
const boxes = (k) => { k.crate(0, 0, 0, 0.62, 0.1); k.crate(0.05, 0.62, 0, 0.5, -0.2); k.sack(0.55, 0, 0.15, 0.9); };
const oldPlanter = (k) => propFn('bồn hoa')(k);

export const GARDEN = {
  'bồn cây sồi': potTree('env/tree_oak.png', 3.9, 4.5, 0.1), 'bồn cây dương': potTree('env/tree_birch.png', 2.7, 4.5, 0.1), 'bồn cây quả': potTree('env/tree_fruit.png', 3.2, 3.9, 0.1), 'bồn anh đào': potTree('hd2d/octo/dawn_cherry.png', 4.4, 4.4, 0.3),
  'luống hoa': bed(3, 1.3), 'luống hoa dài': bed(5.2, 1.3), 'ô vườn': knot, 'giàn leo': pergola, 'vòm hồng': roseArch, 'vườn nhà': kitchen,
  'chậu cây 0': pots(0), 'chậu cây 1': pots(1), 'chậu cây 2': pots(5), 'leo tường 0': creeper(-1), 'leo tường 1': creeper(1), 'khóm bụi': shrubs, 'bàn quán': terrace, 'bồn hoa đá': oldPlanter,
  'gờ hè': kerb, 'gờ góc': kerbCorner, 'nắp cống': grate, 'nhà vòm': archHouse, 'cờ ngang': flagLine, 'xe ngựa': wagon(true), 'xe mui': wagon(false), 'cầu nhỏ': jetty, 'thùng góc 0': casks, 'thùng góc 1': boxes,
};

/**
 * Lấp chỗ trống. P: mặt bằng đã có nhà, chợ, chỗ đứng; t: công cụ của makePlan.
 * Mỗi "cụm" có khung [rộng, sâu]; cụm to đặt trước, cụm nhỏ lấp khe sau.
 */
export function dress(P, t) {
  const { CX, WORLD, CELL, NX, NZ, G, ringDist, quarter, put, paint, disc, house, sizeOf, lanes, QUAY, PIERS, BASIN, TERRACES, MIX, WALLWASH, ROOFS, avenue, alley } = t;
  let s = 77;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, pick = (l) => l[Math.floor(r() * l.length)];
  const busy = new Uint8Array(NX * NZ), I = (x) => Math.floor((x - WORLD.x0) / CELL), J = (z) => Math.floor((z - WORLD.z0) / CELL);
  const mark = (x0, z0, x1, z1) => { for (let j = Math.max(0, J(z0)); j <= Math.min(NZ - 1, J(z1)); j++) for (let i = Math.max(0, I(x0)); i <= Math.min(NX - 1, I(x1)); i++) busy[j * NX + i] = 1; };
  const empty = (x, z, w, d) => { const i0 = I(x - w / 2), i1 = I(x + w / 2), j0 = J(z - d / 2), j1 = J(z + d / 2); if (i0 < 0 || j0 < 0 || i1 >= NX || j1 >= NZ || busy[j0 * NX + i0] || busy[j1 * NX + i1]) return false; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (busy[j * NX + i]) return false; return true; };

  // ---- những chỗ phải chừa: tường, lối tuần tra, đường, cầu, trước cửa nhà, chỗ dân đứng
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = WORLD.x0 + (i + 0.5) * CELL, z = WORLD.z0 + (j + 0.5) * CELL, d0 = ringDist(0, x, z), d1 = ringDist(1, x, z), d2 = ringDist(2, x, z), quay = x < -160 && d0 > 2.5 && Math.abs(z) < QUAY.z - 1 && x > QUAY.x + 2.5;
    let b = 0;
    if (!quay && d0 > -2.2) b = 1;
    else if (quay) b = (x > -206 && x < -202) || (x > -166.6 && x < -163.4) || Math.abs(z) < 5.5 || PIERS.some(([p]) => Math.abs(z - p) < 4 && x < -196) ? 1 : 0;
    else b = (d0 > -9.2 && d0 < -6.2) || Math.abs(d1) < 2 || Math.abs(d2) < 2 || (d1 > 4.2 && d1 < 7.2) || (d1 > -8.4 && d1 < -5.6) || (d2 > 3.8 && d2 < 6.6) || (d2 > -7.8 && d2 < -5.4) ? 1 : 0;
    const ax = Math.abs(x - CX) + 5 - avenue(z), az = Math.abs(z);
    if (!quay && (ax < 5.8 || az < 5.8)) b = 1;
    if (d0 < 0 && d1 > 0 && (quarter(x, z) === 'ổ' ? alley[j * NX + i] : lanes.some((l) => Math.abs(l - x) < 1.5))) b = 1;
    if (d1 < 0 && d2 > 0 && lanes.some((l) => Math.abs(l - x) < 1.5)) b = 1;
    if (b || (P.ground[j * NX + i] === G.nước && d0 < 0)) busy[j * NX + i] = 1;
  }
  mark((BASIN[0] + BASIN[2]) / 2 - 4, BASIN[1] - 3, (BASIN[0] + BASIN[2]) / 2 + 4, BASIN[3] + 3);
  for (const q of TERRACES) {
    mark(q.x0 - 0.8, q.z1 - 0.8, q.x1 + 0.8, q.z1 + 0.8); mark(q.x0 - 0.8, q.z0 - 2.6, q.x1 + 0.8, q.z0 + 0.8); mark(q.x0 - 0.8, q.z0, q.x0 + 0.8, q.z1); mark(q.x1 - 0.8, q.z0, q.x1 + 0.8, q.z1);
    for (const b of q.steps) mark(b.x0 - (b.dir === 'S' ? 0.6 : 3), b.z0 - (b.dir === 'S' ? 3 : 0.6), b.x1 + (b.dir === 'S' ? 0.6 : 3), b.z1 + (b.dir === 'S' ? 3 : 0.6));
  }
  for (const g of P.gates) { const [ux, uz] = [g.nx, g.nz], reach = g.r ? 19 : 9; mark(Math.min(g.x - ux * 9, g.x + ux * reach) - Math.abs(uz) * 7, Math.min(g.z - uz * 9, g.z + uz * reach) - Math.abs(ux) * 7, Math.max(g.x - ux * 9, g.x + ux * reach) + Math.abs(uz) * 7, Math.max(g.z - uz * 9, g.z + uz * reach) + Math.abs(ux) * 7); }
  for (const q of P.solids) { const w = q.r ?? Math.abs(q.hw * q.c) + Math.abs(q.hd * q.s), h = q.r ?? Math.abs(q.hw * q.s) + Math.abs(q.hd * q.c); if (!q.r && Math.abs(q.s * q.c) > 0.01) { if (q.hw < 5) for (let v = -q.hd; v <= q.hd; v += 0.4) for (let u = -q.hw; u <= q.hw; u += 0.4) { const x = q.x + u * q.c + v * q.s, z = q.z - u * q.s + v * q.c; mark(x - 0.2, z - 0.2, x + 0.2, z + 0.2); } continue; } mark(q.x - w - 0.3, q.z - h - 0.3, q.x + w + 0.3, q.z + h + 0.3); }
  for (const h of P.houses) if (h.zone !== 'ổ' || h.mark) mark(h.x - h.w / 2 - 0.6, h.front, h.x + h.w / 2 + 0.6, h.front + (h.mark ? 4.4 : h.zone === 'đông' ? 3 : 4));
  for (const q of P.clear) mark(...q);
  for (const k in P.spots) for (const q of P.spots[k]) mark(q.x - 0.9, q.z - 0.9, q.x + 0.9, q.z + 0.9);
  for (const it of P.items) if (it.id === 'dây phơi' || it.id === 'dây cờ') mark(it.x - 2.2, it.z - 0.6, it.x + 2.2, it.z + 0.6);

  const zoneAt = (x, z) => (ringDist(2, x, z) < 0 ? 'trong' : ringDist(1, x, z) < 0 ? 'giữa' : ringDist(0, x, z) < 0 ? quarter(x, z) : x < -160 && Math.abs(z) < QUAY.z ? 'bến' : '');
  /** Rải f ở các điểm trống theo thứ tự ngẫu nhiên. gap: khoảng hở quanh cụm; most: tối đa bao nhiêu; far: cách cụm cùng loại. */
  const cells = [];
  for (let z = -210; z < 211; z++) for (let x = -209; x < 205; x++) if (!busy[J(z) * NX + I(x)] && zoneAt(x, z)) cells.push([x, z, zoneAt(x, z)]);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const scatter = (zones, w, d, f, { gap = 0.6, far = 0, most = 1e9 } = {}) => {
    const done = [];
    for (const [x, z, k] of cells) {
      if (done.length >= most) break;
      if (!zones.includes(k) || busy[J(z) * NX + I(x)] || !empty(x, z, w + gap, d + gap) || (far && done.some((q) => Math.hypot(q[0] - x, q[1] - z) < far))) continue;
      if (f(x, z, k) === false) continue;
      mark(x - w / 2 - gap / 2, z - d / 2 - gap / 2, x + w / 2 + gap / 2, z + d / 2 + gap / 2); done.push([x, z]);
    }
    return done.length;
  };
  const lawn = (x, z, w, d) => paint(x - w / 2, z - d / 2, x + w / 2, z + d / 2, G.vườn, (a, b) => ((Math.abs(a - x) / (w / 2)) ** 4 + (Math.abs(b - z) / (d / 2)) ** 4) < 1.05);
  const tuft = (x, z, w, d, n) => { for (let i = 0; i < n; i++) put(pick(['khóm cỏ', 'khóm cỏ', 'bụi']), x + (r() - 0.5) * w, z + (r() - 0.5) * d, { s: 0.6 + r() * 0.4 }); };

  // ---- vườn thượng uyển đối xứng hai bên đường vào cung
  for (const e of [-1, 1]) {
    for (const x of [16.6, 23.4]) for (const z of [29.6, 48]) if (empty(CX + e * x, z, 4.6, 4.6)) { put('ô vườn', CX + e * x, z, {}, [2.45, 2.45]); mark(CX + e * x - 3, z - 3, CX + e * x + 3, z + 3); }
    const gx = CX + e * 20, gz = 38.8;
    paint(gx - 7.6, gz - 1.1, gx + 7.6, gz + 1.1, G.đáTrắng); disc(gx, gz, 3.6, G.đáTrắng); paint(gx - 0.9, 25, gx + 0.9, 53, G.đáTrắng);
    put('chòi nghỉ', gx, gz); mark(gx - 7.6, gz - 1.4, gx + 7.6, gz + 1.4); mark(gx - 3, gz - 3, gx + 3, gz + 3); mark(gx - 1, 25, gx + 1, 53);
    for (const z of [33.4, 44.2]) { put('vòm hồng', gx, z, { s: 1.1 }); for (const q of [-4.4, 4.4]) if (empty(gx + q, z, 5, 1)) { put('luống hoa dài', gx + q, z, { s: 0.95 }, [2.5, 0.65]); mark(gx + q - 3, z - 1, gx + q + 3, z + 1); } }
    // sân trước cung: bồn hoa và cây anh đào chạy dọc hai mép
    for (const z of [-20, -13, -6, 1]) { const x = CX + e * 18.4; if (empty(x, z, 1.6, 1.6)) { put('bồn anh đào', x, z, { s: 0.9 }, 0.8); mark(x - 1.2, z - 1.2, x + 1.2, z + 1.2); } }
    for (const z of [-19, -10, -1.5]) if (empty(CX + e * 9.6, z, 2, 0.8)) { put('bồn hoa đá', CX + e * 9.6, z, {}, [0.95, 0.35]); mark(CX + e * 9.6 - 1.4, z - 0.8, CX + e * 9.6 + 1.4, z + 0.8); }
  }

  // ---- hàng cây hai bên đại lộ, xen giữa các cột đèn
  for (let q = -189; q <= 189; q += 14) for (const e of [-1, 1]) for (const [x, z] of [[CX + e * avenue(q), q], [CX + q * 0.86, e * 5]]) {
    const d1 = ringDist(1, x, z), d2 = ringDist(2, x, z);
    if (ringDist(0, x, z) > -14 || (Math.abs(d1) < 24 && d1 > -10) || (Math.abs(d2) < 24 && d2 > -10) || (d2 < 0 && z < 24) || (d1 < 0 && z > 76 && z < 110 && x > CX - 24 && x < CX + 24) || Math.abs(x - CX) < 9 && Math.abs(z) < 9) continue;
    if (P.solids.some((o) => (o.r ? Math.hypot(o.x - x, o.z - z) < o.r + 1.1 : Math.abs(o.x - x) < o.hw + 1 && Math.abs(o.z - z) < o.hd + 1)) || Object.values(P.spots).some((l) => l.some((o) => Math.hypot(o.x - x, o.z - z) < 1.4))) continue;
    const poor = d1 > 0 && quarter(x, z) === 'ổ';
    put(d2 < 0 ? 'bồn anh đào' : d1 < 0 ? pick(['bồn cây dương', 'bồn cây quả']) : poor ? 'bồn cây dương' : pick(['bồn cây sồi', 'bồn cây quả']), x, z, { s: 0.88 }, 0.75); mark(x - 1.1, z - 1.1, x + 1.1, z + 1.1);
  }

  // ---- nhà xây chen vào các khoảng trống còn đủ rộng
  const more = (zones, mix, gap, most, wash, roofs, ground) => scatter(zones, 5.4, 8.4, (x, z, k) => {
    // dựng một căn rồi nối thêm căn liền vách sang phải cho tới khi hết chỗ
    const front = z + 1.6;
    let a = x - 2.7, n = 0, last = '';
    for (; n < 7; n++) {
      const from = Math.floor(r() * mix.length), id = mix.map((_, i) => mix[(from + i) % mix.length]).find((q) => { const [w, d] = sizeOf(q); return q !== last && zoneAt(a + w / 2, z) === k && empty(a + w / 2, front - d / 2 + 1.3, w - 0.1, d + 3); });
      if (!id) break;
      const [w, d] = sizeOf(id);
      house(id, a + w / 2, front, { zone: k === 'bến' ? 'cảng' : k, tint: pick(wash), roof: pick(roofs) }); last = id;
      paint(a - 0.2, front, a + w + 0.2, front + 2.6, ground); a += w - (k === 'giữa' ? 0 : 0.1);
    }
    if (!n) return false;
    mark(x - 3.2, front - 5.4, a + 0.5, front + 3);
  }, { gap, most });
  more(['giữa'], MIX.giữa, 0.2, 60, WALLWASH.giữa, ROOFS.giữa, G.cuội);
  for (const k of ['cảng', 'thợ', 'đông']) more([k], MIX[k].filter((id) => id !== 'nhà chồng 2'), 0.4, 45, WALLWASH[k], ROOFS[k], k === 'đông' ? G.đất : G.cuộiCũ);
  // dãy phố quay ra bến
  for (const z of [-138, -84, -36, 58, 101]) for (let x = -200; x < -168;) { const id = pick(['đồ biển', 'nhà thợ 2', 'nhà thợ 3', 'nhà thợ 5', 'phố 9', 'cầm đồ', 'nhà thợ 1']), [w, d] = sizeOf(id); if (x + w > -168 || !empty(x + w / 2, z - d / 2 + 0.6, w, d + 1.6)) { x += 0.5; continue; } house(id, x + w / 2, z, { zone: 'cảng', tint: pick(WALLWASH.cảng), roof: pick(ROOFS.cảng) }); mark(x + 0.4, z - d - 0.5, x + w - 0.6, z + 2.8); x += w - 0.1; }
  more(['bến'], ['đồ biển', 'nhà thợ 2', 'nhà thợ 5', 'nhà thợ 1'], 3, 16, WALLWASH.cảng, ROOFS.cảng, G.lát);

  // ---- xe hàng mui vải
  scatter(['bến', 'cảng', 'thợ', 'giữa', 'đông'], 6.2, 2, (x, z) => { put('xe ngựa', x, z, {}, [2.9, 0.75]); }, { gap: 0.8, far: 34, most: 22 });
  scatter(['bến', 'cảng', 'thợ', 'đông'], 3.8, 2, (x, z) => { put('xe mui', x, z, {}, [1.7, 0.8]); }, { gap: 0.8, far: 34, most: 14 });
  // ---- vườn hoa công cộng, vườn cây, vườn rau
  scatter(['giữa', 'thợ', 'cảng', 'đông'], 9, 6, (x, z) => {
    lawn(x, z, 9.6, 6.6); disc(x, z, 1.7, G.đáLát); paint(x - 0.8, z, x + 0.8, z + 3.3, G.đáLát);
    put(pick(['bồn cây sồi', 'bồn anh đào']), x, z - 0.4, { s: 1.05 }, 0.9);
    for (const e of [-1, 1]) { put('luống hoa', x + e * 2.9, z + 1.9, {}, [1.55, 0.7]); put('ghế', x + e * 2.4, z + 0.1, {}, [0.8, 0.3]); put('giậu', x + e * 2.9, z - 2.7, {}, [1.5, 0.3]); put(pick(['cây dương', 'cây quả']), x + e * 3.7, z - 1.6, {}, 0.3); put('khóm bụi', x + e * 3.9, z + 0.5, { s: 0.8 }); }
  }, { gap: 0.4, far: 26 });
  scatter(['đông', 'thợ', 'cảng'], 5.6, 4, (x, z) => { lawn(x, z, 6.4, 4.8); put('vườn nhà', x, z, {}, [2.75, 1.85]); if (r() < 0.6) put('bù nhìn', x + 0.9, z + 0.4, { s: 0.8 }); }, { gap: 0.4 });
  scatter(['ổ'], 5.6, 4, (x, z) => { paint(x - 2.9, z - 2, x + 2.9, z + 2, G.đất); put('vườn nhà', x, z, {}, [2.75, 1.85]); }, { gap: 0.2, far: 13 });
  scatter(['đông', 'thợ', 'cảng', 'giữa', 'trong'], 6.4, 5, (x, z, k) => {
    lawn(x, z, 7.4, 6); const kind = k === 'trong' ? ['anh đào', 'liễu tím'] : k === 'giữa' ? ['liễu tím', 'cây dương', 'cây quả'] : ['cây quả'];
    for (const [a, b] of [[-2, -1.4], [1.9, -1.6], [0, 0.4], [-2.2, 1.7], [2.2, 1.6]]) put(pick(kind), x + a + r() * 0.5, z + b, { s: 0.75 + r() * 0.2 }, 0.3);
    tuft(x, z, 6, 4.6, 5); put('khóm bụi', x + 0.4, z + 2.2, { s: 0.75 });
  }, { gap: 0.3, far: 11 });
  scatter(['giữa', 'trong'], 4.2, 2.4, (x, z) => { lawn(x, z, 5, 3.2); put('giàn leo', x, z); for (const e of [-1, 1]) for (const b of [-1, 1]) t.round(x + e * 1.6, z + b * 0.9, 0.12); }, { gap: 0.6, far: 22 });
  scatter(['trong'], 4.6, 4.6, (x, z) => { put('ô vườn', x, z, {}, [2.45, 2.45]); }, { gap: 1.6, far: 9 });
  scatter(['đông', 'thợ', 'giữa'], 3.2, 2.2, (x, z) => { lawn(x, z, 4, 3); for (const e of [-0.7, 0.7]) put('giàn nho', x, z + e, {}, [1.5, 0.15]); }, { gap: 0.6, far: 24 });

  // ---- bến cảng: cây bồn, bãi hàng, lưới, bàn quán
  // bãi hàng xếp theo hàng lối, người đi vòng quanh được
  scatter(['bến'], 6.6, 3.6, (x, z) => { for (let i = 0; i < 3; i++) for (const e of [-1, 1]) if (r() < 0.93) put(r() < 0.75 ? goodsAt(r()) : pick(['chồng thùng', 'chồng hòm']), x + (i - 1) * 2.2, z + e * 0.95, { ry: (r() - 0.5) * 0.16 }, 0.7); const y = z + 2.5; P.spots['bãi'] ??= []; P.spots['bãi'].push({ x: x + (r() - 0.5) * 4, z: y, dir: 4 }); }, { gap: 1.5, far: 7.8 });
  scatter(['bến'], 1.8, 1.8, (x, z) => { put(pick(['bồn cây sồi', 'bồn cây dương', 'bồn cây sồi']), x, z, {}, 0.8); }, { gap: 1, far: 7 });
  scatter(['bến', 'cảng', 'giữa'], 3.8, 1.4, (x, z) => { put('bàn quán', x, z, {}, [1.9, 0.4]); if (zoneAt(x, z) === 'bến') for (const e of [-1.1, 1.1]) (P.spots['quán'] ??= []).push({ x: x + e, z: z - 1.05, dir: 0 }); }, { gap: 1, far: 17 });

  scatter(['bến'], 1.5, 1.5, (x, z) => { put(goodsAt(r()), x, z, { ry: (r() - 0.5) * 0.3 }, 0.7); }, { gap: 0.9, far: 3.4 });

  // ---- lấp khe: cây đơn, luống hoa, đồ đạc nhỏ
  scatter(['giữa', 'trong'], 5.4, 1.5, (x, z) => { put('luống hoa dài', x, z, {}, [2.65, 0.7]); }, { gap: 0.7, far: 8 });
  scatter(['giữa', 'trong', 'thợ', 'cảng'], 3.2, 1.5, (x, z) => { put('luống hoa', x, z, {}, [1.55, 0.7]); }, { gap: 0.6, far: 8 });
  scatter(['thợ', 'cảng', 'đông'], 2.4, 2, (x, z) => { lawn(x, z, 3.6, 3); put(pick(['cây sồi', 'cây quả', 'cây dương', 'cây quả']), x, z, { s: 0.75 + r() * 0.25 }, 0.35); tuft(x, z + 0.4, 2.4, 1, 2); }, { gap: 0.4, far: 5 });
  scatter(['giữa'], 1.8, 1.8, (x, z) => { put(pick(['bồn cây dương', 'bồn cây quả', 'bồn anh đào']), x, z, { s: 0.95 }, 0.8); }, { gap: 0.6, far: 6 });
  scatter(['trong'], 2.4, 2, (x, z) => { put(pick(['anh đào', 'cây cảnh', 'liễu tím', 'tượng hiệp sĩ']), x, z, { s: 0.85 }, 0.5); }, { gap: 1, far: 6 });
  scatter(['ổ'], 2.2, 1.8, (x, z) => { const id = pick(['cây dương', 'chuồng gà', 'cây dương', 'đống củi', 'rác', 'máng nước', 'chồng thùng', 'cây sồi']); if (id.startsWith('cây')) lawn(x, z, 3.2, 2.6); put(id, x, z, { s: id.startsWith('cây') ? 0.75 : 1 }, id.startsWith('cây') ? 0.3 : [1, 0.6]); tuft(x, z, 2.4, 1.4, 2); }, { gap: 0.5, far: 5.5 });
  scatter(['thợ', 'cảng', 'đông'], 2.4, 1.4, (x, z) => { put(pick(['đống củi', 'xe bò', 'cỏ khô', 'chồng hòm', 'chồng thùng', 'xích đu', 'máng nước', 'ghế']), x, z, {}, [1.1, 0.55]); }, { gap: 0.5, far: 7 });
  scatter(['thợ', 'cảng', 'đông', 'giữa', 'trong'], 1.8, 0.9, (x, z) => { put('khóm bụi', x, z, { s: 0.85 }); }, { gap: 0.2, far: 4 });
  scatter(['ổ', 'đông'], 1, 0.8, (x, z) => { put('khóm cỏ', x, z, { s: 0.6 + r() * 0.5 }); }, { gap: 0, far: 3 });

  scatter(['ổ'], 1.7, 1.2, (x, z) => { put('đống đổ nát', x, z, { ry: r() * 6 }, 0.6); }, { gap: 0.1, far: 6 });
  scatter(['ổ'], 1.4, 1.1, (x, z) => { put(pick(['rác', 'rào gãy', 'chồng thùng', 'rác', 'đống củi', 'đồ dựa tường']), x, z, { ry: r() * 1.6 - 0.8, s: 0.8 }, 0.45); }, { gap: 0, far: 2.6 });

  // ---- mặt nhà: dây leo góc tường, chậu cây trước cửa
  for (const h of P.houses) {
    if (h.ry) continue;
    const poor = h.zone === 'ổ', big = h.mark || h.ring === 2, first = P.items.length;
    if (r() < (poor ? 0.12 : 0.45)) put(`leo tường ${r() < 0.5 ? 0 : 1}`, h.x + (r() < 0.5 ? -1 : 1) * (h.w / 2 - 0.55), h.front - (big ? -0.05 : 0.02), {});
    for (const e of [-1, 1]) if (r() < (poor ? 0.1 : 0.42)) put(`chậu cây ${Math.floor(r() * 3)}`, h.x + e * (h.w / 2 - 0.7), h.front + 0.35, {});
    if (!big && r() < 0.24) { const x = h.x + (r() < 0.5 ? -1 : 1) * (h.w / 2 - 0.4); put(`thùng góc ${r() < 0.5 ? 0 : 1}`, x, h.front + 0.4, {}); }
    // đồ gắn mặt nhà: biển treo, giá hàng, ống máng, chổi thang
    const shop = !!SHOPS[h.id], side = r() < 0.5 ? -1 : 1;
    if (!big && (shop || r() < 0.16) && h.zone !== 'ổ') put(`biển treo ${Math.floor(r() * 4)}`, h.x - side * (h.w / 2 - 0.3), h.front, { dy: 2.35 });
    if (shop && r() < 0.8) put('giá hàng', h.x + side * (h.w / 2 - 0.85), h.front + 0.5, {});
    else if (!big && r() < 0.22) put(r() < 0.6 ? 'ống máng' : 'đồ dựa tường', h.x + side * (h.w / 2 - (r() < 0.6 ? 0.3 : 0.6)), h.front + 0.02, {});
    if ((h.zone === 'giữa' || h.zone === 'cảng') && h.ring < 2 && r() < 0.16) put('cọc xích', h.x, h.front + 1.6, {});
    if (!poor && h.ring < 2) for (let i = 0; i < 2; i++) if (r() < 0.4) put('khóm cỏ', h.x + (r() - 0.5) * h.w, h.front + 0.12 + r() * 0.1, { s: 0.35 + r() * 0.2 });
    for (const it of P.items.slice(first)) if (/^(leo tường|biển treo|giá hàng|ống máng|đồ dựa)/.test(it.id)) it.on = h.it;      // đồ gắn trên nhà hạ cùng nhà
  }
  // ---- chân tường kè: cỏ, bụi, chậu hoa
  for (const q of TERRACES) for (let x = q.x0 + 1.5; x < q.x1 - 1; x += 1.6 + r() * 2.4) if (!q.steps.some((b) => b.dir === 'S' && x > b.x0 - 1.4 && x < b.x1 + 1.4)) put(pick(['khóm bụi', 'khóm cỏ', 'khóm bụi', 'bụi', 'chậu cây 1']), x, q.z1 + 0.55, { s: 0.6 + r() * 0.35 });
  // ---- chân tường thành phủ cỏ, bụi
  for (const [R, side, n] of [[0, -2.6, 260], [1, 2.4, 170], [1, -2.6, 150], [2, 2.4, 90], [2, -2.6, 90]]) for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, far = 300; let lo = 0, hi = far; for (let q = 0; q < 20; q++) { const m = (lo + hi) / 2; if (ringDist(R, CX + Math.cos(a) * m, Math.sin(a) * m) < side) lo = m; else hi = m; }
    const x = CX + Math.cos(a) * lo, z = Math.sin(a) * lo;
    if (Math.abs(x - CX) < 8 || Math.abs(z) < 8 || P.solids.some((o) => o.r > 1 && Math.hypot(o.x - x, o.z - z) < o.r + 0.4)) continue;
    disc(x, z, 1 + r() * 0.8, G.vườn); if (r() < 0.3 && Object.values(P.spots).every((l) => l.every((o) => Math.hypot(o.x - x, o.z - z) > 1.5))) put(pick(['cây dương', 'cây quả', 'cây dương', 'cây sồi']), x, z, { s: 0.7 + r() * 0.2 }, 0.3);
    put(pick(['khóm bụi', 'khóm cỏ', 'bụi', 'khóm cỏ']), x + 0.5, z + 0.3, { s: 0.7 + r() * 0.4 });
  }
}
