// Thành phố nằm trong bản đồ lớn: vị trí ghi ở khoá `towns` của JSON bản đồ [{id, x, z}], x và z là tâm thành phố.
// File này chỉ lo dữ liệu bản đồ (dọn chỗ, nối đường); dựng hình là map/townsite.js.
import { BARE, CELL, cover, key } from './terrain.js';
import { COAST } from './frontier.js';
import { HARBOR, west } from './south.js';
import { inBay } from './shorefit.js';
import { STREAM, TRAILS, off, onTrail } from './turn.js';
import * as dawnlight from '../dawnlight/plan.js';
import * as sylvalen from '../sylvalen/plan.js';
import * as aurelia from '../aurelia/plan.js';
import * as aethelport from '../city/plan.js';
import * as bengio from '../bengio/plan.js';

/** Chỗ đứng mặc định: nơi người chơi đã đặt trong F2. Dời chỗ mặc định của Aethelport thì sửa cả bờ biển trong south.js; Bến Thuyền Gió ở đúng chỗ này thì khớp bờ có sẵn, chỗ khác thì khoét vịnh. */
export const TOWNS = [{ id: 'dawnlight', x: 403, z: -516 }, { id: 'sylvalen', x: -94, z: -677 }, { id: 'aurelia', x: 949, z: -568 }, { id: 'bengio', x: -262, z: -276 }, { id: 'aethelport', ...HARBOR }];
export const NAMES = { dawnlight: 'Trấn Dawnlight', sylvalen: 'Sylvalen', aurelia: 'Kinh đô Aurelia', bengio: 'Bến Thuyền Gió', aethelport: 'Cảng Aethelport' };
/** Mặt bằng của từng nơi; clear: dọn đất, cây tới cách hàng rào chừng này (Sylvalen mang theo cả vòng cây ngoài tường, Aurelia mang theo ruộng lúa); bay: làng đứng trên biển, đất dưới chân để shorefit.js lo; port: thành phố trên đất liền có bến nhìn ra biển. */
export const PLANS = { dawnlight: { ...pick(dawnlight), clear: 3.4 }, sylvalen: { ...pick(sylvalen), clear: 21 }, aurelia: { ...pick(aurelia), clear: 46 }, bengio: { ...pick(bengio), clear: 2, bay: true, shore: bengio.shore, sand: bengio.sand }, aethelport: { ...pick(aethelport), clear: 23, port: true, shore: aethelport.shore, QUAY: aethelport.QUAY } };
/** Trên biển khơi, nơi đỉnh lưới không ghi gì nghĩa là nước. */
const afloat = (x, z) => x <= COAST + CELL || x >= Math.min(west(Math.floor((z - CELL) / 8)), west(Math.floor((z + CELL) / 8))) * 8 - CELL;
function pick({ A, B, edge }) { return { A, B, edge }; }

export const home = (t, T = TOWNS) => T.some((q) => q.id === t.id && q.x === t.x && q.z === t.z);
/** Điểm (x, z) nằm trong thành phố t. */
export const within = (t, x, z, d = PLANS[t.id].clear) => { const { A, B, edge, clear } = PLANS[t.id], r = Math.max(21, clear); return Math.abs(x - t.x) < A + r && Math.abs(z - t.z) < B + r && edge(x - t.x, z - t.z) < d; };
/** Dời thành phố id tới (x, z). Mọi thứ dưới chân chỗ mới (đất, biển, sông, đồi, đồ vật) cất vào `under` của nó, nhấc đi thì trả lại nguyên vẹn. Đường và cầu ngoài thành đứng yên: người chơi tự nối bằng cọ đường. */
/** San mặt đất (khoá relief) trong khung b (đỉnh lưới 0,5 m), chỗ foot(x, z) đúng, về một cao độ cho thành phố đứng. */
function evenOut(d, foot, b) {
  if (!d.relief?.relief) return d;
  const [gx, gz, s, w, h] = d.relief.grid, r = d.relief.relief.slice(), n = w * h, l = [];
  for (let j = Math.max(0, Math.floor((b[1] * CELL - gz) / s)); j <= Math.min(h - 1, (b[3] * CELL - gz) / s); j++) for (let i = Math.max(0, Math.floor((b[0] * CELL - gx) / s)); i <= Math.min(w - 1, (b[2] * CELL - gx) / s); i++) if (foot(gx + i * s, gz + j * s)) l.push(j * w + i);
  const y = Math.round(l.reduce((t, k) => t + r[k], 0) / Math.max(1, l.length) / 256) * 256;
  for (const k of l) { r[k] = y; r[2 * n + k] = 0; if (r.length > 3 * n) r[3 * n + k] = 0; }
  return { ...d, relief: { ...d.relief, relief: r } };
}
export function moveTown(d, id, x, z) {
  const t = d.towns.find((q) => q.id === id), P = PLANS[id], old = Array.isArray(t.under) ? { a: t.under } : t.under, { under: _, ...bare } = t, next = { ...bare, x, z }, under = { a: [], mesa: [], objects: [], spawns: [] };
  const foot = (q, u, w) => within(q, u, w) || (!!P.shore && inBay(P, q, u, w)), spot = (l, i) => [l[i] * CELL, l[i + 1] * CELL];
  const cells = (l = [], n, k) => {
    let out = [];
    // vành ngoài của làng trên biển mà đang là nước thì cứ để là nước, không trả đất cũ về thành một vòng bờ
    const wet = new Set(), rim = (i) => k === 'a' && P.shore && l[i + 4] >= 999 && !inBay(P, t, ...spot(l, i), 0) && !within(t, ...spot(l, i), 0);
    if (old) { for (let i = 0; i + n <= l.length; i += n) { const r = rim(i); if (r && foot(t, ...spot(l, i))) wet.add(key(l[i], l[i + 1])); if (r || !foot(t, ...spot(l, i))) out.push(...l.slice(i, i + n)); } const u = old[k] ?? []; for (let i = 0; i + n <= u.length; i += n) if (foot(t, ...spot(u, i)) && !wet.has(key(u[i], u[i + 1]))) out.push(...u.slice(i, i + n)); } else out = l;
    const keep = [];
    for (let i = 0; i + n <= out.length; i += n) { const s = out.slice(i, i + n), to = foot(next, ...spot(s, 0)) ? under[k] : keep; to.push(...s); }
    return keep;
  };
  const things = (l = [], k) => [...l.filter((o) => !old || !foot(t, o.x, o.z)), ...(old?.[k] ?? [])].filter((o) => !foot(next, o.x, o.z) || !under[k].push(o));
  const { A, B } = P, box = (q) => [q.x - A - 30, q.z - B - 30, q.x + A + 30, q.z + B + 30].map((v) => Math.round(v / CELL)), a = cells(d.terrain?.a, 6, 'a');
  // làng, bến đứng trên biển: bờ dưới chân nó do shorefit.js khoét lại từ đất cũ
  if (P.shore) for (let i = 0; i < under.a.length; i += 6) if (!within(next, ...spot(under.a, i)) || P.bay) a.push(...under.a.slice(i, i + 6));
  const mesa = cells(d.mesa, 4, 'mesa'), objects = things(d.objects, 'objects'), spawns = things(d.spawns, 'spawns');
  return fitTowns({ ...evenOut(d, (u, w) => within(next, u, w, 10) || (!!P.shore && inBay(P, next, u, w)), box(next)), towns: d.towns.map((q) => (q === t ? { ...next, under } : q)), mesa, objects, spawns, terrain: { ...d.terrain, a }, mend: [box(t), box(next)] }, [next]);
}
/** Chỗ không để cây có sẵn đứng: trong thành phố, trên đường cái. */
export const cleared = (T, x, z) => T.some((t) => within(t, x, z)) || onTrail(x, z, 2.6, TRAILS, true);

/** Bản đồ d (JSON) với đất, đồi, vật và chỗ ra quái dưới chân các thành phố T đã dọn đi. */
export function fitTowns(d, T = d.towns) {
  const inTown = (x, z) => T.some((t) => within(t, x, z)), onLand = T.filter((t) => !PLANS[t.id].bay), a = d.terrain?.a, m = d.mesa ?? [], keep = (l, n, f, on = T) => { const o = []; for (let i = 0; i + n <= l.length; i += n) if (!on.some((t) => within(t, ...f(l, i)))) for (let k = 0; k < n; k++) o.push(l[i + k]); return o; };
  const grid = (l, i) => [l[i] * CELL, l[i + 1] * CELL];
  const land = a ? keep(a, 6, grid, onLand) : null;
  // ngoài bờ biển có sẵn, đỉnh nào không ghi là biển khơi: nền thành phố ở đó phải ghi rõ là đất
  if (land) for (const t of onLand) { const { A, B, clear } = PLANS[t.id], r = Math.max(21, clear); for (let iz = Math.ceil((t.z - B - r) / CELL); iz * CELL <= t.z + B + r; iz++) for (let ix = Math.ceil((t.x - A - r) / CELL); ix * CELL <= t.x + A + r; ix++) if (afloat(ix * CELL, iz * CELL) && !(PLANS[t.id].port && home(t)) && within(t, ix * CELL, iz * CELL)) land.push(ix, iz, 0, 0, -1, 0); }
  return { ...d, terrain: a ? { ...d.terrain, a: land } : d.terrain, mesa: keep(m, 4, grid), objects: (d.objects ?? []).filter((o) => !inTown(o.x, o.z)), spawns: (d.spawns ?? []).filter((s) => !inTown(s.x, s.z)) };
}
const write = (p) => p.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0);
/** Đào sông theo STREAM vào v (khoá -> 6 số của JSON), chỉ ở những chỗ ok(x, z); lòng và bờ giống khúc sông có sẵn mà nó nối vào. */
export function dig(v, ok) {
  const R = 4.8, seen = new Map();
  for (let i = 1; i < STREAM.length; i++) {
    const p = STREAM[i - 1], q = STREAM[i];
    for (let iz = Math.ceil((Math.min(p[1], q[1]) - R) / CELL); iz * CELL <= Math.max(p[1], q[1]) + R; iz++) for (let ix = Math.ceil((Math.min(p[0], q[0]) - R) / CELL); ix * CELL <= Math.max(p[0], q[0]) + R; ix++) {
      const e = off(ix * CELL, iz * CELL, p, q), n = key(ix, iz);
      if (!(seen.get(n)?.[2] <= e)) seen.set(n, [ix, iz, e]);
    }
  }
  for (const [n, [ix, iz, o]] of seen) {
    const e = o + 0.18 * Math.sin(iz * 0.23) + 0.1 * Math.sin(iz * 0.61 + ix * 0.2), was = v.get(n);
    if (e > R || was?.[4] >= 0 || was?.[2] || !ok(ix * CELL, iz * CELL)) continue;
    const d = -Math.round(Math.min(0.75, Math.max(0, (4 - e) * 0.36)) * 100), c = cover(e, 3.9);
    if (d || c > 0.02) v.set(n, [ix, iz, d, 0, d < -22 ? 22 : -1, write(BARE.map((_, i) => (i === 3 ? c : 0)))]);
  }
}
/** Bản đồ chưa có đủ thành phố: đặt nơi còn thiếu vào chỗ mặc định và dọn đất ở đó. */
export function settleTowns(d) {
  const towns = d.towns ?? [], more = TOWNS.filter((t) => !towns.some((q) => q.id === t.id)).map((t) => ({ ...t }));
  return more.length ? fitTowns({ ...d, towns: [...towns, ...more] }, more) : d;
}
