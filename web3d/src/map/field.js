// Đồ nghề tính toán trên lưới ô vuông rộng w x h: nhiễu, khoảng cách tới ô gần nhất, hàng đợi ưu tiên. Dùng khi nặn cả bản đồ (highland.js, rings.js).
const INF = 1e9;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const hash = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Nhiễu trơn 0..1, đốm to chừng s mét; k: dãy nào. */
export const noise = (x, z, s, k) => { x /= s; z /= s; const i = Math.floor(x), j = Math.floor(z), u = x - i, w = z - j, a = u * u * (3 - 2 * u), b = w * w * (3 - 2 * w), l = (p, q, t) => p + (q - p) * t; return l(l(hash(i, j, k), hash(i + 1, j, k), a), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b); };

/** Khoảng cách (m, ô rộng step) từ mỗi ô tới ô gần nhất có on(k), và ô ấy là ô nào (-1: không có ô nào). */
export function nearest(on, w, h, step) {
  const n = w * h, d = new Float32Array(n).fill(INF), src = new Int32Array(n).fill(-1), up = new Int32Array(n).fill(-1);
  // dọc theo cột: ô có on gần nhất trong cùng cột
  for (let i = 0; i < w; i++) {
    let last = -1;
    for (let j = 0, k = i; j < h; j++, k += w) { if (on(k)) last = j; up[k] = last; }
    last = -1;
    for (let j = h - 1, k = (h - 1) * w + i; j >= 0; j--, k -= w) { if (up[k] === j) last = j; if (last >= 0 && (up[k] < 0 || last - j < j - up[k])) up[k] = last; }
  }
  // ngang theo hàng: đường bao dưới của các parabol
  const v = new Int32Array(w), z = new Float64Array(w + 1), g = new Float64Array(w);
  for (let j = 0; j < h; j++) {
    const o = j * w;
    let m = -1;
    for (let i = 0; i < w; i++) {
      const q = up[o + i];
      if (q < 0) continue;
      g[i] = (q - j) * (q - j);
      let s = -INF;
      while (m >= 0 && (s = (g[i] + i * i - g[v[m]] - v[m] * v[m]) / (2 * (i - v[m]))) <= z[m]) m--;
      if (m < 0) s = -INF;
      v[++m] = i; z[m] = s;
    }
    if (m < 0) continue;
    for (let i = 0, q = 0; i < w; i++) { while (q < m && z[q + 1] < i) q++; const c = v[q]; d[o + i] = Math.sqrt((c - i) * (c - i) + g[c]) * step; src[o + i] = up[o + c] * w + c; }
  }
  return { d, src };
}
/** Hàng đợi ưu tiên nhỏ nhất ra trước. */
export class Heap {
  constructor() { this.a = []; }
  push(v, k) { const a = this.a; let i = a.push([v, k]) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], end = a.pop(); if (a.length) { a[0] = end; for (let i = 0; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c][0] < a[m][0]) m = c; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; }
  get size() { return this.a.length; }
}
