// Bộ dựng cây sống: thân và rễ uốn theo đường gấp khúc có bạnh gốc, tán lá ghép từ các cụm, cửa và cửa sổ vòm lá, bậc xoắn, sàn treo.
import * as THREE from 'three';
import { rnd } from '../city/homes.js';
import { ogee } from './leafTex.js';

export const PI = Math.PI, HALF = PI / 2, OLD = 'vỏ cổ thụ', SILVER = 'vỏ bạc', GLOW = '#9ff4e0', GILT = '#d8bf78';
const { sin, cos } = Math;
/** Nối mềm các điểm [x, y, z, r] bằng Catmull-Rom, m đoạn mỗi khúc. */
const smooth = (P, m) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let q = 0; q < m; q++) { const t = q / m; o.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } } o.push(P[P.length - 1]); return o; };
/**
 * Khối gỗ tròn uốn theo các điểm [x, y, z, r]. o: {n: số cạnh, m: đoạn mỗi khúc, rib: độ gồ ghề, flare: bạnh gốc, lobes: số múi gốc, seed, t, cap: nắp vòng gỗ ở độ cao ấy}
 */
export function limb(k, mat, pts, o = {}) {
  const { n = 9, m = 4, rib = 0.1, flare = 0, lobes = 5, seed = 1, t = 1, cap } = o, P = smooth(pts, m), V = P.map((p) => new THREE.Vector3(p[0], p[1], p[2])), pos = [], uv = [], ix = [], col = [];
  const up = Math.abs(V[V.length - 1].y - V[0].y) > V[0].distanceTo(V[V.length - 1]) * 0.8, ref = up ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
  const rad = (i, a) => { const r = Math.max(0.01, P[i][3]), y = V[i].y - V[0].y; return r * (1 + rib * (sin(a * 5 + seed + y * 0.35) * 0.55 + sin(a * 9 - seed * 2 + y * 0.6) * 0.35 + sin(a * 2 + seed * 3 + y) * 0.4) + flare * Math.exp(-y / (r * 0.42 + 0.2)) * (0.32 + 0.68 * (0.5 + 0.5 * sin(a * lobes + seed)) ** 2)); };
  let L = 0;
  const around = Math.max(1, Math.round(Math.max(...P.map((p) => p[3])) * PI));
  for (let i = 0; i < P.length; i++) {
    if (i) L += V[i].distanceTo(V[i - 1]);
    T.subVectors(V[Math.min(P.length - 1, i + 1)], V[Math.max(0, i - 1)]).normalize(); if (up) { T.x *= 0.5; T.z *= 0.5; T.normalize(); }
    A.crossVectors(T, ref).normalize(); B.crossVectors(A, T).normalize();
    for (let j = 0; j <= n; j++) { const a = (j / n) * PI * 2, r = rad(i, a), x = V[i].x + (A.x * cos(a) + B.x * sin(a)) * r, y = V[i].y + (A.y * cos(a) + B.y * sin(a)) * r, z = V[i].z + (A.z * cos(a) + B.z * sin(a)) * r; pos.push(x, y, z); uv.push((j / n) * around, L / 2); const q = 0.9 + 0.3 * (r / Math.max(0.01, P[i][3]) - 1); col.push(q); }
    if (i) for (let j = 0; j < n; j++) { const a = (i - 1) * (n + 1) + j, b = a + n + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  // đường nối vòng: hai cột đỉnh trùng nhau phải chung pháp tuyến
  const N = g.attributes.normal; for (let i = 0; i < P.length; i++) { const a = i * (n + 1), b = a + n, v = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  const tone = typeof t === 'number' ? [t, t, t] : t, damp = o.damp ?? up;
  k.add(mat, g, (x, y, z, nx, ny) => { const w = damp ? Math.max(0, 1 - (y - V[0].y) / 1.6) : Math.max(0, ny) * 0.4; return [tone[0] * (1 - w * 0.34), tone[1] * (1 - w * 0.12), tone[2] * (1 - w * 0.4)]; });
  if (cap !== undefined) { const c = [], u = [], i = P.findIndex((p) => p[1] >= cap + V[0].y); for (let j = 0; j < n; j++) { const r = [0, 1].map((e) => { const a = ((j + e) / n) * PI * 2, q = rad(Math.max(0, i), a) * 0.99; return [V[i].x - cos(a) * q, V[i].z + sin(a) * q, a, q]; }); c.push(V[i].x, cap, V[i].z); u.push(0.5, 0.5); for (const [x, z] of r) { c.push(x, cap, z); u.push(0.5 + (x - V[i].x) / 5, 0.5 + (z - V[i].z) / 5); } } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(c, 3)); h.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); h.setAttribute('normal', new THREE.Float32BufferAttribute(c.map((_, q) => +(q % 3 === 1)), 3)); k.add('vòng gỗ', h); const R = P[Math.max(0, i)][3]; if (R > 0.55) sprout(k, V[i].x, V[i].z, R * 0.85, seed); }
}
/** Thân cây đứng cao h, gốc r, ngọn top. */
export const trunk = (k, mat, x, z, r, h, o = {}) => { const s = o.seed ?? 1, b = o.bend ?? 0.25; limb(k, mat, [[x, -0.4, z, r * 1.02], [x + sin(s) * b * 0.3, h * 0.3, z, r * 0.92], [x + sin(s * 2) * b, h * 0.65, z, (r + (o.top ?? r * 0.7)) / 2], [x + (o.lean ?? 0), h, z, o.top ?? r * 0.7]], { n: 14, flare: 0.5, ...o }); };
/** Cụm lá đứng, ngả nhẹ theo mắt nhìn. */
export const puff = (k, x, y, z, w, t = 1, mat = 'cụm lá') => k.card(mat, x, y - w * 0.36, z, w, w * 0.74, { rx: -0.2, t });
/** Tán lá: các cụm xếp từ sau ra trước, sau tối trước sáng. R: bán kính ngang, H: nửa cao, D: nửa sâu. */
export function crown(k, x, y, z, R, H, n, seed, o = {}) {
  const { D = R * 0.75, mat = 'cụm lá', size = 1, gap = 0 } = o;
  for (let i = 0; i < n; i++) { const u = i / (n - 1 || 1), a = i * 2.4 + seed, d = Math.sqrt((i + 0.5) / n), X = cos(a) * R * d, Z = -D + 2 * D * ((i * 0.618 + seed * 0.37) % 1), Y = sin(a * 1.7 + seed) * H * 0.8 * (1 - 0.4 * d) - Math.abs(X / R) ** 2 * H * 0.5, w = (1.9 + rnd(i + seed) * 1.1) * size; if (gap && Math.abs(X) < gap && Z > 0) continue; puff(k, x + X, y + Y, z + Z, w, 0.66 + 0.34 * ((Z + D) / (2 * D)) + (Y / H) * 0.12 + u * 0, mat); }
}
/** Rễ bò trên đất từ (0,0) theo góc a. */
export const root = (k, mat, x, z, a, len, r, seed = 1, o = {}) => { const w = (q, d) => [x + cos(a) * len * q + sin(a) * d, z + sin(a) * len * q - cos(a) * d], b = sin(seed * 3.1) * len * 0.12, p = [[...w(0, 0), 1.5, 1], [...w(0.3, b), 0.8, 0.8], [...w(0.65, -b), 0.28, 0.6], [...w(1, b * 0.6), -0.3, 0.3]]; limb(k, mat, p.map(([X, Z, h, q]) => [X, h * r * (h > 0 ? 1 : 1.2), Z, r * q]), { n: 8, m: 4, rib: 0.14, seed, ...o }); };

/** Hình vòm lá nhọn rộng w cao h, đáy ở y = 0. */
export const arch = (w, h, s = 8) => { const p = [[-w / 2, 0], [w / 2, 0]]; for (let i = 0; i <= s; i++) { const v = 0.45 + (i / s) * 0.55; p.push([(w / 2) * ogee(v), h * v]); } for (let i = s - 1; i >= 0; i--) { const v = 0.45 + (i / s) * 0.55; p.push([(-w / 2) * ogee(v), h * v]); } return p; };
/** Khuôn vòm: hai nhánh gỗ uốn ôm lấy cửa rồi giao nhau trên đỉnh. */
export function bower(k, x, y, z, w, h, r = 0.1, mat = OLD, o = {}) {
  for (const s of [-1, 1]) limb(k, mat, [[x + s * (w / 2 + r), y, z, r * 1.4], [x + s * (w / 2 + r * 0.8), y + h * 0.5, z, r], [x + s * w * 0.33, y + h * 0.84, z + 0.02 * s, r * 0.9], [x - s * w * 0.02, y + h * 1.03, z + 0.03 * s, r * 0.75], [x - s * w * 0.22, y + h * 1.13, z + 0.04 * s, r * 0.3]], { n: 6, m: 3, seed: s + 2, damp: false, t: o.t ?? 1.1 });
}
/** Cửa vòm lá có nhánh ôm, bậc đá rêu, đèn hoa hai bên. */
export function leafDoor(k, x, z, { w = 1.05, h = 2, mat = OLD, y = 0.12, lamp = 1 } = {}) {
  k.doorAt ??= x + k.M.elements[12];
  k.card('cửa lá', x, y, z + 0.03, w, h); bower(k, x, y - 0.1, z + 0.06, w, h, 0.1, mat);
  k.slab('ashlar', Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI; return [cos(a) * w * 0.95, sin(a) * 0.75]; }), 0, y, { x, flatY: 0, t: [0.85, 0.95, 0.8] }); k.box('ashlar', x, 0, z + 0.3, w + 0.7, y, 0.7, { t: [0.8, 0.9, 0.76] });
  if (lamp) for (const s of lamp === 2 ? [-1, 1] : [1]) bloom(k, x + s * (w / 2 + 0.42), y + 1.45, z + 0.1);
}
/** Cửa sổ vòm lá. */
export const leafWin = (k, x, y, z, w = 0.6, h = 1.05, o = {}) => { k.card(o.glass ?? 'kính lá', x, y, z + 0.04, w, h); bower(k, x, y - 0.05, z + 0.05, w, h, 0.055, o.mat ?? OLD); k.box('plank', x, y - 0.1, z + 0.1, w + 0.34, 0.08, 0.24, { grain: 1, t: 1.1 }); if (o.box) k.card('hoa rừng', x, y - 0.05, z + 0.2, w + 0.4, 0.4); };
export const roundWin = (k, x, y, z, d = 0.8) => { k.card('kính tròn', x, y - d / 2, z + 0.04, d, d); const p = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * PI * 2 + HALF; return [x + cos(a) * d * 0.53, y + sin(a) * d * 0.53, z + 0.05, 0.055 + 0.02 * sin(a * 2)]; }); limb(k, OLD, p, { n: 6, m: 1, damp: false, t: 1.15 }); };
/** Đèn hoa chuông: cuống cong, nụ sáng xanh. */
export function bloom(k, x, y, z, s = 1, col = GLOW) {
  limb(k, '#4a6a48', [[x, y - 0.5 * s, z, 0.03 * s], [x + 0.02, y + 0.05 * s, z + 0.05 * s, 0.03 * s], [x, y + 0.2 * s, z + 0.24 * s, 0.024 * s], [x, y + 0.08 * s, z + 0.36 * s, 0.02 * s]], { n: 5, m: 3, damp: false });
  k.lathe('crystal', x, y - 0.2 * s, z + 0.36 * s, [[0.16 * s, 0], [0.13 * s, 0.06 * s], [0.11 * s, 0.18 * s], [0.05 * s, 0.27 * s], [0, 0.29 * s]], { n: 7, t: col === GLOW ? [0.9, 1.5, 1.3] : [1.9, 1.35, 0.7] }); k.lump('lamp', x, y - 0.17 * s, z + 0.36 * s, 0.06 * s, 0.07 * s, 0.06 * s, { t: col === GLOW ? [0.6, 1.1, 1.1] : 1 });
}
/** Quả đèn lụa treo dưới dây dài l. */
export const drop = (k, x, y, z, l = 0.5, warm = 0) => { k.bar('#5a6a44', [x, y, z], [x, y - l, z], 0.014, { n: 4 }); k.lathe('lamp', x, y - l - 0.3, z, [[0, 0], [0.09, 0.05], [0.12, 0.15], [0.07, 0.27], [0, 0.31]], { n: 7, t: warm ? [1, 0.82, 0.5] : [0.62, 1.05, 0.95] }); k.lathe('copper', x, y - l - 0.03, z, [[0.09, -0.02], [0.02, 0.06], [0, 0.07]], { n: 7 }); };
/** Sàn ván tròn trên cao có lan can cành cây; from → to: cung có lan can. */
export function deck(k, x, y, z, R, { r0 = 0, from = 0, to = PI * 2, rail = 1, n = 18 } = {}) {
  k.lathe('plank', x, y - 0.14, z, [[r0, 0], [R, 0], [R, 0.14], [r0, 0.14]], { n: 20, flat: 1, t: 1.05 }); k.lathe('beam', x, y - 0.3, z, [[R - 0.18, 0], [R + 0.04, 0.05], [R + 0.04, 0.2], [R - 0.18, 0.2]], { n: 20 });
  if (!rail) return;
  for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n, q = R - 0.08, p = [x + sin(a) * q, z + cos(a) * q]; k.bar('log', [p[0], y, p[1]], [p[0] + sin(i * 2) * 0.05, y + 0.78, p[1]], 0.035, { n: 5, t: 1.1 }); if (i < n) { const e = [x + sin(b) * q, z + cos(b) * q]; k.bar('log', [p[0], y + 0.78, p[1]], [e[0], y + 0.78, e[1]], 0.05, { n: 5, t: 1.25 }); k.bar('log', [p[0], y + 0.12, p[1]], [e[0], y + 0.7, e[1]], 0.022, { n: 4 }); } }
}
/** Bậc xoắn quanh thân cây bán kính r từ đất lên y1, bắt đầu ở góc a0, quay w vòng. */
export function spiral(k, x, z, r, y1, a0, w = 0.8, wide = 0.85) {
  const n = Math.round(y1 / 0.24);
  for (let i = 0; i < n; i++) { const a = a0 + (i / n) * w * PI * 2, y = ((i + 1) / n) * y1; k.at(x, 0, z, a, () => { k.box('plank', 0, y - 0.08, r + wide / 2 - 0.1, 0.52, 0.08, wide, { grain: 1, t: 0.9 + (i % 3) * 0.1 }); k.bar('log', [0, y - 0.55, r - 0.05], [0, y - 0.08, r + wide * 0.7], 0.04, { n: 5 }); k.bar('log', [0, y, r + wide - 0.14], [0, y + 0.75, r + wide - 0.14], 0.028, { n: 4, t: 1.2 }); }); if (i) { const p = [a0 + ((i - 1) / n) * w * PI * 2, a].map((q, j) => [x + sin(q) * (r + wide - 0.14), y + 0.75 - (1 - j) * 0.24, z + cos(q) * (r + wide - 0.14)]); k.bar('log', p[0], p[1], 0.04, { n: 5, t: 1.2 }); } }
}
/** Mái hình lá: sống mái dọc x, hai đầu vểnh nhọn, diềm cong hất lên; w sâu theo z. */
export function leafRoof(k, mat, x, y, z, len, w, h, { curl = 0.55, t = 1 } = {}) {
  const N = 12, M = 6, pos = [], uv = [], ix = [], P = (i, j, s) => { const u = (i / N) * 2 - 1, v = j / M, W = (w / 2) * (1 - 0.3 * Math.abs(u) ** 3), up = curl * Math.abs(u) ** 2.4; return [x + u * (len / 2) * (1 + 0.07 * (1 - v)), y + up + h * ((1 - v) ** 1.25) + 0.16 * Math.max(0, v - 0.8) * 5 * 0.4, z + s * W * v]; };
  for (const s of [1, -1]) { const b = pos.length / 3; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { pos.push(...P(i, j, s)); uv.push((i / N) * (len / 2), 1 - (j / M) * (Math.hypot(w / 2, h) / 2)); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = b + j * (N + 1) + i, c = a + N + 1; if (s > 0) ix.push(a, c, a + 1, a + 1, c, c + 1); else ix.push(a, a + 1, c, a + 1, c + 1, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); k.add(mat, g, t);
  // đầu hồi bịt ván để không nhìn thấu dưới mái
  for (const i of [2, N - 2]) { const q = []; for (const s of [1, -1]) for (let j = 0; j < M; j++) for (const [e, low] of [[j, 0], [j, 1], [j + 1, 0], [j + 1, 0], [j, 1], [j + 1, 1]]) { const p = P(i, e, s); q.push(p[0], low ? P(i, M, s)[1] : p[1] - 0.02, p[2]); } const e = new THREE.BufferGeometry(), u = []; for (let a = 0; a < q.length; a += 3) u.push(q[a + 1] / 2, q[a + 2] / 2); e.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); e.setAttribute('normal', new THREE.Float32BufferAttribute(q.map((_, a) => (a % 3 ? 0 : i === 2 ? -1 : 1)), 3)); k.add('plank', e, [0.8, 0.82, 0.66]); }
  // sống mái và diềm bằng cành uốn
  const E = (j, s) => Array.from({ length: 7 }, (_, i) => [...P(i * 2, j, s), 0.09]); limb(k, OLD, E(0, 1).map((p, i) => [p[0], p[1] + 0.03, p[2], 0.13 - Math.abs(i - 3) * 0.02]), { n: 6, m: 2, damp: false, t: 1.05 }); for (const s of [1, -1]) limb(k, OLD, E(M, s), { n: 5, m: 2, damp: false, t: 1.15 });
  for (const s of [-1, 1]) { const p = P(s > 0 ? N : 0, 0, 1); k.lump(GILT, p[0] + s * 0.12, p[1] + 0.14, p[2], 0.1, 0.16, 0.1); }
}
/** Mái chóp lá tròn xoay, diềm hất. */
export const leafCone = (k, mat, x, y, z, r, h, t = 1) => { k.lathe(mat, x, y, z, [[r * 1.16, 0.1], [r * 1.02, 0.02], [r * 0.72, h * 0.27], [r * 0.4, h * 0.6], [r * 0.12, h * 0.92], [0.02, h * 1.12]], { n: 14, t }); k.lump(GILT, x, y + h * 1.13, z, 0.07, 0.17, 0.07); };
/** Mặt nền còn lại khi nhà hạ xuống: sàn ván phủ rêu, viền rễ. */
export function lid(k, x, y, z, w, d) { const g = new THREE.PlaneGeometry(w, d).rotateX(-HALF), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getY(i) * d) / 2, (uv.getX(i) * w) / 2); k.add('plank', g.translate(x, y, z), [0.62, 0.72, 0.5]); for (let i = 0; i < 5; i++) { const q = new THREE.CircleGeometry(0.45 + rnd(i + w) * 0.5, 9).rotateX(-HALF), u = q.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, u.getX(j) * 0.7, u.getY(j) * 0.7); k.add('lawnedge', q.translate(x + (rnd(i * 3 + d) - 0.5) * (w - 1.9), y + 0.012 + i * 0.002, z + (rnd(i * 5) - 0.5) * (d - 1.9)), [0.9, 1.05, 0.75]); } if (w < 15) mound(k, x, 0, z, w - 0.5, d - 0.5); }
/** Dương xỉ, nấm, rêu mọc trên mặt gốc cây còn lại sau khi thân hạ xuống. */
function sprout(k, x, z, R, seed) {
  const T = 'thấp:', r = (i) => rnd(seed * 3.1 + R + i * 2.3), n = Math.round(4 + R * R * 3.2);
  for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, q = R * Math.sqrt((i + 0.6) / n), X = x + cos(a) * q, Z = z + sin(a) * q; k.lump(T + 'lawnedge', X, 0, Z, 0.16 + r(i) * 0.26, 0.06 + r(i + 3) * 0.06, 0.14 + r(i + 5) * 0.2, { n: 1, t: [0.75, 0.82, 0.6] }); if (i % 3 < 2) { const s = 0.4 + r(i + 7) * 0.35; k.card(T + ['dương xỉ', 'nấm đỏ', 'hoa rừng', 'nấm sáng', 'hoa chuông'][(i + Math.round(seed * 3)) % 5], X, 0.02, Z + 0.05, s, s * 0.65, { rx: -0.12 }); } }
}
/** Vườn nhỏ trên nền nhà đã hạ (vân 'thấp:' đi theo mặt cắt, xem city/low.js): gò cỏ, dương xỉ, nấm, cửa trời hình hoa. */
function mound(k, x, y, z, w, d) {
  const T = 'thấp:', r = (i) => rnd(w * 7.1 + d * 3.7 + i * 1.9), S = w * d;
  for (let i = 0; i < S * 0.5; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / (S * 0.5)); k.lump(T + 'lawnedge', x + cos(a) * q * w * 0.4, y, z + sin(a) * q * d * 0.38, 0.55 + r(i) * 0.35, (0.34 + r(i + 4) * 0.14) * (1.15 - q * 0.75), 0.45 + r(i + 8) * 0.25, { n: 1, t: [0.72 + r(i) * 0.25, 0.8 + r(i) * 0.2, 0.6] }); }
  for (let i = 0; i < S * 0.55; i++) { const a = i * 2.4 + 1, q = Math.sqrt((i + 0.5) / (S * 0.55)), n = ['dương xỉ', 'hoa rừng', 'nấm sáng', 'dương xỉ', 'hoa chuông', 'nấm đỏ'][i % 6], s = 0.45 + r(i + 30) * 0.4; k.card(T + n, x + cos(a) * q * w * 0.42, y + 0.28 * (1.1 - q), z + sin(a) * q * d * 0.4, s, s * 0.62, { rx: -0.15 }); }
  if (w > 3 && d > 2.4) { k.lathe(T + OLD, x, y + 0.2, z, [[0.72, 0], [0.7, 0.3], [0.56, 0.34], [0.54, 0.22]], { n: 12, t: 1.1 }); const g = new THREE.CircleGeometry(0.56, 12).rotateX(-HALF); k.add(T + 'kính tròn', g.translate(x, y + 0.47, z)); }
}
