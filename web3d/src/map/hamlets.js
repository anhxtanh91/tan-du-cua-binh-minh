// Chín xóm nhỏ 3, 4 nhà rải khắp các vùng, mỗi xóm một lối đất ra đường cái. Vài xóm có người giao nhiệm vụ mở đường (roads.js).
// Đặt lên bản đồ một lần (khoá JSON `xom`), chừa mọi nét vẽ và vật đã có, chỗ ra quái sát xóm thì bỏ; sau đó là đất, vật bình thường, sửa xoá được bằng F2.
import { BARE, CELL, coat, cover, key } from './terrain.js';
import { within } from './towns.js';
import { curve, reach } from './turn.js';
import { CATALOG } from '../editor/catalog.js';

const ROAD = 1, wares = Object.fromEntries(CATALOG.flatMap(([, l]) => l)), ALIAS = { 'ghế dài': wares['Ghế dài'], 'cột đèn': wares['Cột đèn'], 'dây phơi': wares['Dây phơi đồ'] };
/** at: giữa sân xóm; road: chỗ gặp đường cái; homes: nhà; yard: đồ trong sân; flip: lật trái phải cho các xóm khỏi giống nhau; folk: dân xóm [hình, tên, dx, dz, lời, đi qua lại tới]. */
export const XOM = [
  { name: 'Xóm Đá Ong', at: [60, -192], road: [38, -186], homes: ['nhà đá', 'nhà tranh', 'nhà đá'], yard: ['đống đá tảng', 'xe bò', 'đống củi', 'chồng hòm'],
    folk: [['porter', 'Phu đá Bren', 4.4, 6.4, ['Đá ở đây xốp như tổ ong mà chịu được cả trăm năm.', 'Cầu, giếng, tường nhà thờ ở Peacehaven đều lấy đá xóm này.']], ['grandma', 'Bà Nell', -5, -1, ['Mấy đêm nay nghe tiếng chuông dưới biển. Tuổi già hay nghe lầm.'], [-9, 3]]] },
  { name: 'Xóm Lưới Gió', at: [-14, -285], road: [14, -289], flip: true, homes: ['nhà tranh', 'nhà hồi gỗ', 'nhà tranh', 'nhà kho'], yard: ['giá lưới', 'giá cá', 'giá lưới', 'chồng thùng'],
    folk: [['farmer', 'Thợ đan lưới Joss', 5, 4.5, ['Lưới phơi trên gò này khô nhanh gấp đôi ngoài bến.']], ['girl', 'Bé Lim', -2, 5, ['Em đếm được ba con hải âu trên mái nhà!'], [4, 0]]] },
  { name: 'Xóm Bờ Đông', at: [188, -314], road: [164, -309], homes: ['nhà hồi gỗ', 'nhà tranh', 'nhà gạch'], yard: ['ruộng rau', 'giếng mái', 'cỏ khô', 'xe bò'],
    folk: [['farmer', 'Bác Harl', -6, 5, ['Nhìn sang bờ tây mà rợn. Sương đứng im, gió thổi cũng không nhúc nhích.']], ['hanna', 'Cô Wenna', 6, 6, ['Trấn Dawnlight ngay phía đông đây, mà không có giấy thì lính không cho vào.'], [0, 7]]] },
  { name: 'Xóm Đèn Sương', at: [104, -564], road: [122, -545], flip: true, homes: ['nhà tranh', 'nhà tranh', 'nhà hồi gỗ'], yard: ['lửa trại', 'giàn nho', 'bồn hoa', 'đống củi'],
    folk: [['ranger', 'Tuần rừng Lioren', -6, 4, ['Loài người ở lại xóm này thì được, vào Sylvalen thì đi nhẹ thôi.']], ['lady', 'Cô Thessaly', 6, 1, ['Hoa ở đây chỉ nở về đêm.'], [1, 6]]] },
  { name: 'Xóm Rêu', at: [132, -986], road: [154, -973], homes: ['nhà tranh', 'nhà đá', 'nhà tranh', 'nhà tranh'], yard: ['đống củi', 'lửa trại', 'bia tập', 'giàn nho'],
    folk: [['oldman1', 'Ông Cador', 3.4, 5, ['Rêu mọc phía nào thì phía ấy là bắc. Ở đây rêu mọc khắp, nên ai cũng lạc.']], ['ranger', 'Thợ săn Merrin', -6, 2, ['Có đám người lạ dựng trại đốn cây ở phía đông xóm, bên kia con đường. Tiếng rìu nghe cả đêm.'], [-2, 7]]] },
  { name: 'Xóm Thợ Mỏ', at: [1172, -1072], road: [1122, -1095], flip: true, homes: ['nhà đá', 'nhà đá', 'nhà kho'], yard: ['đống đá tảng', 'chồng hòm', 'xe bò', 'lửa trại'],
    folk: [['porter', 'Thợ mỏ Garrik', -5, 5, ['Sắt Iron-Soul tốt nhất vùng. Tiếc là giờ nằm bên kia đống đá.']], ['bram', 'Đầu bếp Hoban', 5.6, 5, ['Súp khoai với thịt muối. Ngồi xuống ăn đi rồi hẵng đi.']]] },
  { name: 'Xóm Đá Lửa', at: [1744, -1340], road: [1756, -1361], homes: ['nhà đá', 'nhà gạch', 'nhà kho'], yard: ['chồng hòm', 'máng nước', 'đống củi', 'xe bò'],
    folk: [['smith', 'Thợ rèn Ulf', 5, 4, ['Đá ở đây gõ vào nhau là toé lửa. Trẻ con không được đem vào kho rơm.']], ['elder_f', 'Bà Ragna', -5, 4, ['Người Dwarf thỉnh thoảng xuống đổi đá lấy bia.'], [0, 7]]] },
  { name: 'Xóm Cát Trắng', at: [2456, -632], road: [2480, -629], flip: true, homes: ['nhà tranh', 'nhà gạch', 'nhà tranh', 'nhà kho'], yard: ['chuồng gà', 'giá lưới', 'chồng thùng', 'giếng mái'],
    folk: [['merchant', 'Lái buôn Tamsin', 5, 5, ['Từ đây xuống Aethelport nửa ngày xe. Hàng quý thì thuê lính đi cùng.']], ['boy', 'Cu Rook', -3, 5, ['Lớn lên em làm lính cảng!'], [3, 1]]] },
  { name: 'Xóm Cuối Đường', at: [2604, -956], road: [2613, -933], homes: ['nhà đá', 'nhà đá', 'nhà hồi gỗ'], yard: ['lửa trại', 'cọc nhọn', 'chồng hòm', 'bia tập'],
    folk: [['guard2', 'Lính tiền đồn', -5, 5, ['Ban đêm nhìn sang bên kia luỹ, thấy mắt chúng sáng như đom đóm.']], ['oldwoman', 'Bà cụ Mads', 5, 5, ['Con trai tôi canh cổng luỹ. Tôi ở đây, nó về là thấy nhà ngay.']]] },
];
/** Chỗ nhà và đồ quanh sân; hai món cuối của YARD luôn là đèn và ghế. */
const HOMES = [[-10, -6.5, 5], [0, -9.5, -3], [10, -7, -5], [-12.5, 4, 4]], YARD = [[12.6, 3.5, 10], [-4.6, 0.6, 0], [5.6, -2, -15], [-9, 9.5, 20]], EXTRA = [['cột đèn', 5.2, -5.6], ['cột đèn', -5.4, 7.4], ['ghế dài', -4.6, -4], ['dây phơi', 14, -2.4], ['bồn hoa', 3.6, -5.8]];
export const inXom = (x, z, r = 17) => XOM.some(({ at: [u, v] }) => Math.hypot(x - u, z - v) < r);
export const XOM_FOLK = XOM.flatMap(({ at: [u, v], folk }) => folk.map(([sheet, name, dx, dz, say, to]) => ({ sheet, name, x: u + dx, z: v + dz, say, ...(to && { to: [u + to[0], v + to[1]] }) })));

/** d: bản đồ đã mở gói, đã trải mọi cảnh khác. Trả về bản có thêm các xóm. */
export function settleHamlets(d) {
  const a = [...(d.terrain?.a ?? [])], objects = [...(d.objects ?? [])], close = (x, z) => XOM.some(({ at: [u, v] }) => Math.abs(x - u) < 70 && Math.abs(z - v) < 45);
  const busy = new Set(), was = new Map(), cell = (x, z) => Math.floor(z) * 8192 + Math.floor(x);
  for (let i = 0; i + 5 < a.length; i += 6) { const x = a[i] * CELL, z = a[i + 1] * CELL; if (close(x, z)) { was.set(key(a[i], a[i + 1]), i); if (a[i + 2] || a[i + 4] >= 0) busy.add(cell(x, z)); } }
  const mesa = d.mesa ?? [], peaks = d.peaks ?? [], high = new Set();
  for (let i = 0; i + 3 < mesa.length; i += 4) { const x = mesa[i] * CELL, z = mesa[i + 1] * CELL; if (close(x, z)) { busy.add(cell(x, z)); high.add(key(mesa[i], mesa[i + 1])); } }
  for (let i = 0; i + 4 < peaks.length; i += 5) if (peaks[i + 3] > 0) { const [x, z, r] = peaks.slice(i, i + 3); if (close(x, z)) for (let q = -r; q <= r; q++) for (let s = -r; s <= r; s++) if (Math.hypot(q, s) < r) busy.add(cell(x + q, z + s)); }
  for (const o of objects) if (close(o.x, o.z)) for (let q = -1; q <= 1; q++) for (let s = -1; s <= 1; s++) busy.add(cell(o.x + q, o.z + s));
  const free = (x, z, w) => { for (let q = -w; q <= w; q++) for (let s = -w; s <= w; s++) if (busy.has(cell(x + q, z + s))) return false; return !(d.towns ?? []).some((t) => within(t, x, z, w + 6)); };
  const soil = new Map(), wave = (x, z) => 0.25 * Math.sin(x * 0.31 + z * 0.17) + 0.15 * Math.sin(z * 0.53 - x * 0.37);
  const paint = (x0, z0, x1, z1, f) => { for (let iz = Math.ceil(z0 / CELL); iz * CELL <= z1; iz++) for (let ix = Math.ceil(x0 / CELL); ix * CELL <= x1; ix++) { const c = f(ix * CELL, iz * CELL), n = key(ix, iz); if (c > 0.02 && !(soil.get(n)?.[2] >= c)) soil.set(n, [ix, iz, c]); } };
  const patch = (X, Z, R) => paint(X - R - 2, Z - R - 2, X + R + 2, Z + R + 2, (x, z) => { const t = Math.atan2(z - Z, x - X); return cover(Math.hypot(x - X, z - Z), R * (1 + 0.09 * Math.sin(3 * t + X) + 0.06 * Math.sin(7 * t + Z))); });
  for (const { at: [X, Z], road: [u, v], homes, yard, flip } of XOM) {
    const k = flip ? -1 : 1, add = (p, x, z, r, w) => { if (free(x, z, w)) objects.push({ p: ALIAS[p] ?? `xây:${p}`, x, z, g: 0, dy: 0, r, s: 1 }); };
    homes.forEach((p, i) => { const [x, z, r] = HOMES[i]; add(p, X + x * k, Z + z, r * k, 3); patch(X + x * k, Z + z + 2.5, 3.8); });
    yard.forEach((p, i) => { const [x, z, r] = YARD[i]; add(p, X + x * k, Z + z, r * k, 1); });
    for (const [p, x, z] of EXTRA) add(p, X + x * k, Z + z, 0, 1);
    patch(X, Z + 1, 6.4);
    const ex = u - X, ez = v - Z, lane = curve([[X, Z + 1], [X + ex * 0.35 - ez * 0.12, Z + ez * 0.35 + ex * 0.12], [X + ex * 0.7 + ez * 0.08, Z + ez * 0.7 - ex * 0.08], [u, v]]), xs = lane.map((p) => p[0]), zs = lane.map((p) => p[1]);
    paint(Math.min(...xs) - 4, Math.min(...zs) - 4, Math.max(...xs) + 4, Math.max(...zs) + 4, (x, z) => cover(reach(x, z, [lane]) + wave(x, z), 1.4));
  }
  const read = (n) => (n ? BARE.map((_, i) => (Math.floor(n / 32 ** i) % 32) / 31) : BARE), write = (p) => p.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0);
  for (const [n, [ix, iz, c]] of soil) {
    if (high.has(n)) continue;
    const i = was.get(n);
    if (i === undefined) a.push(ix, iz, 0, 0, -1, write(coat(BARE, ROAD, c)));
    else if (!a[i + 2] && a[i + 4] < 0) { const p = read(a[i + 5]); if (p.every((v, m) => m === ROAD || v < 0.02) && c > p[ROAD]) a[i + 5] = write(coat(BARE, ROAD, c)); }
  }
  return { ...d, xom: 1, terrain: { ...d.terrain, a }, objects, spawns: (d.spawns ?? []).filter((s) => s.l || !inXom(s.x, s.z, 42)) };
}
