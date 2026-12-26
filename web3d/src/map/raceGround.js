// Các trường đua và khu chuồng ngựa: đường đất, rào, khán đài, chuồng đặt lên bản đồ một lần (khoá JSON `race`), sau đó là đất, vật bình thường, sửa xoá được bằng F2.
// Hình đường chạy nằm trong horse/data.js TRACKS; sân nào có `yard` thì được dựng rào, khán đài và một lối đất nối ra con đường gần nhất.
import { BARE, CELL, coat, cover, key } from './terrain.js';
import { within } from './towns.js';
import { curve, reach } from './turn.js';
import { courseOf } from '../horse/course.js';
import { STABLES, TRACKS, byStable, inYard } from '../horse/data.js';

const ROAD = 1, DEG = 180 / Math.PI, YARDS = TRACKS.filter((t) => t.yard), WOODS = TRACKS.find((t) => t.id === 'rung');
/** Tâm và bán kính để gọi tên vùng. */
export const GROUNDS = TRACKS.map(({ name, yard: y }) => (y ? { name, x: y.x + 8, z: y.z, r: y.a + 14 } : { name, x: 80, z: -1028, r: 88 }));
/** Chỗ cắm cọc gỗ của mỗi trường đua. */
export const SIGNS = TRACKS.map(({ w, name, yard: y }) => [w, name, ...(y ? [y.gate[0] + 10.4, y.gate[1] + 18.4] : [170, -1030]), 4]);
/** Độ phủ từng chất đất, gói trong một số như JSON bản đồ. */
const read = (n) => (n ? BARE.map((_, i) => (Math.floor(n / 32 ** i) % 32) / 31) : BARE), write = (p) => p.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0);

/** Đồ của một khu chuồng ngựa có tâm (x, z): chuồng bên phải, bãi quây bên trái, biển móng ngựa quay ra đường. [[tên, x, z, góc]] */
const stableKit = (x, z) => [
  ['chuồng ngựa', x - 4.6, z - 3.9], ['biển chuồng ngựa', x - 9, z + 4.2, 8], ['rào đua 8', x + 6.4, z - 6], ['rào đua 8', x + 6.4, z + 2], ['rào đua 8', x + 2.4, z - 2, 90], ['rào đua 8', x + 10.4, z - 2, 90],
  ['máng nước', x + 7.4, z - 4.8], ['cỏ khô', x - 8.6, z + 0.6, 14], ['chồng thùng', x + 1.2, z + 3], ['đuốc', x - 6.6, z + 4.6], ['đuốc', x + 1.4, z + 5],
];
/** Đồ cạnh lối vào trường đua. */
const yardKit = ({ gate: [x, z], in: s = 0 }) => [['chuồng ngựa', 15 - s, -10], ['máng nước', 5, -6], ['cỏ khô', 21 - s, -3, 12], ['xe bò', 22.5 - 2 * s, 5, -8], ['chồng thùng', 13, -0.6], ['bàn ăn', 5.4, -13, 8], ['đuốc', 3, 6.4], ['đuốc', 12, 11], ['đuốc', 10.5, -3]].map(([p, u, v, r]) => [p, x + u, z + v, r]);
/** Khoá `race` bây giờ. Bản đồ lưu ở số 1 có hai khu chuồng và một góc sân đua nằm đè lên đường: gỡ đúng những chỗ đó rồi dựng lại, còn lại không đụng tới. */
export const RACE = 2;
/** Chỗ cũ của số 1: tâm khu chuồng, lối đất nối ra đường; stay: chuồng ở nguyên, chỉ vẽ lại lối. */
const WAS = [
  { id: 'peacehaven', at: [58.5, -55], l: [[54.1, -56], [55, -52.4], [54.9, -50.4], [56.6, -48.7], [60.1, -47.7], [64.2, -46.7], [67, -46]] },
  { id: 'bengio', at: [-58, -157], l: [[-62.4, -158], [-61.5, -154.4], [-60.9, -150.8], [-59.4, -153.8], [-58.3, -157.1], [-57.3, -163.4], [-57.5, -170]] },
  { id: 'lua', stay: true, at: [408, 62], l: [[403.6, 61], [404.5, 64.6], [405.2, 68.1], [406.5, 62.6], [406.8, 59.8], [406, 54.2], [405.5, 51.5]] },
];
/** Gỡ đồ và nét đất của số 1 ở các chỗ trên; mặt đất lấy lại theo bản đồ kèm game (base). */
function unsettle(d, base) {
  const { yard } = YARDS.find((t) => t.yard.in), old = new Map(), a = [], from = d.terrain?.a ?? [], first = base?.terrain?.a ?? [];
  const gone = [...WAS.filter((q) => !q.stay).flatMap((q) => stableKit(...q.at)), ...yardKit({ gate: yard.gate }).filter(([p]) => ['chuồng ngựa', 'cỏ khô', 'xe bò'].includes(p))];
  const mine = (x, z) => WAS.some(({ at: [u, v], l }) => Math.abs(x - u) < 20 && Math.abs(z - v) < 20 && (Math.hypot(x - u + 4, z - v - 1) < 6.6 || Math.hypot(x - u - 6.4, z - v + 2) < 5 || reach(x, z, [l]) < 3));
  for (let i = 0; i + 5 < first.length; i += 6) if (mine(first[i] * CELL, first[i + 1] * CELL)) old.set(key(first[i], first[i + 1]), first[i + 5]);
  for (let i = 0; i + 5 < from.length; i += 6) {
    let soil = from[i + 5];
    if (soil && mine(from[i] * CELL, from[i + 1] * CELL) && read(soil).every((v, m) => m === ROAD || v < 0.02)) { soil = old.get(key(from[i], from[i + 1])) ?? 0; if (!soil && !from[i + 2] && from[i + 4] < 0) continue; }
    a.push(from[i], from[i + 1], from[i + 2], from[i + 3], from[i + 4], soil);
  }
  return { ...d, terrain: { ...d.terrain, a }, objects: (d.objects ?? []).filter((o) => !gone.some(([p, x, z]) => o.p === `xây:${p}` && Math.hypot(o.x - x, o.z - z) < 0.3)) };
}

/** Dựng sân đua và chuồng ngựa lên bản đồ d chưa có, hoặc có bản cũ (số 1). base: bản đồ kèm game, chưa dựng gì. */
export function settleRace(d, base) {
  const again = d.race === 1, moved = (id) => !again || WAS.some((q) => q.id === id && !q.stay);
  if (again) d = unsettle(d, base);
  const a = [...(d.terrain?.a ?? [])], objects = [...(d.objects ?? [])], inTown = (x, z, r) => (d.towns ?? []).some((t) => within(t, x, z, r));
  const near = (x, z) => GROUNDS.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + 290) || STABLES.some((q) => Math.hypot(x - q.x, z - q.z) < 60), was = new Map(), busy = new Set(), cell = (x, z) => Math.floor(z) * 8192 + Math.floor(x);
  for (let i = 0; i + 5 < a.length; i += 6) { const x = a[i] * CELL, z = a[i + 1] * CELL; if (near(x, z)) { was.set(key(a[i], a[i + 1]), i); if (a[i + 2] || a[i + 4] >= 0) busy.add(cell(x, z)); } }
  for (const o of objects) if (near(o.x, o.z)) for (let q = -1; q <= 1; q++) for (let s = -1; s <= 1; s++) busy.add(cell(o.x + q, o.z + s));
  const free = (x, z, w = 1) => { for (let q = -w; q <= w; q++) for (let s = -w; s <= w; s++) if (busy.has(cell(x + q, z + s))) return false; return !inTown(x, z, w + 4); };
  const add = (p, x, z, r = 0, s = 1, more) => { if (free(x, z) && !(more?.w && objects.some((o) => o.w === more.w))) objects.push({ p: p.includes('/') ? p : `xây:${p}`, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, g: 0, dy: 0, r: Math.round(r * 10) / 10, s, ...more }); };

  // ---------------------------------------------------------------- đất: đường chạy, sân ghi danh, lối nối ra đường cái
  /** Từ sân ghi danh của trường đua ra tới mặt đường gần nhất. */
  const link = ({ yard: { gate: [x, z], x: cx, road } }) => join([[x + 3, z], [x + 10, z + 7], [x + 13, z + 15], [x + 14, z + 21]], road, 260, (u, v) => !inYard(u, v, 12) && u > cx);
  /** Nối lối l từ điểm cuối ra mặt đường gần nhất trong vòng `far` mét mà ok(x, z). */
  const join = (l, road, far, ok) => {
    const from = l[l.length - 1]; let best = road, m = road ? Math.hypot(road[0] - from[0], road[1] - from[1]) : far;
    for (let i = 0; !road && i + 5 < a.length; i += 6) { if (!a[i + 5]) continue; const u = a[i] * CELL, v = a[i + 1] * CELL, d = Math.hypot(u - from[0], v - from[1]); if (d < m && ok(u, v) && read(a[i + 5])[ROAD] > 0.75) { m = d; best = [u, v]; } }
    if (!best) return l;
    const dx = best[0] - from[0], dz = best[1] - from[1], n = Math.max(1, Math.round(m / 26)), mid = Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, w = (i % 2 ? -1 : 1) * Math.min(5, m * 0.08); return [from[0] + dx * t - (dz / m) * w, from[1] + dz * t + (dx / m) * w]; });
    return [...l, ...(m > 12 ? mid : []), best];
  };
  const loop = (t) => { const l = courseOf(t).pts.map((p) => [p.x, p.z]); return [...l, l[0]]; };
  const lanes = [...YARDS.flatMap((t) => [[t.half + 0.5, loop(t)], [2, curve(link(t))]]), [WOODS.half, loop(WOODS)], [2, curve([[WOODS.l[0][0] + 1, WOODS.l[0][1]], [160, -1026], [168, -1034], [176, -1048], [178, -1062]])], ...STABLES.map(({ x, z }) => [1.6, curve(join([[x - 4.4, z - 1], [x - 3.4, z + 3], [x - 2.6, z + 6]], null, 70, (u, v) => v > z + 8 && !byStable(u, v, 1)))])];
  const soil = new Map(), wave = (x, z) => 0.2 * Math.sin(x * 0.31 + z * 0.17) + 0.12 * Math.sin(z * 0.53 - x * 0.37);
  const paint = (x0, z0, x1, z1, f) => { for (let iz = Math.ceil(z0 / CELL); iz * CELL <= z1; iz++) for (let ix = Math.ceil(x0 / CELL); ix * CELL <= x1; ix++) { const c = f(ix * CELL, iz * CELL), n = key(ix, iz); if (c > 0.02 && !(soil.get(n)?.[2] >= c)) soil.set(n, [ix, iz, c]); } };
  for (const [r, l] of lanes) for (let i = 1; i < l.length; i++) {
    const [p, q] = [l[i - 1], l[i]], g = r + 2;
    paint(Math.min(p[0], q[0]) - g, Math.min(p[1], q[1]) - g, Math.max(p[0], q[0]) + g, Math.max(p[1], q[1]) + g, (x, z) => cover(reach(x, z, [[p, q]]) + wave(x, z), r));
  }
  for (const [x, z, r] of [[161, -1026, 7], ...YARDS.flatMap(({ yard: { gate: [x, z] } }) => [[x + 8, z + 5, 8], [x + 8, z - 15, 7]]), ...STABLES.flatMap(({ x, z }) => [[x - 4, z + 1, 5], [x + 6.4, z - 2, 3.6]])]) paint(x - r - 2, z - r - 2, x + r + 2, z + r + 2, (u, v) => { const t = Math.atan2(v - z, u - x); return cover(Math.hypot(u - x, v - z), r * (1 + 0.09 * Math.sin(3 * t + x) + 0.05 * Math.sin(7 * t))); });

  // ---------------------------------------------------------------- mỗi sân: rào hai bên chừa lối vào, khán đài phía bắc, cổng và vạch đích, cờ, chuồng ngựa
  for (const t of again ? [] : YARDS) {
    const { half, yard: { x: X, z: Z, b, gate: [gx, gz] } } = t, C = courseOf(t), top = Z - b, N = top - half - 4.6;
    for (const side of [1, -1]) {
      const l = C.pts.map((p) => [p.x + p.tz * side * (half + 0.9), p.z - p.tx * side * (half + 0.9)]), n = l.length, len = (i, j) => Math.hypot(l[j % n][0] - l[i][0], l[j % n][1] - l[i][1]);
      for (let i = 0; i < n;) {
        let j = i + 1; while (j < n && len(i, j) < 7.2) j++;
        const [p, q] = [l[i], l[j % n]], bend = Math.abs((l[(i + j) >> 1][0] - p[0]) * (q[1] - p[1]) - (l[(i + j) >> 1][1] - p[1]) * (q[0] - p[0])) / (len(i, j) || 1);
        if (bend > 0.12 || len(i, j) < 7) { j = i + 1; while (j < n && len(i, j) < 3.4) j++; }
        const w = len(i, j), e = l[j % n], x = (p[0] + e[0]) / 2, z = (p[1] + e[1]) / 2, big = w > 6;
        if (!(side === 1 && x > X && Math.abs(z - gz) < 3.4 && Math.abs(x - gx) < half + 5)) add(big ? 'rào đua 8' : 'rào đua 4', x, z, Math.atan2(p[1] - e[1], e[0] - p[0]) * DEG, Math.round((w / (big ? 8 : 4)) * 100) / 100);
        i = j;
      }
    }
    for (const x of [-22, -7.4, 7.4, 22]) add('khán đài', X + x, N);
    add('cổng đua', X, top, 90); add('vạch đích', X, top, 90);
    for (const x of [-38, -30, 30, 38]) add('cột cờ đua', X + x, N + 2.6); for (const x of [-26, -13, 13, 26]) add('cột cờ đua', X + x, top + half + 2.4);
  }
  for (const { yard } of YARDS) if (!again || yard.in) for (const q of yardKit(yard)) add(...q);
  for (const { id, x, z } of STABLES) if (moved(id)) for (const q of stableKit(x, z)) add(...q);
  if (!again) {
    for (const [w, , x, z] of SIGNS) add('biển gỗ', x, z, 0, 1, { w });
    // vòng rừng: cổng hẹp ở vạch xuất phát, lều và lửa trại chỗ ghi danh
    add('cổng đua hẹp', ...WOODS.l[0], 0); add('lều lính', 164.6, -1020, -20); add('lửa trại', 161.4, -1023.6); add('chồng hòm', 166.6, -1025); add('đuốc', 156.6, -1023.4);
    add('spr:env/log.png', 163.6, -1025.4); add('spr:env/weapon_rack.png', 161.4, -1018.4);
  }

  // ---------------------------------------------------------------- ghi đất: chỉ phủ lên đất trống, cỏ và đường có sẵn
  for (const [n, [ix, iz, c]] of soil) {
    const i = was.get(n);
    if (i === undefined) a.push(ix, iz, 0, 0, -1, write(coat(BARE, ROAD, c)));
    else if (!a[i + 2] && a[i + 4] < 0) { const p = read(a[i + 5]); if (p.every((v, m) => m <= ROAD || v < 0.02) && c > p[ROAD]) a[i + 5] = write(coat(p, ROAD, c)); }
  }
  // quái thường không đứng trong trường đua, cạnh chuồng ngựa
  const spawns = (d.spawns ?? []).filter((q) => q.l || !inYard(q.x, q.z, 14) && !byStable(q.x, q.z, 14));
  return { ...d, race: RACE, terrain: { ...d.terrain, a }, objects, spawns };
}
