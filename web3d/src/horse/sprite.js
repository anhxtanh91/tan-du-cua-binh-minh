// Hình ngựa 2D: tô màu lông lên ảnh mã màu (tools/horse/gen_horse.py), ghép nửa người trên của nhân vật anim8 lên yên.
import * as THREE from 'three';
import { SheetSprite } from '../engine/sprite.js';
import { tex } from '../materials.js';
import SHEET from './sheet.json';
import { COATS } from './data.js';

const { k: K, lines: DEFAULT_LINES, dirs: DIRS = 5, zones, shades, sets } = SHEET, PX = 0.035 / K;
const PEOPLE = DIRS === 8 ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 7, 6, 5, 4];      // hàng anim8 khớp đúng 8 hướng S, SW, W, NW, N, NE, E, SE
const LINES_OF = (set) => sets[set].lines ?? DEFAULT_LINES;
const path = (set) => `hd2d/animals/horse_${set}.png`;
export const HORSE_IMGS = [...Object.keys(sets).map(path), 'hd2d/animals/horse_head.png'];
const FIXED = {
  sock: 'f0e6d2 d6c6ae a8967f 7c6a5c', white: 'fbf3e2 eadcc4 c4b298 96836f', saddle: '9a5a34 74402a 532c20 3a1e1a', cloth: 'c8483c 9c2f30 702026 4c161e', strap: '6e4630 50301f 3a2218 2a1814',
  pants: '6e5840 54412f 3e2f24 2c211c', boot: '5e3e2c 452c20 312018 241612', eye: '1c1014 1c1014 1c1014 1c1014', ink: '2b1418 2b1418 2b1418 2b1418', shine: 'ffffff ffffff ffffff ffffff', trim: 'f4cc5c cc9a34 98701f 684a16', steel: 'f0f0f4 b8bcc8 80848f 565a66',
};
const CLOTHS = { đỏ: FIXED.cloth, xanh: '4a78c0 34589a 26406f 1a2a4c', lục: '5a9a4c 3f7438 2d5429 1e381c', vàng: 'f0c24c c8942c 94661e 644214', tím: '9a62bc 73458f 523068 361f46', trắng: 'f2ecdc cfc6b2 a09684 746a5e' };
const hash = (a, b) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Chấm tròn rải so le: trả về khoảng cách tới tâm chấm gần nhất và số ngẫu nhiên của chấm đó. */
const dots = (u, v, w, h) => { const j = Math.floor(v / h), o = j % 2 ? w / 2 : 0, i = Math.floor((u + o) / w), n = hash(i, j); return [Math.hypot(u + o - (i + 0.35 + n * 0.3) * w, v - (j + 0.35 + hash(j, i) * 0.3) * h), n]; };
/** Hoa văn trên lông ngựa hiếm: (u, v) điểm trong ô ảnh, k sắc độ 0 sáng tới 3 tối; trả về màu hoặc null để giữ màu lông. */
const PATTERNS = {
  sao: (u, v, k) => { const n = hash(u, v), [d, m] = dots(u, v, 11, 10); return m < 0.4 && d < 0.6 ? 'ffffff' : m < 0.4 && d < 1.2 ? 'aab4ff' : n < 0.016 ? 'ffffff' : n < 0.04 ? 'b8c0ff' : n < 0.055 ? 'e0a8ff' : k > 0 && Math.abs(((u + v * 0.6) % 52) - 26) < 4 && n < 0.45 ? '6058b4' : null; },
  đốm: (u, v, k) => { const [d, n] = dots(u, v, 11, 9), r = 2 + n * 1.2; return d < r && k < 3 ? (d > r - 0.9 ? ['e8fff0', 'aee6c8', '6cb896'] : ['ffffff', 'cdf8de', '8cd6b2'])[k] : null; },
  hoa: (u, v, k) => { const [d, n] = dots(u, v, 17, 15), a = Math.atan2(v, u); return n > 0.8 ? null : d < 1 ? 'fff0a0' : d < 3.1 + 0.6 * Math.cos(a * 5) && k < 3 ? (d > 2.4 ? ['ffb8cc', 'f590b0', 'cc6488'] : ['ff94b6', 'ee6e98', 'b85078'])[k] : null; },
  chớp: (u, v, k) => { const z = Math.abs((v % 18) - 9), i = (u + z * 1.4 + Math.floor(v / 18) * 7) % 29; return i < 2.2 && hash(Math.floor((u + z) / 29), 3) < 0.8 ? (i < 0.9 ? ['ffffff', 'fffbd0', 'f8dc60', 'c89c30'] : ['fff27a', 'f4d840', 'd0a42c', '98741c'])[k] : null; },
  tuyết: (u, v, k) => { const [d, n] = dots(u, v, 13, 12); if (n < 0.6) { const a = Math.abs((u + v) % 2), b = Math.abs((u - v) % 2); if (d < 0.7) return 'ffffff'; if (d < 2.2 && (a < 0.5 || b < 0.5)) return k < 2 ? '8ed4ff' : '4f96d8'; } return hash(u, v) < 0.015 ? 'ffffff' : null; },
  vân_đá: (u, v, k) => { const w = Math.sin(v * 0.22 + hash(Math.floor(u / 16), Math.floor(v / 16)) * 3.1) * 4, p = Math.abs(((u + w + v * 0.45) % 24) - 12); return p < 0.7 ? (k < 2 ? 'ffb0c4' : 'ff5478') : p < 1.5 && hash(u, v) < 0.45 ? (k < 2 ? 'e8486c' : '9a2440') : null; },
  cực_quang: (u, v, k) => { if (k > 2) return null; const wave = Math.sin(u * 0.09 + v * 0.05) * 6 + Math.sin(u * 0.04) * 4, band = ((v + wave + u * 0.25) % 34 + 34) % 34; return band < 3.2 ? ['a8fff0', '66e8c8', '38a898'][k] : band < 6.4 ? ['b8f2ff', '5cc4ea', '3a7cb4'][k] : band < 9.2 && hash(u, v) < 0.65 ? ['e6b8ff', 'b278ea', '6f44a8'][k] : null; },
  bướm: (u, v, k) => { const [d, n] = dots(u, v, 13, 11); if (n < 0.62 && k < 3) { if (d < 0.75) return ['fff6c0', 'f2d074', 'c49440'][k]; if (d < 1.65 && hash(u, v) < 0.85) return ['f0c4ff', 'c484f2', '804ab4'][k]; } return hash(u, v) < 0.018 ? (hash(v, u) < 0.5 ? 'fff0a8' : 'e6b4ff') : null; },
  lông_vũ: (u, v, k) => { if (k > 2) return null; const row = Math.floor(v / 12), off = row % 2 ? 7 : 0, cx = ((u + off) % 14) - 7, cy = (v % 12) - 4, d = Math.hypot(cx, cy * 1.25); return cy > 0 && d > 4.2 && d < 5.3 ? ['ffd878', 'ee9238', 'a84220'][k] : (hash(u, v) < 0.014 ? 'ffe490' : null); },
};
const SPOTTED = ['coat', 'low'].map((z) => zones.indexOf(z));
const rgb = (s) => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));

const code = new Map();
/** Ảnh mã của một bộ dáng: mỗi điểm một số, 0 trống, còn lại 1 + vùng * 12 + sắc * 2 + (1 nếu che trước người cưỡi). */
function sheet(set) {
  if (!code.has(set)) {
    const i = tex(path(set)).image, c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data, a = new Uint8Array(c.width * c.height); for (let n = 0; n < a.length; n++) a[n] = d[n * 4];
    code.set(set, { a, w: c.width });
  }
  return code.get(set);
}
const abgr = ([r, g, b]) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
/** Bảng tra: mã điểm ảnh ra màu. Bảng màu bốn sắc được pha thành sáu. */
function palette(coat, cloth) {
  const c = COATS[coat], white = FIXED.white.split(' '), own = { coat: c.coat, low: c.low, mane: c.mane, tail: c.mane, hoof: c.hoof, muzzle: c.muzzle, ear: c.muzzle, sock: c.sock ? null : c.low, blaze: c.blaze ? white : c.coat, star: c.star ? white : c.coat, cloth: (CLOTHS[cloth] ?? FIXED.cloth).split(' ') }, out = new Uint32Array(256);
  zones.forEach((z, zi) => {
    const p = (own[z] ?? FIXED[z].split(' ')).map(rgb);
    for (let k = 0; k < shades; k++) { const t = (k / (shades - 1)) * 3, i = Math.min(2, Math.floor(t)), v = abgr(p[i].map((q, n) => Math.round(q + (p[i + 1][n] - q) * (t - i)))); out[1 + zi * 12 + k * 2] = out[2 + zi * 12 + k * 2] = v; }
  });
  return out;
}
/** Ô thứ i của hướng r nằm ở [cột, dòng] nào: mỗi hướng gấp thành số dòng của bộ đó. */
const cell = (set, i, r) => { const q = sets[set], lines = LINES_OF(set); return [i % q.cols, r * lines + Math.floor(i / q.cols)]; };
/** Tô ô (c0, r0) tới cols x rows ô của một bộ; over: chỉ các điểm che trước người cưỡi. */
function tint(coat, set, cloth, c0, r0, cols, rows) {
  const { a, w: aw } = sheet(set), { w, h, seat } = sets[set], pal = palette(coat, cloth), draw = PATTERNS[COATS[coat].pattern], im = new ImageData(cols * w, rows * h), px = new Uint32Array(im.data.buffer), over = seat ? new ImageData(cols * w, rows * h) : null, top = over && new Uint32Array(over.data.buffer), spotted = SPOTTED.map((z) => z * 12), seen = new Map();
  for (let y = 0; y < rows * h; y++) for (let x = 0, i = (r0 * h + y) * aw + c0 * w, o = y * cols * w; x < cols * w; x++, i++, o++) {
    const n = a[i];
    if (!n) continue;
    let c = pal[n];
    if (draw) { const z = n - 1 - ((n - 1) % 12); if (spotted.includes(z)) { const m = draw(x % w, y % h, Math.floor(((n - 1 - z) >> 1) * 0.6)); if (m) { if (!seen.has(m)) seen.set(m, abgr(rgb(m))); c = seen.get(m); } } }
    px[o] = c;
    if (top && !(n & 1)) top[o] = c;
  }
  return { im, over };
}
const onCanvas = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').putImageData(im, 0, 0); return c; };

/** Chân thấp nhất của từng hướng: hình nhìn thẳng thò xuống dưới mốc bàn chân, phải nhấc lên khỏi mặt đất. Tính theo đơn vị điểm ảnh của hình. */
let low = null;
function lows() {
  if (low) return low;
  const { a, w: aw } = sheet('bare'), { h, foot } = sets.bare, lines = LINES_OF('bare');
  return (low = Array.from({ length: DIRS }, (_, r) => { for (let y = h - 1; y > 0; y--) for (let l = 0; l < lines; l++) for (let x = 0, i = ((r * lines + l) * h + y) * aw; x < aw; x++, i++) if (a[i]) return Math.max(0, y + 1 - foot); return 0; }));
}

// ảnh đã tô: {t, refs}; không con nào dùng nữa thì giữ lại vài tấm mới nhất rồi bỏ, vì mỗi tấm nặng cả chục MB
const made = new Map(), SPARE = 4;
/** Tấm ảnh của một bộ dáng (bare: ngựa trần, gear: có yên, ride: có người cưỡi, wild: đang quật người trên lưng). Dùng xong phải drop(). */
function paint(coat, set, rider, cloth) {
  const key = [coat, set, rider, cloth].join(), had = made.get(key);
  if (had) { had.refs++; made.delete(key); made.set(key, had); return had; }
  const q = sets[set], lines = LINES_OF(set), { w, h } = q, { im, over } = tint(coat, set, cloth, 0, 0, q.cols, DIRS * lines), cv = onCanvas(im), g = cv.getContext('2d');
  if (over && rider) {
    const man = tex(`anim8/${rider}.png`).image, u = man.width / 768, lean = Array(q.count).fill(0);
    for (const [a, k] of [['run', 1], ['leap', 1], ['canter', 0.45]]) if (q.anims[a]) for (let i = 0; i < q.anims[a][1]; i++) lean[q.anims[a][0] + i] = k;
    const leanX = DIRS === 8 ? [0, -4, -7, -4, 0, 4, 7, 4] : [0, 4, 7, 4, 0];
    g.imageSmoothingEnabled = false;
    for (let r = 0; r < DIRS; r++) for (let c = 0; c < q.count; c++) {
      const [sx, sy] = q.seat[r][c], [cx, cy] = cell(set, c, r), to = leanX[r] * lean[c], down = Math.round(2 * lean[c]);
      g.save(); g.beginPath(); g.rect(cx * w, cy * h, w, h); g.clip();
      // rạp người khi phi: càng lên cao càng xô về trước
      for (let y = 0; y < 48; y++) g.drawImage(man, 0, (PEOPLE[r] * 64 + y) * u, 64 * u, u, cx * w + sx - 32 * K + Math.round(to * K * (Math.max(0, 46 - y) / 46) ** 1.2), cy * h + sy + (y - 46 + down) * K, 64 * K, K);
      g.restore();
    }
    g.drawImage(onCanvas(over), 0, 0);
  }
  const t = new THREE.CanvasTexture(cv), e = { t, refs: 1, key };
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  made.set(key, e);
  const idle = [...made.values()].filter((o) => !o.refs); for (const o of idle.slice(0, Math.max(0, idle.length - SPARE))) { o.t.dispose(); made.delete(o.key); }
  return e;
}
/** Ảnh chân dung bán thân phần đầu độ phân giải cao (228x176), không dùng sprite nhỏ trong game. */
export function portrait(coat) {
  const img = tex('hd2d/animals/horse_head.png')?.image;
  if (!img) {
    const c = document.createElement('canvas'); c.width = 76; c.height = 59;
    return c;
  }
  const W = img.width, H = img.height, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const src = g.getImageData(0, 0, W, H), d = src.data, pal = palette(coat, null), draw = PATTERNS[COATS[coat].pattern], spotted = SPOTTED.map((z) => z * 12), seen = new Map();
  const px = new Uint32Array(src.data.buffer);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, n = d[i * 4];
    if (!n) { px[i] = 0; continue; }
    let col = pal[n];
    if (draw) {
      const z = n - 1 - ((n - 1) % 12);
      if (spotted.includes(z)) {
        const m = draw(x >> 1, y >> 1, Math.floor(((n - 1 - z) >> 1) * 0.6));
        if (m) { if (!seen.has(m)) seen.set(m, abgr(rgb(m))); col = seen.get(m); }
      }
    }
    px[i] = col;
  }
  g.putImageData(src, 0, 0);
  return c;
}
/** Nước chạy hợp với tốc độ v khi sức phi là max: [dáng, nhịp chân]. */
export const gait = (v, max) => (v < 0.4 ? ['stand', 1] : v < 3 ? ['walk', 0.35 + v * 0.27] : v < max * 0.5 ? ['trot', 0.6 + v * 0.09] : v < max * 0.8 ? ['canter', 0.55 + (v / max) * 0.7] : ['run', 0.5 + (v / max) * 0.5]);
const ALIKE = { canter: 'run', trot: 'walk', flick: 'stand', shake: 'stand', swat: 'graze', dip: 'stand', graze: 'stand' }, MOVES = ['walk', 'trot', 'canter', 'run'];

/** Động tác xen vào khi đứng yên hoặc gặm cỏ: vẫy đuôi, rũ bờm. */
const IDLE = { stand: ['flick', 'shake'], graze: ['swat'] };

/** Đốm sáng bay quanh ngựa hiếm; horses.js dựng một cái cho cả cảnh, mọi HorseSprite có màu lông phát sáng đều rắc vào đây. */
export class Sparks {
  constructor(parent, n = 90) {
    this.n = n; this.i = 0; this.list = Array.from({ length: n }, () => ({ t: 9, life: 1, p: new THREE.Vector3(), s: 0, w: 0 })); this.m = new THREE.Matrix4(); this.c = new THREE.Color(); this.q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 4); this.one = new THREE.Vector3();
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), n);
    for (let i = 0; i < n; i++) this.mesh.setColorAt(i, this.c);
    this.mesh.frustumCulled = false; parent.add(this.mesh); this.update(0);
  }
  add(x, y, z, color) { const o = this.list[this.i = (this.i + 1) % this.n]; o.t = 0; o.life = 0.9 + Math.random() * 0.9; o.p.set(x, y, z); o.s = 0.05 + Math.random() * 0.08; o.w = Math.random() * 6; this.mesh.setColorAt(this.i, this.c.set(`#${color}`)); this.mesh.instanceColor.needsUpdate = true; }
  update(dt) {
    this.list.forEach((o, i) => { o.t += dt; const k = o.t / o.life; if (k >= 1) this.m.makeScale(0, 0, 0); else { o.p.y += dt * 0.42; o.p.x += Math.sin(o.w + o.t * 3) * dt * 0.25; this.m.compose(o.p, this.q, this.one.setScalar(o.s * Math.sin(k * Math.PI) * (0.75 + 0.25 * Math.sin(o.t * 17 + o.w)))); } this.mesh.setMatrixAt(i, this.m); });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export class HorseSprite {
  static sparks = null;
  /** 0 ban ngày .. 1 ban đêm: lông ngựa hiếm chỉ tự sáng khi trời tối, ban ngày để nguyên màu. */
  static night = 0;
  constructor(parent, coat, { set = 'bare', rider = null, cloth = null, scale = 1 } = {}) {
    this.root = new THREE.Group(); this.parent = parent; parent.add(this.root);
    this.dir = DIRS === 8 ? 6 : 2; this.flip = false; this.anim = this.want = 'stand'; this.t = Math.random() * 4; this.scale = scale; this.lift = 0; this.idle = 2 + Math.random() * 5;
    this.wear(coat, set, rider, cloth);
  }
  wear(coat, set, rider = null, cloth = null) {
    const key = [coat, set, rider, cloth].join();
    if (key === this.key) return;
    this.drop(); this.key = key; this.set = set;
    const { cols, h, foot, anims } = sets[set], lines = LINES_OF(set);
    this.sheet = paint(coat, set, rider, cloth);
    this.spr = new SheetSprite(this.sheet.t, { hf: cols, vf: DIRS * lines, px: PX * this.scale, offsetY: foot - h / 2, shaded: true, shadow: true }); this.root.add(this.spr.root);
    this.glow = COATS[coat].glow; this.spr.mat.emissiveMap = this.glow ? this.spr.tex : null;
    if (!anims[this.anim]) { this.anim = this.want = Object.keys(anims)[0]; this.t = 0; }
  }
  /** Trả tấm ảnh đang dùng. */
  drop() { if (!this.spr) return; this.spr.root.removeFromParent(); this.spr.mesh.geometry.dispose(); this.spr.mat.dispose(); for (const t of this.spr.texCache.values()) t.dispose(); this.sheet.refs--; this.spr = null; }
  /** Đổi dáng. Đứng sang gặm cỏ thì cúi xuống dần, gặm xong ngẩng lên dần; đổi nước chạy thì giữ nguyên nhịp chân. */
  play(name) {
    const { anims } = sets[this.set];
    while (!anims[name] && ALIKE[name]) name = ALIKE[name];
    if (name === this.want || !anims[name]) return;
    const was = this.want; this.want = name;
    if (anims.dip && (name === 'graze' ? was === 'stand' : was === 'graze' && name !== 'run')) { this.begin('dip'); this.back = name !== 'graze'; return; }
    const at = MOVES.includes(name) && MOVES.includes(this.anim) ? (this.t / anims[this.anim][1]) % 1 : 0;
    this.begin(name); this.t = at * anims[name][1];
  }
  begin(anim) { this.anim = anim; this.t = 0; }
  /** Quay theo véc-tơ (x, z) của thế giới; đủ 8 hướng thật thì không cần lật ngang (ánh sáng luôn chuẩn góc trên-trái). */
  face(x, z) {
    if (Math.hypot(x, z) < 1e-3) return;
    if (DIRS === 8) {
      const idx = ((Math.round(Math.atan2(x, z) / (Math.PI / 4)) % 8) + 8) % 8;
      this.dir = [0, 7, 6, 5, 4, 3, 2, 1][idx];
      this.flip = false;
      return;
    }
    const a = (Math.PI / 2 - Math.atan2(z, Math.abs(x))) / (Math.PI / 4);
    if (Math.abs(a - this.dir) > 0.62) this.dir = Math.max(0, Math.min(4, Math.round(a)));
    if (Math.abs(x) > 0.08 * Math.hypot(x, z)) this.flip = x < 0;
  }
  /** pace: nhịp chân nhanh chậm; at: đứng yên ở ô nào của dáng (0..1). */
  draw(dt, x, y, z, pace = 1, at = null) {
    const { anims } = sets[this.set], d = lows()[this.dir] * PX * this.scale;
    const [, m, f] = anims[this.anim], short = this.anim !== this.want;      // short: động tác một lần (cúi, vẫy đuôi, lắc đầu) xen vào giữa
    this.t += dt * f * (short ? 1 : pace);
    if (short && this.t >= m) this.begin(this.want);
    else if (at === null && IDLE[this.anim] && anims[IDLE[this.anim][0]] && (this.idle -= dt) < 0) { this.idle = 3 + Math.random() * 5; const l = IDLE[this.anim]; this.begin(l[Math.floor(Math.random() * l.length)]); }
    const [c, n] = anims[this.anim], i = at === null ? Math.floor(this.t) % n : Math.min(n - 1, Math.floor(at * n));
    this.spr.setFlip(this.flip);
    this.spr.frame(...cell(this.set, c + (this.anim === 'dip' && this.back ? n - 1 - i : i), this.dir));
    // nhấc chân gần lên khỏi mặt đất, kéo lại gần máy quay đúng chừng ấy cho hình vẫn nằm một chỗ trên màn
    this.root.position.set(x, y + d + this.lift, z + d * 2.4);
    if (this.glow) this.spr.mat.emissive.setScalar(0.02 + 0.3 * HorseSprite.night);
    if (this.glow && Math.random() < dt * 16) HorseSprite.sparks?.add(x + (Math.random() - 0.5) * 2.2, y + this.lift + 0.3 + Math.random() * 1.7, z + 0.25, this.glow);
  }
  free() { this.root.removeFromParent(); this.drop(); }
}
/** Bỏ các tấm ảnh đã tô khi rời cảnh. */
export function clearPaint() { for (const e of made.values()) e.t.dispose(); made.clear(); }
