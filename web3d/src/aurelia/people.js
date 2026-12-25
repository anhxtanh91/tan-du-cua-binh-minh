// Dân kinh đô Aurelia: triều đình, Thiết Vệ, hội buôn, thợ, dân xóm, học giả Veritas. Lịch: [giờ, việc, chỗ]; crowd.js cho họ đi lại.
import { MID, POOR, RICH, T, castKit } from '../city/cast.js';
import { GATE } from '../city/walls.js';
import { DIRS, RINGS, ringDist } from './plan.js';

/** Lời dân nói khi Kael lại gần (bark) và khi bấm F (say). */
export const TALK = {
  nông: { who: 'Người khuân vác', bark: ['Lúa chín rồi, gặt cho kịp nắng.', 'Bánh cho cả kinh đô mọc từ ruộng này đấy.'], say: ['Ruộng ngoài thành này nuôi cả kinh đô. Mấy năm nay xe lương lên phía bắc thưa dần, lúa chất đầy kho mà chẳng ai hỏi đến.'] },
  phu: { who: 'Người khuân vác', bark: ['Tránh đường, tránh đường!', 'Nốt chuyến này rồi nghỉ.'], say: ['Hồi trước tôi chở đá sáng lên các tháp canh trên núi. Giờ lệnh vua ngưng rồi, tôi chở rượu vang.'] },
  thợ: { who: 'Thợ thủ công', bark: ['Đưa tôi cái đục!', 'Đá trắng này mài mãi mới bóng.', 'Mạ vàng lại mái vòm đi chứ!'], say: ['Mười thợ thì bảy người đang sửa cung điện. Ai cũng thích ở đây lộng lẫy, chẳng ai hỏi tiền từ đâu.'] },
  bà: { who: 'Người phụ nữ', bark: ['Nắng thế này phơi chăn là nhất.', 'Lũ trẻ lại chạy ra quảng trường rồi!'], say: ['Trong thành thì yên ổn lắm. Chỉ có mấy nhà mới từ phía tây tới là đêm nào cũng để đèn sáng.'] },
  mua: { who: 'Người phụ nữ', bark: ['Bớt cho một xu nhé?', 'Mật ong này ngọt không?', 'Bánh mới ra lò thơm ghê.'], say: ['Chợ Mặt Trời đông nhất lúc bóng kim chỉ giờ thứ chín. Đến muộn là hết bánh ngon.'] },
  bán: { who: 'Thương nhân', bark: ['Mời ghé xem, mời ghé xem!', 'Vang Đồi Nho, vang Đồi Nho đây!', 'Giá này chỉ hôm nay thôi!'], say: ['Đường qua Dawnlight chẳng còn mấy xe đi. Ở kinh đô buôn gì cũng được, miễn là đừng buôn tin xấu.'] },
  cụ: { who: 'Ông cụ', bark: ['Ngày xưa Thiết Vệ còn đi tuần tận chân núi.', 'Nắng ấm, tốt cho xương.'], say: ['Ông nội ta kể trong trận lớn có một người Elf đứng cạnh hoàng tử. Tìm khắp mấy tấm bia trong thành này, chẳng tấm nào nhắc tới.'] },
  cụbà: { who: 'Bà cụ', bark: ['Mặc ấm vào cháu ạ.', 'Cẩn thận bậc đá trơn.'], say: ['Cứ nhìn lên vòm vàng là thấy yên lòng. Nhưng dạo này chuông đêm điểm sớm hơn, cháu có để ý không?'] },
  bé: { who: 'Cậu bé', bark: ['Tớ làm Thiết Vệ, cậu làm quỷ!', 'Đố leo được lên sư tử đá!'], say: ['Lớn lên em sẽ vào Thiết Vệ! Giáp của họ sáng như mặt trời ấy!'] },
  gái: { bark: ['Trốn tìm không?', 'Bóng kim chạm vạch là phải về đấy!', 'Hì hì!'] },
  say: { who: 'Khách quán rượu', bark: ['Cạn chén vì Mặt Trời!', 'Hức… vang này ngon thật!'], say: ['Quỷ à? Quỷ chết hết từ đời nào rồi. Khải Hoàn Môn khắc rành rành ra đấy… hức… uống đi!'] },
  tinhoa: { who: 'Quý ông', bark: ['Mái vòm vừa mạ lại, đẹp chứ?', 'Tối nay Nhà Hát Bình Minh diễn vở mới.', 'Nghị Viện lại họp, lại cãi nhau.'], say: ['Nghị Viện vừa bác lời xin thêm quân của Cảng Aethelport. Chuyện biên giới thì để người ở biên giới lo chứ.', 'Khải Hoàn Môn kia dựng để nhớ loài người đã tự tay thắng trận năm xưa. Sách nào nói khác thì là sách của bọn học giả.'] },
  quýbà: { who: 'Quý bà', bark: ['Lụa này là lụa Chỉ Nắng đấy.', 'Vườn trong cung năm nay nở sớm.'], say: ['Nghe nói bên Học Thành họ dạy cả phép thuật. Tôi thì thấy cứ thắp nến cho chắc.'] },
  nghịsĩ: { who: 'Nghị sĩ Solaria', bark: ['Phiên họp dời sang chiều.', 'Lại một lá thư cầu viện nữa…'], say: ['Đức vua ít ra khỏi cung lắm. Thư từ các tháp canh gửi về đều chất ở bàn chúng tôi, chưa có chữ ký nào.', 'Đá sáng tốn bao nhiêu vàng, cậu có biết không? Mấy trăm năm chẳng thấy con quỷ nào. Cắt đi là phải.'] },
  tu: { who: 'Giáo sĩ Soren', bark: ['Mặt Trời soi cho mọi người.', 'Chuông sắp điểm rồi.'], say: ['Trong kho thánh đường có tấm kính màu vẽ hai người cùng nâng một vầng sáng. Người thứ hai đã bị sơn đè lên. Tôi không dám cạo ra.'] },
  hầu: { bark: ['Bụi ở đâu ra mà lắm thế.', 'Suỵt, bệ hạ đang không vui.', 'Hoa phải thay trước giờ chầu.'] },
  vua: { who: 'Đức vua Aldric', bark: ['Mặt trời hôm nay… có nhạt hơn hôm qua không?'], say: ['Tổ tiên ta là Cassian. Ta mang gươm của người, ngồi ghế của người. Còn lời người đã thề… lâu rồi không ai đọc lại cho ta nghe.'] },
  lính: { who: 'Lính gác', bark: ['Đi đứng cẩn thận.', 'Trong thành cấm rút kiếm.', 'Mọi thứ yên ổn.'], say: ['Kinh đô có bốn cổng: Photonic ở bắc, Dawnlight ở đông, Iron-Soul ở tây, còn Cổng Mặt Trời là cửa nam.', 'Tường này chưa một lần bị đánh. Nói thật, nhiều người trong bọn tôi cũng chưa một lần ra trận.'] },
  ngựlâm: { who: 'Cấm vệ Hoàng Thành', bark: ['Đứng xa thềm điện ra.', 'Vì Mặt Trời Solaria!'], say: ['Đây là Hoàng Thành. Cậu cứ dạo ngoài vườn, nhưng đừng bước lên thềm Cung Mặt Trời.'] },
  tân: { who: 'Tân binh Thiết Vệ', bark: ['Một! Hai! Đâm!', 'Mũ này nặng quá…', 'Lại chạy mười vòng nữa à?'], say: ['Đội trưởng bảo tập cho đẹp để duyệt binh. Tôi hỏi tập đánh quỷ thì ông ấy cười.'] },
  tướng: { who: 'Đội trưởng Thiết Vệ', bark: ['Thẳng hàng!', 'Giơ khiên cao lên!'], say: ['Tôi xin ba lần được đưa người ra giữ các tháp canh. Ba lần đều bị trả lại đơn. Vậy thì tôi cứ luyện họ ở đây, phòng khi cần.'] },
  ngựa: { who: 'Người khuân vác', bark: ['Ngoan nào, ăn đi.', 'Đóng móng xong cả rồi.'], say: ['Chiến mã của Thiết Vệ đấy. Khoẻ thế này mà cả năm chỉ chạy một lần, hôm duyệt binh.'] },
  giả: { who: 'Học giả Veritas', bark: ['Trang này chép sai rồi.', 'Ai mượn quyển thứ bảy mà chưa trả?', 'Xin giữ yên lặng.'], say: ['Veritas vốn do các pháp sư Elf lập ra để dạy phép cho loài người. Rừng khép lối rồi, chúng tôi tự học lấy từ sách họ để lại.', 'Archivum giữ sách từ trước cả khi có kinh đô này. Tường của Aurelia mọc ra sau, ôm lấy trường chúng tôi.'] },
  trò: { who: 'Học trò Veritas', bark: ['Chết, trễ giờ giảng rồi!', 'Cậu chép bài chưa?', 'Tớ vừa thắp được nến bằng phép!'], say: ['Bọn em nghe nói dưới hầm Archivum có một căn phòng khoá mấy trăm năm rồi. Ai hỏi tới, các thầy cũng đổi sang chuyện khác.', 'Ngôi đình có cây bạc kia là chỗ thầy cô Elf từng ngồi. Không ai dạy ở đó nữa, nhưng tụi em vẫn quét lá mỗi sáng.'] },
  pháp: { who: 'Pháp sư Veritas', bark: ['Tinh thể rung lạ quá…', 'Đừng chạm vào vòng chữ.'], say: ['Tinh thể trên tháp vẫn xanh suốt mấy trăm năm. Từ mùa đông này, cứ nửa đêm nó lại ngả sang đỏ một lúc.', 'Sao phương tây mờ dần. Đài thiên văn ghi hết cả, còn triều đình thì không đọc.'] },
  thủthư: { who: 'Thủ thư Archivum', bark: ['Trả sách đúng kệ nhé.', 'Không mang nến vào phòng sách!'], say: ['Hội Đồng Học Giả cho mọi người đọc sách ở ba tầng trên. Tầng hầm thì không, và xin đừng hỏi vì sao.'] },
  rao: { who: 'Thương nhân', bark: ['Loa loa! Đức vua khoẻ mạnh, Mặt Trời vẫn chiếu!', 'Loa loa! Duyệt binh cuối tháng ở Khải Hoàn Môn!', 'Loa loa! Vang mới về Chợ Mặt Trời!'], say: ['Tin vui thì tôi rao cả ngày. Tin từ biên giới thì người ta trả tiền để tôi đừng rao.'] },
};

/** Lập danh sách dân cho mặt bằng plan; doorOf(nhà) trả điểm trước cửa. */
export function makePeople(plan, world, doorOf) {
  const side = (x, z) => (ringDist(0, x, z) > 0 ? 0 : ringDist(1, x, z) < 0 ? 1 : ringDist(2, x, z) < 0 ? 2 : 3);
  const cast = castKit(plan, world, doorOf, { seed: 1409, sameSide: (x, z, p) => side(x, z) === side(p.x, p.z) }), { P, S, rnd, pick, ok, homes, mark, home, near, around, add, at, beast } = cast;
  const patrol = (pts, loop, o) => cast.patrol(pts, loop, o, (q) => ({ talk: q.royal ? 'ngựlâm' : 'lính', tint: q.royal ? T.vàng : T.đỏ }));
  const by = { quý: [], buôn: [], thợ: [], dân: [], học: [] }; for (const d of homes) by[d.h.zone]?.push(d);
  const some = (zone, i, n) => { const l = by[zone], d = l[Math.floor(((i + 0.2) / n) * l.length) % l.length]; d.h.n++; return { x: d.x, z: d.z, dir: 0, h: d.h }; };
  const taverns = [mark('quán rượu', 0), mark('quán rượu', 1), mark('hầm rượu'), mark('quán trọ', 0), mark('quán trọ', 1)], inn = (i) => near(taverns[i % 5], (i % 3 - 1) * 1.7, 1.1 + (i % 2), [0, 6, 2][i % 3]);
  const wells = S['giếng'].filter((q) => ok(q.x, q.z)), wellOf = (p) => { const q = wells.reduce((m, q) => (Math.hypot(q.x - p.x, q.z - p.z) + (q.used ?? 0) * 25 < Math.hypot(m.x - p.x, m.z - p.z) + (m.used ?? 0) * 25 ? q : m)); q.used = (q.used ?? 0) + 1; return q; };

  // ---------------------------------------------------------------- xóm dân, phố thợ, phố buôn, phố nhà giàu
  for (const [zone, women, kids, olds, men, tints] of [['dân', 16, 13, 9, 9, POOR], ['thợ', 12, 9, 6, 12, [...POOR, ...MID]], ['buôn', 8, 7, 5, 4, MID], ['quý', 4, 4, 3, 0, RICH]]) {
    for (let i = 0; i < women; i++) { const h = some(zone, i, women), door = near(h, 1, 0.5, 0), w = wellOf(h), far = Math.hypot(w.x - h.x, w.z - h.z) > 70; add('hanna', 'bà', pick(tints), h, [[0, 'nhà'], [5.8, 'sweep', door], [7.2, far ? 'water' : 'draw_water', far ? door : w], [8.6, 'talk', near(h, -1.2, 1, 6)], [10.3, 'stir', door], [11.6, 'nhà'], [13.4, i % 2 ? 'knit' : 'sweep', door], [15.8, 'vòng:talk', around(h, 14, 3)], [17.6, 'nhà']]); }
    for (let i = 0; i < kids; i++) { const h = some(zone, i + 0.3, kids), yard = around(h, 13, 5); add(i % 2 ? 'girl' : 'boy1', i % 2 ? 'gái' : 'bé', pick(tints), h, [[0, 'nhà'], [7, 'vòng:play', yard], [11.7, 'nhà'], [13, 'vòng:play', yard], [18.3, 'nhà']], { speed: 2.4 + rnd() * 0.8 }); }
    for (let i = 0; i < olds; i++) { const h = some(zone, i + 0.6, olds), a = near(h, 1.1, 0.45, 0), f = i % 2; add(f ? 'elder_f' : 'maren', f ? 'cụbà' : 'cụ', pick(tints), h, [[0, 'nhà'], [6.6, f ? 'sweep' : 'sit', a], [9, f ? 'knit' : 'read', a], [12, 'nhà'], [14, 'doze', a], [16, 'vòng:talk', around(h, 9, 2)], [18, 'nhà']], { speed: 1 }); }
    for (let i = 0; i < men; i++) { const h = some(zone, i + 0.8, men), a = around(h, 7, 1)[0], act = ['chop', 'hammer', 'lift', 'stir'][i % 4]; add(act === 'hammer' || i % 3 === 0 ? 'garan' : 'farmer', 'thợ', pick(tints), h, [[0, 'nhà'], [6.5, act, a], [12, 'nhà'], [13.2, 'lift', a], [15.5, act, a], [18.5, i % 2 ? 'nhà' : 'talk', near(h, 1.5, 1.6, 0)], [21, 'nhà']]); }
  }
  // ---------------------------------------------------------------- chợ
  S['sạp'].forEach((a, i) => { const f = i % 3 === 1; add(f ? 'hanna' : i % 3 ? 'elder_f' : 'bram', f ? 'mua' : i % 3 ? 'cụbà' : 'bán', pick(MID), home(a, ['buôn', 'dân']), [[0, 'nhà'], [6.4, i % 3 === 2 ? 'sweep' : 'lift', a], [7.4, 'hawk', a], [12, f || i % 3 ? 'talk' : 'eat', a], [12.8, 'hawk', a], [17.8, i % 3 === 2 ? 'sweep' : 'lift', a], [18.6, 'nhà']].map((q) => (q[1] === 'lift' && f ? [q[0], 'sweep', q[2]] : q)), { jit: 0.4 }); });
  const market = [...S['chợ'], ...S['dạo chợ'], ...S['đọc tin']].filter((q) => ok(q.x, q.z));
  for (let i = 0; i < 34; i++) { const l = [at(market, i), at(market, i * 5 + 3), at(market, i * 7 + 8)].map((p) => near(p, rnd() - 0.5, rnd() * 0.6, p.dir ?? 4)), k = ['hanna', 'bram', 'hanna', 'elder_f', 'lord', 'farmer'][i % 6]; add(k, { hanna: 'mua', bram: 'bán', elder_f: 'cụbà', lord: 'tinhoa', farmer: 'phu' }[k], pick(MID), home(l[0], ['buôn', 'thợ', 'dân']), [[0, 'nhà'], [7.2 + (i % 5) * 0.7, 'vòng:talk', l], [11.7 + (i % 3) * 0.4, 'nhà'], [14 + (i % 4) * 0.5, 'vòng:talk', [...l].reverse()], [18 + (i % 4) * 0.5, 'nhà']]); }
  { const a = { x: -4, z: 97, dir: 0 }, b = { x: 3, z: 36, dir: 0 }, c = { x: 3, z: 136, dir: 0 }; add('bram', 'rao', T.đỏ, home(a, ['buôn']), [[0, 'nhà'], [8, 'vòng:hawk', [a, b, c]], [12, 'nhà'], [15, 'vòng:hawk', [c, a, b]], [18.5, 'nhà']]); }
  // ---------------------------------------------------------------- Quảng Trường Mặt Trời: người dạo, nghị sĩ, giáo sĩ, khách nhà hát
  const plaza = [...S['dạo giữa'], ...S['ghế']].filter((q) => ok(q.x, q.z));
  for (let i = 0; i < 30; i++) { const l = [at(plaza, i), at(plaza, i * 5 + 2), at(plaza, i * 3 + 7)].map((p) => near(p, rnd() * 2 - 1, rnd() * 1.6 - 0.8, p.dir ?? Math.floor(rnd() * 8))), k = ['lord', 'hanna', 'bram', 'hanna', 'boy1', 'elder_f', 'lord', 'girl', 'maren', 'ranger'][i % 10]; add(k, { lord: 'tinhoa', hanna: i % 4 === 1 ? 'quýbà' : 'mua', bram: 'bán', boy1: 'bé', girl: 'gái', elder_f: 'cụbà', maren: 'cụ', ranger: 'phu' }[k], pick(i % 3 ? MID : RICH), home(l[0], ['quý', 'buôn', 'thợ']), [[0, 'nhà'], [7.4 + (i % 5) * 0.5, `vòng:${/boy|girl/.test(k) ? 'play' : 'talk'}`, l], [12 + (i % 3) * 0.3, 'nhà'], [14 + (i % 4) * 0.4, `vòng:${/boy|girl/.test(k) ? 'play' : 'talk'}`, [...l].reverse()], [18.4 + (i % 4) * 0.5, 'nhà']]); }
  const spread = [['nghị viện', 8, 'lord', 'nghịsĩ', 8.5, 17, ['quý']], ['đại thánh đường', 8, 'aldous', 'tu', 5.4, 19, ['buôn', 'quý']], ['quốc khố', 4, 'bram', 'bán', 8.5, 16.5, ['buôn']], ['nhà hát', 7, 'lord', 'tinhoa', 18, 22.3, ['quý']], ['nhà tắm', 5, 'bram', 'bán', 15, 20.5, ['buôn']], ['phòng thương mại', 4, 'bram', 'bán', 8, 17, ['buôn']], ['tế bần', 4, 'maren', 'cụ', 10, 14, ['dân']], ['xưởng giáp', 3, 'garan', 'thợ', 6.3, 18, ['thợ', 'dân']]];
  for (const [id, n, sheet, talk, h0, h1, zones] of spread) for (let i = 0; i < n; i++) {
    const d = mark(id), a = near(d, (i - (n - 1) / 2) * 1.8, 1.8 + (i % 2) * 1.2, i % 2 ? 4 : 0), b = near(d, ((i * 3) % n - n / 2) * 2.4, 4.4, 0), w = i % 2 && /tinhoa|bán/.test(talk), act = id === 'xưởng giáp' ? ['hammer', 'stir', 'lift'][i % 3] : 'vòng:talk';
    add(w ? 'hanna' : sheet, w ? 'quýbà' : talk, talk === 'tu' ? T.trắng : talk === 'nghịsĩ' ? pick([T.đỏ, T.vàng, T.tím]) : pick(MID), home(d, zones), [[0, 'nhà'], [h0, act, act[0] === 'v' ? [a, b] : a], ...(h0 < 11 && h1 > 15 ? [[12, 'nhà'], [13.2, act, act[0] === 'v' ? [b, a] : a]] : []), [h1, 'nhà']]);
  }
  for (let i = 0; i < 14; i++) { const a = inn(i); add(i % 3 ? 'farmer' : 'bram', 'say', pick([...POOR, ...MID]), home(a, ['dân', 'thợ', 'buôn']), [[0, 'nhà'], [16.8 + (i % 4) * 0.4, i % 2 ? 'talk' : 'eat', a], [20, i % 2 ? 'eat' : 'wave', a], [22.8, 'nhà']]); }
  for (let i = 0; i < 10; i++) { const h = some(i % 2 ? 'buôn' : 'thợ', i, 10), l = around(h, 24, 3); add('farmer', 'phu', pick(POOR), h, [[0, 'nhà'], [6, 'vòng:lift', l], [12, 'nhà'], [13.2, 'vòng:lift', [...l].reverse()], [18, 'nhà']], { load: i % 5, from: 0 }); }
  // người thắp đèn
  for (const c of [[0, 60], [-100, 0], [110, 0], [0, 180], [112, 90], [-104, -110], [104, -110]]) { const l = [...plan.lamps].filter(([x, z]) => ok(x - 0.7, z + 0.5) && side(x, z) === side(...c)).sort((p, q) => Math.hypot(p[0] - c[0], p[1] - c[1]) - Math.hypot(q[0] - c[0], q[1] - c[1])).slice(0, 7).map(([x, z]) => ({ x: x - 0.7, z: z + 0.5, dir: 6 })); if (l.length) add('farmer', 'phu', T.vàng, home(l[0], null), [[0, 'nhà'], [5, 'vòng:lamp', l], [6.8, 'nhà'], [17, 'vòng:lamp', l], [20, 'nhà']], { jit: 0.4 }); }

  // ---------------------------------------------------------------- Học Thành Veritas
  const walk = S['dạo học'].filter((q) => ok(q.x, q.z)), read = [...S['đọc sách'], ...S['ghế sách']], lib = mark('archivum'), dorms = [0, 1, 2].map((n) => mark('ký túc xá', n)), scholar = () => pick([T.chàm, T.lam, T.ngọc, T.tím]);
  S['nghe giảng'].forEach((a, i) => add(i % 2 ? 'mage' : 'ranger', 'trò', scholar(), { ...dorms[i % 3], dir: 0 }, [[0, 'nhà'], [8, 'idle', a], [11.6, 'nhà'], [14, 'idle', a], [16.6, 'vòng:', [at(walk, i), at(walk, i + 4)]], [19, 'nhà']], { jit: 0.3 }));
  add('aldous', 'giả', T.lam, { ...mark('học viện'), dir: 0 }, [[0, 'nhà'], [7.8, 'talk', near(S['giảng'][0], 0, 0, 4)], [11.8, 'nhà'], [13.8, 'talk', near(S['giảng'][0], 0, 0, 4)], [16.8, 'nhà']], { jit: 0.1 });
  for (let i = 0; i < 26; i++) { const l = [at(walk, i), at(walk, i * 3 + 1), at(walk, i * 5 + 4)].map((p) => near(p, rnd() * 2 - 1, rnd() * 1.4 - 0.7, Math.floor(rnd() * 8))), k = ['mage', 'aldous', 'ranger', 'hanna', 'mage', 'maren'][i % 6], young = i % 6 === 2 || i % 6 === 3 || i % 6 === 4; add(k, young ? 'trò' : 'giả', scholar(), young ? { ...dorms[i % 3], dir: 0 } : home(l[0], ['học']), [[0, 'nhà'], [7.2 + (i % 4) * 0.4, k === 'hanna' || k === 'maren' ? 'vòng:read' : 'vòng:', l], [12, 'nhà'], [13.4 + (i % 3) * 0.4, k === 'hanna' || k === 'maren' ? 'vòng:read' : 'vòng:', [...l].reverse()], [18 + (i % 5) * 0.6, 'nhà']]); }
  read.forEach((q, i) => { const a = near(q, 0, 0, 0); add(i % 2 ? 'hanna' : 'maren', i % 2 ? 'trò' : 'giả', scholar(), home(a, ['học']), [[0, 'nhà'], [8, 'read', a], [12, 'nhà'], [13.4, 'read', a], [17.6, 'nhà']], { jit: 0.5 }); });
  for (let i = 0; i < 4; i++) { const a = near(lib, (i - 1.5) * 2.6, 2.2 + (i % 2), i % 2 ? 4 : 0), b = near(mark('nhà in'), i - 1.5, 1.4, 0); add(i % 2 ? 'elder_f' : 'maren', 'thủthư', T.nâu, { ...lib, dir: 0 }, [[0, 'nhà'], [7, i % 2 ? 'sweep' : 'read', a], [12, 'nhà'], [13.4, 'vòng:' + (i % 2 ? 'sweep' : 'read'), [a, b]], [19, 'nhà']]); }
  for (let i = 0; i < 5; i++) { const d = mark(i % 2 ? 'đài thiên văn' : 'tháp pháp sư'), a = near(d, (i - 2) * 1.3, 1.6 + (i % 2), i % 2 ? 0 : 6); add('mage', 'pháp', pick([T.tím, T.chàm]), { ...d, dir: 0 }, i % 2 ? [[0, 'idle', a], [4.5, 'nhà'], [17.5, 'vòng:', [a, at(walk, i)]], [21, 'idle', a]] : [[0, 'nhà'], [8, 'vòng:', [a, at(walk, i * 2)]], [12, 'nhà'], [14, 'idle', a], [21, 'nhà']]); }
  for (let i = 0; i < 3; i++) { const d = mark('nhà kính'), a = near(d, (i - 1) * 2.4, 1.3, 4); add('hanna', 'trò', T.rêu, { ...dorms[i], dir: 0 }, [[0, 'nhà'], [6.6, 'water', a], [11.8, 'nhà'], [14, 'hoe', a], [17, 'nhà']]); }
  { const p = near(mark('đình elf'), 2, 1, 6); add('girl', 'gái', T.ngọc, { ...dorms[1], dir: 0 }, [[0, 'nhà'], [6, 'vòng:play', around(p, 7, 4)], [11.5, 'nhà'], [15, 'vòng:play', around(p, 8, 4)], [18, 'nhà']]); add('elder_f', 'giả', T.trắng, { ...dorms[1], dir: 0 }, [[0, 'nhà'], [5.8, 'sweep', p], [9, 'nhà'], [16, 'pray', p], [18.4, 'nhà']]); }
  S['bán sách'].forEach((a, i) => add('bram', 'bán', pick(MID), home(a, ['buôn']), [[0, 'nhà'], [7.5, i % 2 ? 'read' : 'hawk', near(a, 0, 0, 0)], [12, 'nhà'], [13, 'hawk', near(a, 0, 0, 0)], [18, 'nhà']]));

  // ---------------------------------------------------------------- Hoàng Thành
  const court = S['dạo trong'].filter((p) => ok(p.x, p.z)), manors = plan.marks.filter((h) => h.id.startsWith('dinh thự')).map((h) => doorOf(h)), pal = mark('cung mặt trời');
  for (let i = 0; i < 16; i++) { const d = manors[i % manors.length], l = [at(court, i), at(court, i * 3 + 1), at(court, i * 5 + 2)], lady = i % 2; add(lady ? 'hanna' : 'lord', lady ? 'quýbà' : 'tinhoa', pick(RICH), { ...d, dir: 0 }, [[0, 'nhà'], [9, 'vòng:' + (lady ? 'talk' : ''), l], [12, 'nhà'], [14.5, 'vòng:' + (lady ? 'talk' : ''), [...l].reverse()], [19, i % 3 ? 'nhà' : 'vòng:', l], [22.5, 'nhà']], { speed: 1.15 }); }
  for (let i = 0; i < 9; i++) { const d = i < 6 ? manors[i % manors.length] : pal, a = i % 2 ? near(d, 1.8, 1.2, 0) : at(court, i * 2), b = i % 2 ? near(d, -1.8, 1.4, 0) : at(court, i * 2 + 5); add(i % 3 ? 'hanna' : 'farmer', 'hầu', T.than, { ...d, dir: 0 }, [[0, 'nhà'], [5.3, 'vòng:' + (i % 3 && i % 2 ? 'sweep' : i % 3 ? 'water' : 'hoe'), [a, b]], [11.5, 'nhà'], [13, 'vòng:sweep', [b, a]], [18, 'nhà']]); }
  { const a = { x: 0, z: -114, dir: 0 }, b = { x: 0, z: -92, dir: 0 }, c = { x: 0, z: -131, dir: 0 }, sch = (dx, dz) => [[0, 'nhà'], [8.8, 'vòng:', [near(c, dx, dz, 0), near(a, dx, dz, 0)]], [11.6, 'nhà'], [16, 'vòng:', [near(a, dx, dz, 0), near(b, dx, dz, 0), near(c, dx, dz, 0)]], [18, 'nhà']];
    add('lord', 'vua', T.vàng, { ...pal, dir: 0 }, sch(0, 0), { jit: 0, speed: 1.2, crown: 1 }); for (const e of [-1, 1]) add('guard', 'ngựlâm', T.vàng, { ...pal, dir: 0 }, sch(e * 1.5, -0.9), { jit: 0, speed: 1.2 }); }

  // ---------------------------------------------------------------- Thiết Vệ: tập luyện, chuồng ngựa
  const camp = [mark('trại lính', 0), mark('trại lính', 1), mark('thiết vệ')], drill = (a, i, act) => add('guard', 'tân', T.xám, { ...camp[i % 3], dir: 0 }, [[0, 'nhà'], [6.4, act, a], [11.6, 'nhà'], [13.6, act, a], [17.4, 'nhà']], { jit: 0.1 });
  S['tập kiếm'].filter((q) => ok(q.x, q.z)).forEach((q, i) => { const b = { x: q.x, z: q.z + 1.7, dir: 4 }; drill([q, b], i, 'vòng:'); }); S['tập bắn'].filter((q) => ok(q.x, q.z)).forEach((q, i) => drill(q, i, 'idle')); S['hàng quân'].filter((q) => ok(q.x, q.z)).forEach((q, i) => drill(q, i, 'idle'));
  { const q = near(S['đội trưởng'][0], 0, 0, 4); add('garan', 'tướng', T.đỏ, { ...camp[2], dir: 0 }, [[0, 'nhà'], [6.3, 'talk', q], [11.7, 'nhà'], [13.5, 'talk', q], [17.5, 'nhà']], { jit: 0.1 }); }
  for (let i = 0; i < 4; i++) { const d = mark('chuồng ngựa', i % 2); add('farmer', 'ngựa', pick(POOR), home(d, ['dân', 'thợ']), [[0, 'nhà'], [5.5, 'vòng:' + ['sweep', 'lift'][i % 2], [near(d, 2, 2, 4), near(d, -2, 2.4, 2)]], [12, 'nhà'], [13, 'vòng:stir', [near(d, -1, 2, 4), near(d, 3, 3, 0)]], [19, 'nhà']]); }
  // ruộng ngoài thành
  S['ruộng'].forEach((q, i) => { const a = near(q, 0, 0, 6), b = near(q, 3, 7, 2); add(i % 3 === 2 ? 'hanna' : 'farmer', 'nông', pick(POOR), home({ x: q.x * 0.85, z: 0 }, ['dân', 'thợ', 'buôn']), [[0, 'nhà'], [5.8, 'vòng:hoe', [a, b]], [12, 'eat', a], [13, 'vòng:hoe', [b, a]], [17, 'nhà']]); });

  // ---------------------------------------------------------------- lính: gác cổng hai ca, tuần đường, tuần mặt thành
  const posts = [];
  for (const g of plan.gates) { const [dx, dz] = DIRS[g.g]; for (const e of [-1, 1]) { const q = e * (GATE.pass - 0.7), out = GATE.deep / 2 + 1.1; posts.push([{ x: g.x + dx * out + (dx ? 0 : q), z: g.z + dz * out + (dz ? 0 : q), dir: { N: 4, E: 6, S: 0, W: 2 }[g.g] }, g.r === 1]); } }
  const front = (id, w, n = 0, royal = false) => { const d = mark(id, n); for (const e of [-1, 1]) posts.push([near(d, e * w, 0.7, 0), royal]); };
  front('cung mặt trời', 2.6, 0, true); front('cung mặt trời', 8.4, 0, true); front('nghị viện', 2.4); front('quốc khố', 2.2); front('cấm vệ', 1.8, 0, true); front('thiết vệ', 1.8); for (const q of S['gác hầm']) posts.push([near(q, 0, 0, 0), false]); for (const e of [-1, 1]) posts.push([{ x: e * 4.2, z: 154.3, dir: 0 }, false]);
  for (const [p, royal] of posts) for (const night of [0, 1]) {
    const b = royal ? mark('cấm vệ') : [...camp, mark('trại lính', 2), ...homes.filter((d) => d.h.n < 1)].reduce((m, q) => (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(m.x - p.x, m.z - p.z) ? q : m)); if (b.h) b.h.n++;
    add('guard', royal ? 'ngựlâm' : 'lính', royal ? T.vàng : T.đỏ, { x: b.x, z: b.z, dir: 0 }, night ? [[0, 'idle', p], [6, 'nhà'], [18, 'idle', p]] : [[0, 'nhà'], [6, 'idle', p], [18, 'nhà']], { jit: 0.15, guard: 1 });
  }
  const inner = (r, d) => { const { cx, cz, a, b, c } = RINGS[r], A = a + d, B = b + d, C = c + d * (2 - Math.SQRT2); return [[A - C, -B], [A, -B + C], [A, B - C], [A - C, B], [-A + C, B], [-A, B - C], [-A, -B + C], [-A + C, -B]].map(([x, z]) => [cx + x, cz + z]); }, ring = RINGS[0].V.map(([x, z]) => { const l = Math.hypot(x, z), k = 1 - 7.9 / l; return [x * k, z * k]; });
  patrol(ring, true, [{ f: 0.06 }, { f: 0.4 }, { f: 0.73, dir: -1 }, { f: 0.2, hours: [18, 6] }, { f: 0.56, hours: [18, 6], dir: -1 }]);
  patrol(inner(1, -6.4), true, [{ f: 0.2, royal: 1 }, { f: 0.7, royal: 1, dir: -1 }]); patrol(inner(2, -6.2), true, [{ f: 0.3 }, { f: 0.8, hours: [18, 6], dir: -1 }]);
  patrol([[2.4, 212], [2.4, 112], [5.4, 109], [5.4, 101], [2.4, 98], [2.4, 36]], false, [{ f: 0.3 }, { f: 0.8 }]); for (const e of [-1, 1]) { patrol([[e * 186, 2.4], [e * 36, 2.4]], false, [{ f: 0.4 }]); patrol([[e * 104, -170], [e * 104, -12]], false, [{ f: 0.6 }]); }
  plan.wallPaths.forEach(({ pts, y }, r) => patrol(pts, true, Array.from({ length: [9, 4, 3][r] }, (_, i) => ({ f: (i + 0.3) / [9, 4, 3][r], dir: i % 2 ? 1 : -1, pair: 1, y, royal: r === 1 }))));

  // ---------------------------------------------------------------- chó, mèo, gà
  for (const [x, z] of [[-10, 104], [-70, 60], [60, 160], [130, -80], [-120, -120]]) beast('dog1', { x, z }, 12, 1, 2);
  for (const [x, z] of [[104, 82], [120, 62], [-60, 40], [50, -50], [84, 72], [-24, -90], [40, 150]]) beast('cat', { x, z }, 8, 1, 1.3);
  for (const i of [2, 9, 17]) beast(i % 2 ? 'chick_w' : 'chick_b', by['dân'][i % by['dân'].length], 5, 3, 0.9);
  return P;
}
