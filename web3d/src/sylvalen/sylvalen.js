// Sylvalen: gom mặt bằng, dân, mẫu nhà cây, tên gọi thành một nơi cho city/site.js.
import { GARDEN } from '../city/garden.js';
import { PROPS } from '../city/landmarks.js';
import { WALLS } from '../city/walls.js';
import { DETAILS } from '../dawnlight/detail.js';
import '../dawnlight/worn.js';
import { loadStatues } from '../dawnlight/statue.js';
import { BITS } from './bits.js';
import { TOWN } from './great.js';
import { HEDGE, gate } from './hedge.js';
import { ELVEN, more } from './more.js';
import { air } from './air.js';
import { TALK, makePeople } from './people.js';
import { A, B, TERRACES, WORLD, district, floor, height, makePlan } from './plan.js';

const NAMES = {
  'đại thụ': 'Đại Thụ Mẹ', 'cung vua': 'Cung Lá Bạc', 'thư viện': 'Thư Viện Rễ Già', 'doanh trại': 'Đội Tuần Rừng', 'lò ngọc': 'Lò Ngọc', 'đền trăng': 'Đền Lunaris', 'đài aelion': 'Đài Aelion', 'hội đồng': 'Vòng Hội Đồng', 'sân nhạc': 'Sân Nhạc Trăng',
};
/** Một câu giới thiệu khi Kael bấm F trước cửa công trình. */
const ABOUT = {
  'đại thụ': 'Thân cây rộng hơn cả một toà nhà. Áp tay lên vỏ, nghe được nhựa chảy chậm như nhịp thở.', 'cung vua': 'Cung của Vua Caelor. Cửa khép từ ngày rừng đóng, chỉ còn ánh trăng được ra vào tự do.', 'thư viện': 'Mỗi tầng cửa sổ là một đời người chép sách. Tập ghi chép về thành Veritas đã bị xếp quay gáy vào trong.',
  'doanh trại': 'Doanh trại của Seraphina. Trên giá, mũi tên nào cũng khắc tên một cái cây đã bị đốn.', 'lò ngọc': 'Thợ ngọc nung đá bằng ánh trăng. Từ sau viên Lunaris, chưa ai làm được viên thứ hai.', 'đền trăng': 'Móng vuốt bạc giữa đền vẫn mở, chờ viên Lunaris mà người Dwarf chưa từng trả lại.',
  'đài aelion': 'Aelion giơ tay dựng kết giới cho tàn quân rút khỏi Black Tower. Cây cung trong tay kia đã gãy đôi.', 'hội đồng': 'Bảy chiếc ghế mọc từ rễ. Ghế dành cho sứ giả loài người đã để cho dây leo ngồi.', 'sân nhạc': 'Đêm trăng, đàn hạc ở đây ngân lên và hoa chuông cả thành sáng theo.',
};
const SPOTS = { square: [0, 24], north: [2, -B - 18], south: [2, B - 14], west: [-A - 14, 2], east: [A - 14, 2], palace: [-34.5, -66], moon: [24, -72], library: [45.5, -70], rangers: [56, -4], archery: [79, 27], village: [-10, 78], nursery: [-56, 72], forge: [-56, 19], council: [-36, 30], music: [36.5, 29] };
function models(b, P) {
  for (const T of [PROPS, WALLS, GARDEN, DETAILS, BITS, HEDGE, ELVEN]) for (const k in T) b.define(k, T[k]);
  for (const k in TOWN) b.define(k, TOWN[k][2]);
  for (const q of P.gates) b.define(`cổng ${q.r}${q.g}`, gate(q.text, q.shut));
}
export const SYLVALEN = {
  WORLD, TERRACES, height: floor, level: height, district, makePlan, makePeople, models, more, load: loadStatues, TALK, ABOUT, NAMES, SPOTS, start: SPOTS.square, heart: [0, 26], sight: [0, 12], sea: null, forest: true, air,
  LABELS: [['THỀM CUNG BẠC', -34, -84], ['THỀM TRĂNG', 34, -90], ['KHU CÂY BẠC', 0, -106], ['KHU NGUYỆT QUẾ', -72, -14], ['KHU TUẦN RỪNG', 74, -18], ['LÀNG RỄ', 0, 92]],
  hint: 'Bấm M để mở bản đồ Sylvalen', F2: 'Sylvalen đang ở bản xem riêng, chưa nối chế độ xây dựng',
};
