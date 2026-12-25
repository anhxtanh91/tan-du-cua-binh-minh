// Thành phố nằm trong bản đồ lớn: vị trí ghi ở khoá `towns` của JSON bản đồ [{id, x, z}], x và z là tâm thành phố.
// File này chỉ lo dữ liệu bản đồ (dọn chỗ, nối đường); dựng hình là map/townsite.js.
import { BARE, CELL, coat, cover } from './terrain.js';
import { COAST } from './frontier.js';
import * as dawnlight from '../dawnlight/plan.js';
import * as sylvalen from '../sylvalen/plan.js';

/** Chỗ đứng mặc định, theo vòng tròn người chơi tô trên bản đồ. */
export const TOWNS = [{ id: 'dawnlight', x: 22, z: 217 }, { id: 'sylvalen', x: -135, z: 530 }];
export const NAMES = { dawnlight: 'Trấn Dawnlight', sylvalen: 'Sylvalen' };
/** Mặt bằng của từng nơi; clear: dọn đất, cây tới cách hàng rào chừng này (Sylvalen mang theo cả vòng cây ngoài tường). */
export const PLANS = { dawnlight: { ...pick(dawnlight), clear: 3.4 }, sylvalen: { ...pick(sylvalen), clear: 21 } };
function pick({ A, B, edge }) { return { A, B, edge }; }
/** Chỗ Dawnlight đứng trong bản đồ lưu trước khi có Sylvalen. */
const FIRST = { x: 22, z: 192 };
/** Đường nối các cổng vào những con đường có sẵn; chỉ vẽ khi thành phố đứng ở chỗ mặc định. */
const ROADS = {
  dawnlight: [
    [[8, 92], [8.2, 98], [10, 108], [14, 120], [19, 133], [21.5, 145], [22, 153.6]],
    [[8, 104], [7.4, 110], [5, 114.6], [2, 116.9], [-2, 119], [-10, 122], [-18, 123.9], [-26, 125], [-34, 125.8], [-40, 126.2]],
    [[-58.6, 217], [-66, 217], [-74, 215.6]],
    [[22, 280], [21, 287], [14, 294], [3, 299], [-8, 302.4], [-17.5, 308], [-23.8, 314], [-30.3, 320]],
    [[22, 280], [23.6, 288], [30, 293], [40, 295.6], [50, 298], [59.5, 302.2], [69.3, 308], [76, 311]],
    [[101.4, 217], [112, 217], [124, 216.2], [136, 215.6], [148, 216], [158, 218.5], [166, 223], [171, 229], [174.2, 235]],
  ],
  sylvalen: [
    [[-70, 352.8], [-80, 359], [-94, 363.6], [-110, 366], [-124, 370], [-133, 377], [-135, 385]],
    [[-15, 530], [-4, 531], [8, 529], [20, 523], [30, 520]],
    [[-135, 676], [-134.4, 688], [-131, 700], [-133, 714]],
    [[-253, 530], [-264, 530.6]],
  ],
};
/** Khúc đường cũ không còn dẫn tới đâu: [x0, z0, x1, z1], xoá trước khi vẽ đường mới. */
const OLD = { dawnlight: [[11, 100, 26, 135], [-13, 270, 57, 300.5], [-84, 186, -44, 200], [100, 180, 180, 232]], sylvalen: [[-106, 354, -73, 406]] };
const HALF = 1.85;

const curve = (l) => {
  const out = [], at = (i) => l[Math.min(l.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < l.length; i++) for (let s = 0; s < 10; s++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], t = s / 10, f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); out.push([f(0), f(1)]); }
  out.push(l[l.length - 1]);
  return out;
};
const LINES = Object.fromEntries(Object.entries(ROADS).map(([id, l]) => [id, l.map(curve)]));
/** Bờ biển mới phía tây Sylvalen (reclaim.js): bờ cũ sát quá, vòng cổ thụ sẽ đứng dưới nước. */
export const BEACH_LINE = curve([[-186.5, 318], [-189, 332], [-196, 352], [-210, 378], [-229, 408], [-247, 442], [-260, 478], [-267, 512], [-268, 545], [-263, 578], [-253, 610], [-239, 640], [-228, 664], [-216, 684], [-203, 700], [-190, 714], [-181, 724]]);
const off = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
const reach = (x, z, lines) => { let e = 1e9; for (const l of lines) for (let i = 1; i < l.length; i++) e = Math.min(e, off(x, z, l[i - 1], l[i])); return e; };
const home = (t) => TOWNS.some((q) => q.id === t.id && q.x === t.x && q.z === t.z);
/** Điểm (x, z) nằm trong thành phố t. */
export const within = (t, x, z, d = PLANS[t.id].clear) => { const { A, B, edge } = PLANS[t.id]; return Math.abs(x - t.x) < A + 21 && Math.abs(z - t.z) < B + 21 && edge(x - t.x, z - t.z) < d; };
/** Điểm (u, w) tính từ tâm thành phố id nằm trên đường nối vào cổng, chừa mỗi bên d mét. */
export const onRoad = (id, u, w, d) => { const t = TOWNS.find((q) => q.id === id); return reach(u + t.x, w + t.z, LINES[id]) < d; };
/** Chỗ không để cây có sẵn đứng: trong thành phố, trên đường nối vào cổng. */
export const cleared = (t, x, z) => within(t, x, z) || (home(t) && LINES[t.id].some((l) => l.some((p, i) => i && Math.abs(p[0] - x) < 6 && Math.abs(p[1] - z) < 6 && off(x, z, l[i - 1], p) < 2.6)));

/** Bản đồ d (JSON) với đất, đồi, vật và chỗ ra quái dưới chân các thành phố T đã dọn đi. */
export function fitTowns(d, T = d.towns) {
  const inTown = (x, z) => T.some((t) => within(t, x, z)), a = d.terrain?.a, m = d.mesa ?? [], keep = (l, n, f) => { const o = []; for (let i = 0; i + n <= l.length; i += n) if (!inTown(...f(l, i))) for (let k = 0; k < n; k++) o.push(l[i + k]); return o; };
  const grid = (l, i) => [l[i] * CELL, l[i + 1] * CELL];
  const land = a ? keep(a, 6, grid) : null;
  // ngoài bờ biển có sẵn, đỉnh nào không ghi là biển khơi: nền thành phố ở đó phải ghi rõ là đất
  if (land) for (const t of T) { const { A, B } = PLANS[t.id]; for (let iz = Math.ceil((t.z - B - 21) / CELL); iz * CELL <= t.z + B + 21; iz++) for (let ix = Math.ceil((t.x - A - 21) / CELL); ix * CELL <= Math.min(COAST + CELL, t.x + A + 21); ix++) if (within(t, ix * CELL, iz * CELL)) land.push(ix, iz, 0, 0, -1, 0); }
  return { ...d, terrain: a ? { ...d.terrain, a: land } : d.terrain, mesa: keep(m, 4, grid), objects: (d.objects ?? []).filter((o) => !inTown(o.x, o.z)), spawns: (d.spawns ?? []).filter((s) => !inTown(s.x, s.z)) };
}
const read = (n) => BARE.map((_, i) => (Math.floor(n / 32 ** i) % 32) / 31), write = (p) => p.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0);
/** Bản đồ lưu trước khi có Sylvalen: đặt thành phố còn thiếu vào chỗ mặc định rồi nối đường. Người chơi đã tự dời Dawnlight thì giữ chỗ đó. `shore`: bờ biển còn phải dời. */
export function joinTowns(d) {
  const old = d.towns ?? [];
  if (TOWNS.every((t) => old.some((q) => q.id === t.id))) return d;
  d = fitTowns({ ...d, towns: TOWNS.map((t) => { const q = old.find((o) => o.id === t.id); return q && (q.x !== FIRST.x || q.z !== FIRST.z) ? q : { ...t }; }), shore: true });
  if (!d.terrain?.a) return d;
  const fresh = d.towns.filter(home), lines = fresh.flatMap((t) => LINES[t.id]), gone = fresh.flatMap((t) => OLD[t.id]);
  const a = d.terrain.a, v = new Map(), k = (x, z) => (z + 1000) * 4096 + x + 2048;
  for (let i = 0; i + 5 < a.length; i += 6) {
    const x = a[i] * CELL, z = a[i + 1] * CELL, c = read(a[i + 5]);
    if (c[1] && !a[i + 2] && a[i + 4] < 0) {
      // ngay ngoài chỗ xoá, đường cũ bóp vào cho vừa mép đường mới rồi rộng dần ra, nên chỗ nối không lòi góc
      const d = Math.min(1e9, ...gone.map((b) => Math.hypot(Math.max(0, b[0] - x, x - b[2]), Math.max(0, b[1] - z, z - b[3]))));
      if (!d) continue;
      if (d < 7) { c[1] = Math.min(c[1], cover(reach(x, z, lines), HALF + 0.05 + 0.02 * d * d)); if (c.every((q) => q < 0.02)) continue; v.set(k(a[i], a[i + 1]), [...a.slice(i, i + 5), write(c)]); continue; }
    }
    v.set(k(a[i], a[i + 1]), a.slice(i, i + 6));
  }
  lines.forEach((l) => {
    const seen = new Map();
    for (let i = 1; i < l.length; i++) {
      const [p, q] = [l[i - 1], l[i]], R = HALF + 1.6;
      for (let iz = Math.ceil((Math.min(p[1], q[1]) - R) / CELL); iz * CELL <= Math.max(p[1], q[1]) + R; iz++) for (let ix = Math.ceil((Math.min(p[0], q[0]) - R) / CELL); ix * CELL <= Math.max(p[0], q[0]) + R; ix++) {
        const e = off(ix * CELL, iz * CELL, p, q), n = k(ix, iz);
        if (e < R && !(seen.get(n)?.[2] <= e)) seen.set(n, [ix, iz, e]);
      }
    }
    for (const [n, [ix, iz, e]] of seen) {
      const c = cover(e, HALF + 0.16 * Math.sin(ix * 0.31 + iz * 0.17)), o = v.get(n) ?? [ix, iz, 0, 0, -1, 0];
      if (c > 0.02 && !o[2] && o[4] < 0) v.set(n, [...o.slice(0, 5), write(coat(read(o[5]), 1, c))]);
    }
  });
  return { ...d, terrain: { ...d.terrain, a: [...v.values()].flat() } };
}
