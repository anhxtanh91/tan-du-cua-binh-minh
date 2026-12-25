// Lật bản đồ để người chơi đi từ nam lên bắc. Bản đồ cũ đi từ bắc xuống nam; mọi thứ quanh làng Peacehaven và rừng Chương 1 giữ nguyên toạ độ,
// phần đất phía nam cũ lật lên phía bắc, Dãy Photonic dời lên cực bắc. Trái phải thì do khung hình soi gương lo (engine/mirror.js).
// File này chỉ lo hình học và số liệu, không phụ thuộc terrain.js; gọt đất, tô đường là việc của towns.js.
import { back } from './south.js';

const CELL = 0.5, TOP = -88, FOOT = 78;     // quanh làng, từ TOP tới FOOT: z giữ nguyên
const RISE = -3115, FOLD = 440;              // Dãy Photonic dời lên bắc; dải núi soi gương lặp lại mỗi FOLD mét để kéo dài sang phần đất nới thêm phía tây
const WIDE = 6084;                           // mép tây của dãy núi
const SHORE = { was: -232, now: -3344, end: 224 };      // hàng lưới đầu của `rim` trong bản đồ cũ và bây giờ (frontier.js)

/** Toạ độ bản đồ cũ -> bây giờ. */
export const turned = (x, z) => [x, z > FOOT ? back(z) : z < TOP ? z + RISE : z];

const steps = (a, b) => Math.max(10, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
export const curve = (l) => {
  const out = [], at = (i) => l[Math.min(l.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < l.length; i++) for (let s = 0; s < steps(at(i), at(i + 1)); s++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], t = s / steps(b, c), f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); out.push([f(0), f(1)]); }
  out.push(l[l.length - 1]);
  return out;
};
/** Đường dài qua đồng: đi theo các mốc của l, lượn sang hai bên tối đa amp mét, hai đầu giữ đúng chỗ và đúng hướng. */
const wander = (l, amp, seed) => {
  const c = curve(l), at = [0]; c.forEach((p, i) => { if (i) at.push(at[i - 1] + Math.hypot(p[0] - c[i - 1][0], p[1] - c[i - 1][1])); });
  const L = at[at.length - 1], out = [c[0]];
  for (let i = 1, s = 0; i < c.length - 1; i++) {
    if (at[i] - s < 28 || L - at[i] < 16) continue;
    s = at[i];
    const a = c[i - 1], b = c[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), w = amp * Math.min(1, Math.max(0, Math.min(s, L - s) - 20) / 90) * (0.65 * Math.sin(s * 0.021 + seed) + 0.35 * Math.sin(s * 0.047 + seed * 2.3));
    out.push([c[i][0] - ((b[1] - a[1]) / d) * w, c[i][1] + ((b[0] - a[0]) / d) * w]);
  }
  return [...out, c[c.length - 1]];
};
export const off = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
export const reach = (x, z, lines) => { let e = 1e9; for (const l of lines) for (let i = 1; i < l.length; i++) e = Math.min(e, off(x, z, l[i - 1], l[i])); return e; };

/** Đường cái, theo toạ độ bây giờ (đường của bản đồ cũ quanh làng bỏ hết). Cổng thành: Dawnlight tâm (860, -1150), Sylvalen tâm (60, -1700), Aurelia tâm (1870, -400), xem towns.js. */
export const TRAILS = [
  [[61, 21.4], [65, 14], [67.5, 2], [69, -14], [70, -34], [69, -54], [66, -76], [60, -100], [52, -126], [44, -152], [38, -186], [33, -222], [27, -256], [16, -286], [2, -314], ...wander([[-12, -334], [-28, -410], [-20, -520], [20, -640], [34, -760], [4, -880], [22, -1000], [72, -1110], [70, -1230], [30, -1340], [34, -1440], [58, -1520], [60, -1556]], 9, 1)],       // làng lên cổng nam Sylvalen
  [[104, 35], [112, 35.4], [121, 37.6], [130, 39.6], [141, 40], [156, 37.6], [172, 35.6], [200, 33], [236, 27], [276, 24], ...wander([[318, 34], [440, 58], [600, 60], [800, 20], [1000, 50], [1200, 10], [1400, 40], [1600, 0], [1760, -14], [1850, -50], [1870, -100], [1870, -124.5]], 10, 2)],        // qua cầu đá rồi sang phía tây, lên cổng nam Aurelia
  [[172, 35.6], [186, 26], [196, 8], [203, -20], ...wander([[210, -60], [230, -120], [300, -260], [360, -400], [470, -520], [560, -660], [660, -780], [760, -880], [830, -980], [858, -1060], [860, -1086.8]], 10, 3)],       // rẽ lên cổng nam Dawnlight
  wander([[780.6, -1150], [760, -1150], [680, -1130], [560, -1170], [470, -1150], [340, -1150], [240, -1100], [140, -1130], [72, -1110]], 8, 4),        // cổng đông Dawnlight qua cầu, gặp đường làng đi Sylvalen
  wander([[860, -1213.2], [860, -1240], [820, -1330], [700, -1400], [600, -1500], [480, -1520], [360, -1540], [280, -1630], [210, -1692], [179, -1700]], 9, 5),      // cổng bắc Dawnlight sang cổng tây Sylvalen
  wander([[940, -1150], [962, -1148], [1060, -1100], [1140, -980], [1260, -900], [1340, -760], [1450, -640], [1520, -500], [1590, -412], [1625.5, -400]], 10, 6),      // cổng tây Dawnlight sang cổng đông Aurelia
  [[44, -152], [28, -166], [6, -182], [-18, -194], [-46, -199], [-76, -200], [-102, -201], [-124, -203], [-138, -212], [-150, -222], [-168, -219], [-192, -223], [-220, -222], [-248, -216], [-272, -210]],      // ra Bến Thuyền Gió
  [[-124, -203], [-138, -194], [-158, -182], [-184, -172], [-212, -166], [-246, -163], [-276, -164]],     // ra hải đăng
  [[-58, -1700], [-67, -1699.4], [-77, -1700]],
  [[60, -1845.8], [60.6, -1858], [64, -1874], [62, -1892]],
  [[8, 74], [8, 84], [11, 93], [13, 101]],
  [[-71, 74], [-68, 84], [-63, 92], [-60, 99]],
  [[2114.5, -400], [2122, -400.4], [2140, -404], [2162, -405], [2186, -401]],      // cổng tây Aurelia, sang Dãy Iron-Soul
  [[1870, -675.5], [1870.4, -685], [1874, -705], [1872, -727], [1866, -747]],      // cổng bắc Aurelia, lên Dãy Photonic
  [[-229, -219.9], [-236, -226], [-241.6, -232.4], [-244.8, -237.2]],      // xuống bãi cát, tới chân cầu ván Bến Thuyền Gió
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
export const DEAD = [[126, 46, 152, 90]];
/** Sông từ chân Dãy Photonic chảy xuống giữa Dawnlight và Sylvalen, nối vào khúc sông có sẵn chảy qua Peacehaven. */
export const STREAM = curve([[122, -80], [121.6, -90], [119, -104], [116, -122], [119, -142], [125, -162], [127, -184], [124, -204], [123, -222], [127, -244], [132, -266], [131, -288], [127, -306], [129, -326], [136, -344],
  ...wander([[144, -366], [160, -420], [200, -520], [230, -640], [290, -760], [310, -900], [370, -1020], [400, -1150], [380, -1300], [420, -1440], [460, -1580], [430, -1720], [380, -1860], [400, -2000], [350, -2140], [300, -2300], [330, -2450], [270, -2600], [230, -2740], [190, -2860], [174, -2957]], 14, 7)]);
/** Bờ vịnh sát phía bắc rừng: nối bờ biển của phần đất đã lật với bờ biển cạnh làng. */
export const COVE = curve([[-107, -118], [-108, -107], [-115, -100], [-129, -95.5], [-143, -90.5], [-151, -83], [-156, -73]]);

/** Chỗ không để cây mọc: trên đường mới, dưới sông. */
export const onTrail = (x, z, d, lines = TRAILS, dry = false) => near(x, z, lines, d) || (!dry && near(x, z, [STREAM], d + 3.4));
const near = (x, z, lines, d) => lines.some((l) => l.some((p, i) => i && Math.abs(p[0] - x) < d + 4 && Math.abs(p[1] - z) < d + 4 && off(x, z, l[i - 1], p) < d));

const row = (iz) => { const z = iz * CELL; return z > FOOT ? Math.round(back(z) / CELL) : z < TOP ? null : iz; };
const cells = (l, n, f) => { const o = []; for (let i = 0; i + n <= l.length; i += n) { const iz = f(l[i + 1]); if (iz !== null) o.push(l[i], iz, ...l.slice(i + 2, i + n)); } return o; };
/** Số liệu JSON của bản đồ cũ theo toạ độ bây giờ. Đất, núi vẽ ở dải núi phía bắc cũ (z < TOP) bỏ đi, chỉ các ngọn núi được dời theo. */
export function turnData(d) {
  const T = d.terrain, spot = (o) => { const [x, z] = turned(o.x, o.z); return { ...o, x, z }; };
  const out = { ...d, objects: (d.objects ?? []).map(spot).filter((o) => !(o.p === 'xây:biển gỗ' && o.x > 150)), spawns: (d.spawns ?? []).map(spot), towns: d.towns?.map(spot), mesa: cells(d.mesa ?? [], 4, row) };
  if (T?.a) {
    // đường, vòng tô của bản đồ cũ ở phần đất đã lật không còn dẫn tới đâu: bỏ, chỉ giữ nước, cát và đất đắp
    const a = cells(T.a, 6, row), keep = [];
    for (let i = 0; i + 5 < a.length; i += 6) {
      const z = a[i + 1] * CELL;
      if (z < TOP && !a[i + 2] && a[i + 4] < 0 && a[i + 5] % 32768) { if (Math.floor(a[i + 5] / 32768)) keep.push(a[i], a[i + 1], ...a.slice(i + 2, i + 5), Math.floor(a[i + 5] / 32768) * 32768); continue; }
      keep.push(...a.slice(i, i + 6));
    }
    out.terrain = { ...T, a: keep };
  }
  if (T?.rim) {
    const was = []; for (let i = 0; i < T.rim.length; i += 2) for (let n = 0; n < T.rim[i]; n++) was.push(T.rim[i + 1]);
    const rim = [], N = (SHORE.end - SHORE.now) / CELL;
    for (let j = 0; j <= N; j++) { const z = SHORE.now + j * CELL, o = z < TOP ? back(z) : z, q = z > FOOT ? 12 : was[(o - SHORE.was) / CELL] ?? -1; if (rim.length && rim[rim.length - 1] === q) rim[rim.length - 2]++; else rim.push(1, q); }
    out.terrain.rim = rim;
  }
  const p = d.peaks ?? [], peaks = [];
  for (let i = 0; i + 5 <= p.length; i += 5) {
    const [x, z, ...k] = p.slice(i, i + 5), home = x < 66 && z > TOP && z < FOOT;
    peaks.push(x, home ? z : z + RISE, ...k);
    // dải núi sát mép bắc soi gương lặp lại suốt chiều ngang, thêm hai hàng nữa phía trước cho dày
    if (z < -96 && x > -10) for (let m = 0; m * FOLD - x < WIDE; m++) for (const u of m ? [m * FOLD - x, m * FOLD + x] : [x, -x]) for (const [n, dz] of [0, 40, 78].entries()) {
      const a = u + (n ? 34 * Math.sin(u * 0.013 + n * 2) + 60 * n : 0), b = z + RISE + dz + (12 + 9 * n) * Math.sin(u * 0.009 + n * 0.8) + 7 * n * Math.sin(u * 0.023);
      if ((m || n) && a > -150 && a < WIDE && b < -3070) peaks.push(+a.toFixed(1), +(m > 1 || n ? b : z + RISE).toFixed(1), ...k);
    }
  }
  out.peaks = peaks;
  return out;
}
