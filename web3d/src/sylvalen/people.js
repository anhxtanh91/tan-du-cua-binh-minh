// Dân Sylvalen: thợ thủ công, thư lại, trẻ con, Đội Tuần Rừng của Seraphina và Vua Caelor. Phần đông lạnh nhạt với loài người. Lịch: [giờ, việc, chỗ].
import { castKit } from '../city/cast.js';
import { A, B, DIRS } from './plan.js';

const LEAFY = ['#5f8a4c', '#7a9a58', '#4a7a5c', '#8a8a4a', '#6a7a4a'], FINE = ['#6a8ab0', '#8a78b0', '#4f8f88', '#b09a58', '#a8b8b0', '#7a6a9a'], NOBLE = ['#c8d0d8', '#9a90c8', '#88b0b8', '#d0c8a8', '#a8c8b0'], RANGER = ['#4f7a48', '#5a7040', '#3f6a4c'];
export const TALK = {
  dân: { who: 'Người Elf', bark: ['Một con người? Ở đây?', 'Đừng giẫm lên rễ.', 'Lá năm nay vàng sớm.', 'Đi nhẹ thôi, cây đang ngủ.'], say: ['Nhà ta không xây. Ta hát cho cây nghe, chừng một trăm năm thì cây mở cửa.', 'Loài người đốn một buổi sáng thứ mà chúng ta chờ tám trăm năm. Ngươi hỏi vì sao cổng rừng đóng ư?', 'Đêm nào hoa chuông sáng xanh là rừng yên. Đêm nào nó tắt, đừng ra khỏi nhà.'] },
  nàng: { who: 'Người Elf', bark: ['Sương hôm nay ngọt lắm.', 'Con người ấy đi một mình à?', 'Hoa chuông nở rồi kìa.'], say: ['Rễ của Đại Thụ Mẹ chạy dưới từng ngôi nhà. Ai đau ốm chỉ cần đặt tay xuống nền nhà mà gọi.', 'Bà ta từng dạy phép thuật ở thành Veritas. Về già bà không nhắc tới nữa, chỉ quay quyển sách ấy vào tường.'] },
  buôn: { who: 'Người bán hàng', bark: ['Lụa trăng, dệt lúc không giờ!', 'Mật hoa rừng đây.', 'Ta không nhận vàng của loài người.'], say: ['Vàng ở đây chỉ để đúc khuy áo. Muốn đổi hàng, hãy kể một câu chuyện thật, hoặc trồng một cái cây.', 'Nhựa Sương Bạc năm ngày mới nhỏ một giọt. Đừng hỏi giá, hãy hỏi ngươi có chờ được không.'] },
  bé: { who: 'Cậu bé Elf', bark: ['Tai chú ấy tròn kìa!', 'Đuổi theo đom đóm đi!', 'Tớ mới bốn mươi tuổi thôi!'], say: ['Mẹ bảo con người sống ngắn lắm. Thế chú phải chơi nhanh lên chứ!'] },
  gái: { bark: ['Trốn sau rễ to ấy!', 'Hoa này nói chuyện được đấy.', 'Hì hì, tai tròn!'] },
  thợ: { who: 'Thợ mộc Elf', bark: ['Uốn chậm thôi, đừng ép nó.', 'Cành này tự muốn cong sang trái.'], say: ['Ta chỉ dùng cành cây tự rụng. Cầu treo kia mất chín mùa bão mới đủ gỗ.', 'Người Dwarf chạm ngọc giỏi thật. Giỏi tới mức quên trả lại.'] },
  vườn: { who: 'Người giữ vườn ươm', bark: ['Khẽ nào, mầm vừa nhú.', 'Thêm chút sương cho luống này.'], say: ['Mỗi đứa trẻ ra đời, chúng ta trồng một cây ở đây. Mỗi cây bị đốn ngoài bìa rừng, chúng ta trồng mười.'] },
  thư: { who: 'Thư lại', bark: ['Trang này chép hai trăm năm rồi.', 'Suỵt. Sách đang phơi trăng.'], say: ['Ta đã đọc lời khai của người sống sót ở Black Tower. Trong đó có một cái tên con người bị gạch đi rất mạnh tay.', 'Sử của Aurelia viết rằng loài người thắng trận. Sử của chúng ta viết tên những ai không về.'] },
  tuần: { who: 'Lính tuần rừng', bark: ['Ta đang nhìn ngươi đấy.', 'Tay để xa vũ khí ra.', 'Con người, đi giữa đường.'], say: ['Mắt cây ở khắp nơi, con người. Ngươi bẻ một cành là ta biết.', 'Cổng Aurelia tự khép rễ lại từ mùa đốn gỗ lớn. Đến đức vua cũng không bảo nó mở được.', 'Vết chân trong Blackmist dạo này lạ lắm. Không phải thú, cũng chẳng phải người.'] },
  seraphina: { who: 'Seraphina', bark: ['Giữ hàng. Nín thở. Buông.', 'Thêm một lượt nữa.'], say: ['Cung Gãy của Aelion ta giữ, không phải để thờ mà để nhớ. Người ấy tin một con người, và người ấy không về.', 'Ngươi muốn ta tin ư? Lời nói thì gió mang đi được. Hãy cho khu rừng thấy ngươi làm gì.'] },
  vua: { who: 'Vua Caelor', bark: ['Trăng đêm nay lại thiếu một góc.', 'Rừng đã đóng. Vì sao ngươi còn ở đây?'], say: ['Loài các ngươi ngắn ngủi, nóng vội và phản trắc. Ta đã thấy đủ ba điều ấy trong một đêm ở Black Tower.', 'Lunaris là ánh trăng đầu tiên của khu rừng này. Người Dwarf gọi nó là báu vật. Ta gọi nó là đứa con bị giữ lại.'] },
  quý: { who: 'Trưởng lão Elf', bark: ['Năm trăm năm, vẫn chưa nguôi.', 'Để đức vua nghỉ.'], say: ['Trong bảy ghế hội đồng, một ghế để trống. Ghế của sứ giả loài người. Dây leo đã ngồi vào đó rồi.', 'Aelion là bạn ta. Đừng đứng trước tượng mà nói tới vinh quang.'] },
  trăng: { who: 'Tư tế trăng', bark: ['Trăng nghe thấy hết.', 'Móng bạc vẫn chờ.'], say: ['Từ khi mất Lunaris, đêm trong rừng dài thêm một canh. Người ngoài không nhận ra, cây thì có.'] },
  nhạc: { who: 'Nhạc công', bark: ['Dây này căng bằng tơ nhện.', 'Nghe kìa, cây hoạ theo.'], say: ['Bài này không có lời. Lời đã mất cùng người viết ra nó, ở phía nam Dawnlight.'] },
};

export function makePeople(plan, world, doorOf) {
  const cast = castKit(plan, world, doorOf, { seed: 907, cap: 5 }), { P, S, rnd, pick, ok, homes, mark, home, near, around, add, at, beast } = cast, by = (z) => homes.filter((d) => d.h.zone === z);
  const some = (l, i, n) => { const d = l[Math.floor(((i + 0.3) / n) * l.length) % l.length]; d.h.n++; return { x: d.x, z: d.z, dir: 0, h: d.h }; }, F = (i) => (i % 2 ? 'elf_f' : 'elf_m'), tk = (i) => (i % 2 ? 'nàng' : 'dân');
  const spring = (p) => { const q = S['suối'].reduce((m, q) => (Math.hypot(q.x - p.x, q.z - p.z) + (q.used ?? 0) * 18 < Math.hypot(m.x - p.x, m.z - p.z) + (m.used ?? 0) * 18 ? q : m)); q.used = (q.used ?? 0) + 1; return q; };

  // ---------------------------------------------------------------- quảng trường Đại Thụ
  S['sạp'].forEach((a, i) => { add(F(i), 'buôn', pick(FINE), home(a), [[0, 'nhà'], [6.4, 'lift', a], [7.4, 'hawk', a], [12, 'eat', a], [12.8, 'hawk', a], [18.6, 'sweep', a], [19.6, 'nhà']], { jit: 0.4 }); const b = at(S['chợ'], i); add(F(i + 1), tk(i + 1), pick(LEAFY), home(b), [[0, 'nhà'], [7.6 + (i % 5) * 0.4, 'vòng:talk', [b, at(S['dạo'], i), at(S['chợ'], i + 3)]], [12, 'nhà'], [14 + (i % 4) * 0.3, 'talk', b], [19.2, 'nhà']]); });
  for (let i = 0; i < 18; i++) { const l = [at(S['dạo'], i), at(S['chợ'], i * 3 + 1), at(S['dạo'], i * 5 + 2)].map((p) => near(p, rnd() - 0.5, rnd() * 0.5, p.dir ?? 4)); add(F(i), tk(i), pick(i % 3 ? LEAFY : FINE), home(l[0]), [[0, 'nhà'], [7 + (i % 6) * 0.5, 'vòng:talk', l], [12.4, 'nhà'], [15 + (i % 4) * 0.4, 'vòng:', [...l].reverse()], [20 + (i % 3) * 0.6, 'nhà']]); }
  S['ghế'].forEach((a, i) => add(F(i), tk(i), pick(FINE), home(a), [[0, 'nhà'], [8 + (i % 4) * 0.4, i % 3 ? 'sit' : 'read', a], [12, 'nhà'], [14.5, i % 2 ? 'knit' : 'eat', a], [21, 'nhà']].map((q) => (q[1] === 'knit' && i % 2 === 0 ? [q[0], 'sit', q[2]] : q))));
  S['đọc'].forEach((a, i) => add(F(i), 'thư', pick(FINE), home(a), [[0, 'nhà'], [9, 'read', a], [16, 'nhà']]));

  // ---------------------------------------------------------------- dân các khu
  for (const [z, women, men, kids] of [['nam', 22, 20, 18], ['đông', 10, 11, 7], ['tây', 14, 13, 9], ['tâm', 7, 7, 6], ['bắc', 8, 7, 4]]) {
    const l = by(z); if (!l.length) continue; const dye = z === 'bắc' ? NOBLE : z === 'tây' ? FINE : LEAFY;
    for (let i = 0; i < women; i++) { const h = some(l, i, women), d = near(h, 1, 0.5, 0), w = spring(h); add('elf_f', 'nàng', pick(dye), h, [[0, 'nhà'], [5.8, 'sweep', d], [7, 'draw_water', w], [8.6, ['knit', 'water', 'stir'][i % 3], d], [11.8, 'nhà'], [13.4, i % 2 ? 'water' : 'knit', d], [16, 'vòng:talk', around(h, 13, 3)], [19.4, 'nhà']]); }
    for (let i = 0; i < men; i++) { const h = some(l, i + 0.5, men), a = around(h, 6, 1)[0]; add('elf_m', i % 3 ? 'thợ' : 'dân', pick(dye), h, [[0, 'nhà'], [6.4, ['hammer', 'stir', 'hoe', 'read'][i % 4], a], [12, 'nhà'], [13.2, ['stretch', 'hoe', 'hammer', 'talk'][i % 4], a], [17.8, 'vòng:talk', around(h, 11, 2)], [21, 'nhà']]); }
    for (let i = 0; i < kids; i++) { const h = some(l, i + 0.2, kids); add(i % 2 ? 'elf_girl' : 'elf_boy', i % 2 ? 'gái' : 'bé', pick(dye), h, [[0, 'nhà'], [7.2, 'vòng:play', around(h, 13, 5)], [11.8, 'nhà'], [13, 'vòng:play', around(h, 13, 5)], [19, 'nhà']], { speed: 2.4 + rnd() * 0.6 }); }
  }

  // ---------------------------------------------------------------- nơi làm việc
  for (const [id, n, talk, acts, dye] of [['thư viện', 5, 'thư', ['read', 'vòng:', 'read'], FINE], ['lò ngọc', 4, 'thợ', ['hammer', 'stir', 'lift'], FINE], ['cung vua', 4, 'quý', ['vòng:'], NOBLE], ['sân nhạc', 4, 'nhạc', ['talk', 'stretch', 'sit'], NOBLE], ['hội đồng', 4, 'quý', ['talk', 'vòng:', 'sit'], NOBLE], ['doanh trại', 3, 'thợ', ['chop', 'lift', 'sweep'], RANGER]]) for (let i = 0; i < n; i++) {
    const d = mark(id), a = near(d, (i - (n - 1) / 2) * 1.9, 1.3 + (i % 2) * 0.8, i % 2 ? 4 : 0), b = near(d, ((i * 3) % n - n / 2) * 2.4, 3.6, 0), act = acts[i % acts.length], go = act[0] === 'v' ? [a, b] : a, f = ['chop', 'hammer'].includes(act) ? 'elf_m' : act === 'read' || act === 'lift' ? F(i) : F(i + 1);
    add(f, talk, pick(dye), home(d), [[0, 'nhà'], [6.8 + i * 0.3, act, go], [12, 'nhà'], [13.2, act, go], [id === 'sân nhạc' ? 23 : 18.4, 'nhà']]);
  }
  S['vườn'].forEach((a, i) => { if (i % 3 === 2) return; const b = at(S['vườn'], i + 5); add(F(i), 'vườn', pick(LEAFY), home(a), [[0, 'nhà'], [6, i % 2 ? 'vòng:water' : 'vòng:hoe', [a, b]], [11.8, 'nhà'], [13.4, i % 2 ? 'vòng:water' : 'vòng:hoe', [b, a]], [18, 'nhà']]); });
  S['trăng'].forEach((a, i) => add(i ? 'elf_f' : 'elf_m', 'trăng', '#c8d4e8', home(a), [[0, i ? 'nhà' : 'idle', a], [5, 'nhà'], [9 + i, i ? 'pray' : 'read', a], [12, 'nhà'], [17.5, i ? 'pray' : 'idle', a], [23.5, i ? 'nhà' : 'idle', a]]));
  { const g = mark('cung vua'), v = S.vua[0]; add('elf_m', 'vua', '#e8e0f0', { x: g.x, z: g.z, dir: 0 }, [[0, 'nhà'], [8, 'idle', v], [12, 'nhà'], [15, 'vòng:', [v, ...S['thềm'].slice(0, 2)]], [19, 'idle', at(S['trăng'], 1)], [21.5, 'nhà']], { crown: 1, jit: 0.1, speed: 1.1 }); }
  S['thềm'].forEach((a, i) => add(F(i), 'quý', pick(NOBLE), home(a), [[0, 'nhà'], [8.5 + i * 0.3, 'vòng:talk', [a, at(S['thềm'], i + 2)]], [12, 'nhà'], [14.6, 'vòng:', [at(S['thềm'], i + 1), a]], [20, 'nhà']], { speed: 1.2 }));

  // ---------------------------------------------------------------- Đội Tuần Rừng
  const hq = mark('doanh trại');
  S['bắn'].forEach((a, i) => add('ranger', 'tuần', pick(RANGER), { x: hq.x, z: hq.z, dir: 0 }, [[0, 'nhà'], [6.5, 'idle', a], [11.6, 'nhà'], [13.5 + (i % 3) * 0.2, 'idle', a], [17.6, 'nhà']], { guard: 1 }));
  add('elf_f', 'seraphina', '#3f7a58', { x: hq.x, z: hq.z, dir: 0 }, [[0, 'nhà'], [6, 'idle', near({ x: 79, z: 25.4 }, 0, 0, 0)], [11.6, 'talk', near(hq, 1.6, 1.4, 0)], [13.4, 'idle', near({ x: 79, z: 25.4 }, 0, 0, 0)], [18, 'pray', near({ x: 0, z: 22 }, 0, 0, 4)], [21, 'nhà']], { jit: 0.1 });
  const post = [];
  for (const g of plan.gates) { const [dx, dz] = DIRS[g.g], out = g.shut ? -4 : 4.2; for (const e of [-1, 1]) post.push(near({ x: g.x + dx * out + (dx ? 0 : e * 2.2), z: g.z + dz * out + (dz ? 0 : e * 2.2) }, 0, 0, { N: 4, E: 6, S: 0, W: 2 }[g.g])); }
  for (const e of [-1, 1]) post.push(near(mark('cung vua'), e * 3.4, 1.6, 0), near(hq, e * 2, 0.8, 0), near({ x: 0, z: 10 }, e * 3.6, 0, 0));
  for (const p of post) for (const night of [0, 1]) { const b = [hq, ...homes.filter((d) => d.h.n < 3)].reduce((m, q) => (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(m.x - p.x, m.z - p.z) ? q : m)); if (b.h) b.h.n++; add('ranger', 'tuần', pick(RANGER), { x: b.x, z: b.z, dir: 0 }, night ? [[0, 'idle', p], [6, 'nhà'], [18, 'idle', p]] : [[0, 'nhà'], [6, 'idle', p], [18, 'nhà']], { jit: 0.15, guard: 1 }); }
  const look = () => ({ sheet: 'ranger', talk: 'tuần', tint: pick(RANGER) }), loop = Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * Math.PI * 2, k = 1 - 5.9 / 116; return [Math.cos(a) * (A - 5.9), Math.sin(a) * B * k]; });
  cast.patrol(loop, true, [{ f: 0.1 }, { f: 0.45, dir: -1 }, { f: 0.75 }, { f: 0.3, hours: [18, 6], torch: 1 }], look);
  cast.patrol([[-95, 1.6], [-29, 1.6]], false, [{ f: 0.3 }], look); cast.patrol([[29, 1.6], [95, 1.6]], false, [{ f: 0.6 }], look); cast.patrol([[1.6, -122], [1.6, -30]], false, [{ f: 0.4 }], look); cast.patrol([[1.6, 32], [1.6, 121]], false, [{ f: 0.5 }], look);
  plan.wallPaths.forEach(({ pts, y }, i) => cast.patrol(pts, true, [{ f: (i * 0.37) % 1, dir: i % 2 ? 1 : -1, pair: 1, y }], () => ({ ...look(), speed: 0.35 })));

  for (const [x, z] of [[-20, 40], [30, 60], [-60, 30], [60, -30], [10, 20], [-30, -50], [-50, 90]]) if (ok(x, z)) beast('cat', { x, z }, 9, 1, 1.3);
  return P;
}
