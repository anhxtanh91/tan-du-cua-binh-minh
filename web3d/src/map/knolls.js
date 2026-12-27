// Cảnh nhỏ trên đồi: đỉnh mỗi quả đồi có một nơi riêng (gốc anh đào, vòng đá, trại thợ săn, phế tích…), thềm giữa có cây, chân đồi và chân vách có đá tảng, gỗ đổ.
// Chạy một lần cho mỗi bản đồ (khoá JSON `doi`), chỉ đặt vào chỗ trống; sau đó mọi thứ là vật bình thường, dời, xoá được bằng F2.
import { hash } from './deco.js';
import { inCore, LAND } from './frontier.js';
import { key, unkey } from './gridkey.js';
import { relief } from './relief.js';
import { BARE, CELL } from './terrain.js';
import { TOWNS, within } from './towns.js';
import { wood } from './wild.js';

const spr = (n) => `spr:env/${n}.png`, octo = (n) => `spr:hd2d/octo/${n}.png`, M = 0.5;
const TREES = { wood: [octo('pine_1'), octo('pine_3'), octo('pine_2'), spr('tree_birch')], field: [spr('tree_oak'), spr('tree_birch'), spr('tree_fruit'), octo('pine_1')] };
/** Cảnh trên đỉnh: [bán kính cần có, [vật, dx, dz, góc, cỡ]…], z dương là phía nam, tức gần máy quay. */
const TOPS = [
  [5, ['xây:vòng đá', 0, -0.4], [spr('bush'), -3.6, 1.6], [spr('flower'), 3, 2.2], ['xây:tinh thể', 3.9, -1.8, 30, 0.7]],
  [5, ['xây:cổng đổ', 0, -1.8, 6], ['xây:cột đá', -3.6, -0.4], ['xây:cột gãy', 3.7, 0.2], ['xây:tượng vỡ', 0.6, 1.8, 14], [spr('fern'), -2.4, 2.4]],
  [4.8, ['xây:chòi nghỉ', 0, -0.6], ['xây:bồn hoa', -3.2, 2], ['xây:bồn hoa', 3.2, 2], [spr('tree_birch'), 4, -2]],
  [4.4, [octo('tower_ruin'), 0, -1], [spr('rock2'), -3, 1], ['xây:cột gãy', 2.9, 1.2, 20], [spr('thorns'), -1.2, 2.4]],
  [4.2, [spr('tree_oak'), -1.4, -1.6, 0, 1.25], ['xây:xích đu', 1.8, 0.6, -10], [spr('flower'), -2.6, 1.4], [spr('flower'), 0.2, 2.6]],
  [4, [octo('tent_a'), -1.6, -1], ['xây:lửa trại', 1.2, 0.8], [spr('log'), 1.4, 2.4], ['xây:bia tập', 3, -1.6, -20], [spr('crates'), -3, 1.2]],
  [3.6, ['xây:tháp canh', 0, -0.8], ['xây:đuốc', 2.4, 1.2], [spr('crates'), -2.4, 0.9]],
  [3.4, [octo('dawn_cherry'), 0, -0.8, 0, 1.2], [spr('stone'), -1.8, 0.9], [spr('flower'), 1.5, 1.1], [spr('flower'), -0.6, 1.9], [spr('flower'), 2.4, -0.4]],
  [3.4, [octo('grove_shrine'), 0, -0.9], ['xây:đuốc', -1.8, 0.2], ['xây:đuốc', 1.8, 0.2], [spr('flower'), -0.8, 1.5], [spr('flower'), 1, 1.5]],
  [3.2, [spr('tree_dead'), -1, -1.2, 0, 1.15], ['xây:bia mộ chữ thập', 1.1, 0], ['xây:bia mộ tròn', 2.4, 0.5, -8], [spr('flower'), 1.2, 1.1]],
  [3, ['xây:đống củi', -1.2, -0.8, 12], [spr('stump'), 1, 0.4], [spr('log'), 0.2, 1.9], [spr('tree_birch'), 2, -1.4]],
  [2.8, ['xây:tinh thể', 0, -0.4], ['xây:tinh thể', 1.7, 0.7, 50, 0.6], [spr('rock2'), -1.6, 0.6], [spr('mushroom'), -0.4, 1.6]],
  [2.4, ['xây:cột cờ', 0, -0.4], ['xây:cọc nhọn', 0, 1.4], [spr('stone'), -1.5, 0.4]],
  [1.8, [spr('rock'), 0, -0.3], [spr('bush'), 1.2, 0.5], [spr('flower'), -1, 0.7]],
  [1.2, [spr('bush'), 0, 0], [spr('flower'), 0.8, 0.5]],
];

/** Khoảng cách (m, gần đúng) từ mỗi ô của tập on tới mép tập ấy. */
function depth(on) {
  const d = new Map([...on].map((k) => [k, 1e9]));
  const near = [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.41], [1, -1, 1.41]], ks = [...on].sort((a, b) => a - b);
  for (const [list, s] of [[ks, 1], [[...ks].reverse(), -1]]) for (const k of list) {
    const [x, z] = unkey(k); let m = d.get(k);
    for (const [i, j, w] of [...near, [1, 0, 1], [0, 1, 1]]) m = Math.min(m, (d.get(key(x + i * s, z + j * s)) ?? 0) + w);
    d.set(k, m);
  }
  return d;
}

export function settleKnolls(d) {
  relief.load(d.relief);
  const added = [], put = (p, x, z, r = 0, s = 1) => added.push({ p, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, g: 0, dy: 0, r, s });
  // chỗ đã bận: vật, chỗ ra quái (ô 2 m); đường, nước, đất đã tô
  const busy = new Set(), B = 2, cell = (x, z) => key(Math.floor(x / B), Math.floor(z / B)), block = (x, z, r) => { for (let i = -r; i <= r; i += B) for (let j = -r; j <= r; j += B) busy.add(cell(x + i, z + j)); };
  for (const o of d.objects ?? []) block(o.x, o.z, /^spr:/.test(o.p) ? 1 : 4);
  for (const o of d.spawns ?? []) block(o.x, o.z, 4);
  const a = d.terrain?.a ?? [], bare = BARE.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0);
  for (let i = 0; i + 5 < a.length; i += 6) if (a[i + 2] < 0 || a[i + 4] >= 0 || (a[i + 5] && a[i + 5] !== bare)) block(a[i] * CELL, a[i + 1] * CELL, 2);
  for (const c of relief.cuts) for (let x = c.box[0]; x <= c.box[2]; x += B) for (let z = c.box[1]; z <= c.box[3]; z += B) block(x, z, 4);
  const free = (x, z, r) => {
    if (inCore(x, z) || x < LAND.x0 + 8 || x > LAND.x1 - 8 || z < LAND.z0 + 8 || z > LAND.z1 - 8 || (d.towns ?? []).some((t) => within(t, x, z, 14))) return false;
    for (let i = -r; i <= r; i += B) for (let j = -r; j <= r; j += B) if (busy.has(cell(x + i, z + j))) return false;
    return true;
  };

  // ---------------------------------------------------------------- đồi đắp
  const tiers = new Map(), m = d.mesa ?? [];
  let most = 0;
  for (let i = 0; i + 3 < m.length; i += 4) { tiers.set(key(m[i], m[i + 1]), m[i + 2]); most = Math.max(most, m[i + 2]); }
  const deep = [];
  for (let k = 1; k <= most; k++) deep[k] = depth(new Set([...tiers].filter(([, n]) => n >= k).map(([q]) => q)));
  const seen = new Set();
  let last = -1;
  for (const first of tiers.keys()) {
    if (seen.has(first)) continue;
    const all = [first]; seen.add(first);
    for (let i = 0; i < all.length; i++) { const [x, z] = unkey(all[i]); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = key(x + u, z + v); if (tiers.has(q) && !seen.has(q)) { seen.add(q); all.push(q); } } }
    const [cx, cz] = unkey(all[all.length >> 1]).map((v) => v * M);
    if (all.length < 60 || inCore(cx, cz)) continue;
    // đỉnh: tầng cao nhất còn đủ rộng, đứng giữa chỗ rộng nhất
    let top = null;
    for (let k = most; k > 0 && !top; k--) for (const q of all) { const e = (deep[k].get(q) ?? 0) * M; if (e > (top?.e ?? 1.9)) top = { q, e, k }; }
    if (top) {
      const [x, z] = unkey(top.q).map((v) => v * M), fit = TOPS.map((t, i) => i).filter((i) => TOPS[i][0] <= top.e - 0.4 && i !== last), rich = fit.slice(0, Math.max(1, Math.min(7, fit.length)));
      const n = rich[Math.floor(hash(Math.round(x), Math.round(z), 1) * rich.length)], flip = hash(Math.round(x), Math.round(z), 2) < 0.5 ? -1 : 1;
      if (n !== undefined && free(x, z, Math.min(2, TOPS[n][0]))) { for (const [p, dx, dz, r = 0, s = 1] of TOPS[n].slice(1)) put(p, x + dx * flip, z + dz, r * flip, s); block(x, z, TOPS[n][0]); last = n; }
    }
    // thềm: cây thưa, cách mép hơn một mét
    const kept = [];
    for (const q of all) {
      const k = tiers.get(q), e = deep[k].get(q) * M, [ix, iz] = unkey(q), x = ix * M, z = iz * M;
      if (e < 1.1 || hash(ix, iz, 3) > 0.035 || kept.some((o) => Math.hypot(o[0] - x, o[1] - z) < 6.5) || !free(x, z, 1)) continue;
      kept.push([x, z]);
      const h = hash(ix, iz, 4), list = TREES[wood(x, z) > 0.4 ? 'wood' : 'field'];
      put(h < 0.62 ? list[Math.floor((h / 0.62) * list.length)] : h < 0.8 ? spr('rock2') : h < 0.9 ? spr('stump') : spr('rock'), x, z, 0, 0.8 + 0.35 * hash(ix, iz, 5));
    }
    // chân đồi: đá lăn, gỗ đổ sát vách
    const low = [];
    for (const q of all) {
      if (deep[1].get(q) > 1.5) continue;
      const [ix, iz] = unkey(q);
      if (hash(ix, iz, 6) > 0.12) continue;
      const u = tiers.has(key(ix - 3, iz)) - tiers.has(key(ix + 3, iz)), v = tiers.has(key(ix, iz - 3)) - tiers.has(key(ix, iz + 3)), l = Math.hypot(u, v);
      if (!l) continue;
      const x = ix * M + (u / l) * 1.5, z = iz * M + (v / l) * 1.5;
      if (low.some((o) => Math.hypot(o[0] - x, o[1] - z) < 11) || !free(x, z, 1)) continue;
      low.push([x, z]);
      const h = hash(ix, iz, 7);
      put(h < 0.3 ? 'xây:đá tảng rêu' : h < 0.45 ? 'xây:đá tảng' : h < 0.7 ? spr('rock') : h < 0.85 ? spr('log') : spr('bush'), x, z, Math.round(h * 60), (h < 0.45 ? 0.4 : 0.75) + 0.3 * hash(ix, iz, 8));
    }
  }

  // ---------------------------------------------------------------- vách cao nguyên: cây đứng trên mép, đá tảng dưới chân
  const S = 26;
  for (let j = Math.ceil(LAND.z0 / S); j * S < LAND.z1; j++) for (let i = Math.ceil(LAND.x0 / S); i * S < LAND.x1; i++) {
    if (relief.rough(i * S, j * S, S) !== 2) continue;
    for (let n = 0; n < 40; n++) {
      const x = (i + hash(i, j, n * 2 + 20)) * S, z = (j + hash(i, j, n * 2 + 21)) * S;
      if (!relief.steep(x, z) || relief.slope(x, z) < 1.6) continue;
      const gx = relief.h(x + 0.4, z) - relief.h(x - 0.4, z), gz = relief.h(x, z + 0.4) - relief.h(x, z - 0.4), g = Math.hypot(gx, gz), nx = -gx / g, nz = -gz / g, h = (q) => hash(i, j, q + 200);
      const out = (s) => { for (let t = 0.5; t < 7; t += 0.5) if (relief.slope(x + nx * s * t, z + nz * s * t) < 0.35) return [x + nx * s * (t + 1.1), z + nz * s * (t + 1.1)]; return null; };
      const foot = out(1), rim = out(-1), wild = wood(x, z) > 0.4, ok = (p) => p && relief.slope(...p, 0.8) < 0.4 && free(...p, 1);
      if (nz > -0.3 && ok(foot) && h(1) < 0.75) { const q = h(2); put(q < 0.35 ? 'xây:đá tảng rêu' : q < 0.5 ? 'xây:đá tảng' : q < 0.62 ? 'xây:đống đá tảng' : q < 0.85 ? spr('rock') : spr('log'), ...foot, Math.round(q * 80), (q < 0.62 ? 0.5 : 0.8) + 0.4 * h(3)); block(...foot, 3); }
      if (ok(rim) && h(4) < 0.6) { const list = TREES[wild ? 'wood' : 'field']; put(h(5) < 0.15 ? spr('tree_dead') : list[Math.floor(h(6) * list.length)], ...rim, 0, 0.85 + 0.35 * h(7)); block(...rim, 3); }
      break;
    }
  }
  return { ...d, doi: 1, objects: [...(d.objects ?? []), ...added] };
}
