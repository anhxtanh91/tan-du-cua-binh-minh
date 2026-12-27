// Đồi từng mảng: mặt cỏ phẳng, vách đá đứng, mép cỏ rủ, chồng được nhiều tầng (giống các mỏm đất và thềm làng).
// Người chơi quét cọ đánh dấu các đỉnh lưới 0,5 m; đường viền được bo tròn rồi dựng vách theo viền.
import * as THREE from 'three';
import { BEND_ROCK } from '../engine/bend.js';
import { relief } from './relief.js';

export const TIER = 1.4;                           // cao một tầng, bằng một thềm làng (vừa bậc thang gỗ)
export const MAX_TIERS = 6;
const CELL = 0.5;
import { key, unkey } from './gridkey.js';
const W3 = [1, 2, 1];

/** Mặt đất dưới cạnh ab có gãy khúc không, tức kẻ thẳng từ a tới b thì lệch khỏi đất. */
function broken(a, b) {
  const l = Math.hypot(b.x - a.x, b.y - a.y);
  if (l < 0.7) return 0;
  if (l > 1.2 && relief.steep(a.x, a.y) !== relief.steep(b.x, b.y)) return l;      // chân vách và chỗ phẳng không chung một tam giác to, kẻo đá loang ra
  const n = Math.min(16, Math.ceil(l / 1.5)) + 1, y0 = relief.h(a.x, a.y), y1 = relief.h(b.x, b.y);
  for (let i = 1; i < n; i++) { const t = i / n; if (Math.abs(relief.h(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t) - y0 - (y1 - y0) * t) > 0.12) return l; }
  return 0;
}
/** Chia nhỏ tam giác mặt đồi ở chỗ đất gãy khúc để nó gập theo vách. Chỉ xét từng cạnh nên hai tam giác chung cạnh vẫn khít nhau. */
function drape([a, b, c], put, deep = 0) {
  const l = relief.on && deep < 18 ? [broken(a, b), broken(b, c), broken(c, a)] : [0, 0, 0], m = Math.max(...l);
  if (!m) { put(a); put(b); put(c); return; }
  const [p, q, r] = m === l[0] ? [a, b, c] : m === l[1] ? [b, c, a] : [c, a, b], h = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  drape([p, h, r], put, deep + 1); drape([h, q, r], put, deep + 1);
}
/** Mặt đồi đắp vắt qua vách của mặt đất: chỗ dốc đứng ốp đá như vách, không kéo giãn vân cỏ. */
function rocky(m, rock) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    s.uniforms.tBendRock = { value: rock };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBendAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvBendAt = bendAt;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vBendAt; uniform sampler2D tBendRock;\n${BEND_ROCK}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = bend_rock(diffuseColor.rgb, tBendRock, vBendAt, 0.0);');
  };
  m.customProgramCacheKey = () => `${key}|vách`;
  m.needsUpdate = true;
}

export class Mesa {
  constructor(group, world) {
    this.group = group;
    this.world = world;
    this.v = new Map();        // key -> {n: số tầng, b: độ cao đất gốc}
    this.meshes = [];
  }
  get empty() { return this.v.size === 0; }
  get(ix, iz) { return this.v.get(key(ix, iz)); }
  set(ix, iz, val) {
    if (val?.n) this.v.set(key(ix, iz), val); else this.v.delete(key(ix, iz));
    this.dirty = true;
  }

  /** Đỉnh nằm trọn trong tầng k (cả 8 đỉnh kề). */
  full(ix, iz, k) {
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (!((this.v.get(key(ix + i, iz + j))?.n ?? 0) >= k)) return false;
    return true;
  }
  /** Quét cọ bán kính r: to = số tầng của mảng đồi (lõi cọ đúng số đó, tầng trên lùi vào, chừa mép tầng dưới),
   *  hoặc down = tầng còn lại khi bỏ. before ghi đỉnh cũ để hoàn tác. */
  paint(verts, level, { to, r, down }, before) {
    const step = Math.min(1, (0.8 * r) / to);
    for (const { ix, iz, d } of verts) {
      const k = key(ix, iz), e = this.v.get(k);
      let o;
      if (to) {
        const n = Math.min(to, 1 + Math.floor(Math.max(0, r - d) / step));
        if (e && (e.n === n || (n < to && e.n > n))) continue;   // rìa cọ chỉ đắp thêm, lõi cọ thì hạ được đồi cao hơn
        o = { n, b: e?.b ?? level };
      } else {
        if (!e || e.n <= down) continue;
        o = down ? { n: down, b: e.b } : null;
      }
      if (!before.has(k)) before.set(k, e ?? null);
      this.set(ix, iz, o);
    }
  }
  /** Độ cao gốc của khối đồi sẵn có quanh đây, để mảng mới liền với mảng cũ. */
  near(x, z, r, level) {
    for (let iz = Math.floor((z - r) / CELL); iz * CELL <= z + r; iz++) for (let ix = Math.floor((x - r) / CELL); ix * CELL <= x + r; ix++) { const e = this.get(ix, iz); if (e && Math.abs(e.b - level) < 0.5) return e.b; }
    return level;
  }

  /** Độ phủ đã làm mềm của tầng k (đất gốc b) tại đỉnh lưới: 0..1, viền đồi nằm ở 0,5. */
  cover(ix, iz, k, b) {
    let s = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const e = this.v.get(key(ix + i, iz + j)); if (e && e.n >= k && Math.abs(e.b - b) < 0.3) s += W3[i + 1] * W3[j + 1]; }
    return s / 16;
  }
  /** Tầng đồi tại (x, z): {n, b, y} hoặc null. */
  at(x, z) {
    if (!this.v.size) return null;
    const fx = x / CELL, fz = z / CELL, ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, w = fz - iz;
    let max = null;
    for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) { const e = this.v.get(key(ix + i, iz + j)); if (e && (!max || e.b + e.n * TIER > max.b + max.n * TIER)) max = e; }
    if (!max) return null;
    for (let k = max.n; k > 0; k--) {
      const c = (i, j) => this.cover(ix + i, iz + j, k, max.b);
      if ((c(0, 0) * (1 - u) + c(1, 0) * u) * (1 - w) + (c(0, 1) * (1 - u) + c(1, 1) * u) * w >= 0.5) return { n: k, b: max.b, y: max.b + k * TIER };
    }
    return null;
  }

  /** Các vòng viền kín của tầng k: mảng điểm {x, y} (y là trục z), đất nằm bên trái chiều đi. */
  loops(k, b) {
    const cells = new Set();
    for (const [q, e] of this.v) if (e.n >= k && Math.abs(e.b - b) < 0.3) { const [x, z] = unkey(q); if (this.full(x, z, k)) continue; for (let j = -2; j < 2; j++) for (let i = -2; i < 2; i++) cells.add(key(x + i, z + j)); }
    const memo = new Map(), f = (x, z) => { const q = key(x, z); let v = memo.get(q); if (v === undefined) memo.set(q, v = this.cover(x, z, k, b)); return v; };
    const next = new Map(), pts = new Map();
    const cut = (x0, z0, x1, z1) => {               // điểm viền cắt cạnh lưới
      const h = z0 === z1, id = `${Math.min(x0, x1)},${Math.min(z0, z1)},${h ? 0 : 1}`;
      if (!pts.has(id)) { const a = f(x0, z0), c = f(x1, z1), t = (0.5 - a) / (c - a); pts.set(id, { x: (x0 + (x1 - x0) * t) * CELL, y: (z0 + (z1 - z0) * t) * CELL }); }
      return id;
    };
    for (const q of cells) {
      const [x, z] = unkey(q), P = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]], on = P.map(([a, c]) => f(a, c) >= 0.5), out = [], into = [];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        if (on[i] !== on[j]) (on[i] ? out : into).push([i, cut(...P[i], ...P[j])]);
      }
      // nối mỗi điểm ra với điểm vào kế tiếp theo vòng ô
      for (const [i, id] of out) { let best = null, bd = 9; for (const [j, jd] of into) { const d = (j - i + 4) % 4; if (d < bd) { bd = d; best = jd; } } next.set(id, best); }
    }
    const res = [], seen = new Set();
    for (const s of next.keys()) {
      if (seen.has(s)) continue;
      const ring = [];
      for (let p = s; p && !seen.has(p); p = next.get(p)) { seen.add(p); ring.push(pts.get(p)); }
      if (ring.length > 5) res.push(smooth(ring));
    }
    return res;
  }

  mats() {
    if (this.mat) return this.mat;
    const pick = (t) => { const n = this.world.d.nodes.find((q) => q.t === 'mesh' && q.path.includes('RockSpur') && this.texOf(q) === t); return this.world.buildMesh(n).material; };
    return this.mat = { wall: pick('hd2d/octo/cliff_roots.png'), cap: pick('hd2d/octo/grass_top.png'), lip: pick('hd2d/octo/grass_lip.png'), fringe: pick('hd2d/octo/grass_fringe.png') }, rocky(this.mat.cap, this.mat.wall.map), this.mat;
  }
  texOf(n) { const m = this.world.d.meshes[n.mesh].surfs[0].mat; return this.world.d.materials[m >= 0 ? m : n.mo]?.tex; }

  /** Dựng lại toàn bộ khối đồi. */
  flush() {
    if (!this.dirty) return;
    this.dirty = false;
    for (const m of this.meshes) { this.group.remove(m); m.geometry.dispose(); }
    this.meshes = [];
    this.edges = [];      // điểm trên viền các tầng, để crags.js trồng dây leo
    if (!this.v.size) return;
    const tiers = [];
    for (const e of this.v.values()) { let t = tiers.find((q) => Math.abs(q.b - e.b) < 0.3); if (!t) tiers.push(t = { b: e.b, n: 0 }); t.n = Math.max(t.n, e.n); }
    const g = { wall: buf(), cap: buf(), lip: buf(), fringe: buf() };
    for (const { b, n } of tiers) for (let k = 1; k <= n; k++) this.tier(g, this.loops(k, b), b + (k - 1) * TIER, k === 1);
    const mats = this.mats();
    for (const [name, d] of Object.entries(g)) {
      if (!d.p.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2));
      const m = new THREE.Mesh(geo, mats[name]);
      m.receiveShadow = true;
      m.castShadow = name === 'wall' || name === 'cap';
      this.group.add(m);
      this.meshes.push(m);
    }
  }

  tier(g, loops, y0, first) {
    const up = [0, 1, 0], top = y0 + TIER, shapes = [];
    for (const L of loops) {
      const n = L.length, N = L.map((p, i) => { const a = L[(i + n - 1) % n], c = L[(i + 1) % n], l = Math.hypot(c.x - a.x, c.y - a.y) || 1; return { x: (c.y - a.y) / l, y: -(c.x - a.x) / l }; });
      for (let i = 0; i < n; i++) this.edges.push({ x: L[i].x, z: L[i].y, nx: N[i].x, nz: N[i].y, y: y0, first });
      const len = [0];
      for (let i = 0; i < n; i++) len.push(len[i] + Math.hypot(L[(i + 1) % n].x - L[i].x, L[(i + 1) % n].y - L[i].y));
      // số múi vân chẵn để mép cỏ khép kín
      const tile = (w) => Math.max(1, Math.round(len[n] / w)) / len[n];
      const ring = (off, y, amp = 0) => L.map((p, i) => { const j = off + amp * lump(p.x, p.y, y); return [p.x + N[i].x * j, y, p.y + N[i].y * j]; });
      const band = (d, lo, hi, nrm, s = 0, v0 = 0, v1 = 0) => {
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, a = lo[i], b = lo[j], c = hi[i], e = hi[j], ua = len[i] * s, ub = len[i + 1] * s;
          for (const [q, m, x, y] of [[a, i, ua, v0], [c, i, ua, v1], [e, j, ub, v1], [a, i, ua, v0], [e, j, ub, v1], [b, j, ub, v0]]) { d.p.push(...q); d.n.push(...(nrm ? nrm[m] : up)); d.u.push(x, y); }
        }
      };
      // vách phình nhẹ ở giữa; pháp tuyến nghiêng lên và về phía người xem cho khỏi tối đen
      const wn = N.map((q) => { const v = new THREE.Vector3(q.x * 0.62, 0.28, q.y * 0.62 + 0.5).normalize(); return [v.x, v.y, v.z]; });
      const R = [ring(0, y0 - 0.5), ring(0.02, y0, 0.05), ring(0.06, y0 + TIER * 0.25, 0.08), ring(0.09, y0 + TIER * 0.48, 0.08), ring(0.03, y0 + TIER * 0.72, 0.07), ring(0.04, y0 + TIER * 0.9, 0.05)];
      for (let i = 0; i + 1 < R.length; i++) band(g.wall, R[i], R[i + 1], wn);
      const under = ring(0, top - 0.16), out = ring(0.13, top - 0.06), rim = ring(0.09, top + 0.01), inner = ring(-0.16, top + 0.04);
      band(g.wall, R[R.length - 1], under, wn);
      band(g.cap, under, out); band(g.cap, out, rim); band(g.cap, rim, inner);
      band(g.lip, ring(0.17, top - 0.8), ring(0.14, top - 0.01), null, tile(3.6), 0, 1);
      if (first) band(g.fringe, ring(0.07, y0 - 0.03, 0.04), ring(0.14, y0 + 0.46, 0.04), null, tile(2.6), 0, 1);
      const flat = inner.map((q) => new THREE.Vector2(q[0], q[2]));
      shapes.push({ flat, area: THREE.ShapeUtils.area(flat) });
    }
    // mặt cỏ: vòng ngoài và lỗ khác dấu diện tích
    const main = shapes.reduce((a, s) => (Math.abs(s.area) > Math.abs(a) ? s.area : a), 0), outer = shapes.filter((s) => s.area * main > 0), holes = shapes.filter((s) => s.area * main < 0);
    for (const o of outer) {
      const mine = holes.filter((q) => inside(q.flat[0], o.flat)).map((q) => q.flat), all = [o.flat, ...mine].flat();
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(o.flat, mine)) {
        const A = all[a], B = all[b], C = all[c], cw = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0;
        drape(cw ? [A, C, B] : [A, B, C], (q) => { g.cap.p.push(q.x, top + 0.04, q.y); g.cap.n.push(0, 1, 0); g.cap.u.push(0, 0); });
      }
    }
  }

  toJSON() { const out = []; for (const [k, e] of this.v) out.push(...unkey(k), e.n, Math.round(e.b * 100)); return out; }
  load(a = []) {
    this.v.clear();
    for (let i = 0; i + 3 < a.length; i += 4) this.v.set(key(a[i], a[i + 1]), { n: a[i + 2], b: a[i + 3] / 100 });
    this.dirty = true;
    this.flush();
  }
}

const buf = () => ({ p: [], n: [], u: [] });
/** Gồ ghề nhẹ theo vị trí, -1..1. */
const lump = (x, z, y) => 0.6 * Math.sin(x * 2.3 + z * 1.1 + y * 2) + 0.4 * Math.sin(z * 3.7 - x * 1.9 + y);

/** Bo tròn vòng kín: làm mịn, chia đều khoảng 0,35 m, thêm chút lượn sóng tự nhiên. */
function smooth(r) {
  for (let q = 0; q < 3; q++) r = r.map((p, i) => { const a = r[(i + r.length - 1) % r.length], c = r[(i + 1) % r.length]; return { x: (a.x + 2 * p.x + c.x) / 4, y: (a.y + 2 * p.y + c.y) / 4 }; });
  const out = [];
  let rest = 0;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], c = r[(i + 1) % r.length], l = Math.hypot(c.x - a.x, c.y - a.y);
    for (; rest < l; rest += 0.35) out.push({ x: a.x + ((c.x - a.x) * rest) / l, y: a.y + ((c.y - a.y) * rest) / l });
    rest -= l;
  }
  return out.length > 5 ? out : r;
}
function inside(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c; }
  return c;
}
