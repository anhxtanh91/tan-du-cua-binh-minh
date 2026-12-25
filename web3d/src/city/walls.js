// Ba lớp tường thành, tháp và cổng. Mặt +z của mỗi mẫu quay ra NGOÀI thành. Đoạn tường dài SEG, gốc ở tim tường.
import { crest } from './low.js';
import * as THREE from 'three';
import { GOLD, IRON } from '../map/town.js';

const PI = Math.PI, HALF = PI / 2;
export const SEG = 8;
/** Mỗi lớp: cao, dày, bán kính tháp, vân đá, cờ. */
export const KIND = {
  ngoài: { H: 10, T: 4, R: 3.6, wall: 'bigblock', trim: 'rock', roof: 'slates', flag: 'anchorflag' },
  giữa: { H: 8, T: 3, R: 2.9, wall: 'ashlar', trim: 'pale', roof: 'slates', flag: 'anchorflag' },
  trong: { H: 7, T: 2.6, R: 2.5, wall: 'white', trim: 'sandstone', roof: 'slates', flag: 'crownflag', pen: '#8a2c4c' },
  // kinh đô Aurelia (../aurelia): tường thành đá vàng, tường Hoàng Thành, tường cũ của Học Thành Veritas
  dương: { H: 11, T: 4, R: 3.7, wall: 'sandstone', trim: 'white', roof: 'slates', flag: 'sunflag', pen: '#c8902c' },
  nhật: { H: 7, T: 2.6, R: 2.5, wall: 'white', trim: 'sandstone', roof: 'slates', flag: 'sunflag', pen: '#c8902c' },
  học: { H: 6.2, T: 2.4, R: 2.4, wall: 'ashlar', trim: 'blueblock', roof: 'slates', flag: 'owlflag', pen: '#35598c' },
};
export const GATE = { half: 9.4, pass: 3.1, deep: 7 };

const teeth = (k, x0, x1, y, z, d, m, trim) => { const n = Math.max(2, Math.round((x1 - x0) / 1.25)), s = (x1 - x0) / n; for (let i = 0; i < n; i++) { k.box(m, x0 + (i + 0.5) * s, y, z, s * 0.58, 0.95, d); k.box(trim, x0 + (i + 0.5) * s, y + 0.95, z, s * 0.66, 0.12, d + 0.12, { t: 0.92 }); } };
/** Nắp đá đậy mặt cắt khi tường hạ xuống (batch.js nâng hạ theo mặt cắt); y: mức cao nhất, vẫn khuất trong lòng khối. */
export const lid = (k, x, y, z, w, d) => { const g = new THREE.PlaneGeometry(w, d, Math.ceil(w * 2), Math.ceil(d * 2)).rotateX(-HALF), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + x) / 2, (p.getZ(i) + z) / 2); k.add('nắp', g.translate(x, y, z)); };
export const roundLid = (k, x, y, z, r) => { const g = new THREE.CircleGeometry(r, 18).rotateX(-HALF), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + x) / 2, (p.getZ(i) + z) / 2); k.add('nắp', g.translate(x, y, z)); };
const segment = (q, v) => (k) => {
  const { H, T, wall, trim, flag } = KIND[q], f = T / 2;
  k.box(wall, 0, -1.5, 0, SEG, H + 1.5, T); lid(k, 0, H - 0.1, 0, SEG, T + 0.66); crest(k, 0, 0, SEG, T, { seed: v + 1, rim: trim });
  // chân tường choãi ra, gờ đá, đường đi trên mặt tường
  k.box(trim, 0, -1.5, 0, SEG, 2.3, T + 0.7, { t: 0.82 }); k.box(trim, 0, 0.8, 0, SEG, 0.18, T + 0.9, { t: 0.95 });
  k.box(trim, 0, H * 0.62, 0, SEG, 0.2, T + 0.24, { t: 0.92 }); k.box(trim, 0, H - 0.22, 0, SEG, 0.34, T + 0.7, { t: 0.96 });
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) k.box(trim, -SEG / 2 + 0.5 + i, H - 0.62, s * (f + 0.18), 0.3, 0.42, 0.36, { t: 0.85 });
  teeth(k, -SEG / 2, SEG / 2, H + 0.1, f + 0.14, 0.42, wall, trim); k.box(wall, 0, H + 0.1, f + 0.14, SEG, 0.42, 0.42);
  k.box(wall, 0, H + 0.1, -f - 0.14, SEG, 0.62, 0.32); k.box(trim, 0, H + 0.72, -f - 0.14, SEG, 0.1, 0.42);
  for (const s of [1, -1]) k.at(0, 0, 0, s > 0 ? 0 : PI, () => {
    for (const x of [-SEG / 4, SEG / 4]) { k.box('dark', x, 3, f + 0.01, 0.18, 1.3, 0.04); k.box('dark', x, 3.5, f + 0.015, 0.55, 0.18, 0.04); k.box(trim, x, 2.75, f + 0.04, 0.8, 0.16, 0.12); }
    k.box(wall, -SEG / 2, 0, f + 0.35, 1, H - 1.6, 0.7, { t: 0.95 }); k.box(trim, -SEG / 2, H - 1.6, f + 0.28, 1.16, 0.2, 0.72); // trụ ốp
    if (v === 1) { k.box(IRON, 1.6 - SEG / 4 - 1.6, H - 1.35, f + 0.18, 1.5, 0.07, 0.07); k.card(flag, 0, H - 5.0, f + 0.2, 1.5, 3.6); }
    if (v === 2 && KIND[q].wall !== 'white') { k.card('ivy', 0.9, 0.1, f + 0.4, 2.6, 5.2); k.card('ivy', 2.4, 0.1, f + 0.42, 1.6, 3.2); }
  });
};
const tower = (q) => (k) => {
  const { H, R, wall, trim, roof } = KIND[q], h = H + 3.2, n = 18;
  k.lathe(trim, 0, -1.5, 0, [[R + 0.9, 0], [R + 0.55, 2.4], [R + 0.3, 2.6]], { n, t: 0.82 });
  k.lathe(wall, 0, 0, 0, [[R + 0.25, 0], [R, h - 1.4], [R + 0.6, h - 0.5], [R + 0.6, h], [0, h]], { n }); roundLid(k, 0, h - 0.1, 0, R + 0.6);
  k.lathe(trim, 0, H * 0.62, 0, [[R + 0.16, 0], [R + 0.24, 0.1], [R + 0.16, 0.22]], { n }); k.lathe(trim, 0, h - 0.55, 0, [[R + 0.62, 0], [R + 0.72, 0.12], [R + 0.62, 0.26]], { n });
  const m = Math.round(R * 4);
  for (let i = 0; i < m; i++) { const a = (i / m) * PI * 2; k.at(Math.sin(a) * (R + 0.38), h, Math.cos(a) * (R + 0.38), a, () => { k.box(wall, 0, 0, 0, ((R + 0.38) * PI * 2) / m * 0.6, 1, 0.42); k.box(trim, 0, 1, 0, ((R + 0.38) * PI * 2) / m * 0.68, 0.12, 0.54, { t: 0.92 }); }); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.3; k.at(0, 0, 0, a, () => { k.window(0, h - 3.1, R + 0.06, { frame: trim, glass: 'warm', w: 0.42, h: 0.95 }); k.box('dark', 0, 3.4, R + 0.2, 0.2, 1.4, 0.06); k.rod('beam', 0, h, R - 0.7, 0.1, 1.75, { n: 6 }); }); }
  k.lathe(roof, 0, h + 1.7, 0, [[R + 0.35, 0], [R + 0.2, 0.2], [R * 0.45, 2.7], [0.1, 5], [0, 5]], { n: 16 }); k.rod('log', 0, h + 6.6, 0, 0.06, 2); k.slab('cloth', [[0, 0], [0, 0.8], [1.7, 0.4]], 0, 0.03, { x: 0.05, y: h + 7.7, t: KIND[q].pen ?? '#24508a' }); k.lump(GOLD, 0, h + 8.6, 0, 0.12);
};
/** Cổng thành: hai tháp tròn kẹp lối vòm, lưới sắt kéo lên, cánh cửa mở áp vào vách, cờ và đuốc. text: tên cổng khắc trên biển. */
export const gate = (q, text) => (k) => {
  const { H, wall, trim, roof, flag } = KIND[q], P = GATE.pass, D = GATE.deep, W = GATE.half, h = H + 1.6, y0 = 3.1, L = P + 0.4;
  for (const s of [-1, 1]) { k.box(wall, s * ((P + W) / 2), -1.5, 0, W - P, h + 1.5, D); lid(k, s * ((P + W) / 2), h - 0.1, 0, W - P, D); crest(k, s * ((P + W) / 2), 0, W - P, D, { seed: s + 3, rim: trim }); }
  const v = new THREE.Shape(); v.moveTo(-P, 0); v.lineTo(-P, h - y0); v.lineTo(P, h - y0); v.lineTo(P, 0); v.absellipse(0, 0, P, 2.5, 0, PI, false); v.closePath();
  k.slab(wall, v, -D / 2, D, { y: y0 });
  k.box(trim, 0, h - 0.2, 0, W * 2, 0.34, D + 0.6, { t: 0.95 });
  for (const s of [1, -1]) k.at(0, 0, 0, s > 0 ? 0 : PI, () => {
    const f = D / 2;
    for (let i = 0; i < 15; i++) { const a = ((i + 0.5) / 15) * PI; k.box(trim, Math.cos(a) * (P + 0.24), y0 + Math.sin(a) * 2.74 - 0.27, f + 0.06, 0.6, 0.54, 0.3, { rz: a, t: 0.86 + (i % 3) * 0.08 }); }
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) k.box(trim, e * (P + 0.22 + (i % 2) * 0.08), i * 0.52, f + 0.06, 0.56 + (i % 2) * 0.16, 0.5, 0.3, { t: 0.88 + (i % 3) * 0.07 });
    teeth(k, -L - 0.4, L + 0.4, h + 0.14, f + 0.12, 0.42, wall, trim);
    k.box(trim, 0, y0 + 3.05, f + 0.1, 3.9, 0.18, 0.4); k.box('beam', 0, y0 + 3.2, f + 0.14, 4, 1.36, 0.1, { grain: 1 }); k.card('biển:' + text, 0, y0 + 3.24, f + 0.21, 3.84, 1.28);
    // tháp tròn hai bên
    for (const e of [-1, 1]) k.at(e * (P + 3), 0, f - 0.7, 0, () => {
      const R = 2.7, t = h + 2.4;
      k.lathe(trim, 0, -1.5, 0, [[R + 0.8, 0], [R + 0.45, 2.4], [R + 0.2, 2.6]], { n: 16, t: 0.82 }); k.lathe(wall, 0, 0, 0, [[R + 0.15, 0], [R, t - 1.2], [R + 0.5, t - 0.4], [R + 0.5, t], [0, t]], { n: 16 }); roundLid(k, 0, t - 0.1, 0, R + 0.45); k.lathe(trim, 0, t - 0.5, 0, [[R + 0.5, 0], [R + 0.62, 0.12], [R + 0.5, 0.26]], { n: 16 });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; k.at(Math.sin(a) * (R + 0.3), t, Math.cos(a) * (R + 0.3), a, () => { k.box(wall, 0, 0, 0, 1.12, 0.95, 0.4); k.box(trim, 0, 0.95, 0, 1.24, 0.12, 0.5); k.rod('beam', 0, 0, -0.9, 0.09, 1.6, { n: 6 }); }); }
      k.lathe(roof, 0, t + 1.5, 0, [[R + 0.35, 0], [R + 0.2, 0.2], [R * 0.4, 2.6], [0.1, 4.8], [0, 4.8]], { n: 16 }); k.rod('log', 0, t + 6.2, 0, 0.06, 1.8); k.slab('cloth', [[0, 0], [0, 0.8], [1.6, 0.4]], 0, 0.03, { x: 0.05, y: t + 7.1, t: KIND[q].pen ?? '#24508a' });
      for (const y of [4.4, h - 0.6]) k.window(0, y, R + 0.03, { frame: trim, glass: 'warm', w: 0.46, h: 1.05 }); k.box('dark', 0, 2, R + 0.12, 0.2, 1.3, 0.06);
      k.box(IRON, 0, h - 1.2, R + 0.2, 1.7, 0.07, 0.07); if (h > 8) k.card(flag, 0, h - 5.1, R + 0.24, 1.55, 3.8);
    });
    // giá đuốc hai bên lối vào
    for (const e of [-1, 1]) { k.bar(IRON, [e * (P + 0.34), 1.9, f + 0.2], [e * (P + 0.34), 2.25, f + 0.55], 0.05); k.lathe(IRON, e * (P + 0.34), 2.2, f + 0.6, [[0.06, 0], [0.18, 0.2], [0.16, 0.2]], { n: 7 }); k.card('fire', e * (P + 0.34), 2.35, f + 0.62, 0.42, 0.62); }
    k.window(0, h - 1.5, f, { frame: trim, glass: 'warm', w: 0.5, h: 0.9 });
  });
  k.card('portcullis', 0, y0 + 0.9, D * 0.18, P * 2 - 0.3, 2.4); k.box('beam', 0, y0 + 2.2, D * 0.18, P * 2, 0.2, 0.3);
  for (const e of [-1, 1]) k.at(e * (P - 0.06), 0, -D * 0.12, HALF * e, () => { k.card('gateleaf', 0, 0.05, 0, 2.6, 3.6); k.card('gateleaf', 0, 0.05, 0.12, 2.6, 3.6); });
  k.gable(roof, 0, h + 0.2, 0, D - 2.4, L * 2 - 0.4, 2, { over: 0.2, ends: 0 , trim });
};
export const WALLS = {};
for (const q of Object.keys(KIND)) { for (const v of [0, 1, 2]) WALLS[`tường ${q} ${v}`] = segment(q, v); WALLS[`tháp ${q}`] = tower(q); }

/** Tường kè thềm phố, dài 4 m, gốc ở mép thềm, mặt +z quay ra ngoài. h: độ cao thềm; fine: đá trắng lan can con tiện. */
const retaining = (h, fine) => (k) => {
  k.box(fine ? 'white' : 'bigblock', 0, -0.5, 0, 4.02, h + 0.48, 0.5); k.box(fine ? 'ashlar' : 'rock', 0, -0.2, 0.2, 4.02, 0.42, 0.34);
  k.box('ashlar', 0, h - 0.06, 0.02, 4.02, 0.16, 0.66, { t: 1.1 });
  if (fine) { for (let i = 0; i < 8; i++) k.lathe('white', -1.75 + i * 0.5, h + 0.1, 0, [[0.09, 0], [0.12, 0.14], [0.05, 0.3], [0.09, 0.44], [0, 0.44]], { n: 7 }); k.box('white', 0, h + 0.54, 0, 4.02, 0.12, 0.34, { t: 1.05 }); k.box('white', -2, h + 0.1, 0, 0.42, 0.74, 0.42); k.lump('white', -2, h + 0.98, 0, 0.17); } else {
    k.box('ashlar', -2, h + 0.1, 0, 0.44, 0.6, 0.44); k.box('rock', -2, h + 0.7, 0, 0.52, 0.1, 0.52); for (const y of [0.24, 0.5]) k.box('beam', 0, h + y, 0, 3.6, 0.09, 0.08, { grain: 1 }); k.box('beam', 0, h + 0.1, 0, 0.1, 0.52, 0.1);
    k.card('ivy', 0.9, h - 1.3, 0.3, 1, 1.45); k.card('ivy', -0.7, h - 0.8, 0.3, 0.7, 0.95, { t: 1.15 });
  }
};
/** Bậc thang khoét vào thềm: gốc ở chân bậc, leo về -z; hai bên có tường nghiêng. */
const steps = (h, fine) => (k) => {
  const L = h * 2, n = Math.round(h / 0.2), d = L / n, m = fine ? 'white' : 'ashlar';
  for (let i = 0; i < n; i++) { k.box(m, 0, -0.3, -(i + 0.5) * d, 3.6, (h * (i + 1)) / n + 0.3 - 0.04, d + 0.02, { t: 0.92 + (i % 2) * 0.06 }); k.box(m, 0, (h * (i + 1)) / n - 0.05, -i * d - 0.06, 3.6, 0.06, 0.16, { t: 1.18 }); }
  const a = Math.atan2(h, L), l = Math.hypot(h, L);
  for (const s of [-1, 1]) { k.box(fine ? 'white' : 'bigblock', s * 1.86, -0.3, -L / 2, 0.3, h + 0.3, L); k.box('ashlar', s * 1.86, h / 2 + 0.42, -L / 2, 0.36, 0.13, l + 0.1, { rx: a, t: 1.1 }); for (let i = 0; i <= 4; i++) k.rod(fine ? 'white' : 'beam', s * 1.86, (h * i) / 4 - 0.05, -(L * i) / 4, 0.05, 0.52, { n: 6 }); k.box(m, s * 1.86, 0, 0.02, 0.5, 0.95, 0.5); k.box('rock', s * 1.86, 0.95, 0.02, 0.58, 0.1, 0.58); k.lump(fine ? 'white' : 'rock', s * 1.86, 1.2, 0.02, 0.19); }
};
WALLS['kè thô 1.6'] = retaining(1.6, false); WALLS['kè đẹp 1.4'] = retaining(1.4, true); WALLS['bậc thô 1.6'] = steps(1.6, false); WALLS['bậc đẹp 1.4'] = steps(1.4, true);
