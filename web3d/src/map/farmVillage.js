// Làng Lúa Vàng: làng nông dân giữa cánh đồng lúa mì lớn, ở đồng trống phía nam Dawnlight, sát đường bờ nam và Sông Gương.
// Đặt lên bản đồ một lần (khoá JSON `farm`), chừa mọi nét vẽ và vật đã có; sau đó là đất, vật bình thường, sửa xoá được bằng F2.
import { BARE, CELL, coat, cover, key } from './terrain.js';
import { within } from './towns.js';
import { curve, reach } from './turn.js';
import { CATALOG } from '../editor/catalog.js';

const ROAD = 1, wares = Object.fromEntries(CATALOG.flatMap(([, l]) => l));
const hash = (a, b, c = 0) => { let h = Math.imul(Math.round(a * 8), 374761393) ^ Math.imul(Math.round(b * 8), 668265263) ^ Math.imul(c, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** Tâm và bán kính để gọi tên vùng. */
export const FARM = { name: 'Làng Lúa Vàng', x: 362, z: -26, r: 92 };

/** Lối đất [nửa bề rộng, các điểm]: trục từ đường bờ nam qua ruộng vào sân làng, đường làng đông tây, ngõ sau, lối ra bến sông. */
const LANES = [
  [2, [[360, 61], [359, 50], [364, 34], [360, 16], [365, -2], [361, -18], [362, -30]]],
  [1.9, [[412, -38], [400, -43], [388, -39], [376, -43], [362, -41], [348, -44], [336, -39], [322, -42], [311, -38]]],
  [1.5, [[388, -40], [391, -52], [385, -66], [396, -70]]], [1.5, [[340, -41], [339, -54], [345, -66], [332, -68]]],
  [1.5, [[362, -48], [363, -62], [360, -78], [346, -88]]],
  [1.3, [[411, -38], [424, -33], [434, -36], [441, -33]]],
];
/** Sân đất quanh giếng, trước kho. */
const YARDS = [[362, -40, 10.5], [398, -69, 7], [331, -67, 7], [381, -67, 5], [346, -67, 5]];

/** Nhà cửa, đồ đạc: [vật, x, z, góc, cỡ]. Nhà quay mặt về nam. */
const HOUSES = [
  ['nhà tranh', 408, -51, 4], ['nhà hồi gỗ', 398, -53, -3], ['nhà tranh', 381, -52, 5], ['quán rượu', 372, -54.5], ['nhà đá', 353.5, -54, -3], ['nhà gạch', 346, -55, 2], ['nhà tranh', 331, -50, -5], ['nhà hồi gỗ', 321, -53, 4], ['nhà tranh', 311, -49, -4],
  ['nhà kho', 404, -77], ['nhà hồi gỗ', 381, -75, -4], ['nhà tranh', 371, -72, 5], ['nhà tranh', 350, -76, 3], ['nhà kho', 326, -76], ['nhà hồi gỗ', 340, -78, -3],
  ['cối xay gió', 422, -45, 0, 1.15], ['cối xay gió', 302, -36, 0, 1.15],
];
const YARD = [
  ['giếng mái', 362, -41], ['bàn ăn', 370, -45.5], ['bàn ăn', 374.5, -44, 20], ['chồng thùng', 378.6, -47], ['sạp rau', 352, -38, 8], ['sạp bánh', 356, -48.5], ['ghế dài', 367, -34.5], ['ghế dài', 356.5, -35, 10], ['bồn hoa', 358, -51.5], ['bồn hoa', 349.5, -50.5],
  ['cột đèn', 367, -47.5], ['cột đèn', 355.5, -44.5], ['cột đèn', 366, -28], ['cột đèn', 386, -44], ['cột đèn', 402, -47], ['cột đèn', 341.5, -46], ['cột đèn', 326, -46], ['cột đèn', 363.5, 47], ['cột đèn', 356.5, 24], ['cột đèn', 369, 4],
  ['xe bò', 390, -46.5, 10], ['xe bò', 366.5, 15, 80], ['xe bò', 337, -69, -15], ['cỏ khô', 394, -78, 12], ['cỏ khô', 411, -72, -8], ['cỏ khô', 318, -72, 5], ['cỏ khô', 335, -74, 70], ['máng nước', 409, -65], ['máng nước', 322, -66, 8],
  ['chuồng gà', 389, -57], ['chuồng gà', 317, -60], ['đống củi', 403, -49, 5], ['đống củi', 326.5, -56], ['đống củi', 376, -77], ['dây phơi', 390, -76, 6], ['dây phơi', 355, -71, -8], ['giá phơi vải', 316, -46], ['chồng hòm', 398, -79], ['chồng hòm', 331.5, -73], ['chồng thùng', 409.5, -79], ['xích đu', 367, -66],
  ['giàn nho', 306, -58], ['giàn nho', 306, -61], ['giàn nho', 306, -64], ['giàn nho', 310, -58], ['giàn nho', 310, -61], ['giàn nho', 310, -64],
  ['thùng ong', 326, -92], ['thùng ong', 329, -94], ['thùng ong', 332, -92], ['thùng ong', 328, -90],
];

/** Hai cánh đồng hai bên trục làng: thửa W x D mét, chừa bờ đi lại; vài thửa trồng rau, vài thửa mới gặt có kiện rơm. */
const W = 12, D = 9, COLS = [[375.5, 388, 402.5, 415, 427.5], [348, 335.5, 321, 308.5, 296]], ROWS = [-24, -14.7, -3.4, 5.9, 17.2, 26.5, 37.8, 47.1];
const GREENS = new Set(['0,2,1', '0,0,4', '1,1,2', '1,3,0', '0,3,6']), CUT = new Set(['0,1,3', '0,3,1', '1,0,4', '1,2,3', '0,1,6']), SCARE = new Set(['0,0,2', '0,2,4', '0,4,3', '1,1,1', '1,1,4', '1,3,3']);

const FOLK_AT = (sheet, name, x, z, say, more) => ({ sheet, name, x, z, say, ...more });
/** Dân làng; to: đi qua lại tới chỗ ấy. */
export const FARMERS = [
  FOLK_AT('oldman1', 'Trưởng làng Hobart', 364.5, -37, ['Chào mừng tới Làng Lúa Vàng. Quá nửa bánh mì trên bàn ăn ở Aurelia mọc lên từ cánh đồng này.', 'Trước kia lúa mọc sát chân tường kinh đô. Vua thu đất làm bãi trống phòng thủ, thế là cả bọn dắt nhau ra đây khai hoang.']),
  FOLK_AT('bram', 'Chủ quán Bông Lúa', 373, -49, ['Bia lúa mì nhà nấu, uống xong là hết mỏi. Ngồi nghỉ chân đi.'], { rest: true }),
  FOLK_AT('hanna', 'Chị gặt Mirelle', 381.8, 0, ['Gặt từ lúc gà gáy mà nhìn lên vẫn thấy vàng rực tới tận sông.', 'Đi trong ruộng thì cứ men theo bờ, đừng giẫm lên lúa của người ta.'], { to: [381.8, 32] }),
  FOLK_AT('farmer', 'Bác cày Tobias', 395.2, -9, ['Đất này trăm năm chưa ai cày, bón gì cũng tốt.', 'Năm nay được mùa. Lo mỗi chuyện ai canh kho.'], { to: [395.2, 22] }),
  FOLK_AT('farmer', 'Thợ gặt Wim', 341.8, 11.5, ['Bù nhìn của tôi đan đấy. Quạ sợ, mà thằng cháu tôi cũng sợ.'], { to: [341.8, -20] }),
  FOLK_AT('hanna', 'Cô bó lúa Lise', 328.2, 22, ['Bó mười hai lượm thành một đụn, đụn nào lệch là trưởng làng bắt làm lại.'], { to: [328.2, -9] }),
  FOLK_AT('porter', 'Thợ xay Gus', 418.5, -40, ['Gió sông thổi quanh năm nên cối của tôi chẳng khi nào nghỉ.', 'Bột mới xay còn ấm. Mang về bảo mẹ nướng bánh cho.']),
  FOLK_AT('girl', 'Bé Nan', 356, -31, ['Anh chơi trốn tìm không? Trốn trong ruộng lúa là không ai thấy luôn!'], { to: [369, -31], speed: 1.9 }),
  FOLK_AT('grandma', 'Bà lang Odette', 349.5, -47.5, ['Mật ong, cúc dại, với một ít rượu của ông Bram. Vết thương nào cũng khép miệng.'], { sell: 24 }),
  FOLK_AT('elder_f', 'Bà Tilda nuôi gà', 391.5, -54, ['Mất ba con gà trong một tuần. Sói hay cướp thì cũng tham ăn như nhau.']),
];

const LONE = /nhà|quán|cối xay/;
/** d: bản đồ đã mở gói, đã trải cảnh (deco.js). Trả về bản có thêm làng. */
export function settleFarm(d) {
  const a = [...(d.terrain?.a ?? [])], objects = [...(d.objects ?? [])], inTown = (x, z, r) => (d.towns ?? []).some((t) => within(t, x, z, r));
  // chỗ đã bận từ trước: lưới 1 m
  const busy = new Set(), cell = (x, z) => Math.floor(z) * 8192 + Math.floor(x), was = new Map(), near = (x, z) => Math.abs(x - FARM.x) < 110 && Math.abs(z - FARM.z) < 110;
  for (let i = 0; i + 5 < a.length; i += 6) { const x = a[i] * CELL, z = a[i + 1] * CELL; if (near(x, z)) { was.set(key(a[i], a[i + 1]), i); if (a[i + 2] || a[i + 4] >= 0 || a[i + 5]) busy.add(cell(x, z)); } }
  for (let i = 0; i + 3 < (d.mesa ?? []).length; i += 4) { const x = d.mesa[i] * CELL, z = d.mesa[i + 1] * CELL; if (near(x, z)) busy.add(cell(x, z)); }
  for (let i = 0; i + 4 < (d.peaks ?? []).length; i += 5) if (d.peaks[i + 3] > 0) { const [x, z, r] = d.peaks.slice(i, i + 3); if (Math.hypot(x - FARM.x, z - FARM.z) < 110 + r) for (let q = -r; q <= r; q++) for (let s = -r; s <= r; s++) if (Math.hypot(q, s) < r) busy.add(cell(x + q, z + s)); }
  for (const o of objects) if (near(o.x, o.z)) for (let q = -2; q <= 2; q++) for (let s = -2; s <= 2; s++) busy.add(cell(o.x + q, o.z + s));
  const free = (x, z, w, h = w) => { for (let q = -w; q <= w; q++) for (let s = -h; s <= h; s++) if (busy.has(cell(x + q, z + s))) return false; return !inTown(x, z, Math.max(w, h) + 6); };
  const add = (p, x, z, r = 0, s = 1, more) => { objects.push({ p: p.includes('/') ? p : `xây:${p}`, x, z, g: 0, dy: 0, r, s, ...more }); };

  // ---------------------------------------------------------------- đất: lối đi, sân, bờ ruộng
  const lanes = LANES.map(([r, l]) => [r, curve(l)]), soil = new Map();
  const paint = (x0, z0, x1, z1, f) => { for (let iz = Math.ceil(z0 / CELL); iz * CELL <= z1; iz++) for (let ix = Math.ceil(x0 / CELL); ix * CELL <= x1; ix++) { const x = ix * CELL, z = iz * CELL, c = f(x, z), n = key(ix, iz); if (c > 0.02 && !inTown(x, z, 0) && !(soil.get(n)?.[2] >= c)) soil.set(n, [ix, iz, c]); } };
  const wave = (x, z) => 0.25 * Math.sin(x * 0.31 + z * 0.17) + 0.15 * Math.sin(z * 0.53 - x * 0.37);
  for (const [r, l] of lanes) paint(Math.min(...l.map((p) => p[0])) - r - 2, Math.min(...l.map((p) => p[1])) - r - 2, Math.max(...l.map((p) => p[0])) + r + 2, Math.max(...l.map((p) => p[1])) + r + 2, (x, z) => cover(reach(x, z, [l]) + wave(x, z), r));
  const patch = (X, Z, R) => paint(X - R - 2, Z - R - 2, X + R + 2, Z + R + 2, (x, z) => { const t = Math.atan2(z - Z, x - X); return cover(Math.hypot(x - X, z - Z), R * (1 + 0.09 * Math.sin(3 * t + X) + 0.06 * Math.sin(7 * t + Z))); });
  for (const y of YARDS) patch(...y);

  // ---------------------------------------------------------------- nhà và đồ đạc
  for (const [p, x, z, r = 0, s = 1] of HOUSES) if (free(x, z, 4)) { add(p, x, z, r, s); patch(x, z + 2.5, 4); }
  for (const [p, x, z, r = 0, s = 1] of YARD) if (free(x, z, 1)) add({ 'ghế dài': wares['Ghế dài'], 'cột đèn': wares['Cột đèn'], 'dây phơi': wares['Dây phơi đồ'], 'thùng ong': wares['Thùng ong'] }[p] ?? p, x, z, r, s);
  if (!objects.some((o) => o.w === 'lua_vang') && free(355.5, 54, 0)) add('biển gỗ', 355.5, 54, 0, 1, { w: 'lua_vang' });

  // ---------------------------------------------------------------- ruộng
  COLS.forEach((cols, side) => cols.forEach((X, i) => ROWS.forEach((Z, j) => {
    const id = `${side},${i},${j}`;
    if (!free(X, Z, W / 2 + 1, D / 2 + 1) || lanes.some(([r, l]) => [-0.5, 0, 0.5].some((q) => [-0.5, 0, 0.5].some((s) => reach(X + q * W, Z + s * D, [l]) < r + 0.4)))) return;
    paint(X - W / 2 - 2, Z - D / 2 - 2, X + W / 2 + 2, Z + D / 2 + 2, (x, z) => cover(Math.max(Math.abs(x - X) - W / 2, Math.abs(z - Z) - D / 2) + wave(x, z), 0.7));
    if (CUT.has(id)) for (const [q, s, r] of [[-3.6, -2.2, 8], [1.4, -1.6, -12], [4.2, 2, 20], [-2, 2.4, -5]]) add('cỏ khô', X + q, Z + s, r);
    else add(GREENS.has(id) ? 'ruộng rau rộng' : 'ruộng lúa rộng', X, Z);
    if (SCARE.has(id)) add('bù nhìn', X + 1.5, Z + 0.3, 6);
  })));

  // ---------------------------------------------------------------- vườn cây ăn quả sau làng, bụi hoa, rơm rạ rải rác; hàng rào men lối vào
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const x = 342 + i * 6.2 + (hash(i, j) - 0.5) * 1.6, z = -108 + j * 5.6 + (hash(j, i, 1) - 0.5) * 1.4; if (free(x, z, 1) && lanes.every(([r, l]) => reach(x, z, [l]) > r + 1.4)) add('spr:env/tree_fruit.png', x, z, hash(i, j, 2) < 0.5 ? 15 : 0, 0.95 + hash(i, j, 3) * 0.25); }
  const at = objects.slice(d.objects?.length ?? 0), gap = (x, z, k) => at.every((o) => Math.hypot(o.x - x, o.z - z) > (LONE.test(o.p) ? 5 : /rộng/.test(o.p) ? 8 : 1.6) + k);
  for (let i = 0; i < 260; i++) { const x = 300 + hash(i, 1) * 124, z = -84 + hash(i, 2) * 56, h = hash(i, 3), p = ['bush', 'flower', 'flower', 'hay', 'bush', 'crates', 'stump', 'flower', 'stone'][Math.floor(h * 9)]; if (!free(x, z, 1) || !gap(x, z, 0.5) || lanes.some(([r, l]) => reach(x, z, [l]) < r + 0.8) || (/crates|hay/.test(p) && !gap(x, z, 1.5))) continue; const o = { x, z, p: 'x' }; at.push(o); add(`spr:env/${p}.png`, x, z, h * 90 % 1 < 0.5 ? 15 : 0, 0.85 + hash(i, 4) * 0.35); }
  const rail = wares['Hàng rào gỗ dài'];
  for (const [x, z, r] of [[402, -34, 3], [392.5, -33.5, -4], [383, -34.2, 2], [343, -34.5, 3], [333, -33.8, -3], [323, -35, 4], [370.5, 52, 92], [354, 40, 88]]) if (free(x, z, 1) && lanes.every(([w, l]) => reach(x, z, [l]) > w + 0.6)) add(rail, x, z, r);

  // ---------------------------------------------------------------- ghi đất: nét có sẵn giữ nguyên, chỉ nối thêm đất vào mép đường cũ
  const read = (n) => (n ? BARE.map((_, i) => (Math.floor(n / 32 ** i) % 32) / 31) : BARE), write = (p) => p.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0);
  const high = new Set();
  for (let i = 0; i + 3 < (d.mesa ?? []).length; i += 4) if (near(d.mesa[i] * CELL, d.mesa[i + 1] * CELL)) high.add(key(d.mesa[i], d.mesa[i + 1]));
  for (const [n, [ix, iz, c]] of soil) {
    if (high.has(n)) continue;
    const i = was.get(n);
    if (i === undefined) a.push(ix, iz, 0, 0, -1, write(coat(BARE, ROAD, c)));
    else if (!a[i + 2] && a[i + 4] < 0) { const p = read(a[i + 5]); if (p.every((v, m) => m === ROAD || v < 0.02) && c > p[ROAD]) a[i + 5] = write(coat(BARE, ROAD, c)); }
  }
  return { ...d, farm: 1, terrain: { ...d.terrain, a }, objects };
}
