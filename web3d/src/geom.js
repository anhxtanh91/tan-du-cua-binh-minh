// Hình học 2D trên mặt phẳng xz (chuyển từ woods_big.gd). Điểm là {x, y} với y = toạ độ z thế giới.
import * as THREE from 'three';

export const v2 = (x, y) => ({ x, y });
export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
export const mul = (a, s) => ({ x: a.x * s, y: a.y * s });
export const dot = (a, b) => a.x * b.x + a.y * b.y;
export const cross = (a, b) => a.x * b.y - a.y * b.x;
export const len = (a) => Math.hypot(a.x, a.y);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const norm = (a) => { const l = Math.hypot(a.x, a.y) || 1; return { x: a.x / l, y: a.y / l }; };
export const lerp2 = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Số ngẫu nhiên có hạt giống (mulberry32): cùng hạt giống thì cùng bản đồ. */
export function rng(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    f: next,
    range: (a, b) => a + (b - a) * next(),
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
  };
}

/** Catmull-Rom qua các điểm điều khiển, lấy mẫu mỗi ~step mét. */
export function smooth(pts, step = 1.0) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, n - 1)];
    const steps = Math.max(2, Math.floor(dist(p1, p2) / step));
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  out.push({ ...pts[n - 1] });
  return out;
}

export function distToLine(p, line) {
  let best = 1e9;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1];
    const abx = b.x - a.x, aby = b.y - a.y;
    const l2 = Math.max(abx * abx + aby * aby, 1e-6);
    const t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby) / l2, 0, 1);
    const dx = p.x - (a.x + abx * t), dy = p.y - (a.y + aby * t);
    const d = dx * dx + dy * dy;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

export function segCross(a, b, c, d) {
  const r = sub(b, a), s = sub(d, c);
  const den = cross(r, s);
  if (Math.abs(den) < 1e-6) return null;
  const t = cross(sub(c, a), s) / den;
  const u = cross(sub(c, a), r) / den;
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return add(a, mul(r, t));
  return null;
}

export function pointInPolygon(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Lưới tra nhanh khoảng cách tới một đường cong (dùng cho va chạm và đặt cây mỗi khung hình). */
export class LineIndex {
  constructor(line, cell = 4) {
    this.line = line;
    this.cell = cell;
    this.map = new Map();
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i], b = line[i + 1];
      const x0 = Math.floor(Math.min(a.x, b.x) / cell), x1 = Math.floor(Math.max(a.x, b.x) / cell);
      const z0 = Math.floor(Math.min(a.y, b.y) / cell), z1 = Math.floor(Math.max(a.y, b.y) / cell);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const k = x * 4096 + z;
        if (!this.map.has(k)) this.map.set(k, []);
        this.map.get(k).push(i);
      }
    }
  }
  /** Khoảng cách tới đường, chỉ chính xác khi nhỏ hơn `reach` (xa hơn thì trả về reach). */
  dist(p, reach = 8) {
    const c = this.cell, r = Math.ceil(reach / c);
    const cx = Math.floor(p.x / c), cz = Math.floor(p.y / c);
    let best = reach * reach;
    const line = this.line;
    for (let x = cx - r; x <= cx + r; x++) for (let z = cz - r; z <= cz + r; z++) {
      const segs = this.map.get(x * 4096 + z);
      if (!segs) continue;
      for (const i of segs) {
        const a = line[i], b = line[i + 1];
        const abx = b.x - a.x, aby = b.y - a.y;
        const l2 = Math.max(abx * abx + aby * aby, 1e-6);
        const t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby) / l2, 0, 1);
        const dx = p.x - (a.x + abx * t), dy = p.y - (a.y + aby * t);
        const d = dx * dx + dy * dy;
        if (d < best) best = d;
      }
    }
    return Math.sqrt(best);
  }
}

/** Ruy-băng phẳng theo đường cong. uv.x ngang 0..1, uv.y = mét dọc đường. */
export function ribbonGeometry(line, width, y) {
  const pos = [], uv = [], idx = [];
  let acc = 0;
  for (let i = 0; i < line.length; i++) {
    const a = line[Math.max(i - 1, 0)], b = line[Math.min(i + 1, line.length - 1)];
    const d = norm(sub(b, a));
    const nx = -d.y * width * 0.5, nz = d.x * width * 0.5;
    const p = line[i];
    if (i > 0) acc += dist(p, line[i - 1]);
    pos.push(p.x + nx, y, p.y + nz, p.x - nx, y, p.y - nz);
    uv.push(0, acc, 1, acc);
    if (i > 0) {
      const k = i * 2;
      idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(idx);
  return g;
}

/** Bộ gom tam giác: thêm tứ giác/tam giác với pháp tuyến và uv riêng, tự lật thứ tự đỉnh cho mặt trước quay về `face`. */
export class MeshBuilder {
  constructor() { this.pos = []; this.nrm = []; this.uv = []; }
  vert(p, n, t) {
    this.pos.push(p.x, p.y, p.z);
    this.nrm.push(n.x, n.y, n.z);
    this.uv.push(t ? t.x : 0, t ? t.y : 0);
  }
  tri(a, b, c, face, n, ta, tb, tc) {
    const e1 = new THREE.Vector3().subVectors(b, a), e2 = new THREE.Vector3().subVectors(c, a);
    const cr = e1.cross(e2);
    if (face && cr.dot(face) < 0) { [b, c] = [c, b]; [tb, tc] = [tc, tb]; }
    const nn = n || cr.normalize();
    this.vert(a, nn.x !== undefined ? nn : nn, ta); this.vert(b, nn, tb); this.vert(c, nn, tc);
  }
  /** Tam giác với pháp tuyến riêng mỗi đỉnh, giữ đúng thứ tự (mặt trước ngược chiều kim đồng hồ). */
  triN(a, b, c, na, nb, nc, ta, tb, tc) { this.vert(a, na, ta); this.vert(b, nb, tb); this.vert(c, nc, tc); }
  quad(a, b, c, d, face, n, ta, tb, tc, td) {
    this.tri(a, b, c, face, n, ta, tb, tc);
    this.tri(a, c, d, face, n, ta, tc, td);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    return g;
  }
}
