// Cao thấp của cả lục địa. Mọi thứ trong game (va chạm, đường, nhà, nước, quái, F2) vẫn tính trên mặt đất phẳng như trước; tới lúc vẽ thì mỗi điểm được nâng lên
// theo độ cao của đất dưới chân nó (engine/bend.js), nên cây, nhà, sông, người đều nằm khít trên dốc. Chỗ dốc đứng thành vách thì chặn đường (steep).
// Độ cao = TALL * bậc(F) + U, với F đổi êm và E là nửa bề rộng của bước nhảy giữa hai bậc: E nhỏ là vách đá, E = 0,5 là sườn thoải.
// Bản đồ lưu F, E, U trên lưới 4 m; lúc chạy trải ra lưới 2 m rồi khoét các lối leo (bậc đá, đường dốc: climb.js) vào vách, nên dời lối leo đi thì vách liền lại như cũ.
import * as THREE from 'three';

export const TALL = 4.2, STEP = 4;                      // một bậc cao bằng ba thềm làng; lưới 4 m
export const X0 = -416, Z0 = -2016, W = 1038, H = 561, GRID = [X0, Z0, STEP, W, H];
/** Lưới lúc chạy: nửa bước, các nút chẵn trùng với lưới gốc. */
export const FINE = 2, W2 = W * 2 - 1, H2 = H * 2 - 1;
/** Dốc hơn chừng này thì không đi được. */
export const CLIFF = 0.95;
const N = W * H, M = W2 * H2, half = THREE.DataUtils.toHalfFloat, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rise = (f, e) => { const n = Math.floor(f), t = clamp((f - n - 0.5 + e) / (2 * e), 0, 1); return TALL * (n + t * t * (3 - 2 * t)); };
/** Đọc độ cao từ ba lưới w x h bước s. */
const read = (F, E, U, w, h, s, x, z) => {
  const u = clamp((x - X0) / s, 0, w - 1.001), v = clamp((z - Z0) / s, 0, h - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * w + i;
  const p = (1 - a) * (1 - b), q = a * (1 - b), r = (1 - a) * b, t = a * b;
  return rise(F[k] * p + F[k + 1] * q + F[k + w] * r + F[k + w + 1] * t, E[k] * p + E[k + 1] * q + E[k + w] * r + E[k + w + 1] * t) + U[k] * p + U[k + 1] * q + U[k + w] * r + U[k + w + 1] * t;
};

class Relief {
  constructor() {
    /** Bản gốc 4 m: thứ được lưu và được cọ F2 sửa. */
    this.F = null; this.E = null; this.U = null;
    /** Mỏm ngắm cảnh: [x, z, bán kính, tên]. */
    this.views = [];
    /** Lối leo đang khoét: khung [x0, z0, x1, z1] và hàm (x, z) => độ cao, hoặc null ở ngoài lối. */
    this.cuts = [];
    this.data = new Uint16Array(4);
    const t = this.tex = new THREE.DataTexture(this.data, 1, 1, THREE.RGBAFormat, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
    t.clone = () => t;                                   // three chép uniform của mỗi vật liệu; tấm này thì mọi vật liệu dùng chung
    /** [độ cao đang lấy làm mốc 0 của khung hình, 1 khi có cao thấp]. */
    this.at = new Float32Array(2);
    this.version = 0;
  }
  get on() { return this.at[1] > 0; }
  clear() { this.at.fill(0); this.views = []; this.cuts = []; this.version++; }
  /** d: khoá `relief` của bản đồ. */
  load(d) {
    if (!d?.relief || String(d.grid) !== String(GRID)) { this.clear(); return; }
    if (!this.f) {
      [this.F, this.E, this.U] = [N, N, N].map((n) => new Float32Array(n)); [this.f, this.e, this.u] = [M, M, M].map((n) => new Float32Array(n));
      this.data = new Uint16Array(M * 4); this.tex.image = { data: this.data, width: W2, height: H2 }; this.tex.dispose();
    }
    const g = d.relief;
    for (let k = 0; k < N; k++) { this.F[k] = g[k] / 256; this.E[k] = Math.max(0.03, g[N + k] / 100); this.U[k] = g[2 * N + k] / 20; }
    this.views = d.views ?? []; this.cuts = [];
    this.at[1] = 1;
    this.bake();
  }
  toJSON() {
    const g = new Array(3 * N);
    for (let k = 0; k < N; k++) { g[k] = Math.round(this.F[k] * 256); g[N + k] = Math.round(this.E[k] * 100); g[2 * N + k] = Math.round(this.U[k] * 20); }
    return { v: 1, grid: GRID, views: this.views, relief: g };
  }
  /** Trải lưới gốc sang lưới chạy và ảnh cho card đồ hoạ, trong khung (m) [x0, z0, x1, z1] hoặc tất cả. */
  bake([x0, z0, x1, z1] = [-1e9, -1e9, 1e9, 1e9]) {
    const { F, E, U, f, e, u, data } = this, i0 = Math.max(0, Math.floor((x0 - X0) / FINE)), i1 = Math.min(W2 - 1, Math.ceil((x1 - X0) / FINE)), j0 = Math.max(0, Math.floor((z0 - Z0) / FINE)), j1 = Math.min(H2 - 1, Math.ceil((z1 - Z0) / FINE));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * W2 + i, a = (j >> 1) * W + (i >> 1), r = i & 1, d = j & 1 ? W : 0;
      f[k] = (F[a] + F[a + r] + F[a + d] + F[a + r + d]) / 4; e[k] = (E[a] + E[a + r] + E[a + d] + E[a + r + d]) / 4; u[k] = (U[a] + U[a + r] + U[a + d] + U[a + r + d]) / 4;
    }
    for (const { box: [a, b, c, d], at } of this.cuts) for (let j = Math.max(j0, Math.ceil((b - Z0) / FINE)); j <= Math.min(j1, (d - Z0) / FINE); j++) for (let i = Math.max(i0, Math.ceil((a - X0) / FINE)); i <= Math.min(i1, (c - X0) / FINE); i++) {
      const y = at(X0 + i * FINE, Z0 + j * FINE), k = j * W2 + i;
      if (y !== null) { f[k] = y / TALL; e[k] = 0.5; u[k] = y - rise(f[k], 0.5); }      // F đổi dần theo dốc, không thì giữa hai nút lại nhô ra một mảnh vách
    }
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * W2 + i, q = k * 4; data[q] = half(f[k]); data[q + 1] = half(e[k]); data[q + 2] = half(u[k]); }
    this.tex.needsUpdate = true; this.version++;
  }
  /** Độ cao mặt đất tại (x, z), m. */
  h(x, z) { return this.at[1] ? read(this.f, this.e, this.u, W2, H2, FINE, x, z) : 0; }
  /** Như h() nhưng chưa khoét lối leo. */
  raw(x, z) { return this.at[1] ? read(this.F, this.E, this.U, W, H, STEP, x, z) : 0; }
  /** Ô vuông cạnh s góc (x, z): 0 phẳng lì, 1 dốc êm, 2 có vách. */
  rough(x, z, s) {
    const { F, E, U } = this, i0 = clamp(Math.floor((x - X0) / STEP), 0, W - 1), i1 = clamp(Math.ceil((x + s - X0) / STEP), 0, W - 1), j0 = clamp(Math.floor((z - Z0) / STEP), 0, H - 1), j1 = clamp(Math.ceil((z + s - Z0) / STEP), 0, H - 1);
    let f0 = 1e9, f1 = -1e9, u0 = 1e9, u1 = -1e9, e = 1;
    for (let j = j0; j <= j1; j++) for (let k = j * W + i0; k <= j * W + i1; k++) { const f = F[k], u = U[k]; if (f < f0) f0 = f; if (f > f1) f1 = f; if (u < u0) u0 = u; if (u > u1) u1 = u; if (E[k] < e) e = E[k]; }
    if (f1 - f0 < 0.004 && u1 - u0 < 0.004) return 0;
    return (Math.floor(f0 - 0.5) !== Math.floor(f1 - 0.5) && e < 0.3) || this.cuts.some(({ box: b }) => b[2] > x && b[0] < x + s && b[3] > z && b[1] < z + s) ? 2 : 1;
  }
  slope(x, z, r = 0.3) { return Math.hypot(this.h(x + r, z) - this.h(x - r, z), this.h(x, z + r) - this.h(x, z - r)) / (2 * r); }
  /** Vách đứng, không bước qua được. */
  steep(x, z) { return this.at[1] > 0 && this.slope(x, z) > CLIFF; }
  /** Chỗ này trong khung hình được nâng lên bao nhiêu. */
  lift(x, z) { return this.at[1] ? this.h(x, z) - this.at[0] : 0; }
  /** Khoảng độ cao trong ô vuông tâm (x, z) nửa cạnh r: [thấp nhất, cao nhất]. */
  range(x, z, r) {
    const c = (v, o, n) => clamp(Math.round((v - o) / STEP), 0, n - 1), i0 = c(x - r, X0, W), i1 = c(x + r, X0, W), j0 = c(z - r, Z0, H), j1 = c(z + r, Z0, H), di = Math.max(1, (i1 - i0) >> 3), dj = Math.max(1, (j1 - j0) >> 3);
    let lo = 1e9, hi = -1e9;
    for (let j = j0; j <= j1; j += dj) for (let i = i0; i <= i1; i += di) { const k = j * W + i, y = TALL * this.F[k] + this.U[k]; if (y < lo) lo = y; if (y > hi) hi = y; }
    return [lo - TALL / 2, hi + TALL / 2];
  }
}
export const relief = new Relief();
