// Dân thành Aethelport: ai làm nghề gì, ở đâu, giờ nào làm gì. Chỉ là dữ liệu lịch sinh hoạt; crowd.js cho họ đi lại và vẽ.
// Lịch: [giờ, việc, chỗ]. Việc 'nhà' là về nhà vào trong; chỗ là một điểm {x, z, dir} hoặc danh sách điểm để đi vòng.
import { CX, DIRS, QUAY, RINGS, ringDist } from './plan.js';
import { crew } from './port.js';
import { GATE } from './walls.js';

/** Lời dân nói khi Kael lại gần (bong bóng) và khi bấm F (hộp thoại, chỉ người có ảnh chân dung). */
export const TALK = {
  phu: { who: 'Phu khuân vác', bark: ['Tránh đường, tránh đường!', 'Tàu từ phương xa vừa cập bến!', 'Còn hai chuyến nữa là xong…', 'Nặng gãy lưng rồi đây.'], say: ['Mỗi ngày mấy chục chuyến từ mạn tàu vào kho, đủ tiền một ổ bánh với một cốc rượu nhạt.', 'Khuân vác thì ngủ ngoài vòng tường thứ nhất. Vòng giữa chỉ mở cửa cho người có giấy của Phố Ngân Hàng thôi.'] },
  chai: { who: 'Dân chài', bark: ['Cá tươi vừa lên thuyền đây!', 'Nay biển êm, lưới nặng tay.', 'Cá trích, cá thu, mua đi nào!'], say: ['Dậy từ lúc trời chưa sáng mới có cá tươi thế này. Đến trưa là hết hàng ngon.', 'Dạo này ra khơi phải đi thành đoàn. Đi lẻ là gặp cướp biển ngay.'] },
  thuỷ: { who: 'Thuỷ thủ', bark: ['Kéo dây lên!', 'Đất liền cứ chòng chành thế nào ấy.', 'Tối nay ra Mỏ Neo nhé!'], say: ['Tàu lớn neo dọc sáu bến đá này, chuyến nào cũng ăn hàng đến tận nửa đêm.', 'Muốn nghe tin ngoài biển thì tối ghé Quán Rượu Mỏ Neo, đừng hỏi ban ngày.'] },
  thợ: { who: 'Thợ thủ công', bark: ['Đưa tôi cái búa!', 'Gỗ này còn tươi quá.', 'Làm cho xong trước khi tắt nắng.'], say: ['Nhà cửa cả thành này đều từ tay thợ vòng ngoài mà ra, kể cả mấy dinh thự trong kia.'] },
  nông: { who: 'Người khuân vác', bark: ['Lúa năm nay được đấy.', 'Sáng ra ruộng, tối về trong tường, thế cho yên thân.'], say: ['Ruộng ngoài Cổng Đông là của nhà vua, bọn tôi chỉ cày thuê thôi.'] },
  bà: { who: 'Người phụ nữ khu ngoài', bark: ['Trời này phơi đồ mau khô.', 'Lũ trẻ lại chạy đi đâu rồi?', 'Nước giếng nay đục quá.'], say: ['Nhà trong ngõ này chật lắm, nhưng cả xóm quen mặt nhau cả. Tối đến chịu khó cài then là được.'] },
  mua: { who: 'Người phụ nữ', bark: ['Bớt cho một xu nhé?', 'Vải này đẹp quá!', 'Bánh mới ra lò thơm ghê.'], say: ['Chợ Lớn đông nhất là buổi sáng. Muốn mua rẻ thì đợi lúc họ sắp dọn hàng.'] },
  bán: { who: 'Thương nhân', bark: ['Mời ghé xem, mời ghé xem!', 'Hàng mới về từ cảng đây!', 'Giá này chỉ hôm nay thôi!'], say: ['Đứng được một sạp ở Chợ Lớn phải nộp thuế cho cả Thuế Quan lẫn Thương Hội. Bởi thế giá mới vậy chứ.', 'Bán buôn quanh năm ở đây, tôi thấy đủ hạng người đi qua Cổng Chợ này rồi.'] },
  cụ: { who: 'Ông cụ', bark: ['Hồi trẻ ta từng xây bức tường kia…', 'Nắng ấm thế này là tốt cho xương.'], say: ['Ba lớp tường này dựng qua ba đời vua. Cứ thêm một lớp, dân nghèo lại bị đẩy ra ngoài thêm một vòng.'] },
  cụbà: { who: 'Bà cụ', bark: ['Mặc ấm vào cháu ạ.', 'Đan xong cái này là vừa kịp đông.'], say: ['Tối đèn thì đừng lảng vảng trong Khu Ổ Chuột nhé cháu. Lính tuần cũng chỉ đi ngoài đường lớn thôi.'] },
  bé: { who: 'Cậu bé', bark: ['Đố bắt được tớ!', 'Chạy nhanh lên!', 'Tớ thấy tàu to lắm!'], say: ['Lớn lên em sẽ làm thuyền trưởng! Tàu của em sẽ to hơn cả chiếc đậu ngoài bến kia!'] },
  gái: { bark: ['Trốn tìm không?', 'Cho mình chơi với!', 'Hì hì!'] },
  ăn: { who: 'Ông cụ', bark: ['Xin làm phúc cho một đồng…', 'Trời lạnh quá…'], say: ['Cảm ơn cậu đã dừng lại. Người vòng trong đi qua đây chẳng ai nhìn xuống bao giờ.'] },
  say: { who: 'Thuỷ thủ', bark: ['Hức… thêm cốc nữa!', 'Hát đi, hát to lên!', 'Ai… ai dời cái cửa đi đâu rồi?'], say: ['Rượu ở đây nhạt như nước giếng… hức… nhưng mà rẻ!'] },
  hoa: { who: 'Ca nữ', bark: ['Vào nghe hát đi, chàng lữ khách.', 'Đêm nay có đàn hay lắm.', 'Ngoài trời lạnh lắm đấy.'], say: ['Lầu Đèn Đỏ lên đèn từ chập tối. Khách tới đây trốn cả ngày mệt nhọc, còn chúng tôi thì bán giọng hát với nụ cười.'] },
  giả: { who: 'Học giả', bark: ['Trang này chép sai rồi.', 'Xin giữ yên lặng.', 'Trễ giờ giảng mất thôi!'], say: ['Học Viện có bản đồ từ trước khi thành này mọc lên. Khi ấy chỗ ta đang đứng chỉ là một bãi cát.'] },
  tu: { who: 'Giáo sĩ Soren', bark: ['Cầu cho người đi biển bình an.', 'Chuông sắp điểm rồi.'] },
  quý: { who: 'Quý ông', bark: ['Mùi cá từ vòng ngoài bay vào tận đây.', 'Vườn thượng uyển nay nở rộ.', 'Tối nay có dạ tiệc trong cung.'], say: ['Vòng trong cùng chỉ dành cho người có dòng dõi. Cậu lọt được vào đây hẳn là có người bảo lãnh?', 'Thuế cảng vừa tăng, nhờ vậy mà vườn thượng uyển mới có thêm đài phun nước. Đáng lắm chứ.'] },
  quýbà: { who: 'Quý bà', bark: ['Lụa này may ở Phố Ngân Hàng đấy.', 'Hoa anh đào đẹp quá.'], say: ['Tôi chưa bao giờ bước qua Cổng Chợ. Nghe nói ngoài ấy ồn ào lắm, có đúng không?'] },
  hầu: { bark: ['Bụi ở đâu ra mà lắm thế.', 'Phải xong trước giờ ngự triều.', 'Suỵt, bệ hạ đang nghỉ.'] },
  lính: { who: 'Lính gác', bark: ['Đi đứng cẩn thận.', 'Trong thành cấm rút kiếm.', 'Mọi thứ yên ổn.'], say: ['Thành có bốn cổng: Bắc, Đông, Nam và Cổng Cảng ở phía tây. Cổng nào cũng có người gác suốt ngày đêm.', 'Cứ sáu giờ sáng với sáu giờ tối là đổi gác. Đội tuần thì đi vòng quanh cả ba lớp tường.'] },
  ngựlâm: { who: 'Lính gác hoàng thành', bark: ['Đứng xa thềm điện ra.', 'Vì ngai vàng!'], say: ['Đây là Hoàng Thành. Cậu cứ dạo ngoài sân, nhưng đừng bước lên thềm điện.'] },
  vua: { who: 'Quốc vương', bark: ['Hôm nay trời đẹp.'], say: ['Tường cao đến mấy cũng phải có người đứng gác. Ta nhớ điều đó mỗi sáng khi bước ra sân này.'] },
  rao: { who: 'Thương nhân', bark: ['Loa loa! Tàu buôn phương nam đã cập bến!', 'Loa loa! Cổng thành vẫn mở suốt đêm!', 'Loa loa! Dạ tiệc trong Hoàng Thành tối nay!'], say: ['Tin gì trong thành tôi cũng rao cả, miễn là có người trả tiền.'] },
  ngựa: { who: 'Người khuân vác', bark: ['Ngoan nào, ăn đi.', 'Yên cương xong cả rồi.'], say: ['Ngựa của khách vào thành phải gửi lại đây. Đường trong kia chật, ngựa đi không nổi.'] },
};

const T = { lam: '#4a6a96', nâu: '#8a5e3c', rêu: '#6c7a48', đỏ: '#a04838', xám: '#8a8880', kem: '#d8c8a0', tím: '#7a5a92', vàng: '#c89a3c', ngọc: '#4a8a80', hồng: '#c07888', chàm: '#38507c', than: '#4c4a50', trắng: '#e8e4da', cam: '#c07840' };
const POOR = [T.nâu, T.xám, T.rêu, T.than, '#7a6a58', '#6a5a4a'], MID = [T.lam, T.đỏ, T.ngọc, T.vàng, T.tím, T.rêu, T.cam, T.kem], RICH = [T.tím, T.đỏ, T.chàm, T.vàng, T.hồng, T.trắng];

/** Lập danh sách dân cho mặt bằng plan; doorOf(nhà) trả điểm trước cửa. */
export function makePeople(plan, world, doorOf) {
  let s = 977;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, pick = (l) => l[Math.floor(rnd() * l.length)];
  const P = [], S = { ...plan.spots };
  const ok = (x, z) => world.reach[world.idx(x, z)] === 1 && !world.solid(x, z, 0.22);
  S['mạn tàu'] = S['mạn tàu'].filter((q) => ok(q.x, q.z));
  const homes = plan.houses.filter((h) => !h.mark && !h.empty).map((h) => ({ ...doorOf(h), h })).filter((d) => ok(d.x, d.z));
  const mark = (id, n = 0) => doorOf(plan.marks.filter((h) => h.id === id)[n]);
  /** Nhà trống gần chỗ làm nhất, để giờ đi về không chiếm nửa ngày. */
  const home = (at, zones) => { let b = null, bd = 1e9; for (const d of homes) if (d.h.n < 2 && (!zones || zones.includes(d.h.zone))) { const e = Math.hypot(d.x - at.x, d.z - at.z) + d.h.n * 6; if (e < bd) { bd = e; b = d; } } b.h.n++; return { x: b.x, z: b.z, dir: 0, h: b.h }; };
  const near = (p, dx, dz, dir) => { for (const k of [1, 0.6, 0.2, -0.5, -1]) if (ok(p.x + dx * k, p.z + dz * k)) return { x: p.x + dx * k, z: p.z + dz * k, dir }; const [x, z] = world.at(world.near(p.x, p.z)); return { x, z, dir }; };
  /** Mấy điểm thoáng quanh một chỗ. */
  const around = (p, r, n) => { const l = []; for (let i = 0; i < 60 && l.length < n; i++) { const a = rnd() * 6.283, d = r * (0.35 + rnd() * 0.65), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (ok(x, z) && ringDist(1, x, z) > 0 === ringDist(1, p.x, p.z) > 0) l.push({ x, z, dir: Math.floor(rnd() * 8) }); } return l.length ? l : [p]; };
  const add = (sheet, talk, tint, home, plan, o = {}) => { const j = (rnd() - 0.5) * 50 * (o.jit ?? 1); const p = { sheet, talk, tint, home, sched: plan.map(([h, act, at]) => [h * 60 + (h ? j : 0), act, at]), speed: 1.45 + rnd() * 0.5, k: 1, ...o }; P.push(p); return p; };
  const at = (list, i) => list[i % list.length];
  const taverns = [['rượu mỏ neo', 0], ['rượu gãy chèo', 0], ['rượu cá voi', 0], ['hầm rượu', 0]].map(([id, n]) => mark(id, n)), inn = (i) => { const t = taverns[i % 4]; return near(t, (i % 3 - 1) * 1.7, 1.1 + (i % 2), [0, 6, 2][i % 3]); };
  const red = mark('lầu đèn đỏ');

  // ---------------------------------------------------------------- cảng
  for (let i = 0; i < 36; i++) {
    const a = at(S['bốc hàng'], i), b = S.kho.reduce((m, q) => (Math.abs(q.z - a.z) < Math.abs(m.z - a.z) ? q : m)), c = S['mạn tàu'].reduce((m, q) => (Math.abs(q.z - a.z) + Math.abs(q.x - a.x) * 0.3 < Math.abs(m.z - a.z) + Math.abs(m.x - a.x) * 0.3 ? q : m)), h = home(b, ['cảng', 'ổ']), loop = [near(a, rnd() * 1.6 - 0.8, rnd(), a.dir), near(b, rnd() * 3 - 1.5, rnd() * 1.2, 4), near(c, rnd() * 2 - 1, 0, c.dir)];
    add('farmer', 'phu', pick(POOR), h, [[0, 'nhà'], [5.6, 'vòng:lift', loop], [11.8, 'eat', near(a, rnd() * 3 - 1.5, 1.4, 0)], [12.7, 'vòng:lift', loop], [18.2, i % 3 ? 'nhà' : 'talk', i % 3 ? null : inn(i)], [21.6, 'nhà']], { load: i % 5, from: 0 });
  }
  // thuỷ thủ, phu, lái buôn trên bến và trên boong
  crew(plan, QUAY, { sea: [T.lam, T.chàm, T.trắng, T.đỏ, T.kem], poor: POOR, watch: T.xám }, (p) => P.push(p));
  const yards = (S['bãi'] ?? []).filter((q) => ok(q.x, q.z)), tables = (S['quán'] ?? []).map((q) => near(q, 0, 0.01, 0));
  yards.forEach((q, i) => {
    const b = yards.reduce((m, u) => { const d = Math.hypot(u.x - q.x, u.z - q.z); return u !== q && d < m[1] ? [u, d] : m; }, [q, 1e9])[0], h = home(q, ['cảng', 'ổ']), c = at(S['mạn tàu'], i);
    add('farmer', 'phu', pick(POOR), h, [[0, 'nhà'], [5.7, 'vòng:lift', [q, b]], [12, 'eat', near(q, 0.8, 0.5, 0)], [12.8, 'vòng:lift', [b, q]], [18, 'nhà']], { load: i % 5, from: i % 2 });
    if (i % 2) { const u = near(q, 1.3, 0.9, 6); add(i % 4 === 1 ? 'bram' : 'lord', 'bán', pick(MID), home(q, ['cảng']), [[0, 'nhà'], [7.5 + (i % 3) * 0.4, 'vòng:' + (i % 4 === 1 ? 'read' : ''), [u, near(b, -1, 0.8, 2)]], [12, 'nhà'], [13.5, 'vòng:talk', [near(b, -1, 0.8, 2), u]], [17.5, 'nhà']]); }
    // nhóm thuỷ thủ đứng tán chuyện
    if (i % 3 < 2) for (let j = 0; j < 3; j++) { const u = near(q, -1.4 + [0, 1, 0.5][j] * 1.1, 1.5 + (j === 2 ? 0.9 : 0), [2, 6, 4][j]); add('farmer', 'thuỷ', pick([T.lam, T.chàm, T.trắng, T.đỏ]), h, [[0, 'nhà'], [7 + j * 0.2, ['talk', 'wave', 'talk'][j], u], [10.5, 'vòng:talk', [c, u]], [12.2, 'eat', u], [13.4, 'talk', u], [18, 'talk', inn(i + j)], [22.8, 'nhà']], { stripe: 1 }); }
  });
  // khách qua lại dọc bến: lữ khách, bà đi chợ cá, lính thuế, trẻ con
  const quay = []; for (let i = 0; i < 1600 && quay.length < 130; i++) { const x = -207 + rnd() * 40, z = (rnd() - 0.5) * 280; if (ok(x, z)) quay.push({ x, z, dir: Math.floor(rnd() * 8) }); }
  for (let i = 0; i < 100; i++) { const u = at(quay, i), l = quay.filter((q) => q !== u && Math.hypot(q.x - u.x, q.z - u.z) < 45).slice(0, 4), k = ['farmer', 'hanna', 'farmer', 'bram', 'boy1', 'farmer', 'lord', 'garan', 'elder_f', 'farmer', 'ranger'][i % 11]; add(k, { hanna: 'mua', bram: 'bán', boy1: 'bé', lord: 'quý', garan: 'thợ', elder_f: 'cụbà' }[k] ?? 'thuỷ', pick(MID), home(u, ['cảng', 'ổ']), [[0, 'nhà'], [6.6 + (i % 6) * 0.4, 'vòng:' + (k === 'boy1' ? 'play' : k === 'garan' ? 'hammer' : 'talk'), [u, ...l]], [12 + (i % 3) * 0.4, 'nhà'], [13.3 + (i % 3) * 0.4, 'vòng:' + (k === 'boy1' ? 'play' : 'talk'), [...l, u]], [18 + (i % 5) * 0.5, 'nhà']], k === 'farmer' ? i % 2 ? { stripe: 1 } : { load: i % 5, from: 0 } : {}); }
  tables.forEach((q, i) => add('farmer', i % 3 ? 'thuỷ' : 'say', pick([T.lam, T.đỏ, T.trắng, T.rêu]), home(q, ['cảng', 'ổ']), [[0, 'nhà'], [9.5 + (i % 4), i % 2 ? 'eat' : 'talk', q], [16, 'vòng:talk', [at(S['dạo cảng'], i), q]], [17.5, i % 2 ? 'talk' : 'eat', q], [22.4, 'nhà']], { stripe: i % 3 ? 1 : 0 }));
  for (let i = 0; i < 9; i++) { const a = at(S['mạn tàu'], i * 2 + 1), tour = [a, at(S['mạn tàu'], i * 2 + 3), at(S['dạo cảng'], i)], h = home({ x: -140, z: a.z * 0.5 }, ['cảng', 'ổ']); add(i % 2 ? 'ranger' : 'farmer', 'thuỷ', pick([T.lam, T.chàm, T.trắng]), h, [[0, 'nhà'], [6.4, i % 2 ? 'vòng:' : 'vòng:chop', tour], [17.6, 'talk', inn(i + 2)], [23.5, 'nhà']]); }
  S['sạp cá'].forEach((a, i) => { add('farmer', 'chai', pick([T.lam, T.rêu, T.kem]), home({ x: -150, z: -50 }, ['ổ', 'cảng']), [[0, 'nhà'], [4.8, 'hawk', a], [12.2, 'eat', near(a, 0.6, 0, 0)], [12.9, 'hawk', a], [16.5, 'sweep', near(a, 1.2, 0.4, 0)], [17.8, 'nhà']]); const b = near(a, 0.3, 2.6, 4); add('hanna', 'mua', pick(MID), home({ x: -140, z: -20 }, ['cảng', 'ổ']), [[0, 'nhà'], [6.8 + i * 0.5, 'talk', b], [9 + i * 0.4, 'nhà'], [15, 'vòng:talk', [at(S['dạo cảng'], i), b]], [17.2, 'nhà']]); });
  S['đóng tàu'].forEach((a, i) => add(i % 2 ? 'garan' : 'farmer', 'thợ', pick(POOR), home({ x: -140, z: 110 }, ['cảng']), [[0, 'nhà'], [6.2, i % 2 ? 'hammer' : 'chop', a], [12, 'eat', near(a, 0, 2, 0)], [13, i % 2 ? 'hammer' : 'chop', a], [18.4, i % 2 ? 'talk' : 'nhà', inn(i + 1)], [21, 'nhà']]));
  for (let i = 0; i < 5; i++) add(i % 2 ? 'lord' : 'bram', 'bán', pick(MID), home({ x: -120, z: 10 }, ['cảng']), [[0, 'nhà'], [7.4, 'vòng:' + (i % 2 ? '' : 'read'), [at(S['dạo cảng'], i * 3), at(S['dạo cảng'], i * 3 + 2), near(mark('thuế quan'), i - 2, 1.6, 4), at(S['bốc hàng'], i * 2)]], [12, 'talk', inn(i)], [13.4, 'vòng:', [at(S['dạo cảng'], i + 4), near(mark('thuế quan'), i - 2, 2.2, 4)]], [18.5, 'talk', near(red, i - 2, 2.2, 4)], [21.5, 'nhà']]);

  // ---------------------------------------------------------------- xóm nghèo, khu thợ, xóm đông
  const quarterHomes = { ổ: [], cảng: [], thợ: [], đông: [], giữa: [] };
  for (const d of homes) quarterHomes[d.h.zone]?.push(d);
  const some = (zone, i, n) => { const l = quarterHomes[zone], d = l[Math.floor(((i + 0.2) / n) * l.length) % l.length]; d.h.n++; return { x: d.x, z: d.z, dir: 0, h: d.h }; };
  const wells = S['giếng'];
  const wellOf = (p) => { const q = wells.reduce((m, q) => (Math.hypot(q.x - p.x, q.z - p.z) + (q.used ?? 0) * 25 < Math.hypot(m.x - p.x, m.z - p.z) + (m.used ?? 0) * 25 ? q : m)); q.used = (q.used ?? 0) + 1; return q; };
  for (const [zone, women, kids, olds, men, tints] of [['ổ', 24, 20, 14, 12, POOR], ['cảng', 6, 5, 4, 0, POOR], ['thợ', 12, 9, 6, 9, [...POOR, ...MID]], ['đông', 6, 6, 3, 0, [...POOR, T.kem]]]) {
    for (let i = 0; i < women; i++) { const h = some(zone, i, women), door = near(h, 1, 0.5, 0), w = wellOf(h), far = Math.hypot(w.x - h.x, w.z - h.z) > 70; add('hanna', 'bà', pick(tints), h, [[0, 'nhà'], [5.8, 'sweep', door], [7.2, far ? 'water' : 'draw_water', far ? door : w], [8.6, 'talk', near(h, -1.2, 1, 6)], [10.3, 'stir', door], [11.6, 'nhà'], [13.4, i % 2 ? 'knit' : 'sweep', door], [15.8, 'vòng:talk', around(h, 14, 3)], [17.6, 'nhà']]); }
    for (let i = 0; i < kids; i++) { const h = some(zone, i + 0.3, kids), yard = around(h, 13, 5); add(i % 2 ? 'girl' : 'boy1', i % 2 ? 'gái' : 'bé', pick(tints), h, [[0, 'nhà'], [7, 'vòng:play', yard], [11.7, 'nhà'], [13, 'vòng:play', yard], [18.3, 'nhà']], { speed: 2.4 + rnd() * 0.8 }); }
    for (let i = 0; i < olds; i++) { const h = some(zone, i + 0.6, olds), a = near(h, 1.1, 0.45, 0), f = i % 2; add(f ? 'elder_f' : 'maren', f ? 'cụbà' : 'cụ', pick(tints), h, [[0, 'nhà'], [6.6, f ? 'sweep' : 'sit', a], [9, f ? 'knit' : 'read', a], [12, 'nhà'], [14, 'doze', a], [16, 'vòng:talk', around(h, 9, 2)], [18, 'nhà']], { speed: 1 }); }
    for (let i = 0; i < men; i++) { const h = some(zone, i + 0.8, men), a = around(h, 7, 1)[0], act = ['chop', 'hammer', 'hoe', 'stir'][i % 4]; add(act === 'hammer' || i % 3 === 0 ? 'garan' : 'farmer', 'thợ', pick(tints), h, [[0, 'nhà'], [6.5, act === 'hoe' && i % 3 === 0 ? 'chop' : act, a], [12, 'nhà'], [13.2, 'lift', a], [15.5, act === 'hoe' && i % 3 === 0 ? 'chop' : act, a], [18.5, i % 2 ? 'nhà' : 'talk', near(h, 1.5, 1.6, 0)], [21, 'nhà']]); }
  }
  // người ăn xin ở chân cổng, khách say quanh quán rượu, Lầu Đèn Đỏ lên đèn buổi tối
  for (const [x, z, d] of [[-151, -8.6, 0], [-86, 8.4, 4], [CX - 9, 128, 6], [CX + 9, 194, 2], [CX - 9, -128, 6]]) { const a = near({ x, z }, 0, 0, d); add('maren', 'ăn', T.than, home(a, null), [[0, 'nhà'], [6.5, 'sit', a], [13, 'doze', a], [15, 'sit', a], [20, 'nhà']], { speed: 0.9 }); }
  for (let i = 0; i < 12; i++) { const a = inn(i), h = home(a, ['cảng', 'ổ', 'thợ']); add(i % 3 ? 'farmer' : 'bram', 'say', pick(POOR), h, [[0, ['doze', 'sit', 'nhà'][i % 3], a], [3, 'nhà'], [16.8, i % 2 ? 'talk' : 'eat', a], [20, i % 2 ? 'eat' : 'wave', a], [22.5, i % 2 ? 'sit' : 'talk', a]]); }
  for (let i = 0; i < 6; i++) { const a = near(red, (i - 2.5) * 2, 0.7 + (i % 2) * 0.6, 0); add('hanna', 'hoa', [T.hồng, T.đỏ, T.tím, '#b04a68', T.vàng, T.ngọc][i], { ...red, dir: 0 }, [[0, i % 2 ? 'talk' : 'nhà', a], [2, 'nhà'], [11, i % 3 ? 'nhà' : 'sweep', a], [12.5, 'nhà'], [17.4, i % 2 ? 'wave' : 'talk', a], [22, i % 2 ? 'talk' : 'wave', a]], { jit: 0.5 }); }
  for (let i = 0; i < 5; i++) { const a = near(red, (i - 2) * 2.2 + 0.6, 2.4 + (i % 3) * 0.8, 4); add(['farmer', 'bram', 'ranger', 'lord', 'farmer'][i], i === 3 ? 'quý' : 'thuỷ', pick(MID), home(red, ['cảng']), [[0, 'nhà'], [8, 'vòng:', around(red, 20, 3)], [12, 'nhà'], [18.5 + i * 0.4, 'talk', a], [22.6, 'nhà']]); }
  // ruộng ngoài Cổng Đông, chuồng ngựa
  for (let i = 0; i < 7; i++) { const a = { x: CX + 215 + (i % 4) * 6, z: -52 + i * 12.5, dir: 6 }, b = { x: a.x + 3, z: a.z + 9, dir: 2 }; add(i % 3 === 2 ? 'hanna' : 'farmer', 'nông', pick(POOR), home({ x: 190, z: i % 2 ? -20 : 20 }, ['đông', 'thợ']), [[0, 'nhà'], [5.8, 'vòng:hoe', [a, b]], [12, 'eat', { ...a, dir: 0 }], [13, 'vòng:hoe', [b, a]], [17, 'nhà']]); }
  for (let i = 0; i < 4; i++) { const d = mark('chuồng ngựa', i % 2); add('farmer', 'ngựa', pick(POOR), home(d, ['đông']), [[0, 'nhà'], [5.5, 'vòng:' + ['sweep', 'lift'][i % 2], [near(d, 2, 2, 4), near(d, -2, 2.4, 2)]], [12, 'nhà'], [13, 'vòng:stir', [near(d, -1, 2, 4), near(d, 3, 3, 0)]], [19, 'nhà']]); }

  // ---------------------------------------------------------------- vòng giữa
  S['sạp'].forEach((a, i) => { const f = i % 3 === 1; add(f ? 'hanna' : i % 3 ? 'elder_f' : 'bram', f ? 'mua' : i % 3 ? 'cụbà' : 'bán', pick(MID), home(a, ringDist(1, a.x, a.z) < 0 ? ['giữa'] : a.x < 0 ? ['cảng', 'ổ'] : ['đông', 'thợ']), [[0, 'nhà'], [6.4, i % 3 === 2 ? 'sweep' : 'lift', a], [7.4, 'hawk', a], [12, f || i % 3 ? 'talk' : 'eat', a], [12.8, 'hawk', a], [17.8, i % 3 === 2 ? 'sweep' : 'lift', a], [18.6, 'nhà']], { jit: 0.4 }); });
  const market = [...S['chợ'], ...S['dạo giữa'], ...S['ghế']];
  for (let i = 0; i < 38; i++) { const l = [at(market, i), at(market, i * 5 + 3), at(market, i * 7 + 8)].map((p) => near(p, rnd() - 0.5, rnd() * 0.6, p.dir ?? 4)), k = ['hanna', 'bram', 'hanna', 'elder_f', 'lord', 'ranger'][i % 6]; add(k, { hanna: 'mua', bram: 'bán', elder_f: 'cụbà', lord: 'quý', ranger: 'thuỷ' }[k], pick(MID), home(l[0], ['giữa']), [[0, 'nhà'], [7.2 + (i % 5) * 0.7, 'vòng:talk', l], [11.7 + (i % 3) * 0.4, 'nhà'], [14 + (i % 4) * 0.5, 'vòng:talk', [...l].reverse()], [18 + (i % 4) * 0.5, 'nhà']]); }
  const spread = [['ngân hàng', 4, 'lord', 'quý', 8.5, 16.5], ['tắm hơi', 6, 'bram', 'bán', 15, 20.5], ['nhà hát', 7, 'lord', 'quý', 18, 22.3], ['thương hội', 4, 'bram', 'bán', 8, 17], ['rèn hoàng gia', 3, 'garan', 'thợ', 6.3, 18], ['học viện', 8, 'aldous', 'giả', 7.4, 17.5], ['thánh đường', 6, 'aldous', 'tu', 5.4, 19]];
  for (const [id, n, sheet, talk, h0, h1] of spread) for (let i = 0; i < n; i++) {
    const d = mark(id), a = near(d, (i - (n - 1) / 2) * 1.8, 1.8 + (i % 2) * 1.2, i % 2 ? 4 : 0), b = near(d, ((i * 3) % n - n / 2) * 2.4, 4.4, 0), w = i % 2 && sheet !== 'garan' && sheet !== 'aldous', sh = w ? 'hanna' : id === 'học viện' && i % 3 === 1 ? 'mage' : sheet;
    const act = id === 'rèn hoàng gia' ? ['hammer', 'stir', 'lift'][i % 3] : 'vòng:talk';
    add(sh, w ? (id === 'nhà hát' ? 'quýbà' : 'mua') : talk, talk === 'tu' ? T.trắng : talk === 'giả' ? pick([T.chàm, T.tím, T.nâu]) : pick(MID), home(d, ['giữa']), [[0, 'nhà'], [h0, act, act[0] === 'v' ? [a, b] : a], [12, 'nhà'], ...(h0 < 12 ? [[13.2, act, act[0] === 'v' ? [b, a] : a]] : []), ...(h0 > 12 ? [[h0, act, [a, b]]] : []), [h1, 'nhà']].filter((q, k, l) => k === 0 || q[0] > l[k - 1][0]));
  }
  for (let i = 0; i < 10; i++) { const h = some('giữa', i, 10), l = around(h, 24, 3); add(['hanna', 'lord', 'bram', 'ranger', 'elder_f'][i % 5], ['mua', 'quý', 'bán', 'thuỷ', 'cụbà'][i % 5], pick(MID), h, [[0, 'nhà'], [8, 'vòng:talk', l], [12, 'nhà'], [16, 'vòng:', l], [19.5, 'nhà']]); }
  for (let i = 0; i < 6; i++) { const h = some('giữa', i + 0.4, 6), y = around(h, 12, 4); add(i % 2 ? 'girl' : 'boy1', i % 2 ? 'gái' : 'bé', pick(MID), h, [[0, 'nhà'], [8, 'vòng:play', y], [11.8, 'nhà'], [14, 'vòng:play', y], [18, 'nhà']], { speed: 2.6 }); }
  { const a = near({ x: CX - 3, z: 86 }, 0, 0, 0), b = near({ x: CX - 4, z: 100 }, 0, 0, 0); add('bram', 'rao', T.đỏ, home(a, ['giữa']), [[0, 'nhà'], [8, 'vòng:hawk', [a, b, { x: CX, z: 72, dir: 0 }]], [12, 'nhà'], [15, 'vòng:hawk', [b, a]], [18.5, 'nhà']]); }
  // người thắp đèn đi một vòng lúc chạng vạng
  for (let i = 0; i < 7; i++) { const c = [[CX, 90], [CX - 60, 0], [CX + 60, 0], [CX, -90], [CX, 170], [-120, 0], [CX + 150, 0]][i], l = [...plan.lamps].filter(([x, z]) => ok(x - 0.7, z + 0.5)).sort((p, q) => Math.hypot(p[0] - c[0], p[1] - c[1]) - Math.hypot(q[0] - c[0], q[1] - c[1])).slice(0, 7).map(([x, z]) => ({ x: x - 0.7, z: z + 0.5, dir: 6 })); if (l.length) add('farmer', 'phu', T.vàng, home(l[0], null), [[0, 'nhà'], [5, 'vòng:lamp', l], [6.8, 'nhà'], [17, 'vòng:lamp', l], [20, 'nhà']], { jit: 0.4 }); }

  // ---------------------------------------------------------------- hoàng thành
  const manors = plan.marks.filter((h) => h.id.startsWith('dinh thự')).map((h) => doorOf(h)), walk = S['dạo trong'].filter((p) => ok(p.x, p.z));
  for (let i = 0; i < 16; i++) { const d = manors[i % manors.length], l = [at(walk, i), at(walk, i * 3 + 1), at(walk, i * 5 + 2)], lady = i % 2; add(lady ? 'hanna' : 'lord', lady ? 'quýbà' : 'quý', pick(RICH), { ...d, dir: 0 }, [[0, 'nhà'], [9, 'vòng:' + (lady ? 'talk' : ''), l], [12, 'nhà'], [14.5, 'vòng:' + (lady ? 'talk' : ''), [...l].reverse()], [19, i % 3 ? 'nhà' : 'vòng:', l], [22.5, 'nhà']], { speed: 1.15 }); }
  for (let i = 0; i < 9; i++) { const d = i < 7 ? manors[i % manors.length] : mark('hoàng cung'), a = i % 2 ? near(d, 1.8, 1.2, 0) : at(walk, i * 2), b = i % 2 ? near(d, -1.8, 1.4, 0) : at(walk, i * 2 + 5); add(i % 3 ? 'hanna' : 'farmer', 'hầu', T.than, { ...d, dir: 0 }, [[0, 'nhà'], [5.3, 'vòng:' + (i % 3 && i % 2 ? 'sweep' : i % 3 ? 'water' : 'hoe'), [a, b]], [11.5, 'nhà'], [13, 'vòng:sweep', [b, a]], [18, 'nhà']]); }
  { const d = mark('hoàng cung'), a = { x: CX, z: 4.5, dir: 0 }, b = { x: CX, z: 24, dir: 0 }, c = { x: CX, z: -18, dir: 0 }, sch = (dx, dz) => [[0, 'nhà'], [8.8, 'vòng:', [near(c, dx, dz, 0), near(a, dx, dz, 0)]], [11.6, 'nhà'], [16, 'vòng:', [near(a, dx, dz, 0), near(b, dx, dz, 0), near(c, dx, dz, 0)]], [18, 'nhà']];
    add('lord', 'vua', T.vàng, { ...d, dir: 0 }, sch(0, 0), { jit: 0, speed: 1.2, crown: 1 }); for (const e of [-1, 1]) add('guard', 'ngựlâm', T.chàm, { ...d, dir: 0 }, sch(e * 1.5, -0.9), { jit: 0, speed: 1.2 }); }

  // ---------------------------------------------------------------- lính: gác cổng hai ca, tuần đường, tuần mặt thành
  const posts = [];
  for (const g of plan.gates) { const [dx, dz] = DIRS[g.g]; for (const e of [-1, 1]) { const side = e * (GATE.pass - 0.7), out = GATE.deep / 2 + 1.1; posts.push([{ x: g.x + dx * out + (dx ? 0 : side), z: g.z + dz * out + (dz ? 0 : side), dir: { N: 4, E: 6, S: 0, W: 2 }[g.g] }, g.r === 2]); } }
  const front = (id, w, n = 0, royal = false) => { const d = mark(id, n); for (const e of [-1, 1]) posts.push([near(d, e * w, 0.7, 0), royal]); };
  front('hoàng cung', 2.4, 0, true); front('hoàng cung', 9, 0, true); front('ngân hàng', 2.2); front('thuế quan', 2.2); front('cấm vệ', 1.8, 0, true); front('vệ binh', 1.8, 0); front('vệ binh', 1.8, 1);
  const barracks = [mark('vệ binh', 0), mark('vệ binh', 1), mark('cấm vệ')];
  for (const [p, royal] of posts) for (const night of [0, 1]) {
    // nghỉ ở tháp hoặc nhà gần chốt nhất
    const b = royal ? barracks[2] : [...barracks.slice(0, 2), ...homes.filter((d) => d.h.n < 1)].reduce((m, q) => (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(m.x - p.x, m.z - p.z) ? q : m)); if (b.h) b.h.n++;
    add('guard', royal ? 'ngựlâm' : 'lính', royal ? T.chàm : T.xám, { x: b.x, z: b.z, dir: 0 }, night ? [[0, 'idle', p], [6, 'nhà'], [18, 'idle', p]] : [[0, 'nhà'], [6, 'idle', p], [18, 'nhà']], { jit: 0.15, guard: 1 });
  }
  const oct = (r, d) => { const { a, b, c } = RINGS[r], A = a + d, B = b + d, C = c + d * (2 - Math.SQRT2); return [[A - C, -B], [A, -B + C], [A, B - C], [A - C, B], [-A + C, B], [-A, B - C], [-A, -B + C], [-A + C, -B]].map(([x, z]) => [x + CX, z]); };
  const patrol = (pts, loop, o) => { const L = []; let len = 0; for (let i = 0; i < pts.length - (loop ? 0 : 1); i++) { const p = pts[i], q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); L.push([p, q, len, l]); len += l; } const route = { L, len, loop }; for (const { f = 0, dir = 1, pair = 2, hours = [0, 24], royal = 0, y = null, torch = 0 } of o) for (let k = 0; k < pair; k++) P.push({ sheet: 'guard', talk: royal ? 'ngựlâm' : 'lính', tint: royal ? T.chàm : T.xám, k: 1, guard: 1, patrol: { route, s: f * len, dir, side: pair > 1 ? (k - 0.5) * 1.1 : 0, back: k * 0.5, hours, y, torch }, speed: 1.5, sched: [] }); };
  patrol(oct(0, -7.6), true, [{ f: 0.06 }, { f: 0.4 }, { f: 0.73, dir: -1 }, { f: 0.2, hours: [18, 6] }, { f: 0.56, hours: [18, 6], dir: -1 }]);
  patrol(oct(1, -7), true, [{ f: 0.1 }, { f: 0.6, dir: -1 }, { f: 0.35, hours: [18, 6] }]);
  patrol(oct(2, -6.6), true, [{ f: 0.2, royal: 1 }, { f: 0.7, royal: 1, dir: -1 }]);
  patrol([[CX + 2.2, 200], [CX + 2.2, 110]], false, [{ f: 0.3 }]); patrol([[CX - 2.2, -200], [CX - 2.2, -68]], false, [{ f: 0.5 }]);
  patrol([[-150, 2.4], [-44, 2.4]], false, [{ f: 0.4 }]); patrol([[196, -2.4], [90, -2.4]], false, [{ f: 0.6 }]);
  patrol([[-204, -142], [-204, 142]], false, [{ f: 0.45 }, { f: 0.85, hours: [18, 6] }]); patrol([[-165, 140], [-165, 13]], false, [{ f: 0.3 }]); patrol([[-165, -13], [-165, -140]], false, [{ f: 0.6 }]);
  plan.wallPaths.forEach(({ pts, y }, r) => patrol(pts, true, Array.from({ length: [8, 5, 3][r] }, (_, i) => ({ f: (i + 0.3) / [8, 5, 3][r], dir: i % 2 ? 1 : -1, pair: 1, y, royal: r === 2 }))));

  // ---------------------------------------------------------------- mèo, chó, mòng biển, gà
  const beast = (sheet, a, r, n, speed, hours = null) => { for (let i = 0; i < n; i++) { const l = around(a, r, 5); P.push({ sheet, tint: '#ffffff', k: 0, speed, home: l[0], beast: 1, sched: [[0, 'vòng:', l]], hours }); } };
  for (const z of [-108, -62, -20, 30, 70]) beast(z % 4 ? 'gull1' : 'gull2', { x: QUAY.x + 8, z }, 6, 3, 1.4);
  for (const [x, z] of [[CX - 10, 100], [-110, 60], [CX + 60, 150], [CX + 140, -60], [-60, -100]]) beast('dog1', { x, z }, 12, 1, 2);
  for (const [x, z] of [[-184, -58], [CX - 60, 50], [CX + 50, -60], [-90, -60], [CX + 30, 40]]) beast('cat', { x, z }, 8, 1, 1.3);
  for (const i of [3, 11, 20, 31]) beast(i % 2 ? 'chick_w' : 'chick_b', quarterHomes['đông'][i], 5, 3, 0.9);
  return P;
}
