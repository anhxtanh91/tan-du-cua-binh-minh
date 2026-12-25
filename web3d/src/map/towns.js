// Thành phố nằm trong bản đồ lớn: vị trí ghi ở khoá `towns` của JSON bản đồ [{id, x, z}], x và z là tâm thành phố.
// File này chỉ lo dữ liệu bản đồ (dọn chỗ, nối đường); dựng hình là map/townsite.js.
import { BARE, CELL, coat, cover } from './terrain.js';
import { A, B, edge } from '../dawnlight/plan.js';

/** Chỗ đứng mặc định: vòng tròn người chơi tô trên bản đồ ngày 25-12. */
export const TOWNS = [{ id: 'dawnlight', x: 22, z: 192 }];
export const NAMES = { dawnlight: 'Trấn Dawnlight' };
const CLEAR = 3.4;                           // dọn đất, cây tới cách hàng rào chừng này
/** Đường nối bốn cổng vào những con đường có sẵn; chỉ vẽ khi thành phố đứng ở chỗ mặc định. */
const ROADS = [
  [[10.2, 66.5], [9.8, 71], [12, 75.6], [17.4, 79], [21, 84], [22, 92], [22, 104]],
  [[-66.2, 95], [-67.7, 102], [-65.6, 108], [-57, 110], [-42, 105], [-24, 97], [-6, 88.6], [8, 82], [18, 79.6]],
  [[-115, 194], [-110, 195.7], [-104, 196.4], [-98, 194.8], [-92, 192.6], [-86, 192]],
  [[22, 280], [21, 287], [14, 294], [3, 299], [-8, 302.4], [-17.5, 308], [-23.8, 314], [-30.3, 320]],
  [[22, 281], [23.6, 288], [30, 293], [40, 295.6], [50, 298], [59.5, 302.2], [69.3, 308], [76, 311]],
  [[128, 192], [135, 192.6], [141, 197], [148, 205.4], [157, 211], [165, 216], [170, 223], [172.6, 229], [174.2, 233]],
];
/** Khúc đường cũ không còn dẫn tới đâu: [x0, z0, x1, z1], xoá trước khi vẽ đường mới. */
const OLD = [[4, 72, 12, 100], [-12, 100, 12, 124], [-92, 103.5, -18, 134], [-103, 189, -84, 200], [-13, 270, 57, 300.5], [166, 196, 178, 222]];
const HALF = 1.85, NARROW = { 1: 0.95 };      // con đường mòn từ rừng ra chỉ hẹp chừng ấy, rộng dần khi tới gần trấn

const curve = (l) => {
  const out = [], at = (i) => l[Math.min(l.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < l.length; i++) for (let s = 0; s < 10; s++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], t = s / 10, f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); out.push([f(0), f(1)]); }
  out.push(l[l.length - 1]);
  return out;
};
const LINES = ROADS.map(curve);
const off = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
const reach = (x, z) => { let e = 1e9; for (const l of LINES) for (let i = 1; i < l.length; i++) e = Math.min(e, off(x, z, l[i - 1], l[i])); return e; };
const home = (t) => TOWNS.some((q) => q.id === t.id && q.x === t.x && q.z === t.z);
/** Điểm (x, z) nằm trong thành phố t. */
export const within = (t, x, z, d = CLEAR) => Math.abs(x - t.x) < A + 12 && Math.abs(z - t.z) < B + 12 && edge(x - t.x, z - t.z) < d;
/** Chỗ không để cây có sẵn đứng: trong thành phố, trạm gác trước cổng bắc, trên đường nối vào cổng. */
export const cleared = (t, x, z) => within(t, x, z) || (Math.abs(x - t.x) < 9 && z - t.z > -B - 27 && z < t.z - B) || (home(t) && LINES.some((l) => l.some((p, i) => i && Math.abs(p[0] - x) < 6 && Math.abs(p[1] - z) < 6 && off(x, z, l[i - 1], p) < 2.6)));

/** Bản đồ d (JSON) với đất, đồi, vật và chỗ ra quái dưới chân các thành phố đã dọn đi. */
export function fitTowns(d) {
  const T = d.towns, inTown = (x, z) => T.some((t) => within(t, x, z)), a = d.terrain?.a, m = d.mesa ?? [], keep = (l, n, f) => { const o = []; for (let i = 0; i + n <= l.length; i += n) if (!inTown(...f(l, i))) for (let k = 0; k < n; k++) o.push(l[i + k]); return o; };
  const grid = (l, i) => [l[i] * CELL, l[i + 1] * CELL];
  return { ...d, terrain: a ? { ...d.terrain, a: keep(a, 6, grid) } : d.terrain, mesa: keep(m, 4, grid), objects: (d.objects ?? []).filter((o) => !inTown(o.x, o.z)), spawns: (d.spawns ?? []).filter((s) => !inTown(s.x, s.z)) };
}
const read = (n) => BARE.map((_, i) => (Math.floor(n / 32 ** i) % 32) / 31), write = (p) => p.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0);
/** Bản đồ chưa có thành phố nào: đặt vào chỗ mặc định rồi nối đường. Bản đã có khoá `towns` thì giữ nguyên. */
export function joinTowns(d) {
  if (d.towns) return d;
  d = fitTowns({ ...d, towns: TOWNS.map((t) => ({ ...t })) });
  if (!d.terrain?.a) return d;
  const a = d.terrain.a, v = new Map(), k = (x, z) => (z + 1000) * 4096 + x + 2048;
  for (let i = 0; i + 5 < a.length; i += 6) {
    const x = a[i] * CELL, z = a[i + 1] * CELL, c = read(a[i + 5]);
    if (c[1] && !a[i + 2] && a[i + 4] < 0) {
      // ngay ngoài chỗ xoá, đường cũ bóp vào cho vừa mép đường mới rồi rộng dần ra, nên chỗ nối không lòi góc
      const d = Math.min(...OLD.map((b) => Math.hypot(Math.max(0, b[0] - x, x - b[2]), Math.max(0, b[1] - z, z - b[3]))));
      if (!d) continue;
      if (d < 7) { c[1] = Math.min(c[1], cover(reach(x, z), HALF + 0.05 + 0.02 * d * d)); if (c.every((q) => q < 0.02)) continue; v.set(k(a[i], a[i + 1]), [...a.slice(i, i + 5), write(c)]); continue; }
    }
    v.set(k(a[i], a[i + 1]), a.slice(i, i + 6));
  }
  LINES.forEach((l, n0) => {
    const w0 = NARROW[n0] ?? HALF, seen = new Map();
    for (let i = 1; i < l.length; i++) {
      const [p, q] = [l[i - 1], l[i]], R = HALF + 1.6;
      for (let iz = Math.ceil((Math.min(p[1], q[1]) - R) / CELL); iz * CELL <= Math.max(p[1], q[1]) + R; iz++) for (let ix = Math.ceil((Math.min(p[0], q[0]) - R) / CELL); ix * CELL <= Math.max(p[0], q[0]) + R; ix++) {
        const e = off(ix * CELL, iz * CELL, p, q), n = k(ix, iz);
        if (e < R && !(seen.get(n)?.[2] <= e)) seen.set(n, [ix, iz, e]);
      }
    }
    for (const [n, [ix, iz, e]] of seen) {
      const c = cover(e, Math.min(HALF, w0 + Math.max(0, Math.hypot(ix * CELL - l[0][0], iz * CELL - l[0][1]) - 6) / 14) + 0.16 * Math.sin(ix * 0.31 + iz * 0.17)), o = v.get(n) ?? [ix, iz, 0, 0, -1, 0];
      if (c > 0.02 && !o[2] && o[4] < 0) v.set(n, [...o.slice(0, 5), write(coat(read(o[5]), 1, c))]);
    }
  });
  return { ...d, terrain: { ...d.terrain, a: [...v.values()].flat() } };
}
