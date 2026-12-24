// Làng chài nhà sàn: nhà tròn mái rơm, sàn tre trên cọc, cầu ván, cầu thang tre, dù rơm, thuyền trái cây, dây phơi, cờ, cây cọ.
// Mỗi hàm nhận bộ dựng k (Props trong props.js). Sàn thấp ngang cầu cảng (mặt sàn 0,13 m), sàn cao hơn một bậc 1,3 m.
import * as THREE from 'three';

const PI = Math.PI, HALF = PI / 2;
const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const LOW = 0.13, HIGH = 1.43;
const MID = 0.78, TOP = 2.08;                    // cụm dựng sẵn: cao hẳn khỏi mặt nước, lối ván dốc dần xuống ngang cầu cảng
const DEEP = -3;                                // cọc cắm sâu dưới mặt nước
const ROPE = '#a98a52', DARK = '#1d130d';
const FRUIT = { táo: ['#c22a2a', '#d8402f', '#a81f2b'], chuối: ['#f0c832', '#e6b325', '#f6dc58'], cam: ['#f08a24', '#e6741c', '#f7a63c'], dừa: ['#7fae3a', '#93c048', '#6a9930'] };

// ------------------------------------------------------------------ mảnh ghép
const bam = (k, a, b, r = 0.055, t = 1) => k.bar('bamboo', a, b, r, { n: 7, t: [t * 0.86, t * 0.84, t * 0.72] });
/** Nút dây buộc ở chỗ hai cây tre gặp nhau. */
const knot = (k, x, y, z, r = 0.075) => k.lump('cloth', x, y, z, r, r * 0.9, r, { t: ROPE, n: 0 });

/** Một lớp rơm hình nón cụt, chân mái xơ xác, dưới mái tối. */
function straw(k, y0, r0, y1, r1, o = {}) {
  const n = 28, rows = 4, seed = o.seed ?? 1, pos = [], uv = [], P = (i, j) => {
    const v = j / rows, a = (i / n) * PI * 2, r = r0 + (r1 - r0) * v + (o.bulge ?? 0.1) * Math.sin(v * PI), w = j ? 1 + (rnd((i % n) + j * 31 + seed) - 0.5) * 0.03 : 1 + (rnd((i % n) + seed * 7) - 0.5) * 0.05;
    return [[Math.sin(a) * r * w, y0 + (y1 - y0) * v - (j ? 0 : rnd((i % n) + seed * 3) * 0.06), Math.cos(a) * r * w], [(a * r0) / 2, (v * Math.hypot(r0 - r1, y1 - y0)) / 2 + rnd(seed) * 0.5]];
  };
  const quad = (a, b, c, d) => { for (const q of [a, b, c, a, c, d]) { pos.push(...q[0]); uv.push(...q[1]); } };
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1));
  const mk = (p, u) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g; };
  const lit = (o.t ?? 1), span = Math.max(0.01, y1 - y0);
  k.add('straw', mk(pos, uv), (x, y, z) => { const v = (y - y0) / span, s = lit * (0.8 - 0.52 * v * v + (rnd(Math.round(Math.atan2(x, z) * 9) + seed) - 0.5) * 0.24); return [s * 1.02, s * 0.93, s * 0.8]; });
  // tua rơm rủ ở chân mái và mặt dưới tối
  const fp = [], fu = [], up = [], uu = [];
  for (let i = 0; i < n; i++) {
    const A = P(i, 0)[0], B = P(i + 1, 0)[0], h = 0.24, dn = (q) => [q[0] * 1.035, q[1] - h, q[2] * 1.035], a = i / 3, b = (i + 1) / 3;
    for (const [q, u] of [[dn(A), [a, 0]], [dn(B), [b, 0]], [B, [b, 1]], [dn(A), [a, 0]], [B, [b, 1]], [A, [a, 1]]]) { fp.push(...q); fu.push(...u); }
    const c = [0, y0 + 0.18, 0];
    for (const q of [B, A, c]) { up.push(...q); uu.push(q[0] / 2, q[2] / 2); }
  }
  k.add('fringestraw', mk(fp, fu), [0.8 * lit, 0.72 * lit, 0.6 * lit]);
  k.add('straw', mk(up, uu), 0.38);
}
/** Chỏm mái: bó rơm buộc dây, mấy que tre bắt chéo. */
function crown(k, y, r = 0.26) {
  k.lathe('straw', 0, y - 0.06, 0, [[r, 0], [r * 0.72, 0.16], [r * 0.95, 0.3], [0, 0.4]], { n: 9 });
  k.lathe('cloth', 0, y + 0.07, 0, [[r * 0.8, 0], [r * 0.86, 0.04], [r * 0.8, 0.08]], { n: 9, t: ROPE });
  for (const a of [0.3, 1.5, 2.6]) { const c = Math.cos(a) * 0.36, s = Math.sin(a) * 0.36; bam(k, [-c, y - 0.05, -s], [c, y + 0.42, s], 0.028); }
}
/** Nhà tròn vách ván, cửa treo rèm. kind: 'rộng' mái xoè nhiều lớp, 'vòm' mái cao như tổ ong. */
function hut(k, kind, y = 0, o = {}) {
  const tall = kind === 'vòm', R = tall ? 1.42 : 1.72, H = tall ? 1.72 : 1.8;
  k.lathe('clap', 0, y, 0, [[R + 0.05, 0], [R, 0.1], [R, H]], { n: 16, t: [1.5, 1.4, 1.2] });
  k.lathe('beam', 0, y, 0, [[R + 0.09, 0], [R + 0.09, 0.13], [R, 0.15]], { n: 16, t: 1.1 });
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * PI * 2; k.bar('log', [Math.sin(a) * (R + 0.02), y, Math.cos(a) * (R + 0.02)], [Math.sin(a) * (R + 0.05), y + H, Math.cos(a) * (R + 0.05)], 0.075, { t: 1.12 }); }
  // cửa: hai cột đẽo choãi chân, rèm vải kéo sang hai bên
  const z = R * 0.985, w = 0.92, h = 1.42;
  k.box(DARK, 0, y, z - 0.12, w, h, 0.2);
  k.card('curtain', 0, y + 0.06, z + 0.03, w, h - 0.06);
  for (const s of [-1, 1]) { k.bar('carved', [s * 0.66, y, z + 0.1], [s * 0.53, y + h + 0.12, z + 0.05], 0.15, { top: 0.1, n: 7 }); k.lump('carved', s * 0.525, y + h + 0.16, z + 0.05, 0.12, 0.1, 0.12, { t: 1.2 }); }
  bam(k, [-0.82, y + h + 0.05, z + 0.16], [0.82, y + h + 0.05, z + 0.16], 0.05);
  // cửa sổ chống: tấm liếp bật lên bằng que
  for (const a of tall ? [0.98, -0.98] : [0.86, -0.86, 2.4, -2.4]) k.at(Math.sin(a) * R, y, Math.cos(a) * R, a, () => {
    k.box(DARK, 0, 0.72, -0.05, 0.5, 0.44, 0.12); k.card('warm', 0, 0.73, 0.02, 0.44, 0.4, { t: 0.75 });
    for (const s of [-1, 1]) k.box('carved', s * 0.29, 0.66, 0.02, 0.08, 0.56, 0.1, { grain: 1 });
    k.box('carved', 0, 0.62, 0.04, 0.72, 0.08, 0.16, { grain: 1 });
    k.box('clap', 0, 1.05, 0.24, 0.62, 0.05, 0.5, { rx: 0.42, t: 1.35 }); bam(k, [0.2, 0.72, 0.06], [0.24, 1, 0.4], 0.02);
  });
  // mái
  const Y = y + H - 0.12;
  if (tall) {
    const T = [[0, 2.08, 0.72, 1.62], [0.56, 1.84, 1.24, 1.36], [1.06, 1.56, 1.72, 1.04], [1.52, 1.22, 2.12, 0.66], [1.92, 0.82, 2.5, 0.16]];
    T.forEach(([a, r0, b, r1], i) => straw(k, Y + a, r0, Y + b, r1, { seed: i + 3, bulge: 0.12, t: 0.94 + i * 0.03 }));
    crown(k, Y + 2.46, 0.24);
  } else {
    const T = [[0, 2.62, 0.62, 1.86], [0.42, 2.1, 1.02, 1.3], [0.86, 1.5, 1.5, 0.72], [1.34, 0.9, 1.9, 0.2]];
    T.forEach(([a, r0, b, r1], i) => straw(k, Y + a, r0, Y + b, r1, { seed: i + 13, bulge: 0.08, t: 0.94 + i * 0.03 }));
    crown(k, Y + 1.88);
  }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + 0.2, r = tall ? 1.95 : 2.42; bam(k, [Math.sin(a) * (R - 0.05), Y + 0.26, Math.cos(a) * (R - 0.05)], [Math.sin(a) * r, Y - 0.03, Math.cos(a) * r], 0.035); }
  k.solidRod(0, y, 0, R + 0.08, 3.2);
  if (o.rug !== false) rug(k, 0, y + 0.012, R + 0.62, 1.5, 0.85, o.rug ?? 'rugred');
  if (o.light !== false) k.light(0, y + 1.1, R + 0.55, 4.5, 0.9);
}
/** Tấm trải nằm phẳng. */
function rug(k, x, y, z, w, d, mat = 'rugred', ry = 0) { const g = new THREE.PlaneGeometry(w, d).rotateX(-HALF); if (ry) g.rotateY(ry); k.add(mat, g.translate(x, y + 0.012, z)); }

/** Lan can tre từ (x0, z0) tới (x1, z1), chân ở y. */
function rail(k, x0, z0, x1, z1, y) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.1)), P = (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], ux = (x1 - x0) / L, uz = (z1 - z0) / L;
  for (let i = 0; i <= n; i++) { const [x, z] = P(i / n); bam(k, [x, y - 0.25, z], [x, y + 0.68, z], 0.06); knot(k, x, y + 0.52, z); knot(k, x, y + 0.27, z, 0.068); }
  for (const h of [0.27, 0.52]) bam(k, [x0 - ux * 0.16, y + h, z0 - uz * 0.16], [x1 + ux * 0.16, y + h, z1 + uz * 0.16], 0.042);
  k.at((x0 + x1) / 2, 0, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0), () => k.solid(0, y, 0, L, 1.1, 0.12));
}
/**
 * Sàn ván trên cọc tre, tâm (x, z), rộng w (theo x), sâu d (theo z), mặt sàn ở y. Ván chạy ra phía trước, đầu ván thò thụt.
 * rails: các đoạn lan can [x0, z0, x1, z1] tính từ tâm sàn.
 */
function deck(k, x, z, w, d, y, o = {}) {
  const seed = o.seed ?? 1;
  k.at(x, 0, z, 0, () => {
    const n = Math.round(w / 0.31), s = w / n;
    for (let i = 0; i < n; i++) {
      const f = rnd(i + seed) * 0.22, b = rnd(i + seed * 5) * 0.12, L = d + f + b, X = -w / 2 + (i + 0.5) * s, t = 0.82 + rnd(i + seed * 9) * 0.36, cut = d > 2.6 ? (rnd(i + seed * 3) - 0.5) * d * 0.55 : null;
      const board = (z0, z1, q) => k.box('deckold', X, y - 0.115 + rnd(i * 3 + q) * 0.014, (z0 + z1) / 2, s - 0.03, 0.115, z1 - z0 - 0.02, { grain: 1, t: t * (q ? 1.07 : 1) });
      if (cut === null) board(-d / 2 - b, d / 2 + f, 0); else { board(-d / 2 - b, cut, 0); board(cut, d / 2 + f, 1); }
      if (L > 0 && i % 2 === 0) k.box('#3c2817', X, y - 0.003, d / 2 - 0.16, 0.05, 0.012, 0.05);
    }
    // dầm tre: đầu tròn thò ra trước, hai cây chạy ngang bên dưới
    const m = Math.max(2, Math.round(w / 0.8));
    for (let i = 0; i <= m; i++) { const X = -w / 2 + 0.12 + (i * (w - 0.24)) / m; bam(k, [X, y - 0.17, -d / 2 - 0.12], [X, y - 0.17, d / 2 + 0.3 + rnd(i + seed) * 0.1], 0.075, 0.95); k.bar(DARK, [X, y - 0.17, d / 2 + 0.3 + rnd(i + seed) * 0.1], [X, y - 0.17, d / 2 + 0.31 + rnd(i + seed) * 0.1], 0.045, { n: 7 }); }
    for (const q of [-1, 1]) bam(k, [-w / 2 - 0.26, y - 0.31, q * (d / 2 - 0.02)], [w / 2 + 0.26, y - 0.31, q * (d / 2 - 0.02)], 0.075, 0.9);
    const px = Math.max(1, Math.round(w / 1.9)), pz = Math.max(1, Math.round(d / 2.4));
    for (let i = 0; i <= px; i++) for (let j = 0; j <= pz; j++) {
      if (i > 0 && i < px && j > 0 && j < pz) continue;
      const X = -w / 2 + 0.06 + (i * (w - 0.12)) / px, Z = -d / 2 + 0.1 + (j * (d - 0.2)) / pz;
      bam(k, [X, DEEP, Z], [X, y - 0.1, Z], 0.095, 0.85); knot(k, X, y - 0.31, Z, 0.12);
      if (y > 1 && i < px && (j === pz || j === 0)) { const X1 = -w / 2 + 0.06 + ((i + 1) * (w - 0.12)) / px; bam(k, [X, y - 1.25, Z], [X1, y - 0.4, Z], 0.045, 0.8); bam(k, [X, y - 0.4, Z], [X1, y - 1.25, Z], 0.045, 0.8); }
      if (i < px && (j === pz || j === 0)) { const X1 = -w / 2 + 0.06 + ((i + 1) * (w - 0.12)) / px; bam(k, [X - 0.1, y - 0.62, Z + 0.09], [X1 + 0.1, y - 0.62, Z + 0.09], 0.05, 0.8); }
    }
    for (const r of o.rails ?? []) rail(k, ...r, y);
    k.solid(0, y - 0.22, 0.05, w, 0.22, d + 0.1);
    k.floor(0, 0.05, w, d + 0.1, y);
  });
}
/** Cầu thang: chân ở (x, z) cao y0, đi lên về phía -z (sau khi xoay ry) tới y1. */
function steps(k, x, z, y0, y1, w = 1.5, ry = 0, rails = true) {
  k.at(x, 0, z, ry, () => {
    const H = y1 - y0, run = H * 1.3, n = Math.round(H / 0.16), a = Math.atan2(H, run), L = Math.hypot(H, run);
    for (let i = 0; i < n; i++) { const t = (i + 0.7) / n; bam(k, [-w / 2 - 0.05, y0 + H * t - 0.05, -run * t], [w / 2 + 0.05, y0 + H * t - 0.05, -run * t], 0.062, 0.85 + rnd(i) * 0.3); k.box('deckold', 0, y0 + H * t - 0.03, -run * t + 0.05, w - 0.12, 0.05, 0.2, { grain: 1, t: 0.9 + rnd(i + 5) * 0.3 }); }
    for (const s of [-1, 1]) {
      bam(k, [s * w / 2, y0 - 0.3, 0.12], [s * w / 2, y1 - 0.08, -run], 0.075, 0.9);
      if (!rails) continue;
      bam(k, [s * (w / 2 + 0.02), y0 - 0.5, 0.05], [s * (w / 2 + 0.02), y0 + 0.75, 0.05], 0.055); bam(k, [s * (w / 2 + 0.02), y0 + 0.62, 0.12], [s * (w / 2 + 0.02), y1 + 0.52, -run], 0.042); knot(k, s * (w / 2 + 0.02), y0 + 0.62, 0.05);
      k.at(0, 0, 0, 0, () => k.solid(s * (w / 2 + 0.05), y0, -run / 2, 0.1, H + 0.8, run));
    }
    k.solid(0, (y0 + y1) / 2 - 0.2 / Math.cos(a), -run / 2, w, 0.2, L, { rx: a });
  });
}
/** Lối ván ghép ngang, tấm nào tấm nấy lệch nhau. Chạy theo z, dài len. */
function planks(k, x, z, len, w, y, seed = 3) {
  k.at(x, 0, z, 0, () => {
    const n = Math.round(len / 0.36), s = len / n;
    for (let i = 0; i < n; i++) k.box('deckold', (rnd(i + seed) - 0.5) * 0.26, y - 0.08 + rnd(i + seed * 2) * 0.012, -len / 2 + (i + 0.5) * s, w + (rnd(i + seed * 3) - 0.5) * 0.4, 0.08, s - 0.03, { grain: 1, ry: (rnd(i + seed * 5) - 0.5) * 0.09, t: 0.82 + rnd(i + seed * 7) * 0.38 });
    for (const q of [-1, 1]) {
      bam(k, [q * (w / 2 - 0.25), y - 0.16, -len / 2], [q * (w / 2 - 0.25), y - 0.16, len / 2], 0.075, 0.9);
      const m = Math.max(1, Math.round(len / 2));
      for (let i = 0; i <= m; i++) { const Z = -len / 2 + 0.2 + (i * (len - 0.4)) / m; bam(k, [q * (w / 2 + 0.06), DEEP, Z], [q * (w / 2 + 0.06), y + (i % 2 ? 0.1 : 0.34), Z], 0.08, 0.88); knot(k, q * (w / 2 + 0.06), y - 0.14, Z, 0.1); if (q > 0) bam(k, [-w / 2 - 0.2, y - 0.22, Z], [w / 2 + 0.2, y - 0.22, Z], 0.06, 0.85); }
    }
    k.solid(0, y - 0.22, 0, w, 0.22, len);
    k.floor(0, 0, w, len, y);
  });
}

/** Lối ván dốc: đầu trong ở (x, z) cao y0, ra phía trước len mét thì xuống tới y1. */
function ramp(k, x, z, len, w, y0, y1, seed) {
  const a = Math.asin((y0 - y1) / len), old = k.M.clone();
  k.M.multiply(new THREE.Matrix4().makeRotationX(a).setPosition(x, y0, z));
  planks(k, 0, len / 2, len, w, 0, seed);
  k.M.copy(old);
}

// ------------------------------------------------------------------ đồ trang trí
function heap(k, x, y, z, r, kind, n = 9, s = 0.095) {
  const C = FRUIT[kind];
  for (let i = 0; i < n; i++) { const top = i >= n * 0.68, a = i * 2.4, q = top ? r * 0.35 : r * (0.35 + 0.6 * ((i % 3) / 2)); k.lump('cloth', x + Math.sin(a) * q, y + (top ? s * 1.5 : 0), z + Math.cos(a) * q, s * (kind === 'chuối' ? 1.5 : 1), s * (kind === 'chuối' ? 0.7 : 0.95), s, { t: C[i % 3], ry: a, n: 1 }); }
}
const basket = (k, x, y, z, r = 0.26, h = 0.2) => k.lathe('wicker', x, y, z, [[r * 0.7, 0], [r, h], [r * 1.07, h + 0.03], [r * 0.93, h + 0.02], [r * 0.6, 0.05], [0, 0.05]], { n: 11 });
const pot = (k, x, y, z, s = 1, t = '#b5542f') => { k.lathe('cloth', x, y, z, [[0.09 * s, 0], [0.17 * s, 0.1 * s], [0.18 * s, 0.2 * s], [0.1 * s, 0.32 * s], [0.09 * s, 0.36 * s], [0.13 * s, 0.4 * s], [0.08 * s, 0.4 * s], [0, 0.3 * s]], { n: 10, t }); k.lathe('cloth', x, y + 0.2 * s, z, [[0.182 * s, 0], [0.185 * s, 0.02 * s], [0.172 * s, 0.045 * s]], { n: 10, t: '#e9d3a0' }); };
const fruitBasket = (kind) => (k, x, y, z, r = 0.26) => { basket(k, x, y, z, r); heap(k, x, y + 0.2, z, r * 0.85, kind, 9, r * 0.36); };
function fruitBarrel(k, x, y, z) { k.at(x, y, z, 0, () => { k.barrel(0, 0, 1.05); heap(k, 0, 0.84, 0, 0.27, 'táo', 11, 0.1); k.lump('cloth', 0.12, 0.92, 0.14, 0.11, 0.1, 0.11, { t: FRUIT.dừa[1] }); }); }
/** Quầy trái cây: mặt bàn ván, ba khay hoa quả, bình gốm. */
function counter(k, y = 0) {
  k.box('deckold', 0, y + 0.5, 0, 2.1, 0.08, 0.86, { grain: 1, t: 1.05 }); k.box('beam', 0, y + 0.34, 0.36, 1.96, 0.16, 0.06, { grain: 1, t: 1.2 });
  for (const s of [-1, 1]) for (const z of [-0.33, 0.33]) bam(k, [s * 0.92, y, z], [s * 0.92, y + 0.5, z], 0.06);
  [['chuối', -0.68], ['cam', 0], ['táo', 0.68]].forEach(([f, x]) => fruitBasket(f)(k, x, y + 0.58, -0.05, 0.29));
  pot(k, 0.36, y + 0.58, 0.28, 0.6); pot(k, -0.36, y + 0.58, 0.3, 0.5, '#7a8f98');
  k.solid(0, y, 0, 2.1, 0.95, 0.86);
}
/** Dù rơm: cột tre với chóp rơm hai lớp. */
function parasol(k, y = 0) {
  bam(k, [0, y, 0], [0, y + 2.5, 0], 0.08);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; bam(k, [0, y + 1.75, 0], [Math.sin(a) * 1.25, y + 2.02, Math.cos(a) * 1.25], 0.028); }
  k.at(0, 0, 0, 0, () => { straw(k, y + 1.98, 1.5, y + 2.44, 0.78, { seed: 41, bulge: 0.06 }); straw(k, y + 2.3, 1, y + 2.86, 0.1, { seed: 47, bulge: 0.05 }); crown(k, y + 2.8, 0.16); });
  k.solidRod(0, y, 0, 0.14, 2.3);
}
/** Thuyền con chở đầy trái cây. */
function fruitBoat(full) {
  return (k) => {
    k.float = 0.17;
    const L = 3.6, sec = k.hull('deckold', L, 0.92, 0.42, 0.18, { t: 0.92, in: 0.6, sharp: true, rim: 0.045, rt: 1.1 });
    k.deck(sec, 0.03, 1);
    for (const [i, s] of [[0, -1], [14, 1]]) { const [x, y] = sec(i)[3]; k.bar('log', [x - s * 0.4, y - 0.06, 0], [x + s * 0.24, y + 0.16, 0], 0.075, { top: 0.04, t: 1.2 }); }
    if (full) { fruitBasket('táo')(k, -0.72, 0.07, 0, 0.3); fruitBasket('dừa')(k, -0.02, 0.07, 0.02, 0.3); fruitBasket('chuối')(k, 0.66, 0.07, 0, 0.28); heap(k, 1.14, 0.12, 0, 0.13, 'cam', 5, 0.08); } else { k.lathe('cloth', -0.8, 0.07, 0, [[0.17, 0], [0.2, 0.05], [0.15, 0.09], [0.07, 0.05]], { n: 9, t: ROPE }); basket(k, 0.55, 0.07, 0, 0.24); }
    bam(k, [-1.5, 0.36, 0.28], [0.9, 0.42, 0.34], 0.024);
    k.solid(0, -0.3, 0, L * 0.84, 0.95, 0.85);
  };
}
/** Áo, khăn treo: hình phẳng có hai mặt. */
function wash(k, x, y, z, kind, t) {
  const S = { áo: [[-0.13, 0], [-0.26, -0.08], [-0.21, -0.2], [-0.14, -0.16], [-0.15, -0.48], [0.15, -0.48], [0.14, -0.16], [0.21, -0.2], [0.26, -0.08], [0.13, 0]], khăn: [[-0.17, 0], [-0.18, -0.56], [0.17, -0.52], [0.17, 0]], quần: [[-0.14, 0], [-0.19, -0.42], [-0.04, -0.42], [0, -0.16], [0.04, -0.42], [0.19, -0.42], [0.14, 0]] }[kind];
  k.slab('cloth', [...S].reverse(), z - 0.012, 0.024, { x, y, t });
  if (kind === 'khăn') k.slab('cloth', [[-0.18, -0.46], [-0.18, -0.4], [0.17, -0.37], [0.17, -0.43]].reverse(), z - 0.016, 0.032, { x, y, t: '#efe6cf' });
}
/** Dây phơi quần áo giữa hai cột tre, dài len. */
function washline(k, y = 0, len = 3.4) {
  const sag = (u) => y + 1.86 - 0.22 * 4 * u * (1 - u), X = (u) => (u - 0.5) * len;
  for (const s of [-1, 1]) { bam(k, [s * len / 2, y - 0.1, 0], [s * len / 2, y + 2, 0], 0.06); bam(k, [s * len / 2 - 0.2, y + 1.86, 0], [s * len / 2 + 0.2, y + 1.86, 0], 0.035); knot(k, s * len / 2, y + 1.86, 0); k.solidRod(s * len / 2, y, 0, 0.1, 1.8); }
  for (let i = 0; i < 10; i++) k.bar(ROPE, [X(i / 10), sag(i / 10), 0], [X((i + 1) / 10), sag((i + 1) / 10), 0], 0.014, { n: 4 });
  [['khăn', '#e8e0cc'], ['áo', '#b43a2f'], ['quần', '#c98a4c'], ['áo', '#e6d9b8'], ['khăn', '#3f7f86'], ['áo', '#8c3f5c']].forEach(([f, t], i) => { const u = 0.13 + i * 0.148; wash(k, X(u), sag(u) - 0.005, 0, f, t); });
}
/** Giá phơi vải thấp. */
function clothRack(k, y = 0) {
  for (const s of [-1, 1]) { bam(k, [s * 0.95, y - 0.05, 0], [s * 0.95, y + 1.02, 0], 0.055); knot(k, s * 0.95, y + 0.9, 0); }
  bam(k, [-1.15, y + 0.9, 0], [1.15, y + 0.9, 0], 0.045); bam(k, [-1.1, y + 0.3, 0], [1.1, y + 0.3, 0], 0.035);
  [['#7c4a63', -0.55], ['#4f7a80', 0], ['#a04a35', 0.55]].forEach(([t, x]) => { k.box('cloth', x, y + 0.36, 0.055, 0.42, 0.58, 0.02, { t }); k.box('cloth', x, y + 0.56, -0.055, 0.42, 0.38, 0.02, { t }); k.box('cloth', x, y + 0.93, 0, 0.42, 0.03, 0.12, { t }); k.box('cloth', x, y + 0.42, 0.068, 0.42, 0.05, 0.01, { t: '#e7d7ac' }); });
  k.solid(0, y, 0, 2.1, 1, 0.25);
}
/** Cờ lớn vẽ mặt trời và sóng, treo trên xà tre. */
function flag(k, y = 0, h = 2.6, foot = -0.4) {
  for (const s of [-1, 1]) { bam(k, [s * 0.82, y + foot, 0], [s * 0.82, y + h, 0], 0.065); knot(k, s * 0.82, y + h - 0.2, 0); }
  bam(k, [-1.1, y + h - 0.2, 0], [1.1, y + h - 0.2, 0], 0.05);
  for (const s of [-1, 1]) k.bar(ROPE, [s * 0.5, y + h - 0.2, 0], [s * 0.56, y + h - 0.46, 0.02], 0.014, { n: 4 });
  bam(k, [-0.68, y + h - 0.46, 0.02], [0.68, y + h - 0.46, 0.02], 0.03);
  k.card('sunwave', 0, y + h - 2, 0.05, 1.16, 1.54); k.card('sunwave', 0, y + h - 2, -0.01, 1.16, 1.54, { ry: PI });
  k.solid(0, y, 0, 1.8, 2.2, 0.16);
}
function lampPost(k, y = 0) {
  bam(k, [0, y + DEEP * (y > 0.05), 0], [0, y + 2.7, 0], 0.075); bam(k, [-0.16, y + 2.45, 0], [0.72, y + 2.58, 0], 0.045); bam(k, [0, y + 2.05, 0], [0.42, y + 2.52, 0], 0.03); knot(k, 0, y + 2.48, 0, 0.1);
  k.bar(ROPE, [0.6, y + 2.56, 0], [0.6, y + 2.25, 0], 0.012, { n: 4 }); k.lantern(0.6, y + 1.8, -0.24);
  k.solidRod(0, y, 0, 0.13, 2.4);
}
/** Dây cá khô treo giữa hai cột. */
function fishLine(k, y = 0) {
  for (const s of [-1, 1]) { bam(k, [s * 1.1, y - 0.1, 0], [s * 1.1, y + 1.75, 0], 0.055); knot(k, s * 1.1, y + 1.62, 0); k.solidRod(s * 1.1, y, 0, 0.1, 1.7); }
  bam(k, [-1.35, y + 1.62, 0], [1.35, y + 1.62, 0], 0.045);
  for (let i = 0; i < 6; i++) { const x = -0.83 + i * 0.33, d = 0.1 + rnd(i) * 0.12; k.bar(ROPE, [x, y + 1.6, 0], [x, y + 1.6 - d, 0], 0.01, { n: 4 }); k.card('fish', x, y + 1.12 - d, 0.01, 0.23, 0.5, { t: [1.15, 0.95, 0.72] }); }
}
/** Một tàu lá cọ cong xuống: hướng a, dài L, gốc (x, y, z). */
function frond(k, x, y, z, a, L, rise, drop, w = 0.62, t = 1) {
  const n = 6, pos = [], uv = [], C = (u) => [Math.sin(a) * L * u * (1 - 0.12 * u), rise * Math.sin(u * 1.9) - drop * u * u, Math.cos(a) * L * u * (1 - 0.12 * u)], sx = Math.cos(a), sz = -Math.sin(a);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const A = C(i / n), B = C((i + 1) / n), e = (q, u) => [q[0] + s * sx * w * 0.5, q[1] - 0.16 * w - 0.12 * u * w, q[2] + s * sz * w * 0.5], q = [[A, i / n, 0.5], [B, (i + 1) / n, 0.5], [e(B, (i + 1) / n), (i + 1) / n, s > 0 ? 1 : 0], [e(A, i / n), i / n, s > 0 ? 1 : 0]];
    for (const j of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { pos.push(...q[j][0]); uv.push(q[j][1], q[j][2]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  k.add('palmleaf', g.translate(x, y, z), t);
}
/** Cây cọ thân cong, cao H. */
function palm(k, H = 4.2, lean = 0.7) {
  const P = (u) => [lean * u * u, H * u, 0], n = 11;
  for (let i = 0; i < n; i++) { const r = 0.17 - 0.07 * (i / n); k.bar('log', P(i / n), P((i + 1) / n), r * 1.12, { top: r * 0.9, n: 8, t: 0.95 + (i % 2) * 0.16 }); }
  k.lathe('log', 0, -0.1, 0, [[0.3, 0], [0.24, 0.12], [0.17, 0.4]], { n: 8, t: 0.85 });
  const [x, y] = P(1);
  for (let i = 0; i < 11; i++) frond(k, x, y, 0, (i / 11) * PI * 2 + rnd(i) * 0.3, 1.75 + rnd(i + 4) * 0.5, 0.75 + rnd(i + 8) * 0.35, 1.15 + rnd(i + 2) * 0.5, 0.66, 0.86 + rnd(i + 6) * 0.3);
  for (let i = 0; i < 4; i++) frond(k, x, y, 0, (i / 4) * PI * 2 + 0.6, 1.2, 1.25, 0.5, 0.5, 1.15);
  for (let i = 0; i < 4; i++) k.lump('cloth', x + Math.sin(i * 1.7) * 0.17, y - 0.14, Math.cos(i * 1.7) * 0.17, 0.12, 0.13, 0.12, { t: i % 2 ? '#6b4a2a' : '#7d8f3a' });
  k.solidRod(0.05, 0, 0, 0.2, 3);
}
function palmBush(k) {
  for (let i = 0; i < 14; i++) frond(k, Math.sin(i) * 0.12, 0.05, Math.cos(i) * 0.12, (i / 14) * PI * 2 + rnd(i) * 0.4, 1 + rnd(i + 3) * 0.6, 0.85 + rnd(i + 7) * 0.5, 0.75 + rnd(i) * 0.4, 0.5, 0.8 + rnd(i + 6) * 0.36);
  k.solidRod(0, 0, 0, 0.35, 1);
}
/** Gò đất nhỏ nhô khỏi mặt nước, có bụi cọ và đá. */
function islet(k) {
  k.float = true;
  k.lump('soil', 0, -0.32, 0, 1.75, 0.62, 1.25, { n: 2, rough: 0.12 }); k.lump('#6f8a3c', 0, -0.17, 0, 1.45, 0.56, 1, { n: 2, rough: 0.14, seed: 4 });
  k.at(-0.2, 0.3, 0, 0, () => palmBush(k)); k.at(0.75, 0.2, 0.2, 1, () => { for (let i = 0; i < 7; i++) frond(k, 0, 0, 0, (i / 7) * PI * 2, 0.7, 0.6, 0.5, 0.36); });
  for (const [x, z, s] of [[1.3, 0.5, 0.26], [-1.35, 0.35, 0.3], [0.35, 1, 0.2], [1, -0.7, 0.3]]) k.lump('rock', x, 0, z, s, s * 0.75, s, { rough: 0.35, seed: x * 9 });
  k.solid(0, -0.6, 0, 2.4, 1.5, 1.6);
}
const clutter = (k, x, y, z) => { pot(k, x, y, z, 1.1); pot(k, x + 0.4, y, z + 0.12, 0.8, '#c76a35'); pot(k, x + 0.12, y, z + 0.4, 0.65, '#8a4a30'); };

// ------------------------------------------------------------------ cụm dựng sẵn
/** Nhà trên sàn riêng: sàn, lan can, bình gốm, đèn; bậc thang phía trước nếu sàn cao. */
function stiltHouse(kind, y) {
  return (k) => {
    k.float = 0.3;
    const w = kind === 'rộng' ? 5.6 : 4.8, d = kind === 'rộng' ? 5.4 : 4.7, hz = -0.55, g = 0.85;
    deck(k, 0, 0, w, d, y, { seed: kind === 'rộng' ? 3 : 8, rails: [[-w / 2 + 0.1, d / 2 - 0.1, -g, d / 2 - 0.1], [g, d / 2 - 0.1, w / 2 - 0.1, d / 2 - 0.1], [-w / 2 + 0.1, -d / 2 + 0.2, -w / 2 + 0.1, d / 2 - 0.1], [w / 2 - 0.1, -d / 2 + 0.2, w / 2 - 0.1, d / 2 - 0.1]] });
    k.at(0, 0, hz, 0, () => hut(k, kind, y, { rug: kind === 'rộng' ? 'rugred' : 'ruggreen' }));
    if (y > 1) steps(k, 0, d / 2 + 1.72, LOW, y, 1.5);
    clutter(k, w / 2 - 0.75, y, d / 2 - 0.85);
    k.at(-w / 2 + 0.55, 0, d / 2 - 0.55, 0, () => k.at(0, y, 0, 0, () => k.barrel(0, 0, 0.85)));
  };
}
/** Góc làng chài (ảnh mẫu 3): sàn cao có nhà mái xoè, sàn thấp có nhà mái vòm, quầy trái cây, dây phơi, cờ treo, lối ván. */
function corner(k) {
  k.float = 0.3;
  deck(k, 2, 0.4, 6.4, 5, MID, { seed: 5, rails: [[1.2, 2.4, 3.1, 2.4], [3.1, -2.3, 3.1, 2.4]] });
  k.at(2.9, 0, -0.7, 0, () => hut(k, 'vòm', MID, { rug: 'ruggreen' }));
  deck(k, -3.6, -1.6, 5.2, 4.8, TOP, { seed: 11, rails: [[-2.5, 2.3, -0.2, 2.3], [-2.5, -2.2, -2.5, 2.3]] });
  k.at(-3.9, 0, -2.3, 0, () => hut(k, 'rộng', TOP));
  steps(k, -2.35, 2.5, MID, TOP, 1.6);
  deck(k, -2.9, 3.3, 3.6, 1.9, MID, { seed: 21 });
  k.at(-0.1, 0, 0.35, 0, () => counter(k, MID)); k.at(4.3, 0, 2.05, 0, () => clothRack(k, MID));
  ramp(k, 0.6, 2.9, 4.8, 2, MID, LOW, 4);
  k.at(0.35, 1.5, -2.3, -0.12, () => washline(k, 0, 2.6));
  clutter(k, 4.6, MID, 0.7); k.at(1.2, MID, -1.35, 0, () => k.barrel(0, 0, 0.95));
  k.at(6.5, 0.1, 2.7, 0, () => flag(k, 0, 2.6, -3));
  k.at(-1.05, 0, 2.55, 0, () => lampPost(k, MID));
  k.at(3.6, -0.13, 5.2, 0.5, () => { const f = k.float; fruitBoat(false)(k); k.float = f; });
}
/** Làng chài (ảnh mẫu 1): sàn trước rộng có nhà lớn ở giữa, hai cầu thang lên sàn sau, thuyền trái cây, gò cọ. */
function village(k) {
  k.float = 0.3;
  deck(k, 0, 0, 13, 4.8, MID, { seed: 7, rails: [[-2.6, 2.3, -1.3, 2.3], [1.3, 2.3, 2.6, 2.3]] });
  k.at(0.5, 0, -0.4, 0, () => hut(k, 'rộng', MID, { rug: 'ruggreen' })); k.at(-5, 0, -0.9, 0, () => hut(k, 'vòm', MID));
  deck(k, 0.6, -6.1, 13.4, 3.9, TOP, { seed: 17, rails: [[-6.5, 1.85, -4.6, 1.85], [-1.6, 1.85, 1.6, 1.85], [4.6, 1.85, 6.5, 1.85], [6.5, -1.8, 6.5, 1.85], [-6.5, -1.8, -6.5, 1.85], [-6.5, -1.8, -2.2, -1.8], [2.2, -1.8, 6.5, -1.8]] });
  steps(k, -2.5, -2.45, MID, TOP, 2, 0); steps(k, 3.7, -2.45, MID, TOP, 2, 0);
  k.at(4.9, 0, -6.4, 0, () => hut(k, 'rộng', TOP)); k.at(-4.2, 0, -6.4, 0, () => parasol(k, TOP)); k.at(-4.2, 0, -6, 0, () => counter(k, TOP));
  ramp(k, 0, 2.45, 6, 2, MID, LOW, 9);
  fruitBarrel(k, 5.7, MID, 0.4); fruitBarrel(k, 5.1, MID, 0.05); fruitBasket('táo')(k, 5, MID, 1.05, 0.3); fruitBasket('chuối')(k, 4.3, MID, 1.5, 0.28);
  clutter(k, 2.75, MID, 0.6); clutter(k, -3.35, MID, 0.2); k.at(-2.2, MID, 0.2, 0.2, () => { k.crate(0, 0, 0, 0.6, 0.1); k.crate(0.1, 0.6, -0.03, 0.42, 0.4); });
  k.at(-6.2, 0, 1.9, 0, () => lampPost(k, MID)); k.at(3.9, 0, 2, 0, () => lampPost(k, MID)); k.at(1.6, 0, -4.7, 0, () => lampPost(k, TOP));
  const put = (x, z, ry, f, y = -0.13) => k.at(x, y, z, ry, () => { const old = k.float; f(k); k.float = old; });
  put(5, 4.2, 0.12, fruitBoat(true)); put(4.4, 5.6, -0.1, fruitBoat(true)); put(-5.4, 4.1, 0.25, fruitBoat(false)); put(-3.2, 4.4, 0, islet, -0.3);
}

/** Vật nhỏ: đứng trên đất hoặc trên sàn. */
const solo = (f, solid) => (k) => { f(k); if (solid) k.solidRod(0, 0, 0, solid, 0.9); };
const pad = (w, d, y, rails) => (k) => { k.float = 0.3; k.span = w; deck(k, 0, 0, w, d, y, { seed: w + d, rails }); };
export const STILTS = {
  'làng chài': village, 'góc làng chài': corner,
  'nhà sàn rộng': stiltHouse('rộng', LOW), 'nhà sàn vòm': stiltHouse('vòm', LOW), 'nhà sàn rộng cao': stiltHouse('rộng', HIGH), 'nhà sàn vòm cao': stiltHouse('vòm', HIGH),
  'nhà rơm rộng': (k) => hut(k, 'rộng'), 'nhà rơm vòm': (k) => hut(k, 'vòm', 0, { rug: 'ruggreen' }),
  'sàn tre 4': pad(4, 4, LOW), 'sàn tre 8': pad(8, 5, LOW), 'sàn tre cao 4': pad(4, 4, HIGH), 'sàn tre cao 8': pad(8, 5, HIGH),
  'lối ván': (k) => { k.float = 0.3; planks(k, 0, 0, 5, 2, LOW, 6); }, 'thang tre': (k) => { k.float = 0.3; steps(k, 0, 0.85, LOW, HIGH, 1.7); }, 'lan can tre': (k) => { k.span = 3.3; rail(k, -1.65, 0, 1.65, 0, 0); },
  'dù rơm': (k) => parasol(k), 'quầy trái cây': (k) => counter(k), 'quầy dù rơm': (k) => { k.at(0, 0, -0.5, 0, () => parasol(k)); k.at(0, 0, 0.1, 0, () => counter(k)); },
  'thuyền trái cây': fruitBoat(true), 'xuồng con': fruitBoat(false), 'dây phơi': (k) => washline(k), 'giá phơi vải': (k) => clothRack(k), 'dây cá khô': (k) => fishLine(k), 'cờ làng chài': (k) => flag(k), 'cột đèn tre': (k) => lampPost(k),
  'thùng trái cây': solo((k) => fruitBarrel(k, 0, 0, 0), 0.36), 'giỏ trái cây': solo((k) => { fruitBasket('táo')(k, -0.34, 0, 0, 0.3); fruitBasket('chuối')(k, 0.34, 0, 0.05, 0.3); fruitBasket('dừa')(k, 0, 0, 0.5, 0.26); }, 0.5), 'bình gốm': solo((k) => clutter(k, -0.15, 0, -0.15), 0.35),
  'thảm đỏ': (k) => rug(k, 0, 0.012, 0, 2.1, 1.2), 'thảm xanh': (k) => rug(k, 0, 0.012, 0, 2.1, 1.2, 'ruggreen'),
  'cây cọ': (k) => palm(k), 'bụi cọ': palmBush, 'gò cọ': islet,
};
