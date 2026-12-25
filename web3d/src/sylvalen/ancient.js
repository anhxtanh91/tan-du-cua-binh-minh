// Vòng cổ thụ ôm quanh Sylvalen thay cho tường thành: thân to bằng cả căn nhà, rễ nổi, tán nhiều tầng đan vào nhau; vài cây có sàn gác của Đội Tuần Rừng.
// Khi che Kael thì hạ cả cây, còn lại gốc phủ rêu.
import { boughs, vines } from './homes.js';
import { OLD, PI, crown, deck, drop, leafCone, limb, root, trunk } from './wood.js';
import { rnd } from '../city/homes.js';

export const LOOKOUT = 4.5;
const { sin, cos } = Math;
/** Cổ thụ già: gốc rộng gần 5 m, cao chừng 13 m. */
const giant = (v) => (k) => {
  const r = 1.75 + v * 0.18, h = 9.6 + v * 0.7;
  trunk(k, OLD, 0, 0, r, h, { top: r * 0.5, seed: v * 2.7 + 1, flare: 0.55, bend: 0.9, lobes: 5 + v, n: 18, cap: 0.3, t: 0.9 + v * 0.05 });
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + v; root(k, OLD, cos(a) * r * 0.55, sin(a) * r * 0.55, a, 2.6 + rnd(i + v) * 1.3, 0.52 + rnd(i * 2 + v) * 0.18, i + v); }
  // dây leo to quấn thân
  limb(k, OLD, Array.from({ length: 9 }, (_, i) => { const a = v * 2 + i * 0.75, q = r * (1.12 - i * 0.045); return [sin(a) * q, i * 0.95, cos(a) * q, 0.17 - i * 0.012]; }), { n: 6, m: 3, damp: false, t: [0.8, 1.02, 0.7] });
  boughs(k, OLD, 0, h - 0.6, 0, r * 0.36, 4.6, 7, v + 2, 1.5);
  crown(k, 0, h - 0.6, 0, 6.2, 1.9, 34, v + 1, { D: 3.6, size: 1.5 }); crown(k, 0, h + 2.4, -0.4, 4, 1.4, 16, v + 5, { D: 2.2, size: 1.45 });
  vines(k, -3.4, h - 1.4, 1.6, 1.8, 3.4, v % 2 ? 'dây hoa' : 'dây rủ'); vines(k, 3.1, h - 1.2, 1.9, 1.6, 2.8, 'dây rủ'); vines(k, 1, h - 1.6, 2.4, 1.4, 2.6, 'dây sáng');
  for (let i = 0; i < 3; i++) { const a = v + i * 1.3 - 0.9; k.card(i % 2 ? 'dương xỉ' : 'nấm sáng', sin(a) * (r + 0.75), 0, cos(a) * (r + 0.75), 1.1, 0.8); }
};
/** Cây canh: sàn gác quanh thân, mái lá nhỏ. */
function lookout(k) {
  trunk(k, OLD, 0, 0, 1.35, 9, { top: 0.8, seed: 5, flare: 0.6, n: 16, cap: 0.3 }); for (let i = 0; i < 6; i++) root(k, OLD, cos(i * 1.05) * 0.7, sin(i * 1.05) * 0.7, i * 1.05, 1.8 + rnd(i) * 0.8, 0.42, i);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; limb(k, OLD, [[sin(a) * 1.1, 2.5, cos(a) * 1.1, 0.2], [sin(a) * 1.9, 3.5, cos(a) * 1.9, 0.15], [sin(a) * 2.6, LOOKOUT - 0.2, cos(a) * 2.6, 0.1]], { n: 6, m: 2, damp: false }); }
  deck(k, 0, LOOKOUT, 0, 2.9, { n: 20 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.5; k.bar('log', [sin(a) * 2.7, LOOKOUT, cos(a) * 2.7], [sin(a) * 2.6, 7, cos(a) * 2.6], 0.07); drop(k, sin(a) * 2.75, LOOKOUT - 0.2, cos(a) * 2.75, 0.5, i % 2); }
  leafCone(k, 'mái lá', 0, 6.9, 0, 2.9, 2.1); crown(k, 0, 9.2, -0.4, 3, 1.2, 14, 3); k.at(0, 0, 0, 0, () => k.card('cờ lá', 0, 2, 1.45, 1, 2)); k.at(0, 0, 0, PI, () => k.card('cờ lá', 0, 2, 1.45, 1, 2));
}
/** Vách thềm: đất đắp giữ bằng rễ cây và đá rêu, dài 4 m; thay cho tường kè xây. */
export const rootWall = (h) => (k) => {
  k.box('bigblock', 0, -0.6, -0.25, 4.02, h + 0.52, 0.6, { t: [0.62, 0.74, 0.56] }); k.box('lawnedge', 0, h - 0.18, -0.2, 4.02, 0.26, 0.78, { t: [0.95, 1.05, 0.8] });
  for (let i = 0; i < 5; i++) { const x = -1.7 + i * 0.85, b = sin(i * 2.7) * 0.5; limb(k, OLD, [[x, h + 0.08, -0.15, 0.17], [x + b * 0.3, h * 0.8, 0.13, 0.15], [x + b, h * 0.4, 0.2, 0.12], [x + b * 1.6, -0.15, 0.36, 0.08]], { n: 6, m: 3, seed: i, t: 1.05 }); }
  k.card('dây rủ', -0.9, h * 0.2, 0.3, 1.2, h * 0.85); k.card('dương xỉ', 0.75, -0.05, 0.42, 0.95, 0.65);
};
export const ANCIENT = { 'cổ thụ già 0': giant(0), 'cổ thụ già 1': giant(1), 'cổ thụ già 2': giant(2), 'cây canh': lookout, 'kè đẹp 1.4': rootWall(1.4), 'kè thô 1.4': rootWall(1.4) };
