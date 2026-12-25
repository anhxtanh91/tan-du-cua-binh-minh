// Đồ nghề lập danh sách dân cư, dùng chung cho cảng Aethelport (people.js) và trấn Dawnlight (../dawnlight/people.js).
// Lịch: [giờ, việc, chỗ]; crowd.js đọc lịch để cho họ đi lại.
export const T = { lam: '#4a6a96', nâu: '#8a5e3c', rêu: '#6c7a48', đỏ: '#a04838', xám: '#8a8880', kem: '#d8c8a0', tím: '#7a5a92', vàng: '#c89a3c', ngọc: '#4a8a80', hồng: '#c07888', chàm: '#38507c', than: '#4c4a50', trắng: '#e8e4da', cam: '#c07840' };
export const POOR = [T.nâu, T.xám, T.rêu, T.than, '#7a6a58', '#6a5a4a'], MID = [T.lam, T.đỏ, T.ngọc, T.vàng, T.tím, T.rêu, T.cam, T.kem], RICH = [T.tím, T.đỏ, T.chàm, T.vàng, T.hồng, T.trắng];

/** world: lưới đi lại; doorOf(nhà): điểm trước cửa; sameSide(x, z, p): hai điểm có cùng phía tường không. */
export function castKit(plan, world, doorOf, { seed, sameSide, cap = 2 }) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, pick = (l) => l[Math.floor(rnd() * l.length)];
  const P = [], S = { ...plan.spots };
  const ok = (x, z) => world.reach[world.idx(x, z)] === 1 && !world.solid(x, z, 0.22);
  const homes = plan.houses.filter((h) => !h.mark && !h.empty).map((h) => ({ ...doorOf(h), h })).filter((d) => ok(d.x, d.z));
  const mark = (id, n = 0) => doorOf(plan.marks.filter((h) => h.id === id)[n]);
  /** Nhà trống gần chỗ làm nhất, để giờ đi về không chiếm nửa ngày; hết nhà trống thì ở ghép. */
  const home = (at, zones) => { let b = null, bd = 1e9; const full = !homes.some((d) => d.h.n < cap && (!zones || zones.includes(d.h.zone))); for (const d of homes) if ((full || d.h.n < cap) && (!zones || zones.includes(d.h.zone))) { const e = Math.hypot(d.x - at.x, d.z - at.z) + d.h.n * 6; if (e < bd) { bd = e; b = d; } } b.h.n++; return { x: b.x, z: b.z, dir: 0, h: b.h }; };
  const near = (p, dx, dz, dir) => { for (const k of [1, 0.6, 0.2, -0.5, -1]) if (ok(p.x + dx * k, p.z + dz * k)) return { x: p.x + dx * k, z: p.z + dz * k, dir }; const [x, z] = world.at(world.near(p.x, p.z)); return { x, z, dir }; };
  /** Mấy điểm thoáng quanh một chỗ. */
  const around = (p, r, n) => { const l = []; for (let i = 0; i < 60 && l.length < n; i++) { const a = rnd() * 6.283, d = r * (0.35 + rnd() * 0.65), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (ok(x, z) && (!sameSide || sameSide(x, z, p))) l.push({ x, z, dir: Math.floor(rnd() * 8) }); } return l.length ? l : [p]; };
  const add = (sheet, talk, tint, home, plan, o = {}) => { const j = (rnd() - 0.5) * 50 * (o.jit ?? 1); const p = { sheet, talk, tint, home, sched: plan.map(([h, act, at]) => [h * 60 + (h ? j : 0), act, at]), speed: 1.45 + rnd() * 0.5, k: 1, ...o }; P.push(p); return p; };
  const at = (list, i) => list[i % list.length];
  /** Lính đi tuần dọc đường gấp khúc pts; look(mục) trả lời nói và màu áo. */
  const patrol = (pts, loop, o, look) => { const L = []; let len = 0; for (let i = 0; i < pts.length - (loop ? 0 : 1); i++) { const p = pts[i], q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); L.push([p, q, len, l]); len += l; } const route = { L, len, loop }; for (const q of o) { const { f = 0, dir = 1, pair = 2, hours = [0, 24], y = null, torch = 0 } = q; for (let k = 0; k < pair; k++) P.push({ sheet: 'guard', speed: 1.5, ...look(q), k: 1, guard: 1, patrol: { route, s: f * len, dir, side: pair > 1 ? (k - 0.5) * 1.1 : 0, back: k * 0.5, hours, y, torch }, sched: [] }); } };
  /** Thú đi quanh quẩn một chỗ. */
  const beast = (sheet, a, r, n, speed, hours = null) => { for (let i = 0; i < n; i++) { const l = around(a, r, 5); P.push({ sheet, tint: '#ffffff', k: 0, speed, home: l[0], beast: 1, sched: [[0, 'vòng:', l]], hours }); } };
  return { P, S, rnd, pick, ok, homes, mark, home, near, around, add, at, patrol, beast };
}
