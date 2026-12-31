// Đồi quây khu: chia cả lục địa thành những khu nhỏ, giữa hai khu là một dải đồi, chỉ qua lại được ở khe giữa hai quả đồi. Giống các đồi người chơi tự xếp quanh Peacehaven.
// Khu là một khúc đường cái giữa hai khe, một bãi trống khuất, một hang ổ, một thành phố, một sân đua hay một đồng cỏ của đàn ngựa. Khe trên đường đủ hẹp để đặt một chỗ chặn.
// highland.js gọi layout() để biết khu nào nằm trên cốt nào, nặn đất xong thì gọi belts() để đắp đồi vào khoá `mesa`. Đồi là đồi bình thường, F2 sửa được.
import { CLEAR } from '../ch2/places.js';
import { HERDS, RARES, STABLES, TRACKS } from '../horse/data.js';
import { nearest as around, clamp, hash, noise, soft } from './field.js';
import { COAST, CORE } from './frontier.js';
import { HAMLETS, LAIRS as DENS } from './realm.js';
import { OLD } from './wreckCove.js';
import { ROADS } from './roads.js';
import { H, H2, W, W2, X0, Z0, relief } from './relief.js';
import { inlet, seaside } from './south.js';
import { PLANS } from './towns.js';

// đồi đã nặn theo chỗ cũ của Bãi Xác Tàu: giữ nguyên để đồi núi khắp lục địa không đổi theo
const LAIRS = DENS.map((l) => (l.id === 'xac_tau' ? { ...l, ...OLD } : l));

const S = 2, N = W2 * H2, near = (on) => around(on, W2, H2, S), X = (k) => X0 + (k % W2) * S, Z = (k) => Z0 + Math.floor(k / W2) * S;
const cell = (x, z) => { const i = Math.round((x - X0) / S), j = Math.round((z - Z0) / S); return i < 1 || j < 1 || i >= W2 - 1 || j >= H2 - 1 ? -1 : j * W2 + i; };
const EIGHT = [[1, 10], [-1, 10], [W2, 10], [-W2, 10], [W2 + 1, 14], [W2 - 1, 14], [1 - W2, 14], [-1 - W2, 14]], FOUR = [1, -1, W2, -W2];
/** Mọi ô cách (x, z) không quá r mét. */
function disc(x, z, r, f) { for (let j = Math.ceil((z - r - Z0) / S); j <= (z + r - Z0) / S; j++) for (let i = Math.ceil((x - r - X0) / S); i <= (x + r - X0) / S; i++) if (i > 0 && j > 0 && i < W2 - 1 && j < H2 - 1) { const e = Math.hypot(X0 + i * S - x, Z0 + j * S - z); if (e <= r) f(j * W2 + i, e); } }
/** Xếp ô theo thứ tự ngẫu nhiên nhưng lần nào cũng y nhau. */
const shuffled = (l, s) => l.map((k) => [hash(k, 3, s), k]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
class Union { constructor(n) { this.p = Int32Array.from({ length: n }, (_, i) => i); } find(a) { while (this.p[a] !== a) a = this.p[a] = this.p[this.p[a]]; return a; } join(a, b) { this.p[this.find(a)] = this.find(b); } }

/** Làng và rừng Chương 1 giữ nguyên như bản nướng. */
export const home = (x, z) => x > -200 && x < 146 && z > -88;
/** Đồng cỏ của các đàn ngựa: rộng, không có đồi chen vào. */
/** Đồ của Chương 2 quanh ngọn hải đăng, người giặt đồ bên sông: chừa chỗ. */
const EXTRA = [[-125, -332, 5], [-129, -336, 5], [-110, -335, 5], [211, -477, 6]];
const PINES = [1, 2, 2, 3].map((i) => `spr:hd2d/octo/pine_${i}.png`), MEADOW = 58, PLANTS = /^spr:|^rào:|cây đổ|đá tảng|cột gãy|cột đá|tinh thể|tượng vỡ|chồng|cỏ khô|đống|cọc nhọn|\/(pine|tree)|^Frontier|^PeacehavenWoods|^đảo:/;
/** Hai khe trên đường cách nhau ít nhất chừng này, hai bãi trống cách nhau chừng này: vùng cốt truyện càng về sau càng thoáng. */
const wide = (x, z) => soft(500, 1100, x), GATE = (x, z) => 92 + 46 * wide(x, z), GLADE = (x, z) => (98 + 52 * wide(x, z)) * (0.72 + 0.62 * noise(x, z, 260, 45)), OFF = (x, z) => 48 + 16 * wide(x, z);

/** Đọc bản đồ d lên lưới 2 m. */
function read(d) {
  const M = Object.fromEntries(['sea', 'wet', 'road', 'land', 'rock', 'hill', 'keep', 'town'].map((k) => [k, new Uint8Array(N)]));
  const vert = (ix, iz, w, p) => {
    const k = cell(ix * 0.5, iz * 0.5);
    if (k < 0) return;
    if (w >= 999) M.sea[k] = 1; else if (w >= 0) M.wet[k] = 1; else M.land[k] = 1;
    if (w < 0 && (Math.floor(p / 32) % 32 > 11 || Math.floor(p / 1024) % 32 > 11)) M.road[k] = 1;
  };
  const T = d.terrain ?? {}, r = T.run ?? [], a = T.a ?? [];
  for (let i = 0; i + 6 < r.length; i += 7) for (let n = 0; n < r[i + 2]; n++) vert(r[i + 1] + n, r[i], r[i + 5], r[i + 6]);
  for (let i = 0; i + 5 < a.length; i += 6) vert(a[i], a[i + 1], a[i + 4], a[i + 5]);
  for (let k = 0; k < N; k++) { const x = X(k), z = Z(k); if (!M.land[k] && !M.wet[k] && (x < COAST + inlet(z) || seaside(x, z) > 0)) M.sea[k] = 1; if (M.sea[k] || M.wet[k]) M.road[k] = 0; }
  const m = d.mesa ?? [], P = d.peaks ?? [];
  for (let i = 0; i + 3 < m.length; i += 4) { const k = cell(m[i] * 0.5, m[i + 1] * 0.5); if (k >= 0) M.hill[k] = 1; }
  for (let i = 0; i + 4 < P.length; i += 5) disc(P[i], P[i + 1], P[i + 2] * 0.8, (k) => { M.rock[k] = P[i + 3] > 0 ? 1 : 0; });
  for (const o of d.objects ?? []) if (!PLANTS.test(o.p)) disc(o.x, o.z, (/ruộng/.test(o.p) ? 13 : 4.5) * Math.max(1, o.s ?? 1), (k) => { M.keep[k] = 1; });
  for (const s of d.spawns ?? []) disc(s.x, s.z, 7, (k) => { M.keep[k] = 1; });
  for (const { l, yard: y } of TRACKS) { for (const [x, z] of l) disc(x, z, 15, (k) => { M.keep[k] = 1; }); if (y) for (let x = y.x - y.a; x <= y.x + y.a; x += 6) for (let z = y.z - y.b; z <= y.z + y.b; z += 6) disc(x, z, 10, (k) => { M.keep[k] = 1; }); }
  for (const s of STABLES) disc(s.x, s.z + 4, 16, (k) => { M.keep[k] = 1; });
  for (const l of LAIRS) disc(l.x, l.z, l.R, (k) => { M.keep[k] = 1; });
  // chỗ đứng của người, đồ nhiệm vụ không ghi trong bản đồ: cảnh Chương 2, các bước mở đường (có cả dạng {x, z} lẫn [x, z])
  const stand = [...CLEAR, ...EXTRA, ...JSON.stringify(ROADS).matchAll(/"x":(-?[\d.]+),"z":(-?[\d.]+)|\[(-?[\d.]+),(-?[\d.]+)[,\]]/g).map((m) => [+(m[1] ?? m[3]), +(m[2] ?? m[4])])];
  for (const [x, z, r] of stand) disc(x, z, r ?? 6, (k) => { M.keep[k] = 1; });
  for (const q of RARES) for (const [x, z] of q.spots) disc(x, z, 16, (k) => { M.keep[k] = 1; });
  for (const t of d.towns ?? []) { const { A, B, edge, clear } = PLANS[t.id], g = Math.max(clear, 8) + 5; for (let z = t.z - B - g; z <= t.z + B + g; z += S) for (let x = t.x - A - g; x <= t.x + A + g; x += S) if (edge(t.x - x, z - t.z) < g) { const k = cell(x, z); if (k >= 0) M.keep[k] = M.town[k] = 1; } }
  return M;
}

/**
 * Chia khu. G: hình thế chung trên lưới 4 m (số bậc, lẻ). Trả về lab: mỗi ô 2 m thuộc khu nào (0: nước, núi), lev: cốt của từng khu, gates: khe trên đường,
 * lanes: khe mở vào các bãi khuất, và cốt đã chia lại trên lưới 4 m.
 */
export function layout(d, G) {
  const M = read(d), { sea, wet, road, rock, hill, keep, town } = M, wall = (k) => sea[k] || wet[k] || rock[k];
  const herds = HERDS.map((h) => ({ x: h.x + (d.spots?.[`ngựa/${h.id}`]?.[0] ?? 0), z: h.z + (d.spots?.[`ngựa/${h.id}`]?.[1] ?? 0) })).filter((h) => !home(h.x, h.z));
  const busy = near((k) => keep[k]).d, damp = near((k) => wet[k] || sea[k]).d, stone = near((k) => rock[k]).d;
  // ------------------------------------------------ khe trên đường: chỗ đường đi một mình, xa nhà cửa, xa cầu
  const gates = [], cut = new Uint8Array(N), roads = [];
  for (let k = 0; k < N; k++) if (road[k]) roads.push(k);
  const deep = near((k) => !road[k]).d;
  /** Vòng tròn quanh (x, z) cắt đường ở đúng hai chỗ hẹp: không phải ngã ba, bãi rộng hay đầu mút đường mòn. */
  const lone = (x, z) => {
    const on = Array.from({ length: 48 }, (_, i) => { const a = (i * Math.PI) / 24, k = cell(x + 13 * Math.cos(a), z + 13 * Math.sin(a)); return k > 0 && road[k]; });
    return on.filter((v, i) => v && !on[(i + 1) % 48]).length === 2 && on.filter(Boolean).length < 15;
  };
  // đường cái trước, đường mòn sau
  for (const main of [true, false]) for (const k of shuffled(roads, 41)) {
    const x = X(k), z = Z(k);
    if ((main ? deep[k] < 3.9 : deep[k] < 1.9) || busy[k] < 10 || damp[k] < 16 || hill[k] || home(x, z - 12) || herds.some((h) => Math.hypot(h.x - x, h.z - z) < MEADOW + 12)) continue;
    const e = GATE(x, z) * (main ? 1 : 0.6);
    if (!gates.some((g) => Math.hypot(g.x - x, g.z - z) < e) && lone(x, z)) gates.push({ x, z, main });
  }
  for (const g of gates) disc(g.x, g.z, 9, (k) => { cut[k] = 1; });
  // ------------------------------------------------ hạt giống của khu
  const lab = new Int32Array(N), kind = [''], U = [];
  const flood = (k0, on, id) => { const l = [k0]; lab[k0] = id; for (let q = 0; q < l.length; q++) for (const [o] of EIGHT) { const n = l[q] + o; if (n > 0 && n < N && !lab[n] && on(n)) { lab[n] = id; l.push(n); } } return l; };
  const add = (t) => kind.push(t) - 1;
  const seed = (x, z, r, t) => {
    // chỉ phần liền với tâm, không nhảy qua sông
    const id = add(t), ok = new Set(), l = [cell(x, z)];
    disc(x, z, r, (k) => { if (!wall(k)) ok.add(k); });
    if (!ok.delete(l[0])) l[0] = [...ok][0] ?? 0;
    for (let q = 0; q < l.length; q++) { if (lab[l[q]] && lab[l[q]] !== id) U.push([lab[l[q]], id]); lab[l[q]] = id; for (const o of FOUR) if (ok.delete(l[q] + o)) l.push(l[q] + o); }
    return id;
  };
  const base = add('làng'); for (let k = 0; k < N; k++) if (home(X(k), Z(k)) && !wall(k)) lab[k] = base;
  for (const h of herds) h.id = seed(h.x, h.z, MEADOW - 8, 'đồng cỏ');
  for (const t of d.towns ?? []) { const id = add('phố'); for (let k = 0; k < N; k++) if (town[k] && !lab[k] && !wall(k) && Math.hypot(X(k) - t.x, Z(k) - t.z) < 260) lab[k] = id; }
  for (const { l, yard: y } of TRACKS) { const id = add('sân đua'); for (const [x, z] of l) disc(x, z, 15, (k) => { if (!wall(k)) lab[k] = id; }); if (y) for (let k = 0; k < N; k++) if (Math.abs(X(k) - y.x) < y.a + 10 && Math.abs(Z(k) - y.z) < y.b + 10 && !wall(k)) lab[k] = id; }
  for (const h of HAMLETS) seed(h.at[0], h.at[1], 22, 'xóm');
  for (const k0 of roads) if (!lab[k0] && !cut[k0]) { const id = add('đường'), l = flood(k0, (n) => road[n] && !cut[n], id); if (l.length < 40) { for (const k of l) lab[k] = road[k] = 0; kind[id] = null;      // vệt đất lẻ, không phải đường
      } }
  // đường chạy vào phố, vào đồng cỏ thì cùng một khu
  const uni = new Union(kind.length);
  for (const [a, b] of U) uni.join(a, b);
  for (const k of roads) if (lab[k]) for (const [o] of EIGHT) { const n = lab[k + o]; if (n && n !== lab[k]) uni.join(n, lab[k]); }
  const name = (a) => uni.find(a);
  for (let k = 0; k < N; k++) if (lab[k]) lab[k] = name(lab[k]);
  // hang ổ, trại quái nằm xa đường: mỗi nơi một khu riêng; rồi tới các bãi trống khuất
  const seeded = near((k) => lab[k]).d, glades = [], room = (x, z, r) => glades.every((g) => Math.hypot(g.x - x, g.z - z) >= r);
  const glade = (x, z, r, t) => { const id = add(t); glades.push({ x, z, id }); disc(x, z, r, (k) => { if (!wall(k) && !lab[k]) lab[k] = id; }); };
  for (const l of LAIRS) { const k = cell(l.x, l.z); if (k > 0 && seeded[k] > l.R) glade(l.x, l.z, l.R, 'hang ổ'); }
  for (const s of d.spawns ?? []) { const k = cell(s.x, s.z); if (k > 0 && !wall(k) && seeded[k] > 34 && room(s.x, s.z, 60)) glade(s.x, s.z, 9, 'trại quái'); }
  const spare = [];
  for (let j = 3; j < H2; j += 4) for (let i = 3; i < W2; i += 4) spare.push(j * W2 + i);
  for (const k of shuffled(spare, 43)) { const x = X(k), z = Z(k); if (wall(k) || hill[k] || seeded[k] < OFF(x, z) || stone[k] < 14 || damp[k] < 14 || !room(x, z, GLADE(x, z))) continue; glade(x, z, 9, 'bãi khuất'); }
  // ------------------------------------------------ loang từ hạt giống, không qua nước và núi; ranh lượn theo nhiễu
  const B = Array.from({ length: 32 }, () => []), dist = new Int32Array(N).fill(1e9), cost = new Uint8Array(N);
  for (let k = 0; k < N; k++) { cost[k] = wall(k) ? 0 : keep[k] ? 3 : Math.round(10 * (0.55 + 0.7 * noise(X(k), Z(k), 26, 44) + 0.55 * noise(X(k), Z(k), 62, 46))); if (lab[k] && !wall(k)) { dist[k] = 0; B[0].push(k); } else if (wall(k)) lab[k] = 0; }
  for (let t = 0, idle = 0; idle < 32; t++) {
    const b = B[t & 31]; idle = b.length ? 0 : idle + 1;
    for (let q = 0; q < b.length; q++) { const k = b[q]; if (dist[k] !== t) continue; const i = k % W2; if (!i || i === W2 - 1 || k < W2 || k >= N - W2) continue; for (const [o, e] of EIGHT) { const n = k + o; if (!cost[n]) continue; const v = t + Math.min(31, Math.max(1, Math.round((e * cost[n]) / 10))); if (v < dist[n]) { dist[n] = v; lab[n] = lab[k]; B[v & 31].push(n); } } }
    b.length = 0;
  }
  // ------------------------------------------------ khu nào chưa có đường tới thì mở một khe sang khu bên cạnh
  const pair = new Map();
  for (let k = W2; k < N - W2; k++) if (lab[k]) for (const o of [1, W2]) {
    const n = lab[k + o];
    if (!n || n === lab[k]) continue;
    const [a, b] = lab[k] < n ? [lab[k], n] : [n, lab[k]], key = a * 65536 + b, v = dist[k] / 10 + 60 * (1 - soft(4, 14, Math.min(damp[k], stone[k]))) + (hill[k] ? 200 : 0) + (busy[k] < 8 ? 40 : 0), q = pair.get(key);
    if (!q) pair.set(key, { a, b, v, k, n: 1 }); else { q.n++; if (v < q.v) { q.v = v; q.k = k; } }
  }
  // vài bãi khuất cạnh nhau nhập làm một, để khu nào cũng một dáng riêng
  const loose = new Set(glades.filter((g) => kind[g.id] === 'bãi khuất').map((g) => g.id)), one = new Map(), big = new Set();
  for (const p of pair.values()) if (p.n > 14 && loose.has(p.a) && loose.has(p.b) && hash(p.a, p.b, 47) < 0.34 && !big.has(p.a) && !big.has(p.b)) { one.set(p.b, p.a); big.add(p.a).add(p.b); }
  if (one.size) {
    for (let k = 0; k < N; k++) if (one.has(lab[k])) lab[k] = one.get(lab[k]);
    for (const [key, p] of [...pair]) { const a = one.get(p.a) ?? p.a, b = one.get(p.b) ?? p.b; if (a === p.a && b === p.b) continue; pair.delete(key); if (a !== b) pair.set(`${a},${b},${key}`, { ...p, a, b }); }
  }
  const link = new Union(kind.length), touch = (x, z, r) => { let a = 0; disc(x, z, r, (k) => { if (lab[k]) { if (a) link.join(a, lab[k]); else a = lab[k]; } }); };
  for (const g of gates) touch(g.x, g.z, 11);
  for (const o of d.objects ?? []) if (/cầu (đá|gỗ|gãy)/.test(o.p)) touch(o.x, o.z, 15 * Math.max(1, o.s ?? 1));
  for (const k of roads) if (lab[k] && lab[k + 1] && lab[k] !== lab[k + 1] && road[k + 1]) link.join(lab[k], lab[k + 1]);
  const lanes = [];
  for (const q of [...pair.values()].filter((p) => p.n > 5).sort((p, r) => p.v - r.v)) if (link.find(q.a) !== link.find(q.b)) { link.join(q.a, q.b); lanes.push({ x: X(q.k), z: Z(q.k), a: q.a, b: q.b }); }
  // ------------------------------------------------ cốt của từng khu
  const sum = new Float64Array(kind.length), num = new Float64Array(kind.length), four = (k) => Math.min(H - 1, Math.floor(k / W2) >> 1) * W + Math.min(W - 1, (k % W2) >> 1);
  for (let k = 0; k < N; k++) if (lab[k]) { sum[lab[k]] += G[four(k)]; num[lab[k]]++; }
  const lev = Array.from(sum, (s, i) => (num[i] ? Math.round(s / num[i]) : 0)); lev[name(base)] = 0;
  // hai khu cạnh nhau chênh nhau nhiều nhất một bậc
  for (let q = 0, more = true; more && q < 40; q++) { more = false; for (const p of pair.values()) if (p.n > 3) { if (lev[p.a] > lev[p.b] + 1) { lev[p.a] = lev[p.b] + 1; more = true; } if (lev[p.b] > lev[p.a] + 1) { lev[p.b] = lev[p.a] + 1; more = true; } } }
  const { src } = near((k) => lab[k]), out = Float32Array.from(G);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const s = src[j * 2 * W2 + i * 2]; if (s >= 0) out[j * W + i] = lev[lab[s]]; }
  // đồng cỏ: nghiêng thoải về phía đất thấp hơn chứ không phẳng lì
  for (const h of herds) {
    const id = name(h.id), g = (x, z) => G[clamp(Math.round((z - Z0) / 4), 0, H - 1) * W + clamp(Math.round((x - X0) / 4), 0, W - 1)];
    let gx = g(h.x + 90, h.z) - g(h.x - 90, h.z), gz = g(h.x, h.z + 90) - g(h.x, h.z - 90), e = Math.hypot(gx, gz);
    if (e < 0.05) { gx = 0; gz = -1; e = 1; }
    h.tilt = [gx / e, gz / e];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const s = src[j * 2 * W2 + i * 2], x = X0 + i * 4, z = Z0 + j * 4; if (s >= 0 && lab[s] === id && Math.hypot(x - h.x, z - h.z) < 100) out[j * W + i] = Math.max(0, lev[id] + clamp(((x - h.x) * gx + (z - h.z) * gz) / e / 100, -0.5, 0.5)); }
  }
  return { M, lab, lev, kind, gates, lanes, glades, herds, G: out, busy, damp, stone, dist };
}

/**
 * Đắp đồi dọc ranh giữa các khu. climbs: lối leo {x, z, r}, trails: đường mòn lên mỏm, views: mỏm cao {x, z, r}. Trả về các đoạn [iz, ix, số đỉnh, số tầng, 0] trên lưới 0,5 m
 * và shut: những khu cuối cùng vẫn không có đường tới (phải là rỗng).
 */
export function belts(L, d, { climbs, trails, views, shelf }) {
  const { M, lab, gates, lanes, busy, damp, dist } = L, { road, hill, rock, sea, wet, keep } = M, wall = (k) => sea[k] || wet[k];
  const rim = new Uint8Array(N), ours = (x, z) => !home(x, z - 3);
  for (let k = W2; k < N - W2; k++) if (lab[k]) for (const o of [1, W2]) if (lab[k + o] && lab[k + o] !== lab[k]) rim[k] = rim[k + o] = 1;
  const edge = near((k) => rim[k]).d, lane = near((k) => road[k]).d, stone = near((k) => !rock[k]).d, old = near((k) => hill[k]).d, F = new Float32Array(N).fill(-9), open = new Float32Array(N).fill(99);
  // khe vào bãi khuất: một lối rộng chừng 7 m đi thẳng qua dải đồi, theo hướng từ khu này sang khu kia
  const line = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / S) || 1; for (let i = 0; i <= n; i++) disc(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, 12, (k, e) => { if (e < open[k]) open[k] = e; }); };
  for (const q of lanes) {
    let k = cell(q.x, q.z);
    for (const side of [q.a, q.b]) {      // lần về phía hạt giống của mỗi khu: mỗi bước sang ô gần hạt giống hơn
      let c = k, l = [k];
      for (let n = 0; n < 16; n++) { let best = c, v = lab[c] === side ? dist[c] : 1e9; for (const [o] of EIGHT) if (lab[c + o] === side && dist[c + o] < v) { v = dist[c + o]; best = c + o; } if (best === c) break; c = best; l.push(c); }
      line(X(k), Z(k), X(c), Z(c));
    }
  }
  for (const l of trails) for (let i = 1; i < l.length; i++) line(...l[i - 1], ...l[i]);
  for (const c of climbs) disc(c.x, c.z, c.r + 3, (k, e) => { open[k] = Math.min(open[k], Math.max(0, e - c.r + 3)); });
  for (const v of views) disc(v.x, v.z, v.r + 12, (k, e) => { if (e < v.r + 9) open[k] = Math.min(open[k], 1); });
  const seen = new Uint8Array(N), near2 = near((k) => keep[k]).d, door = new Float32Array(N).fill(99);
  for (const g of gates) disc(g.x, g.z, 14, (k, e) => { door[k] = Math.min(door[k], e); });
  // mép các mặt bằng cao (terraces.js): vách đã ngăn hai khu rồi nên không đắp đồi ở đó nữa
  const cliff = new Uint8Array(N), step = new Float32Array(N).fill(99);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = j * W + i, s = shelf.S[q]; if (s < -98) continue; for (const o of [0, 1, W2, W2 + 1]) { const k = j * 2 * W2 + i * 2 + o; step[k] = Math.abs(s) - shelf.R[q] - (s > 0 ? 8 : 10); } }
  for (let k = 0; k < N; k++) if (step[k] < 99) cliff[k] = relief.wall(X(k), Z(k)) ? 1 : 0;
  const room = (k) => Math.min(step[k], lane[k] - 2.9, damp[k] - 1.6, open[k] - 3.4, old[k] - 1.2, 3.4 - stone[k]);
  const free = new Uint8Array(N), got = new Uint8Array(N);
  let shut = [];
  const breach = [];      // chỗ lối phải xuyên qua khấc: highland.js nặn lại, mở một con dốc ở đó
  for (let turn = 0; turn < 4; turn++) {
    for (let k = 0; k < N; k++) {
      const x = X(k), z = Z(k);
      if (wall(k) || edge[k] > 21 || !ours(x, z)) continue;
      F[k] = Math.min(2.6 + 8 * noise(x, z, 38, 51) + 2 * noise(x, z, 9, 52) + 26 * Math.max(0, noise(x, z, 64, 54) - 0.7) - edge[k], room(k), busy[k] - 0.5);
    }
    // cụm quá nhỏ thì bỏ
    seen.fill(0);
    for (let k = 0; k < N; k++) if (F[k] > 0 && !seen[k]) { const l = [k]; seen[k] = 1; for (let q = 0; q < l.length; q++) for (const o of FOUR) { const n = l[q] + o; if (F[n] > 0 && !seen[n]) { seen[n] = 1; l.push(n); } } if (l.length < 22) for (const c of l) F[c] = -1; }
    // chỗ hở không phải khe: đắp cho kín, vẫn chừa đường và chỗ quái, người đứng
    const plug = [];
    for (let k = 0; k < N; k++) if (rim[k] && F[k] < 1 && !wall(k) && ours(X(k), Z(k)) && lane[k] > 2.9 && open[k] > 3.6 && !hill[k] && !rock[k]) plug.push(k);
    for (const k of plug) disc(X(k), Z(k), 5, (c, e) => { if (!wall(c)) F[c] = Math.max(F[c], Math.min(4.2 - e, room(c), keep[c] ? -1 : near2[c] + 0.4)); });
    // ------------------------------------------------ mọi khu còn tới được không: loang trên lưới 2 m
    for (let k = 0; k < N; k++) free[k] = !wall(k) && !rock[k] && !hill[k] && !cliff[k] && F[k] < 0.4 ? 1 : 0;
    for (const o of d.objects ?? []) if (/cầu (đá|gỗ|gãy)|cầu/.test(o.p)) disc(o.x, o.z, 13 * Math.max(1, o.s ?? 1), (k) => { if (!rock[k] && F[k] < 0.4) free[k] = 1; });
    got.fill(0);
    const list = [cell(43, -100)]; got[list[0]] = 1;
    for (let q = 0; q < list.length; q++) for (const o of FOUR) { const n = list[q] + o; if (n > 0 && n < N && free[n] && !got[n]) { got[n] = 1; list.push(n); } }
    const all = new Float64Array(L.kind.length), in_ = new Float64Array(L.kind.length);
    shut = [];
    for (let k = 0; k < N; k++) if (free[k] && lab[k]) { all[lab[k]]++; in_[lab[k]] += got[k]; }
    for (let i = 1; i < all.length; i++) if (all[i] > 60 && in_[i] < all[i] * 0.5) shut.push(i);
    // cả những mảng lớn bị khấc cắt rời khỏi phần còn lại của khu
    const cutoff = [], went = new Uint8Array(N);
    for (let k = 0; k < N; k++) if (free[k] && !got[k] && !went[k] && lab[k]) { const c = [k]; went[k] = 1; for (let q = 0; q < c.length; q++) for (const o of FOUR) { const n = c[q] + o; if (free[n] && !went[n] && lab[n]) { went[n] = 1; c.push(n); } } if (c.length > 80) cutoff.push(c); }
    if (!shut.length && !cutoff.length) break;
    // khu còn kín: tìm lối ngắn nhất ra chỗ đã tới được, xuyên qua đồi chứ không qua nước, núi, rồi mở khe ở đó
    for (let l of cutoff.sort((a, b) => b.length - a.length)) {
      const from = new Map();
      for (const k of l) from.set(k, -1);
      for (let q = 0; q < l.length; q++) {
        if (got[l[q]]) { for (let k = l[q]; k >= 0 && lab[k] !== undefined; k = from.get(k)) { if (cliff[k] && !breach.some((b) => Math.hypot(b.x - X(k), b.z - Z(k)) < 16)) breach.push({ x: X(k), z: Z(k) }); disc(X(k), Z(k), 5, (c, e) => { open[c] = Math.min(open[c], e); }); } break; }
        for (const o of FOUR) { const n = l[q] + o; if (n > W2 && n < N - W2 && !wall(n) && !rock[n] && !hill[n] && !from.has(n)) { from.set(n, l[q]); l.push(n); } }
      }
    }
  }
  // hai đầu khe nhô cao như trụ cổng
  const tiers = (v, k, x, z) => (v <= 0 ? 0 : v > 5 && noise(x, z, 34, 53) > 0.62 ? 3 : v > (door[k] < 14 ? 1.6 : 2.5) ? 2 : 1);
  // hốc kín không ai vào được: đắp luôn thành đồi
  for (let k = 0; k < N; k++) if (free[k] && !got[k] && lab[k] && !shut.includes(lab[k]) && ours(X(k), Z(k)) && !keep[k]) F[k] = Math.max(F[k], Math.min(1.4, room(k)));
  // ------------------------------------------------ trải ra lưới 0,5 m
  const hills = [];
  for (let j = 1; j < H2 - 2; j++) for (let c = 0; c < 4; c++) {
    const z = Z0 + j * S + c * 0.5, w = c / 4; let run = null;
    for (let i = 1; i < W2 - 2; i++) {
      const k = j * W2 + i, a = F[k], b = F[k + 1], e = F[k + W2], f = F[k + W2 + 1];
      if (a <= 0 && b <= 0 && e <= 0 && f <= 0) { run = null; continue; }
      for (let u = 0; u < 4; u++) {
        const t = u / 4, v = (Math.max(a, -3) * (1 - t) + Math.max(b, -3) * t) * (1 - w) + (Math.max(e, -3) * (1 - t) + Math.max(f, -3) * t) * w, x = X0 + i * S + u * 0.5;
        const m = tiers(v, k, x, z);
        if (!m) { run = null; continue; }
        if (run && run[3] === m) run[2]++; else hills.push(run = [z * 2, x * 2, 1, m, 0]);
      }
    }
  }
  // thông trên lưng đồi quanh làng, nơi cây hoang (wild.js) không tự mọc
  const trees = [];
  for (let z = CORE.z0; z < Z0 + (H2 - 1) * S; z += 4) for (let x = X0 + S; x < CORE.x1; x += 4) {
    const i = Math.round(x), j = Math.round(z), u = x + (hash(i, j, 61) - 0.5) * 3.2, w = z + (hash(i, j, 62) - 0.5) * 3.2, k = cell(u, w);
    if (k < 0 || F[k] < 1.7 || (F[k] > 2 && F[k] < 3.3) || door[k] < 12 || hash(i, j, 63) > 0.8 * soft(0.34, 0.6, noise(u, w, 34, 12))) continue;
    trees.push({ p: PINES[Math.floor(hash(i, j, 64) * PINES.length)], x: Math.round(u * 100) / 100, z: Math.round(w * 100) / 100, g: 0, dy: 0, r: 0, s: Math.round((0.8 + hash(i, j, 65) * 0.35) * 100) / 100 });
  }
  return { hills: hills.flat(), trees, shut, breach, F, free, open, door, count: hills.reduce((s, r) => s + r[2], 0) };
}
