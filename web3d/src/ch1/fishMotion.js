// Kiểu quẫy riêng của 80 loài: bẻ cong ô hình trong fish.png theo từng điểm ảnh, không cần vẽ thêm khung hình.
// Mỗi loài là một dòng trong MOVES: [nhịp, ...động tác]. Thêm loài mới thì thêm một dòng.
import { BASE } from '../materials.js';

/** Hình 84 món câu được: ô 80 x 56, mười ô mỗi hàng. */
export const SHEET = { w: 80, h: 56, cols: 10, img: new Image() };
SHEET.img.src = BASE + 'hd2d/fish/fish.png';
/** Khung vẽ rộng hơn ô hình để cá quẫy không bị cắt. */
export const STAGE = { w: 120, h: 80 };

const TAU = Math.PI * 2, sin = (x) => Math.sin(TAU * x), up01 = (x) => 0.5 + 0.5 * sin(x);
const sharp = (x) => { const s = sin(x); return Math.sign(s) * Math.sqrt(Math.abs(s)); };

const at = (f, run) => Object.assign(run, { f });

// Các động tác chạy ngược: từ điểm trên khung tìm ra điểm trên hình gốc. q.x dọc thân (đầu âm, đuôi dương), q.y ngang thân;
// q.u: 0 ở mõm, 1 ở chót đuôi; L, H: nửa dài, nửa rộng của con cá; t: giây; k: độ mạnh 0..1.
/** Sóng chạy từ đầu về đuôi. n: số sóng trên thân, f: lần mỗi giây, h: phần đầu lắc theo. */
const wave = (a, n, f, h = 0.15) => at(f, (q, t, k) => { q.y -= a * k * (h + (1 - h) * q.u * Math.sqrt(q.u)) * sin(f * t - n * q.u); });
/** Cong cả thân như cánh cung, đầu đuôi cùng vểnh. */
const bow = (a, f) => at(f, (q, t, k) => { const c = 2 * q.u - 1; q.y -= a * k * (c * c - 0.35) * sin(f * t); });
/** Như bow nhưng bật gắt. */
const snap = (a, f) => at(f, (q, t, k) => { const c = 2 * q.u - 1; q.y -= a * k * (c * c - 0.35) * sharp(f * t); });
/** Nghiêng cả con, tính bằng độ. */
const tilt = (deg, f, ph = 0) => at(f, (q, t, k) => { const r = (deg * k * sin(f * t + ph) * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), { x, y } = q; q.x = x * c + y * s; q.y = y * c - x * s; });
/** Nảy lên, trượt qua lại (theo màn hình). */
const hop = (a, f) => at(f, (q, t, k) => { q.lift(a * k * (Math.abs(sin(f * t)) - 0.5)); });
const slide = (a, f) => at(f, (q, t, k) => { q.push(a * k * sin(f * t)); });
/** Lật nghiêng quanh trục thân. */
const roll = (r, f) => at(f, (q, t, k) => { q.y /= Math.max(0.3, Math.cos(r * k * sin(f * t))); });
/** Từng khúc thân xoắn lần lượt. */
const twist = (a, n, f) => at(f, (q, t, k) => { q.y /= 1 - a * k * up01(f * t - n * q.u); });
/** Đuôi quạt về phía người xem: phần sau mốc co lại rồi duỗi ra. */
const fold = (a, f, from = 0.6) => at(f, (q, t, k) => { const m = (2 * from - 1) * q.L; if (q.x > m) q.x = m + (q.x - m) / (1 - a * k * up01(f * t)); });
/** Phình ra, xẹp lại. */
const puff = (a, f) => at(f, (q, t, k) => { const s = 1 + a * k * sin(f * t); q.x /= s; q.y /= s; });
/** Duỗi dài rồi co ngắn. */
const pump = (a, f) => at(f, (q, t, k) => { const s = a * k * sin(f * t); q.x /= 1 + s; q.y /= 1 - s; });
/** Vây trên dưới xoè ra, cụp vào; m: vây bắt đầu từ phần nào của nửa thân. */
const flare = (a, f, m = 0.5) => at(f, (q, t, k) => { const b = m * q.H, y = Math.abs(q.y); if (y > b) q.y = Math.sign(q.y) * (b + (y - b) / (1 + a * k * sin(f * t))); });
/** Vây dài phất phơ, càng xa thân càng trễ nhịp. */
const flow = (a, f) => at(f, (q, t, k) => { const v = Math.abs(q.y) / q.H; q.x -= a * k * v * v * sin(f * t - v * 0.6 - q.u * 0.5); });
/** Hai bên cùng vỗ như cánh, hoặc quạt so le như chân bơi. */
const flap = (a, f) => at(f, (q, t, k) => { const v = Math.abs(q.y) / q.H; q.x -= a * k * v * Math.sqrt(v) * sin(f * t); });
const paddle = (a, f) => at(f, (q, t, k) => { const v = q.y / q.H; q.x -= a * k * v * sin(f * t + (q.u > 0.5 ? 0.5 : 0)); });
/** Hất phần đầu, tới mốc to. */
const nod = (a, f, to = 0.45) => at(f, (q, t, k) => { if (q.u < to) q.y -= a * k * (1 - q.u / to) * sin(f * t); });
/** Há ngậm miệng: kéo hàm dưới xuống. */
const gape = (a, f, to = 0.24) => at(f, (q, t, k) => { if (q.u < to && q.y > 0) q.y -= Math.min(q.y, a * k * (1 - q.u / to) * up01(f * t)); });
/** Run bần bật. */
const shiver = (a, f) => at(f, (q, t, k) => { q.y -= a * k * sin(f * t) * sin(f * 0.37 * t); });

// Nhịp: [giây mỗi lượt, phần giãy mạnh trong lượt, độ mạnh lúc nghỉ]
const MOVES = {
  bitterling: [[0.9, 0.5, 0.3], wave(4, 0.5, 6), hop(3, 3)],
  pale_chub: [[1.2, 0.6, 0.3], wave(5, 0.8, 5), tilt(7, 2.5)],
  crucian: [[1.6, 0.5, 0.2], bow(7, 3), tilt(6, 1.5)],
  dace: [[1, 0.7, 0.35], wave(6, 1, 5.5), slide(3, 1)],
  carp: [[2, 0.55, 0.2], snap(8, 2), hop(4, 2)],
  koi: [[2.4, 0.8, 0.5], wave(6, 0.7, 2), roll(0.6, 1)],
  goldfish: [[1.8, 0.7, 0.4], fold(0.45, 3, 0.55), wave(4, 0.5, 3)],
  popeye: [[1.5, 0.6, 0.35], nod(4, 3), fold(0.5, 2, 0.5), flow(4, 2)],
  ranchu: [[1.3, 0.7, 0.4], tilt(13, 2), puff(0.05, 4)],
  killifish: [[0.6, 0.5, 0.2], snap(5, 5), hop(5, 3.3)],
  crawfish: [[1.4, 0.45, 0.25], fold(0.6, 4, 0.55), flap(5, 2)],
  softshell: [[2.2, 0.7, 0.4], paddle(6, 2), nod(3, 1)],
  snapping: [[2.6, 0.4, 0.3], paddle(5, 1.2), nod(5, 3, 0.3), tilt(8, 0.8)],
  tadpole: [[0.8, 0.8, 0.5], wave(8, 1.1, 5, 0)],
  frog: [[1.3, 0.5, 0.15], pump(0.16, 2), hop(8, 2), flap(3, 2)],
  goby: [[1.7, 0.35, 0.1], fold(0.4, 6, 0.65), nod(4, 3, 0.5)],
  loach: [[1.1, 0.9, 0.6], wave(7, 1.6, 4, 0.5)],
  catfish: [[2.1, 0.6, 0.25], wave(9, 0.6, 2.4, 0.3), gape(4, 1.5)],
  snakehead: [[1.9, 0.45, 0.2], twist(0.35, 0.8, 3), bow(9, 2)],
  bluegill: [[1.2, 0.5, 0.25], flare(0.25, 4), tilt(10, 3)],
  perch: [[1.5, 0.6, 0.2], flare(0.35, 2, 0.6), wave(5, 0.7, 4)],
  bass: [[2.3, 0.5, 0.2], gape(6, 2.4, 0.3), tilt(14, 1.2), wave(5, 0.6, 3.6)],
  tilapia: [[1.4, 0.5, 0.15], roll(0.9, 2), bow(5, 4)],
  pike: [[2.2, 0.3, 0.08], snap(11, 3), slide(5, 1.5)],
  smelt: [[0.7, 0.7, 0.4], wave(3, 1.2, 7, 0.4), hop(2, 4)],
  sweetfish: [[1.1, 0.6, 0.35], wave(5, 0.9, 4.2), roll(0.7, 2.1)],
  cherry: [[1.5, 0.65, 0.3], bow(7, 3.6), hop(5, 1.8)],
  char: [[1.8, 0.7, 0.3], twist(0.3, 1.2, 2.6), wave(6, 0.8, 2.6)],
  golden_trout: [[1.6, 0.6, 0.35], hop(8, 1.25), tilt(12, 1.25, 0.25), wave(4, 0.6, 5)],
  stringfish: [[2.8, 0.5, 0.2], wave(10, 1.1, 1.8, 0.35), roll(0.7, 0.9)],
  salmon: [[1.7, 0.55, 0.2], hop(7, 1.5), bow(8, 3), gape(3, 3)],
  king_salmon: [[2.5, 0.5, 0.2], tilt(16, 1), snap(8, 2), fold(0.3, 4, 0.7)],
  mitten_crab: [[1.2, 0.8, 0.4], paddle(4, 4), slide(6, 0.8)],
  guppy: [[0.9, 0.9, 0.6], fold(0.55, 4, 0.45), wave(3, 0.5, 4)],
  nibble: [[0.7, 0.6, 0.3], nod(3, 7, 0.4), wave(3, 0.8, 6)],
  angelfish: [[2.4, 0.8, 0.5], flow(6, 1.2), tilt(6, 0.9)],
  betta: [[2, 0.85, 0.55], flow(7, 1.8), fold(0.3, 1.8, 0.4), flare(0.12, 1)],
  neon: [[0.5, 0.6, 0.25], slide(5, 2), shiver(3, 7)],
  rainbowfish: [[1.3, 0.7, 0.35], roll(1, 1.6), flare(0.25, 3.2)],
  piranha: [[0.9, 0.6, 0.35], gape(6, 5, 0.3), snap(5, 4)],
  arowana: [[2.4, 0.6, 0.3], wave(8, 0.9, 2.2, 0.1), hop(6, 1.1), gape(3, 1.1)],
  dorado: [[1.6, 0.55, 0.25], hop(6, 2.2), snap(9, 2.2), tilt(10, 1.1)],
  gar: [[2.3, 0.4, 0.12], nod(8, 2.5, 0.6), gape(3, 5, 0.35)],
  arapaima: [[3, 0.5, 0.15], bow(11, 1.2), roll(0.5, 0.6)],
  bichir: [[1.9, 0.75, 0.45], wave(6, 1.5, 2.4, 0.4), flare(0.3, 3, 0.6)],
  sturgeon: [[2.9, 0.6, 0.25], wave(9, 0.8, 1.5, 0.3), nod(4, 3, 0.35)],
  sea_angel: [[1.6, 0.95, 0.7], flap(7, 2.2), hop(4, 1.1)],
  seahorse: [[1.8, 0.85, 0.5], fold(0.25, 1.5, 0.6), wave(5, 0.6, 1.5), hop(3, 3)],
  clownfish: [[1, 0.8, 0.5], tilt(12, 3), wave(3, 0.6, 3)],
  surgeonfish: [[1.3, 0.45, 0.2], fold(0.4, 7, 0.7), slide(4, 1.4)],
  butterflyfish: [[1.1, 0.65, 0.35], roll(0.8, 3), flow(3, 3)],
  napoleon: [[2.7, 0.7, 0.35], pump(0.07, 1.4), nod(5, 1.4, 0.5), wave(5, 0.5, 1.4)],
  lionfish: [[2.2, 0.8, 0.5], flare(0.3, 1.5, 0.35), flow(5, 1.5), tilt(5, 0.75)],
  blowfish: [[1.8, 0.7, 0.4], puff(0.14, 1.1), fold(0.4, 6, 0.75)],
  porcupine: [[1.5, 0.6, 0.3], puff(0.1, 2.4), tilt(18, 1.2), shiver(2, 8)],
  anchovy: [[0.6, 0.8, 0.5], shiver(4, 8), wave(4, 1, 8)],
  horse_mackerel: [[1.2, 0.6, 0.25], fold(0.35, 5, 0.65), bow(6, 5)],
  knifejaw: [[1.7, 0.5, 0.25], gape(4, 3), roll(0.8, 1.3), tilt(9, 2.6)],
  sea_bass: [[2, 0.6, 0.25], wave(8, 0.7, 3), gape(5, 1, 0.28)],
  red_snapper: [[1.9, 0.5, 0.15], flare(0.3, 2.5), bow(9, 2.5)],
  dab: [[1.4, 0.7, 0.35], flow(4, 3), snap(6, 1.8)],
  flounder: [[2.1, 0.65, 0.35], twist(0.45, 1.4, 1.8), flow(4, 1.8)],
  squid: [[1.5, 0.7, 0.4], pump(0.14, 1.5), wave(7, 0.9, 3, 0), hop(6, 0.75)],
  moray: [[2.5, 0.7, 0.45], wave(5, 1.3, 1.6, 0.8), gape(5, 1.6, 0.2)],
  ribbon_eel: [[1.6, 0.95, 0.7], wave(5, 2.2, 2.6, 0.9), flow(3, 1.3)],
  tuna: [[1.3, 0.75, 0.4], fold(0.3, 7, 0.75), wave(5, 0.4, 7, 0), tilt(5, 1)],
  marlin: [[2.2, 0.5, 0.2], tilt(17, 1.4), hop(5, 0.7), nod(5, 2.8, 0.5)],
  trevally: [[1.5, 0.6, 0.25], roll(0.7, 2.6), fold(0.45, 5.2, 0.7), bow(4, 2.6)],
  mahi: [[1.8, 0.7, 0.35], wave(8, 0.6, 3.2, 0), flare(0.2, 1.6), hop(5, 1.6)],
  sunfish: [[2.8, 0.85, 0.5], flare(0.22, 0.9, 0.55), tilt(11, 0.7), roll(0.5, 0.7)],
  ray: [[2, 0.9, 0.6], flap(8, 1.4), wave(6, 0.8, 1.4, 0)],
  saw_shark: [[1.7, 0.6, 0.25], nod(8, 4, 0.55), wave(6, 0.7, 2)],
  hammerhead: [[2.1, 0.7, 0.35], nod(6, 1.7, 0.35), wave(9, 0.9, 1.7, 0.1)],
  great_white: [[2.4, 0.55, 0.3], gape(6, 2, 0.28), snap(7, 1.5), tilt(9, 0.75)],
  whale_shark: [[3.4, 0.9, 0.6], wave(7, 0.5, 0.8, 0.2), roll(0.35, 0.4)],
  remora: [[1.2, 0.5, 0.2], roll(1.1, 2.4), wave(5, 1.3, 4.8)],
  football: [[2.3, 0.5, 0.35], gape(7, 1.3, 0.35), puff(0.06, 2.6), tilt(7, 0.9)],
  oarfish: [[3, 0.95, 0.65], wave(6, 1.9, 1.2, 0.7), twist(0.2, 1.9, 1.2)],
  barreleye: [[2, 0.6, 0.4], tilt(20, 0.6), shiver(2, 5), fold(0.3, 3, 0.7)],
  coelacanth: [[2.6, 0.75, 0.4], flow(5, 1), twist(0.25, 0.7, 1), snap(4, 2)],
};
export const HAS_MOVE = Object.keys(MOVES);
/** Những con vẽ đầu hướng lên trên thay vì quay sang trái. */
export const UPRIGHT = new Set(['crawfish', 'softshell', 'snapping', 'frog', 'mitten_crab', 'sea_angel', 'seahorse', 'squid', 'ray']);

const cells = new Map();
/** Đọc điểm ảnh của một ô hình và khuôn khổ con cá trong đó. */
function cell(f) {
  if (cells.has(f.id)) return cells.get(f.id);
  const { w, h, cols, img } = SHEET;
  if (!img.complete || !img.naturalWidth) return null;
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  c.canvas.width = w; c.canvas.height = h;
  c.drawImage(img, (f.i % cols) * w, Math.floor(f.i / cols) * h, w, h, 0, 0, w, h);
  const px = new Uint32Array(c.getImageData(0, 0, w, h).data.buffer);
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  px.forEach((v, i) => { if (v >>> 24) { const x = i % w, y = (i / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
  const o = { px, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, hw: (x1 - x0 + 1) / 2, hh: (y1 - y0 + 1) / 2 };
  cells.set(f.id, o);
  return o;
}

/** Độ mạnh ở giây thứ t: vừa lên khỏi nước thì giãy hết sức, sau đó giãy từng đợt theo nhịp của loài. */
function vigor([period, duty, rest], t) {
  const p = (t % period) / period, on = p < duty ? Math.sin((p / duty) * Math.PI) ** 0.5 : 0;
  return Math.max(rest + (1 - rest) * on * 0.85, 1 - Math.max(0, t - 0.8) / 0.6);
}

/** Khuôn khổ con cá trong ô hình: nửa rộng, nửa cao; null khi ảnh chưa tải xong. */
export const bounds = (f) => cell(f);
/** Hệ số nhanh thêm để loài quẫy chậm cũng kịp giãy trọn vòng trong một cái giật ngắn. */
export const haste = (f) => Math.max(1, 2.8 / Math.max(...(MOVES[f.id]?.slice(1) ?? [{ f: 3 }]).map((o) => o.f)));

/** Vẽ con cá đang quẫy vào ctx (khung STAGE). tone: [r, g, b] thì chỉ hiện bóng một màu; k: độ mạnh, bỏ trống thì theo nhịp của loài. */
export function drawFish(ctx, f, t, { tone = null, k = vigor(MOVES[f.id]?.[0] ?? [1, 1, 1], t) } = {}) {
  const src = cell(f), { w: W, h: H } = STAGE;
  if (!src) return false;
  const out = ctx.createImageData(W, H), dst = new Uint32Array(out.data.buffer), { px, cx, cy, hw, hh } = src;
  const ops = MOVES[f.id]?.slice(1) ?? [], up = UPRIGHT.has(f.id);
  const q = {
    x: 0, y: 0, L: up ? hh : hw, H: up ? hw : hh,
    get u() { return Math.min(1, Math.max(0, 0.5 + this.x / (2 * this.L))); },
    lift(a) { if (up) this.x += a; else this.y += a; },
    push(a) { if (up) this.y -= a; else this.x -= a; },
  };
  const ox = W / 2 - 0.5 + (cx - (SHEET.w - 1) / 2), oy = H / 2 - 0.5 + (cy - (SHEET.h - 1) / 2);
  for (let Y = 0, i = 0; Y < H; Y++) for (let X = 0; X < W; X++, i++) {
    q.x = up ? Y - oy : X - ox; q.y = up ? X - ox : Y - oy;
    for (const op of ops) op(q, t, k);
    const x = Math.round((up ? q.y : q.x) + cx), y = Math.round((up ? q.x : q.y) + cy);
    if (x < 0 || y < 0 || x >= SHEET.w || y >= SHEET.h) continue;
    let v = px[y * SHEET.w + x];
    if (tone && v >>> 24) {
      const l = 0.3 + 0.7 * Math.min(1, ((v & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + ((v >> 16) & 255) * 0.11) / 150);
      v = (0xff000000 | ((tone[2] * l) << 16) | ((tone[1] * l) << 8) | (tone[0] * l)) >>> 0;
    }
    dst[i] = v;
  }
  ctx.putImageData(out, 0, 0);
  return true;
}
