// Vẽ lại sông hồ của bản đồ gốc theo courses.js, một lần cho mỗi bản đồ (khoá JSON `song`): lấp dòng cũ, đào dòng mới có nhánh, dời hồ ra chỗ riêng.
// Hai con sông phía tây lấp hẳn: gỡ cầu, nối lại đường; dọc Sông Đen cũ đắp Luỹ Đen, một dải đồi có cổng ở chỗ con đường đi qua.
import { COURSES } from './courses.js';
import { hash } from './deco.js';
import { key } from './gridkey.js';
import { LAKES, OLD_LAKES, RIVERS } from './realm.js';
import { inlet, seaside } from './south.js';
import { COAST } from './frontier.js';
import { BARE, CELL, coat, cover } from './terrain.js';
import { curve } from './turn.js';
import { brooks } from './vale.js';
import { BLACK, FIRST_PHOTONIC } from './zones.js';

const ROAD = 1, SAND = 3, SLOPE = 36;      // SLOPE: lòng và bờ sông dốc bao nhiêu cm mỗi mét
const read = (n) => (n ? BARE.map((_, i) => (Math.floor(n / 32 ** i) % 32) / 31) : BARE), write = (p) => p.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0);
const wobble = (x, z) => 0.22 * Math.sin(x * 0.21 + z * 0.13) + 0.13 * Math.sin(z * 0.47 - x * 0.31);
/** Khúc giữ như cũ: quanh làng, và ba cửa sông (chỗ nước dâng ngang mặt biển đã nặn sẵn). */
const kept = (x, z) => (x < 160 && z > -113) || (x > 380 && x < 560 && z > 62) || (x < -112 && z > -1160 && z < -1000);
const PLANT = /^spr:(?!hd2d\/octo\/grove)|PeacehavenWoods|^Frontier/, WEST = ['Sông Sậy', 'Sông Đen'];
/** Cầu ở phía tây bắc Trấn Dawnlight vốn nằm dọc theo sông: xoay ngang lại. */
const ASKEW = (o) => /cầu đá/.test(o.p) && Math.hypot(o.x - 226, o.z + 631) < 3 && Math.abs(((o.r ?? 0) + 360) % 360 - 240) < 5;
/** Chỗ con đường đi qua Luỹ Đen, và bề rộng nửa khe. */
const PASS = { x: 2661, z: -959, half: 3.6 };

/** Mỗi đỉnh cách đường gấp khúc dưới R mét: f(khoá, ix, iz, khoảng cách, chỉ số đoạn, tỉ lệ trên đoạn), chỉ gọi cho đoạn mà hiệu (khoảng cách - nửa bề rộng) nhỏ nhất. */
function along(l, pad, half, f) {
  const seen = new Map();
  for (let i = 1; i < l.length; i++) {
    const [ax, az] = l[i - 1], [bx, bz] = l[i], ex = bx - ax, ez = bz - az, q = ex * ex + ez * ez || 1, R = Math.max(half(i - 1), half(i)) + pad;
    for (let iz = Math.ceil((Math.min(az, bz) - R) / CELL); iz * CELL <= Math.max(az, bz) + R; iz++) for (let ix = Math.ceil((Math.min(ax, bx) - R) / CELL); ix * CELL <= Math.max(ax, bx) + R; ix++) {
      const x = ix * CELL, z = iz * CELL, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / q)), u = Math.hypot(ax + ex * t - x, az + ez * t - z) - (half(i - 1) * (1 - t) + half(i) * t), n = key(ix, iz);
      if (u < pad && !(seen.get(n)?.[2] <= u)) seen.set(n, [ix, iz, u, i, t]);
    }
  }
  for (const [n, v] of seen) f(n, ...v);
}

/** d: bản đồ đã mở gói, đã trải mọi cảnh, chưa nặn cao thấp. */
export function settleRivers(d) {
  const at = new Map(), a = d.terrain?.a ?? [];
  for (let i = 0; i + 5 < a.length; i += 6) at.set(key(a[i], a[i + 1]), a.slice(i, i + 6));
  const old = [...Object.values(RIVERS).map(([, l]) => curve(l)), [[424, -1475], ...FIRST_PHOTONIC]], bog = OLD_LAKES.filter((l) => !LAKES.includes(l));

  // ------------------------------------------------ lấp dòng cũ, hồ cũ
  const soil = (e, m) => Math.floor(e[5] / 32 ** m) % 32;
  const fill = (n) => {
    const e = at.get(n);
    if (!e || kept(e[0] * CELL, e[1] * CELL) || !(e[2] < 0 || e[4] >= 0 || soil(e, SAND))) return;
    if (e[4] < 0 && soil(e, ROAD)) { e[2] = 0; e[5] = write(read(e[5]).map((v, i) => (i === SAND ? 0 : v))); } else at.delete(n);
  };
  for (const l of old) along(l, 17, () => 0, fill);
  // cửa hai con sông phía tây loe ra biển: trả lại bờ biển có sẵn
  for (const n of WEST) { const [x, z] = RIVERS[n][1].at(-1); for (let iz = (z - 40) / CELL; iz <= (z + 40) / CELL; iz++) for (let ix = (x - 40) / CELL; ix <= (x + 40) / CELL; ix++) if (Math.hypot(ix * CELL - x, iz * CELL - z) < 40) { const m = key(ix, iz), e = at.get(m); if (e && !soil(e, ROAD)) at.delete(m); } }
  const lake = ({ x: X, z: Z, a: A, b: B }, x, z) => { const t = Math.atan2((z - Z) / B, (x - X) / A), k = 1 + 0.09 * Math.sin(3 * t + X) + 0.06 * Math.sin(5 * t + Z); return (Math.hypot((x - X) / A, (z - Z) / B) / k - 1) * Math.min(A, B); };
  const over = (q, f) => { for (let iz = Math.ceil((q.z - q.b * 1.2 - 6) / CELL); iz * CELL <= q.z + q.b * 1.2 + 6; iz++) for (let ix = Math.ceil((q.x - q.a * 1.2 - 6) / CELL); ix * CELL <= q.x + q.a * 1.2 + 6; ix++) { const u = lake(q, ix * CELL, iz * CELL); if (u < 4) f(key(ix, iz), ix, iz, u); } };
  for (const q of bog) over(q, fill);

  // ------------------------------------------------ dòng mới, hồ mới
  const wet = new Map();      // khoá -> cách mép nước (m, trong nước là số âm), để dọn cây
  /** Đỉnh cách mép nước u mét, mặt nước thấp hơn bờ low cm, sâu nhất deep cm. */
  const water = (n, ix, iz, u, low, deep, k = SLOPE) => {
    const x = ix * CELL, z = iz * CELL;
    if (!(wet.get(n) <= u)) wet.set(n, u);
    if (x < COAST + inlet(z) + 0.5 || seaside(x, z) > -0.5) return;
    const D = -Math.round(u < 0 ? low + Math.min(deep, -u * k) : low - u * SLOPE), c = cover(u, low / SLOPE), e = at.get(n) ?? [ix, iz, 0, 0, -1, 0];
    if (e[2] <= D || e[4] >= 999 || (D >= 0 && c < 0.02)) return;
    at.set(n, [ix, iz, D, 0, D < -low ? low : -1, write(coat(D < -low ? BARE : read(e[5]), SAND, c))]);
  };
  for (const { l } of [...COURSES, ...brooks(d)]) along(l, 5, (i) => l[i][2], (n, ix, iz, u, i, t) => {
    const mix = (k) => l[i - 1][k] * (1 - t) + l[i][k] * t;
    water(n, ix, iz, u + wobble(ix * CELL, iz * CELL), Math.round(mix(3)), 32 + 9 * mix(2));      // khúc rộng thì sâu hơn
  });
  for (const q of LAKES) over(q, (n, ix, iz, u) => water(n, ix, iz, u, 22, 108, 30));

  // ------------------------------------------------ cầu trên hai con sông đã bỏ: gỡ đi, nối đường qua chỗ ấy
  const gone = WEST.map((n) => curve(RIVERS[n][1])), objects = [], pave = [];
  const by = (o, r) => gone.some((l) => l.some(([x, z]) => Math.hypot(x - o.x, z - o.z) < r));
  for (const o of d.objects ?? []) {
    if (/cầu (đá|gỗ)/.test(o.p) && by(o, 9)) { pave.push(o); continue; }
    if (PLANT.test(o.p) && wet.get(key(Math.round(o.x / CELL), Math.round(o.z / CELL))) < 0.6 && !kept(o.x, o.z)) continue;
    objects.push(ASKEW(o) ? { ...o, r: 330 } : o);
  }
  for (const o of pave) {
    const r = ((o.r ?? 0) * Math.PI) / 180, X = Math.cos(r) * 17, Z = -Math.sin(r) * 17;
    along([[o.x - X, o.z - Z], [o.x + X, o.z + Z]], 1, () => (o.p.includes('đá') ? 2.8 : 1.6), (n, ix, iz, u) => {
      const e = at.get(n) ?? [ix, iz, 0, 0, -1, 0], c = cover(u + 0.8 * wobble(ix * CELL, iz * CELL) + 1, 1);
      if (e[4] < 0 && c > 0.02 && c * 31 > soil(e, ROAD)) at.set(n, [ix, iz, e[2], e[3], -1, write(coat(read(e[5]), ROAD, c))]);
    });
  }

  // ------------------------------------------------ Luỹ Đen: dải đồi một, hai tầng dọc dòng cũ, hở đúng chỗ con đường
  const mesa = [], had = new Set(), drop = new Set(), pass = pave.find((o) => Math.hypot(o.x - PASS.x, o.z - PASS.z) < 25);
  for (let i = 0; i + 3 < (d.mesa ?? []).length; i += 4) { const n = key(d.mesa[i], d.mesa[i + 1]); if (wet.get(n) < 2 && !kept(d.mesa[i] * CELL, d.mesa[i + 1] * CELL)) continue; had.add(n); mesa.push(...d.mesa.slice(i, i + 4)); }
  if (pass) {
    const r = ((pass.r ?? 0) * Math.PI) / 180, ux = Math.cos(r), uz = -Math.sin(r), stuff = objects.filter((o) => !PLANT.test(o.p) && Math.abs(o.x - 2660) < 90 && o.z > -1760 && o.z < -800);
    along(BLACK, 9, () => 0, (n, ix, iz, u) => {
      const x = ix * CELL, z = iz * CELL, dx = x - pass.x, dz = z - pass.z, side = Math.abs(dx * uz - dz * ux), wide = 6.2 + 1.5 * Math.sin(z * 0.071) + 0.8 * Math.sin(z * 0.19 + x * 0.05);
      const v = Math.min(wide - u, Math.hypot(dx, dz) < 26 ? side - PASS.half : 99);
      if (v <= 0 || had.has(n) || seaside(x, z) > -2 || (at.get(n)?.[4] ?? -1) >= 0 || (at.has(n) && soil(at.get(n), ROAD) > 4)) return;
      if (stuff.some((o) => Math.hypot(o.x - x, o.z - z) < 3)) return;
      mesa.push(ix, iz, v > 2.6 ? 2 : 1, 0); drop.add(n);
    });
    objects.push({ p: 'xây:cổng gỗ', x: pass.x, z: pass.z, g: 0, dy: 0, r: ((pass.r ?? 0) + 90) % 360, s: 1.25 });
    // thông trên lưng luỹ
    for (let i = 0; i < BLACK.length; i++) { const [x, z] = BLACK[i]; for (let q = 0; q < 2; q++) { const X = x + (hash(i, q, 71) - 0.5) * 5, Z = z + hash(i, q, 72) * 14; if (drop.has(key(Math.round(X / CELL), Math.round(Z / CELL))) && Math.hypot(X - pass.x, Z - pass.z) > 14) objects.push({ p: `spr:hd2d/octo/pine_${1 + Math.floor(hash(i, q, 73) * 3)}.png`, x: Math.round(X * 100) / 100, z: Math.round(Z * 100) / 100, g: 0, dy: 0, r: 0, s: 0.85 + Math.round(hash(i, q, 74) * 30) / 100 }); } }
  }
  const spawns = (d.spawns ?? []).filter((s) => !(wet.get(key(Math.round(s.x / CELL), Math.round(s.z / CELL))) < 1.5) || kept(s.x, s.z));
  return { ...d, song: 1, terrain: { ...d.terrain, a: [...at.values()].flat() }, mesa, objects, spawns };
}
