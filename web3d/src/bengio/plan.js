// Mặt bằng làng chài Bến Thuyền Gió: các sàn tre nhiều tầng đứng trên cọc ngoài vịnh, nối nhau bằng cầu ván và thang gỗ, đi vào từ bãi cát phía tây nam.
// Toạ độ riêng của làng: +x là đông, +z là nam, mặt đất ở y = 0, mặt biển ở -SEA. Gốc nằm ngoài nước, đảo cọ và thuyền rải quanh.
import { CELL, G, planKit } from '../city/kit.js';
import { BEACH, FAR, SEA, seaBed } from '../map/sea.js';

export { SEA };
export const A = 66, B = 54;
export const WORLD = { x0: -90, x1: 90, z0: -80, z1: 90 };
const NX = (WORLD.x1 - WORLD.x0) / CELL, NZ = (WORLD.z1 - WORLD.z0) / CELL, PI = Math.PI, HALF = PI / 2;
export const TERRACES = [];
/** Cách mép làng (elip A x B) bao nhiêu mét, âm là ở trong. */
export const edge = (x, z) => { const f = Math.hypot(x / A, z / B); return f < 1e-6 ? -B : (f * (f - 1)) / Math.hypot(x / (A * A), z / (B * B)); };

/** Bờ biển từ tây bắc xuống đông nam, trùng với bờ có sẵn của bản đồ lớn ở chỗ làng đứng. */
const SHORE = [[-72, -90], [-64, -34], [-62, -11], [-58, 3.5], [-54, 10.5], [-46, 15.5], [-38, 19.5], [-30, 25], [-22, 30], [-14, 33.5], [-6, 37], [2, 41], [10, 45.5], [18, 50.5], [22, 54.5], [26, 59], [30, 73.5], [36, 100]];
/** Khoảng cách tới bờ, dương là phía biển. */
export function shore(x, z) {
  let best = 1e9, s = 1;
  for (let i = 1; i < SHORE.length; i++) {
    const [ax, az] = SHORE[i - 1], [bx, bz] = SHORE[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), e = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (e < best) { best = e; s = (x - ax) * dz - (z - az) * dx > 0 ? 1 : -1; }
  }
  return best * s;
}
const WADE = BEACH - 0.25;                   // mép nước: lội tới đây là hết
/** Bãi cát dốc xuống đáy biển. */
export const level = (x, z) => { const s = shore(x, z); return s <= 0 ? 0 : -seaBed(Math.min(FAR, s)); };

// ------------------------------------------------------------ các sàn
/** Bốn bậc cao: bến sát nước, sàn dưới ngang mặt đất, sàn giữa, sàn trên. */
const L = -0.62, M = 0.1, H = 1.4, T = 2.7;
/** [tên, x0, z0, x1, z1, cao, khu] */
export const DECKS = [
  ['cổng ván', -12.6, 23.4, -7.4, 27.8, M, 'chợ'], ['chợ', -9.5, 4, 9.5, 16, M, 'chợ'], ['bến chợ', 0.5, 17.2, 10.5, 23.8, L, 'bến'],
  ['giữa', -8, -11.2, 10, 2.2, H, 'giữa'], ['trưởng làng', -8.5, -25, 8.5, -13, T, 'trên'], ['bắc', -14.5, -44, -1.5, -32.5, T, 'trên'], ['hải đồ', 7, -45, 19, -34.5, T, 'trên'],
  ['đông', 21, 3, 35, 15, M, 'đông'], ['đông giữa', 21.5, -11.3, 36.5, 1.2, H, 'đông'], ['đông trên', 23.5, -24.1, 36.5, -13.1, T, 'đông'], ['mỏm đông', 42.5, -11, 53, -0.5, H, 'đông'], ['chòi canh', 41.5, -25.6, 50, -17, T, 'đông'],
  ['bến cá', 20.5, 16.2, 35.5, 23.2, L, 'bến'], ['cầu tàu', 40, 9.5, 48.5, 21.5, L, 'bến'],
  ['tây', -32, -5, -18, 7, M, 'tây'], ['tây giữa', -31, -18.8, -17, -6.8, H, 'tây'], ['tây trên', -31.5, -31.1, -18.5, -20.6, T, 'tây'], ['xóm bãi', -50, -9.5, -38, 1.5, M, 'tây'], ['thợ thuyền', -47.5, -26, -36.5, -16, H, 'tây'],
].map(([name, x0, z0, x1, z1, y, zone]) => ({ name, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, y, zone, mouths: [], kids: 0 }));
const D = Object.fromEntries(DECKS.map((d) => [d.name, d]));
/** Sàn nới thêm về sau, ghép sát một cạnh cho làng khỏi vuông vức: [sàn mẹ, cạnh, lệch dọc cạnh, dài theo cạnh, chìa ra]. */
for (const [name, side, off, len, out] of [['chợ', 'T', -4.6, 4.2, 3.2], ['chợ', 'Đ', -3.4, 3.8, 3], ['giữa', 'Đ', 3.4, 4.6, 3.4], ['giữa', 'T', -4, 4.4, 2.8], ['trưởng làng', 'B', 4.6, 6, 3], ['bắc', 'T', 1.6, 5, 3.4], ['bắc', 'B', -2, 5.4, 2.8], ['hải đồ', 'Đ', 1.8, 5, 3.6], ['hải đồ', 'N', 2.4, 4.6, 2.6], ['đông', 'Đ', 2.9, 5.2, 3.2], ['đông trên', 'B', -1.4, 6.4, 3.2],
  ['mỏm đông', 'N', 1.8, 5, 3.2], ['mỏm đông', 'B', -1.6, 4.4, 2.4], ['chòi canh', 'Đ', 1.4, 4.2, 2.8], ['tây', 'N', 2.4, 5.6, 3], ['tây giữa', 'T', 3.2, 4.2, 2.6], ['tây trên', 'T', -1.4, 5.2, 3.4], ['tây trên', 'B', 2.4, 5, 2.4], ['xóm bãi', 'T', -1.2, 5, 2.8], ['xóm bãi', 'B', 1.6, 5.4, 2.6], ['thợ thuyền', 'N', -1.8, 5, 3], ['bến cá', 'N', -4.4, 3, 4.4], ['bến cá', 'N', 4.8, 2.6, 3.4], ['cầu tàu', 'Đ', -2.8, 3, 4]]) {
  const m = D[name], [nx, nz] = { Đ: [1, 0], T: [-1, 0], B: [0, -1], N: [0, 1] }[side], w = nx ? out : len, d = nz ? out : len, x = m.x + (nx ? nx * (m.w + out) / 2 : off), z = m.z + (nz ? nz * (m.d + out) / 2 : off), edge = [m.x + (nx ? (nx * m.w) / 2 : off), m.z + (nz ? (nz * m.d) / 2 : off), len, nx, nz];
  const q = { name: `${name} nới`, x, z, w, d, y: m.y, zone: m.zone, mouths: [], joins: [edge], kids: 0, of: m };
  (m.joins ??= []).push(edge); DECKS.push(q);
}
/** Thang gỗ từ mép bắc của sàn thấp lên mép nam của sàn cao: [x, sàn thấp, sàn cao, rộng]. */
export const STEPS = [[-4.4, 'chợ', 'giữa', 2.4], [5.2, 'chợ', 'giữa', 2.4], [2.6, 'giữa', 'trưởng làng', 2.4], [26, 'đông', 'đông giữa', 2.3], [32, 'đông giữa', 'đông trên', 2.2], [-22, 'tây', 'tây giữa', 2.3], [-27.5, 'tây giữa', 'tây trên', 2.2], [4.5, 'bến chợ', 'chợ', 2.4], [24.5, 'bến cá', 'đông', 2.4]]
  .map(([x, lo, hi, w]) => { const a = D[lo], b = D[hi], top = b.z + b.d / 2, h = b.y - a.y; return { x, w, y0: a.y, y1: b.y, z1: top + 0.09, z0: top + 0.09 + h * 1.3, a, b }; });
/** Lối ván cong queo bắc giữa hai sàn (hay từ bãi cát lên): các điểm gãy và bề rộng. */
export const WALKS = [
  { pts: [[-16.4, 37.6], [-13.4, 32], [-10.4, 27.4]], y: M, to: [null, 'cổng ván'], w: 2.5 }, { pts: [[-9.4, 23.8], [-7.4, 19.4], [-6.6, 15.6]], y: M, to: ['cổng ván', 'chợ'], w: 2.6 },
  { pts: [[9.1, 10], [15, 11.4], [21.4, 8.4]], y: M, to: ['chợ', 'đông'], w: 2.5 }, { pts: [[-9.1, 9], [-13.6, 7.4], [-18.4, 3.6]], y: M, to: ['chợ', 'tây'], w: 2.5 },
  { pts: [[9.6, -5], [15.4, -6.6], [21.9, -4]], y: H, to: ['giữa', 'đông giữa'], w: 2.5 }, { pts: [[-7.6, -6], [-12.4, -7.4], [-17.4, -11]], y: H, to: ['giữa', 'tây giữa'], w: 2.5 },
  { pts: [[-5, -24.6], [-5.8, -28.8], [-7.6, -32.9]], y: T, to: ['trưởng làng', 'bắc'], w: 2.5 }, { pts: [[-1.9, -38.6], [2.6, -39.8], [7.4, -39]], y: T, to: ['bắc', 'hải đồ'], w: 2.5 },
  { pts: [[8.1, -18.6], [13, -20.4], [18.4, -20.2], [23.9, -18]], y: T, to: ['trưởng làng', 'đông trên'], w: 2.5 }, { pts: [[-18.9, -26], [-13.6, -24.6], [-8.1, -20.6]], y: T, to: ['tây trên', 'trưởng làng'], w: 2.5 },
  { pts: [[36.1, -6], [39.4, -7], [42.9, -5.6]], y: H, to: ['đông giữa', 'mỏm đông'], w: 2.5 }, { pts: [[36.1, -19], [39, -20.4], [41.9, -21.2]], y: T, to: ['đông trên', 'chòi canh'], w: 2.5 },
  { pts: [[35.1, 19.4], [37.6, 18.6], [40.4, 16.6]], y: L, to: ['bến cá', 'cầu tàu'], w: 2.5 },
  { pts: [[-31.6, -1], [-35, -2.6], [-38.4, -2.6]], y: M, to: ['tây', 'xóm bãi'], w: 2.5 }, { pts: [[-30.6, -14.6], [-33.6, -16.6], [-36.9, -20]], y: H, to: ['tây giữa', 'thợ thuyền'], w: 2.5 },
  { pts: [[-45, 1.1], [-46.6, 6.6], [-50, 11.4], [-52.4, 15.4]], y: M, to: ['xóm bãi', null], w: 2.5 },
];
for (const s of STEPS) { s.a.mouths.push([s.x, s.a.z - s.a.d / 2, s.w]); s.b.mouths.push([s.x, s.b.z + s.b.d / 2, s.w]); }
for (const w of WALKS) { const [a, b] = w.to; if (a) D[a].mouths.push([...w.pts[0], w.w]); if (b) D[b].mouths.push([...w.pts[w.pts.length - 1], w.w]); }

/** Mặt đi được: hình chữ nhật xoay ry, dài l theo trục riêng v (dương là phía cuối), cao y0 ở đầu -v, y1 ở đầu +v. */
export const PIECES = [
  ...DECKS.map((d) => ({ x: d.x, z: d.z, w: d.w + (d.of && d.joins[0][3] ? 0.5 : 0), l: d.d + (d.of && d.joins[0][4] ? 0.5 : 0), c: 1, s: 0, y0: d.y, y1: d.y })),
  ...STEPS.map((q) => ({ x: q.x, z: (q.z0 + q.z1) / 2, w: q.w, l: q.z0 - q.z1 + 0.9, c: 1, s: 0, y0: q.y1, y1: q.y0, stair: q.z0 - q.z1 })),
  ...WALKS.flatMap((w) => legs(w).map((q) => ({ x: q.x, z: q.z, w: w.w, l: q.l, c: Math.cos(q.ry), s: Math.sin(q.ry), y0: w.y, y1: w.y }))),
];
/** Từng khúc thẳng của một lối ván, hai đầu kéo dài thêm một chút cho kín chỗ gãy. */
export function legs({ pts }) { return pts.slice(1).map(([bx, bz], i) => { const [ax, az] = pts[i], l = Math.hypot(bx - ax, bz - az); return { x: (ax + bx) / 2, z: (az + bz) / 2, l: l + 0.7, ry: Math.atan2(bx - ax, bz - az) }; }); }
const HASH = new Map();
for (const p of PIECES) { const r = Math.hypot(p.w, p.l) / 2; for (let j = Math.floor((p.z - r) / 4); j <= Math.floor((p.z + r) / 4); j++) for (let i = Math.floor((p.x - r) / 4); i <= Math.floor((p.x + r) / 4); i++) { const k = i * 1000 + j; if (!HASH.has(k)) HASH.set(k, []); HASH.get(k).push(p); } }
/** Mặt sàn cao nhất tại (x, z), null nếu dưới chân là nước hay cát. pad: chừa mép. */
export function floor(x, z, pad = 0) {
  let y = null;
  for (const p of HASH.get(Math.floor(x / 4) * 1000 + Math.floor(z / 4)) ?? []) {
    const dx = x - p.x, dz = z - p.z, u = dx * p.c - dz * p.s, v = dx * p.s + dz * p.c;
    if (Math.abs(u) > p.w / 2 - pad || Math.abs(v) > p.l / 2 - pad) continue;
    const h = p.y0 + (p.y1 - p.y0) * Math.min(1, Math.max(0, v / (p.stair ?? p.l) + 0.5));
    if (y === null || h > y) y = h;
  }
  return y;
}
export const height = (x, z) => { const f = floor(x, z), g = level(x, z); return f === null ? g : Math.max(f, g); };
/** Ngoài mép sàn là nước sâu. */
export const deep = (x, z) => shore(x, z) > WADE && floor(x, z, 0.12) === null;

export function district(x, z) {
  if (shore(x, z) < 1 && floor(x, z) === null) return 'Bãi Thuyền';
  const d = DECKS.reduce((m, q) => { const e = Math.hypot(Math.max(0, Math.abs(x - q.x) - q.w / 2), Math.max(0, Math.abs(z - q.z) - q.d / 2)); return e < m[1] ? [q, e] : m; }, [null, 1e9])[0];
  return { chợ: 'Chợ Nổi Bến Gió', bến: 'Bến Cá', giữa: 'Sàn Giữa Làng', trên: 'Xóm Sàn Cao', đông: 'Xóm Đông', tây: 'Xóm Tây' }[d.zone];
}

// ------------------------------------------------------------ lập làng
/** Nửa bề ngang thân nhà và mái, chưa nhân cỡ. */
const HUTS = { 'nhà rộng': [1.8, 2.62], 'nhà xoè': [1.8, 2.62], 'nhà vòm': [1.5, 2.08], 'nhà đôi': [1.8, 2.66] };
/** Đồ cao dễ che Kael: hạ xuống chứ không khoét thủng. */
const SHUT = { 'dù rơm': { hw: 1.3, hd: 1.2, low: 0.12 }, 'cờ làng chài': { hw: 0.9, hd: 0.1, low: 0.1 }, 'dây phơi': { hw: 1.7, hd: 0.1, low: 0.1 }, 'lưới phơi': { hw: 1.4, hd: 0.1, low: 0.1 } };
const THATCH = ['#ffffff', '#f2e2c0', '#e4d0a6', '#fff0cc', '#d8c8a8', '#f6d8a4'];
export function makePlan() {
  const { P, rnd, pick, spot, solid, round, put, paint, shade } = planKit({ WORLD, NX, NZ, height, seed: 9241, sizeOf: () => [4, 4], ringOf: () => 1 });
  // cát ôm bờ, cỏ phía trong, dưới sàn là nước
  paint(WORLD.x0, WORLD.z0, WORLD.x1, WORLD.z1, G.cỏ);
  paint(WORLD.x0, WORLD.z0, WORLD.x1, WORLD.z1, G.cát, (x, z) => shore(x, z) > -sand(x, z));
  paint(WORLD.x0, WORLD.z0, WORLD.x1, WORLD.z1, G.đất, (x, z) => ROADIN.some((p, i) => i && seg(x, z, ROADIN[i - 1], p) < 1.7));
  paint(WORLD.x0, WORLD.z0, WORLD.x1, WORLD.z1, G.nước, (x, z) => shore(x, z) > WADE);
  paint(WORLD.x0, WORLD.z0, WORLD.x1, WORLD.z1, G.sàn, (x, z) => shore(x, z) > WADE && [[0, 0], [0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]].some(([a, b]) => floor(x + a, z + b) !== null));

  // ---------------------------------------------------------------- sàn, thang, lối ván
  const stay = (hw, hd) => ({ hw, hd, low: 0, stay: 1 });
  DECKS.forEach((d, i) => put(`sàn ${i}`, d.x, d.z, { y: 0, block: stay(d.w / 2, d.d / 2) }));
  STEPS.forEach((q, i) => { put(`thang ${i}`, q.x, q.z0, { y: 0, block: stay(q.w / 2, 1) }); for (const e of [-1, 1]) solid(q.x + e * (q.w / 2 + 0.08), (q.z0 + q.z1) / 2, 0.06, (q.z0 - q.z1) / 2); });
  WALKS.forEach((w, i) => legs(w).forEach((q, j) => put(`ván ${i} ${j}`, q.x, q.z, { y: 0, ry: q.ry, block: stay(1.2, 1.2) })));

  // cầu ván đi qua bãi dốc: tay vịn hai bên, khỏi trèo ngang từ dưới cát lên
  for (const w of WALKS) for (const q of legs(w)) for (let t = -q.l / 2 + 1.1; t < q.l / 2; t += 2.1) for (const e of [-1, 1]) { const c = Math.cos(q.ry), n = Math.sin(q.ry), x = q.x + n * t + c * e * (w.w / 2 - 0.05), z = q.z + c * t - n * e * (w.w / 2 - 0.05), k = shore(x, z); if (k > 0.6 && k < 5) { put('lan can', x, z, { ry: q.ry + HALF }, null); solid(x, z, 1.05, 0.06, q.ry + HALF); } }

  // ---------------------------------------------------------------- nhà
  const taken = [], clash = (x, z, r) => taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + r), take = (x, z, r) => taken.push([x, z, r]);
  for (const d of DECKS) { for (const [x, z, w] of d.mouths) take(x, z, w / 2 + 0.55); if (!d.of) for (const [x, z, , nx, nz] of d.joins ?? []) take(x - nx * 0.5, z - nz * 0.5, nx ? 1.15 : 0.8); }
  /** Chỗ trống trong làng để đặt đồ: trên sàn d, cách mép ít nhất in. */
  const inside = (d, x, z, m) => Math.abs(x - d.x) < d.w / 2 - m && Math.abs(z - d.z) < d.d / 2 - m;
  const house = (id, x, z, ry, d, o = {}) => {
    const s = o.s ?? 1.16 + rnd() * 0.08, R = HUTS[id][0] * s, v = o.v ?? Math.floor(rnd() * 3), name = `${id} ${v}`, it = put(name, x, z, { ry: ry || 0.001, s, seed: rnd(), roof: o.roof ?? pick(THATCH), tint: null, block: { hw: HUTS[id][1] * s * 0.92, hd: R, low: 0.36, wide: 1 } });
    round(x, z, R + 0.02); take(x, z, R + 0.35);
    const fx = Math.sin(it.ry), fz = Math.cos(it.ry); take(x + fx * (R + 1), z + fz * (R + 1), 0.75);
    P.clear.push([x + fx * (R + 0.9), z + fz * (R + 0.9)]);
    const h = { id: name, it, x, z, w: 2 * R, d: 2 * R, front: z + R, zone: d.zone, ring: 1, mark: !!o.mark, ry: it.ry, empty: false, n: 0, deck: d };
    if (o.mark) { h.id = o.mark; it.id = o.mark; P.marks.push(h); }
    P.houses.push(h); d.kids++;
    P.lamps.push([x + fx * (R + 0.35) + fz * 0.9, z + fz * (R + 0.35) - fx * 0.9, height(x, z) + 1.75, 3, '#ffb860', 1]);
    return h;
  };
  const mark = (id, body, name, x, z, ry, s) => house(body, x, z, ry, D[name], { mark: id, s, v: 0 });
  mark('nhà trưởng làng', 'nhà đôi', 'trưởng làng', -1.4, -21, 0, 1.42); mark('nhà hải đồ', 'nhà đôi', 'hải đồ', 14, -41.4, -0.12, 1.28); mark('quán cá nướng', 'nhà xoè', 'giữa', 6.2, -7.4, -0.15, 1.3);
  mark('nhà thuốc biển', 'nhà vòm', 'tây giữa', -20, -15.6, 0.1, 1.35); mark('xưởng thuyền', 'nhà xoè', 'thợ thuyền', -43.4, -22.8, 0.15, 1.28); mark('nhà lưới', 'nhà rộng', 'đông', 31.6, 6.4, -0.2, 1.25);
  { const d = D['chòi canh'], x = d.x + 2.2, z = d.z - 1.9; put('chòi cao', x, z, { block: { hw: 1.4, hd: 1.4, low: 0.3 } }); for (const a of [-1, 1]) for (const b of [-1, 1]) round(x + a * 1.05, z + b * 0.95, 0.16); solid(x, z, 1.05, 0.95); take(x, z, 1.75); P.lamps.push([x, z + 1, d.y + 4.4, 5, '#ffb35c']); }
  // mỗi sàn vài nhà, dồn về mép sau và hai bên, cửa quay vào giữa sàn; không nhà nào thẳng hàng với nhà nào
  const MANY = { chợ: 2, 'xóm bãi': 4, đông: 5, 'đông giữa': 5, tây: 5, 'tây giữa': 5, 'đông trên': 4, 'tây trên': 4, bắc: 4, 'hải đồ': 4, 'cổng ván': 0, 'bến chợ': 0, 'bến cá': 0, 'cầu tàu': 0, 'chòi canh': 2, giữa: 6, 'trưởng làng': 5, 'mỏm đông': 4, 'thợ thuyền': 3 };
  for (const d of DECKS) {
    // sàn nới phía sau vừa một nhà nhỏ nép vào góc, cửa ngó xuống sàn chính
    if (d.of && d.joins[0][4] < 0 && d.w >= 4.4) { const e = rnd() < 0.5 ? -1 : 1, s = Math.min(1.12, (d.d + 0.5) / 3), x = d.x + e * (d.w / 2 - 1.5 * s - 0.1); house('nhà vòm', x, d.z - 0.1, -e * (0.1 + rnd() * 0.25), d, { s }); }
    if (d.of) continue;
    const want = MANY[d.name] ?? 3;
    for (let q = 0; q < 1600 && d.kids < want; q++) {
      const id = pick(['nhà rộng', 'nhà vòm', 'nhà vòm', 'nhà rộng', 'nhà xoè']), s = 1.12 + rnd() * 0.1, R = HUTS[id][0] * s, e = R + 0.1, side = rnd();
      const x = side < 0.55 ? d.x + (rnd() - 0.5) * (d.w - 2 * e) : d.x + (rnd() < 0.5 ? -1 : 1) * (d.w / 2 - e - rnd() * 0.5), z = side < 0.55 ? d.z - d.d / 2 + e + rnd() * 0.7 : d.z - d.d / 2 + e + rnd() * (d.d * 0.7 - e);
      if (clash(x, z, R + 0.1) || P.houses.some((h) => Math.hypot(h.x - x, h.z - z) < (HUTS[id][1] * s + h.w * 0.72) * 0.84)) continue;
      const to = Math.atan2(d.x - x, d.z + d.d * 0.35 - z), ry = Math.max(-1.05, Math.min(1.05, to * 0.75 + (rnd() - 0.5) * 0.3)), fx = x + Math.sin(ry) * (R + 1.1), fz = z + Math.cos(ry) * (R + 1.1);
      if (!inside(d, fx, fz, 0.6) || clash(fx, fz, -0.9)) continue;
      house(id, x, z, ry, d, { s });
    }
  }

  // ---------------------------------------------------------------- chợ: quầy trái cây, quầy cá dưới dù rơm
  const stall = (id, x, z, ry = 0) => { put(id, x, z, { ry, seed: rnd(), block: { hw: 1.35, hd: 0.7, low: 0.98 } }, null); solid(x, z, 1.1, 0.46, ry); take(x, z, 1.25); const c = Math.cos(ry), s = Math.sin(ry); spot('sạp', x - s * 0.95, z - c * 0.95, { dir: 0 }); spot('khách', x + s * 1.05, z + c * 1.05, { dir: 4 }); take(x - s * 0.95, z - c * 0.95, 0.4); take(x + s * 1.05, z + c * 1.05, 0.4); };
  for (const [i, [x, z, ry]] of [[-7.4, 12.6, 0.12], [-3.2, 13.6, -0.08], [1.4, 12.6, 0.1], [7.2, 13.2, -0.14], [-1.6, 8.2, 0.05], [2.6, 7.2, -0.1]].entries()) stall(['quầy quả', 'quầy cá', 'quầy quả', 'quầy gốm', 'quầy cá', 'quầy vải'][i], x, z, ry);
  for (const [n, id, x, z, ry] of [['giữa', 'quầy quả', -5.4, -0.6, 0.1], ['đông', 'quầy cá', 24, 11.6, -0.1], ['tây', 'quầy quả', -28.6, 3.6, 0.15]]) if (!clash(x, z, 1)) stall(id, x, z, ry, D[n]);
  const fire = (x, z) => { put('bếp cá', x, z, {}, 0.62); take(x, z, 0.9); P.lamps.push([x, z, height(x, z) + 0.75, 4.2, '#ff8a3a']); for (const [a, d] of [[1.1, 1.25], [-1.2, 1.25], [2.5, 1.3], [-2.4, 1.3]]) { const u = x + Math.sin(a) * d, v = z + Math.cos(a) * d; spot('bếp', u, v, { dir: Math.round(((a + PI) / (PI / 4)) % 8) % 8 }); take(u, v, 0.35); } };
  fire(2.4, -2.6); fire(29, 11.4); fire(-26, -9.4); fire(-6, -36);

  /** Thử đặt món đồ n lần trên sàn d; r: bán kính chiếm chỗ; body: khối chắn; back: ưu tiên mép sau. */
  const stock = (d, id, n, r, body, { m = 0.5, ry = () => (rnd() - 0.5) * 0.5, s = 1, then, back = false } = {}) => { for (let q = 0, k = 0; q < n * 24 && k < n; q++) { const x = d.x + (rnd() - 0.5) * (d.w - 2 * (r + m)), z = back ? d.z - d.d / 2 + r + 0.3 + rnd() * d.d * 0.35 : d.z + (rnd() - 0.5) * (d.d - 2 * (r + m)); if (clash(x, z, r)) continue; const a = ry() || 0.001; put(Array.isArray(id) ? pick(id) : id, x, z, { ry: a, s, seed: rnd(), block: SHUT[id] }, null); if (Array.isArray(body)) solid(x, z, body[0], body[1], a); else if (body) round(x, z, body); take(x, z, r * 0.92); then?.(x, z, a); k++; } };
  // đồ lớn đặt trước rồi mới chừa lối đi vòng qua
  for (const d of DECKS) if (d.y !== L && !d.of && d.name !== 'cổng ván') {
    stock(d, 'dây phơi', d.name === 'chợ' ? 0 : d.w > 13 ? 2 : 1, 1.5, [1.75, 0.1], { back: rnd() < 0.6, then: (x, z) => { spot('phơi đồ', x + 0.6, z + 0.7, { dir: 4 }); take(x + 0.6, z + 0.7, 0.35); } });
    stock(d, 'cờ làng chài', rnd() < 0.6 ? 1 : 0, 0.9, [0.95, 0.12]); stock(d, 'dù rơm', d.name === 'chợ' ? 0 : 1, 1, 0.16, { then: (x, z) => { spot('ghế', x + 0.55, z + 0.3, { dir: 0 }); spot('ghế', x - 0.55, z + 0.35, { dir: 0 }); } });
  }

  // ---------------------------------------------------------------- lối đi: loang từ bãi cát ra tới mọi cửa nhà, quầy, bếp, miệng cầu; đồ đạc rải sau không được đứng lên đó
  const doors = P.houses.map((h) => [h.x + Math.sin(h.ry) * (h.d / 2 + 0.6), h.z + Math.cos(h.ry) * (h.d / 2 + 0.6)]);
  lanes([...doors, ...DECKS.flatMap((d) => [...d.mouths, [d.x, d.z + d.d * 0.3], [d.x - d.w * 0.36, d.z + d.d * 0.36], [d.x + d.w * 0.36, d.z + d.d * 0.36]]), ...['sạp', 'khách', 'bếp', 'phơi đồ'].flatMap((k) => P.spots[k].map((q) => [q.x, q.z]))], P.solids, (x, z) => take(x, z, 0.8));

  // ---------------------------------------------------------------- mép sàn: lan can, đèn, dây phơi, dây cá, cờ
  const lamp = (id, x, z, o = {}) => { put(id, x, z, o, 0.14); const kính = id === 'đèn kính xanh'; P.lamps.push([x + (kính ? 0.5 : 0.6) * Math.cos(o.ry ?? 0), z, height(x, z) + (kính ? 1.5 : 2.1), kính ? 3.6 : 4.4, kính ? '#8ff0d0' : '#ffb35c']); take(x, z, 0.3); };
  for (const d of DECKS) {
    const sides = [[0, 1, d.w], [0, -1, d.w], [1, 0, d.d], [-1, 0, d.d]];
    // đèn ở hai góc trước và một góc sau
    for (const [a, b] of d.of ? [[d.joins[0][3] || (rnd() < 0.5 ? -1 : 1), d.joins[0][4] || 1]] : [[-1, 1], [1, 1], [rnd() < 0.5 ? -1 : 1, -1]]) { const x = d.x + a * (d.w / 2 - 0.35), z = d.z + b * (d.d / 2 - 0.35); if (!clash(x, z, 0.1)) lamp(rnd() < 0.45 ? 'đèn kính xanh' : 'cột đèn tre', x, z, { ry: a > 0 ? PI : 0.001 }); }
    for (const [nx, nz, len] of sides) for (let t = -len / 2 + 1.5; t < len / 2 - 1.2; t += 2.3) {
      const x = d.x + (nx ? nx * (d.w / 2 - 0.12) : t), z = d.z + (nz ? nz * (d.d / 2 - 0.12) : t);
      if (d.y === L || d.mouths.some((m) => Math.hypot(m[0] - x, m[1] - z) < m[2] / 2 + 1.3) || d.joins?.some(([a, b, l, jx, jz]) => (jx ? Math.abs(x - a) < 0.5 && Math.abs(z - b) < l / 2 + 1.1 : Math.abs(z - b) < 0.5 && Math.abs(x - a) < l / 2 + 1.1)) || [-0.9, 0, 0.9].some((t) => clash(x + (nz ? t : 0), z + (nx ? t : 0), -0.25)) || rnd() < (nz > 0 ? 0.36 : 0.12)) continue;
      put('lan can', x, z, { ry: nx ? HALF : 0 }, null); solid(x, z, nx ? 0.06 : 1.15, nx ? 1.15 : 0.06);
    }
  }
  const small = ['bình gốm', 'bình sứ', 'thùng trái cây', 'giỏ trái cây', 'giỏ cá', 'cuộn thừng', 'vỏ ốc to', 'chum nước', 'sọt cua'];
  for (const d of DECKS) {
    const n = Math.max(d.of ? 0.24 : 0, (d.w * d.d) / 150), low = d.y === L;
    if (low) {
      stock(d, 'dây cá khô', Math.round(n * 3), 1.15, [1.2, 0.12], { then: (x, z) => { spot('phơi cá', x, z + 0.75, { dir: 4 }); take(x, z + 0.75, 0.35); } });
      stock(d, 'lưới phơi', Math.round(n * 2), 1.3, [1.45, 0.15], { then: (x, z) => { spot('vá lưới', x, z + 0.8, { dir: 4 }); take(x, z + 0.8, 0.35); } });
      stock(d, ['đống hàng', 'rương gỗ', 'giỏ cá', 'cuộn thừng', 'mái chèo'], Math.round(n * 9), 0.7, 0.6);
    } else {
      if (d.name === 'cổng ván') { put('cổng gió', d.x + 1, d.z - 1.95, { ry: 0.2 }); for (const e of [-1, 1]) round(d.x + 1 + e * 1.75, d.z - 1.95 - e * 0.35, 0.14); continue; }
      stock(d, 'giá phơi vải', rnd() < 0.5 ? 1 : 0, 1, [1.05, 0.15]);
      stock(d, 'ghế nằm', rnd() < 0.35 ? 1 : 0, 0.85, [0.75, 0.3]); stock(d, 'dây cá khô', rnd() < 0.5 ? 1 : 0, 1.15, [1.2, 0.12], { back: true });
      stock(d, 'chong chóng', d.of && rnd() < 0.6 ? 0 : 1, 0.45, 0.16, { back: true }); stock(d, 'đống hàng', rnd() < 0.6 ? 1 : 0, 1.05, [1.1, 0.55], { back: true });
      stock(d, 'chuông ốc', rnd() < 0.5 ? 1 : 0, 0.55, [0.5, 0.1]);
    }
    stock(d, small, Math.round(n * 9), 0.36, 0.3, { m: 0.15 });
    stock(d, ['thảm đỏ', 'thảm xanh'], low ? 0 : 1 + Math.round(n), 0.8, null);
  }
  // sân chơi, chỗ dạo, chỗ câu cá ở mép sàn
  for (const d of DECKS) for (let q = 0, k = 0; q < 60 && k < 5; q++) { const x = d.x + (rnd() - 0.5) * (d.w - 1.6), z = d.z + (rnd() - 0.5) * (d.d - 1.6); if (clash(x, z, 0.15)) continue; spot('dạo', x, z, { dir: Math.floor(rnd() * 8), zone: d.zone }); k++; }
  for (const [x, z, dir] of [[1.2, 23.2, 0], [5, 23.3, 0], [9.9, 21, 6], [22, 22.8, 0], [27, 22.7, 0], [32, 22.8, 0], [48, 11, 6], [48, 15, 6], [44, 21, 0], [47.8, 19.6, 6], [52.4, -3, 6], [52.4, -8, 6], [49.4, -22, 6], [-49.4, -5, 2], [-47, -20, 2], [18.4, -40, 6], [-14, -41, 2]]) if (!clash(x, z, 0.1)) { spot('câu', x, z, { dir }); take(x, z, 0.4); put('xô câu', x + (dir === 0 ? 0.55 : 0), z + (dir === 0 ? 0 : 0.55)); }

  // ---------------------------------------------------------------- trên mặt nước: thuyền neo, cọc buộc, gò cọ
  const afloat = [], wet = (x, z, r) => shore(x, z) > r + 4 && edge(x, z) < 6 && afloat.every((q) => Math.hypot(q[0] - x, q[1] - z) > q[2] + r) && [0, 1, 2, 3, 4, 5, 6, 7].every((i) => floor(x + Math.cos(i * 0.785) * r, z + Math.sin(i * 0.785) * r) === null) && floor(x, z) === null;
  const sail = (id, x, z, ry, r = 1.9, dy = 0.17) => { if (!wet(x, z, r)) return false; P.items.push({ id, x, z, y: dy - SEA, ry, seed: rnd(), bob: id === 'gò cọ' || id === 'cọc neo' ? 0 : id === 'thuyền buồm nhỏ' ? 0.6 : 1 }); afloat.push([x, z, r]); return true; };
  // sát bến và cầu tàu
  for (const [x, z, ry, id] of [[-1.6, 20.4, HALF, 0], [12.4, 19, HALF + 0.1, 1], [12.6, 23, HALF - 0.1, 2], [3, 26, 0.1, 1], [8, 26.2, -0.1, 0], [18.2, 20, HALF, 1], [23, 25.4, 0.1, 1], [28, 25.6, -0.06, 0], [33, 25.3, 0.12, 2], [38.2, 12.6, HALF, 0], [50.6, 12, HALF + 0.08, 1], [50.8, 17, HALF - 0.05, 0], [42.4, 23.8, 0.1, 2], [47.4, 24, -0.2, 0], [54, 21.6, 1.2, 3], [40, 28.4, 0.4, 3]]) sail(['xuồng con', 'thuyền trái cây', 'thuyền lưới', 'thuyền buồm nhỏ'][id], x, z, ry, id === 3 ? 2.4 : 1.4);
  for (let q = 0, n = 0; q < 500 && n < 16; q++) { const x = (rnd() - 0.5) * 124, z = (rnd() - 0.5) * 100; if (sail('gò cọ', x, z, rnd() * 6, 2.3, 0)) n++; }
  for (let q = 0, n = 0; q < 700 && n < 22; q++) { const x = (rnd() - 0.5) * 128, z = (rnd() - 0.5) * 106, id = pick(['xuồng con', 'thuyền trái cây', 'thuyền lưới', 'xuồng con', 'thuyền buồm nhỏ']); if (sail(id, x, z, (rnd() - 0.5) * 1.2 + (rnd() < 0.5 ? PI : 0), 2.4)) n++; }
  for (let q = 0, n = 0; q < 400 && n < 26; q++) { const d = pick(DECKS), a = rnd() * 6.28, x = d.x + Math.cos(a) * (d.w / 2 + 1.6), z = d.z + Math.sin(a) * (d.d / 2 + 1.6); if (sail('cọc neo', x, z, a, 0.8, 0.3)) n++; }
  for (let q = 0, n = 0; q < 400 && n < 14; q++) { const x = (rnd() - 0.5) * 120, z = (rnd() - 0.5) * 100; if (wet(x, z, 1.2)) { P.items.push({ id: 'phao lưới', x, z, y: -SEA, ry: rnd() * 6, seed: rnd(), bob: 1 }); afloat.push([x, z, 1.4]); n++; } }

  // ---------------------------------------------------------------- bãi cát: cọ, thuyền kéo lên bờ, lưới, bếp
  const dry = (x, z, a, b) => { const s = shore(x, z); return s > a && s < b && edge(x, z) < 8 && floor(x, z) === null && !clash(x, z, 0.4) && ROADIN.every((p, i) => !i || seg(x, z, ROADIN[i - 1], p) > 2.4); };
  const beach = (id, n, a, b, r, body, o = {}) => { for (let q = 0, k = 0; q < 1200 && k < n; q++) { const x = (rnd() - 0.6) * 130, z = (rnd() - 0.35) * 110; if (!dry(x, z, a, b) || clash(x, z, r) || [0, 2, 4, 6].some((i) => floor(x + Math.cos(i * 0.785) * (r + 0.4), z + Math.sin(i * 0.785) * (r + 0.4)) !== null)) continue; const ry = o.ry?.() ?? rnd() * 6; put(Array.isArray(id) ? pick(id) : id, x, z, { ry, s: (o.s ?? 1) * (0.88 + rnd() * 0.26), seed: rnd() }, null); if (Array.isArray(body)) solid(x, z, body[0], body[1], ry); else if (body) round(x, z, body); take(x, z, r); o.then?.(x, z); k++; } };
  for (const [x, z] of [[-20.4, 36.4], [-11, 37.2], [-54.8, 14.6], [-49.6, 17.4]]) if (!clash(x, z, 0.3)) lamp('cột đèn tre', x, z);
  beach('thuyền úp', 7, -5.5, -0.4, 1.7, [1.6, 0.5], { ry: () => 0.6 + (rnd() - 0.5) * 0.8, then: (x, z) => spot('sửa thuyền', x, z + 1.25, { dir: 4 }) });
  beach('lưới phơi', 6, -6.5, -0.6, 1.6, [1.45, 0.15], { ry: () => (rnd() - 0.5) * 0.4, then: (x, z) => spot('vá lưới', x, z + 0.9, { dir: 4 }) }); beach('dây cá khô', 5, -6, -0.6, 1.4, [1.2, 0.12], { ry: () => (rnd() - 0.5) * 0.4, then: (x, z) => spot('phơi cá', x, z + 0.85, { dir: 4 }) });
  beach('cây cọ cao', 16, -9, -0.6, 1.5, 0.24); beach('cây cọ', 22, -10, -0.5, 1.4, 0.24); beach('bụi cọ', 26, -11, -1, 1, 0.4); beach(['đá biển', 'đá biển nhỏ'], 16, -4, 2.2, 0.9, 0.5); beach(['vỏ ốc to', 'cuộn thừng', 'giỏ cá', 'mái chèo', 'sọt cua'], 20, -6, 0.6, 0.5, 0.3); beach('sao biển', 34, -5, 1.6, 0.3, null);
  { const b = [[-26, 34.6], [-40, 25]]; for (const [x, z] of b) if (!clash(x, z, 1)) fire(x, z); }
  for (let q = 0, k = 0; q < 300 && k < 10; q++) { const x = (rnd() - 0.6) * 120, z = (rnd() - 0.3) * 100; if (dry(x, z, -6, 0.5)) { spot('bãi', x, z, { dir: Math.floor(rnd() * 8) }); k++; } }
  // cây cọ là hình đứng quay về máy quay: không xoay, nửa số cây nghiêng về bên kia
  for (const it of P.items) if (/ cọ/.test(it.id) && it.id !== 'cọc neo') { it.ry = 0; if (it.id === 'cây cọ' && it.seed > 0.5) it.id = 'cây cọ nghiêng'; }
  shade();
  // chừa chỗ cho xưởng đóng tàu, tàu đậu và lối ra khơi (sea/harbour.js) ở bãi phía nam, và bãi cát phía tây bắc nơi cướp biển đốt lửa
  const box = (q, x0, z0, x1, z1) => q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1, yard = (q) => box(q, -17, 42, 19, 64) || box(q, -62, 18.4, -31, 34.5), lane = (q) => q.bob !== undefined && box(q, -4, 27.5, 72, 60);
  const cleared = P.items.filter((q) => (yard(q) && /cọ|úp|bếp|lưới|cá khô|sọt|giỏ|đá/.test(q.id)) || lane(q));
  P.items = P.items.filter((q) => !cleared.includes(q));
  P.solids = P.solids.filter((q) => !cleared.some((c) => Math.hypot(c.x - q.x, c.z - q.z) < 1.2));
  P.lamps = P.lamps.filter((l) => !cleared.some((c) => Math.hypot(c.x - l[0], c.z - l[1]) < 1.2));
  return P;
}
/** Loang trên đúng lưới 1 m mà dân đi (city/nav.js) từ bãi cát, rồi lần ngược từ từng đích về; keep(x, z) được gọi dọc mỗi đường. */
function lanes(goals, solids, keep) {
  const nx = WORLD.x1 - WORLD.x0, nz = WORLD.z1 - WORLD.z0, wall = new Uint8Array(nx * nz), from = new Int32Array(nx * nz).fill(-1), at = (k) => [WORLD.x0 + (k % nx) + 0.5, WORLD.z0 + Math.floor(k / nx) + 0.5], idx = (x, z) => Math.floor(z - WORLD.z0) * nx + Math.floor(x - WORLD.x0), pad = 0.4;
  for (let k = 0; k < nx * nz; k++) { const [x, z] = at(k); if (edge(x, z) > 12 || deep(x, z) || solids.some((q) => { const dx = x - q.x, dz = z - q.z; if (q.r) return dx * dx + dz * dz < (q.r + pad) ** 2; const u = Math.abs(dx * q.c - dz * q.s) - q.hw, v = Math.abs(dx * q.s + dz * q.c) - q.hd; return u < pad && v < pad; })) wall[k] = 1; }
  const go = [idx(-19, 40)], seen = new Set(); from[go[0]] = go[0];
  for (let i = 0; i < go.length; i++) for (const d of [1, -1, nx, -nx]) { const q = go[i] + d; if (from[q] < 0 && !wall[q]) { from[q] = go[i]; go.push(q); } }
  for (const [x, z] of goals) {
    let best = -1, bd = 2.2; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const k = idx(x + a, z + b), [u, v] = at(k), e = Math.hypot(u - x, v - z); if (from[k] >= 0 && e < bd) { bd = e; best = k; } }
    if (best < 0) { lanes.lost.push([x, z]); continue; }
    for (let k = best; from[k] !== k && !seen.has(k); k = from[k]) { seen.add(k); keep(...at(k)); }
  }
}
/** Đích không tới được, để lúc thử còn biết. */
lanes.lost = [];
export const LOST = lanes.lost;
/** Bãi cát lấn vào bờ bao xa, thụt thò theo bờ. */
export const sand = (x, z) => 7 + 1.6 * Math.sin(x * 0.21 + z * 0.13) + 0.9 * Math.sin(x * 0.53 - z * 0.37);
/** Đường đất từ đường cái ra tới chân cầu ván. */
export const ROADIN = [[-33, 56.5], [-26, 50], [-20.4, 43.6], [-17, 38.6]];
const seg = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
