// Thành phố nằm trong bản đồ lớn: vị trí ghi ở khoá `towns` của JSON bản đồ [{id, x, z}], x và z là tâm thành phố.
// File này chỉ lo dữ liệu bản đồ (dọn chỗ, nối đường); dựng hình là map/townsite.js.
import { BARE, CELL, coat, cover, key } from './terrain.js';
import { COAST, WEST } from './frontier.js';
import { HARBOR } from './south.js';
import { inBay } from './shorefit.js';
import { COVE, DEAD, LANES, STREAM, TRAILS, off, onTrail, reach, turnData } from './turn.js';
import * as dawnlight from '../dawnlight/plan.js';
import * as sylvalen from '../sylvalen/plan.js';
import * as aurelia from '../aurelia/plan.js';
import * as aethelport from '../city/plan.js';
import * as bengio from '../bengio/plan.js';

/** Chỗ đứng mặc định, theo sơ đồ lục địa người chơi chốt: Dawnlight phía tây sông, tây bắc làng, Sylvalen thẳng lên phía bắc, Aurelia phía tây Dawnlight, Bến Thuyền Gió ngoài vịnh bờ đông, Aethelport ở góc tây nam, chặn đường xuống của vùng quỷ. Dời chỗ mặc định của Aethelport thì sửa cả bờ biển trong south.js. */
export const TOWNS = [{ id: 'dawnlight', x: 860, z: -1150 }, { id: 'sylvalen', x: 60, z: -1700 }, { id: 'aurelia', x: 1870, z: -400 }, { id: 'bengio', x: -262, z: -276 }, { id: 'aethelport', ...HARBOR }];
export const NAMES = { dawnlight: 'Trấn Dawnlight', sylvalen: 'Sylvalen', aurelia: 'Kinh đô Aurelia', bengio: 'Bến Thuyền Gió', aethelport: 'Cảng Aethelport' };
/** Mặt bằng của từng nơi; clear: dọn đất, cây tới cách hàng rào chừng này (Sylvalen mang theo cả vòng cây ngoài tường, Aurelia mang theo ruộng lúa); bay: làng đứng trên biển, đất dưới chân để shorefit.js lo; port: thành phố trên đất liền có bến nhìn ra biển. */
export const PLANS = { dawnlight: { ...pick(dawnlight), clear: 3.4 }, sylvalen: { ...pick(sylvalen), clear: 21 }, aurelia: { ...pick(aurelia), clear: 46 }, bengio: { ...pick(bengio), clear: 2, bay: true, shore: bengio.shore, sand: bengio.sand }, aethelport: { ...pick(aethelport), clear: 23, port: true, shore: aethelport.shore, QUAY: aethelport.QUAY } };
/** Trên biển khơi, nơi đỉnh lưới không ghi gì nghĩa là nước. */
const afloat = (x, z) => x <= COAST + CELL || (x >= WEST.x0 - CELL && z >= WEST.z0 - CELL);
function pick({ A, B, edge }) { return { A, B, edge }; }
const HALF = 1.85;

/** Những khúc bờ phải dời khi nạp bản đồ cũ. */
export const SHORES = [COVE];
export const home = (t, T = TOWNS) => T.some((q) => q.id === t.id && q.x === t.x && q.z === t.z);
/** Điểm (x, z) nằm trong thành phố t. */
export const within = (t, x, z, d = PLANS[t.id].clear) => { const { A, B, edge, clear } = PLANS[t.id], r = Math.max(21, clear); return Math.abs(x - t.x) < A + r && Math.abs(z - t.z) < B + r && edge(x - t.x, z - t.z) < d; };
/** Điểm (u, w) theo toạ độ riêng của thành phố id (x ngược với bản đồ, xem townsite.js) nằm trên đường nối vào cổng, chừa mỗi bên d mét. */
export const onRoad = (id, u, w, d) => { const t = TOWNS.find((q) => q.id === id); return reach(t.x - u, w + t.z, nearby[id] ??= around(t)) < d; };
/** Những đoạn đường chạm vào vùng quanh thành phố t, để khỏi dò cả bản đồ. */
const nearby = {}, around = (t) => { const { A, B } = PLANS[t.id], out = []; for (const l of TRAILS) for (let i = 1; i < l.length; i++) if (Math.abs(l[i][0] - t.x) < A + 60 && Math.abs(l[i][1] - t.z) < B + 60) out.push([l[i - 1], l[i]]); return out; };
/** Đầu và cuối mỗi đường của TRAILS buộc vào đâu: tên thành phố, hay số thứ tự của con đường mà nó rẽ ra. */
const TIES = [[null, 'sylvalen'], [null, 'aurelia'], [1, 'dawnlight'], ['dawnlight', 0], ['dawnlight', 'sylvalen'], ['dawnlight', 'aurelia'], [0], [6], ['sylvalen'], ['sylvalen'], [], [], ['aurelia'], ['aurelia'], [6, 'bengio']];      // Aethelport chưa có đường: người chơi chọn chỗ đứng xong sẽ tự nối
/** Đường cái khi các thành phố đứng ở T: đầu đường đi theo cổng thành, đoạn giữa uốn dần về chỗ cũ. */
export function roads(T) {
  if (T.every((t) => home(t))) return TRAILS;
  const out = [], shift = (tie, p) => {
    if (typeof tie === 'number') { const l = TRAILS[tie]; let b = 0, d = 1e9; l.forEach((q, i) => { const e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; b = i; } }); return [out[tie][b][0] - l[b][0], out[tie][b][1] - l[b][1]]; }
    const t = T.find((q) => q.id === tie), o = TOWNS.find((q) => q.id === tie); return t && o ? [t.x - o.x, t.z - o.z] : [0, 0];
  };
  TRAILS.forEach((l, n) => {
    const [a, b] = TIES[n] ?? [], A = shift(a, l[0]), B = shift(b, l[l.length - 1]), at = [0]; l.forEach((p, i) => { if (i) at.push(at[i - 1] + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1])); });
    const L = at[at.length - 1], stay = Math.min(24, L * 0.2), w = (s) => { const t = Math.min(1, Math.max(0, (s - stay) / (L - stay))); return 1 - t * t * (3 - 2 * t); };
    out.push(l.map((p, i) => { const u = w(at[i]), v = w(L - at[i]); return [p[0] + A[0] * u + B[0] * v, p[1] + A[1] * u + B[1] * v]; }));
  });
  return out;
}
/** Chỗ các đường gặp sông đào mới, để đặt cầu: [x, z, góc quay]. */
const fords = (lines) => lines.flatMap((l) => { const o = []; for (let i = 1; i < l.length; i++) for (let j = 1; j < STREAM.length; j++) { const [a, b, c, d] = [l[i - 1], l[i], STREAM[j - 1], STREAM[j]], r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], k = r[0] * s[1] - r[1] * s[0]; if (!k) continue; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / k, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / k; if (t >= 0 && t < 1 && u >= 0 && u < 1) o.push([a[0] + r[0] * t, a[1] + r[1] * t, Math.round((-Math.atan2(r[1], r[0]) * 180) / Math.PI / 5) * 5]); } return o; });
const bridge = ([x, z, r]) => ({ p: 'xây:cầu đá 7', x, z, g: 0, dy: 0, r, s: 1.15 });
/** Làng trên biển nhấc đi thì trả lại đất cũ dưới chân nó (`under`), rồi cất phần đất của chỗ sắp tới. */
function moveBay(d, id, x, z) {
  const t = d.towns.find((q) => q.id === id), P = PLANS[id], a = d.terrain.a, keep = [], next = { id, x, z };
  for (let i = 0; i + 5 < a.length; i += 6) if (!t.under || !inBay(P, t, a[i] * CELL, a[i + 1] * CELL)) keep.push(...a.slice(i, i + 6));
  if (t.under) keep.push(...t.under);
  if (!home(next)) { next.under = []; for (let i = 0; i < keep.length; i += 6) if (inBay(P, next, keep[i] * CELL, keep[i + 1] * CELL)) next.under.push(...keep.slice(i, i + 6)); }
  return { ...d, towns: d.towns.map((q) => (q === t ? { ...next, x: t.x, z: t.z } : q)), terrain: { ...d.terrain, a: keep } };
}
/** Dời thành phố id tới (x, z): dọn chỗ mới, xoá khúc đường cũ, kéo đường và cầu theo cổng. */
export function moveTown(d, id, x, z) {
  if (PLANS[id].shore) d = moveBay(d, id, x, z);
  const towns = d.towns.map((t) => (t.id === id ? { ...t, x, z } : t)), was = roads(d.towns), now = roads(towns), changed = was.filter((l, i) => l.some((p, k) => Math.hypot(p[0] - now[i][k][0], p[1] - now[i][k][1]) > 0.05)), old = fords(was);
  const o = fitTowns({ ...d, towns }, towns.filter((t) => t.id === id)), v = new Map(), a = o.terrain?.a ?? [];
  for (let i = 0; i + 5 < a.length; i += 6) {
    const e = a.slice(i, i + 6), c = read(e[5]);
    if (c[1] && !e[2] && e[4] < 0 && onTrail(e[0] * CELL, e[1] * CELL, HALF + 0.9, changed, true)) { c[1] = 0; if (c.every((q) => q < 0.02)) continue; e[5] = write(c); }
    v.set(key(e[0], e[1]), e);
  }
  const out = (q) => towns.some((t) => !PLANS[t.id].bay && within(t, q[0], q[1], 1)); pave(v, now.map((l) => l.filter((p) => !out(p))).filter((l) => l.length > 1));
  return { ...o, objects: [...o.objects.filter((q) => !(q.p === 'xây:cầu đá 7' && old.some((b) => Math.hypot(b[0] - q.x, b[1] - q.z) < 6))), ...fords(now).filter((q) => !out(q)).map(bridge)], terrain: { ...o.terrain, a: [...v.values()].flat() } };
}
/** Chỗ không để cây có sẵn đứng: trong thành phố, trên đường nối vào cổng (lines). */
export const cleared = (T, lines, x, z) => T.some((t) => within(t, x, z)) || onTrail(x, z, 2.6, lines, true);

/** Bản đồ d (JSON) với đất, đồi, vật và chỗ ra quái dưới chân các thành phố T đã dọn đi. */
export function fitTowns(d, T = d.towns) {
  const inTown = (x, z) => T.some((t) => within(t, x, z)), onLand = T.filter((t) => !PLANS[t.id].bay), a = d.terrain?.a, m = d.mesa ?? [], keep = (l, n, f, on = T) => { const o = []; for (let i = 0; i + n <= l.length; i += n) if (!on.some((t) => within(t, ...f(l, i)))) for (let k = 0; k < n; k++) o.push(l[i + k]); return o; };
  const grid = (l, i) => [l[i] * CELL, l[i + 1] * CELL];
  const land = a ? keep(a, 6, grid, onLand) : null;
  // ngoài bờ biển có sẵn, đỉnh nào không ghi là biển khơi: nền thành phố ở đó phải ghi rõ là đất
  if (land) for (const t of onLand) { const { A, B, clear } = PLANS[t.id], r = Math.max(21, clear); for (let iz = Math.ceil((t.z - B - r) / CELL); iz * CELL <= t.z + B + r; iz++) for (let ix = Math.ceil((t.x - A - r) / CELL); ix * CELL <= t.x + A + r; ix++) if (afloat(ix * CELL, iz * CELL) && !(PLANS[t.id].port && home(t)) && within(t, ix * CELL, iz * CELL)) land.push(ix, iz, 0, 0, -1, 0); }
  return { ...d, terrain: a ? { ...d.terrain, a: land } : d.terrain, mesa: keep(m, 4, grid), objects: (d.objects ?? []).filter((o) => !inTown(o.x, o.z)), spawns: (d.spawns ?? []).filter((s) => !inTown(s.x, s.z)) };
}
const read = (n) => BARE.map((_, i) => (Math.floor(n / 32 ** i) % 32) / 31), write = (p) => p.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0);
/** Các đỉnh đất v (khoá -> 6 số của JSON) tô thêm chất liệu m (đường đất) theo lines, mỗi bên rộng half mét. */
function pave(v, lines, m = 1, half = HALF) {
  lines.forEach((l) => {
    const seen = new Map();
    for (let i = 1; i < l.length; i++) {
      const [p, q] = [l[i - 1], l[i]], R = half + 1.6;
      for (let iz = Math.ceil((Math.min(p[1], q[1]) - R) / CELL); iz * CELL <= Math.max(p[1], q[1]) + R; iz++) for (let ix = Math.ceil((Math.min(p[0], q[0]) - R) / CELL); ix * CELL <= Math.max(p[0], q[0]) + R; ix++) {
        const e = off(ix * CELL, iz * CELL, p, q), n = key(ix, iz);
        if (e < R && !(seen.get(n)?.[2] <= e)) seen.set(n, [ix, iz, e]);
      }
    }
    for (const [n, [ix, iz, e]] of seen) {
      const c = cover(e, half + 0.16 * Math.sin(ix * 0.31 + iz * 0.17)), o = v.get(n) ?? [ix, iz, 0, 0, -1, 0];
      if (c > 0.02 && !o[2] && o[4] < 0) v.set(n, [...o.slice(0, 5), write(coat(read(o[5]), m, c))]);
    }
  });
}
/** Các đỉnh đất của JSON, bỏ những khúc đường nằm trong các ô gone; ngay ngoài ô thì đường cũ bóp vào cho vừa mép đường mới. */
function verts(a, gone, lines) {
  const v = new Map();
  for (let i = 0; i + 5 < a.length; i += 6) {
    const x = a[i] * CELL, z = a[i + 1] * CELL, c = read(a[i + 5]);
    if (c[1] && !a[i + 2] && a[i + 4] < 0) {
      // ngay ngoài chỗ xoá, đường cũ bóp vào cho vừa mép đường mới rồi rộng dần ra, nên chỗ nối không lòi góc
      const d = Math.min(1e9, ...gone.map((b) => Math.hypot(Math.max(0, b[0] - x, x - b[2]), Math.max(0, b[1] - z, z - b[3]))));
      if (!d) continue;
      if (d < 7) { c[1] = Math.min(c[1], cover(reach(x, z, lines), HALF + 0.05 + 0.02 * d * d)); if (c.every((q) => q < 0.02)) continue; v.set(key(a[i], a[i + 1]), [...a.slice(i, i + 5), write(c)]); continue; }
    }
    v.set(key(a[i], a[i + 1]), a.slice(i, i + 6));
  }
  return v;
}
/** Đào sông theo STREAM, lòng và bờ giống khúc sông có sẵn mà nó nối vào. */
function dig(v) {
  const R = 4.8, seen = new Map();
  for (let i = 1; i < STREAM.length; i++) {
    const p = STREAM[i - 1], q = STREAM[i];
    for (let iz = Math.ceil((Math.min(p[1], q[1]) - R) / CELL); iz * CELL <= Math.max(p[1], q[1]) + R && iz * CELL <= STREAM[0][1]; iz++) for (let ix = Math.ceil((Math.min(p[0], q[0]) - R) / CELL); ix * CELL <= Math.max(p[0], q[0]) + R; ix++) {
      const e = off(ix * CELL, iz * CELL, p, q), n = key(ix, iz);
      if (!(seen.get(n)?.[2] <= e)) seen.set(n, [ix, iz, e]);
    }
  }
  for (const [n, [ix, iz, o]] of seen) {
    const e = o + 0.18 * Math.sin(iz * 0.23) + 0.1 * Math.sin(iz * 0.61 + ix * 0.2);
    if (e > R) continue;
    const d = -Math.round(Math.min(0.75, Math.max(0, (4 - e) * 0.36)) * 100), c = cover(e, 3.9);
    if (d || c > 0.02) v.set(n, [ix, iz, d, 0, d < -22 ? 22 : -1, write(BARE.map((_, i) => (i === 3 ? c : 0)))]);
  }
}
/** Bản đồ lưu trước khi có thêm thành phố mới: đặt nơi mới vào chỗ mặc định, dọn đất và vẽ đường tới đó. */
function newTowns(d) {
  const more = TOWNS.filter((t) => !d.towns.some((q) => q.id === t.id));
  if (!more.length || !d.terrain?.a) return d;
  const towns = [...d.towns, ...more.map((t) => ({ ...t }))], o = fitTowns({ ...d, towns }, more), v = verts(o.terrain.a, [], TRAILS), now = roads(towns);
  pave(v, now.filter((_, i) => TIES[i]?.some((k) => more.some((t) => t.id === k))));
  return { ...o, terrain: { ...o.terrain, a: [...v.values()].flat() } };
}
/** Bản đồ lưu hồi còn đi từ bắc xuống nam: lật lại, rồi nối đường, sông, cầu ở chỗ giáp với vùng quanh làng. `shore`: các khúc bờ còn phải dời (worldMap.js). */
export function turnMap(d) {
  if (d.turned) return newTowns(d);
  d = fitTowns({ ...turnData(d), turned: 1, big: 1, shore: true, towns: TOWNS.map((t) => ({ ...t })) });
  if (!d.terrain?.a) return d;
  const v = verts(d.terrain.a, DEAD, TRAILS);
  pave(v, TRAILS); pave(v, LANES.grass, 0, 1.45); pave(v, LANES.dirt, 1, 1.05); dig(v);
  return { ...d, objects: [...d.objects, ...fords(TRAILS).map(bridge)], terrain: { ...d.terrain, a: [...v.values()].flat() } };
}
