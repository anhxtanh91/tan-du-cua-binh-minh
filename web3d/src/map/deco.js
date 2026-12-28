// Trải miền đất ngoài làng (realm.js) lên bản đồ: đường, sông, hồ, cầu, đồi, núi thấp, xóm nhà, ổ cướp, quái ven đường, biển gỗ.
// Chạy một lần cho mỗi bản đồ (khoá JSON `deco`), chỉ thêm vào chỗ đất trống, không đè lên nét vẽ và vật người chơi đã đặt.
// Sau đó mọi thứ là đất, vật, chỗ ra quái bình thường: sửa, xoá được bằng F2.
import { BARE, CELL, coat, cover, key } from './terrain.js';
import { COAST, LAND } from './frontier.js';
import { bayDepth, back, inlet, seaside } from './south.js';
import { within } from './towns.js';
import { curve } from './turn.js';
import { branches } from './branches.js';
import { CATALOG } from '../editor/catalog.js';
import { CRAGS, FOLK, HAMLETS, HILLS, LAIRS, OLD_LAKES as LAKES, PATHS, RIVERS, RUBBLE, SCENES, STOPS, TRACKS, WAYS } from './realm.js';

const SAND = 3, ROAD = 1, B = 4;                 // B: cạnh ô (m) của lưới ghi chỗ đã bận
export const hash = (a, b, c = 0) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const read = (n) => (n ? BARE.map((_, i) => (Math.floor(n / 32 ** i) % 32) / 31) : BARE);
const write = (p) => p.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0);
const wobble = (x, z) => 0.22 * Math.sin(x * 0.21 + z * 0.13) + 0.13 * Math.sin(z * 0.47 - x * 0.31);
/** (x, z) đã ra tới biển có sẵn, chưa kể nét người chơi vẽ. */
const atSea = (x, z) => x < COAST + inlet(z) + 0.5 || seaside(x, z) > -0.5 || bayDepth(x, back(z)) > -0.5;

/** Vài món lấy từ làng Peacehaven (editor/catalog.js), gọi bằng tên cho dễ đọc. */
const wares = Object.fromEntries(CATALOG.flatMap(([, l]) => l)), BAKED = { 'hàng rào': wares['Hàng rào gỗ dài'], 'thùng ong': wares['Thùng ong'], 'ghế dài': wares['Ghế dài'], 'cột đèn': wares['Cột đèn'], 'dây phơi': wares['Dây phơi đồ'] };
/** Những chỗ đã đặt đồ (tròn, bán kính r), xếp theo ô 16 m để hỏi "quanh đây còn trống không" cho nhanh. */
class Laid {
  small = new Map(); big = [];
  push(o) {
    if (o.r > 8) { this.big.push(o); return; }
    const k = Math.floor(o.z / 16) * 8192 + Math.floor(o.x / 16), l = this.small.get(k);
    if (l) l.push(o); else this.small.set(k, [o]);
  }
  /** Không vật nào cách (x, z) dưới bán kính của nó cộng pad; vật to hơn max thì bỏ qua. */
  far(x, z, pad, max = 1e9) {
    const ok = (o) => o.r > max || Math.hypot(o.x - x, o.z - z) > o.r + pad, k = pad + 8;
    for (const o of this.big) if (!ok(o)) return false;
    for (let j = Math.floor((z - k) / 16); j <= Math.floor((z + k) / 16); j++) for (let i = Math.floor((x - k) / 16); i <= Math.floor((x + k) / 16); i++) for (const o of this.small.get(j * 8192 + i) ?? []) if (!ok(o)) return false;
    return true;
  }
}

/** Vật to nhỏ ra sao, để xếp cho khỏi chồng nhau (nửa bề ngang, m). */
const SIZE = { 'cối xay gió': 4, 'quán trọ': 5, 'quán rượu': 5, 'nhà kho': 5, 'nhà gạch': 4, 'nhà đá': 4, 'nhà hồi gỗ': 4.4, 'nhà tranh': 4, 'ruộng lúa': 3.6, 'ruộng rau': 3.2, 'giàn nho': 3.2, 'xe bò': 2.4, 'chuồng gà': 2, 'tháp canh': 2.4 };
const size = (p) => SIZE[p] ?? 1.7, HOUSE = /nhà|quán|cối xay|tháp canh/;

const WILDS = ['chỗ nghỉ chân', 'miếu ven đường', 'chỗ tiều phu', 'phế tích nhỏ', 'cổng đá đổ', 'mộ bên đường', 'đá tảng rêu', 'gốc anh đào', 'vòng nấm', 'vòng đá cổ', 'tổ thợ săn', 'cây đổ', 'chiến trường cũ', 'tháp canh bỏ không', 'cụm tinh thể'];

export function decorate(d) {
  const a = [...(d.terrain?.a ?? [])], towns = d.towns ?? [], inTown = (x, z, r) => towns.some((t) => within(t, x, z, r));
  const near = new Map(), put = (x, z, f) => { const n = key(x, z), e = near.get(n); if (e) f(e); else { const o = { x, z, d: 0, w: -1, road: 0, sand: 0, soil: null }; near.set(n, o); f(o); } };
  const box = (x0, z0, x1, z1, f) => { for (let iz = Math.ceil(z0 / CELL); iz * CELL <= z1; iz++) for (let ix = Math.ceil(x0 / CELL); ix * CELL <= x1; ix++) f(ix, iz, ix * CELL, iz * CELL); };
  /** Mỗi đỉnh lưới cách đường gấp khúc l dưới R mét: f(ix, iz, khoảng cách). */
  const along = (l, R, f) => {
    const seen = new Map();
    for (let i = 1; i < l.length; i++) {
      const [ax, az] = l[i - 1], [bx, bz] = l[i], ex = bx - ax, ez = bz - az, q = ex * ex + ez * ez || 1;
      box(Math.min(ax, bx) - R, Math.min(az, bz) - R, Math.max(ax, bx) + R, Math.max(az, bz) + R, (ix, iz, x, z) => {
        const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / q)), e = Math.hypot(ax + ex * t - x, az + ez * t - z), n = key(ix, iz);
        if (e < R && !(seen.get(n)?.[2] <= e)) seen.set(n, [ix, iz, e]);
      });
    }
    for (const [ix, iz, e] of seen.values()) f(ix, iz, e);
  };
  const water = (ix, iz, deep, sand) => put(ix, iz, (o) => { o.d = Math.min(o.d, -deep); o.sand = Math.max(o.sand, sand); });

  // ---------------------------------------------------------------- sông, hồ
  const rivers = Object.values(RIVERS).map(([r, l]) => [r, curve(l)]), roads = [...PATHS, ...TRACKS];
  for (const [r, l] of rivers) along(l, r + 3, (ix, iz, e) => {
    const x = ix * CELL, z = iz * CELL, u = e + wobble(x, z);
    if (atSea(x, z) || inTown(x, z)) return;
    water(ix, iz, Math.min(0.75, Math.max(0, (r + 0.6 - u) * 0.36)), cover(u, r + 0.6));
  });
  for (const { x: X, z: Z, a: A, b: H } of LAKES) box(X - A - 6, Z - H - 6, X + A + 6, Z + H + 6, (ix, iz, x, z) => {
    const t = Math.atan2((z - Z) / H, (x - X) / A), k = 1 + 0.09 * Math.sin(3 * t + X) + 0.06 * Math.sin(5 * t + Z), e = Math.hypot((x - X) / A, (z - Z) / H), u = (e / k - 1) * Math.min(A, H);
    if (u < 3) water(ix, iz, Math.min(1.3, Math.max(0, (0.6 - u) * 0.3)), cover(u, 1));
  });
  // ---------------------------------------------------------------- nhánh rẽ, lối vòng, bãi trống cuối ngõ (branches.js)
  const cellOf = (x, z) => Math.floor(z / B) * 8192 + Math.floor(x / B), rough = new Set();       // đồi núi, nước, nét vẽ, vật có từ trước
  for (let i = 0; i + 5 < a.length; i += 6) if (a[i + 2] || a[i + 4] >= 0 || a[i + 5]) rough.add(cellOf(a[i] * CELL, a[i + 1] * CELL));
  for (let i = 0; i + 3 < (d.mesa ?? []).length; i += 4) rough.add(cellOf(d.mesa[i] * CELL, d.mesa[i + 1] * CELL));
  for (let i = 0; i + 4 < (d.peaks ?? []).length; i += 5) if (d.peaks[i + 3] > 0) { const [x, z, r] = d.peaks.slice(i, i + 3); for (let q = -r; q <= r; q += B) for (let s = -r; s <= r; s += B) if (Math.hypot(q, s) < r) rough.add(cellOf(x + q, z + s)); }
  for (const o of d.objects ?? []) rough.add(cellOf(o.x, o.z));
  const open = (x, z) => { for (const [q, s] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) if (rough.has(cellOf(x + q, z + s)) || atSea(x + q * 1.6, z + s * 1.6) || near.get(key(Math.round((x + q) / CELL), Math.round((z + s) / CELL)))?.sand > 0) return false; return !inTown(x, z, 12) && x > LAND.x0 + 12 && x < LAND.x1 - 12 && z > LAND.z0 + 12 && z < LAND.z1 - 12; };
  const { spurs, glades, pockets } = branches(roads, open);
  roads.push(...spurs);
  // ---------------------------------------------------------------- đường, nền xóm
  for (const { r, l } of roads) along(l, r + 1, (ix, iz, e) => { const x = ix * CELL, z = iz * CELL, c = cover(e + wobble(x, z) * 0.8, r); if (c > 0.02 && !inTown(x, z)) put(ix, iz, (o) => { o.road = Math.max(o.road, c); }); });
  const patch = (X, Z, R, m, top = 1) => box(X - R - 2, Z - R - 2, X + R + 2, Z + R + 2, (ix, iz, x, z) => { const t = Math.atan2(z - Z, x - X), c = Math.min(top, cover(Math.hypot(x - X, z - Z), R * (1 + 0.1 * Math.sin(3 * t + X) + 0.06 * Math.sin(7 * t + Z)))); if (c > 0.02 && !inTown(x, z)) put(ix, iz, (o) => { if (!(o.soil?.[1] >= c)) o.soil = [m, c]; }); });

  for (const g of glades) for (const [dx, dz, r] of g.blobs) patch(g.x + dx, g.z + dz, r, ROAD, 1);

  // ---------------------------------------------------------------- lưới chỗ đã bận
  const busy = new Set(), cell = (x, z) => Math.floor(z / B) * 8192 + Math.floor(x / B), mark = (x, z, r) => { for (let q = -r; q <= r; q += B) for (let s = -r; s <= r; s += B) busy.add(cell(x + q, z + s)); };
  const free = (x, z, r) => { for (let q = -r; q <= r; q += B) for (let s = -r; s <= r; s += B) if (Math.hypot(q, s) <= r + 1 && (busy.has(cell(x + q, z + s)))) return false; return !inTown(x, z, r + 6) && x - r > LAND.x0 && x + r < LAND.x1; };
  const was = new Map();
  for (let i = 0; i + 5 < a.length; i += 6) { const n = key(a[i], a[i + 1]); if (near.has(n)) was.set(n, i); if (a[i + 2] || a[i + 4] >= 0 || a[i + 5]) busy.add(cell(a[i] * CELL, a[i + 1] * CELL)); }
  const mesa = new Set(), hill = [];
  for (let i = 0; i + 3 < (d.mesa ?? []).length; i += 4) { mesa.add(key(d.mesa[i], d.mesa[i + 1])); busy.add(cell(d.mesa[i] * CELL, d.mesa[i + 1] * CELL)); }
  for (let i = 0; i + 4 < (d.peaks ?? []).length; i += 5) if (d.peaks[i + 3] > 0) { const [x, z, r] = d.peaks.slice(i, i + 3); for (let q = -r; q <= r; q += B) for (let s = -r; s <= r; s += B) if (Math.hypot(q, s) < r) busy.add(cell(x + q, z + s)); }
  for (const o of d.objects ?? []) busy.add(cell(o.x, o.z));
  for (const o of near.values()) busy.add(cell(o.x * CELL, o.z * CELL));

  // ---------------------------------------------------------------- vật
  const objects = [...(d.objects ?? [])], add = (p, x, z, r = 0, s = 1, more) => { objects.push({ p: BAKED[p] ?? (p.includes('|') || p.startsWith('spr:') ? p : `xây:${p}`), x, z, g: 0, dy: 0, r, s, ...more }); };
  // từng khúc đường xếp theo ô 40 m để tìm khúc gần nhất cho nhanh
  const S = 40, bins = new Map(), bin = (i, j) => j * 4096 + i;
  for (const { l, trail } of roads) for (let i = 1; i < l.length; i++) { const k = bin(Math.floor((l[i][0] + l[i - 1][0]) / 2 / S), Math.floor((l[i][1] + l[i - 1][1]) / 2 / S)); if (!bins.has(k)) bins.set(k, []); bins.get(k).push([l[i - 1], l[i], trail]); }
  /** Chỗ trên đường gần (x, z) nhất: điểm và hướng đi. */
  const spot = (x, z, trail = false) => {
    const ci = Math.floor(x / S), cj = Math.floor(z / S);
    let best = null, m = 1e9;
    for (let n = 0; n < 90 && (n - 1) * S < m + 8; n++) for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i += Math.abs(j) === n ? 1 : 2 * n || 1) for (const [[ax, az], [bx, bz], t] of bins.get(bin(ci + i, cj + j)) ?? []) {
      if (t && !trail) continue;
      const ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez) || 1, q = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (L * L))), px = ax + ex * q, pz = az + ez * q, e = Math.hypot(px - x, pz - z);
      if (e < m) { m = e; best = { x: px, z: pz, tx: ex / L, tz: ez / L, e }; }
    }
    return best;
  };
  const laid = new Laid(), clear = (x, z, r) => laid.far(x, z, r) && spot(x, z, true).e > r + 2.6;
  const wet = (x, z, r) => { for (const [q, s] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const n = key(Math.round((x + q) / CELL), Math.round((z + s) / CELL)); if (near.get(n)?.d < -0.02 || near.get(n)?.sand > 0.3 || a[was.get(n) + 4] >= 0) return true; } return atSea(x, z) || inTown(x, z, r + 2); };
  /** Xếp các vật ids dọc hai bên đường quanh (x, z): nhà quay mặt ra đường, đồng ruộng phía sau. */
  const settle = (x, z, ids, gap = 13) => {
    const slots = [];
    for (const n of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) for (const side of [-1, 1]) slots.push([n * gap, side]);
    for (const p of ids) {
      const r = size(p), house = HOUSE.test(p);
      let ok = false;
      for (const row of house ? [0, 1.5] : [0, 9, 2]) { for (const [t, side] of slots) {
        const m = spot(x, z), c = spot(m.x + m.tx * t, m.z + m.tz * t), flat = Math.abs(c.tx) > Math.abs(c.tz), nx = -c.tz, nz = c.tx, up = nz < 0 ? 1 : -1, h = hash(Math.round(x + t), Math.round(z), side + 5), k = r + 4.2 + row + h * 1.6;
        const s = side * up, X = c.x + nx * s * k, Z = c.z + nz * s * k;      // side 1: bên phía bắc đường
        if (house && flat && side < 0) continue;                              // nhà chỉ có mặt trước ở phía nam: không quay lưng ra đường
        if (!clear(X, Z, r) || wet(X, Z, r + 1)) continue;
        laid.push({ x: X, z: Z, r }); add(p, X, Z, house ? Math.round((h - 0.5) * 12) : /ruộng|giàn/.test(p) ? 0 : Math.round(h * 60) - 30);
        if (house) patch(X, Z + 1, r + 1.6, ROAD, 0.9); else if (!/ruộng/.test(p)) patch(X, Z, r + 0.6, ROAD, 0.8);
        mark(X, Z, r + 1); ok = true; break;
      } if (ok) break; }
    }
  };
  for (const l of LAIRS) {
    patch(l.x, l.z, l.R * 0.82, l.soil, 0.95);
    for (const [p, dx, dz, r = 0, s = 1] of l.put) { add(p, l.x + dx, l.z + dz, r, s); laid.push({ x: l.x + dx, z: l.z + dz, r: size(p) }); }
    for (let i = 0; i < (l.dead ?? 0); i++) { const t = (i / l.dead) * 6.28 + l.x, k = l.R * (0.92 + 0.22 * hash(i, l.R, 3)); add('spr:env/tree_dead.png', l.x + Math.cos(t) * k, l.z + Math.sin(t) * k * 0.85, 0, 0.9 + 0.4 * hash(i, l.R)); }
    laid.push({ x: l.x, z: l.z, r: l.R * 0.8 }); mark(l.x, l.z, l.R);
  }
  // biển gỗ trước, để nhà không chiếm chỗ
  for (const [w, , x, z, off] of WAYS) { const c = spot(x, z), far = c.e > 12, s = -c.tx > 0 ? 1 : -1, X = far ? x : c.x - c.tz * off * s, Z = far ? z + 3 : c.z + c.tx * off * s; add('biển gỗ', X, Z, 0, 1, { w }); laid.push({ x: X, z: Z, r: 1.6 }); mark(X, Z, 2); }
  // chỗ người đi đường đứng cũng chừa ra
  for (const f of FOLK) { const c = spot(...f.at); for (const s of [-1, 1]) laid.push({ x: c.x - c.tz * f.off * s, z: c.z + c.tx * f.off * s, r: 1.3 }); }
  for (const h of HAMLETS) settle(...h.at, [...h.homes, ...h.yard]);
  for (const [at, ids] of STOPS) settle(...at, ids);

  // ---------------------------------------------------------------- cảnh nhỏ: dọc đường, quanh xóm, giữa đồng vắng
  const lone = (x, z, r) => { for (let q = -r; q <= r; q += B) for (let s = -r; s <= r; s += B) if (rough.has(cell(x + q, z + s))) return false; return x - r > LAND.x0 + 6 && x + r < LAND.x1 - 6 && z - r > LAND.z0 + 6 && z + r < LAND.z1 - 6; };
  const fits = (x, z, r) => lone(x, z, r) && clear(x, z, r) && !wet(x, z, r + 1) && !inTown(x, z, r + 8);
  const names = Object.keys(SCENES), used = [];
  /** Dựng một cảnh hợp vùng ở (x, z); cảnh vừa gặp gần đó thì chọn cảnh khác. */
  const scene = (x, z, only, glade) => {
    const land = x > 1300 ? 'tây' : z < -700 && !(x > 850 && z > -900) ? 'rừng' : 'đồng', h = (n) => hash(Math.round(x), Math.round(z), n);
    const list = names.filter((n) => { const [r, , , where] = SCENES[n]; return (!where || where === land || (land === 'tây' && where === 'rừng' && h(9) < 0.3)) && (!only || only.includes(n)) && (glade ? r < glade + 0.5 && lone(x, z, r) && !wet(x, z, r) : fits(x, z, r)) && !used.some((u) => u.n === n && Math.hypot(u.x - x, u.z - z) < 210); });
    if (!list.length) return false;
    const n = list[Math.floor(h(1) * list.length)], [r, soil, put] = SCENES[n], flip = h(2) < 0.5 ? -1 : 1;
    used.push({ n, x, z });
    if (soil && !glade) patch(x, z, r * 0.92, soil, 0.9);
    for (const [p, dx, dz, a = 0, s = 1] of put) add(p, x + dx * flip, z + dz, p.startsWith('spr:') && h(dx * 7 + dz) < 0.5 ? a + 15 : a * flip, s);
    laid.push({ x, z, r }); mark(x, z, r);
    return true;
  };
  const side = (l, i, k) => { const [ax, az] = l[Math.max(0, i - 1)], [bx, bz] = l[Math.min(l.length - 1, i + 1)], e = Math.hypot(bx - ax, bz - az) || 1; return [l[i][0] - ((bz - az) / e) * k, l[i][1] + ((bx - ax) / e) * k]; };
  for (const g of glades) { scene(g.x, g.z, null, g.r); laid.push({ x: g.x, z: g.z, r: g.r * 0.7 }); }
  for (const { l, r, trail } of roads) for (let i = 4, run = 20; i < l.length - 3; i++) {
    run += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
    const h = (n) => hash(Math.round(l[i][0] * 3), Math.round(l[i][1] * 3), n);
    if (run < (trail ? 56 : 34)) continue;
    // thử cả hai bên đường, gần trước xa sau
    const s = h(11) < 0.5 ? -1 : 1;
    for (const [q, k] of [[s, 7.5], [-s, 7.5], [s, 11], [-s, 11]]) if (scene(...side(l, i, q * (k + r)))) { run = h(12) * 10 - 5; break; }
  }
  // hàng rào gỗ chạy men đường từng quãng, vài tảng đá, bụi hoa bên vệ
  for (const { l, r, trail } of roads) if (!trail) for (let i = 3, run = 0; i < l.length - 7; i++) {
    run += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
    const h = (n) => hash(Math.round(l[i][0] * 5), Math.round(l[i][1] * 5), n), s = h(21) < 0.5 ? -1 : 1;
    const [x, z] = side(l, i, s * (r + 1.9 + h(22) * 0.8));
    if (run > 58 && l[i][0] < 2300) {
      let n = 0;
      for (let q = 0; q < 3; q++) {
        const j = i + q * 2 + 1, [u, w] = side(l, j, s * (r + 2.4)), [ax, az] = l[j - 1], [bx, bz] = l[j + 1];
        if (!lone(u, w, 2) || wet(u, w, 4) || inTown(u, w, 6) || !laid.far(u, w, 3.5) || spot(u, w, true).e < r + 1.6) continue;
        add('hàng rào', u, w, Math.round((Math.atan2(-(bz - az), bx - ax) * 180) / Math.PI), Math.round((Math.hypot(bx - ax, bz - az) / 8.6) * 100) / 100); laid.push({ x: u, z: w, r: 1.5 }); n++;
      }
      if (n) { run = 0; continue; }
    }
    if (h(23) < 0.4 && lone(x, z, 1) && !wet(x, z, 1) && !inTown(x, z, 2) && laid.far(x, z, 1) && spot(x, z, true).e > r + 1.2) { const p = ['rock2', 'stone', 'bush', 'stone', 'log', 'bush', 'fern', 'rock'][Math.floor(h(24) * 8)]; add(`spr:env/${p}.png`, x, z, h(25) < 0.5 ? 15 : 0, Math.round((0.8 + h(26) * 0.4) * 100) / 100); }
  }
  // xóm: rào, đèn, đồ lặt vặt quanh nhà
  for (const { at } of HAMLETS) settle(...at, ['cột đèn', 'dây phơi', 'bồn hoa', 'chồng thùng', 'ghế dài', 'đống củi', 'cột đèn', 'bồn hoa', 'cỏ khô', 'giá phơi vải', 'chồng hòm', 'cột đèn'], 8);
  for (const { at: [X, Z] } of HAMLETS) for (let i = 0; i < 26; i++) { const t = i * 2.4 + X, k = 12 + i * 1.3, x = X + Math.cos(t) * k, z = Z + Math.sin(t) * k * 0.7, h = hash(i, Math.round(X), 3); if (fits(x, z, 1.4)) { add(`spr:env/${i % 5 === 0 ? 'tree_fruit' : ['bush', 'crates', 'flower', 'hay', 'bush', 'stump'][Math.floor(h * 6)]}.png`, x, z, h < 0.5 ? 15 : 0); laid.push({ x, z, r: 0.8 }); } }
  // hang ổ: đá vụn, gỗ mục, bụi gai rắc quanh
  for (const { x: X, z: Z, R, soil } of LAIRS) for (let i = 0; i < R * 1.7; i++) {
    const t = i * 2.4 + X, k = R * (0.3 + 0.62 * hash(i, Math.round(X), 7)), x = X + Math.cos(t) * k, z = Z + Math.sin(t) * k * 0.85, h = hash(i, Math.round(Z), 8), l = RUBBLE[soil] ?? RUBBLE[9];
    if (laid.far(x, z, 1, R * 0.7) && !wet(x, z, 1) && spot(x, z, true).e > 2.6) add(`spr:env/${l[Math.floor(h * l.length)]}.png`, x, z, h * 7 % 1 < 0.5 ? 15 : 0, Math.round((0.75 + h * 0.5) * 100) / 100);
  }
  // giữa đồng, trong rừng xa đường: cứ chừng trăm mét lại có thứ để gặp
  for (let gz = LAND.z0 + 60; gz < LAND.z1 - 30; gz += 104) for (let gx = LAND.x0 + 60; gx < LAND.x1 - 40; gx += 104) {
    if (gx < 230 && gz > -420) continue;                                      // quanh Peacehaven để nguyên
    const h = (n) => hash(Math.round(gx), Math.round(gz), n);
    for (let n = 0; n < 5; n++) if (scene(gx + (h(n) - 0.5) * 80, gz + (h(n + 9) - 0.5) * 80, WILDS)) break;
  }

  // ---------------------------------------------------------------- cầu: chỗ nào đường gặp nước
  for (const { l, r } of roads) {
    let from = null, last = null;
    const done = () => {
      if (!from) return;
      const x = (from[0] + last[0]) / 2, z = (from[1] + last[1]) / 2, len = Math.hypot(last[0] - from[0], last[1] - from[1]) + 0.5;
      if (len > 1.5 && len < 40 && !objects.some((o) => /cầu (đá|gỗ)/.test(o.p) && Math.hypot(o.x - x, o.z - z) < 12)) {
        const s = Math.max(r > 2 ? 1.3 : 1.05, (len + 2.6) / 7.4), t = Math.atan2(-(last[1] - from[1]), last[0] - from[0]);
        add(r > 2 ? 'cầu đá 7' : 'cầu gỗ 7', x, z, Math.round((t * 180) / Math.PI), Math.round(s * 100) / 100);
      }
      from = null;
    };
    for (let i = 1; i < l.length; i++) for (let q = 0; q < 8; q++) {
      const x = l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * q) / 8, z = l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * q) / 8, n = key(Math.round(x / CELL), Math.round(z / CELL)), i0 = was.get(n);
      const w = near.get(n)?.d < -0.22 || (a[i0 + 4] >= 0 && a[i0 + 4] < 999);
      if (w) { from ??= [x, z]; last = [x, z]; } else if (from && Math.hypot(x - last[0], z - last[1]) > 2) done();
    }
    done();
  }

  // ---------------------------------------------------------------- đồi cỏ, núi thấp
  const seat = (x, z, r) => { for (let n = 0; n < 40; n++) { const t = n * 2.4, k = n * 2.2; if (free(x + Math.cos(t) * k, z + Math.sin(t) * k, r)) return [x + Math.cos(t) * k, z + Math.sin(t) * k]; } return null; };
  for (const [X, Z, R, n, stay] of [...HILLS, ...pockets]) {
    const c = stay ? (free(X, Z, R + 1) ? [X, Z] : null) : seat(X, Z, R + 4);
    if (!c) continue;
    mark(...c, R + 3);
    box(c[0] - R * 1.4, c[1] - R * 1.4, c[0] + R * 1.4, c[1] + R * 1.4, (ix, iz, x, z) => { const t = Math.atan2(z - c[1], x - c[0]), k = 1 + 0.16 * Math.sin(2 * t + X) + 0.09 * Math.sin(3 * t + Z), e = Math.hypot(x - c[0], (z - c[1]) * 1.15) / (R * k); if (e < 1) hill.push(ix, iz, Math.min(n, e < 0.36 ? 3 : e < 0.68 ? 2 : 1), 0); });
  }
  const peaks = [];
  for (const l of CRAGS) if (l.length) { const [x, z] = l[0], c = seat(x, z, 24); if (c && l.every((s) => free(s[0] + c[0] - x, s[1] + c[1] - z, s[2]))) for (const s of l) { peaks.push(s[0] + c[0] - x, s[1] + c[1] - z, s[2], s[3], 0); mark(s[0] + c[0] - x, s[1] + c[1] - z, s[2]); } }

  // ---------------------------------------------------------------- quái ven đường, quân canh ổ cướp
  const spawns = [...(d.spawns ?? [])];
  for (const l of LAIRS) for (const [k, n, r, dx, dz] of l.mobs) spawns.push({ k, x: l.x + dx, y: 0, z: l.z + dz, n, r, ...(k === 'ghost' ? {} : { l: l.id }) });
  const quiet = [...HAMLETS.map((h) => [...h.at, 62]), ...LAIRS.map((l) => [l.x, l.z, l.R + 26]), ...WAYS.map((w) => [w[2], w[3], 30]), ...STOPS.map(([at]) => [...at, 26])];
  // vài bãi trống cuối ngõ có quái chiếm chỗ
  for (const g of glades) { const h = (n) => hash(Math.round(g.x), Math.round(g.z), n); if (h(1) < 0.45 && !quiet.some((q) => Math.hypot(q[0] - g.x, q[1] - g.z) < q[2])) spawns.push({ k: g.x > 1300 ? ['raider', 'deserter', 'thrall', 'wolf'][Math.floor(h(2) * 4)] : ['wolf', 'bandit', 'wolf', 'slime'][Math.floor(h(2) * 4)], x: g.x, y: 0, z: g.z + 3, n: 2 + (h(3) > 0.6), r: 5 }); }
  for (const { l, trail } of roads) if (!trail) for (let i = 9, run = 0; i < l.length - 6; i++) {
    run += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
    if (run < 74) continue;
    const [x0, z0] = l[i], h = (n) => hash(Math.round(x0), Math.round(z0), n), s = h(1) < 0.5 ? -1 : 1, e = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) || 1, k = 13 + h(2) * 7, x = x0 - ((l[i][1] - l[i - 1][1]) / e) * k * s, z = z0 + ((l[i][0] - l[i - 1][0]) / e) * k * s;
    if (quiet.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2]) || inTown(x, z, 34) || !free(x, z, 5)) continue;
    run = 0;
    const far = x > 1300, deep = x > 2380 && z < -700, lake = LAKES.some((q) => Math.hypot(q.x - x, q.z - z) < q.a + 40), t = h(3);
    const kind = deep ? (t < 0.5 ? 'thrall' : 'knight') : lake && t < 0.6 ? 'slime' : far ? (t < 0.3 ? 'raider' : t < 0.55 ? 'deserter' : t < 0.8 ? 'wolf' : 'thrall') : z < -900 ? (t < 0.6 ? 'wolf' : 'thrall') : t < 0.5 ? 'wolf' : 'bandit';
    spawns.push({ k: kind, x, y: 0, z, n: kind === 'knight' ? 1 : 2 + (h(4) > 0.6), r: 5 });
    if (h(5) < 0.6) spawns.push({ k: 'ghost', x: x + 6, y: 0, z: z - 3, n: 1 + (h(6) > 0.5), r: 4 });
  }

  // ---------------------------------------------------------------- ghi đất
  for (const [n, o] of near) {
    const i = was.get(n), old = i === undefined ? [0, 0, -1, 0] : a.slice(i + 2, i + 6), used = old[0] !== 0 || old[2] >= 0;
    let [D, G, W, S] = old, p = read(S);
    if (!used && !mesa.has(n)) {
      if (o.sand > 0.02) p = coat(p, SAND, o.sand);
      if (o.d < -0.004) { D = Math.round(o.d * 100); W = D < -22 ? 22 : -1; }
    }
    if (W < 0 && !mesa.has(n)) {
      if (o.soil && !S && D === 0) p = coat(p, ...o.soil);
      if (o.road > 0.02) p = coat(p, ROAD, o.road);
    }
    S = write(p);
    if (i !== undefined) { a[i + 2] = D; a[i + 4] = W; a[i + 5] = S; } else if (D || S) a.push(o.x, o.z, D, G, W, S);
  }
  return { ...d, deco: 1, terrain: { ...d.terrain, a }, mesa: [...(d.mesa ?? []), ...hill], peaks: [...(d.peaks ?? []), ...peaks], objects, spawns };
}
