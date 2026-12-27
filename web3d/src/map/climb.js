// Lối leo lên vách: "bậc đá" dựng thẳng vào vách, "đường dốc" thoai thoải chạy chéo theo vách. Là vật trên bản đồ như mọi vật khác: đặt, dời, xoay, xoá bằng F2;
// vật nằm ở đâu thì relief.js khoét vách ở đó thành dốc đi được, dài ngắn tuỳ vách cao thấp. Chân lối ở phía +z của vật, đỉnh ở phía -z.
import * as THREE from 'three';
import { boulder, rnd, tuft } from './barriers.js';
import { relief } from './relief.js';

const KIND = { 'bậc đá': { w: 3.4, grade: 0.52, tread: 0.42 }, 'đường dốc': { w: 3.2, grade: 0.34, tread: 1.5 } };
export const isClimb = (p) => p === 'xây:bậc đá' || p === 'xây:đường dốc';
const kindOf = (p) => KIND[p.slice(4)];

/** Lối leo đặt tại {x, z, r (độ), p} dài bao nhiêu, từ độ cao nào lên độ cao nào. */
export function span({ x, z, r = 0, p, s = 1 }) {
  const { w, grade } = kindOf(p), a = (r * Math.PI) / 180, dx = -Math.sin(a), dz = -Math.cos(a);
  // thử dài dần: lấy độ dài ngắn nhất leo hết vách mà không dốc quá; đất thoải sẵn ở hai đầu thì không tính
  let L = 4, lo = relief.raw(x, z), hi = lo;
  for (let q = 4, last = 1e9; q < 46 && q < last + 14; q += 0.5) {
    const e = q / 2 + 1, a = relief.raw(x - dx * e, z - dz * e), b = relief.raw(x + dx * e, z + dz * e);
    if (b - a > hi - lo + 0.25 + 0.08 * (q - L) && (b - a) / q <= grade) { [L, lo, hi] = [q, a, b]; last = q; }
  }
  return { L, lo, hi: Math.max(lo, hi), w: w * s, dx, dz };
}
/** Khoét các lối leo trong danh sách vật; lối nào không đổi thì thôi. Trả về các vật vừa đổi hình. */
export function carve(objects) {
  if (!relief.on) return [];
  const old = relief.cuts, now = [], touched = [], fresh = [];
  for (const o of objects) {
    if (!isClimb(o.p)) continue;
    const { L, lo, hi, w, dx, dz } = span(o), id = [o.p, o.x, o.z, o.r, o.s, L.toFixed(2), lo.toFixed(2), hi.toFixed(2)].join(' '), was = old.find((c) => c.id === id && c.o === o);
    if (was) { now.push(was); continue; }
    const SKIRT = 3.4, R = Math.hypot(L / 2 + 2.6, w / 2 + 0.9 + SKIRT) + 1, side = w / 2 + 0.9;      // hai bên lối đắp taluy cho liền với vách
    const c = { id, o, on: (x, z, m) => Math.abs((x - o.x) * dz - (z - o.z) * dx) < w / 2 + m && Math.abs((x - o.x) * dx + (z - o.z) * dz) < L / 2 + 2 + m, box: [o.x - R, o.z - R, o.x + R, o.z + R], at: (x, z) => { const s = (x - o.x) * dx + (z - o.z) * dz, t = Math.abs((x - o.x) * dz - (z - o.z) * dx); if (t > side + SKIRT || Math.abs(s) > L / 2 + 2.6) return null; const y = lo + (hi - lo) * Math.min(1, Math.max(0, s / L + 0.5)), k = Math.max(0, (t - side) / SKIRT); return y + (relief.raw(x, z) - y) * k * k * (3 - 2 * k); } };
    now.push(c); fresh.push(o); touched.push(c.box);
  }
  for (const c of old) if (!now.includes(c)) touched.push(c.box);
  relief.cuts = now;
  for (const b of touched) relief.bake(b);
  return fresh;
}

/** Cây có sẵn ở (x, z) phải nhường chỗ: giữa vách, trên lối leo, trên đỉnh mỏm. */
export const inTheWay = (x, z) => relief.on && (relief.cuts.some((c) => c.on(x, z, 1.4)) || relief.views.some((v) => Math.hypot(v.x - x, v.z - z) < v.r + 1.5) || relief.slope(x, z, 1.2) > 0.75);

/** Hình của một lối dài L, cao H, rộng w; y tính từ chân lối. */
function shape(k, stone, L, H, w) {
  const n = Math.max(2, Math.round(stone ? H / 0.23 : L / 1.5)), d = L / n, up = H / n, slab = (i) => 0.92 + rnd(i * 3 + 1) * 0.16;
  for (let i = 0; i < n; i++) {
    const z = L / 2 - (i + 0.5) * d, y = up * (i + (stone ? 1 : 0.5));
    if (stone) {
      // mỗi bậc vài phiến đá đẽo tay, so le mạch, mép mòn
      const m = 2 + (i % 2), cut = Array.from({ length: m + 1 }, (_, q) => (q === 0 ? -w / 2 : q === m ? w / 2 : -w / 2 + (w * q) / m + (rnd(i * 7 + q) - 0.5) * 0.4));
      for (let q = 0; q < m; q++) k.box('castle', (cut[q] + cut[q + 1]) / 2, y - 0.42, z + (rnd(i + q * 5) - 0.5) * 0.05, cut[q + 1] - cut[q] - 0.035, 0.42 + (rnd(i * 5 + q) - 0.5) * 0.03, d + 0.1, { t: slab(i * 4 + q) });
      if (i % 3 === 1) tuft(k, (rnd(i) - 0.5) * w * 0.8, z - d * 0.45, 0.45, y);
    } else {
      // đường đất có khúc gỗ chặn ngang giữ đất, hai đầu đóng cọc
      k.box('soil', 0, y - up * 0.5 - 0.36, z, w * 0.94, 0.4, d + 0.12, { t: 0.95 + rnd(i) * 0.12, rx: Math.atan2(up, d) });
      k.at(0, y + 0.02 + up * 0.4, z - d * 0.4, 0, () => { k.bar('log', [-w * 0.47, 0, 0], [w * 0.47, 0.02, (rnd(i + 3) - 0.5) * 0.14], 0.085, { t: 0.95 }); for (const s of [-1, 1]) k.bar('log', [s * w * 0.42, -0.3, 0.11], [s * w * 0.42, 0.16, 0.11], 0.05, { n: 5 }); });
    }
  }
  // đá kè hai bên, to nhỏ xen kẽ, lẫn bụi cỏ
  const m = Math.max(3, Math.round(L / (stone ? 1.1 : 2)));
  for (const s of [-1, 1]) for (let i = 0; i <= m; i++) {
    const t = i / m, z = L / 2 - t * L, r = (0.26 + rnd(i * 11 + s) * 0.2) * (stone ? 1 : 0.8), x = s * (w / 2 + r * 0.55 + rnd(i + s * 9) * 0.12);
    boulder(k, x, H * t + r * 0.25, z, r, r * 0.8, r * 1.05, { seed: i * 5 + s + 20, moss: 0.35 + rnd(i) * 0.4, ry: i, n: 3, mud: -9 });
    if (rnd(i * 3 + s) > 0.45) tuft(k, x + s * 0.42, z + 0.3, 0.8, H * t);
  }
}
const prop = (stone) => (k) => { shape(k, stone, stone ? 5 : 9, 2.4, 3.3); };
export const CLIMB_KIT = { 'bậc đá': prop(true), 'đường dốc': prop(false) };

/** Dựng hình vật o vừa khít chỗ vách đã khoét. Mặt đất được nâng lên lúc vẽ, nên trừ độ cao ấy ra khỏi từng đỉnh. */
export function dress(o, Kit) {
  if (!relief.on) return;
  const { L, lo, hi, w, dx, dz } = span(o), k = new Kit();
  shape(k, o.p === 'xây:bậc đá', L, Math.max(0.3, hi - lo), w / (o.s ?? 1));
  const { make } = k.build(), g = make(), S = o.s ?? 1;
  g.updateMatrixWorld(true);
  for (const m of [...g.children]) {
    const P = m.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i) * S, z = P.getZ(i), X = o.x - dz * x - dx * z, Z = o.z + dx * x - dz * z; P.setXYZ(i, x, P.getY(i) + lo - relief.h(X, Z), z); }
    m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox();
  }
  o.obj.traverse((m) => m.geometry?.dispose());
  o.obj.clear(); o.obj.add(...g.children); o.obj.scale.setScalar(1);
  o.box = new THREE.Box3(new THREE.Vector3(-w / 2 - 0.5, 0, -L / 2), new THREE.Vector3(w / 2 + 0.5, 1, L / 2));
}
