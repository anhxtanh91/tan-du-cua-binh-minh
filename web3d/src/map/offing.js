// Biển khơi phía tây: hàng triệu đỉnh lưới đều là một đỉnh OPEN dùng chung, không nằm trong bộ nhớ. Mặt nước ở đó là các ô lớn 8 m;
// mảng lưới nào của terrain.js đang dựng (đảo, bến, vịnh) thì tự vẽ, ô lớn chỗ đó nhường; mảng có bờ mà ở xa thì overview.js vẽ.
import * as THREE from 'three';
import { COL, ROW, SIDE } from './gridkey.js';
import { FAR, SEA, seaBed, seaMaterial } from './sea.js';

/** Bảng đỉnh của địa hình: khoá nằm trong biển khơi (cột x0 … x1 - 1) mà chưa ai sửa thì trả về đỉnh open. */
export class Verts extends Map {
  span(x0, x1, open) { this.x0 = x0 + COL; this.x1 = x1 + COL; this.open = open; return this; }
  /** Thêm biển tây: hàng mảng lưới cz thì từ mảng edge(cz) trở ra, trong các hàng c0 … c1. */
  beyond(edge, c0, c1) { this.c0 = c0 + ROW / 16; this.edge = Int32Array.from({ length: c1 - c0 + 1 }, (_, i) => edge(c0 + i) * 16 + COL); return this; }
  /** Thêm biển nam: các hàng đỉnh z0 … z1, cột nào cũng là biển khơi. */
  below(z0, z1) { this.z0 = z0 + ROW; this.z1 = z1 + ROW; return this; }
  far(k) { const c = k % SIDE, r = Math.floor(k / SIDE); return (r >= this.z0 && r <= this.z1) || (c >= this.x0 && c < this.x1) || c >= this.edge[Math.floor(k / SIDE / 16) - this.c0]; }
  get(k) { return super.get(k) ?? (this.far(k) ? this.open : undefined); }
  has(k) { return super.has(k) || this.far(k); }
  /** Có đỉnh riêng ghi ở đây không. */
  own(k) { return super.has(k); }
}
export const openSea = (bare) => ({ d: -seaBed(FAR), b: 0, w: true, s: SEA, q: FAR, p: bare.map((_, i) => (i === 3 ? 1 : 0)) });

/** Các ô nước từ x0 tới x1; own(cx, cz): mảng nào là biển khơi. Trả về hàm sync(terrain) để ẩn những ô terrain.js đã tự vẽ. */
export function buildOffing(zone, x0, x1, z0, z1, own = () => true) {
  const TILE = 8, N = 2, step = TILE / N, a = Math.round(x0 / TILE), b = Math.floor(x1 / TILE), parts = [];
  for (let c = Math.round(z0 / TILE); c < z1 / TILE; c += 20) {
    const d = Math.min(z1 / TILE, c + 20), w = (b - a) * N + 1, h = (d - c) * N + 1, pos = new Float32Array(w * h * 3), fill = (v) => new THREE.BufferAttribute(new Float32Array(w * h).fill(v), 1), g = new THREE.BufferGeometry();
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pos.set([a * TILE + i * step, -SEA, c * TILE + j * step], (j * w + i) * 3);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(w * h * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(w * h * 2), 2));
    g.setAttribute('shore', fill(FAR)); g.setAttribute('deepness', fill(seaBed(FAR) - SEA)); g.setAttribute('fresh', fill(0)); g.setAttribute('calm', fill(0));
    const m = new THREE.Mesh(g, seaMaterial());
    m.receiveShadow = true; m.renderOrder = -1; m.name = 'ground';
    zone.add(m);
    parts.push({ m, g, c, d, w, old: true });
  }
  let on = false;
  const draw = (T, p) => {
    p.old = false;
    const ix = [];
    for (let z = p.c; z < p.d; z++) for (let x = a; x < b; x++) {
      if (!own(x, z) || T.chunks.has(`${x},${z}`) || !T.vast(x, z)) continue;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const n = ((z - p.c) * N + j) * p.w + (x - a) * N + i; ix.push(n, n + p.w, n + 1, n + 1, n + p.w, n + p.w + 1); }
    }
    p.g.setIndex(ix);
  };
  return (T) => {
    if (!on) { on = true; T.watch.push((x, z) => { if (x >= a && x < b) for (const p of parts) if (z >= p.c && z < p.d) p.old = true; }); }
    for (const p of parts) if (p.old) draw(T, p);
  };
}
