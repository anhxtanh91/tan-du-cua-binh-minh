// Mặt bằng Sylvalen: vòng cổ thụ ôm quanh hình bầu dục dài theo bắc nam, giữa là Đại Thụ Mẹ, bốn đại lộ uốn lượn: ba dẫn ra ba lối vào, đại lộ phía biển dừng ở bờ suối; nhà cây mọc rải rác theo lối mòn, không xếp hàng.
// Bắc có Thềm Cung Bạc và Thềm Trăng, tây là khu nghệ nhân, đông là Đội Tuần Rừng, nam là Làng Rễ. x sang đông, z xuống nam, mét.
import { CELL, G, fillKit, planKit } from '../city/kit.js';
import { SIZE } from './great.js';
import { LOOKOUT } from './ancient.js';
import { brook } from './streams.js';

const PI = Math.PI, HALF = PI / 2;
export const WORLD = { x0: -164, x1: 164, z0: -190, z1: 190 };
const NX = (WORLD.x1 - WORLD.x0) / CELL, NZ = (WORLD.z1 - WORLD.z0) / CELL;
/** Vòng cổ thụ: nửa rộng A, nửa sâu B; diện tích 43.000 m2, hơn năm lần làng Peacehaven. */
export const A = 104, B = 132;
export const edge = (x, z) => { const f = Math.hypot(x / A, z / B); return f < 1e-6 ? -A : (f * (f - 1)) / Math.hypot(x / A / A, z / B / B); };
export const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
export const GATES = { N: 'Cổng Rừng Thiêng', S: 'Cổng Peacehaven', W: 'Cổng Dawnlight' };
const RING = 25;
/** Độ lệch của đại lộ so với trục thẳng, nối êm qua các mốc [khoảng cách dọc trục, độ lệch]; ở quảng trường và ở cổng bằng 0. */
const sway = (K) => (t) => { if (t <= K[0][0] || t >= K[K.length - 1][0]) return 0; const i = K.findIndex((k) => k[0] > t), [a, p] = K[i - 1], [b, q] = K[i]; return p + ((q - p) * (1 - Math.cos((PI * (t - a)) / (b - a)))) / 2; };
const NS = sway([[-121, 0], [-107, 8], [-91, 1], [-78, -3], [-63, 3], [-43, -9], [-26, 0], [26, 0], [45, 9], [68, -9], [94, 9], [120, 0]]);
const EW = sway([[-93, 0], [-77, 8], [-60, -2], [-43, -9], [-26, 0], [26, 0], [38, -8], [56, 6], [75, -8], [93, 0]]);
/** Điểm trên đại lộ: ns = đường bắc nam (t là z) hay đông tây (t là x), lệch sang ngang e mét; trả [x, z, hướng đường]. */
export const along = (ns, t, e = 0) => { const f = ns ? NS : EW, k = f(t + 0.1) - f(t - 0.1), a = Math.atan2(ns ? k : 0.2, ns ? 0.2 : k), u = e * Math.cos(a), v = -e * Math.sin(a); return ns ? [f(t) + u, t + v, a] : [t + u, f(t) + v, a]; };
const roadway = (x, z, w) => (Math.abs(z) < B + 3 && Math.abs(x - NS(z)) < w) || (Math.abs(x) < A + 3 && Math.abs(z - EW(x)) < w);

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
export const zone = (x, z) => (z < -58 ? (z > -96 && Math.abs(x) < 61 ? 'thềm' : 'bắc') : Math.abs(x) < 33 && z < 38 && z > -46 ? 'tâm' : z > 38 ? 'nam' : z < -46 && Math.abs(x) < 50 ? 'bắc' : x < 0 ? 'tây' : 'đông');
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
/** Lối mòn uốn lượn giữa rừng, mỗi lối là một chuỗi điểm được nối cong; nhà cây mọc rải rác hai bên. */
const TRAILS = [
  [[-4, 47], [-19, 51], [-32, 62], [-27, 79], [-40, 93], [-24, 109], [-4, 118]], [[4, 41], [18, 53], [36, 49], [48, 63], [37, 80], [21, 90], [4, 98]],
  [[-32, 62], [-41, 77], [-59, 80], [-75, 67], [-80, 47], [-68, 31], [-74, 13], [-70, 4]], [[48, 63], [67, 58], [66, 42], [60, 27], [65, 14], [61, 4]],
  [[37, 80], [54, 91], [44, 106], [24, 112], [4, 120]], [[67, 58], [82, 61], [71, 78], [54, 91]], [[-40, 93], [-57, 94]], [[-32, 62], [-24, 42], [-26, 31], [-21, 14]],
  [[-32, -4], [-29, -20], [-42, -32], [-38, -46], [-47, -57]], [[-4, -37], [-17, -32], [-29, -20]], [[-42, -32], [-61, -40], [-71, -22], [-88, -20], [-84, -4]], [[-61, -40], [-76, -52], [-70, -70], [-68, -90], [-50, -104], [-30, -101], [-15, -111], [-4, -106]],
  [[33, -4], [36, -21], [24, -34], [4, -33]], [[36, -21], [52, -30], [47, -45], [40, -57]], [[52, -30], [68, -21], [70, -4]], [[68, -21], [89, -31], [80, -49], [68, -61], [70, -84], [55, -101], [34, -106], [18, -101], [4, -111]],
];
const SPRINGS = [[-56, 43], [56, 43], [-78, -30], [78, -30], [NS(81), 81], [30, -52]];

export function makePlan(seed = 41) {
  const kit = planKit({ WORLD, NX, NZ, height, seed, sizeOf: SIZE, ringOf: () => 0 }), { P, rnd, pick, spot, keep, free, solid, round, put, paint, disc, terrace, house } = kit;
  const clean = (x, z) => free(x - 0.1, z - 0.1, x + 0.1, z + 0.1), leafy = (x, z) => pick(MIX[zone(x, z) === 'thềm' ? 'bắc' : zone(x, z)].leaf);

  // ------------------------------------------------------------ mặt đất, đại lộ
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = WORLD.x0 + (i + 0.5) * CELL, z = WORLD.z0 + (j + 0.5) * CELL, d = edge(x, z); P.ground[j * NX + i] = d > 1.6 ? G.rừng : zone(x, z) === 'bắc' || zone(x, z) === 'thềm' ? G.vườn : G.rừng; }
  paint(-3, WORLD.z0, 3, -B, G.đất); paint(-2.4, B, 2.4, WORLD.z1, G.đất, (x, z) => Math.abs(x + Math.sin(z * 0.2) * 0.8) < 1.8); paint(WORLD.x0, -3, -A, 3, G.đất); paint(A, -2.4, WORLD.x1, 2.4, G.đất, (x, z) => Math.abs(z + Math.sin(x * 0.2) * 0.8) < 1.7);
  paint(-14, -B - 3, 14, B + 3, G.đáRêu, (x, z) => Math.abs(x - NS(z)) < 3.8 * Math.hypot(1, (NS(z + 0.5) - NS(z - 0.5)) * 0.8)); paint(-A - 3, -14, A + 3, 14, G.đáRêu, (x, z) => Math.abs(z - EW(x)) < 3.8 * Math.hypot(1, (EW(x + 0.5) - EW(x - 0.5)) * 0.8)); paint(-61, -60.8, 61, -57, G.đáRêu);
  keep(-61, -61, 61, -56.8);
  disc(0, 0, RING, G.đáRêu); for (let r = -RING; r < RING; r++) { const w = Math.sqrt(RING * RING - r * r); keep(-w, r, w, r + 1); }
  for (const g of 'NESW') { const [dx, dz] = DIRS[g], x = dx * A, z = dz * B; keep(x - (dx ? 13 : 11), z - (dz ? 13 : 9), x + (dx ? 13 : 11), z + (dz ? 13 : 9)); }

  // ------------------------------------------------------------ vòng cổ thụ, cây canh, ba lối vào
  P.gates = [];
  for (const g of 'NSW') { const [dx, dz] = DIRS[g]; P.gates.push({ r: 4, g, x: dx * A, z: dz * B, name: GATES[g], nx: dx, nz: dz }); for (const e of [-1, 1]) P.lamps.push([dx * (A + 2) + (dx ? 0 : e * 4), dz * (B + 2) + (dz ? 0 : e * 4), 2.6, 5.5, BLUE]); }
  /** Điểm trên elip ở góc a, đẩy ra ngoài e mét theo pháp tuyến. */
  const ring = (a, e) => { const c = Math.cos(a), s = Math.sin(a), n = Math.hypot(c / A, s / B); return [c * A + (c / A / n) * e, s * B + (s / B / n) * e]; }, elders = [];
  const giant = (x, z, s) => { elders.push([x, z]); P.items.push({ id: `cổ thụ già ${Math.floor(rnd() * 3)}`, x, z, y: 0, ry: (rnd() - 0.5) * 0.2, s, roof: pick(['#5c8a4c', '#6b9650', '#4a7a46', '#7a9c54', '#527f58']), block: { hw: 5 * s, hd: 2.4 * s, low: 0.3, crown: 1 } }); solid(x, z, 1.75 * s, 1.75 * s, PI / 4, 9); };
  // hai cây to nhất đứng hai bên mỗi lối vào, tán chụm vào nhau thành vòm
  for (const { x, z, nx } of P.gates) for (const e of [-1, 1]) giant(x + (nx ? 0 : e * 10.4), z + (nx ? e * 10.4 : 0), 1.15);
  for (const [x, z] of [[112, -5], [115, 2], [113, 9]]) giant(x, z, 1.05);      // bên kia suối, cuối đại lộ phía biển: rừng khép kín
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * PI * 2, [X, Z] = ring(a, -2.2); if (brook(X, Z) < 3) continue; elders.push([X, Z]); P.items.push({ id: 'cây canh', x: X, z: Z, y: 0, ry: 0, roof: '#7ba258', block: { wall: 1, hw: 3, hd: 3, low: 0.3 } }); solid(X, Z, 1.6, 1.6, 0, 9); P.wallPaths.push({ pts: Array.from({ length: 10 }, (_, q) => [X + Math.sin(q * 0.628) * 2.15, Z + Math.cos(q * 0.628) * 2.15]), y: LOOKOUT + 0.02 }); P.lamps.push([X, Z + 2.8, LOOKOUT - 0.5, 6, BLUE]); }
  // ba lớp cây so le, càng ra ngoài càng thưa; lối vào để trống
  for (const [e, gap, near] of [[1.2, 6.6, 5.6], [8.2, 7.6, 6.4], [15.4, 9.5, 7.4]]) for (let a = rnd() * 0.05; a < PI * 2; ) {
    const [x, z] = ring(a, e + (rnd() - 0.5) * 2.6); a += (gap * (0.85 + rnd() * 0.35)) / Math.hypot(Math.sin(a) * A, Math.cos(a) * B);
    if (Math.abs(x) < 7.5 || Math.abs(z) < 7.5 || brook(x, z) < 1.6 || elders.some(([p, q]) => Math.hypot(p - x, q - z) < near)) continue;
    giant(x, z, 0.8 + rnd() * 0.38);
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

  // ------------------------------------------------------------ lối mòn, nhà cây mọc rải rác
  const HOME = 1, WAY = 2, YARD = 3, ROAD = 4, BROOK = 5, occ = new Uint8Array(NX * NZ), cell = (x, z) => Math.floor((z - WORLD.z0) / CELL) * NX + Math.floor((x - WORLD.x0) / CELL);
  for (let k = 0; k < NX * NZ; k++) if (roadway(WORLD.x0 + ((k % NX) + 0.5) * CELL, WORLD.z0 + (Math.floor(k / NX) + 0.5) * CELL, 4.8)) occ[k] = ROAD;
  // suối: mặt đất của phố để hở cho thấy nước của bản đồ lớn; đại lộ, lối mòn cắt qua thì là cầu ván
  const bridges = [], wet = new Uint8Array(NX * NZ);
  for (let k = 0; k < NX * NZ; k++) { const x = WORLD.x0 + ((k % NX) + 0.5) * CELL, z = WORLD.z0 + (Math.floor(k / NX) + 0.5) * CELL, e = brook(x, z); if (e < 0) { wet[k] = 1; P.ground[k] = x < 95 && roadway(x, z, 4.1) && edge(x, z) < 0 ? G.sàn : G.nước; } if (e < 0.7 && !occ[k]) occ[k] = BROOK; }
  /** Lát ván theo tim đường l [[x, z, hướng]…] mỗi nửa mét, chỗ nào ở trên suối. */
  const span = (l, w) => {
    for (let i = 0; i < l.length; i++) if (brook(l[i][0], l[i][1]) < 0.7) {
      const [ax, az] = l[i]; while (i < l.length - 1 && brook(l[i + 1][0], l[i + 1][1]) < 0.7) i++;
      const [bx, bz] = l[i], L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.5), a = Math.atan2(bx - ax, bz - az);
      if (n > 3) for (let q = 0; q <= n; q++) bridges.push([ax + ((bx - ax) * q) / n, az + ((bz - az) * q) / n, a, w, q % 4 === 0 || q === n]);
    }
  }, ways = (a, b, ns) => Array.from({ length: Math.round((b - a) * 2) }, (_, i) => along(ns, a + i / 2));
  span(ways(-A, 95, 0), 8.4); span(ways(-B, B, 1), 8.4);
  const tread = (x, z, w, over = false) => { for (let b = z - w; b <= z + w; b += CELL / 2) for (let a = x - w; a <= x + w; a += CELL / 2) { const k = cell(a, b); if (Math.hypot(a - x, b - z) < w && occ[k] !== HOME && edge(a, b) < -3 && clean(a, b) && (over || occ[k] !== BROOK)) { if (occ[k] !== ROAD) occ[k] = WAY; P.ground[k] = wet[k] ? G.sàn : G.đáRêu; } } };
  const trails = TRAILS.map((q) => {
    const t = q.map(([x, z]) => (Math.abs(x) === 4 ? [x + NS(z), z] : Math.abs(z) === 4 ? [x, z + EW(x)] : [x, z]));
    const l = []; let run = rnd() * 9;
    for (let i = 0; i < t.length - 1; i++) { const [a, b, c, d] = [t[Math.max(0, i - 1)], t[i], t[i + 1], t[Math.min(t.length - 1, i + 2)]], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.5); for (let k = 0; k < n; k++) { const q = k / n, f = (o) => 0.5 * (2 * b[o] + (c[o] - a[o]) * q + (2 * a[o] - 5 * b[o] + 4 * c[o] - d[o]) * q * q + (3 * b[o] - a[o] - 3 * c[o] + d[o]) * q * q * q); l.push([f(0), f(1)]); } }
    for (const [x, z] of l) { run += 0.5; tread(x, z, 1.45 + 0.3 * Math.sin(run * 0.45) + 0.15 * Math.sin(run * 1.3), true); }
    const way = l.map(([x, z], i) => { const p = l[Math.max(0, i - 1)], q = l[Math.min(l.length - 1, i + 1)]; return [x, z, Math.atan2(q[0] - p[0], q[1] - p[1])]; });
    span(way.filter(([x, z]) => edge(x, z) < -3 && !roadway(x, z, 3.6)), 3.6);
    return way;
  });
  /** Duyệt các ô dưới một khung xoay [u0..u1] x [v0..v1] quanh (x, z); f trả false là dừng. */
  const over = (x, z, ry, u0, u1, v0, v1, f) => { const c = Math.cos(ry), n = Math.sin(ry); for (let v = v0; v <= v1 + 0.01; v += 0.4) for (let u = u0; u <= u1 + 0.01; u += 0.4) { const a = x + u * c + v * n, b = z - u * n + v * c; if (f(cell(a, b), a, b) === false) return false; } return true; };
  const homes = [];
  for (let i = 0; i < 60000; i++) {
    const x = (rnd() * 2 - 1) * A, z = (rnd() * 2 - 1) * B, k = zone(x, z), M = MIX[k];
    if (!M || edge(x, z) > -9 || occ[cell(x, z)]) continue;
    const id = pick(M.ids), [w, d] = SIZE(id), ry = (rnd() - 0.5) * 1.3, gap = i < 9000 ? 1.2 : 0.4;
    if (homes.some((h) => h.id === id && Math.hypot(h.x - x, h.z - z) < 12)) continue;
    if (!over(x, z, ry, -w / 2 - gap, w / 2 + gap, -d / 2 - gap, d / 2 + 0.4, (c, a, b) => !occ[c] && edge(a, b) < -6.8 && clean(a, b)) || !over(x, z, ry, -w / 2, w / 2, d / 2 + 0.4, d / 2 + 2, (c, a, b) => occ[c] !== HOME && clean(a, b))) continue;
    homes.push(house(id, x, z + d / 2, { zone: k, roof: pick(M.leaf), ry }));
    over(x, z, ry, -w / 2 - 0.2, w / 2 + 0.2, -d / 2 - 0.2, d / 2 + 0.2, (c) => { occ[c] = HOME; });
    over(x, z, ry, -w / 2 + 0.6, w / 2 - 0.6, d / 2 + 0.4, d / 2 + 2, (c) => { if (!occ[c]) occ[c] = YARD; });
  }
  // từ mỗi cửa nhà có một lối nhỏ dẫn ra lối mòn gần nhất, các lối nhập vào nhau như nhánh cây
  footpaths();
  function footpaths() {
    const W = WORLD.x1 - WORLD.x0, D = WORLD.z1 - WORLD.z0, dist = new Float32Array(W * D).fill(1e9), from = new Int32Array(W * D).fill(-1), at = (k) => [WORLD.x0 + (k % W) + 0.5, WORLD.z0 + Math.floor(k / W) + 0.5], cost = new Float32Array(W * D), Q = Array.from({ length: 4000 }, () => []);
    for (let k = 0; k < W * D; k++) {
      const [x, z] = at(k); if (edge(x, z) > -5) continue;
      if (occ[cell(x, z)] === WAY || roadway(x, z, 3.4) || Math.hypot(x, z) < RING - 2) { dist[k] = 0; Q[0].push(k); cost[k] = 1; } else if (clean(x, z) && ![[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([a, b]) => occ[cell(x + a, z + b)] === HOME)) cost[k] = 1.6 + Math.sin(x * 0.45 + z * 0.2) * 0.5 + Math.sin(z * 0.5 - x * 0.27) * 0.5;
    }
    for (let b = 0; b < Q.length; b++) for (const k of Q[b]) if (Math.floor(dist[k] * 8) === b) for (const [q, l] of [[1, 1], [-1, 1], [W, 1], [-W, 1], [W + 1, 1.41], [W - 1, 1.41], [1 - W, 1.41], [-W - 1, 1.41]]) { const n = k + q, v = dist[k] + cost[n] * l; if (cost[n] && v < dist[n] - 1e-4 && v * 8 < Q.length) { dist[n] = v; from[n] = k; Q[Math.floor(v * 8)].push(n); } }
    for (const h of homes) {
      const c = Math.cos(h.ry), s = Math.sin(h.ry), door = (v) => [h.x + s * v, h.z + c * v]; let best = -1;
      const [dx, dz] = door(h.d / 2 + 1.6); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const k = (Math.floor(dz - WORLD.z0) + j) * W + Math.floor(dx - WORLD.x0) + i; if (dist[k] < 1e8 && (best < 0 || dist[k] + Math.hypot(i, j) * 2 < dist[best])) best = k; }
      h.lost = best < 0; if (h.lost) continue;
      let l = [door(h.d / 2 + 0.3), [dx, dz]]; for (let k = best; k >= 0; k = from[k]) l.push(at(k));
      for (let n = 0; n < 3; n++) l = l.map((p, i) => (i && i < l.length - 1 ? [(l[i - 1][0] + p[0] * 2 + l[i + 1][0]) / 4, (l[i - 1][1] + p[1] * 2 + l[i + 1][1]) / 4] : p));
      for (let i = 1; i < l.length; i++) for (const q of [0, 0.5]) tread(l[i - 1][0] + (l[i][0] - l[i - 1][0]) * q, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * q, 0.8);
    }
  }
  // vòm lá và đèn hoa dọc lối mòn
  const near = (x, z, r) => { for (let a = 0; a < 8; a++) if (occ[cell(x + Math.cos(a * 0.785) * r, z + Math.sin(a * 0.785) * r)] === HOME) return true; return false; }, glims = [];
  for (const t of trails) for (let i = 12, n = 0; i < t.length - 8; i += 15 + Math.floor(rnd() * 8), n++) {
    const [x, z, a] = t[i], c = Math.cos(a), s = Math.sin(a), arch = n % 3 === 1 && Math.abs(s) < 0.75;
    if (arch) { if (edge(x, z) > -10.5 || !clean(x, z) || roadway(x, z, 6.5) || [-1, 1].some((e) => near(x + e * c * 2.25, z - e * s * 2.25, 0.8) || !clean(x + e * c * 2.25, z - e * s * 2.25))) continue; put('vòm lá 4', x, z, { ry: a > HALF ? a - PI : a < -HALF ? a + PI : a, roof: leafy(x, z), block: { hw: 2.6, hd: 0.5 + Math.abs(s) * 2, low: 0.3 } }); for (const e of [-1, 1]) round(x + e * c * 2.25, z - e * s * 2.25, 0.28); P.lamps.push([x, z + 0.1, 3.6, 3.6, BLUE]); }
    else { const e = n % 2 ? 1 : -1, X = x + e * c * 2.2, Z = z - e * s * 2.2; if (edge(X, Z) < -7 && clean(X, Z) && !near(X, Z, 0.6) && !occ[cell(X, Z)]) glims.push([X, Z]); }
  }

  // ------------------------------------------------------------ cầu treo và vòm lá trên đại lộ
  const cover = (a, w, d) => ({ hw: Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * d, hd: Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * d });
  for (const [ns, t] of [[1, 44], [1, 68], [1, 91], [1, -45], [0, -72], [0, -39], [0, 39], [0, 79]]) { const [x, z, ry] = along(ns, t); P.items.push({ id: 'cầu treo 9', x, z, y: height(x, z), ry, block: { ...cover(ry, 4.5, 0.8), low: -9 } }); for (const e of [-1, 1]) { const [X, Z] = along(ns, t, e * 5.6); P.items.push({ id: 'cây trụ', x: X, z: Z, y: 0, ry: 0, roof: leafy(X, Z), block: { hw: 2.3, hd: 1, low: 0.3, crown: 1 } }); round(X, Z, 0.8); } }
  for (const [ns, t] of [[1, 34], [1, -28], [0, 28], [0, -28], [1, 56], [1, 104], [1, -112], [0, -60], [0, 90], [0, -84]]) { const [x, z, ry] = along(ns, t); if (brook(x, z) < 3) continue; put('vòm lá 8', x, z, { ry, roof: leafy(x, z), block: { ...cover(ry, 5, 0.6), low: 0.3 } }); for (const e of [-1, 1]) { const [X, Z] = along(ns, t, e * 4.3); round(X, Z, 0.42); } P.lamps.push([x, z, 4.2, 5.5, WARM]); }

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
  for (const x of [-94.6, -86, -72, -53, -46, 46, 53, 72, 86]) for (const e of [-1, 1]) lamp(...along(0, x, e * 4.9).slice(0, 2)); for (const z of [-122, -104, -88, -76, -66, -36, 34, 50, 62, 75, 86, 98, 112, 122]) for (const e of [-1, 1]) lamp(...along(1, z, e * 5).slice(0, 2));
  for (const [x, z] of glims) lamp(x, z);

  // ------------------------------------------------------------ rừng Blackmist ngoài vòng cổ thụ
  const WILD = ['#4a7444', '#3f683f', '#5c8248', '#54704a', '#466a4c'];
  for (let i = 0; i < 9000; i++) { const x = WORLD.x0 + 3 + rnd() * 322, z = WORLD.z0 + 3 + rnd() * 374, d = edge(x, z); if (d < (i % 2 ? 0 : 19) || Math.abs(x) < 5.4 || Math.abs(z) < 5.4 || (d < 20 && elders.some(([p, q]) => Math.hypot(p - x, q - z) < 2.6))) continue; if (i % 2) put(pick(['dương xỉ', 'khóm cỏ', 'hoa rừng', 'bụi lá', 'nấm đỏ', 'nấm sáng', 'dương xỉ', 'hoa chuông']), x, z, { s: 0.7 + rnd() * 0.6, roof: pick(WILD) }); else put(pick(['cây rừng 0', 'cây rừng 1', 'cây rừng 2', 'cây thông to', 'cây rừng 0']), x, z, { s: 0.8 + rnd() * 0.4, roof: pick(WILD) }, 0.55); }
  for (let i = 0; i < 1500; i++) { const x = WORLD.x0 - 40 + rnd() * 408, z = WORLD.z0 - 62 + rnd() * 450, out = x < WORLD.x0 + 3 || x > WORLD.x1 - 3 || z < WORLD.z0 + 3 || z > WORLD.z1 - 3; if (out && Math.abs(x) > 5.4 && Math.abs(z) > 5.4) put(pick(['cây rừng 0', 'cây rừng 1', 'cây rừng 2', 'cây thông to']), x, z, { s: 0.85 + rnd() * 0.4, roof: pick(WILD) }); }
  for (const [x, z] of [[-9, -B - 9], [9, -B - 10], [-A - 10, 8], [8, B + 9]]) put('bia cổ', x, z, {}, [0.6, 0.35]); for (const [x, z, r] of [[-11, -B - 14, 0.2], [A + 11, 7, 1], [-A - 14, -8, 0.4], [-9, B + 13, 0]]) put('khúc gỗ', x, z, { ry: r }, [1.6, 0.4]);
  for (const g of P.gates) for (const e of [-1, 1]) { const x = g.x + g.nx * 9 + (g.nx ? 0 : e * 5), z = g.z + g.nz * 9 + (g.nz ? 0 : e * 5); put('đèn hoa', x, z, {}, 0.2); P.lamps.push([x + 0.4, z, 2.9, 4.6, BLUE]); }

  // không để gì mọc giữa dòng, chắn đầu cầu
  const dry = (x, z) => brook(x, z) > 0.2, sunk = P.items.filter((o) => !/^(cầu treo|cây trụ|vòm lá)/.test(o.id) && !dry(o.x, o.z));
  P.items = P.items.filter((o) => !sunk.includes(o)); P.solids = P.solids.filter((s) => !sunk.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < 0.4)); P.lamps = P.lamps.filter((l) => dry(l[0] - 0.4, l[1])); for (const k in P.spots) P.spots[k] = P.spots[k].filter((s) => dry(s.x, s.z));
  bridges.forEach(([x, z, ry, w, post], i) => {
    P.items.push({ id: `ván cầu ${i % 3}`, x, z, y: 0, ry, sx: w / 4 });
    for (const e of [-1, 1]) { const X = x + e * Math.cos(ry) * w / 2, Z = z - e * Math.sin(ry) * w / 2; if (post) P.items.push({ id: 'trụ cầu suối', x: X, z: Z, y: 0, ry }); P.items.push({ id: 'dây cầu suối', x: X, z: Z, y: 0, ry }); }
  });
  dress(P, { rnd, pick, put, disc, leafy, occ, over, trails });
  for (const h of P.houses) if (!h.prop && h.w > 5) { const big = h.w > 9; for (const e of big ? [-1, 1] : [0]) if (big || rnd() < 0.8) { const [x, z] = spotAt(h, e * h.w * 0.25, 0.9); P.lamps.push([x, z, height(h.x, h.front) + 2, big ? 6 : 3.6, zone(h.x, h.front) === 'bắc' ? BLUE : WARM, 1]); } }
  kit.shade();
  for (const h of homes) over(h.x, h.z, h.ry, -h.w / 2 - 0.5, h.w / 2 + 0.5, -h.d / 2 - 0.5, h.d / 2 + 0.5, (k) => { P.shade[k] = 255; });
  return P;
}

/** Điểm cách giữa mặt tiền nhà h: u sang ngang, v ra trước, theo hướng nhà. */
const spotAt = (h, u, v) => { const c = Math.cos(h.ry), s = Math.sin(h.ry), w = h.d / 2 + v; return [h.x + u * c + w * s, h.z - u * s + w * c]; };

/** Cây cỏ lấp mọi khoảng trống giữa các ngôi nhà. */
function dress(P, { rnd: r, pick, put, disc, leafy, occ, over, trails }) {
  const { busy, mark, reserve, load, scatter } = fillKit(P, { WORLD, NX, NZ, rnd: r });
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = WORLD.x0 + (i + 0.5) * CELL, z = WORLD.z0 + (j + 0.5) * CELL, d = edge(x, z); if (d > -2 || (d > -7.2 && d < -4.6) || (z > -60.8 && z < -57 && Math.abs(x) < 61) || occ[j * NX + i] || Math.hypot(x, z) < RING - 0.5) busy[j * NX + i] = 1; }
  for (const q of TERRACES) { mark(q.x0 - 0.8, q.z1 - 0.8, q.x1 + 0.8, q.z1 + 0.8); mark(q.x0 - 0.8, q.z0 - 2.6, q.x1 + 0.8, q.z0 + 0.8); for (const x of [q.x0, q.x1]) mark(x - 0.8, q.z0, x + 0.8, q.z1); mark(q.x0, -71.4, q.x1, -68.6); for (const b of q.steps) mark(b.x0 - (b.dir === 'S' ? 0.6 : 3), b.z0 - (b.dir === 'S' ? 14 : 0.6), b.x1 + (b.dir === 'S' ? 0.6 : 3), b.z1 + (b.dir === 'S' ? 3 : 0.6)); }
  reserve(); mark(69.5, 18, 88.5, 34.6); for (const [, x, z, , ] of OPEN) mark(x - 5.6, z - 5.6, x + 5.6, z + 6.6);
  for (const h of P.houses) if (h.ry) over(h.x, h.z, h.ry, -h.w / 2 - 0.1, h.w / 2 + 0.1, -h.d / 2 - 0.1, h.d / 2 + 1.7, (_, a, b) => mark(a - 0.2, b - 0.2, a + 0.2, b + 0.2)); else { mark(h.x - h.w / 2 - 0.1, h.front - 0.2, h.x + h.w / 2 + 0.1, h.front + (h.mark ? 4 : 3.4)); }
  const ALL = ['tâm', 'bắc', 'tây', 'đông', 'nam', 'thềm'];
  load((x, z) => (edge(x, z) < -2 ? zone(x, z) : ''), [-A, -B, A, B]);
  const under = (x, z, w, d, m) => { for (let i = 0; i < m; i++) put(pick(['dương xỉ', 'khóm cỏ', 'hoa rừng', 'dương xỉ', 'hoa chuông', 'nấm sáng', 'nấm đỏ', 'bụi lá']), x + (r() - 0.5) * w, z + (r() - 0.5) * d, { s: 0.55 + r() * 0.5, roof: leafy(x, z) }); };
  // cổ thụ không đứng chắn ngay trước mặt nhà
  const hides = (x, z) => P.houses.some((h) => { const a = x - h.x, b = z - h.z, c = Math.cos(h.ry), n = Math.sin(h.ry), v = a * n + b * c - h.d / 2; return v > 0 && v < 6.5 && Math.abs(a * c - b * n) < h.w / 2 + 0.8; });
  const great = (x, z, zn) => { if (hides(x, z)) { under(x, z, 2.4, 1.6, 4); return; } put(zn === 'bắc' || zn === 'thềm' ? 'cổ thụ 1' : pick(['cổ thụ 0', 'cổ thụ 2']), x, z, { roof: leafy(x, z), s: 0.85 + r() * 0.3, block: { hw: 2.9, hd: 1.3, low: 0.3, crown: 1 } }, 1); disc(x, z, 2.2, G.vườn); under(x, z + 0.6, 4, 1.8, 5); };
  scatter(ALL, 4, 3, great, { gap: 0.3, far: 8.5 });
  scatter(ALL, 2.8, 2.2, great, { gap: 0.2, far: 10 });
  scatter(['tâm', 'tây', 'nam', 'đông'], 2.4, 1.6, (x, z) => { const id = pick(['vòng nấm', 'bàn trà', 'khung cửi', 'khúc gỗ', 'vòng nấm', 'gốc cây', 'bia cổ']); put(id, x, z, { ry: id === 'khúc gỗ' ? (r() - 0.5) * 0.6 : 0 }, id === 'vòng nấm' ? 0 : id === 'khúc gỗ' ? [1.5, 0.4] : 0.7); under(x, z, 2.6, 1.4, 2); }, { gap: 0.3, far: 7 });
  scatter(ALL, 2.4, 1.4, (x, z, zn) => { put(`cây non ${zn === 'bắc' || zn === 'thềm' ? 1 + Math.floor(r() * 2) : r() < 0.75 ? 0 : 2}`, x, z, { roof: leafy(x, z), s: 0.85 + r() * 0.35 }, 0.3); under(x, z + 0.3, 2.2, 1, 3); }, { gap: 0.1, far: 3.6 });
  scatter(ALL, 2.8, 0.9, (x, z) => { put('giậu lá', x, z, { roof: leafy(x, z) }, [1.3, 0.3]); }, { gap: 0.3, far: 9 });
  scatter(ALL, 1.4, 0.9, (x, z, zn) => { put(zn === 'bắc' || zn === 'thềm' || r() < 0.35 ? 'bụi hoa' : 'bụi lá', x, z, { roof: leafy(x, z), s: 0.8 + r() * 0.4 }); }, { gap: 0, far: 2.6 });
  scatter(ALL, 0.9, 0.6, (x, z) => under(x, z, 0.6, 0.4, 1), { gap: 0, far: 1.5 });
  // ---- lòng đường: lá rơi, cỏ chui kẽ đá; trước nhà: hoa, giỏ quả
  for (const t of trails) for (let i = 4; i < t.length; i += 6 + Math.floor(r() * 7)) { const x = t[i][0] + (r() - 0.5) * 2.4, q = t[i][1] + (r() - 0.5) * 2.4; if (edge(x, q) < -6 && !P.solids.some((o) => Math.abs(o.x - x) < (o.r ?? o.hw) + 0.7 && Math.abs(o.z - q) < (o.r ?? o.hd) + 0.7)) put(r() < 0.6 ? `lá rụng ${r() < 0.5 ? 0 : 1}` : 'khóm cỏ', x, q, { s: 0.45 + r() * 0.5 }, 0); }
  for (const h of P.houses) { const big = h.w > 9; for (const e of [-1, 1]) if (r() < 0.6) put(pick(['hoa rừng', 'dương xỉ', 'hoa chuông', 'nấm sáng', 'bụi hoa']), ...spotAt(h, e * (h.w / 2 - 0.4), 0.35 + r() * 0.2), { s: 0.6 + r() * 0.3, roof: h.it.roof }); if (!big && r() < 0.28) put(pick(['giỏ quả', 'ống tên', 'giỏ quả']), ...spotAt(h, (r() < 0.5 ? -1 : 1) * (h.w / 2 - 1), 0.6), { s: 0.85 }); }
  for (const q of TERRACES) for (let x = q.x0 + 1.5; x < q.x1 - 1; x += 1.2 + r() * 1.6) if (!q.steps.some((b) => b.dir === 'S' && x > b.x0 - 1.4 && x < b.x1 + 1.4)) put(pick(['dương xỉ', 'hoa rừng', 'bụi hoa', 'hoa chuông']), x, q.z1 + 0.7, { s: 0.6 + r() * 0.35, roof: leafy(x, q.z1 - 4) });
  for (let i = 0; i < 520; i++) { const a = r() * PI * 2, out = r() < 0.5, k = out ? 1 + (2 + r() * 3) / 116 : 1 - (2 + r() * 1.8) / 116, x = Math.cos(a) * A * k, z = Math.sin(a) * B * k; if (Math.abs(x) < 9 || Math.abs(z) < 9 || P.solids.some((o) => o.tall === 9 && Math.hypot(o.x - x, o.z - z) < 2.6)) continue; put(pick(['dương xỉ', 'bụi lá', 'khóm cỏ', 'nấm sáng', 'hoa rừng']), x, z, { s: 0.6 + r() * 0.5, roof: '#6b9650' }); }
}
