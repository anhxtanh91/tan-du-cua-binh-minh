// Nén bản đồ để lưu: các đỉnh đất liền nhau trên cùng một hàng mà giống hệt nhau gộp thành một đoạn, nên biển rộng, nền tô đều chỉ tốn vài số.
// Trong bộ nhớ vẫn là `a`: [ix, iz, 4 số] mỗi đỉnh; trên đĩa là `run`: [iz, ix, số đỉnh, 4 số] mỗi đoạn.
import { key, unkey } from './gridkey.js';

const runs = (a) => {
  const at = new Map(), out = [];
  for (let i = 0; i + 5 < a.length; i += 6) at.set(key(a[i], a[i + 1]), i);      // trùng đỉnh thì lấy lần ghi sau
  let last = -9, head = 0;
  for (const k of Float64Array.from(at.keys()).sort()) {
    const i = at.get(k), h = head;
    if (k === last + 1 && out[h + 3] === a[i + 2] && out[h + 4] === a[i + 3] && out[h + 5] === a[i + 4] && out[h + 6] === a[i + 5]) out[h + 2]++;
    else { head = out.length; const [ix, iz] = unkey(k); out.push(iz, ix, 1, a[i + 2], a[i + 3], a[i + 4], a[i + 5]); }
    last = k;
  }
  return out;
};
const verts = (r) => { const a = []; for (let i = 0; i + 6 < r.length; i += 7) for (let n = 0; n < r[i + 2]; n++) a.push(r[i + 1] + n, r[i], r[i + 3], r[i + 4], r[i + 5], r[i + 6]); return a; };
const each = (d, from, to, f) => {
  const one = (o) => { if (!o?.[from]) return o; const { [from]: l, ...rest } = o; return { ...rest, [to]: f(l) }; };
  return { ...d, ...(d.terrain ? { terrain: one(d.terrain) } : {}), ...(d.towns ? { towns: d.towns.map((t) => (t.under ? { ...t, under: one(t.under) } : t)) } : {}) };
};
/** Đồi cũng vậy: `mesa` [ix, iz, số tầng, đất gốc] mỗi đỉnh, `hills` [iz, ix, số đỉnh, số tầng, đất gốc] mỗi đoạn. Bản đồ đang chờ dựng có thể mang cả hai. */
const rows = (m, had = []) => {
  const at = new Map(), out = [];
  const put = (ix, iz, n, b) => at.set(key(ix, iz), n * 65536 + b + 32768);
  for (let i = 0; i + 4 < had.length; i += 5) for (let n = 0; n < had[i + 2]; n++) put(had[i + 1] + n, had[i], had[i + 3], had[i + 4]);
  for (let i = 0; i + 3 < m.length; i += 4) put(m[i], m[i + 1], m[i + 2], m[i + 3]);
  let last = -9, was = -1;
  for (const k of Float64Array.from(at.keys()).sort()) {
    const v = at.get(k);
    if (k === last + 1 && v === was) out[out.length - 3]++; else { const [ix, iz] = unkey(k); out.push(iz, ix, 1, Math.floor(v / 65536), (v % 65536) - 32768); }
    last = k; was = v;
  }
  return out;
};
const cells = (h, m = []) => { const out = [...m]; for (let i = 0; i + 4 < h.length; i += 5) for (let n = 0; n < h[i + 2]; n++) out.push(h[i + 1] + n, h[i], h[i + 3], h[i + 4]); return out; };
export const pack = (d) => { d = each(d, 'a', 'run', runs); if (!d.mesa) return d; const { mesa, ...rest } = d; return { ...rest, hills: rows(mesa, d.hills) }; };
export const unpack = (d) => { d = each(d, 'run', 'a', verts); if (!d.hills) return d; const { hills, ...rest } = d; return { ...rest, mesa: cells(hills, d.mesa) }; };
