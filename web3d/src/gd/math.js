// Kiểu dữ liệu và hàm toán kiểu Godot cho phần logic chuyển từ GDScript (src/ch1): vector, màu, Dict, chuỗi định dạng.
export const TAU = Math.PI * 2;

export class Vector2 {
  constructor(x = 0, y = 0) { if (typeof x === 'object') { this.x = x.x; this.y = x.y; } else { this.x = x; this.y = y; } }
  static get ZERO() { return new Vector2(); }
  static get ONE() { return new Vector2(1, 1); }
  static get UP() { return new Vector2(0, -1); }
  static get DOWN() { return new Vector2(0, 1); }
  static get LEFT() { return new Vector2(-1, 0); }
  static get RIGHT() { return new Vector2(1, 0); }
  static get INF() { return new Vector2(Infinity, Infinity); }
  static from_angle(a) { return new Vector2(Math.cos(a), Math.sin(a)); }
  mk(x, y) { return new Vector2(x, y); }
  copy() { return this.mk(this.x, this.y); }
  set(v) { this.x = v.x; this.y = v.y; return this; }
  equals(v) { return v != null && this.x === v.x && this.y === v.y; }
  length() { return Math.hypot(this.x, this.y); }
  length_squared() { return this.x * this.x + this.y * this.y; }
  normalized() { const l = this.length(); return l > 0 ? new Vector2(this.x / l, this.y / l) : new Vector2(); }
  dot(v) { return this.x * v.x + this.y * v.y; }
  cross(v) { return this.x * v.y - this.y * v.x; }
  distance_to(v) { return Math.hypot(this.x - v.x, this.y - v.y); }
  distance_squared_to(v) { return (this.x - v.x) ** 2 + (this.y - v.y) ** 2; }
  direction_to(v) { return new Vector2(v.x - this.x, v.y - this.y).normalized(); }
  lerp(v, t) { return new Vector2(this.x + (v.x - this.x) * t, this.y + (v.y - this.y) * t); }
  rotated(a) { const c = Math.cos(a), s = Math.sin(a); return new Vector2(this.x * c - this.y * s, this.x * s + this.y * c); }
  orthogonal() { return new Vector2(this.y, -this.x); }
  angle() { return Math.atan2(this.y, this.x); }
  round() { return new Vector2(Math.round(this.x), Math.round(this.y)); }
  floor() { return new Vector2(Math.floor(this.x), Math.floor(this.y)); }
  abs() { return new Vector2(Math.abs(this.x), Math.abs(this.y)); }
  toString() { return `(${this.x}, ${this.y})`; }
}
export class Vector2i extends Vector2 {
  constructor(x = 0, y = 0) { super(x, y); this.x = Math.trunc(this.x); this.y = Math.trunc(this.y); }
  static get ONE() { return new Vector2i(1, 1); }
  static get ZERO() { return new Vector2i(); }
  static get DOWN() { return new Vector2i(0, 1); }
  mk(x, y) { return new Vector2i(x, y); }
}
export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { if (typeof x === 'object') { this.x = x.x; this.y = x.y; this.z = x.z; } else { this.x = x; this.y = y; this.z = z; } }
  static get ZERO() { return new Vector3(); }
  static get ONE() { return new Vector3(1, 1, 1); }
  static get UP() { return new Vector3(0, 1, 0); }
  static get DOWN() { return new Vector3(0, -1, 0); }
  static get RIGHT() { return new Vector3(1, 0, 0); }
  static get LEFT() { return new Vector3(-1, 0, 0); }
  mk(x, y, z) { return new Vector3(x, y, z); }
  copy() { return new Vector3(this.x, this.y, this.z); }
  set(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  equals(v) { return v != null && this.x === v.x && this.y === v.y && this.z === v.z; }
  length() { return Math.hypot(this.x, this.y, this.z); }
  length_squared() { return this.x ** 2 + this.y ** 2 + this.z ** 2; }
  normalized() { const l = this.length(); return l > 0 ? new Vector3(this.x / l, this.y / l, this.z / l) : new Vector3(); }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  cross(v) { return new Vector3(this.y * v.z - this.z * v.y, this.z * v.x - this.x * v.z, this.x * v.y - this.y * v.x); }
  distance_to(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
  distance_squared_to(v) { return (this.x - v.x) ** 2 + (this.y - v.y) ** 2 + (this.z - v.z) ** 2; }
  lerp(v, t) { return new Vector3(this.x + (v.x - this.x) * t, this.y + (v.y - this.y) * t, this.z + (v.z - this.z) * t); }
  toString() { return `(${this.x}, ${this.y}, ${this.z})`; }
}
const NAMED = { AQUA: 'ffff00', GOLD: 'ffd700', ORANGE: 'ffa500', WHITE: 'ffffff' };
export class Color {
  constructor(r = 0, g = 0, b = 0, a = 1) {
    if (typeof r === 'string') {
      let h = r.replace('#', '');
      if (h.length === 3) h = [...h].map((c) => c + c).join('');
      this.r = parseInt(h.slice(0, 2), 16) / 255; this.g = parseInt(h.slice(2, 4), 16) / 255; this.b = parseInt(h.slice(4, 6), 16) / 255;
      this.a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    } else if (typeof r === 'object') { this.r = r.r; this.g = r.g; this.b = r.b; this.a = g || r.a; } else { this.r = r; this.g = g; this.b = b; this.a = a; }
  }
  static get WHITE() { return new Color(1, 1, 1); }
  static get BLACK() { return new Color(0, 0, 0); }
  static get TRANSPARENT() { return new Color(1, 1, 1, 0); }
  static get AQUA() { return new Color('00ffff'); }
  static get GOLD() { return new Color(NAMED.GOLD); }
  static get ORANGE() { return new Color(NAMED.ORANGE); }
  copy() { return new Color(this.r, this.g, this.b, this.a); }
  set(c) { this.r = c.r; this.g = c.g; this.b = c.b; this.a = c.a; return this; }
  equals(c) { return c != null && this.r === c.r && this.g === c.g && this.b === c.b && this.a === c.a; }
  lerp(c, t) { return new Color(this.r + (c.r - this.r) * t, this.g + (c.g - this.g) * t, this.b + (c.b - this.b) * t, this.a + (c.a - this.a) * t); }
  css() { const k = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255); return `rgba(${k(this.r)},${k(this.g)},${k(this.b)},${this.a})`; }
}
export class Rect2 {
  constructor(x = 0, y = 0, w = 0, h = 0) { if (typeof x === 'object') { this.position = x.copy(); this.size = y.copy(); } else { this.position = new Vector2(x, y); this.size = new Vector2(w, h); } }
  get end() { return new Vector2(this.position.x + this.size.x, this.position.y + this.size.y); }
  copy() { return new this.constructor(this.position, this.size); }
  has_point(p) { const e = this.end; return p.x >= this.position.x && p.y >= this.position.y && p.x < e.x && p.y < e.y; }
  grow(k) { return new Rect2(this.position.x - k, this.position.y - k, this.size.x + 2 * k, this.size.y + 2 * k); }
}
export class Rect2i extends Rect2 {}

// ------------------------------------------------------------ Dictionary: khoá là thuộc tính riêng, d.hp / d['hp'] như thường
const kconv = (k) => (/^-?\d+$/.test(k) ? Number(k) : k);
export class Dict {
  constructor(o) { if (o) Object.assign(this, o); }
  static of(pairs) { const d = new Dict(); for (const [k, v] of pairs) d[k] = v; return d; }
  /** Đổi object JSON (lồng nhau) thành Dict. */
  static deep(v) {
    if (Array.isArray(v)) return v.map(Dict.deep);
    if (v && typeof v === 'object') { const d = new Dict(); for (const k of Object.keys(v)) d[k] = Dict.deep(v[k]); return d; }
    return v;
  }
}
const D = {
  has(k) { return Object.hasOwn(this, k); },
  get(k, def = null) { return Object.hasOwn(this, k) ? this[k] : def; },
  keys() { return Object.keys(this).map(kconv); },
  values() { return Object.values(this); },
  size() { return Object.keys(this).length; },
  is_empty() { return Object.keys(this).length === 0; },
  erase(k) { delete this[k]; },
  clear() { for (const k of Object.keys(this)) delete this[k]; },
  duplicate() { return new Dict(this); },
};
for (const k in D) Object.defineProperty(Dict.prototype, k, { value: D[k], enumerable: false, writable: true });

// ------------------------------------------------------------ mảng và chuỗi
const A = {
  size() { return this.length; },
  is_empty() { return this.length === 0; },
  has(v) { return this.some((x) => $eq(x, v)); },
  erase(v) { const i = this.findIndex((x) => $eq(x, v)); if (i >= 0) this.splice(i, 1); },
  remove_at(i) { this.splice(i, 1); },
  clear() { this.length = 0; },
  duplicate() { return this.slice(); },
};
for (const k in A) Object.defineProperty(Array.prototype, k, { value: A[k], enumerable: false, writable: true, configurable: true });
const S = {
  is_empty() { return this.length === 0; },
  to_int() { return parseInt(this, 10) || 0; },
  get_slice(d, i) { return this.split(d)[i] ?? ''; },
  trim_prefix(p) { return this.startsWith(p) ? this.slice(p.length) : String(this); },
  capitalize() { return this.replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()); },
};
for (const k in S) Object.defineProperty(String.prototype, k, { value: S[k], enumerable: false, writable: true, configurable: true });

// ------------------------------------------------------------ phép toán không rõ kiểu
const isV = (v) => v !== null && typeof v === 'object' && typeof v.copy === 'function';
export const $c = (v) => (isV(v) ? v.copy() : v);
export function $eq(a, b) { return a === b || (isV(a) && typeof a.equals === 'function' && a.equals(b)) || (a == null && b == null); }
export function $t(v) {
  if (v === null || v === undefined) return false;
  if (typeof v === 'object') { if (Array.isArray(v)) return v.length > 0; if (v instanceof Dict) return !v.is_empty(); return !v.$freed; }
  return !!v;
}
function op(a, b, f) {
  const na = typeof a === 'number', nb = typeof b === 'number';
  if (na && nb) return f(a, b);
  const v = na ? b : a;
  if (v instanceof Color) return na ? new Color(f(a, b.r), f(a, b.g), f(a, b.b), f(a, b.a)) : nb ? new Color(f(a.r, b), f(a.g, b), f(a.b, b), f(a.a, b)) : new Color(f(a.r, b.r), f(a.g, b.g), f(a.b, b.b), f(a.a, b.a));
  if (v instanceof Vector3) return na ? new Vector3(f(a, b.x), f(a, b.y), f(a, b.z)) : nb ? new Vector3(f(a.x, b), f(a.y, b), f(a.z, b)) : new Vector3(f(a.x, b.x), f(a.y, b.y), f(a.z, b.z));
  if (v instanceof Vector2) return na ? v.mk(f(a, b.x), f(a, b.y)) : nb ? v.mk(f(a.x, b), f(a.y, b)) : v.mk(f(a.x, b.x), f(a.y, b.y));
  throw new TypeError(`phép tính trên kiểu lạ: ${a} / ${b}`);
}
export function $add(a, b) { if (typeof a === 'string' || typeof b === 'string') return `${a}${b}`; if (Array.isArray(a)) return a.concat(b); return op(a, b, (x, y) => x + y); }
export const $sub = (a, b) => op(a, b, (x, y) => x - y);
export const $mul = (a, b) => op(a, b, (x, y) => x * y);
export const $div = (a, b) => op(a, b, (x, y) => x / y);
export const $neg = (a) => $mul(a, -1);
export const $idiv = (a, b) => Math.trunc(a / b);
export const $int = (v) => (typeof v === 'number' ? Math.trunc(v) : typeof v === 'string' ? parseInt(v, 10) || 0 : v ? 1 : 0);
export const $float = (v) => (typeof v === 'number' ? v : v == null ? 0 : Number(v) || 0);
export const $str = (...a) => a.map((v) => (v === null || v === undefined ? '<null>' : String(v))).join('');
export const $len = (v) => (typeof v === 'string' ? v.length : v.length());
export const $in = (v, c) => (typeof c === 'string' ? c.includes(v) : c.has(v));
export const $iter = (c) => (typeof c === 'number' ? Array.from({ length: c }, (_, i) => i) : c instanceof Dict ? c.keys() : c == null ? [] : c);
export const $get = (o, k) => (o instanceof Dict ? o.get(k) : o[k] ?? null);
export const $bind = (f, ...b) => (...a) => f(...a, ...b);
export const $sub_ = (o, p, f, v) => { const t = o[p]; t[f] = v; o[p] = t; };
export function $sort(a) { a.sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)); }
export function $sortBy(a, less) { a.sort((x, y) => (less(x, y) ? -1 : less(y, x) ? 1 : 0)); }
/** "%d / %02d / %s / %.1f / %+d / %%" như GDScript. */
export function $fmt(f, ...args) {
  let i = 0;
  return f.replace(/%(\+?)(0?)(\d*)(?:\.(\d+))?([dsf%])/g, (m, plus, zero, w, prec, t) => {
    if (t === '%') return '%';
    const v = args[i++];
    let s = t === 'd' ? String(Math.trunc(v)) : t === 'f' ? Number(v).toFixed(prec ?? 6) : $str(v);
    if (plus && v >= 0) s = '+' + s;
    return w ? s.padStart(Number(w), zero ? '0' : ' ') : s;
  });
}
/** Gắn hằng số của file GDScript lên lớp (Lop.HANG) và lên đối tượng (h.HANG). */
export function $consts(cls, o) { for (const k of Object.keys(o)) { Object.defineProperty(cls, k, { value: o[k], configurable: true }); Object.defineProperty(cls.prototype, k, { value: o[k], configurable: true, writable: true }); } }

// ------------------------------------------------------------ hàm toán toàn cục
export const clampf = (v, a, b) => Math.min(b, Math.max(a, v));
export const clampi = clampf;
export const clamp = clampf;
export const lerpf = (a, b, t) => a + (b - a) * t;
export const move_toward = (a, b, d) => (Math.abs(b - a) <= d ? b : a + Math.sign(b - a) * d);
export const fmod = (a, b) => a % b;
export const fposmod = (a, b) => ((a % b) + b) % b;
export const posmod = fposmod;
export const floor = Math.floor;
export const ceil = Math.ceil;
export const round = Math.round;
export const deg_to_rad = (d) => (d * Math.PI) / 180;
export const rad_to_deg = (r) => (r * 180) / Math.PI;
export const randf_range = (a, b) => a + Math.random() * (b - a);
export const randi = () => Math.floor(Math.random() * 4294967296);
export const smoothstep = (a, b, x) => { const t = clampf((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const is_instance_valid = (o) => o != null && !o.$freed;
export class RandomNumberGenerator {
  #s = (Math.random() * 2 ** 32) >>> 0;
  set seed(v) { this.#s = (v * 2654435761) >>> 0; }
  randf() { this.#s = (this.#s + 0x6d2b79f5) >>> 0; let t = this.#s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  randf_range(a, b) { return a + this.randf() * (b - a); }
}
export const Geometry2D = {
  is_point_in_polygon(p, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  },
};
export class AStar3D {
  pts = new Map(); links = new Map();
  add_point(id, p) { this.pts.set(id, p); this.links.set(id, new Set()); }
  connect_points(a, b) { this.links.get(a).add(b); this.links.get(b).add(a); }
  get_closest_point(p) { let best = -1, bd = Infinity; for (const [id, q] of this.pts) { const d = q.distance_squared_to(p); if (d < bd) { bd = d; best = id; } } return best; }
  get_point_path(a, b) {
    const g = new Map([[a, 0]]), from = new Map(), open = new Set([a]), goal = this.pts.get(b);
    while (open.size) {
      let cur = null, cf = Infinity;
      for (const id of open) { const f = g.get(id) + this.pts.get(id).distance_to(goal); if (f < cf) { cf = f; cur = id; } }
      if (cur === b) { const out = [this.pts.get(b).copy()]; while (from.has(cur)) { cur = from.get(cur); out.unshift(this.pts.get(cur).copy()); } return out; }
      open.delete(cur);
      for (const nb of this.links.get(cur)) { const c = g.get(cur) + this.pts.get(cur).distance_to(this.pts.get(nb)); if (c < (g.get(nb) ?? Infinity)) { g.set(nb, c); from.set(nb, cur); open.add(nb); } }
    }
    return [];
  }
}
