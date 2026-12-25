// Mạng lối mòn rẽ từ đường cái, theo kiểu khu rừng bên phải làng Peacehaven: ngõ cụt uốn khúc dẫn tới bãi đất trống, lối vòng ôm quanh gò đất rồi nhập lại đường.
import { FOLK, HAMLETS, LAIRS, WAYS } from './realm.js';

const hash = (a, b, c = 0) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (l, n) => { for (; n > 0; n--) l = l.map((p, i) => (i && i < l.length - 1 ? [0, 1].map((k) => (l[i - 1][k] + 2 * p[k] + l[i + 1][k]) / 4) : p)); return l; };
const STEP = 3.5, G = 12;

/**
 * roads: [{l, r, trail}]; open(x, z): chỗ đó còn trống, khô.
 * Trả về spurs (đường, cùng dạng với roads), glades (bãi trống {x, z, r, blobs}) và pockets (gò đất giữa lối vòng [x, z, bán kính, tầng, 1]).
 */
export function branches(roads, open) {
  const spurs = [], glades = [], pockets = [], grid = new Map(), cell = (x, z) => Math.floor(z / G) * 8192 + Math.floor(x / G);
  const put = (l, id) => { for (const [x, z] of l) { const k = cell(x, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z, id]); } };
  /** Cách đường khác bao xa (tối đa 24 m); skip: bỏ qua đường này khi điểm của nó nằm gần gốc rẽ. */
  const gap = (x, z, skip) => { let m = 24; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (const [u, w, id] of grid.get(cell(x + i * G, z + j * G)) ?? []) if (!skip?.(u, w, id)) m = Math.min(m, Math.hypot(u - x, w - z)); return m; };
  roads.forEach((r, i) => put(r.l, i));
  const busy = [...WAYS.map((w) => [w[2], w[3], 15]), ...FOLK.map((f) => [...f.at, 9]), ...HAMLETS.map((h) => [...h.at, 26]), ...LAIRS.map((l) => [l.x, l.z, l.R + 14])];
  const calm = (x, z) => busy.every((q) => Math.hypot(q[0] - x, q[1] - z) > q[2]);
  const fits = (l, id, roots, near) => l.every(([x, z], i) => open(x, z) && calm(x, z) && (roots.some(([u, w]) => Math.hypot(u - x, w - z) < near) || gap(x, z, (u, w, k) => k === id && roots.some(([p, q]) => Math.hypot(u - p, w - q) < 7)) > 9));
  const glade = (x, z, r, h) => { const g = { x, z, r, blobs: [[0, 0, r], [(h(31) - 0.5) * r * 1.5, (h(32) - 0.5) * r, r * 0.72], [(h(33) - 0.5) * r * 1.6, (h(34) - 0.5) * r * 1.1, r * 0.6]] }; glades.push(g); return g; };
  const axis = (l, i) => { const a = l[Math.max(0, i - 2)], b = l[Math.min(l.length - 1, i + 2)], e = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / e, (b[1] - a[1]) / e]; };

  /** Ngõ cụt rẽ từ điểm i của đường id sang bên s, dài L mét, cuối ngõ là bãi trống. */
  const spur = (id, l, i, s, L, h, deep) => {
    const [tx, tz] = axis(l, i), lean = (h(1) - 0.5) * 1.1, turn = h(2) < 0.5 ? -1 : 1, root = l[i];
    let a = Math.atan2(tx * s, -tz * s) + lean, [x, z] = root;
    const base = a, o = [root], n = Math.round(L / STEP);
    // uốn hai ba khúc: hướng đi lượn quanh hướng rẽ
    for (let k = 1; k <= n; k++) { a = base + turn * (0.95 * Math.sin((k / n) * 6.6 + h(3) * 1.5) + 0.45 * Math.sin(k * 0.62 + h(4) * 6)); x += Math.cos(a) * STEP; z += Math.sin(a) * STEP; o.push([x, z]); }
    const path = smooth(o, 2), r = 5.5 + h(5) * 3.5, end = [x + Math.cos(a) * r * 0.7, z + Math.sin(a) * r * 0.7];
    if (!fits(path, id, [root], 13) || !open(...end) || !open(end[0] + r, end[1]) || !open(end[0] - r, end[1]) || !open(end[0], end[1] + r) || !open(end[0], end[1] - r) || gap(...end) < r + 7 || !calm(...end)) return false;
    const me = roads.length + spurs.length;
    spurs.push({ id: `nhánh ${me}`, r: deep ? 1.3 : 1.6, l: path, trail: true, spur: true });
    put([...path, end], me);
    glade(...end, r, h);
    // nhánh lại rẽ nhánh
    if (!deep) for (const q of [0.45, 0.68]) if (h(40 + q * 10) < 0.6) { const j = Math.round(path.length * q); for (const w of h(9) < 0.5 ? [1, -1] : [-1, 1]) if (spur(me, path, j, w, L * (0.45 + 0.35 * h(7)), (c) => h(c + 60 + j), true)) break; }
    return true;
  };
  /** Lối vòng: rời đường ở i, phình ra tới D mét rồi nhập lại ở j. */
  const ring = (id, l, i, j, s, D, h) => {
    const a = l[i], b = l[j], ex = b[0] - a[0], ez = b[1] - a[1], e = Math.hypot(ex, ez), nx = (-ez / e) * s, nz = (ex / e) * s, n = Math.round((e + D * 1.6) / STEP), o = [];
    for (let k = 0; k <= n; k++) { const t = k / n, u = t - 0.13 * Math.sin(t * 2 * Math.PI) * h(1), q = Math.sin(Math.PI * t) ** 0.75 * D + Math.sin(Math.PI * t) * (5 * Math.sin(k * 0.55 + h(2) * 6) + 3.5 * Math.sin(k * 0.93 + h(3) * 6)); o.push([a[0] + ex * u + nx * q, a[1] + ez * u + nz * q]); }
    const path = smooth(o, 2);
    if (!fits(path, id, [a, b], 14)) return false;
    const me = roads.length + spurs.length, mid = path[path.length >> 1], c = [(a[0] + b[0]) / 2 + nx * D * 0.45, (a[1] + b[1]) / 2 + nz * D * 0.45];
    spurs.push({ id: `vòng ${me}`, r: 1.7, l: path, trail: true, spur: true });
    put(path, me);
    const R = Math.min(13, gap(...c) - 5);
    if (R > 5 && open(...c)) pockets.push([c[0], c[1], R, h(4) < 0.4 ? 1 : 2, 1]);
    if (h(5) < 0.6) for (const q of [0.5, 0.34, 0.66]) if (spur(me, path, Math.round(path.length * q), Math.sign((mid[0] - c[0]) * -axis(path, path.length >> 1)[1] + (mid[1] - c[1]) * axis(path, path.length >> 1)[0]) || 1, 24 + h(6) * 22, (k) => h(k + 90), true)) break;
    return true;
  };

  const main = roads.length;
  for (let id = 0; id < main; id++) {
    const { l, trail } = roads[id];
    for (let i = 5, run = 24, side = 1; i < l.length - 4; i++) {
      run += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
      if (run < (trail ? 46 : 36)) continue;
      const h = (n) => hash(Math.round(l[i][0] * 2), Math.round(l[i][1] * 2), n);
      let done = false;
      if (!trail && h(20) < 0.5) for (const span of [30, 24, 18]) for (const s of [side, -side]) { if (!done && i + span < l.length - 4) done = ring(id, l, i, i + span, s, 26 + h(21) * 22, h); }
      if (!done) for (const L of [38 + h(22) * 44, 34, 24]) for (const s of [side, -side]) if (!done) done = spur(id, l, i, s, L, h, trail);
      if (done) { side = -side; run = -h(23) * 22; } else run -= 8;
    }
  }
  return { spurs, glades, pockets };
}
