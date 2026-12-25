// Vòng cổ thụ ôm quanh Sylvalen thay cho tường thành: cây 2D kiểu pixel như mọi cây khác của game, thân to bằng cả căn nhà, tán đan vào nhau; vài cây có sàn gác của Đội Tuần Rừng.
// Khi che Kael thì hạ cả cây, còn lại gốc rễ.
import { OLD, PI, deck, drop, leafCone, limb } from './wood.js';
import { rnd } from '../city/homes.js';

export const LOOKOUT = 4.5;
const { sin, cos } = Math;
/** Ba dáng cổ thụ: ảnh 512 x 512, gốc cây ở giữa mép dưới. */
export const ELDERS = [0, 1, 2].map((v) => `hd2d/octo/elder_${v}.png`);
const PX = 0.035, HALF = 256 * PX, FOOT = 0.25;
const elder = (k, v, w = 1, z = 0) => { for (let i = 0; i < 4; i++) k.card(`ảnh:${ELDERS[v]}#${i}`, (i % 2 ? 0.5 : -0.5) * HALF * w, (i < 2 ? HALF : 0) - FOOT, z, HALF * w, HALF); };
/** Cổ thụ già: tán rộng 14 m, cao chừng 14 m. */
const giant = (v) => (k) => {
  k.face = true;
  elder(k, v);
  for (let i = 0; i < 3; i++) k.card(i % 2 ? 'dương xỉ' : 'nấm sáng', -2.6 + i * 2.5 + rnd(i + v), 0, 0.35 + rnd(i * 2 + v) * 0.5, 1.1, 0.8);
};
/** Cây canh: sàn gác quanh thân, mái lá nhỏ. */
function lookout(k) {
  elder(k, 0, 0.86);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; limb(k, OLD, [[sin(a) * 1.1, 2.5, cos(a) * 1.1, 0.2], [sin(a) * 1.9, 3.5, cos(a) * 1.9, 0.15], [sin(a) * 2.6, LOOKOUT - 0.2, cos(a) * 2.6, 0.1]], { n: 6, m: 2, damp: false }); }
  deck(k, 0, LOOKOUT, 0, 2.9, { n: 20 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.5; k.bar('log', [sin(a) * 2.7, LOOKOUT, cos(a) * 2.7], [sin(a) * 2.6, 7, cos(a) * 2.6], 0.07); drop(k, sin(a) * 2.75, LOOKOUT - 0.2, cos(a) * 2.75, 0.5, i % 2); }
  leafCone(k, 'mái lá', 0, 6.9, 0, 2.9, 2.1); k.at(0, 0, 0, 0, () => k.card('cờ lá', 0, 2, 1.45, 1, 2));
}
/** Vách thềm: đất đắp giữ bằng rễ cây và đá rêu, dài 4 m; thay cho tường kè xây. */
export const rootWall = (h) => (k) => {
  k.box('bigblock', 0, -0.6, -0.25, 4.02, h + 0.52, 0.6, { t: [0.62, 0.74, 0.56] }); k.box('lawnedge', 0, h - 0.18, -0.2, 4.02, 0.26, 0.78, { t: [0.95, 1.05, 0.8] });
  for (let i = 0; i < 5; i++) { const x = -1.7 + i * 0.85, b = sin(i * 2.7) * 0.5; limb(k, OLD, [[x, h + 0.08, -0.15, 0.17], [x + b * 0.3, h * 0.8, 0.13, 0.15], [x + b, h * 0.4, 0.2, 0.12], [x + b * 1.6, -0.15, 0.36, 0.08]], { n: 6, m: 3, seed: i, t: 1.05 }); }
  k.card('dây rủ', -0.9, h * 0.2, 0.3, 1.2, h * 0.85); k.card('dương xỉ', 0.75, -0.05, 0.42, 0.95, 0.65);
};
export const ANCIENT = { 'cổ thụ già 0': giant(0), 'cổ thụ già 1': giant(1), 'cổ thụ già 2': giant(2), 'cây canh': lookout, 'kè đẹp 1.4': rootWall(1.4), 'kè thô 1.4': rootWall(1.4) };
