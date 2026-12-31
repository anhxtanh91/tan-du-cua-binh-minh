// Phần bản đồ JSON (đất tô, đồi, vật người chơi đặt) nằm trong làng Peacehaven, lật trái phải theo làng.
import { MIRROR, flipX } from './flip.js';
import { BARE, CELL, coat, key } from './terrain.js';

/** Bờ suối phía đông nam đứng yên. */
const bank = (x, z) => x < -4 && z > 13;

/** Bản đồ JSON vẽ hồi làng chưa lật (chưa có `village`): đất tô, đồi và vật người chơi đặt trong làng lật theo; nối lại đường làng với cầu phía nam và đường sang rừng. */
export function flipLand(d) {
  const v = new Map(), a = d.terrain?.a ?? [], moved = [], N = MIRROR / CELL;
  for (let i = 0; i + 5 < a.length; i += 6) {
    const x = a[i] * CELL, z = a[i + 1] * CELL, dry = a[i + 4] < 0 && !a[i + 2], e = a.slice(i, i + 6);
    const link = x > 41 && z > 12 && z < 22;                // đoạn nối ra đường cái phía tây đứng yên
    if (link && x < 51 && dry) continue;
    if (dry && !link && x > -24 && x < 60 && z > -41 && z < 36 && !bank(x, z)) moved.push(e);
    else if (dry && z >= 36 && z < 52.5 && x > 5 && x < 26) continue;      // lối ra cầu và lối nghĩa trang cũ: vẽ lại bên dưới
    else v.set(key(e[0], e[1]), e);
  }
  for (const e of moved) { const w = v.get(key(N - e[0], e[1])); if (!w || (w[4] < 0 && !w[2])) v.set(key(N - e[0], e[1]), [N - e[0], ...e.slice(1)]); }
  if (d.terrain) for (const [line, r] of LANES) for (let i = 1; i < line.length; i++) pave(v, line[i - 1], line[i], r);
  const mine = (o) => o.x > -20 && o.x < 60 && o.z > -41 && o.z < 47 && !bank(o.x, o.z), turn = (o) => (mine(o) ? { ...o, x: flipX(o.x), ...(o.r ? { r: (360 - o.r) % 360 } : {}) } : o), mesa = d.mesa ? [] : undefined;
  for (let i = 0; i + 3 < (d.mesa?.length ?? 0); i += 4) { const x = d.mesa[i] * CELL, z = d.mesa[i + 1] * CELL; mesa.push(mine({ x, z }) && x > -2 && z > -28 ? N - 1 - d.mesa[i] : d.mesa[i], ...d.mesa.slice(i + 1, i + 4)); }
  return { ...d, village: 1, mesa, terrain: d.terrain && { ...d.terrain, a: [...v.values()].flat() }, objects: (d.objects ?? []).map(turn), spawns: (d.spawns ?? []).map(turn) };
}
/** Đường nối vẽ thêm: [các điểm, nửa bề rộng]. */
const LANES = [
  [[[28.4, 41], [26.5, 43.6], [22.5, 46.8], [17, 49.6], [13, 52.6], [11.4, 56]], 1.8],
  [[[15, 37], [15, 43], [15.6, 49.6]], 1.4],
  [[[60, 0], [64, -0.4]], 1.5],
  [[[-12.4, -4], [-15.5, -1.6], [-20, -0.6], [-26, -0.2]], 1.5],
];
const UNFLIP_LANES = [
  [[[36, 0.5], [58, -0.5]], 1.6],
  [[[-12.4, -3.5], [-26.5, -0.2]], 1.5],
];
/** Hoàn nguyên phần làng Peacehaven của bản đồ JSON đã từng lật (`village === 1`) về lại toạ độ gốc để vị trí nhà cửa trong làng không đổi khi bỏ soi gương toàn bản đồ. */
export function unflipLand(d) {
  const v = new Map(), a = d.terrain?.a ?? [], moved = [], N = MIRROR / CELL;
  for (let i = 0; i + 5 < a.length; i += 6) {
    const x = a[i] * CELL, z = a[i + 1] * CELL, dry = a[i + 4] < 0 && !a[i + 2], e = a.slice(i, i + 6);
    const link = x > 41 && z > 12 && z < 22;
    if (dry && !link && x > -24 && x < 60 && z > -41 && z < 36 && !bank(x, z)) {
      moved.push(e);
      v.set(key(e[0], e[1]), [e[0], e[1], e[2], e[3], -1, 0]);
    } else v.set(key(e[0], e[1]), e);
  }
  for (const e of moved) { const w = v.get(key(N - e[0], e[1])); if (!w || (w[4] < 0 && !w[2])) v.set(key(N - e[0], e[1]), [N - e[0], ...e.slice(1)]); }
  if (d.terrain) for (const [line, r] of UNFLIP_LANES) for (let i = 1; i < line.length; i++) pave(v, line[i - 1], line[i], r);
  const mine = (o) => o.x > -20 && o.x < 60 && o.z > -41 && o.z < 47 && !bank(o.x, o.z);
  const turn = (o) => (mine(o) ? { ...o, x: MIRROR - o.x, ...(o.r ? { r: (360 - o.r) % 360 } : {}) } : o);
  const mesa = d.mesa ? [] : undefined;
  for (let i = 0; i + 3 < (d.mesa?.length ?? 0); i += 4) {
    const x = d.mesa[i] * CELL, z = d.mesa[i + 1] * CELL;
    const rx = MIRROR - x;
    const hit = !bank(rx, z) && rx > -2 && rx < 60 && x > -24 && x < 40 && z > -28 && z < 47;
    mesa.push(hit ? N - 1 - d.mesa[i] : d.mesa[i], ...d.mesa.slice(i + 1, i + 4));
  }
  return { ...d, village: 2, mesa, terrain: d.terrain && { ...d.terrain, a: [...v.values()].flat() }, objects: (d.objects ?? []).map(turn), spawns: (d.spawns ?? []).map(turn) };
}
const code = (p) => p.reduce((n, q, i) => n + Math.round(q * 31) * 32 ** i, 0), decode = (n) => BARE.map((_, i) => (Math.floor(n / 32 ** i) % 32) / 31);
function pave(v, p, q, r) {
  const R = r + 1, dx = q[0] - p[0], dz = q[1] - p[1], len = dx * dx + dz * dz;
  for (let iz = Math.ceil((Math.min(p[1], q[1]) - R) / CELL); iz * CELL <= Math.max(p[1], q[1]) + R; iz++) for (let ix = Math.ceil((Math.min(p[0], q[0]) - R) / CELL); ix * CELL <= Math.max(p[0], q[0]) + R; ix++) {
    const x = ix * CELL, z = iz * CELL, t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / len)), e = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t), c = Math.min(1, Math.max(0, 0.5 + (r - e) / 1.4)), k = key(ix, iz), was = v.get(k);
    if (c < 0.02 || (was && (was[4] >= 0 || was[2]))) continue;
    v.set(k, [ix, iz, 0, was?.[3] ?? 0, -1, code(coat(was ? decode(was[5]) : BARE, 1, c))]);
  }
}
