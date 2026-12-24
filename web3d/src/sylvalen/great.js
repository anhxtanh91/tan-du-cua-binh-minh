// Công trình lớn của Sylvalen: Đại Thụ Mẹ, cung vua Caelor, đền Lunaris, đài Aelion, thư viện trong thân cây, nhà hội đồng, doanh trại tuần rừng, lò ngọc, sân nhạc.
import { rnd, sign } from '../city/homes.js';
import { statue } from '../dawnlight/statue.js';
import { boughs, vines, TOWN } from './homes.js';
import { GILT, OLD, PI, SILVER, arch, bloom, bower, crown, deck, drop, leafCone, leafDoor, leafRoof, leafWin, limb, puff, roundWin, spiral, trunk, lid } from './wood.js';

const { sin, cos } = Math;
/** Đại Thụ Mẹ: thân rộng 13 m, cửa lớn phía nam, tầng ban công, cầu thang ôm thân, tán phủ cả quảng trường. */
function mother(k) {
  const r = 5.6, m = OLD;
  trunk(k, m, 0, 0, r, 17, { top: 4, seed: 3, flare: 0.3, lobes: 9, rib: 0.13, n: 44, m: 6, bend: 0.5, cap: 0.3 });
  // rễ nổi lớn quanh gốc, chừa cửa nam và bắc
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2 + 0.26; if (Math.abs(sin(a)) > 0.93) continue; limb(k, m, [[cos(a) * 4.6, 4.2 + rnd(i) * 1.6, sin(a) * 4.6, 1], [cos(a) * 5.9, 2.4, sin(a) * 5.9, 0.95], [cos(a + 0.09) * 7, 0.8, sin(a + 0.09) * 7, 0.75], [cos(a + 0.05) * 8.2, -0.5, sin(a + 0.05) * 8.2, 0.4]], { n: 10, m: 4, seed: i, damp: false, t: 0.92 + rnd(i) * 0.14, rib: 0.16 }); }
  const F = 5.85;
  k.at(0, 0, 0, 0, () => {
    // cửa lớn trong vòm rễ, bậc đá, chữ cổ phát sáng
    k.slab('dark', arch(3.5, 4.6), F - 0.2, 0.3, { t: 0.6 }); k.doorAt = 0; for (const s of [-1, 1]) k.at(s * 1.62, 0.5, F + 0.35, -s * 0.5, () => { k.box('plank', -s * 0.72, 0, 0, 1.44, 2.5, 0.12, { grain: 1, t: [0.85, 0.95, 0.7] }); k.card('cửa lá', -s * 0.72, 0.1, 0.08, 1.2, 2.4); });
    k.card('kính lá', 0, 2.95, F + 0.14, 1.9, 1.5); bower(k, 0, 0, F + 0.35, 3.6, 4.7, 0.34, m, { t: 1.12 }); bower(k, 0, 0, F + 0.62, 4.7, 5.5, 0.2, SILVER);
    for (const s of [-1, 1]) { k.card('chữ elf', s * 3.05, 1.2, F + 0.5, 0.9, 0.45, { t: 0.9 }); k.card('chữ elf', s * 3.05, 1.85, F + 0.45, 0.9, 0.45, { t: 0.9 }); bloom(k, s * 2.7, 2.9, F + 0.5, 1.5); }
    for (let i = 0; i < 4; i++) k.lathe('ashlar', 0, 0, F - 0.3, [[4.2 - i * 0.55, 0], [4.2 - i * 0.55, 0.13 * (i + 1)], [0, 0.13 * (i + 1)]], { n: 26, flat: 1, t: [0.86 + i * 0.04, 0.96 + i * 0.03, 0.82 + i * 0.04] });
  });
  // ban công vòng quanh, cửa sổ, chòi bám thân
  deck(k, 0, 5.6, 0, 7.6, { r0: 4.6, n: 44 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; limb(k, m, [[sin(a) * 5, 3.9, cos(a) * 5, 0.24], [sin(a) * 6.2, 4.7, cos(a) * 6.2, 0.2], [sin(a) * 7.2, 5.35, cos(a) * 7.2, 0.13]], { n: 6, m: 3, damp: false }); if (i % 2) drop(k, sin(a) * 7.4, 5.35, cos(a) * 7.4, 0.6 + rnd(i) * 0.7, i % 4 === 1); else vines(k, sin(a) * 7.5, 5.5, cos(a) * 7.5 + 0.1, 1.8, 1.6 + rnd(i), i % 4 ? 'dây hoa' : 'dây sáng'); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + 0.314; k.at(0, 0, 0, a, () => { leafWin(k, 0, 5.75, 5.02, 1, 1.9, { glass: i % 3 ? 'kính lá' : 'kính trăng' }); if (i % 2) roundWin(k, 0, 9.4, 4.7, 1.1); else leafWin(k, 0.3, 10.4, 4.55, 0.8, 1.4); if (i !== 0 && i !== 9) { leafWin(k, 0.2, 2.6, 5.72, 0.7, 1.2); if (i % 2) puff(k, -1.1, 3.2, 5.9, 1.3, 0.8); } }); }
  for (const [a, y] of [[0.9, 8], [-1.05, 8.8], [2.6, 8.4], [-2.4, 7.9]]) k.at(sin(a) * 5.6, y, cos(a) * 5.6, a, () => { deck(k, 0, 0, 0.5, 1.8, { from: -1.9, to: 1.9, n: 9 }); k.lathe('plaster', 0, 0, 0.1, [[1.15, 0], [1.2, 0.8], [1.05, 1.8]], { n: 14, t: [1, 0.96, 0.84] }); k.card('cửa lá', 0, 0, 1.33, 0.75, 1.5); leafCone(k, 'mái lá', 0, 1.75, 0.1, 1.6, 1.5); for (const x of [-1, 1]) limb(k, m, [[x * 0.6, -1.5, -0.6, 0.2], [x, -0.7, 0.6, 0.15], [x * 1.1, -0.15, 1.3, 0.1]], { n: 6, m: 2, damp: false }); drop(k, 1.2, -0.15, 1.8, 0.5); });
  spiral(k, 0, 0, 5.4, 5.5, 0.62, 0.62, 1.5);
  // cành lớn vươn ngang, tán tầng tầng
  for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2 + 0.2, R = 11 + rnd(i) * 3; limb(k, m, [[cos(a) * 2.5, 12.5, sin(a) * 2.5, 1.7], [cos(a) * 6, 15 + rnd(i + 2) * 2, sin(a) * 6, 1.05], [cos(a + 0.1) * R * 0.8, 17 + rnd(i) * 2, sin(a + 0.1) * R * 0.8, 0.6], [cos(a) * R, 17.6 + rnd(i) * 2, sin(a) * R, 0.2]], { n: 10, m: 4, seed: i, damp: false }); }
  crown(k, 0, 19.5, 0, 15.5, 5.4, 150, 5, { size: 2.1, D: 12 });
  for (let i = 0; i < 20; i++) { const a = i * 2.4, R = 8 + rnd(i) * 6; vines(k, cos(a) * R, 17.4, sin(a) * R, 3, 4 + rnd(i) * 3, i % 3 ? 'dây rủ' : 'dây sáng'); }
}
/** Cung vua: sảnh vòm trắng giữa ba cây bạc, hai cánh hiên, cầu thang rộng. */
function palace(k) {
  const f = 4.4, m = SILVER;
  k.box('white', 0, 0, 0, 25, 0.75, 9.6, { t: 0.9 }); lid(k, 0, 0.29, 0, 24.6, 9.2); for (let i = 0; i < 5; i++) k.box('white', 0, 0, 5 + i * 0.36, 8 + i * 0.5, 0.75 - i * 0.15, 0.4, { t: 0.98 });
  for (const s of [-1, 1]) {
    k.box('white', s * 8.3, 0.7, -0.6, 7.2, 3.6, 7, { t: 1.03 }); k.box('copper', s * 8.3, 4.2, -0.6, 7.6, 0.2, 7.4); leafRoof(k, 'mái lá', s * 8.3, 4.35, -0.6, 8.9, 8.6, 2.3, { curl: 1 });
    for (const x of [-2.3, 0, 2.3]) { leafWin(k, s * 8.3 + x, 1.35, 2.93, 1, 2.1, { mat: m, glass: 'kính trăng' }); k.rod('white', s * 8.3 + x + 1.15, 0.7, 3.8, 0.13, 3.2, { top: 0.1, n: 10, t: 1.08 }); bower(k, s * 8.3 + x, 0.7, 3.82, 2.05, 3.2, 0.08, m); }
    k.rod('white', s * 8.3 - 3.45, 0.7, 3.8, 0.13, 3.2, { top: 0.1, n: 10 }); leafRoof(k, 'mái lá', s * 8.3, 4, 3.4, 7.8, 2.4, 0.5, { curl: 0.3, t: 1.08 });
    k.lathe('white', s * 4.6, 0.7, 1.6, [[1.5, 0], [1.35, 0.6], [1.25, 4], [1.2, 6.4], [1.55, 7], [1.55, 7.2]], { n: 20, t: 1.06 }); leafCone(k, 'mái lá', s * 4.6, 7.75, 1.6, 1.8, 3.6); for (const y of [2.6, 4.6]) k.at(s * 4.6, 0, 1.6, s * 0.15, () => leafWin(k, 0, y, 1.28, 0.6, 1.4, { mat: m, glass: 'kính trăng' })); k.card('cờ lá', s * 4.6, 1, 3.05, 0.9, 1.6);
    trunk(k, m, s * 12.4, 0.6, 1, 8.4, { top: 0.55, seed: s + 4, flare: 0.8 }); boughs(k, m, s * 12.4, 8, 0.6, 0.4, 3, 6, s, 1.2); crown(k, s * 12.2, 8.6, 0.4, 3.8, 1.7, 20, s + 7, { mat: 'cụm hoa', size: 1.2 }); vines(k, s * 11.4, 8, 2.8, 2, 3.4, 'dây hoa');
    k.at(s * 2.9, 0, 6.6, 0, () => { k.lathe('white', 0, 0, 0, [[0.55, 0], [0.55, 0.25], [0.38, 0.35], [0.34, 1], [0.5, 1.15], [0, 1.15]], { n: 14 }); k.lathe('crystal', 0, 1.15, 0, [[0.2, 0], [0.3, 0.35], [0, 1.15]], { n: 6, t: [0.8, 1.3, 1.5] }); });
  }
  // sảnh giữa: vòm lá cao, cửa đôi, vầng trăng bạc khuyết chỗ viên ngọc
  k.box('white', 0, 0.7, -0.4, 7.6, 5.6, 8, { t: 1.05 }); leafRoof(k, 'mái lá', 0, 6, -0.4, 9.6, 10, 3.6, { curl: 1.3 }); k.slab('white', arch(6.6, 7.6, 10), 3.4, 0.5, { y: 0.7, t: 1.08 }); k.slab('dark', arch(4.4, 5.4), 3.92, 0.03, { y: 0.7 }); k.card('kính trăng', 0, 3, 3.98, 3.1, 2.9);
  k.doorAt = 0; k.card('cửa lá', -0.72, 0.72, 4.02, 1.4, 2.75); k.card('cửa lá', 0.72, 0.72, 4.02, 1.4, 2.75); bower(k, 0, 0.7, f - 0.3, 4.6, 5.6, 0.2, m); bower(k, 0, 0.7, f, 6.4, 7.4, 0.26, m);
  const moon = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * PI * 1.4 + PI * 0.8; return [cos(a) * 0.75, 7.15 + sin(a) * 0.75, f + 0.1, 0.05 + 0.11 * sin((i / 10) * PI)]; }); limb(k, '#e6ecf4', moon, { n: 6, m: 1, damp: false }); k.lump('dark', 0, 7.2, f + 0.05, 0.2);
  trunk(k, m, 0, -4.2, 1.5, 12, { top: 0.8, seed: 9 }); crown(k, 0, 12, -4, 6, 2.4, 34, 9, { mat: 'cụm hoa', size: 1.5 });
}
/** Đền Lunaris: vòng cột mảnh, vầng trăng khuyết lớn; móng vuốt bạc giữa đền vẫn trống từ ngày viên ngọc bị giữ lại. */
function moonShrine(k) {
  const m = SILVER, R = 4.3;
  for (let i = 0; i < 3; i++) k.lathe('white', 0, 0, 0, [[R + 1 - i * 0.4, 0], [R + 1 - i * 0.4, 0.16 * (i + 1)], [0, 0.16 * (i + 1)]], { n: 32, flat: 1, t: 0.88 + i * 0.06 });
  lid(k, 0, 0.29, 0, 6.2, 6.2);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + PI / 10, x = sin(a) * R, z = cos(a) * R; k.rod('white', x, 0.48, z, 0.17, 3.6, { top: 0.12, n: 10, t: 1.08 }); k.lathe(GILT, x, 4, z, [[0.13, 0], [0.26, 0.16], [0.2, 0.24]], { n: 10 }); const b = a + PI / 5; limb(k, m, [[x, 3.4, z, 0.08], [sin(a + PI / 10) * R * 1.02, 4.75, cos(a + PI / 10) * R * 1.02, 0.08], [sin(b) * R, 3.4, cos(b) * R, 0.08]], { n: 6, m: 4, damp: false }); if (i % 2) drop(k, sin(a + PI / 10) * R, 4.6, cos(a + PI / 10) * R, 0.7); }
  k.lathe('white', 0, 4.15, 0, [[R + 0.3, 0], [R + 0.3, 0.3], [R - 0.35, 0.3], [R - 0.35, 0]], { n: 32, t: 1.02 }); for (let i = 0; i < 16; i++) k.at(0, 0, 0, (i / 16) * PI * 2, () => k.card('chữ elf', 0, 4.17, R + 0.33, 0.62, 0.28));
  // vầng trăng dựng trên bệ
  k.lathe('white', 0, 0.48, 0, [[1.15, 0], [1.15, 0.2], [0.72, 0.36], [0.62, 0.9], [0.86, 1.06], [0, 1.06]], { n: 20 });
  limb(k, '#e9eef6', Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * PI * 1.5 + PI * 0.75; return [cos(a) * 1.35, 3.05 + sin(a) * 1.35, 0, 0.05 + 0.26 * sin((i / 14) * PI)]; }), { n: 10, m: 2, damp: false, rib: 0 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; limb(k, GILT, [[cos(a) * 0.1, 1.55, sin(a) * 0.1, 0.05], [cos(a) * 0.34, 1.8, sin(a) * 0.34, 0.045], [cos(a) * 0.36, 2.1, sin(a) * 0.36, 0.035], [cos(a) * 0.2, 2.32, sin(a) * 0.2, 0.012]], { n: 5, m: 2, damp: false }); }
  for (const s of [-1, 1]) { k.card('hoa chuông', s * 4.4, 0, 3.1, 1.6, 1.1); k.card('hoa rừng', s * 5, 0, 1.9, 1.7, 0.8); }
}
/** Đài Aelion: người anh hùng giơ tay dựng kết giới, tay kia giữ cây cung gãy. */
function aelion(k) {
  const V = [0.62, 0.68, 0.62];
  for (let i = 0; i < 3; i++) k.lathe('ashlar', 0, 0, 0, [[3 - i * 0.55, 0], [3 - i * 0.55, 0.2 * (i + 1)], [0, 0.2 * (i + 1)]], { n: 8 + i * 8, flat: 1, t: [0.82 + i * 0.05, 0.9 + i * 0.05, 0.8 + i * 0.05] });
  k.lathe('white', 0, 0.6, 0, [[1.25, 0], [1.25, 0.18], [1.05, 0.28], [0.95, 1.2], [1.15, 1.34], [1.15, 1.46], [0, 1.46]], { n: 16, t: 0.96 }); for (let i = 0; i < 8; i++) k.at(0, 0, 0, (i / 8) * PI * 2, () => k.card('chữ elf', 0, 1.14, 1.06, 0.7, 0.36)); 
  for (const a of [-0.9, 0.9, 2.3, -2.3]) limb(k, SILVER, [[sin(a) * 2.6, -0.1, cos(a) * 2.6, 0.2], [sin(a) * 1.7, 0.75, cos(a) * 1.7, 0.16], [sin(a + 0.4) * 1.2, 1.4, cos(a + 0.4) * 1.2, 0.11], [sin(a + 1) * 1.1, 2, cos(a + 1) * 1.1, 0.05]], { n: 6, m: 3, damp: false });
  k.at(0, 2.05, 0, 0, () => statue(k, 'aelion', [V[0] * 1.02, V[1] * 1.02, V[2] * 1.02]));
  // vòng kết giới: khung bạc mảnh có đốm sáng
  limb(k, '#cfe6e0', Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * PI * 1.36 - PI * 0.18; return [cos(a) * 2.1, 3.7 + sin(a) * 2.1, -0.75, 0.05]; }), { n: 6, m: 1, damp: false }); for (let i = 0; i < 9; i++) { const a = (i / 8) * PI * 1.3 - PI * 0.15; k.lathe('crystal', cos(a) * 2.1, 3.55 + sin(a) * 2.1, -0.75, [[0, 0], [0.1, 0.15], [0, 0.36]], { n: 5, t: [0.8, 1.5, 1.4] }); }
  for (const s of [-1, 1]) { k.card('hoa chuông', s * 1.9, 0.38, 1.35, 1.3, 0.9); k.card('hoa rừng', s * 1, 0.55, 1.45, 1, 0.45); }
}
/** Thư viện khoét trong gốc cây già: nhiều tầng cửa sổ lá, chòi đọc sách bám thân. */
function library(k) {
  const m = OLD, r = 3.7;
  trunk(k, m, 0, -0.6, r, 9.5, { top: 2.4, seed: 7, n: 30, m: 5, flare: 0.32, lobes: 8, cap: 0.3 }); boughs(k, m, 0, 9, -0.6, 1.2, 5.4, 7, 1, 2.2); crown(k, 0, 11.2, -0.8, 6.8, 2.6, 46, 3, { size: 1.5 });
  for (const s of [-1, 1]) { k.at(s * 4.3, 0, 0, 0, () => { k.lathe('plaster', 0, 0, 0, [[1.75, 0], [1.75, 0.4], [1.6, 0.5], [1.6, 3.2], [1.75, 3.4]], { n: 16, t: [1, 0.96, 0.84] }); leafCone(k, 'mái lá', 0, 3.35, 0, 2.05, 2); for (const a of [-0.6, 0.6]) k.at(0, 0, 0, a, () => leafWin(k, 0, 1.1, 1.62, 0.7, 1.5, {})); }); for (const y of [2.3, 5.4]) k.at(0, 0, -0.6, s * 0.52, () => leafWin(k, 0, y, y > 5 ? 3.02 : 3.55, 0.95, 2, { glass: y > 5 ? 'kính lá' : 'kính trăng' })); }
  leafDoor(k, 0, r - 0.2, { w: 1.7, h: 3, lamp: 2, y: 0.36 }); for (let i = 0; i < 3; i++) k.box('ashlar', 0, 0, r + 0.3 + i * 0.3, 3 + i * 0.4, 0.36 - i * 0.12, 0.5, { t: [0.88, 0.96, 0.84] });
  sign(k, 'Thư Viện|Rễ Già', 0, 3.6, r + 0.35, 3, 1); deck(k, 0, 4.95, -0.6, 4.7, { r0: 3, from: -1.7, to: 1.7, n: 18 }); for (const a of [-1.2, -0.5, 0.5, 1.2]) limb(k, m, [[sin(a) * 3.2, 3.6, cos(a) * 3.2 - 0.6, 0.2], [sin(a) * 4.4, 4.7, cos(a) * 4.4 - 0.6, 0.12]], { n: 6, m: 2, damp: false });
  for (const [x, l] of [[-3.4, 0.8], [-1.9, 0.4], [1.9, 0.4], [3.4, 0.9]]) drop(k, x, 4.75, Math.sqrt(21 - x * x) - 0.7, l, 1); vines(k, -4.6, 9.8, 2.6, 2.4, 4.4); vines(k, 4.7, 9.6, 2.6, 2.4, 3.8, 'dây hoa');
}
/** Nhà hội đồng: sân tròn, bảy ghế mọc từ rễ dưới vòm cây đan. */
function council(k) {
  k.lathe('ashlar', 0, 0, 0, [[5, 0], [5, 0.16], [0, 0.16]], { n: 28, flat: 1, t: [0.88, 0.96, 0.84] }); k.lathe('white', 0, 0.16, 0, [[1.5, 0], [1.5, 0.06], [0, 0.06]], { n: 20, flat: 1 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 8, x = sin(a) * 4.7, z = cos(a) * 4.7; limb(k, SILVER, [[x, -0.3, z, 0.42], [x * 1.02, 2, z * 1.02, 0.28], [x * 0.8, 4.2, z * 0.8, 0.2], [x * 0.1, 5.8, z * 0.1, 0.09]], { n: 9, m: 4, seed: i, flare: 0.6 }); if (i % 2) drop(k, x * 0.75, 4.2, z * 0.75, 0.8); }
  for (let i = 0; i < 7; i++) { const a = PI + (i - 3) * 0.5; k.at(sin(a) * 3.3, 0.16, cos(a) * 3.3, a + PI, () => { k.box('carved', 0, 0, 0, 0.95, 0.48, 0.7, { t: 1.1 }); k.slab('carved', arch(0.95, i === 3 ? 2.3 : 1.7), -0.4, 0.12, { t: 1.15 }); bower(k, 0, 0, -0.32, 0.95, i === 3 ? 2.3 : 1.7, 0.07, SILVER); }); }
  k.lathe('crystal', 0, 0.22, 0, [[0.25, 0], [0.38, 0.5], [0, 1.6]], { n: 6, t: [0.8, 1.4, 1.3] }); crown(k, 0, 6.1, -1.2, 4.6, 1, 20, 4, { mat: 'cụm hoa', D: 3, size: 1.1 }); for (const s of [-1, 1]) k.card('hoa chuông', s * 5.2, 0, 1.6, 1.5, 1);
}
/** Doanh trại Đội Tuần Rừng: nhà dài mái lá, hai chòi canh trên thân cây, giá cung. */
function rangers(k) {
  const m = OLD; k.box('bigblock', 0, 0, -0.4, 10.4, 0.6, 5.6, { t: [0.8, 0.9, 0.74] }); lid(k, 0, 0.29, -0.4, 10, 5.2); k.box('plank', 0, 0.5, -0.4, 9.8, 2.9, 5, { t: [0.86, 0.92, 0.72] }); for (let i = 0; i < 9; i++) limb(k, m, [[-4.8 + i * 1.2, 0.5, 2.16, 0.14], [-4.8 + i * 1.2, 3.4, 2.16, 0.12]], { n: 6, m: 2, seed: i, damp: false });
  leafRoof(k, 'mái lá', 0, 3.3, -0.4, 12, 7.4, 2.6, { curl: 1 }); leafDoor(k, 0, 2.3, { w: 1.6, h: 2.5, lamp: 2, y: 0.3 }); for (const x of [-3.3, -2, 2, 3.3]) leafWin(k, x, 1.2, 2.2, 0.75, 1.3); sign(k, 'Đội Tuần Rừng', 0, 3.6, 3.5, 3.2, 0.8);
  for (const s of [-1, 1]) { trunk(k, m, s * 6.1, 0.3, 0.95, 7.6, { top: 0.6, seed: s + 2, flare: 0.8 }); deck(k, s * 6.1, 4.4, 0.3, 1.9, { n: 14 }); leafCone(k, 'mái lá', s * 6.1, 6.7, 0.3, 2.1, 1.7); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; k.bar('log', [s * 6.1 + sin(a) * 1.75, 4.4, 0.3 + cos(a) * 1.75], [s * 6.1 + sin(a) * 1.75, 6.8, 0.3 + cos(a) * 1.75], 0.06); } k.card('cờ lá', s * 6.1, 1.6, 1.62, 1, 2.2); crown(k, s * 6.3, 8.6, -0.6, 2.6, 1, 11, s + 3); drop(k, s * 4.9, 4.3, 1.7, 0.5, 1); }
  for (let i = 0; i < 4; i++) k.at(-4.2 + i * 0.5, 0.6, 2.5, 0, () => limb(k, SILVER, [[0, 0, 0, 0.025], [0.24, 0.4, 0, 0.04], [0.24, 0.95, 0, 0.04], [0, 1.4, 0, 0.02]], { n: 5, m: 2, damp: false }));
}
/** Lò ngọc: vòm rễ ôm lò nung ánh trăng, tinh thể mọc quanh. */
function gemForge(k) {
  const m = OLD; k.lathe('bigblock', 0, 0, -0.5, [[3.4, 0], [3.3, 0.9], [2.9, 2.1], [2.1, 3], [1.1, 3.4], [0.9, 4.4], [1.1, 4.6]], { n: 18, t: [0.78, 0.88, 0.8] }); lid(k, 0, 0.29, -0.5, 4.2, 4.2);
  k.slab('dark', arch(2, 2.2), 2.5, 0.35, {}); k.slab('crystal', arch(1.5, 1.6), 2.86, 0.02, { t: [0.7, 1.4, 1.4] }); bower(k, 0, 0, 2.95, 2.2, 2.4, 0.2, m); k.doorAt = 1.8;
  for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2 + 0.6; if (Math.abs(sin(a) - 1) < 0.15) continue; limb(k, m, [[cos(a) * 0.8, 4.2, sin(a) * 0.8 - 0.5, 0.3], [cos(a) * 2.3, 3.1, sin(a) * 2.3 - 0.5, 0.3], [cos(a) * 3.4, 1.3, sin(a) * 3.3 - 0.5, 0.26], [cos(a) * 3.8, -0.2, sin(a) * 3.6 - 0.5, 0.18]], { n: 7, m: 3, seed: i, damp: false }); }
  for (const [x, z, h] of [[-2.9, 2.4, 1.5], [-3.5, 1.8, 1], [-2.4, 2.8, 0.8], [3, 2.3, 1.2], [3.5, 1.7, 1.7]]) k.lathe('crystal', x, -0.1, z, [[0.16 * h, 0], [0.24 * h, 0.5 * h], [0, 1.15 * h]], { n: 6, t: [[0.7, 1.4, 1.6], [1.3, 0.95, 1.7]][Math.abs(Math.round(x)) % 2] });
  trunk(k, m, -2.6, -2, 0.7, 7, { top: 0.4, seed: 4 }); crown(k, -1.6, 7, -2, 3.4, 1.2, 16, 6); k.steam?.(0, 4.7, -0.5); sign(k, 'Lò Ngọc', 0, 2.75, 3.1, 1.9, 0.62);
}
/** Sân nhạc: bệ tròn dưới vỏ sò gỗ, đàn hạc lớn. */
function stage(k) {
  k.lathe('ashlar', 0, 0, 0, [[4, 0], [4, 0.5], [0, 0.5]], { n: 26, flat: 1, t: [0.9, 0.97, 0.85] }); k.lathe('plank', 0, 0.5, 0, [[3.7, 0], [3.7, 0.08], [0, 0.08]], { n: 24, flat: 1, t: 1.1 });
  for (let i = 0; i < 9; i++) { const a = PI + (i - 4) * 0.33; limb(k, i % 2 ? SILVER : OLD, [[sin(a) * 3.6, 0.3, cos(a) * 3.6, 0.2], [sin(a) * 3.9, 2.2, cos(a) * 3.9, 0.15], [sin(a) * 2.9, 4.3, cos(a) * 2.9, 0.11], [sin(a) * 0.9, 5.4, cos(a) * 0.9 + 0.6, 0.05]], { n: 7, m: 4, damp: false }); }
  for (let i = 0; i < 8; i++) { const a = PI + (i - 3.5) * 0.33; k.at(0, 0, 0, a, () => k.card('lụa trăng', 0, 0.9, 3.75, 1.3, 2, { t: [0.9, 1, 1] })); }
  k.at(1.1, 0.58, -0.4, -0.3, () => { limb(k, GILT, [[-0.5, 0, 0, 0.09], [-0.62, 1.1, 0, 0.07], [-0.4, 2, 0, 0.07], [0.15, 1.85, 0, 0.06], [0.62, 1.95, 0, 0.05]], { n: 6, m: 4, damp: false }); limb(k, GILT, [[-0.5, 0.05, 0, 0.08], [0.1, 0.5, 0, 0.09], [0.6, 1.9, 0, 0.05]], { n: 6, m: 4, damp: false }); for (let i = 0; i < 8; i++) k.bar('#e8f4ec', [-0.42 + i * 0.12, 0.2 + i * 0.13, 0], [-0.4 + i * 0.12, 1.9, 0], 0.008, { n: 3 }); });
  for (const s of [-1, 1]) { k.card('hoa chuông', s * 3.7, 0.1, 2, 1.4, 1); bloom(k, s * 3.3, 1.6, 1.6, 1.3); } crown(k, 0, 5.6, -2, 3.6, 0.8, 14, 2, { mat: 'cụm hoa', D: 1.6 });
}
Object.assign(TOWN, { 'đại thụ': [12.4, 12.4, mother], 'cung vua': [25, 9.6, palace], 'đền trăng': [9.6, 9.6, moonShrine, 'mở'], 'đài aelion': [6, 6, aelion, 'mở'], 'thư viện': [12, 8, library], 'hội đồng': [10, 10, council, 'mở'], 'doanh trại': [12.6, 6.4, rangers], 'lò ngọc': [7.6, 6.8, gemForge], 'sân nhạc': [8.2, 8.2, stage, 'mở'] });
export { TOWN };
export const SIZE = (id) => TOWN[id];
