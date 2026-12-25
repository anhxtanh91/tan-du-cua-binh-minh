// Cửa sông: chỗ sông gặp biển. Suối cũ trong rừng nằm sâu dưới khe, thấp hơn cả mặt biển, nên nối ra biển thì nước dâng lên ngang mặt biển.
import { SIDE, key, unkey } from './gridkey.js';
import { SEA, brim } from './sea.js';

const REACH = 260, BLEND = 14, MELD = 8;      // mét: đi ngược dòng xa tới đâu; màu biển tan vào sông; san đáy hai bên cửa
const NEXT = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
const at = key, un = unkey;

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
/** Bờ biển dài hàng chục cây số mà sông chỉ gặp nó vài chỗ: hàm trả về true nếu quanh đỉnh k có nước sông, hoặc k ở vùng nướng sẵn (có suối cũ). */
function banksNear(T) {
  const S = new Set();
  for (const k of T.wets) { const [x, z] = un(k); for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) S.add(key((x >> 4) + a, (z >> 4) + b)); }
  return (k) => { const [x, z] = un(k); return S.has(key(x >> 4, z >> 4)) || (x > -384 && x < 136 && z > -180 && z < 160); };
}
/** Đỉnh biển có nước nằm sát nước sông. */
function* gates(T, wet) {
  const near = banksNear(T);
  for (const [k, e] of T.v) {
    if (e.q === undefined || !e.w || !near(k)) continue;
    const [x, z] = un(k);
    if (NEXT.some(([a, b]) => T.get(x + a, z + b)?.q === undefined && wet(x + a, z + b, e.b))) yield k;
  }
}

/** Bãi cát đắp ngang giữa biển và dòng sông (vẽ biển đè lên hay chạm vào sông): khơi thông đoạn ngắn nhất, rộng bằng lòng sông. */
function breach(T, cell, before) {
  const dry = (x, z) => { const e = T.get(x, z); return !!e && e.q !== undefined && !e.w; }, sea = [], river = [], near = banksNear(T);
  for (const [k, e] of T.v) {
    if (e.q === undefined || e.w || !near(k)) continue;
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

/**
 * Nối sông vào biển: mặt sông ở cửa ngang mặt biển, càng ngược dòng càng cao hoặc bằng chứ không thấp hơn, đáy hai bên nặn cho liền nhau.
 * x0: cột đỉnh ngoài cùng, từ đó ra là biển có sẵn (frontier.js). before(ix, iz, đỉnh cũ): để hoàn tác.
 */
export function joinSea(T, cell, x0, before) {
  breach(T, cell, before);
  const river = (x, z) => { const e = T.get(x, z); return e?.q === undefined; };
  const seeds = [...(T.hasSea ? gates(T, (x, z, b) => T.surf(x, z, b) !== null) : []), ...edge(T, x0)];
  if (!seeds.length) return;
  const b = T.v.get(seeds[0]).b, sea = b - SEA;
  // nước chỉ được chảy xuôi ra biển: khúc nào thấp hơn biển thì dâng ngang mặt biển, khúc cao hơn thì hạ dốc đều dần xuống
  const D = spread(seeds, REACH, cell, (x, z) => river(x, z) && (T.surf(x, z, b) !== null || T.corner(x, z, b) < sea - 0.03));
  const top = new Map(), far = [...D.keys()].filter((k) => river(...un(k))).sort((a, c) => D.get(c) - D.get(a));
  let least = 1e9;
  for (const k of far) {      // đi từ thượng nguồn xuống
    const d = D.get(k), was = T.surf(...un(k), b);
    least = Math.min(least, Math.max(sea, was ?? sea));
    top.set(k, Math.min(sea + (d < 1 ? 0 : 0.045 * (d - 1)), was === null || was <= sea ? sea : Math.min(was, least + 0.02)));
  }
  relax(top, 12, (k) => D.get(k) > 0 && D.get(k) < 40);
  const lowered = new Set();
  for (const [k, y] of top) {
    const [x, z] = un(k), e = T.get(x, z), was = T.surf(x, z, b);
    if (was !== null && Math.abs(was - y) < 0.01) continue;
    if (was > y) lowered.add(k);
    // bậc bờ vừa ngập thì khoét sâu thêm, nước mỏng quá sẽ trắng xoá bọt
    const base = e?.b ?? b, y0 = T.corner(x, z, b), bed = (was === null || y > was ? Math.min(y0, y - 0.4) : y0 + y - was) - base, p = e?.p ?? [];
    const sand = Math.min(1, Math.max(p[3] ?? 0, (y - base - bed) * 2 + 0.4)), rest = T.bare.map((_, i) => (p[i] ?? 0) * (1 - sand));
    rest[3] = sand;
    if (was === null && D.get(k) > BLEND) { rest.fill(0); rest[4] = 1; }      // vách khe suối vừa ngập: vẫn là đá
    before?.(x, z, e ?? null);
    T.set(x, z, { d: bed, b: base, w: base + bed < y - 0.005, s: base - y, p: rest });
  }
  // bờ sông ở cửa và ở khúc vừa hạ nước: gọt thành bãi cát thoải, càng xa biển càng dốc lại như bờ cũ
  const cap = new Map();
  let ring = [];
  for (const [k, y] of top) {
    const d = D.get(k), [x, z] = un(k), low = lowered.has(k) && NEXT.filter(([a, c]) => lowered.has(at(x + a, z + c))).length > 4 && ![[0, 0], ...NEXT].some(([a, c]) => T.origin(x + a * 5, z + c * 5, b).sunk);
    if ((d < BLEND || low) && T.v.get(k)?.w) { cap.set(k, [y, low ? 0.5 : 0.5 + 3 * (d / BLEND) ** 2]); ring.push(k); }
  }
  for (let i = 0; i < 10; i++) {
    const next = new Set();
    for (const k of ring) {
      const [x, z] = un(k), [y, m] = cap.get(k);
      if (!top.has(k) && T.corner(x, z, b) < y) continue;      // đã tới mặt đất, chỉ lấy thêm một vòng để tan cát vào cỏ
      for (const [a, c, l] of NEXT) {
        const n = at(x + a, z + c), h = y + m * l * cell, e = T.v.get(n), o = cap.get(n);
        if (x + a < x0 || top.has(n) && e?.w || (e?.q !== undefined && e.w) || (o && o[0] <= h + 1e-6) || T.mesa.at((x + a) * cell, (z + c) * cell)) continue;
        if (!e && T.surf(x + a, z + c, b) !== null) continue;
        cap.set(n, [h, m]); next.add(n);
      }
    }
    ring = [...next];
  }
  const slope = new Map([...cap].map(([k, c]) => [k, c[0]]));
  relax(slope, 3, (k) => !T.v.get(k)?.w);
  for (const [k, h] of slope) {
    const [x, z] = un(k), e = T.get(x, z);
    if (e?.w) continue;
    const base = e?.b ?? b, y = T.corner(x, z, b), p = e?.p ?? T.bare, sand = Math.max(p[3], y < base - 0.05 ? 1 : Math.min(1, 0.5 + (y - h) / cap.get(k)[1]));      // mép cát đúng ở chỗ hết gọt, nên cong mượt
    if (y <= h && sand - p[3] < 0.02) continue;
    const q = p.map((v, i) => (i === 3 ? 0 : v * (1 - sand)));
    q[3] = sand;
    before?.(x, z, e ?? null);
    T.set(x, z, { ...(e ?? { b: base, w: false, s: 0.22 }), d: Math.min(y, h) - base, p: q });
  }
  // đáy biển và lòng sông hai bên cửa: san cho dốc đều, càng xa cửa càng giữ nguyên
  const near = spread(seeds, MELD, cell, (x, z) => !!T.get(x, z)?.w), bed = new Map();
  for (const k of near.keys()) { const [x, z] = un(k); for (const [a, c] of [[0, 0], ...NEXT]) if (x + a >= x0) bed.set(at(x + a, z + c), T.corner(x + a, z + c, b)); }
  const old = new Map(bed);
  relax(bed, 20, (k) => near.has(k));
  for (const [k, d] of near) {
    const e = T.v.get(k), [x, z] = un(k), t = 1 - d / MELD, y = old.get(k) + (bed.get(k) - old.get(k)) * t * t * (3 - 2 * t), to = Math.min(y - e.b, -e.s - 0.03);
    if (Math.abs(to - e.d) < 0.01) continue;
    before?.(x, z, e);
    T.set(x, z, { ...e, d: to });
  }
}
/** Đỉnh sông vẽ tới sát cột x0: chảy thẳng ra biển phía tây dù chưa tô cọ "Biển" ở đó. */
function* edge(T, x0) { for (const k of T.wets) if (un(k)[0] === x0) yield k; }
/** Làm phẳng dần các giá trị trên lưới: mỗi vòng lấy trung bình với bốn đỉnh kề; free(k): đỉnh nào được đổi. */
function relax(m, turns, free) {
  const ks = [...m.keys()].filter(free), side = [1, -1, SIDE, -SIDE], next = new Float64Array(ks.length);
  for (let i = 0; i < turns; i++) {
    ks.forEach((k, j) => { let y = m.get(k), n = 1; for (const o of side) { const v = m.get(k + o); if (v !== undefined) { y += v; n++; } } next[j] = y / n; });
    ks.forEach((k, j) => m.set(k, next[j]));
  }
}

/**
 * Nước lợ: các đỉnh sông gần biển -> [độ mặn 1 (sát biển) … 0, khoảng cách tới bờ mượn của cửa sông, độ lặng sóng], để pha màu và nhịp sóng.
 * calm(k): độ lặng sóng của đỉnh biển.
 */
export function brackish(T, cell, x0, calm) {
  const out = new Map(), wet = (x, z) => { const e = T.get(x, z); return !!e && e.w && e.q === undefined; }, sea = new Set(edge(T, x0));
  // chạy sau mỗi khung tô: dò từ phía sông vì đỉnh sông ít hơn đỉnh biển nhiều
  if (T.hasSea) for (const k of T.wets) {
    const [x, z] = un(k);
    for (const [a, b] of NEXT) { const o = T.get(x + a, z + b); if (o?.q !== undefined && o.w) sea.add(at(x + a, z + b)); }
  }
  const D = spread(sea, BLEND, cell, wet), Q = new Map();
  for (const k of sea) Q.set(k, [T.v.get(k).q ?? brim(T, ...un(k), cell), T.v.get(k).q === undefined ? 0.7 : calm(k)]);
  for (const [k, d] of [...D].sort((a, b) => a[1] - b[1])) {
    let q = Q.get(k);
    if (!q) {
      const [x, z] = un(k), s = [0, 0, 0];
      for (const [a, b] of NEXT) { const o = Q.get(at(x + a, z + b)); if (o) { s[0] += o[0]; s[1] += o[1]; s[2]++; } }
      Q.set(k, q = [s[0] / s[2], s[1] / s[2]]);
    }
    const t = 1 - d / BLEND;
    out.set(k, [Math.round(t * t * (3 - 2 * t) * 50) / 50, Math.round(q[0] * 20) / 20, Math.round(Math.min(1, q[1] + d / 6) * 50) / 50]);
  }
  return out;
}

/** Độ lặng sóng của các đỉnh biển: 0 ở chỗ thoáng, 1 trong lạch hẹp, nơi sóng ngoài khơi không vào tới. Chỉ ghi các đỉnh > 0. */
export function stillness(T, x0) {
  const out = new Map(), rooms = new Map(), R = 96;
  if (!T.hasSea) return out;
  // mỗi vùng biển người chơi đào tính riêng một khung: hai vịnh có khi cách nhau cả mấy cây số
  for (const [k, e] of T.v) if (e.q !== undefined && T.native.get(k) !== e) {
    const [x, z] = un(k), n = key(Math.floor(x / R), Math.floor(z / R)), b = rooms.get(n);
    if (!b) rooms.set(n, [x, z, x, z]); else { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); }
  }
  while (rooms.size) {
    const [[first, box]] = rooms, todo = [first]; rooms.delete(first);
    while (todo.length) { const [i, j] = un(todo.pop()); for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const n = key(i + u, j + v), b = rooms.get(n); if (!b) continue; rooms.delete(n); todo.push(n); box[0] = Math.min(box[0], b[0]); box[1] = Math.min(box[1], b[1]); box[2] = Math.max(box[2], b[2]); box[3] = Math.max(box[3], b[3]); } }
    still(T, x0, box, out);
  }
  return out;
}
function still(T, x0, box, out) {
  const cell = [];
  const P = 24, ax = Math.max(x0, box[0] - P), az = box[1] - P, w = box[2] + P - ax + 1, h = box[3] + P - az + 1, M = new Float32Array(w * h).fill(-1e3);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = T.get(ax + i, az + j); if (e?.q !== undefined) { M[j * w + i] = ax + i === x0 && e.w ? Math.min(8.3, 6 + 0.4 * e.q) : e.q; cell.push(j * w + i); } }
  // chỗ xa bờ nhất quanh đó, trừ dần theo quãng đường đi trên mặt nước
  const sweep = (n, s) => {
    const i = n % w, j = (n / w) | 0;
    let v = M[n];
    for (const [a, b, c] of [[-s, 0, 0.2], [0, -s, 0.2], [-s, -s, 0.283], [s, -s, 0.283]]) { const p = i + a, q = j + b; if (p >= 0 && q >= 0 && p < w && q < h) v = Math.max(v, M[q * w + p] - c); }
    M[n] = v;
  };
  for (let r = 0; r < 2; r++) { for (let c = 0; c < cell.length; c++) sweep(cell[c], 1); for (let c = cell.length; c--;) sweep(cell[c], -1); }
  for (const n of cell) { const t = Math.min(1, Math.max(0, (9.2 - M[n]) / 1.2)); if (t > 0.01) out.set(at(ax + (n % w), az + ((n / w) | 0)), Math.round(t * t * (3 - 2 * t) * 50) / 50); }
}
