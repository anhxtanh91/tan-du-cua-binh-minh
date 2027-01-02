// Hai phòng của Chương 3 trong thành Sylvalen: Cung Lá Bạc và Thư Viện Rễ Già. Cách dựng phòng: ch2/rooms.js. Toạ độ tính từ giữa phòng, camera nhìn từ +z.
import { model, shelf } from '../ch2/rooms.js';
import { cutouts } from '../map/town.js';
import '../sylvalen/leafTex.js';
import '../sylvalen/more.js';
import { OLD, PI, SILVER, bloom, bower, crown, drop, leafWin, limb, puff, root, roundWin, trunk } from '../sylvalen/wood.js';

export const LEAFY = ['cụm lá', 'cụm hoa', 'cửa lá', 'kính lá', 'kính trăng', 'kính tròn', 'dây rủ', 'dây hoa', 'dây sáng', 'dương xỉ', 'hoa chuông', 'nấm sáng', 'nấm đỏ', 'hoa rừng', 'cờ lá', 'chữ elf'];
cutouts(LEAFY, { 'kính lá': 0.5, 'kính trăng': 0.8, 'kính tròn': 0.7, 'dây sáng': 1.1, 'hoa chuông': 0.7, 'nấm sáng': 0.8, 'chữ elf': 0.9 });
const { sin, cos } = Math, MOSS = ['#2c4228', '#33502e', '#273c2a'];
/** Nền rêu cỏ: thảm sẫm, các đám rêu và dương xỉ rải ở rìa. */
export function floor(k, hw, hd, seed) {
  k.box('soil', 0, -0.32, 0, hw * 2 + 0.6, 0.3, hd * 2 + 0.6, { t: [0.42, 0.62, 0.4] });
  for (let i = 0; i < 90; i++) { const a = i * 2.4 + seed, q = 0.45 + ((i * 37) % 57) / 100, x = cos(a) * hw * q, z = sin(a) * hd * q; k.lump(MOSS[i % 3], x, -0.05, z, 0.3 + (i % 4) * 0.13, 0.08, 0.24 + (i % 3) * 0.1, { n: 1, rough: 0.3, seed: i }); if (i % 3 === 0 && z < hd * 0.55) k.card(['dương xỉ', 'hoa rừng', 'nấm sáng'][(i / 3) % 3], x * 1.02, 0, z, 0.55, 0.5); }
}
/** Vách bằng thân cây sống ken nhau, hở mặt trước. */
export function wall(k, hw, hd, h, mat, seed) {
  const n = Math.round(hw * 1.5); for (let i = 0; i <= n; i++) { const x = -hw - 0.3 + ((hw * 2 + 0.6) * i) / n; trunk(k, mat, x, -hd - 0.55 - (i % 2) * 0.3, 0.72 + ((i * 7 + seed) % 4) * 0.07, h + (i % 3) * 0.3, { seed: i + seed, top: 0.52, bend: 0.12 }); }
  const m = Math.round(hd * 1.5); for (const e of [-1, 1]) for (let i = 0; i <= m; i++) trunk(k, mat, e * (hw + 0.6 + (i % 2) * 0.24), -hd + (hd * 2 * i) / m, 0.62, i > m - 2 ? 0.8 : h * 0.9, { seed: i * 3 + e + seed, top: 0.5, bend: 0.1 });
}

const THRONE = model((k) => {
  const hw = 6.5, hd = 4.6; floor(k, hw, hd, 1); wall(k, hw, hd, 4.4, SILVER, 2);
  // lối đi lá bạc dẫn tới ngai
  for (let i = 0; i < 26; i++) k.lump(['#aebcc0', '#8fa3a6', '#c6d2d2'][i % 3], sin(i * 5.1) * 0.85, 0.005, 4.3 - i * 0.26, 0.2, 0.02, 0.12, { n: 1, ry: i });
  // bệ và ngai mọc từ rễ
  k.lathe('vòng gỗ', 0, 0, -3.4, [[2.3, 0], [2.2, 0.14], [1.75, 0.16], [1.7, 0.3], [0, 0.3]], { n: 22, t: [0.8, 0.86, 0.72] });
  k.box(SILVER, 0, 0.3, -3.75, 1.25, 0.5, 0.8); for (const e of [-1, 1]) { limb(k, SILVER, [[e * 0.8, 0.2, -3.4, 0.2], [e * 0.82, 0.95, -3.35, 0.13], [e * 0.72, 1.15, -3.7, 0.11], [e * 0.6, 2.1, -4.1, 0.13], [e * 0.95, 3.2, -4.15, 0.09], [e * 1.7, 3.9, -4.1, 0.04]], { n: 8, damp: false }); limb(k, SILVER, [[e * 0.4, 0.6, -4.15, 0.16], [e * 0.34, 1.8, -4.2, 0.12], [e * 0.1, 2.9, -4.2, 0.08], [e * 0.5, 3.7, -4.15, 0.035]], { n: 7, damp: false }); root(k, SILVER, e * 1.1, -3.4, e > 0 ? 0.5 : PI - 0.5, 2.4, 0.24, e + 3); }
  k.box('lụa trăng', 0, 0.78, -3.72, 1.05, 0.08, 0.7); k.box('lụa trăng', 0, 0.85, -4.08, 1, 1.5, 0.08);
  roundWin(k, 0, 3.55, -4.05, 1.3); crown(k, 0, 4.5, -4.3, 3.2, 0.7, 12, 3, { size: 0.8 });
  for (const e of [-1, 1]) { leafWin(k, e * 2.9, 1.1, -4.3, 0.95, 2, { glass: 'kính trăng', mat: SILVER }); leafWin(k, e * 4.7, 1.1, -4.3, 0.95, 2, { glass: 'kính trăng', mat: SILVER }); k.card('cờ lá', e * 3.8, 1.2, -4.15, 0.6, 1.9); bloom(k, e * 1.7, 1.5, -4.0, 1.2); for (const z of [-2.8, 0.2]) { trunk(k, SILVER, e * 5.75, z, 0.34, 4.6, { seed: z + 5, top: 0.26 }); bloom(k, e * 5.3, 1.6, z + 0.2, 1); } drop(k, e * 2, 4, -2.4, 0.8); drop(k, e * 3.9, 4.1, -1, 1.1); }
  puff(k, -5.6, 4.2, -2.6, 2.4, 0.8); puff(k, 5.6, 4.3, -2.6, 2.4, 0.75);
  k.box('vòng gỗ', 0, -0.02, 4.4, 2.2, 0.06, 0.5, { t: 1.1 });
});

const LIBRARY = model((k) => {
  const hw = 5.6, hd = 4.1; floor(k, hw, hd, 4); wall(k, hw, hd, 4.2, OLD, 5);
  for (const x of [-4.4, -2.4, 2.4, 4.4]) shelf(k, x, -3.55, 0); shelf(k, -5.1, -1.2, PI / 2); shelf(k, -5.1, 1, PI / 2, false); shelf(k, 5.1, -1.2, -PI / 2, false); shelf(k, 5.1, 1, -PI / 2);
  // rễ già trồi giữa phòng làm bàn đọc
  k.lathe(OLD, 0.2, 0, -2.1, [[1.15, 0], [0.9, 0.25], [0.78, 0.7], [0.95, 0.86], [0, 0.88]], { n: 14 }); k.lathe('vòng gỗ', 0.2, 0.88, -2.1, [[0.92, 0], [0, 0.01]], { n: 14, flat: 1 });
  for (let i = 0; i < 6; i++) root(k, OLD, 0.2, -2.1, i * 1.05 + 0.3, 2.1 + (i % 3) * 0.4, 0.2, i + 2);
  k.box('#e8dfc4', 0.02, 0.9, -2, 0.36, 0.05, 0.46, { ry: 0.1, rz: 0.06 }); k.box('#ddd2b2', 0.39, 0.9, -2, 0.36, 0.05, 0.46, { ry: 0.1, rz: -0.06 }); k.card('chữ elf', 0.2, 1.3, -3.6, 1.6, 1.3);
  limb(k, OLD, [[-0.6, 0, -3.7, 0.5], [-0.3, 1.8, -3.9, 0.42], [0.4, 3.2, -3.7, 0.36], [2.4, 4.1, -3, 0.24], [4.6, 4, -2, 0.12]], { n: 10, damp: false }); roundWin(k, 0.2, 3.1, -3.5, 1);
  for (const [x, y, z, l] of [[-3, 4, -2, 1.2], [-1.4, 4.1, -1.6, 0.8], [1.9, 4, -2, 1], [3.6, 4, -1.4, 1.3]]) drop(k, x, y, z, l, 1);
  for (const [x, z, n] of [[-3.7, 2.4, 5], [3.9, 2.3, 4], [2.4, -2.6, 6], [-3.2, -2.5, 3]]) for (let i = 0; i < n; i++) k.box(['#5a2f2a', '#3b4a3c', '#6d5a34', '#33405a'][(i + n) % 4], x, i * 0.11, z, 0.46, 0.1, 0.34, { ry: i * 0.5 + n });
  bower(k, 0, 0, 3.9, 1.9, 0.4, 0.08); bloom(k, -1.7, 1.2, -3.5, 1.1); bloom(k, 2.1, 1.3, -3.4, 1.1);
});
export const ROOMS3 = {
  elf_throne: { name: 'Cung Lá Bạc', hw: 6.5, hd: 4.6, enter: [0, 3.5], exit: [0, 4], amb: [0.42, 0.6, 0.68, 0.5], sun: [0.72, 0.9, 1, 0.4], cam: [7.2, 11.6], make: THRONE, solids: [[0, -3.7, 2.6, 1.5], [-5.75, -2.8, 0.7, 0.7], [5.75, -2.8, 0.7, 0.7], [-5.75, 0.2, 0.7, 0.7], [5.75, 0.2, 0.7, 0.7]], lights: [[0, 3, -2.6, '#bfeee6', 7, 1.7], [-4.6, 2, -1.4, '#8fdccb', 5, 1.1], [4.6, 2, -1.4, '#8fdccb', 5, 1.1], [0, 2.6, 2.4, '#cfe6f2', 6, 0.7]] },
  elf_library: { name: 'Thư Viện Rễ Già', hw: 5.6, hd: 4.1, enter: [0, 3.1], exit: [0, 3.6], amb: [0.6, 0.58, 0.46, 0.75], sun: [1, 0.88, 0.66, 0.5], cam: [6.8, 11], make: LIBRARY, solids: [[0.2, -2.1, 1.9, 1.7], [0, -3.6, 10.6, 0.7], [-5.1, 0, 0.7, 4], [5.1, 0, 0.7, 4], [-3.7, 2.4, 0.5, 0.5], [3.9, 2.3, 0.5, 0.5]], lights: [[-2.2, 2.4, -1.6, '#ffd08a', 5.5, 1.5], [2.8, 2.4, -1.6, '#ffd08a', 5.5, 1.5], [0.2, 2.2, -2.6, '#a8f0dc', 4, 1.1], [0, 2.4, 2.2, '#ffdca8', 5, 0.7]] },
  // trận giữ cầu: chỉ lấy tên, chỗ đứng và máy quay ở đây, cảnh và tường chắn do battle.js, arena.js dựng
  root_bridge: { name: 'Cầu Rễ Bạc', hw: 4, hd: 10, enter: [0, 9], exit: [0, 9], amb: [0.42, 0.55, 0.78, 0.9], sun: [0.62, 0.78, 1, 0.9], cam: [4.5, 14.4], make: model(() => {}), solids: [], lights: [[-4.2, 1.6, 6, '#9ff4e0', 6, 1.4], [4.2, 1.6, 1, '#9ff4e0', 6, 1.4], [-4.2, 1.6, -7, '#9ff4e0', 6, 1.2], [0, 3, 15, '#bfeee6', 9, 1.2], [0, 4, -36, '#ff9a48', 16, 2.4]] },
};
