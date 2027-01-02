// Bốn phòng nhỏ của mười chuỗi nhiệm vụ phụ Chương 3: gác quán trà, hang nhện, tiệm lụa, nhà thợ xay.
// Cách dựng: ch2/rooms.js và ch3/rooms.js. Toạ độ tính từ giữa phòng, máy quay nhìn từ +z, sàn phẳng một mặt.
import { model, rocks, shell, shelf } from '../../ch2/rooms.js';
import { sack } from '../../ch4/chains/rooms.js';
import { written } from '../../ch4/rooms.js';
import { IRON } from '../../map/town.js';
import { OLD, SILVER, bloom, bower, drop, leafWin } from '../../sylvalen/wood.js';

const { sin, cos, PI } = Math, W = [1, 0.86, 0.66];
const table = (k, x, z, w, d, h = 0.76, t = 0.85) => { k.box('plank', x, h - 0.07, z, w, 0.07, d, { grain: 1, t }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('beam', x + a * (w / 2 - 0.09), 0, z + b * (d / 2 - 0.09), 0.09, h - 0.07, 0.09, { grain: 1, t: 0.7 }); };
const stool = (k, x, z) => { k.lathe('plank', x, 0.42, z, [[0.2, 0], [0.2, 0.06], [0, 0.06]], { n: 10 }); for (let i = 0; i < 3; i++) k.bar('beam', [x + cos(i * 2.1) * 0.17, 0, z + sin(i * 2.1) * 0.17], [x + cos(i * 2.1) * 0.1, 0.43, z + sin(i * 2.1) * 0.1], 0.025); };
const candle = (k, x, y, z) => { k.lathe('#e8dcc0', x, y, z, [[0.045, 0], [0.045, 0.16], [0, 0.16]], { n: 7 }); k.lump('lamp', x, y + 0.21, z, 0.032, 0.06, 0.032); };
export const cup = (k, x, y, z, full = 1) => { k.lathe('#d9e2d6', x, y, z, [[0.04, 0], [0.085, 0.05], [0.09, 0.11], [0.075, 0.11]], { n: 11 }); if (full) k.lathe('#8a5a2c', x, y + 0.085, z, [[0.076, 0], [0, 0.005]], { n: 11, flat: 1 }); };
const bed = (k, x, z, w, l, c) => { k.box('beam', x, 0, z, w + 0.12, 0.34, l + 0.1, { grain: 1, t: 0.75 }); k.box('#e4dcc8', x, 0.34, z, w, 0.14, l); k.box(c, x + w * 0.16, 0.44, z, w * 0.7, 0.08, l + 0.04); k.box('#efe9da', x - w * 0.4, 0.46, z, w * 0.2, 0.12, l * 0.7); k.box('beam', x - w / 2 - 0.06, 0, z, 0.1, 0.95, l + 0.1, { grain: 1, t: 0.7 }); };

/** Ảnh cưới trên vách: cô dâu Elf và chú rể loài người, vẽ từ năm mươi năm trước. */
const wedding = () => written(1.15, 0.9, 300, 235, (c) => {
  c.fillStyle = '#5d6f58'; c.fillRect(0, 0, 300, 235); c.fillStyle = '#7f9372'; for (let i = 0; i < 40; i++) c.fillRect((i * 67) % 300, (i * 41) % 130, 14, 7);
  const man = (x, hair, robe, tall, long) => { c.fillStyle = robe; c.beginPath(); c.moveTo(x - 34, 235); c.lineTo(x - 22, 128 - tall); c.lineTo(x + 22, 128 - tall); c.lineTo(x + 34, 235); c.fill(); c.fillStyle = hair; c.fillRect(x - 19, 78 - tall, 38, long); c.fillStyle = '#eccbab'; c.fillRect(x - 13, 88 - tall, 26, 32); c.fillStyle = '#2b2320'; c.fillRect(x - 8, 100 - tall, 4, 5); c.fillRect(x + 5, 100 - tall, 4, 5); };
  man(112, '#5a3a24', '#3e4a63', 6, 24); man(184, '#e7cf86', '#efe8d8', 0, 74); c.fillStyle = '#eccbab'; c.fillRect(138, 170, 24, 9); c.strokeStyle = '#c9a75c'; c.lineWidth = 12; c.strokeRect(0, 0, 300, 235);
}, false, true);
/** Gác quán trà Phố Chợ Lá. */
const TEA = () => {
  const o = model((k) => {
    shell(k, 8.8, 6.4, 3, 'plank', 'plaster', 0.72); for (const x of [-4.3, 0.95, 4.3]) bower(k, x, 0, -3.1, 1.2, 2.8, 0.08, OLD); k.box('beam', 0, 2.8, -3.1, 8.8, 0.2, 0.2, { grain: 1, t: 0.65 });
    leafWin(k, 2.5, 1, -3.12, 1, 1.5, {}); leafWin(k, -3.1, 1, -3.12, 0.9, 1.4, {});
    bed(k, -2.7, -1.75, 2, 1.15, '#6d7f8c'); k.box('#5b6f52', -1, 0.004, -0.2, 3.2, 0.02, 2.2); k.box('#73875f', -1, 0.012, -0.2, 2.7, 0.02, 1.7);
    // chiếu trà: bàn thấp, hai cái ghế, một cái đã mòn
    table(k, 0.7, -1.5, 1.1, 0.7, 0.62); stool(k, 0.05, -1.05); stool(k, 1.4, -1.05); candle(k, 1.05, 0.62, -1.7); k.lathe('#6b8f86', 0.42, 0.62, -1.68, [[0.06, 0], [0.13, 0.06], [0.12, 0.15], [0.04, 0.19], [0, 0.22]], { n: 12 }); k.bar('#6b8f86', [0.53, 0.72, -1.68], [0.66, 0.8, -1.68], 0.018);
    // bếp lò nhỏ
    k.box('rock', 3.5, 0, -2.5, 1.2, 0.95, 0.9, { t: 0.8 }); k.box('#17120f', 3.5, 0.2, -2.04, 0.6, 0.45, 0.04); k.fire(3.5, 0.2, -2.1, 0.45); k.box('rock', 3.5, 0.95, -2.7, 0.55, 2, 0.5, { t: 0.72 }); k.lathe(IRON, 3.3, 0.95, -2.35, [[0.13, 0], [0.19, 0.1], [0.14, 0.22], [0, 0.26]], { n: 12 });
    shelf(k, 4.05, 0.5, -PI / 2, false); for (let i = 0; i < 6; i++) k.lathe(['#a77f4a', '#7d9069', '#b59a66'][i % 3], -4 + (i % 3) * 0.34, 0, 1.2 + Math.floor(i / 3) * 0.4, [[0.14, 0], [0.16, 0.22], [0.1, 0.28], [0, 0.28]], { n: 10 });
    for (const e of [-1, 1]) { k.bar('log', [e * 0.75, 0, 2.95], [e * 0.75, 0.8, 2.95], 0.04); k.bar('log', [e * 0.75, 0.8, 2.95], [e * 3.6, 0.8, 2.95], 0.035); } bloom(k, -4, 1.9, -3, 1); drop(k, -0.6, 2.9, -2.4, 0.5, 1); drop(k, 1.8, 2.9, -2.4, 0.4, 1);
  })(); const w = wedding(); w.position.set(-0.55, 1.75, -3.02); o.add(w); return o;
};
/** Hang nhện dưới chân vách đá phía đông. */
const SPIDER = model((k) => {
  shell(k, 13, 10.6, 3.4, 'rock', 'rock', 0.36);
  const edge = []; for (let i = 0; i < 15; i++) edge.push([-6.4 + i * 0.92, 0, -5.2 + (i % 2) * 0.25, 0.8 + (i % 3) * 0.16, 1.7 + (i % 4) * 0.45]); for (const e of [-1, 1]) for (let i = 0; i < 9; i++) edge.push([e * (6.4 + (i % 2) * 0.2), 0, -4.4 + i * 1.1, 0.8, i > 6 ? 0.5 : 1.5 + (i % 3) * 0.4]); rocks(k, edge, 0.4); rocks(k, [[-3.9, 0, -2.9, 0.6, 0.8], [4.3, 0, -1.4, 0.55, 0.6], [-4.4, 0, 2.2, 0.5, 0.45], [3.1, 0, 3.2, 0.4, 0.3]], 0.45);
  const web = (x, y, z, r, ry) => k.at(x, y, z, ry, () => { const p = (i, q) => [cos((i / 9) * PI * 2) * r * q, sin((i / 9) * PI * 2) * r * q * 0.9, 0]; for (let i = 0; i < 9; i++) { k.bar('#cfd3d6', [0, 0, 0], p(i, 1.25), 0.012, { n: 4 }); for (const q of [0.3, 0.55, 0.8, 1]) k.bar('#b9bec3', p(i, q), p(i + 1, q * 0.97), 0.008, { n: 3 }); } });
  web(-4.3, 2, -4.3, 1.5, 0.5); web(4.2, 1.9, -4.2, 1.6, -0.5); web(0.3, 2.4, -4.6, 1.3, 0); web(5.5, 1.6, 0.4, 1.1, -1.2);
  // kén treo, có cái còn nguyên hình người; ổ trứng
  for (const [x, y, z, s] of [[-2.2, 0.9, -4.2, 1], [2.4, 1, -4.3, 0.85], [-5.2, 0.8, -1.6, 0.9], [5, 0.9, -2.6, 1.05]]) { k.bar('#d9dcde', [x, y + 0.5 * s, z], [x, 3.3, z], 0.018); k.lump('#d2d4d2', x, y, z, 0.26 * s, 0.68 * s, 0.24 * s, { rough: 0.12, seed: x * 3 }); k.lump('#c4c7c6', x, y + 0.58 * s, z, 0.17 * s, 0.2 * s, 0.17 * s, { rough: 0.1 }); }
  for (let i = 0; i < 13; i++) k.lump(i % 3 ? '#e2e0d2' : '#cfcbb6', 3.9 + cos(i * 2.4) * 0.16 * Math.sqrt(i), 0.12 + (i < 5 ? 0.2 : 0), -3.2 + sin(i * 2.4) * 0.14 * Math.sqrt(i), 0.17, 0.17, 0.16, { n: 1 });
  for (let i = 0; i < 9; i++) { const a = i * 1.3; k.bar('#d8d2c2', [cos(a) * 2.6, 0.05, sin(a) * 2.2], [cos(a) * 2.6 + sin(i * 4) * 0.35, 0.06, sin(a) * 2.2 + cos(i * 3) * 0.3], 0.028, { n: 5 }); } for (const [x, z] of [[-5, 3.6], [5.4, 3.4], [-5.9, -2.9]]) k.card('nấm sáng', x, 0, z, 0.8, 0.7);
});
const BOLT = ['#5b7fa6', '#8fb39a', '#c9a8b8', '#d8c48c', '#7a6aa0', '#b9c6d0'];
/** Tiệm lụa của bà Nerwen: khung cửi, súc lụa, chum nhuộm. */
const SILK = model((k) => {
  shell(k, 10, 7.2, 3.1, 'plank', 'plaster', 0.76); for (const x of [-4.8, -1.4, 1.8, 4.8]) bower(k, x, 0, -3.5, 1.1, 2.9, 0.08, SILVER); leafWin(k, 0.2, 1, -3.52, 1.1, 1.7, { glass: 'kính trăng', mat: SILVER });
  // giá súc lụa sát vách
  for (const x of [-3.2, 3.3]) { for (const e of [-1, 1]) k.box('beam', x + e * 1.15, 0, -3.2, 0.1, 2.2, 0.5, { grain: 1, t: 0.7 }); for (let i = 0; i < 3; i++) { k.box('plank', x, 0.2 + i * 0.66, -3.2, 2.3, 0.06, 0.5, { grain: 1, t: 0.75 }); for (let j = 0; j < 6; j++) k.bar(BOLT[(i * 2 + j) % 6], [x - 0.92 + j * 0.37, 0.4 + i * 0.66, -3.42], [x - 0.92 + j * 0.37, 0.4 + i * 0.66, -2.96], 0.14, { n: 10 }); } }
  // khung cửi có tấm vải xanh đang dệt dở
  for (const e of [-1, 1]) { k.box('beam', -2.9 + e * 0.85, 0, -0.9, 0.12, 1.7, 0.14, { grain: 1, t: 0.8 }); k.box('beam', -2.9 + e * 0.85, 0.5, -0.3, 0.1, 0.1, 1.3, { grain: 1, t: 0.72 }); } k.bar('log', [-3.8, 1.62, -0.9], [-2, 1.62, -0.9], 0.06); k.bar('log', [-3.8, 0.55, 0.3], [-2, 0.55, 0.3], 0.06); for (let i = 0; i < 15; i++) k.bar('#dfe6ea', [-3.6 + i * 0.1, 1.6, -0.88], [-3.6 + i * 0.1, 0.6, 0.28], 0.007, { n: 3 });
  // quầy, cân bột màu, chum nhuộm
  table(k, 0.6, -1.35, 2.2, 0.85, 0.84); for (let i = 0; i < 5; i++) k.lathe(['#3c6ea8', '#a33a34', '#c79a3a', '#4d7a4a', '#6a4a86'][i], 0 + i * 0.28, 0.84, -1.55, [[0.07, 0], [0.09, 0.05], [0.06, 0.05]], { n: 9 }); candle(k, 1.55, 0.84, -1.2);
  for (const [x, z, c] of [[3.6, -0.6, '#2c5688'], [4.1, 0.7, '#7a2f38']]) { k.lathe('plank', x, 0, z, [[0.5, 0], [0.56, 0.7], [0.5, 0.7], [0.48, 0.6]], { n: 16, t: 0.75 }); k.lathe(c, x, 0.6, z, [[0.49, 0], [0, 0.01]], { n: 16, flat: 1 }); }
  for (let i = 0; i < 4; i++) { const x = -0.9 + i * 0.95; k.box(BOLT[(i + 2) % 6], x, 1.5, -2.9, 0.62, 1.35, 0.03, { rz: sin(i) * 0.03 }); } k.bar('log', [-1.5, 2.86, -2.9], [2.6, 2.86, -2.9], 0.03); stool(k, 0.6, -2.15); stool(k, -2.9, 0.75); drop(k, -1.8, 3, -2, 0.5, 1); drop(k, 2.4, 3, -2, 0.6, 1);
});
/** Nhà thợ xay ở Làng Lúa Vàng: cối đá, lò bánh, cái giường nhỏ còn treo áo trẻ con. */
const MILL = model((k) => {
  shell(k, 9.2, 6.8, 2.9, 'plank', 'castle', 0.72); for (const x of [-4.5, 0, 4.5]) k.box('beam', x, 0, -3.3, 0.2, 2.9, 0.18, { grain: 1, t: 0.65 }); k.box('beam', 0, 2.7, -3.3, 9.2, 0.2, 0.2, { grain: 1, t: 0.65 });
  k.lathe('rock', -2.7, 0, -1.9, [[0.95, 0], [0.95, 0.42], [0.86, 0.46], [0, 0.46]], { n: 20, t: 0.9 }); k.lathe('rock', -2.7, 0.48, -1.9, [[0.82, 0], [0.82, 0.28], [0.16, 0.3], [0.16, 0.18], [0, 0.18]], { n: 20, t: 1.05 }); k.bar('log', [-2.7, 0.7, -1.9], [-2.7, 2.8, -1.9], 0.07); k.bar('log', [-3.5, 0.95, -1.5], [-1.9, 0.95, -2.3], 0.04);
  for (const [x, z] of [[-4.1, -2.7], [-4.1, -2], [-4.15, -0.5]]) { sack(k, x, 0, z, 1, 0.95); } sack(k, -4.1, 0.5, -2.4, 1, 0.9);
  // lò bánh
  k.box('rock', 3.3, 0, -2.6, 1.9, 1.05, 1.3, { t: 0.82 }); k.lathe('rock', 3.3, 1.05, -2.6, [[0.9, 0], [0.82, 0.4], [0.5, 0.72], [0, 0.82]], { n: 16, t: 0.78 }); k.box('#17120f', 3.3, 0.55, -1.94, 0.7, 0.5, 0.04); k.fire(3.3, 0.55, -2, 0.4);
  table(k, 0.7, -1.2, 1.9, 0.95); k.lathe('#efe7d4', 1.2, 0.76, -1.3, [[0.3, 0], [0.12, 0.05], [0, 0.07]], { n: 12 }); candle(k, 0.05, 0.76, -1.45); stool(k, 0.7, -2); stool(k, -0.5, -1); k.box('beam', 1.1, 1.45, -3.1, 1.7, 0.06, 0.3, { grain: 1 }); for (let i = 0; i < 4; i++) k.lathe(['#8a6a44', '#a07c4c'][i % 2], 0.5 + i * 0.4, 1.51, -3.1, [[0.1, 0], [0.13, 0.12], [0.08, 0.2], [0, 0.2]], { n: 9 });
  // giường trẻ con, áo nhỏ treo trên vách, hàng cúc
  bed(k, 3.4, 0.9, 1.25, 0.7, '#8c9a6a'); k.box('beam', 3.3, 1.72, -0.02, 0.02, 0.02, 0.02); k.box('#7f93a3', -1.2, 1.25, -3.14, 0.42, 0.5, 0.05); for (const e of [-1, 1]) k.box('#7f93a3', -1.2 + e * 0.27, 1.45, -3.14, 0.16, 0.34, 0.05, { rz: e * 0.35 }); for (let i = 0; i < 3; i++) k.lump('#e8d8a8', -1.2, 1.33 + i * 0.13, -3.1, 0.022, 0.022, 0.012);
});
export const ROOMSC = {
  elf_tea: { name: 'Gác Quán Trà', hw: 4.4, hd: 3.2, enter: [0, 2.2], exit: [0, 2.7], amb: [...W, 0.6], sun: [1, 0.86, 0.62, 0.5], cam: [5.2, 9.8], make: TEA, solids: [[-2.7, -1.75, 2.1, 1.3], [0.7, -1.5, 1.1, 0.7], [3.5, -2.5, 1.2, 0.9], [4.05, 0.5, 0.5, 1.7]], lights: [[3.4, 1, -1.6, '#ff9a48', 5, 1.5], [0.9, 1.8, -1.2, '#ffd08a', 5, 1.3], [-2.6, 2.2, -1, '#ffe0b0', 5, 0.8]] },
  elf_spider: { name: 'Hang Nhện', hw: 6, hd: 4.6, enter: [0, 3.6], exit: [0, 4.2], amb: [0.5, 0.56, 0.74, 0.5], sun: [0.7, 0.8, 1, 0.35], cam: [6.4, 11.4], make: SPIDER, solids: [[-3.9, -2.9, 1, 0.9], [4, -3.1, 1.2, 1], [4.3, -1.4, 0.9, 0.8]], lights: [[0, 2.6, -1, '#9fb8e0', 8, 1.3], [-4.8, 1, 2.8, '#7fe0c8', 4, 1], [5, 1, 2.8, '#7fe0c8', 4, 1], [3.6, 1.6, -3, '#e6dca0', 3.4, 0.8]] },
  elf_silk: { name: 'Tiệm Lụa', hw: 5, hd: 3.6, enter: [0, 2.6], exit: [0, 3.1], amb: [0.86, 0.88, 0.84, 0.72], sun: [1, 0.95, 0.84, 0.55], cam: [5.4, 10.4], make: SILK, solids: [[-3.2, -3.2, 2.5, 0.6], [3.3, -3.2, 2.5, 0.6], [-2.9, -0.4, 1.9, 1.3], [0.6, -1.35, 2.2, 0.85], [3.6, -0.6, 1.1, 1.1], [4.1, 0.7, 1.1, 1.1]], lights: [[-1.8, 2.2, -1.4, '#ffe2b0', 6, 1.2], [2.2, 2.2, -1.4, '#ffe2b0', 6, 1.2], [0.2, 2.2, -2.8, '#bfeee6', 4, 0.9]] },
  elf_mill: { name: 'Nhà Thợ Xay', hw: 4.6, hd: 3.4, enter: [0, 2.4], exit: [0, 2.9], amb: [...W, 0.62], sun: [1, 0.84, 0.6, 0.5], cam: [5.2, 10], make: MILL, solids: [[-2.7, -1.9, 1.9, 1.7], [-4.1, -1.8, 0.7, 2.6], [3.3, -2.6, 1.9, 1.3], [0.7, -1.2, 1.9, 0.95], [3.4, 0.9, 1.3, 0.8]], lights: [[3.2, 1.3, -1.4, '#ff9a48', 5.5, 1.6], [0.1, 1.7, -1.1, '#ffd08a', 5, 1.2], [-2.7, 2.2, -0.8, '#ffe0b0', 5, 0.7]] },
};
/** Cửa ngoài trời của từng phòng. Phòng ở Sylvalen tính từ tâm thành, nhà thợ xay tính trên bản đồ. */
export const DOORS_C = { elf_tea: [23.5, -32.2], elf_spider: [134, -106], elf_silk: [-25.6, 25.6], elf_mill: { x: 311, z: -45.8 } };
