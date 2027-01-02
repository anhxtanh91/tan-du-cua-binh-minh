// Sáu phòng nhỏ của mười chuỗi nhiệm vụ phụ Chương 4: Kho Chung, sân khấu Nhà Hát Ba Ngả, hầm Ngân Hàng, Nhà Buôn Sylvalen, gác đồng hồ Thương Hội, nhà ba đứa nhỏ.
// Cách dựng: ch2/rooms.js và ch4/rooms.js. Toạ độ tính từ giữa phòng, máy quay nhìn từ +z, sàn phẳng một mặt.
import * as THREE from 'three';
import { model, shell, shelf } from '../../ch2/rooms.js';
import { GOLD, IRON } from '../../map/town.js';
import { bowl, written } from '../rooms.js';

const { sin, cos, PI } = Math, W = [1, 0.86, 0.66], SERIF = 'Georgia, "Noto Serif", serif';
const table = (k, x, z, w, d, h = 0.78, t = 0.85) => { k.box('plank', x, h - 0.08, z, w, 0.08, d, { grain: 1, t }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('beam', x + a * (w / 2 - 0.1), 0, z + b * (d / 2 - 0.1), 0.1, h - 0.08, 0.1, { grain: 1, t: 0.7 }); };
const stool = (k, x, z) => { k.lathe('plank', x, 0.42, z, [[0.2, 0], [0.2, 0.06], [0, 0.06]], { n: 10 }); for (let i = 0; i < 3; i++) k.bar('beam', [x + cos(i * 2.1) * 0.17, 0, z + sin(i * 2.1) * 0.17], [x + cos(i * 2.1) * 0.1, 0.43, z + sin(i * 2.1) * 0.1], 0.025); };
const candle = (k, x, y, z) => { k.lathe('#e8dcc0', x, y, z, [[0.045, 0], [0.045, 0.16], [0, 0.16]], { n: 7 }); k.lump('lamp', x, y + 0.21, z, 0.032, 0.06, 0.032); };
const beams = (k, hw, hd, h) => { for (const x of [-hw + 0.1, 0, hw - 0.1]) k.box('beam', x, 0, -hd + 0.06, 0.2, h, 0.18, { grain: 1, t: 0.65 }); k.box('beam', 0, h - 0.2, -hd + 0.08, hw * 2, 0.2, 0.2, { grain: 1, t: 0.65 }); };
export const sack = (k, x, y, z, s = 1, t = 1, r = 0) => k.at(x, y, z, r, () => { k.lump('#c9b48c', 0, 0.22 * s, 0, 0.3 * s, 0.26 * s, 0.24 * s, { rough: 0.16, seed: Math.round(x * 7 + y * 5 + z * 3), t }); k.lump('#b59f76', 0, 0.5 * s, 0, 0.1 * s, 0.07 * s, 0.09 * s, { t }); });

/** Kho Chung ban đêm: bao xếp tới nóc, cái rây, vách gạch đếm ngày tới mùa gặt. */
const STORE = () => {
  const o = model((k) => {
    shell(k, 9.6, 7, 3.2, 'plank', 'plank', 0.62); beams(k, 4.8, 3.5, 3.2);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 7 - (r >> 1); i++) { sack(k, -4.2 + i * 0.6 + (r % 2) * 0.3, r * 0.5, -3.05, 1, 0.92 - (i % 3) * 0.07); if (r < 3) sack(k, -4.35, r * 0.5, -2.4 + i * 0.5, 1, 0.84, 1.5); }
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) sack(k, 2.5 + i * 0.6 + r * 0.3, r * 0.5, -3.05, 1, 0.9);
    // bao trấu đã bục: vỏ trấu vàng xỉn chảy ra sàn
    sack(k, -2.4, 0, -1.7, 1.05, 0.8, 0.5); k.lathe('#8f7a44', -2, 0.01, -1.3, [[0.62, 0], [0.3, 0.1], [0, 0.18]], { n: 12 });
    // chỗ rây: thùng gỗ, đống bột, đống vôi trắng bệch
    k.lathe('plank', 0.5, 0, -0.9, [[0.5, 0], [0.56, 0.42], [0.5, 0.42], [0.46, 0.36]], { n: 16, t: 0.8 }); k.lathe('#efe7d4', 0.5, 0.34, -0.9, [[0.47, 0], [0.2, 0.1], [0, 0.16]], { n: 16 }); k.lathe('#f6f5f2', 1.75, 0.01, -1.2, [[0.6, 0], [0.3, 0.26], [0, 0.42]], { n: 12 }); k.box('beam', 1.75, 0, -1.95, 0.7, 0.06, 0.2, { t: 0.8 });
    stool(k, 0.5, -1.85); k.crate(-0.9, 0, -0.5, 0.55, 0.3, 0.8); candle(k, -0.9, 0.55, -0.5); table(k, 3.6, 0.3, 1.3, 0.8); k.box('paper', 3.5, 0.79, 0.25, 0.5, 0.02, 0.4, { ry: 0.2 });
  })();
  const st = { n: 62 }, w = o.userData.marks = written(1.9, 1.15, 512, 310, (c) => { c.strokeStyle = '#ece2c8'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < st.n; i++) { const x = 22 + (i % 20) * 24 + sin(i * 9) * 2, y = 24 + Math.floor(i / 20) * 72; c.beginPath(); c.moveTo(x, y); c.lineTo(x + sin(i * 5) * 4, y + 46); c.stroke(); } }, false, true);
  w.position.set(0.75, 1.62, -3.47); w.set = (n) => { if (st.n !== n) { st.n = n; w.redraw(); } }; o.add(w); return o;
};
/** Nhà Hát Ba Ngả: sàn diễn phía trong, hàng nến mép sàn, ghế khán giả, góc hoá trang có hai cái gương. */
const STAGE = model((k) => {
  shell(k, 12, 8.4, 3.6, 'plank', 'plank', 0.55); k.box('#6b4a2c', 0, 0.004, -1.9, 9, 0.02, 4.2); for (let i = 0; i < 10; i++) k.box('#523720', -4.05 + i * 0.9, 0.012, -1.9, 0.03, 0.02, 4.2);
  k.box('beam', 0, 0, 0.28, 9.2, 0.1, 0.16, { grain: 1, t: 0.7 }); for (let i = 0; i < 9; i++) { const x = -4 + i; k.lathe(GOLD, x, 0.1, 0.28, [[0.09, 0], [0.11, 0.04], [0, 0.04]], { n: 9 }); if (i % 3 === 1) candle(k, x, 0.13, 0.28); else k.lathe('#e8dcc0', x, 0.13, 0.28, [[0.045, 0], [0.045, 0.06], [0, 0.06]], { n: 7 }); }
  // phông: bến sông, trăng; màn nhung hai bên
  k.box('#27364a', 0, 0.3, -4.1, 8.2, 2.9, 0.05); k.box('#33506a', 0, 0.3, -4.06, 8.2, 0.9, 0.04); k.lathe('#efe6c6', 1.9, 2.35, -4.04, [[0.34, 0], [0, 0.01]], { n: 20, flat: 1 }); k.at(1.9, 2.4, -4.03, 0, () => k.lump('#efe6c6', 0, 0, 0, 0.34, 0.34, 0.03)); for (let i = 0; i < 4; i++) k.box('#54748c', -2.6 + i * 1.7, 0.55 + (i % 2) * 0.25, -4.02, 0.9, 0.03, 0.02); k.box('#5a4630', -2.9, 0.3, -3.95, 1.9, 0.42, 0.06); k.bar('#5a4630', [-2.9, 0.6, -3.95], [-2.9, 2, -3.95], 0.04); k.box('#cfc6ac', -2.55, 1, -3.95, 0.7, 0.85, 0.02);
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) k.box(i % 2 ? '#6a1f26' : '#7c262d', e * (4.35 + i * 0.16), 0, -3.4 + i * 0.16, 0.24, 3.3, 0.3, { t: 0.9 }); k.box('#7c262d', 0, 3, -3.5, 9.2, 0.5, 0.14); for (let i = 0; i < 12; i++) k.lathe(GOLD, -4.2 + i * 0.76, 2.88, -3.42, [[0.05, 0], [0.03, 0.12], [0, 0.12]], { n: 6 });
  // ghế khán giả
  for (const z of [1.6, 2.7]) for (const x of [-2.8, 0, 2.8]) { k.box('plank', x, 0.38, z, 2.2, 0.07, 0.42, { grain: 1, t: 0.72 }); for (const e of [-0.9, 0.9]) k.box('beam', x + e, 0, z, 0.1, 0.38, 0.36, { t: 0.65 }); }
  // góc hoá trang: hai bàn, hai ghế, gương của người kia sáng bóng
  for (const [z, c] of [[-2.35, '#56616a'], [-1, '#d9ecf2']]) { k.box('plank', 5.35, 0.68, z, 0.75, 0.07, 1.05, { grain: 1, t: 0.8 }); k.box('beam', 5.45, 0, z, 0.5, 0.68, 0.9, { grain: 1, t: 0.6 }); k.box(GOLD, 5.72, 0.85, z, 0.08, 1, 0.82); k.box(c, 5.67, 0.92, z, 0.05, 0.86, 0.68); stool(k, 4.85, z); }
  candle(k, 5.2, 0.75, -2.7); k.lathe('#8a3a4a', 5.25, 0.75, -2.1, [[0.07, 0], [0.08, 0.06], [0, 0.06]], { n: 9 });
  // nắp sàn diễn
  k.box('beam', -3.5, 0.01, -1.1, 1, 0.04, 0.9, { grain: 1, t: 0.5 }); k.box(IRON, -3.5, 0.05, -0.8, 0.2, 0.03, 0.06);
});
/** Hầm Ngân Hàng: cửa sắt ba ổ khoá, giá gỗ đầy giấy nợ, ngăn trống đề tên hiệp ước. */
const BANK = () => {
  const o = model((k) => {
    shell(k, 9, 6.8, 3, 'rock', 'castle', 0.52); for (const x of [-3.6, -1.75, 1.75]) shelf(k, x, -3.05, 0, x !== 1.75); shelf(k, 3.6, -3.05, 0);
    for (let i = 0; i < 26; i++) k.box('paper', -4.2 + (i % 13) * 0.3 + (i > 12 ? 4.6 : 0) * (i % 13 > 6 ? 1 : 0), 0.18 + (i % 3) * 0.6, -2.92, 0.2, 0.05 + (i % 4) * 0.05, 0.26, { ry: sin(i) * 0.2, t: 0.9 });
    k.box('beam', 0, 0, -3.05, 1.5, 2.1, 0.42, { grain: 1, t: 0.66 }); k.box('#0d0b0c', 0, 0.72, -2.86, 1.2, 0.62, 0.08); k.box('#d8caa4', 0, 1.42, -2.82, 0.95, 0.2, 0.02);
    table(k, -0.1, -0.7, 1.9, 0.95); candle(k, 0.6, 0.78, -0.85); for (let i = 0; i < 7; i++) k.box('paper', -0.7 + i * 0.17, 0.785 + (i % 2) * 0.012, -0.6 + sin(i * 3) * 0.14, 0.26, 0.012, 0.34, { ry: i * 0.5 }); stool(k, -0.1, -1.55);
    k.lathe(IRON, 3.1, 0, 0.6, [[0.42, 0], [0.5, 0.5], [0.44, 0.5], [0.38, 0.1]], { n: 14 });
  })();
  const w = written(0.92, 0.19, 400, 82, (c) => { c.fillStyle = '#d8caa4'; c.fillRect(0, 0, 400, 82); c.fillStyle = '#2c2118'; c.font = `italic 42px ${SERIF}`; c.fillText('Hiệp ước ba tộc', 56, 55); }); w.position.set(0, 1.52, -2.8); o.add(w); return o;
};
/** Nhà Buôn Sylvalen: sàn đã bị rễ lật tung, cây non trắng mọc ra từ hộp hạt giống vỡ. */
const GROVE = () => {
  const o = model((k) => {
    shell(k, 10, 7.6, 3.2, 'soil', 'plank', 0.62); beams(k, 5, 3.8, 3.2); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.6 + (i % 7) * 0.48; if (Math.abs(sin(a) * r) < 3.3) k.box(i % 3 ? 'rock' : 'castle', cos(a) * r * 1.15, 0.01, sin(a) * r * 0.9, 0.62, 0.09, 0.5, { ry: i, rz: sin(i) * 0.22, t: 0.8 }); }
    for (let j = 0; j < 9; j++) { let a = j * 0.7 + 0.2, x = cos(a) * 0.3, z = -0.9 + sin(a) * 0.3; for (let i = 0; i < 6; i++) { const X = Math.max(-4.8, Math.min(4.8, x + cos(a) * 0.72)), Z = Math.max(-3.6, Math.min(3.5, z + sin(a) * 0.62)), h = 0.1 + Math.max(0, sin(i * 1.9 + j)) * 0.16; k.bar('#d9d4c6', [x, 0.07, z], [X, h, Z], 0.11 - i * 0.014, { n: 6, top: 0.1 - i * 0.014 }); x = X; z = Z; a += sin(i * 2.3 + j * 1.7) * 0.5; } }
    k.box('#6e5a3a', -0.55, 0.05, -0.45, 0.62, 0.2, 0.42, { ry: 0.5, rz: 0.1 }); k.box('#6e5a3a', -0.85, 0.24, -0.8, 0.6, 0.05, 0.42, { ry: 0.9, rz: 0.9 }); k.box(GOLD, -0.38, 0.14, -0.26, 0.1, 0.08, 0.04, { ry: 0.5 });
    for (let i = 0; i < 16; i++) { const x = -4.8 + i * 0.64; k.bar('#44603c', [x, 3.1, -3.66], [x + sin(i) * 0.4, 1.1 + (i % 5) * 0.35, -3.6], 0.035); for (let j = 0; j < 4; j++) k.lump(j % 2 ? '#4f7444' : '#5f8a50', x + sin(i + j) * 0.25, 2.8 - j * 0.42, -3.56, 0.13, 0.1, 0.06); }
    for (const [x, z] of [[-4.2, -2.6], [4.2, -2.4]]) { k.box('beam', x, 0, z, 1.1, 0.8, 0.6, { grain: 1, t: 0.5, ry: x * 0.06, rz: x * 0.02 }); k.box('#6a8f84', x, 0.8, z, 0.8, 0.14, 0.4, { ry: x }); }
  })(); const t = o.userData.tree = sapling(1)(); t.position.set(0, 0.02, -0.95); o.add(t); return o;
};
/** Cây trắng của Sylvalen. s: 1 là cây non trong nhà, lớn hơn thì vươn qua mái. */
export const sapling = (s, leaf = 0) => model((k) => {
  const c = '#e9e6dc'; k.bar(c, [0, 0, 0], [0.06 * s, 0.9 * s, 0], 0.085 * s, { top: 0.06 * s, n: 7 }); k.bar(c, [0.06 * s, 0.9 * s, 0], [-0.04 * s, 1.75 * s, 0.02], 0.06 * s, { top: 0.03 * s, n: 7 });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = (0.75 + i * 0.115) * s, l = (0.55 - i * 0.03) * s, x = cos(a) * l, z = sin(a) * l * 0.7; k.bar(c, [0, y, 0], [x, y + 0.3 * s, z], 0.03 * s, { top: 0.012 * s, n: 5 }); k.bar(c, [x * 0.6, y + 0.18 * s, z * 0.6], [x * 1.1, y + 0.1 * s, z * 1.3], 0.016 * s, { top: 0.006 * s, n: 4 }); if (leaf) for (let j = 0; j < 5; j++) k.lump(['#dfeee6', '#c4dfd2', '#f2f6ef'][(i + j) % 3], x * (0.7 + j * 0.14) + sin(i * 3 + j) * 0.14 * s, y + (0.2 + (j % 3) * 0.09) * s, z + cos(i + j * 2) * 0.16 * s, 0.17 * s, 0.11 * s, 0.14 * s, { n: 1, rough: 0.2, seed: i * 5 + j }); }
});
/** Gác đồng hồ Thương Hội: bộ bánh răng sau lưng, bàn khắc dấu dưới ngọn đèn, mực xanh. */
const CLOCK = () => {
  const gear = (r, n, c) => model((k) => { k.at(0, 0, 0, 0, () => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, b = ((i + 1) / n) * PI * 2; k.bar(c, [cos(a) * r, sin(a) * r, 0], [cos(b) * r, sin(b) * r, 0], 0.07, { n: 5 }); k.bar(c, [cos(a) * r, sin(a) * r, 0], [cos(a) * (r + 0.13), sin(a) * (r + 0.13), 0], 0.05, { n: 4 }); } for (let i = 0; i < 4; i++) k.bar(c, [0, 0, 0], [cos(i * PI / 2) * r, sin(i * PI / 2) * r, 0], 0.045, { n: 5 }); k.lump(c, 0, 0, 0, 0.13, 0.13, 0.08); }); })();
  const o = model((k) => {
    shell(k, 8, 6.2, 3.3, 'plank', 'plank', 0.56); beams(k, 4, 3.1, 3.3); k.box('beam', -1.9, 0, -2.85, 3.6, 0.3, 0.3, { grain: 1, t: 0.6 }); k.bar(IRON, [-0.3, 0.3, -2.7], [-0.3, 3.2, -2.7], 0.05); k.bar('#b59a66', [-3.3, 3.2, -2.6], [-3.3, 1, -2.6], 0.025); k.lathe(IRON, -3.3, 0.55, -2.6, [[0.14, 0], [0.16, 0.42], [0, 0.45]], { n: 10 });
    table(k, 1.9, -1.2, 2, 0.95); k.box('beam', 1.9, 0.12, -1.55, 1.9, 0.55, 0.1, { grain: 1, t: 0.6 }); k.lathe('#20242c', 2.6, 0.78, -1.35, [[0.07, 0], [0.08, 0.06], [0.03, 0.1]], { n: 9 }); k.lump('#2f5fae', 2.6, 0.885, -1.35, 0.035, 0.01, 0.035); k.lathe(GOLD, 1.15, 0.78, -1.45, [[0.1, 0], [0.04, 0.05], [0.03, 0.3], [0, 0.3]], { n: 9 }); k.lump('lamp', 1.15, 1.16, -1.45, 0.08, 0.1, 0.08);
    for (let i = 0; i < 6; i++) k.lathe('#6d4c2c', 1.5 + (i % 3) * 0.2, 0.78, -0.95 + (i > 2 ? 0.16 : 0), [[0.045, 0], [0.03, 0.08], [0.045, 0.16], [0, 0.17]], { n: 8 }); k.box('paper', 2.2, 0.785, -0.98, 0.42, 0.014, 0.3, { ry: 0.15 }); k.box('paper', 2.3, 0.8, -1.02, 0.42, 0.014, 0.3, { ry: -0.1 }); stool(k, 1.9, -2);
    k.box('beam', 3.4, 0, 0.9, 0.8, 0.9, 1.1, { grain: 1, t: 0.66 }); for (const y of [0.15, 0.42, 0.69]) { k.box('plank', 2.98, y, 0.9, 0.05, 0.2, 0.95, { grain: 1, t: 0.85 }); k.lump(GOLD, 2.94, y + 0.1, 0.9, 0.03, 0.03, 0.03); } k.box('#4a5668', -2.9, 0.02, 1.2, 1.7, 0.12, 0.85); k.box('#d9cfb8', -3.5, 0.14, 1.2, 0.42, 0.1, 0.7);
    for (let i = 0; i < 9; i++) k.box('paper', -0.9 + sin(i * 4) * 0.9, 0.012, -0.9 + cos(i * 3) * 0.7, 0.24, 0.006, 0.32, { ry: i });
  })(); o.userData.gears = [[-1.5, 1.75, 0.85, 20, '#a8863c', 0.35], [-2.68, 1.25, 0.5, 12, '#8a8f98', -0.6], [-0.55, 2.55, 0.42, 10, '#8a6a34', -0.7]].map(([x, y, r, n, c, v]) => { const m = gear(r, n, c); m.position.set(x, y, -2.62 + Math.abs(v) * 0.1); o.add(m); return [m, v]; }); return o;
};
/** Nhà của Linnet, Wick, Posy: một cái giường rộng, cái ghế kê trước bếp, hai chiếc áo người lớn. */
const KIDS = model((k) => {
  shell(k, 7.4, 5.8, 2.7, 'plank', 'plank', 0.66); beams(k, 3.7, 2.9, 2.7);
  k.box('rock', -2.5, 0, -2.45, 1.5, 2.7, 0.8, { t: 0.7 }); k.box('#0b0909', -2.5, 0.55, -2.02, 0.9, 0.8, 0.12); k.box('beam', -2.5, 1.4, -2, 1.7, 0.12, 0.28, { grain: 1, t: 0.6 }); k.fire(-2.5, 0.58, -1.95, 0.45); k.box('plank', -2.5, 0.36, -1.35, 0.5, 0.06, 0.42, { grain: 1 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('beam', -2.5 + a * 0.2, 0, -1.35 + b * 0.16, 0.06, 0.36, 0.06); for (let i = 0; i < 5; i++) k.bar('log', [-1.5, 0.05 + (i > 2 ? 0.1 : 0), -2.2 + (i % 3) * 0.12], [-1, 0.05 + (i > 2 ? 0.1 : 0), -2.2 + (i % 3) * 0.12], 0.045);
  k.box('beam', 2.1, 0, -1.7, 2.1, 0.32, 1.6, { grain: 1, t: 0.72 }); k.box('#cdbf9e', 2.1, 0.32, -1.7, 2, 0.13, 1.5); for (let i = 0; i < 3; i++) k.box('#e6dfcc', 1.45 + i * 0.65, 0.45, -2.2, 0.5, 0.1, 0.32, { ry: sin(i) * 0.1 }); k.box('#7a5a58', 2.1, 0.44, -1.4, 2.04, 0.07, 0.95); k.box('#8f7a58', 1.7, 0.505, -1.3, 0.5, 0.015, 0.4, { ry: 0.3 });
  k.bar('beam', [-0.75, 2, -2.75], [0.75, 2, -2.75], 0.035); for (const [x, c, w] of [[-0.35, '#57657a', 0.56], [0.38, '#8f5a5e', 0.48]]) { k.box(c, x, 1.15, -2.72, w, 0.8, 0.09); for (const e of [-1, 1]) k.box(c, x + e * (w / 2 + 0.06), 1.35, -2.72, 0.14, 0.6, 0.09, { rz: e * 0.14 }); }
  table(k, -0.3, 0.1, 1.3, 0.8, 0.62); for (const [x, z] of [[-0.7, 0.05], [-0.25, 0.2], [0.15, 0]]) bowl(k, x, 0.62, z, 0); for (const x of [-0.8, -0.2, 0.3]) stool(k, x, 0.85); k.lathe('plank', 2.9, 0, 1.3, [[0.34, 0], [0.42, 0.34], [0.37, 0.34]], { n: 14, t: 0.8 }); k.lathe('#8fb3c2', 2.9, 0.26, 1.3, [[0.35, 0], [0, 0.01]], { n: 14, flat: 1 });
});

export const ROOMSC = {
  dl_store: { name: 'Kho Chung Dawnlight', hw: 4.8, hd: 3.5, enter: [3, 2.4], exit: [3.4, 3], amb: [0.4, 0.38, 0.44, 0.8], sun: [0.7, 0.8, 1, 0.35], cam: [6.4, 10.2], make: STORE, solids: [[-1.5, -3, 6.4, 0.9], [3.6, -3, 2.4, 0.9], [-4.35, -1, 0.8, 3.6], [0.5, -0.9, 1.1, 1.1], [1.75, -1.2, 1, 0.9], [3.6, 0.3, 1.4, 0.9], [-0.9, -0.5, 0.6, 0.6], [-2.4, -1.6, 0.8, 0.8]], lights: [[-0.8, 1.3, -0.3, '#ffb060', 6.5, 2.4], [3, 2.2, 1.6, '#8fa6d8', 5, 0.8]] },
  dl_stage: { name: 'Nhà Hát Ba Ngả', hw: 6, hd: 4.2, enter: [3.8, 3.4], exit: [4.6, 3.8], amb: [0.36, 0.34, 0.42, 0.8], sun: [0.7, 0.75, 1, 0.35], cam: [7, 11.4], make: STAGE, solids: [[-2.8, 1.6, 2.3, 0.5], [0, 1.6, 2.3, 0.5], [2.8, 1.6, 2.3, 0.5], [-2.8, 2.7, 2.3, 0.5], [0, 2.7, 2.3, 0.5], [5.4, -1.7, 1, 2.6], [-4.7, -3, 0.9, 1.1], [4.7, -3.3, 0.9, 0.7]], lights: [[0, 1.5, 0.4, '#ffb86a', 7.5, 2.6], [4.9, 1.6, -2.2, '#ffbe70', 4, 1.3], [-3, 1.4, 0.2, '#ffb060', 4.5, 1]] },
  dl_bank: { name: 'Hầm Ngân Hàng', hw: 4.5, hd: 3.4, enter: [0, 2.5], exit: [0, 3.1], amb: [0.38, 0.38, 0.46, 0.82], sun: [0.8, 0.8, 1, 0.35], cam: [6.2, 9.8], make: BANK, solids: [[0, -3, 9, 0.7], [-0.1, -0.7, 2, 1.1], [3.1, 0.6, 1, 1]], lights: [[0.6, 1.5, -0.7, '#ffb868', 6.5, 2.3], [-3, 2, 1.6, '#a9b4e0', 5, 0.9]] },
  dl_grove: { name: 'Nhà Buôn Sylvalen', hw: 5, hd: 3.8, enter: [0, 2.8], exit: [0, 3.5], amb: [0.4, 0.5, 0.46, 0.85], sun: [0.8, 1, 0.9, 0.45], cam: [6.6, 10.4], make: GROVE, solids: [[0, -0.95, 0.6, 0.5], [-4.2, -2.6, 1.3, 0.9], [4.2, -2.4, 1.3, 0.9], [-0.7, -0.6, 0.7, 0.5]], lights: [[0, 1.7, -0.5, '#d6fff0', 7, 2.3], [0, 2.4, 2.2, '#a9d4b8', 6, 0.9]] },
  dl_clock: { name: 'Gác Đồng Hồ Thương Hội', hw: 4, hd: 3.1, enter: [-0.6, 2.2], exit: [-0.6, 2.8], amb: [0.44, 0.4, 0.42, 0.8], sun: [...W, 0.35], cam: [6, 9.4], make: CLOCK, solids: [[-1.9, -2.7, 4, 0.7], [1.9, -1.2, 2.1, 1.1], [3.4, 0.9, 0.9, 1.2]], lights: [[1.3, 1.6, -1, '#ffbe70', 6, 2.3], [-2, 2.4, -1.6, '#ffd9a0', 5, 0.9]] },
  dl_kids: { name: 'Căn Nhà Ở Xóm Nam', hw: 3.7, hd: 2.9, enter: [1.6, 1.9], exit: [2, 2.5], amb: [0.5, 0.44, 0.42, 0.8], sun: [...W, 0.4], cam: [5.8, 9], make: KIDS, solids: [[-2.5, -2.3, 1.6, 1.1], [2.1, -1.7, 2.2, 1.7], [-0.3, 0.1, 1.4, 0.9], [2.9, 1.3, 0.8, 0.8]], lights: [[-2.3, 1, -1.5, '#ff9a48', 6, 2.2], [1, 1.9, 0.6, '#ffc88a', 5, 0.9]] },
};
