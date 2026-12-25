// Bậc đất hai bên suối có sẵn. Suối bị lấp thì bậc bờ của nó cũng phải lấp theo, nếu không sẽ sót từng mảnh vách đá giữa bãi cỏ.
import { key } from './gridkey.js';

const REACH = 7;          // bậc bờ xa nước suối cũ nhất chừng này (m)
const SPARE = 1;          // khúc suối còn lại chỉ xa hơn chừng này (m) thì vẫn giữ bậc bờ
const SAND = 3;           // số thứ tự "Cát" trong SOILS: cọ sông rải cát xuống lòng mới

/**
 * Lấp phẳng các bậc bờ mà khúc suối cũ sát nó đã bị lấp (kể cả khi đã đào sông mới lên chỗ đó).
 * seeds: [ix, iz] các đỉnh đã sửa; blank, level: lớp tô và mực nước của đỉnh khô chưa tô gì; note(ix, iz, e): báo giá trị cũ trước khi đổi. Trả về số đỉnh đã lấp.
 */
export function clearBanks(T, cell, seeds, { blank, level }, note) {
  const R = Math.round(REACH / cell), id = key, seen = new Map();
  /** Đỉnh nhìn từ mặt đất ref: 0 đất thường, 1 suối cũ còn nguyên, 2 suối cũ đã lấp, 3 bậc bờ. */
  const look = (x, z, ref) => {
    const k = id(x, z);
    let s = seen.get(k);
    if (s === undefined) {
      const e = T.get(x, z), o = T.origin(x, z, e ? e.b : ref);
      if (o.w !== null) s = e && e.q === undefined && (!e.w || e.p[SAND] > 0.02) ? 2 : 1;
      else s = o.sunk ? 3 : 0;
      seen.set(k, s);
    }
    return s;
  };
  const gone = [];
  for (const [x, z] of seeds) { const e = T.get(x, z); if (e && look(x, z, e.b) === 2) gone.push([x, z, e.b]); }
  const todo = new Map();
  for (const [x, z, b] of gone) for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const k = id(x + i, z + j);
    if (!todo.has(k)) todo.set(k, look(x + i, z + j, b) === 3 ? [x + i, z + j, b] : null);
  }
  const list = [];
  for (const it of todo.values()) {
    if (!it) continue;
    const [x, z, b] = it, e = T.get(x, z);
    if (e && (e.w || e.q !== undefined || e.d > -0.02)) continue;
    let left = Infinity, lost = Infinity;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const s = look(x + i, z + j, b);
      if (s === 1) left = Math.min(left, Math.hypot(i, j)); else if (s === 2) lost = Math.min(lost, Math.hypot(i, j));
    }
    if (left * cell < lost * cell + SPARE) continue;
    list.push([x, z, e, b]);
  }
  for (const [x, z, e, b] of list) {
    note?.(x, z, e ?? null);
    T.set(x, z, { ...(e ?? { b, p: blank }), d: 0, w: false, s: level, ...(e ? { p: e.p.map((c, i) => (i === SAND ? 0 : c)) } : {}) });
  }
  smooth(T, list, look, { blank, level }, note);
  return list.length;
}

/** Sông mới đào ngay chỗ bậc bờ vừa lấp: nặn lại dốc bờ theo mép nước đã làm mềm, để bờ cong mượt chứ không gãy theo ô lưới. */
function smooth(T, list, look, { blank, level }, note) {
  const near = new Map(), out = [], W = [1, 4, 6, 4, 1];
  const wet = (x, z, b) => T.surf(x, z, b) !== null;
  for (const [x, z, , b] of list) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) near.set(`${x + i},${z + j}`, [x + i, z + j, b]);
  for (const [x, z, b] of near.values()) {
    const e = T.get(x, z), kind = look(x, z, b);
    if (e?.q !== undefined || kind === 1 || (kind === 3 && !e) || (!e && Math.abs(T.origin(x, z, b).y - b) > 0.05)) continue;
    let m = 0, y = 0, n = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      if (!wet(x + i, z + j, b)) continue;
      m += (W[i + 2] * W[j + 2]) / 256; y += T.surf(x + i, z + j, b); n++;
    }
    if (m < 0.02 || m > 0.9) continue;
    const s = e?.w ? e.s : Math.max(0.05, b - y / n), rise = (s * (0.5 - m)) / 0.35;
    const d = m < 0.5 ? Math.min(0, rise - s) : Math.min(e?.w && m > 0.7 ? e.d : 0, -s - (m - 0.5) * 1.6 - 0.02);
    out.push([x, z, e, { ...(e ?? { p: blank }), b: e?.b ?? b, d, w: d < -s, s: d < -s ? s : level }]);
  }
  for (const [x, z, e, v] of out) { note?.(x, z, e ?? null); T.set(x, z, v); }
}
