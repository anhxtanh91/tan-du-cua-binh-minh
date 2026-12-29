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
  nguyệt: coat('Ánh trăng', 'dfe9ff b4c4ec 8695c8 5d6a9c', 'f4fbff c6e6f6 90bfe0 6490bc', { muzzle: 'a3b2dc 7d8abc 5c6796 434c72', hoof: 'b8cbe8 8b9ec4 65749c 485478', glow: 'cfe4ff' }),
  // ngựa hiếm: glow là màu đốm sáng bay quanh mình, pattern là hoa văn trên lông (sprite.js PATTERNS)
  lửa: coat('Than lửa', '5a3a36 3c2627 281a1c 1a1013', 'ffd45c ff9628 e65416 a02612', { muzzle: '4a3030 302022 21161a 161013', hoof: 'ffd070 f28c2e ba4a1e 702616', glow: 'ff9a34' }),
  ngọc: coat('Ngọc bích', 'd4f8e2 8cd8b4 4ca488 2c6a62', 'f8fff0 c4f6cc 70d2a4 34917a', { muzzle: 'a8dcc4 74b49c 46806f 2c5650', hoof: 'f4d888 c89c48 8c682c 5c421e', pattern: 'đốm', glow: 'a8ffd0' }),
  kim: coat('Hoàng kim', 'fff0a8 f4c04c c4862a 84521e', 'fffdf0 fff0bc ecca70 b08432', { muzzle: 'e0aa58 b07c38 7c5426 523618', sock: 1, blaze: 1, glow: 'ffe27a' }),
  sao: coat('Trời sao', '4c52a4 303378 201f54 151338', 'e8bcff a878f4 6e48c4 442c86', { muzzle: '3c3c80 28285c 1b1a42 12112e', hoof: 'c8d4ff 90a0e0 5c68a8 3c4478', pattern: 'sao', glow: 'c4ccff' }),
  đào: coat('Hoa đào', 'fff4f6 fad2dc dc9cb0 a66a84', 'ffa4c6 ee709f ba487b 803058', { muzzle: 'f0b8c4 c88898 945c70 663e50', sock: 1, pattern: 'hoa', glow: 'ffb0cc' }),
  lôi: coat('Mây giông', '8e9cb4 64728c 444e68 2c334a', 'feffb4 f6e64c cca828 84681a', { muzzle: '5c6880 434c62 2f3548 202434', hoof: 'fff08c dcb83c 98781f 5e4a16', pattern: 'chớp', glow: 'fff27a' }),
  băng: coat('Băng tuyết', 'eef8ff c6e6fa 8ab8dc 567ea8', 'ffffff d4f2ff 78b8e8 3c72b0', { muzzle: 'b4d2ec 88a8c8 5e7ca0 3e5676', hoof: 'e0f4ff 9ec8e8 5c88b4 36547a', sock: 1, pattern: 'tuyết', glow: 'a8f0ff' }),
  hồng_ngọc: coat('Hồng ngọc', '8e3446 662234 441624 2c0e18', 'ffcad4 f86e8a c83254 801c34', { muzzle: '6a2838 4c1b28 32121c 200b12', hoof: 'ffd2b4 f08c78 b84e48 702c2c', pattern: 'vân_đá', glow: 'ff6e8e' }),
  cực_quang: coat('Cực quang', '3a5a72 243d54 17283c 0e1a28', 'b8fff0 5ee6be 4ca0c8 7c58c4', { muzzle: '2e485c 1e3142 14212e 0d1520', hoof: 'a4ffe8 62d8c0 3a9890 225c5c', pattern: 'cực_quang', glow: '7dffdc' }),
  bướm_đêm: coat('Bướm đêm', '5c447e 3e2e5c 2a1e42 1b132b', 'ffefc2 e6b0ff 9a64d8 5c3494', { muzzle: '4a3666 32244a 221834 160f22', hoof: 'f0c8ff b884d8 784e9c 4c3068', sock: 1, star: 1, pattern: 'bướm', glow: 'dfa8ff' }),
  phượng_hoàng: coat('Phượng hoàng', 'f68854 d65836 9c3426 661e1c', 'fff6c4 ffca4c f26e24 b42c1a', { muzzle: 'c4583c 943c2c 682620 441816', hoof: 'fff0a8 f4ba40 c47420 7c3e14', blaze: 1, pattern: 'lông_vũ', glow: 'ffc064' }),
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

/** Thân thiết 100 thì tốc độ và thể lực mỗi thứ được thêm 15. */
export const bonus = (h) => Math.floor(h.bond * 0.15);
/** Phi nước đại, m/s. */
export const topSpeed = (h) => 8.6 + (h.speed + bonus(h)) * 0.05;
export const CANTER = 0.62;                          // nước kiệu so với phi
export const pool = (h) => 50 + (h.stam + bonus(h)) * 0.9;
/** Dốc g (mét lên mỗi mét chạy, xuống thì âm): tốc độ nhân với pull, sức tốn khi phi nhân với strain. */
export const pull = (g) => Math.max(0.76, Math.min(1.12, 1 - g * (g > 0 ? 0.85 : 0.5))), strain = (g) => Math.max(0.6, Math.min(1.7, 1 + g * 2.6));
export const DRAIN = 7, REST = { stand: 13, walk: 9, canter: 2.6 };
/** Thân tới đâu thì cổ vũ được bấy nhiêu lần trong một cuộc đua. */
export const cheers = (h) => 1 + Math.floor(h.bond / 30);
export const bondName = (b) => (b < 20 ? 'còn lạ' : b < 45 ? 'quen hơi' : b < 70 ? 'tin cậy' : b < 90 ? 'thân thiết' : 'tri kỷ');
export const MAX_OWN = 5;
/** Nỗi sợ 0..1, mỗi giây: up nhân với số quái và độ gần trong tầm reach, ease lúc còn quái quanh đó, calm lúc không còn; back: nguôi tới đây thì chịu quay lại; fight: quái gần chừng này là đang đánh nhau. */
export const FEAR = { reach: 18, up: 0.2, ease: 0.035, calm: 0.13, back: 0.35, fight: 9 };
/** Sợ nhanh hay chậm: ngựa lạ 1,15, tri kỷ 0,4; ngựa gan lì, điềm tĩnh thì vững hơn. */
export const nerve = (h) => (1.15 - h.bond * 0.0075) * (h.trait === 'gan' || h.trait === 'điềm' ? 0.8 : 1);
/** Chải lông: mỗi con hai lần một ngày. */
export const BRUSH = { bond: 3, day: 2 };

export const FEED = { carrot: { name: 'Cà rốt', price: 5, bond: 4, calm: 1 }, apple: { name: 'Táo đỏ', price: 12, bond: 8, calm: 2 } };

/**
 * Bầy ngựa hoang. n: số con, speed/stam: khoảng chỉ số, hard: khó thuần (1 dễ), lead: con đầu đàn (bắt được một lần duy nhất).
 */
export const HERDS = [
  { id: 'lang', name: 'Đồi Cỏ Peacehaven', x: 46, z: -92, n: 4, coats: ['hồng', 'hạt_dẻ', 'nâu_đen'], speed: [24, 36], stam: [28, 40], hard: 0.8 },
  { id: 'cau_da', name: 'Đồng Cỏ Cầu Đá', x: 230, z: -540, n: 5, coats: ['hồng', 'vàng', 'hạt_dẻ'], speed: [30, 44], stam: [30, 46], hard: 1 },
  { id: 'lua', name: 'Đồng Cỏ Lúa Vàng', x: 400, z: -290, n: 4, coats: ['vàng', 'hồng', 'xám'], speed: [28, 42], stam: [38, 54], hard: 1 },
  { id: 'ho', name: 'Đồng Cỏ Ven Hồ', x: 560, z: -350, n: 4, coats: ['xám', 'nâu_đen', 'vàng'], speed: [38, 52], stam: [34, 50], hard: 1.15, lead: { name: 'Kim Sa', coat: 'vàng', speed: 58, stam: 50, trait: 'quấn' } },
  { id: 'aurelia', name: 'Bình Nguyên Aurelia', x: 1130, z: -290, n: 5, coats: ['bạch', 'xám', 'huyết'], speed: [44, 58], stam: [40, 56], hard: 1.3, lead: { name: 'Xích Vân', coat: 'huyết', speed: 68, stam: 54, trait: 'nóng' } },
  { id: 'thao_nguyen', name: 'Thảo Nguyên Gió', x: 1920, z: -980, n: 5, coats: ['nâu_đen', 'ô', 'huyết'], speed: [50, 64], stam: [50, 66], hard: 1.5, lead: { name: 'Hắc Phong', coat: 'ô', speed: 76, stam: 68, trait: 'gan' } },
];

/**
 * Ngựa hiếm: mỗi con chỉ có một trên đời, đi lẻ. spots: những chỗ nó hay về [x, z, tên chỗ cho người làm game nhớ, không hiện ra trong game]; làm nó hoảng thì nó bỏ sang chỗ kế tiếp.
 * hard: nhát tới đâu, buck: quật khoẻ tới đâu; when: chỉ ra lúc đêm, sớm hay mưa; chỉ ăn táo.
 */
const rare = (id, coat, name, speed, stam, trait, hard, buck, when, spots) => ({ id, name, rare: true, n: 1, hard, buck, when, spots, lead: { name, coat, speed, stam, trait, rare: true } });
export const RARES = [
  rare('dao', 'đào', 'Anh Đào', 76, 74, 'quấn', 1.7, 1.6, null, [[96, -912, 'bìa rừng đông bắc Sylvalen'], [-30, -1010, 'đồng cỏ phía bắc Sylvalen'], [292, -996, 'bờ đông Hồ Sương']]),
  rare('suong', 'nguyệt', 'Nguyệt Ảnh', 78, 82, 'điềm', 1.75, 1.65, 'đêm', [[270, -1180, 'Bãi Trăng, đông bắc Hồ Sương'], [52, -1202, 'đồng cỏ bên kia sông, tây bắc Hồ Sương'], [430, -1314, 'chân núi, xa về phía đông bắc Hồ Sương']]),
  rare('ngoc', 'ngọc', 'Thanh Ngọc', 78, 86, 'ham', 1.8, 1.7, null, [[1132, -922, 'phía đông bắc kinh đô Aurelia'], [1188, -1132, 'bờ đông bắc Hồ Gương'], [922, -894, 'ngoài cổng bắc kinh đô, về phía Dawnlight']]),
  rare('kim', 'kim', 'Kim Dương', 84, 76, 'gan', 1.85, 1.75, 'sớm', [[548, -748, 'đồng cỏ tây bắc Quán Ngã Ba'], [730, -706, 'giữa Quán Ngã Ba và Aurelia'], [674, -468, 'phía nam Quán Ngã Ba']]),
  rare('loi', 'lôi', 'Lôi Vũ', 88, 74, 'nóng', 1.95, 1.8, 'mưa', [[412, -114, 'đồng cỏ phía bắc Làng Lúa Vàng'], [496, 40, 'phía đông Làng Lúa Vàng'], [664, -296, 'đồng cỏ giữa Dawnlight và Aurelia']]),
  rare('hoa', 'lửa', 'Hỏa Vân', 90, 80, 'nóng', 2.05, 1.88, null, [[1462, -1482, 'phía nam Ngã Rẽ Khaz-Rûn'], [1280, -1552, 'phía tây Ngã Rẽ Khaz-Rûn'], [1644, -1412, 'phía đông nam Ngã Rẽ Khaz-Rûn']]),
  rare('sao', 'sao', 'Tinh Vân', 90, 88, 'điềm', 2.15, 1.95, 'đêm', [[2454, -842, 'phía tây Chốt Lính Aethelport'], [2580, -954, 'phía bắc Chốt Lính Aethelport'], [2300, -1108, 'thảo nguyên tây bắc Chốt Lính Aethelport']]),
  rare('bang', 'băng', 'Băng Tuyết', 82, 82, 'điềm', 1.85, 1.75, 'đêm', [[210, -1210, 'bờ bắc Bãi Trăng'], [122, -1111, 'đồng cỏ phía bắc Hồ Sương'], [350, -1290, 'thảo nguyên lạnh đông bắc Hồ Sương']]),
  rare('hongngoc', 'hồng_ngọc', 'Hồng Ngọc', 88, 78, 'nóng', 2.0, 1.85, null, [[1530, -1420, 'thảo nguyên nam Khaz-Rûn'], [1378, -1510, 'phía tây nam Khaz-Rûn'], [1715, -1361, 'đồng cỏ đông nam Khaz-Rûn']]),
  rare('cucquang', 'cực_quang', 'Cực Quang', 86, 86, 'điềm', 2.05, 1.9, 'đêm', [[1073, -951, 'đồng cỏ đông bắc Aurelia'], [1203, -1097, 'bờ đông Hồ Gương'], [880, -950, 'đồi cỏ bắc Aurelia']]),
  rare('buomdem', 'bướm_đêm', 'Mộng Điệp', 80, 80, 'quấn', 1.8, 1.7, 'đêm', [[180, -590, 'đồng cỏ nam Trường Đua Dawnlight'], [360, -230, 'cánh đồng bắc Lúa Vàng'], [610, -420, 'bờ đông Đồng Cỏ Ven Hồ']]),
  rare('phuong', 'phượng_hoàng', 'Phượng Hoàng', 92, 84, 'gan', 2.2, 1.98, 'sớm', [[1201, -253, 'đồng cỏ phía đông Aurelia'], [1870, -900, 'bìa bắc Thảo Nguyên Gió'], [2371, -923, 'thảo nguyên ven biển Aethelport']]),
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
 * in: lùi chuồng, xe bò, cỏ khô của sân vào chừng ấy mét cho khỏi lấn ra đường cái.
 * yard: sân có rào, khán đài (map/raceGround.js dựng): x, z tâm; a, b nửa bề rộng, nửa bề sâu của vòng chạy; gate: lối vào ở đầu x lớn; đoạn thẳng trước khán đài nằm ở z - b; road: chỗ nối vào đường cái, bỏ trống thì tự tìm con đường gần nhất.
 * w: tên cọc gỗ; host: người ghi danh, trong sân thì đứng cạnh lối vào.
 */
export const TRACKS = [
  { id: 'dawnlight', w: 'truong_dua', name: 'Trường Đua Dawnlight', where: 'phía bắc Trấn Dawnlight', l: oval(312, -612, 38, 26), half: 4.6, laps: 2, gold: 1,
    yard: { x: 312, z: -612, a: 64, b: 26, gate: [376, -613], in: 3 }, host: { name: 'Ông bầu Corvin', sheet: 'noble', say: 'Chào mừng tới Trường Đua Dawnlight! Hai vòng, sáu ngựa, một vòng nguyệt quế.' } },
  { id: 'rung', w: 'vong_rung', name: 'Vòng Rừng Hồ Sương', where: 'trong rừng phía tây Hồ Sương', half: 3.4, laps: 2, gold: 1.25, logs: [0.12, 0.27, 0.43, 0.6, 0.75, 0.9],
    l: ring(72, (t) => { const r = 60 + 9 * Math.sin(3 * t + 3) + 5 * Math.sin(5 * t + 6); return [80 + Math.cos(t) * r * 1.2, -1028 + Math.sin(t) * r]; }),
    host: { name: 'Thợ săn Yrsa', sheet: 'ranger', x: 159.5, z: -1021, say: 'Đường rừng không có rào chắn, chỉ có thân cây đổ. Không biết nhảy thì đừng ghi danh.' } },
  // hình hạt đậu: đoạn thẳng dài trước khán đài hoàng gia, phía sau thắt vào thành khúc cua đôi
  { id: 'aurelia', w: 'dua_aurelia', name: 'Trường Đua Hoàng Gia', where: 'đồng cỏ phía tây nam kinh đô Aurelia', half: 5, laps: 2, gold: 1.5,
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
/**
 * Khu chuồng ngựa của mỗi thành, trấn, làng: nơi duy nhất đổi được ngựa cưỡi. (x, z): giữa khu, chiếm 21 x 15 m; map/raceGround.js dựng nhà, rào, lối đi.
 * keeper: người giữ ngựa; own: màu những con ngựa nhà trong bãi quây.
 */
export const STABLES = [
  { id: 'peacehaven', name: 'Chuồng Ngựa Peacehaven', where: 'bên đường lên phía bắc làng', x: 52.5, z: -47, own: ['hồng'], keeper: { name: 'Bé chăn ngựa Pip', sheet: 'boy1', say: 'Em trông chuồng giúp cả làng đấy! Ngựa của anh em cho ăn no hết rồi.' } },
  { id: 'lua', name: 'Chuồng Ngựa Lúa Vàng', where: 'cạnh ruộng lúa, sát đường bờ nam', x: 408, z: 62, own: ['vàng', 'hạt_dẻ'], keeper: { name: 'Bác giữ ngựa Hob', sheet: 'oldman2', say: 'Rơm ở đây thì khỏi lo, cả cánh đồng kia là của tụi nó.' } },
  { id: 'bengio', name: 'Chuồng Ngựa Bến Gió', where: 'trên bờ, trước cầu vào bến', x: -61, z: -189, own: ['xám'], keeper: { name: 'Cô giữ ngựa Marta', sheet: 'hanna', say: 'Ngựa không chịu đi trên cầu ván, ai vào bến cũng gửi lại đây cả.' } },
  { id: 'dawnlight', name: 'Chuồng Ngựa Dawnlight', where: 'trước cổng nam', x: 297, z: -291, own: ['nâu_đen', 'hồng'], keeper: { name: 'Người giữ ngựa Osric', sheet: 'farmer', say: 'Ngày trước trạm này có mười hai con chạy thư. Giờ vắng rồi, chuồng còn rộng lắm.' } },
  { id: 'sylvalen', name: 'Chuồng Ngựa Sylvalen', where: 'ngoài cổng phía đông', x: 128, z: -813, own: ['bạch'], keeper: { name: 'Người giữ ngựa Elowen', sheet: 'ranger', say: 'Tộc Elf không nhốt ngựa. Chúng ở lại vì chúng muốn thế.' } },
  { id: 'aurelia', name: 'Chuồng Ngựa Aurelia', where: 'trước Cổng Nam kinh đô', x: 998, z: -298, own: ['bạch', 'huyết'], keeper: { name: 'Mã phu Bertil', sheet: 'porter', say: 'Chuồng của kinh đô, yên cương ngày nào cũng lau. Mời ngài chọn ngựa.' } },
  { id: 'aethelport', name: 'Chuồng Ngựa Aethelport', where: 'bên đường vào cảng', x: 2212, z: -256, own: ['ô', 'nâu_đen'], keeper: { name: 'Lão giữ ngựa Garrick', sheet: 'oldman1', say: 'Xuống tàu mà cần ngựa, lên ngựa mà cần tàu, ai cũng phải qua chỗ lão.' } },
];
for (const t of STABLES) { t.keeper.x = t.x - 1.4; t.keeper.z = t.z + 0.4; t.pen = [t.x + 2.4, t.z - 6, t.x + 10.4, t.z + 2]; }
export const byStable = (x, z, pad = 0) => STABLES.some((t) => Math.abs(x - t.x) < 11 + pad && Math.abs(z - t.z) < 8 + pad);
/** Trong khu chuồng hoặc trên lối trước cửa chuồng: cây có sẵn không đứng ở đây. */
export const stableYard = (x, z) => byStable(x, z, 1) || STABLES.some((t) => Math.abs(x - t.x + 3) < 5 && z > t.z && z < t.z + 16);
/** Cậu bé giữ chuồng ở Peacehaven mở đầu câu chuyện. */
export const HERDER = STABLES[0].keeper;
export const RIDER_SHEETS = [...new Set([...RIVALS.map((r) => r.sheet), ...TRACKS.map((t) => t.host.sheet), ...STABLES.map((t) => t.keeper.sheet)])];
