// Trấn Dawnlight: gom mặt bằng, dân, mẫu nhà, tên gọi thành một nơi cho city/site.js.
import { GARDEN } from '../city/garden.js';
import { G } from '../city/kit.js';
import { lowRoof } from '../city/low.js';
import { MORE, enrich } from '../city/more.js';
import { PROPS } from '../city/landmarks.js';
import { PORT } from '../city/port.js';
import { WALLS, lid } from '../city/walls.js';
import { BITS, TOWN } from './buildings.js';
import { PALISADE, gate } from './palisade.js';
import { TALK, makePeople } from './people.js';
import { loadStatues } from './statue.js';
import { A, B, TERRACES, WORLD, district, edge, height, makePlan, zone } from './plan.js';

const NAMES = {
  'thương hội': 'Thương Hội Dawnlight', 'toà thị chính': 'Toà Thị Chính', 'ngân hàng': 'Ngân Hàng (đóng)', 'nhà hát': 'Nhà Hát Ba Ngả', 'trọ': 'Quán Trọ Ba Ngả', 'nhà nguyện': 'Nhà Nguyện', 'đồn vệ binh': 'Đồn Vệ Binh', 'kho lông thú': 'Kho Lông Thú', 'kho quặng': 'Kho Quặng', 'kho chung': 'Kho Chung',
  'chuồng ngựa': 'Trạm Ngựa', 'quán rượu': 'Quán Bánh Xe Gãy', 'nhà buôn dwarf': 'Nhà Buôn Khaz-Rûn', 'lò rèn': 'Lò Rèn', 'nhà buôn elf': 'Nhà Buôn Sylvalen', 'đài ba tộc': 'Đài Ba Tộc', 'chòi lính': 'Trạm Kiểm Soát',
};
/** Một câu giới thiệu khi Kael bấm F trước cửa công trình. */
const ABOUT = {
  'thương hội': 'Đồng hồ trên tháp vẫn chạy, nhưng cửa đã đóng ván. Ngày trước giá lụa, giá thép của cả vùng định ở đây.', 'toà thị chính': 'Nơi còn sáng đèn muộn nhất trấn. Người ta vẫn ghi sổ thuế, dù mỗi năm một mỏng.', 'ngân hàng': 'Cột đá trắng bám đầy dây leo. Vàng đã theo xe về phương nam trong một đêm.', 'nhà hát': 'Áp phích vở diễn cuối cùng đã bạc hết chữ. Trẻ con đồn trong này có ma.',
  'trọ': 'Mùi súp nóng và tiếng người kể chuyện vọng ra. Khách ít, nhưng ai cũng có một chuyện cũ.', 'nhà nguyện': 'Nồi cháo trước cửa lúc nào cũng nóng, phần cho những nhà đã hết củi.', 'đồn vệ binh': 'Lính ít, rào thì dài. Bảng phân ca trực kín cả tên một người viết ba lần.',
  'kho lông thú': 'Kho lông thú, nay chỉ còn mùi ẩm mốc.', 'kho quặng': 'Quặng Khaz-Rûn từng chất tới nóc. Giờ nền kho chỉ còn vệt gỉ.', 'kho chung': 'Kho duy nhất còn dùng: bột mì, củi, muối cho cả trấn.', 'chuồng ngựa': 'Trạm đổi ngựa của các đoàn buôn. Mười chuồng thì tám chuồng trống.', 'quán rượu': 'Tấm biển cũ đề "Bánh Xe Vàng", có người đã cạo chữ đi viết lại.',
  'nhà buôn dwarf': 'Cửa thép tròn khoá xích. Người Dwarf rời đi và mang theo cả chìa khoá.', 'lò rèn': 'Chỉ còn rèn đinh, móng ngựa và đai cho hàng rào.', 'nhà buôn elf': 'Dây leo mọc kín cửa lá, như thể khu rừng tự tay niêm phong nó.', 'đài ba tộc': 'Human, Elf và Dwarf đứng cạnh nhau. Nước đã cạn từ lâu, tay nâng đèn của tượng Elf đã gãy.', 'chòi lính': 'Lệnh dán trên vách: ai từ hướng Peacehaven tới đều phải khám.',
};
const SPOTS = { square: [0, 14], north: [2, -B - 17], south: [2, B - 13], west: [-A - 14, 2], east: [A + 14, 2], manor: [-33, -34], ware: [-72, 24], smith: [66, 17], elf: [14, 66], inn: [-38, 16], slum: [-30, 50] };
function models(b, P) {
  for (const k in TOWN) b.define(k, (p) => { TOWN[k][2](p); if (TOWN[k][3] !== 'mở') { lid(p, 0, 0.3, 0, TOWN[k][0] - 0.3, TOWN[k][1] - 0.3); lowRoof(p, TOWN[k][0] - 0.5, TOWN[k][1] - 0.5, { seed: k.length * 7 + k.charCodeAt(k.length - 1), mat: TOWN[k][0] > 8 ? 'slates' : 'roof' }); } });
  for (const T of [PROPS, WALLS, GARDEN, PORT, BITS, PALISADE, MORE]) for (const k in T) b.define(k, T[k]);
  for (const q of P.gates) b.define(`cổng ${q.r}${q.g}`, gate(q.text, q.shut));
}
/** Lớp chi tiết thứ hai: đồ nghề của người còn ở lại, đồ hỏng của người đã đi. */
function more(P, door) {
  const LEFT = ['chậu vỡ', 'ghế gãy', 'hàng phủ bạt', 'chậu vỡ', 'bánh xe dựng'], HOME = ['chậu rau thơm', 'thùng mưa', 'giá nông cụ', 'chum gốm', 'lồng gà đôi', 'ghế thợ giày', 'chậu rau thơm'], lane = ['mđ rêu', 'mđ vá', 'mđ rêu', 'mđ rơm', 'mđ vệt bánh'];
  const junk = [['hàng phủ bạt', 0.85, 0.6], ['cột gãy', 1.1, 0.45], ['bảng giá cũ', 0.8, 0.25], ['xe cút kít', 0.9, 0.4]], work = [['lồng gà đôi', 0.5, 0.35], ['bơm nước', 0.6, 0.7], ['giá nông cụ', 0.7, 0.3], ['miếu góc phố', 0.5, 0.35]];
  enrich(P, {
    seed: 5179, door, fill: 0.6, streets: 40000, flats: 9000, pave: (g) => g !== G.nước && g !== G.ruộng && g !== G.vườn, zone: (x, z) => (edge(x, z) < -3 ? zone(x, z) : ''),
    keep: (x, z) => Math.abs(x) < 4.2 || Math.abs(z) < 4.2 || Math.abs(Math.hypot(x / A, z / B) - 0.952) < 0.024 || P.gates.some((g) => Math.hypot(g.x - x, g.z - z) < 11), wall: (it, n) => (n % 4 !== 3 ? `rào đồ ${n % 3}` : null),
    zones: {
      tâm: { front: HOME, empty: LEFT, string: ['dây cờ nhà'], strings: 0.12, street: [...junk, ['bàn thùng rượu', 1, 0.45], ...work], flat: lane }, bắc: { front: HOME, empty: LEFT, street: [...junk, ...work], flat: lane },
      tây: { front: [...HOME, 'dây chão'], empty: LEFT, street: [...junk, ...junk, ['dây chão', 0.6, 0.4], ...work], flat: ['mđ vệt bánh', ...lane] }, đông: { front: [...HOME, 'thang và sơn'], empty: LEFT, street: [...work, ...junk, ['thang và sơn', 0.6, 0.4]], flat: ['mđ mạt gỗ', ...lane] },
      nam: { front: HOME, empty: LEFT, street: [...work, ...junk], flat: ['mđ phấn', ...lane] }, thềm: { front: ['chum gốm', 'chậu rau thơm'], empty: ['chậu vỡ', 'cột gãy'], street: [['cột gãy', 1.1, 0.45]], flat: ['mđ rêu', 'mđ cánh hoa'] },
    },
    extra: ({ put }) => { for (const z of [-40, 40]) put('mđ la bàn', 0, z, { s: 0.85 }); },
  });
}
export const DAWNLIGHT = {
  WORLD, TERRACES, height, district, makePlan, makePeople, models, more, load: loadStatues, TALK, ABOUT, NAMES, SPOTS, start: SPOTS.square, heart: [0, 26], sight: [0, 3], sea: null,
  LABELS: [['THỀM NHÀ BUÔN', 0, -58], ['KHU KHO BÃI', -76, 36], ['PHỐ THỢ', 78, 36], ['XÓM NAM', 0, 72], ['QUẢNG TRƯỜNG BA NGẢ', 0, 14]],
  hint: 'Bấm M để mở bản đồ thị trấn', F2: 'Trấn Dawnlight đang ở bản xem riêng, chưa nối chế độ xây dựng',
};
