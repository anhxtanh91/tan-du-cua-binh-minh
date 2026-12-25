// Phần chỉ lộ ra khi công trình hạ xuống để không che Kael: mái thấp của nhà, mặt tường thành phủ cỏ rêu.
// Vân có tiền tố 'thấp:' đi theo mặt cắt (batch.js): y = 0 là đúng mặt cắt, lúc công trình đứng cao thì ẩn hẳn.
import * as THREE from 'three';
import { rnd } from './slum.js';

const HALF = Math.PI / 2, T = 'thấp:';
/** Nhà che Kael hạ xuống còn một mái thấp có sống mái, ống khói, cửa trời, rêu. */
export function lowRoof(k, w, d, { mat = 'roof', y = 0, seed = 1, h = Math.min(0.8, Math.min(w, d) * 0.17) } = {}) {
  const r = (i) => rnd(seed * 7.7 + i * 3.3), a = Math.min(w, d) * (w > 8 ? 0.32 : 0.5), P = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]], Q = P.map(([x, z]) => [x - Math.sign(x) * a, z - Math.sign(z) * a]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, L = Math.hypot(h, a), pos = [], uv = [], along = (q) => (i % 2 ? q[1] : q[0]) / 2;
    for (const [q, t] of [[P[i], 0], [P[j], 0], [Q[j], 1], [P[i], 0], [Q[j], 1], [Q[i], 1]]) { pos.push(q[0], y + t * h, q[1]); uv.push(along(q), (t * L) / 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); k.add(T + mat, g, i === 0 ? 1.6 : 1.35);
    // ngói úp trên bốn đường hồi
    const n = Math.round(Math.hypot(L, a) / 0.34); for (let q = 0; q < n; q++) { const t = (q + 0.5) / n; k.lump(T + mat, P[i][0] + (Q[i][0] - P[i][0]) * t, y + h * t + 0.02, P[i][1] + (Q[i][1] - P[i][1]) * t, 0.15, 0.07, 0.15, { t: 1.1 + r(q + i) * 0.4, n: 0 }); }
  }
  const [x0, x1, z0, z1] = [Q[0][0], Q[1][0], Q[2][1], Q[0][1]];
  for (let x = x0; x <= x1 + 0.01; x += 0.36) for (const z of z1 - z0 > 0.3 ? [z0, z1] : [(z0 + z1) / 2]) k.box(T + mat, x, y + h - 0.04, z, 0.33, 0.12, 0.26, { t: 1.1 + r(x) * 0.35 });
  if (z1 - z0 > 0.3) { k.box(T + 'rock', 0, y + h - 0.07, (z0 + z1) / 2, x1 - x0, 0.06, z1 - z0, { t: 0.9 }); for (let x = x0 + 1; x < x1 - 0.6; x += 2.1) { k.box(T + 'pale', x, y + h - 0.02, (z0 + z1) / 2, 1.1, 0.16, Math.min(1.3, z1 - z0 - 0.4)); k.at(x, y + h + 0.15, (z0 + z1) / 2, 0, () => { const g = new THREE.PlaneGeometry(0.9, Math.min(1.1, z1 - z0 - 0.55)).rotateX(-HALF); k.add(T + 'blue', g); }); } }
  // diềm máng nước, ống khói cụt, cửa trời, rêu và cỏ mọc trên ngói
  for (const s of [-1, 1]) { k.box(T + 'beam', 0, y - 0.06, s * d / 2, w + 0.06, 0.1, 0.1, { grain: 1 }); k.box(T + 'beam', s * w / 2, y - 0.06, 0, 0.1, 0.1, d + 0.06, { grain: 1 }); }
  const cx = (r(1) < 0.5 ? -1 : 1) * w * 0.27, cz = -d * 0.12; k.box(T + 'brick', cx, y + h * 0.4, cz, 0.62, h * 0.6 + 0.22, 0.55); k.box(T + 'rock', cx, y + h + 0.22, cz, 0.76, 0.1, 0.68); for (const s of [-1, 1]) k.rod(T + 'tile', cx + s * 0.15, y + h + 0.3, cz, 0.09, 0.2, { n: 6, t: 0.85 });
  k.at(-cx * 0.8, y + h * 0.42, d * 0.27, 0, () => { k.box(T + 'beam', 0, 0, 0, 0.8, 0.13, 0.66, { rx: Math.atan2(h, a), grain: 1 }); const g = new THREE.PlaneGeometry(0.62, 0.48).rotateX(-HALF + Math.atan2(h, a)).translate(0, 0.14, 0.01); k.add(T + 'warm', g); });
  for (let i = 0; i < Math.round(w * 1.1); i++) { const t = 0.05 + r(i + 20) * 0.75, s = r(i + 50) < 0.7 ? 1 : -1; k.lump(T + 'lawnedge', (r(i + 80) - 0.5) * (w - a * 2 * t - 0.4), y + h * t, s * (d / 2 - a * t), 0.16 + r(i + 5) * 0.22, 0.05, 0.12 + r(i + 9) * 0.1, { n: 1, t: [0.75, 0.8, 0.6] }); }
}

/** Mặt tường thành đã hạ: gờ đá hai mép, phiến lát lệch màu, rêu, cỏ và hoa dại mọc trong kẽ. */
export function crest(k, x, z, w, d, { seed = 1, rim = 'pale', stone = 'rock' } = {}) {
  const y = 0, r = (i) => rnd(seed * 5.3 + i * 2.9 + x), W = w - 0.1, D = d - 0.1, m = Math.max(2, Math.round(W / 0.8)), n = Math.max(2, Math.round(D / 0.8));
  for (const s of [-1, 1]) { for (let i = 0; i < m; i++) if (r(i + s * 40) > 0.14) k.box(T + rim, x - W / 2 + ((i + 0.5) * W) / m, y - 0.1, z + s * (D / 2 - 0.16), (W / m) * 0.95, 0.22 + r(i + s * 9) * 0.1, 0.32, { t: 0.82 + r(i + s) * 0.25 }); for (let i = 1; i < n - 1; i++) k.box(T + rim, x + s * (W / 2 - 0.16), y - 0.1, z - D / 2 + ((i + 0.5) * D) / n, 0.32, 0.22 + r(i + 7) * 0.08, (D / n) * 0.95, { t: 0.82 + r(i + 3) * 0.25 }); }
  const S = W * D; for (let i = 0; i < S * 0.55; i++) k.box(T + (r(i + 60) < 0.5 ? stone : rim), x + (r(i) - 0.5) * (W - 1.3), y - 0.1, z + (r(i + 30) - 0.5) * (D - 1.3), 0.5 + r(i + 4) * 0.5, 0.115 + (i % 5) * 0.006, 0.4 + r(i + 8) * 0.3, { t: 0.72 + r(i + 90) * 0.35 });
  for (let i = 0; i < S * 0.4; i++) k.lump(T + 'lawnedge', x + (r(i + 11) - 0.5) * (W - 0.7), y, z + (r(i + 51) - 0.5) * (D - 0.7), 0.14 + r(i) * 0.3, 0.05 + r(i + 2) * 0.05, 0.12 + r(i + 6) * 0.18, { n: 1, t: [0.8, 0.85, 0.62] });
  for (let i = 0; i < S * 0.16; i++) k.card(T + (r(i + 17) < 0.6 ? 'greens' : 'flowers'), x + (r(i + 21) - 0.5) * (W - 1), y, z + (r(i + 71) - 0.5) * (D - 0.7), 0.5 + r(i) * 0.35, 0.24 + r(i + 5) * 0.12);
}
