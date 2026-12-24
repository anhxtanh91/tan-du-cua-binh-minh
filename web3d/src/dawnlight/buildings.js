// Mẫu nhà của trấn Dawnlight: lấy nhà phố, dinh thự, công trình của thành phố rồi phủ lớp tàn tạ (worn.js); thêm nhà buôn Elf, nhà buôn Dwarf,
// đài tượng ba tộc ở quảng trường và đồ đường phố cũ hỏng. Hậu tố ' cũ' là còn người ở, ' hoang' là bỏ không.
import { statue } from './statue.js';
import { IRON } from '../map/town.js';
import { HOMES, SHOPS, hip, rnd, sign } from '../city/homes.js';
import { LANDMARKS, PROPS } from '../city/landmarks.js';
import { GARDEN } from '../city/garden.js';
import { DETAILS } from './detail.js';
import { worn } from './worn.js';

const PI = Math.PI, HALF = PI / 2;
const DEPTH = (id) => (id.startsWith('dinh thự') ? 6.2 : /^(phố [789])$/.test(id) ? 4.1 : 4.7);
export const TOWN = {};
const from = (T, id, name, o = {}) => { const [w, d, fn, kind] = T[id]; TOWN[name] = [w, d, worn(fn, { size: [w - 0.4, o.deep ?? DEPTH(id)], ...o }), o.empty ? 'hoang' : kind]; };
let sd = 1;
for (const id of ['nhà thợ 1', 'nhà thợ 2', 'nhà thợ 3', 'nhà thợ 4', 'nhà thợ 5', 'phố 1', 'phố 2', 'phố 3', 'phố 4', 'phố 5', 'phố 6', 'phố 7', 'phố 8', 'phố 9', 'dinh thự 1', 'dinh thự 2', 'dinh thự 3']) { from(HOMES, id, id + ' cũ', { seed: ++sd }); from(HOMES, id, id + ' hoang', { seed: ++sd, empty: true }); }
/** Cửa hiệu còn mở, và những cửa hiệu xa xỉ đã đóng vì hết khách. */
for (const [id, open, shut] of [['tiệm thuốc', 'Tiệm Thuốc|Rêu Xanh', null], ['tiệm bánh', 'Lò Bánh|Bà Odile', null], ['tạp hoá', 'Tạp Hoá|Đồ Cũ', null], ['cầm đồ', 'Tiệm Cầm Đồ', null], ['tiệm may', 'Vá May', 'Lụa Sylvalen'], ['kim hoàn', null, 'Kim Hoàn'], ['hương liệu', null, 'Hương Liệu|Phương Xa'], ['hiệu sách', null, 'Hiệu Sách']]) {
  if (open) from(SHOPS, id, id + ' cũ', { seed: ++sd, text: open });
  if (shut) from(SHOPS, id, id + ' hoang', { seed: ++sd, empty: true, text: shut });
}
for (const [id, name, text, empty, deep] of [
  ['thương hội', 'thương hội', 'Thương Hội Dawnlight', true, 7.8], ['học viện', 'toà thị chính', 'Toà Thị Chính', false, 8], ['ngân hàng', 'ngân hàng', null, true, 9], ['nhà hát', 'nhà hát', 'Nhà Hát Ba Ngả', true, 9],
  ['tế bần', 'nhà nguyện', 'Nhà Nguyện', false, 8], ['vệ binh', 'đồn vệ binh', 'Đồn Vệ Binh', false, 7], ['trọ lữ khách', 'trọ', 'Quán Trọ|Ba Ngả', false, 5.4], ['rượu cá voi', 'quán rượu', 'Quán|Bánh Xe Gãy', false, 5.6],
  ['rèn hoàng gia', 'lò rèn', 'Lò Rèn', false, 5.2], ['chuồng ngựa', 'chuồng ngựa', 'Trạm Ngựa', false, 5], ['kho 1', 'kho lông thú', 'Kho Lông Thú', true, 8], ['kho 2', 'kho quặng', 'Kho Quặng', true, 8], ['kho 3', 'kho chung', 'Kho Chung', false, 8],
]) from(LANDMARKS, id, name, { seed: ++sd, text, empty, deep });

/** Nhà buôn của người Elf: tường trắng cong, vòm đồng xanh, cửa hình lá; niêm phong từ ngày rừng Sylvalen khép lối. */
function elfHouse(k) {
  const w = 11, d = 6.4, f = d / 2, H = 5.2, leafArch = (x, y, z, W, h, mat) => { const p = [[-W / 2, 0], [W / 2, 0], [W / 2, h * 0.55]]; for (let i = 1; i < 8; i++) { const t = i / 8; p.push([W / 2 * (1 - t ** 1.7), h * (0.55 + 0.45 * t)]); } p.push([0, h]); for (let i = 7; i > 0; i--) { const t = i / 8; p.push([-W / 2 * (1 - t ** 1.7), h * (0.55 + 0.45 * t)]); } p.push([-W / 2, h * 0.55]); k.slab(mat, p, z, 0.08, { x, y }); };
  k.box('white', 0, 0, 0, w, H, d); k.box('sandstone', 0, 0, 0, w + 0.3, 0.5, d + 0.3); k.cornice('copper', 2.75, w, d, 0.18, 0.12); k.cornice('white', H - 0.1, w, d, 0.3, 0.28);
  hip(k, 'copper', 0, H + 0.1, 0, w + 0.9, d + 0.9, 2, 1.3);
  k.lathe('white', 0, H + 0.6, 0.4, [[1.9, 0], [1.8, 2], [2.1, 2.3]], { n: 16 }); k.lathe('copper', 0, H + 2.9, 0.4, [[2.2, 0], [2.1, 0.7], [1.5, 1.7], [0.7, 2.6], [0.14, 4], [0, 4.3]], { n: 16 });
  for (const a of [-0.8, 0, 0.8]) k.at(0, 0, 0.4, a, () => leafArch(0, H + 0.95, 1.78, 0.7, 1.4, 'dark'));
  for (const x of [-4.2, -2.5, 2.5, 4.2]) { leafArch(x, 0.75, f, 1.15, 1.75, 'white'); leafArch(x, 0.82, f + 0.05, 0.85, 1.5, 'dark'); leafArch(x, 3.2, f, 1, 1.6, 'white'); leafArch(x, 3.28, f + 0.05, 0.72, 1.32, 'dark'); if (x < 0) for (const y of [1.2, 1.75]) k.box('greyplank', x, y, f + 0.18, 1.3, 0.17, 0.05, { grain: 1, rz: 0.1 * Math.sin(x * 9 + y) }); }
  for (const x of [-5.3, -1.5, 1.5, 5.3]) { k.rod('white', x, 0.4, f + 0.12, 0.17, H - 0.5, { top: 0.13, n: 8 }); k.lump('copper', x, H - 0.35, f + 0.16, 0.26, 0.2, 0.24); }
  for (let i = 0; i < 3; i++) k.box('sandstone', 0, 0, f + 0.6, 3 + i * 0.5, 0.42 - i * 0.14, 1 + i * 0.45);
  leafArch(0, 0.4, f + 0.02, 2.1, 3, 'white'); k.doorAt = 0; leafArch(0, 0.42, f + 0.1, 1.65, 2.55, 'doorwood'); for (const [y, q] of [[1, 0.13], [1.6, -0.16], [2.1, 0.08]]) k.box('greyplank', 0, y, f + 0.24, 2, 0.19, 0.06, { grain: 1, rz: q });
  k.box('notice', 0.35, 1.3, f + 0.3, 0.5, 0.36, 0.02); sign(k, 'Nhà Buôn|Sylvalen', 0, 3.45, f + 0.2, 2.5, 0.95);
  k.card('ivy', -4.7, 0, f + 0.24, 2.2, 4.8); k.card('ivy', -3.1, 0, f + 0.27, 1.5, 3, { t: 1.15 }); k.card('ivy', 4.7, 0, f + 0.24, 2, 4.2, { t: 1.08 }); k.card('ivy', 3.2, 2.9, f + 0.3, 1.4, 2.2);
}
/** Nhà buôn của người Dwarf: khối đá thấp bè, mái đá giật cấp, cửa tròn thép khoá xích. */
function dwarfHall(k) {
  const w = 11, d = 7, f = d / 2;
  k.box('bigblock', 0, 0, 0, w, 3.9, d, { t: 1.05 }); k.box('rock', 0, 0, 0, w + 0.6, 0.9, d + 0.6, { t: 0.75 }); k.box('rock', 0, 3.7, 0, w + 0.5, 0.45, d + 0.5, { t: 0.9 });
  k.box('bigblock', 0, 4.1, -0.2, w - 1.8, 1.1, d - 1.6, { t: 0.95 }); k.box('rock', 0, 5.1, -0.2, w - 1.4, 0.3, d - 1.2, { t: 0.85 }); k.box('bigblock', 0, 5.4, -0.3, w - 5, 0.9, d - 3.2); k.box('rock', 0, 6.2, -0.3, w - 4.6, 0.26, d - 2.8, { t: 0.85 });
  for (const s of [-1, 1]) for (const x of [2.35, 5.2]) { k.box('bigblock', s * x, 0, f + 0.3, 1, 3.8, 0.9, { t: 0.92 }); k.box('rock', s * x, 3.5, f + 0.32, 1.25, 0.5, 1.1); k.box(IRON, s * x, 2.5, f + 0.78, 0.7, 0.7, 0.05); k.box('copper', s * x, 2.66, f + 0.82, 0.38, 0.38, 0.03, { rz: 0.785 }); }
  for (const s of [-1, 1]) { k.box('dark', s * 3.8, 1.4, f + 0.02, 1.2, 0.85, 0.05); for (let i = 0; i < 4; i++) k.box(IRON, s * 3.8 - 0.45 + i * 0.3, 1.4, f + 0.07, 0.07, 0.85, 0.05); k.box('rock', s * 3.8, 2.25, f + 0.1, 1.6, 0.26, 0.24); k.box('rock', s * 3.8, 1.2, f + 0.1, 1.6, 0.2, 0.24); }
  // cửa tròn viền đá, đai thép, xích khoá chéo
  k.doorAt = 0; k.at(0, 1.45, f, 0, () => { for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; k.box('rock', Math.cos(a) * 1.42, Math.sin(a) * 1.42 - 0.28, 0.12, 0.42, 0.56, 0.32, { rz: a, t: 0.85 + (i % 3) * 0.1 }); } const g = Array.from({ length: 18 }, (_, i) => [Math.cos((i / 18) * PI * 2) * 1.24, Math.sin((i / 18) * PI * 2) * 1.24]); k.slab(IRON, g, 0.02, 0.12); for (const a of [0, PI / 3, -PI / 3]) k.box('copper', 0, -0.09, 0.17, 2.2, 0.18, 0.06, { rz: a, t: 0.8 }); k.lump('copper', 0, 0, 0.22, 0.26, 0.26, 0.12); });
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const t = i / 11 - 0.5; k.lathe('#7d8088', t * 2.9, 1.5 + s * t * 1.7, f + 0.36, [[0.05, 0], [0.09, 0.03], [0.05, 0.07]], { n: 6 }); }
  sign(k, 'Nhà Buôn|Khaz-Rûn', 0, 3.02, f + 0.42, 2.7, 0.95); k.box('rock', 3.6, 4.1, -1.6, 1.1, 2.9, 1.1, { t: 0.8 }); k.crate(-4.2, 0, f + 1.1, 0.7, 0.3); k.card('ivy', 4.6, 0, f + 0.8, 1.5, 2.6);
}
Object.assign(TOWN, { 'nhà buôn elf': [11.6, 7.4, elfHouse, 'hoang'], 'nhà buôn dwarf': [11.6, 8, dwarfHall, 'hoang'] });

/** Đài phun Ba Tộc: bể cạn đầy lá, trên bệ là ba người ký hiệp ước mở chợ (tools/statues); tay nâng đèn của tượng Elf đã gãy, chiếc đèn nằm dưới bể. */
function fountain(k) {
  const M = 'ashlar', R = 4.1, T = [0.56, 0.55, 0.52], D = 'đá tượng', V = [0.44, 0.43, 0.39], B = [0.4, 0.38, 0.24];
  k.lathe(M, 0, 0, 0, [[R + 0.7, 0], [R + 0.7, 0.18], [R + 0.25, 0.18], [R + 0.25, 0.7], [R + 0.4, 0.78], [R + 0.4, 0.92], [R - 0.2, 0.92], [R - 0.2, 0.3], [0, 0.3]], { n: 24 });
  // thành bể: trụ con và ô lõm có hoa văn quanh vòng
  for (let i = 0; i < 24; i++) k.at(0, 0, 0, ((i + 0.5) / 24) * PI * 2, () => { k.box(D, 0, 0.26, R + 0.235, 0.66, 0.4, 0.05, { t: V.map((v) => v * 0.8) }); if (i % 2) for (const q of [-0.2, 0, 0.2]) k.lathe(D, q, 0.3, R + 0.28, [[0.075, 0], [0.045, 0.1], [0.08, 0.2], [0.05, 0.32]], { n: 8, t: V }); else { k.box(D, 0, 0.35, R + 0.25, 0.24, 0.24, 0.05, { rz: PI / 4, t: V }); k.lump(D, 0, 0.47, R + 0.28, 0.07, 0.07, 0.04, { n: 2, t: B }); } });
  for (let i = 0; i < 12; i++) k.at(0, 0, 0, (i / 12) * PI * 2, () => { k.box(D, 0, 0.18, R + 0.27, 0.26, 0.62, 0.16, { t: V }); k.box(D, 0, 0.92, R + 0.1, 0.34, 0.06, 0.66, { t: V }); });
  k.rod('soil', 0, 0.28, 0, R - 0.22, 0.05, { n: 24 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 2.35 + rnd(i) * 1.35; k.lump(['lawnedge', 'driftwood', 'rock'][i % 3], Math.sin(a) * q, 0.33, Math.cos(a) * q, 0.14 + rnd(i * 3) * 0.22, 0.05, 0.16, { rough: 0.5, seed: i }); }
  // bệ: chân tròn hai bậc, thân có cột ốp và ô lõm, vành đấu nhô ra
  k.lathe(D, 0, 0.3, 0, [[2.15, 0], [2.15, 0.16], [1.95, 0.2], [1.95, 0.34], [1.82, 0.4], [1.7, 0.42], [1.62, 0.52], [1.62, 1.42], [1.72, 1.48], [1.78, 1.58], [1.96, 1.64], [1.96, 1.8], [1.84, 1.86], [1.84, 1.92], [0, 1.92]], { n: 36, t: V });
  for (let i = 0; i < 36; i++) k.at(0, 0, 0, (i / 36) * PI * 2, () => k.box(D, 0, 1.79, 1.76, 0.13, 0.1, 0.14, { t: V.map((v) => v * (i % 2 ? 1.02 : 0.95)) }));
  for (let i = 0; i < 6; i++) {
    k.at(0, 0, 0, ((i + 0.5) / 6) * PI * 2, () => { k.box(D, 0, 0.74, 1.6, 0.34, 0.12, 0.2, { t: V }); for (const q of [-0.09, 0, 0.09]) k.rod(D, q, 0.84, 1.66, 0.042, 0.72, { n: 8, t: V }); k.box(D, 0, 1.56, 1.6, 0.36, 0.14, 0.22, { t: V }); });
    k.at(0, 0, 0, (i / 6) * PI * 2, () => { k.box(D, 0, 0.8, 1.58, 0.86, 0.86, 0.06, { t: V.map((v) => v * 0.6) }); for (const s of [-1, 1]) { k.box(D, 0, s > 0 ? 1.6 : 0.8, 1.61, 0.94, 0.07, 0.08, { t: V }); k.box(D, s * 0.44, 0.8, 1.6, 0.07, 0.86, 0.08, { t: V }); }
      if (i % 2) k.card('huy hiệu', 0, 0.94, 1.63, 0.52, 0.6); else k.at(0, 1.22, 1.6, 0, () => { statue(k, 'lion', T); k.rod('dark', 0, -0.14, 0.26, 0.03, 0.05, { n: 8 }); }); });
  }
  k.at(-0.82, 2.21, -0.42, -0.14, () => statue(k, 'human', T)); k.at(0.86, 2.21, -0.42, 0.14, () => statue(k, 'elf', T)); k.at(0, 2.21, 0.72, 0, () => statue(k, 'dwarf', T));
  // cây đèn rơi cùng bàn tay gãy, mảnh vỡ
  k.at(2.75, 0.5, 1.75, 0.7, () => k.turn(1.15, () => { k.lathe(D, 0, -0.35, 0, [[0.2, 0], [0.2, 0.06], [0.15, 0.09]], { n: 6, t: B }); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; k.bar(D, [Math.sin(a) * 0.16, -0.28, Math.cos(a) * 0.16], [Math.sin(a) * 0.16, 0.1, Math.cos(a) * 0.16], 0.02, { t: B }); } k.lathe(D, 0, 0.1, 0, [[0.21, 0], [0.16, 0.1], [0.05, 0.2], [0.03, 0.26]], { n: 6, t: B }); k.lump('crystal', 0, -0.1, 0, 0.08, 0.13, 0.08, { t: 0.6 }); k.bar(D, [0, 0.36, 0], [0.05, 0.72, 0], 0.06, { t: V, n: 8 }); k.lump(D, 0, 0.36, 0, 0.08, 0.07, 0.07, { t: V, n: 2 }); }));
  for (const [x, z, s] of [[2.2, 2.3, 0.14], [3.1, 1.2, 0.1], [-2.6, 1.9, 0.16], [-2.95, 1.5, 0.09]]) k.lump('rock', x, 0.36, z, s, s * 0.7, s * 0.9, { rough: 0.7, seed: x });
  k.card('ivy', -1.12, 0.32, 1.72, 0.9, 1.5, { ry: -0.6 }); k.card('ivy', 1.3, 0.3, 1.6, 0.75, 1.2, { t: 1.12, ry: 0.7 });
}
/** Sạp chợ bỏ không: khung còn, mái vải rách, mặt quầy trống. */
const bareStall = (rag, seed) => (k) => {
  for (const x of [-1.3, 1.3]) for (const z of [-0.6, 0.6]) k.rod('beam', x, 0, z, 0.06, z < 0 ? 2.5 : 2.1); k.box('plank', 0, 0.78, 0.35, 2.7, 0.08, 0.75, { grain: 1, t: 0.9 }); k.box('greyplank', 0, 0.1, 0.68, 2.6, 0.66, 0.06, { grain: 1 });
  k.card(rag, 0.1, 1.62, 0.02, 2.7, 1.45, { rx: -HALF + 0.32 }); k.card(rag, 0.4, 1.45, 0.72, 1.6, 0.62); k.box('beam', 0, 2.06, 0.62, 2.8, 0.08, 0.08, { grain: 1 }); k.box('beam', 0, 2.46, -0.6, 2.8, 0.08, 0.08, { grain: 1 });
  if (seed % 2) { k.crate(-0.8, 0, -0.3, 0.5, 0.2); k.sack(0.7, 0, -0.4, 0.8); } k.card('ivy', 1.25, 0, 0.72, 0.6, 1.4);
};
const brokenStall = (k) => { k.at(0, 0, 0, 0, () => k.turn(0.16, () => { k.box('plank', 0, 0.42, 0.2, 2.6, 0.07, 0.7, { grain: 1 }); k.box('greyplank', 0.1, 0.05, 0.5, 2.3, 0.4, 0.05, { grain: 1 }); })); k.rod('beam', -1.3, 0, -0.5, 0.06, 2.2); k.bar('beam', [1.3, 0, -0.5], [0.5, 1.5, 0.1], 0.06); k.bar('beam', [-1.3, 2.1, -0.5], [1.1, 0.7, 0.3], 0.05); k.card('rách nâu', -0.2, 0.62, 0.4, 2, 1, { rz: -0.4 }); for (let i = 0; i < 5; i++) k.box('greyplank', -0.9 + i * 0.45, 0.02 + i * 0.01, 0.95, 0.9, 0.05, 0.16, { ry: rnd(i) * 2 }); };
/** Xe hàng gãy trục bỏ lại, bánh rơi, thùng lăn lóc. */
const brokenWagon = (k) => {
  k.at(0, 0, 0, 0, () => k.turn(-0.17, () => { k.box('plank', 0, 0.55, 0, 3, 0.1, 1.4, { grain: 1, t: 0.8 }); for (const s of [-1, 1]) { k.box('greyplank', 0, 0.65, s * 0.7, 3, 0.42, 0.06, { grain: 1 }); for (const q of [-1.4, 0, 1.4]) k.box('beam', q, 0.5, s * 0.74, 0.1, 0.66, 0.07, { grain: 1 }); } k.wheel(-0.95, 0.52, 0.86, 0.52); k.wheel(-0.95, 0.52, -0.86, 0.52); for (const q of [-1.35, -0.3]) for (let i = 0; i < 8; i++) { const a = (i / 8) * PI, b = ((i + 1) / 8) * PI; k.bar('driftwood', [q, 1.05 + Math.sin(a) * 1.05, Math.cos(a) * 0.72], [q, 1.05 + Math.sin(b) * 1.05, Math.cos(b) * 0.72], 0.035, { n: 4 }); } k.card('rách nâu', -0.8, 1.1, 0.74, 1.3, 0.95); }));
  k.at(1.5, 0.08, 1.05, 0, () => { k.lathe('beam', 0, 0, 0, [[0.42, 0], [0.54, 0], [0.54, 0.1], [0.42, 0.1]], { n: 14 }); for (let i = 0; i < 3; i++) k.box('plank', 0, 0.02, 0, 0.9, 0.05, 0.07, { ry: (i / 3) * PI }); }); k.bar('beam', [1.4, 0.3, 0.4], [2.7, 0.08, 0.5], 0.05); k.barrel(-2.1, 0.5, 0.85); k.card('ivy', 0.3, 0, 0.84, 1, 0.9);
};
/** Cột đèn sắt đã nghiêng, chao đèn vỡ, không còn thắp. */
const deadLamp = (k) => k.turn(0.09, () => { k.lathe(IRON, 0, 0, 0, [[0.24, 0], [0.22, 0.22], [0.12, 0.34], [0.07, 0.6]], { n: 8 }); k.rod(IRON, 0, 0.5, 0, 0.06, 2.5, { top: 0.045 }); k.bar(IRON, [-0.3, 2.75, 0], [0.3, 2.68, 0], 0.025); k.box(IRON, 0, 3, 0, 0.3, 0.05, 0.3); for (const a of [-1, 1]) k.box(IRON, a * 0.13, 3.05, 0.1, 0.03, 0.42, 0.03); k.rod(IRON, 0.05, 3.45, 0, 0.22, 0.2, { top: 0.03, n: 4 }); k.card('ivy', 0, 0, 0.1, 0.6, 1.6); });
/** Thanh chắn của đội tuần: hai cọc, xà sơn trắng đỏ, biển cấm. */
const barrier = (k) => { for (const s of [-1, 1]) { k.box('beam', s * 3, 0, 0, 0.32, 1.5, 0.32, { grain: 1 }); k.lump('rock', s * 3.2, 0.1, 0.2, 0.34, 0.22, 0.28, { rough: 0.5 }); } for (let i = 0; i < 10; i++) k.box('plank', -2.7 + i * 0.6, 1.02, 0.02, 0.6, 0.2, 0.16, { t: i % 2 ? [1.7, 0.6, 0.5] : [1.9, 1.95, 2] }); k.box('rock', -3.6, 0.9, 0, 0.6, 0.5, 0.5, { t: 0.7 }); k.box('beam', -3.1, 1.05, 0, 1.2, 0.14, 0.14, { grain: 1 }); sign(k, 'Trạm Kiểm Soát', 1, 1.35, 0.1, 2.1, 0.6); };
const booth = (k) => { k.box('plank', 0, 0, 0, 1.7, 2.3, 1.6, { grain: 1, t: 0.85 }); k.box('dark', 0, 0.1, 0.81, 0.85, 1.85, 0.03); for (const s of [-1, 1]) k.box('beam', s * 0.8, 0, 0.8, 0.16, 2.3, 0.14, { grain: 1 }); hip(k, 'roof', 0, 2.3, 0, 2.3, 2.2, 1.1); k.lantern(0.65, 1.5, 0.84); };
/** Bảng gỗ đón khách thời thịnh, chữ đã bạc. */
const welcome = (k) => { for (const s of [-1, 1]) { k.box('beam', s * 2.1, -0.1, 0, 0.3, 3.5, 0.3, { grain: 1 }); k.lump('rock', s * 2.1, 0.1, 0.1, 0.4, 0.25, 0.35, { rough: 0.5 }); } k.at(0, 0, 0, 0, () => k.turn(0.035, () => { k.box('beam', 0, 1.5, 0, 4.5, 1.6, 0.12, { grain: 1, t: 0.85 }); k.card('biển:Dawnlight|Nơi Ba Ngả Gặp Nhau', 0, 1.56, 0.08, 4.3, 1.45); })); k.gable('roof', 0, 3.3, 0, 1, 4.6, 0.5, { over: 0.15, ends: 0.1 }); k.card('ivy', -2.05, 0, 0.2, 0.9, 2.5); };
const forSale = (k) => { k.box('beam', 0, 0, 0, 0.1, 1.35, 0.1, { grain: 1 }); k.box('plank', 0, 0.85, 0.06, 1.15, 0.5, 0.05, { grain: 1, rz: 0.06, t: 1.1 }); k.card('biển:Bán Nhà', 0, 0.86, 0.1, 1.05, 0.46, { rz: 0.06 }); };
const planks = (k) => { for (let i = 0; i < 7; i++) k.box(i % 2 ? 'greyplank' : 'driftwood', (rnd(i) - 0.5) * 0.4, 0.02 + i * 0.05, (rnd(i * 3) - 0.5) * 0.5, 1.7, 0.05, 0.2, { grain: 1, ry: (rnd(i * 7) - 0.5) * 0.7, t: 0.8 + rnd(i) * 0.4 }); };
const pilings = (k) => { for (let i = 0; i < 6; i++) k.bar('log', [-1.7, 0.2 + (i > 2 ? 0.34 : 0), (i % 3) * 0.38 - 0.38 + (i > 2 ? 0.18 : 0)], [1.7, 0.2 + (i > 2 ? 0.34 : 0), (i % 3) * 0.38 - 0.38 + (i > 2 ? 0.18 : 0)], 0.19, { n: 7, t: 0.8 + rnd(i) * 0.3 }); };
export const BITS = {
  ...DETAILS,
  'đài ba tộc': fountain, 'sạp trống 0': bareStall('rách đỏ', 0), 'sạp trống 1': bareStall('rách xanh', 1), 'sạp trống 2': bareStall('rách nâu', 3), 'sạp sập': brokenStall, 'xe gãy': brokenWagon, 'đèn tắt': deadLamp,
  'thanh chắn': barrier, 'chòi lính': booth, 'bảng đón khách': welcome, 'bán nhà': forSale, 'ván mục': planks, 'gỗ cọc': pilings,
  'cột cờ': (k) => { k.box('ashlar', 0, 0, 0, 0.8, 0.5, 0.8); k.rod('log', 0, 0.4, 0, 0.09, 5.2, { top: 0.06 }); k.box('beam', 0.45, 5.2, 0, 1.1, 0.07, 0.07, { grain: 1 }); k.card('cờ phai', 0.5, 2.7, 0.02, 1, 2.4); },
};
export const SIZE = (id) => TOWN[id] ?? [5, 5];
export { GARDEN, PROPS };
