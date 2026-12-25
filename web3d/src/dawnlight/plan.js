// Mặt bằng trấn Dawnlight: vòng rào gỗ gần tròn rộng gấp bốn làng Peacehaven (89 x 89 m), bốn cổng gỗ, hai con đường thẳng cắt nhau
// ở quảng trường Ba Ngả. Từng là nơi Human, Elf, Dwarf đổi hàng; nay kho rỗng, nửa số nhà đóng ván. x sang đông, z xuống nam, mét.
import { CELL, G, fillKit, planKit } from '../city/kit.js';
import { SIZE } from './buildings.js';
import { GATE, SEG, WALK } from './palisade.js';

const PI = Math.PI, HALF = PI / 2;
export const WORLD = { x0: -172, x1: 172, z0: -150, z1: 150 };
const NX = (WORLD.x1 - WORLD.x0) / CELL, NZ = (WORLD.z1 - WORLD.z0) / CELL;
/** Vòng rào: nửa rộng A, nửa sâu B. Diện tích PI * A * B = 31.700 m2, Peacehaven là 7.921 m2. */
export const A = 112, B = 90;
/** Khoảng cách (gần đúng) có dấu tới hàng rào: âm là bên trong. */
export const edge = (x, z) => { const f = Math.hypot(x / A, z / B); return f < 1e-6 ? -B : (f * (f - 1)) / Math.hypot(x / A / A, z / B / B); };
export const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
export const GATES = { N: 'Cổng Peacehaven', E: 'Cổng Aurelia', S: 'Cổng Sylvalen', W: 'Cổng Bến Cảng' };
/** Hẻm dọc. */
const LANES = [-98, -74, -50, -26, 26, 50, 74, 98];

/** Hai thềm đá trắng của các nhà buôn giàu ở phía bắc, bậc xuống đường cái và đường ngang. */
const H = 1.4, L = H * 2;
export const TERRACES = [-1, 1].map((e) => {
  const [x0, x1] = e < 0 ? [-58, -8] : [8, 58], t = { x0, x1, z0: -66, z1: -30, h: H, side: 'giữa', south: 1 }, m = (x0 + x1) / 2;
  t.steps = [{ x0: m - 3, x1: m + 3, z0: t.z1 - L, z1: t.z1, w: 3, L, dir: 'S' }];
  for (const s of [-1, 1]) t.steps.push({ x0: s < 0 ? x0 : x1 - L, x1: s < 0 ? x0 + L : x1, z0: -51.9, z1: -48.5, w: 1.7, L, dir: s < 0 ? 'W' : 'E' });
  return t;
});
const inside = (q, x, z) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1;
export const height = (x, z) => { for (const t of TERRACES) if (inside(t, x, z)) { const q = t.steps.find((s) => inside(s, x, z)); return q ? t.h * Math.min(1, (q.dir === 'S' ? q.z1 - z : q.dir === 'E' ? q.x1 - x : x - q.x0) / q.L) : t.h; } return 0; };

export const zone = (x, z) => (z < -29 ? (Math.abs(x) < 59 && z > -68 ? 'thềm' : 'bắc') : x < -51 ? 'tây' : x > 51 ? 'đông' : z > 20 ? 'nam' : 'tâm');
export function district(x, z) {
  if (edge(x, z) > 0) return Math.abs(x) < 14 && z < -100 ? 'Trạm Kiểm Soát' : 'Ngoài trấn Dawnlight';
  if (Math.abs(x) < 26 && z > -16 && z < 21) return 'Quảng Trường Ba Ngả';
  return { thềm: 'Thềm Nhà Buôn', bắc: 'Xóm Cổng Bắc', tây: 'Khu Kho Bãi', đông: 'Phố Thợ', nam: 'Xóm Nam', tâm: 'Phố Chợ Cũ' }[zone(x, z)];
}

const RED = '#8a5546', SLATE = '#5f6a78', BROWN = '#765c46', DARK = '#5c5652', MOSS = '#6b6a4c', BLUE = '#55687c';
/** Công trình đặt tay: [mẫu, x, z mặt trước, {roof, tint, front: sân trước}]. */
const PLACED = [
  ['thương hội', -13.6, -15, { roof: RED, front: 3 }], ['toà thị chính', 14.4, -15, { roof: SLATE, front: 3 }], ['ngân hàng', -38, -6, { roof: SLATE, front: 1.5 }], ['nhà hát', 38, -6, { roof: RED, front: 1.5 }],
  ['trọ', -38, 12.2, { roof: BROWN, front: 6 }], ['nhà nguyện', 33.6, 14.4, { roof: SLATE, front: 5 }], ['đồn vệ binh', 43.4, 13, { roof: SLATE, front: 5, size: [11.4, 7] }],
  ['kho lông thú', -61.6, -6, { roof: BROWN, front: 1.5 }], ['kho quặng', -84.6, -6, { roof: RED, front: 1.5 }], ['kho chung', -61.6, -20.6, { roof: DARK, front: 4 }], ['chuồng ngựa', -61.6, 11.5, { roof: BROWN, front: 5 }], ['quán rượu', -86, 12.5, { roof: BROWN, front: 5 }],
  ['nhà buôn dwarf', 61.8, -6, { front: 1.5 }], ['lò rèn', 62, 12, { roof: SLATE, front: 5 }], ['nhà buôn elf', 14, 63, { front: 5 }],
  // dinh thự trên thềm
  ...[-1, 1].flatMap((e) => [['dinh thự 1', 48.6], ['dinh thự 2', 32.2], ['dinh thự 3', 15.6]].flatMap(([id, x], i) => [[id + (['hoang', 'cũ', 'hoang'][(i + (e > 0 ? 1 : 0)) % 3] === 'cũ' ? ' cũ' : ' hoang'), e * x, -53.6], [['dinh thự 3', 'dinh thự 1', 'dinh thự 2'][i] + ((i + (e > 0 ? 2 : 0)) % 3 === 2 ? ' cũ' : ' hoang'), e * [48.8, 33.2, 17][i], -37.6]]).map(([id, x, f]) => [id, x, f, { roof: [BLUE, SLATE, MOSS][Math.abs(Math.round(x)) % 3], front: 4.6, manor: 1 }])),
];
const WASH = ['#c9b996', '#bda98a', '#b4b2a2', '#c4a792', '#a9b0ae', '#c2b48c'], ROOFS = [RED, BROWN, DARK, MOSS, SLATE, '#80604a'];
/** Nhà của từng khu và phần nhà bỏ hoang. */
const MIX = {
  tâm: { gone: 0.42, live: ['tiệm bánh', 'phố 2', 'tạp hoá', 'phố 9', 'phố 1', 'tiệm thuốc', 'phố 3', 'cầm đồ', 'phố 5'], dead: ['kim hoàn', 'phố 6', 'hương liệu', 'phố 4', 'tiệm may', 'phố 8', 'hiệu sách', 'phố 1'] },
  bắc: { gone: 0.45, live: ['phố 7', 'nhà thợ 3', 'phố 9', 'nhà thợ 2'], dead: ['phố 4', 'phố 8', 'phố 6', 'nhà thợ 3'] },
  tây: { gone: 0.6, live: ['nhà thợ 1', 'nhà thợ 5', 'nhà thợ 2', 'nhà thợ 4'], dead: ['nhà thợ 5', 'nhà thợ 3', 'phố 7', 'nhà thợ 2', 'nhà thợ 1'] },
  đông: { gone: 0.24, live: ['nhà thợ 3', 'phố 7', 'nhà thợ 5', 'tiệm may', 'nhà thợ 2', 'phố 9', 'nhà thợ 1', 'tạp hoá'], dead: ['phố 8', 'nhà thợ 4', 'phố 3'] },
  nam: { gone: 0.36, live: ['nhà thợ 1', 'nhà thợ 4', 'nhà thợ 2', 'phố 9', 'nhà thợ 5', 'nhà thợ 3'], dead: ['phố 2', 'nhà thợ 1', 'phố 5', 'nhà thợ 4', 'phố 3'] },
};
/** Mặt trước của các dãy nhà; đường cái đông tây chạy ở z = 0. */
const ROWS = [-76.5, -65, -53.5, -42, -30.5, -18, -6, 12, 23.5, 35, 46.5, 58, 69.5, 80];
const WELLS = [[-3.2, 40], [-86, 33], [86, 33], [-70, -38], [72, -38]];

export function makePlan(seed = 23) {
  const kit = planKit({ WORLD, NX, NZ, height, seed, sizeOf: SIZE, ringOf: () => 0 }), { P, rnd, pick, spot, keep, built, none, free, solid, round, put, paint, disc, terrace, house } = kit;
  const within = (d) => (x, z) => edge(x, z) < d, clean = (x, z) => free(x - 0.1, z - 0.1, x + 0.1, z + 0.1);

  // ------------------------------------------------------------ mặt đất, đường
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = WORLD.x0 + (i + 0.5) * CELL, z = WORLD.z0 + (j + 0.5) * CELL, d = edge(x, z), q = zone(x, z);
    P.ground[j * NX + i] = d > 2.4 ? G.cỏ : d > -7 ? G.đất : q === 'thềm' ? G.vườn : q === 'tây' || q === 'nam' ? G.đất : G.cỏ;
  }
  paint(-3.6, -150, 3.6, -B, G.đất); paint(-3, B, 3, 150, G.đất, (x, z) => Math.abs(x + Math.sin(z * 0.3)) < 2.4); paint(-172, -3.6, -A, 3.6, G.đất); paint(A, -3.6, 172, 3.6, G.đất);
  paint(-4.2, -B - 3, 4.2, B + 3, G.cuộiCũ); paint(-A - 3, -4.2, A + 3, 4.2, G.cuộiCũ); paint(-59, -28.8, 59, -24.4, G.cuộiCũ);
  keep(-4.8, -B - 12, 4.8, B + 12); keep(-A - 12, -4.4, A + 12, 4.4); keep(-59, -29, 59, -24.2);
  paint(-25, -15, 25, 20, G.đáLát); keep(-25, -15, 25, 20.4);
  for (const g of 'NESW') { const [dx, dz] = DIRS[g], x = dx * A, z = dz * B; keep(x - (dx ? 12 : 10), z - (dz ? 11 : 9), x + (dx ? 12 : 10), z + (dz ? 11 : 9)); }

  // ------------------------------------------------------------ rào gỗ, chòi canh, cổng
  const ring = [], at = (a) => [Math.cos(a) * A, Math.sin(a) * B];
  // bốn cung giữa các cổng, chia đều theo độ dài rồi nối bằng các đoạn thẳng
  const cut = { E: Math.asin(GATE.half / B), S: Math.acos(GATE.half / A), W: Math.asin(GATE.half / B), N: Math.acos(GATE.half / A) };
  for (const [a0, a1] of [[cut.E, cut.S], [PI - cut.S, PI - cut.W], [PI + cut.W, PI + cut.N], [2 * PI - cut.N, 2 * PI - cut.E]]) {
    const N = 400, pts = Array.from({ length: N + 1 }, (_, i) => at(a0 + ((a1 - a0) * i) / N)), len = [0];
    for (let i = 1; i <= N; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const n = Math.round(len[N] / SEG), V = Array.from({ length: n + 1 }, (_, k) => pts[Math.max(0, len.findIndex((l) => l >= (len[N] * k) / n - 1e-6))]);
    for (let k = 0; k < n; k++) {
      const [p, q] = [V[k], V[k + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, nx = uz, nz = -ux, ry = Math.atan2(nx, nz);
      P.items.push({ id: `tường rào ${k % 5 === 2 ? 2 : k % 3 === 1 ? 1 : 0}`, x, z, y: 0, ry, sx: l / SEG, wall: 3, block: { wall: 1, wide: 1, stay: Math.abs(nx) > 0.93, hw: (Math.abs(ux) * l) / 2 + Math.abs(nx) * 1.7, hd: (Math.abs(uz) * l) / 2 + Math.abs(nz) * 1.7, low: 0.77 } });
      solid(x - nx * 0.45, z - nz * 0.45, l / 2 + 0.15, 1.2, ry, 5.8);
      ring.push([p[0] - nx * 0.95, p[1] - nz * 0.95]);
      if (k && k % 4 === 0 && k < n - 1) { const X = p[0] * (1 - 1.2 / A), Z = p[1] * (1 - 1.2 / B); P.items.push({ id: 'tháp canh', x: X, z: Z, y: 0, ry: 0, roof: DARK, wall: 3, block: { wall: 1, hw: 2.5, hd: 2.5, low: 0.77 } }); solid(X, Z, 2.15, 2.15, 0, 9); P.lamps.push([X, Z + 2.4, 8, 6]); }
      if (k === n - 1) ring.push([q[0] - nx * 0.95, q[1] - nz * 0.95]);
    }
  }
  P.wallPaths.push({ pts: ring, y: WALK + 0.02 });
  P.gates = [];
  for (const g of 'NESW') {
    const [dx, dz] = DIRS[g], x = dx * A, z = dz * B, m = (GATE.pass + GATE.half) / 2 + 0.1, hw = (GATE.half - GATE.pass) / 2 + 0.05;
    P.items.push({ id: `cổng 3${g}`, x, z, y: 0, ry: Math.atan2(dx, dz), roof: BROWN, wall: 3, block: { wall: 1, hw: dx ? 2.4 : GATE.half, hd: dx ? GATE.half : 2.4, low: 0.77 } });
    P.gates.push({ r: 3, g, x, z, name: GATES[g] + (g === 'S' ? ' (đóng)' : ''), text: GATES[g].replace('Cổng ', 'Cổng|'), nx: dx, nz: dz, shut: g === 'S' });
    for (const e of [-1, 1]) solid(x + (dx ? 0 : e * m), z + (dz ? 0 : e * m), dx ? 2 : hw, dx ? hw : 2, 0, 8);
    if (g === 'S') solid(0, B - 0.6, GATE.pass + 0.2, 1, 0, 4);
    for (const e of [-1, 1]) P.lamps.push([x + dx * 2.4 + (dx ? 0 : e * 2.8), z + dz * 2.4 + (dz ? 0 : e * 2.8), 2.6, 4.4]);
  }

  // ------------------------------------------------------------ công trình, thềm nhà buôn
  for (const [id, x, front, o] of PLACED) {
    const [w, d] = SIZE(id), h = house(id, x, front, { ...o, mark: true, zone: o.manor ? 'thềm' : zone(x, front), tint: o.tint ?? '#cdbd9a' }), f = o.front;
    keep(x - w / 2 - 0.6, front - d - 0.8, x + w / 2 + 0.6, front + f);
    paint(x - w / 2 - 0.6, front - 0.4, x + w / 2 + 0.6, front + f, o.manor ? G.đáLát : zone(x, front) === 'tây' ? G.đất : G.cuộiCũ);
    h.manor = !!o.manor;
    if (o.manor) { P.houses.pop(); P.houses.push(h); h.mark = false; } else P.marks.push(h);
  }
  TERRACES.forEach((t) => { terrace(t); for (const z of [-50.2, -34.2]) paint(t.x0 + 1, z - 1.6, t.x1 - 1, z + 1.6, G.đáLát); paint((t.x0 + t.x1) / 2 - 3, -36, (t.x0 + t.x1) / 2 + 3, -30, G.đáLát); for (const q of t.steps) if (q.dir !== 'S') paint(q.x0, q.z0, q.x1, q.z1, G.đáLát); keep(t.x0, t.z0, t.x1, t.z1); });
  for (const [x, z] of WELLS) keep(x - 3.2, z - 2.6, x + 3.2, z + 4.4);
  keep(-93, 17.5, -53, 30);          // bãi xe của các đoàn buôn, nay vắng

  // ------------------------------------------------------------ các dãy nhà liền vách
  const ok = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].every(([x, z]) => edge(x, z) < -7.6), STREET = { tâm: G.cuộiCũ, bắc: G.cuộiCũ, đông: G.cuộiCũ, tây: G.đất, nam: G.đất };
  const arches = [];
  for (const z of ROWS) {
    const row = [];
    for (const k of Object.keys(STREET)) paint(-A, z + 0.1, A, z + 5, STREET[k], (a, b) => edge(a, b) < -7 && zone(a, z) === k && clean(a, b));
    let x = -A, last = '';
    while (x < A) {
      const k = zone(x + 2.5, z), M = MIX[k];
      if (!M) { x += 0.5; continue; }
      const gone = rnd() < M.gone, l = gone ? M.dead : M.live, s = Math.floor(rnd() * l.length);
      const id = [...l.map((_, i) => l[(s + i) % l.length] + (gone ? ' hoang' : ' cũ')), 'nhà thợ 2 cũ'].find((q) => { const [w, d] = SIZE(q); return q !== last && ok(x, z - d, x + w, z + 1) && none(built, x + 0.3, z - d + 0.2, x + w - 0.3, z + 1.8) && free(x, z - d, x + w, z + 0.5) && !LANES.some((c) => x < c + 1.6 && x + w > c - 1.6); });
      if (!id) { x += 0.25; continue; }
      const [w] = SIZE(id);
      // vài lô đã dỡ nhà lấy gỗ, để lại nền đất cho dân trồng rau
      if (rnd() < 0.055) { x += w; last = id; continue; }
      const h = house(id, x + w / 2, z, { zone: k, tint: pick(WASH), roof: pick(ROOFS) });
      if (h.empty && rnd() < 0.3) put('bán nhà', x + w / 2 + 0.9, z + 0.9, { ry: (rnd() - 0.5) * 0.4 }, 0.2);
      row.push([x, x + w]); last = id; x += w;
    }
    // vỉa hè lát đá: nhiều đoạn gờ đã bong mất
    const runs = [];
    for (const [a, b] of row) { const l = runs[runs.length - 1]; if (l && a - l[1] < 1) l[1] = b; else runs.push([a, b]); }
    for (const [a, b] of runs) if (b - a > 3) {
      const paved = STREET[zone(a, z)] === G.cuộiCũ, n = Math.round((b - a) / 2), l = (b - a) / n;
      paint(a, z - 0.4, b, z + 1.8, paved ? G.cuội : G.cuộiCũ, (p, q) => clean(p, q) && Math.sin(p * 1.7 + z) + Math.sin(p * 0.6) > -1.35);
      for (let i = 0; i < n; i++) { const c = a + (i + 0.5) * l; if (paved && rnd() < 0.72 && clean(c, z + 1.85)) P.items.push({ id: 'gờ hè', x: c, z: z + 1.85, y: height(c, z + 1.85), ry: 0, sx: l / 2 }); }
    }
    // nhà vòm bắc qua hẻm
    for (const c of LANES) { const Lf = runs.find((q) => q[1] < c && q[1] > c - 2.8), R = runs.find((q) => q[0] > c && q[0] < c + 2.8); if (!Lf || !R || rnd() < 0.55 || !free(c - 1.5, z - 4.5, c + 1.5, z + 1)) continue; const w = R[0] - Lf[1], X = (R[0] + Lf[1]) / 2; P.items.push({ id: 'nhà vòm', block: { hw: w / 2, hd: 2, low: -9, wide: 1 }, x: X, z: z - 2.2, y: 0, ry: 0, sx: w / 4, tint: pick(WASH), roof: pick(ROOFS) }); for (const e of [-1, 1]) solid(X + e * (w / 2 - 0.17), z - 2.2, 0.17, 1.7, 0, 5); arches.push([c, z]); }
  }
  for (const c of LANES) paint(c - 1.5, -B, c + 1.5, B, G.cuộiCũ, (a, b) => edge(a, b) < -6 && clean(a, b) && Math.abs(b) > 5);

  // ------------------------------------------------------------ quảng trường Ba Ngả
  const lamp = (x, z, dead = rnd() < 0.5) => { if (!dead) P.lamps.push([x, z, height(x, z) + 3.2, 4.4]); put(dead ? 'đèn tắt' : 'đèn đường', x, z, {}, 0.2); };
  const stone = (x, z, r) => disc(x, z, r, pick([G.cuộiCũ, G.vườn, G.cuộiCũ, G.cuội]));
  for (let i = 0; i < 46; i++) stone((rnd() - 0.5) * 48, -14 + rnd() * 33, 0.5 + rnd() * 1.1);
  disc(0, 3, 7.2, G.đáLát); { const it = { id: 'đài ba tộc', x: 0, z: 3 }; put('đài ba tộc', 0, 3, {}, 4.9); P.marks.push({ ...it, w: 9, d: 10, front: 8, ry: 0, mark: true, it: P.items[P.items.length - 1], ring: 0, zone: 'tâm', prop: 1 }); }
  // sạp chợ: xưa kín quảng trường, nay chỉ dăm sạp còn người đứng bán
  const LIVE = { 1: 'sạp rau', 4: 'sạp bánh', 9: 'sạp vải', 12: 'sạp cá', 14: 'sạp rau', 19: 'lều bói' };
  let n = 0;
  for (const z of [-7.2, 9.8, 16.4]) for (const x of [-21, -16.4, -11.8, 11.8, 16.4, 21]) { const id = LIVE[n] ?? pick(['sạp trống 0', 'sạp trống 1', 'sạp trống 2', 'sạp trống 0', 'sạp sập']); put(id, x, z, { ry: LIVE[n] ? 0 : (rnd() - 0.5) * 0.16 }, [1.5, 0.75]); if (LIVE[n]) { spot('sạp', x, z - 1.2, { dir: 0 }); spot('chợ', x + 0.6, z + 1.5, { dir: 4 }); } n++; }
  for (const [x, z, dead] of [[-7.6, -9, 0], [7.6, -9, 1], [-7.6, 13.6, 1], [7.6, 13.6, 0], [-24, 6, 0], [24, 6, 0], [-24, -11, 1], [24, 18.5, 1]]) lamp(x, z, !!dead);
  put('bảng tin', 6.4, -11, {}, [1, 0.2]); spot('tin', 6.4, -9.8, { dir: 4 }); for (const e of [-1, 1]) put('cột cờ', e * 5.6, -13.4, {}, 0.5);
  for (const [x, z] of [[-7.4, 1], [-7.4, 5.4], [7.4, 1], [7.4, 5.4]]) { put('ghế', x, z, {}, [0.8, 0.3]); spot('ghế', x, z + 0.5, { dir: 0 }); }
  for (const [x, z] of [[-9, -2], [9, 8], [-3, 11], [4, 12], [-14, 3], [14, 2], [0, -8], [-20, 2.6], [19, 3]]) spot('dạo', x, z);

  // đồ quanh quảng trường: vòng đá khảm, cọc xích ôm đài, dây cờ hội chợ cũ, bàn cờ của các ông cụ
  put('vòng khảm', 0, 3, {}, 0); put('cột chỉ đường', -6.4, -11, {}, 0.5);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * PI * 2; put(i === 2 || i === 5 ? 'cọc xích đứt' : 'cọc xích', Math.sin(a) * 8.3, 3 + Math.cos(a) * 8.3, { ry: a }, 0); for (const e of [-1, 1]) solid(Math.sin(a) * 8.3 + Math.cos(a) * 1.1 * e, 3 + Math.cos(a) * 8.3 - Math.sin(a) * 1.1 * e, 0.17, 0.17); }
  for (const [x, z] of [[-16.4, -4.6], [16.4, -4.6], [-16.4, 13], [16.4, 13]]) { put('dây cờ', x, z, {}, 0); for (const e of [-1, 1]) solid(x + e * 4.3, z, 0.18, 0.18); }
  for (const [x, z] of [[-12.6, 4.4], [12.4, -0.6]]) { put('bàn cờ đá', x, z, {}, [0.45, 0.45]); for (const e of [-1, 1]) spot('ghế', x + e * 0.85, z + 0.25, { dir: e > 0 ? 6 : 2 }); }
  for (const [x, z, id] of [[-9.6, -7.4, 0], [9.6, -7.4, 1], [-9.4, 14.8, 1], [9.4, 14.8, 0], [-23.2, 4.3, 1], [23.2, 4.3, 0], [-4, 18.6, 0], [4, 18.6, 1]]) put(`thùng hoa ${id}`, x, z, {}, 0.45);
  for (const [x, z] of [[-19, -4.9], [14, -9.6], [-14.2, 7.6], [19, 7.4], [-18.8, 18.6], [13.6, 18.4]]) put('đồ chợ bỏ', x, z, { ry: (rnd() - 0.5) * 0.8 }, [0.9, 0.4]);
  put('xe đẩy', -18, 1.2, { ry: 0.3 }, [0.9, 0.5]); put('xe đẩy', 20.4, 13.2, { ry: -0.4 }, [0.9, 0.5]); put('giá vải', -9.2, 9.9, { ry: 0.08 }, [1.1, 0.3]); put('giá vải', 9.4, -4, { ry: -0.1 }, [1.1, 0.3]);
  for (let i = 0; i < 34; i++) put(`lá rụng ${i % 2}`, (rnd() - 0.5) * 48, -13 + rnd() * 32, { ry: rnd() * 6, s: 0.7 + rnd() * 0.7 }, 0);
  for (const [x, z] of [[-10.6, 0.4], [10.6, 6], [0.8, 16.6], [-20, -13.4], [20, -13.2]]) put('nắp cống', x, z, {}, 0);

  // ------------------------------------------------------------ khu kho bãi, phố thợ, xóm
  for (const [x, z, id, b] of [[-88, 21, 'xe gãy', [1.8, 1]], [-79, 25, 'xe mui', [1.7, 0.8]], [-70, 21, 'xe gãy', [1.8, 1]], [-61, 26, 'xe ngựa', [2.9, 0.75]], [-83, 28, 'xe bò', [1.6, 0.8]], [-57, 20.5, 'cỏ khô', 0.9], [-74, 28.4, 'chồng hòm', 0.8], [-92, 27, 'gỗ cọc', [1.8, 0.7]], [-66, 28.6, 'máng nước', [1, 0.4]]]) put(id, x, z, {}, b);
  for (const [x, z] of [[-79, 27.4], [-61, 24], [-66, 25], [-73, 23.4]]) spot('bãi', x, z, { dir: 4 });
  for (const [x, z] of [[-55.4, -18.6], [-68.4, -18.4]]) spot('kho', x, z, { dir: 4 }); put('đống hàng', -57.5, -17.4, {}, [1.9, 0.7]); put('chồng thùng', -65.6, -17.6, {}, 0.8);
  for (const [x, z, id] of [[-57.8, -4.9, 'chồng hòm'], [-90, -4.9, 'ván mục'], [57.6, -4.9, 'ván mục']]) put(id, x, z, {}, 0.7);
  for (const [x, z] of WELLS) { put('giếng mái', x, z, {}, 0.9); for (const [dx, dz, dir] of [[1.5, 0.5, 2], [-1.5, 0.5, 6], [0.4, 1.7, 4]]) spot('giếng', x + dx, z + dz, { dir }); spot('dạo', x, z + 3); }
  for (const x of [-94, -80, -66, -52, -40, 40, 52, 66, 80, 94]) for (const e of [-1, 1]) if (e > 0 || Math.abs(x) > 90) lamp(x + (e < 0 ? 5 : 0), e * 4.8);
  for (const z of [-80, -70, -46, -34, 28, 40, 52, 66, 80]) for (const e of [-1, 1]) if (e * z % 4 || e > 0) lamp(e * 5, z);
  for (const c of LANES) for (const z of [-36, -12, 28.6, 51.6]) if (edge(c, z) < -9 && free(c + 0.8, z - 0.6, c + 2, z + 0.6) && none(built, c + 0.8, z - 0.8, c + 2.2, z + 0.8)) lamp(c + 1.4, z);
  for (const [x, z] of P.stairLamps) lamp(x, z);

  // ------------------------------------------------------------ ngoài rào: trạm kiểm soát, xe đổ, rừng thông
  put('thanh chắn', 2.4, -112, {}, 0); solid(4.3, -112, 2.1, 0.3); put('chòi lính', -5.6, -110.6, { roof: DARK }, [0.95, 0.9]); put('chậu lửa', -3.8, -108.6, {}, 0.35); P.lamps.push([-3.8, -108.6, 1.5, 4.5]); spot('chốt', -2, -110.4, { dir: 4 }); spot('chốt', 0.2, -113.4, { dir: 4 }); spot('chốt', -4, -107.4, { dir: 2 });
  P.marks.push({ id: 'chòi lính', x: -5.6, z: -110.6, w: 1.8, d: 1.8, front: -109.7, ry: 0, mark: true, it: P.items.find((q) => q.id === 'chòi lính'), ring: 0, zone: '', prop: 1 });
  put('bảng đón khách', -8, -B - 7.5, { ry: 0.1, roof: BROWN }, [2.4, 0.3]); put('bảng đón khách', A + 9, 7, { ry: -0.25, roof: BROWN }, [2.4, 0.3]);
  put('xe gãy', 7, 104, { ry: 0.7 }, 1.4); put('xe gãy', -128, 6.5, { ry: -0.2 }, [1.8, 1]); put('gỗ cọc', 13, -B - 8, {}, [1.8, 0.7]); put('gỗ cọc', 17.5, -B - 6, {}, [1.8, 0.7]); put('ván mục', 4, 97, {}, 0); for (const [x, z] of [[-2.4, 99], [0, 101], [2, 98.4]]) put('bụi', x, z, {}, 0.4);
  for (let i = 0; i < 3000; i++) { const x = -168 + rnd() * 336, z = -147 + rnd() * 294, d = edge(x, z), south = z > 60; if (d < (south ? 7 : 10) || (Math.abs(x) < 8 && z < 0) || Math.abs(z) < 8 || (Math.abs(x) < 4 && z < 112)) continue; const far = d > 20; put(pick(far || south ? ['cây thông to', 'cây thông', 'cây thông', 'cây sồi', 'cây thông to'] : ['cây sồi', 'bụi', 'khóm cỏ', 'khóm cỏ', 'cây dương']), x, z, { s: 0.8 + rnd() * 0.45 }, d > 10 ? 0.4 : 0); }
  for (let i = 0; i < 700; i++) { const q = rnd() * PI * 2, k = 1.05 + rnd() * 0.32, x = Math.cos(q) * A * k, z = Math.sin(q) * B * k; if (Math.abs(x) < 4.6 || Math.abs(z) < 4.6 || Math.abs(x) > 164 || Math.abs(z) > 140) continue; put(pick(['khóm cỏ', 'khóm cỏ', 'bụi', 'khóm bụi', 'khóm cỏ']), x, z, { s: 0.6 + rnd() * 0.6 }); }
  for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { const x = A + 17 + i * 6.4, z = e * 14; put(i % 2 ? 'ruộng rau' : 'ruộng lúa', x, z); paint(x - 2.6, z - 2.6, x + 2.6, z + 2.6, G.ruộng); spot('ruộng', x, z + 3, { dir: 4 }); }

  dress(P, { rnd, pick, put, paint, disc, arches });
  for (const h of P.marks) if (!h.empty && !h.prop) for (const e of h.w > 12 ? [-1, 1] : [0]) P.lamps.push([h.x + e * h.w * 0.3, h.front + 1.3, 2.7, 5, '#ffae5a', 1]);
  kit.shade();
  return P;
}

/** Lấp mọi khoảng trống: vườn rau trên nền nhà cũ, bồn hoa bỏ hoang, cỏ dại, hàng hỏng, dây leo. */
function dress(P, { rnd: r, pick, put, paint, disc }) {
  const { busy, mark, reserve, load, scatter } = fillKit(P, { WORLD, NX, NZ, rnd: r });
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = WORLD.x0 + (i + 0.5) * CELL, z = WORLD.z0 + (j + 0.5) * CELL, d = edge(x, z); if (d > -2.6 || (d > -5.8 && d < -3.6) || Math.abs(x) < 4.4 || Math.abs(z) < 4.4 || (z > -28.6 && z < -25 && Math.abs(x) < 59) || LANES.some((l) => Math.abs(l - x) < 1.2)) busy[j * NX + i] = 1; }
  for (const q of TERRACES) { mark(q.x0 - 0.8, q.z1 - 0.8, q.x1 + 0.8, q.z1 + 0.8); mark(q.x0 - 0.8, q.z0 - 2.6, q.x1 + 0.8, q.z0 + 0.8); for (const x of [q.x0, q.x1]) mark(x - 0.8, q.z0, x + 0.8, q.z1); for (const z of [-50.2, -34.2]) mark(q.x0, z - 1.3, q.x1, z + 1.3); for (const b of q.steps) mark(b.x0 - (b.dir === 'S' ? 0.6 : 3), b.z0 - (b.dir === 'S' ? 3 : 0.6), b.x1 + (b.dir === 'S' ? 0.6 : 3), b.z1 + (b.dir === 'S' ? 3 : 0.6)); }
  reserve(); mark(-25, -15, 25, 20.4); mark(-93, 18, -53, 29.6);
  for (const h of P.houses) mark(h.x - h.w / 2 - 0.4, h.front, h.x + h.w / 2 + 0.4, h.front + (h.manor ? 2 : h.mark ? 3 : 3.6));
  const zoneAt = (x, z) => { const d = edge(x, z); return d < -2.6 ? zone(x, z) : ''; }, ALL = ['tâm', 'bắc', 'tây', 'đông', 'nam'];
  load(zoneAt, [-111, -89, 111, 89]);
  const lawn = (x, z, w, d, t = G.vườn) => paint(x - w / 2, z - d / 2, x + w / 2, z + d / 2, t, (a, b) => (Math.abs(a - x) / (w / 2)) ** 4 + (Math.abs(b - z) / (d / 2)) ** 4 < 1.05);
  const weeds = (x, z, w, d, n) => { for (let i = 0; i < n; i++) put(pick(['khóm cỏ', 'khóm cỏ', 'bụi', 'khóm cỏ']), x + (r() - 0.5) * w, z + (r() - 0.5) * d, { s: 0.55 + r() * 0.5 }); };

  // ---- vườn dinh thự: bên có người thì xén tỉa, bên bỏ hoang thì um tùm
  scatter(['thềm'], 3, 1.3, (x, z) => { const h = P.houses.filter((q) => q.manor).reduce((m, q) => (Math.hypot(q.x - x, q.front - z) < Math.hypot(m.x - x, m.front - z) ? q : m)); if (h.empty) { put('giậu', x, z, { s: 0.9 }, [1.4, 0.3]); weeds(x, z, 3.6, 1.6, 5); put('khóm bụi', x + 0.8, z + 0.3, { s: 0.9 }); } else put('luống hoa', x, z, {}, [1.55, 0.7]); }, { gap: 0.5, far: 5 });
  scatter(['thềm'], 1.8, 1.4, (x, z) => { put(pick(['anh đào', 'cây dương', 'liễu tím', 'cây cảnh']), x, z, { s: 0.75 + r() * 0.15 }, 0.35); weeds(x, z, 2, 1, 3); }, { gap: 0.5, far: 4.5 });
  // ---- nền nhà cũ thành vườn rau, chuồng gà
  scatter(['nam', 'đông', 'tây', 'bắc', 'tâm'], 5.6, 4, (x, z) => { lawn(x, z, 6.4, 4.8); put('vườn nhà', x, z, {}, [2.75, 1.85]); if (r() < 0.6) put('bù nhìn', x + 0.9, z + 0.4, { s: 0.8 }); }, { gap: 0.3, far: 11 });
  scatter(['tây', 'nam', 'bắc'], 4, 2.2, (x, z) => { lawn(x, z, 5, 3.4, G.đất); put('xe gãy', x, z, { ry: (r() - 0.5) * 0.3 }, [1.8, 0.95]); weeds(x, z, 3.6, 2.2, 3); }, { gap: 0.4, far: 26 });
  scatter(['tây', 'đông'], 3.8, 1.6, (x, z) => { put(pick(['gỗ cọc', 'đống hàng', 'gỗ cọc']), x, z, {}, [1.8, 0.7]); }, { gap: 0.4, far: 14 });
  scatter(ALL, 6.4, 4.4, (x, z) => { lawn(x, z, 7.2, 5.2); for (const [a, b] of [[-1.9, -1.2], [1.8, -1.4], [0, 0.5], [2, 1.5]]) put(pick(['cây quả', 'cây dương', 'cây sồi']), x + a, z + b, { s: 0.7 + r() * 0.2 }, 0.3); weeds(x, z, 6, 4, 6); }, { gap: 0.2, far: 12 });
  scatter(ALL, 3.8, 1.2, (x, z) => { put('dây phơi', x, z, {}, 0); }, { gap: 0.4, far: 15, most: 12 });
  // ---- cây, bồn hoa đá để cỏ mọc, đồ bỏ đi
  scatter(['tâm', 'bắc'], 1.8, 1.8, (x, z) => { put(pick(['bồn cây dương', 'bồn cây sồi', 'bồn cây quả']), x, z, { s: 0.92 }, 0.8); weeds(x, z + 0.8, 1.8, 0.3, 2); }, { gap: 0.4, far: 9 });
  scatter(ALL, 2.2, 1.8, (x, z) => { lawn(x, z, 3.2, 2.8); put(pick(['cây sồi', 'cây quả', 'cây dương', 'cây dương']), x, z, { s: 0.72 + r() * 0.25 }, 0.35); weeds(x, z + 0.4, 2.2, 1, 2); }, { gap: 0.3, far: 5 });
  scatter(ALL, 2.2, 1.2, (x, z) => { put(pick(['đống củi', 'chồng thùng', 'chồng hòm', 'ván mục', 'máng nước', 'rác', 'xe bò', 'chuồng gà', 'cỏ khô']), x, z, { ry: (r() - 0.5) * 0.3 }, [1, 0.5]); }, { gap: 0.4, far: 6 });
  scatter(ALL, 1.6, 0.9, (x, z) => { put('khóm bụi', x, z, { s: 0.8 }); disc(x, z, 1, G.vườn); }, { gap: 0.1, far: 3.4 });
  scatter(['tâm', 'bắc', 'thềm', ...ALL], 0.9, 0.7, (x, z) => { put(r() < 0.85 ? 'khóm cỏ' : 'rác', x, z, { s: 0.5 + r() * 0.5 }); }, { gap: 0, far: 2.4 });
  // cỏ chui qua kẽ đá quảng trường
  for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 48, z = -14 + r() * 33; if (!P.solids.some((o) => Math.abs(o.x - x) < (o.r ?? o.hw) + 0.3 && Math.abs(o.z - z) < (o.r ?? o.hd) + 0.3)) put('khóm cỏ', x, z, { s: 0.35 + r() * 0.35 }); }
  // ---- lòng đường: lá khô dồn thành đám, nắp cống, xe đẩy và thùng hoa sát mép
  for (const z of ROWS) for (let x = -A + 6; x < A - 6; x += 5 + r() * 5) { const q = z + 2.3 + r() * 1.6; if (edge(x, q) > -6 || P.solids.some((o) => Math.abs(o.x - x) < (o.r ?? o.hw) + 0.8 && Math.abs(o.z - q) < (o.r ?? o.hd) + 0.8)) continue; const n = r(); put(n < 0.75 ? `lá rụng ${n < 0.4 ? 0 : 1}` : 'nắp cống', x, q, { ry: n < 0.75 ? r() * 6 : 0, s: 0.75 + r() * 0.5 }, 0); }
  for (const e of [-1, 1]) for (let z = -76; z < 80; z += 6 + r() * 5) if (Math.abs(z) > 22) put(`lá rụng ${r() < 0.5 ? 0 : 1}`, e * (2.6 + r() * 1.2), z, { ry: r() * 6 }, 0);
  // ---- mặt nhà
  for (const h of P.houses) {
    const first = P.items.length, big = h.mark || h.manor;
    if (!h.empty) { if (r() < 0.3) put(`leo tường ${r() < 0.5 ? 0 : 1}`, h.x + (r() < 0.5 ? -1 : 1) * (h.w / 2 - 0.55), h.front - (big ? -0.05 : 0.02)); for (const e of [-1, 1]) if (r() < 0.34) put(`chậu cây ${Math.floor(r() * 3)}`, h.x + e * (h.w / 2 - 0.7), h.front + 0.35); if (!big && r() < 0.3) put(pick(['thùng góc 0', 'thùng góc 1']), h.x + (r() < 0.5 ? -1 : 1) * (h.w / 2 - 0.4), h.front + 0.4); if (!big && r() < 0.2) put('đồ dựa tường', h.x + (r() < 0.5 ? -1 : 1) * (h.w / 2 - 0.6), h.front + 0.02); } else for (let i = 0; i < (big ? 9 : 4); i++) put(pick(['khóm cỏ', 'khóm cỏ', 'bụi']), h.x + (r() - 0.5) * h.w, h.front + 0.2 + r() * 0.3, { s: 0.4 + r() * 0.4 });
    for (const it of P.items.slice(first)) if (/^(leo tường|đồ dựa)/.test(it.id)) it.on = h.it;
  }
  for (const q of TERRACES) for (let x = q.x0 + 1.5; x < q.x1 - 1; x += 1.4 + r() * 2) if (!q.steps.some((b) => b.dir === 'S' && x > b.x0 - 1.4 && x < b.x1 + 1.4)) put(pick(['khóm bụi', 'khóm cỏ', 'bụi']), x, q.z1 + 0.55, { s: 0.6 + r() * 0.35 });
  // ---- hai bên chân rào gỗ
  for (let i = 0; i < 420; i++) { const a = r() * PI * 2, out = r() < 0.5, k = out ? 1 + (1.6 + r() * 2.4) / 100 : 1 - (2.6 + r() * 1) / 100, x = Math.cos(a) * A * k, z = Math.sin(a) * B * k; if (Math.abs(x) < 8 || Math.abs(z) < 8 || P.solids.some((o) => o.hw === 2.15 && Math.abs(o.x - x) < 2.6 && Math.abs(o.z - z) < 2.6)) continue; put(pick(['khóm cỏ', 'bụi', 'khóm cỏ', 'khóm bụi']), x, z, { s: 0.6 + r() * 0.5 }); }
}
