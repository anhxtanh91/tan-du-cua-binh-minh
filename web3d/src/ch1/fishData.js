// Danh sách 80 loài thuỷ sản và 4 món rác câu được. Thứ tự = thứ tự ô hình trong assets/hd2d/fish/fish.png (tools/gen_fish.py).
// Mỗi lần thả câu bốc một món theo: chỗ câu, giờ trong game, trời mưa hay giông, và độ hiếm.
import { SaveManager } from './saveManager.js';

/** Chỗ câu: mã -> [tên trong sổ cá, tỉ lệ vướng rác]. */
export const PLACES = {
  l: ['suối làng', 0.12], r: ['suối rừng', 0.08], s: ['sông', 0.11], n: ['thượng nguồn', 0.05],
  c: ['cửa sông', 0.14], b: ['biển', 0.1], g: ['cầu cảng', 0.17],
};
export const RARITY = ['', 'Thường', 'Ít gặp', 'Hiếm', 'Rất hiếm', 'Huyền thoại'];
export const TONE = ['', 'd5faf5', '8fe08a', '7cc4ff', 'd79bff', 'ffc759'];
const WEIGHT = [0, 100, 50, 22, 10, 5];
const WET = 3;                     // gặp đúng trời mưa thì dễ cắn câu hơn bấy nhiêu lần

// giờ trong ngày [từ, tới, tên buổi], qua nửa đêm được
const DAY = [6, 18, 'ban ngày'], NIGHT = [18, 6, 'ban đêm'], DAWN = [4, 10, 'buổi sáng'], DUSK = [15, 21, 'chiều tối'], LATE = [21, 4, 'đêm khuya'], NOON = [9, 16, 'giữa ngày'];
// trời: SUN chỉ cắn câu khi nắng (trời quang, loài nào cũng phải có giờ nằm trong ban ngày), RAIN chỉ khi mưa hoặc giông, WETTER trời nào cũng có nhưng mưa thì dễ gặp hơn
const SUN = 'sun', RAIN = 'rain', WETTER = 'wetter';
export const SKY_TEXT = { [SUN]: 'Chỉ cắn câu khi trời nắng', [RAIN]: 'Chỉ cắn câu khi trời mưa', [WETTER]: 'Dễ gặp khi trời mưa' };
// [mã, tên, chỗ, giờ, độ hiếm, giá, dài nhỏ nhất, dài lớn nhất (cm), trời]
const ROWS = [
  ['bitterling', 'Cá thè be', 'lrs', null, 1, 3, 5, 9],
  ['pale_chub', 'Cá xảnh', 'lrsn', DAY, 1, 3, 9, 16],
  ['crucian', 'Cá diếc', 'lrs', null, 1, 3, 12, 28],
  ['dace', 'Cá đác', 'rsnc', null, 1, 4, 15, 34],
  ['carp', 'Cá chép', 'ls', null, 2, 7, 30, 82],
  ['koi', 'Cá chép Koi', 'l', DAY, 3, 18, 30, 74, SUN],
  ['goldfish', 'Cá vàng', 'l', DAY, 2, 6, 6, 18],
  ['popeye', 'Cá vàng mắt lồi', 'l', NOON, 3, 14, 6, 15, SUN],
  ['ranchu', 'Cá vàng Ranchu', 'l', DAWN, 4, 32, 8, 18],
  ['killifish', 'Cá sóc', 'lr', DAY, 1, 3, 2, 5],
  ['crawfish', 'Tôm hùm đất', 'lrs', NIGHT, 1, 4, 7, 15],
  ['softshell', 'Ba ba', 'rs', DUSK, 3, 20, 18, 38],
  ['snapping', 'Rùa táp', 'rs', LATE, 4, 38, 25, 50],
  ['tadpole', 'Nòng nọc', 'lr', null, 1, 3, 2, 5, RAIN],
  ['frog', 'Ếch xanh', 'lr', null, 2, 6, 5, 11, RAIN],
  ['goby', 'Cá bống suối', 'lrsn', NIGHT, 1, 4, 6, 14],
  ['loach', 'Cá chạch', 'lrs', null, 1, 4, 9, 19, RAIN],
  ['catfish', 'Cá trê', 'lrs', NIGHT, 2, 9, 28, 75, WETTER],
  ['snakehead', 'Cá lóc bông', 'rs', NOON, 3, 20, 40, 105, SUN],
  ['bluegill', 'Cá thái dương', 'ls', DAY, 1, 4, 10, 24],
  ['perch', 'Cá rô vàng', 'sn', null, 1, 4, 14, 30],
  ['bass', 'Cá vược miệng rộng', 'ls', null, 2, 7, 25, 58],
  ['tilapia', 'Cá rô phi', 'sc', DAY, 1, 4, 18, 42, SUN],
  ['pike', 'Cá chó', 'sn', DAWN, 3, 20, 50, 120],
  ['smelt', 'Cá ốt me', 'snc', null, 1, 3, 8, 15],
  ['sweetfish', 'Cá hương', 'rsn', DAY, 2, 8, 14, 28, SUN],
  ['cherry', 'Cá hồi anh đào', 'rn', DAWN, 2, 10, 20, 42],
  ['char', 'Cá hồi chấm', 'rn', null, 2, 10, 20, 48, RAIN],
  ['golden_trout', 'Cá hồi vàng', 'n', DAWN, 4, 42, 20, 45],
  ['stringfish', 'Cá hồi Taimen', 'n', NIGHT, 5, 90, 80, 165],
  ['salmon', 'Cá hồi đỏ', 'snc', null, 2, 10, 50, 85],
  ['king_salmon', 'Cá hồi vua', 'sc', DUSK, 4, 36, 80, 148],
  ['mitten_crab', 'Cua lông', 'sc', NIGHT, 2, 10, 6, 11],
  ['guppy', 'Cá bảy màu', 'lr', DAY, 2, 6, 2, 6],
  ['nibble', 'Cá bác sĩ', 'rn', DAY, 2, 7, 5, 13],
  ['angelfish', 'Cá thần tiên', 'r', NIGHT, 3, 16, 7, 15],
  ['betta', 'Cá xiêm', 'lr', NOON, 3, 15, 4, 8, SUN],
  ['neon', 'Cá neon', 'r', DAY, 2, 6, 2, 5],
  ['rainbowfish', 'Cá cầu vồng', 'rs', DAY, 2, 7, 6, 13, SUN],
  ['piranha', 'Cá Piranha', 'rs', DUSK, 3, 18, 14, 33],
  ['arowana', 'Cá rồng', 'rs', LATE, 4, 45, 45, 92],
  ['dorado', 'Cá hổ vàng', 's', NOON, 5, 95, 50, 100, SUN],
  ['gar', 'Cá sấu mõm dài', 's', NIGHT, 4, 40, 70, 180],
  ['arapaima', 'Cá hải tượng', 's', DUSK, 5, 110, 130, 260],
  ['bichir', 'Cá khủng long', 'rs', LATE, 4, 34, 30, 74],
  ['sturgeon', 'Cá tầm', 'scb', null, 4, 45, 90, 240, RAIN],
  ['sea_angel', 'Thiên thần biển', 'b', LATE, 3, 16, 2, 5],
  ['seahorse', 'Cá ngựa', 'bg', null, 2, 9, 6, 18],
  ['clownfish', 'Cá hề', 'bg', DAY, 2, 7, 6, 13],
  ['surgeonfish', 'Cá đuôi gai xanh', 'bg', DAY, 2, 8, 14, 30],
  ['butterflyfish', 'Cá bướm', 'bg', DAY, 2, 8, 10, 21, SUN],
  ['napoleon', 'Cá bàng chài đầu gù', 'b', NOON, 4, 45, 80, 210, SUN],
  ['lionfish', 'Cá mao tiên', 'bg', null, 3, 14, 18, 38],
  ['blowfish', 'Cá nóc', 'bgc', NIGHT, 3, 18, 14, 40],
  ['porcupine', 'Cá nóc nhím', 'bg', null, 2, 8, 18, 45],
  ['anchovy', 'Cá cơm', 'bgc', DAWN, 1, 3, 8, 16],
  ['horse_mackerel', 'Cá sòng', 'bg', null, 1, 4, 16, 42],
  ['knifejaw', 'Cá vược sọc đen', 'bg', DAY, 2, 10, 25, 65],
  ['sea_bass', 'Cá chẽm', 'bgc', null, 1, 5, 35, 100],
  ['red_snapper', 'Cá hồng', 'bg', null, 2, 12, 30, 90],
  ['dab', 'Cá bơn', 'bg', null, 1, 4, 15, 36, RAIN],
  ['flounder', 'Cá bơn vỉ', 'bgc', null, 2, 9, 30, 85],
  ['squid', 'Mực ống', 'bg', NIGHT, 1, 5, 15, 42],
  ['moray', 'Cá lịch biển', 'g', NIGHT, 3, 20, 50, 130],
  ['ribbon_eel', 'Lươn dải lụa', 'bg', NOON, 3, 16, 60, 125],
  ['tuna', 'Cá ngừ vây xanh', 'g', DAWN, 5, 100, 120, 290],
  ['marlin', 'Cá cờ xanh', 'g', DAY, 5, 110, 180, 420],
  ['trevally', 'Cá khế', 'g', null, 4, 40, 60, 160],
  ['mahi', 'Cá nục heo cờ', 'g', DAY, 4, 42, 70, 175, SUN],
  ['sunfish', 'Cá mặt trăng', 'b', DAY, 4, 38, 120, 310, SUN],
  ['ray', 'Cá đuối', 'bg', DUSK, 3, 18, 45, 140],
  ['saw_shark', 'Cá nhám cưa', 'b', LATE, 5, 85, 80, 150],
  ['hammerhead', 'Cá mập đầu búa', 'b', NIGHT, 4, 55, 180, 400],
  ['great_white', 'Cá mập trắng', 'b', DUSK, 5, 120, 280, 580, WETTER],
  ['whale_shark', 'Cá nhám voi', 'b', DAY, 5, 115, 450, 1150],
  ['remora', 'Cá ép', 'bg', null, 3, 12, 30, 90],
  ['football', 'Cá đèn lồng', 'b', LATE, 4, 36, 20, 58],
  ['oarfish', 'Cá mái chèo', 'b', DAWN, 5, 100, 300, 800, WETTER],
  ['barreleye', 'Cá mắt trống', 'b', LATE, 5, 105, 8, 16],
  ['coelacanth', 'Cá vây tay', 'bg', null, 5, 120, 110, 190, RAIN],
];
const JUNK = [
  ['can', 'Vỏ lon thiếc', 'Hộp đồ ăn đã mở nắp, rỗng không.'], ['tin', 'Vỏ hộp cá mòi', 'Trong hộp chỉ còn chút nước mặn.'],
  ['boot', 'Chiếc ủng cũ', 'Chỉ có một chiếc, đế bong há mõm.'], ['paper', 'Giấy vụn', 'Mực nhoè hết, không đọc được chữ nào.'],
];
export const FISH = ROWS.map(([id, name, at, hours, rare, price, min, max, sky = ''], i) => ({ id, name, at, hours, rare, price, min, max, sky, i }));
export const TRASH = JUNK.map(([id, name, note], k) => ({ id, name, note, rare: 0, price: 1, trash: true, i: ROWS.length + k }));
export const CATCH = [...FISH, ...TRASH];

const two = (n) => String(n).padStart(2, '0');
export const hoursText = (f) => (f.hours ? `${f.hours[2]}, ${two(f.hours[0])}:00 đến ${two(f.hours[1])}:00` : 'cả ngày');
export const placesText = (f) => [...f.at].map((c) => PLACES[c][0]).join(', ');
/** Loài này có ra khi trời đang như vậy không. */
export const likes = (f, sky) => (f.sky === SUN ? sky === 'clear' : f.sky === RAIN ? sky === 'rain' || sky === 'storm' : true);
export const awake = ({ hours: h }, t) => !h || (h[0] < h[1] ? t >= h[0] && t < h[1] : t >= h[0] || t < h[1]);

/** Tỉ lệ từng món ở một chỗ câu: [[món, xác suất]…], cộng lại bằng 1. t: giờ 0..24; sky: clear, cloud, rain, storm. */
export function odds(place, t, sky = 'clear') {
  const junk = PLACES[place][1], wet = sky === 'rain' || sky === 'storm';
  const list = FISH.filter((f) => f.at.includes(place) && awake(f, t) && likes(f, sky)).map((f) => [f, WEIGHT[f.rare] * (f.sky === WETTER && wet ? WET : 1)]);
  const sum = list.reduce((s, [, w]) => s + w, 0);
  return [...list.map(([f, w]) => [f, (w / sum) * (1 - junk)]), ...TRASH.map((x) => [x, junk / TRASH.length])];
}
export function bite(place, t, sky, r = Math.random()) {
  const list = odds(place, t, sky);
  return (list.find(([, p]) => (r -= p) < 0) ?? list[0])[0];
}

// ------------------------------------------------------------ giỏ cá và sổ cá (nằm trong bản lưu, nhóm ch01_side)
const num = (k) => Number(SaveManager.g('ch01_side/' + k, 0)) || 0;
export const inBag = (f) => num('bag_' + f.id);
export const caught = (f) => num('all_' + f.id);
export const record = (f) => num('max_' + f.id);
/** Cất một món vừa câu được; trả về {first, best}. */
export function keep(f, size) {
  const first = !caught(f), best = !first && size > record(f);
  SaveManager.add('ch01_side/bag_' + f.id, 1);
  SaveManager.add('ch01_side/all_' + f.id, 1);
  if (size > record(f)) SaveManager.s('ch01_side/max_' + f.id, size);
  return { first, best };
}
export const bagPrice = () => CATCH.reduce((s, f) => s + inBag(f) * f.price, 0);
export function emptyBag() { for (const f of CATCH) if (inBag(f)) SaveManager.s('ch01_side/bag_' + f.id, 0); }
/** Cỡ cá: thường ở khoảng giữa, thỉnh thoảng có con lớn. */
export const sizeOf = (f) => (f.trash ? 0 : Math.round((f.min + (f.max - f.min) * (0.65 * Math.random() + 0.35 * Math.random() ** 3)) * 10) / 10);
export const cm = (n) => (n >= 100 ? `${(n / 100).toFixed(2).replace('.', ',')} m` : `${String(n).replace('.', ',')} cm`);

/** Bản lưu cũ chỉ có sáu loài (fish0..5): đổi sang loài gần nhất trong danh sách mới. */
const OLD = ['crucian', 'koi', 'carp', 'salmon', 'horse_mackerel', 'tuna'];
export function moveOldFish() {
  OLD.forEach((id, i) => {
    const n = num('fish' + i);
    if (!n) return;
    SaveManager.add('ch01_side/bag_' + id, n); SaveManager.add('ch01_side/all_' + id, n); SaveManager.s('ch01_side/fish' + i, 0);
  });
}
