// Số liệu hải chiến: tàu bán ở xưởng, mức nâng cấp, tàu cướp, các chuyến ra khơi.
export const SHIPS = [
  { id: 'haiau', name: 'Hải Âu', price: 250, hp: 180, guns: 3, dmg: 12, speed: 12, turn: 1.45, reload: 2.3, about: 'Thuyền một cột buồm, nhẹ và nhanh. 3 pháo mỗi mạn.' },
  { id: 'songbac', name: 'Sóng Bạc', price: 900, hp: 310, guns: 4, dmg: 14, speed: 11.3, turn: 1.2, reload: 2.4, about: 'Tàu hai cột buồm, cân bằng giữa tốc độ và hoả lực. 4 pháo mỗi mạn.' },
  { id: 'binhminh', name: 'Bình Minh', price: 2200, hp: 520, guns: 6, dmg: 16, speed: 10.6, turn: 1.0, reload: 2.6, about: 'Chiến hạm ba cột buồm, vỏ gỗ sồi. 6 pháo mỗi mạn.' },
];
export const shipOf = (id) => SHIPS.find((s) => s.id === id);
/** Linh kiện vớt từ tàu cướp, dùng chung cho mọi tàu. rare: chỉ trùm mới có. */
export const PARTS = {
  barrel: { name: 'Nòng pháo' }, shot: { name: 'Thùng đạn' }, plank: { name: 'Ván gỗ sồi' }, mast: { name: 'Gỗ cột buồm' },
  goldgun: { name: 'Nòng pháo rồng', rare: 1, from: 'Răng Vàng' }, rack: { name: 'Khoá nạp liên hoàn', rare: 1, from: 'Răng Vàng' }, scale: { name: 'Vảy giáp Hắc Kình', rare: 1, from: 'Hắc Kình' }, void: { name: 'Vải buồm Hư Không', rare: 1, from: 'Hắc Kình' },
};
/** Bốn hạng mục nâng cấp. tiers: tên từng bậc, need(lv): linh kiện thường cho bậc ấy, rare: linh kiện hiếm cần từ bậc `from` (bậc đầu 1, bậc sau 2). */
export const UPGRADES = [
  { id: 'gun', name: 'Pháo', part: 'barrel', rare: 'goldgun', from: 4, need: (lv) => lv, gain: 'sát thương +18%', tiers: ['Pháo sắt rèn', 'Pháo đồng', 'Pháo nòng dài', 'Pháo đầu rồng', 'Pháo rồng lửa'] },
  { id: 'ammo', name: 'Khoang đạn', part: 'shot', rare: 'rack', from: 3, need: (lv) => lv + 1, gain: 'thêm 1 viên mỗi loạt', tiers: ['Giá đạn đôi', 'Khoang đạn rộng', 'Khoá nạp ba', 'Dàn pháo liên hoàn'] },
  { id: 'hull', name: 'Thân tàu', part: 'plank', rare: 'scale', from: 4, need: (lv) => lv, gain: 'máu tàu +20%', tiers: ['Ván sồi kép', 'Đai sắt', 'Vỏ bọc đồng', 'Giáp Hắc Kình', 'Long cốt Hắc Kình'] },
  { id: 'sail', name: 'Cột buồm', part: 'mast', rare: 'void', from: 4, need: (lv) => lv, gain: 'tốc độ, xoay trở +7%', tiers: ['Cột thông thẳng', 'Buồm vải dày', 'Cột buồm cao', 'Buồm Hư Không', 'Cột buồm bão tố'] },
];
/** Linh kiện cần để lên bậc lv của hạng mục u: [[mã, số lượng]…]. */
export const partsFor = (u, lv) => [[u.part, u.need(lv)], ...(lv >= u.from ? [[u.rare, lv - u.from + 1]] : [])];
/** Giá nâng lên bậc lv (1..5). */
export const upgradeCost = (ship, lv) => Math.round((60 + ship.price * 0.14) * lv / 10) * 10;
/** Tiền sửa phần vỏ đã mất (lost 0..1). */
export const repairCost = (ship, lost) => Math.ceil(lost * (20 + ship.price * 0.06));
/** Chỉ số ra trận của tàu kèm nâng cấp up = {gun, ammo, hull, sail}. guns: số viên mỗi loạt; look: phần nhìn thấy được trên tàu (ships.js). */
export function fitted(ship, up = {}) {
  const k = (id, f) => 1 + (up[id] ?? 0) * f, top = (id, c) => ((up[id] ?? 0) >= 4 ? c : '');
  return { ...ship, hp: Math.round(ship.hp * k('hull', 0.2)), dmg: ship.dmg * k('gun', 0.18), guns: ship.guns + (up.ammo ?? 0), speed: ship.speed * k('sail', 0.07), turn: ship.turn * k('sail', 0.07), look: top('gun', 'g') + top('hull', 'h') + top('sail', 's') };
}

/** Tàu cướp. keep: khoảng cách ưa đánh, range: tầm pháo, gold: vàng khi đánh chìm, mortar: bắn cối có vòng báo trước.
 * parts: [trung bình rơi mấy linh kiện, các loại], rare: trùm chắc chắn rơi một món, nửa phần được cả hai. */
export const FOES = {
  xuong: { name: 'Xuồng cướp', hp: 76, guns: 1, dmg: 8, speed: 10.4, turn: 1.7, reload: 3, keep: 17, range: 34, gold: 45, parts: [0.75, ['barrel', 'shot', 'plank', 'mast']] },
  mui: { name: 'Thuyền mái sọc', hp: 125, guns: 2, dmg: 8, speed: 7, turn: 0.9, reload: 3.8, keep: 32, range: 42, gold: 90, crates: 2, parts: [2, ['plank', 'mast', 'shot']] },
  buomdo: { name: 'Tàu buồm đỏ', hp: 230, guns: 4, dmg: 8, speed: 8.4, turn: 0.85, reload: 4, keep: 28, range: 46, gold: 150, crates: 1, parts: [2.5, ['barrel', 'mast', 'plank']] },
  coi: { name: 'Tàu cối', hp: 160, guns: 0, dmg: 26, speed: 6.4, turn: 0.8, reload: 5, keep: 48, range: 66, gold: 130, mortar: 1, crates: 1, parts: [2.5, ['shot', 'barrel']] },
  rangvang: { name: 'Thuyền trưởng Răng Vàng', hp: 560, guns: 6, dmg: 9, speed: 8.6, turn: 0.8, reload: 4, keep: 26, range: 50, gold: 420, crates: 4, boss: 1, mortar: 1, call: ['xuong', 'xuong'], parts: [6, ['barrel', 'shot', 'plank', 'mast']], rare: ['goldgun', 'rack'] },
  hackinh: { name: 'Hắc Kình, soái hạm Hư Không', hp: 900, guns: 7, dmg: 8, speed: 8.2, turn: 0.7, reload: 3.6, keep: 28, range: 54, gold: 900, crates: 6, boss: 1, mortar: 3, call: ['xuong', 'xuong'], parts: [9, ['barrel', 'shot', 'plank', 'mast']], rare: ['scale', 'void'] },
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
  [640, -400, ['mui', 'mui']], [550, -4, ['buomdo']], [664, -338, ['buomdo']], [690, -140, ['mui', 'xuong']], [772, -198, ['coi', 'xuong']], [842, -262, ['buomdo']], [300, -490, ['buomdo']],
  [552, -524, ['coi', 'mui']], [640, -478, ['buomdo', 'buomdo']], [852, -20, ['buomdo', 'xuong']], [716, 58, ['coi', 'buomdo']],
];
/** Vùng khơi xa: cướp ở đó dày dạn hơn, chở nhiều vàng và linh kiện hơn. */
ROAM.push(
  [1010, -140, ['mui', 'xuong']], [1120, 40, ['buomdo', 'xuong']], [1000, -360, ['coi', 'mui']], [1210, -330, ['buomdo', 'mui']], [1330, -60, ['buomdo', 'coi']], [1510, -210, ['buomdo', 'buomdo']], [1590, 70, ['coi', 'mui', 'mui']],
  [1110, -560, ['buomdo', 'buomdo']], [1400, -500, ['coi', 'buomdo']], [1590, -540, ['buomdo', 'buomdo', 'xuong']], [960, -760, ['mui', 'mui']], [1260, -780, ['buomdo', 'coi']], [1560, -840, ['coi', 'coi', 'mui']],
  [440, -760, ['xuong', 'mui']], [660, -800, ['buomdo', 'mui']], [380, -960, ['mui', 'mui']], [560, -1080, ['buomdo', 'xuong']], [800, -1010, ['coi', 'buomdo']], [420, -1240, ['buomdo', 'mui']], [700, -1270, ['buomdo', 'buomdo']], [1010, -1230, ['coi', 'buomdo']], [1290, -1180, ['buomdo', 'buomdo', 'mui']],
);
/** Tên vùng biển hiện trên hải đồ. */
export const region = ({ x, z }) => (x > 890 ? (z < -640 ? 'Biển Sương Đông' : 'Khơi Đông') : z < -640 ? 'Vịnh Bắc' : x < 260 ? 'Vịnh Bến Thuyền Gió' : 'Quần đảo Gió Lộng');
export const far = (x, z) => x > 890 || z < -640;
/** Tàu cướp ở khơi xa. */
export const veteran = (k) => ({ ...k, old: 1, name: `${k.name} dày dạn`, hp: Math.round(k.hp * 1.35), dmg: k.dmg * 1.15, gold: Math.round(k.gold * 1.6) });
/** Rương của tàu cướp chìm: [xác suất, vật phẩm]. Trùm thì chắc chắn có cả. */
export const TREASURE = [[0.45, 'potion'], [0.18, 'stamina'], [0.12, 'oil'], [0.1, 'holy']];
/** Trùm quay lại sau khi đã xong việc của chúng, lập hang mới ở khơi xa, để còn chỗ kiếm linh kiện hiếm. after: đã xong mấy việc, wait: hạ rồi thì bao nhiêu phút thật mới trở lại; mỗi lần trở lại một khoẻ hơn. */
export const REVENGE = [
  { id: 'rangvang', name: 'Răng Vàng báo thù', after: 5, at: [1210, -170], guard: ['xuong', 'mui'] },
  { id: 'hackinh', name: 'Tàu ma Hắc Kình', after: 6, at: [1430, -1000], guard: ['coi', 'buomdo'] },
];
export const REVENGE_WAIT = 8;
/** Chỉ số trùm khi đã bị hạ n lần. */
export const angrier = (k, n, name) => ({ ...k, name, hp: Math.round(k.hp * (1 + 0.2 * Math.min(n, 5))), dmg: k.dmg * (1 + 0.07 * Math.min(n, 5)) });
/** Tàu id chìm thì rơi linh kiện nào. */
export function spoils(id, more = 0) {
  const { parts: [n, pool], rare } = FOES[id], out = {}, add = (k) => { out[k] = (out[k] ?? 0) + 1; }, any = (l) => l[Math.floor(Math.random() * l.length)];
  for (let i = Math.floor(n) + more + (Math.random() < n % 1 ? 1 : 0); i > 0; i--) add(any(pool));
  if (rare) { const a = any(rare); add(a); if (Math.random() < 0.5) add(rare.find((k) => k !== a)); }
  return out;
}
