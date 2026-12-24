// Chi tiết nhỏ của trấn Dawnlight: vết sống và vết thời gian trên mặt nhà (facade), đồ vật quanh quảng trường và dọc phố (DETAILS).
import * as THREE from 'three';
import { defineTex } from '../map/townTex.js';
import { GOLD, IRON } from '../map/town.js';
import { rnd, sign } from '../city/homes.js';

const PI = Math.PI, HALF = PI / 2;
defineTex({
  // nước mưa chảy ố dưới bệ cửa: chấm thưa dần theo chiều xuống
  'vệt ố': [28, 40, (p, r) => { for (let x = 0; x < 28; x++) { const l = 8 + r() * 32 * (0.4 + 0.6 * Math.abs(Math.sin(x * 0.9))); for (let y = 0; y < l; y++) if ((x + y) % 2 === 0 && r() < 1.15 - y / l) p(r() < 0.7 ? '6f6656' : '5c6148', x, y, 1, 1); } }],
  'lá khô': [48, 48, (p, r) => { for (let i = 0; i < 150; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 21, x = Math.round(24 + Math.cos(a) * q), y = Math.round(24 + Math.sin(a) * q * 0.8), c = ['a8642c', 'c08a3a', '8a4a26', '7a6a34', 'b87a34'][Math.floor(r() * 5)]; p(c, x, y, 2, 1); p(c, x + 1, y + 1, 1, 1, 0.8); if (r() < 0.4) p('5e3a20', x - 1, y + 1, 1, 1); } }],
  'nắp cống': [32, 32, (p) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x - 15.5, y - 15.5); if (d < 15.5) p(d > 13 ? '54565c' : d > 11.6 ? '26272b' : (x + y) % 6 < 2 || (x - y + 64) % 6 < 2 ? '4a4c52' : '1c1d20', x, y, 1, 1); } }],
  'tờ rơi': [32, 40, (p, r) => { for (let y = 0; y < 40; y++) for (let x = 0; x < 32; x++) if (!(x > 25 && y > 31 - (x - 25)) && !(x < 3 && y < 3)) p('d8c9a0', x, y, 1, 1, 0.9 + r() * 0.12); p('6b3a2c', 5, 4, 22, 3); for (let y = 11; y < 34; y += 4) p('7a6a50', 5, y, 12 + Math.floor(r() * 9), 1); p('8a5a3a', 11, 21, 10, 8); p('c9a662', 13, 23, 6, 4); }],
  'bàn cờ': [32, 32, (p) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) p((x + y) % 2 ? '4a3626' : 'd2bd92', x * 4, y * 4, 4, 4); }],
});

/**
 * Mặt tiền: windows, doors là những gì hàm dựng nhà đã đặt ([x, đáy, z, rộng, cao]). Tìm khoảng tường trống rồi gắn chi tiết,
 * không đè lên cửa. r: bộ số ngẫu nhiên của ngôi nhà.
 */
export function facade(k, { w, f, empty, r, windows, doors, eave }) {
  const taken = [...windows.map(([x, y, , a, h]) => [x - a / 2 - 0.34, y - 0.25, x + a / 2 + 0.34, y + h + 0.25]), ...doors.map(([x, , , a, h]) => [x - a / 2 - 0.5, 0, x + a / 2 + 0.5, h + 0.5])];
  /** Xin một ô tường trống a × h trong tầm cao y0..y1; trả về [x, đáy, mặt tường]. */
  const wall = (a, h, y0, y1) => {
    for (let i = 0; i < 14; i++) {
      const x = (r() - 0.5) * (w - a - 0.3), y = y0 + r() * Math.max(0, y1 - y0 - h);
      if (taken.some((q) => x + a / 2 > q[0] && x - a / 2 < q[2] && y + h > q[1] && y < q[3])) continue;
      const near = windows.filter((q) => Math.abs(q[1] + q[4] / 2 - y - h / 2) < 1.2);
      if (!near.length && y > 1.8) continue;
      taken.push([x - a / 2, y, x + a / 2, y + h]);
      return [x, y, near.length ? Math.max(...near.map((q) => q[2])) : f];
    }
    return null;
  };
  // vệt nước dưới bệ cửa sổ
  for (const [x, y, z, a] of windows) if (r() < (empty ? 0.85 : 0.45)) k.card('vệt ố', x, y - 0.98, z + 0.05, a + 0.2, 0.9);
  // vữa bong lộ gạch, vết nứt
  for (let i = 0; i < (empty ? 4 : 2); i++) {
    const a = 0.7 + r() * 0.6, h = 0.45 + r() * 0.4, q = wall(a, h, 0.5, eave); if (!q) continue;
    for (let j = 0; j < h / 0.13; j++) for (let c = 0; c < a / 0.26; c++) { const x = -a / 2 + (c + (j % 2 ? 0.75 : 0.35)) * 0.26, y = j * 0.13; if ((x / a * 2) ** 2 + ((y + 0.06) / h * 2 - 1) ** 2 < 0.8 + r() * 0.35) k.box('rock', q[0] + x, q[1] + y, q[2] + 0.025, 0.235, 0.105, 0.05, { t: r() < 0.7 ? [1.15 + r() * 0.25, 0.68, 0.5] : [0.85, 0.6, 0.5] }); }
  }
  for (let i = 0; i < (empty ? 3 : 1); i++) { const q = wall(0.5, 1.1, 0.6, eave); if (!q) continue; let x = q[0] - 0.12, y = q[1] + 1.1; for (let j = 0; j < 6; j++) { const X = x + (r() - 0.4) * 0.22, Y = y - 0.12 - r() * 0.1; k.bar('dark', [x, y, q[2] + 0.045], [X, Y, q[2] + 0.045], 0.014, { n: 4 }); x = X; y = Y; } }
  // ống máng dọc góc nhà, có đai, miệng loe
  if (r() < 0.7) { const s = r() < 0.5 ? -1 : 1, x = s * (w / 2 - 0.1), z = Math.max(f, ...windows.map((q) => q[2])) + 0.1, top = eave - 0.1; k.rod('copper', x, 0.18, z, 0.055, top - 0.18, { n: 7, t: 0.62 }); k.box('copper', x, top, z - 0.02, 0.24, 0.2, 0.22, { t: 0.7 }); k.bar('copper', [x, 0.2, z], [x, 0.06, z + 0.2], 0.06, { n: 7, t: 0.6 }); for (let y = 0.9; y < top; y += 1.3) k.box(IRON, x, y, z, 0.17, 0.06, 0.14); }
  // yết thị dán tường, chồng mép lên nhau
  if (r() < 0.6) { const q = wall(0.75, 0.6, 1, 1.9); if (q) for (let i = 0; i < 2 + (empty ? 1 : 0); i++) k.card('tờ rơi', q[0] + (i - 0.7) * 0.27, q[1] + (r() - 0.5) * 0.14, q[2] + 0.05 + i * 0.008, 0.34, 0.44, { rz: (r() - 0.5) * 0.3, t: 0.85 + r() * 0.2 }); }
  // mỏ sắt treo đèn, giỏ hoa hay tấm biển hiệu mòn chữ
  if (r() < 0.65) {
    const q = wall(0.4, 0.7, 2.1, Math.min(eave, 4)); if (q) {
      const [x, y, z] = [q[0], q[1] + 0.6, q[2]]; k.box(IRON, x, y - 0.3, z + 0.03, 0.08, 0.42, 0.05); k.bar(IRON, [x, y, z], [x, y, z + 0.72], 0.022, { n: 5 }); k.bar(IRON, [x, y - 0.26, z], [x, y - 0.02, z + 0.42], 0.018, { n: 5 }); k.lump(IRON, x, y, z + 0.74, 0.04);
      if (empty) { k.bar(IRON, [x, y, z + 0.6], [x + 0.03, y - 0.3, z + 0.6], 0.012, { n: 4 }); k.box('greyplank', x + 0.05, y - 0.72, z + 0.42, 0.05, 0.42, 0.5, { rx: 0.3, grain: 1 }); } else { for (const e of [-0.13, 0.13]) k.bar(IRON, [x, y, z + 0.55], [x + e, y - 0.32, z + 0.55], 0.01, { n: 4 }); k.lathe('wicker', x, y - 0.52, z + 0.55, [[0.05, 0], [0.18, 0.08], [0.22, 0.22]], { n: 8 }); for (const a of [0, 1.05, 2.1]) k.card('flowers', x, y - 0.38, z + 0.55, 0.62, 0.3, { ry: a }); k.card('greens', x, y - 0.62, z + 0.72, 0.42, 0.3); }
    }
  }
  if (empty) {
    // ngói rơi, kính vỡ, cánh chớp và ván tựa chân tường
    for (let i = 0; i < 9; i++) k.box('rock', (r() - 0.5) * (w - 0.6), 0.02, f + 0.3 + r() * 0.35, 0.2, 0.05, 0.16, { ry: r() * 3, rx: (r() - 0.5) * 0.5, t: r() < 0.6 ? [0.95, 0.5, 0.38] : [0.6, 0.62, 0.66] });
    for (const [x, y] of windows) if (y < 2 && r() < 0.6) for (let i = 0; i < 4; i++) k.box('#a9c4c8', x + (r() - 0.5) * 0.7, 0.02, f + 0.3 + r() * 0.3, 0.09, 0.015, 0.07, { ry: r() * 3 });
    const x = (r() < 0.5 ? -1 : 1) * (w / 2 - 0.75); for (let i = 0; i < 3; i++) k.box(i % 2 ? 'driftwood' : 'greyplank', x + i * 0.17, 0, f + 0.24, 0.15, 1.25 + r() * 0.7, 0.05, { rx: -0.15, rz: (r() - 0.5) * 0.24, grain: 1 });
    k.at(doors[0]?.[0] ?? 0, 0, f + 0.5, 0, () => flat('lá khô', 1.3, 0.9)(k));
  } else {
    // đồ dùng hằng ngày dưới cửa sổ: củi xếp, ghế băng, xô nước, chổi
    const low = windows.filter((q) => q[1] < 2), q = low[Math.floor(r() * low.length)], n = r();
    if (q && n < 0.4) for (let j = 0; j < 3; j++) for (let i = 0; i < 6 - j; i++) k.at(q[0] - 0.42 + (i + j / 2) * 0.17, 0.09 + j * 0.15, f + 0.24, 0, () => { k.bar('log', [0, 0, -0.2], [0, 0, 0.2], 0.085, { n: 7, t: 0.8 + r() * 0.4 }); k.bar('plank', [0, 0, 0.2], [0, 0, 0.206], 0.066, { n: 7, t: 1.3 }); });
    else if (q && n < 0.75) { k.box('plank', q[0], 0.4, f + 0.32, 1.25, 0.07, 0.36, { grain: 1 }); for (const e of [-0.48, 0.48]) k.box('beam', q[0] + e, 0, f + 0.32, 0.08, 0.4, 0.3); if (r() < 0.6) k.lathe('wicker', q[0] + 0.32, 0.47, f + 0.32, [[0.12, 0], [0.18, 0.14], [0.16, 0.15], [0, 0.06]], { n: 9 }); }
    const d = doors[0]; if (d) { const s = d[0] > 0 ? -1 : 1, x = d[0] + s * (d[3] / 2 + 0.36); k.lathe('plank', x, 0, f + 0.36, [[0.13, 0], [0.17, 0.28], [0.15, 0.28], [0.12, 0.2], [0, 0.2]], { n: 9 }); k.bar(IRON, [x - 0.16, 0.28, f + 0.36], [x + 0.16, 0.28, f + 0.42], 0.012, { n: 4 }); k.bar('driftwood', [x + s * 0.24, 0.25, f + 0.24], [x + s * 0.32, 1.4, f + 0.08], 0.02, { n: 5 }); k.bar('thatch', [x + s * 0.23, 0, f + 0.26], [x + s * 0.24, 0.3, f + 0.24], 0.09, { top: 0.03, n: 7 }); k.box('wicker', d[0], 0.02, f + 0.5, 0.8, 0.03, 0.42, { t: 0.85 }); }
  }
}

/** Phiến đá hình quạt nằm phẳng trên mặt đất. */
function wedge(k, mat, r0, r1, a0, a1, y, t) {
  const P = [], n = 3, p = (r, a) => [Math.sin(a) * r, y, Math.cos(a) * r];
  for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n; P.push(...p(r0, a), ...p(r1, a), ...p(r1, b), ...p(r0, a), ...p(r1, b), ...p(r0, b)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap((v, i) => (i % 3 === 1 ? [] : [v / 2])), 2)); g.computeVertexNormals(); k.add(mat, g, t);
}
/** Vòng đá khảm quanh đài: hai dải nan quạt, mặt trời mười hai tia; nhiều viên đã mất. */
function mosaic(k) {
  const gone = (i) => rnd(i * 5.3) < 0.13, S = 'đá tượng', C = [[0.42, 0.36, 0.27], [0.2, 0.24, 0.29], [0.38, 0.17, 0.12]];
  for (let i = 0; i < 64; i++) { const a = (i / 64) * PI * 2, b = a + 0.088; if (!gone(i)) wedge(k, S, 5.05, 5.5, a, b, 0.03, C[i % 2].map((v) => v * (0.9 + rnd(i) * 0.2))); if (!gone(i + 99)) wedge(k, S, 7.05, 7.6, a, b, 0.03, C[(i + 1) % 2].map((v) => v * (0.9 + rnd(i + 9) * 0.2))); }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2, tip = i % 2 ? 6.35 : 6.95; if (!gone(i + 300)) for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const q = 5.62 + (j / 4) * (tip - 5.62), e = 5.62 + ((j + 0.9) / 4) * (tip - 5.62), W = 0.1 * (1 - j / 4) + 0.012; wedge(k, S, q, e, a + (s < 0 ? -W : 0.004), a + (s < 0 ? -0.004 : W), 0.03, (i % 2 ? C[1] : C[2]).map((v) => v * (s < 0 ? 0.85 : 1.12))); } }
}
const chain = (k, a, b, sag) => { const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag, a[2] + (b[2] - a[2]) * t]; for (let i = 0; i < 12; i++) k.bar(IRON, at(i / 12), at((i + 0.8) / 12), i % 2 ? 0.03 : 0.018, { n: 4 }); };
/** Cọc đá nối xích, một nhịp xích đã đứt. */
const bollards = (broken) => (k) => {
  for (const s of [-1, 1]) { k.box('đá tượng', s * 1.1, 0, 0, 0.42, 0.12, 0.42, { t: 0.6 }); k.lathe('đá tượng', s * 1.1, 0.12, 0, [[0.16, 0], [0.13, 0.08], [0.12, 0.55], [0.17, 0.6], [0.17, 0.68], [0.1, 0.72], [0.14, 0.82], [0.09, 0.93], [0, 0.96]], { n: 10, t: [0.44, 0.43, 0.39] }); k.lathe(IRON, s * 1.1, 0.5, 0, [[0.14, 0], [0.14, 0.07]], { n: 10 }); }
  if (broken) { chain(k, [-1, 0.54, 0], [-0.75, 0.03, 0.1], 0); chain(k, [-0.75, 0.03, 0.1], [0.1, 0.03, 0.22], 0); } else chain(k, [-1, 0.54, 0], [1, 0.54, 0], 0.24);
};
/** Dây cờ đuôi nheo từ hội chợ cuối cùng, bạc màu, rụng vài lá. */
const bunting = (k) => {
  const L = 8.6, at = (t) => [-L / 2 + L * t, 3.9 - Math.sin(t * PI) * 0.8, 0], C = ['#8f5a4c', '#9a8a5e', '#5f7278', '#a79c86', '#6f7a58'];
  for (const s of [-1, 1]) { k.rod('log', s * L / 2, 0, 0, 0.075, 4.1, { top: 0.05 }); k.lump(GOLD, s * L / 2, 4.12, 0, 0.1, 0.1, 0.1, { n: 2, t: 0.7 }); k.lathe('rock', s * L / 2, 0, 0, [[0.3, 0], [0.26, 0.22], [0.09, 0.3]], { n: 8 }); }
  for (let i = 0; i < 16; i++) k.bar('ropecoil', at(i / 16), at((i + 1) / 16), 0.014, { n: 4 });
  for (let i = 1; i < 20; i++) { if (rnd(i * 3.7) < 0.24) continue; const [x, y] = at(i / 20), h = 0.32 + rnd(i) * 0.12; k.slab('cloth', [[x - 0.15, y], [x + (rnd(i) - 0.5) * 0.12, y - h], [x + 0.15, y]], 0, 0.012, { t: C[i % 5] }); }
};
/** Cột chỉ đường ở ngã ba: bốn tấm gỗ mũi tên, tấm Sylvalen gãy. */
const fingerpost = (k) => {
  k.lathe('ashlar', 0, 0, 0, [[0.55, 0], [0.55, 0.15], [0.4, 0.2], [0.36, 0.42], [0, 0.42]], { n: 8 }); k.box('beam', 0, 0.3, 0, 0.2, 3.1, 0.2, { grain: 1 }); k.lathe('copper', 0, 3.4, 0, [[0.2, 0], [0.16, 0.1], [0, 0.34]], { n: 4 });
  const arm = (text, y, s, w, rz = 0) => k.at(0, y, 0.14, 0, () => k.turn(rz, () => { k.slab('plank', [[s * -0.25, 0], [s * w, 0], [s * (w + 0.26), 0.2], [s * w, 0.4], [s * -0.25, 0.4]], 0, 0.07, { t: 0.95 }); k.card('biển:' + text, s * (w / 2 - 0.05), 0.04, 0.085, w - 0.05, 0.32); for (const q of [0.08, 0.32]) k.lump(IRON, 0, q, 0.09, 0.025); }));
  arm('Peacehaven', 2.75, 1, 1.35, 0.03); arm('Aurelia', 2.25, 1, 1.15, -0.02); arm('Bến Cảng', 2.5, -1, 1.2, 0.02); k.at(0, 1.72, 0.14, 0, () => k.turn(0.5, () => { k.box('plank', -0.45, 0, 0, 0.95, 0.36, 0.06, { grain: 1, t: 0.7 }); k.card('biển:Sylvalen', -0.45, 0.03, 0.05, 0.85, 0.28); })); k.card('ivy', 0.05, 0.3, 0.2, 0.5, 1.5);
};
const chess = (k) => {
  k.lathe('ashlar', 0, 0, 0, [[0.3, 0], [0.16, 0.12], [0.13, 0.55], [0.3, 0.64]], { n: 8 }); k.box('đá tượng', 0, 0.64, 0, 0.95, 0.08, 0.95, { t: 0.7 }); const g = new THREE.PlaneGeometry(0.72, 0.72); g.rotateX(-HALF).translate(0, 0.728, 0); k.add('bàn cờ', g);
  for (let i = 0; i < 13; i++) { const x = (Math.floor(rnd(i) * 8) - 3.5) * 0.09, z = (Math.floor(rnd(i + 30) * 8) - 3.5) * 0.09; k.lathe(i % 2 ? '#3a2c22' : '#e6dac0', x, 0.73, z, [[0.032, 0], [0.015, 0.04], [0.026, 0.07 + rnd(i) * 0.04], [0, 0.11 + rnd(i) * 0.04]], { n: 6 }); }
  for (const s of [-1, 1]) k.lathe('log', s * 0.85, 0, 0, [[0.2, 0], [0.18, 0.42], [0, 0.42]], { n: 9 }); k.lathe('copper', 0.4, 0.72, -0.4, [[0.05, 0], [0.06, 0.12], [0.045, 0.12], [0, 0.03]], { n: 7 });
};
const tub = (seed) => (k) => { k.lathe('plank', 0, 0, 0, [[0.4, 0], [0.5, 0.25], [0.48, 0.5], [0.42, 0.5], [0.4, 0.42], [0, 0.42]], { n: 12, t: 0.8 }); for (const y of [0.1, 0.36]) k.lathe(IRON, 0, y, 0, [[0.47 + y * 0.08, 0], [0.47 + y * 0.08, 0.05]], { n: 12 }); for (let i = 0; i < 4; i++) k.card(seed && i % 2 ? 'greens' : 'flowers', 0, 0.4, (i % 2) * 0.1, 1.05, 0.42, { ry: (i / 4) * PI + 0.2 }); k.lump('lawnedge', 0, 0.42, 0, 0.36, 0.13, 0.36, { rough: 0.4 }); };
const junk = (k) => { k.crate(-0.5, 0, 0, 0.5, 0.3, 0.75); k.lathe('wicker', 0.25, 0, 0.15, [[0.2, 0], [0.3, 0.26], [0.26, 0.26], [0.18, 0.1], [0, 0.1]], { n: 10 }); k.at(0.75, 0.2, -0.05, 0.5, () => k.turn(HALF * 0.9, () => k.lathe('wicker', 0, -0.1, 0, [[0.16, 0], [0.25, 0.24], [0.21, 0.24], [0.14, 0.05]], { n: 10, t: 0.85 }))); for (let i = 0; i < 5; i++) k.lump(i % 2 ? '#a34a34' : '#b98a3e', 0.2 + (rnd(i) - 0.5) * 0.3, 0.14 + rnd(i + 3) * 0.06, 0.15 + (rnd(i + 6) - 0.5) * 0.25, 0.075, 0.07, 0.075); for (let i = 0; i < 6; i++) k.box('rock', -0.1 + rnd(i) * 0.9, 0.01, 0.45 + rnd(i + 5) * 0.25, 0.12, 0.03, 0.1, { ry: i, t: [1, 0.62, 0.46] }); k.lathe('rock', -0.95, 0, 0.35, [[0.12, 0], [0.2, 0.16], [0.17, 0.34], [0.1, 0.42], [0.13, 0.47]], { n: 10, t: [1.05, 0.66, 0.48] }); };
const barrow = (k) => { k.box('plank', 0, 0.42, 0, 1.3, 0.07, 0.75, { grain: 1 }); for (const s of [-1, 1]) { k.box('greyplank', 0, 0.49, s * 0.37, 1.3, 0.24, 0.05, { grain: 1 }); k.bar('beam', [-0.6, 0.45, s * 0.33], [-1.35, 0.62, s * 0.3], 0.035, { n: 5 }); k.box('beam', -0.5, 0, s * 0.3, 0.07, 0.44, 0.07); } k.wheel(0.55, 0.34, 0.45, 0.34); k.wheel(0.55, 0.34, -0.45, 0.34); k.sack(-0.25, 0.49, 0.05, 0.85); k.sack(0.2, 0.49, -0.1, 0.8, '#a8926a'); k.at(0.35, 0.5, 0.12, 0.3, () => k.lathe('rock', 0, 0, 0, [[0.09, 0], [0.15, 0.13], [0.08, 0.3], [0.1, 0.34]], { n: 9, t: [1.05, 0.66, 0.48] })); };
/** Giá treo vải, thảm của người Elf bán rẻ. */
const rack = (k) => { for (const s of [-1, 1]) { k.bar('beam', [s * 1.05, 0, -0.3], [s * 1, 1.75, 0], 0.04); k.bar('beam', [s * 1.05, 0, 0.3], [s * 1, 1.75, 0], 0.04); } k.bar('beam', [-1.15, 1.72, 0], [1.15, 1.72, 0], 0.035); [['#7a4038', 0.42, 1.2], ['#4a6a6c', 0.38, 0.95], ['#a08848', 0.4, 1.1], ['#5a5a7c', 0.36, 0.85]].forEach(([t, w, h], i) => { const x = -0.75 + i * 0.5; for (const z of [-0.05, 0.05]) k.box('cloth', x, 1.76 - h, z, w, h, 0.02, { t }); k.box('cloth', x, 1.75, 0, w, 0.02, 0.12, { t }); k.box(GOLD, x, 1.82 - h, 0.063, w, 0.035, 0.006, { t: 0.8 }); k.box(GOLD, x, 1.9 - h, 0.063, w, 0.015, 0.006, { t: 0.8 }); }); };
const flat = (mat, w, d) => (k) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-HALF).translate(0, 0.035, 0); k.add(mat, g); };
/** Thang tựa, giàn giáo dở dang của thợ sửa bỏ ngang. */
const scaffold = (k) => { for (const x of [-1.1, 1.1]) for (const z of [-0.45, 0.45]) k.rod('log', x, 0, z, 0.055, 3.3, { n: 6 }); for (const y of [1.35, 2.7]) { for (const z of [-0.45, 0.45]) k.bar('log', [-1.35, y, z], [1.35, y, z], 0.045, { n: 6 }); for (let i = 0; i < 4; i++) k.box('greyplank', 0, y + 0.04, -0.34 + i * 0.23, 2.5 - (i % 2) * 0.3, 0.05, 0.21, { grain: 1, t: 0.85 + rnd(i) * 0.3 }); } k.bar('log', [-1.1, 0.1, 0.47], [1.1, 1.35, 0.47], 0.035, { n: 5 }); for (const s of [-0.18, 0.18]) k.bar('beam', [0.75 + s, 0, 0.95], [0.75 + s, 2.95, 0.46], 0.03, { n: 5 }); for (let i = 1; i < 9; i++) k.bar('beam', [0.57, i * 0.32, 0.95 - i * 0.053], [0.93, i * 0.32, 0.95 - i * 0.053], 0.022, { n: 5 }); k.lathe('plank', -0.6, 1.44, 0.1, [[0.12, 0], [0.16, 0.24], [0.14, 0.24], [0, 0.18]], { n: 9 }); for (let i = 0; i < 6; i++) k.box('ashlar', -0.75 + (i % 3) * 0.36, Math.floor(i / 3) * 0.2, 0, 0.32, 0.19, 0.3, { t: 0.9 }); };

export const DETAILS = {
  'vòng khảm': mosaic, 'cọc xích': bollards(false), 'cọc xích đứt': bollards(true), 'dây cờ': bunting, 'cột chỉ đường': fingerpost, 'bàn cờ đá': chess, 'thùng hoa 0': tub(0), 'thùng hoa 1': tub(1), 'đồ chợ bỏ': junk, 'xe đẩy': barrow, 'giá vải': rack,
  'lá rụng 0': flat('lá khô', 1.6, 1.5), 'lá rụng 1': flat('lá khô', 1, 0.9), 'nắp cống': flat('nắp cống', 0.8, 0.8), 'giàn giáo': scaffold,
};
