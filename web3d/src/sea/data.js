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

/** Các chuyến ra khơi, mở lần lượt. foes: tàu cướp, time: phút, reward: thưởng lần đầu (đi lại thì còn 40%). */
export const TRIPS = [
  { name: 'Dọn vùng lộng', brief: 'Ba xuồng cướp chặn đường của dân chài. Đánh chìm cả ba.', foes: ['xuong', 'xuong', 'xuong'], time: 6, reward: 120 },
  { name: 'Đoàn thuyền mái sọc', brief: 'Bọn buôn lậu chở của cướp về hang. Chặn chúng lại, vớt hàng trôi trên biển.', foes: ['mui', 'mui', 'xuong', 'xuong'], time: 7, reward: 180 },
  { name: 'Buồm đỏ', brief: 'Tàu buồm đỏ của Hư Không đã vào vùng khơi. Tránh mạn tàu của chúng.', foes: ['buomdo', 'buomdo', 'mui'], time: 8, reward: 260 },
  { name: 'Hộ tống tàu buôn', brief: 'Tàu buôn Lục Bình chở thuốc cho làng. Giữ cho nó còn nổi tới khi hết cướp.', foes: ['xuong', 'xuong', 'buomdo', 'coi'], ally: 1, time: 8, reward: 340 },
  { name: 'Răng Vàng', brief: 'Thuyền trưởng Răng Vàng treo thưởng đầu cậu. Tìm và hạ hắn trước.', foes: ['rangvang', 'xuong', 'xuong'], time: 10, reward: 500 },
  { name: 'Hắc Kình', brief: 'Soái hạm của Cướp Biển Hư Không. Hạ được nó, vùng biển này mới yên.', foes: ['hackinh', 'coi', 'buomdo'], time: 12, reward: 1000, dusk: 1 },
];
/** Tuần tra tự do: tàu cướp càng về sau càng đông. */
export const patrol = (n) => ({ name: 'Tuần tra ngoài khơi', brief: 'Không có đích, không hết giờ. Đánh tới khi nào muốn về.', foes: ['xuong', 'mui', 'buomdo'].slice(0, 2 + (n > 1)), time: 0, reward: 0, endless: 1 });
