// Đất đá lở từ núi xuống: dòng lở phủ sát theo sườn đang có, từ vết lở phía trên tràn xuống thành đống ở chân.
// Hình dựng sẵn trên mặt phẳng (z < 0: phía sườn, z = 0: chân núi), rồi drape() uốn theo độ cao mặt đất mỗi khi vật được đặt hay địa hình đổi.
import * as THREE from 'three';
import { boulder, mix, mound, noise, rnd, snag, TALL, tuft } from './barriers.js';

const step = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;

/** Dòng lở rộng w ở chân, dài len trên sườn, đống đất tràn ra trước chân núi toe mét. */
const slide = (w, len, toe, seed) => (k) => {
  const half = (z) => (z < 0 ? lerp(w * 0.5, w * 0.27, Math.min(1, -z / len) ** 0.8) : w * (0.5 + (0.1 * z) / toe)) * (0.88 + noise(z * 0.55, seed) * 0.3);
  const mid = (z) => (noise(z * 0.22 + seed, 4) - 0.5) * w * 0.3 * Math.min(1, -Math.min(0, z) / 4);
  const high = (x, z) => {
    const u = Math.abs(x - mid(z)) / half(z), e = 1 - u ** 3 - Math.max(0, z / toe) ** 2 - step(-z, len - 1.6, len) + (noise(x * 1.5 + seed, z * 1.1) - 0.5) * 0.5;
    if (e <= 0) return -1;
    const deep = z < 0 ? 0.42 + step(z, -len * 0.45, 0) * 1.1 : 1.52;
    return deep * step(e, 0, 0.9) * (0.7 + noise(x * 0.9 + seed * 3, z * 0.7) * 0.6) + (noise(x * 4, z * 2) - 0.5) * 0.12;
  };
  k.pin = null;
  mound(k, w * 1.5, (len + toe) * 2, (x, z) => (z < -len || z > toe * 1.2 ? -1 : high(x, z)), (x, y, z) => {
    // vệt đất chảy dọc sườn, xen dải đá vụn xám; càng xuống chân càng lẫn cỏ
    const run = noise(x * 2.6 + seed, z * 0.3), grit = noise(x * 1.4 + 9, z * 0.22 + seed), g = step(z, 0, toe) * step(noise(x * 0.9, z * 0.9 + seed), 0.62, 0.74);
    return mix(mix([1.2, 1.02, 0.86], [1.5, 1.72, 1.95], step(grit, 0.58, 0.7) * 0.7), [0.75, 2.2, 0.55], g * 0.8).map((c) => c * (0.72 + run * 0.62));
  }, 0.22);
  const pin = (x, z, f) => { k.pin = [x, z]; f(Math.max(0, high(x, z))); k.pin = null; };
  const n = Math.round(w * 3.4 + len);
  for (let i = 0; i < n; i++) {
    // đá to lăn xa, dồn về chân; trên sườn chỉ còn đá nhỏ
    const t = (i + 0.5) / n, z = lerp(toe * 0.95, -len * 0.92, t ** 1.5), r = lerp(0.95, 0.3, Math.min(1, t * 1.5)) * (0.45 + rnd(seed + i * 5) * 0.75), x = mid(z) + (((i * 0.618 + rnd(seed + i) * 0.2) % 1) * 2 - 1) * half(z) * 0.92;
    pin(x, z, (y) => boulder(k, x, y + r * 0.22, z, r * 1.15, r * 0.95, r, { seed: seed + i, moss: rnd(i) * 0.35, mud: y - r * 0.3, ry: i, n: r > 0.6 ? 8 : 4 }));
  }
  for (let i = 0; i < w * 9; i++) { const z = lerp(toe * 1.35, -len * 0.9, rnd(seed + i * 7) ** 1.6), x = mid(z) + (rnd(seed + i * 11) * 2 - 1) * half(z) * 1.12, r = 0.08 + rnd(i) ** 2 * 0.16; pin(x, z, (y) => boulder(k, x, y + r * 0.3, z, r * 1.2, r * 0.85, r, { seed: seed + i, moss: 0.2, n: 2, ry: i })); }
  for (let i = 0; i < w / 2.6; i++) { const z = lerp(toe * 0.3, -len * 0.55, i / (w / 2.6)), x = mid(z) + (i % 2 ? 0.45 : -0.4) * half(z), s = i % 2 ? 1 : -1; pin(x, z, (y) => snag(k, [x - s * 0.9, y - 0.1, z - 0.9], [x + s * 0.8, y + 0.75, z + 1.1], 0.17)); }
  for (let i = 0; i < w; i++) { const z = toe * (0.1 + rnd(seed + i * 3) * 0.9), x = (rnd(seed + i * 13) * 2 - 1) * half(z); pin(x, z, (y) => tuft(k, x, z, 1, y)); }
  k.drape = { w, len, toe, half, mid };
};
export const SLIDES = { 'lở núi': slide(6, 11, 3.4, 5), 'lở núi rộng': slide(11, 18, 5, 12) };

/** Uốn hình của vật o theo mặt đất. H(x, z): độ cao mặt đất trong toạ độ thế giới. Đặt o.box, o.cols theo hình mới. */
export function drape(o, H) {
  const { w, len, toe, half, mid } = o.pre.drape, c = Math.cos(o.obj.rotation.y), s = Math.sin(o.obj.rotation.y), S = o.s;
  const at = (x, z) => (H(o.x + (c * x + s * z) * S, o.z + (c * z - s * x) * S) - o.y) / S;
  // dòng lở bắt đầu ở chỗ sườn hết dốc lên, tối đa len
  let up = len * 0.3;
  for (let t = 1; t <= len; t += 0.5) if (at(0, -t) > at(0, 1 - t) + 0.12) up = Math.max(up, t);
  const k = up / len, X = w * 0.9 + 1, Z0 = -up - 1, STEP = 0.5, nx = Math.ceil((2 * X) / STEP) + 1, nz = Math.ceil((toe * 1.6 - Z0) / STEP) + 1, raw = new Float32Array(nx * nz), y = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) raw[j * nx + i] = at(i * STEP - X, Z0 + j * STEP);
  // đất lở lấp góc dưới chân vách đứng thành dốc
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let a = 0; for (let q = -2; q <= 2; q++) a += raw[Math.min(nz - 1, Math.max(0, j + q)) * nx + i]; y[j * nx + i] = Math.max(raw[j * nx + i], a / 5); }
  const h = (x, z) => {
    const p = Math.min(nx - 1.001, Math.max(0, (x + X) / STEP)), q = Math.min(nz - 1.001, Math.max(0, (z - Z0) / STEP)), i = Math.floor(p), j = Math.floor(q), u = p - i, v = q - j, n = j * nx + i;
    return (y[n] * (1 - u) + y[n + 1] * u) * (1 - v) + (y[n + nx] * (1 - u) + y[n + nx + 1] * u) * v;
  };
  const box = new THREE.Box3(), N = new THREE.Vector3();
  for (const m of o.obj.children) {
    const flat = m.userData.flat ??= m.geometry, g = flat.clone(), P = g.attributes.position, A = g.attributes.pin, n = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      const free = A.getZ(i) === 0, ax = free ? P.getX(i) : A.getX(i), az = free ? P.getZ(i) : A.getY(i), z = az < 0 ? az * k : az;
      P.setXYZ(i, P.getX(i), P.getY(i) + h(ax, z), P.getZ(i) - az + z);
      if (free) { N.fromBufferAttribute(n, i); const d = Math.max(0.2, N.y); N.set(N.x / d - (h(ax + 0.4, z) - h(ax - 0.4, z)) / 0.8, 1, N.z / d - (h(ax, z + 0.4) - h(ax, z - 0.4)) / 0.8).normalize(); n.setXYZ(i, N.x, N.y, N.z); }
    }
    if (m.geometry !== flat) m.geometry.dispose();
    m.geometry = g; g.computeBoundingBox(); g.computeBoundingSphere(); box.union(g.boundingBox);
  }
  o.box = box;
  o.cols = [];
  for (let z = toe * 0.65; z > -up; z -= 1.4) { const f = z < 0 ? z / k : z; o.cols.push({ n: { box: [half(f) * 1.7, TALL + 1, 1.6] }, M: new THREE.Matrix4().makeTranslation(mid(f), h(mid(f), z) + (TALL - 1) / 2, z) }); }
}

/** Chân sườn gần (x, z) nhất và hướng đổ xuống: {x, z, r}; quanh đó bằng phẳng thì null. */
export function foot(H, x, z) {
  for (const R of [1.5, 4, 8]) {
    let i = 0, j = 0;
    for (let a = 0; a < 16; a++) { const p = Math.cos((a * Math.PI) / 8), q = Math.sin((a * Math.PI) / 8), y = H(x + p * R, z + q * R); i -= (p * y) / 8; j -= (q * y) / 8; }
    const l = Math.hypot(i, j);
    if (l / R < 0.22) continue;
    i /= l; j /= l;
    const y = (t) => H(x + i * t, z + j * t), steep = (t) => y(t - 0.75) - y(t + 0.75) > 0.4;
    let t = 0;
    if (steep(0)) while (t < 30 && (steep(t) || steep(t + 1))) t += 0.5; else while (t > -R - 2 && !steep(t)) t -= 0.5;
    return { x: x + i * t, z: z + j * t, r: THREE.MathUtils.radToDeg(Math.atan2(i, j)) };
  }
  return null;
}
