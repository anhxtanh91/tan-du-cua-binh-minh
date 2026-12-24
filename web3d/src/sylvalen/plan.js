// Mặt bằng Sylvalen: vòng tường cây hình bầu dục dài theo bắc nam, giữa là Đại Thụ Mẹ, bốn đại lộ thẳng toả ra bốn cổng.
// Bắc có Thềm Cung Bạc và Thềm Trăng, tây là khu nghệ nhân, đông là Đội Tuần Rừng, nam là Làng Rễ. x sang đông, z xuống nam, mét.
import { CELL, G, fillKit, planKit } from '../city/kit.js';
import { SIZE } from './great.js';
import { GATE, LOOKOUT, SEG } from './hedge.js';

const PI = Math.PI, HALF = PI / 2;
export const WORLD = { x0: -164, x1: 164, z0: -190, z1: 190 };
const NX = (WORLD.x1 - WORLD.x0) / CELL, NZ = (WORLD.z1 - WORLD.z0) / CELL;
/** Vòng tường cây: nửa rộng A, nửa sâu B; diện tích 43.000 m2, hơn năm lần làng Peacehaven. */
export const A = 104, B = 132;
export const edge = (x, z) => { const f = Math.hypot(x / A, z / B); return f < 1e-6 ? -A : (f * (f - 1)) / Math.hypot(x / A / A, z / B / B); };
export const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
export const GATES = { N: 'Cổng Dawnlight', E: 'Cổng Aurelia', S: 'Cổng Rừng Thiêng', W: 'Cổng Blackmist' };
const LANES = [-90, -67, -44, -21, 21, 44, 67, 90], RING = 25;

const H = 1.4, L = H * 2;
export const TERRACES = [-1, 1].map((e) => {
  const [x0, x1] = e < 0 ? [-60, -9] : [9, 60], t = { x0, x1, z0: -94, z1: -62, h: H, side: 'giữa', south: 1 }, m = (x0 + x1) / 2;
  t.steps = [{ x0: m - 3.6, x1: m + 3.6, z0: t.z1 - L, z1: t.z1, w: 3.6, L, dir: 'S' }];
  for (const s of [-1, 1]) t.steps.push({ x0: s < 0 ? x0 : x1 - L, x1: s < 0 ? x0 + L : x1, z0: -71.7, z1: -68.3, w: 1.7, L, dir: s < 0 ? 'W' : 'E' });
  return t;
});
const inside = (q, x, z) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1;
export const height = (x, z) => { for (const t of TERRACES) if (inside(t, x, z)) { const q = t.steps.find((s) => inside(s, x, z)); return q ? t.h * Math.min(1, (q.dir === 'S' ? q.z1 - z : q.dir === 'E' ? q.x1 - x : x - q.x0) / q.L) : t.h; } return 0; };
/** Bệ đá bước lên được: [x, z, bán kính bậc dưới cùng, số bậc]; mỗi bậc cao 0.16, lùi vào 0.4. */
const DAIS = [[24, -80, 5.3, 3], [-36, 22.5, 5, 1]];
/** Độ cao chỗ đặt chân: mặt đất cộng bệ đá. */
export const floor = (x, z) => { let y = height(x, z); for (const [a, b, r, n] of DAIS) { const d = r - Math.hypot(x - a, z - b); if (d > 0) y += 0.16 * Math.min(n, 1 + Math.floor(d / 0.4)); } return y; };
const zone = (x, z) => (z < -58 ? (z > -96 && Math.abs(x) < 61 ? 'thềm' : 'bắc') : Math.abs(x) < 33 && z < 38 && z > -46 ? 'tâm' : z > 38 ? 'nam' : z < -46 && Math.abs(x) < 50 ? 'bắc' : x < 0 ? 'tây' : 'đông');
export function district(x, z) {
  if (edge(x, z) > 0) return 'Rừng Blackmist';
  if (Math.hypot(x, z) < RING + 1) return 'Quảng Trường Đại Thụ';
  return { thềm: x < 0 ? 'Thềm Cung Bạc' : 'Thềm Trăng', bắc: 'Khu Cây Bạc', tây: 'Khu Nguyệt Quế', đông: 'Khu Tuần Rừng', nam: 'Làng Rễ', tâm: 'Phố Chợ Lá' }[zone(x, z)];
}

const BLUE = '#7fe8d4', WARM = '#ffc27a';
/** Màu lá và các kiểu nhà của từng khu. */
const MIX = {
  tâm: { leaf: ['#a9c86a', '#86b85c', '#c4bf62', '#74ab66'], ids: ['tiệm lụa', 'thân cây 1', 'quán trà', 'nhà hiên 1', 'tiệm thảo dược', 'song thụ 2', 'tiệm ngọc', 'nhà treo 1', 'tiệm thư quyển', 'thân cây 2', 'tiệm cung', 'nhà hiên 3'] },
  bắc: { leaf: ['#b4ccd0', '#c6c0e2', '#d4dac2', '#a8c4bc'], ids: ['tháp bạc 1', 'thân bạc 1', 'treo bạc 2', 'tháp bạc 2', 'thân bạc 2', 'treo bạc 1'] },
  tây: { leaf: ['#84b098', '#98a6cc', '#7aa880', '#a8b8a0'], ids: ['nhà hiên 1', 'thân cây 3', 'tiệm lụa', 'song thụ 1', 'nhà treo 2', 'tiệm ngọc', 'nhà hiên 2', 'nhà rễ 1', 'tiệm thư quyển', 'nhà treo 3', 'thân cây 1', 'song thụ 3'] },
  đông: { leaf: ['#5f9250', '#4f8248', '#739c4c', '#6a8a58'], ids: ['nhà treo 1', 'thân cây 2', 'song thụ 3', 'tiệm cung', 'nhà rễ 2', 'nhà treo 3', 'nhà hiên 3', 'thân cây 3', 'song thụ 2', 'tiệm thảo dược'] },
  nam: { leaf: ['#86b458', '#a6ba50', '#6ca458', '#ccb04c', '#cc8f48', '#7cae60'], ids: ['nhà rễ 1', 'thân cây 2', 'nhà treo 2', 'nhà hiên 2', 'nhà rễ 3', 'song thụ 1', 'thân cây 3', 'nhà rễ 2', 'nhà treo 1', 'thân cây 1', 'nhà hiên 3'] },
};
/** Công trình đặt tay: [mẫu, x, z mặt trước, {roof, front: sân trước}]. */
const PLACED = [
  ['đại thụ', 0, 6.2, { roof: '#8fbf62', front: 6 }], ['cung vua', -34.5, -76, { roof: '#b8d0d4', front: 6 }], ['thư viện', 45.5, -77, { roof: '#9cbc78', front: 5 }],
  ['doanh trại', 56, -7.6, { roof: '#5f9250', front: 3 }], ['lò ngọc', -56, 15.4, { roof: '#8cb0a0', front: 5 }],
  ['tháp bạc 1', -14.4, -78, { roof: '#c6c0e2', front: 4 }], ['tháp bạc 2', -54.6, -79, { roof: '#b4ccd0', front: 4 }],
];
/** Công trình ngoài trời: [mẫu, x, z tâm, bán kính chắn]. */
const OPEN = [['đền trăng', 24, -80, 0, '#c6c0e2'], ['đài aelion', 0, 17.5, 3.05, '#b8d0c0'], ['hội đồng', -36, 22.5, 0, '#c4d2b4'], ['sân nhạc', 36.5, 21.5, 4.05, '#cdbfe0']];
const ROWS = [-117, -105, -93, -81, -69, -55, -43, -31, -19, -7, 13, 25, 37, 49, 61, 73, 85, 97, 109, 120];
const SPRINGS = [[-56, 43], [56, 43], [-78, -30], [78, -30], [0, 81], [30, -52]];

export function makePlan(seed = 41) {
  const kit = planKit({ WORLD, NX, NZ, height, seed, sizeOf: SIZE, ringOf: () => 0 }), { P, rnd, pick, spot, keep, none, built, free, solid, round, put, paint, disc, terrace, house } = kit;
  const clean = (x, z) => free(x - 0.1, z - 0.1, x + 0.1, z + 0.1), leafy = (x, z) => pick(MIX[zone(x, z) === 'thềm' ? 'bắc' : zone(x, z)].leaf);

  // ------------------------------------------------------------ mặt đất, đại lộ
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = WORLD.x0 + (i + 0.5) * CELL, z = WORLD.z0 + (j + 0.5) * CELL, d = edge(x, z); P.ground[j * NX + i] = d > 1.6 ? G.rừng : zone(x, z) === 'bắc' || zone(x, z) === 'thềm' ? G.vườn : G.rừng; }
  paint(-3, WORLD.z0, 3, -B, G.đất); paint(-2.4, B, 2.4, WORLD.z1, G.đất, (x, z) => Math.abs(x + Math.sin(z * 0.2) * 0.8) < 1.8); paint(WORLD.x0, -3, -A, 3, G.đất); paint(A, -2.4, WORLD.x1, 2.4, G.đất, (x, z) => Math.abs(z + Math.sin(x * 0.2) * 0.8) < 1.7);
  paint(-3.8, -B - 3, 3.8, B + 3, G.đáRêu); paint(-A - 3, -3.8, A + 3, 3.8, G.đáRêu); paint(-61, -60.8, 61, -57, G.đáRêu);
  keep(-4.6, -B - 12, 4.6, B + 12); keep(-A - 12, -4.4, A + 12, 4.4); keep(-61, -61, 61, -56.8);
  disc(0, 0, RING, G.đáRêu); for (let r = -RING; r < RING; r++) { const w = Math.sqrt(RING * RING - r * r); keep(-w, r, w, r + 1); }
  for (const g of 'NESW') { const [dx, dz] = DIRS[g], x = dx * A, z = dz * B; keep(x - (dx ? 13 : 11), z - (dz ? 13 : 9), x + (dx ? 13 : 11), z + (dz ? 13 : 9)); }

  // ------------------------------------------------------------ tường cây, cây canh, cổng
  const at = (a) => [Math.cos(a) * A, Math.sin(a) * B], cut = { E: Math.asin(GATE.half / B), S: Math.acos(GATE.half / A), W: Math.asin(GATE.half / B), N: Math.acos(GATE.half / A) };
  for (const [a0, a1] of [[cut.E, cut.S], [PI - cut.S, PI - cut.W], [PI + cut.W, PI + cut.N], [2 * PI - cut.N, 2 * PI - cut.E]]) {
    const N = 400, pts = Array.from({ length: N + 1 }, (_, i) => at(a0 + ((a1 - a0) * i) / N)), len = [0];
    for (let i = 1; i <= N; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const n = Math.round(len[N] / SEG), V = Array.from({ length: n + 1 }, (_, k) => pts[Math.max(0, len.findIndex((l) => l >= (len[N] * k) / n - 1e-6))]);
    for (let k = 0; k < n; k++) {
      const [p, q] = [V[k], V[k + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, nx = uz, nz = -ux, ry = Math.atan2(nx, nz);
      P.items.push({ id: `tường cây ${(k * 2 + Math.floor(rnd() * 2)) % 3}`, x, z, y: 0, ry, sx: l / SEG, roof: pick(['#5c8a4c', '#6b9650', '#52804a', '#7a9c54']), wall: 4, block: { wall: 1, wide: 1, stay: Math.abs(nx) > 0.93, hw: (Math.abs(ux) * l) / 2 + Math.abs(nx) * 1.6, hd: (Math.abs(uz) * l) / 2 + Math.abs(nz) * 1.6, low: 0.75 } });
      solid(x, z, l / 2 + 0.15, 1.45, ry, 5.8);
      if (k && k % 4 === 0 && k < n - 1) { const X = p[0] * (1 - 2.6 / A), Z = p[1] * (1 - 2.6 / B); P.items.push({ id: 'cây canh', x: X, z: Z, y: 0, ry: 0, roof: '#7ba258', wall: 4, block: { wall: 1, hw: 3, hd: 3, low: 0.75 } }); solid(X, Z, 1.75, 1.75, 0, 9); P.wallPaths.push({ pts: Array.from({ length: 10 }, (_, i) => [X + Math.sin(i * 0.628) * 2.15, Z + Math.cos(i * 0.628) * 2.15]), y: LOOKOUT + 0.02 }); P.lamps.push([X, Z + 2.8, LOOKOUT - 0.5, 6, BLUE]); }
    }
  }
  P.gates = [];
  for (const g of 'NESW') {
    const [dx, dz] = DIRS[g], x = dx * A, z = dz * B, m = (GATE.pass + GATE.half) / 2 + 0.1, hw = (GATE.half - GATE.pass) / 2 + 0.05, shut = g === 'E';
    P.items.push({ id: `cổng 4${g}`, x, z, y: 0, ry: Math.atan2(dx, dz), roof: '#7fae58', wall: 4, block: { wall: 1, hw: dx ? 2.2 : GATE.half, hd: dx ? GATE.half : 2.2, low: 0.75 } });
    P.gates.push({ r: 4, g, x, z, name: GATES[g] + (shut ? ' (rễ khép kín)' : ''), text: GATES[g].replace('Cổng ', 'Cổng|'), nx: dx, nz: dz, shut });
    for (const e of [-1, 1]) solid(x + (dx ? 0 : e * m), z + (dz ? 0 : e * m), dx ? 2 : hw, dx ? hw : 2, 0, 8);
    if (shut) solid(x, z, dx ? 0.8 : GATE.pass + 0.2, dx ? GATE.pass + 0.2 : 0.8, 0, 4);
    for (const e of [-1, 1]) P.lamps.push([x + dx * 2 + (dx ? 0 : e * 3), z + dz * 2 + (dz ? 0 : e * 3), 2.6, 5.5, BLUE]);
  }

  // ------------------------------------------------------------ công trình lớn, thềm
  for (const [id, x, front, o] of PLACED) {
    const [w, d] = SIZE(id), h = house(id, x, front, { ...o, mark: true, zone: zone(x, front) }), f = o.front;
    keep(x - w / 2 - 0.8, front - d - 1, x + w / 2 + 0.8, front + f);
    if (id !== 'đại thụ') paint(x - w / 2 + 1, front - 0.5, x + w / 2 - 1, front + f, zone(x, front) === 'thềm' ? G.đáTrắng : G.đáRêu);
    if (id.startsWith('tháp bạc')) h.mark = false; else P.marks.push(h);
  }
  for (const [id, x, z, r, roof] of OPEN) {
    const [w, d] = SIZE(id), it = put(id, x, z, { roof, s: 1 }, r || null); keep(x - w / 2 - 1.4, z - d / 2 - 1.4, x + w / 2 + 1.4, z + d / 2 + 2.4); disc(x, z, w / 2 + 1.6, id === 'đền trăng' ? G.đáTrắng : G.đáRêu);
    P.marks.push({ id, it, x, z, w, d, front: z + d / 2, zone: zone(x, z), ring: 0, mark: true, ry: 0, prop: 1, n: 0 });
  }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + PI / 10; solid(24 + Math.sin(a) * 4.3, -80 + Math.cos(a) * 4.3, 0.2, 0.2); } round(24, -80, 1.5);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 8; round(-36 + Math.sin(a) * 4.7, 22.5 + Math.cos(a) * 4.7, 0.45); } for (let i = 0; i < 7; i++) { const a = PI + (i - 3) * 0.5; round(-36 + Math.sin(a) * 3.3, 22.5 + Math.cos(a) * 3.3, 0.5); }
  // rễ nổi của Đại Thụ, khớp với các rễ trong mẫu
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2 + 0.26; if (Math.abs(Math.sin(a)) > 0.93) continue; for (const [q, r] of [[6.6, 1], [7.5, 0.7]]) round(Math.cos(a + 0.08) * q, Math.sin(a + 0.08) * q, r); }
  put('khảm lá', 0, 0, {}, 0);
  TERRACES.forEach((t) => { terrace(t); const m = (t.x0 + t.x1) / 2; paint(t.x0 + 1, -71.6, t.x1 - 1, -68.4, G.đáTrắng); paint(m - 3.6, -76, m + 3.6, -62, G.đáTrắng); for (const q of t.steps) paint(q.x0, q.z0, q.x1, q.z1, G.đáTrắng); keep(t.x0, t.z0, t.x1, t.z1); });
  for (const [x, z] of SPRINGS) keep(x - 3.2, z - 2.8, x + 3.2, z + 4.4);
  keep(-66, 52, -46, 71); keep(69, 14.5, 89, 38.6);          // vườn ươm, bãi tập bắn

  // ------------------------------------------------------------ các dãy nhà cây
  const ok = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].every(([x, z]) => edge(x, z) < -6.6), arches = [];
  for (const z of ROWS) {
    paint(-A, z + 0.3, A, z + 4.4, G.đáRêu, (a, b) => edge(a, b) < -6 && zone(a, z) !== 'thềm' && clean(a, b) && Math.sin(a * 0.9 + z) * 0.5 + b - z < 4);
    let x = -A, last = '';
    while (x < A) {
      const k = zone(x + 3, z), M = MIX[k];
      if (!M) { x += 0.5; continue; }
      const s = Math.floor(rnd() * M.ids.length);
      const id = M.ids.map((_, i) => M.ids[(s + i) % M.ids.length]).find((q) => { const [w, d] = SIZE(q); return q !== last && ok(x, z - d, x + w, z + 1) && none(built, x + 0.2, z - d + 0.2, x + w - 0.2, z + 1.8) && free(x, z - d, x + w, z + 0.5) && !LANES.some((c) => x < c + 1.7 && x + w > c - 1.7); });
      if (!id) { x += 0.25; continue; }
      const [w] = SIZE(id);
      house(id, x + w / 2, z - rnd() * 0.7, { zone: k, roof: pick(M.leaf) }); last = id; x += w - 0.15 + (rnd() < 0.2 ? 1.2 : 0);
    }
  }
  for (const c of LANES) { paint(c - 1.5, -B, c + 1.5, B, G.đáRêu, (a, b) => edge(a, b) < -6 && clean(a, b) && Math.abs(b) > 4); for (const z of ROWS) if (edge(c, z) < -9 && free(c - 2, z - 3.5, c + 2, z + 0.5) && rnd() < 0.42 && edge(c, z - 1.5) < -10.5) { put('vòm lá 4', c, z - 1.5, { roof: leafy(c, z), block: { hw: 2.6, hd: 0.5, low: 0.3 } }); for (const e of [-1, 1]) solid(c + e * 2.25, z - 1.5, 0.28, 0.28); arches.push([c, z]); P.lamps.push([c, z - 1.4, 3.6, 3.6, BLUE]); } }

  // ------------------------------------------------------------ cầu treo và vòm lá trên đại lộ
  const span = (x, z, ry) => { P.items.push({ id: 'cầu treo 9', x, z, y: height(x, z), ry, block: { hw: ry ? 0.8 : 4.5, hd: ry ? 4.5 : 0.8, low: -9 } }); for (const e of [-1, 1]) { const X = x + (ry ? 0 : e * 5.6), Z = z + (ry ? e * 5.6 : 0); P.items.push({ id: 'cây trụ', x: X, z: Z, y: 0, ry: 0, roof: leafy(X, Z), block: { hw: 2.3, hd: 1, low: 0.3 } }); round(X, Z, 0.8); } };
  for (const z of [44, 68, 91, -45]) span(0, z, 0); for (const x of [-79, -39, 39, 79]) span(x, 0, HALF);
  for (const [x, z, ry] of [[0, 34, 0], [0, -28, 0], [28, 0, HALF], [-28, 0, HALF], [0, 56, 0], [0, 104, 0], [0, -112, 0], [-60, 0, HALF], [90, 0, HALF], [-92, 0, HALF]]) { put('vòm lá 8', x, z, { ry, roof: leafy(x, z), block: { hw: ry ? 0.6 : 5, hd: ry ? 5 : 0.6, low: 0.3 } }); for (const e of [-1, 1]) round(x + (ry ? 0 : e * 4.3), z + (ry ? e * 4.3 : 0), 0.42); P.lamps.push([x, z, 4.2, 5.5, WARM]); }

  // ------------------------------------------------------------ quảng trường Đại Thụ
  const lamp = (x, z, w = rnd() < 0.35) => { put(w ? 'đèn hoa vàng' : 'đèn hoa', x, z, {}, 0.2); P.lamps.push([x + 0.4, z + 0.1, height(x, z) + 2.9, 4.6, w ? WARM : BLUE]); };
  const GOODS = ['sạp hoa', 'sạp lụa', 'sạp quả', 'sạp thuốc'];
  let n = 0; for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2 + PI / 24, x = Math.sin(a) * 19.5, z = Math.cos(a) * 19.5; if (Math.abs(x) < 6.2 || Math.abs(z) < 6.2) continue; put(GOODS[n % 4], x, z, { roof: pick(MIX.tâm.leaf) }, [1.5, 0.75]); spot('sạp', x, z - 0.35, { dir: 0 }); spot('chợ', x + 0.5, z + 1.6, { dir: 4 }); n++; }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2 + PI / 12; lamp(Math.sin(a) * 14, Math.cos(a) * 14, i % 3 === 0); } for (const e of [-1, 1]) for (const s of [-1, 1]) { put('cờ rừng', e * 6.2, s * 23.2, {}, 0.2); put('cờ rừng', e * 23.2, s * 6.2, {}, 0.2); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 8 + 0.12, x = Math.sin(a) * 11.6, z = Math.cos(a) * 11.6; put('ghế rễ', x, z, {}, [1, 0.3]); spot('ghế', x, z + 0.5, { dir: 0 }); put('hoa chuông', x + 1.6, z, {}, 0); }
  for (const [x, z] of [[-9, 12], [9, 12], [-13, 3], [13, 3], [-12, -9], [12, -9], [4, 23], [-4, -14], [16, 13], [-16, 13], [-4, 12.4], [5, 13]]) spot('dạo', x, z);
  for (const [x, z] of [[-5.4, 21.4], [5.4, 21.4]]) { put('bia cổ', x, z, {}, [0.6, 0.35]); spot('đọc', x, z + 1.1, { dir: 4 }); }
  for (const [x, z] of [[-17, 9], [17, -8.6], [-9.5, 21], [10, 20.6]]) { put('bàn trà', x, z, {}, 0.65); for (const e of [-1, 1]) spot('ghế', x + e * 1.05, z + 0.25, { dir: e > 0 ? 2 : 6 }); }
  for (let i = 0; i < 46; i++) { const a = rnd() * PI * 2, r = 9 + rnd() * 15, x = Math.sin(a) * r, z = Math.cos(a) * r; put(`lá rụng ${i % 2}`, x, z, { ry: rnd() * 6, s: 0.7 + rnd() * 0.6 }, 0); }

  // ------------------------------------------------------------ thềm bắc, vườn ươm, bãi tập, suối
  for (const e of [-1, 1]) { put('cờ rừng', -34.5 + e * 5, -64.6, {}, 0.2); put('cờ rừng', 34.5 + e * 5, -64.6, {}, 0.2); for (const z of [-66, -73.4]) lamp(-34.5 + e * 5.2, z, 0); lamp(34.5 + e * 5.2, -66, 0); }
  for (const x of [-52, -46, -23, -17, 15, 28, 52, 41]) lamp(x, -67.6, 0); for (const [x, z] of [[-30, -70], [-40, -69], [30, -70], [24, -73.6], [20, -75], [46, -73]]) spot('thềm', x, z);
  spot('vua', -34.5, -71.4, { dir: 0 }); spot('trăng', 24, -77.6, { dir: 4 }); spot('trăng', 21.8, -78.6, { dir: 5 }); spot('trăng', 26.2, -78.6, { dir: 3 });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = -63 + i * 4.8, z = 54.4 + j * 4.4; put('vườn ươm', x, z, {}, [2.05, 1]); spot('vườn', x + 0.6, z + 1.6, { dir: 4 }); }
  for (let i = 0; i < 4; i++) { const x = 72 + i * 4.6; put('bia bắn', x, 17, {}, [1.7, 0.3]); spot('bắn', x - 1.2, 28 + (i % 2), { dir: 4 }); spot('bắn', x + 1.2, 28.6, { dir: 4 }); } for (const [x, z] of [[70.4, 29.6], [79, 31], [88, 29.4]]) put('ống tên', x, z, {}, 0.35); paint(69, 14.5, 89, 35, G.đất); lamp(70, 33.6); lamp(88.4, 33.4);
  for (const [x, z] of SPRINGS) { put('suối nhỏ', x, z, { roof: leafy(x, z) }, 1.3); disc(x, z + 0.6, 3.1, G.đáRêu); for (const [dx, dz, dir] of [[1.7, 0.6, 2], [-1.7, 0.6, 6], [0.3, 1.9, 4]]) spot('suối', x + dx, z + dz, { dir }); P.lamps.push([x, z, 0.8, 4, BLUE]); }
  for (const x of [-94.6, -86, -72, -53, -46, 46, 53, 72, 86]) for (const e of [-1, 1]) lamp(x, e * 4.9); for (const z of [-122, -104, -88, -76, -66, -36, 34, 50, 62, 75, 86, 98, 112, 122]) for (const e of [-1, 1]) lamp(e * 5, z);
  for (const c of LANES) for (const z of [-98, -50, -26, 30, 54, 78, 102]) if (edge(c, z) < -9 && free(c + 0.8, z - 0.6, c + 2, z + 0.6) && none(built, c + 0.8, z - 0.8, c + 2.2, z + 0.8)) lamp(c + 1.5, z);

  // ------------------------------------------------------------ rừng Blackmist ngoài tường
  const WILD = ['#4a7444', '#3f683f', '#5c8248', '#54704a', '#466a4c'];
  for (let i = 0; i < 7600; i++) { const x = WORLD.x0 + 3 + rnd() * 322, z = WORLD.z0 + 3 + rnd() * 374, d = edge(x, z); if (d < 5 || Math.abs(x) < 5.4 || Math.abs(z) < 5.4) continue; if (i % 2) put(pick(['dương xỉ', 'khóm cỏ', 'hoa rừng', 'bụi lá', 'nấm đỏ', 'nấm sáng', 'dương xỉ', 'hoa chuông']), x, z, { s: 0.7 + rnd() * 0.6, roof: pick(WILD) }); else put(pick(['cây rừng 0', 'cây rừng 1', 'cây rừng 2', 'cây thông to', 'cây rừng 0']), x, z, { s: 0.8 + rnd() * 0.4, roof: pick(WILD) }, 0.55); }
  for (let i = 0; i < 1500; i++) { const x = WORLD.x0 - 40 + rnd() * 408, z = WORLD.z0 - 62 + rnd() * 450, out = x < WORLD.x0 + 3 || x > WORLD.x1 - 3 || z < WORLD.z0 + 3 || z > WORLD.z1 - 3; if (out && Math.abs(x) > 5.4 && Math.abs(z) > 5.4) put(pick(['cây rừng 0', 'cây rừng 1', 'cây rừng 2', 'cây thông to']), x, z, { s: 0.85 + rnd() * 0.4, roof: pick(WILD) }); }
  for (const [x, z] of [[-9, -B - 9], [9, -B - 10], [-A - 10, 8], [8, B + 9]]) put('bia cổ', x, z, {}, [0.6, 0.35]); for (const [x, z, r] of [[-11, -B - 14, 0.2], [A + 11, 7, 1], [-A - 14, -8, 0.4], [-9, B + 13, 0]]) put('khúc gỗ', x, z, { ry: r }, [1.6, 0.4]);
  for (const g of P.gates) for (const e of [-1, 1]) { const x = g.x + g.nx * 9 + (g.nx ? 0 : e * 5), z = g.z + g.nz * 9 + (g.nz ? 0 : e * 5); put('đèn hoa', x, z, {}, 0.2); P.lamps.push([x + 0.4, z, 2.9, 4.6, BLUE]); }

  dress(P, { rnd, pick, put, disc, leafy, round });
  for (const h of P.houses) if (!h.prop && h.w > 5) { const big = h.w > 9; for (const e of big ? [-1, 1] : [0]) if (big || rnd() < 0.8) P.lamps.push([h.x + e * h.w * 0.25, h.front + 0.9, height(h.x, h.front) + 2, big ? 6 : 3.6, zone(h.x, h.front) === 'bắc' ? BLUE : WARM, 1]); }
  kit.shade();
  return P;
}

/** Cây cỏ lấp mọi khoảng trống giữa các ngôi nhà. */
function dress(P, { rnd: r, pick, put, disc, leafy }) {
  const { busy, mark, reserve, load, scatter } = fillKit(P, { WORLD, NX, NZ, rnd: r });
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = WORLD.x0 + (i + 0.5) * CELL, z = WORLD.z0 + (j + 0.5) * CELL, d = edge(x, z); if (d > -2 || (d > -7.2 && d < -4.6) || Math.abs(x) < 4.2 || Math.abs(z) < 4.2 || (z > -60.8 && z < -57 && Math.abs(x) < 61) || LANES.some((l) => Math.abs(l - x) < 1.25) || Math.hypot(x, z) < RING - 0.5) busy[j * NX + i] = 1; }
  for (const q of TERRACES) { mark(q.x0 - 0.8, q.z1 - 0.8, q.x1 + 0.8, q.z1 + 0.8); mark(q.x0 - 0.8, q.z0 - 2.6, q.x1 + 0.8, q.z0 + 0.8); for (const x of [q.x0, q.x1]) mark(x - 0.8, q.z0, x + 0.8, q.z1); mark(q.x0, -71.4, q.x1, -68.6); for (const b of q.steps) mark(b.x0 - (b.dir === 'S' ? 0.6 : 3), b.z0 - (b.dir === 'S' ? 14 : 0.6), b.x1 + (b.dir === 'S' ? 0.6 : 3), b.z1 + (b.dir === 'S' ? 3 : 0.6)); }
  reserve(); mark(69.5, 18, 88.5, 34.6); for (const [, x, z, , ] of OPEN) mark(x - 5.6, z - 5.6, x + 5.6, z + 6.6);
  for (const h of P.houses) { mark(h.x - h.w / 2 - 0.1, h.front - 0.2, h.x + h.w / 2 + 0.1, h.front + (h.mark ? 4 : 3.4)); }
  const ALL = ['tâm', 'bắc', 'tây', 'đông', 'nam', 'thềm'];
  load((x, z) => (edge(x, z) < -2 ? zone(x, z) : ''), [-A, -B, A, B]);
  const under = (x, z, w, d, m) => { for (let i = 0; i < m; i++) put(pick(['dương xỉ', 'khóm cỏ', 'hoa rừng', 'dương xỉ', 'hoa chuông', 'nấm sáng', 'nấm đỏ', 'bụi lá']), x + (r() - 0.5) * w, z + (r() - 0.5) * d, { s: 0.55 + r() * 0.5, roof: leafy(x, z) }); };
  const great = (x, z, zn) => { put(zn === 'bắc' || zn === 'thềm' ? 'cổ thụ 1' : pick(['cổ thụ 0', 'cổ thụ 2']), x, z, { roof: leafy(x, z), s: 0.85 + r() * 0.3, block: { hw: 2.9, hd: 1.3, low: 0.3 } }, 1); disc(x, z, 2.2, G.vườn); under(x, z + 0.6, 4, 1.8, 5); };
  scatter(ALL, 4, 3, great, { gap: 0.3, far: 8.5 });
  scatter(ALL, 2.8, 2.2, great, { gap: 0.2, far: 10 });
  scatter(['tâm', 'tây', 'nam', 'đông'], 2.4, 1.6, (x, z) => { const id = pick(['vòng nấm', 'bàn trà', 'khung cửi', 'khúc gỗ', 'vòng nấm', 'gốc cây', 'bia cổ']); put(id, x, z, { ry: id === 'khúc gỗ' ? (r() - 0.5) * 0.6 : 0 }, id === 'vòng nấm' ? 0 : id === 'khúc gỗ' ? [1.5, 0.4] : 0.7); under(x, z, 2.6, 1.4, 2); }, { gap: 0.3, far: 7 });
  scatter(ALL, 2.4, 1.4, (x, z, zn) => { put(`cây non ${zn === 'bắc' || zn === 'thềm' ? 1 + Math.floor(r() * 2) : r() < 0.75 ? 0 : 2}`, x, z, { roof: leafy(x, z), s: 0.85 + r() * 0.35 }, 0.3); under(x, z + 0.3, 2.2, 1, 3); }, { gap: 0.1, far: 3.6 });
  scatter(ALL, 2.8, 0.9, (x, z) => { put('giậu lá', x, z, { roof: leafy(x, z) }, [1.3, 0.3]); }, { gap: 0.3, far: 9 });
  scatter(ALL, 1.4, 0.9, (x, z, zn) => { put(zn === 'bắc' || zn === 'thềm' || r() < 0.35 ? 'bụi hoa' : 'bụi lá', x, z, { roof: leafy(x, z), s: 0.8 + r() * 0.4 }); }, { gap: 0, far: 2.6 });
  scatter(ALL, 0.9, 0.6, (x, z) => under(x, z, 0.6, 0.4, 1), { gap: 0, far: 1.5 });
  // ---- lòng đường: lá rơi, cỏ chui kẽ đá; trước nhà: hoa, giỏ quả
  for (const z of ROWS) for (let x = -A + 6; x < A - 6; x += 3.5 + r() * 4) { const q = z + 1.6 + r() * 2.4; if (edge(x, q) > -6 || P.solids.some((o) => Math.abs(o.x - x) < (o.r ?? o.hw) + 0.7 && Math.abs(o.z - q) < (o.r ?? o.hd) + 0.7)) continue; put(r() < 0.6 ? `lá rụng ${r() < 0.5 ? 0 : 1}` : 'khóm cỏ', x, q, { ry: r() < 0.6 ? 0 : 0, s: 0.45 + r() * 0.5 }, 0); }
  for (const h of P.houses) { const big = h.w > 9; for (const e of [-1, 1]) if (r() < 0.6) put(pick(['hoa rừng', 'dương xỉ', 'hoa chuông', 'nấm sáng', 'bụi hoa']), h.x + e * (h.w / 2 - 0.4), h.front + 0.35 + r() * 0.2, { s: 0.6 + r() * 0.3, roof: h.it.roof }); if (!big && r() < 0.28) put(pick(['giỏ quả', 'ống tên', 'giỏ quả']), h.x + (r() < 0.5 ? -1 : 1) * (h.w / 2 - 1), h.front + 0.6, { s: 0.85 }); }
  for (const q of TERRACES) for (let x = q.x0 + 1.5; x < q.x1 - 1; x += 1.2 + r() * 1.6) if (!q.steps.some((b) => b.dir === 'S' && x > b.x0 - 1.4 && x < b.x1 + 1.4)) put(pick(['dương xỉ', 'hoa rừng', 'bụi hoa', 'hoa chuông']), x, q.z1 + 0.7, { s: 0.6 + r() * 0.35, roof: leafy(x, q.z1 - 4) });
  for (let i = 0; i < 520; i++) { const a = r() * PI * 2, out = r() < 0.5, k = out ? 1 + (2 + r() * 3) / 116 : 1 - (2 + r() * 1.8) / 116, x = Math.cos(a) * A * k, z = Math.sin(a) * B * k; if (Math.abs(x) < 9 || Math.abs(z) < 9 || P.solids.some((o) => o.hw === 1.75 && Math.abs(o.x - x) < 2.2 && Math.abs(o.z - z) < 2.2)) continue; put(pick(['dương xỉ', 'bụi lá', 'khóm cỏ', 'nấm sáng', 'hoa rừng']), x, z, { s: 0.6 + r() * 0.5, roof: '#6b9650' }); }
}
