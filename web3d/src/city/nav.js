// Va chạm và đường đi trong thành phố: khối chắn băm theo ô cho Kael, lưới 1 m có giá đi lại cho dân (A* chạy rải ra nhiều khung hình).
import { CELL, G } from './kit.js';
import { NH, NW, NX, WORLD, height, site } from './site.js';

const B = 8;                                 // cạnh ô băm khối chắn
const COST = [0, 1.5, 1.15, 1.2, 1, 1, 1, 1, 2.4, 1.3, 1.8, 1, 1, 1.6, 1];

export class CityWorld {
  constructor(plan) {
    this.plan = plan;
    this.cells = new Map();
    for (const s of plan.solids) this.wall(s, true);
    this.cost = new Float32Array(NW * NH);
    this.price(0, 0, NW - 1, NH - 1);
    this.reach = this.flood(...site.heart);
    this.g = new Float64Array(NW * NH); this.from = new Int32Array(NW * NH); this.mark = new Uint32Array(NW * NH); this.run = 0;
    this.queue = [];
  }
  /** Dựng hay gỡ một khối chắn trong bảng băm. */
  wall(s, on) {
    const R = s.r ?? Math.hypot(s.hw, s.hd);
    for (let j = Math.floor((s.z - R) / B); j <= Math.floor((s.z + R) / B); j++) for (let i = Math.floor((s.x - R) / B); i <= Math.floor((s.x + R) / B); i++) { const k = i * 4096 + j, l = this.cells.get(k); if (!on) { const q = l?.indexOf(s) ?? -1; if (q >= 0) l.splice(q, 1); } else if (l) l.push(s); else this.cells.set(k, [s]); }
  }
  /** Tính lại giá đi lại của các ô lưới 1 m từ (i0, j0) tới (i1, j1). */
  price(i0, j0, i1, j1) { for (let j = Math.max(0, j0); j <= Math.min(NH - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(NW - 1, i1); i++) { const x = WORLD.x0 + i + 0.5, z = WORLD.z0 + j + 0.5; this.cost[j * NW + i] = this.solid(x, z, 0.38) ? 0 : COST[this.kind(x, z)]; } }
  /** Như price, cho khoảng bán kính R quanh (x, z). */
  around(x, z, R) { this.price(Math.floor(x - R - WORLD.x0), Math.floor(z - R - WORLD.z0), Math.ceil(x + R - WORLD.x0), Math.ceil(z + R - WORLD.z0)); }
  kind(x, z) { return this.plan.ground[Math.floor((z - WORLD.z0) / CELL) * NX + Math.floor((x - WORLD.x0) / CELL)] ?? 0; }
  /** Có khối chắn trong bán kính pad quanh điểm, hoặc là mặt nước. */
  solid(x, z, pad = 0) {
    if (x < WORLD.x0 + 3 || x > WORLD.x1 - 8 || z < WORLD.z0 + 8 || z > WORLD.z1 - 8 || this.kind(x, z) === G.nước || site.deep?.(x, z)) return true;
    for (const s of this.cells.get(Math.floor(x / B) * 4096 + Math.floor(z / B)) ?? []) {
      const dx = x - s.x, dz = z - s.z;
      if (s.r) { if (dx * dx + dz * dz < (s.r + pad) ** 2) return true; continue; }
      const u = Math.max(0, Math.abs(dx * s.c - dz * s.s) - s.hw), v = Math.max(0, Math.abs(dx * s.s + dz * s.c) - s.hd);
      if (u * u + v * v < pad * pad || (!u && !v)) return true;
    }
    return false;
  }
  blocked(p) { return this.solid(p.x, p.y); }
  height(p) { return height(p.x, p.y); }

  // ------------------------------------------------------------ đường đi
  idx(x, z) { return Math.min(NH - 1, Math.max(0, Math.floor(z - WORLD.z0))) * NW + Math.min(NW - 1, Math.max(0, Math.floor(x - WORLD.x0))); }
  at(k) { return [WORLD.x0 + (k % NW) + 0.5, WORLD.z0 + Math.floor(k / NW) + 0.5]; }
  flood(x, z) {
    const seen = new Uint8Array(NW * NH), st = [this.idx(x, z)];
    seen[st[0]] = 1;
    while (st.length) { const k = st.pop(); for (const d of [1, -1, NW, -NW]) if (!seen[k + d] && this.cost[k + d] > 0) { seen[k + d] = 1; st.push(k + d); } }
    return seen;
  }
  /** Ô đi được gần nhất (dân đứng sát tường, sau quầy vẫn tìm được lối ra). */
  near(x, z) {
    const k = this.idx(x, z);
    if (this.reach[k]) return k;
    for (let r = 1; r < 8; r++) { let best = -1, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r) { const q = k + j * NW + i; if (this.reach[q]) { const [a, b] = this.at(q), d = (a - x) ** 2 + (b - z) ** 2; if (d < bd) { bd = d; best = q; } } } if (best >= 0) return best; }
    return -1;
  }
  /** Xin đường; done(điểm[]) được gọi khi tìm xong, null nếu không tới được. */
  ask(x0, z0, x1, z1, done) { const r = { x0, z0, x1, z1, done, off: false }; this.queue.push(r); return r; }
  /** Tìm tiếp trong khoảng budget ô. */
  step(budget = 5000) {
    while (budget > 0) {
      if (!this.cur) { let r; do r = this.queue.shift(); while (r?.off); if (!r) return; this.begin(r); }
      budget = this.expand(budget);
    }
  }
  begin(r) {
    this.cur = r; this.run++;
    r.a = this.near(r.x0, r.z0); r.b = this.near(r.x1, r.z1);
    this.hk = []; this.hf = [];
    if (r.a >= 0 && r.b >= 0) { this.bx = r.b % NW; this.bz = Math.floor(r.b / NW); this.mark[r.a] = this.run; this.g[r.a] = 0; this.from[r.a] = -1; this.push(r.a, 0); }
  }
  push(k, f) { const K = this.hk, F = this.hf; let i = K.length; K.push(k); F.push(f); while (i) { const p = (i - 1) >> 1; if (F[p] <= f) break; K[i] = K[p]; F[i] = F[p]; i = p; } K[i] = k; F[i] = f; }
  pop() { const K = this.hk, F = this.hf, top = K[0], k = K.pop(), f = F.pop(), n = K.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && F[c + 1] < F[c]) c++; if (F[c] >= f) break; K[i] = K[c]; F[i] = F[c]; i = c; } K[i] = k; F[i] = f; } return top; }
  expand(budget) {
    const { cost, g, from, mark, run, cur, bx, bz } = this;
    while (this.hk.length && budget-- > 0) {
      const k = this.pop();
      if (k === cur.b) { this.finish(true); return budget; }
      const gk = g[k];
      for (let n = 0; n < 8; n++) {
        const dx = [1, -1, 0, 0, 1, 1, -1, -1][n], dz = [0, 0, 1, -1, 1, -1, 1, -1][n], q = k + dz * NW + dx, c = cost[q];
        if (!c || (n > 3 && (!cost[k + dx] || !cost[k + dz * NW]))) continue;
        const v = gk + c * (n > 3 ? 1.414 : 1);
        if (mark[q] === run && g[q] <= v) continue;
        mark[q] = run; g[q] = v; from[q] = k;
        const ax = Math.abs((q % NW) - bx), az = Math.abs(Math.floor(q / NW) - bz);
        this.push(q, v + (Math.max(ax, az) + 0.414 * Math.min(ax, az)) * 1.05);
      }
    }
    if (!this.hk.length) this.finish(false);
    return budget;
  }
  clear(x0, z0, x1, z1) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.5), c = this.cost[this.idx(x0, z0)]; for (let i = 1; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n, q = this.cost[this.idx(x, z)]; if (!q || q > c * 1.3 + 0.01 || !this.cost[this.idx(x + 0.35, z)] || !this.cost[this.idx(x - 0.35, z)] || !this.cost[this.idx(x, z + 0.35)] || !this.cost[this.idx(x, z - 0.35)]) return false; } for (let i = 1; i < n; i++) if (this.solid(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, 0.42)) return false; return true; }
  finish(ok) {
    const r = this.cur;
    this.cur = null;
    if (r.off) return;
    if (!ok) { r.done(null); return; }
    const raw = [];
    for (let k = r.b; k >= 0; k = this.from[k]) raw.push(this.at(k));
    raw.reverse();
    // kéo thẳng những đoạn nhìn thấy nhau để dân không đi zíc zắc theo ô
    const out = [[r.x0, r.z0]];
    for (let i = 0; i < raw.length;) { let j = Math.min(raw.length - 1, i + 24); while (j > i + 1 && !this.clear(raw[i][0], raw[i][1], raw[j][0], raw[j][1])) j--; if (j <= i) break; out.push(raw[i = j]); }
    out.push([r.x1, r.z1]);
    r.done(out);
  }
}
