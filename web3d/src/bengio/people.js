// Dân làng Bến Thuyền Gió: thuyền chài, người vá lưới, phơi cá, bán hàng, trẻ con, các cụ. Lịch: [giờ, việc, chỗ].
import { MID, POOR, T, castKit } from '../city/cast.js';

export const TALK = {
  chài: { who: 'Ngư dân', bark: ['Gió đổi chiều rồi, kéo lưới thôi!', 'Nước lớn, cá vào gần bờ.', 'Buộc chặt dây neo vào!'], say: ['Ở đây không ai xem lịch. Gió nam thì ra khơi, gió bắc thì ở nhà vá lưới. Gió cho gì thì mình ăn nấy.', 'Ngoài kia, quá ngọn hải đăng, nước đen như mực. Cụ tổ dặn thuyền nào thấy nước đen thì quay mũi, đừng hỏi vì sao.', 'Cọc nhà tôi đóng từ đời ông nội. Tre ngâm nước mặn càng lâu càng cứng, còn người thì ngược lại.'] },
  lưới: { who: 'Người vá lưới', bark: ['Lại rách một lỗ to tướng.', 'Mắt lưới phải đều tay.', 'Con gì mà cắn đứt cả thừng…'], say: ['Lỗ này không phải cá mập. Vết cắt thẳng quá, như có ai dùng dao. Mà dưới ấy thì làm gì có ai.', 'Một tấm lưới tốt đan mất cả mùa trăng. Cho nên cưới vợ ở làng này, sính lễ là một tấm lưới.'] },
  chợ: { who: 'Người bán hàng', bark: ['Cá vừa lên khỏi nước đây!', 'Xoài ngọt, dừa mát, mua đi!', 'Bớt cho cậu một đồng đấy.', 'Tôm còn nhảy tanh tách này!'], say: ['Trái cây chèo từ mấy gò cọ ngoài kia vào. Đất trong bờ người ta trồng lúa, còn chúng tôi trồng dừa giữa biển.', 'Dạo này lái buôn Dawnlight ít xuống. Cá khô chất đầy sàn, thôi thì để dành qua mùa bão.'] },
  mẹ: { who: 'Người phụ nữ', bark: ['Nắng thế này cá mau khô lắm.', 'Mấy đứa kia, đừng chạy trên ván ướt!', 'Áo phơi một buổi gió là khô.'], say: ['Đêm nào chồng tôi đi biển, tôi treo đèn xanh ở đầu sàn. Đèn vàng là nhà có người, đèn xanh là nhà đang đợi người.', 'Con nít ở đây biết bơi trước khi biết đi. Rơi xuống nước thì tự leo lên, có khóc cũng chẳng ai bế.'] },
  cụ: { who: 'Ông cụ', bark: ['Nghe chuông ốc kêu là biết gió nào.', 'Chiều nay mưa. Đầu gối ta bảo thế.'], say: ['Ngày ta còn nhỏ làng chỉ có ba cái sàn. Mỗi đám cưới dựng thêm một sàn, cứ thế làng mọc dần ra biển.', 'Người trong đất liền sợ sương mù. Chúng ta thì sợ biển lặng. Biển lặng quá ba ngày là có chuyện.'] },
  cụbà: { who: 'Bà cụ', bark: ['Vỏ ốc này để xâu chuông mới.', 'Ăn miếng cá nướng đã rồi hãy đi.'], say: ['Mỗi chuỗi chuông ốc là một người ra khơi. Về thì tháo xuống, chưa về thì cứ để đó mà kêu.'] },
  bé: { who: 'Cậu bé', bark: ['Tớ nhảy từ sàn cao nhất xuống nhé!', 'Bắt được con cua to ơi là to!', 'Đua thuyền không?'], say: ['Em lặn được tới chân cọc luôn! Dưới đó có cái chuông to bằng cái nhà, mà không ai tin em.'] },
  gái: { bark: ['Vỏ ốc này của mình!', 'Chong chóng quay nhanh chưa kìa!', 'Đợi mình với!'] },
  thợ: { who: 'Thợ đóng thuyền', bark: ['Ván này còn tươi, chưa dùng được.', 'Trét thêm nhựa vào khe kia.', 'Đưa tôi cái búa!'], say: ['Thuyền ở cảng Aethelport to thật, nhưng gặp sóng ngang là kêu răng rắc. Thuyền của tôi nhỏ, sóng đi dưới bụng nó như đi dưới con vịt.'] },
  trưởng: { who: 'Trưởng làng', bark: ['Buộc lại mấy sàn phía bắc, tối nay gió lớn.', 'Ai chưa về thì thắp thêm đèn.'], say: ['Khách từ đất liền à? Cứ tự nhiên, ván kêu thế thôi chứ chắc lắm. Đói thì ghé bếp, ở làng này bếp nào cũng là bếp chung.'] },
  khách: { who: 'Lữ khách', bark: ['Đi trên ván mà cứ tưởng đi trên sóng.', 'Hoàng hôn ở đây đẹp thật.'], say: ['Tôi định ghé một đêm, thế mà đã sang ngày thứ chín. Người ta đưa cho cái cần câu rồi quên luôn chuyện tiền trọ.'] },
};
const SEA = [T.lam, T.ngọc, T.đỏ, T.vàng, T.cam, T.kem, T.trắng, '#5a8f9c', '#b0664a'];

export function makePeople(plan, world, doorOf) {
  const cast = castKit(plan, world, doorOf, { seed: 4127, cap: 3 }), { P, S, rnd, pick, homes, mark, home, near, around, add: rawAdd, at, beast } = cast;
  const add = (sheet, talk, tint, home, plan, o = {}) => rawAdd(sheet, talk, tint, home, plan, sheet === 'ranger' ? o : { k: 0, ...o });
  // đồ đạc rải sau có thể chắn mất vài chỗ đứng: bỏ những chỗ ấy
  for (const k in S) { const l = S[k].filter((p) => { const [x, z] = world.at(world.near(p.x, p.z)); return Math.hypot(x - p.x, z - p.z) < 1.1 && !world.solid(p.x, p.z, 0.05); }); if (l.length) S[k] = l; }
  const by = (...z) => homes.filter((d) => z.includes(d.h.zone)), DAY = { jit: 0.5 };
  const meals = [];
  S['bếp'].forEach((a) => {
    meals.push(a);
    for (const [dx, dz] of [[0.9, 0.5], [-0.9, 0.5], [0.6, -0.8], [-0.6, -0.8], [1.25, -0.2], [-1.25, 0.2]]) {
      const m = near(a, dx, dz, a.dir);
      if (!meals.some((q) => Math.hypot(q.x - m.x, q.z - m.z) < 0.72)) meals.push(m);
    }
  });
  const meal = (i) => meals[(i * 3 + Math.floor(i / meals.length)) % meals.length];

  // chợ: người bán mỗi quầy, khách ghé
  S['sạp'].forEach((a, i) => { const f = i % 2; add(f ? 'fisher_f' : 'fisher_vendor', 'chợ', pick(SEA), home(a), [[0, 'nhà'], [5.6, 'lift', a], [6.5, 'hawk', a], [11.8, 'eat', a], [12.8, i % 3 ? 'hawk' : 'doze', a], [17.6, 'sweep', a], [18.4, 'talk', meal(i)], [21, 'nhà']], DAY); const b = S['khách'][i]; add(['fisher_f', 'fisher_m', 'fisher_elder_f', 'ranger'][i % 4], ['mẹ', 'chài', 'cụbà', 'khách'][i % 4], pick(SEA), home(b), [[0, 'nhà'], [7 + (i % 4) * 0.7, i % 4 === 3 ? 'idle' : 'talk', b], [10.8, 'vòng:', [at(S['dạo'], i * 7), at(S['khách'], i + 3), at(S['dạo'], i * 11 + 4)]], [12, 'nhà'], [14.6 + (i % 3) * 0.6, 'talk', at(S['khách'], i + 4)], [17.4, 'talk', meal(i + 5)], [20.6, 'nhà']]); });
  // thuyền chài: tinh mơ khuân lưới, sáng câu, chiều lại câu tới tối
  S['câu'].forEach((a, i) => { const k = ['fisher_m', 'fisher_elder_m', 'fisher_m', 'fisher_boy', 'boatwright'][i % 5]; add(k, { fisher_elder_m: 'cụ', fisher_boy: 'bé' }[k] ?? 'chài', pick(SEA), home(a), [[0, 'nhà'], [5 + (i % 3) * 0.4, 'idle', a], [9.4, 'sit', a], [11.7, 'talk', meal(i)], [13.2, i % 3 ? 'nhà' : 'doze', i % 3 ? null : at(S['ghế'], i)], [15.2, 'idle', a], [18.6 + (i % 4) * 0.4, 'eat', meal(i + 2)], [21.4, 'nhà']]); });
  S['vá lưới'].forEach((a, i) => { const k = i % 3 === 2 ? 'fisher_elder_f' : i % 3 ? 'fisher_elder_m' : 'fisher_m'; add(k, k === 'fisher_elder_f' ? 'cụbà' : 'lưới', pick(MID), home(a), [[0, 'nhà'], [6.4, k === 'fisher_elder_f' ? 'knit' : 'stir', a], [11.6, 'nhà'], [13.4, k === 'fisher_elder_f' ? 'knit' : 'stir', a], [17.7, 'talk', meal(i + 1)], [20.4, 'nhà']], { ...DAY, speed: 1.1 }); });
  S['phơi cá'].forEach((a, i) => add(i % 4 === 3 ? 'fisher_m' : 'fisher_f', i % 4 === 3 ? 'chài' : 'mẹ', pick(SEA), home(a), [[0, 'nhà'], [6.8, 'vòng:lift', [a, at(S['phơi cá'], i + 1), near(a, 1.2, 0.8, 4)]], [11.5, 'nhà'], [14, 'lift', a], [16.8, 'vòng:lift', [a, near(a, -1.2, 0.9, 4)]], [18.2, 'nhà']]));
  S['phơi đồ'].forEach((a, i) => { if (i % 5 < 3) add(i % 4 ? 'fisher_f' : 'fisher_elder_f', i % 4 ? 'mẹ' : 'cụbà', pick(SEA), home(a), [[0, 'nhà'], [6.2, 'sweep', near(a, -0.8, 0.8, 0)], [7.6, 'lift', a], [9.2, 'vòng:talk', around(a, 9, 3)], [11.6, 'nhà'], [14.2, i % 2 ? 'knit' : 'water', near(a, 0.6, 1, 0)], [16.6, 'lift', a], [17.8, 'talk', meal(i)], [20.2, 'nhà']]); });
  S['sửa thuyền'].forEach((a, i) => add(i % 2 ? 'boatwright' : 'fisher_m', 'thợ', pick(POOR), home(a), [[0, 'nhà'], [6.5, 'hammer', a], [11.8, 'nhà'], [13.2, i % 2 ? 'hammer' : 'chop', a], [17.8, 'talk', meal(i + 3)], [21, 'nhà']]));
  { const w = mark('xưởng thuyền'); for (let i = 0; i < 2; i++) { const a = near(w, 1.6 - i * 3.2, 1.6, i ? 6 : 2); add('boatwright', 'thợ', pick(POOR), home(a), [[0, 'nhà'], [6.4, 'hammer', a], [12, 'nhà'], [13.4, 'hammer', a], [18, 'nhà']]); } }
  // bếp chung: có người nướng cá suốt ngày, tối cả xóm quây lại
  S['bếp'].forEach((a, i) => { if (i % 4) return; add(i % 8 ? 'fisher_elder_f' : 'fisher_f', i % 8 ? 'cụbà' : 'mẹ', pick(SEA), home(a), [[0, 'nhà'], [6, 'stir', a], [13, 'nhà'], [15.4, 'stir', a], [21.6, 'nhà']], DAY); });
  { const w = mark('quán cá nướng'), t = mark('nhà trưởng làng'), c = mark('nhà hải đồ'), m = mark('nhà thuốc biển'); add('fisher_vendor', 'chợ', T.đỏ, home(w), [[0, 'nhà'], [6.6, 'stir', near(w, 1.2, 0.8, 0)], [21.8, 'nhà']]); add('fisher_elder_m', 'trưởng', T.lam, home(t), [[0, 'nhà'], [7, 'idle', near(t, 0.4, 0.9, 0)], [9, 'vòng:', [near(t, 0.4, 0.9, 0), at(S['dạo'], 12), at(S['dạo'], 2), at(S['dạo'], 30)]], [12, 'nhà'], [14, 'vòng:', [at(S['dạo'], 20), at(S['dạo'], 41), near(t, 0.4, 0.9, 0)]], [18.6, 'nhà']], { speed: 1.1 }); add('fisher_elder_m', 'cụ', T.chàm, home(c), [[0, 'nhà'], [7.4, 'read', near(c, -1.4, 0.8, 0)], [12, 'nhà'], [14, 'read', near(c, -1.4, 0.8, 0)], [19, 'idle', near(c, 1.4, 0.9, 4)], [23, 'nhà']], { speed: 1 }); add('fisher_elder_f', 'cụbà', T.rêu, home(m), [[0, 'nhà'], [6.8, 'stir', near(m, -1.1, 0.7, 0)], [12, 'nhà'], [13.6, 'water', near(m, -1.1, 0.7, 0)], [18, 'nhà']], { speed: 1 }); }
  // trẻ con chạy khắp các sàn, các cụ ngồi dù rơm, người đi dạo
  for (let i = 0; i < 16; i++) { const l = by(['chợ', 'giữa', 'đông', 'tây', 'trên'][i % 5]), h = l.length ? l[Math.floor(rnd() * l.length)] : homes[i]; h.h.n++; const y = [...around(h, 9, 3), at(S['dạo'], i * 3), ...(i % 4 ? [] : [at(S['bãi'], i)])]; add(i % 2 ? 'fisher_girl' : 'fisher_boy', i % 2 ? 'gái' : 'bé', pick(SEA), { x: h.x, z: h.z, dir: 0, h: h.h }, [[0, 'nhà'], [7, 'vòng:play', y], [11.6, 'nhà'], [13.2, 'vòng:play', [...y].reverse()], [18.2, 'sit', meal(i + 2)], [20, 'nhà']], { speed: 2.4 + rnd() * 0.6 }); }
  S['ghế'].forEach((a, i) => add(i % 2 ? 'fisher_elder_f' : 'fisher_elder_m', i % 2 ? 'cụbà' : 'cụ', pick(MID), home(a), [[0, 'nhà'], [7.6, 'sit', a], [11.4, 'nhà'], [14.4, i % 2 ? 'knit' : 'sit', a], [18.4, 'nhà']], { speed: 1 }));
  for (let i = 0; i < 18; i++) { const l = [at(S['dạo'], i * 5), at(S['dạo'], i * 5 + 13), at(i % 3 ? S['dạo'] : S['bãi'], i * 7 + 29)], k = ['fisher_f', 'fisher_m', 'ranger', 'fisher_vendor', 'fisher_m', 'fisher_elder_f'][i % 6]; add(k, { fisher_f: 'mẹ', fisher_m: 'chài', ranger: 'khách', fisher_vendor: 'chợ', fisher_elder_f: 'cụbà' }[k], pick(SEA), home(l[0]), [[0, 'nhà'], [7 + (i % 4) * 0.5, 'vòng:' + (k === 'ranger' ? '' : 'talk'), l], [11.8, 'nhà'], [14 + (i % 3) * 0.5, 'vòng:' + (k === 'ranger' ? '' : 'talk'), [...l].reverse()], [18, k === 'ranger' ? 'idle' : 'eat', meal(i)], [21.6, 'nhà']]); }
  for (let i = 0; i < 7; i++) { const a = at(S['phơi cá'], i * 2), b = at(S['khách'], i * 2); add('fisher_m', 'chài', pick(POOR), home(a), [[0, 'nhà'], [5.8, 'vòng:lift', [near(a, 0.8, 0.5, 4), near(b, 0.7, 0.4, 0)]], [11.6, 'nhà'], [13.4, 'vòng:lift', [near(b, 0.7, 0.4, 0), near(a, 0.8, 0.5, 4)]], [17.4, 'nhà']], { load: i % 3 ? 3 : 1 }); }
  // người thắp đèn hai đầu làng
  for (const c of [[0, 8], [26, 0], [-26, 0]]) { const l = plan.lamps.filter((q) => !q[5]).sort((p, q) => Math.hypot(p[0] - c[0], p[1] - c[1]) - Math.hypot(q[0] - c[0], q[1] - c[1])).slice(0, 7).map(([x, z]) => near({ x, z }, 0.4, 0.8, 4)); add('fisher_m', 'chài', T.vàng, home(l[0]), [[0, 'nhà'], [17.2, 'vòng:lamp', l], [20.4, 'nhà']]); }
  // hải âu, mèo rình cá, chó
  for (const i of [0, 9, 21, 33, 47, 58, 70]) beast(i % 2 ? 'gull1' : 'gull2', at(S['dạo'], i), 4, 3, 0.9);
  for (const l of [S['phơi cá'], S['sạp']]) for (const i of [0, 2, 4]) beast('cat', at(l, i), 5, 1, 1.3);
  for (const i of [3, 6]) beast('dog1', at(S['bãi'], i), 10, 1, 2);
  return P;
}
