// Cảng Aethelport: gom mặt bằng, dân, mẫu nhà, tên gọi thành một nơi cho city/site.js.
import * as THREE from 'three';
import { GARDEN } from './garden.js';
import { HOMES, SHOPS } from './homes.js';
import { LANDMARKS, PROPS } from './landmarks.js';
import { TALK, makePeople } from './people.js';
import { CX, QUAY, SEA, TERRACES, WORLD, coast, district, height, makePlan } from './plan.js';
import { PORT } from './port.js';
import { WALLS, gate, lid } from './walls.js';

const NAMES = { 'lầu đèn đỏ': 'Lầu Đèn Đỏ', 'rượu mỏ neo': 'Quán Rượu Mỏ Neo', 'rượu cá voi': 'Quán Cá Voi Say', 'rượu gãy chèo': 'Quán Gãy Chèo', 'hầm rượu': 'Hầm Rượu', 'thuế quan': 'Thuế Quan', 'chợ cá': 'Chợ Cá', 'xưởng tàu': 'Xưởng Đóng Tàu', 'vệ binh': 'Sở Chỉ Huy Vệ Binh', 'cấm vệ': 'Cấm Vệ', 'tế bần': 'Nhà Tế Bần', 'chuồng ngựa': 'Chuồng Ngựa', 'ngân hàng': 'Ngân Hàng', 'tắm hơi': 'Nhà Tắm Hơi', 'thương hội': 'Thương Hội', 'thánh đường': 'Thánh Đường', 'học viện': 'Học Viện', 'nhà hát': 'Nhà Hát', 'rèn hoàng gia': 'Tiệm Rèn Hoàng Gia', 'trọ cảng': 'Nhà Trọ Cảng Biển', 'trọ lữ khách': 'Nhà Trọ Lữ Khách', 'hoàng cung': 'Hoàng Cung', 'kim hoàn': 'Tiệm Kim Hoàn' };
/** Một câu giới thiệu khi Kael bấm F trước cửa công trình. */
const ABOUT = {
  'lầu đèn đỏ': 'Đèn lồng đỏ, tiếng đàn và tiếng cười vọng ra từ tầng trên. Ở đây chỉ thật sự đông khi trời tối.', 'rượu mỏ neo': 'Quán của dân đi biển. Mùi rượu mạch nha lẫn với mùi dây thừng ướt.', 'rượu cá voi': 'Bộ xương hàm cá voi treo trên cửa. Khách ở đây uống từ lúc tan ca tới khuya.', 'rượu gãy chèo': 'Quán rẻ nhất Khu Ổ Chuột. Ghế nào cũng gãy một chân.', 'hầm rượu': 'Bậc thang dẫn xuống hầm mát lạnh, thùng gỗ sồi xếp kín hai bên.',
  'thuế quan': 'Tàu nào vào cảng cũng phải khai hàng ở đây trước khi dỡ xuống.', 'chợ cá': 'Cá vừa lên thuyền được bán ngay dưới mái này từ lúc trời chưa sáng.', 'xưởng tàu': 'Một con tàu mới đang lên khung. Tiếng búa vang suốt từ sáng tới chiều.', 'vệ binh': 'Sở Chỉ Huy Vệ Binh. Lính thay ca lúc sáu giờ sáng và sáu giờ tối.', 'cấm vệ': 'Doanh trại của lính gác Hoàng Thành.', 'tế bần': 'Nhà Tế Bần phát cháo cho người nghèo mỗi trưa.', 'chuồng ngựa': 'Khách vào thành gửi ngựa ở đây.',
  'ngân hàng': 'Cửa thép dày, lính gác hai bên. Vàng của cả thành nằm dưới hầm toà nhà này.', 'tắm hơi': 'Hơi nước ấm bốc lên từ mái vòm. Dân vòng giữa tới đây mỗi chiều.', 'thương hội': 'Các nhà buôn họp ở đây để định giá hàng trong toàn cảng.', 'thánh đường': 'Ánh sáng qua cửa kính màu rọi xuống bậc đá. Chuông điểm từ tờ mờ sáng.', 'học viện': 'Kho sách lớn nhất vùng duyên hải, giữ cả những tấm bản đồ cổ nhất.', 'nhà hát': 'Tối nào cũng có diễn. Khách lên xe tới từ lúc chạng vạng.', 'rèn hoàng gia': 'Lò rèn chuyên làm giáp và kiếm cho lính Hoàng Thành.', 'trọ cảng': 'Nhà trọ sạch sẽ gần Cổng Cảng, phòng nào cũng nghe được tiếng sóng.', 'trọ lữ khách': 'Lữ khách đường bộ hay nghỉ chân ở đây.', 'hoàng cung': 'Cung điện của Quốc vương. Lính gác không cho ai bước qua cửa.', 'kim hoàn': 'Nhẫn, vòng và đá quý bày sau lớp kính dày.',
};
/** Chỗ bắt đầu theo ?at=… trên địa chỉ trang. */
const SPOTS = { port: [-196, 6], south: [CX, 236], north: [CX, -236], east: [236, 0], market: [CX, 100], slum: [-116, -152], palace: [CX, 8], bank: [CX - 84, 39], quay: [-200, 60], red: [-122, 45], scholar: [CX + 38, -78], workers: [90, 150], farm: [130, -100] };
/** Nạp mọi mẫu vật vào kho b; nhà nào cũng có nắp đá để đậy mặt cắt khi hạ xuống. */
function models(b, P) {
  for (const T of [HOMES, SHOPS, LANDMARKS]) for (const k in T) b.define(k, (p) => { T[k][2](p); if (!/^(lều rách|nhà sập)/.test(k) && T[k][3] !== 'mở') lid(p, 0, 0.3, 0, T[k][0] - 0.1, T[k][1] - 0.1); });
  for (const T of [PROPS, WALLS, GARDEN, PORT]) for (const k in T) b.define(k, T[k]);
  for (const q of P.gates) b.define(`cổng ${q.r}${q.g}`, gate(q.kind, q.text));
}
const S = THREE.MathUtils.smoothstep;
export const AETHELPORT = {
  WORLD, TERRACES, height, district, makePlan, makePeople, models, TALK, ABOUT, NAMES, SPOTS, start: SPOTS.port, heart: [22.5, 40],
  deep: (x, z) => x < -160 && height(x, z) < -1.15,
  sea: { QUAY, SEA, coast, near: (p) => S(-p.x, 120, 205) * (1 - S(Math.abs(p.z), 260, 300)) },
  LABELS: [['KHU Ổ CHUỘT', -112, -146], ['XÓM CHỢ ĐÔNG', CX + 80, -166], ['PHỐ BẾN TÀU', -112, 88], ['KHU THỢ THUYỀN', CX + 44, 170], ['HOÀNG THÀNH', CX, 32], ['CẢNG AETHELPORT', -258, -14], ['PHỐ HỌC GIẢ', CX, -100], ['CHỢ LỚN', CX, 95]],
  hint: 'Bấm M để mở bản đồ thành phố', F2: 'Thành phố đang ở bản xem riêng, chưa nối chế độ xây dựng',
};
