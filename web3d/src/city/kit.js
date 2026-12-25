// Bộ đồ nghề lập mặt bằng, dùng chung cho cảng Aethelport (plan.js) và trấn Dawnlight (../dawnlight/plan.js):
// đặt vật, vật cản, tô loại đất trên lưới 0,5 m, thềm phố có tường kè, dựng nhà.
/** Loại mặt đất, dùng chung cho hình vẽ, giá đi lại của dân và bản đồ. sàn: ván gác trên mặt nước, bên dưới vẫn là nước. */
export const G = { nước: 0, cỏ: 1, đất: 2, bùn: 3, cuộiCũ: 4, cuội: 5, đáLát: 6, đáTrắng: 7, vườn: 8, cát: 9, ruộng: 10, lát: 11, đáRêu: 12, rừng: 13, sàn: 14 };
export const CELL = 0.5;
const HALF = Math.PI / 2;

/** height(x, z): độ cao mặt đất; sizeOf(mẫu): [rộng, sâu, …]; ringOf(x, z): số vòng tường bao quanh điểm. */
export function planKit({ WORLD, NX, NZ, height, seed, sizeOf, ringOf }) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, pick = (l) => l[Math.floor(rnd() * l.length)];
  const P = { items: [], solids: [], houses: [], marks: [], lamps: [], smoke: [], spots: {}, ships: [], stairLamps: [], ground: new Uint8Array(NX * NZ), shade: new Uint8Array(NX * NZ), wallPaths: [], clear: [] };
  const spot = (k, x, z, o) => (P.spots[k] ??= []).push({ x, z, ...o });
  const reserved = [];
  const keep = (x0, z0, x1, z1) => reserved.push([x0, z0, x1, z1]);
  const built = new Uint8Array(NX * NZ);      // nền nhà và khoảng trước cửa
  const cells = (x0, z0, x1, z1) => [Math.floor((x0 - WORLD.x0) / CELL), Math.floor((z0 - WORLD.z0) / CELL), Math.floor((x1 - WORLD.x0) / CELL), Math.floor((z1 - WORLD.z0) / CELL)];
  const none = (g, x0, z0, x1, z1) => { const [a, b, c, d] = cells(x0, z0, x1, z1); for (let j = Math.max(0, b); j <= Math.min(NZ - 1, d); j++) for (let i = Math.max(0, a); i <= Math.min(NX - 1, c); i++) if (g[j * NX + i]) return false; return true; };
  const free = (x0, z0, x1, z1) => !reserved.some((r) => x0 < r[2] && x1 > r[0] && z0 < r[3] && z1 > r[1]);
  const solid = (x, z, hw, hd, ry = 0, tall = 1) => P.solids.push({ x, z, hw, hd, c: Math.cos(ry), s: Math.sin(ry), tall });
  const round = (x, z, r) => P.solids.push({ x, z, r });
  /** Đặt vật; body: [nửa rộng, nửa sâu] hoặc bán kính vật cản. */
  const put = (id, x, z, o = {}, body = null) => { const it = { id, x, z, y: (o.dy ?? 0) + height(x, z), ry: 0, ...o }; P.items.push(it); if (Array.isArray(body)) solid(x, z, body[0], body[1], it.ry); else if (body) round(x, z, body); return it; };

  // ------------------------------------------------------------ mặt đất
  const paint = (x0, z0, x1, z1, t, only = null) => {
    const i0 = Math.max(0, Math.round((x0 - WORLD.x0) / CELL)), i1 = Math.min(NX, Math.round((x1 - WORLD.x0) / CELL)), j0 = Math.max(0, Math.round((z0 - WORLD.z0) / CELL)), j1 = Math.min(NZ, Math.round((z1 - WORLD.z0) / CELL));
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) if (!only || only(WORLD.x0 + (i + 0.5) * CELL, WORLD.z0 + (j + 0.5) * CELL)) P.ground[j * NX + i] = t;
  };
  const disc = (x, z, r, t) => paint(x - r, z - r, x + r, z + r, t, (a, b) => Math.hypot(a - x, b - z) < r);

  /** Tường kè, bậc thang và rào quanh một thềm phố. */
  function terrace(t) {
    const rich = t.side === 'giữa' || t.side === 'trong', kind = `${rich ? 'đẹp' : 'thô'} ${t.h}`, base = height((t.x0 + t.x1) / 2, t.z1 + 0.5), W = [];
    keep(t.x0 - 1, t.z1 - 1, t.x1 + 1, t.z1 + 1); keep(t.x0 - 1, t.z0 - 2.6, t.x1 + 1, t.z0 + 1); keep(t.x0 - 1, t.z0, t.x0 + 1, t.z1); keep(t.x1 - 1, t.z0, t.x1 + 1, t.z1);
    const line = (a, b, gaps, f) => { let p = a; for (const [q0, q1] of [...gaps].sort((q, r) => q[0] - r[0])) { if (q0 > p) f(p, q0); p = q1; } if (b > p) f(p, b); };
    const S = t.steps.filter((q) => q.dir === 'S').map((q) => [q.x0, q.x1]), at = (d) => t.steps.filter((q) => q.dir === d).map((q) => [q.z0, q.z1]);
    line(t.x0, t.x1, S, (a, b) => W.push([(a + b) / 2, t.z1, b - a, 0])); line(t.x0, t.x1, [], (a, b) => W.push([(a + b) / 2, t.z0, b - a, Math.PI]));
    line(t.z0, t.z1, at('E'), (a, b) => W.push([t.x1, (a + b) / 2, b - a, HALF])); line(t.z0, t.z1, at('W'), (a, b) => W.push([t.x0, (a + b) / 2, b - a, -HALF]));
    for (const [x, z, l, ry] of W) {
      const n = Math.max(1, Math.round(l / 4)), u = Math.cos(ry), v = -Math.sin(ry);
      for (let i = 0; i < n; i++) { const o = ((i + 0.5) / n - 0.5) * l; P.items.push({ id: `kè ${kind}`, x: x + u * o, z: z + v * o, y: base, ry, sx: l / n / 4 }); }
      solid(x, z, l / 2, 0.22, ry, 1);
    }
    for (const q of t.steps) {
      const ry = { S: 0, E: HALF, W: -HALF }[q.dir], x = q.dir === 'S' ? (q.x0 + q.x1) / 2 : q.dir === 'E' ? q.x1 : q.x0, z = q.dir === 'S' ? q.z1 : (q.z0 + q.z1) / 2, k = q.dir === 'S' ? 0 : 1;
      P.items.push({ id: `bậc ${kind}`, x, z, y: base, ry, sx: q.w / 1.8 });
      for (const e of [-1, 1]) solid(k ? (q.x0 + q.x1) / 2 : x + e * q.w, k ? z + e * q.w : (q.z0 + q.z1) / 2, k ? q.L / 2 : 0.18, k ? 0.18 : q.L / 2);
      keep(q.x0 - (k ? 3 : 0.6), q.z0 - (k ? 0.6 : 2), q.x1 + (k ? 3 : 0.6), q.z1 + (k ? 0.6 : 3));
      if (!t.south) for (const e of [-1, 1]) P.stairLamps.push(k ? [q.dir === 'E' ? q.x1 + 0.7 : q.x0 - 0.7, z + e * (q.w + 0.6)] : [x + e * (q.w + 0.6), z + 0.7]);
    }
    // chân mép bắc khuất mắt: trồng kín
    solid((t.x0 + t.x1) / 2, t.z0 - 1.3, (t.x1 - t.x0) / 2, 1.1);
    for (let x = t.x0 + 1; x < t.x1; x += 2.6) put(pick(rich ? ['cây dương', 'liễu tím', 'cây quả'] : ['cây dương', 'cây sồi', 'cây quả', 'cây dương']), x + rnd() * 0.8, t.z0 - 1.2 - rnd() * 0.5, { s: 0.75 + rnd() * 0.3 });
  }
  const house = (id, x, front, o) => {
    const [w, d] = o.size ?? sizeOf(id), z = front - d / 2, ry = o.ry ?? 0, soft = /^(lều rách|nhà sập)/.test(id), it = put(id, x, z, { block: sizeOf(id)[3] === 'mở' ? undefined : { hw: Math.abs(w / 2 * Math.cos(ry)) + Math.abs(d / 2 * Math.sin(ry)), hd: Math.abs(w / 2 * Math.sin(ry)) + Math.abs(d / 2 * Math.cos(ry)), low: soft ? -9 : 0.32, wide: 1 }, tint: o.tint, roof: o.roof, seed: rnd(), ry, s: o.s ?? 1 }), open = sizeOf(id)[3] === 'mở';
    if (!open) solid(x, z, w / 2 - 0.1, d / 2 - 0.1, ry, 5);
    const h = { id, it, x, z, w, d, front, zone: o.zone, ring: ringOf(x, z), mark: !!o.mark, ry, empty: sizeOf(id)[3] === 'hoang', n: 0 };
    P.houses.push(h);
    if (!ry) { const [a, b, c, e] = cells(x - w / 2 + 0.3, front - d + 0.2, x + w / 2 - 0.4, front + 2.5); for (let j = b; j <= e; j++) for (let i = a; i <= c; i++) built[j * NX + i] = 1; }
    return h;
  };
  /** Gờ tối quanh chân nhà để nhà không như đặt hờ trên đất. */
  const shade = () => {
    for (const q of P.solids) { if (q.r || Math.abs(q.s) > 0.01 && Math.abs(q.c) > 0.01) continue; const w = (Math.abs(q.c) > 0.5 ? q.hw : q.hd) + 0.7, h = (Math.abs(q.c) > 0.5 ? q.hd : q.hw) + 0.7, i0 = Math.max(0, Math.floor((q.x - w - WORLD.x0) / CELL)), i1 = Math.min(NX - 1, Math.floor((q.x + w - WORLD.x0) / CELL)), j0 = Math.max(0, Math.floor((q.z - h - WORLD.z0) / CELL)), j1 = Math.min(NZ - 1, Math.floor((q.z + h - WORLD.z0) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) P.shade[j * NX + i] = 255; }
  };
  return { P, rnd, pick, spot, keep, built, cells, none, free, solid, round, put, paint, disc, terrace, house, shade };
}

/** Lưới chỗ trống để lấp cây cối, đồ đạc sau khi đã có nhà: busy là ô đã dùng. rnd: bộ sinh số của người gọi. */
export function fillKit(P, { WORLD, NX, NZ, rnd }) {
  const busy = new Uint8Array(NX * NZ), I = (x) => Math.floor((x - WORLD.x0) / CELL), J = (z) => Math.floor((z - WORLD.z0) / CELL);
  const mark = (x0, z0, x1, z1) => { for (let j = Math.max(0, J(z0)); j <= Math.min(NZ - 1, J(z1)); j++) for (let i = Math.max(0, I(x0)); i <= Math.min(NX - 1, I(x1)); i++) busy[j * NX + i] = 1; };
  const empty = (x, z, w, d) => { const i0 = I(x - w / 2), i1 = I(x + w / 2), j0 = J(z - d / 2), j1 = J(z + d / 2); if (i0 < 0 || j0 < 0 || i1 >= NX || j1 >= NZ || busy[j0 * NX + i0] || busy[j1 * NX + i1]) return false; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (busy[j * NX + i]) return false; return true; };
  /** Chừa mọi vật cản, lối đã dọn, chỗ đứng của dân. */
  const reserve = () => {
    for (const q of P.solids) { const w = q.r ?? Math.abs(q.hw * q.c) + Math.abs(q.hd * q.s), h = q.r ?? Math.abs(q.hw * q.s) + Math.abs(q.hd * q.c); if (!q.r && Math.abs(q.s * q.c) > 0.01) { if (q.hw < 5) for (let v = -q.hd; v <= q.hd; v += 0.4) for (let u = -q.hw; u <= q.hw; u += 0.4) { const x = q.x + u * q.c + v * q.s, z = q.z - u * q.s + v * q.c; mark(x - 0.2, z - 0.2, x + 0.2, z + 0.2); } continue; } mark(q.x - w - 0.3, q.z - h - 0.3, q.x + w + 0.3, q.z + h + 0.3); }
    for (const q of P.clear) mark(...q);
    for (const k in P.spots) for (const q of P.spots[k]) mark(q.x - 0.9, q.z - 0.9, q.x + 0.9, q.z + 0.9);
    for (const it of P.items) if (it.id === 'dây phơi' || it.id === 'dây cờ') mark(it.x - 2.2, it.z - 0.6, it.x + 2.2, it.z + 0.6);
  };
  const cells = [];
  /** Gom các điểm còn trống trong khung, xáo trộn thứ tự. zoneAt(x, z): tên khu, rỗng là bỏ qua. */
  const load = (zoneAt, [x0, z0, x1, z1]) => {
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (!busy[J(z) * NX + I(x)] && zoneAt(x, z)) cells.push([x, z, zoneAt(x, z)]);
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  };
  /** Rải f ở các điểm trống theo thứ tự ngẫu nhiên. gap: khoảng hở quanh cụm; most: tối đa bao nhiêu; far: cách cụm cùng loại. */
  const scatter = (zones, w, d, f, { gap = 0.6, far = 0, most = 1e9 } = {}) => {
    const done = [];
    for (const [x, z, k] of cells) {
      if (done.length >= most) break;
      if (!zones.includes(k) || busy[J(z) * NX + I(x)] || !empty(x, z, w + gap, d + gap) || (far && done.some((q) => Math.hypot(q[0] - x, q[1] - z) < far))) continue;
      if (f(x, z, k) === false) continue;
      mark(x - w / 2 - gap / 2, z - d / 2 - gap / 2, x + w / 2 + gap / 2, z + d / 2 + gap / 2); done.push([x, z]);
    }
    return done.length;
  };
  return { busy, mark, empty, reserve, load, scatter, I, J };
}
