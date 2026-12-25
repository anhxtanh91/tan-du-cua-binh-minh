// Lấn biển: dời bờ biển phía tây ra theo một đường cong, để chỗ đất sau bờ đủ rộng cho một thành phố.
import { BARE, CELL, WATER, cover } from './terrain.js';
import { COAST, LAND } from './frontier.js';
import { FAR, shapeSea } from './sea.js';

/** line: các điểm của bờ mới, đi từ bắc xuống nam, hai đầu nằm trên bờ cũ. Phía đông của đường này thành đất, phía tây có bãi cát dốc xuống biển như mọi bờ khác. */
export function reclaim(T, line) {
  const z0 = line[0][1], z1 = line[line.length - 1][1], xs = line.map((p) => p[0]), x0 = Math.min(...xs) - FAR - 2, x1 = Math.max(...xs) + 24;
  /** Khoảng cách tới bờ mới, dương là phía biển. */
  const side = (x, z) => {
    let best = 1e9, s = 1;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), e = Math.hypot(ax + dx * t - x, az + dz * t - z);
      if (e < best) { best = e; s = (x - ax) * dz - (z - az) * dx > 0 ? -1 : 1; }
    }
    return best * s;
  };
  for (let iz = Math.ceil(z0 / CELL); iz * CELL <= z1; iz++) for (let ix = Math.ceil(x0 / CELL); ix * CELL <= x1; ix++) {
    const e = T.v.get(ix + 2048 + (iz + 2400) * 4096);
    if (!e || (e.q === undefined && !(e.p[3] > 0))) continue;
    const s = side(ix * CELL, iz * CELL), end = Math.min(1, Math.min(iz * CELL - z0, z1 - iz * CELL) / 26), wide = 9 * (1 - end) ** 2;      // gần hai đầu bãi cát thu dần cho khớp bãi cũ
    const p = e.p.map((v, i) => (i === 3 ? Math.min(v, 1 - cover(s + wide, 0)) : v));
    if (s > 0) { if (e.q !== undefined && s < FAR + 1) T.set(ix, iz, { ...e, q: Math.min(e.q, s), p }); continue; }
    if (e.q === undefined) { T.set(ix, iz, { ...e, p }); continue; }
    // ngoài cột COAST không có mặt đất gốc nên đỉnh nào cũng phải ghi lại; phía trong thì trả về cỏ có sẵn
    T.set(ix, iz, ix * CELL <= COAST + CELL || p[3] > 0.02 || T.native.has(ix + 2048 + (iz + 2400) * 4096) ? { d: 0, b: 0, w: false, s: WATER, p: BARE.map((_, i) => p[i] * (i === 3 ? 1 : 0)) } : null);
  }
  shapeSea(T, [Math.floor(x0 / CELL), Math.floor(z0 / CELL), Math.ceil(x1 / CELL), Math.ceil(z1 / CELL)], CELL, (ix) => ix * CELL < LAND.x0);
  T.flush();
}
