// Số liệu của miền đất ngoài làng: đường nối các nơi, sông hồ, đồi núi, xóm nhà ven đường, ổ cướp, trùm, người đi đường, biển dịch chuyển.
// Toạ độ của bản đồ lớn: x tăng về phía tây, z tăng về phía nam. deco.js đặt chúng lên bản đồ một lần; wildBoss.js, roadFolk.js, ways.js dùng phần còn lại.

import { curve, reach } from './turn.js';
import { FARM, FARMERS } from './farmVillage.js';
import { XOM, XOM_FOLK } from './hamlets.js';
import { GROUNDS, SIGNS } from './raceGround.js';
import { MOB_SHEETS } from './mobs.js';

/** Đường nào phải lượn ít lại cho khỏi vướng đồi núi, bờ biển (1 là lượn hết cỡ). */
const CALM = { 'nam Aurelia': 0.8 }, SHORE = 84;      // SHORE: đường men biển nam không xuống quá đây
/** Đường đất [nửa bề rộng, các điểm]. Phần nằm trong thành phố tự bỏ. */
export const ROADS = {
  // quanh Trấn Dawnlight
  'nam Dawnlight': [2.4, [[308, -312], [309, -303], [320, -296], [334, -301]]],
  'bắc Dawnlight': [2.4, [[308, -442], [308, -470], [313, -496], [323, -515]]],
  'vòng tây Dawnlight': [2.4, [[404, -451], [400, -484], [390, -512], [398, -545], [404, -578]]],
  'lối bắc sang tây': [2.4, [[308, -466], [330, -496], [360, -510], [391, -513]]],
  'tây Dawnlight': [2.4, [[386, -379], [394, -374], [393, -362]]],
  'đông Dawnlight': [2.4, [[230, -379], [206, -384], [184, -386], [168, -378]]],
  'men sông Dawnlight': [2.2, [[170, -408], [178, -436], [196, -460], [214, -473]]],
  'ra bến đò': [2.2, [[163, -314], [176, -284], [204, -256], [236, -238]]],
  // sang kinh đô
  'Dawnlight đi Aurelia': [2.8, [[390, -512], [430, -517], [484, -515], [540, -532], [592, -556], [650, -580], [720, -595], [806, -599]]],
  'Sylvalen đi Aurelia': [2.6, [[90, -783], [130, -788], [180, -802], [235, -804], [290, -797], [350, -790], [430, -770], [510, -728], [575, -668], [620, -615], [650, -580]]],
  'nam Sylvalen': [2.4, [[-15, -652], [-13, -624], [-11, -592], [10, -568], [60, -560], [110, -556], [144, -556]]],
  'Sylvalen ra biển nam': [2.2, [[-11, -590], [-32, -562], [-70, -549], [-93, -533]]],
  'nam Aurelia': [2.6, [[1012, -363], [1014, -318], [1044, -256], [1096, -190], [1128, -110], [1122, -20], [1090, 42], [1010, 78], [900, 84], [800, 84], [700, 84], [610, 82], [556, 78], [511, 78], [470, 84], [436, 90]]],
  // con đường lớn vòng đầu bắc Iron-Soul sang tây
  'bắc Aurelia': [2.8, [[1012, -835], [1012, -890], [1020, -940], [1046, -1010], [1064, -1090], [1110, -1200], [1160, -1300], [1205, -1400], [1255, -1475], [1340, -1545], [1460, -1570], [1600, -1555], [1720, -1480], [1810, -1350], [1890, -1200], [1960, -1040], [2000, -900], [2010, -720], [2035, -610], [2100, -550], [2165, -480], [2212, -340], [2240, -240], [2300, -184]]],
  'lên Khaz-Rûn': [2.4, [[1460, -1570], [1468, -1630], [1496, -1690], [1502, -1742]]],
  'vào mỏ cũ': [2.2, [[2002, -890], [1950, -880], [1890, -858], [1828, -846]]],
  'lên mũi Photonic': [2, [[430, -770], [480, -826], [560, -900], [640, -960], [700, -1004]]],
  'lên Hồ Sương': [2, [[235, -804], [208, -890], [196, -1000], [172, -1090], [146, -1146]]],
  // cảng Aethelport
  'cảng ra xóm chài': [2.2, [[2230, -262], [2204, -150], [2202, -70], [2228, 2]]],
  'cửa đất quỷ': [2.8, [[2563, -396], [2556, -440], [2520, -478], [2496, -560], [2502, -690], [2548, -820], [2620, -920], [2700, -990], [2790, -1060], [2880, -1130]]],
};

/** Sông vẽ lần đầu: từ chân núi xuống biển. Nửa bề rộng của nước rồi các điểm. Đường cái uốn theo dòng này; dòng nước thật bây giờ nằm ở courses.js. */
export const RIVERS = {
  'Sông Gương': [3.6, [[1292, -1625], [1302, -1510], [1274, -1400], [1236, -1300], [1186, -1200], [1154, -1100], [1122, -1010], [1040, -968], [950, -930], [850, -898], [742, -868], [660, -800], [622, -710], [604, -610], [588, -510], [560, -430], [506, -350], [452, -276], [430, -180], [450, -80], [462, 10], [470, 70], [474, 116]]],
  'Suối Sương': [2.8, [[70, -1650], [42, -1500], [88, -1350], [112, -1175], [40, -1092], [-60, -1072], [-130, -1082], [-196, -1088]]],
  'Sông Sậy': [4.4, [[2250, -1756], [2204, -1600], [2162, -1400], [2100, -1250], [2132, -1050], [2092, -860], [2130, -640], [2074, -440], [2112, -220], [2082, -60], [2098, 14]]],
  'Sông Đen': [4.2, [[2640, -1706], [2602, -1400], [2684, -1160], [2660, -980], [2688, -850]]],
};
/** Hồ vẽ lần đầu, sông chảy xuyên qua: đường cái uốn theo chỗ này. */
export const OLD_LAKES = [
  { name: 'Hồ Gương', x: 1122, z: -1010, a: 44, b: 32 }, { name: 'Hồ Dawnlight', x: 556, z: -430, a: 36, b: 26 }, { name: 'Hồ Sậy Lớn', x: 2100, z: -1250, a: 76, b: 50 },
  { name: 'Hồ Sương', x: 104, z: -1172, a: 42, b: 30 }, { name: 'Ao Trăng', x: 2330, z: -700, a: 28, b: 20 }, { name: 'Ao Ếch', x: 690, z: -690, a: 18, b: 13 },
];
/** Hồ bây giờ, nằm riêng, không sông nào chảy vào: tâm, nửa trục x, nửa trục z. */
export const LAKES = [
  { name: 'Hồ Gương', x: 1098, z: -1031, a: 31, b: 20 }, { name: 'Hồ Dawnlight', x: 666, z: -392, a: 40, b: 29 }, { name: 'Hồ Sương', x: 111, z: -1165, a: 27, b: 20 },
  ...OLD_LAKES.filter((l) => !['Hồ Gương', 'Hồ Dawnlight', 'Hồ Sương'].includes(l.name)),
];

/** Đồi cỏ: [x, z, bán kính, số tầng]. Vướng đường, sông thì tự nhích sang chỗ trống gần đó. */
export const HILLS = [
  [450, -600, 15, 2], [505, -610, 11, 1], [500, -460, 12, 2], [620, -480, 16, 3], [700, -520, 12, 1], [480, -680, 14, 2], [330, -700, 15, 2], [355, -860, 17, 3], [300, -930, 12, 1], [260, -1040, 14, 2],
  [560, -800, 13, 2], [930, -1010, 15, 2], [1180, -960, 12, 2], [640, -330, 15, 2], [760, -400, 17, 3], [880, -330, 12, 1], [1170, -300, 12, 2],
  [1950, -1330, 16, 2], [2240, -1130, 17, 3], [2330, -1330, 14, 2], [2440, -1480, 18, 3], [1930, -700, 14, 2], [2230, -900, 16, 2], [2400, -900, 14, 3], [2330, -480, 13, 1], [1960, -330, 15, 2], [2790, -1230, 16, 2], [2990, -1080, 18, 3], [3180, -1240, 16, 2], [3060, -1480, 15, 1],
];
/** Núi thấp, mỏm đá: từng dải, mỗi nét [x, z, bán kính, cao]. */
export const CRAGS = [
  [[470, -930, 26, 9], [452, -960, 34, 16], [430, -1000, 28, 12], [420, -1040, 20, 7]], [[700, -780, 20, 6], [724, -768, 26, 11], [748, -752, 18, 6]],
  [[1150, -820, 0, 0]], [[250, -1200, 26, 9], [262, -1240, 34, 17], [240, -1284, 26, 10]], [[-60, -1250, 22, 8], [-84, -1282, 30, 14], [-70, -1322, 22, 8]],
  [[1990, -1500, 26, 9], [2024, -1524, 36, 18], [2060, -1552, 26, 10]], [[2440, -1160, 28, 11], [2478, -1190, 38, 20], [2520, -1214, 28, 11]], [[2380, -300, 0, 0]],
  [[2990, -1260, 28, 12], [3030, -1296, 40, 24], [3074, -1330, 30, 14]], [[2850, -1420, 26, 12], [2874, -1464, 36, 22], [2860, -1510, 26, 12]], [[3260, -1420, 30, 14], [3300, -1460, 40, 26], [3340, -1500, 28, 12]],
  [[1960, -60, 24, 9], [1944, -96, 30, 14], [1960, -136, 22, 8]], [[1190, -560, 0, 0]], [[620, -20, 0, 0]],
].map((l) => l.filter((s) => s[2]));

/**
 * Xóm nhà dân ven đường. at: chỗ gần đó trên đường, nhà tự xếp dọc hai bên. homes: nhà; yard: ruộng vườn, đồ đạc.
 */
export const HAMLETS = [
  { id: 'xom_cau_da', name: 'Xóm Cầu Đá', at: [262, -486], homes: ['nhà hồi gỗ', 'nhà tranh', 'nhà đá'], yard: ['ruộng rau', 'giếng mái', 'cỏ khô', 'xe bò'] },
  { id: 'xom_coi_xay', name: 'Xóm Cối Xay', at: [520, -526], homes: ['cối xay gió', 'nhà hồi gỗ', 'nhà kho', 'nhà tranh'], yard: ['ruộng lúa', 'ruộng lúa', 'bù nhìn', 'xe bò', 'cỏ khô'] },
  { id: 'quan_nga_ba', name: 'Quán Ngã Ba', at: [690, -590], homes: ['quán trọ', 'nhà gạch', 'nhà kho'], yard: ['bàn ăn', 'máng nước', 'chồng thùng', 'xe bò'] },
  { id: 'xom_tho_san', name: 'Xóm Thợ Săn', at: [395, -782], homes: ['nhà tranh', 'nhà hồi gỗ', 'nhà tranh'], yard: ['đống củi', 'lửa trại', 'bia tập', 'giá phơi vải'] },
  { id: 'xom_ho_guong', name: 'Xóm Hồ Gương', at: [1040, -996], homes: ['nhà đá', 'quán rượu', 'nhà hồi gỗ', 'nhà tranh'], yard: ['giá cá', 'giếng mái', 'giàn nho', 'chồng thùng'] },
  { id: 'xom_nam', name: 'Xóm Nam Aurelia', at: [1128, -110], homes: ['nhà hồi gỗ', 'nhà kho', 'nhà tranh'], yard: ['ruộng lúa', 'chuồng gà', 'cỏ khô', 'giàn nho'] },
  { id: 'xom_bien', name: 'Xóm Muối Bờ Nam', at: [620, 82], homes: ['nhà tranh', 'nhà tranh', 'nhà hồi gỗ'], yard: ['giá cá', 'giá lưới', 'đống củi'] },
  { id: 'tram_bac', name: 'Trạm Dừng Chân Đường Bắc', at: [1400, -1562], homes: ['quán trọ', 'nhà kho'], yard: ['lửa trại', 'máng nước', 'xe bò', 'đống củi'] },
  { id: 'xom_thao_nguyen', name: 'Xóm Thảo Nguyên', at: [1985, -960], homes: ['nhà kho', 'nhà hồi gỗ', 'nhà tranh', 'cối xay gió'], yard: ['ruộng lúa', 'ruộng rau', 'cỏ khô', 'chuồng gà', 'bù nhìn'] },
  { id: 'xom_cau_say', name: 'Xóm Cầu Sậy', at: [2172, -460], homes: ['nhà đá', 'nhà hồi gỗ', 'nhà gạch'], yard: ['ruộng rau', 'giếng mái', 'xe bò', 'giá lưới'] },
  { id: 'xom_chai', name: 'Xóm Chài Cửa Sậy', at: [2210, -36], homes: ['nhà tranh', 'nhà tranh', 'nhà kho'], yard: ['giá cá', 'giá lưới', 'chồng thùng'] },
];
/** Nhà lẻ, trạm nghỉ nhỏ ven đường: [chỗ gần đó, các vật]. */
export const STOPS = [
  [[455, -517], ['nhà tranh', 'ruộng rau']], [[575, -548], ['nhà hồi gỗ', 'giàn nho']], [[770, -598], ['nhà gạch', 'ruộng lúa', 'xe bò']], [[180, -802], ['lều lính', 'lửa trại']], [[545, -698], ['nhà tranh', 'đống củi']],
  [[1050, -246], ['nhà tranh', 'ruộng lúa']], [[1108, 12], ['nhà hồi gỗ', 'cỏ khô']], [[860, 84], ['nhà tranh', 'giá lưới']], [[1090, -1150], ['nhà đá', 'đống củi']], [[1190, -1366], ['lều lính', 'lửa trại', 'chồng hòm']],
  [[1660, -1520], ['nhà tranh', 'máng nước']], [[1850, -1276], ['nhà hồi gỗ', 'ruộng rau']], [[2008, -790], ['nhà tranh', 'cỏ khô']], [[2200, -380], ['nhà hồi gỗ', 'ruộng lúa']], [[2204, -140], ['nhà tranh', 'xe bò']],
  [[2500, -630], ['tháp canh', 'lều lính', 'lửa trại']], [[60, -560], ['nhà tranh', 'bồn hoa']], [[360, -510], ['nhà đá', 'giàn nho']], [[202, -940], ['nhà tranh', 'đống củi']],
];

/**
 * Cảnh nhỏ ven đường và giữa đồng: [bán kính, chất đất nền (0: để cỏ), các vật [vật, dx, dz, góc, cỡ], chỉ hợp vùng nào].
 * Vùng: 'tây' là miền biên giới phía tây, 'rừng' là phía bắc và quanh Sylvalen, 'đồng' là quanh các thành phố; bỏ trống thì đâu cũng gặp.
 */
const T = 'spr:env/', O = 'spr:hd2d/octo/';
export const SCENES = {
  'chỗ nghỉ chân': [4, 1, [['lửa trại', 0, 0], [T + 'log.png', -2.2, 1.2, 0, 1.3], [T + 'log.png', 2.3, 0.9, 15, 1.3], [T + 'crates.png', 2.6, -1.8], ['lều lính', -2.2, -2.8]]],
  'miếu ven đường': [3.4, 9, [[O + 'grove_shrine.png', 0, -1.2], ['bồn hoa', -2.4, 0.4], ['bồn hoa', 2.4, 0.4], [T + 'rock2.png', -3, -1.8], [T + 'stone.png', 1.2, 1.4], [T + 'bush.png', 3.2, -1.6]]],
  'xe hàng hỏng': [3.6, 1, [[T + 'wagon.png', 0, -0.6], [T + 'crates.png', 2.6, 0.6], [T + 'hay.png', -2.7, 0.3], ['chồng thùng', -2.4, -2], [T + 'log.png', 1, 1.8, 15]]],
  'chỗ tiều phu': [4.2, 7, [[T + 'stump.png', -2.6, 0.6, 0, 1.3], [T + 'stump.png', 2.4, 1.6, 15, 1.2], [T + 'stump.png', 0.4, 2.6], [T + 'stump.png', -1, -2.4, 0, 1.2], ['đống củi', 2.6, -1.4], [T + 'log.png', -0.6, 0.6, 0, 1.4], [T + 'log.png', -3, 2.4, 15, 1.4]], 'rừng'],
  'phế tích nhỏ': [5, 9, [['cột đá', -3.2, -2.4], ['cột gãy', 3.2, -2.2], ['cột gãy', -3.4, 1.8], ['tượng vỡ', 0, -1.4], [T + 'rock2.png', 2.8, 1.8], [T + 'stone.png', -1, 2.4], [T + 'bush.png', 4, 0]]],
  'cổng đá đổ': [4.4, 9, [['cổng đổ', 0, -1.4], ['cột gãy', -3.8, 0.6], [T + 'rock.png', 3.8, 0.4], [T + 'stone.png', 1.4, 1.6], [T + 'fern.png', -2, 1.4]]],
  'mộ bên đường': [3.6, 0, [['mộ', -1.4, -0.8], ['mộ', 1.2, -1], [T + 'tree_dead.png', 3, -2.2], [T + 'flower.png', -1.3, 0.3], [T + 'flower.png', 1.3, 0.2], [T + 'thorns.png', -3.2, 0.2]]],
  'vườn quả': [7, 0, [...[-4.4, 0, 4.4].flatMap((x) => [[T + 'tree_fruit.png', x, -4], [T + 'tree_fruit.png', x + 0.6, 0]]), [T + 'crates.png', -2.4, 2.4], [T + 'crates.png', 3, 2.2], ['xe bò', 6, 3.4, 20], ['hàng rào', -1.6, 5.4]], 'đồng'],
  'ruộng lúa bên đường': [8, 0, [['ruộng lúa', -3.8, -2.4], ['ruộng lúa', 3.8, -2.4], ['bù nhìn', 0, 1.6], ['cỏ khô', 5.6, 2.6], ['cỏ khô', 4.2, 3.4, 40], ['hàng rào', -4.3, 5], ['hàng rào', 4.3, 5]], 'đồng'],
  'vườn rau': [6, 0, [['ruộng rau', -2.8, -1.6], ['ruộng rau', 3.2, -1.6], ['chuồng gà', -3.6, 2.8], ['máng nước', 2.6, 2.4], ['hàng rào', 0, 4.6]], 'đồng'],
  'vườn ong': [4.6, 0, [['thùng ong', -2.4, -0.8], ['thùng ong', 0, -1.6], ['thùng ong', 2.4, -0.8], [T + 'tree_fruit.png', 0.4, -4], ['bồn hoa', -3.6, 1.2], ['bồn hoa', 3.6, 1.2]], 'đồng'],
  'đá tảng rêu': [4, 0, [['đá tảng rêu', -1.4, -1], ['đá tảng', 2.4, -1.4], [T + 'rock.png', 0.8, 1.2], [T + 'rock2.png', -3.4, 0.8], [T + 'fern.png', -0.6, 1.4], [T + 'fern.png', 3.4, 0.8]]],
  'gốc anh đào': [4.6, 0, [[O + 'dawn_cherry.png', 0, -1.4], ['ghế dài', 0.2, 1.4], [T + 'flower.png', -2.6, 0.2], [T + 'flower.png', 2.8, 0.4], [T + 'bush.png', -3.4, -1.4]], 'đồng'],
  'chòi nghỉ mát': [4.4, 2, [['chòi nghỉ', 0, -0.6], ['bồn hoa', -3.6, 1.6], ['bồn hoa', 3.6, 1.6], ['cột đèn', 3.6, -1.6]], 'đồng'],
  'sạp ven đường': [4.6, 1, [['sạp rau', -1.6, -1], ['xe bò', 2.8, -1.2, 10], [T + 'crates.png', -4, 0.4], ['chồng thùng', 1, 1.6], ['đuốc', 4.4, 0.8]], 'đồng'],
  'giếng bên đường': [3.8, 2, [['giếng mái', 0, -0.8], ['máng nước', 2.9, 0.4], ['ghế dài', -2.8, 0.8], [T + 'bush.png', -3, -1.6]], 'đồng'],
  'vòng nấm': [4, 9, [...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [T + 'mushroom.png', Math.cos(i * 0.785) * 2.6, Math.sin(i * 0.785) * 2, 0, 1.3]), ['tinh thể', 0, -0.2, 0, 0.6], [T + 'fern.png', -3.4, 1], [T + 'fern.png', 3.4, -1]], 'rừng'],
  'vòng đá cổ': [5.6, 9, [['vòng đá', 0, -0.6], [T + 'thorns.png', 4.6, 1.6], [T + 'stone.png', -4.4, 2], [T + 'tree_dead.png', -5, -3]], 'rừng'],
  'tổ thợ săn': [4.2, 7, [['lều lính', 0, -2], ['giá phơi vải', 2.8, -0.6], ['bia tập', -3, -0.8], ['lửa trại', 0.6, 1.4], [T + 'log.png', -1.6, 1.8]], 'rừng'],
  'cây đổ': [4.6, 7, [['cây đổ', 0, -0.4, 12], [T + 'stump.png', -4, 0.8, 0, 1.4], [T + 'mushroom.png', 1.4, 1.2], [T + 'fern.png', -1.6, 1.6], [T + 'fern.png', 3.6, -1.6]], 'rừng'],
  'chiến trường cũ': [6, 5, [['cọc nhọn', -3.8, -1.6, 20], ['cọc nhọn', 3.6, 1.6, -15], ['máy bắn đá', 2.2, -3, 0, 0.9], [T + 'weapon_rack.png', -1.8, 1.4], ['mộ', -4.6, 2.2], ['cột cờ', 0, -3.4], [T + 'tree_dead.png', 5, -1.4]], 'tây'],
  'tháp canh bỏ không': [4.4, 5, [['tháp canh', 0, -1.4], ['tường ván', 3.4, 0.6, 30], [T + 'crates.png', -2.8, 0.6], ['đuốc', -1.6, 1.8], [T + 'rock2.png', 3.4, -2.2]], 'tây'],
  'cũi bỏ hoang': [3.8, 6, [['cũi sắt', 0, -1], ['cọc nhọn', -3, 0.8, 30], [T + 'tree_dead.png', 3, -1.8], [T + 'thorns.png', 2.4, 1], ['mộ', -2.6, -2]], 'tây'],
  'cụm tinh thể': [3.8, 5, [['tinh thể', 0, -1], ['tinh thể', 2.4, 0.6, 40, 0.7], [T + 'rock.png', -2.6, -0.6], [T + 'stone.png', 0.6, 1.6]], 'tây'],
};
/** Vật rắc thêm quanh hang ổ, hợp với chất đất ở đó. */
export const RUBBLE = { 1: ['rock2', 'log', 'crates', 'stone'], 2: ['rock', 'rock2', 'stone', 'stone'], 3: ['log', 'crates', 'stone', 'rock2'], 5: ['rock', 'rock2', 'thorns', 'stone', 'stone'], 6: ['thorns', 'stump', 'rock2', 'log', 'stone'], 7: ['stump', 'log', 'fern', 'mushroom', 'bush'], 9: ['rock2', 'fern', 'bush', 'stone', 'mushroom'] };

/**
 * Ổ cướp và hang ổ quái: đất nền (chất liệu, bán kính), lối mòn rẽ từ đường cái, vật bày quanh tâm [vật, dx, dz, góc, cỡ], quân canh [loại, số, bán kính, dx, dz].
 * boss: trùm đứng ở tâm (wildBoss.js). Trùm chết rồi thì quân canh không quay lại.
 */
export const LAIRS = [
  { id: 'phe_tich', name: 'Phế Tích Rạng Đông', x: 470, z: -628, soil: 9, R: 21, trail: [[404, -578], [428, -590], [450, -608], [470, -622]],
    put: [['vòng đá', 0, -3], ['cổng đổ', 0, -15], ['cột đá', -10, -11], ['cột gãy', 10, -11], ['cột gãy', -13, -3], ['cột đá', 13, -2], ['cột gãy', -10, 7], ['tượng vỡ', 10, 6], ['lều lính', -16, 5], ['lều lính', 17, -8], ['lửa trại', -5, 7], ['chồng hòm', 15, 3], ['cũi sắt', -16, -8], ['đuốc', -5, 13], ['đuốc', 5, 13]],
    mobs: [['bandit', 3, 5, -9, 4], ['bandit', 3, 5, 9, -5], ['raider', 2, 4, 0, 12]] },
  { id: 'lang_hoang', name: 'Làng Hoang Cây Khô', x: 870, z: -238, soil: 6, R: 26, trail: [[1040, -262], [990, -248], [930, -240], [882, -236]],
    put: [['nhà tranh', -15, -11, 6], ['nhà hồi gỗ', 0, -15, -4], ['nhà tranh', 16, -10, -8], ['nhà đá', -20, 5, 5], ['giếng mái', 4, 4], ['mộ', 20, 7], ['mộ', 22, 12], ['cây đổ', 6, 16, 20], ['cọc nhọn', -8, 17], ['cọc nhọn', -14, 16], ['lửa trại', -5, 6], ['chồng hòm', -9, -4], ['cũi sắt', 10, -3], ['bù nhìn', 12, 14], ['đuốc', -3, 14], ['đuốc', 16, 2]],
    dead: 9, mobs: [['raider', 3, 6, -10, 6], ['bandit', 4, 6, 10, 6], ['ghost', 2, 6, 18, 8]] },
  { id: 'mo_cu', name: 'Mỏ Cũ Iron-Soul', x: 1822, z: -846, soil: 5, R: 19, trail: [],
    put: [['đống đá tảng', -12, -11], ['lở núi', -4, -14], ['tinh thể', 9, -11], ['tinh thể', 14, -5], ['đe rèn', 6, 4], ['chồng hòm', 10, 6], ['chồng thùng', -10, 5], ['lều lính', 14, 9], ['lều lính', -14, 0], ['lửa trại', 0, 8], ['cần cẩu', -8, -7], ['đuốc', -4, 14], ['đuốc', 5, 14], ['tường ván', -16, 11, 90], ['đống củi', 2, -9]],
    mobs: [['brute', 2, 5, 8, 2], ['bandit', 3, 5, -8, 3], ['raider', 2, 4, 0, 13]] },
  { id: 'don_do', name: 'Đồn Biên Đổ Nát', x: 2330, z: -1010, soil: 5, R: 25, trail: [[2010, -950], [2070, -968], [2160, -990], [2240, -1012], [2312, -1006]],
    put: [['tường thành', -12, -16], ['tường thành đổ', 0, -16], ['tháp thành', -20, -15], ['tháp thành', 20, -15], ['tường thành đổ', 12, -16], ['tường thành đổ', -20, 0, 90], ['tường thành', 20, -3, 90], ['cổng đổ', 0, 16], ['tường thành đổ', -12, 16], ['tường thành', 13, 16], ['cột cờ', 0, -10], ['máy bắn đá', -11, 6], ['lều lính', 10, -7], ['lều lính', 13, 2], ['lửa trại', 4, 3], ['hình nộm', -9, -4], ['bia tập', -14, -9], ['cọc nhọn', -6, 21], ['cọc nhọn', 7, 21]],
    mobs: [['deserter', 3, 5, -7, 8], ['deserter', 3, 5, 9, -2], ['raider', 2, 4, 0, 20]] },
  { id: 'xac_tau', name: 'Bãi Xác Tàu', x: -156, z: 20, soil: 3, R: 16, trail: [],
    put: [['tàu lớn cuộn', 6, 14, 62], ['thuyền buồm', -14, 10, 30], ['chồng thùng', -8, 1], ['chồng hòm', 8, 1], ['lều lính', -13, -4], ['lều lính', 13, -5], ['lửa trại', 0, -1], ['mỏ neo', 5, 5], ['giá lưới', -4, 6], ['cọc nhọn', -18, 0], ['đuốc', -5, -5], ['đuốc', 6, -5]],
    mobs: [['bandit', 3, 5, -7, 0], ['raider', 3, 5, 8, 0]] },
  { id: 'trai_cay_co', name: 'Trại Bạt Rừng Săn Trộm', x: 330, z: -742, soil: 7, R: 14, trail: [[350, -790], [342, -770], [334, -754]],
    put: [['lều lính', -8, -5], ['lều lính', 8, -5], ['lửa trại', 0, 2], ['cũi sắt', -9, 4], ['cũi sắt', 9, 4], ['giá phơi vải', 0, -8], ['đống củi', 6, 8], ['cọc nhọn', -5, 10]],
    mobs: [['bandit', 3, 5, 0, 0], ['wolf', 2, 5, 9, 9]] },
  { id: 'tram_thu_phi', name: 'Trạm Thu Phí Của Bọn Cướp', x: 2045, z: -626, soil: 1, R: 9, trail: [],
    put: [['cọc nhọn', -9, -5, 40], ['cọc nhọn', 9, 5, 40], ['tường ván', 11, -4, 60], ['lửa trại', -7, 5], ['chồng thùng', 8, 9], ['lều lính', -12, 10]],
    mobs: [['raider', 3, 5, 0, 2], ['bandit', 2, 5, 6, 6]] },
  // hang ổ quái
  { id: 'hang_soi', name: 'Mũi Đá Răng Băng', x: 706, z: -1008, soil: 9, R: 16, trail: [], put: [['đống đá tảng', -12, -8], ['đá tảng rêu', 12, -7], ['đống đá tảng', 14, 4], ['cây đổ', -12, 7, 30], ['tinh thể', 4, -12]], mobs: [['wolf', 3, 6, -8, 4], ['wolf', 3, 6, 8, 5]] },
  { id: 'ben_guong', name: 'Bến Gương', x: 1112, z: -960, soil: 6, R: 12, trail: [[1046, -1000], [1066, -976], [1096, -964]], put: [['cột gãy', -9, -6], ['cột gãy', 9, -7], ['bàn thờ', 0, -8], ['đá tảng rêu', 11, 4], ['độc mộc', -11, -16, 30]], mobs: [['slime', 3, 6, 0, 5]] },
  { id: 'co_thu', name: 'Khoảnh Rừng Rỗng', x: 60, z: -1230, soil: 9, R: 17, trail: [[146, -1146], [156, -1180], [150, -1216], [120, -1236], [78, -1232]], put: [['vòng đá', 0, -6], ['cột gãy', -12, 2], ['tượng vỡ', 12, -5], ['cây đổ', 9, 9, -20], ['đá tảng rêu', -11, 9]], dead: 7, mobs: [['thrall', 3, 6, -7, 4], ['ghost', 2, 6, 7, 4]] },
  { id: 'dam_lay', name: 'Đầm Bà Chúa', x: 2216, z: -1262, soil: 6, R: 18, trail: [[1920, -1130], [1960, -1170], [2010, -1184], [2090, -1180], [2160, -1204], [2200, -1240]], put: [['bàn thờ', 0, -9], ['mộ', -11, -5], ['mộ', 11, -6], ['cột gãy', -13, 5], ['đuốc', -4, -5], ['đuốc', 4, -5], ['bè chòi', 22, 2]], dead: 8, mobs: [['slime', 3, 6, -8, 4], ['thrall', 3, 6, 8, 5]] },
  { id: 'cua_dwarf', name: 'Cổng Khaz-Rûn', x: 1504, z: -1744, soil: 2, R: 16, trail: [], put: [['tháp thành', -13, -8], ['tháp thành', 13, -8], ['cổng thành', 0, -10], ['tượng hiệp sĩ', -7, 2], ['tượng hiệp sĩ', 7, 2], ['tinh thể', -15, 4], ['tinh thể', 15, 4], ['đuốc', -4, 6], ['đuốc', 4, 6], ['đống đá tảng', 0, -15]], mobs: [] },
  { id: 'cua_quy', name: 'Cửa Đất Quỷ', x: 2846, z: -1104, soil: 5, R: 20, trail: [], put: [['cổng đổ', 0, -10], ['tượng vỡ', -11, -4], ['cột gãy', 11, -5], ['mộ', -14, 5], ['mộ', 14, 6], ['cọc nhọn', -8, 13, 30], ['cọc nhọn', 9, 11, 30], ['tinh thể', -7, -12], ['tinh thể', 8, -13], ['máy bắn đá', 17, -4]], dead: 12, mobs: [['knight', 2, 6, -9, 6], ['thrall', 4, 7, 9, 6]] },
  { id: 'chot_cang', name: 'Chốt Lính Aethelport', x: 2530, z: -856, soil: 1, R: 13, trail: [[2560, -838], [2542, -848]], put: [['tháp canh', -8, -6], ['lều lính', 5, -7], ['lều lính', 10, -1], ['lửa trại', 0, 2], ['cọc nhọn', -11, 5], ['cọc nhọn', -11, -12], ['cột cờ', 0, -7], ['chồng hòm', 8, 6]], mobs: [] },
];

const [đỏ, tím, băng, rêu, bùn, thép, lửa] = [[1, 0.35, 0.25], [0.72, 0.38, 1], [0.5, 0.85, 1], [0.5, 1, 0.5], [0.55, 0.8, 0.45], [0.85, 0.9, 1], [1, 0.62, 0.25]];
/**
 * Trùm ngoài đồng. sheet: hình người, thú (assets/anim8); art: hình trùm vẽ riêng. at: lệch so với tâm hang ổ.
 * hp, dmg (nhân), speed (nhân). say: lời lúc giáp mặt. win: vàng, bình máu, món đồ.
 * gore: chảy máu gì khi bị chém (engine/gore.js), không ghi thì là máu đỏ.
 * px: cỡ điểm ảnh (m) của bảng boss_hd8. Trùm là người thì luôn NGƯỜI (cao ngang Kael), chỉ quái vật mới được to hơn.
 * spare: trùm chịu thua chứ không chết. yield: lời lúc quỵ xuống; say: những câu nói sau này khi Kael quay lại hang trò chuyện.
 */
export const NGƯỜI = 0.0185;
export const BOSSES = [
  { id: 'gurk', lair: 'phe_tich', name: 'GURK MỘT MẮT', who: 'Gurk Một Mắt', sheet: 'smith', px: NGƯỜI, tint: [1, 0.8, 0.72], hp: 360, dmg: 1, speed: 1.3, glow: đỏ, orb: [1, 0.75, 0.4], say: 'Phế tích này là của Bọn Khăn Đỏ. Để lại túi tiền, rồi để lại cái đầu.', mad: 'Gurk đập nát tảng đá cạnh mình: "Khăn Đỏ, giết nó!"', win: [120, 2] },
  { id: 'sarn', lair: 'lang_hoang', name: 'SARN QUẠ ĐEN', who: 'Sarn Quạ Đen', sheet: 'vex', px: NGƯỜI, tint: [0.7, 0.62, 0.85], hp: 420, dmg: 1.1, speed: 1.7, glow: tím, orb: [0.8, 0.6, 1], say: 'Dân làng này đi hết rồi. Chỉ còn quạ, và những kẻ nuôi quạ.', mad: 'Đàn quạ đen kéo tới kín trời, Sarn lao nhanh hơn!', win: [150, 2] },
  { id: 'brakk', lair: 'mo_cu', name: 'BRAKK BÚA SẮT', who: 'Brakk Búa Sắt', sheet: 'thrain', px: NGƯỜI, tint: [1, 0.86, 0.72], hp: 520, dmg: 1.25, speed: 1.1, glow: lửa, orb: [1, 0.6, 0.25], say: 'Khaz-Rûn đuổi ta vì ta đào quá sâu. Ngươi muốn xem ta tìm thấy gì dưới đó không?', mad: 'Búa của Brakk nóng đỏ, mặt đất rung lên từng nhịp!', win: [180, 2, 'forge'],
    spare: { yield: ['Khoan... khoan đã. Búa ta rơi rồi. Ngươi thắng.', 'Để ta mài lại lưỡi kiếm cho, coi như trả một mạng.'], say: ['Dưới đáy mỏ có thứ gõ nhịp đáp lại búa của ta. Ta lấp hầm rồi, đừng ai đào nữa.', 'Kiếm còn bén chứ? Thép Khaz-Rûn mài kiểu ấy thì mười năm chưa cùn.', 'Có ngày ta sẽ về gõ cửa Khaz-Rûn mà nhận lỗi. Có ngày.'] } },
  { id: 'harven', lair: 'don_do', name: 'ĐỘI TRƯỞNG HARVEN', who: 'Đội trưởng Harven', sheet: 'traitor', px: NGƯỜI, tint: [1, 1, 1], hp: 560, dmg: 1.3, speed: 1.5, glow: thép, orb: [0.85, 0.92, 1], say: 'Aethelport bỏ chúng ta chết ở đây ba mùa đông. Đừng nói với ta về lời thề.', mad: 'Harven vứt khiên, cầm kiếm bằng hai tay!', win: [220, 3],
    spare: { yield: ['Đủ rồi... Ta giữ cái đồn này ba mùa đông, chẳng biết giữ cho ai nữa.', 'Lời thề của ta, ngươi vừa chém đứt nó. Cảm ơn.'], say: ['Lính của ta về nhà cả rồi. Ta ở lại trông mộ những người không về được.', 'Nếu có qua Aethelport, nhắn họ là đồn này không đào ngũ. Đồn này bị bỏ quên.', 'Ngươi chém nhanh, nhưng chân trụ còn hở. Lần sau đứng thấp xuống.'] } },
  { id: 'dorn', lair: 'xac_tau', at: [0, -4], name: 'DORN CÁ MẬP', who: 'Dorn Cá Mập', sheet: 'porter', px: NGƯỜI, tint: [0.75, 0.85, 1], hp: 400, dmg: 1.05, speed: 1.4, glow: băng, orb: [0.5, 0.8, 1], say: 'Tàu mắc cạn là của biển. Mà ở bãi này, ta chính là biển.', mad: 'Dorn huýt sáo, sóng đánh trắng cả bãi!', win: [140, 2] },
  { id: 'rang_bang', lair: 'hang_soi', name: 'VUA SÓI RĂNG BĂNG', sheet: 'wolf_silver', px: 0.044, tint: [0.8, 0.92, 1.1], hp: 460, dmg: 1.15, speed: 2.4, glow: băng, orb: [0.7, 0.95, 1], mad: 'Vua Sói hú dài, hơi băng cuộn khắp mũi đá!', win: [160, 3] },
  { id: 'thuy_yeu', gore: 'nước', lair: 'ben_guong', name: 'THUỶ YÊU HỒ GƯƠNG', art: 'boss_lyra', offset: 32, px: 0.039, tint: [0.55, 0.95, 1.25], hp: 540, dmg: 1.2, speed: 1, glow: băng, orb: [0.4, 0.85, 1], spike: [0.5, 0.85, 1], mad: 'Mặt hồ sôi lên, xúc tu quẫy tung bọt trắng!', win: [200, 3] },
  { id: 'co_thu', gore: 'nhựa', lair: 'co_thu', name: 'CỔ THỤ HỐC RỖNG', art: 'boss_guardian', offset: 40, px: 0.044, tint: [1, 0.66, 0.5], hp: 620, dmg: 1.2, speed: 0.8, glow: rêu, orb: [0.9, 0.6, 0.3], spike: [0.75, 0.6, 0.35], mad: 'Thân cây nứt toác, nhựa đen trào ra quanh gốc!', win: [210, 3] },
  { id: 'ba_chua', gore: 'bùn', lair: 'dam_lay', name: 'BÀ CHÚA ĐẦM LẦY', who: 'Bà Chúa Đầm Lầy', art: 'boss_clara', offset: 32, px: 0.039, tint: [0.6, 1, 0.62], hp: 640, dmg: 1.3, speed: 1.3, glow: bùn, orb: [0.6, 1, 0.4], spike: [0.45, 0.8, 0.4], say: 'Ở lại với ta... dưới nước không ai còn đau nữa...', mad: 'Bùn trào lên mắt cá chân, tiếng khóc vang khắp đầm!', win: [240, 3] },
  { id: 'thach_tuong', gore: 'đá', lair: 'cua_dwarf', name: 'THẠCH TƯỚNG GÁC CỔNG', who: 'Thạch Tướng', art: 'boss_guardian', offset: 40, px: 0.044, tint: [0.72, 0.78, 0.95], hp: 720, dmg: 1.4, speed: 0.8, glow: thép, orb: [0.7, 0.85, 1], spike: [0.7, 0.75, 0.9], say: 'KHAZ-RÛN ĐÓNG CỬA. KẺ NGOÀI QUAY LẠI.', mad: 'Những đường rune trên thân đá bừng sáng!', win: [260, 3] },
  { id: 'giap_rong', gore: 'quỷ', lair: 'cua_quy', name: 'HIỆP SĨ GIÁP RỖNG', who: 'Hiệp Sĩ Giáp Rỗng', sheet: 'iron_guard', px: 0.039, tint: [1.25, 1.1, 1.35], hp: 880, dmg: 1.6, speed: 1.6, glow: tím, orb: [0.85, 0.45, 1], say: 'Qua khỏi luỹ kia, không ai còn tên. Đưa tên ngươi đây.', mad: 'Bộ giáp mở ra, bên trong chỉ có bóng tối cuộn xoáy!', win: [400, 5] },
];

/** Biển gỗ dịch chuyển: [mã, tên, gần chỗ nào trên đường, cách tim đường]. Mã đứng luôn trong bản đồ (vật "biển gỗ" có khoá w). */
export const WAYS = [
  ['peacehaven', 'Làng Peacehaven', 62, 17, 3.6], ['bengio', 'Bến Thuyền Gió', -84, -178, 3.6], ['dawnlight', 'Trấn Dawnlight', 308, -304, 4], ['cau_dawnlight', 'Xóm Cầu Đá', 236, -480, 4], ['sylvalen', 'Sylvalen', 124, -787, 4], ['tho_san', 'Xóm Thợ Săn', 362, -789, 4],
  ['coi_xay', 'Xóm Cối Xay', 494, -516, 4], ['nga_ba', 'Quán Ngã Ba', 654, -581, 4.6], ['aurelia', 'Kinh đô Aurelia', 1012, -894, 4.4], ['nam_aurelia', 'Cổng Nam Aurelia', 1013, -306, 4.4], ['bo_nam', 'Xóm Muối Bờ Nam', 650, 84, 4.2], ['ho_guong', 'Hồ Gương', 1056, -1040, 4.4], ['ho_suong', 'Hồ Sương', 180, -1070, 4],
  ['khaz', 'Ngã Rẽ Khaz-Rûn', 1462, -1580, 4.6], ['thao_nguyen', 'Xóm Thảo Nguyên', 1996, -915, 4.6], ['cau_say', 'Xóm Cầu Sậy', 2150, -500, 4.6], ['aethelport', 'Cảng Aethelport', 2230, -262, 4.6], ['cua_say', 'Xóm Chài Cửa Sậy', 2220, -14, 4], ['lua_vang', 'Làng Lúa Vàng', 355.5, 51, 4], ['bien_ai', 'Chốt Lính Aethelport', 2566, -846, 4.6],
  ...SIGNS,
];

/** Như FOLK, nhưng đứng hẳn ở (x, z) vì quanh đó không có đường cái. */
export const SHORE_FOLK = [
  { name: 'Dân chài Muối', sheet: 'porter', x: -128, z: -146, boss: 'dorn', pay: 90, say: ['Bọn Dorn Cá Mập đốt đèn giả cho tàu mắc cạn rồi cướp hàng. Bãi của chúng ở mỏm cát phía nam, men bờ biển mà xuống là thấy cột buồm.'] },
];
/**
 * Người đi đường. at: chỗ gần đó trên đường, off: cách tim đường (âm là bên kia); walk: đi qua lại dọc đường bao nhiêu mét.
 * say: mỗi lần hỏi một câu theo lượt. boss: việc nhờ (hạ trùm ấy thì được thưởng thêm pay vàng). sell: bán bình máu giá này. rest: ngồi nghỉ hồi máu.
 */
export const FOLK = [
  { name: 'Lính gác Rolan', sheet: 'guard1', at: [312, -480], off: 3.6, boss: 'gurk', pay: 80, say: ['Đường bắc dạo này không yên. Bọn Khăn Đỏ chiếm Phế Tích Rạng Đông, ngay phía đông bắc đây.', 'Đi theo lối mòn rẽ khỏi đường lớn là tới phế tích. Đừng đi một mình lúc tối.'] },
  { name: 'Ông cụ Bertil', sheet: 'oldman1', at: [262, -486], off: -4.4, say: ['Cây cầu đá này cha tôi xây. Ba lần lụt mà chưa sứt viên nào.', 'Ngày trước người ta đi từ Peacehaven lên tận Sylvalen chỉ mất một buổi. Giờ ai cũng đi thành đoàn.'] },
  { name: 'Người phụ nữ giặt đồ', sheet: 'hanna', at: [246, -482], off: 5, say: ['Nước sông Dawnlight lạnh quanh năm, từ tuyết Photonic chảy xuống đấy.', 'Mấy hôm nay nước có mùi lạ. Thượng nguồn chắc có chuyện.'] },
  { name: 'Bác nông dân Oswin', sheet: 'farmer', at: [520, -526], off: -5, say: ['Lúa năm nay tốt. Chỉ sợ Quạ Đen tới trước thợ gặt.', 'Cối xay quay đêm quay ngày, quán Ngã Ba với kinh đô đều ăn bột của tôi.'] },
  { name: 'Bé chăn ngỗng', sheet: 'girl', at: [534, -530], off: 4.4, walk: 10, say: ['Chú ơi, hồ Dawnlight có cá to bằng con ngỗng luôn!', 'Mẹ cháu dặn không được lại gần phế tích, có người đeo khăn đỏ.'] },
  { name: 'Thương nhân Pell', sheet: 'merchant', at: [660, -583], off: -4.6, sell: 25, say: ['Hàng từ Aurelia đây! Bình máu nấu trong ngày, mua đi kẻo đường xa.'] },
  { name: 'Chủ quán Ngã Ba', sheet: 'bram', at: [690, -590], off: 4.6, rest: true, say: ['Vào ngồi nghỉ chân đi. Đường nào đi đâu cũng qua quán tôi cả.'] },
  { name: 'Người hát rong Tibb', sheet: 'bard', at: [702, -593], off: -4.8, say: ['"Bảy tên cướp, một con mắt, giữ phế tích dưới trăng..." Bài mới đấy, chưa có đoạn kết. Anh viết giúp nhé?', 'Ở kinh đô người ta trả tôi hai đồng để hát, ba đồng để thôi.'] },
  { name: 'Người phụ nữ tị nạn', sheet: 'pg1', at: [1032, -276], off: 4, boss: 'sarn', pay: 100, say: ['Làng Cây Khô là quê tôi. Con mụ Sarn đuổi hết mọi người đi rồi nuôi quạ trong nhà tôi.', 'Rẽ phía tây con đường này là thấy làng. Nếu anh giết được mụ, tôi còn ít vàng chôn dưới bếp.'] },
  { name: 'Lính canh Aurelia', sheet: 'guard2', at: [1012, -905], off: 4.2, say: ['Bắc đường này là Hồ Gương, rồi vòng đầu dãy Iron-Soul sang phía đông. Đi cả ngày mới tới cảng.', 'Đi sát đường mà đi. Sói không dám lại gần đuốc.'] },
  { name: 'Dân chài Wenna', sheet: 'hanna', at: [1042, -1000], off: -4.4, boss: 'thuy_yeu', pay: 120, say: ['Thuyền chồng tôi ra hồ rồi không về. Ở Bến Gương có thứ gì thò tay lên khỏi mặt nước.', 'Bến Gương ở bờ bắc hồ, theo lối mòn mà vào.'] },
  { name: 'Dân chài Osk', sheet: 'farmer', at: [1054, -1036], off: 4.4, say: ['Hồ Gương phẳng tới mức nhìn thấy mây chạy dưới chân.', 'Cá ở đây ngon hơn cá biển. Đấy là tôi nói thế, dân cảng họ cãi.'] },
  { name: 'Người Lùn Dagna', sheet: 'thrain', at: [1452, -1574], off: 5, boss: 'thach_tuong', pay: 150, say: ['Ta đi buôn ba năm, về tới cổng nhà thì Thạch Tướng không nhận ra ta. Nó đập cả xe hàng.', 'Khaz-Rûn khoá cổng từ khi mỏ sâu có tiếng gõ đáp lại. Ai hạ được Thạch Tướng thì họa may trong đó mới nghe thấy.'] },
  { name: 'Người gác trạm Edda', sheet: 'elder_f', at: [1400, -1562], off: 4.6, rest: true, say: ['Trạm nghỉ cuối cùng trước khi sang đông. Ngồi xuống, sưởi đi cháu.'] },
  { name: 'Thợ mỏ Karl', sheet: 'toma', at: [1960, -884], off: 4, boss: 'brakk', pay: 120, say: ['Brakk Búa Sắt chiếm mỏ cũ, bắt anh em tôi đào không công. Tôi trốn ra được có một mình.', 'Lối vào mỏ cứ theo đường này đi về phía tây, tới chân núi là thấy.'] },
  { name: 'Bác chăn bò Hulda', sheet: 'elder_f', at: [1985, -960], off: -4.6, say: ['Đồng cỏ phía đông rộng lắm, nhưng bò cứ mất dần. Vết chân thì không phải của sói.', 'Đêm nằm nghe tiếng khóc từ phía Hồ Sậy Lớn. Đừng có đi theo tiếng khóc đó.'] },
  { name: 'Thầy thuốc Imre', sheet: 'sage', at: [1994, -928], off: 4.8, boss: 'ba_chua', pay: 130, sell: 22, say: ['Bệnh sốt bùn lan ra từ Đầm Bà Chúa. Tôi chữa được người, không chữa được cái đầm.', 'Muốn dứt bệnh thì phải có người vào đầm, phía đông Hồ Sậy Lớn.'] },
  { name: 'Lính đào ngũ Jory', sheet: 'guard', at: [2016, -684], off: 4.2, boss: 'harven', pay: 140, say: ['Tôi từng ở dưới quyền Harven. Ông ấy không xấu, cho tới mùa đông thứ hai.', 'Đồn Biên nằm phía đông, cứ theo đường mà đi tiếp. Nói với ông ấy... thôi, đừng nói gì cả.'] },
  { name: 'Thương nhân Quill', sheet: 'walker', at: [2168, -470], off: 4.6, sell: 25, say: ['Qua khúc cua này là hết lo cướp. À mà trước khúc cua thì vẫn phải lo.'] },
  { name: 'Bà cụ Marga', sheet: 'grandma', at: [2176, -452], off: -4.8, say: ['Cháu gầy quá. Ăn bát cháo rồi hãy đi.', 'Con trai tôi gác ở chốt phía bắc cảng. Gặp nó thì nhắc nó quàng khăn.'] },
  { name: 'Lính canh cảng', sheet: 'guard2', at: [2244, -238], off: 4.2, say: ['Aethelport là cái khiên của loài người. Phía bắc kia là đất quỷ, không có cảng này thì chúng tràn xuống từ lâu.', 'Có việc ở cảng thì vào, không thì đi tiếp. Đừng đứng giữa đường.'] },
  { name: 'Dân chài Finn', sheet: 'porter', at: [2212, -30], off: 4.4, say: ['Bãi này nhiều cá đối lắm. Thả câu lúc nước lên.', 'Bờ này đẹp, chỉ tội không ai đi ngang.'] },
  { name: 'Chỉ huy Anselm', sheet: 'iron_guard', scale: 0.8, at: [2574, -858], off: -5, boss: 'giap_rong', pay: 300, say: ['Đây là chốt cuối. Bên kia Luỹ Đen là đất quỷ. Không ai qua đó mà quay về nguyên vẹn.', 'Hiệp Sĩ Giáp Rỗng giữ con đường bên kia. Hạ được nó thì cảng này ngủ yên một mùa.'] },
  { name: 'Lính canh Bo', sheet: 'guard1', at: [2556, -832], off: 4.4, say: ['Ban đêm nghe tiếng giáp sắt đi dọc chân luỹ. Mà không thấy ai.'] },
  { name: 'Cung thủ Tiên Tộc Ilys', sheet: 'aelion', at: [128, -788], off: 4.4, boss: 'co_thu', pay: 120, say: ['Cây cổ thụ già nhất rừng bắc đã rỗng ruột. Thứ đang mặc vỏ cây ấy không phải cây.', 'Lên Hồ Sương, vòng qua bờ đông hồ. Rừng sẽ biết ơn anh.'] },
  { name: 'Thợ săn Brannoch', sheet: 'ranger', at: [390, -783], off: -4.6, boss: 'rang_bang', pay: 110, say: ['Vua Sói Răng Băng. Tôi bắn trúng nó hai lần, tên gãy cả hai.', 'Nó nằm ở mũi đá dưới chân Photonic, theo lối mòn phía bắc đường này.'] },
  { name: 'Bà cụ hái nấm', sheet: 'oldwoman', at: [214, -870], off: 4, walk: 16, say: ['Rừng này nhiều nấm lắm. Nấm sáng thì đừng ăn, nấm sáng thì để soi đường.', 'Hồ Sương buổi sớm chẳng thấy bờ đâu.'] },
  { name: 'Người hành hương', sheet: 'orin', at: [60, -560], off: 3.4, walk: 24, say: ['Tôi đi bộ từ bờ nam lên Sylvalen để xin một chiếc lá.', 'Cứ gặp biển gỗ thì dừng lại nhớ đường. Nhớ rồi thì đi đâu cũng gần.'] },
  { name: 'Người bán rong', sheet: 'merchant', at: [430, -517], off: 3.4, walk: 40, sell: 28, say: ['Kim chỉ, muối, bình máu đây!', 'Tôi đi đi về về giữa Dawnlight với quán Ngã Ba, chân này chưa đau bao giờ.'] },
  { name: 'Lính tuần đường', sheet: 'guard', at: [760, -598], off: 2.6, walk: 40, say: ['Đoạn này tới kinh đô thì yên tâm. Quá Hồ Gương thì tự lo lấy.'] },
  { name: 'Người khuân vác', sheet: 'porter', at: [1110, -1200], off: 2.6, walk: 40, say: ['Muối từ cảng, vải từ Aurelia. Lưng tôi biết cả hai con đường.'] },
  { name: 'Khách bộ hành', sheet: 'walker', at: [2206, -340], off: 2.6, walk: 40, say: ['Đi từ kinh đô sang đây mất bốn ngày. Ba ngày đầu là để cãi nhau với con ngựa.'] },
];

/** Ảnh người, quái ngoài đồng cần nạp sẵn (assets/anim8). */
export const REALM_SHEETS = [...new Set([...[...FOLK, ...FARMERS, ...XOM_FOLK].map((f) => f.sheet), ...BOSSES.map((b) => b.sheet).filter(Boolean), ...MOB_SHEETS, 'noble', 'pg1', 'toma'])];

/** Tên vùng quanh (x, z) của xóm, hang ổ, hồ; null nếu chỗ ấy không có gì đặc biệt. */
export function placeAt({ x, z }) {
  for (const l of LAIRS) if (Math.hypot(x - l.x, z - l.z) < l.R + 6) return l.name;
  for (const h of HAMLETS) if (Math.hypot(x - h.at[0], z - h.at[1]) < 38) return h.name;
  const xom = XOM.find(({ at: [u, v] }) => Math.hypot(x - u, z - v) < 24);
  if (xom) return xom.name;
  if (Math.hypot(x - FARM.x, z - FARM.z) < FARM.r) return FARM.name;
  for (const q of GROUNDS) if (Math.hypot(x - q.x, z - q.z) < q.r) return q.name;
  for (const l of LAKES) if (Math.hypot((x - l.x) / (l.a + 14), (z - l.z) / (l.b + 14)) < 1) return l.name;
  return null;
}

const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Vuốt tròn các khúc gãy, hai đầu giữ nguyên. */
const smooth = (l, n) => { for (; n > 0; n--) l = l.map((p, i) => (i && i < l.length - 1 ? [0, 1].map((k) => (l[i - 1][k] + 2 * p[k] + l[i + 1][k]) / 4) : p)); return l; };
const twist = (l, n) => smooth(l.map(([x, z], i) => { const a = l[Math.max(0, i - 2)], b = l[Math.min(l.length - 1, i + 2)], dx = b[0] - a[0], dz = b[1] - a[1], e = Math.hypot(dx, dz) || 1, o = ramp(0, 7, i) * ramp(0, 7, l.length - 1 - i) * (14 * sway(i / 6, n) + 3 * sway(i / 2.6, n + 9)); return [x - (dz / e) * o, z + (dx / e) * o]; }), 2);
/** Số ngẫu nhiên trơn trong khoảng -1 tới 1, đổi dần theo t; k: dãy nào. */
const sway = (t, k) => { const i = Math.floor(t), u = t - i, at = (n) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }; return at(i) + (at(i + 1) - at(i)) * u * u * (3 - 2 * u); };
/**
 * Đường cái uốn lượn: từ các điểm ở ROADS, tim đường lượn qua lại hai bên theo nhịp dài ngắn khác nhau.
 * Gần đầu đường, ngã rẽ, chỗ qua sông, bờ hồ, hang ổ thì thẳng lại để mọi thứ vẫn nối đúng chỗ. [{id, r, l}]
 */
export const PATHS = (() => {
  const base = Object.entries(ROADS).map(([id, [r, l]]) => ({ id, r, l: curve(l) })), water = Object.values(RIVERS).map(([r, l]) => [r, curve(l)]);
  const ends = Object.values(ROADS).flatMap(([, l]) => [l[0], l[l.length - 1]]);
  return base.map(({ id, r, l }, n) => {
    let run = 0;
    const out = l.map(([x, z], i) => {
      if (i) run += Math.hypot(x - l[i - 1][0], z - l[i - 1][1]);
      const a = l[Math.max(0, i - 2)], b = l[Math.min(l.length - 1, i + 2)], dx = b[0] - a[0], dz = b[1] - a[1], e = Math.hypot(dx, dz) || 1;
      let k = Math.min(...ends.map(([u, w]) => ramp(5, 34, Math.hypot(u - x, w - z))));
      for (const [w, q] of water) k = Math.min(k, ramp(w + 7, w + 34, reach(x, z, [q])));
      for (const q of OLD_LAKES) k = Math.min(k, ramp(1.15, 1.8, Math.hypot((x - q.x) / q.a, (z - q.z) / q.b)));
      for (const q of LAIRS) k = Math.min(k, ramp(q.R + 5, q.R + 26, Math.hypot(x - q.x, z - q.z)));
      const wide = 1 - 0.35 * sway(run / 120, n + 7), o = k * (CALM[id] ?? 1) * (34 * sway(run / 58, n) + 34 * wide * sway(run / 29, n + 31));
      const Z = z + (dx / e) * o;
      return [x - (dz / e) * o, Z > Math.max(SHORE, z) ? Math.max(SHORE, z) : Z];
    });
    return { id, r, l: smooth(out, 7) };
  });
})();
/** Lối mòn vào hang ổ, nối vào đường cái ở chỗ gần nhất. */
export const TRACKS = LAIRS.filter((l) => l.trail.length).map((q) => {
  const [x, z] = q.trail[0], far = (p) => Math.hypot(p[0] - x, p[1] - z), foot = PATHS.flatMap((p) => p.l).reduce((a, b) => (far(b) < far(a) ? b : a));
  return { id: q.id, r: 1.7, l: twist(curve(far(foot) < 60 ? [foot, ...q.trail.slice(1)] : q.trail), q.x), trail: true };
});
