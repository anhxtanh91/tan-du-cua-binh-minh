// Mặt bằng thành Aethelport: ba vòng tường tám cạnh, bốn cổng, ba khu dân cư, cảng phía tây. Chỉ là số liệu, không dựng hình:
// render.js đặt vật, ground.js trải mặt đất, crowd.js cho dân đi lại đều đọc từ đây. x sang đông, z xuống nam, mét.
import { dress } from './garden.js';
import { HOMES, SHOPS } from './homes.js';
import { stock } from './port.js';
import { LANDMARKS } from './landmarks.js';
import { SHANTY } from './slum.js';
import { GATE, KIND, SEG } from './walls.js';

export const CX = 22.5;                      // trục bắc nam của thành
export const SEA = 1.2;                      // mặt nước thấp hơn mặt phố
export const WORLD = { x0: -330, x1: 270, z0: -270, z1: 270 };
/** Vòng tường: nửa rộng a, nửa sâu b, vát góc c; low/high: cao độ đất ngoài và trong; hai vòng trong nằm trên nền đắp cao. */
export const RINGS = [
  { kind: 'ngoài', a: 182.5, b: 212, c: 60, low: 0, high: 0, base: 0, gates: { N: 'Cổng Bắc', E: 'Cổng Đông', S: 'Cổng Nam', W: 'Cổng Cảng' } },
  { kind: 'giữa', a: 112.5, b: 118, c: 38, low: 0, high: 2.4, base: 1, gates: { N: 'Cổng Học Giả', E: 'Cổng Thợ Cả', S: 'Cổng Chợ', W: 'Cổng Bạc' } },
  { kind: 'trong', a: 58.5, b: 60, c: 20, low: 2.4, high: 5.2, base: 3.4, gates: { E: 'Cổng Hoa Hồng', S: 'Cổng Vua', W: 'Cổng Bách Hợp' } },
];
export const RAMP = { from: 4.5, len: 12, half: 4.5 };
const D = Math.SQRT1_2, HALF = Math.PI / 2;
/** Khoảng cách có dấu tới vòng tường r: âm là bên trong. */
export const ringDist = (r, x, z) => { const { a, b, c } = RINGS[r], u = Math.abs(x - CX), v = Math.abs(z); return Math.max(u - a, v - b, (u + v - (a + b - c)) * D); };
export const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
const gatePos = (r, d) => [CX + DIRS[d][0] * RINGS[r].a, DIRS[d][1] * RINGS[r].b];

/** Mép nước: cầu cảng thẳng ở giữa, bãi cát lượn hai đầu. */
export const QUAY = { x: -212, z: 150 };
const MOAT = -156;                           // hào dừng trước bãi biển, đầu hào xây tường chắn
export const coast = (z) => (Math.abs(z) <= QUAY.z ? QUAY.x : -183 + 4 * Math.sin(z * 0.06) + 3 * Math.sin(z * 0.17 + 1));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Các bến đá nhô ra biển: [z, dài]. */
export const PIERS = [[-128, 48], [-84, 64], [-40, 64], [8, 80], [52, 64], [96, 48]];
const onPier = (x, z) => PIERS.some(([pz, len]) => Math.abs(z - pz) < 2.9 && x > QUAY.x - len + 0.2 && x <= QUAY.x + 0.5);

/** Hẻm dọc cắt ngang các dãy phố, đối xứng qua đại lộ. */
const LANES = [0, 1, 2, 3, 4, 5].flatMap((k) => [CX + 30 + k * 31, CX - 30 - k * 31]);
/**
 * Thềm phố: mảng đất rộng nâng cao h mét, quanh có tường kè, lên xuống bằng bậc thang khoét vào mép.
 * Mép bắc trồng cây kín vì đứng dưới chân nó sẽ bị khuất. east/west: z của bậc bên hông; south: x và nửa rộng của bậc riêng.
 */
export const TERRACES = [
  { x0: 42.5, z0: 141, x1: 126.5, z1: 184, h: 1.6, side: 'thợ' }, { x0: 46.5, z0: 144, x1: 77, z1: 163, h: 1.6, side: 'thợ', flat: 1 },
  { x0: -81.5, z0: 141, x1: 2.5, z1: 184, h: 1.6, side: 'cảng' }, { x0: -62, z0: 144, x1: -24, z1: 163, h: 1.6, side: 'cảng', flat: 1 },
  { x0: -81.5, z0: -186, x1: 2.5, z1: -138, h: 1.6, side: 'thợ' }, { x0: -60, z0: -183, x1: -20, z1: -161, h: 1.6, side: 'thợ', flat: 1 },
  { x0: 42.5, z0: -186, x1: 126.5, z1: -138, h: 1.6, side: 'đông' }, { x0: 51, z0: -183, x1: 96, z1: -161, h: 1.6, side: 'đông', flat: 1 },
  { x0: 149, z0: 46, x1: 188, z1: 112, h: 1.6, side: 'thợ' }, { x0: 149, z0: -116, x1: 188, z1: -78, h: 1.6, side: 'đông' },
  { x0: -30, z0: -104, x1: 6, z1: -65, h: 1.4, side: 'giữa', south: [[-15.5, 4]] }, { x0: 38, z0: -104, x1: 92, z1: -79, h: 1.4, side: 'giữa', south: [[60.5, 4]] },
  { x0: CX - 27, z0: -50, x1: CX + 27, z1: -21, h: 1.4, side: 'trong', south: [[CX, 5.4]] },
];
const PITCHES = { cảng: 10.8, thợ: 10.8, đông: 12.6, giữa: 11 };
for (const t of TERRACES) {
  const L = t.h * 2, step = PITCHES[t.side], mid = (t.z0 + t.z1) / 2;
  t.steps = (t.south ?? LANES.filter((l) => l > t.x0 + 3 && l < t.x1 - 3).map((l) => [l, 1.8])).map(([x, w]) => ({ x0: x - w, x1: x + w, z0: t.z1 - L, z1: t.z1, w, L, dir: 'S' }));
  // bậc hai bên hông nối vào mặt đường của dãy phố nằm giữa thềm
  if (!t.south && !t.flat) { const z = -205 + Math.round((mid + 205) / step) * step + 3; for (const e of [-1, 1]) t.steps.push({ x0: e < 0 ? t.x0 : t.x1 - L, x1: e < 0 ? t.x0 + L : t.x1, z0: z - 1.7, z1: z + 1.7, w: 1.7, L, dir: e < 0 ? 'W' : 'E' }); }
}
const inside = (q, x, z) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1;
const raised = (x, z) => {
  let y = 0;
  for (const t of TERRACES) if (inside(t, x, z)) { const q = t.steps.find((q) => inside(q, x, z)); y += q ? t.h * Math.min(1, (q.dir === 'S' ? q.z1 - z : q.dir === 'E' ? q.x1 - x : x - q.x0) / q.L) : t.h; }
  return y;
};

/** Độ cao mặt đường. */
export const height = (x, z) => level(x, z) + raised(x, z);
function level(x, z) {
  if (x < QUAY.x + 0.6 && onPier(x, z)) return 0;
  const d0 = ringDist(0, x, z);
  if (d0 > 0) {
    if (Math.abs(z) > QUAY.z) { const q = coast(z) - x; if (q > -5) return -smooth(-5, 7, q) * 2.4; }
    return 0;
  }
  for (let r = 2; r >= 1; r--) {
    const R = RINGS[r], d = ringDist(r, x, z);
    if (d <= 0) return R.high;
    if (d < RAMP.from + RAMP.len) for (const g of Object.keys(R.gates)) {
      const [gx, gz] = gatePos(r, g), [dx, dz] = DIRS[g], t = (x - gx) * dx + (z - gz) * dz, s = Math.abs(dx ? z - gz : x - gx);
      if (t >= -1 && t < RAMP.from + RAMP.len && s <= (t < RAMP.from ? 9.4 : RAMP.half + 0.01)) return t < RAMP.from ? R.high : R.high + ((R.low - R.high) * (t - RAMP.from)) / RAMP.len;
    }
  }
  return 0;
}

/** Loại mặt đất, dùng chung cho hình vẽ, giá đi lại của dân và bản đồ. */
export const G = { nước: 0, cỏ: 1, đất: 2, bùn: 3, cuộiCũ: 4, cuội: 5, đáLát: 6, đáTrắng: 7, vườn: 8, cát: 9, ruộng: 10, lát: 11 };
export const CELL = 0.5;
export const NX = (WORLD.x1 - WORLD.x0) / CELL, NZ = (WORLD.z1 - WORLD.z0) / CELL;

/** Khu phố theo toạ độ, để hiện tên khi Kael bước vào. */
export function district(x, z) {
  if (ringDist(0, x, z) > 0) return x < -158 && Math.abs(z) < QUAY.z + 6 ? 'Cảng Aethelport' : 'Ngoài thành Aethelport';
  if (ringDist(2, x, z) <= 0) return 'Hoàng Thành';
  if (ringDist(1, x, z) <= 0) return z > 56 ? 'Quảng Trường Chợ Lớn' : z < -56 ? 'Phố Học Giả' : x < CX ? 'Phố Ngân Hàng' : 'Phố Thợ Cả';
  const s = quarter(x, z);
  return { ổ: 'Khu Ổ Chuột', cảng: 'Phố Bến Tàu', thợ: 'Khu Thợ Thuyền', đông: 'Xóm Chợ Đông' }[s];
}
/** Các khu vòng ngoài đan vào nhau: mỗi điểm thuộc về hạt gần nhất, ranh giới lượn sóng; càng sát vòng giữa càng là phố thợ. */
const SEEDS = [
  ['cảng', -134, -22], ['cảng', -132, 34], ['cảng', -124, 92], ['cảng', -76, 134], ['cảng', -30, 186], ['cảng', -112, 158], ['cảng', -118, -92], ['cảng', -124, -60],
  ['thợ', -34, -128], ['thợ', -76, -118], ['thợ', -50, -176], ['thợ', 8, -136], ['thợ', 34, -184], ['thợ', 150, 160], ['thợ', 54, -132], ['thợ', -14, 140], ['thợ', 44, 176], ['thợ', 92, 138], ['thợ', 146, 74], ['thợ', 150, 4], ['thợ', 150, -66], ['thợ', -66, 170],
  ['đông', 84, -170], ['đông', 132, -118], ['đông', 172, -132], ['đông', 184, -58], ['đông', 184, 44], ['đông', 176, 110], ['đông', 104, 188], ['đông', 26, 148], ['đông', -10, -164],
];
/**
 * Khu Ổ Chuột dồn về góc tây bắc, nằm gọn trong vòng rào lụp xụp SLUM_YARD (đi theo chiều kim đồng hồ), chừa lối tuần tra dưới chân tường thành.
 * SLUM_GAPS: [x, z trên vòng rào, 'cổng' hay 'lỗ' (chỗ rào đổ, người lách qua)]. Ba góc kia chỉ có một nhúm lều bám chân tường ngoài.
 */
export const SLUM_YARD = [[-148.8, -147.6], [-141.4, -154.6], [-130.6, -166], [-119, -177], [-107.4, -188.8], [-95.6, -200.6], [-86, -200.2], [-85.2, -190], [-87, -179], [-85.6, -168], [-86.4, -158.8], [-85.8, -149], [-87.6, -139], [-93, -132.6], [-100.5, -130.8], [-111, -131.8], [-121, -130.6], [-131.5, -131.4], [-141, -130.4], [-149, -131.6]];
export const SLUM_GAPS = [[-86.4, -158.8, 'cổng'], [-131.5, -131.4, 'cổng'], [-100.5, -130.8, 'cổng'], [-119, -177, 'cổng'], [-149, -139.5, 'lỗ'], [-86, -184.8, 'lỗ'], [-114, -131.5, 'lỗ']];
const inYard = (x, z) => { if (x < -150 || x > -84 || z < -202 || z > -129) return false; let c = false; SLUM_YARD.forEach(([a, b], i) => { const [p, q] = SLUM_YARD[(i + 1) % SLUM_YARD.length]; if (b > z !== q > z && x < a + ((p - a) * (z - b)) / (q - b)) c = !c; }); return c; };
const FRINGE = [[CX + 152, -182], [CX + 152, 182], [CX - 152, 182]];
const quarter = (x, z) => {
  const u = x + 7 * Math.sin(z * 0.11 + 1) + 4 * Math.sin(z * 0.27), v = z + 7 * Math.sin(x * 0.1 + 2) + 4 * Math.sin(x * 0.23 + 1);
  if (inYard(x, z)) return 'ổ';
  if (FRINGE.some(([a, c]) => Math.hypot(u - a, v - c) < 25) && ringDist(0, x, z) > -21 - 3 * Math.sin(x * 0.2)) return 'ổ';
  let b = 'thợ', bd = 1e9;
  for (const [k, a, c] of SEEDS) { const d = (u - a) ** 2 + (v - c) ** 2; if (d < bd) { bd = d; b = k; } }
  return b;
};
/** Đại lộ nam bắc hẹp lại khi qua vòng ngoài, nhà hai khu hai bên đứng sát vào nhau. */
export const avenue = (z) => (Math.abs(z) > 136 && Math.abs(z) < 199 ? 3.4 : 5);

/** Công trình đặt tay: [mẫu, x, z mặt trước, {roof, tint, front: khoảng sân trước}]. */
const RED = '#a8503a', SLATE = '#64748c', BLUE = '#4f719c', BROWN = '#8a6848', DARK = '#66605c', TEAL = '#4f8a86';
const PLACED = [
  // vòng ngoài
  ['lầu đèn đỏ', -122, 41, { roof: '#8c4038' }], ['rượu mỏ neo', -136, -9, { roof: RED }], ['rượu gãy chèo', -112, -38, { roof: DARK }], ['rượu cá voi', -104, 29, { roof: BROWN }],
  ['hầm rượu', -118, 79, { roof: BROWN }], ['tế bần', -62, -146, { roof: BROWN }], ['trọ cảng', -118, 18, { roof: SLATE }], ['kho 1', -146, 58, { roof: BROWN }], ['kho 2', -146, 82, { roof: RED }], ['kho 3', -146, 106, { roof: BROWN }],
  ['vệ binh', CX + 26, 196, { roof: SLATE }], ['trọ lữ khách', CX - 26, 196, { roof: RED }], ['chuồng ngựa', CX + 160, -14, { roof: BROWN }], ['chuồng ngựa', CX + 146, -14, { roof: DARK }], ['trọ lữ khách', CX + 150, 24, { roof: BROWN }], ['tế bần', CX + 110, 146, { roof: SLATE }], ['rượu cá voi', CX + 66, 160, { roof: RED }], ['cối xay gió', CX + 120, -128, { size: [7, 7] }], ['cối xay gió', CX + 96, -150, { size: [7, 7] }],
  // vòng giữa
  ['ngân hàng', CX - 84, 34, { roof: SLATE }], ['kim hoàn', CX - 84, 58, { roof: BLUE }], ['nhà hát', CX - 84, -14, { roof: RED }], ['tắm hơi', CX + 84, 34, { roof: TEAL }], ['rèn hoàng gia', CX + 84, -12, { roof: SLATE }],
  ['thương hội', CX - 34, 77, { roof: RED, front: 18 }], ['vệ binh', CX + 34, 77, { roof: SLATE, front: 18 }], ['thánh đường', CX - 38, -70, { roof: SLATE, front: 4 }], ['học viện', CX + 38, -86, { roof: BLUE, front: 6 }],
  // vòng trong
  ['hoàng cung', CX, -30, { roof: BLUE, front: 22 }], ['cấm vệ', CX - 38, 42, { roof: BLUE }], ['dinh thự 1', CX + 38, 42, { roof: BLUE }], ['dinh thự 2', CX - 37, 22, { roof: SLATE }], ['dinh thự 3', CX + 38, 22, { roof: BLUE }], ['dinh thự 3', CX - 38, -9, { roof: BLUE }], ['dinh thự 2', CX + 37, -9, { roof: SLATE }],
  // cảng
  ['thuế quan', -178, -14, { roof: SLATE }], ['chợ cá', -184, -66, { roof: BROWN }], ['xưởng tàu', -182, 124, { roof: BROWN }], ['kho 1', -177, -100, { roof: BROWN }], ['kho 2', -177, -122, { roof: RED }], ['kho 3', -177, 44, { roof: BROWN }], ['kho 1', -177, 72, { roof: RED }],
];
const WALLWASH = { ổ: ['#b9a888'], cảng: ['#d8c8a4', '#c9b48c', '#b8c0b8', '#cfa88a', '#a8b8c0'], thợ: ['#d9c8a0', '#cbb690', '#c2c4b0', '#d0b0a0'], đông: ['#dccba4', '#c8bc94', '#d4b894'], giữa: ['#ece0c4', '#e4cfa8', '#d8dcd0', '#e8c8b0', '#cfd8dc', '#ead8a8'], trong: ['#f4ecdc'] };
const ROOFS = { ổ: [DARK], cảng: [DARK, BROWN, '#7a5a48', SLATE], thợ: [RED, BROWN, '#94583e', DARK], đông: [BROWN, '#94583e', '#8f7a50'], giữa: [RED, RED, SLATE, BLUE, '#94583e', '#5c6470'], trong: [BLUE] };
const MIX = {
  ổ: ['lều ván 1', 'nhà chồng 1', 'lều ván 2', 'nhà vách đất', 'nhà chồng 3', 'lều ván 3', 'lều rách 1', 'nhà chồng 2', 'lều ván 4', 'nhà vách đất 2', 'lều ghép', 'lều rách 2', 'nhà chồng 3', 'nhà sập 1', 'nhà chồng 1', 'nhà sập 2'],
  cảng: ['nhà thợ 1', 'nhà thợ 2', 'nhà thợ 5', 'nhà thợ 3', 'nhà chồng 2', 'đồ biển', 'cầm đồ', 'nhà thợ 4'],
  thợ: ['nhà thợ 1', 'nhà thợ 2', 'nhà thợ 3', 'nhà thợ 4', 'nhà thợ 5', 'phố 9', 'tạp hoá', 'nhà thợ 3'],
  đông: ['nhà thợ 1', 'nhà thợ 4', 'nhà thợ 5', 'nhà tranh', 'nhà thợ 2', 'tạp hoá'],
  giữa: ['phố 1', 'phố 2', 'phố 3', 'phố 4', 'phố 5', 'phố 6', 'phố 7', 'phố 8', 'phố 9', 'tiệm thuốc', 'phố 2', 'tiệm bánh', 'phố 6', 'tiệm may', 'phố 1', 'hiệu sách', 'phố 4', 'kim hoàn', 'phố 3', 'tạp hoá', 'phố 5', 'hương liệu'],
};
/** Sát tường vòng giữa nhà cao và tươm tất hơn, thành phố dốc dần lên về tâm. */
const NEAR = ['phố 7', 'nhà thợ 3', 'phố 2', 'phố 9', 'nhà thợ 2', 'phố 5', 'tạp hoá', 'phố 1', 'nhà thợ 4', 'tiệm bánh', 'phố 3', 'đồ biển'];
/** Giếng chung của các xóm ngoài, quanh giếng để trống một khoảnh sân. */
const WELLS = [[-78, -128], [-46, -170], [-98, -70], [96, 150], [140, 96], [-40, 170], [60, -170], [150, -70]];
const PITCH = PITCHES;
/** Bến thuyền nhỏ đào sâu vào Phố Bến Tàu: [x0, z0, x1, z1] mặt nước. */
export const BASIN = [-104, 118, -68, 130];
const SIZE = (id) => HOMES[id] ?? SHOPS[id] ?? LANDMARKS[id] ?? [5, 4.6];

export function makePlan(seed = 11) {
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
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = WORLD.x0 + (i + 0.5) * CELL, z = WORLD.z0 + (j + 0.5) * CELL, d = ringDist(0, x, z);
    let t;
    if (d > -2) {
      const q = coast(z) - x;
      if (Math.abs(z) <= QUAY.z && x < -156) t = x < QUAY.x ? (onPier(x, z) ? G.đáLát : G.nước) : G.lát;
      else if (d > 7.5 && d < 18.5 && x > MOAT) t = G.nước;
      else if (q > 6) t = G.nước;
      else if (q > -7) t = G.cát;
      else t = d < 7.6 ? G.cuộiCũ : G.cỏ;
    } else {
      const d1 = ringDist(1, x, z), d2 = ringDist(2, x, z);
      if (d2 <= 0) t = d2 > -7 ? G.đáTrắng : G.vườn;
      else if (d1 <= 0) t = d1 > -7 || d2 < 7 ? G.đáLát : G.cuội;
      else { const k = quarter(x, z); t = d > -8.5 || d1 < 8 ? G.cuộiCũ : k === 'ổ' ? G.bùn : k === 'đông' ? G.cỏ : G.đất; }
    }
    P.ground[j * NX + i] = t;
  }
  // đường ngoài thành, đại lộ, quảng trường
  const inRing = (r, pad = 0) => (x, z) => ringDist(r, x, z) <= pad, between = (x, z) => ringDist(0, x, z) <= 0 && ringDist(1, x, z) > 0;
  for (const [x0, z0, x1, z1] of [[CX - 4.6, -270, CX + 4.6, -205], [CX - 4.6, 205, CX + 4.6, 270], [200, -4.6, 270, 4.6]]) paint(x0, z0, x1, z1, G.đất, (x, z) => ringDist(0, x, z) > 18);
  for (const [x0, z0, x1, z1] of [[CX - 5, -215, CX + 5, -198], [CX - 5, 198, CX + 5, 215], [CX - 3.4, -199, CX + 3.4, -136], [CX - 3.4, 136, CX + 3.4, 199], [CX - 5, -138, CX + 5, 138], [-160, -5, 206, 5]]) { paint(x0, z0, x1, z1, G.cuội, (x, z) => ringDist(0, x, z) < 8 && ringDist(1, x, z) > 0 && P.ground[Math.floor((z - WORLD.z0) / CELL) * NX + Math.floor((x - WORLD.x0) / CELL)] !== G.nước); paint(x0, z0, x1, z1, G.đáLát, (x, z) => ringDist(1, x, z) <= 0 && ringDist(2, x, z) > 0); paint(x0, z0, x1, z1, G.đáTrắng, inRing(2)); keep(x0 - 0.6, z0, x1 + 0.6, z1); }
  paint(CX - 24, 77, CX + 24, 108, G.đáLát, inRing(1)); keep(CX - 24, 66, CX + 24, 108);        // chợ lớn
  paint(CX - 23, -30, CX + 23, 2, G.đáTrắng); disc(CX, 14, 13, G.đáTrắng); keep(CX - 23, -30, CX + 23, 2);
  paint(CX - 14, -32, CX + 14, -18, G.đáTrắng);
  // quanh chân dốc lên các cổng trong phải thoáng
  for (const r of [1, 2]) for (const g of Object.keys(RINGS[r].gates)) { const [gx, gz] = gatePos(r, g), [dx, dz] = DIRS[g], L = RAMP.from + RAMP.len + 5, w = 9; keep(Math.min(gx, gx + dx * L) - (dx ? 0 : w), Math.min(gz, gz + dz * L) - (dz ? 0 : w), Math.max(gx, gx + dx * L) + (dx ? 0 : w), Math.max(gz, gz + dz * L) + (dz ? 0 : w)); }
  for (const g of 'NESW') { const [gx, gz] = gatePos(0, g), [dx, dz] = DIRS[g]; keep(gx - (dx ? 14 : 13), gz - (dz ? 14 : 13), gx + (dx ? 14 : 13), gz + (dz ? 14 : 13)); }

  // ------------------------------------------------------------ tường thành
  RINGS.forEach((R, r) => {
    const { a, b, c, kind } = R, K = KIND[kind], V = [[a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b]].map(([x, z]) => [x + CX, z]);
    const y = R.base, ring = [];
    V.forEach((p, i) => {
      const q = V[(i + 1) % 8], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = uz, nz = -ux, ry = Math.atan2(nx, nz);
      const g = { 1: 'E', 3: 'S', 5: 'W', 7: 'N' }[i], has = g && R.gates[g];
      ring.push(p);
      const run = (t0, t1) => {
        const n = Math.max(1, Math.round((t1 - t0) / SEG)), l = (t1 - t0) / n;
        for (let k = 0; k < n; k++) { const t = t0 + (k + 0.5) * l; P.items.push({ id: `tường ${kind} ${k % 4 === 2 ? 1 : (k * 7 + i) % 5 === 1 ? 2 : 0}`, x: p[0] + ux * t, z: p[1] + uz * t, y, ry, sx: l / SEG, wall: r, block: { wall: 1, wide: 1, stay: Math.abs(nx) > 0.9, hw: (Math.abs(ux) * l + Math.abs(nx) * (K.T + 0.7)) / 2, hd: (Math.abs(uz) * l + Math.abs(nz) * (K.T + 0.7)) / 2, low: 0.75 - y } }); }
        solid(p[0] + ux * (t0 + t1) / 2, p[1] + uz * (t0 + t1) / 2, (t1 - t0) / 2 + 0.2, K.T / 2 + 0.45, ry, K.H);
        const m = Math.round((t1 - t0) / 34); for (let k = 1; k < m; k++) tow(p[0] + ux * (t0 + ((t1 - t0) * k) / m), p[1] + uz * (t0 + ((t1 - t0) * k) / m));
      };
      if (has) { run(0, L / 2 - GATE.half); run(L / 2 + GATE.half, L); const [gx, gz] = gatePos(r, g); P.items.push({ id: `cổng ${r}${g}`, x: gx, z: gz, y: R.high, ry, wall: r, block: { wall: 1, hw: dx ? GATE.half : 6, hd: dx ? 6 : GATE.half, low: 0.7 } }); P.gates ??= []; P.gates.push({ r, g, x: gx, z: gz, name: R.gates[g], text: R.gates[g], nx, nz, kind }); for (const e of [-1, 1]) { const m = (GATE.pass + GATE.half) / 2; solid(gx + ux * e * m, gz + uz * e * m, (GATE.half - GATE.pass) / 2, GATE.deep / 2 + 0.2, ry, 10); for (const f of [-1, 1]) round(gx + ux * e * 6.1 + nx * f * 2.8, gz + uz * e * 6.1 + nz * f * 2.8, 3); } } else run(0, L);
    });
    function tow(x, z) { P.items.push({ id: `tháp ${kind}`, x, z, y, ry: 0, roof: SLATE, wall: r, block: { wall: 1, hw: K.R + 0.9, hd: K.R + 0.9, low: 0.75 - y } }); round(x, z, K.R + 0.5); }
    V.forEach(([x, z]) => tow(x, z));
    P.wallPaths.push({ pts: ring, y: y + K.H + 0.12 });
    // dốc lên cổng của hai vòng trong
    if (r) for (const g of Object.keys(R.gates)) { const [gx, gz] = gatePos(r, g), [dx, dz] = DIRS[g], side = dx ? 4.5 : 5, far = RAMP.from + RAMP.len; for (const e of [-1, 1]) { const x = gx + dx * far + (dx ? 0 : e * side), z = gz + dz * far + (dz ? 0 : e * side); P.items.push({ id: r === 1 ? 'dốc giữa' : 'dốc trong', x, z, y: R.low, ry: Math.atan2(dz, -dx) }); solid(x - dx * RAMP.len / 2, z - dz * RAMP.len / 2, dx ? RAMP.len / 2 : 0.5, dx ? 0.5 : RAMP.len / 2); } paint(Math.min(gx, gx + dx * far) - (dx ? 0 : 5), Math.min(gz, gz + dz * far) - (dz ? 0 : 5), Math.max(gx, gx + dx * far) + (dx ? 0 : 5), Math.max(gz, gz + dz * far) + (dz ? 0 : 5), r === 1 ? G.đáLát : G.đáTrắng); }
    });
  // bờ hào và cầu qua hào
  for (const d of [7.5, 18.5]) {
    const a = RINGS[0].a + d, b = RINGS[0].b + d, c = RINGS[0].c + d * (2 - Math.SQRT2), V = [[-a + c - 0, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b]].map(([x, z]) => [x + CX, z]);
    const lines = V.slice(0, -1).map((p, i) => [p, V[i + 1]]); lines.push([[-a + CX, -b + c], V[0]], [V[5], [-a + CX, b - c]]);
    for (const [p, q] of lines) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, sg = d < 10 ? 1 : -1, ry = Math.atan2(uz * sg, -ux * sg), n = Math.round(L / SEG), l = L / n; for (let k = 0; k < n; k++) { const t = (k + 0.5) * l, x = p[0] + ux * t, z = p[1] + uz * t; if (x < MOAT + 2) continue; P.items.push({ id: 'bờ hào', x, z, y: 0, ry, sx: l / SEG }); } }
  }
  for (const e of [-1, 1]) for (const k of [0, 1, 2]) P.items.push({ id: 'bờ hào', x: MOAT, z: e * (166 + k * 7.6), y: 0, ry: Math.PI / 2 });
  // chân tường đá của cầu cảng nhìn ra bãi cát phía nam, bậc thềm ở hai mép
  for (let x = QUAY.x + 4; x < -170; x += 8) P.items.push({ id: 'bờ hào', x, z: QUAY.z + 0.6, y: 0, ry: 0 });
  for (const g of 'NES') { const [gx, gz] = gatePos(0, g), [dx, dz] = DIRS[g], x = gx + dx * 13, z = gz + dz * 13; P.items.push({ id: 'cầu hào', x, z, y: 0, ry: dx ? Math.PI / 2 : 0 }); paint(x - (dx ? 7 : 3.4), z - (dz ? 7 : 3.4), x + (dx ? 7 : 3.4), z + (dz ? 7 : 3.4), G.đáLát); for (const e of [-1, 1]) solid(x + (dx ? 0 : e * 3.5), z + (dz ? 0 : e * 3.5), dx ? 7.2 : 0.35, dx ? 0.35 : 7.2); }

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

  // ------------------------------------------------------------ công trình
  const house = (id, x, front, o) => {
    const [w, d] = o.size ?? SIZE(id), z = front - d / 2, ry = o.ry ?? 0, soft = /^(lều rách|nhà sập)/.test(id), it = put(id, x, z, { block: SIZE(id)[3] === 'mở' ? undefined : { hw: Math.abs(w / 2 * Math.cos(ry)) + Math.abs(d / 2 * Math.sin(ry)), hd: Math.abs(w / 2 * Math.sin(ry)) + Math.abs(d / 2 * Math.cos(ry)), low: soft ? -9 : 0.32, wide: 1 }, tint: o.tint, roof: o.roof, seed: rnd(), ry, s: o.s ?? 1 }), open = SIZE(id)[3] === 'mở';
    if (!open) solid(x, z, w / 2 - 0.1, d / 2 - 0.1, ry, 5);
    const h = { id, it, x, z, w, d, front, zone: o.zone, ring: ringDist(2, x, z) < 0 ? 2 : ringDist(1, x, z) < 0 ? 1 : 0, mark: !!o.mark, ry, empty: SIZE(id)[3] === 'hoang', n: 0 };
    P.houses.push(h);
    if (!ry) { const [a, b, c, e] = cells(x - w / 2 + 0.3, front - d + 0.2, x + w / 2 - 0.4, front + 2.5); for (let j = b; j <= e; j++) for (let i = a; i <= c; i++) built[j * NX + i] = 1; }
    return h;
  };
  for (const [id, x, front, o = {}] of PLACED) {
    const [w, d] = o.size ?? SIZE(id), f = o.front ?? (ringDist(1, x, front) < 0 && ringDist(2, x, front) > 0 ? 10 : 6);
    const h = house(id, x, front, { ...o, mark: true, zone: ringDist(1, x, front) < 0 ? 'giữa' : quarter(x, front), tint: o.tint ?? '#e4d4b0' });
    keep(x - w / 2 - 1.2, front - d - 1.6, x + w / 2 + 1.2, front + f);
    const t = h.ring === 2 ? G.đáTrắng : h.ring === 1 ? G.đáLát : x < -156 ? G.lát : G.cuội;
    paint(x - w / 2 - 1, front - d - 1, x + w / 2 + 1, front + Math.min(f, 8), t, x < -156 ? null : (a, b) => ringDist(0, a, b) < -2);
    P.marks.push(h);
  }
  for (const [x, z] of WELLS) keep(x - 4.5, z - 3.5, x + 4.5, z + 7);
  keep(CX + 117, 9, CX + 133, 22);          // chợ nhỏ trước Cổng Thợ Cả
  { const [x0, z0, x1, z1] = BASIN; paint(x0 - 6, z0 - 9, x1 + 6, z1 + 5, G.đáLát); paint(x0, z0, x1, z1, G.nước); keep(x0 - 6.5, z0 - 9.5, x1 + 6.5, z1 + 5.5); }
  // hẻm dọc cắt ngang các dãy phố
  const lanes = LANES, arches = [], alley = new Uint8Array(NX * NZ);
  TERRACES.forEach((t) => terrace(t));
  const band = (zone) => (zone === 'giữa' ? (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].every(([x, z]) => ringDist(1, x, z) < -8 && ringDist(2, x, z) > 7.5) : (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].every(([x, z]) => ringDist(0, x, z) < -9.5 && ringDist(1, x, z) > 7.4) && quarter((x0 + x1) / 2, (z0 + z1) / 2) === zone);
  shantyFence(); slum();
  const street = { cảng: G.cuộiCũ, thợ: G.cuộiCũ, đông: G.đất, giữa: G.cuội }, wide = { cảng: 5, thợ: 5, đông: 5, giữa: 5.2 };
  for (const zone of ['giữa', 'cảng', 'thợ', 'đông']) {
    const ok = band(zone), step = PITCH[zone];
    let last = '';
    for (let z = -205; z < 206; z += step) {
      let x = CX - 180;
      const row = [];
      // mặt đường của dãy
      paint(CX - 182, z + 0.1, CX + 182, z + wide[zone], street[zone], (a, b) => ok(a, b, a, b) && free(a - 0.1, b - 0.1, a + 0.1, b + 0.1));
      while (x < CX + 180) {
        // thử hết các mẫu nhà của khu trước khi chịu để trống, nên cả dãy liền vách
        const mix = zone !== 'giữa' && ringDist(1, x + 2, z) < 19 ? NEAR : MIX[zone], from = Math.floor(rnd() * mix.length);
        const id = mix.map((_, i) => mix[(from + i) % mix.length]).find((q) => { const [w, d] = SIZE(q); return q !== last && ok(x, z - d, x + w, z + 1) && none(built, x + 0.3, z - d + 0.2, x + w - 0.3, z + 1.8) && free(x, z - d, x + w, z + 0.5) && !lanes.some((l) => x < l + 1.9 && x + w > l - 1.9); });
        if (!id) { x += 0.25; continue; }
        const [w, d] = SIZE(id), x1 = x + w;
        last = id;
        row.push([x, x1]); house(id, x + w / 2, z, { zone, tint: pick(WALLWASH[zone]), roof: pick(ROOFS[zone]) });
        yard(zone, x, x1, z, d);
        x = x1 - (zone === 'giữa' ? 0 : 0.1);
      }
      if (zone !== 'đông') pavement(zone, row, z);
    }
    for (const l of lanes) paint(l - 1.8, -205, l + 1.8, 205, street[zone], (a, b) => ok(a, b, a, b) && free(a - 0.1, b - 0.1, a + 0.1, b + 0.1));
  }
  /** Rào ván chắp vá quây kín khu ổ chuột, chỉ hở ở cổng và mấy chỗ rào đổ. Chạy trước khi dựng nhà để hai bên rào không có nhà đè lên. */
  function shantyFence() {
    const N = SLUM_YARD.length, legs = [];
    let len = 0;
    SLUM_YARD.forEach((a, i) => { const b = SLUM_YARD[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); legs.push({ a, b, l, at: len }); len += l; });
    const point = (t) => { t = ((t % len) + len) % len; const g = legs.find((q) => t <= q.at + q.l) ?? legs[N - 1], f = (t - g.at) / g.l; return [g.a[0] + (g.b[0] - g.a[0]) * f, g.a[1] + (g.b[1] - g.a[1]) * f]; };
    const block = (x, z, r) => { const [a, b, c, d] = cells(x - r, z - r, x + r, z + r); for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) built[j * NX + i] = 1; };
    for (let t = 0; t < len; t += 0.5) block(...point(t), 0.8);
    const gaps = SLUM_GAPS.map(([x, z, kind]) => {
      let t = 0, bd = 1e9;
      for (let q = 0; q < len; q += 0.25) { const [a, b] = point(q), d = Math.hypot(a - x, b - z); if (d < bd) { bd = d; t = q; } }
      return { t, half: kind === 'cổng' ? 1.9 : 1.6, kind };
    }).sort((a, b) => a.t - b.t);
    for (const { t, half, kind } of gaps) {
      const [x, z] = point(t), a = point(t - half), b = point(t + half), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) + Math.PI, nx = Math.sin(ry), nz = Math.cos(ry), y = height(x, z);
      P.items.push({ id: kind === 'cổng' ? 'cổng xiêu' : 'rào đổ', x, z, y, ry });
      if (kind === 'cổng') { for (const q of [a, b]) round(q[0], q[1], 0.25); P.lamps.push([x + Math.cos(ry) * 1.7, z - Math.sin(ry) * 1.7, y + 2.2, 3.6]); }
      // lối đi thẳng qua chỗ hở, cả trong lẫn ngoài, không để gì chắn
      for (let d = -3.6; d <= 3.6; d += 0.6) { const u = x + nx * d, v = z + nz * d; block(u, v, 1.2); P.clear.push([u - 1.2, v - 1.2, u + 1.2, v + 1.2]); }
    }
    // mỗi tấm dài chừng 2,6 m, đầu tấm xô lệch chút ít nên đường rào khúc khuỷu; vật cản nối liền các đầu tấm nên không lọt khe
    let last = -1;
    gaps.forEach((g, i) => {
      const n = gaps[(i + 1) % gaps.length], t0 = g.t + g.half, t1 = (i + 1 < gaps.length ? n.t : n.t + len) - n.half, m = Math.max(1, Math.round((t1 - t0) / 2.6)), P0 = [];
      for (let k = 0; k <= m; k++) { const [x, z] = point(t0 + ((t1 - t0) * k) / m), e = k && k < m ? 0.5 : 0; P0.push([x + (rnd() - 0.5) * e, z + (rnd() - 0.5) * e]); }
      for (let k = 0; k < m; k++) {
        const [a, b] = [P0[k], P0[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
        let id = Math.floor(rnd() * SHANTY); if (id === last) id = (id + 1) % SHANTY; last = id;
        P.items.push({ id: `rào lụp xụp ${id}`, x, z, y: height(x, z), ry: ry + (rnd() < 0.35 ? 0 : Math.PI), sx: l / 2.6 });
        solid(x, z, l / 2 + 0.1, 0.14, ry, 1);
      }
    });
  }
  /**
   * Khu Ổ Chuột không có dãy: lều lán đặt chen vào nhau, mỗi căn xoay một góc, chỉ chừa ngõ hẹp ngoằn ngoèo và lối ra trước mỗi cửa.
   * Đi từ bắc xuống nam, chỗ nào còn lọt thì dựng, nên căn sau lấp vào khe của căn trước.
   */
  function slum() {
    const ok = band('ổ'), HOUSE = 1, WAY = 2, occ = new Uint8Array(NX * NZ), spots = [], at = (i, j) => [WORLD.x0 + (i + 0.5) * CELL, WORLD.z0 + (j + 0.5) * CELL];
    const wave = (l, z) => l + 1.9 * Math.sin(z * 0.21 + l) + 0.8 * Math.sin(z * 0.53);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const [x, z] = at(i, j), k = j * NX + i;
      if (!ok(x, z, x, z) || built[k] || !free(x - 0.1, z - 0.1, x + 0.1, z + 0.1)) { occ[k] = HOUSE; continue; }
      const row = Math.round((z + 200) / 16.5), h = -200 + row * 16.5 + 2.6 * Math.sin(x * 0.13 + row * 2) + Math.sin(x * 0.37);
      if (lanes.some((l) => Math.abs(wave(l, z) - x) < 1.1) || Math.abs(h - z) < 1) { occ[k] = WAY; alley[k] = 1; }
      if (i % 2 && j % 2) spots.push([x, z, z + 3.5 * Math.sin(x * 0.31) + 2 * Math.sin(x * 0.77) + rnd() * 1.6]);
    }
    spots.sort((a, b) => a[2] - b[2]);
    const over = (x, z, ry, u0, u1, v0, v1, f) => { const c = Math.cos(ry), n = Math.sin(ry); for (let v = v0; v <= v1 + 0.01; v += 0.4) for (let u = u0; u <= u1 + 0.01; u += 0.4) { const k = Math.floor((z - u * n + v * c - WORLD.z0) / CELL) * NX + Math.floor((x + u * c + v * n - WORLD.x0) / CELL); if (f(k) === false) return false; } return true; };
    let last = '';
    for (const small of [false, true]) for (const [x, z] of spots) {
      if (occ[Math.floor((z - WORLD.z0) / CELL) * NX + Math.floor((x - WORLD.x0) / CELL)]) continue;
      for (let t = 0; t < (small ? 8 : 10); t++) {
        const id = pick(small ? ['lều rách 1', 'lều ván 4', 'lều ván 2', 'lều rách 2'] : MIX.ổ), [w0, d0] = SIZE(id), s = 0.92 + rnd() * 0.16, w = w0 * s, d = d0 * s, turn = rnd(), ry = turn < 0.12 ? HALF * 0.8 + rnd() * 0.3 : turn < 0.24 ? -HALF * 0.8 - rnd() * 0.3 : (rnd() - 0.5) * 0.9;
        if (id === last || (SIZE(id)[3] && rnd() < 0.5)) continue;
        if (!over(x, z, ry, -w / 2 + 0.1, w / 2 - 0.1, -d / 2 + 0.1, d / 2 - 0.1, (k) => !occ[k]) || !over(x, z, ry, -w / 2 + 0.3, w / 2 - 0.3, d / 2 + 0.3, d / 2 + 1.3, (k) => occ[k] !== HOUSE)) continue;
        house(id, x, z + d / 2, { zone: 'ổ', size: [w, d], ry, s }); last = id;
        over(x, z, ry, -w / 2 + 0.1, w / 2 - 0.1, -d / 2 + 0.1, d / 2 - 0.1, (k) => { occ[k] = HOUSE; built[k] = 1; });
        over(x, z, ry, -w / 2 + 0.3, w / 2 - 0.3, d / 2 + 0.3, d / 2 + 1.3, (k) => { occ[k] = WAY; built[k] = 1; alley[k] = 1; });
        break;
      }
    }
  }
  /** Vỉa hè lát đá có gờ bo góc trước mỗi dãy nhà liền nhau, nhà vòm hoặc dây cờ bắc qua hẻm giữa hai dãy. */
  function pavement(zone, row, z) {
    const runs = [];
    for (const [a, b] of row) { const l = runs[runs.length - 1]; if (l && a - l[1] < 1.9) l[1] = b; else runs.push([a, b]); }
    const inner = (x, y) => free(x - 0.3, y - 0.3, x + 0.3, y + 0.3) && !lanes.some((l) => Math.abs(l - x) < 1.5);
    for (const [a, b] of runs) {
      if (b - a < 3) continue;
      const x0 = a - 0.25, x1 = b + 0.25, k = z + 1.85, n = Math.max(1, Math.round((x1 - x0 - 1.8) / 2)), l = (x1 - x0 - 1.8) / n;
      paint(x0, z - 0.4, x1, k, zone === 'giữa' ? G.đáLát : G.cuội, inner);
      for (let i = 0; i < n; i++) { const x = x0 + 0.9 + (i + 0.5) * l; if (inner(x, k)) { P.items.push({ id: 'gờ hè', x, z: k, y: height(x, k), ry: 0, sx: l / 2 }); if (i % 5 === 2) P.items.push({ id: 'nắp cống', x, z: k + 0.45, y: height(x, k + 0.45), ry: 0 }); } }
      for (const [x, ry] of [[x0, 0], [x1, HALF]]) if (inner(x + (ry ? -1 : 1), k)) P.items.push({ id: 'gờ góc', x: x + (ry ? -0.9 : 0.9), z: k - 0.9, y: height(x, k), ry });
    }
    for (const l of lanes) {
      const L = runs.find((q) => q[1] < l && q[1] > l - 3.2), R = runs.find((q) => q[0] > l && q[0] < l + 3.2);
      if (!L || !R || !free(l - 2, z - 4.5, l + 2, z + 1)) continue;
      const w = R[0] - L[1], x = (R[0] + L[1]) / 2;
      if (rnd() < 0.42) { P.items.push({ id: 'nhà vòm', block: { hw: w / 2, hd: 2, low: -9, wide: 1 }, x, z: z - 2.2, y: height(x, z), ry: 0, sx: w / 4, tint: pick(WALLWASH[zone]), roof: pick(ROOFS[zone]) }); for (const e of [-1, 1]) solid(x + e * (w / 2 - 0.17), z - 2.2, 0.17, 1.7, 0, 5); arches.push([l, z]); } else if (rnd() < 0.6) P.items.push({ id: 'cờ ngang', x, z: z - 0.4, y: height(x, z), ry: 0, sx: w / 4 });
    }
  }
  /** Sân sau và đồ trước cửa của một căn. */
  function yard(zone, x0, x1, z, d) {
    const xm = (x0 + x1) / 2, back = z - d, r = rnd(), at = () => x0 + 0.6 + rnd() * (x1 - x0 - 1.2), clear = (x, y, w = 1, h = 0.8) => free(x - w, y - h, x + w, y + h) && !lanes.some((l) => Math.abs(l - x) < 2.4 + w);
    const bz = back - 1;
    if (zone === 'giữa') { paint(x0, back - 1.2, x1, back - 0.1, G.vườn, (a, b) => free(a - 0.1, b - 0.1, a + 0.1, b + 0.1) && ringDist(1, a, b) < -8); if (r < 0.34) prop(pick(['cây dương', 'cây quả', 'cây sồi', 'liễu tím']), at(), bz, 0.3); else if (r < 0.55) prop('giậu', xm, back - 0.6, [1.5, 0.3]); else if (r < 0.62) prop('bồn hoa', xm, bz, [0.9, 0.35]); if (rnd() < 0.22 && clear(x1 - 0.5, z + 0.7)) prop(pick(['bồn hoa', 'chồng thùng', 'ghế', 'cây cảnh']), x1 - 1.1, z + 0.75, 0.55); return; }
    if (r < 0.2) prop('cây sồi', at(), bz - 0.3, 0.35); else if (r < 0.34) prop('dây phơi', xm, bz - 0.4, 0); else if (r < 0.46) prop('đống củi', at(), bz, 0.6); else if (r < 0.76) prop('cây quả', at(), bz - 0.4, 0.3);
    if (rnd() < 0.2) prop(pick(['chồng thùng', 'chồng hòm', 'chồng thùng', 'cỏ khô']), x1 - 0.9, z + 0.7, 0.6);
    function prop(id, x, y, body) { if (clear(x, y)) put(id, x, y, { s: 1 }, body); }
  }
  function prop(id, x, y, body) { if (free(x - 0.8, y - 0.6, x + 0.8, y + 0.6) && !lanes.some((l) => Math.abs(l - x) < 2.8)) put(id, x, y, {}, body); }

  // ------------------------------------------------------------ chợ, quảng trường, vườn, bến
  const lamp = (x, z) => { put('đèn đường', x, z, {}, 0.2); P.lamps.push([x, z, height(x, z) + 3.2, 4.4]); };
  for (let t = -196; t <= 196; t += 14) for (const e of [-1, 1]) { const a = [CX + e * (avenue(t) + 0.4), t], b = [CX + t * 0.86, e * 5.4]; for (const [x, z] of [a, b]) { const r1 = ringDist(1, x, z), r2 = ringDist(2, x, z); if (ringDist(0, x, z) > -12 || Math.abs(r1) < 24 && r1 > -8 || Math.abs(r2) < 24 && r2 > -8 || (Math.abs(x - CX) < 10 && Math.abs(z) < 12)) continue; if (r2 < 0 && (z < 4 && Math.abs(x - CX) < 24)) continue; if (x === a[0] && z > 78 && z < 108) continue; lamp(x, z); } }
  // đèn đầu hẻm trong các khu
  for (const l of lanes) for (let z = -200; z < 200; z += 25) { const r1 = ringDist(1, l, z); if (ringDist(0, l + 1.5, z) > -10 || Math.abs(r1) < 9 || ringDist(2, l, z) < 9 || !free(l - 1, z - 1, l + 2.2, z + 1) || !none(built, l + 0.6, z - 0.8, l + 2.4, z + 0.8) || arches.some(([a, b]) => a === l && z > b - 5 && z < b + 1)) continue; if (r1 > 0 && quarter(l, z) === 'ổ') { if (rnd() < 0.6) { put('chậu lửa', l + 1.5, z, {}, 0.35); P.lamps.push([l + 1.5, z, height(l + 1.5, z) + 1.5, 3.6]); } } else lamp(l + 1.55, z); }
  // chợ lớn: đài phun ở giữa, hai dãy sạp
  put('đài phun', CX, 94, { s: 1.5 }, 3.1);
  const STALLS = ['sạp rau', 'sạp vải', 'sạp bánh', 'sạp cá', 'sạp vũ khí', 'lều bói'];
  [83, 90.5, 98, 105.5].forEach((z, j) => { for (const [i, dx] of [-21.5, -17, -12.5, 12.5, 17, 21.5].entries()) { put(STALLS[(j * 6 + i * 5 + j) % 6], CX + dx, z, {}, [1.5, 0.7]); spot('sạp', CX + dx, z - 1.15, { dir: 0 }); spot('chợ', CX + dx + 0.6, z + 1.5, { dir: 4 }); } });
  for (const z of [80, 107]) for (const e of [-1, 1]) lamp(CX + e * 8.5, z); put('bảng tin', CX - 7.5, 80.5, {}, [1, 0.2]); put('dây cờ', CX, 81.5); put('dây cờ', CX, 106);
  for (const e of [-1, 1]) for (const z of [90, 98]) { put('ghế', CX + e * 6.8, z, {}, [0.8, 0.3]); spot('ghế', CX + e * 6.8, z + 0.5, { dir: 0 }); put('bồn hoa', CX + e * 8.6, z, {}, [0.9, 0.35]); }
  for (const [dx, dz] of [[-4, 98.5], [4, 98.5], [-5, 93], [5.4, 95], [-8, 102], [8, 102], [-3, 88], [3.4, 87.5]]) spot('dạo giữa', CX + dx, dz);
  // sân hoàng cung và vườn thượng uyển
  put('tượng vua', CX, 14, { block: { stay: 1, hw: 2, hd: 2, low: 0 } }, 3.2); for (const e of [-1, 1]) { put('đài phun', CX + e * 13, -12, {}, 2); for (const z of [-18, -13, -4, 1]) { put('cây cảnh', CX + e * 6.4, z, {}, 0.5); P.lamps.push([CX + e * 21.5, z, 8.4, 4]); put('đèn đường', CX + e * 21.5, z, {}, 0.2); } for (const z of [26, 34, 42, 50]) { put('anh đào', CX + e * 10.5, z, {}, 0.6); put('giậu', CX + e * 8, z + 4, { ry: Math.PI / 2 }, 0) ; } for (let i = 0; i < 4; i++) { put('giậu', CX + e * (27 + i * 3.1), 25.5, {}, [1.5, 0.3]); put('giậu', CX + e * (27 + i * 3.1), 45.5, {}, [1.5, 0.3]); } put('tượng hiệp sĩ', CX + e * 9, 22, {}, 0.7); put('chòi nghỉ', CX + e * 40, -30, {}, 0); }
  for (let i = 0; i < 26; i++) { const x = CX + (rnd() - 0.5) * 104, z = -56 + rnd() * 12; if (ringDist(2, x, z) < -8 && z < -53) put(pick(['anh đào', 'cây cảnh', 'liễu tím', 'cây quả', 'bụi', 'bồn hoa']), x, z, {}, 0.4); }
  for (const [dx, dz] of [[-9, 6], [9, 6], [-6, 20], [6, 20], [-16, -6], [16, -6], [0, 4], [-36, -28], [36, -28], [-22, -46], [22, -48], [0, 30], [-3, 40], [3, 48]]) spot('dạo trong', CX + dx, dz);
  // bến cảng: tàu đậu hai bên bến đá, cần cẩu, hàng hoá
  const FLEET = ['tàu chiến', 'tàu buôn', 'tàu lớn cuộn', 'thuyền buồm cuộn', 'tàu buôn', 'tàu lớn cuộn', 'thuyền rồng cuộn', 'thuyền buồm cuộn'];
  PIERS.forEach(([z, len], i) => {
    for (let k = 0; k < len / 16; k++) P.items.push({ id: 'bến đá', x: QUAY.x - 8 - k * 16, z, y: 0, ry: 0 });
    for (const e of [-1, 1]) { let x = QUAY.x - 5; for (let k = 0; x > QUAY.x - len; k++) { const id = FLEET[(i * 3 + k * 2 + (e > 0 ? 1 : 0)) % FLEET.length], L = { 'tàu chiến': 27, 'tàu buôn': 27, 'tàu lớn cuộn': 19, 'thuyền rồng cuộn': 12, 'thuyền buồm cuộn': 9 }[id], S = id === 'tàu lớn cuộn' ? 1.35 : id === 'thuyền rồng cuộn' ? 1.15 : 1.1, off = { 'tàu chiến': 6.7, 'tàu buôn': 6.7, 'tàu lớn cuộn': 5.9, 'thuyền rồng cuộn': 4.7, 'thuyền buồm cuộn': 4.6 }[id]; if (x - L < QUAY.x - len - 9) { x -= 4; if (x - 9 < QUAY.x - len - 3) break; continue; } P.items.push({ id, x: x - L / 2, z: z + e * off, y: -SEA, ry: rnd() < 0.5 ? Math.PI : 0, s: S * (id.startsWith('tàu chiến') || id === 'tàu buôn' ? 0.95 : 1), bob: 1, ship: 1 }); { const q = P.items[P.items.length - 1]; P.ships.push({ id, x: q.x, z: q.z, s: q.s, ry: q.ry, e, pz: z }); } if (k < 2) spot('mạn tàu', x - L / 2, z + e * 2.1, { dir: e > 0 ? 0 : 4 }); x -= L + 1.5; } }
    for (let x = QUAY.x - 6; x > QUAY.x - len + 4; x -= 13) { if (rnd() < 0.7) put('đống hàng', x, z + 1.5, { s: 0.8 }, 0.9); if (rnd() < 0.5) put('đèn đường', x - 5, z - 2.65, {}, 0.2), P.lamps.push([x - 5, z - 2.65, 3.2, 4.4]); }
    put('cần cẩu', QUAY.x + 3.2, z - 5.5, { s: 1.5, ry: Math.PI }, 1); put('đống hàng', QUAY.x + 6, z + 5.5, {}, [1.9, 0.7]); spot('bốc hàng', QUAY.x + 6.4, z + 7, { dir: 4 }); spot('bốc hàng', QUAY.x + 4, z - 8, { dir: 0 });
  });
  for (let z = -QUAY.z + 4; z < QUAY.z; z += 8) if (!PIERS.some(([p]) => Math.abs(p - z) < 4)) { P.items.push({ id: 'mép cảng', x: QUAY.x + 0.4, z, y: 0, ry: 0 }); } else P.items.push({ id: 'mép cảng', x: QUAY.x + 0.4, z, y: -0.012, ry: 0 });
  for (let z = -140; z <= 140; z += 20) { lamp(-206, z); if (Math.abs(z) > 12) lamp(-167, z); }
  P.items.push({ id: 'hải đăng', block: { stay: 1, hw: 4, hd: 4, low: 0 }, x: QUAY.x - 78, z: -148, y: 0, ry: 0, s: 1.6 }); for (let k = 0; k < 5; k++) P.items.push({ id: 'bến đá', x: QUAY.x - 8 - k * 16, z: -148, y: 0, ry: 0 });
  for (let k = 0; k < 6; k++) P.items.push({ id: 'bến đá', x: QUAY.x - 8 - k * 16, z: 147, y: 0, ry: 0 });
  P.lamps.push([QUAY.x - 78, -148, 12, 16]);
  [['tàu ra khơi', -300, -108, 0.3], ['tàu ra khơi', -318, 30, 2.8], ['tàu lớn', -306, 80, 0.2], ['thuyền buồm', -296, -20, 3], ['thuyền buồm', -290, 118, 0.4], ['thuyền chèo', -222, 28, 1.2], ['thuyền chèo', -224, -62, 0.4], ['thuyền chèo', -221, 76, 1.9], ['bè gỗ', -223, -108, 0.8], ['thuyền chèo', -226, 122, 2.5]].forEach(([id, x, z, ry]) => P.items.push({ id, x, z, y: -SEA, ry, bob: 1, s: id === 'tàu lớn' ? 1.3 : 1, ship: 1 }));
  for (const [id, x, z, b] of [['giá lưới', -198, -58, [1.5, 0.3]], ['giá lưới', -198, -76, [1.5, 0.3]], ['giá cá', -170, -60, [1.4, 0.3]], ['giá cá', -170, -72, [1.4, 0.3]], ['mỏ neo', -200, -4, 0.8], ['thuyền úp', -199, 100, [1.7, 0.7]], ['thuyền úp', -199, 104, [1.7, 0.7]], ['xe bò', -190, -34, [1.6, 0.8]], ['đống hàng', -190, 60, [1.9, 0.7]], ['đống hàng', -170, -40, [1.9, 0.7]], ['bảng tin', -166, 8.5, [1, 0.2]], ['đống củi', -196, 128, 0.7]]) put(id, x, z, {}, b);
  // hàng dỡ khỏi tàu xếp thành dãy ngay ngắn trước các kho và cạnh cần cẩu
  for (const [pz] of PIERS) { put('chồng thùng', QUAY.x + 9.5, pz + 5.4, {}, 0.8); put('chồng hòm', QUAY.x + 11.6, pz + 5.4, {}, 0.8); put('đống hàng', QUAY.x + 6, pz - 9, {}, [1.9, 0.7]); put('chồng hòm', QUAY.x + 9.5, pz - 9, {}, 0.8); put('xe bò', QUAY.x + 14.5, pz - 5, {}, [1.6, 0.8]); }
  for (const [id, x, z] of PLACED) if (id.startsWith('kho') && x < -160) for (const e of [-1, 1]) { put('chồng thùng', x + e * 6.4, z + 0.8, {}, 0.8); put('chồng hòm', x + e * 6.4, z - 1.6, {}, 0.8); put('đống hàng', x + e * 6.8, z - 4.4, {}, [1.9, 0.7]); }
  for (let z = -134; z <= 134; z += 22) if (Math.abs(z) > 14) { const q = Math.round((z + 134) / 22); put(['đống hàng', 'chồng thùng', 'giá lưới', 'chồng hòm', 'xe bò'][q % 5], -194, z, {}, q % 5 === 1 || q % 5 === 3 ? 0.8 : [1.8, 0.7]); put(['chồng hòm', 'đống hàng', 'chồng thùng'][q % 3], -190.6, z, {}, [1, 0.8]); }
  // dãy sạp trước Cổng Cảng
  [[-183, 15], [-178.5, 15], [-174, 15], [-183, 22], [-178.5, 22], [-174, 22]].forEach(([x, z], i) => { put(STALLS[(i * 2 + 3) % 6], x, z, {}, [1.5, 0.7]); spot('sạp', x, z - 1.15, { dir: 0 }); spot('dạo cảng', x + 0.5, z + 1.6, { dir: 4 }); });
  for (const z of [-70, -64]) for (const x of [-188, -180]) spot('sạp cá', x, z - 0.6, { dir: 0 }); for (const [x, z] of [[-186, -58], [-180, -58], [-192, -62], [-176, -62], [-196, -30], [-200, 16], [-196, 40], [-200, 84]]) spot('dạo cảng', x, z);
  for (const [x, z] of [[-190, 129], [-184, 129.5], [-178, 129], [-172, 129]]) spot('đóng tàu', x, z, { dir: 4 });
  for (const [x, z] of [[-172, 47], [-178, 47], [-172, 75], [-180, -97], [-174, -119]]) spot('kho', x, z, { dir: 4 });
  // chợ nhỏ vòng ngoài: xóm chợ đông, chợ nghèo
  [[120, 12], [125, 12], [130, 12], [120, 18], [126, 18]].forEach(([dx, z], i) => { if (ringDist(1, CX + dx, z) < 9) return; put(STALLS[i % 6], CX + dx, z, {}, [1.5, 0.7]); spot('sạp', CX + dx, z - 1.15, { dir: 0 }); spot('dạo ngoài', CX + dx, z + 1.6, { dir: 4 }); });
  // giếng, bãi trống của khu nghèo và khu thợ
  for (const [x, z] of WELLS) { put('giếng mái', x, z, {}, 0.9); for (const [dx, dz, dir] of [[1.5, 0.5, 2], [-1.5, 0.5, 6], [0.4, 1.7, 4], [-1.1, 2.2, 5]]) spot('giếng', x + dx, z + dz, { dir }); spot('dạo ngoài', x, z + 3); }
  // ngoài thành: ruộng, rừng thưa, đường cái
  for (let i = 0; i < 1500; i++) { const x = -176 + rnd() * 520, z = -340 + rnd() * 680, d = ringDist(0, x, z); if (d < 24 || Math.abs(x - CX) < 9 || Math.abs(z) < 9 && x > 0 || x < coast(z) + 14) continue; const far = d > 40, id = pick(far ? ['cây thông to', 'cây thông', 'cây sồi', 'cây thông', 'cây dương'] : ['cây sồi', 'cây dương', 'bụi', 'khóm cỏ', 'khóm cỏ', 'bụi']); if (x > CX + 200 && Math.abs(z) < 70 && !far) continue; put(id, x, z, { s: 0.85 + rnd() * 0.4 }, id === 'bụi' || id === 'khóm cỏ' ? 0 : 0.4); }
  for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const x = CX + 212 + i * 6, z = -64 + j * 9; if (Math.abs(z) > 10) { put('ruộng lúa', x, z, {}); paint(x - 2.6, z - 2.6, x + 2.6, z + 2.6, G.ruộng); } }
  for (let i = 0; i < 260; i++) { const x = CX - 175 + rnd() * 350, z = -205 + rnd() * 410; if (P.ground[Math.floor((z - WORLD.z0) / CELL) * NX + Math.floor((x - WORLD.x0) / CELL)] === G.cỏ && ringDist(0, x, z) < -10) put('khóm cỏ', x, z, { s: 0.7 + rnd() * 0.5 }); }
  stock(P, { QUAY, PIERS, put });
  // bến thuyền nhỏ trong phố: bờ kè, rào sắt, cầu đá bắc ngang, thuyền buộc quanh
  {
    const [x0, z0, x1, z1] = BASIN, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, side = (x, z, ry, l) => P.items.push({ id: 'bờ hào', x, z, y: 0, ry, sx: l / 8 });
    for (let i = 0; i < 4; i++) { const l = (x1 - x0) / 4, x = x0 + (i + 0.5) * l; side(x, z0, 0, l); side(x, z1, Math.PI, l); }
    for (let i = 0; i < 2; i++) { const l = (z1 - z0) / 2, z = z0 + (i + 0.5) * l; side(x0, z, HALF, l); side(x1, z, -HALF, l); }
    P.items.push({ id: 'cầu hào', x: mx, z: mz, y: 0, ry: 0 }); paint(mx - 3.4, z0 - 0.5, mx + 3.4, z1 + 0.5, G.đáLát); for (const e of [-1, 1]) solid(mx + e * 3.5, mz, 0.35, 7);
    for (const e of [-1, 1]) {
      for (const d of [6.6, 10.6]) { put('rào sắt', mx + e * d, z1 + 0.8, {}, [2, 0.15]); put('rào sắt', mx + e * d, z0 - 0.8, {}, [2, 0.15]); }
      const px = mx + e * 14.5; for (const z of [z0 + 2.2]) { P.items.push({ id: 'cầu nhỏ', x: px, z, y: 0, ry: 0 }); paint(px - 1.4, z0 - 0.5, px + 1.4, z0 + 4.4, G.đáLát); }
      for (const [dx, dz, id, ry] of [[8, 3, 'thuyền chèo', HALF], [11.4, 3.2, 'thuyền chèo', HALF + 0.12], [9.6, 9, 'thuyền buồm cuộn', 0]]) P.items.push({ id, x: mx + e * dx, z: z0 + dz, y: -SEA, ry, bob: 0.6, ship: 1 });
      lamp(mx + e * 4.6, z0 - 1.4); lamp(mx + e * 4.6, z1 + 1.4); lamp(px + e * 2.2, z0 - 1.2);
      for (const d of [8, 13]) { put('ghế', mx + e * d, z0 - 3.4, {}, [0.8, 0.3]); for (const q of [-0.42, 0.42]) spot('ghế', mx + e * d + q, z0 - 2.9, { dir: 0 }); }
      put(e < 0 ? 'sạp cá' : 'sạp vải', mx + e * 9, z0 - 6.6, {}, [1.5, 0.7]); spot('sạp', mx + e * 9, z0 - 7.75, { dir: 0 }); spot('dạo ngoài', mx + e * 9, z0 - 4.9, { dir: 4 }); put('chồng thùng', px + e * 1.8, z0 - 3.4, {}, 0.8);
    }
    spot('dạo ngoài', mx, z0 - 2.6); spot('dạo ngoài', mx + 1, mz);
  }
  for (const [x, z] of P.stairLamps) if (!P.solids.some((q) => q.r && Math.hypot(q.x - x, q.z - z) < q.r + 0.5)) lamp(x, z);
  dress(P, { CX, WORLD, CELL, NX, NZ, G, ringDist, quarter, put, paint, disc, round, house, sizeOf: SIZE, lanes, QUAY, PIERS, BASIN, TERRACES, MIX, WALLWASH, ROOFS, avenue, alley });
  // đèn trước cửa các công trình; Lầu Đèn Đỏ hắt sáng đỏ
  for (const h of P.marks) if (h.id !== 'cối xay gió') { const hot = h.id === 'lầu đèn đỏ', y = height(h.x, h.front + 1); for (const e of h.w > 12 ? [-1, 1] : [0]) P.lamps.push([h.x + e * h.w * 0.3, h.front + 1.3, y + 2.7, hot ? 6.5 : 5, hot ? '#ff3a24' : '#ffae5a', 1]); }
  // gờ tối quanh chân nhà để nhà không như đặt hờ trên đất
  for (const q of P.solids) { if (q.r || Math.abs(q.s) > 0.01 && Math.abs(q.c) > 0.01) continue; const w = (Math.abs(q.c) > 0.5 ? q.hw : q.hd) + 0.7, h = (Math.abs(q.c) > 0.5 ? q.hd : q.hw) + 0.7, i0 = Math.max(0, Math.floor((q.x - w - WORLD.x0) / CELL)), i1 = Math.min(NX - 1, Math.floor((q.x + w - WORLD.x0) / CELL)), j0 = Math.max(0, Math.floor((q.z - h - WORLD.z0) / CELL)), j1 = Math.min(NZ - 1, Math.floor((q.z + h - WORLD.z0) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) P.shade[j * NX + i] = 255; }
  return P;
}
