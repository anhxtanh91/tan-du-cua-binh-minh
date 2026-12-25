// Lật bản đồ để người chơi đi từ nam lên bắc. Bản đồ cũ đi từ bắc xuống nam; mọi thứ quanh làng Peacehaven và rừng Chương 1 giữ nguyên toạ độ,
// phần đất phía nam cũ lật lên phía bắc, Dãy Photonic dời lên cực bắc. Trái phải thì do khung hình soi gương lo (engine/mirror.js).
// Bản đồ kèm theo game (public/map/ch1.json) đã lật sẵn; ở đây chỉ còn phép đổi chỗ cho cây sinh bằng mã, và các tuyến đường, sông quanh làng.
import { back } from './south.js';

const TOP = -88, FOOT = 78;     // quanh làng, từ TOP tới FOOT: z giữ nguyên
const RISE = -2115;                          // Dãy Photonic dời lên bắc

/** Toạ độ bản đồ cũ -> bây giờ. */
export const turned = (x, z) => [x, z > FOOT ? back(z) : z < TOP ? z + RISE : z];

const steps = (a, b) => Math.max(10, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
export const curve = (l) => {
  const out = [], at = (i) => l[Math.min(l.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < l.length; i++) for (let s = 0; s < steps(at(i), at(i + 1)); s++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], t = s / steps(b, c), f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); out.push([f(0), f(1)]); }
  out.push(l[l.length - 1]);
  return out;
};
export const off = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
export const reach = (x, z, lines) => { let e = 1e9; for (const l of lines) for (let i = 1; i < l.length; i++) e = Math.min(e, off(x, z, l[i - 1], l[i])); return e; };

/** Đường cái quanh làng: cây có sẵn đứng trên đó thì ẩn. Đường xa hơn nằm trong JSON bản đồ, tô bằng cọ của F2. */
export const TRAILS = [
  [[61, 21.4], [65, 14], [67.5, 2], [69, -14], [70, -34], [69, -54], [66, -76], [60, -100], [52, -126], [44, -152], [38, -186], [33, -222], [27, -256], [16, -286], [2, -314], [-12, -334], [-28, -410]],       // lên bắc
  [[104, 35], [112, 35.4], [121, 37.6], [130, 39.6], [141, 40], [156, 37.6], [172, 35.6], [200, 33]],        // qua cầu đá rồi sang phía tây
  [[172, 35.6], [186, 26], [196, 8], [203, -20]],       // đi Dawnlight
  [[44, -152], [28, -166], [6, -182], [-18, -194], [-46, -199], [-76, -200], [-102, -201], [-124, -203], [-138, -212], [-150, -222], [-168, -219], [-192, -223], [-220, -222], [-248, -216], [-272, -210]],      // ra bờ đông
  [[-124, -203], [-138, -194], [-158, -182], [-184, -172], [-212, -166], [-246, -163], [-276, -164]],     // ra hải đăng
  [[8, 74], [8, 84], [11, 93], [13, 101]],
  [[-71, 74], [-68, 84], [-63, 92], [-60, 99]],
].map(curve);
/** Khúc sông ngay phía bắc làng, nối sông từ Dãy Photonic (trong JSON bản đồ) với khúc sông chảy qua Peacehaven. */
export const STREAM = curve([[112, -24], [122, -42], [118, -60], [126, -76], [121.6, -90], [119, -104], [116, -122], [119, -142], [125, -162], [127, -184], [124, -204], [123, -222], [127, -244], [132, -266], [131, -288], [127, -306], [129, -326], [136, -344], [144, -366], [160, -420]]);
/** Chỗ không để cây mọc: trên đường mới, dưới sông. */
export const onTrail = (x, z, d, lines = TRAILS, dry = false) => near(x, z, lines, d) || (!dry && near(x, z, [STREAM], d + 3.4));
const near = (x, z, lines, d) => lines.some((l) => l.some((p, i) => i && Math.abs(p[0] - x) < d + 4 && Math.abs(p[1] - z) < d + 4 && off(x, z, l[i - 1], p) < d));
