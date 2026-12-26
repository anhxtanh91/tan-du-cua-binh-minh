// Số liệu hải chiến: tàu bán ở xưởng, mức nâng cấp, tàu cướp, các chuyến ra khơi.
export const SHIPS = [
  { id: 'haiau', name: 'Hải Âu', price: 250, hp: 180, guns: 3, dmg: 12, speed: 12, turn: 1.45, reload: 2.3, about: 'Thuyền một cột buồm, nhẹ và nhanh. 3 pháo mỗi mạn.' },
  { id: 'songbac', name: 'Sóng Bạc', price: 900, hp: 310, guns: 4, dmg: 14, speed: 11.3, turn: 1.2, reload: 2.4, about: 'Tàu hai cột buồm, cân bằng giữa tốc độ và hoả lực. 4 pháo mỗi mạn.' },
  { id: 'binhminh', name: 'Bình Minh', price: 2200, hp: 520, guns: 6, dmg: 16, speed: 10.6, turn: 1.0, reload: 2.6, about: 'Chiến hạm ba cột buồm, vỏ gỗ sồi. 6 pháo mỗi mạn.' },
];
export const shipOf = (id) => SHIPS.find((s) => s.id === id);
export const UPGRADES = [
  { id: 'gun', name: 'Pháo đồng', gain: 'mỗi viên đạn mạnh hơn 18%' },
  { id: 'hull', name: 'Vỏ tàu', gain: 'tàu bền hơn 20%' },
  { id: 'sail', name: 'Buồm và bánh lái', gain: 'chạy và xoay nhanh hơn 7%' },
];
export const MAX_LV = 3;
/** Giá nâng lên bậc lv (1..3). */
export const upgradeCost = (ship, lv) => Math.round((60 + ship.price * 0.14) * lv / 10) * 10;
/** Tiền sửa phần vỏ đã mất (lost 0..1). */
export const repairCost = (ship, lost) => Math.ceil(lost * (20 + ship.price * 0.06));
/** Chỉ số ra trận của tàu kèm nâng cấp up = {gun, hull, sail}. */
export function fitted(ship, up = {}) {
  const k = (id, f) => 1 + (up[id] ?? 0) * f;
  return { ...ship, hp: Math.round(ship.hp * k('hull', 0.2)), dmg: ship.dmg * k('gun', 0.18), speed: ship.speed * k('sail', 0.07), turn: ship.turn * k('sail', 0.07) };
}

/** Tàu cướp. keep: khoảng cách ưa đánh, range: tầm pháo, gold: vàng khi đánh chìm, mortar: bắn cối có vòng báo trước. */
export const FOES = {
  xuong: { name: 'Xuồng cướp', hp: 76, guns: 1, dmg: 8, speed: 10.4, turn: 1.7, reload: 3, keep: 17, range: 34, gold: 45 },
  mui: { name: 'Thuyền mái sọc', hp: 125, guns: 2, dmg: 8, speed: 7, turn: 0.9, reload: 3.8, keep: 32, range: 42, gold: 90, crates: 2 },
  buomdo: { name: 'Tàu buồm đỏ', hp: 230, guns: 4, dmg: 8, speed: 8.4, turn: 0.85, reload: 4, keep: 28, range: 46, gold: 150, crates: 1 },
  coi: { name: 'Tàu cối', hp: 160, guns: 0, dmg: 26, speed: 6.4, turn: 0.8, reload: 5, keep: 48, range: 66, gold: 130, mortar: 1, crates: 1 },
  rangvang: { name: 'Thuyền trưởng Răng Vàng', hp: 560, guns: 6, dmg: 9, speed: 8.6, turn: 0.8, reload: 4, keep: 26, range: 50, gold: 420, crates: 4, boss: 1, mortar: 1, call: ['xuong', 'xuong'] },
  hackinh: { name: 'Hắc Kình, soái hạm Hư Không', hp: 900, guns: 7, dmg: 8, speed: 8.2, turn: 0.7, reload: 3.6, keep: 28, range: 54, gold: 900, crates: 6, boss: 1, mortar: 3, call: ['xuong', 'xuong'] },
};

/** Việc đánh cướp, làm lần lượt. at: toán cướp ấy quanh quẩn ở đâu (toạ độ biển, islands.js), foes: tàu cướp, reward: thưởng khi chìm hết. */
export const TRIPS = [
  { name: 'Dọn vùng lộng', brief: 'Ba xuồng cướp chặn đường của dân chài ngay ngoài cửa vịnh.', at: [275, -160], foes: ['xuong', 'xuong', 'xuong'], reward: 120 },
  { name: 'Đoàn thuyền mái sọc', brief: 'Bọn buôn lậu chở của cướp về hang. Đánh chìm chúng, vớt lấy hàng.', at: [390, -212], foes: ['mui', 'mui', 'xuong', 'xuong'], reward: 180 },
  { name: 'Buồm đỏ', brief: 'Tàu buồm đỏ của Hư Không đã vào vùng khơi. Tránh mạn tàu của chúng.', at: [462, -108], foes: ['buomdo', 'buomdo', 'mui'], reward: 260 },
  { name: 'Hộ tống tàu buôn', brief: 'Tàu buôn Lục Bình chở thuốc cho làng đang chờ người đi cùng. Đừng để nó chìm.', at: [596, -240], foes: ['xuong', 'xuong', 'buomdo', 'coi'], ally: 1, reward: 340 },
  { name: 'Răng Vàng', brief: 'Thuyền trưởng Răng Vàng treo thưởng đầu cậu. Tìm và hạ hắn trước.', at: [724, -84], foes: ['rangvang', 'xuong', 'xuong'], reward: 500 },
  { name: 'Hắc Kình', brief: 'Soái hạm của Cướp Biển Hư Không. Hạ được nó, vùng biển này mới yên.', at: [768, -462], foes: ['hackinh', 'coi', 'buomdo'], reward: 1000 },
];
/** Các toán cướp lảng vảng, càng xa bến càng mạnh: [x, z, các tàu]. */
export const ROAM = [
  [300, -262, ['xuong']], [322, -88, ['xuong', 'xuong']], [330, -346, ['xuong']], [470, -250, ['mui']], [452, -372, ['xuong', 'mui']], [560, -128, ['xuong', 'xuong']], [420, 52, ['mui', 'xuong']],
  [580, -396, ['mui', 'mui']], [550, -4, ['buomdo']], [664, -338, ['buomdo']], [636, -56, ['mui', 'xuong']], [772, -198, ['coi', 'xuong']], [842, -262, ['buomdo']], [300, -490, ['buomdo']],
  [552, -524, ['coi', 'mui']], [640, -478, ['buomdo', 'buomdo']], [852, -20, ['buomdo', 'xuong']], [716, 58, ['coi', 'buomdo']],
];
/** Rương của tàu cướp chìm: [xác suất, vật phẩm]. Trùm thì chắc chắn có cả. */
export const TREASURE = [[0.45, 'potion'], [0.18, 'stamina'], [0.12, 'oil'], [0.1, 'holy']];
