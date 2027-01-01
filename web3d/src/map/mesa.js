// Đồi từng mảng: mặt cỏ phẳng, vách đá đứng, mép cỏ rủ, chồng được nhiều tầng (giống các mỏm đất và thềm làng).
// Người chơi quét cọ đánh dấu các đỉnh lưới 0,5 m; đường viền được bo tròn rồi dựng vách theo viền.
import * as THREE from 'three';
import { BEND_ROCK } from '../engine/bend.js';
import { relief } from './relief.js';

export const TIER = 1.4;                           // cao một tầng, bằng một thềm làng (vừa bậc thang gỗ)
export const MAX_TIERS = 6;
const CELL = 0.5;
import { key } from './gridkey.js';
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

/** Ô lưu và dựng hình: SPAN đỉnh mỗi cạnh (48 m). PAD: tính viền rộng ra ngoài ô chừng này đỉnh, để hai ô kề nhau ra đúng một đường viền ở chỗ giáp. */
const SPAN = 96, PAD = 9, WIDE = SPAN * CELL, FINE = 0.35, ROUGH = 2.2;
/** Đồi cách người xem trong tầm này (m) thì dựng đủ chi tiết, xa hơn thì dựng thô. */
const CLOSE = 84, FAR = 190, DROP = 240;
/** Khung tính viền của một ô: ô ấy và PAD + 1 đỉnh quanh nó. */
const L = SPAN + 2 * PAD + 3, AROUND = { n: new Uint8Array(L * L), b: new Float32Array(L * L) }, ON = new Uint8Array(L * L), COVER = new Float32Array(L * L);
const tag = (i, j) => (j + 512) * 4096 + i + 512;

export class Mesa {
  constructor(group, world) {
    this.group = new THREE.Group(); this.group.name = 'đồi';
    group.add(this.group);
    this.world = world;
    /** Mỗi ô 48 m: n[SPAN²] số tầng, b[SPAN²] độ cao đất gốc, lines: viền các tầng, near / far: hình chi tiết và hình thô. */
    this.tiles = new Map();
    this.size = 0; this.queue = []; this.eye = null; this.wait = new Set();
    /** marred: ô vừa sửa từ lần flush() trước; late: ô đã sửa, chờ stream() dựng lại hình; touched: hàng ô đổi từ lần lưu trước (draft.js); edits: số lần sửa. */
    this.marred = new Set(); this.late = new Set(); this.touched = new Set(); this.edits = 0;
  }
  get empty() { return this.size === 0; }
  tile(ix, iz) { return this.tiles.get(tag(Math.floor(ix / SPAN), Math.floor(iz / SPAN))); }
  /** Số tầng ở đỉnh lưới. */
  n(ix, iz) { const t = this.tile(ix, iz); return t ? t.n[(((iz % SPAN) + SPAN) % SPAN) * SPAN + (((ix % SPAN) + SPAN) % SPAN)] : 0; }
  get(ix, iz) {
    const t = this.tile(ix, iz), q = (((iz % SPAN) + SPAN) % SPAN) * SPAN + (((ix % SPAN) + SPAN) % SPAN);
    return t?.n[q] ? { n: t.n[q], b: t.b[q] } : undefined;
  }
  set(ix, iz, val) { this.put(ix, iz, val?.n ?? 0, val?.b ?? 0); this.dirty = true; }
  put(ix, iz, n, b) {
    const i = Math.floor(ix / SPAN), j = Math.floor(iz / SPAN), k = tag(i, j), u = ix - i * SPAN, w = iz - j * SPAN;
    let t = this.tiles.get(k);
    if (!t) { if (!n) return; this.tiles.set(k, t = { i, j, n: new Uint8Array(SPAN * SPAN), b: new Float32Array(SPAN * SPAN), count: 0 }); }
    const q = w * SPAN + u;
    this.size += (n ? 1 : 0) - (t.n[q] ? 1 : 0); t.count += (n ? 1 : 0) - (t.n[q] ? 1 : 0);
    t.n[q] = n; t.b[q] = b; t.stale = t.worn = true; this.marred.add(t); this.touched.add(j); this.edits++;
    // viền của ô bên cạnh nhìn sang đây một quãng PAD
    if (u < PAD || w < PAD || u >= SPAN - PAD || w >= SPAN - PAD) for (const di of [u < PAD ? -1 : 0, u >= SPAN - PAD ? 1 : 0]) for (const dj of [w < PAD ? -1 : 0, w >= SPAN - PAD ? 1 : 0]) if (di || dj) { let o = this.tiles.get(tag(i + di, j + dj)); if (!o && n) this.tiles.set(tag(i + di, j + dj), o = { i: i + di, j: j + dj, n: new Uint8Array(SPAN * SPAN), b: new Float32Array(SPAN * SPAN), count: 0 }); if (o) { o.stale = o.worn = true; this.marred.add(o); } }
  }
  /** Mọi đỉnh đang có đồi: f(ix, iz, số tầng, đất gốc). */
  each(f) { for (const t of this.tiles.values()) if (t.count) for (let q = 0; q < t.n.length; q++) if (t.n[q]) f(t.i * SPAN + (q % SPAN), t.j * SPAN + Math.floor(q / SPAN), t.n[q], t.b[q]); }
  /** Có đồi trong khung (m) không. */
  within(x0, z0, x1, z1) { for (const t of this.tiles.values()) if (t.count && (t.i + 1) * WIDE > x0 && t.i * WIDE < x1 && (t.j + 1) * WIDE > z0 && t.j * WIDE < z1) for (let q = 0; q < t.n.length; q++) if (t.n[q]) { const x = t.i * WIDE + (q % SPAN) * CELL, z = t.j * WIDE + Math.floor(q / SPAN) * CELL; if (x > x0 && x < x1 && z > z0 && z < z1) return true; } return false; }

  /** Đỉnh nằm trọn trong tầng k (cả 8 đỉnh kề). */
  full(ix, iz, k) {
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (this.n(ix + i, iz + j) < k) return false;
    return true;
  }
  /** Quét cọ bán kính r: to = số tầng của mảng đồi (lõi cọ đúng số đó, tầng trên lùi vào, chừa mép tầng dưới),
   *  hoặc down = tầng còn lại khi bỏ. before ghi đỉnh cũ để hoàn tác. */
  paint(verts, level, { to, r, down }, before) {
    const step = Math.min(1, (0.8 * r) / to);
    for (const { ix, iz, d } of verts) {
      const k = key(ix, iz), e = this.get(ix, iz);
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
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const e = this.get(ix + i, iz + j); if (e && e.n >= k && Math.abs(e.b - b) < 0.3) s += W3[i + 1] * W3[j + 1]; }
    return s / 16;
  }
  /** Tầng đồi tại (x, z): {n, b, y} hoặc null. */
  at(x, z) {
    if (!this.size) return null;
    const fx = x / CELL, fz = z / CELL, ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, w = fz - iz;
    let max = null;
    for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) { const e = this.get(ix + i, iz + j); if (e && (!max || e.b + e.n * TIER > max.b + max.n * TIER)) max = e; }
    if (!max) return null;
    for (let k = max.n; k > 0; k--) {
      const c = (i, j) => this.cover(ix + i, iz + j, k, max.b);
      if ((c(0, 0) * (1 - u) + c(1, 0) * u) * (1 - w) + (c(0, 1) * (1 - u) + c(1, 1) * u) * w >= 0.5) return { n: k, b: max.b, y: max.b + k * TIER };
    }
    return null;
  }

  /**
   * Viền của tầng k (đất gốc b) trong ô t: các khúc {p: [{x, y, nx, ny}…], loop}, đất nằm bên trái chiều đi. Khúc hở thì hai đầu nằm đúng trên cạnh ô.
   * Hai ô kề nhau tính trên cùng dữ liệu quanh cạnh chung nên điểm và hướng ở đó giống hệt nhau.
   */
  outline(t, k, b, near = this.around(t)) {
    const x0 = t.i * SPAN, z0 = t.j * SPAN, on = ON, c = COVER;
    let any = false, all = true;
    for (let q = 0; q < L * L; q++) if (on[q] = near.n[q] >= k && Math.abs(near.b[q] - b) < 0.3 ? 1 : 0) any = true; else all = false;
    if (!any || all) return [];
    for (let j = 1; j < L - 1; j++) for (let q = j * L + 1, e = q + L - 2; q < e; q++) c[q] = (on[q - L - 1] + on[q - L + 1] + on[q + L - 1] + on[q + L + 1] + 2 * (on[q - L] + on[q + L] + on[q - 1] + on[q + 1]) + 4 * on[q]) / 16;
    const next = new Map(), prev = new Map(), pts = new Map();
    const cut = (a, e) => {               // điểm viền cắt cạnh lưới giữa hai đỉnh a, e
      const lo = Math.min(a, e), hi = Math.max(a, e), id = lo * 2 + (hi - lo === 1 ? 0 : 1);
      if (!pts.has(id)) { const r = (0.5 - c[lo]) / (c[hi] - c[lo]), i = lo % L, j = Math.floor(lo / L); pts.set(id, { x: (x0 - PAD - 1 + i + (hi - lo === 1 ? r : 0)) * CELL, y: (z0 - PAD - 1 + j + (hi - lo === 1 ? 0 : r)) * CELL }); }
      return id;
    };
    for (let j = 1; j < L - 2; j++) for (let i = 1; i < L - 2; i++) {
      const q = j * L + i, in0 = c[q] >= 0.5;
      if (in0 === c[q + 1] >= 0.5 && in0 === c[q + L] >= 0.5 && in0 === c[q + L + 1] >= 0.5) continue;
      const P = [q, q + 1, q + L + 1, q + L], h = P.map((a) => c[a] >= 0.5);
      const out = [], into = [];
      for (let u = 0; u < 4; u++) { const v = (u + 1) % 4; if (h[u] !== h[v]) (h[u] ? out : into).push([u, cut(P[u], P[v])]); }
      // nối mỗi điểm ra với điểm vào kế tiếp theo vòng ô
      for (const [u, id] of out) { let best = null, bd = 9; for (const [v, jd] of into) { const d = (v - u + 4) % 4; if (d < bd) { bd = d; best = jd; } } next.set(id, best); prev.set(best, id); }
    }
    const res = [], seen = new Set(), box = [x0 * CELL, z0 * CELL, (x0 + SPAN) * CELL, (z0 + SPAN) * CELL];
    for (const pass of [0, 1]) for (const s of next.keys()) {      // khúc hở trước, vòng kín sau
      if (seen.has(s) || (!pass && prev.has(s))) continue;
      const r = [];
      for (let p = s; p !== undefined && !seen.has(p); p = next.get(p)) { seen.add(p); r.push(pts.get(p)); }
      if (r.length > 5) res.push(...clip(smooth(r, !!pass), !!pass, box));
    }
    return res;
  }
  /** Viền mọi tầng trong ô: [{k, b, lines}], tính một lần cho tới khi đồi đổi. */
  tiersOf(t) {
    if (t.lines && !t.stale) return t.lines;
    const base = [], near = this.around(t);      // các độ cao gốc và số tầng cao nhất quanh ô
    let was = null;
    for (let j = 1; j < L - 2; j++) for (let q = j * L + 1, e = q + L - 3; q < e; q++) {
      const n = near.n[q], b = near.b[q];
      if (!n || (was && was.b === b && n <= was.n)) continue;
      was = base.find((o) => Math.abs(o.b - b) < 0.3);
      if (!was) base.push(was = { b, n }); else if (n > was.n) was.n = n;
    }
    t.lines = [];
    for (const { b, n } of base) for (let k = 1; k <= n; k++) { const lines = this.outline(t, k, b, near), solid = !lines.length && this.solid(t, k, b); if (lines.length || solid) t.lines.push({ k, b, lines, solid }); }
    t.stale = false; t.worn = true;
    return t.lines;
  }
  /** Chép số tầng, đất gốc của ô t và quãng PAD + 1 quanh nó vào một mảng L x L (dùng chung, chỉ sống tới lần gọi sau). */
  around(t) {
    const W = PAD + 1;
    AROUND.n.fill(0);
    for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) {
      const o = this.tiles.get(tag(t.i + di, t.j + dj));
      if (!o?.count) continue;
      const u0 = Math.max(0, W + di * SPAN), u1 = Math.min(L, W + (di + 1) * SPAN), from = u0 - W - di * SPAN;
      for (let j = Math.max(0, W + dj * SPAN); j < Math.min(L, W + (dj + 1) * SPAN); j++) { const s = (j - W - dj * SPAN) * SPAN + from; AROUND.n.set(o.n.subarray(s, s + u1 - u0), j * L + u0); AROUND.b.set(o.b.subarray(s, s + u1 - u0), j * L + u0); }
    }
    return AROUND;
  }
  /** Không có viền nào chạy qua ô: cả ô nằm trong tầng k, hay nằm ngoài. */
  solid(t, k, b) { return this.cover(t.i * SPAN + SPAN / 2, t.j * SPAN + SPAN / 2, k, b) >= 0.5; }
  /** Điểm trên viền các tầng trong khung (m), để crags.js trồng dây leo. */
  edges(x0, z0, x1, z1) {
    const out = [];
    for (let j = Math.floor(z0 / WIDE); j <= Math.floor(z1 / WIDE); j++) for (let i = Math.floor(x0 / WIDE); i <= Math.floor(x1 / WIDE); i++) {
      const t = this.tiles.get(tag(i, j));
      if (t) for (const { k, b, lines } of this.tiersOf(t)) for (const l of lines) for (const p of (l.fine ??= split(l, FINE)).p) if (p.x >= x0 && p.x < x1 && p.y >= z0 && p.y < z1) out.push({ x: p.x, z: p.y, nx: p.nx, nz: p.ny, y: b + (k - 1) * TIER, first: k === 1 });
    }
    return out;
  }

  mats() {
    if (this.mat) return this.mat;
    const pick = (t) => { const n = this.world.d.nodes.find((q) => q.t === 'mesh' && q.path.includes('RockSpur') && this.texOf(q) === t); return this.world.buildMesh(n).material; };
    return this.mat = { wall: pick('hd2d/octo/cliff_roots.png'), cap: pick('hd2d/octo/grass_top.png'), lip: pick('hd2d/octo/grass_lip.png'), fringe: pick('hd2d/octo/grass_fringe.png') }, rocky(this.mat.cap, this.mat.wall.map), this.mat;
  }
  texOf(n) { const m = this.world.d.meshes[n.mesh].surfs[0].mat; return this.world.d.materials[m >= 0 ? m : n.mo]?.tex; }

  /** Đồi vừa đổi: ô đang hiện giữ hình cũ tới khi stream() dựng xong hình mới, mỗi khung hình vài ô để kéo cọ không khựng. Ô vừa đổi lại thì xuống cuối hàng. */
  flush() {
    if (!this.dirty) return;
    this.dirty = false;
    for (const t of this.marred) if (t.near || t.far || this.all) this.late.add(t);
    this.marred.clear(); this.eye = null;
  }
  /** Đất dưới chân đồi vừa đổi cao độ trong khung (m): mặt đồi gập lại theo đất mới. */
  fold(x0, z0, x1, z1) { for (const t of this.tiles.values()) if ((t.i + 1) * WIDE > x0 && t.i * WIDE < x1 && (t.j + 1) * WIDE > z0 && t.j * WIDE < z1) { t.worn = this.dirty = true; this.marred.add(t); } }
  toss(t) { for (const w of ['near', 'far']) if (t[w]) { this.scrap(t[w]); t[w] = null; } this.late.delete(t); }
  /** Dựng ô t: 'near' đủ chi tiết, 'far' thô (vách phẳng, mặt cỏ, không có mép rủ). */
  build(t, how) {
    const tiers = this.tiersOf(t), old = [t.near, t.far];
    this.late.delete(t); t.worn = false; t.near = t.far = null;
    const g = { wall: buf(), cap: buf(), lip: buf(), fringe: buf() }, mats = this.mats(), out = t[how] = new THREE.Group();
    for (const q of tiers) this.tier(g, t, q, how === 'near');
    for (const [name, d] of Object.entries(g)) {
      if (!d.i.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2));
      geo.setIndex(d.i);
      const m = new THREE.Mesh(geo, mats[name]);
      m.receiveShadow = true;
      m.castShadow = name === 'wall' || name === 'cap';
      out.add(m);
    }
    this.group.add(out);
    for (const o of old) if (o) this.scrap(o);
  }
  scrap(o) { for (const m of o.children) m.geometry.dispose(); this.group.remove(o); }
  gap(t, x, z) { return Math.hypot(Math.max(t.i * WIDE - x, 0, x - (t.i + 1) * WIDE), Math.max(t.j * WIDE - z, 0, z - (t.j + 1) * WIDE)); }
  /** Hiện ô t ở cỡ nào: dựng xong hình mới thì mới bỏ hình cũ. */
  show(t, how) { if (!t[how] || t.worn) this.build(t, how); }
  /** Người xem đang ở p: dựng dần đồi quanh đó, ms: được dùng bao lâu; all: F2 nhìn từ trên cao, dựng thô cả bản đồ. Đồi sát bên thì dựng ngay. */
  stream(p, ms, all = false) {
    if (!this.eye || this.eye.all !== all || Math.hypot(p.x - this.eye.x, p.z - this.eye.z) > 6) {
      this.eye = { x: p.x, z: p.z, all }; this.all = all; this.queue = [];
      for (const t of this.tiles.values()) {
        const d = this.gap(t, p.x, p.z), how = d < CLOSE || (t.near && d < CLOSE + 24) ? 'near' : 'far';
        if (d > DROP && !all && this.wait.size) continue;
        if (d > DROP && !all) { if (t.lines) { this.toss(t); t.lines = null; } continue; }
        if ((d < FAR || all) && !this.late.has(t) && (!t[how] || t.worn)) this.queue.push([d, t, how]);
      }
      this.queue.sort((a, b) => b[0] - a[0]);
    }
    const t0 = performance.now();
    for (const t of this.late) { this.build(t, this.gap(t, p.x, p.z) < CLOSE ? 'near' : 'far'); if (performance.now() - t0 > ms) break; }
    while (this.queue.length) {
      const [d, t, how] = this.queue[this.queue.length - 1];
      if (d > 40 && performance.now() - t0 > ms) return;
      this.queue.pop(); this.show(t, how);
    }
  }
  /** Chụp bản đồ quanh (x, z) bán kính r: dựng thô những ô còn thiếu, trong ms mili giây. true: đủ cả rồi. who: ai đang chờ; còn người chờ thì chưa vứt ô ở xa, kẻo dựng mãi không xong. */
  ready(x, z, r, ms, who) {
    const t0 = performance.now();
    for (const t of this.tiles.values()) if (((!t.near && !t.far) || t.worn) && this.gap(t, x, z) < r) { if (performance.now() - t0 > ms) { this.wait.add(who); return false; } this.build(t, t.near ? 'near' : 'far'); }
    this.wait.delete(who); this.eye = null;
    return true;
  }

  tier(g, t, { k, b, lines, solid }, fine) {
    const up = [0, 1, 0], y0 = b + (k - 1) * TIER, top = y0 + TIER, first = k === 1, box = [t.i * WIDE, t.j * WIDE, (t.i + 1) * WIDE, (t.j + 1) * WIDE], rims = [];
    for (const line of lines) {
      const l = fine ? line.fine ??= split(line, FINE) : split(line, ROUGH), P = l.p, n = P.length, last = l.loop ? n : n - 1, len = [0];
      for (let i = 0; i < last; i++) { const q = P[(i + 1) % n]; len.push(len[i] + Math.hypot(q.x - P[i].x, q.y - P[i].y)); }
      // số múi vân chẵn để mép cỏ khép kín, và để hai ô kề nhau ăn khớp
      const tile = (w) => Math.max(1, Math.round(len[last] / w)) / len[last];
      const ring = (off, y, amp = 0) => P.map((p) => { const j = off + amp * lump(p.x, p.y, y); return [p.x + p.nx * j, y, p.y + p.ny * j]; });
      // dải: nhiều vòng chồng lên nhau, mỗi điểm chỉ ghi một lần
      const band = (d, R, nrm, s = 0, V = null) => {
        const o = d.p.length / 3, w = last + 1;
        R.forEach((r, m) => { for (let i = 0; i < w; i++) { const q = r[i % n]; d.p.push(q[0], q[1], q[2]); d.n.push(...(nrm ? nrm[i % n] : up)); d.u.push(len[i] * s, V ? V[m] : 0); } });
        for (let m = 0; m + 1 < R.length; m++) for (let i = 0; i < last; i++) { const a = o + m * w + i, c = a + w; d.i.push(a, c, c + 1, a, c + 1, a + 1); }
      };
      // vách phình nhẹ ở giữa; pháp tuyến nghiêng lên và về phía người xem cho khỏi tối đen
      const wn = P.map((q) => { const v = [q.nx * 0.62, 0.28, q.ny * 0.62 + 0.5], e = Math.hypot(...v); return v.map((a) => a / e); });
      if (fine) {
        const under = ring(0, top - 0.16);
        band(g.wall, [ring(0, y0 - 0.5), ring(0.02, y0, 0.05), ring(0.06, y0 + TIER * 0.25, 0.08), ring(0.09, y0 + TIER * 0.48, 0.08), ring(0.03, y0 + TIER * 0.72, 0.07), ring(0.04, y0 + TIER * 0.9, 0.05), under], wn);
        band(g.cap, [under, ring(0.13, top - 0.06), ring(0.09, top + 0.01), this.inner(l, box, top)]);
        band(g.lip, [ring(0.17, top - 0.8), ring(0.14, top - 0.01)], null, tile(3.6), [0, 1]);
        if (first) band(g.fringe, [ring(0.07, y0 - 0.03, 0.04), ring(0.14, y0 + 0.46, 0.04)], null, tile(2.6), [0, 1]);
      } else {
        band(g.wall, [ring(0, y0 - 0.5), ring(0.05, top - 0.16)], wn);
        band(g.cap, [ring(0.05, top - 0.16), ring(0.09, top + 0.01), this.inner(l, box, top)]);
      }
      // mẩu đồi bé tí lùi mép vào thì lộn ngược thành lỗ, làm cỏ phủ kín cả ô: bỏ mặt cỏ của mẩu ấy, vòng cỏ của vách đã che đủ
      const edge = this.inner(l, box, top).map((q) => new THREE.Vector2(q[0], q[2]));
      if (l.loop && THREE.ShapeUtils.area(edge) * THREE.ShapeUtils.area(P) <= 0) continue;
      rims.push({ loop: l.loop, p: edge });
    }
    // mặt cỏ: khúc hở nối với cạnh ô thành vòng kín, vòng ngoài và lỗ khác dấu diện tích
    const all = close(rims, box, solid).map((flat) => ({ flat, area: THREE.ShapeUtils.area(flat) })), outer = all.filter((s) => s.area > 0), holes = all.filter((s) => s.area < 0), d = g.cap;
    for (const o of outer) {
      const mine = holes.filter((q) => inside(q.flat[0], o.flat) && !outer.some((e) => e !== o && e.area < o.area && inside(q.flat[0], e.flat))).map((q) => q.flat), tris = THREE.ShapeUtils.triangulateShape(o.flat, mine), pts = [o.flat, ...mine].flat();      // triangulateShape bỏ điểm cuối trùng điểm đầu, nên gom điểm sau nó
      for (const [a, c, e] of tris) {
        const A = pts[a], B = pts[c], C = pts[e], cw = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0;
        drape(cw ? [A, C, B] : [A, B, C], (q) => { d.i.push(d.p.length / 3); d.p.push(q.x, top + 0.04, q.y); d.n.push(0, 1, 0); d.u.push(0, 0); });
      }
    }
  }
  /** Mép trong của mặt cỏ, lùi vào 16 cm; hai đầu khúc hở thì trượt dọc cạnh ô để giáp khít với ô bên. */
  inner(l, [x0, z0, x1, z1], top) {
    const D = 0.16, n = l.p.length;
    return l.p.map((p, i) => {
      if (l.loop || (i && i < n - 1)) return [p.x - p.nx * D, top + 0.04, p.y - p.ny * D];
      const side = Math.min(Math.abs(p.x - x0), Math.abs(p.x - x1)) < Math.min(Math.abs(p.y - z0), Math.abs(p.y - z1));      // nằm trên cạnh dọc
      const go = (v) => -Math.sign(v) * (D / Math.max(0.35, Math.abs(v)));
      return side ? [p.x, top + 0.04, clampTo(p.y + go(p.ny), z0, z1)] : [clampTo(p.x + go(p.nx), x0, x1), top + 0.04, p.y];
    });
  }

  /** Các ô ở hàng j viết thành đoạn như `hills` trong pack.js, để lưu từng hàng (draft.js). */
  rowText(j) {
    const row = [...this.tiles.values()].filter((t) => t.j === j && t.count).sort((a, b) => a.i - b.i), out = [];
    for (let w = 0; w < SPAN; w++) {
      let last = 1e9, n = 0, b = 0, head = 0;
      for (const t of row) for (let u = 0, q = w * SPAN; u < SPAN; u++, q++) {
        if (!t.n[q]) continue;
        const ix = t.i * SPAN + u, y = Math.round(t.b[q] * 100);
        if (ix === last + 1 && t.n[q] === n && y === b) out[head + 2]++; else { head = out.length; out.push(j * SPAN + w, ix, 1, n = t.n[q], b = y); }
        last = ix;
      }
    }
    return out.join();
  }
  toJSON() { const out = []; this.each((ix, iz, n, b) => out.push(ix, iz, n, Math.round(b * 100))); return out; }
  /** a: [ix, iz, số tầng, đất gốc x 100] mỗi đỉnh; runs: [iz, ix, số đỉnh, số tầng, đất gốc x 100] mỗi đoạn. */
  load(a = [], runs = []) {
    for (const t of this.tiles.values()) this.toss(t);
    this.tiles.clear(); this.late.clear(); this.size = 0;
    for (let i = 0; i + 3 < a.length; i += 4) this.put(a[i], a[i + 1], a[i + 2], a[i + 3] / 100);
    for (let i = 0; i + 4 < runs.length; i += 5) for (let n = 0; n < runs[i + 2]; n++) this.put(runs[i + 1] + n, runs[i], runs[i + 3], runs[i + 4] / 100);
    this.marred.clear(); this.eye = null; this.dirty = false;      // vừa nạp: chưa ô nào hiện, stream() dựng dần từ gần ra xa
  }
}

const buf = () => ({ p: [], n: [], u: [], i: [] });
const clampTo = (v, a, b) => Math.min(b, Math.max(a, v));
/** Gồ ghề nhẹ theo vị trí, -1..1. */
const lump = (x, z, y) => 0.6 * Math.sin(x * 2.3 + z * 1.1 + y * 2) + 0.4 * Math.sin(z * 3.7 - x * 1.9 + y);

/** Làm mịn viền và ghi hướng ra ngoài của từng điểm; vòng hở thì hai đầu đứng yên. */
function smooth(r, loop) {
  const n = r.length, a = (i) => r[loop ? (i + n - 1) % n : Math.max(0, i - 1)], c = (i) => r[loop ? (i + 1) % n : Math.min(n - 1, i + 1)];
  for (let q = 0; q < 3; q++) r = r.map((p, i) => ({ x: (a(i).x + 2 * p.x + c(i).x) / 4, y: (a(i).y + 2 * p.y + c(i).y) / 4 }));
  return r.map((p, i) => { const u = a(i), v = c(i), l = Math.hypot(v.x - u.x, v.y - u.y) || 1; return { x: p.x, y: p.y, nx: (v.y - u.y) / l, ny: -(v.x - u.x) / l }; });
}
const mixed = (p, q, t) => { const nx = p.nx + (q.nx - p.nx) * t, ny = p.ny + (q.ny - p.ny) * t, l = Math.hypot(nx, ny) || 1; return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, nx: nx / l, ny: ny / l }; };
/** Cắt viền theo khung ô: trả về các khúc nằm trong khung. */
function clip(r, loop, [x0, z0, x1, z1]) {
  const within = (p) => p.x >= x0 && p.x < x1 && p.y >= z0 && p.y < z1;
  if (loop && r.every(within)) return [{ p: r, loop: true }];
  const out = [], n = r.length;
  let cur = null, s0 = 0;
  if (loop) { s0 = r.findIndex((p) => !within(p)); if (s0 < 0) s0 = 0; }
  for (let i = 0; i < (loop ? n : n - 1); i++) {
    const p = r[(s0 + i) % n], q = r[(s0 + i + 1) % n], T = [0, 1];
    // các chỗ đoạn thẳng cắt bốn cạnh khung; luôn tính từ đầu có toạ độ nhỏ hơn để hai ô ra cùng một số
    for (const [a, b, v] of [[p.x, q.x, x0], [p.x, q.x, x1], [p.y, q.y, z0], [p.y, q.y, z1]]) if ((a < v) !== (b < v)) T.push((v - a) / (b - a));
    T.sort((a, b) => a - b);
    for (let m = 0; m + 1 < T.length; m++) {
      if (T[m + 1] - T[m] < 1e-9) continue;
      const mid = mixed(p, q, (T[m] + T[m + 1]) / 2);
      if (!within(mid)) { cur = null; continue; }
      const snap = (t) => { if (t === 0) return p; if (t === 1) return q; const e = mixed(p, q, t); for (const v of [x0, x1]) if (Math.abs(e.x - v) < 1e-6) e.x = v; for (const v of [z0, z1]) if (Math.abs(e.y - v) < 1e-6) e.y = v; return e; };
      if (!cur) out.push(cur = { p: [snap(T[m])], loop: false });
      cur.p.push(snap(T[m + 1]));
    }
  }
  return out.filter((l) => l.p.length > 1);
}
/** Chia đều viền thành các đoạn chừng step mét, giữ nguyên hai đầu. */
function split({ p: r, loop }, step) {
  const n = r.length, m = loop ? n : n - 1, len = [0];
  for (let i = 0; i < m; i++) { const q = r[(i + 1) % n]; len.push(len[i] + Math.hypot(q.x - r[i].x, q.y - r[i].y)); }
  const N = Math.max(loop ? 6 : 1, Math.round(len[m] / step)), out = [];
  for (let k = 0, i = 0; k < (loop ? N : N + 1); k++) {
    if (!loop && k === N) { out.push(r[n - 1]); break; }
    const v = (len[m] * k) / N;
    while (i < m - 1 && len[i + 1] < v) i++;
    out.push(mixed(r[i], r[(i + 1) % n], (v - len[i]) / (len[i + 1] - len[i] || 1)));
  }
  return { p: out, loop };
}
/** Ghép các khúc viền hở với cạnh ô thành vòng kín quanh phần đất nằm bên trái viền. solid: không có viền nào, cả ô là đất. */
function close(rims, [x0, z0, x1, z1], solid) {
  const W = x1 - x0, H = z1 - z0, out = rims.filter((r) => r.loop).map((r) => r.p), open = rims.filter((r) => !r.loop), corner = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, y]) => new THREE.Vector2(x, y));
  // chỗ đứng trên chu vi ô, đi theo chiều có đất bên trái: (x0, z0) sang x1, xuống z1, về x0
  const at = (p) => (Math.abs(p.y - z0) < 1e-4 ? p.x - x0 : Math.abs(p.x - x1) < 1e-4 ? W + p.y - z0 : Math.abs(p.y - z1) < 1e-4 ? W + H + x1 - p.x : 2 * W + H + z1 - p.y), all = 2 * (W + H), turn = [0, W, W + H, 2 * W + H];
  if (solid) out.push(corner);
  // chỉ có vòng kín mà vòng to nhất lại là lỗ: đất ở ngoài phủ hết ô
  else if (!open.length && out.length) { const big = out.reduce((a, p) => { const s = THREE.ShapeUtils.area(p); return Math.abs(s) > Math.abs(a) ? s : a; }, 0); if (big < 0) out.push(corner); }
  const left = new Set(open);
  for (const s of open) {
    if (!left.has(s)) continue;
    const ring = [];
    for (let r = s; r && left.has(r);) {
      left.delete(r); ring.push(...r.p);
      const e = at(r.p[r.p.length - 1]);
      let best = null, gap = 1e9;
      for (const q of open) { let v = (at(q.p[0]) - e + all) % all; if (v > all - 1) v -= all;      // dải đất hẹp: hai mép lùi vào nên vượt qua nhau một chút
        if (v < gap && (left.has(q) || q === s)) { gap = v; best = q; } }
      for (const [c] of turn.map((v, i) => [i, (v - e + all) % all]).filter((v) => v[1] > 1e-6 && v[1] < gap - 1e-6).sort((a, b) => a[1] - b[1])) ring.push(corner[c]);
      r = best;
    }
    out.push(ring);
  }
  return out.filter((p) => p.length > 2);
}
function inside(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c; }
  return c;
}
