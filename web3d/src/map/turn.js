// Lật bản đồ để người chơi đi từ nam lên bắc. Bản đồ cũ đi từ bắc xuống nam; mọi thứ quanh làng Peacehaven và rừng Chương 1 giữ nguyên toạ độ,
// phần đất phía nam cũ lật lên phía bắc, Dãy Photonic dời lên cực bắc. Trái phải thì do khung hình soi gương lo (engine/mirror.js).
// File này chỉ lo hình học và số liệu, không phụ thuộc terrain.js; gọt đất, tô đường là việc của towns.js.
import { back } from './south.js';

const CELL = 0.5, TOP = -88, FOOT = 78;     // quanh làng, từ TOP tới FOOT: z giữ nguyên
const RISE = -780, ARM = -570;              // Dãy Photonic dời lên bắc; nhánh phía tây được nối dài xuống gần Dawnlight
const SHORE = { was: -232, now: -1008, end: 224 };      // hàng lưới đầu của `rim` trong bản đồ cũ và bây giờ (frontier.js)

/** Toạ độ bản đồ cũ -> bây giờ. */
export const turned = (x, z) => [x, z > FOOT ? back(z) : z < TOP ? z + RISE : z];

export const curve = (l) => {
  const out = [], at = (i) => l[Math.min(l.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < l.length; i++) for (let s = 0; s < 10; s++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], t = s / 10, f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); out.push([f(0), f(1)]); }
  out.push(l[l.length - 1]);
  return out;
};
export const off = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
export const reach = (x, z, lines) => { let e = 1e9; for (const l of lines) for (let i = 1; i < l.length; i++) e = Math.min(e, off(x, z, l[i - 1], l[i])); return e; };

/** Đường mới: từ làng lên cổng nam Dawnlight, hai lối ra bãi biển nam, đường ra hải đăng. */
export const TRAILS = [
  [[61, 21.4], [65, 14], [67.5, 2], [69, -14], [70, -34], [69, -54], [66, -72], [58, -86], [44, -95], [28, -100], [16, -104], [9.5, -111]],
  [[8, 74], [8, 84], [11, 93], [13, 101]],
  [[-71, 74], [-68, 84], [-63, 92], [-60, 99]],
  [[104, 35], [112, 35.4], [121, 37.6], [130, 39.6], [141, 40], [156, 37.6], [172, 35.6], [186, 34.4], [199, 34]],
  [[-80, -136.4], [-100, -141], [-130, -149], [-165, -157], [-205, -162], [-245, -163], [-276, -164]],
].map(curve);
/** Lối đi trong làng sau khi đổi chỗ nghĩa trang với hai tiệm (village.js): lối cũ phủ cỏ, rồi vẽ lối mới. */
export const LANES = {
  grass: [
    [[6.2, -25.6], [6, -28], [6.2, -30.4], [7.4, -32.6], [8.8, -33.4]], [[15, -25.4], [15, -31.6]],
    [[4.8, 23.4], [4.8, 24.2]], [[20.5, 23.4], [20.5, 24.4]],
  ].map(curve),
  dirt: [
    [[9.6, -20.7], [8.6, -21.8], [7.3, -23.2], [5.8, -24.3], [4.6, -25.8], [4.1, -27.6], [4.2, -29.4], [5.4, -32.2], [8, -34.2], [10.6, -34.9]],
    [[10, -20.6], [10, -25]], [[15, -22], [15.3, -24.2], [16.8, -25.9], [18.9, -26.8], [18.9, -27.6]],
    [[9.9, 46.6], [11.6, 49], [14.4, 50.4], [18, 50.8], [21, 50], [22, 47.6], [22, 44], [22, 38.6]],
  ].map(curve),
};
/** Khúc đường cũ không còn dẫn tới đâu: [x0, z0, x1, z1]. */
export const DEAD = [[2, -103, 13, -88], [-92, -128, -52, -88], [140, -190, 182, -88], [126, 46, 152, 90]];
/** Sông từ nhánh Photonic chảy xuống phía tây Dawnlight, nối vào khúc sông có sẵn chảy qua Peacehaven. */
export const STREAM = curve([[122, -80], [121.6, -90], [119, -104], [116, -122], [119, -142], [125, -162], [127, -184], [124, -204], [123, -222], [127, -244], [132, -266], [131, -288], [127, -306], [129, -326], [136, -344], [143, -360], [147, -376]]);
/** Cầu đá ở chỗ đường gặp sông. */
export const BRIDGES = [[123.2, -226.4, 0], [128.7, -323.6, 0]];
/** Bờ vịnh sát phía bắc rừng: nối bờ biển của phần đất đã lật với bờ biển cạnh làng. */
export const COVE = curve([[-107, -118], [-108, -107], [-115, -100], [-129, -95.5], [-143, -90.5], [-151, -83], [-156, -73]]);

/** Chỗ không để cây mọc: trên đường mới, dưới sông. */
export const onTrail = (x, z, d) => near(x, z, TRAILS, d) || near(x, z, [STREAM], d + 3.4);
const near = (x, z, lines, d) => lines.some((l) => l.some((p, i) => i && Math.abs(p[0] - x) < d + 4 && Math.abs(p[1] - z) < d + 4 && off(x, z, l[i - 1], p) < d));

const row = (iz) => { const z = iz * CELL; return z > FOOT ? Math.round(back(z) / CELL) : z < TOP ? null : iz; };
const cells = (l, n, f) => { const o = []; for (let i = 0; i + n <= l.length; i += n) { const iz = f(l[i + 1]); if (iz !== null) o.push(l[i], iz, ...l.slice(i + 2, i + n)); } return o; };
/** Số liệu JSON của bản đồ cũ theo toạ độ bây giờ. Đất, núi vẽ ở dải núi phía bắc cũ (z < TOP) bỏ đi, chỉ các ngọn núi được dời theo. */
export function turnData(d) {
  const T = d.terrain, spot = (o) => { const [x, z] = turned(o.x, o.z); return { ...o, x, z }; };
  const out = { ...d, objects: (d.objects ?? []).map(spot), spawns: (d.spawns ?? []).map(spot), towns: d.towns?.map(spot), mesa: cells(d.mesa ?? [], 4, row) };
  if (T?.a) out.terrain = { ...T, a: cells(T.a, 6, row) };
  if (T?.rim) {
    const was = []; for (let i = 0; i < T.rim.length; i += 2) for (let n = 0; n < T.rim[i]; n++) was.push(T.rim[i + 1]);
    const rim = [], N = (SHORE.end - SHORE.now) / CELL;
    for (let j = 0; j <= N; j++) { const z = SHORE.now + j * CELL, o = z < TOP ? back(z) : z, q = z > FOOT ? -1 : was[(o - SHORE.was) / CELL] ?? -1; if (rim.length && rim[rim.length - 1] === q) rim[rim.length - 2]++; else rim.push(1, q); }
    out.terrain.rim = rim;
  }
  const p = d.peaks ?? [], peaks = [];
  for (let i = 0; i + 5 <= p.length; i += 5) {
    const [x, z, ...k] = p.slice(i, i + 5), home = x < 66 && z > TOP && z < FOOT;
    peaks.push(x, home ? z : z + RISE, ...k);
    if (x > 110 && z > -96) peaks.push(x, z + ARM, ...k);
  }
  out.peaks = peaks;
  return out;
}
