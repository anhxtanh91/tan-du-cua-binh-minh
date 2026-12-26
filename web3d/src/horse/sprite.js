// Hình ngựa 2D: tô màu lông lên sheet mã màu (tools/horse/gen_horse.py), ghép nửa người trên của nhân vật anim8 lên yên.
import * as THREE from 'three';
import { SheetSprite } from '../engine/sprite.js';
import { tex } from '../materials.js';
import SHEET from './sheet.json';
import { COATS } from './data.js';

export const HORSE_IMG = 'hd2d/animals/horse.png';
const { w: W, h: H, foot: FOOT, zones, sets } = SHEET, PX = 0.035, PEOPLE = [0, 7, 6, 5, 4];      // hàng của sheet anim8 ứng với năm hướng S, SE, E, NE, N
const FIXED = {
  sock: 'f0e6d2 d6c6ae a8967f 7c6a5c', white: 'fbf3e2 eadcc4 c4b298 96836f', saddle: '9a5a34 74402a 532c20 3a1e1a', cloth: 'c8483c 9c2f30 702026 4c161e', strap: '6e4630 50301f 3a2218 2a1814',
  pants: '6e5840 54412f 3e2f24 2c211c', boot: '5e3e2c 452c20 312018 241612', eye: '1c1014 1c1014 1c1014 1c1014', ink: '2b1418 2b1418 2b1418 2b1418',
};
const CLOTHS = { đỏ: FIXED.cloth, xanh: '4a78c0 34589a 26406f 1a2a4c', lục: '5a9a4c 3f7438 2d5429 1e381c', vàng: 'f0c24c c8942c 94661e 644214', tím: '9a62bc 73458f 523068 361f46', trắng: 'f2ecdc cfc6b2 a09684 746a5e' };
const rgb = (s) => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));

let code = null;
/** Sheet mã màu: R số thứ tự vùng, G sắc độ, B điểm che trước người cưỡi. */
function sheet() {
  if (!code) { const i = tex(HORSE_IMG).image, c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); code = { g, d: g.getImageData(0, 0, c.width, c.height) }; }
  return code;
}
function palette(coat, cloth) {
  const c = COATS[coat], own = { coat: c.coat, low: c.low, mane: c.mane, tail: c.mane, hoof: c.hoof, muzzle: c.muzzle, ear: [c.coat[1], c.coat[2], c.coat[3], c.coat[3]], patch: c.coat, sock: c.sock ? null : c.low, blaze: c.blaze ? FIXED.white.split(' ') : c.coat, star: c.star ? FIXED.white.split(' ') : c.coat, cloth: (CLOTHS[cloth] ?? FIXED.cloth).split(' ') };
  return zones.map((z) => (own[z] ?? FIXED[z].split(' ')).map(rgb));
}
/** Chân thấp nhất của từng hướng: hình nhìn thẳng thò xuống dưới mốc bàn chân, phải nhấc lên khỏi mặt đất. */
let low = null;
function lows() {
  if (low) return low;
  const { d } = sheet(), { row } = sets.bare;
  return (low = [0, 1, 2, 3, 4].map((r) => { for (let y = H - 1; y > 0; y--) for (let x = 0; x < W; x++) if (d.data[(((row + r) * H + y) * d.width + x) * 4 + 3]) return Math.max(0, y + 1 - FOOT); return 0; }));
}

const made = new Map();
/** Tấm ảnh của một bộ dáng (bare: ngựa trần, gear: có yên, ride: có người cưỡi, wild: đang quật người trên lưng). */
function paint(coat, set, rider, cloth) {
  const key = [coat, set, rider, cloth].join();
  if (made.has(key)) return made.get(key);
  const { d } = sheet(), q = sets[set], w = q.cols * W, h = 5 * H, pal = palette(coat, cloth), cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h), over = q.seat ? g.createImageData(w, h) : null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = ((q.row * H + y) * d.width + x) * 4;
    if (!d.data[i + 3]) continue;
    const c = pal[Math.round(d.data[i] / 12) - 1][Math.round(d.data[i + 1] / 60)], o = (y * w + x) * 4;
    im.data.set([...c, 255], o);
    if (over && d.data[i + 2]) over.data.set([...c, 255], o);
  }
  g.putImageData(im, 0, 0);
  if (over && rider) {
    const man = tex(`anim8/${rider}.png`).image, fast = Object.entries(q.anims).filter(([a]) => a === 'run' || a === 'leap').flatMap(([, [c, n]]) => Array.from({ length: n }, (_, i) => c + i));
    g.imageSmoothingEnabled = false;
    for (let r = 0; r < 5; r++) for (let c = 0; c < q.cols; c++) {
      const [sx, sy] = q.seat[r][c], lean = fast.includes(c) ? [0, 4, 7, 4, 0][r] : 0;
      g.save(); g.beginPath(); g.rect(c * W, r * H, W, H); g.clip();
      // rạp người khi phi: càng lên cao càng xô về trước
      for (let y = 0; y < 48; y++) g.drawImage(man, 0, PEOPLE[r] * 64 + y, 64, 1, c * W + sx - 32 + Math.round(lean * ((46 - y) / 46) ** 1.2), r * H + sy - 46 + y + (lean ? 2 : 0), 64, 1);
      g.restore();
    }
    const top = document.createElement('canvas'); top.width = w; top.height = h; top.getContext('2d').putImageData(over, 0, 0); g.drawImage(top, 0, 0);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  made.set(key, t);
  return t;
}
/** Hình đứng nghiêng của ngựa cho bảng chọn. */
export function portrait(coat, geared = true) {
  const set = geared ? 'gear' : 'bare', c = document.createElement('canvas'); c.width = W; c.height = H;
  c.getContext('2d').drawImage(paint(coat, set).image, sets[set].anims.stand[0] * W, 2 * H, W, H, 0, 0, W, H);
  return c;
}

export class HorseSprite {
  constructor(parent, coat, { set = 'bare', rider = null, cloth = null, scale = 1 } = {}) {
    this.root = new THREE.Group(); this.parent = parent; parent.add(this.root);
    this.dir = 2; this.flip = false; this.anim = 'stand'; this.t = Math.random() * 4; this.scale = scale; this.lift = 0;
    this.wear(coat, set, rider, cloth);
  }
  wear(coat, set, rider = null, cloth = null) {
    const key = [coat, set, rider, cloth].join();
    if (key === this.key) return;
    this.key = key; this.set = set;
    const t = paint(coat, set, rider, cloth), { cols } = sets[set];
    if (this.spr) this.spr.setSheet(t, cols, 5); else { this.spr = new SheetSprite(t, { hf: cols, vf: 5, px: PX * this.scale, offsetY: FOOT - H / 2, shaded: true, shadow: true }); this.root.add(this.spr.root); }
    if (!sets[set].anims[this.anim]) this.anim = Object.keys(sets[set].anims)[0];
  }
  play(name) { if (name !== this.anim && sets[this.set].anims[name]) { this.anim = name; this.t = 0; } }
  /** Quay theo véc-tơ (x, z) của thế giới; trễ một chút để khỏi nhấp nháy giữa hai hướng. */
  face(x, z) {
    if (Math.hypot(x, z) < 1e-3) return;
    const a = (Math.PI / 2 - Math.atan2(z, Math.abs(x))) / (Math.PI / 4);
    if (Math.abs(a - this.dir) > 0.62) this.dir = Math.max(0, Math.min(4, Math.round(a)));
    if (Math.abs(x) > 0.08 * Math.hypot(x, z)) this.flip = x < 0;
  }
  /** pace: nhịp chân nhanh chậm; at: đứng yên ở ô nào của dáng (0..1). */
  draw(dt, x, y, z, pace = 1, at = null) {
    const [c, n, fps] = sets[this.set].anims[this.anim], d = lows()[this.dir] * PX * this.scale;
    this.t += dt * fps * pace;
    this.spr.setFlip(this.flip);
    this.spr.frame(c + (at === null ? Math.floor(this.t) % n : Math.min(n - 1, Math.floor(at * n))), this.dir);
    // nhấc chân gần lên khỏi mặt đất, kéo lại gần máy quay đúng chừng ấy cho hình vẫn nằm một chỗ trên màn
    this.root.position.set(x, y + d + this.lift, z + d * 2.4);
  }
  free() { this.root.removeFromParent(); this.spr.mesh.geometry.dispose(); this.spr.mat.dispose(); }
}
/** Bỏ các tấm ảnh đã tô khi rời cảnh. */
export function clearPaint() { for (const t of made.values()) t.dispose(); made.clear(); }
