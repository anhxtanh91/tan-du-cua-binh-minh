// Đạo cụ và đồ ngoài trời của Chương 4.
import { model } from '../ch2/rooms.js';
import { GOLD, IRON } from '../map/town.js';
import { bowl, written } from './rooms.js';

const { sin, cos, PI } = Math;
/** Chữ KAEL khắc trên thẻ và chữ ký trên khế ước là cùng một nét: vẽ bằng cùng một hàm. */
const sign = (c, x, y, k, col) => { c.save(); c.translate(x, y); c.scale(k, k); c.strokeStyle = col; c.lineWidth = 7; c.lineCap = 'round'; const P = [[0, 0, 0, 60], [38, -4, 2, 32], [2, 32, 44, 66], [44, 66, 52, 58], [66, 62, 86, 0], [86, 0, 104, 62], [73, 40, 98, 38], [156, 0, 124, 2], [124, 2, 124, 60], [124, 60, 158, 57], [124, 30, 148, 29], [176, 0, 178, 60], [178, 60, 212, 54]]; for (const [a, b, d, e] of P) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); } c.lineWidth = 2; c.beginPath(); c.moveTo(20, 14); c.lineTo(34, 40); c.moveTo(180, 20); c.lineTo(190, 26); c.stroke(); c.restore(); };
const TAG = () => written(0.42, 0.2, 256, 122, (c) => { c.fillStyle = '#4d4a52'; c.fillRect(0, 0, 256, 122); c.fillStyle = '#6b6771'; c.fillRect(6, 6, 244, 110); c.fillStyle = '#17151d'; c.beginPath(); c.arc(238, 18, 6, 0, 7); c.fill(); sign(c, 22, 30, 0.98, '#17151d'); }, true);
const CONTRACT = () => written(0.95, 1.2, 512, 648, (c) => {
  c.fillStyle = '#cfc09a'; c.fillRect(0, 0, 512, 648); c.fillStyle = 'rgba(70,90,60,.16)'; c.font = 'bold 30px Georgia, serif'; c.save(); c.scale(-1, 1); for (const [i, t] of ['HIỆP ƯỚC BA TỘC', 'Người · Elf · Lùn', 'chung một chợ', 'chung một đèn'].entries()) c.fillText(t, -420, 90 + i * 120); c.restore();      // nét chữ hiệp ước hằn từ mặt trước sang
  c.fillStyle = '#2a1216'; c.font = 'italic 34px Georgia, "Noto Serif", serif'; ['Mỗi đêm một cái.', 'Đổi lại không thứ gì', 'qua được rào.'].forEach((t, i) => c.fillText(t, 60, 150 + i * 62)); c.font = 'italic 24px Georgia, "Noto Serif", serif'; c.fillText('Halric, thị trưởng', 60, 440); sign(c, 236, 520, 1.05, '#17151d');
}, true);
const LIST = () => written(0.5, 1.5, 256, 768, (c) => { c.fillStyle = '#d9ccaa'; c.fillRect(0, 0, 256, 768); c.fillStyle = '#2c2118'; c.font = 'italic 15px Georgia, "Noto Serif", serif'; const l = ['Adela', 'Ithrel', 'Dorgrin', 'Naeris', 'Bofra', 'Ilven', 'Sylmae', 'Hulda', 'Thoric', 'Caelith', 'Marn', 'Joric', 'Orla', 'Tobren', 'Selwyn', 'Lorcan']; for (let i = 0; i < 126; i++) c.fillText(i === 0 ? 'Adela' : i === 125 ? 'Lorcan' : l[(i * i * 3 + i * 7 + 1) % 15], 12 + (i % 3) * 82, 22 + Math.floor(i / 3) * 17.6); }, true);
const hat = (k, x, y, z, s = 1) => { k.lathe('#6f7560', x, y, z, [[0.2 * s, 0], [0.2 * s, 0.025 * s], [0.15 * s, 0.035 * s], [0.145 * s, 0.13 * s], [0.1 * s, 0.21 * s], [0, 0.235 * s]], { n: 12 }); for (const e of [-1, 1]) k.box('#23251f', x + e * 0.15 * s, y + 0.05 * s, z + 0.02, 0.045 * s, 0.13 * s, 0.1 * s, { rz: e * 0.4 }); };
const tent = (k, x, z, r, t) => k.at(x, 0, z, r, () => { for (const e of [-1, 1]) k.bar('log', [e * 0.9, 0, 0], [e * 0.9, 1.15, 0], 0.035); k.bar('log', [-1, 1.15, 0], [1, 1.15, 0], 0.03); k.gable('#6a6152', 0, 0, 0, 2, 1.7, 1.12, { t }); k.box('#544a3c', 0, 0.01, 0, 1.8, 0.05, 0.9); });

export const PIECE4 = {
  'thẻ KAEL': TAG, 'khế ước': CONTRACT, 'danh sách': LIST,
  'bát thừa': model((k) => bowl(k, 0, 0, 0)), 'bát không': model((k) => bowl(k, 0, 0, 0, 0)),
  'đàn': model((k) => { k.lump('#9a6a34', 0, 0, 0, 0.17, 0.2, 0.08, { n: 2 }); k.box('#5a3a1e', 0, 0.12, 0, 0.055, 0.5, 0.045); k.lathe('#2a1a10', 0, 0, 0.075, [[0.05, 0], [0, 0.002]], { n: 10 }); for (const x of [-0.015, 0.01]) k.bar('#e8dcc0', [x, -0.1, 0.085], [x, 0.58, 0.03], 0.004, { n: 4 }); k.box('#4a2e18', 0, 0.6, -0.02, 0.09, 0.13, 0.04, { rx: -0.4 }); }),
  'nhẫn': model((k) => { for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2, b = ((i + 1) / 14) * PI * 2; k.bar(GOLD, [cos(a) * 0.09, 0.02, sin(a) * 0.09], [cos(b) * 0.09, 0.02, sin(b) * 0.09], 0.017, { n: 6 }); } }),
  'mũ Ilven': model((k) => hat(k, 0, 0, 0, 1.15)),
  'giày bé': model((k) => { k.lump('#8a5a34', 0, 0.045, 0.05, 0.05, 0.045, 0.1); k.lathe('#7a4c2a', 0, 0.05, -0.02, [[0.045, 0], [0.05, 0.08], [0.04, 0.08]], { n: 9 }); k.bar('#c9b48a', [-0.04, 0.1, 0.06], [0.04, 0.1, 0.06], 0.008); }),
  'đá ném': model((k) => k.lump('rock', 0, 0, 0, 0.09, 0.07, 0.08, { rough: 0.5 })),
  'cọc trói': model((k) => { k.box('log', 0, 0, 0, 0.26, 2.5, 0.26, { t: 0.7 }); for (const y of [0.85, 1.15]) k.box('#b59a66', 0, y, 0, 0.34, 0.09, 0.34); for (let i = 0; i < 9; i++) k.lump('rock', cos(i * 2.3) * (0.7 + (i % 3) * 0.3), 0.03, sin(i * 2.3) * 0.7 + 0.5, 0.08, 0.06, 0.08, { seed: i, rough: 0.5 }); }),
  'dấu trấn': model((k) => { k.lathe('#5a3a1e', 0, 0.03, 0, [[0.05, 0], [0.035, 0.1], [0.055, 0.2], [0, 0.22]], { n: 12 }); k.lathe(GOLD, 0, 0, 0, [[0.085, 0], [0.085, 0.035], [0, 0.035]], { n: 16 }); }),
  'giấy trấn': model((k) => { k.box('#e6d9b6', 0, 0, 0, 0.42, 0.012, 0.56); for (let i = 0; i < 6; i++) k.box('#4a3b2c', -0.02, 0.0125, -0.2 + i * 0.05, 0.3 - (i % 3) * 0.05, 0.001, 0.012); }),
  'sáp trấn': model((k) => { k.lathe('#a02c22', 0, 0, 0, [[0.075, 0], [0.06, 0.016], [0, 0.012]], { n: 14 }); k.lathe('#c9503f', 0, 0.013, 0, [[0.035, 0], [0, 0.006]], { n: 3 }); }),
  'đèn tượng': model((k) => { k.lathe(GOLD, 0, 0, 0, [[0.12, 0], [0.14, 0.05], [0.06, 0.08]], { n: 8 }); k.lathe('#e8c477', 0, 0.08, 0, [[0.09, 0], [0.12, 0.14], [0.07, 0.28]], { n: 8 }); k.lathe(GOLD, 0, 0.36, 0, [[0.12, 0], [0.05, 0.1], [0, 0.14]], { n: 8 }); }),
  'trại rào': model((k) => {      // trại của người không giấy: hai mảnh bạt, bếp, tay nải
    tent(k, -3, -1.6, 1.85, 0.9); tent(k, 2.9, -1.8, 1.27, 0.8); tent(k, 0.1, -3.4, 1.6, 0.7); for (let i = 0; i < 8; i++) k.lump('rock', cos(i * 0.785) * 0.48, 0.03, sin(i * 0.785) * 0.42, 0.13, 0.1, 0.12, { seed: i, rough: 0.4 }); for (const a of [0.3, 1.4, 2.6]) k.bar('log', [cos(a) * 0.4, 0.05, sin(a) * 0.4], [-cos(a) * 0.3, 0.2, -sin(a) * 0.3], 0.05); k.fire(0, 0.08, 0, 0.6);
    for (const [x, z, s] of [[-1.5, -2.2, 1], [1.6, -2.9, 0.8], [4.2, -0.6, 0.9]]) { k.lump('#5d5040', x, 0.18 * s, z, 0.26 * s, 0.22 * s, 0.2 * s, { rough: 0.3 }); k.lump('#4a3f33', x, 0.4 * s, z, 0.07, 0.07, 0.06); }
  }),
  'tro trại rào': model((k) => { k.lathe('#171412', 0, 0.005, 0, [[0.8, 0], [0, 0.03]], { n: 14, flat: 1 }); for (let i = 0; i < 6; i++) k.bar('#241d18', [cos(i) * 0.5, 0.04, sin(i) * 0.5], [-cos(i) * 0.2, 0.12, -sin(i) * 0.3], 0.05); }),
  'mộ Fergus': model((k) => { k.lump('soil', 0, 0, 0.5, 0.42, 0.18, 0.8, { n: 1, t: 0.8 }); k.box('beam', 0, 0, -0.2, 0.09, 0.95, 0.07, { grain: 1 }); k.box('beam', 0, 0.6, -0.2, 0.5, 0.08, 0.07, { grain: 1 }); k.box('paper', 0, 0.4, -0.15, 0.2, 0.26, 0.012, { rz: 0.1 }); }),
  'sắt vụn': model((k) => { for (let i = 0; i < 46; i++) k.box(['#2a2733', '#17151d', IRON][i % 3], sin(i * 2.4) * 0.17 * Math.sqrt(i), 0.005, cos(i * 2.4) * 0.12 * Math.sqrt(i), 0.05 + (i % 4) * 0.03, 0.015, 0.05, { ry: i }); }),
};
