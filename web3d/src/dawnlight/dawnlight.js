// Trấn Dawnlight: gom mặt bằng, dân, mẫu nhà, tên gọi thành một nơi cho city/site.js.
import { GARDEN } from '../city/garden.js';
import { PROPS } from '../city/landmarks.js';
import { PORT } from '../city/port.js';
import { WALLS, lid } from '../city/walls.js';
import { BITS, TOWN } from './buildings.js';
import { PALISADE, gate } from './palisade.js';
import { TALK, makePeople } from './people.js';
import { loadStatues } from './statue.js';
import { A, B, TERRACES, WORLD, district, height, makePlan } from './plan.js';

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
  for (const k in TOWN) b.define(k, (p) => { TOWN[k][2](p); if (TOWN[k][3] !== 'mở') lid(p, 0, 0.3, 0, TOWN[k][0] - 0.3, TOWN[k][1] - 0.3); });
  for (const T of [PROPS, WALLS, GARDEN, PORT, BITS, PALISADE]) for (const k in T) b.define(k, T[k]);
  for (const q of P.gates) b.define(`cổng ${q.r}${q.g}`, gate(q.text, q.shut));
}
export const DAWNLIGHT = {
  WORLD, TERRACES, height, district, makePlan, makePeople, models, load: loadStatues, TALK, ABOUT, NAMES, SPOTS, start: SPOTS.square, heart: [0, 26], sight: [0, 3], sea: null,
  LABELS: [['THỀM NHÀ BUÔN', 0, -58], ['KHU KHO BÃI', -76, 36], ['PHỐ THỢ', 78, 36], ['XÓM NAM', 0, 72], ['QUẢNG TRƯỜNG BA NGẢ', 0, 14]],
  hint: 'Bấm M để mở bản đồ thị trấn', F2: 'Trấn Dawnlight đang ở bản xem riêng, chưa nối chế độ xây dựng',
};
