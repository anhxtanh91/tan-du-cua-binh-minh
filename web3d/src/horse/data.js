// Số liệu của ngựa: màu lông, tính nết, bầy hoang, trường đua, tay đua. Phần chạy ở horses.js (điều phối), herds.js, riding.js, race.js.
const four = (s) => s.split(' ');
/** Màu lông, mỗi vùng bốn sắc từ sáng tới tối; sock: vớ trắng bốn chân, blaze: vệt trắng dọc mũi, star: đốm trắng giữa trán. */
const coat = (name, body, mane, { low = body, muzzle, hoof = '6d6058 4c413e 352c2c 261f20', ...marks } = {}) => ({ name, coat: four(body), low: four(low), mane: four(mane), muzzle: four(muzzle ?? low), hoof: four(hoof), ...marks });
const BLACK = '5a4a4a 3c3134 2a2126 1c161a';
export const COATS = {
  hồng: coat('Hồng', 'c98a52 a5673a 7d4a2c 572f22', '5a4038 3a2826 2a1c1e 1e1418', { low: 'b57a48 93592f 6f4028 4e2a20', muzzle: '8a5a44 6c4334 4e2f28 382020', sock: 1, blaze: 1, star: 1 }),
  hạt_dẻ: coat('Hạt dẻ', 'b8683c 944c2c 6e3524 4c241c', 'd08a50 a8663a 7c462a 56301f', { star: 1 }),
  vàng: coat('Vàng kem', 'eccb8c d0a662 a67d47 755432', 'fbf0d8 e4d1ac bca47c 8a7354', { muzzle: 'b99474 957054 6f5040 4f3930', sock: 1 }),
  xám: coat('Xám tro', 'c3c4c8 9da0a8 757984 535662', '8a8d98 666a76 4a4d5a 353844', { muzzle: '6e6f78 54555f 3e3f4a 2d2e38' }),
  nâu_đen: coat('Nâu sẫm', '7e5a48 604136 462e2a 30201f', BLACK, { low: '664638 4c332c 382523 261a1a', star: 1 }),
  bạch: coat('Bạch', 'f6f1e6 dcd6cb b4aeaa 86828a', 'fffdf6 e8e4dc c0bcbc 929098', { muzzle: 'd2aca0 ac8780 846462 5e484a' }),
  huyết: coat('Huyết hồng', 'b04a34 8a3428 66241f 451818', BLACK, { low: '7a3428 5c2520 44191a 2e1214', sock: 1, star: 1 }),
  ô: coat('Ô', '5c5664 423d4c 2e2a38 1f1c27', '4a4454 332f3e 24212c 18161f', { sock: 1, star: 1 }),
  nguyệt: coat('Ánh trăng', 'dfe9ff b4c4ec 8695c8 5d6a9c', 'f4fbff c6e6f6 90bfe0 6490bc', { muzzle: 'a3b2dc 7d8abc 5c6796 434c72', hoof: 'b8cbe8 8b9ec4 65749c 485478' }),
};

/** Tính nết: nhân với gia tốc, hao sức, độ nhát, tốc độ thân thiết. */
export const TRAITS = {
  điềm: { name: 'Điềm tĩnh', note: 'phi lâu mệt', drain: 0.86 },
  nóng: { name: 'Nóng nảy', note: 'bứt tốc nhanh, chóng mệt', accel: 1.45, drain: 1.1 },
  quấn: { name: 'Quấn người', note: 'mau thân', bond: 1.6 },
  gan: { name: 'Gan lì', note: 'vấp rào vẫn chạy tiếp', tough: 0.5 },
  ham: { name: 'Ham chạy', note: 'mau hồi sức khi chạy chậm', rest: 1.35 },
};
export const NAMES = ['Bình Minh', 'Gió Nam', 'Hạt Dẻ', 'Sương Sớm', 'Lửa Rơm', 'Mật Ong', 'Bụi Đường', 'Vó Mây', 'Sao Mai', 'Lúa Mới', 'Cỏ Mật', 'Tro Ấm', 'Nắng Hạ', 'Suối Đá', 'Kẹo Gừng', 'Tia Chớp', 'Lá Phong', 'Đốm Trăng', 'Quế Chi', 'Than Hồng'];

/** Phi nước đại, m/s; bond 0..100 thêm tối đa 4%. */
export const topSpeed = (h) => (8.6 + h.speed * 0.05) * (1 + h.bond * 0.0004);
export const CANTER = 0.62;                          // nước kiệu so với phi
export const pool = (h) => 50 + h.stam * 0.9;
export const DRAIN = 7, REST = { stand: 13, walk: 9, canter: 2.6 };
/** Thân tới đâu thì cổ vũ được bấy nhiêu lần trong một cuộc đua. */
export const cheers = (h) => 1 + Math.floor(h.bond / 30);
export const bondName = (b) => (b < 20 ? 'còn lạ' : b < 45 ? 'quen hơi' : b < 70 ? 'tin cậy' : b < 90 ? 'thân thiết' : 'tri kỷ');
export const MAX_OWN = 8;

export const FEED = { carrot: { name: 'Cà rốt', price: 5, bond: 4, calm: 1 }, apple: { name: 'Táo đỏ', price: 12, bond: 8, calm: 2 } };

/**
 * Bầy ngựa hoang. n: số con, speed/stam: khoảng chỉ số, hard: khó thuần (1 dễ), lead: con đầu đàn (bắt được một lần duy nhất). night: chỉ ra ban đêm.
 */
export const HERDS = [
  { id: 'lang', name: 'Đồi Cỏ Peacehaven', x: 46, z: -92, n: 4, coats: ['hồng', 'hạt_dẻ', 'nâu_đen'], speed: [24, 36], stam: [28, 40], hard: 0.8 },
  { id: 'cau_da', name: 'Đồng Cỏ Cầu Đá', x: 230, z: -540, n: 5, coats: ['hồng', 'vàng', 'hạt_dẻ'], speed: [30, 44], stam: [30, 46], hard: 1 },
  { id: 'lua', name: 'Đồng Cỏ Lúa Vàng', x: 400, z: -290, n: 4, coats: ['vàng', 'hồng', 'xám'], speed: [28, 42], stam: [38, 54], hard: 1 },
  { id: 'ho', name: 'Đồng Cỏ Ven Hồ', x: 560, z: -350, n: 4, coats: ['xám', 'nâu_đen', 'vàng'], speed: [38, 52], stam: [34, 50], hard: 1.15, lead: { name: 'Kim Sa', coat: 'vàng', speed: 58, stam: 50, trait: 'quấn' } },
  { id: 'aurelia', name: 'Bình Nguyên Aurelia', x: 1130, z: -290, n: 5, coats: ['bạch', 'xám', 'huyết'], speed: [44, 58], stam: [40, 56], hard: 1.3, lead: { name: 'Xích Vân', coat: 'huyết', speed: 68, stam: 54, trait: 'nóng' } },
  { id: 'thao_nguyen', name: 'Thảo Nguyên Gió', x: 1920, z: -980, n: 5, coats: ['nâu_đen', 'ô', 'huyết'], speed: [50, 64], stam: [50, 66], hard: 1.5, lead: { name: 'Hắc Phong', coat: 'ô', speed: 76, stam: 68, trait: 'gan' } },
  { id: 'suong', name: 'Bãi Trăng Hồ Sương', x: 270, z: -1180, n: 1, coats: ['nguyệt'], speed: [70, 70], stam: [70, 70], hard: 1.6, night: true, lead: { name: 'Nguyệt Ảnh', coat: 'nguyệt', speed: 74, stam: 78, trait: 'điềm' } },
];

/** Hạng đua: phí, thưởng ba người đầu, chỉ số đối thủ. */
export const TIERS = [
  { id: 'so', name: 'Hạng Tập Sự', fee: 20, prize: [70, 35, 20], foe: [28, 42], note: 'Dân làng và lính nghỉ phép, ngựa thường.' },
  { id: 'gioi', name: 'Hạng Tinh Anh', fee: 60, prize: [220, 110, 60], foe: [48, 64], note: 'Tay đua có tiếng trong vùng. Ngựa cần tập luyện trước.' },
  { id: 'vua', name: 'Hạng Vô Địch', fee: 150, prize: [600, 280, 150], foe: [70, 88], note: 'Ngựa quý khắp lục địa. Thắng ở đây là có tên trên bảng vàng.' },
];
const ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2));
/** Đường chạy hai đoạn thẳng hai nửa vòng tròn quanh (x, z). */
const oval = (x, z, a, r) => { const arc = (c, from) => Array.from({ length: 11 }, (_, i) => [c + Math.cos(from + (i / 20) * Math.PI * 2) * r, z + Math.sin(from + (i / 20) * Math.PI * 2) * r]); return [[x, z - r], ...arc(x + a, -Math.PI / 2), ...arc(x - a, Math.PI / 2)]; };
const move = (x, z, l) => l.map(([u, v]) => [x + u, z + v]);
/**
 * Trường đua. l: tim đường, khép kín, vạch đích ở điểm đầu; half: nửa bề rộng; laps: số vòng; logs: chỗ có thân cây phải nhảy (phần của một vòng); gold: thưởng nhân lên.
 * yard: sân có rào, khán đài (map/raceGround.js dựng): x, z tâm; a, b nửa bề rộng, nửa bề sâu của vòng chạy; gate: lối vào ở đầu x lớn; đoạn thẳng trước khán đài nằm ở z - b; road: chỗ nối vào đường cái, bỏ trống thì tự tìm con đường gần nhất.
 * w: tên cọc gỗ; host: người ghi danh, trong sân thì đứng cạnh lối vào.
 */
export const TRACKS = [
  { id: 'dawnlight', w: 'truong_dua', name: 'Trường Đua Dawnlight', where: 'phía bắc Trấn Dawnlight', l: oval(312, -612, 38, 26), half: 4.6, laps: 2, gold: 1,
    yard: { x: 312, z: -612, a: 64, b: 26, gate: [376, -613] }, host: { name: 'Ông bầu Corvin', sheet: 'noble', say: 'Chào mừng tới Trường Đua Dawnlight! Hai vòng, sáu ngựa, một vòng nguyệt quế.' } },
  { id: 'rung', w: 'vong_rung', name: 'Vòng Rừng Hồ Sương', where: 'trong rừng phía tây Hồ Sương', half: 3.4, laps: 2, gold: 1.25, logs: [0.12, 0.27, 0.43, 0.6, 0.75, 0.9],
    l: ring(72, (t) => { const r = 60 + 9 * Math.sin(3 * t + 3) + 5 * Math.sin(5 * t + 6); return [80 + Math.cos(t) * r * 1.2, -1028 + Math.sin(t) * r]; }),
    host: { name: 'Thợ săn Yrsa', sheet: 'ranger', x: 159.5, z: -1021, say: 'Đường rừng không có rào chắn, chỉ có thân cây đổ. Không biết nhảy thì đừng ghi danh.' } },
  // hình hạt đậu: đoạn thẳng dài trước khán đài hoàng gia, phía sau thắt vào thành khúc cua đôi
  { id: 'aurelia', w: 'dua_aurelia', name: 'Trường Đua Hoàng Gia', where: 'đồng cỏ phía đông nam kinh đô Aurelia', half: 5, laps: 2, gold: 1.5,
    l: move(775, -290, [[0, -32], [24, -32], [48, -32], [66, -26], [75, -10], [73, 8], [62, 22], [46, 27], [30, 23], [14, 14], [0, 11], [-14, 14], [-30, 23], [-46, 27], [-62, 22], [-73, 8], [-75, -10], [-66, -26], [-48, -32], [-24, -32]]),
    yard: { x: 775, z: -290, a: 75, b: 32, gate: [850, -298] }, host: { name: 'Quan ngự mã Lucan', sheet: 'lord', say: 'Bệ hạ cho mở trường đua hoàng gia đón khắp thiên hạ. Khúc cua đôi phía sau quật ngã không ít tay đua giỏi đâu.' } },
  // khúc khuỷu và có rào gỗ phải nhảy
  { id: 'aethelport', w: 'dua_aethelport', name: 'Trường Đua Hải Cảng', where: 'bãi cỏ cạnh Xóm Cầu Sậy, đông bắc Cảng Aethelport', half: 4.6, laps: 2, gold: 1.5, logs: [0.15, 0.4, 0.63, 0.86],
    l: move(2244, -568, [[0, -30], [26, -30], [48, -30], [62, -24], [67, -10], [60, 4], [42, 8], [24, 7], [8, 13], [-4, 24], [-18, 33], [-36, 34], [-52, 28], [-63, 14], [-67, -4], [-62, -20], [-48, -30], [-24, -30]]),
    yard: { x: 2244, z: -568, a: 67, b: 30, gate: [2311, -578], road: [2246, -474] }, host: { name: 'Thuyền trưởng Halvar', sheet: 'iron_guard', scale: 0.8, say: 'Dân cảng thích đua nhảy rào. Sân này cua gắt, rào thì chắc hơn cả mạn tàu, cắm đầu vào là biết nhau ngay.' } },
];
for (const { yard, host } of TRACKS) if (yard) { host.x = yard.gate[0] + 7.5; host.z = yard.gate[1] + 2; }
/** Các trường đua có rào: (x, z) nằm trong khung sân, nới ra thêm pad mét. */
export const inYard = (x, z, pad = 0) => TRACKS.some(({ yard: y, half }) => y && Math.abs(x - y.x) < y.a + half + pad && Math.abs(z - y.z) < y.b + half + pad);
/** Tay đua: tên, hình người cưỡi, màu ngựa, tính cách khi đua: sớm (bứt từ đầu), cuối (dồn sức cuối chặng), đều. */
export const RIVALS = [
  { name: 'Wim', sheet: 'farmer', coat: 'nâu_đen', way: 'đều' }, { name: 'Tilda', sheet: 'hanna', coat: 'vàng', way: 'cuối' }, { name: 'Rolan', sheet: 'guard1', coat: 'xám', way: 'sớm' }, { name: 'Gus', sheet: 'porter', coat: 'hạt_dẻ', way: 'sớm' }, { name: 'Tibb', sheet: 'bard', coat: 'hồng', way: 'đều' },
  { name: 'Ilys', sheet: 'aelion', coat: 'bạch', way: 'cuối' }, { name: 'Vex', sheet: 'vex', coat: 'ô', way: 'sớm' }, { name: 'Phu nhân Odile', sheet: 'lady', coat: 'huyết', way: 'đều' }, { name: 'Hiệp sĩ Bran', sheet: 'knight', coat: 'ô', way: 'cuối' }, { name: 'Dagna', sheet: 'thrain', coat: 'nâu_đen', way: 'đều' },
];
/** Cậu bé chăn ngựa mở đầu câu chuyện, đứng cạnh đường lên bắc, gần bầy đầu tiên. */
export const HERDER = { name: 'Bé chăn ngựa Pip', sheet: 'boy1', x: 63.4, z: -72 };
export const RIDER_SHEETS = [...new Set([...RIVALS.map((r) => r.sheet), ...TRACKS.map((t) => t.host.sheet), HERDER.sheet])];
