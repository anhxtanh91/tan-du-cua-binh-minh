// Thung lũng của Sylvalen: lòng thung bằng mặt biển, quanh phố là đồi leo từng tầng lên hai cốt đất, núi đá và rừng cổ thụ; ba con suối (sylvalen/streams.js) chảy qua phố.
// Chỉ có ba lối ra: đường đông sang Dawnlight, đường nam xuống Peacehaven, đường bắc lên Rừng Thiêng. highland.js gọi shape() khi nặn đất, settle.js gọi settleVale() trước đó.
import { STREAMS } from '../sylvalen/streams.js';
import { edge } from '../sylvalen/plan.js';
import { clamp, hash, noise, soft } from './field.js';
import { key } from './gridkey.js';
import { BARE, CELL, coat, cover } from './terrain.js';
import { curve, reach } from './turn.js';

/** Chỗ thung lũng được vẽ cho; người chơi dời thành phố đi nơi khác thì thôi không nặn. */
const X = -15, Z = -783, ROAD = 1;
export const inVale = (d) => !!d.towns?.some((t) => t.id === 'sylvalen' && Math.hypot(t.x - X, t.z - Z) < 4);
/** Cách vòng cổ thụ bao xa (m), âm là trong phố. */
export const off = (x, z) => edge(X - x, z - Z);
/** Rừng quanh thung lũng dày thêm bao nhiêu (wild.js). */
export const shade = (x, z) => { if (Math.abs(x - X) > 230 || Math.abs(z - Z) > 260) return 0; const e = off(x, z); return soft(14, 26, e) * (1 - soft(80, 120, e)); };
/** Bậc của đất ở (x, z), g: bậc vốn có, sea: cách biển bao xa. Mép từng bậc lượn ra lượn vào. */
export function shape(x, z, g, sea) {
  if (Math.abs(x - X) > 260 || Math.abs(z - Z) > 290) return g;
  const e = off(x, z), west = soft(70, 105, X - x), wall = clamp(0.5 + (e - 31 + 5 * west - 9 * (1 - west) * noise(x, z, 38, 95)) / (26 - 14 * west), 0, 2 - west), low = clamp((sea - 2) / (14 - 5 * west), 0, 9);      // phía biển hẹp: một luỹ sát phố
  return e < 20 ? 0 : Math.min(low, wall + (Math.max(g, 1) - wall) * soft(80, 135, e));
}
/** Suối theo toạ độ bản đồ, cùng dạng với COURSES. */
export const brooks = (d) => (inVale(d) ? STREAMS.map((l) => ({ l: l.map(([x, z, h]) => [X - x, Z + z, h, 22]) })) : []);

/** Núi đá quanh thung lũng: [x, z tính từ tâm phố, bán kính, cao]. */
const PEAKS = [[-78, -176, 24, 11], [-46, -194, 32, 12], [-12, -206, 22, 10], [134, -124, 26, 12], [150, -96, 18, 9], [102, 152, 26, 12], [78, 176, 22, 10], [-48, 178, 24, 11], [-86, 150, 26, 12]];
/** Lối mòn cụt cũ đâm vào rừng cổ thụ, con đường bắc nối cổng Rừng Thiêng với đường cái, đoạn đầu của đường đông và đường nam cho liền tới cổng. */
const STUB = [[76, 122], [115, 165], [142, 195], [150, 214]], PATHS = [[[0, -138], [2, -158], [22, -172], [50, -168], [80, -171], [92, -171]], [[108, 0], [122, 0], [136, -4], [150, -8]], [[0, 138], [1, 146], [2, 159]]].map((l) => curve(l.map(([x, z]) => [X + x, Z + z])));
const read = (n) => BARE.map((_, i) => (Math.floor(n / 32 ** i) % 32) / 31), write = (q) => q.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0);
/** d: bản đồ đã mở gói, đã có sông mới, chưa nặn cao thấp. */
export function settleVale(d) {
  if (!inVale(d)) return d;
  const at = new Map(), a = d.terrain?.a ?? [], stub = STUB.map(([x, z]) => [X + x, Z + z]);
  for (let i = 0; i + 5 < a.length; i += 6) {
    const e = a.slice(i, i + 6), x = e[0] * CELL, z = e[1] * CELL;
    if (e[4] < 0 && x > X + 60 && x < X + 165 && z > Z + 110 && z < Z + 218 && reach(x, z, [stub]) < 6) { e[5] = write(read(e[5]).map((v, m) => (m === ROAD ? 0 : v))); if (!e[2] && !e[3] && !e[5]) continue; }
    at.set(key(e[0], e[1]), e);
  }
  for (let iz = (Z - 185) / CELL; iz <= (Z + 165) / CELL; iz++) for (let ix = Math.floor((X - 10) / CELL); ix <= (X + 155) / CELL; ix++) {
    if (off(ix * CELL, iz * CELL) < 2) continue;
    const c = cover(reach(ix * CELL, iz * CELL, PATHS) + 0.25 * Math.sin(ix * 0.16 + iz * 0.09) + 0.15 * Math.sin(iz * 0.27 - ix * 0.19), 2.2), n = key(ix, iz), e = at.get(n) ?? [ix, iz, 0, 0, -1, 0];
    if (c > 0.02 && e[4] < 0 && read(e[5])[ROAD] < c) at.set(n, [ix, iz, e[2], e[3], -1, write(coat(read(e[5]), ROAD, c))]);
  }
  const rocks = PEAKS.map(([x, z, r, h]) => [X + x, Z + z, r, h]), clear = (o) => !rocks.some(([x, z, r]) => Math.hypot(o.x - x, o.z - z) < r + 2);
  return { ...d, terrain: { ...d.terrain, a: [...at.values()].flat() }, peaks: [...(d.peaks ?? []), ...rocks.flatMap((q) => [...q, 0])], objects: d.objects.filter(clear), spawns: (d.spawns ?? []).filter(clear) };
}
/** Cổ thụ và thông cao trên các thềm quanh thung lũng. relief đã nạp; road(x, z): cách đường, nước bao xa. */
export function grove(relief, road) {
  const out = [];
  for (let j = -52; j <= 52; j++) for (let i = -46; i <= 46; i++) {
    const h = (q) => hash(i, j, q + 960), x = X + i * 5 + (h(1) - 0.5) * 4, z = Z + j * 5 + (h(2) - 0.5) * 4, e = off(x, z);
    if (e < 21 || e > 92 || h(3) > 0.62 - 0.3 * soft(45, 92, e) || road(x, z) < 5 || PEAKS.some(([a, b, r]) => Math.hypot(X + a - x, Z + b - z) < r + 2)) continue;
    if ([[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([a, b]) => relief.steep(x + a, z + b))) continue;
    const old = h(4) < 0.3;
    out.push({ p: old ? `spr:hd2d/octo/elder_${Math.floor(h(5) * 3)}.png` : `spr:hd2d/octo/pine_${1 + Math.floor(h(5) * 3)}.png`, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, g: 0, dy: 0, r: 0, s: Math.round((old ? 0.75 + 0.35 * h(6) : 1.2 + 0.55 * h(6)) * 100) / 100 });
  }
  return out;
}
