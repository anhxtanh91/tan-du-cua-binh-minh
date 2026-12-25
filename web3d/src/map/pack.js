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
export const pack = (d) => each(d, 'a', 'run', runs);
export const unpack = (d) => each(d, 'run', 'a', verts);
