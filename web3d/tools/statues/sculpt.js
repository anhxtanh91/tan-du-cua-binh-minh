// Tạc tượng: ghép các khối mềm bằng hàm khoảng cách (có dấu) rồi bọc lưới quanh mặt khối. Khối hoà vào nhau như đất nặn,
// nên có được mặt người, nếp vải, lọn tóc. Màu từng đỉnh tự tối trong khe và sáng ở gờ.
import * as THREE from 'three';

const { abs, cos, hypot, max, min, sin, sqrt } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Một khối đất: các lệnh đắp và khoét chạy lần lượt. k là độ hoà vào khối trước đó, m là chất (0 đá, 1 đồng). */
export class Clay {
  constructor() { this.ops = []; }
  /** Đắp khối tuỳ ý f(x, y, z); c, R là hình cầu bao để bỏ qua khi ở xa. */
  put(f, c, R, k = 0.04, m = 0) { this.ops.push({ f, x: c[0], y: c[1], z: c[2], R, k, m, cut: false }); return this; }
  cut(f, c, R, k = 0.02) { this.ops.push({ f, x: c[0], y: c[1], z: c[2], R, k, m: 0, cut: true }); return this; }
  ell(c, r, k, m) { return this.put(ell(c, r), c, max(...r), k, m); }
  cone(a, b, ra, rb, k, m) { return this.put(cone(a, b, ra, rb), mid(a, b), dist(a, b) / 2 + max(ra, rb), k, m); }
  box(c, h, o = {}) { return this.put(box(c, h, o), c, hypot(...h), o.k, o.m); }
  /** Dây ống đi qua nhiều điểm, r có thể là số hoặc danh sách. */
  line(pts, r, k, m) { for (let i = 1; i < pts.length; i++) this.cone(pts[i - 1], pts[i], r[i - 1] ?? r, r[i] ?? r, k, m); return this; }
  dig(c, r, k) { return this.cut(ell(c, r), c, max(...r), k); }
  groove(a, b, r, k) { return this.cut(cone(a, b, r, r), mid(a, b), dist(a, b) / 2 + r, k); }

  at(x, y, z) {
    let d = 1e3;
    for (const o of this.ops) {
      const far = hypot(x - o.x, y - o.y, z - o.z) - o.R * 1.15;
      if (o.cut ? -far <= d - o.k : far >= d + o.k) continue;
      const e = o.cut ? -o.f(x, y, z) : o.f(x, y, z), k = max(o.k, 1e-4);
      if (o.cut) { const h = clamp(0.5 + (0.5 * (e - d)) / k, 0, 1); d = d + (e - d) * h + k * h * (1 - h); } else {
        const h = clamp(0.5 + (0.5 * (d - e)) / k, 0, 1);
        if (h > 0.5) this.mat = o.m;
        d = d + (e - d) * h - k * h * (1 - h);
      }
    }
    return d;
  }

  /** Bọc lưới (surface nets) trong hộp lo..hi, ô vuông cạnh s. Trả về đỉnh P, pháp tuyến N, màu C và mặt F. */
  mesh(lo, hi, s, paint) {
    const nx = Math.ceil((hi[0] - lo[0]) / s) + 1, ny = Math.ceil((hi[1] - lo[1]) / s) + 1, nz = Math.ceil((hi[2] - lo[2]) / s) + 1;
    const V = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), B = 5;
    // tính thô từng khối 5 ô: khối nào nằm xa mặt tượng thì khỏi tính kỹ
    for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) {
      const c = this.at(lo[0] + (I + 2) * s, lo[1] + (J + 2) * s, lo[2] + (K + 2) * s), skip = abs(c) > s * B * 1.5;
      for (let k = K; k < min(nz, K + B); k++) for (let j = J; j < min(ny, J + B); j++) for (let i = I; i < min(nx, I + B); i++) V[id(i, j, k)] = skip ? c : this.at(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
    }
    const at = new Int32Array(nx * ny * nz).fill(-1), P = [], C = [], N = [];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let n = 0, x = 0, y = 0, z = 0;
      for (let e = 0; e < 12; e++) {
        const [a, b] = EDGE[e], va = V[id(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))], vb = V[id(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))];
        if (va < 0 === vb < 0) continue;
        const t = va / (va - vb);
        x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++;
      }
      if (!n) continue;
      at[id(i, j, k)] = P.length;
      const p = [lo[0] + (i + x / n) * s, lo[1] + (j + y / n) * s, lo[2] + (k + z / n) * s], h = s * 0.5;
      const g = [0, 1, 2].map((q) => { const a = [...p], b = [...p]; a[q] += h; b[q] -= h; return this.at(...a) - this.at(...b); }), l = hypot(...g) || 1, u = g.map((v) => v / l);
      this.mat = 0; this.at(...p.map((v, q) => v - u[q] * 0.006)); const m = this.mat;
      // khe tối, gờ sáng: xem khoảng trống trước mặt và bề dày sau lưng
      let shut = 0; for (const [r, w] of [[0.03, 0.5], [0.08, 0.32], [0.2, 0.25]]) shut += w * clamp(1 - this.at(...p.map((v, q) => v + u[q] * r)) / r, 0, 1.4);
      const edge = clamp(1 + this.at(...p.map((v, q) => v - u[q] * 0.045)) / 0.045, 0, 1);
      P.push(p); N.push(u); C.push(paint(p, u, shut, edge, m));
    }
    const F = [];
    const quad = (a, b, c, d, flip) => { if (min(a, b, c, d) >= 0) F.push(...(flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d])); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const v = V[id(i, j, k)] < 0;
      if (v !== V[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !v);
      if (v !== V[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !v);
      if (v !== V[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !v);
    }
    return { P, N, C, F };
  }
}
const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2), dist = (a, b) => hypot(...a.map((v, i) => v - b[i]));

// ------------------------------------------------------------------ các khối cơ bản
export const ell = ([a, b, c], [rx, ry, rz]) => (x, y, z) => {
  x -= a; y -= b; z -= c;
  const k = hypot(x / rx, y / ry, z / rz), l = hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return l < 1e-6 ? -min(rx, ry, rz) : (k * (k - 1)) / l;
};
/** Thanh tròn hai đầu to nhỏ khác nhau. */
export const cone = (a, b, ra, rb) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => { x -= a[0]; y -= a[1]; z -= a[2]; const t = clamp((x * dx + y * dy + z * dz) / L, 0, 1); return hypot(x - dx * t, y - dy * t, z - dz * t) - ra - (rb - ra) * t; };
};
/** Hộp bo góc; rx, ry, rz là góc xoay quanh tâm. */
export const box = (c, h, { rx = 0, ry = 0, rz = 0, r = 0.01 } = {}) => {
  const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).transpose().elements;
  return (x, y, z) => {
    x -= c[0]; y -= c[1]; z -= c[2];
    const a = abs(e[0] * x + e[4] * y + e[8] * z) - h[0] + r, b = abs(e[1] * x + e[5] * y + e[9] * z) - h[1] + r, d = abs(e[2] * x + e[6] * y + e[10] * z) - h[2] + r;
    return hypot(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - r;
  };
};
/** Vải, giáp quấn quanh trục đứng: prof là [cao, rộng ngang, rộng dọc] từ dưới lên; fold(góc, độ cao 0–1) là độ nhô của nếp. */
export const drape = (cx, cz, prof, fold = () => 0) => {
  const lo = prof[0][0], hi = prof.at(-1)[0];
  return (x, y, z) => {
    x -= cx; z -= cz;
    const Y = clamp(y, lo, hi); let i = 1; while (i < prof.length - 1 && prof[i][0] < Y) i++;
    const A = prof[i - 1], B = prof[i], t = (Y - A[0]) / (B[0] - A[0]), s = t * t * (3 - 2 * t), rx = A[1] + (B[1] - A[1]) * s, rz = A[2] + (B[2] - A[2]) * s;
    const q = hypot(x / rx, z / rz), e = (q - 1) * min(rx, rz) - fold(Math.atan2(x, z), (Y - lo) / (hi - lo)), v = max(lo - y, y - hi);
    return v > 0 && e > 0 ? sqrt(v * v + e * e) : max(e * 0.85, v);
  };
};
/** Cắt một khối, chỉ giữ phần có g < 0. */
export const only = (f, g) => (x, y, z) => max(f(x, y, z), g(x, y, z));
/** Khắc sọc (tóc, râu, lông thú) lên một khối: w(x, y, z) là pha của sọc. */
export const comb = (f, w, a = 0.012) => (x, y, z) => { const d = f(x, y, z); return d > 0.12 ? d - a : d - a * (1 - 2 * abs(sin(w(x, y, z)))); };
export { cos, sin };
