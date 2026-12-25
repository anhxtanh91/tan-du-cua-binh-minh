// Cảng Aethelport: gom mặt bằng, dân, mẫu nhà, tên gọi thành một nơi cho city/site.js.
import * as THREE from 'three';
import { GARDEN } from './garden.js';
import { G } from './kit.js';
import { lowRoof } from './low.js';
import { MORE, adorn, enrich } from './more.js';
import { HOMES, SHOPS } from './homes.js';
import { LANDMARKS, PROPS } from './landmarks.js';
import { TALK, makePeople } from './people.js';
import { CX, QUAY, SEA, TERRACES, WORLD, coast, district, floor, height, makePlan, quarter, ringDist } from './plan.js';
import { PORT } from './port.js';
import { SLUM } from './slum.js';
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
  for (const T of [HOMES, SHOPS, LANDMARKS]) for (const k in T) b.define(k, (p) => { const [w, d, fn, open] = T[k], seed = [...k].reduce((a, c) => a + c.charCodeAt(0), 0) % 97; (T !== LANDMARKS && !SLUM[k] && !k.startsWith('dinh') ? adorn(fn, { w, d, seed }) : fn)(p); if (!/^(lều rách|nhà sập)/.test(k) && open !== 'mở') { lid(p, 0, 0.3, 0, w - 0.1, d - 0.1); lowRoof(p, w - 0.3, d - 0.3, { seed, mat: w > 8 ? 'slates' : 'roof' }); } });
  for (const T of [PROPS, WALLS, GARDEN, PORT, MORE]) for (const k in T) b.define(k, T[k]);
  for (const q of P.gates) b.define(`cổng ${q.r}${q.g}`, gate(q.kind, q.text));
}
/** Lớp chi tiết thứ hai: mỗi khu một bộ đồ riêng. */
function more(P, door) {
  const HOME = ['chậu rau thơm', 'chum gốm', 'thùng mưa', 'chậu rau thơm', 'bánh xe dựng', 'thùng thư'], MIDDLE = ['chậu rau thơm', 'bảng chữ A', 'thùng thư', 'chum gốm', 'hòm sách', 'ghế thợ giày', 'cuộn thảm'], SEA = ['sọt cá', 'dây chão', 'bẫy cua', 'thùng mưa', 'chum gốm', 'chậu rau thơm'];
  const lane = ['mđ rêu', 'mđ vá', 'mđ vệt bánh', 'mđ rêu', 'mđ rơm', 'mđ phấn'];
  enrich(P, {
    seed: 7919, door, fill: 0.62, streets: 60000, flats: 15000, pave: (g) => g === G.cuội || g === G.cuộiCũ || g === G.lát || g === G.đáLát,
    zone: (x, z) => (ringDist(2, x, z) < 0 ? 'trong' : ringDist(1, x, z) < 0 ? 'giữa' : ringDist(0, x, z) < 0 ? quarter(x, z) : x < -160 ? 'bến' : ''),
    keep: (x, z) => Math.abs(x - CX) < 4.4 || Math.abs(z) < 3.4 || Math.abs(x + 204) < 1.6 || Math.abs(x + 165) < 1.6 || [-7.6, -7, -6.6].some((e, r) => Math.abs(ringDist(r, x, z) - e) < 1.7) || P.gates.some((g) => Math.hypot(g.x - x, g.z - z) < 13),
    wall: (it, n) => (/^tường (ngoài|giữa|trong) /.test(it.id) && n % 5 !== 4 ? `tt ${it.id.split(' ')[1]} ${it.id.endsWith('1') ? (n % 2) * 2 : n % 3}` : null),
    zones: {
      bến: { street: [['bẫy cua', 0.8, 0.4], ['dây chão', 0.6, 0.4], ['neo cũ', 0.6, 0.4], ['sọt cá', 0.8, 0.35], ['chum gốm', 0.6, 0.4]], flat: ['mđ sò', 'mđ vá', 'mđ vệt bánh', 'mđ rêu', 'mđ sò'] },
      cảng: { front: SEA, string: ['dây cờ nhà', 'dây đèn nhà'], street: [['sọt cá', 0.8, 0.35], ['bàn thùng rượu', 1, 0.45], ['bẫy cua', 0.8, 0.4], ['bơm nước', 0.6, 0.7], ['neo cũ', 0.6, 0.4], ['lồng gà đôi', 0.5, 0.35]], flat: ['mđ sò', ...lane] },
      thợ: { front: [...HOME, 'ghế thợ giày', 'giá nông cụ'], string: ['dây cờ nhà'], strings: 0.22, street: [['xe cút kít', 0.9, 0.4], ['thang và sơn', 0.6, 0.4], ['bơm nước', 0.6, 0.7], ['lồng gà đôi', 0.5, 0.35], ['bàn thùng rượu', 1, 0.45], ['miếu góc phố', 0.5, 0.35]], flat: ['mđ mạt gỗ', ...lane] },
      đông: { front: [...HOME, 'giá nông cụ', 'lồng gà đôi'], string: ['dây cờ nhà'], strings: 0.18, street: [['lồng gà đôi', 0.5, 0.35], ['xe cút kít', 0.9, 0.4], ['bơm nước', 0.6, 0.7], ['giá nông cụ', 0.7, 0.3], ['miếu góc phố', 0.5, 0.35]], flat: ['mđ rơm', ...lane] },
      giữa: { front: MIDDLE, string: ['dây đèn nhà', 'dây đèn nhà', 'dây cờ nhà'], strings: 0.4, street: [['xe hoa', 1.1, 0.5], ['bàn thùng rượu', 1, 0.45], ['bơm nước', 0.6, 0.7], ['miếu góc phố', 0.5, 0.35], ['cuộn thảm', 0.8, 0.45], ['hòm sách', 0.6, 0.35]], flat: ['mđ vá', 'mđ cánh hoa', 'mđ phấn', 'mđ vệt bánh', 'mđ rêu'] },
      trong: { front: ['chậu rau thơm', 'chum gốm'], street: [['xe hoa', 1.1, 0.5], ['miếu góc phố', 0.5, 0.35]], flat: ['mđ cánh hoa'] },
      ổ: { flat: ['mđ rơm', 'mđ mạt gỗ'], street: [['chậu vỡ', 0.4, 0.3], ['thùng mưa', 0.4, 0.4], ['lồng gà đôi', 0.5, 0.35]] },
    },
    extra: ({ put }) => { for (const q of [-150, -128, 140, 160]) put('mđ la bàn', CX, q); for (const [x, z] of [[CX - 100, 0], [CX + 120, 0]]) put('mđ la bàn', x, z); },
  });
}
const S = THREE.MathUtils.smoothstep;
export const AETHELPORT = {
  WORLD, TERRACES, height, floor, district, makePlan, makePeople, models, more, load() {}, TALK, ABOUT, NAMES, SPOTS, start: SPOTS.port, heart: [22.5, 40],
  deep: (x, z) => x < -160 && height(x, z) < -1.15,
  sea: { QUAY, SEA, coast, near: (p) => S(-p.x, 120, 205) * (1 - S(Math.abs(p.z), 260, 300)) },
  /** Trong bản đồ lớn: đất của thành phố vẽ tới đâu (GLSL, w là toạ độ riêng), và khung có hào nước [x0, x1, nửa z]; biển ngoài bến là của bản đồ. */
  skirt: `vec2 q = abs(w - vec2(${CX.toFixed(1)}, 0.0)); float ring = max(max(q.x - 182.5, q.y - 212.0), (q.x + q.y - 334.5) * 0.7071); float e = min(ring + (w.x < -157.0 ? 15.0 : 0.0), max(max(-300.0 - w.x, w.x + 150.0), abs(w.y) - 150.6) + 24.0);`,
  moat: [-156, 232, 236],
  LABELS: [['KHU Ổ CHUỘT', -112, -146], ['XÓM CHỢ ĐÔNG', CX + 80, -166], ['PHỐ BẾN TÀU', -112, 88], ['KHU THỢ THUYỀN', CX + 44, 170], ['HOÀNG THÀNH', CX, 32], ['CẢNG AETHELPORT', -258, -14], ['PHỐ HỌC GIẢ', CX, -100], ['CHỢ LỚN', CX, 95]],
  hint: 'Bấm M để mở bản đồ thành phố', F2: 'Thành phố đang ở bản xem riêng, chưa nối chế độ xây dựng',
};
