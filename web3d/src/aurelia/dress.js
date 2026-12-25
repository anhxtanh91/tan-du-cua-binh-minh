// Lấp chỗ trống của Aurelia: thêm nhà vào khe đủ rộng, vườn hoa công cộng, hàng cây đại lộ, vườn tược sau nhà.
import { CELL, G, fillKit } from '../city/kit.js';

const { abs, hypot } = Math, TOWN = ['quý', 'buôn', 'thợ', 'dân'], ALL = [...TOWN, 'học'];
export function dress(P, t) {
  const { WORLD, NX, NZ, ringDist, zoneOf, put, paint, disc, round, house, sizeOf, LANES, TERRACES, MIX, WALLWASH, ROOFS, STREET, PLAZA, MARKET, YARD, SIDE, AVE } = t;
  let s = 131; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, pick = (l) => l[Math.floor(r() * l.length)];
  const { busy, mark, empty, reserve, scatter, load } = fillKit(P, { WORLD, NX, NZ, rnd: r });

  // ---- chừa tường, lối tuần tra, đường lớn, hẻm, quảng trường
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = WORLD.x0 + (i + 0.5) * CELL, z = WORLD.z0 + (j + 0.5) * CELL, d0 = ringDist(0, x, z), d1 = ringDist(1, x, z), d2 = ringDist(2, x, z), k = d1 > 0 && d2 > 0;
    if (d0 > -2.6 || (d0 > -9.2 && d0 < -6.2) || abs(d1) < 2 || abs(d2) < 1.9 || (d1 > 3.8 && d1 < 6.4) || (d1 > -7.6 && d1 < -5.2) || (d2 > -7 && d2 < -4.6) || (k && ((abs(x) < AVE + 0.8 && z > -60) || (abs(x) < 5.6 && z < -190) || abs(z) < 5.8 || abs(z + 197.5) < 3.6 && abs(x) < 92 || (abs(abs(x) - SIDE) < 4 && z < 0) || LANES.some((l) => abs(l - x) < 1.5)))) busy[j * NX + i] = 1;
  }
  mark(PLAZA.x - 21, -21, 21, 21); mark(-48, 2, 48, 6); mark(YARD.x0, YARD.z0 - 4, YARD.x1, YARD.z1 + 1); mark(MARKET.x0, MARKET.z0, MARKET.x1, MARKET.z1); mark(6, 68, 62, 76);
  // trong Học Thành: lối đi giữa bãi cỏ
  for (const q of [[60, 68, 162, 76], [108, 76, 116, 128], [108, 16, 116, 42], [98, 24, 126, 30], [90.6, 26, 95.4, 70], [130.6, 26, 135, 52], [92, 57, 132, 68], [102, 70, 122, 90], [130, 52, 139, 62]]) mark(...q);
  for (const q of [[-10.6, -126, 10.6, -64], [-36, -126, 36, -111], [-82, -132, 82, -124], [-48, -166, -42.4, -76], [42.4, -166, 48, -76], [-48, -166.4, 48, -161]]) mark(...q);
  for (const q of TERRACES) {
    mark(q.x0 - 0.8, q.z1 - 0.8, q.x1 + 0.8, q.z1 + 0.8); mark(q.x0 - 0.8, q.z0 - 2.6, q.x1 + 0.8, q.z0 + 0.8); mark(q.x0 - 0.8, q.z0, q.x0 + 0.8, q.z1); mark(q.x1 - 0.8, q.z0, q.x1 + 0.8, q.z1);
    for (const b of q.steps) mark(b.x0 - (b.dir === 'S' ? 0.6 : 3), b.z0 - (b.dir === 'S' ? 3 : 0.6), b.x1 + (b.dir === 'S' ? 0.6 : 3), b.z1 + (b.dir === 'S' ? 3 : 0.6));
  }
  for (const g of P.gates) { const { nx, nz } = g, o = g.r === 1 ? 19 : 9; mark(Math.min(g.x - nx * 9, g.x + nx * o) - abs(nz) * 7, Math.min(g.z - nz * 9, g.z + nz * o) - abs(nx) * 7, Math.max(g.x - nx * 9, g.x + nx * o) + abs(nz) * 7, Math.max(g.z - nz * 9, g.z + nz * o) + abs(nx) * 7); }
  reserve();
  for (const h of P.houses) mark(h.x - h.w / 2 - 0.4, h.front, h.x + h.w / 2 + 0.4, h.front + (h.mark ? 4.4 : 3.8));
  const zoneAt = (x, z) => (ringDist(0, x, z) < -2 ? zoneOf(x, z) : '');
  load(zoneAt, [-204, -232, 204, 232]);
  const lawn = (x, z, w, d, g = G.vườn) => paint(x - w / 2, z - d / 2, x + w / 2, z + d / 2, g, (a, b) => (abs(a - x) / (w / 2)) ** 4 + (abs(b - z) / (d / 2)) ** 4 < 1.05);
  const tuft = (x, z, w, d, n) => { for (let i = 0; i < n; i++) put(pick(['khóm cỏ', 'khóm cỏ', 'bụi']), x + (r() - 0.5) * w, z + (r() - 0.5) * d, { s: 0.6 + r() * 0.4 }); };

  // ---- hàng cây hai bên đại lộ, xen giữa các cột đèn và cờ
  const tree = (x, z, id) => { if (!empty(x + Math.sign(x) * 0.9, z, 0.2, 1.4) || P.solids.some((o) => (o.r ? hypot(o.x - x, o.z - z) < o.r + 1.1 : abs(o.x - x) < o.hw + 1 && abs(o.z - z) < o.hd + 1)) || Object.values(P.spots).some((l) => l.some((o) => hypot(o.x - x, o.z - z) < 1.4)) || P.gates.some((g) => hypot(g.x - x, g.z - z) < 14)) return; put(id, x, z, { s: 0.88 }, 0.75); mark(x - 1.1, z - 1.1, x + 1.1, z + 1.1); };
  for (let q = 45; q < 214; q += 14) for (const e of [-1, 1]) if (!(q > 80 && q < 130) && abs(q - 150) > 8) tree(e * 7.4, q, 'bồn cây dương');
  for (let q = 47; q < 192; q += 14) for (const e of [-1, 1]) for (const f of [-1, 1]) tree(e * q, f * 6.4, pick(['bồn cây quả', 'bồn cây sồi']));

  // ---- nhà xây chen vào khe còn rộng
  for (const k of ALL) scatter([k], 5.4, 8.2, (x, z) => {
    const front = z + 1.6; let a = x - 2.7, n = 0, last = '';
    for (; n < 7; n++) {
      const mix = MIX[k], from = Math.floor(r() * mix.length), id = mix.map((_, i) => mix[(from + i) % mix.length]).find((q) => { const [w, d] = sizeOf(q); return q !== last && zoneAt(a + w / 2, z) === k && empty(a + w / 2, front - d / 2 + 1.3, w - 0.1, d + 2.8); });
      if (!id) break; const [w, d] = sizeOf(id); house(id, a + w / 2, front, { zone: k, tint: pick(WALLWASH[k]), roof: pick(ROOFS[k]) }); last = id; paint(a - 0.2, front, a + w + 0.2, front + 2.6, STREET[k]); a += w - 0.04;
    }
    if (!n) return false; mark(x - 3.2, front - 5.4, a + 0.5, front + 2.8);
  }, { gap: 0.2, most: k === 'học' ? 12 : 60 });

  // ---- vườn hoa, vườn cây, vườn rau
  scatter(ALL, 9, 6, (x, z, k) => {
    lawn(x, z, 9.6, 6.6); disc(x, z, 1.7, G.đáLát); paint(x - 0.8, z, x + 0.8, z + 3.3, G.đáLát); put(k === 'học' ? 'bồn anh đào' : pick(['bồn cây sồi', 'bồn anh đào']), x, z - 0.4, { s: 1.05 }, 0.9);
    for (const e of [-1, 1]) { put('luống hoa', x + e * 2.9, z + 1.9, {}, [1.55, 0.7]); put('ghế', x + e * 2.4, z + 0.1, {}, [0.8, 0.3]); put('giậu', x + e * 2.9, z - 2.7, {}, [1.5, 0.3]); put(pick(['cây dương', 'cây quả']), x + e * 3.7, z - 1.6, {}, 0.3); put('khóm bụi', x + e * 3.9, z + 0.5, { s: 0.8 }); }
  }, { gap: 0.4, far: 24 });
  scatter(['thợ', 'dân'], 5.6, 4, (x, z) => { lawn(x, z, 6.4, 4.8); put('vườn nhà', x, z, {}, [2.75, 1.85]); if (r() < 0.5) put('bù nhìn', x + 0.9, z + 0.4, { s: 0.8 }); }, { gap: 0.4 });
  scatter(['trong'], 4.6, 4.6, (x, z) => { put('ô vườn', x, z, {}, [2.45, 2.45]); }, { gap: 1.4, far: 8 });
  scatter([...ALL, 'trong'], 6.4, 5, (x, z, k) => { lawn(x, z, 7.4, 6); const kind = { trong: ['anh đào', 'liễu tím'], học: ['liễu tím', 'cây dương'], quý: ['anh đào', 'cây dương'] }[k] ?? ['cây quả', 'cây dương']; for (const [a, b] of [[-2, -1.4], [1.9, -1.6], [0, 0.4], [-2.2, 1.7], [2.2, 1.6]]) put(pick(kind), x + a + r() * 0.5, z + b, { s: 0.75 + r() * 0.2 }, 0.3); tuft(x, z, 6, 4.6, 5); put('khóm bụi', x + 0.4, z + 2.2, { s: 0.75 }); }, { gap: 0.3, far: 10 });
  scatter(['quý', 'học', 'trong', 'buôn'], 4.2, 2.4, (x, z) => { lawn(x, z, 5, 3.2); put('giàn leo', x, z); for (const e of [-1, 1]) for (const b of [-1, 1]) round(x + e * 1.6, z + b * 0.9, 0.12); }, { gap: 0.6, far: 22 });
  scatter(['buôn', 'thợ', 'dân'], 6.2, 2, (x, z) => { put('xe ngựa', x, z, {}, [2.9, 0.75]); }, { gap: 0.8, far: 40, most: 12 });
  scatter(['thợ', 'buôn'], 3.2, 2.2, (x, z) => { lawn(x, z, 4, 3); for (const e of [-0.7, 0.7]) put('giàn nho', x, z + e, {}, [1.5, 0.15]); }, { gap: 0.6, far: 22 });
  scatter(['buôn', 'quý', 'học'], 3.8, 1.4, (x, z) => { put('bàn quán', x, z, {}, [1.9, 0.4]); }, { gap: 1, far: 17 });
  scatter(['quý', 'học', 'trong', 'buôn'], 5.4, 1.5, (x, z) => { put('luống hoa dài', x, z, {}, [2.65, 0.7]); }, { gap: 0.7, far: 8 });
  scatter([...ALL, 'trong'], 3.2, 1.5, (x, z) => { put('luống hoa', x, z, {}, [1.55, 0.7]); }, { gap: 0.6, far: 8 });
  scatter([...ALL, 'trong'], 2.4, 2, (x, z, k) => { lawn(x, z, 3.6, 3); put(pick({ trong: ['anh đào', 'cây cảnh', 'liễu tím'], học: ['liễu tím', 'cây dương', 'cây cảnh'], quý: ['cây cảnh', 'cây dương', 'anh đào'] }[k] ?? ['cây sồi', 'cây quả', 'cây dương']), x, z, { s: 0.75 + r() * 0.25 }, 0.35); tuft(x, z + 0.4, 2.4, 1, 2); }, { gap: 0.4, far: 5 });
  scatter(['buôn', 'quý', 'học'], 1.8, 1.8, (x, z) => { put(pick(['bồn cây dương', 'bồn cây quả', 'bồn anh đào']), x, z, { s: 0.95 }, 0.8); }, { gap: 0.6, far: 6 });
  scatter(['thợ', 'dân'], 2.4, 1.4, (x, z) => { put(pick(['đống củi', 'xe bò', 'cỏ khô', 'chồng hòm', 'chồng thùng', 'máng nước', 'ghế']), x, z, {}, [1.1, 0.55]); }, { gap: 0.5, far: 7 });
  scatter([...ALL, 'trong'], 1.8, 0.9, (x, z) => { put('khóm bụi', x, z, { s: 0.85 }); }, { gap: 0.2, far: 4 });
  scatter(['dân', 'thợ', 'học', 'trong'], 1, 0.8, (x, z) => { put('khóm cỏ', x, z, { s: 0.6 + r() * 0.5 }); }, { gap: 0, far: 3 });
}
