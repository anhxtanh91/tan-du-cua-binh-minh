// Vòng rào gỗ cao của trấn Dawnlight: cọc gỗ nguyên thân vót nhọn trên chân kè đá, đường tuần bên trong, chòi canh và cổng gỗ.
// Mặt +z của mỗi mẫu quay ra NGOÀI trấn, gốc ở tim rào. Mọi khối đều cắt được ở độ cao CUT nên khi hạ xuống chỉ còn chân kè có nắp.
import { crest } from '../city/low.js';
import { IRON } from '../map/town.js';
import { lid } from '../city/walls.js';
import { hip, rnd } from '../city/homes.js';

const PI = Math.PI, HALF = PI / 2;
export const SEG = 8, H = 5.8, WALK = 3.9, CUT = 0.77;
export const GATE = { half: 6.6, pass: 2.7 };
const FOOT = 0.8;

/** Hàng cọc sát nhau từ x0 tới x1, cao h, ngọn vót nhọn lô nhô; vài cọc mục ngả màu xám rêu. */
function logs(k, x0, x1, z, y, h, seed, r = 0.2) {
  const n = Math.round((x1 - x0) / (r * 1.85)), s = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * s, q = rnd(seed + i * 3.7), top = h - 0.35 + q * 0.5, t = 0.72 + rnd(seed + i * 1.9) * 0.36, tint = rnd(seed + i * 5.3) < 0.16 ? [t * 0.82, t * 0.92, t * 0.72] : t, d = (rnd(seed + i) - 0.5) * 0.06;
    k.rod('log', x, y, z + d, r, top - y - 0.5, { t: tint, top: r * 0.94, n: 7 }); k.rod('log', x, top - 0.5, z + d, r * 0.94, 0.55, { t: t * 1.22, top: 0.015, n: 7 });
  }
}
const footing = (k, w, d, x = 0, z = 0) => { k.box('bigblock', x, -0.6, z, w, FOOT + 0.6, d); lid(k, x, FOOT - 0.05, z, w, d); crest(k, x, z, w - 0.1, d - 0.1, { seed: w, rim: 'rock' }); };
/** Đoạn rào dài SEG. v: 0 thường, 1 chống xiên bên trong, 2 dây leo và cọc vá. */
const segment = (v) => (k) => {
  footing(k, SEG, 0.95);
  for (let i = 0; i < 9; i++) k.lump('rock', -SEG / 2 + 0.4 + i * 0.9, 0.12, 0.55, 0.36 + rnd(i + v) * 0.16, 0.26 + rnd(i * 3 + v) * 0.12, 0.24, { rough: 0.5, seed: i + v * 9, t: 0.85 });
  logs(k, -SEG / 2, SEG / 2, 0.06, FOOT - 0.1, H, 11 + v * 40);
  // hai nẹp ngang có đai sắt giữ hàng cọc
  for (const y of [1.7, 4.55]) for (const s of [-1, 1]) k.box('beam', 0, y, 0.06 + s * 0.24, SEG, 0.2, 0.12, { grain: 1, t: 0.85 });
  for (const x of [-3, -1, 1, 3]) for (const y of [1.66, 4.51]) k.box(IRON, x, y, 0.33, 0.16, 0.28, 0.06);
  // đường tuần lát ván bên trong
  k.box('plank', 0, WALK - 0.12, -0.95, SEG, 0.12, 1.35, { grain: 1, t: 0.9 }); k.box('beam', 0, WALK - 0.34, -1.55, SEG, 0.22, 0.16, { grain: 1, t: 0.85 }); k.box('beam', 0, WALK + 0.82, -1.58, SEG, 0.1, 0.1, { grain: 1 });
  for (const x of [-SEG / 2 + 0.1, 0]) { k.rod('log', x, 0, -1.5, 0.15, WALK - 0.2, { t: 0.85 }); k.box('beam', x, WALK, -1.58, 0.11, 0.9, 0.11, { grain: 1 }); k.bar('beam', [x, 2.6, -1.45], [x, WALK - 0.2, -0.4], 0.07); }
  if (v === 1) for (const x of [-2, 2]) k.bar('log', [x, 0, -2.1], [x, 3.4, -0.2], 0.12, { t: 0.8 });
  if (v === 2) { k.card('ivy', -1.6, 0.5, 0.42, 2.4, 3.9); k.card('ivy', 0.4, 0.4, 0.44, 1.5, 2.4, { t: 1.12 }); for (const [x, y, q] of [[2.4, 2.4, 0.12], [2.5, 3.1, -0.08], [2.3, 3.7, 0.05]]) k.box('greyplank', x, y, 0.36, 1.7, 0.26, 0.07, { grain: 1, rz: q, t: 1.1 }); }
  else k.card('ivy', v ? 3 : -2.8, 0.3, 0.42, 1.1, 1.7, { t: 0.95 });
};
/** Chòi canh gỗ: chân đá, thân ốp cọc, sàn gác có lan can, mái dốc bốn phía, đèn lồng. */
function tower(k) {
  const W = 3.5, y = 6.6;
  footing(k, W + 0.7, W + 0.7);
  for (const [a, x, z] of [[0, 0, W / 2], [PI, 0, -W / 2], [HALF, W / 2, 0], [-HALF, -W / 2, 0]]) k.at(x, 0, z, a, () => { logs(k, -W / 2, W / 2, 0, FOOT - 0.1, y - 0.1, 70 + x * 3 + z, 0.2); for (const q of [2.3, 4.8]) k.box('beam', 0, q, 0.2, W + 0.3, 0.2, 0.14, { grain: 1 }); k.box('dark', 0, 3.3, 0.21, 0.24, 1.1, 0.05); });
  k.box('plank', 0, y - 0.1, 0, W + 1.3, 0.18, W + 1.3, { grain: 1 });
  for (const s of [-1, 1]) for (const q of [-1, 1]) { k.rod('log', s * (W / 2 + 0.35), y - 0.1, q * (W / 2 + 0.35), 0.13, 2.5); k.bar('beam', [s * W / 2, y - 1, q * W / 2], [s * (W / 2 + 0.5), y - 0.1, q * (W / 2 + 0.5)], 0.08); }
  for (const a of [0, HALF, PI, -HALF]) k.at(0, 0, 0, a, () => { for (let i = 0; i < 9; i++) k.box('plank', -W / 2 - 0.12 + i * 0.47, y + 0.08, W / 2 + 0.42, 0.42, 0.82 + rnd(i) * 0.08, 0.08, { grain: 1, t: 0.85 + rnd(i * 3) * 0.25 }); k.box('beam', 0, y + 0.92, W / 2 + 0.42, W + 1, 0.1, 0.16, { grain: 1 }); });
  hip(k, 'roof', 0, y + 2.4, 0, W + 2, W + 2, 1.9); k.rod('log', 0, y + 4.2, 0, 0.07, 1.5); k.card('cờ phai', 0.42, y + 4.35, 0, 0.8, 1.2);
  k.lantern(0, y + 1.5, W / 2 + 0.35);
}
/** Cánh cổng gỗ cao 4 m, bản lề ở x = 0, mở về phía dấu s. */
function leaf(k, s) {
  const w = GATE.pass - 0.1;
  for (let i = 0; i < 8; i++) k.box('plank', s * (0.17 + i * (w / 8)), 0.1, 0, w / 8 - 0.015, 3.9 + (i % 2) * 0.07, 0.13, { grain: 1, t: 0.7 + rnd(i * 3) * 0.32 });
  for (const y of [0.5, 2, 3.4]) { k.box('beam', s * w / 2, y, 0.11, w - 0.05, 0.22, 0.1, { grain: 1, t: 0.8 }); k.box(IRON, s * w / 2, y + 0.07, 0.17, w - 0.15, 0.08, 0.03); for (let i = 0; i < 5; i++) k.lump(IRON, s * (0.3 + i * 0.5), y + 0.11, 0.19, 0.055); }
  k.bar('beam', [s * 0.15, 0.7, 0.13], [s * (w - 0.15), 3.3, 0.13], 0.08, { n: 4 }); k.lathe(IRON, s * (w - 0.4), 1.6, 0.18, [[0.03, 0], [0.13, 0.03], [0.13, 0.08], [0.03, 0.11]], { n: 8 });
}
/** Cổng gỗ lớn: hai tháp cọc vuông, lầu gỗ có mái bắc ngang, hai cánh gỗ. shut: cổng đóng, đóng ván chéo và xếp vật chắn. */
export const gate = (text, shut) => (k) => {
  const P = GATE.pass, T = GATE.half - P - 0.3, h = 7.6;
  for (const s of [-1, 1]) k.at(s * (P + 0.3 + T / 2), 0, 0, 0, () => {
    footing(k, T + 0.3, T + 0.3);
    for (const [a, x, z] of [[0, 0, T / 2], [PI, 0, -T / 2], [HALF, T / 2, 0], [-HALF, -T / 2, 0]]) k.at(x, 0, z, a, () => { logs(k, -T / 2, T / 2, 0, FOOT - 0.1, h, 130 + x * 5 + z * 7 + s, 0.22); for (const q of [1.9, 5.2]) k.box('beam', 0, q, 0.22, T + 0.3, 0.24, 0.16, { grain: 1 }); });
    k.box('plank', 0, h - 0.9, 0, T, 0.14, T); hip(k, 'roof', 0, h + 0.5, 0, T + 1.7, T + 1.7, 2.1); for (const x of [-1, 1]) for (const z of [-1, 1]) k.rod('log', x * (T / 2 - 0.1), h - 0.8, z * (T / 2 - 0.1), 0.13, 1.5);
    for (const f of [1, -1]) k.at(0, 0, 0, f > 0 ? 0 : PI, () => { k.window(0, 5.65, T / 2 + 0.2, { frame: 'beam', glass: 'warm', w: 0.55, h: 0.8 }); k.card('cờ phai', 0, 2.5, T / 2 + 0.36, 1.15, 2.6); k.box('beam', 0, 5.08, T / 2 + 0.34, 1.5, 0.1, 0.1, { grain: 1 }); });
  });
  // trụ cổng, xà lớn, lầu gác có mái
  for (const s of [-1, 1]) for (const z of [-1.1, 1.1]) { k.box('beam', s * (P + 0.1), 0, z, 0.42, 4.6, 0.42, { grain: 1 }); k.box('rock', s * (P + 0.1), 0, z, 0.62, 0.7, 0.62); k.bar('beam', [s * P, 3.3, z], [s * (P - 1.1), 4.35, z], 0.12, { n: 4 }); }
  k.box('beam', 0, 4.3, 0, P * 2 + 1, 0.36, 2.9, { grain: 1 });
  for (const f of [1, -1]) k.at(0, 0, 0, f > 0 ? 0 : PI, () => {
    for (let i = 0; i < 13; i++) k.box('plank', -P + 0.05 + i * (P * 2 - 0.1) / 12, 4.66, 1.4, 0.43, 1.05, 0.09, { grain: 1, t: 0.75 + rnd(i * 7) * 0.35 });
    k.box('beam', 0, 5.7, 1.42, P * 2 + 0.4, 0.13, 0.18, { grain: 1 }); k.box('beam', 0, 3.02, 1.42, 3.9, 1.3, 0.1, { grain: 1, t: 1.05 }); k.card('biển:' + text, 0, 3.06, 1.49, 3.74, 1.22);
    for (const s of [-1, 1]) { k.box(IRON, s * 1.6, 4.25, 1.42, 0.06, 0.2, 0.06); k.lantern(s * (P + 0.1), 2.3, 1.32); }
  });
  for (const s of [-1, 1]) for (const z of [-1.3, 1.3]) k.rod('log', s * (P - 0.15), 4.66, z, 0.12, 2.6);
  k.gable('roof', 0, 7.2, 0, 3.1, P * 2, 1.5, { over: 0.4, ends: 0.2 });
  // chông gỗ hai bên lối ra
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.bar('log', [s * (P + 0.9 + i * 0.85), 0, 2.3], [s * (P + 0.9 + i * 0.85), 1.25, 3.5], 0.1, { n: 6, top: 0.015, t: 0.9 });
  if (!shut) { for (const s of [-1, 1]) k.at(s * (P - 0.12), 0, -0.9, -s * (PI - 1.5), () => leaf(k, s)); return; }
  for (const s of [-1, 1]) k.at(s * (P - 0.02), 0, -0.2, 0, () => leaf(k, -s));
  for (const f of [1, -1]) for (const [y, q] of [[1.1, 0.12], [2, -0.1], [2.8, 0.06]]) k.box('greyplank', 0, y, f * 0.28 - 0.2, 5.1, 0.34, 0.1, { grain: 1, rz: q * f, t: 1.15 });
  k.card('ivy', -1.6, 0, 0.2, 1.9, 3.2); k.card('ivy', 1.9, 0, 0.22, 1.3, 2.2, { t: 1.1 }); k.crate(-1.5, 0, -1, 0.85, 0.2); k.crate(-0.4, 0, -1.1, 0.7, -0.1); k.barrel(1.2, -1, 1.1); k.barrel(2, -1.05, 1);
};
export const PALISADE = { 'tường rào 0': segment(0), 'tường rào 1': segment(1), 'tường rào 2': segment(2), 'tháp canh': tower };
