// Mặt bằng kinh đô Aurelia, cùng diện tích với cảng Aethelport: tường thành mười sáu cạnh, Quảng Trường Mặt Trời ở giữa, Hoàng Thành trên nền cao phía bắc,
// Học Thành Veritas có tường riêng ở đông nam. Chỉ là số liệu, không dựng hình. x sang đông, z xuống nam, mét.
import { CELL, G, planKit } from '../city/kit.js';
import { GATE, KIND, SEG } from '../city/walls.js';
import { dress } from './dress.js';
import { SIZE } from './great.js';

const { abs, atan2, cos, floor, hypot, max, min, round: near, sin, PI } = Math, HALF = PI / 2, D = Math.SQRT1_2;
export const WORLD = { x0: -264, x1: 264, z0: -292, z1: 292 };
export const NX = (WORLD.x1 - WORLD.x0) / CELL, NZ = (WORLD.z1 - WORLD.z0) / CELL;
const OUT = { a: 205, b: 236 };
/** Elip ngoại tiếp tường thành, để bản đồ lớn tính khoảng cách tới thành (âm là bên trong). */
export const A = OUT.a, B = OUT.b;
export const edge = (x, z) => { const f = hypot(x / A, z / B); return f < 1e-6 ? -A : (f * (f - 1)) / hypot(x / A / A, z / B / B); };
/** Vòng tường: tâm (cx, cz), các đỉnh theo chiều kim đồng hồ; low/high: cao độ đất ngoài và trong, base: chân tường. */
const oct = (cx, cz, a, b, c) => [[a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b]].map(([x, z]) => [cx + x, cz + z]);
const round16 = Array.from({ length: 16 }, (_, i) => { const t = ((i + 0.5) / 16) * PI * 2; return [sin(t) * OUT.a, -cos(t) * OUT.b]; });
export const RINGS = [
  { kind: 'dương', V: round16, low: 0, high: 0, base: 0, roof: '#b9832f', gates: { N: 'Cổng Photonic', E: 'Cổng Dawnlight', S: 'Cổng Mặt Trời', W: 'Cổng Iron-Soul' } },
  { kind: 'nhật', cx: 0, cz: -128, a: 82, b: 62, c: 24, V: oct(0, -128, 82, 62, 24), low: 0, high: 2.8, base: 1, roof: '#c8902c', gates: { E: 'Cổng Bình Minh', S: 'Cổng Hoàng Thành', W: 'Cổng Hoàng Hôn' } },
  { kind: 'học', cx: 112, cz: 72, a: 52, b: 56, c: 18, V: oct(112, 72, 52, 56, 18), low: 0, high: 0, base: 0, roof: '#3f7a86', gates: { N: 'Cổng Học Giả', S: 'Cổng Giấy Mực', W: 'Cổng Veritas' } },
];
export const RAMP = { from: 4.5, len: 12, half: 4.5 };
export const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
// pháp tuyến và khoảng cách của năm cạnh ở một góc phần tư, đủ cho cả vòng vì tường đối xứng
const EDGES = [0, 1, 2, 3, 4].map((i) => { const p = i ? round16[i - 1] : round16[15], q = round16[i], L = hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L; return [abs(nx), abs(nz), p[0] * nx + p[1] * nz]; });
/** Khoảng cách có dấu tới vòng tường r: âm là bên trong. */
export const ringDist = (r, x, z) => {
  if (r) { const { cx, cz, a, b, c } = RINGS[r], u = abs(x - cx), v = abs(z - cz); return max(u - a, v - b, (u + v - (a + b - c)) * D); }
  const u = abs(x), v = abs(z); let m = -1e9; for (const [nx, nz, d] of EDGES) { const e = u * nx + v * nz - d; if (e > m) m = e; } return m;
};
const gatePos = (r, g) => { const R = RINGS[r], [dx, dz] = DIRS[g]; return r ? [R.cx + dx * R.a, R.cz + dz * R.b] : [dx * EDGES[4][2], dz * EDGES[0][2]]; };

/** Hẻm dọc cắt ngang các dãy phố; đại lộ Rước Lễ x = 0, đại lộ đông tây z = 0, hai đường vòng quanh Hoàng Thành ở x = ±104. */
const LANES = [30, 61, 92, 123, 154, 185].flatMap((l) => [l, -l]);
export const SIDE = 104, AVE = 6;
export const PLAZA = { x: 0, z: 0, r: 30 }, MARKET = { x0: -26, z0: 86, x1: 26, z1: 124 }, YARD = { x0: -176, z0: 26, x1: -126, z1: 45 };
const PITCH = { quý: 12.6, buôn: 11, thợ: 10.8, dân: 10.8, học: 11 };
/** Thềm phố nâng cao h mét, quanh có tường kè. */
export const TERRACES = [
  { x0: -36, z0: -160, x1: 36, z1: -126, h: 1.4, side: 'trong', south: [[0, 7.2], [-26, 3], [26, 3]] },
  { x0: -110, z0: 141, x1: -36, z1: 184, h: 1.6, side: 'thợ' }, { x0: -96, z0: 144, x1: -56, z1: 163, h: 1.6, side: 'thợ', flat: 1 },
  { x0: 112, z0: -108, x1: 164, z1: -66, h: 1.6, side: 'quý' }, { x0: -164, z0: -108, x1: -112, z1: -66, h: 1.6, side: 'buôn' },
];
for (const t of TERRACES) {
  const L = t.h * 2, mid = (t.z0 + t.z1) / 2;
  t.steps = (t.south ?? LANES.filter((l) => l > t.x0 + 3 && l < t.x1 - 3).map((l) => [l, 1.8])).map(([x, w]) => ({ x0: x - w, x1: x + w, z0: t.z1 - L, z1: t.z1, w, L, dir: 'S' }));
  if (!t.south && !t.flat) { const s = PITCH[t.side], z = -225 + near((mid + 225) / s) * s + 3; for (const e of [-1, 1]) t.steps.push({ x0: e < 0 ? t.x0 : t.x1 - L, x1: e < 0 ? t.x0 + L : t.x1, z0: z - 1.7, z1: z + 1.7, w: 1.7, L, dir: e < 0 ? 'W' : 'E' }); }
}
const inside = (q, x, z) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1;
const raised = (x, z) => { let y = 0; for (const t of TERRACES) if (inside(t, x, z)) { const q = t.steps.find((q) => inside(q, x, z)); y += q ? t.h * min(1, (q.dir === 'S' ? q.z1 - z : q.dir === 'E' ? q.x1 - x : x - q.x0) / q.L) : t.h; } return y; };
/** Độ cao mặt đường: chỉ Hoàng Thành và các thềm phố nhô lên. */
export const height = (x, z) => level(x, z) + raised(x, z);
function level(x, z) {
  const R = RINGS[1], d = ringDist(1, x, z);
  if (d <= 0) return R.high;
  if (d < RAMP.from + RAMP.len) for (const g of Object.keys(R.gates)) {
    const [gx, gz] = gatePos(1, g), [dx, dz] = DIRS[g], t = (x - gx) * dx + (z - gz) * dz, s = abs(dx ? z - gz : x - gx);
    if (t >= -1 && t < RAMP.from + RAMP.len && s <= (t < RAMP.from ? 9.4 : RAMP.half + 0.01)) return t < RAMP.from ? R.high : R.high * (1 - (t - RAMP.from) / RAMP.len);
  }
  return 0;
}

/** Các khu ngoài hai toà thành trong đan vào nhau: mỗi điểm thuộc về hạt gần nhất, ranh giới lượn sóng. */
const SEEDS = [
  ['quý', 60, -40], ['quý', 128, -112], ['quý', 150, -60], ['quý', 70, -204], ['quý', -30, -206], ['quý', 34, 30], ['quý', -60, -44],
  ['buôn', -120, -60], ['buôn', -150, -100], ['buôn', -40, 36], ['buôn', -86, 30], ['buôn', 24, 70], ['buôn', -36, 92], ['buôn', 40, 104], ['buôn', 172, -24], ['buôn', 24, 160], ['buôn', -76, -206], ['buôn', 110, -28], ['buôn', -170, -30],
  ['thợ', -84, 72], ['thợ', -70, 130], ['thợ', -100, 160], ['thợ', -40, 170], ['thợ', -150, 70], ['thợ', 60, 176], ['thợ', -124, -160], ['thợ', 184, 30], ['thợ', 118, 146],
  ['dân', -124, 104], ['dân', -60, 206], ['dân', -24, 136], ['dân', 100, 178], ['dân', 60, 206], ['dân', 150, 136], ['dân', -184, 20], ['dân', 124, -160], ['dân', -110, -128], ['dân', -34, 200], ['dân', 34, 134],
];
export const quarter = (x, z) => {
  const u = x + 7 * sin(z * 0.11 + 1) + 4 * sin(z * 0.27), v = z + 7 * sin(x * 0.1 + 2) + 4 * sin(x * 0.23 + 1);
  let b = 'thợ', bd = 1e9; for (const [k, a, c] of SEEDS) { const d = (u - a) ** 2 + (v - c) ** 2; if (d < bd) { bd = d; b = k; } } return b;
};
/** Tên khu dùng chung cho nhà, dân và đồ đạc. */
export const zoneOf = (x, z) => (ringDist(0, x, z) > 0 ? '' : ringDist(1, x, z) < 0 ? 'trong' : ringDist(2, x, z) < 0 ? 'học' : quarter(x, z));
/** Tên hiện lên khi Kael bước vào. */
export function district(x, z) {
  if (ringDist(0, x, z) > 0) return 'Ngoài thành Aurelia';
  if (ringDist(1, x, z) <= 0) return 'Hoàng Thành Aurelia';
  if (ringDist(2, x, z) <= 0) return 'Học Thành Veritas';
  if (hypot(x, z) < 38) return 'Quảng Trường Mặt Trời';
  if (inside(MARKET, x, z)) return 'Chợ Mặt Trời';
  if (x < -112 && z > 4 && z < 62) return 'Trại Thiết Vệ';
  if (abs(x) < AVE + 1 && z > 36) return 'Đại Lộ Rước Lễ';
  return { quý: 'Phố Vương Miện', buôn: 'Phố Hội Buôn', thợ: 'Phố Trăm Nghề', dân: 'Xóm Nắng Mai' }[quarter(x, z)];
}

const AMBER = '#b8763a', TERRA = '#a8553c', HONEY = '#c08a48', BROWN = '#8a6848', SLATE = '#5f7288', TEAL = '#3f7a86', BLUE = '#48699a', GOLDEN = '#c39238';
/** Công trình đặt tay: [mẫu, x, z mặt trước, {roof, tint, front: sân trước}]. */
const PLACED = [
  // quanh Quảng Trường Mặt Trời và đại lộ đông tây
  ['đại thánh đường', -52, -10, { roof: TERRA, front: 4 }], ['nghị viện', 53, -11, { roof: AMBER, front: 5 }], ['quốc khố', -83, -12, { roof: SLATE, front: 5 }], ['nhà hát', 86, -12, { roof: TERRA, front: 5 }], ['nhà tắm', -76, 24, { roof: TEAL }],
  ['quán trọ', 140, -10, { roof: AMBER, front: 4 }], ['quán rượu', -118, -10, { roof: BROWN, front: 4 }], ['nhà buôn dwarf', -160, -10, { roof: SLATE, front: 4 }],
  // Hoàng Thành
  ['cung mặt trời', 0, -140, { roof: AMBER, front: 11 }], ['cấm vệ', -56, -84, { roof: AMBER }], ['dinh thự 1', 56, -84, { roof: AMBER }], ['dinh thự 2', 58, -107, { roof: SLATE }], ['dinh thự 3', -58, -107, { roof: SLATE }], ['dinh thự 3', 60, -146, { roof: AMBER }], ['dinh thự 2', -60, -146, { roof: AMBER }],
  // Học Thành Veritas
  ['archivum', 112, 57, { roof: SLATE, front: 14 }], ['học viện', 80, 60, { roof: TEAL, front: 5 }], ['tháp pháp sư', 142, 40, { roof: BLUE, front: 4 }], ['đài thiên văn', 148, 67, { roof: TEAL, front: 4 }], ['nhà kính', 142, 84, { front: 4 }], ['đình elf', 140, 106, { front: 3 }],
  ['giảng đài', 84, 106, { front: 2 }], ['nhà in', 80, 90, { roof: SLATE, front: 3 }], ['ký túc xá', 98, 118, { roof: TEAL, front: 2 }], ['ký túc xá', 127, 118, { roof: TEAL, front: 2 }], ['ký túc xá', 86, 37, { roof: TEAL, front: 3 }],
  // chợ, trại lính, cổng
  ['nhà lồng chợ', -38, 112, { roof: AMBER }], ['phòng thương mại', 38, 106, { roof: TERRA }], ['thiết vệ', -166, 21, { roof: SLATE }], ['trại lính', -152, 21, { roof: AMBER }], ['trại lính', -138, 21, { roof: AMBER }], ['xưởng giáp', -116, 40, { roof: BROWN }], ['chuồng ngựa', -168, 56, { roof: BROWN }], ['chuồng ngựa', -155, 56, { roof: HONEY }],
  ['quán trọ', 24, 204, { roof: AMBER, front: 5 }], ['hầm rượu', -26, 204, { roof: BROWN, front: 5 }], ['quán rượu', 26, 178, { roof: TERRA, front: 5 }], ['tế bần', -128, 128, { roof: BROWN }], ['kho lương', -134, 100, { roof: BROWN }], ['kho lương', -147, 100, { roof: TERRA }], ['trại lính', 24, -206, { roof: AMBER, front: 5 }],
];
export const WALLWASH = { quý: ['#f4ead2', '#efdfc0', '#f0e2d0', '#e6e0d0', '#f2dcb8'], buôn: ['#eed9ae', '#e8cd9c', '#f0e0c4', '#e6c4a0', '#dcd8c0', '#ead0b4'], thợ: ['#e0c894', '#d8bc88', '#dccaa4', '#d4b094'], dân: ['#dcc69c', '#d0ba90', '#d8c4a8', '#ccb48c'], học: ['#e4e2d4', '#d8dcd8', '#e8e0c8', '#ccd4d8'], trong: ['#f6eedc'] };
export const ROOFS = { quý: [AMBER, SLATE, AMBER, GOLDEN, TERRA], buôn: [TERRA, AMBER, TERRA, HONEY, '#94583e', SLATE], thợ: [TERRA, BROWN, HONEY, '#94583e'], dân: [HONEY, BROWN, '#94583e', TERRA], học: [TEAL, SLATE, BLUE, TEAL, '#4c6472'], trong: [AMBER] };
const TOWNY = ['phố 1', 'phố 2', 'phố 3', 'phố 4', 'phố 5', 'phố 6', 'phố 7', 'phố 8', 'phố 9'];
export const MIX = {
  quý: ['phố 2', 'phố 6', 'phố 1', 'phố 7', 'kim hoàn', 'phố 4', 'phố 8', 'tiệm may', 'phố 3', 'phố 5'],
  buôn: [...TOWNY, 'tiệm thuốc', 'phố 2', 'tiệm bánh', 'phố 6', 'tiệm may', 'phố 1', 'kim hoàn', 'tạp hoá', 'hương liệu', 'cầm đồ'],
  thợ: ['nhà thợ 1', 'nhà thợ 2', 'phố 9', 'nhà thợ 3', 'phố 3', 'nhà thợ 4', 'tạp hoá', 'nhà thợ 5', 'phố 5', 'tiệm bánh'],
  dân: ['nhà thợ 1', 'nhà thợ 4', 'nhà thợ 5', 'phố 9', 'nhà thợ 2', 'tạp hoá', 'nhà thợ 3'],
  học: ['hiệu sách', 'phố 1', 'tiệm mực', 'phố 4', 'tiệm phép', 'phố 7', 'hiệu sách', 'phố 2', 'phố 8'],
};
const STREET = { quý: G.đáLát, buôn: G.cuội, thợ: G.cuộiCũ, dân: G.cuộiCũ, học: G.đáLát }, YARDS = { quý: G.vườn, buôn: G.cuộiCũ, thợ: G.đất, dân: G.đất, học: G.vườn };
/** Giếng chung của các xóm. */
const WELLS = [[-140, 118], [-74, 104], [70, 160], [104, 166], [-140, -134], [140, -140], [-190, 30], [176, 60], [-60, 192], [60, -26]];

export function makePlan(seed = 23) {
  const kit = planKit({ WORLD, NX, NZ, height, seed, sizeOf: SIZE, ringOf: (x, z) => (ringDist(1, x, z) < 0 ? 1 : ringDist(2, x, z) < 0 ? 2 : 0) }), { P, rnd, pick, spot, keep, built, none, free, solid, round, put, paint, disc, terrace, house } = kit;
  const within = (x, z) => ringDist(0, x, z) <= 0;

  // ------------------------------------------------------------ mặt đất
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = WORLD.x0 + (i + 0.5) * CELL, z = WORLD.z0 + (j + 0.5) * CELL, d = ringDist(0, x, z); let t;
    if (d > -2) t = d < 5 ? G.cuộiCũ : G.cỏ;
    else { const d1 = ringDist(1, x, z), d2 = ringDist(2, x, z); t = d1 <= 0 ? (d1 > -6 ? G.đáTrắng : G.vườn) : d2 <= 0 ? (d2 > -6 ? G.đáLát : G.vườn) : d > -8.5 || d1 < 7 || d2 < 6 ? G.cuộiCũ : YARDS[quarter(x, z)]; }
    P.ground[j * NX + i] = t;
  }
  // đường cái ngoài thành, đại lộ, đường vòng, quảng trường
  for (const [x0, z0, x1, z1] of [[-4.6, WORLD.z0, 4.6, -200], [-4.6, 200, 4.6, WORLD.z1], [150, -4.6, WORLD.x1, 4.6], [WORLD.x0, -4.6, -150, 4.6]]) paint(x0, z0, x1, z1, G.đất, (x, z) => { const d = ringDist(0, x, z); return d > 4 && min(abs(x), abs(z)) < 2 + 2.6 * max(0, 1 - (d - 4) / 24); });      // rộng ở cổng, xa dần thì thu lại cho vừa đường làng
  const road = (x0, z0, x1, z1, t) => { paint(x0, z0, x1, z1, t, (x, z) => within(x, z) && ringDist(1, x, z) > 0 && ringDist(2, x, z) > 0); keep(x0 - 0.6, z0, x1 + 0.6, z1); };
  road(-AVE, -52, AVE, 226, G.đáLát); road(-5, -232, 5, -196, G.cuội); road(-90, -200.5, 90, -194.5, G.cuội); road(-204, -5, 204, 5, G.đáLát); for (const e of [-1, 1]) road(e * SIDE - 3.4, -180, e * SIDE + 3.4, 0, G.cuội);
  disc(0, 0, PLAZA.r, G.đáTrắng); keep(-30, -26, 30, 27);
  paint(MARKET.x0, MARKET.z0, MARKET.x1, MARKET.z1, G.đáLát); keep(MARKET.x0, MARKET.z0 - 8, MARKET.x1, MARKET.z1);
  paint(YARD.x0, YARD.z0 - 4, YARD.x1, YARD.z1, G.cát); keep(YARD.x0 - 1, YARD.z0 - 4, YARD.x1 + 1, YARD.z1 + 1);
  // sân chầu, đường trong Hoàng Thành
  paint(-9, -126, 9, -64, G.đáTrắng); paint(-34, -127, 34, -112, G.đáTrắng); paint(-34, -140, 34, -126, G.đáTrắng); paint(-82, -132, 82, -124, G.đáTrắng, (x, z) => abs(x) > 34); for (const e of [-1, 1]) paint(e * 45 - 2.4, -164, e * 45 + 2.4, -76, G.đáTrắng); paint(-47, -166, 47, -161.5, G.đáTrắng); keep(-36, -126, 36, -100); keep(-10, -100, 10, -64); keep(-82, -133, 82, -123);
  // sân sách Veritas: chữ thập lối đi quanh bãi cỏ trước Archivum
  const book = (x0, z0, x1, z1) => { paint(x0, z0, x1, z1, G.đáLát, (x, z) => ringDist(2, x, z) < 0); keep(x0 - 0.4, z0, x1 + 0.4, z1); };
  book(60, 68.5, 160, 75.5); book(108.5, 74, 115.5, 128); book(108.5, 16, 115.5, 40); book(100, 24, 124, 30); book(91, 26, 95, 72); book(131, 26, 134.6, 72); book(92, 57, 132, 69); disc(112, 78, 9.5, G.đáLát); keep(100, 66, 124, 90);
  // quanh chân cổng phải thoáng
  for (const g of Object.keys(RINGS[1].gates)) { const [gx, gz] = gatePos(1, g), [dx, dz] = DIRS[g], L = RAMP.from + RAMP.len + 5, w = 9; keep(min(gx, gx + dx * L) - (dx ? 0 : w), min(gz, gz + dz * L) - (dz ? 0 : w), max(gx, gx + dx * L) + (dx ? 0 : w), max(gz, gz + dz * L) + (dz ? 0 : w)); }
  for (const r of [0, 2]) for (const g of Object.keys(RINGS[r].gates)) { const [gx, gz] = gatePos(r, g), n = r ? 11 : 14, w = r ? 10.4 : 13, [dx] = DIRS[g]; keep(gx - (dx ? n : w), gz - (dx ? w : n), gx + (dx ? n : w), gz + (dx ? w : n)); }
  { const [gx, gz] = gatePos(2, 'W'); road(30, gz - 3.4, gx, gz + 3.4, G.đáLát); road(6, gz - 3.4, 30, gz + 3.4, G.đáLát); const [sx, sz] = gatePos(2, 'S'); road(sx - 3.4, sz, sx + 3.4, 196, G.cuội); }   // phố sách từ đại lộ vào Veritas

  // ------------------------------------------------------------ tường thành
  P.gates = [];
  RINGS.forEach((R, r) => {
    const { V, kind } = R, K = KIND[kind], y = R.base, N = V.length, stump = R.high + (r === 1 ? 0.15 : 0.75);
    V.forEach((p, i) => {
      const q = V[(i + 1) % N], dx = q[0] - p[0], dz = q[1] - p[1], L = hypot(dx, dz), ux = dx / L, uz = dz / L, nx = uz, nz = -ux, ry = atan2(nx, nz);
      const g = abs(nx) > 0.99 ? (nx > 0 ? 'E' : 'W') : abs(nz) > 0.99 ? (nz > 0 ? 'S' : 'N') : null, has = g && R.gates[g];
      const run = (t0, t1) => {
        const n = max(1, near((t1 - t0) / SEG)), l = (t1 - t0) / n;
        for (let k = 0; k < n; k++) { const t = t0 + (k + 0.5) * l; P.items.push({ id: `tường ${kind} ${k % 4 === 2 ? 1 : (k * 7 + i) % 5 === 1 ? 2 : 0}`, x: p[0] + ux * t, z: p[1] + uz * t, y, ry, sx: l / SEG, wall: r, block: { wall: 1, wide: 1, stay: abs(nx) > 0.93, hw: (abs(ux) * l + abs(nx) * (K.T + 0.7)) / 2, hd: (abs(uz) * l + abs(nz) * (K.T + 0.7)) / 2, low: (nz > 0.1 ? stump : R.low + 0.75) - y } }); }
        solid(p[0] + (ux * (t0 + t1)) / 2, p[1] + (uz * (t0 + t1)) / 2, (t1 - t0) / 2 + 0.2, K.T / 2 + 0.45, -atan2(uz, ux), K.H);
        const m = near((t1 - t0) / 34); for (let k = 1; k < m; k++) tower(p[0] + ux * (t0 + ((t1 - t0) * k) / m), p[1] + uz * (t0 + ((t1 - t0) * k) / m));
      };
      if (!has) { run(0, L); return; }
      run(0, L / 2 - GATE.half); run(L / 2 + GATE.half, L);
      const [gx, gz] = gatePos(r, g), ew = abs(nx) > 0.5;
      P.items.push({ id: `cổng ${r}${g}`, x: gx, z: gz, y: R.high, ry, roof: R.roof, wall: r, block: { wall: 1, hw: ew ? 6 : GATE.half, hd: ew ? GATE.half : 6, low: 0.7 } }); P.gates.push({ r, g, x: gx, z: gz, name: R.gates[g], text: R.gates[g], nx, nz, kind });
      for (const e of [-1, 1]) { const m = (GATE.pass + GATE.half) / 2; solid(gx + ux * e * m, gz + uz * e * m, (GATE.half - GATE.pass) / 2, GATE.deep / 2 + 0.2, ry, 10); for (const f of [-1, 1]) round(gx + ux * e * 6.1 + nx * f * 2.8, gz + uz * e * 6.1 + nz * f * 2.8, 3); }
    });
    function tower(x, z) { P.items.push({ id: `tháp ${kind}`, x, z, y, ry: 0, roof: R.roof, wall: r, block: { wall: 1, hw: K.R + 0.9, hd: K.R + 0.9, low: (z > (R.cz ?? 0) ? stump : R.low + 0.75) - y } }); round(x, z, K.R + 0.5); }
    V.forEach(([x, z]) => tower(x, z));
    P.wallPaths.push({ pts: V, y: y + K.H + 0.12 });
    if (r === 1) for (const g of Object.keys(R.gates)) {
      const [gx, gz] = gatePos(1, g), [dx, dz] = DIRS[g], side = dx ? 4.5 : 5, far = RAMP.from + RAMP.len;
      for (const e of [-1, 1]) { const x = gx + dx * far + (dx ? 0 : e * side), z = gz + dz * far + (dz ? 0 : e * side); P.items.push({ id: 'dốc trong', x, z, y: 0, ry: atan2(dz, -dx) }); solid(x - (dx * RAMP.len) / 2, z - (dz * RAMP.len) / 2, dx ? RAMP.len / 2 : 0.5, dx ? 0.5 : RAMP.len / 2); }
      paint(min(gx, gx + dx * far) - (dx ? 0 : 5), min(gz, gz + dz * far) - (dz ? 0 : 5), max(gx, gx + dx * far) + (dx ? 0 : 5), max(gz, gz + dz * far) + (dz ? 0 : 5), G.đáTrắng);
    }
  });

  // ------------------------------------------------------------ công trình
  for (const [id, x, front, o = {}] of PLACED) {
    const [w, d] = SIZE(id), f = o.front ?? 6, zone = zoneOf(x, front), h = house(id, x, front, { ...o, mark: true, zone, tint: o.tint ?? '#efe0bc' });
    keep(x - w / 2 - 1.2, front - d - 1.6, x + w / 2 + 1.2, front + f);
    paint(x - w / 2 - 1, front - d - 1, x + w / 2 + 1, front + min(f, 8), h.ring === 1 ? G.đáTrắng : h.ring === 2 || hypot(x, front) < 100 ? G.đáLát : G.cuội, (a, b) => ringDist(0, a, b) < -2);
    P.marks.push(h);
  }
  // giảng đài và đình Elf để hở, vật cản đặt riêng
  { const s = P.marks.find((h) => h.id === 'giảng đài'), z0 = s.z + 0.6; for (let i = 0; i < 9; i++) { const a = PI * 0.06 + ((i + 0.5) / 9) * PI * 0.88; if (i !== 4) round(s.x + cos(a) * 5.6, z0 - sin(a) * 5.6, 2); else for (const e of [-1, 1]) round(s.x + e * 1.5, z0 - 5.8, 0.8); } solid(s.x, s.z + 2.3, 0.6, 0.4); for (const [dx, dz, dir] of [[-3, -1.6, 7], [3, -1.6, 1], [-1.6, -2.4, 0], [1.6, -2.4, 0], [0, -1.2, 0]]) spot('nghe giảng', s.x + dx * 0.9, s.z + dz * 0.8 + 1.2, { dir }); spot('giảng', s.x + 1.3, s.z + 3, { dir: 4 }); }
  { const s = P.marks.find((h) => h.id === 'đình elf'); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 8; round(s.x + sin(a) * 4.1, s.z + cos(a) * 4.1, 0.3); } round(s.x, s.z, 1.8); }
  put('cửa hầm cấm', 134.4, 55, { block: { hw: 2.6, hd: 1.2, low: 0.3 } }, [2.7, 1.5]); keep(130, 51, 139, 62); paint(130, 54, 139, 62, G.đáRêu); spot('gác hầm', 132.4, 58, { dir: 0 }); spot('gác hầm', 136.4, 58, { dir: 0 });
  // Khải Hoàn Môn bắc ngang đại lộ
  put('khải hoàn môn', 0, 150, { block: { wall: 1, hw: 10.2, hd: 3, low: 0.7 } }); for (const e of [-1, 1]) for (const [a, b] of [[3.3, 5], [8.4, 10.3]]) solid(e * (a + b) / 2, 150, (b - a) / 2, 3.1, 0, 10); paint(-11, 144, 11, 156, G.đáTrắng); keep(-12, 143, 12, 157); P.gates.push({ r: 9, g: 'S', x: 0, z: 150, name: 'Khải Hoàn Môn', text: '', nx: 0, nz: 1, kind: 'dương' });
  for (const [x, z] of WELLS) keep(x - 4.5, z - 3.5, x + 4.5, z + 7);

  // ------------------------------------------------------------ dãy phố liền vách
  TERRACES.forEach((t) => terrace(t));
  const arches = [], corners = (x0, z0, x1, z1, f) => f(x0, z0) && f(x1, z0) && f(x0, z1) && f(x1, z1);
  const band = (zone) => (zone === 'học' ? (...q) => corners(...q, (x, z) => ringDist(2, x, z) < -7.4) : (x0, z0, x1, z1) => corners(x0, z0, x1, z1, (x, z) => ringDist(0, x, z) < -9.2 && ringDist(1, x, z) > 7 && ringDist(2, x, z) > 6.4) && quarter((x0 + x1) / 2, (z0 + z1) / 2) === zone);
  const cross = (zone) => (zone === 'học' ? [] : LANES);
  for (const zone of ['học', 'quý', 'buôn', 'thợ', 'dân']) {
    const ok = band(zone), step = PITCH[zone], lanes = cross(zone), mix = MIX[zone], [a0, a1, z0] = zone === 'học' ? [62, 162, 26] : [-200, 200, -225]; let last = '';
    for (let z = z0; z < 226; z += step) {
      let x = a0; const row = [];
      paint(a0, z + 0.1, a1, z + 5, STREET[zone], (a, b) => ok(a, b, a, b) && free(a - 0.1, b - 0.1, a + 0.1, b + 0.1));
      while (x < a1) {
        const from = floor(rnd() * mix.length), id = mix.map((_, i) => mix[(from + i) % mix.length]).find((q) => { const [w, d] = SIZE(q); return q !== last && ok(x, z - d, x + w, z + 1) && none(built, x + 0.3, z - d + 0.2, x + w - 0.3, z + 1.8) && free(x, z - d, x + w, z + 0.5) && !lanes.some((l) => x < l + 1.9 && x + w > l - 1.9); });
        if (!id) { x += 0.25; continue; }
        const [w, d] = SIZE(id), x1 = x + w; last = id; row.push([x, x1]);
        house(id, x + w / 2, z, { zone, tint: pick(WALLWASH[zone]), roof: pick(ROOFS[zone]) }); yard(zone, x, x1, z, d, lanes); x = x1 - 0.04;
      }
      pavement(zone, row, z, lanes);
    }
    for (const l of lanes) paint(l - 1.8, -225, l + 1.8, 225, STREET[zone], (a, b) => ok(a, b, a, b) && free(a - 0.1, b - 0.1, a + 0.1, b + 0.1));
  }
  /** Vỉa hè có gờ trước mỗi dãy, nhà vòm hoặc dây cờ bắc qua hẻm. */
  function pavement(zone, row, z, lanes) {
    const runs = []; for (const [a, b] of row) { const l = runs[runs.length - 1]; if (l && a - l[1] < 1.9) l[1] = b; else runs.push([a, b]); }
    const inner = (x, y) => free(x - 0.3, y - 0.3, x + 0.3, y + 0.3) && !lanes.some((l) => abs(l - x) < 1.5), stone = zone === 'dân' || zone === 'thợ' ? G.cuội : G.đáLát;
    for (const [a, b] of runs) {
      if (b - a < 3) continue;
      const x0 = a - 0.25, x1 = b + 0.25, k = z + 1.85, n = max(1, near((x1 - x0 - 1.8) / 2)), l = (x1 - x0 - 1.8) / n; paint(x0, z - 0.4, x1, k, zone === 'quý' ? G.đáTrắng : stone, inner);
      for (let i = 0; i < n; i++) { const x = x0 + 0.9 + (i + 0.5) * l; if (!inner(x, k)) continue; P.items.push({ id: 'gờ hè', x, z: k, y: height(x, k), ry: 0, sx: l / 2 }); if (i % 5 === 2) P.items.push({ id: 'nắp cống', x, z: k + 0.45, y: height(x, k + 0.45), ry: 0 }); }
      for (const [x, ry] of [[x0, 0], [x1, HALF]]) if (inner(x + (ry ? -1 : 1), k)) P.items.push({ id: 'gờ góc', x: x + (ry ? -0.9 : 0.9), z: k - 0.9, y: height(x, k), ry });
    }
    for (const l of lanes) {
      const L = runs.find((q) => q[1] < l && q[1] > l - 3.2), R = runs.find((q) => q[0] > l && q[0] < l + 3.2); if (!L || !R || !free(l - 2, z - 4.5, l + 2, z + 1)) continue;
      const w = R[0] - L[1], x = (R[0] + L[1]) / 2;
      if (rnd() < 0.42) { P.items.push({ id: 'nhà vòm', block: { hw: w / 2, hd: 2, low: -9, wide: 1 }, x, z: z - 2.2, y: height(x, z), ry: 0, sx: w / 4, tint: pick(WALLWASH[zone]), roof: pick(ROOFS[zone]) }); for (const e of [-1, 1]) solid(x + e * (w / 2 - 0.17), z - 2.2, 0.17, 1.7, 0, 5); arches.push([l, z]); } else if (rnd() < 0.6) P.items.push({ id: 'cờ ngang', x, z: z - 0.4, y: height(x, z), ry: 0, sx: w / 4 });
    }
  }
  /** Sân sau và đồ trước cửa của một căn. */
  function yard(zone, x0, x1, z, d, lanes) {
    const xm = (x0 + x1) / 2, back = z - d, bz = back - 1, r = rnd(), at = () => x0 + 0.6 + rnd() * (x1 - x0 - 1.2), rich = zone === 'quý' || zone === 'học' || zone === 'buôn';
    const prop = (id, x, y, body) => { if (free(x - 1, y - 0.8, x + 1, y + 0.8) && !lanes.some((l) => abs(l - x) < 3.2)) put(id, x, y, {}, body); };
    if (rich) { paint(x0, back - 1.2, x1, back - 0.1, G.vườn, (a, b) => free(a - 0.1, b - 0.1, a + 0.1, b + 0.1) && !lanes.some((l) => abs(l - a) < 2)); if (r < 0.36) prop(pick(zone === 'học' ? ['liễu tím', 'cây dương'] : ['cây dương', 'cây quả', 'cây sồi']), at(), bz, 0.3); else if (r < 0.56) prop('giậu', xm, back - 0.6, [1.5, 0.3]); if (rnd() < 0.24) prop(pick(['bồn hoa', 'ghế', 'cây cảnh']), x1 - 1.1, z + 0.75, 0.55); return; }
    if (r < 0.2) prop('cây sồi', at(), bz - 0.3, 0.35); else if (r < 0.34) prop('dây phơi', xm, bz - 0.4, 0); else if (r < 0.46) prop('đống củi', at(), bz, 0.6); else if (r < 0.76) prop('cây quả', at(), bz - 0.4, 0.3);
    if (rnd() < 0.2) prop(pick(['chồng thùng', 'chồng hòm', 'cỏ khô']), x1 - 0.9, z + 0.7, 0.6);
  }

  // ------------------------------------------------------------ đèn
  const lamp = (x, z) => { put('đèn đường', x, z, {}, 0.2); P.lamps.push([x, z, height(x, z) + 3.2, 4.4]); };
  const gated = (x, z, r) => P.gates.some((g) => hypot(g.x - x, g.z - z) < r);
  for (let t = 38; t <= 214; t += 14) for (const e of [-1, 1]) if (!(t > 82 && t < 128) && !gated(e * 6.4, t, 13) && !(e > 0 && abs(t - 72) < 6)) lamp(e * 6.4, t);
  for (let t = 40; t <= 190; t += 14) for (const e of [-1, 1]) for (const f of [-1, 1]) if (abs(t - SIDE) > 5 && abs(t - 112) > 5) lamp(e * t, f * 5.4);
  for (const e of [-1, 1]) for (let z = -170; z < -10; z += 20) if (abs(z + 128) > 14) lamp(e * (SIDE + 3.9), z);
  for (const l of LANES) for (let z = -210; z < 214; z += 24) { if (ringDist(0, l + 1.5, z) > -10 || ringDist(1, l, z) < 8 || ringDist(2, l, z) < 8 || !free(l - 1, z - 1, l + 2.2, z + 1) || !none(built, l + 0.6, z - 0.8, l + 2.4, z + 0.8) || arches.some(([a, b]) => a === l && z > b - 5 && z < b + 1)) continue; lamp(l + 1.55, z); }

  // ------------------------------------------------------------ Quảng Trường Mặt Trời
  P.items.push({ id: 'khảm sàn', x: 0, z: 0, y: 0, ry: 0 }); put('đài nhật quỹ', 0, 0, { block: { stay: 1, hw: 6, hd: 6, low: 0 } }, 7.8);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2 + PI / 12, x = sin(a) * 25.5, z = cos(a) * 25.5; if (abs(x) < 8 || abs(z) < 7) continue; put(i % 2 ? 'tượng công thần 0' : 'tượng công thần 1', x, z, {}, 1.1); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2 + PI / 16, x = sin(a) * 20, z = cos(a) * 20; if (abs(x) < 7 || abs(z) < 6) { if (abs(z) >= 6 || abs(x) >= 7) lamp(sin(a) * 28.6, cos(a) * 28.6); continue; } put('luống hoa dài', x, z, { ry: abs(x) > abs(z) ? HALF : 0, s: 0.9 }, [2.4, 0.65]); }
  for (const [x, z] of [[-14, 6.8], [14, 6.8], [-14, -6.8], [14, -6.8]]) { put('ghế', x, z, {}, [0.8, 0.3]); spot('ghế', x, z + 0.5, { dir: 0 }); }
  for (const e of [-1, 1]) for (const z of [-34, -42]) put('cờ mặt trời', e * 7.4, z, {}, 0.4); for (const z of [58, 86.5, 136, 164, 192]) for (const e of [-1, 1]) put('cờ mặt trời', e * 7.6, z, {}, 0.4);
  for (const [x, z] of [[-10, 10], [10, 10], [-11, -9], [12, -8], [-20, 3], [20, 3], [-4, 14], [5, 16], [-26, 8], [26, -6], [0, 22], [-40, 4], [42, 3]]) spot('dạo giữa', x, z);
  // ------------------------------------------------------------ Chợ Mặt Trời
  put('đài phun', 0, 105, { s: 1.5 }, 3.1);
  const STALLS = ['sạp rau', 'sạp vải', 'sạp bánh', 'sạp vũ khí', 'sạp rau', 'lều bói', 'sạp bánh'];
  [92, 100, 108, 116].forEach((z, j) => { for (const [i, dx] of [-22.4, -17.8, -13.2, 13.2, 17.8, 22.4].entries()) { put(STALLS[(j * 6 + i * 5 + j) % 7], dx, z, {}, [1.5, 0.7]); spot('sạp', dx, z - 1.15, { dir: 0 }); spot('chợ', dx + 0.6, z + 1.5, { dir: 4 }); } });
  for (const z of [89, 121]) { put('dây cờ', 0, z); for (const e of [-1, 1]) lamp(e * 9, z); } put('bảng tin', -8.4, 92, {}, [1, 0.2]); spot('đọc tin', -8.4, 93.2, { dir: 4 });
  for (const e of [-1, 1]) for (const z of [101, 110]) { put('ghế', e * 8, z, {}, [0.8, 0.3]); spot('ghế', e * 8, z + 0.5, { dir: 0 }); put('bồn hoa', e * 9.8, z, {}, [0.9, 0.35]); }
  for (const [x, z] of [[-4, 109.5], [4, 109.5], [-5, 103], [5.4, 104], [-9, 114], [9, 114], [-3, 97], [3.4, 96]]) spot('dạo chợ', x, z);
  for (const [x, z] of [[-42, 107], [-38, 107], [-34, 107]]) spot('sạp', x, z, { dir: 0 });
  // ------------------------------------------------------------ Hoàng Thành
  const F = (x, z) => height(x, z);
  for (const e of [-1, 1]) {
    for (const z of [-118, -108, -98, -88, -78]) { put('cờ mặt trời', e * 10, z, {}, 0.4); if (z > -110) { put('cây cảnh', e * 10, z + 5, {}, 0.5); P.lamps.push([e * 10, z, F(10, z) + 3, 4]); } }
    put('đài phun', e * 22, -114, { s: 1.15 }, 2.4); put('tượng công thần 1', e * 9.6, -122.6, {}, 1.1); put('tượng hiệp sĩ', e * 30, -121, {}, 0.7); for (const x of [16, 28]) lamp(e * x, -122);
    for (const x of [17, 25, 33]) for (const z of [-100, -91, -82]) { put('ô vườn', e * x, z, {}, [2.45, 2.45]); } put('chòi nghỉ', e * 25, -73.5, {}, 0); for (const z of [-96, -86, -78]) put('anh đào', e * 40.4, z, {}, 0.5);
    for (let i = 0; i < 5; i++) put('giậu', e * (15 + i * 3.1), -104.4, {}, [1.5, 0.3]); for (const x of [14, 26, 38]) { put('anh đào', e * x, -170, {}, 0.5); put('luống hoa dài', e * (x + 5), -170.6, {}, [2.6, 0.7]); } put('giàn leo', e * 52, -172); lamp(e * 48.6, -150); lamp(e * 48.6, -98);
  }
  put('đài phun', 0, -174, { s: 1.2 }, 2.5); for (const x of [-7, 7]) { put('ghế', x, -173, {}, [0.8, 0.3]); spot('dạo trong', x, -172); }
  for (const [x, z] of [[-7, -118], [7, -118], [-6, -104], [6, -104], [0, -110], [-21, -95], [21, -95], [-29, -86], [29, -86], [0, -82], [-45, -120], [45, -120], [-45, -158], [45, -158], [-16, -163.6], [18, -163.6], [-64, -128], [64, -128]]) spot('dạo trong', x, z);
  // ------------------------------------------------------------ Học Thành Veritas
  put('thầy vô danh', 112, 80, {}, 2.1); for (const e of [-1, 1]) { put('ghế', 112 + e * 5.6, 78, {}, [0.8, 0.3]); spot('ghế sách', 112 + e * 5.6, 78.5, { dir: 0 }); put('cờ cú mèo', 112 + e * 9.8, 68, {}, 0.4); put('cờ cú mèo', 112 + e * 5, 34, {}, 0.4); put('luống hoa', 112 + e * 6, 83.6, {}, [1.5, 0.7]); lamp(112 + e * 4.4, 92); lamp(112 + e * 4.4, 110); lamp(112 + e * 19, 77); lamp(112 + e * 34, 77); lamp(112 + e * 8, 22.6); put('liễu tím', 112 + e * 13.5, 86, {}, 0.5); }
  for (const [x, z] of [[104, 72], [120, 72], [96, 64], [128, 64], [74, 72], [150, 72], [112, 96], [112, 118], [93, 45], [133, 45], [104, 27], [120, 27], [106, 80], [118, 86]]) spot('dạo học', x, z);
  for (const [x, z] of [[100, 81], [124, 81], [103, 88], [121, 90]]) spot('đọc sách', x, z, { dir: 0 });
  // phố sách từ đại lộ vào Cổng Veritas
  for (const x of [14, 26, 38, 50]) for (const e of [-1, 1]) { if (x !== 26) lamp(x, 72 + e * 4); }
  for (const [x, dz] of [[20, 1], [32, 1], [44, 1]]) { put('hòm sách', x, 75.6, {}, [0.6, 0.35]); spot('bán sách', x + 1.3, 75.3, { dir: 4 }); }
  // ------------------------------------------------------------ Trại Thiết Vệ
  for (let x = YARD.x0 + 1.9; x < YARD.x1; x += 3.95) for (const z of [YARD.z1 + 0.6]) if (abs(x + 151) > 3.2) put('rào sắt', x, z, { sx: 1 }, [2, 0.15]);
  for (let i = 0; i < 6; i++) { const x = -172 + i * 5; put('hình nộm', x, 30, {}, 0.45); spot('tập kiếm', x, 31.4, { dir: 4 }); } for (let i = 0; i < 4; i++) { const x = -139 + i * 3.4; put('bia bắn', x, 28, {}, 0.5); spot('tập bắn', x, 39.5, { dir: 4 }); } for (const x of [-174, -147, -127.6]) put('giá giáo', x, 25.4, {}, [1.2, 0.4]);
  for (let i = 0; i < 12; i++) spot('hàng quân', -170 + (i % 6) * 2.3, 37 + floor(i / 6) * 2.6, { dir: 0 }); spot('đội trưởng', -164, 42.6, { dir: 4 }); for (const x of [-176.6, -125.4]) put('cờ mặt trời', x, 35, {}, 0.4); put('chậu lửa', -148, 24.6, {}, 0.4); P.lamps.push([-148, 24.6, 1.5, 4]);
  // ------------------------------------------------------------ giếng các xóm
  for (const [x, z] of WELLS) { if (ringDist(0, x, z) > -10) continue; put('giếng mái', x, z, {}, 0.9); for (const [dx, dz, dir] of [[1.5, 0.5, 2], [-1.5, 0.5, 6], [0.4, 1.7, 4], [-1.1, 2.2, 5]]) spot('giếng', x + dx, z + dz, { dir }); spot('dạo ngoài', x, z + 3); }

  // ------------------------------------------------------------ ngoài thành: ruộng lúa vàng, vườn cây, cối xay
  const farm = (x, z) => sin(x * 0.045 + 1) + sin(z * 0.05 + x * 0.02) > -0.5;
  for (let x = -262; x <= 262; x += 5.2) for (let z = -290; z <= 290; z += 5.2) {
    const d = min(ringDist(0, x - 2.6, z - 2.6), ringDist(0, x + 2.6, z + 2.6), ringDist(0, x + 2.6, z - 2.6), ringDist(0, x - 2.6, z + 2.6)); if (d < 9 || abs(x) < 8.5 || abs(z) < 8.5 || !farm(x, z) || (near(x / 5.2) % 6 === 0) || near(z / 5.2) % 8 === 0) continue;
    put('ruộng lúa', x, z); paint(x - 2.6, z - 2.6, x + 2.6, z + 2.6, G.ruộng);
  }
  for (const [x, z] of [[-150, 222], [150, 222], [-186, -190], [206, -128], [60, 262]]) { const it = put('cối xay gió', x, z, { block: { hw: 3.6, hd: 3.6, low: 0.4 } }, 3); disc(x, z, 6.5, G.đất); P.items = P.items.filter((q) => q === it || q.id !== 'ruộng lúa' || hypot(q.x - x, q.z - z) > 8.5); }
  for (let i = 0; i < 1900; i++) { const x = (rnd() - 0.5) * 760, z = (rnd() - 0.5) * 820, d = ringDist(0, x, z); if (d < 8 || abs(x) < 9 || abs(z) < 9) continue; const gone = x < WORLD.x0 || x > WORLD.x1 || z < WORLD.z0 || z > WORLD.z1; if (!gone && P.ground[floor((z - WORLD.z0) / CELL) * NX + floor((x - WORLD.x0) / CELL)] !== G.cỏ) continue; const id = pick(gone ? ['cây sồi', 'cây thông to', 'cây dương', 'cây sồi', 'cây thông'] : ['cây sồi', 'cây dương', 'bụi', 'khóm cỏ', 'khóm cỏ', 'cây quả']); if (!gone && P.items.length && P.solids.some((q) => q.r && hypot(q.x - x, q.z - z) < q.r + 1)) continue; put(id, x, z, { s: 0.85 + rnd() * 0.4 }, id === 'bụi' || id === 'khóm cỏ' ? 0 : 0.4); }
  for (let i = 0; i < 6; i++) spot('ruộng', [-216, -222, 218, 226, 212, -228][i], [-30, 34, 30, -36, 52, -58][i], { dir: 6 });

  for (const [x, z] of P.stairLamps) if (!P.solids.some((q) => q.r && hypot(q.x - x, q.z - z) < q.r + 0.5)) lamp(x, z);
  dress(P, { WORLD, NX, NZ, ringDist, zoneOf, put, paint, disc, round, house, sizeOf: SIZE, LANES, TERRACES, MIX, WALLWASH, ROOFS, STREET, PLAZA, MARKET, YARD, SIDE, AVE });
  for (const h of P.marks) { const y = height(h.x, h.front + 1), blue = h.id === 'tháp pháp sư' || h.id === 'đình elf'; for (const e of h.w > 12 ? [-1, 1] : [0]) P.lamps.push([h.x + e * h.w * 0.3, h.front + 1.3, y + 2.7, 5, blue ? '#7ab8ff' : '#ffae5a', 1]); }
  P.gates = P.gates.filter((g) => g.r !== 9);
  kit.shade();
  return P;
}
