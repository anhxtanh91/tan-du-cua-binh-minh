// Nhà của người Elf: khoét trong thân cây còn sống, treo trên ngọn, nép giữa hai gốc, chui dưới rễ, hoặc tường kem mái lá mọc quanh cây.
// Mặt trước quay +z. Mỗi mẫu: [rộng, sâu, hàm dựng, loại]. Màu lá riêng từng cây là màu "roof" của vật.
import { rnd, sign } from '../city/homes.js';
import { GILT, GLOW, HALF, OLD, PI, SILVER, arch, bloom, bower, crown, deck, drop, leafCone, leafDoor, leafRoof, leafWin, limb, puff, root, roundWin, spiral, trunk, lid } from './wood.js';

const { sin, cos } = Math;
/** Hàng cành lớn xoè từ đỉnh thân. */
const boughs = (k, mat, x, y, z, r, R, n, seed, up = 1.7) => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + seed, c = cos(a), s = sin(a); limb(k, mat, [[x, y - 0.4, z, r], [x + c * R * 0.35, y + up * 0.45, z + s * R * 0.3, r * 0.62], [x + c * R * 0.7, y + up * 0.8, z + s * R * 0.6, r * 0.4], [x + c * R, y + up, z + s * R * 0.8, r * 0.14]], { n: 7, m: 3, seed: i + seed, damp: false }); } };
const vines = (k, x, y, z, w, h, mat = 'dây rủ', t = 1) => k.card(mat, x, y - h, z, w, h, { t });

/** Nhà khoét trong một thân cây lớn: cửa vòm lá, ban công lửng, tán lá che nóc. */
const hollow = (seed, o = {}) => (k) => {
  const s = seed % 2 ? 1 : -1, r = o.r ?? 2.15, mat = o.mat ?? OLD, f = r * 0.97;
  trunk(k, mat, 0, -0.3, r, 4.9, { top: r * 0.72, seed, cap: 0.3, n: 18, flare: 0.36, lobes: 6, rib: 0.09, bend: 0.12 });
  boughs(k, mat, 0, 4.7, -0.3, r * 0.5, 2.7, 5, seed * 1.3);
  leafDoor(k, -s * 0.35, f + 0.12, { mat, h: 2.05, lamp: 2 });
  for (const [a, q, t] of [[s * 0.72, 0.25, 1.75], [-s * 0.95, 0.2, 1.05]]) root(k, mat, sin(a) * (r - 0.3), cos(a) * (r - 0.3) - 0.3, HALF - a, t, 0.42, seed + a, { t: 0.95 + q * 0.2 });
  k.at(0, 0, -0.3, s * 0.62, () => leafWin(k, 0, 1.15, f, 0.55, 0.95, { mat })); roundWin(k, -s * 0.2, 3.5, r * 0.84 - 0.2, 0.78);
  // ban công lửng ôm nửa thân
  k.at(0, 0, -0.3, s * 0.78, () => { deck(k, 0, 2.75, r * 0.5, 1.75, { from: -1.35, to: 1.35, n: 9 }); for (const q of [-0.8, 0.8]) limb(k, mat, [[q, 1.5, r * 0.86, 0.14], [q * 1.1, 2.2, r * 1.15, 0.11], [q * 1.2, 2.62, r * 1.45, 0.09]], { n: 6, m: 2, damp: false }); leafWin(k, 0, 2.8, r * 0.85, 0.75, 1.35, { mat }); vines(k, 0.9, 2.65, r * 0.5 + 1.72, 1.2, 1.1); drop(k, -0.9, 2.62, r * 0.5 + 1.5, 0.3); });
  crown(k, 0, 6.3, -0.4, 3.3, 1.35, o.n ?? 17, seed, { mat: o.leaf });
  for (const [x, l] of [[-2.2, 1.7], [2.35, 1.3]]) vines(k, x, 5.7, 1.35, 1.5, l + 0.4, seed % 3 ? 'dây rủ' : 'dây hoa'); drop(k, s * 2, 5.4, 1.5, 0.7); drop(k, s * 1.3, 5.5, 1.75, 0.45);
  k.card('dương xỉ', -s * 2.1, -0.05, 1.7, 1.3, 0.95); k.card('hoa rừng', s * 2.3, -0.05, 1.9, 1.2, 0.6);
};
/** Nhà treo: chòi tròn trên sàn quanh thân cây, bậc xoắn từ gốc lên; dưới sàn để đồ. */
const aloft = (seed, o = {}) => (k) => {
  const s = seed % 2 ? 1 : -1, mat = o.mat ?? OLD, Y = 2.9, wall = seed % 3 ? [0.98, 0.94, 0.82] : [0.86, 0.94, 0.86];
  trunk(k, mat, 0, -0.4, 0.95, 7.4, { top: 0.5, seed, cap: 0.3, flare: 0.8, bend: 0.2 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.3; limb(k, mat, [[sin(a) * 0.7, 1.3, cos(a) * 0.7 - 0.4, 0.16], [sin(a) * 1.5, 2.1, cos(a) * 1.5 - 0.4, 0.13], [sin(a) * 2.2, Y - 0.25, cos(a) * 2.2 - 0.4, 0.1]], { n: 6, m: 2, damp: false }); }
  deck(k, 0, Y, -0.4, 2.65, { from: -2.4 + (s > 0 ? 0 : 0.75), to: 2.4 - (s > 0 ? 0.75 : 0), n: 15 });
  k.lathe('plaster', 0, Y, -0.55, [[1.62, 0], [1.72, 0.7], [1.62, 1.75], [1.5, 2]], { n: 16, t: wall }); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + 0.39, P = (y, q) => [sin(a) * q, Y + y, cos(a) * q - 0.55]; limb(k, mat, [[...P(0, 1.68), 0.1], [...P(1, 1.75), 0.08], [...P(2.05, 1.58), 0.09]], { n: 5, m: 2, damp: false }); }
  k.at(0, Y, -0.55, 0, () => { k.card('cửa lá', 0, 0.02, 1.78, 0.85, 1.65); bower(k, 0, 0, 1.8, 0.85, 1.65, 0.07, mat); }); for (const a of [-0.8, 0.8]) k.at(0, Y, -0.55, a, () => { k.card('kính tròn', 0, 0.7, 1.78, 0.62, 0.62); });
  leafCone(k, 'mái lá', 0, Y + 1.95, -0.55, 2.25, 1.9);
  spiral(k, 0, -0.4, 1, Y, s > 0 ? PI * 0.62 : -PI * 0.62 - PI * 1.5, 0.75, 1.15);
  crown(k, 0, 7.5, -1.1, 2.7, 1, 11, seed, { mat: o.leaf, D: 1.2 }); boughs(k, mat, 0, 6.9, -0.6, 0.3, 2, 4, seed, 0.8);
  for (const [a, l, w] of [[-1.1, 0.8, 0], [1.15, 0.55, 1], [0.2, 0.4, 0]]) drop(k, sin(a) * 2.55, Y - 0.2, cos(a) * 2.55 - 0.4, l, w); vines(k, -s * 1.7, Y - 0.05, 1.75, 1.5, 1.4, 'dây hoa'); vines(k, s * 0.9, Y - 0.05, 2.15, 1, 0.9);
  // dưới sàn: gùi, chum, võng
  k.barrel(-s * 1.7, 0.6, 0.85); k.sack(-s * 1.1, 0, 0.9, 0.9, '#a8b088'); k.lathe('soil', s * 1.75, 0, 1.2, [[0.18, 0], [0.32, 0.2], [0.26, 0.42], [0.18, 0.5]], { n: 9, t: [1.6, 1.3, 1] }); k.card('dương xỉ', s * 1.75, 0.42, 1.2, 0.9, 0.7); bloom(k, 0.95, 1.6, 0.55);
};
/** Nhà nép giữa hai thân cây, mái lá vắt từ gốc nọ sang gốc kia. */
const twin = (seed, o = {}) => (k) => {
  const s = seed % 2 ? 1 : -1, mat = o.mat ?? OLD, W = 4.5;
  k.box('sandstone', 0, 0, -0.2, W + 0.5, 0.45, 4, { t: [0.82, 0.92, 0.78] }); lid(k, 0, 0.29, -0.2, W + 0.2, 3.8); k.box('plaster', 0, 0.4, -0.2, W, 2.75, 3.7, { t: seed % 3 ? [1, 0.96, 0.84] : [0.9, 0.98, 0.9] });
  for (const x of [-1.5, 0, 1.5]) limb(k, mat, [[x, 0.4, 1.68, 0.09], [x + 0.08 * s, 1.7, 1.74, 0.07], [x - 0.12, 3.2, 1.7, 0.08]], { n: 5, m: 2, damp: false }); limb(k, mat, [[-2.3, 1.95, 1.7, 0.08], [0, 2.12, 1.76, 0.07], [2.3, 1.95, 1.7, 0.08]], { n: 5, damp: false });
  leafRoof(k, 'mái lá', 0, 3.05, -0.2, W + 2.1, 5.4, 1.75, { curl: 0.7 });
  for (const e of [-1, 1]) { trunk(k, mat, e * 3.05, -0.55, 1.02, 6.4, { top: 0.5, seed: seed + e, cap: 0.3, flare: 0.7, lean: e * 0.35 }); boughs(k, mat, e * 3.35, 6.1, -0.6, 0.32, 1.8, 4, seed + e, 0.9); crown(k, e * 3.1, 6.7, -0.7, 2.3, 1.1, 9, seed + e, { mat: o.leaf, D: 1.3 }); }
  leafDoor(k, s * 0.75, 1.72, { mat, h: 2, lamp: 0 }); leafWin(k, -s * 0.95, 1.1, 1.68, 0.85, 1.1, { box: 1, mat }); roundWin(k, -s * 0.05, 2.72, 1.68, 0.5);
  // mái chìa trước cửa trên hai cành chống
  leafRoof(k, 'mái lá', s * 0.75, 2.42, 1.95, 2, 1.5, 0.42, { curl: 0.25, t: 1.08 }); for (const e of [-0.8, 0.8]) limb(k, mat, [[s * 0.75 + e, 0, 2.5, 0.09], [s * 0.75 + e * 1.05, 1.3, 2.45, 0.07], [s * 0.75 + e * 0.9, 2.45, 2.4, 0.06]], { n: 6, m: 2 });
  for (const [x, l, w] of [[-2.2, 0.5, 1], [-1.2, 0.3, 0], [2.3, 0.6, 0]]) drop(k, x, 3, 2.35, l, w); vines(k, 2.9, 5.6, 0.75, 1.4, 2.1, 'dây hoa'); vines(k, -3, 5.4, 0.8, 1.4, 1.7);
  bloom(k, s * 1.75, 1.5, 2.45); k.card('hoa rừng', -s * 1.1, 0, 2.05, 2.2, 0.75); k.card('dương xỉ', -s * 2.6, 0, 1.4, 1.3, 0.9);
};
/** Nhà dưới gốc: gò đất phủ rêu, rễ cây cổ thụ ôm quanh cửa tròn. */
const burrow = (seed, o = {}) => (k) => {
  const s = seed % 2 ? 1 : -1, mat = o.mat ?? OLD;
  k.lathe('lawnedge', 0, -0.1, -0.2, [[2.95, 0], [2.9, 0.7], [2.6, 1.6], [1.9, 2.35], [0.9, 2.7], [0, 2.75]], { n: 18, flat: 1, t: [0.95, 1.05, 0.8] }); lid(k, 0, 0.29, -0.3, 3.8, 3.6);
  k.slab('ashlar', arch(2.7, 2.75), 1.7, 0.95, { t: [0.86, 0.94, 0.8] });
  k.doorAt = -s * 0.35 + k.M.elements[12]; k.at(-s * 0.35, 0, 0, 0, () => { k.rod('plank', 0, 0.52, 2.64, 0.74, 0.1, { rx: HALF, n: 18, t: [0.75, 1.05, 0.8] }); for (const q of [-0.4, 0, 0.4]) k.box('beam', q, 0.6, 2.71, 0.05, 1.1, 0.03, { t: 0.8 }); k.lump(GILT, 0.42, 1.15, 2.74, 0.06); limb(k, mat, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * PI * 1.62 - PI * 0.31; return [cos(a) * 0.86, 1.18 + sin(a) * 0.9, 2.7, 0.12]; }), { n: 6, m: 1, damp: false, t: 1.1 }); k.box('ashlar', 0, 0, 2.95, 1.7, 0.34, 0.5, { t: 0.85 }); k.box('ashlar', 0, 0, 3.2, 2, 0.17, 0.5, { t: 0.92 }); });
  roundWin(k, s * 0.92, 1.35, 2.62, 0.52);
  trunk(k, mat, s * 0.25, -0.7, 1.25, 6, { top: 0.62, seed, flare: 0.5, bend: 0.3 });
  // rễ từ thân đổ qua gò xuống đất
  for (const [a, R] of [[0.25, 3.1], [2.9, 3.1], [1.95, 3.3], [1.12, 3.3], [-0.6, 3], [3.8, 3]]) limb(k, mat, [[s * 0.25 + cos(a) * 0.7, 3.3, -0.7 + sin(a) * 0.7, 0.42], [cos(a) * 1.55, 2.75, sin(a) * 1.5 - 0.2, 0.34], [cos(a + 0.12) * 2.55, 1.6, sin(a + 0.12) * 2.4 - 0.1, 0.27], [cos(a + 0.05) * R, 0.35, sin(a + 0.05) * R - 0.3, 0.2], [cos(a) * (R + 0.4), -0.2, sin(a) * (R + 0.35) - 0.3, 0.12]], { n: 7, m: 3, seed: seed + a, damp: false, t: 1.04 });
  boughs(k, mat, s * 0.25, 5.7, -0.7, 0.42, 2.4, 5, seed, 1.1); crown(k, s * 0.2, 6.5, -0.8, 3, 1.15, 14, seed, { mat: o.leaf });
  for (const [x, l, w] of [[-1.9, 0.9, 0], [2, 0.7, 1]]) drop(k, x, 5.6, 0.9, l, w); vines(k, -2.4, 5.7, 0.8, 1.4, 1.9);
  k.card('nấm sáng', s * 2.35, 0, 2.2, 0.85, 0.85); k.card('hoa rừng', -s * 2.4, 0.5, 1.75, 1.2, 0.6); k.card('dương xỉ', s * 1.9, 1.35, 1.6, 1, 0.7); bloom(k, -s * 1.75, 1.35, 2.6);
};
/** Dãy hiên mái lá dài: nhà ở hoặc cửa hàng (sg: biển, goods: hàng bày). */
const hall = (seed, o = {}) => (k) => {
  const s = seed % 2 ? 1 : -1, mat = o.mat ?? OLD, w = 6.2, z = 1.75, y2 = o.low ? 0 : 1.9;
  k.box('sandstone', 0, 0, -0.3, w + 0.4, 0.42, 4.3, { t: [0.82, 0.92, 0.78] }); lid(k, 0, 0.29, -0.3, w, 4); k.box('plaster', 0, 0.35, -0.3, w, 2.6, 4, { t: o.wall ?? [1, 0.97, 0.86] });
  if (y2) { k.box('plaster', 0, 2.9, -0.5, w - 0.7, y2, 3.4, { t: o.wall ?? [0.96, 0.98, 0.88] }); leafRoof(k, 'mái lá', 0, 2.75, -0.3, w + 1.2, 5.5, 0.55, { curl: 0.3 }); for (const x of [-1.7, 0, 1.7]) (x ? leafWin : roundWin)(k, x, x ? 3.3 : 4, 1.2, x ? 0.62 : 0.72, 1.05, { mat }); }
  // hông nhà: sườn gỗ uốn, cửa sổ tròn, dây leo
  for (const e of [-1, 1]) k.at(e * w / 2, 0, -0.3, e * HALF, () => { for (const x of [-1.5, 0, 1.5]) limb(k, mat, [[x, 0.3, 0.03, 0.11], [x + 0.12, 1.6, 0.08, 0.08], [x - 0.05, 2.95, 0.03, 0.09]], { n: 6, m: 2, damp: false }); roundWin(k, 0.75, 1.7, 0, 0.6); k.card('ivy', -0.8, 0.2, 0.12, 1.3, 2.4); if (y2) { roundWin(k, 0, 3.95, -0.33, 0.6); for (const x of [-1.1, 1.1]) limb(k, mat, [[x, 3, -0.33, 0.09], [x * 0.94, 4.8, -0.31, 0.08]], { n: 5, m: 1, damp: false }); } });
  leafRoof(k, 'mái lá', 0, 2.85 + y2, -0.4, w + 1.5, 5.3, 1.9, { curl: 0.85 });
  for (const x of [-w / 2, -1.05 * s, w / 2]) limb(k, mat, [[x, 0, z + 0.05, 0.2], [x + 0.06, 1.5, z + 0.08, 0.13], [x - 0.05, 3, z + 0.05, 0.15]], { n: 7, m: 3, seed: x });
  leafDoor(k, -s * 2.05, z - 0.02, { mat, h: 2.05, lamp: 1 });
  if (o.goods) { k.card(o.goods, s * 1, 0.95, z + 0.02, 3.5, 1.35); limb(k, mat, [[s * 1 - 1.8, 2.35, z + 0.1, 0.08], [s * 1, 2.5, z + 0.12, 0.07], [s * 1 + 1.8, 2.35, z + 0.1, 0.08]], { n: 5, damp: false }); k.box('plank', s * 1, 0.35, z + 0.25, 3.7, 0.6, 0.5, { grain: 1, t: 1.05 }); k.box('beam', s * 1, 0.93, z + 0.3, 3.9, 0.08, 0.72, { grain: 1, t: 1.2 }); sign(k, o.sg, s * 1, 2.62, z + 0.72, 2.7, 0.88); leafRoof(k, 'mái lá', s * 1, 2.35, z + 0.4, 4.1, 1.5, 0.24, { curl: 0.12, t: 1.1 }); o.more?.(k, s); } else { for (const x of [0.2, 1.9]) leafWin(k, s * x, 1.05, z - 0.02, 0.8, 1.2, { box: 1, mat }); }
  // một cây mọc xuyên góc nhà
  trunk(k, mat, s * 2.75, -1.7, 0.62, 7.4, { top: 0.32, seed, bend: 0.3 }); crown(k, s * 2.5, 7.3, -1.7, 2.5, 1, 10, seed, { mat: o.leaf, D: 1.1 });
  k.at(0, 0, 0, 0, () => vines(k, -s * 2.9, 2.8 + y2, 2.05, 1.5, 2.4, seed % 3 ? 'dây hoa' : 'dây rủ')); for (const x of [-1, 0.4, 1.9]) drop(k, x * s, 2.8 + (y2 ? 0 : 0.1), 2.35, 0.3 + rnd(seed + x) * 0.3, x > 1);
  k.card('dương xỉ', -s * 3, 0, z + 0.35, 1.2, 0.85);
};
/** Nhà quý tộc: tháp trắng thuôn cong, mái chóp bạc, vòm mảnh, cây bạc đỡ hai bên. */
const spireHouse = (seed) => (k) => {
  const s = seed % 2 ? 1 : -1, mat = SILVER;
  k.box('white', 0, 0, -0.3, 6.6, 0.5, 4.8, { t: 0.92 }); lid(k, 0, 0.29, -0.3, 6.3, 4.5); k.box('white', -s * 0.9, 0.4, -0.4, 4.4, 3.1, 4, { t: 1.04 }); k.box('copper', -s * 0.9, 3.42, -0.4, 4.7, 0.16, 4.3);
  leafRoof(k, 'mái lá', -s * 0.9, 3.55, -0.4, 5.6, 5.2, 2, { curl: 0.8 });
  k.lathe('white', s * 1.95, 0.4, 0.05, [[1.62, 0], [1.5, 0.4], [1.42, 2.5], [1.36, 4.4], [1.62, 4.9], [1.62, 5.05]], { n: 18, t: 1.05 }); leafCone(k, 'mái lá', s * 1.95, 5.4, 0.05, 1.85, 2.7); for (const y of [2.55, 4.75]) k.lathe('copper', s * 1.95, y, 0.05, [[1.5, 0], [1.56, 0.06], [1.5, 0.14]], { n: 18 });
  for (const a of [-0.55, 0.55]) k.at(s * 1.95, 0, 0.05, a, () => { leafWin(k, 0, 0.95, 1.44, 0.6, 1.25, { mat, glass: 'kính trăng' }); leafWin(k, 0, 3.05, 1.38, 0.55, 1.3, { mat, glass: 'kính trăng' }); });
  leafDoor(k, -s * 0.95, 1.65, { mat, h: 2.2, w: 1.15, lamp: 2, y: 0.4 }); for (const x of [-2.55, 0.42]) leafWin(k, s * -1 * (x < 0 ? 2.55 : -0.42) , 1.1, 1.62, 0.6, 1.3, { mat, glass: 'kính trăng' });
  for (let i = 0; i < 3; i++) k.box('white', -s * 0.95, 0, 1.95 + i * 0.28, 2 + i * 0.3, 0.42 - i * 0.14, 0.4, { t: 0.95 });
  for (const [x, l] of [[-s * 3.35, 0.3]]) { trunk(k, mat, x, -0.4, 0.55, 6.6, { top: 0.28, seed, bend: 0.4, flare: 0.8 }); boughs(k, mat, x, 6.3, -0.4, 0.2, 1.8, 4, seed, 0.8); crown(k, x, 6.6, -0.6, 2.3, 1.05, 10, seed, { D: 1.2 }); vines(k, x + s * 0.8, 6, 0.7, 1.4, 2.2, 'dây hoa', [1.1, 1.1, 1.2]); }
  k.card('cờ lá', s * 1.95, 1.2 + 2.6 - 1.7, 1.72, 0.7, 1.5); drop(k, -s * 2.4, 3.4, 2.3, 0.4); drop(k, s * 0.2, 3.4, 2.3, 0.3); k.card('hoa rừng', -s * 2.6, 0.35, 2, 1.4, 0.6);
};

/** Hàng bày trước quầy của từng tiệm. */
const bolts = (k, s) => { for (const [i, m] of ['lụa trăng', 'lụa lục', 'lụa vàng'].entries()) k.card(m, s * (0.1 + i * 0.95), 1, 2.42, 0.85, 0.95); };
const bows = (k, s) => { for (let i = 0; i < 4; i++) k.at(s * (-0.2 + i * 0.8), 1, 2.35, 0, () => { limb(k, i % 2 ? SILVER : OLD, [[0, 0, 0, 0.02], [0.22, 0.3, 0, 0.035], [0.26, 0.62, 0, 0.04], [0.22, 0.94, 0, 0.035], [0, 1.24, 0, 0.02]], { n: 5, m: 2, damp: false, t: 1.3 }); k.bar('#e8e8d8', [0, 0, 0], [0, 1.24, 0], 0.008, { n: 3 }); }); };
const herbs = (k, s) => { for (let i = 0; i < 6; i++) { k.lathe('soil', s * (-0.55 + i * 0.62), 1, 2.1, [[0.1, 0], [0.17, 0.1], [0.14, 0.24]], { n: 8, t: [1.7, 1.35, 1.05] }); k.card(['dương xỉ', 'hoa rừng', 'nấm đỏ', 'hoa chuông', 'dương xỉ', 'nấm sáng'][i], s * (-0.55 + i * 0.62), 1.18, 2.1, 0.62, 0.45); } };
const gems = (k, s) => { for (let i = 0; i < 7; i++) k.lathe('crystal', s * (-0.6 + i * 0.52), 1, 2.1 + (i % 2) * 0.16, [[0.08, 0], [0.11, 0.12], [0, 0.34 + (i % 3) * 0.1]], { n: 5, t: [[0.7, 1.2, 1.5], [1.4, 0.9, 1.6], [0.8, 1.6, 1.1]][i % 3] }); };
const scrolls = (k, s) => { for (let i = 0; i < 9; i++) k.bar('paper', [s * (-0.6 + i * 0.4), 1.05 + (i % 2) * 0.1, 1.95], [s * (-0.5 + i * 0.4), 1.05 + (i % 2) * 0.1, 2.4], 0.05, { n: 7, t: [1.1, 1.05, 0.85] }); };
const tea = (k, s) => { for (let i = 0; i < 4; i++) { const x = s * (-0.4 + i * 0.85); k.lathe('copper', x, 1.02, 2.12, [[0.1, 0], [0.15, 0.08], [0.1, 0.2], [0.03, 0.24], [0, 0.28]], { n: 9 }); k.lathe('white', x + 0.26, 1.02, 2.3, [[0.04, 0], [0.07, 0.08]], { n: 8 }); } };

export const TOWN = {};
for (const i of [1, 2, 3]) Object.assign(TOWN, { [`thân cây ${i}`]: [6, 5.2, hollow(i)], [`nhà treo ${i}`]: [5.8, 5.6, aloft(i)], [`song thụ ${i}`]: [8.2, 5.2, twin(i)], [`nhà rễ ${i}`]: [6.4, 6.2, burrow(i)], [`nhà hiên ${i}`]: [7, 5, hall(i, { low: i === 2 })] });
for (const i of [1, 2]) Object.assign(TOWN, { [`tháp bạc ${i}`]: [7.6, 5.4, spireHouse(i)], [`thân bạc ${i}`]: [6, 5.2, hollow(i + 4, { mat: SILVER, leaf: 'cụm hoa' })], [`treo bạc ${i}`]: [5.8, 5.6, aloft(i + 4, { mat: SILVER, leaf: 'cụm hoa' })] });
for (const [i, [id, sg, goods, more]] of [['tiệm lụa', 'Lụa Trăng', 'wares', bolts], ['tiệm cung', 'Cung Tên|Gió Lặng', 'wares', bows], ['tiệm thảo dược', 'Thảo Dược|Sương Bạc', 'potions', herbs], ['tiệm ngọc', 'Ngọc Đêm', 'jewels', gems], ['tiệm thư quyển', 'Thư Quyển|Lá Khô', 'books', scrolls], ['quán trà', 'Trà Hoa Mộc', 'breadshelf', tea]].entries()) TOWN[id] = [7, 5, hall(i + 1, { sg, goods, more, low: i % 3 === 1 })];
export { boughs, vines };
