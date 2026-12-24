// Cửa sông: chỗ sông gặp biển. Suối cũ trong rừng nằm sâu dưới khe, thấp hơn mặt biển gần 3 m, nên nước phải dâng dần lên cho ngang biển.
import { SEA } from './sea.js';

const REACH = 40, BLEND = 14;           // nước dâng dần trên chừng này mét sông; màu nước biển tan vào sông trên chừng này mét
const NEXT = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
const at = (ix, iz) => (iz + 1000) * 4096 + ix + 2048, un = (k) => [(k % 4096) - 2048, Math.floor(k / 4096) - 1000];

/** Loang từ các đỉnh gieo theo khoảng cách (m). go(ix, iz, d): có đi tiếp vào đỉnh này không. */
function spread(seeds, far, cell, go) {
  const D = new Map(), step = cell / 2, rows = Array.from({ length: Math.ceil(far / step) + 4 }, () => []);
  for (const k of seeds) { D.set(k, 0); rows[0].push(k); }
  for (const row of rows) for (const k of row) {
    const d = D.get(k), [x, z] = un(k);
    if (rows[Math.round(d / step)] !== row) continue;
    for (const [a, b, l] of NEXT) {
      const n = at(x + a, z + b), e = d + l * cell;
      if (e > far || (D.get(n) ?? 1e9) <= e + 1e-6 || !go(x + a, z + b, e)) continue;
      D.set(n, e); rows[Math.round(e / step)].push(n);
    }
  }
  return D;
}
/** Đỉnh biển có nước nằm sát nước sông. */
function* gates(T, wet) {
  for (const [k, e] of T.v) {
    if (e.q === undefined || !e.w) continue;
    const [x, z] = un(k);
    if (NEXT.some(([a, b]) => T.get(x + a, z + b)?.q === undefined && wet(x + a, z + b, e.b))) yield k;
  }
}

/** Bãi cát đắp ngang giữa biển và dòng sông (vẽ biển đè lên hay chạm vào sông): khơi thông đoạn ngắn nhất, rộng bằng lòng sông. */
function breach(T, cell, before) {
  const dry = (x, z) => { const e = T.get(x, z); return !!e && e.q !== undefined && !e.w; }, sea = [], river = [];
  for (const [k, e] of T.v) {
    if (e.q === undefined || e.w) continue;
    const [x, z] = un(k);
    if (T.origin(x, z, e.b).w !== null) { river.push(k); continue; }
    for (const [a, b] of NEXT) {
      const o = T.get(x + a, z + b);
      if (o?.q !== undefined) { if (o.w) sea.push(at(x + a, z + b)); } else if (T.surf(x + a, z + b, e.b) !== null) river.push(at(x + a, z + b));
    }
  }
  if (!sea.length || !river.length) return;
  const A = spread(new Set(sea), 5, cell, dry), B = spread(new Set(river), 5, cell, dry);
  for (const [k, d] of A) {
    if (!B.has(k) || d + B.get(k) > 4.8) continue;
    const [x, z] = un(k), e = T.get(x, z);
    if (e.w) continue;
    const { q, ...o } = e;
    before?.(x, z, e);
    T.set(x, z, { ...o, d: -SEA - Math.min(0.55, 0.04 + (4.8 - d - B.get(k)) * 0.5), s: SEA, w: true });
  }
}

/** Dâng nước sông thấp hơn biển lên ngang mặt biển ở cửa sông, rồi hạ dần về mực cũ khi đi ngược dòng. before(ix, iz, đỉnh cũ): để hoàn tác. */
export function joinSea(T, cell, before) {
  if (!T.hasSea) return;
  breach(T, cell, before);
  const seeds = [...gates(T, (x, z, b) => T.surf(x, z, b) !== null)];
  if (!seeds.length) return;
  // đáy biển trước cửa sông khơi sâu dần cho bằng lòng sông, nếu không sẽ lộ vạch ngang chỗ hai đáy gặp nhau
  const deep = seeds.map((k) => { const [x, z] = un(k); return Math.min(...NEXT.map(([a, b]) => { const e = T.get(x + a, z + b); return e && e.q === undefined && e.w ? e.d : 0; })); }).sort((a, b) => a - b)[seeds.length >> 1];
  const bank = (k) => { const [x, z] = un(k); return NEXT.some(([a, b]) => { const e = T.get(x + a, z + b); return e ? !e.w : T.surf(x + a, z + b, 0) === null; }); };
  for (const [k, d] of spread(seeds, 6, cell, (x, z) => { const e = T.get(x, z); return e?.q !== undefined && e.w; })) {
    const e = T.v.get(k), t = 1 - d / 6, to = e.d + (Math.max(-1.2, deep) - e.d) * t * t * (3 - 2 * t) * (bank(k) ? 0.25 : 1);
    if (to < e.d - 0.01) { const [x, z] = un(k); before?.(x, z, e); T.set(x, z, { ...e, d: to }); }
  }
  const b = T.v.get(seeds[0]).b, sea = b - SEA, fresh = (x, z) => T.get(x, z)?.q === undefined;
  let low = sea;
  spread(seeds, REACH, cell, (x, z) => { if (!fresh(x, z)) return false; const y = T.surf(x, z, b); if (y !== null) low = Math.min(low, y); return y !== null; });
  if (low > sea - 0.12) return;
  const level = (d) => { const t = Math.min(1, d / REACH); return sea + (low - sea) * t * t * (3 - 2 * t); };
  const D = spread(seeds, REACH, cell, (x, z, d) => fresh(x, z) && (T.surf(x, z, b) !== null || T.corner(x, z, b) < level(d) - 0.03));
  for (const [k, d] of D) {
    const [x, z] = un(k), e = T.get(x, z), y = level(d), was = T.surf(x, z, b);
    if (!d || (was !== null && was > y - 0.01)) continue;
    // bậc bờ vừa ngập thì khoét sâu thêm, nước mỏng quá sẽ trắng xoá bọt
    const base = e?.b ?? b, bed = Math.min(T.corner(x, z, b), y - 0.4) - base, p = e?.p ?? [];
    const sand = Math.min(1, Math.max(p[3] ?? 0, (y - base - bed) * 2 + 0.4)), rest = T.bare.map((_, i) => (p[i] ?? 0) * (1 - sand));
    rest[3] = sand;
    before?.(x, z, e ?? null);
    T.set(x, z, { d: bed, b: base, w: true, s: base - y, p: rest });
  }
}

/** Khoảng cách từ biển của các đỉnh nước sông vẽ thêm, để pha màu và nhịp sóng: Map đỉnh -> 1 (sát biển) … 0. */
export function brackish(T, cell) {
  const out = new Map();
  if (!T.hasSea) return out;
  const wet = (x, z) => { const e = T.get(x, z); return !!e && e.w && e.q === undefined; }, sea = new Set();
  // chạy sau mỗi khung tô: dò từ phía sông vì đỉnh sông ít hơn đỉnh biển nhiều
  for (const [k, e] of T.v) {
    if (!e.w || e.q !== undefined) continue;
    const [x, z] = un(k);
    for (const [a, b] of NEXT) { const o = T.get(x + a, z + b); if (o?.q !== undefined && o.w) sea.add(at(x + a, z + b)); }
  }
  for (const [k, d] of spread(sea, BLEND, cell, wet)) { const t = 1 - d / BLEND; out.set(k, Math.round(t * t * (3 - 2 * t) * 50) / 50); }
  return out;
}
