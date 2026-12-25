// Kinh đô Aurelia, ôm cả Học Thành Veritas: gom mặt bằng, dân, mẫu nhà, tên gọi thành một nơi cho city/site.js.
import { GARDEN } from '../city/garden.js';
import { G } from '../city/kit.js';
import { PROPS } from '../city/landmarks.js';
import { lowRoof } from '../city/low.js';
import { MORE, adorn, enrich } from '../city/more.js';
import { PORT } from '../city/port.js';
import { WALLS, gate, lid } from '../city/walls.js';
import { loadStatues } from '../dawnlight/statue.js';
import { BITS, GREAT, TOWN } from './great.js';
import { TALK, makePeople } from './people.js';
import { TERRACES, WORLD, YARD, district, height, makePlan, ringDist, zoneOf } from './plan.js';

const NAMES = {
  'cung mặt trời': 'Cung Mặt Trời', 'đại thánh đường': 'Đại Thánh Đường Ánh Sáng', 'nghị viện': 'Nghị Viện Solaria', 'quốc khố': 'Quốc Khố', 'nhà hát': 'Nhà Hát Bình Minh', 'nhà tắm': 'Nhà Tắm Công Cộng', 'cấm vệ': 'Cấm Vệ', 'thiết vệ': 'Tổng Hành Dinh Thiết Vệ', 'trại lính': 'Trại Lính', 'xưởng giáp': 'Xưởng Giáp', 'chuồng ngựa': 'Chuồng Chiến Mã',
  'nhà lồng chợ': 'Nhà Lồng Chợ', 'phòng thương mại': 'Phòng Thương Mại', 'quán trọ': 'Quán Trọ Nắng Mai', 'quán rượu': 'Quán Rượu Sư Tử Vàng', 'hầm rượu': 'Hầm Vang Đồi Nho', 'tế bần': 'Nhà Tế Bần', 'kho lương': 'Kho Lương', 'nhà buôn dwarf': 'Nhà Buôn Khaz-Rûn',
  'archivum': 'Đại Thư Viện Archivum', 'học viện': 'Học Viện Veritas', 'đài thiên văn': 'Đài Thiên Văn', 'tháp pháp sư': 'Tháp Pháp Sư', 'giảng đài': 'Giảng Đài', 'nhà kính': 'Vườn Dược', 'đình elf': 'Đình Người Thầy Elf', 'nhà in': 'Nhà In', 'ký túc xá': 'Ký Túc Xá',
};
/** Một câu giới thiệu khi Kael bấm F trước cửa công trình. */
const ABOUT = {
  'cung mặt trời': 'Cung điện của vua Aldric. Vòm vàng sáng tới mức đứng ngoài ruộng cũng thấy, còn cửa thì hiếm khi mở.', 'đại thánh đường': 'Ánh sáng qua cửa kính hoa hồng rọi xuống nền đá. Một ô kính trong góc bị sơn kín, không ai nói vì sao.', 'nghị viện': 'Nghị sĩ Solaria họp ở đây. Thư cầu viện từ các tháp canh xếp thành chồng cạnh cửa.', 'quốc khố': 'Vàng từng dùng mua đá sáng cho tháp canh nay nằm yên dưới hầm này.',
  'nhà hát': 'Vở được diễn nhiều nhất là "Hoàng tử Cassian đại thắng". Trong vở chỉ có một mình hoàng tử.', 'nhà tắm': 'Hơi nước ấm bốc lên từ mái vòm. Dân kinh đô tới đây mỗi chiều.', 'cấm vệ': 'Doanh trại của lính gác Hoàng Thành.', 'thiết vệ': 'Đầu não của Thiết Vệ, đạo quân mạnh nhất loài người. Bản đồ biên giới trên tường đã phủ bụi.', 'trại lính': 'Giường xếp thẳng tắp, giáo dựng thành hàng. Lính thay ca lúc sáu giờ sáng và sáu giờ tối.', 'xưởng giáp': 'Giáp mới sáng choang, phần lớn làm để duyệt binh.', 'chuồng ngựa': 'Chiến mã của Thiết Vệ, con nào cũng bóng mượt.',
  'nhà lồng chợ': 'Mật ong, lúa mì, vang nho của cả đồng bằng Solaria đổ về đây.', 'phòng thương mại': 'Các hội buôn chốt giá ở đây. Bảng ghi tuyến đường tới Dawnlight đã gạch đi quá nửa.', 'quán trọ': 'Chăn thơm mùi nắng, bánh nóng lúc tờ mờ sáng.', 'quán rượu': 'Tấm biển sư tử vàng đung đưa trên cửa. Khách ở đây tin rằng quỷ chỉ có trong chuyện kể.', 'hầm rượu': 'Bậc thang dẫn xuống hầm mát lạnh, thùng gỗ sồi xếp kín hai bên.', 'tế bần': 'Nồi cháo phát mỗi trưa. Dạo này có thêm nhiều người từ phía tây tới.', 'kho lương': 'Lúa chất tới mái, trên bao vẫn in chữ "Tháp canh phía bắc".', 'nhà buôn dwarf': 'Cửa thép khoá xích từ ngày người Dwarf bỏ Photonic. Thợ kinh đô thử mở mãi không được.',
  'archivum': 'Thư viện lâu đời nhất đại lục, có từ trước khi kinh đô mọc quanh nó. Ba tầng sách mở cho mọi người, tầng hầm thì không.', 'học viện': 'Nơi loài người học phép từ những trang người Elf để lại. Hội Đồng Học Giả tự trị, vua cũng phải gõ cửa.', 'đài thiên văn': 'Ống kính chĩa về phía tây suốt cả mùa. Sổ ghi sao trên bàn có nhiều ô để trống.', 'tháp pháp sư': 'Mấy viên tinh thể trôi lơ lửng quanh chóp tháp, sáng xanh giữa đêm.', 'giảng đài': 'Ghế đá nửa vòng. Buổi giảng nào cũng mở cho người ngoài vào nghe.', 'nhà kính': 'Lá bạc, rễ đỏ, hoa ngủ ngày. Nhãn nào cũng ghi hai tên, một tên bằng chữ Elf.', 'đình elf': 'Các pháp sư Elf từng ngồi dưới cây này dạy phép cho loài người. Từ ngày Sylvalen khép lối, chỗ ngồi để trống.', 'nhà in': 'Mùi mực và giấy ẩm. Trang đang in dở là bản chép lại một cuốn sử bị cấm một nửa.', 'ký túc xá': 'Đèn trong mấy ô cửa trên cùng thường sáng tới gà gáy.',
};
const SPOTS = { square: [0, 24], south: [0, 246], north: [0, -246], east: [222, 0], west: [-222, 0], market: [0, 113], arch: [0, 170], avenue: [0, 60], palace: [0, -112], court: [0, -90], garden: [-21, -86], cathedral: [-46, 3], senate: [53, 1], veritas: [112, 72], library: [112, 90], mage: [138, 48], pavilion: [134, 112], camp: [-150, 48], nobles: [138, -60], west_shops: [-120, -48] };
/** Nạp mọi mẫu vật vào kho b; nhà nào cũng có nắp đá để đậy mặt cắt khi hạ xuống. */
function models(b, P) {
  const seedOf = (k) => [...k].reduce((a, c) => a + c.charCodeAt(0), 0) % 97, top = (p, w, d, seed) => { lid(p, 0, 0.3, 0, w - 0.1, d - 0.1); lowRoof(p, w - 0.3, d - 0.3, { seed, mat: w > 8 ? 'slates' : 'roof' }); };
  for (const k in TOWN) b.define(k, (p) => { const [w, d, fn] = TOWN[k], seed = seedOf(k); (k.startsWith('dinh') ? fn : adorn(fn, { w, d, seed }))(p); top(p, w, d, seed); });
  for (const k in GREAT) b.define(k, (p) => { const [w, d, fn, open] = GREAT[k]; fn(p); if (open !== 'mở') top(p, w, d, seedOf(k)); });
  for (const T of [PROPS, WALLS, GARDEN, PORT, MORE, BITS]) for (const k in T) b.define(k, T[k]);
  for (const q of P.gates) b.define(`cổng ${q.r}${q.g}`, gate(q.kind, q.text));
}
/** Lớp chi tiết thứ hai: đồ trước cửa, đồ nép tường, vết trên mặt đường; mỗi khu một bộ. */
function more(P, door) {
  const HOME = ['chậu rau thơm', 'chum gốm', 'thùng mưa', 'chậu rau thơm', 'bánh xe dựng', 'thùng thư'], SHOP = ['chậu rau thơm', 'bảng chữ A', 'thùng thư', 'chum gốm', 'ghế thợ giày', 'cuộn thảm'], BOOK = ['hòm sách', 'bảng chữ A', 'chậu rau thơm', 'hòm sách', 'thùng thư'], lane = ['mđ vá', 'mđ vệt bánh', 'mđ rêu', 'mđ phấn'];
  enrich(P, {
    seed: 6553, door, fill: 0.62, streets: 52000, flats: 14000, pave: (g) => g === G.cuội || g === G.cuộiCũ || g === G.đáLát || g === G.đáTrắng, zone: (x, z) => zoneOf(x, z),
    keep: (x, z) => (Math.abs(x) < 5.4 && z > -60) || Math.abs(z) < 4 || Math.hypot(x, z) < 29 || Math.abs(Math.abs(x) - 104) < 2.4 || [-7.9, -6.4, -5.8].some((e, r) => Math.abs(ringDist(r, x, z) - e) < 1.8) || (x > YARD.x0 && x < YARD.x1 && z > YARD.z0 - 4 && z < YARD.z1 + 1) || (z > 67 && z < 77 && x > 0 && x < 162) || P.gates.some((g) => Math.hypot(g.x - x, g.z - z) < 13),
    zones: {
      quý: { front: ['chậu rau thơm', 'chum gốm', 'thùng thư', 'cuộn thảm'], string: ['dây đèn nhà'], strings: 0.34, street: [['xe hoa', 1.1, 0.5], ['miếu góc phố', 0.5, 0.35]], flat: ['mđ cánh hoa', 'mđ vá', 'mđ cánh hoa'] },
      buôn: { front: SHOP, string: ['dây đèn nhà', 'dây cờ nhà'], strings: 0.42, street: [['xe hoa', 1.1, 0.5], ['bàn thùng rượu', 1, 0.45], ['bơm nước', 0.6, 0.7], ['miếu góc phố', 0.5, 0.35], ['cuộn thảm', 0.8, 0.45]], flat: ['mđ cánh hoa', ...lane] },
      thợ: { front: [...HOME, 'ghế thợ giày', 'giá nông cụ'], string: ['dây cờ nhà'], strings: 0.24, street: [['xe cút kít', 0.9, 0.4], ['thang và sơn', 0.6, 0.4], ['bơm nước', 0.6, 0.7], ['bàn thùng rượu', 1, 0.45], ['miếu góc phố', 0.5, 0.35]], flat: ['mđ mạt gỗ', ...lane] },
      dân: { front: [...HOME, 'giá nông cụ', 'lồng gà đôi'], string: ['dây cờ nhà'], strings: 0.2, street: [['lồng gà đôi', 0.5, 0.35], ['xe cút kít', 0.9, 0.4], ['bơm nước', 0.6, 0.7], ['giá nông cụ', 0.7, 0.3]], flat: ['mđ rơm', ...lane] },
      học: { front: BOOK, string: ['dây đèn nhà'], strings: 0.36, street: [['hòm sách', 0.6, 0.35], ['miếu góc phố', 0.5, 0.35], ['xe hoa', 1.1, 0.5]], flat: ['mđ phấn', 'mđ cánh hoa', 'mđ phấn', 'mđ rêu'] },
      trong: { front: ['chậu rau thơm', 'chum gốm'], street: [['xe hoa', 1.1, 0.5]], flat: ['mđ cánh hoa'] },
    },
    extra: ({ put }) => { for (const [x, z] of [[0, 72], [0, 172], [-104, 0], [104, 0], [112, 100], [0, -197]]) put('mđ la bàn', x, z); },
  });
}
export const AURELIA = {
  WORLD, TERRACES, height, district, makePlan, makePeople, models, more, load: loadStatues, TALK, ABOUT, NAMES, SPOTS, start: SPOTS.avenue, heart: [0, 40], sea: null,
  LABELS: [['HOÀNG THÀNH', 0, -84], ['QUẢNG TRƯỜNG MẶT TRỜI', 0, 16], ['HỌC THÀNH VERITAS', 112, 96], ['CHỢ MẶT TRỜI', 0, 98], ['TRẠI THIẾT VỆ', -151, 36], ['PHỐ HỘI BUÔN', -136, -84], ['PHỐ VƯƠNG MIỆN', 138, -88], ['PHỐ TRĂM NGHỀ', -74, 160], ['XÓM NẮNG MAI', 92, 180]],
  hint: 'Bấm M để mở bản đồ kinh đô', F2: 'Kinh đô Aurelia đang ở bản xem riêng, chưa nối chế độ xây dựng',
};
