// Dân trấn Dawnlight: người ở lại, lính gác giữ cổng, vài lái buôn cố bám và lũ trẻ chưa biết thời thịnh. Lịch: [giờ, việc, chỗ].
import { MID, POOR, RICH, T, castKit } from '../city/cast.js';
import { A, B, DIRS } from './plan.js';

export const TALK = {
  buôn: { who: 'Thương nhân', bark: ['Bớt nữa thì tôi lỗ mất.', 'Cả tuần mới có một đoàn xe…', 'Mua gì đi, giúp nhau với!'], say: ['Hồi trước chỗ này không chen nổi một bàn chân. Lụa Elf một bên, thép Dwarf một bên, vàng của người ở giữa. Giờ cậu nhìn xem, còn mấy sạp?', 'Khaz-Rûn khoá quặng, Sylvalen khép rừng. Trấn này sống bằng con đường, mà đường thì chẳng còn ai đi.'] },
  mua: { who: 'Người phụ nữ', bark: ['Bánh lại lên giá rồi.', 'Nhà bên cạnh cũng dọn đi rồi.', 'Về trước khi tối thôi.'], say: ['Dãy nhà này mười căn thì năm căn đóng ván. Ban đêm gió lùa qua nghe như có người thở dài.', 'Chồng tôi vẫn bảo sang năm đường lại thông. Năm nào anh ấy cũng nói thế.'] },
  cụ: { who: 'Ông cụ', bark: ['Đài phun này từng phun cả rượu vang…', 'Ba ngả gặp nhau, nay còn một ngả.'], say: ['Ba bức tượng ngoài quảng trường là ba người đã ký hiệp ước mở chợ. Cánh tay nâng đèn của tượng Elf gãy từ cái đêm hai tộc trở mặt. Cây đèn vẫn nằm dưới bể, chẳng ai buồn gắn lại.', 'Nhà hát kia, ta từng thấy Elf với Dwarf ngồi chung một hàng ghế mà cười. Kể ra bọn trẻ không đứa nào tin.'] },
  cụbà: { who: 'Bà cụ', bark: ['Đan thêm cái nữa rồi nghỉ.', 'Trời lạnh, củi lại đắt.'], say: ['Dinh thự trên thềm bắc trống gần hết. Chủ nhà đi trong đêm, để lại cả chăn màn. Chúng ta chẳng ai dám vào lấy.'] },
  bé: { who: 'Cậu bé', bark: ['Đố dám vào nhà hoang!', 'Tớ thấy ma trong nhà hát!', 'Ai chạy tới rào trước nào!'], say: ['Em nhặt được đồng tiền vàng dưới đáy đài phun nhé! Mà mẹ bắt nộp mua bột mì rồi.'] },
  gái: { bark: ['Trốn trong xe gãy ấy!', 'Cho mình chơi với!', 'Hì hì!'] },
  thợ: { who: 'Thợ thủ công', bark: ['Vá được mái nào hay mái ấy.', 'Gỗ rào mục thêm ba cọc nữa.', 'Đưa tôi cái búa!'], say: ['Rào gỗ này năm nào cũng phải thay cọc. Hồi giàu người ta tính xây tường đá, tiền gom đủ rồi thì đường buôn đứt.', 'Tôi dỡ nhà hoang lấy ván vá nhà có người. Buồn, nhưng trấn còn thở được là nhờ vậy.'] },
  phu: { who: 'Phu khuân vác', bark: ['Kho rỗng, lưng nhẹ, bụng cũng nhẹ.', 'Hôm nay có chuyến nào không?'], say: ['Hai kho lớn bên khu tây, mỗi kho từng chất tới nóc. Giờ một kho là đủ cho cả trấn, kho kia để chuột ở.'] },
  ngựa: { who: 'Người khuân vác', bark: ['Ngoan nào, ăn đi.', 'Còn đúng hai con ngựa thôi.'], say: ['Trạm này từng thay hơn trăm ngựa một ngày. Bây giờ tôi thuộc tên từng con, vì có mấy con đâu.'] },
  lính: { who: 'Lính gác', bark: ['Đứng lại, đi đâu?', 'Người lạ thì đi giữa đường.', 'Đêm qua có gì ngoài rừng.'], say: ['Cổng Sylvalen mới gỡ ván mở lại. Xe thì chẳng thấy, mà lính gác vẫn phải đủ bốn phía.', 'Trấn này đóng cửa sớm. Sau khi tối trời, ai còn lang thang ngoài đường là bị hỏi giấy.', 'Lên được mặt rào thì thấy đường phía bắc về Peacehaven. Dạo này chỉ có sương đi trên đó.'] },
  gác: { who: 'Lính gác cổng', bark: ['Có giấy mới được vào.', 'Đứng xa cổng ra.', 'Lệnh của thị trưởng, miễn hỏi.'], say: ['Muốn vào trấn phải có giấy thông hành. Giấy chỉ cấp cho người được Vua Caelor của Sylvalen viết thư giới thiệu.'] },
  say: { who: 'Phu khuân vác', bark: ['Hức… uống cho đường mau thông!', 'Rượu Dwarf thật cơ… hức… hết từ lâu rồi.'], say: ['Quán này trước tên là Bánh Xe Vàng… hức… giờ gọi Bánh Xe Gãy cho nó đúng.'] },
  tu: { who: 'Giáo sĩ Soren', bark: ['Cầu cho đường lại thông.', 'Chuông sắp điểm rồi.'], say: ['Người ta đến nhà nguyện nhiều hơn hồi giàu có. Âu cũng là một điều lành giữa chuyện buồn.'] },
  quý: { who: 'Quý ông', bark: ['Mái dột ngay trên bàn tiệc.', 'Bán bộ thìa bạc cuối cùng rồi.', 'Dẫu sao ta vẫn là nhà buôn lớn.'], say: ['Nhà ta từng cho vua vay tiền. Giờ ta thắp một ngọn nến cho mười hai phòng. Nhưng áo thì vẫn phải là phẳng.', 'Ngân hàng đóng cửa trong một đêm. Sáng ra chỉ còn cái khoá, còn vàng thì đã theo xe về phương nam.'] },
  quýbà: { who: 'Quý bà', bark: ['Lụa này may từ hồi chợ còn Elf.', 'Vườn không người tỉa nữa.'], say: ['Tối nào ta cũng mở cửa sổ nhìn xuống quảng trường, đợi đèn lồng sáng kín như xưa. Nay đếm được mười hai ngọn.'] },
  giả: { who: 'Học giả', bark: ['Sổ thuế năm nay mỏng quá.', 'Con số này không thể đúng…'], say: ['Ở Toà Thị Chính còn giữ đủ sổ sách ba đời. Lãi cao nhất là năm Dwarf và Elf cùng ký hiệp ước, từ đó trở đi chỉ có xuống.'] },
  khách: { who: 'Lữ khách', bark: ['Trấn gì mà vắng thế.', 'Trọ Ba Ngả còn phòng, còn nhiều là khác.'], say: ['Tôi đi từ Bến Cảng lên Aurelia. Muốn nghe chuyện cũ thì tối ghé Quán Trọ Ba Ngả, các cụ kể hay lắm.'] },
};

export function makePeople(plan, world, doorOf) {
  const cast = castKit(plan, world, doorOf, { seed: 611 }), { P, S, rnd, pick, ok, homes, mark, home, near, around, add, at, beast } = cast;
  const by = (...z) => homes.filter((d) => z.includes(d.h.zone)), some = (l, i, n) => { const d = l[Math.floor(((i + 0.3) / n) * l.length) % l.length]; d.h.n++; return { x: d.x, z: d.z, dir: 0, h: d.h }; };
  const inn = mark('trọ'), pub = mark('quán rượu'), sip = (i) => near(i % 2 ? inn : pub, ((i >> 1) % 4 - 1.5) * 1.6, 1.1 + (i % 3) * 0.7, [0, 6, 2, 4][i % 4]), wells = S['giếng'];
  const well = (p) => { const q = wells.reduce((m, q) => (Math.hypot(q.x - p.x, q.z - p.z) + (q.used ?? 0) * 18 < Math.hypot(m.x - p.x, m.z - p.z) + (m.used ?? 0) * 18 ? q : m)); q.used = (q.used ?? 0) + 1; return q; };

  // ---------------------------------------------------------------- quảng trường
  S['sạp'].forEach((a, i) => { const f = i % 2; add(f ? 'hanna' : 'bram', 'buôn', pick(MID), home(a), [[0, 'nhà'], [6.8, 'lift', a], [7.8, 'hawk', a], [12, 'eat', a], [13, i % 3 ? 'hawk' : 'doze', a], [17, 'sweep', a], [17.8, 'nhà']], { jit: 0.4 }); const b = at(S['chợ'], i); add(f ? 'elder_f' : 'hanna', f ? 'cụbà' : 'mua', pick(POOR), home(b), [[0, 'nhà'], [8 + i * 0.5, 'talk', b], [11, 'nhà'], [15 + i * 0.3, 'vòng:talk', [b, at(S['dạo'], i)]], [17.6, 'nhà']]); });
  for (let i = 0; i < 12; i++) { const l = [at(S['dạo'], i), at(S['chợ'], i * 3 + 1), at(S['dạo'], i * 5 + 2), at(S['ghế'], i)].map((p) => near(p, rnd() - 0.5, rnd() * 0.5, p.dir ?? 4)), k = ['hanna', 'farmer', 'elder_f', 'ranger', 'bram', 'hanna'][i % 6]; add(k, { hanna: 'mua', farmer: 'phu', elder_f: 'cụbà', ranger: 'khách', bram: 'buôn' }[k], pick(i % 3 ? POOR : MID), home(l[0]), [[0, 'nhà'], [7.5 + (i % 5) * 0.6, 'vòng:talk', l], [12, 'nhà'], [14 + (i % 4) * 0.4, 'vòng:', [...l].reverse()], [17.8 + (i % 3) * 0.4, 'nhà']]); }
  S['ghế'].forEach((a, i) => { const f = i % 2; add(f ? 'elder_f' : 'maren', f ? 'cụbà' : 'cụ', pick(POOR), home(a), [[0, 'nhà'], [8 + i * 0.3, 'sit', a], [11.5, 'nhà'], [14, f ? 'knit' : 'sit', a], [17.4, 'nhà']], { speed: 1 }); });
  { const a = S['tin'][0]; for (const [i, k] of ['farmer', 'ranger', 'bram'].entries()) add(k, ['phu', 'khách', 'buôn'][i], pick(MID), home(a), [[0, 'nhà'], [7.2 + i, k === 'farmer' ? 'read' : 'idle', near(a, i - 1, 0.3 * i, 4)], [11 + i * 0.3, 'nhà'], [15 + i * 0.5, 'idle', near(a, 1 - i, 0.4, 4)], [17.5, 'nhà']]); }

  // ---------------------------------------------------------------- dân trong các xóm
  for (const [z, women, kids, olds, men] of [['nam', 6, 5, 3, 5], ['đông', 5, 4, 3, 6], ['tây', 2, 2, 1, 3], ['bắc', 2, 1, 1, 1], ['tâm', 4, 3, 2, 3]]) {
    const l = by(z);
    if (!l.length) continue;
    for (let i = 0; i < women; i++) { const h = some(l, i, women), d = near(h, 1, 0.5, 0), w = well(h); add('hanna', 'mua', pick(POOR), h, [[0, 'nhà'], [5.9, 'sweep', d], [7.2, 'draw_water', w], [8.6, 'talk', near(h, -1.2, 1, 6)], [10.2, 'stir', d], [11.6, 'nhà'], [13.4, i % 2 ? 'knit' : 'hoe', d], [15.8, 'vòng:talk', around(h, 14, 3)], [17.6, 'nhà']]); }
    for (let i = 0; i < kids; i++) { const h = some(l, i + 0.3, kids), y = around(h, 13, 5); add(i % 2 ? 'girl' : 'boy1', i % 2 ? 'gái' : 'bé', pick(POOR), h, [[0, 'nhà'], [7.4, 'vòng:play', y], [11.7, 'nhà'], [13, 'vòng:play', y], [17.8, 'nhà']], { speed: 2.5 + rnd() * 0.6 }); }
    for (let i = 0; i < olds; i++) { const h = some(l, i + 0.6, olds), a = near(h, 1.1, 0.45, 0), f = i % 2; add(f ? 'elder_f' : 'maren', f ? 'cụbà' : 'cụ', pick(POOR), h, [[0, 'nhà'], [6.8, f ? 'sweep' : 'sit', a], [9, f ? 'knit' : 'read', a], [12, 'nhà'], [14, 'doze', a], [16, 'vòng:talk', around(h, 9, 2)], [17.8, 'nhà']], { speed: 1 }); }
    for (let i = 0; i < men; i++) { const h = some(l, i + 0.8, men), a = around(h, 7, 1)[0], act = ['chop', 'hammer', 'hoe', 'stir'][i % 4], g = act === 'hammer' || (act !== 'hoe' && i % 3 === 0); add(g ? 'garan' : 'farmer', 'thợ', pick(POOR), h, [[0, 'nhà'], [6.5, act, a], [12, 'nhà'], [13.2, act, a], [18, i % 2 ? 'nhà' : 'talk', i % 2 ? null : sip(i)], [21.5, 'nhà']]); }
  }
  // nhà buôn sa sút trên thềm bắc
  by('thềm').forEach((d, i) => { const l = [around(d, 9, 1)[0], at(S['dạo'], i * 2), around(d, 12, 1)[0]]; for (const f of [0, 1]) add(f ? 'hanna' : 'lord', f ? 'quýbà' : 'quý', pick(RICH), { ...d, dir: 0 }, [[0, 'nhà'], [9.3 + f * 0.1, 'vòng:' + (f ? 'talk' : ''), l], [12, 'nhà'], [15.2, 'vòng:', [...l].reverse()], [18, 'nhà']], { speed: 1.15 }); add('hanna', 'mua', T.than, { ...d, dir: 0 }, [[0, 'nhà'], [5.6, 'sweep', near(d, 1.6, 0.9, 0)], [9, 'nhà'], [13.5, 'water', near(d, -1.8, 1.4, 0)], [16, 'nhà']]); });

  // ---------------------------------------------------------------- nơi làm việc
  for (const [id, n, sheet, talk, acts, h1] of [['lò rèn', 3, 'garan', 'thợ', ['hammer', 'stir', 'lift'], 18], ['chuồng ngựa', 3, 'farmer', 'ngựa', ['sweep', 'lift', 'stir'], 18.5], ['toà thị chính', 4, 'aldous', 'giả', ['vòng:'], 16.8], ['nhà nguyện', 3, 'aldous', 'tu', ['vòng:'], 18.6], ['trọ', 3, 'hanna', 'mua', ['sweep', 'stir', 'talk'], 21.5], ['quán rượu', 2, 'bram', 'buôn', ['talk', 'lift'], 22]]) for (let i = 0; i < n; i++) {
    const d = mark(id), a = near(d, (i - (n - 1) / 2) * 1.9, 1.4 + (i % 2), i % 2 ? 4 : 0), b = near(d, ((i * 3) % n - n / 2) * 2, 3.4, 0), act = acts[i % acts.length], go = act[0] === 'v' ? [a, b] : a;
    add(sheet, talk, talk === 'tu' ? T.trắng : talk === 'giả' ? T.nâu : pick(MID), home(d), [[0, 'nhà'], [6.6 + i * 0.3, act, go], [12, 'nhà'], [13.2, act, go], [h1, 'nhà']]);
  }
  S['bãi'].forEach((a, i) => add(i % 2 ? 'garan' : 'farmer', i % 2 ? 'thợ' : 'phu', pick(POOR), home(a), [[0, 'nhà'], [6.6, i % 2 ? 'hammer' : 'sit', a], [10, 'talk', near(a, 1, 0.6, 6)], [12, 'nhà'], [13.5, i % 2 ? 'hammer' : 'doze', a], [17.6, 'talk', sip(i)], [21, 'nhà']]));
  for (let i = 0; i < 6; i++) { const a = at(S.kho, i), b = at([...S['sạp'], ...S['bãi']], i * 2); add('farmer', 'phu', pick(POOR), home(a), [[0, 'nhà'], [6.2, 'vòng:lift', [near(a, i * 0.4 - 1, 0.4, 4), near(b, 1.2, 0.4, b.dir)]], [12, 'nhà'], [13.3, 'vòng:lift', [near(b, 1.2, 0.4, b.dir), a]], [17.8, 'talk', sip(i + 2)], [21.6, 'nhà']], { load: i % 5 }); }
  for (let i = 0; i < 10; i++) { const a = sip(i); add(['farmer', 'maren', 'bram', 'ranger'][i % 4], ['say', 'cụ', 'buôn', 'khách'][i % 4], pick(POOR), home(a), [[0, 'nhà'], [9 + (i % 3), 'vòng:', around(a, 18, 3)], [12, 'nhà'], [16.8 + (i % 4) * 0.4, i % 4 < 3 && i % 2 === 0 ? 'eat' : 'talk', a], [22.3 + (i % 3) * 0.4, 'nhà']].map((q) => (['ranger'].includes(['farmer', 'maren', 'bram', 'ranger'][i % 4]) && q[1] !== 'nhà' ? [q[0], q[1][0] === 'v' ? 'vòng:' : 'idle', q[2]] : q))); }
  S['ruộng'].forEach((a, i) => { if (i % 2 || !ok(a.x, a.z)) return; const b = at(S['ruộng'], i + 1); add(i % 4 ? 'hanna' : 'farmer', i % 4 ? 'mua' : 'phu', pick(POOR), home({ x: 70, z: 0 }), [[0, 'nhà'], [6, 'vòng:hoe', [a, b]], [11.8, 'nhà'], [13.2, 'vòng:hoe', [b, a]], [17, 'nhà']]); });
  // người thắp đèn đi một vòng lúc chạng vạng
  for (const c of [[0, 0], [-60, 5], [60, 5], [0, 50]]) { const l = plan.lamps.filter(([x, z, , , , wall]) => !wall && ok(x - 0.7, z + 0.5)).sort((p, q) => Math.hypot(p[0] - c[0], p[1] - c[1]) - Math.hypot(q[0] - c[0], q[1] - c[1])).slice(0, 6).map(([x, z]) => ({ x: x - 0.7, z: z + 0.5, dir: 6 })); if (l.length) add('farmer', 'phu', T.vàng, home(l[0]), [[0, 'nhà'], [17.3, 'vòng:lamp', l], [20, 'nhà']]); }

  // ---------------------------------------------------------------- lính: gác đồn và Toà Thị Chính hai ca, tuần đường và tuần mặt rào; mỗi cổng hai người đứng suốt ngày đêm (map/townsite.js cho họ chắn lối khi Kael chưa có giấy)
  const post = [], hq = mark('đồn vệ binh');
  for (const g of plan.gates) for (const e of [-1, 1]) { const [dx, dz] = DIRS[g.g], p = { x: g.x + dx * 3 + (dx ? 0 : e * 2.05), z: g.z + dz * 3 + (dz ? 0 : e * 2.05), dir: { N: 4, E: 6, S: 0, W: 2 }[g.g] }; add('guard', 'gác', T.nâu, p, [[0, 'idle', p]], { guard: 1, gate: { g, e, p } }); }
  for (const e of [-1, 1]) post.push([near(hq, e * 1.8, 0.7, 0), 'lính'], [near(mark('toà thị chính'), e * 2.4, 0.7, 0), 'lính']);
  for (const [p, talk] of post) for (const night of [0, 1]) { const b = [hq, ...homes.filter((d) => d.h.n < 2)].reduce((m, q) => (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(m.x - p.x, m.z - p.z) ? q : m)); if (b.h) b.h.n++; add('guard', talk, T.nâu, { x: b.x, z: b.z, dir: 0 }, night ? [[0, 'idle', p], [6, 'nhà'], [18, 'idle', p]] : [[0, 'nhà'], [6, 'idle', p], [18, 'nhà']], { jit: 0.15, guard: 1 }); }
  const look = () => ({ talk: 'lính', tint: T.nâu }), loop = Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2, k = 5.2; return [Math.cos(a) * (A - k), Math.sin(a) * (B - k)]; });
  cast.patrol(loop, true, [{ f: 0.1 }, { f: 0.6, dir: -1 }, { f: 0.35, hours: [18, 6], torch: 1 }], look);
  cast.patrol([[12 - A, 2], [-10.2, 2], [-6, -6.4], [6, -6.4], [10.2, 2], [A - 12, 2]], false, [{ f: 0.3 }], look); cast.patrol([[2, 10 - B], [2, -9]], false, [{ f: 0.5 }], look); cast.patrol([[2, 22], [2, B - 12]], false, [{ f: 0.4 }], look);
  plan.wallPaths.forEach(({ pts, y }) => cast.patrol(pts, true, Array.from({ length: 6 }, (_, i) => ({ f: (i + 0.3) / 6, dir: i % 2 ? 1 : -1, pair: 1, y })), look));

  // ---------------------------------------------------------------- mèo, chó, gà
  for (const [x, z] of [[-14, 8], [-57, 22], [50, 31], [20, 38]]) beast('dog1', { x, z }, 12, 1, 2);
  for (const [x, z] of [[-60, -16], [-30, 16], [38, -2], [14, 50], [-20, -31], [66, 4]]) beast('cat', { x, z }, 8, 1, 1.3);
  for (const l of [by('nam'), by('đông'), by('tây')]) for (const i of [2, 7]) if (l[i]) beast(i % 2 ? 'chick_w' : 'chick_b', l[i], 5, 3, 0.9);
  return P;
}
