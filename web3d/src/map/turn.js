// Lật bản đồ để người chơi đi từ nam lên bắc. Bản đồ cũ đi từ bắc xuống nam; mọi thứ quanh làng Peacehaven và rừng Chương 1 giữ nguyên toạ độ,
// phần đất phía nam cũ lật lên phía bắc, Dãy Photonic dời lên cực bắc. Trái phải thì do khung hình soi gương lo (engine/mirror.js).
// File này chỉ lo hình học và số liệu, không phụ thuộc terrain.js; gọt đất, tô đường là việc của towns.js.
import { back } from './south.js';

const CELL = 0.5, TOP = -88, FOOT = 78;     // quanh làng, từ TOP tới FOOT: z giữ nguyên
const RISE = -780, FOLD = 440;              // Dãy Photonic dời lên bắc; dải núi soi gương lặp lại mỗi FOLD mét để kéo dài sang phần đất nới thêm phía tây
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

/** Đường ở phần đất quanh làng, theo toạ độ bây giờ (đường của bản đồ cũ ở đây bỏ hết). Cổng thành: Dawnlight tâm (218, -205), Sylvalen tâm (-15, -490), Aurelia tâm (610, -190), xem towns.js. */
export const TRAILS = [
  [[61, 21.4], [65, 14], [67.5, 2], [69, -14], [70, -34], [69, -54], [66, -76], [60, -100], [52, -126], [44, -152], [38, -186], [33, -222], [27, -256], [16, -286], [2, -314], [-12, -334], [-15, -346]],       // làng lên cổng nam Sylvalen
  [[104, 35], [112, 35.4], [121, 37.6], [130, 39.6], [141, 40], [156, 37.6], [172, 35.6], [200, 33], [236, 27], [276, 24], [318, 34], [358, 50], [396, 68], [440, 83], [490, 94], [540, 100], [582, 103], [600, 102], [608, 97], [610, 90], [610, 85.5]],        // qua cầu đá rồi sang phía tây, lên cổng nam Aurelia
  [[172, 35.6], [186, 26], [196, 8], [203, -20], [207, -52], [212, -84], [217, -112], [218, -128], [218, -141.8]],       // rẽ lên cổng nam Dawnlight
  [[138.6, -205], [131, -204.6], [124, -204], [116, -203.6], [102, -206], [84, -212], [64, -213], [48, -210], [35.4, -206]],        // cổng đông Dawnlight qua cầu, gặp đường làng đi Sylvalen
  [[218, -268.2], [217, -284], [211, -310], [207, -340], [200, -372], [194, -404], [189, -432], [181, -455], [169, -467], [155, -470], [132, -474], [114, -484], [104, -490]],      // cổng bắc Dawnlight sang cổng tây Sylvalen
  [[298, -205], [310, -204.8], [324, -201.4], [336, -195.6], [348, -191], [356, -190], [365.5, -190]],      // cổng tây Dawnlight sang cổng đông Aurelia
  [[44, -152], [28, -166], [6, -182], [-18, -194], [-46, -199], [-76, -200], [-102, -201], [-124, -203], [-138, -212], [-150, -222], [-168, -219], [-192, -223], [-220, -222], [-248, -216], [-272, -210]],      // ra Bến Thuyền Gió
  [[-124, -203], [-138, -194], [-158, -182], [-184, -172], [-212, -166], [-246, -163], [-276, -164]],     // ra hải đăng
  [[-133, -490], [-142, -489.4], [-152, -490]],
  [[-15, -635.8], [-14.4, -648], [-11, -664], [-13, -682]],
  [[8, 74], [8, 84], [11, 93], [13, 101]],
  [[-71, 74], [-68, 84], [-63, 92], [-60, 99]],
  [[854.5, -190], [862, -190.4], [880, -194], [902, -195], [926, -191]],      // cổng tây Aurelia, sang Dãy Iron-Soul
  [[610, -465.5], [610.4, -475], [614, -495], [612, -517], [606, -537]],      // cổng bắc Aurelia, lên Dãy Photonic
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
export const STREAM = curve([[122, -80], [121.6, -90], [119, -104], [116, -122], [119, -142], [125, -162], [127, -184], [124, -204], [123, -222], [127, -244], [132, -266], [131, -288], [127, -306], [129, -326], [136, -344], [144, -366], [148, -394], [150, -424], [154, -452], [155.6, -476], [153, -500], [149, -526], [152, -554], [161, -578], [170, -600], [174, -622]]);
/** Cầu đá ở chỗ đường gặp sông. */
export const BRIDGES = [[124, -204, 0], [155.2, -470, 0]];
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
    if (z < -96 && x > -10) for (const u of [FOLD - x, FOLD + x, 2 * FOLD - x, 2 * FOLD + x]) if (u < 960) peaks.push(u, z + RISE, ...k);
  }
  out.peaks = peaks;
  return out;
}
