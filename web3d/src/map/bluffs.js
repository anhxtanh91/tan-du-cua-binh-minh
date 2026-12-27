// Mỏm cao: vách dựng bốn phía, một lối leo nối bằng đường mòn từ đường cái, trên đỉnh có một nơi đáng để lên (miếu, nghĩa địa, tháp canh, trại cừu…) và nhìn được xuống cả vùng bên dưới.
// Không mỏm nào nằm trên đường bắt buộc phải qua. Từ dưới đất đã thấy lửa, khói, tháp trên đỉnh. highland.js chọn chỗ và đắp đất, summits.js lo việc xảy ra trên đỉnh.
import { CATALOG } from '../editor/catalog.js';

const wares = Object.fromEntries(CATALOG.flatMap(([, l]) => l)), RAIL = wares['Hàng rào gỗ'], DEAD = 'spr:env/tree_dead.png', CLUMP = 'spr:hd2d/octo/grass_clump.png', ROCK = 'spr:env/rock2.png', FLOWER = 'spr:env/flower.png';
/** Rào quanh mép đỉnh, chừa phía lối lên; hai đầu ghi theo góc (độ, 0 là bắc). */
const rail = (from, to, n) => Array.from({ length: n }, (_, i) => ({ rail: from + ((to - from) * i) / (n - 1) }));
const at = (p, x, z, r = 0, s = 1) => ({ p: p.includes(':') || p.includes('|') ? p : `xây:${p}`, x, z, r, s });

/**
 * near: muốn ở quanh đâu (highland.js tìm bãi trống gần đó nhất), fix: đứng đúng chỗ ấy; r: bán kính đỉnh (m); up: cao hơn đất quanh đó mấy bậc; climb: lối leo.
 * put: đồ trên đỉnh, toạ độ tính từ tâm. gift: việc trên đỉnh (summits.js), at: chỗ đứng để làm việc ấy.
 */
export const BLUFFS = [
  { id: 'hai_dang', name: 'Mỏm Hải Đăng', fix: [-145.5, -357.5], r: 16.5, up: 2, climb: 'bậc đá', gift: null, put: rail(-70, 40, 6) },
  { id: 'nghia_dia', name: 'Nghĩa Địa Trên Đồi', near: [250, -190], r: 13, up: 2, climb: 'bậc đá', gift: 'mộ', at: [0, -5.6],
    put: [...rail(-125, 125, 11), at('bia mộ tròn', -6, -4.5, 6), at('bia mộ chữ thập', 0, -8, 0), at('bia mộ tròn', 6.4, -4, -8), at('bia mộ chữ thập', 7, 1.5, -5), at('bia mộ tròn', -7.6, 1.2, 8), at('mộ mới', 5, 6, 0), at(DEAD, -8.6, -7.4, 0, 1.3), at(ROCK, 9.6, -5.6), at(FLOWER, 0.9, -6.6), at(FLOWER, -5.2, -3.4), at('đuốc', -3.2, -8.4)] },
  { id: 'thap_canh', name: 'Tháp Canh Rạng Đông', near: [540, -640], r: 13, up: 2, climb: 'đường dốc', gift: 'tháp', at: [2.4, 3.2],
    put: [at('tháp canh', 0, -1), at('tường thành đổ', -8, -6.5, 20), at('chồng hòm', 5.6, -4), at('đống củi', -5.4, 3, 20), at('đuốc', 4.4, 1.6), at('đuốc', -3.4, 2.4), at(CLUMP, 8.6, 2)] },
  { id: 'trai_cuu', name: 'Trại Cừu Trên Mây', near: [860, -180], r: 15, up: 2, climb: 'đường dốc', gift: 'nghỉ', at: [2.6, 1.6],
    folk: { sheet: 'farmer', name: 'Người chăn cừu Alden', at: [-2.2, 1.2], say: ['Cỏ trên này ngọt hơn, sói lại không leo tới. Cừu nhà tôi khôn lắm, tự biết đường lên.', 'Ngồi xuống sưởi đi. Lên tận đây mà không ngắm mây thì phí.', 'Đêm quang trời, từ chỗ này đếm được đèn của cả ba thành phố.'] },
    put: [...rail(-60, 60, 6), at('nhà tranh', -7, -6, 8), at('cỏ khô', 6.6, -6.4, -12), at('máng nước', 7.8, -1.4, 60), at('lửa trại', 0.4, 1.4), at('đống củi', -8.6, 2.4, 70), at(CLUMP, 3, -8), at(CLUMP, 9, 4)] },
  { id: 'mieu_gio', name: 'Miếu Gió', near: [190, -900], r: 12, up: 2, climb: 'bậc đá', gift: 'miếu', at: [0, -3.4],
    put: [at('bàn thờ', 0, -5), at('cột đá', -5.6, -6), at('cột đá', 5.6, -6), at('cột gãy', -7.4, 0.6), at('cột đá', 7.4, 0.6), at('đuốc', -2.6, -3.6), at('đuốc', 2.6, -3.6), at('spr:hd2d/octo/dawn_cherry.png', -8, -6.6, 0, 1.1), at(FLOWER, 3.6, -1.4), at(FLOWER, -4, 1)] },
  { id: 'vong_da', name: 'Vòng Đá Nghe Sao', near: [330, -1150], r: 12, up: 2, climb: 'đường dốc', gift: 'sao', at: [0, 0.6],
    put: [at('vòng đá', 0, -1.4), at('tinh thể', -7.6, -5), at('tinh thể', 7.4, -5.6, 40, 0.8), at(ROCK, 8, 3), at(CLUMP, -8, 2)] },
  { id: 'quan_sat', name: 'Đài Quan Sát Iron-Soul', near: [1960, -1130], r: 14, up: 2, climb: 'bậc đá', gift: 'rương', at: [4.6, -3.2],
    put: [at('tháp thành', -4.6, -5), at('tường thành đổ', 3.4, -9), at('máy bắn đá', 0.6, 3.4, 90), at('rương gỗ', 4.6, -4.6), at('chồng hòm', 8, -1.6), at('cột cờ', -8.4, 2.6), at('đuốc', 1.4, -6)] },
  { id: 'mo_thuyen_truong', name: 'Mộ Thuyền Trưởng Vô Danh', near: [2260, -110], r: 12, up: 2, climb: 'bậc đá', gift: 'thuyền', at: [0, -3],
    put: [...rail(-75, 75, 6), at('bia mộ chữ thập', 0, -5, 0, 1.3), at('mỏ neo', -3.6, -5.4, 30), at('cột cờ', 4.2, -6), at('rương gỗ', 2, -4.6, -20), at('đuốc', -1.8, -4.8), at(FLOWER, 1, -3.6), at(DEAD, 8, 0.6, 0, 1.1)] },
  { id: 'phao_hieu', name: 'Đồi Pháo Hiệu', near: [2700, -1100], r: 13, up: 2, climb: 'đường dốc', gift: 'pháo', at: [0, 1.2],
    put: [at('lửa trại', 0, -1, 0, 1.5), at('tháp thành', -7, -5.6, 0, 0.9), at('cọc nhọn', 7.4, -5, -30), at('cọc nhọn', 8.6, 0.6, -80), at('lều lính', -7, 3, 20), at('giá vũ khí', 4.4, -7), at('chồng thùng', 5.6, 4)].map((o) => (o.p === 'xây:giá vũ khí' ? { ...o, p: 'spr:env/weapon_rack.png' } : o)) },
];

/** Đồ trên đỉnh của mỏm q đã nằm ở (x, z): các vật cho khoá `objects`. way: hướng lối lên (rad, 0 là bắc, theo chiều x tăng), không dựng rào chắn trước nó. */
export function dressing(q, x, z, way) {
  const out = [];
  for (const o of q.put) {
    if (o.rail === undefined) { out.push({ p: o.p, x: x + o.x, z: z + o.z, g: 0, dy: 0, r: o.r, s: o.s }); continue; }
    const a = (o.rail * Math.PI) / 180, R = q.r - 1.1, off = Math.abs(Math.atan2(Math.sin(a - way), Math.cos(a - way)));
    if (off * R > 3.6) out.push({ p: RAIL, x: x + Math.sin(a) * R, z: z - Math.cos(a) * R, g: 0, dy: 0, r: Math.round((-a * 180) / Math.PI), s: 1 });
  }
  return out;
}
