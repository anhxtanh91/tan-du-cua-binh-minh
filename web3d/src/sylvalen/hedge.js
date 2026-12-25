// Tường cây sống quanh Sylvalen: hàng cây cổ thụ đan rễ, bụi gai lấp kín kẽ, tán lá liền nhau; chòi canh trên cây và bốn cổng do hai cây lớn uốn vào nhau.
// Mặt +z của mỗi mẫu quay ra NGOÀI thành. Khi che Kael thì hạ cả khối, còn lại hàng gốc phủ rêu.
import { GILT, OLD, PI, SILVER, bloom, bower, crown, deck, drop, leafCone, limb, puff, trunk, lid } from './wood.js';
import { rnd } from '../city/homes.js';

export const SEG = 8, GATE = { half: 7.4, pass: 3 }, LOOKOUT = 4.5;
const { sin, cos } = Math;
const segment = (v) => (k) => {
  const X = [[-3, 1.05], [-0.2, 1.3], [2.6, 1.1]];
  k.box('lawnedge', 0, -0.2, 0, SEG + 0.3, 0.95, 2.6, { t: [0.7, 0.85, 0.6] }); lid(k, 0, 0.72, 0, SEG + 0.3, 2.6);
  X.forEach(([x, r], i) => { trunk(k, OLD, x, (i % 2 ? 0.25 : -0.2), r, 6.2 + rnd(i + v * 5), { top: r * 0.6, seed: v * 7 + i * 2.3, flare: 0.55, bend: 0.5, lobes: 4 + i, t: 0.88 + rnd(i + v) * 0.2 }); });
  // rễ và cành đan chéo khép kín khe
  for (const f of [1, -1]) for (let i = 0; i < 5; i++) { const x = -3.6 + i * 1.7, s = (i + v) % 2 ? 1 : -1; limb(k, OLD, [[x, -0.2, f * 1.25, 0.24], [x + s * 0.8, 1.3, f * 1.05, 0.2], [x + s * 1.7, 2.8, f * 0.95, 0.15], [x + s * 1.2, 4.4, f * 0.8, 0.1]], { n: 7, m: 3, seed: i + v, t: 1.05 }); }
  for (const f of [1, -1]) for (let i = 0; i < 7; i++) puff(k, -3.6 + i * 1.2, 0.95 + (i % 2) * 1.25 + rnd(i + v) * 0.5, f * (1.2 - (i % 2) * 0.25), 1.7 + rnd(i) * 0.5, 0.62 + rnd(i + v) * 0.16);
  for (let i = 0; i < 6; i++) puff(k, -3.4 + i * 1.35, 3.6 + (i % 3) * 0.6, 0.55, 2.2, 0.68);
  crown(k, 0, 6.2, 0, 4.4, 1.3, 15, v + 1, { D: 1.7, size: 1.15 });
  k.card(['dây rủ', 'dây hoa', 'dây sáng'][v], -1.4 + v, 2.4, 1.45, 2.2, 3.2); k.card(['dây hoa', 'dây rủ', 'dây rủ'][v], 1.9 - v, 2.2, -1.45, 2.2, 3.2);
};
/** Cây canh: sàn gác quanh thân, mái lá nhỏ. */
function lookout(k) {
  k.box('lawnedge', 0, -0.2, 0, 3.6, 0.95, 3.6, { t: [0.7, 0.85, 0.6] }); lid(k, 0, 0.72, 0, 3.4, 3.4); trunk(k, OLD, 0, 0, 1.35, 9, { top: 0.8, seed: 5, flare: 0.6, n: 16 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; limb(k, OLD, [[sin(a) * 1.1, 2.5, cos(a) * 1.1, 0.2], [sin(a) * 1.9, 3.5, cos(a) * 1.9, 0.15], [sin(a) * 2.6, LOOKOUT - 0.2, cos(a) * 2.6, 0.1]], { n: 6, m: 2, damp: false }); }
  deck(k, 0, LOOKOUT, 0, 2.9, { n: 20 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.5; k.bar('log', [sin(a) * 2.7, LOOKOUT, cos(a) * 2.7], [sin(a) * 2.6, 7, cos(a) * 2.6], 0.07); drop(k, sin(a) * 2.75, LOOKOUT - 0.2, cos(a) * 2.75, 0.5, i % 2); }
  leafCone(k, 'mái lá', 0, 6.9, 0, 2.9, 2.1); crown(k, 0, 9.2, -0.4, 3, 1.2, 14, 3); k.at(0, 0, 0, 0, () => k.card('cờ lá', 0, 2, 1.45, 1, 2)); k.at(0, 0, 0, PI, () => k.card('cờ lá', 0, 2, 1.45, 1, 2));
}
/** Cổng: hai cây khổng lồ uốn vào nhau thành vòm. shut: rễ đã khép kín lối. */
export const gate = (text, shut) => (k) => {
  const P = GATE.pass;
  for (const s of [-1, 1]) {
    k.box('lawnedge', s * (P + 2.2), -0.2, 0, 4.4, 0.95, 3.8, { t: [0.7, 0.85, 0.6] }); lid(k, s * (P + 2.2), 0.72, 0, 4.2, 3.6);
    limb(k, OLD, [[s * (P + 2), -0.4, 0, 1.9], [s * (P + 1.75), 2, 0, 1.55], [s * (P + 1.4), 4, 0, 1.25], [s * (P - 0.6), 6, 0, 0.95], [s * 0.4, 7.2, s * 0.35, 0.72], [-s * 2.4, 7.9, s * 0.5, 0.42], [-s * 4.4, 9, s * 0.4, 0.15]], { n: 16, m: 4, flare: 0.4, lobes: 6, seed: s + 3, t: 1.02, damp: true });
    for (const f of [1, -1]) { limb(k, SILVER, [[s * (P + 0.9), -0.2, f * 1.6, 0.28], [s * (P + 0.65), 2.2, f * 1.45, 0.2], [s * (P - 0.2), 4.4, f * 1.25, 0.15], [s * 0.7, 5.6, f * 1.15, 0.1], [-s * 0.9, 6, f * 1.1, 0.04]], { n: 7, m: 4, seed: s + f }); limb(k, OLD, [[s * (P + 3.9), -0.3, f * 1.5, 0.5], [s * (P + 3.1), 1.6, f * 1.35, 0.4], [s * (P + 2.1), 3.4, f * 1.1, 0.25]], { n: 8, m: 3, seed: s }); bloom(k, s * (P + 0.5), 2.7, f > 0 ? 1.7 : -2.4, 1.5); k.card('cờ lá', s * (P + 2.1), 1.5, f * 2.02, 1.3, 2.9); for (let i = 0; i < 3; i++) puff(k, s * (P + 2 + i * 1.1), 0.9 + (i % 2) * 0.6, f * 1.95, 1.8, 0.75); }
    crown(k, s * (P + 2.6), 8.3, 0, 3.6, 1.9, 20, s + 5, { D: 1.9, size: 1.2 });
    for (const x of [P - 0.9, P - 2]) drop(k, s * x, 5.3 + (P - x) * 0.45, 0.4, 0.6 + rnd(x) * 0.5, x > 1.5);
  }
  crown(k, 0, 8.9, -0.2, 4.6, 1.2, 18, 2, { D: 1.4, size: 1.1 });
  // tấm biển gỗ treo giữa vòm, cả hai mặt
  for (const f of [1, -1]) k.at(0, 0, 0, f > 0 ? 0 : PI, () => { k.slab('carved', [[-1.9, 0.62], [-1.5, 0], [1.5, 0], [1.9, 0.62], [1.5, 1.24], [-1.5, 1.24]], 0.86, 0.1, { y: 4.35, t: 0.9 }); k.card('biển:' + text, 0, 4.39, 0.98, 3.1, 1.16); for (const x of [-1.3, 1.3]) k.bar('#5a6a44', [x, 5.55, 0.9], [x * 0.9, 6.9, 0.3], 0.03); k.card('dây hoa', -2.1, 4.1, 1, 1.5, 2.2); k.card('dây sáng', 2.2, 4.2, 1, 1.5, 2); });
  if (!shut) return;
  for (let i = 0; i < 9; i++) { const x = -2.8 + i * 0.7; limb(k, i % 3 ? OLD : SILVER, [[x, -0.3, 0.2, 0.34], [x + sin(i * 2) * 0.7, 1.5, 0.3 * sin(i), 0.27], [x - sin(i * 3) * 0.8, 3.1, 0.25 * cos(i), 0.2], [x * 0.7, 4.9, 0, 0.12]], { n: 8, m: 4, seed: i }); }
  for (const f of [1, -1]) for (let i = 0; i < 5; i++) puff(k, -2.4 + i * 1.2, 0.7 + (i % 2) * 1.5, f * 0.5, 1.7, 0.7); k.card('nấm sáng', -1.6, 0, 0.95, 1, 1); k.card('hoa chuông', 1.4, 0, -0.95, 1.2, 0.8); k.lump(GILT, 0, 2.4, 0.5, 0.01); bower(k, 0, 0, 0.55, 3.4, 4, 0.12, SILVER);
};
/** Vách thềm: đất đắp giữ bằng rễ cây và đá rêu, dài 4 m; thay cho tường kè xây. */
export const rootWall = (h) => (k) => {
  k.box('bigblock', 0, -0.6, -0.25, 4.02, h + 0.52, 0.6, { t: [0.62, 0.74, 0.56] }); k.box('lawnedge', 0, h - 0.18, -0.2, 4.02, 0.26, 0.78, { t: [0.95, 1.05, 0.8] });
  for (let i = 0; i < 5; i++) { const x = -1.7 + i * 0.85, b = sin(i * 2.7) * 0.5; limb(k, OLD, [[x, h + 0.08, -0.15, 0.17], [x + b * 0.3, h * 0.8, 0.13, 0.15], [x + b, h * 0.4, 0.2, 0.12], [x + b * 1.6, -0.15, 0.36, 0.08]], { n: 6, m: 3, seed: i, t: 1.05 }); }
  k.card('dây rủ', -0.9, h * 0.2, 0.3, 1.2, h * 0.85); k.card('dương xỉ', 0.75, -0.05, 0.42, 0.95, 0.65);
};
export const HEDGE = { 'tường cây 0': segment(0), 'tường cây 1': segment(1), 'tường cây 2': segment(2), 'cây canh': lookout, 'kè đẹp 1.4': rootWall(1.4), 'kè thô 1.4': rootWall(1.4) };
