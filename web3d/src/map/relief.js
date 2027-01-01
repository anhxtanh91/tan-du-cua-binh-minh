// Cao thấp của cả lục địa. Mọi thứ trong game (va chạm, đường, nhà, nước, quái, F2) vẫn tính trên mặt đất phẳng như trước; tới lúc vẽ thì mỗi điểm được nâng lên
// theo độ cao của đất dưới chân nó (engine/bend.js), nên cây, nhà, sông, người đều nằm khít trên dốc. Chỗ dốc đứng thành vách thì chặn đường (steep).
// Độ cao = TALL * bậc(F) + U (bậc chẵn) hoặc V (bậc lẻ), với F đổi êm và E là nửa bề rộng của bước nhảy giữa hai bậc: E nhỏ là vách đá, E = 0,5 là sườn thoải.
// U, V tách theo bậc chẵn lẻ để hai bên một vách chênh nhau bao nhiêu tầng cũng được. Bản đồ lưu F, E, U, V trên lưới 4 m; lúc chạy trải ra lưới 2 m rồi khoét các lối leo (bậc đá, đường dốc: climb.js) vào vách, nên dời lối leo đi thì vách liền lại như cũ.
import * as THREE from 'three';

/** TIER: một tầng đồi (mesa.js), cũng là một thềm làng; TALL: một bậc của lục địa bằng ba tầng đồi, nên đồi 3 tầng cao ngang đúng một bậc; STEP: lưới 4 m. */
export const TIER = 1.4, TALL = 3 * TIER, STEP = 4;
export const X0 = -416, Z0 = -2016, W = 1038, H = 561, GRID = [X0, Z0, STEP, W, H];
/** Lưới lúc chạy: nửa bước, các nút chẵn trùng với lưới gốc. */
export const FINE = 2, W2 = W * 2 - 1, H2 = H * 2 - 1;
/** E từ 1 trở lên: khấc chia từng tầng đồi, giữa hai khấc là thềm cỏ; thềm càng rộng thì E càng lớn để vách vẫn mỏng (ledges.js, grain). E từ 0,5 (dốc) lên 1 thì khấc nhô dần ra khỏi mặt dốc. RUNG: hai khấc cách nhau bao nhiêu phần bậc, RISER: nửa bề dày vách khi E = 1. */
export const RUNG = 0.32, RISER = 0.04;
/** Dốc hơn chừng này thì không đi được. */
export const CLIFF = 0.95;
const N = W * H, M = W2 * H2, half = THREE.DataUtils.toHalfFloat, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/** Phần đã leo (0..1) của bước nhảy cao `drop` mét, ở quãng t giữa hai bậc. */
function rise(t, e, drop) {
  const g = Math.min(e, 0.5), one = smooth((t - 0.5 + g) / (2 * g)), w = clamp((e - 0.5) * 2, 0, 1), k = Math.max(1, Math.round(drop / TIER));
  if (w <= 0) return one;
  const x = clamp((t - 0.5) / RUNG + k / 2, 0, k - 0.001), i = Math.floor(x), r = RISER / RUNG / (1 + 4 * Math.max(0, e - 1));
  return one + ((i + smooth((x - i - 0.5 + r) / (2 * r))) / k - one) * w;
}
/** Độ cao từ bốn số f, e, u, v của một điểm. */
export const height = (f, e, u, v) => { const n = Math.floor(f), odd = n & 1, s = rise(f - n, e, Math.abs(TALL + (odd ? u - v : v - u))); return TALL * (n + s) + (odd ? v + (u - v) * s : u + (v - u) * s); };
/** Đặt nút k (lưới rộng w) về đúng độ cao y mà giữ nguyên bậc F: phần bù của cả hai bậc kề nhau cùng cho ra y, nên nội suy sang nút bên cạnh không gồ lên. Trả về [f, e, u, v]. */
export function keep(F, E, k, w, y) {
  const f = F[k], m = Math.round(f);
  let a = m, b = f < m ? m - 1 : m + 1;
  if (Math.abs(f - m) < 0.02) {      // đang đứng đúng một bậc: bậc kia là bậc của đất quanh đó
    b = m + 1;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (F[k + j * w + i] < m - 0.02) b = m - 1;
  }
  const u = y - TALL * a, v = y - TALL * b;
  return [f, E[k], ...(a & 1 ? [v, u] : [u, v])];
}
/** Đọc độ cao từ bốn lưới w x h bước s. */
const read = (F, E, U, V, w, h, s, x, z) => {
  const u = clamp((x - X0) / s, 0, w - 1.001), c = clamp((z - Z0) / s, 0, h - 1.001), i = Math.floor(u), j = Math.floor(c), a = u - i, b = c - j, k = j * w + i;
  const p = (1 - a) * (1 - b), q = a * (1 - b), r = (1 - a) * b, t = a * b;
  const mix = (A) => A[k] * p + A[k + 1] * q + A[k + w] * r + A[k + w + 1] * t;
  const f = mix(F), m = Math.round(f);      // bốn nút cùng bậc mà cộng lại ra 2,9999999 thì là bậc 3, không phải mép trên của bậc 2
  return height(Math.abs(f - m) < 1e-4 ? m : f, mix(E), mix(U), mix(V));
};

class Relief {
  constructor() {
    /** Bản gốc 4 m: thứ được lưu và được cọ F2 sửa. */
    this.F = null; this.E = null; this.U = null; this.V = null;
    /** Mỏm ngắm cảnh: [x, z, bán kính, tên]. */
    this.views = [];
    /** Lối leo đang khoét: khung [x0, z0, x1, z1] và hàm (x, z) => độ cao, hoặc null ở ngoài lối. */
    this.cuts = [];
    /** Nền phẳng dưới các thành phố (footing.js): khung box, nút mid làm mẫu, và nodes [i, j, w, y]: nút lưới chạy, 0 theo mẫu..1 theo đất sẵn có, độ cao phải đạt. */
    this.plates = [];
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
      [this.F, this.E, this.U, this.V] = [N, N, N, N].map((n) => new Float32Array(n)); [this.f, this.e, this.u, this.v] = [M, M, M, M].map((n) => new Float32Array(n));
      this.data = new Uint16Array(M * 4); this.tex.image = { data: this.data, width: W2, height: H2 }; this.tex.dispose();
    }
    const g = d.relief;
    for (let k = 0; k < N; k++) { this.F[k] = g[k] / 256; this.E[k] = Math.max(0.03, g[N + k] / 100); this.U[k] = g[2 * N + k] / 20; this.V[k] = this.U[k] + (g[3 * N + k] ?? 0) / 20; }
    this.views = d.views ?? []; this.cuts = [];
    this.at[1] = 1;
    this.bake();
  }
  /** Số thứ q của `relief` trong JSON: F, E, U rồi V - U, mỗi thứ N số. */
  num(q) { const k = q % N, c = (q - k) / N; return Math.round(c === 0 ? this.F[k] * 256 : c === 1 ? this.E[k] * 100 : c === 2 ? this.U[k] * 20 : (this.V[k] - this.U[k]) * 20); }
  /** Khúc thứ c trong n khúc của dãy số ấy, viết thành chữ. */
  text(c, n) { const s = []; for (let q = Math.floor((4 * N * c) / n), e = Math.floor((4 * N * (c + 1)) / n); q < e; q++) s.push(this.num(q)); return s.join(); }
  /** brief: bỏ dãy số dài, draft.js cất riêng. */
  toJSON(brief = false) {
    return { v: 1, grid: GRID, views: this.views, ...(brief === true ? {} : { relief: Array.from({ length: 4 * N }, (_, q) => this.num(q)) }) };
  }
  /** Trải lưới gốc sang lưới chạy và ảnh cho card đồ hoạ, trong khung (m) [x0, z0, x1, z1] hoặc tất cả. */
  bake([x0, z0, x1, z1] = [-1e9, -1e9, 1e9, 1e9]) {
    const { F, E, U, V, f, e, u, v, data } = this, i0 = Math.max(0, Math.floor((x0 - X0) / FINE)), i1 = Math.min(W2 - 1, Math.ceil((x1 - X0) / FINE)), j0 = Math.max(0, Math.floor((z0 - Z0) / FINE)), j1 = Math.min(H2 - 1, Math.ceil((z1 - Z0) / FINE));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * W2 + i, a = (j >> 1) * W + (i >> 1), r = i & 1, d = j & 1 ? W : 0;
      f[k] = (F[a] + F[a + r] + F[a + d] + F[a + r + d]) / 4; e[k] = (E[a] + E[a + r] + E[a + d] + E[a + r + d]) / 4; u[k] = (U[a] + U[a + r] + U[a + d] + U[a + r + d]) / 4; v[k] = (V[a] + V[a + r] + V[a + d] + V[a + r + d]) / 4;
    }
    for (const p of this.plates) this.pave(p, i0, i1, j0, j1);
    for (const { box: [a, b, c, d], at } of this.cuts) {
      const on = [];
      for (let j = Math.max(j0, 2, Math.ceil((b - Z0) / FINE)); j <= Math.min(j1, H2 - 3, (d - Z0) / FINE); j++) for (let i = Math.max(i0, 2, Math.ceil((a - X0) / FINE)); i <= Math.min(i1, W2 - 3, (c - X0) / FINE); i++) {
        const y = at(X0 + i * FINE, Z0 + j * FINE);
        if (y !== null) on.push(j * W2 + i, y);
      }
      // trong lối leo F trải đều từ bậc dưới lên bậc trên (hai nút kề nhau không nhảy cả bậc), rồi phần bù đưa về đúng độ cao của lối
      for (let n = 0; n < 24; n++) for (let q = 0; q < on.length; q += 2) { const k = on[q]; f[k] = (f[k - 1] + f[k + 1] + f[k - W2] + f[k + W2]) / 4; }
      const mine = new Set(), rim = new Map(), near = [-1, 1, -W2, W2, -W2 - 1, -W2 + 1, W2 - 1, W2 + 1], y = (k) => height(f[k], e[k], u[k], v[k]);
      for (let q = 0; q < on.length; q += 2) mine.add(on[q]);
      // nút đất bằng sát mép lối cũng cho ra một độ cao ở cả hai bậc, để chỗ giáp không hụt xuống
      for (const k of mine) for (const o of near) { const n = k + o; if (!mine.has(n) && !rim.has(n) && near.every((r) => mine.has(n + r) || Math.abs(y(n + r) - y(n)) < 0.6)) rim.set(n, y(n)); }
      for (const [k, h] of rim) [, , u[k], v[k]] = keep(f, e, k, W2, h);
      for (let q = 0; q < on.length; q += 2) { const k = on[q]; [, , u[k], v[k]] = keep(f, e, k, W2, on[q + 1]); }
    }
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * W2 + i, q = k * 4; data[q] = half(f[k]); data[q + 1] = half(e[k]); data[q + 2] = half(u[k]); data[q + 3] = half(v[k]); }
    this.tex.needsUpdate = true; this.version++;
  }
  /** Kê nền một thành phố: cả nền chung một bộ số phẳng lì, ra ngoài tường thì pha dần sang bộ số của đất ở đó. Bù u và v cùng một lượng thì hai nút kề nhau không sinh gờ ở giữa. */
  pave({ mid: [mi, mj], nodes }, i0, i1, j0, j1) {
    const { f, e, u, v, F, U, V } = this, m = (mj >> 1) * W + (mi >> 1), f0 = Math.round(F[m]), u0 = U[m], v0 = V[m];
    for (const [i, j, w, y] of nodes) {
      if (i < i0 || i > i1 || j < j0 || j > j1) continue;
      const k = j * W2 + i;
      f[k] = f0 + (f[k] - f0) * w; e[k] = 0.5 + (e[k] - 0.5) * w * w; u[k] = u0 + (u[k] - u0) * w; v[k] = v0 + (v[k] - v0) * w;
      const d = y - height(f[k], e[k], u[k], v[k]);
      u[k] += d; v[k] += d;
    }
  }
  /** Độ cao mặt đất tại (x, z), m. */
  h(x, z) { return this.at[1] ? read(this.f, this.e, this.u, this.v, W2, H2, FINE, x, z) : 0; }
  /** Như h() nhưng chưa khoét lối leo. */
  raw(x, z) { return this.at[1] ? read(this.F, this.E, this.U, this.V, W, H, STEP, x, z) : 0; }
  /** Ô vuông cạnh s góc (x, z): 0 phẳng lì, 1 dốc êm, 2 có vách. */
  rough(x, z, s) {
    const { F, E, U, V } = this, i0 = clamp(Math.floor((x - X0) / STEP), 0, W - 1), i1 = clamp(Math.ceil((x + s - X0) / STEP), 0, W - 1), j0 = clamp(Math.floor((z - Z0) / STEP), 0, H - 1), j1 = clamp(Math.ceil((z + s - Z0) / STEP), 0, H - 1);
    let f0 = 1e9, f1 = -1e9, u0 = 1e9, u1 = -1e9, e = 1, top = 0;
    for (let j = j0; j <= j1; j++) for (let k = j * W + i0; k <= j * W + i1; k++) { const f = F[k], u = U[k]; if (f < f0) f0 = f; if (f > f1) f1 = f; const v = V[k]; if (u < u0) u0 = u; if (v < u0) u0 = v; if (u > u1) u1 = u; if (v > u1) u1 = v; if (E[k] < e) e = E[k]; if (E[k] > top) top = E[k]; }
    if (f1 - f0 < 0.004 && u1 - u0 < 0.004) return this.paved(x, z, s) ? 1 : 0;
    return top > 0.55 || (Math.floor(f0 - 0.5) !== Math.floor(f1 - 0.5) && e < 0.3) || this.cuts.some(({ box: b }) => b[2] > x && b[0] < x + s && b[3] > z && b[1] < z + s) ? 2 : 1;
  }
  /** Nền thành phố (plates) có đổi độ cao trong ô vuông cạnh s góc (x, z) không. */
  paved(x, z, s) {
    const i0 = Math.floor((x - X0) / 8), i1 = Math.floor((x + s - X0) / 8), j0 = Math.floor((z - Z0) / 8), j1 = Math.floor((z + s - Z0) / 8);
    return this.plates.some(({ box: b, moved }) => { if (b[2] > x && b[0] < x + s && b[3] > z && b[1] < z + s) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (moved.has(j * 65536 + i)) return true; return false; });
  }
  /** Ô lưới chạy (cạnh FINE, góc (x, z)) cong tới mức bốn góc không tả đủ: có khấc hay mép dốc chạy qua. Tính cả khi độ cao đang tạm tắt. */
  bent(x, z) {
    if (!this.f) return false;
    const h = (a, b) => read(this.f, this.e, this.u, this.v, W2, H2, FINE, x + a * FINE, z + b * FINE), c = [h(0, 0), h(1, 0), h(0, 1), h(1, 1)];
    for (const a of [0.25, 0.5, 0.75]) for (const b of [0.25, 0.5, 0.75]) if (Math.abs(h(a, b) - (1 - b) * ((1 - a) * c[0] + a * c[1]) - b * ((1 - a) * c[2] + a * c[3])) > 0.02) return true;
    return false;
  }
  /** Ô vuông cạnh s góc (x, z) phẳng lì trên một độ cao. Tính cả khi độ cao đang tạm tắt. */
  even(x, z, s) {
    if (!this.f) return true;
    const h = (a, b) => read(this.f, this.e, this.u, this.v, W2, H2, FINE, a, b), y = h(x, z);
    for (let b = 0; b <= s; b += FINE) for (let a = 0; a <= s; a += FINE) if (Math.abs(h(x + a, z + b) - y) > 0.01) return false;
    return true;
  }
  slope(x, z, r = 0.3) { return Math.hypot(this.h(x + r, z) - this.h(x - r, z), this.h(x, z + r) - this.h(x, z - r)) / (2 * r); }
  /** Đi theo hướng (dx, dz) thì đang lên dốc (dương) hay xuống dốc (âm) bao nhiêu mét mỗi mét. */
  grade(x, z, dx, dz) { return this.at[1] ? (this.h(x + dx * 1.5, z + dz * 1.5) - this.h(x - dx * 1.5, z - dz * 1.5)) / 3 : 0; }
  /** Vách đứng, không bước qua được. */
  steep(x, z) { return this.at[1] > 0 && this.slope(x, z) > CLIFF; }
  /** Có vách chạy qua ô vuông cạnh s tâm (x, z) không: dò dọc hai trục, đủ dày để không lọt qua gờ giữa hai tầng khấc. */
  wall(x, z, s = FINE) { for (let t = -s / 2; t <= s / 2; t += 0.25) if (this.steep(x + t, z) || this.steep(x, z + t)) return true; return false; }
  /** Chỗ này trong khung hình được nâng lên bao nhiêu. */
  lift(x, z) { return this.at[1] === 1 ? this.h(x, z) - this.at[0] : 0; }
  /** Khoảng độ cao trong ô vuông tâm (x, z) nửa cạnh r: [thấp nhất, cao nhất]. */
  range(x, z, r) {
    const c = (v, o, n) => clamp(Math.round((v - o) / STEP), 0, n - 1), i0 = c(x - r, X0, W), i1 = c(x + r, X0, W), j0 = c(z - r, Z0, H), j1 = c(z + r, Z0, H), di = Math.max(1, (i1 - i0) >> 3), dj = Math.max(1, (j1 - j0) >> 3);
    let lo = 1e9, hi = -1e9;
    for (let j = j0; j <= j1; j += dj) for (let i = i0; i <= i1; i += di) { const k = j * W + i, y = TALL * this.F[k], a = Math.min(this.U[k], this.V[k]), b = Math.max(this.U[k], this.V[k]); if (y + a < lo) lo = y + a; if (y + b > hi) hi = y + b; }
    return [lo - TALL / 2, hi + TALL / 2];
  }
}
export const relief = new Relief();
