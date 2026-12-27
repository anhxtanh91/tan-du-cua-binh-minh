// Nặn cao thấp cho cả lục địa một lần (khoá JSON `relief`), dựa trên những gì bản đồ đang có: thấp ở ven biển, lên dần theo từng bậc cao nguyên về phía núi.
// Mỗi vùng cốt truyện (zones.js) có độ cao riêng nên ranh giới giữa hai vùng thành vách đá; sông chảy trong thung lũng; đường đi được xẻ dốc thoải qua vách.
// Thành phố, xóm nhà, ruộng, trường đua nằm trọn trên một mặt bằng. Đất đã nặn xong thì sửa bằng cọ "Cao độ" của F2.
// Độ cao tính theo bậc (relief.js, TALL mét một bậc): số lẻ .5 là chỗ có vách.
import { TRACKS, STABLES } from '../horse/data.js';
import { BLUFFS, dressing } from './bluffs.js';
import { COAST } from './frontier.js';
import { span } from './climb.js';
import { GRID, H, STEP, W, X0, Z0, relief } from './relief.js';
import { key } from './gridkey.js';
import { unpack } from './pack.js';
import { inlet, seaside } from './south.js';
import { BARE, CELL, coat, cover } from './terrain.js';
import { PLANS } from './towns.js';
import { curve, reach } from './turn.js';
import { ROADS } from './roads.js';
import { BORDERS, zoneAt } from './zones.js';

const N = W * H, INF = 1e9;
/** Độ cao mốc của từng vùng: [x, z, bậc, bán kính phẳng (đồng bằng)]. */
const LEVELS = {
  1: [[0, 0, 0]],
  2: [[-20, -170, 1], [40, -300, 1], [-150, -360, 1], [90, -220, 1]],
  3: [[362, -26, 1, 130], [520, 60, 1], [160, 20, 0], [308, -379, 2, 120], [312, -612, 3, 80], [480, -520, 3], [560, -330, 2, 90], [560, -760, 4], [820, -950, 5], [440, -900, 4], [520, -1200, 5]],
  4: [[-15, -783, 3, 150], [-60, -520, 2], [120, -560, 3], [80, -1028, 4, 80], [150, -900, 4], [250, -1200, 5], [0, -1300, 4], [150, -1550, 6], [-150, -1500, 4]],
  5: [[1012, -599, 3, 260], [1130, -290, 3, 150], [775, -290, 2, 110], [800, -700, 3, 80], [700, -100, 2], [650, 90, 1], [1000, 60, 1], [1250, 60, 1], [1320, -300, 3], [1180, -900, 4], [1260, -1130, 5]],
  6: [[1330, -1400, 6], [1500, -1500, 6], [1700, -1450, 6], [1800, -1200, 5], [1920, -980, 4, 130], [2100, -1450, 5], [2400, -1500, 6], [2020, -640, 3], [2350, -1000, 4, 110], [2450, -780, 3], [2244, -568, 2, 90], [2200, -300, 1, 110], [2050, -100, 2], [2150, -20, 1], [2586, -184, 0]],
  7: [[2850, -960, 4], [3000, -1150, 5], [2850, -1400, 6], [3200, -1300, 6, 120], [3450, -1200, 5], [3100, -1650, 7], [3500, -1650, 6]],
};

const at = (i, j) => j * W + i;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, z, s, k) => { x /= s; z /= s; const i = Math.floor(x), j = Math.floor(z), u = x - i, w = z - j, a = u * u * (3 - 2 * u), b = w * w * (3 - 2 * w), l = (p, q, t) => p + (q - p) * t; return l(l(hash(i, j, k), hash(i + 1, j, k), a), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b); };

/** Khoảng cách (m) từ mỗi ô tới ô gần nhất có on, và ô ấy là ô nào. */
function nearest(on) {
  const d = new Float32Array(N).fill(INF), src = new Int32Array(N).fill(-1), up = new Int32Array(N).fill(-1);
  // dọc theo cột: ô có on gần nhất trong cùng cột
  for (let i = 0; i < W; i++) {
    let last = -1;
    for (let j = 0, k = i; j < H; j++, k += W) { if (on(k)) last = j; up[k] = last; }
    last = -1;
    for (let j = H - 1, k = (H - 1) * W + i; j >= 0; j--, k -= W) { if (up[k] === j) last = j; if (last >= 0 && (up[k] < 0 || last - j < j - up[k])) up[k] = last; }
  }
  // ngang theo hàng: đường bao dưới của các parabol
  const v = new Int32Array(W), z = new Float64Array(W + 1), g = new Float64Array(W);
  for (let j = 0; j < H; j++) {
    const o = j * W;
    let n = -1;
    for (let i = 0; i < W; i++) {
      const q = up[o + i];
      if (q < 0) continue;
      g[i] = (q - j) * (q - j);
      let s = -INF;
      while (n >= 0 && (s = (g[i] + i * i - g[v[n]] - v[n] * v[n]) / (2 * (i - v[n]))) <= z[n]) n--;
      if (n < 0) s = -INF;
      v[++n] = i; z[n] = s;
    }
    if (n < 0) continue;
    for (let i = 0, q = 0; i < W; i++) { while (q < n && z[q + 1] < i) q++; const c = v[q]; d[o + i] = Math.sqrt((c - i) * (c - i) + g[c]) * STEP; src[o + i] = up[o + c] * W + c; }
  }
  return { d, src };
}
/** Làm mềm n lượt; fix(k): ô giữ nguyên. */
function blur(f, n, fix = null) {
  const hold = fix && Uint8Array.from({ length: N }, (_, k) => (fix(k) ? 1 : 0)), g = new Float32Array(N);
  for (let q = 0; q < n; q++) for (const step of [1, W]) {
    g.set(f);
    for (let k = 0, j = 0; j < H; j++) for (let i = 0; i < W; i++, k++) { if (hold?.[k]) continue; const lo = step === 1 ? i > 0 : j > 0, hi = step === 1 ? i < W - 1 : j < H - 1; f[k] = ((lo ? g[k - step] : g[k]) + 2 * g[k] + (hi ? g[k + step] : g[k])) / 4; }
  }
  return f;
}
/** Hàng đợi ưu tiên nhỏ nhất ra trước. */
class Heap {
  constructor() { this.a = []; }
  push(v, k) { const a = this.a; let i = a.push([v, k]) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], end = a.pop(); if (a.length) { a[0] = end; for (let i = 0; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c][0] < a[m][0]) m = c; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; }
  get size() { return this.a.length; }
}
const AROUND = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.415], [1, -1, 1.415], [-1, 1, 1.415], [-1, -1, 1.415]];
const each8 = (k, f) => { const i = k % W, j = (k - i) / W; for (const [a, b, c] of AROUND) { const x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < W && z < H) f(at(x, z), c * STEP); } };
/** Các cụm ô liền nhau. */
function clumps(on) {
  const id = new Int32Array(N).fill(-1), out = [];
  for (let k = 0; k < N; k++) {
    if (!on[k] || id[k] >= 0) continue;
    const l = [k]; id[k] = out.length;
    for (let q = 0; q < l.length; q++) each8(l[q], (n) => { if (on[n] && id[n] < 0) { id[n] = out.length; l.push(n); } });
    out.push(l);
  }
  return out;
}

const PLANTS = /^spr:|^người:|^đảo:|^rào:|biển gỗ|cây đổ|đá tảng$|\/(pine|tree)|^Frontier|^PeacehavenWoods/;
/** d: bản đồ JSON (đã hay chưa mở gói). Trả về dữ liệu cho Relief.load. */
export function raise(d) {
  const X = (k) => X0 + (k % W) * STEP, Z = (k) => Z0 + Math.floor(k / W) * STEP, cell = (x, z) => { const i = Math.round((x - X0) / STEP), j = Math.round((z - Z0) / STEP); return i < 0 || j < 0 || i >= W || j >= H ? -1 : at(i, j); };
  const brine = new Uint8Array(N), sea = new Uint8Array(N), wet = new Uint8Array(N), road = new Uint8Array(N), land = new Uint8Array(N), hill = new Uint8Array(N), pad = new Uint8Array(N);
  // ------------------------------------------------ đọc bản đồ
  const vert = (ix, iz, w, p) => {
    const k = cell(ix * 0.5, iz * 0.5);
    if (k < 0) return;
    if (w >= 999) { sea[k] = 1; if ((w + 1) % 1000) brine[k] = 1; } else if (w >= 0) wet[k] = 1; else land[k] = 1;
    if (w < 0 && (Math.floor(p / 32) % 32 > 11 || Math.floor(p / 1024) % 32 > 11)) road[k] = 1;
  };
  const T = d.terrain ?? {}, r = T.run ?? [], a = T.a ?? [];
  for (let i = 0; i + 6 < r.length; i += 7) for (let n = 0; n < r[i + 2]; n++) vert(r[i + 1] + n, r[i], r[i + 5], r[i + 6]);
  for (let i = 0; i + 5 < a.length; i += 6) vert(a[i], a[i + 1], a[i + 4], a[i + 5]);
  for (let k = 0; k < N; k++) { const x = X(k), z = Z(k); if (!land[k] && !wet[k] && (x < COAST + inlet(z) || seaside(x, z) > 0)) sea[k] = 1; if (sea[k]) { wet[k] = 0; road[k] = 0; } }
  const M = d.mesa ?? [];
  for (let i = 0; i + 3 < M.length; i += 4) { const k = cell(M[i] * 0.5, M[i + 1] * 0.5); if (k >= 0) hill[k] = 1; }
  // núi đá: chỉ cần biết chỗ nào có núi để vách khỏi cắt ngang
  const rock = new Uint8Array(N), P = d.peaks ?? [];
  for (let i = 0; i + 4 < P.length; i += 5) { const [x, z, R, h] = [P[i], P[i + 1], P[i + 2] * 0.8, P[i + 3]]; for (let j = Math.ceil((z - R - Z0) / STEP); j <= (z + R - Z0) / STEP; j++) for (let n = Math.ceil((x - R - X0) / STEP); n <= (x + R - X0) / STEP; n++) if (n >= 0 && j >= 0 && n < W && j < H && Math.hypot(X0 + n * STEP - x, Z0 + j * STEP - z) < R) rock[at(n, j)] = h > 0 ? 1 : 0; }

  // ------------------------------------------------ mặt bằng của nhà cửa
  const F = new Float32Array(N), home = (x, z) => x > -200 && x < 146 && z > -88;      // làng và rừng Chương 1 giữ nguyên cao độ của bản nướng
  const disc = (x, z, R) => { for (let j = Math.ceil((z - R - Z0) / STEP); j <= (z + R - Z0) / STEP; j++) for (let i = Math.ceil((x - R - X0) / STEP); i <= (x + R - X0) / STEP; i++) if (i >= 0 && j >= 0 && i < W && j < H && Math.hypot(X0 + i * STEP - x, Z0 + j * STEP - z) <= R) pad[at(i, j)] = 1; };
  for (const o of d.objects ?? []) if (!PLANTS.test(o.p) && !home(o.x, o.z)) disc(o.x, o.z, (/ruộng/.test(o.p) ? 13 : 9) * Math.max(1, o.s ?? 1));
  for (const t of TRACKS) for (const [x, z] of t.l) disc(x, z, 15);
  const turf = Uint8Array.from({ length: N }, (_, k) => (pad[k] && TRACKS.some((t) => t.l.some(([x, z]) => Math.hypot(X(k) - x, Z(k) - z) <= 15)) ? 1 : 0));
  for (const { yard: y } of TRACKS) if (y) for (let x = y.x - y.a; x <= y.x + y.a; x += 8) for (let z = y.z - y.b; z <= y.z + y.b; z += 8) disc(x, z, 10);
  for (const s of STABLES) disc(s.x, s.z, 18);
  for (let k = 0; k < N; k++) if (hill[k] && !home(X(k), Z(k))) disc(X(k), Z(k), 7);
  // rìa bãi bằng quanh thành phố lượn ra lượn vào, không thành đường thẳng
  for (const t of d.towns ?? []) { const { A, B, edge, clear } = PLANS[t.id], g = Math.max(clear, 8) + 30; for (let z = t.z - B - g; z <= t.z + B + g; z += STEP) for (let x = t.x - A - g; x <= t.x + A + g; x += STEP) if (edge(t.x - x, z - t.z) < g - 27 * noise(x, z, 34, 37)) { const k = cell(x, z); if (k >= 0) pad[k] = 1; } }

  const bridges = (d.objects ?? []).filter((o) => /cầu (đá|gỗ|gãy)/.test(o.p));

  // ------------------------------------------------ hình thế chung
  const far = nearest((k) => sea[k]).d, zone = new Uint8Array(N), G = new Float32Array(N), calm = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    const x = X(k), z = Z(k), q = zone[k] = zoneAt(x, z);
    let s = 0, w = 0, flat = 0;
    for (const [u, v, h, R] of LEVELS[q]) { const m = (u - x) * (u - x) + (v - z) * (v - z), e = R ? Math.sqrt(m) : 0, y = Math.sqrt(m + 900), g = 1 / ((m + 900) * y * Math.sqrt(y)); s += h * g; w += g; if (R) flat = Math.max(flat, 1 - soft(R * 0.75, R * 1.25, e)); }
    calm[k] = flat;
    let h = s / w;
    if (q !== 1) h += (1 - flat) * (1.15 * (noise(x, z, 170, 31) - 0.5) + 0.5 * (noise(x, z, 64, 32) - 0.5));
    G[k] = clamp(h, 0, 8);
  }
  blur(G, 5);
  const cap = (k) => Math.max(0, (far[k] - 22) / 42);
  for (let k = 0; k < N; k++) G[k] = home(X(k), Z(k)) ? 0 : Math.min(G[k], cap(k));

  // ------------------------------------------------ mỏm cao (bluffs.js): bãi trống gần chỗ muốn đặt nhất, có đường cái đi ngang gần đó
  const mounds = [], trails = [];
  {
    const busy = nearest((k) => pad[k] || wet[k] || sea[k] || hill[k] || rock[k] || home(X(k), Z(k))).d, lane = nearest((k) => road[k]);
    for (const q of BLUFFS) {
      let best = q.fix && { x: q.fix[0], z: q.fix[1], k: cell(...q.fix) }, m = 1e9;
      if (!best) for (let k = 0; k < N; k++) {
        const x = X(k), z = Z(k), away = Math.hypot(x - q.near[0], z - q.near[1]);
        if (away > 260 || busy[k] < q.r + 15 || lane.d[k] < q.r + 20 || lane.d[k] > q.r + 60 || mounds.some((b) => Math.hypot(b.x - x, b.z - z) < 200)) continue;
        // thích chỗ mà phía bắc thấp hơn hoặc bằng: đứng trên nhìn xuống được
        const n = Math.max(0, k - 14 * W), v = away + 40 * Math.max(0, G[n] - G[k]) + lane.d[k] * 0.6;
        if (v < m) { m = v; best = { x, z, k }; }
      }
      if (!best) continue;
      const { x, z, k } = best, to = lane.src[k], lx = X(to), lz = Z(to), top = Math.round(G[k]) + q.up;
      if (q.fix) for (let c = 0; c < N; c++) if (pad[c] && Math.hypot(X(c) - x, Z(c) - z) < q.r + 12) pad[c] = 0;
      // lối lên quay về phía đường cái, nhưng không nằm khuất sau lưng mỏm; w: góc từ bắc theo chiều x tăng
      let w = Math.atan2(lx - x, -(lz - z)); const s = Math.atan2(Math.sin(w - Math.PI), Math.cos(w - Math.PI)); w = Math.PI + clamp(s, -1.75, 1.75);
      const u = Math.sin(w), v = -Math.cos(w), long = ((top - G[k]) * 4.2) / (q.climb === 'bậc đá' ? 0.5 : 0.32), rim = q.r - 1.5;
      // bậc đá đi thẳng vào vách; đường dốc chạy chéo theo vách, ngả về phía gần đường cái hơn. (ux, uz): hướng xuống dốc
      const down = [0, 1.05, -1.05].slice(...(q.climb === 'bậc đá' ? [0, 1] : [1])).map((t) => { const ux = Math.sin(w + t), uz = -Math.cos(w + t); return { ux, uz, t, e: Math.hypot(x + u * rim + ux * long - lx, z + v * rim + uz * long - lz) }; }).sort((a, b) => a.e - b.e)[0];
      const cx = x + u * rim + (down.ux * long) / 2, cz = z + v * rim + (down.uz * long) / 2, fx = cx + down.ux * (long / 2 + 3), fz = cz + down.uz * (long / 2 + 3);
      mounds.push({ q, x, z, top, w, long, cx, cz, turn: w + down.t });
      // đường mòn: từ chân lối leo ra đường cái, không cắt ngang chân mỏm
      const l = [[x + u * (q.r - 6), z + v * (q.r - 6)], ...[-1, -0.6, 0, 0.6].map((t) => [cx + (down.ux * long * t) / 2, cz + (down.uz * long * t) / 2]), [fx, fz]], at = l.length, ex = lx - fx, ez = lz - fz, t = clamp(((x - fx) * ex + (z - fz) * ez) / (ex * ex + ez * ez || 1), 0, 1), px = fx + ex * t - x, pz = fz + ez * t - z, d0 = Math.hypot(px, pz) || 1;
      if (d0 < q.r + 9) l.push([x + (px / d0) * (q.r + 12), z + (pz / d0) * (q.r + 12)]);
      l.push([(l[l.length - 1][0] + lx) / 2 - ez * 0.1, (l[l.length - 1][1] + lz) / 2 + ex * 0.1], [lx, lz]);
      trails.push(l);
      for (let i = at; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let c = 0; c <= n; c++) { const g = cell(a[0] + ((b[0] - a[0]) * c) / n, a[1] + ((b[1] - a[1]) * c) / n); if (g >= 0 && !wet[g] && !sea[g]) road[g] = 1; } }
    }
  }

  // ------------------------------------------------ những ô đã định độ cao: biển, làng cũ, mặt bằng, nước
  const fixed = new Uint8Array(N);      // 1: biển, làng; 2: mặt bằng; 3: nước
  for (let k = 0; k < N; k++) if (sea[k] || home(X(k), Z(k))) fixed[k] = 1;
  // sông: từ cửa biển ngược lên nguồn, chỉ lên chứ không xuống; hồ nằm phẳng
  const low = blur(G.slice(), 24), shore = nearest((k) => !wet[k]).d, seen = new Uint8Array(N);
  for (const l of clumps(wet)) {
    const heap = new Heap(), aim = (k) => Math.max(0, Math.min(low[k] - 1.15, G[k]));
    for (const k of l) { if (fixed[k] === 1) { F[k] = 0; heap.push(0, k); seen[k] = 1; } else { let by = false; each8(k, (n) => { if (sea[n] || fixed[n] === 1) by = true; }); if (by) { F[k] = 0; heap.push(0, k); seen[k] = 1; } } }
    if (!heap.size) { const m = Math.min(...l.map((k) => Math.min(low[k], G[k]))), h = Math.max(0, Math.round(m)); for (const k of l) { F[k] = h; fixed[k] = 3; } continue; }
    while (heap.size) {
      const [v, k] = heap.pop();
      if (v > F[k]) continue;
      each8(k, (n, e) => { if (!wet[n] || seen[n] || fixed[n] === 1) return; seen[n] = 1; const lake = Math.min(shore[k], shore[n]) > 13 ? 0 : 1; F[n] = Math.max(F[k], Math.min(aim(n), F[k] + e * 0.021 * lake)); fixed[n] = 3; heap.push(F[n], n); });
    }
    for (const k of l) if (!fixed[k]) fixed[k] = 3;
  }
  // cầu: đường hạ xuống sát sông rồi mới qua, hai đầu cầu và mặt nước ngang nhau
  const cross = new Uint8Array(N), spans = clumps(Uint8Array.from({ length: N }, (_, k) => (bridges.some((o) => Math.hypot(o.x - X(k), o.z - Z(k)) < 14 * Math.max(1, o.s ?? 1)) || (wet[k] && turf[k]) ? 1 : 0)));
  for (const l of spans) {
    if (l.some((k) => fixed[k] === 1)) continue;
    const w = l.filter((k) => fixed[k] === 3), m = w.length ? w.reduce((s, k) => s + F[k], 0) / w.length : G[l[0]], h = Math.floor(m) + [0, 0.387, 0.613, 1].reduce((a, b) => (Math.abs(b - (m % 1)) < Math.abs(a - (m % 1)) ? b : a));      // đúng một số chẵn tầng đồi
    for (const k of l) { cross[k] = 1; F[k] = h; if (!wet[k]) fixed[k] = 2; }
  }
  // mặt nước ngang bằng từ bờ này sang bờ kia
  for (let q = 0; q < 14; q++) { const g = F.slice(); for (let k = 0; k < N; k++) if (fixed[k] === 3 && !cross[k]) { let s = g[k], n = 1; each8(k, (m) => { if (fixed[m] === 3) { s += g[m]; n++; } }); F[k] = s / n; } }
  // mặt bằng của nhà cửa: cụm nhỏ cạnh cầu thì ngang với cầu, đường đua ven sông thì ngang với mặt nước, cụm lớn khác thì lùi ra cho có chỗ thoải xuống
  { const { d } = nearest((k) => cross[k]); for (const l of clumps(Uint8Array.from(pad, (v, k) => v && !cross[k] ? 1 : 0))) if (l.length > 160 && !l.some((k) => turf[k])) { for (const k of l) if (d[k] < 22) pad[k] = 0; } else { const c = l.find((k) => d[k] <= STEP * 1.5); if (c !== undefined) for (const k of l) if (!fixed[k] && !wet[k]) { let h = 0; each8(c, (n) => { if (cross[n]) h = F[n]; }); fixed[k] = 2; F[k] = h; } } }
  for (const l of clumps(Uint8Array.from(pad, (v, k) => (v && fixed[k] !== 2 ? 1 : 0)))) {
    let s = 0, n = 0, low = false;
    for (const k of l) if (fixed[k]) low = true; else { s += G[k]; n++; }
    let h = low && n < l.length * 0.7 ? 0 : Math.round(s / Math.max(1, n));
    for (const k of l) if (turf[k]) h = Math.min(h, Math.ceil(cap(k) + 0.4));      // cả đường đua nằm trên một cốt đất
    for (const k of l) if (!fixed[k] && !wet[k]) { fixed[k] = 2; F[k] = Math.min(h, Math.ceil(cap(k) + 0.4)); }
  }

  // đường đua lên dốc xuống dốc: sân có khán đài (phía bắc) thì nửa phía nam vắt qua một quả đồi ba tầng, vòng rừng thì ba con dốc, chỗ ven sông nằm thấp
  const race = new Uint8Array(N);
  for (const { l, yard: y } of TRACKS) {
    const cx = (Math.min(...l.map((q) => q[0])) + Math.max(...l.map((q) => q[0]))) / 2, base = y && fixed[cell(y.x, y.z)] === 2 ? F[cell(y.x, y.z)] : -1, cz = (Math.min(...l.map((q) => q[1])) + Math.max(...l.map((q) => q[1]))) / 2;
    for (let k = 0; k < N; k++) {
      const x = X(k), z = Z(k);
      if (y && !fixed[k] && !wet[k] && base >= 0 && Math.abs(x - y.x) < y.a + 11 && Math.abs(z - y.z) < y.b + 11) { fixed[k] = 2; F[k] = base; }      // khán đài, rào ngoài cũng nằm trọn trên nền sân
      if (fixed[k] !== 2 || race[k] || !(turf[k] && l.some((q) => Math.hypot(q[0] - x, q[1] - z) <= 15)) && !(y && Math.abs(x - y.x) < y.a + 11 && Math.abs(z - y.z) < y.b + 11)) continue;
      race[k] = 1; F[k] += y ? clamp((z - y.z + 2) / (y.b - 4), 0, 1) : clamp(0.5 + 0.9 * Math.sin(3 * Math.atan2(z - cz, (x - cx) / 1.2) + 5.15), 0, 1);
    }
  }

  // ------------------------------------------------ đường: dốc không quá SLOPE bậc một mét
  const SLOPE = 0.05, way = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (road[k] && !fixed[k]) way[k] = 1;
  const on = (k) => way[k] || fixed[k], spread = (from, sign) => {      // bao trên / bao dưới của các mốc, đi dọc theo đường
    const v = new Float32Array(N).fill(INF), heap = new Heap();
    for (let k = 0; k < N; k++) if (from(k) !== null) { let edge = way[k]; if (!edge) each8(k, (n) => { if (way[n]) edge = 1; }); if (edge) { v[k] = sign * from(k); heap.push(v[k], k); } }
    while (heap.size) { const [w, k] = heap.pop(); if (w > v[k]) continue; each8(k, (n, e) => { if (way[n] && w + e * SLOPE < v[n]) { v[n] = w + e * SLOPE; heap.push(v[n], n); } }); }
    return v;
  };
  const pin = (k) => (fixed[k] ? F[k] : null), top = spread(pin, 1), bot = spread(pin, -1), want = new Float32Array(N);
  let clash = 0;
  const pinch = [];
  for (let k = 0; k < N; k++) if (way[k]) { const lo = -bot[k], hi = top[k]; if (lo > hi + 0.02) { clash++; if (clash % 25 === 1) pinch.push([X(k), Z(k), +(lo - hi).toFixed(2)]); want[k] = (lo + hi) / 2; } else want[k] = clamp(G[k], lo, hi); }
  const up = spread((k) => (way[k] ? want[k] : null), 1), dn = spread((k) => (way[k] ? want[k] : null), -1);
  for (let k = 0; k < N; k++) if (way[k]) F[k] = (up[k] - dn[k]) / 2;
  for (let q = 0; q < 8; q++) { const g = F.slice(); for (let k = 0; k < N; k++) if (way[k]) { let s = g[k], n = 1; each8(k, (m) => { if (on(m)) { s += g[m]; n++; } }); F[k] = s / n; } }

  // ------------------------------------------------ đất còn lại: nối từ những chỗ trên ra hình thế chung
  const A = nearest((k) => fixed[k] === 1 || fixed[k] === 2), B = nearest((k) => fixed[k] === 3 || (wet[k] && fixed[k])), C = nearest((k) => way[k]), out = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    if (on(k)) { out[k] = F[k]; continue; }
    let h = G[k];
    const mix = ({ d, src }, a, b) => { if (d[k] < b) h += (F[src[k]] - h) * (1 - soft(a, b, d[k])); };
    mix(B, 9, 34); mix(A, 4, 20); mix(C, 5, 19);
    out[k] = h;
  }
  blur(out, 3, on); blur(out, 1);
  for (let k = 0; k < N; k++) if (fixed[k] === 1) out[k] = 0;

  // mỏm cao: đỉnh phẳng, vách dựng quanh; chân vách lượn nhẹ cho tự nhiên
  const crag = new Uint8Array(N), surf = nearest((k) => brine[k]).d;      // crag 3: mép sát biển, vách đổ một mạch xuống nước chứ không chừa thềm giữa chừng
  for (const { q, x, z, top } of mounds) for (let k = 0; k < N; k++) {
    const e = Math.hypot(X(k) - x, Z(k) - z);
    if (e > q.r + 16 || (brine[k] && e > q.r + 1)) continue;
    const a = Math.atan2(Z(k) - z, X(k) - x), R = q.r + 1.1 * Math.sin(3 * a + x) + 0.8 * Math.sin(5 * a + z);
    const sheer = surf[k] < 14; if (e <= R + 8) { crag[k] = e <= R ? 2 : sheer ? 3 : 1; out[k] = top + (out[k] - top) * clamp((e - R) / (sheer ? 2.5 : 7), 0, 1); }
  }

  // ------------------------------------------------ vách hay sườn thoải
  const lines = Object.values(BORDERS).map((b) => b.line), nearLine = new Uint8Array(N);
  for (const l of lines) for (let i = 1; i < l.length; i++) { const [p, q] = [l[i - 1], l[i]], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / STEP); for (let s = 0; s <= n; s++) { const k = cell(p[0] + ((q[0] - p[0]) * s) / n, p[1] + ((q[1] - p[1]) * s) / n); if (k >= 0) nearLine[k] = 1; } }
  const gate = nearest((k) => nearLine[k]).d, E = new Float32Array(N), U = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    const i = k % W, j = (k - i) / W, x = X(k), z = Z(k), gx = (out[at(Math.min(W - 1, i + 1), j)] - out[at(Math.max(0, i - 1), j)]) / (2 * STEP), gz = (out[at(i, Math.min(H - 1, j + 1))] - out[at(i, Math.max(0, j - 1))]) / (2 * STEP), g = Math.hypot(gx, gz);
    const wall = clamp(g * 1.0, 0.03, 0.5), walk = Math.max(1 - soft(4, 10, C.d[k]), 1 - soft(3, 8, B.d[k]), rock[k]);
    // xa ranh giới: xen kẽ từng quãng sườn cỏ thoải, chỗ ấy đi tắt lên được. Sườn quay về bắc (khuất máy quay) thì thoải nhiều hơn
    const open = soft(50, 90, gate[k]) * soft(0.52 - 0.12 * clamp(gz * 60, 0, 1), 0.62, noise(x, z, 95, 33));
    E[k] = crag[k] ? 0.07 : race[k] ? 0.5 : wall + (0.5 - wall) * Math.max(walk, open);
    const still = Math.max(calm[k] * 0.85, 1 - soft(6, 26, A.d[k]), 1 - soft(8, 24, B.d[k]), 1 - soft(30, 70, far[k]));
    U[k] = crag[k] === 2 ? 0 : (1 - still) * (1.5 * (noise(x, z, 46, 34) - 0.35) + 0.5 * (noise(x, z, 19, 35) - 0.5)) * (1 - 0.6 * (1 - soft(3, 9, C.d[k])));
  }
  // người, quái, đồ nhiệm vụ đứng đâu thì quanh đó không có vách
  const stand = [...(d.objects ?? []).filter((o) => /^người:|biển gỗ/.test(o.p)), ...(d.spawns ?? []), ...ROADS.flatMap((q) => JSON.stringify(q.steps ?? q).match(/"x":-?[\d.]+,"z":-?[\d.]+/g) ?? []).map((t) => JSON.parse(`{${t}}`))];
  for (const { x, z } of stand) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const k = cell(x + i * STEP, z + j * STEP); if (k >= 0 && !crag[k]) E[k] = Math.max(E[k], 0.5 - 0.45 * soft(1.6, 3.2, Math.hypot(i, j))); }
  blur(E, 1); blur(U, 2);
  for (const { q, x, z } of mounds) for (let k = 0; k < N; k++) if (surf[k] < 14 && Math.hypot(X(k) - x, Z(k) - z) < q.r + 16) { E[k] = 0.5; U[k] = 0; }
  const g = [];
  for (let k = 0; k < N; k++) g.push(Math.round(out[k] * 256));
  for (let k = 0; k < N; k++) g.push(Math.round(clamp(E[k], 0.03, 0.5) * 100));
  for (let k = 0; k < N; k++) g.push(Math.round(U[k] * 20));
  return Object.defineProperty({ v: 1, grid: GRID, views: mounds.map(({ q, x, z }) => ({ id: q.id, x, z, r: q.r })), relief: g }, 'log', { value: { clash, pinch, mounds, trails } });
}

/** Phần thêm vào bản đồ: cao thấp, lối leo, đồ trên các mỏm và đường mòn dẫn tới. */
export function plan(d) {
  const data = raise(d), { mounds, trails } = data.log, objects = [];
  relief.load(data);
  for (const { q, x, z, w, cx, cz, turn } of mounds) {
    objects.push({ p: `xây:${q.climb}`, x: cx, z: cz, g: 0, dy: 0, r: Math.round(180 - (turn * 180) / Math.PI), s: 1 }, ...dressing(q, x, z, w));
    // lối leo dài ngắn theo vách thật: đường mòn đi hết lối rồi mới rẽ
    const l = trails[mounds.findIndex((m) => m.q === q)], { L, dx, dz } = span(objects.findLast((o) => o.p === `xây:${q.climb}`)), t = [cx + dx * (L / 2 + 1.5), cz + dz * (L / 2 + 1.5)], far = Math.hypot(x - t[0], z - t[1]) || 1, go = Math.min(4, far * 0.5);
    l.splice(0, 6, [t[0] + ((x - t[0]) / far) * go, t[1] + ((z - t[1]) / far) * go], t, ...[0.3, 0, -0.3, -0.5].map((k) => [cx + dx * L * k, cz + dz * L * k]), [cx - dx * (L / 2 + 3), cz - dz * (L / 2 + 3)]);
  }
  for (const o of objects) { o.x = Math.round(o.x * 100) / 100; o.z = Math.round(o.z * 100) / 100; }
  return { relief: data, objects, trails: trails.map((l) => l.map((p) => p.map((v) => Math.round(v * 10) / 10))) };
}
/** Ghép phần thêm p của plan() vào bản đồ d. */
export function settleRelief(d, p = plan(d)) {
  if (d.terrain?.run) d = unpack(d);
  const a = [...(d.terrain?.a ?? [])], was = new Map(), soil = new Map(), lines = p.trails.map((l) => curve(l));
  for (const l of lines) {
    const xs = l.map((q) => q[0]), zs = l.map((q) => q[1]);
    for (let iz = Math.floor((Math.min(...zs) - 3) / CELL); iz * CELL <= Math.max(...zs) + 3; iz++) for (let ix = Math.floor((Math.min(...xs) - 3) / CELL); ix * CELL <= Math.max(...xs) + 3; ix++) {
      const x = ix * CELL, z = iz * CELL, c = cover(reach(x, z, [l]) + 0.25 * Math.sin(x * 0.31 + z * 0.17) + 0.15 * Math.sin(z * 0.53 - x * 0.37), 1.4), n = key(ix, iz);
      if (c > 0.02 && !(soil.get(n)?.[2] >= c)) soil.set(n, [ix, iz, c]);
    }
  }
  for (let i = 0; i + 5 < a.length; i += 6) { const n = key(a[i], a[i + 1]); if (soil.has(n)) was.set(n, i); }
  // đỉnh mỏm phủ cỏ, kể cả chỗ trước là bãi cát
  for (let i = 0; i + 5 < a.length; i += 6) if ((a[i + 4] + 1) % 1000 === 0 && a[i + 5] && p.relief.views.some((v) => Math.hypot(a[i] * CELL - v.x, a[i + 1] * CELL - v.z) < v.r + 2)) a[i + 5] = 0;
  // mỏm nhô ra biển: phần cát, nước dưới chân nó thành đất liền
  const had = new Map(); relief.load(p.relief);
  for (let i = 0; i + 5 < a.length; i += 6) had.set(key(a[i], a[i + 1]), i);
  for (const v of p.relief.views) if (v.x < COAST + inlet(v.z) + 60) for (let iz = Math.ceil((v.z - v.r - 4) / CELL); iz * CELL <= v.z + v.r + 4; iz++) for (let ix = Math.ceil((v.x - v.r - 4) / CELL); ix * CELL <= v.x + v.r + 4; ix++) {
    const e = Math.hypot(ix * CELL - v.x, iz * CELL - v.z);
    if (e > v.r + 1.6 && (e > v.r + 4 || relief.raw(ix * CELL, iz * CELL) < 3)) continue;
    const i = had.get(key(ix, iz));
    if (i === undefined) a.push(ix, iz, 0, 0, -1, 0); else if (a[i + 4] >= 0) a.splice(i + 2, 4, 0, 0, -1, 0);
  }
  const read = (n) => (n ? BARE.map((_, i) => (Math.floor(n / 32 ** i) % 32) / 31) : BARE), write = (q) => q.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0);
  for (const [n, [ix, iz, c]] of soil) {
    const i = was.get(n);
    if (i === undefined) a.push(ix, iz, 0, 0, -1, write(coat(BARE, 1, c)));
    else if (!a[i + 2] && a[i + 4] < 0) { const q = read(a[i + 5]); if (q.every((v, m) => m === 1 || v < 0.02) && c > q[1]) a[i + 5] = write(coat(BARE, 1, c)); }
  }
  // hải đăng Chương 2 xứng với mỏm: tháp lớn thay tháp cũ, đồ sát mép thì kéo vào trong
  const mom = p.relief.views.find((v) => v.id === 'hai_dang'), pull = (o) => {
    const m = mom ? Math.hypot(o.x - mom.x, o.z - mom.z) : 99;
    return m > mom?.r - 3 && m < mom?.r + 5 ? { ...o, x: mom.x + ((o.x - mom.x) * (mom.r - 3)) / m, z: mom.z + ((o.z - mom.z) * (mom.r - 3)) / m } : o;
  };
  const old = (d.objects ?? []).map((o) => (!mom || !o.p.startsWith('xây:') || Math.hypot(o.x - mom.x, o.z - mom.z) > 22 ? o : o.p === 'xây:hải đăng' ? { ...o, p: 'xây:hải đăng lớn' } : pull(o)));
  return { ...d, cao: 1, spawns: mom ? (d.spawns ?? []).map(pull) : d.spawns, relief: p.relief, terrain: { ...d.terrain, a }, objects: [...old, ...p.objects] };
}
