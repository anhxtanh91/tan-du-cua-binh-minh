// Chương 3, phần Sylvalen (docs/chapter3/04.Chuong-3.md, cảnh 5 đến 8 và 10): Cung Lá Bạc, trại đốn củi, Thư Viện Rễ Già, hội đồng trong đêm, thư của nhà vua.
import { Color } from '../ch1/gd.js';
import { SaveManager as S } from '../ch1/saveManager.js';
import { model } from '../ch2/rooms.js';
import { dist } from '../map/actor.js';
import { setStep, step } from '../map/roads.js';
import { AT, BRIDGE, choose, chose, old, s, stage, to } from './quest.js';

const K = 'Kael', KING = 'Vua Caelor', MAELOR = 'Trưởng lão Maelor', SERA = 'Seraphina', LIOREN = 'Lioren', ORIEL = 'Oriel', BERTRAM = 'Bertram', LOGGER = 'Người đốn củi', WIFE = 'Vợ Bertram', MOTHER = 'Người mẹ Elf', GIRL = 'Con gái Oriel', TANIEL = 'Taniel';
export const CAMP = { x: 260, z: -962 };
const city = (dx, dz, more) => (c) => ({ ...c.city(dx, dz), ...more }), camp = (dx, dz, more) => () => ({ x: CAMP.x + dx, z: CAMP.z + dz, ...more });
const IN = 'elf_throne', LIB = 'elf_library', stayed = () => chose('camp') === 'SHELTERED', left = () => chose('camp') === 'EXPELLED', inside = (n) => n >= AT.thành;
const camped = () => inside(stage()) && !left();
const WOE = () => old.plague ? ['Khụ... khụ... Tàu cập bến cho chúng tôi lên bờ. Rồi cái bệnh cũng lên theo.', 'Hai đứa nhỏ nhà bên ho suốt từ hôm xuống tàu. Tuần trước thì hết ho.'] : ['Ba thành phố, ba cái cổng đóng. Rừng thì không có cổng.', 'Củi còn ướt. Đêm nay lại khói.'];

export const COURT_CAST = [
  // ---------------------------------------------------------------- Cung Lá Bạc
  { id: 'king', sheet: 'elf_king', zone: IN, at: [0, -2.9], r: 3.4, scale: 1.08, still: true, when: () => stage() < AT.sáng && inside(stage()), goal: () => [AT.thành, AT.họp, AT.cầu].includes(stage()), act: king },
  { id: 'king_old', sheet: 'elf_king_old', zone: IN, at: [0, -2.9], r: 3.4, scale: 1.08, still: true, when: () => stage() >= AT.sáng, goal: () => stage() === AT.sáng, act: king },
  { id: 'elder', sheet: 'maelor', zone: IN, at: [-2.7, -1.7], when: () => inside(stage()), act: (c) => c.say([MAELOR, stage() < AT.sáng ? 'Aelion cũng từng đứng ở chỗ ngươi đang đứng, cười, và bảo ta rằng con người kia đáng tin.' : 'Ta đã giương cung vào mặt ngươi. Nếu là hôm nay ta vẫn sẽ giương. Nhưng ta sẽ bắn chậm hơn một chút.']) },
  { id: 'sera_in', sheet: 'seraphina', zone: IN, at: [2.6, -1.3], when: () => inside(stage()) && stage() < AT.sáng, act: (c) => c.say([SERA, stage() === AT.rìu ? 'Họ ở phía bắc thành, quá Xóm Rêu về phía đông. Ta nghe tiếng rìu từ giường nằm.' : stage() === AT.sách ? 'Thư viện nằm bên phía tây, dưới gốc cây già nhất. Oriel không tiếp ai đã hai mươi năm rồi.' : 'Cái chân này đứng được. Đừng nhìn nó.']) },
  { id: 'lio_in', sheet: 'aelion', tint: [0.84, 1, 0.82], zone: IN, at: [4, 0.2], when: () => inside(stage()), act: (c) => c.say([LIOREN, stage() < AT.sáng ? 'Ta đếm người ra vào cung. Từ ngày ta nhận việc, ngươi là người đầu tiên có tai tròn.' : 'Đêm qua ta đếm được bao nhiêu người Elf ra cầu. Sáng nay ta không dám đếm lại.']) },
  ...[[-5.2, -0.4], [-5.2, 1.8], [5.2, 1.8], [5.2, -2]].map(([x, z], i) => ({ id: `lính ${i}`, sheet: 'aelion', tint: [0.9, 0.9, 1.05], zone: IN, at: [x, z], still: true, face: [x < 0 ? 1 : -1, 0.2], when: () => inside(stage()) })),
  // ---------------------------------------------------------------- Thư Viện Rễ Già
  { id: 'oriel', sheet: 'oriel', zone: LIB, at: [0.2, -0.9], when: () => inside(stage()), goal: () => stage() === AT.sách, act: oriel },
  { id: 'girl', sheet: 'oriel', tint: [1.1, 0.9, 1.05], scale: 0.94, at: city(-43.6, -72.6), when: () => chose('memory') === 'ORIEL' && stage() >= AT.sáng, act: (c) => c.say([GIRL, 'Bà ở trong đó gọi tôi là khách. Bà mời tôi uống trà, hỏi tôi từ đâu tới.'], [GIRL, 'Tôi sinh ra trong căn phòng ấy. Đêm trước khi trận đánh nổ ra, đã có chuyện gì trong thư viện vậy?'], [K, '...'], [GIRL, 'Không sao. Chắc bà mệt. Ngày mai tôi lại tới.']), say: () => 'Chắc là bà mệt thôi...' },
  // ---------------------------------------------------------------- phố
  { id: 'mother', sheet: 'oriel', tint: [0.8, 0.9, 0.82], at: city(4.6, 118), when: () => old.lyra && inside(stage()), act: (c) => mother(c), say: () => 'Có ai từ Peacehaven về không?' },
  { id: 'taniel_home', sheet: 'aelion', tint: [0.86, 0.9, 1.02], at: city(-6, 24), when: () => chose('scout') === 'STAYED' && inside(stage()), act: (c) => c.say([TANIEL, stage() < AT.sáng ? 'Cung thì phải hai tay. Tôi đang học cách buộc dây giày bằng một tay trước đã.' : 'Tôi vẫn ra cầu đấy. Không bắn được thì tôi thổi tù và. Tôi nghe tiếng troll bước lên cầu, và tôi biết vì sao chúng tới kịp.']) },
  // ---------------------------------------------------------------- trại đốn củi
  { id: 'bertram', sheet: 'porter', tint: [0.86, 0.82, 0.76], scale: 1.08, at: camp(0.6, 1.4), when: () => camped() && !(stayed() && stage() >= AT.sáng), goal: () => stage() === AT.rìu, act: bertram, say: () => stage() === AT.rìu ? ['Chặt sát gốc vào, đừng phí.', 'Còn một cây nữa rồi nghỉ.'] : 'Mài lại hết rìu đi. Đêm nay có việc.' },
  ...[['l1', 'farmer', -4.6, 0.6], ['l2', 'hanna', 4.4, -0.6], ['l3', 'grandma', 2.6, 3.4]].map(([id, sheet, x, z], i) => ({ id, sheet, tint: [0.76, 0.74, 0.72], at: camp(x, z), when: () => camped() && !(i === 0 && stayed() && stage() >= AT.sáng), act: (c) => c.say([LOGGER, stayed() ? (stage() >= AT.sáng ? 'Chúng tôi khiêng Bertram về đây rồi. Vợ anh ấy bảo chôn cạnh cái cây to nhất, cái cây chưa chặt.' : 'Cậu nói với vua Elf rồi thật à? Tôi chưa từng nghe ai nhận tội hộ người lạ.') : WOE()[i % 2]]), say: () => stage() >= AT.sáng ? null : WOE() })),
  { id: 'l4', sheet: 'kid', tint: [0.85, 0.8, 0.78], at: camp(-3, 4), when: () => camped(), act: (c) => c.say(['Đứa bé', old.burned ? 'Tay chú kìa! Mẹ ơi, tay chú ấy là cái tay trên ngọn hải đăng!' : 'Chú có bánh không? Con đói từ hôm qua. Mà mẹ bảo không được xin.']) },
  { id: 'wife', sheet: 'lady', tint: [0.6, 0.58, 0.62], at: camp(-1.6, 3), when: () => camped() && !old.sunk && stage() >= AT.rìu, act: (c) => c.say([WIFE, stayed() && stage() >= AT.sáng ? 'Anh ấy bảo đi một lát rồi về. Tối qua tôi vẫn để phần cháo. Cậu ăn đi, để nguội phí lắm.' : 'Bốn tuổi. Nó bốn tuổi mà nặng chưa bằng bó củi.']) },
  // ---------------------------------------------------------------- lúc chia tay
  { id: 'farewell', sheet: 'seraphina', at: city(99, 1.6), face: [-1, 0.3], when: () => stage() === AT.tiễn, goal: () => true, act: farewell },
];

const STUMPS = model((k) => { for (const [x, z, r] of [[-7, -4, 0.5], [-9, 1, 0.7], [-5, -8, 0.62], [6, -7, 0.55], [9, -3, 0.8], [8, 4, 0.5], [-8, 6, 0.6], [2, -9.5, 0.7], [11, 1, 0.45], [-11, -5, 0.52]]) { k.lathe('log', x, 0, z, [[r * 1.25, 0], [r, 0.18], [r * 0.95, 0.5], [0, 0.52]], { n: 11 }); k.lathe('#c9a56a', x, 0.525, z, [[r * 0.86, 0], [0, 0.005]], { n: 11, flat: 1 }); } });
const ASH = model((k) => { for (const [x, z, r] of [[-5, -3, 1.6], [4.6, -3.4, 1.7], [0, 0, 1.1]]) { k.lathe('#171412', x, 0.005, z, [[r, 0], [0, 0.03]], { n: 14, flat: 1 }); for (let i = 0; i < 6; i++) { const a = i * 1.1; k.bar('#241d18', [x + Math.cos(a) * r * 0.7, 0.04, z + Math.sin(a) * r * 0.7], [x - Math.cos(a) * r * 0.2, 0.12 + (i % 3) * 0.1, z - Math.sin(a) * r * 0.3], 0.06); } } k.box('#8a3a4a', 1.6, 0.02, 1.8, 0.34, 0.04, 0.24, { ry: 0.5 }); });
const GRAVES = model((k) => { for (const [x, z, h] of [[0, 0, 0.8], [1.1, 0.1, 0.8]]) { k.lump('soil', x, 0, z + 0.5, 0.36, 0.16, 0.62, { n: 1, t: 0.8 }); k.box('beam', x, 0, z - 0.1, 0.09, h, 0.07, { grain: 1 }); k.box('beam', x, h * 0.6, z - 0.1, 0.44, 0.08, 0.07, { grain: 1 }); } });
const BIGGRAVE = model((k) => { k.lump('soil', 0, 0, 0.8, 0.6, 0.24, 1.1, { n: 1, t: 0.8 }); k.bar('log', [0, 0, -0.1], [0.06, 1.3, -0.1], 0.05); k.box('#8f979f', 0.12, 1.12, -0.1, 0.3, 0.26, 0.05); });
export const COURT_PIECE = { 'gốc cây chặt': STUMPS, 'tro trại': ASH, 'mộ trẻ': GRAVES, 'mộ Bertram': BIGGRAVE };
const tent = (id, x, z, ry, piece = 'lều lính', solid = [[0, 0, 2.6, 2, 1.8]]) => ({ id: `trại ${id}`, piece, at: camp(x, z, { ry }), solid, when: () => camped() });

export const COURT_THINGS = [
  { id: 'cửa cung', at: city(34.5, -73.1), when: () => inside(stage()), r: 2.6, text: 'Vào Cung Lá Bạc', goal: false, act: (c) => c.enter(IN) },
  { id: 'cửa cung đóng', at: city(34.5, -73.1), when: () => !inside(stage()), r: 2.6, text: 'Vào Cung Lá Bạc', goal: false, act: (c) => c.say(['Lính tuần rừng', 'Đức vua không tiếp con người. Đi cho khuất mắt ta, trước khi ta đổi ý về chỗ mũi tên này nên nằm.']) },
  { id: 'ra cung', zone: IN, at: [0, 4], when: () => true, goal: false, text: 'Ra ngoài', act: (c) => c.leave(out(c, 34.5, -72.4), 'Sylvalen') },
  { id: 'cửa thư viện', at: city(-45.5, -75.6), when: () => inside(stage()), r: 2.6, text: 'Vào Thư Viện Rễ Già', goal: false, act: (c) => stage() < AT.sách ? c.say(['Thư lại', 'Oriel chỉ mở cửa khi đức vua cho phép. Đức vua chưa cho phép.']) : c.enter(LIB) },
  { id: 'ra thư viện', zone: LIB, at: [0, 3.6], when: () => true, goal: false, text: 'Ra ngoài', act: (c) => c.leave(out(c, -45.5, -74.8), 'Sylvalen') },
  tent(1, -5, -3, 0.3), tent(2, 4.6, -3.4, -0.35), tent(3, -7.4, 2.6, 1.2), tent('lửa', 0, 0, 0, 'lửa trại', [[0, 0, 1, 1, 0.6]]), tent('củi', 6.4, 0.8, 0.4, 'đống củi', [[0, 0, 2, 1, 1]]), tent('xe', -2.6, -6.4, 0.2, 'xe bò', [[0, 0, 2.6, 1.6, 1.2]]),
  { id: 'gốc cây', piece: 'gốc cây chặt', at: camp(0, 0), when: () => inside(stage()) },
  { id: 'tro', piece: 'tro trại', at: camp(0, 0), when: () => left() },
  { id: 'mộ', piece: 'mộ trẻ', at: camp(-9.4, -2), when: () => inside(stage()) },
  { id: 'mộ to', piece: 'mộ Bertram', at: camp(-12, -2.2), when: () => stayed() && stage() >= AT.sáng },
  { id: 'áo trẻ', at: camp(1.6, 1.8), when: () => left(), goal: false, text: 'Nhìn chỗ trại cũ', act: (c) => c.say([K, stage() >= AT.sáng ? 'Cái áo này... Giống hệt cái treo trên cờ của chúng.' : 'Tro còn ấm. Họ bỏ lại một cái áo trẻ con.']) },
];
const out = (c, dx, dz) => c.land(...Object.values(c.city(dx, dz)));

// ------------------------------------------------------------ phòng ngai
/** Kael vừa bước vào cung thì cảnh tự diễn. */
export function courtTick(c, pos, dt, room) {
  if (c.live || c.battle.on) return;
  if (room?.id === IN && [AT.thành, AT.họp, AT.sáng].includes(stage()) && dist(c.who('king'), pos) < 5.4) king(c);
}
const draw = (c) => { c.sfx('clang', -12, 1.9); for (let i = 0; i < 4; i++) c.who(`lính ${i}`).look(c.pos); };
function king(c) {
  const n = stage();
  return c.scene(async () => {
    if (n === AT.thành) {
      await c.say([KING, 'Tai tròn. Năm trăm năm rồi mới có một đôi tai tròn đứng trên nền nhà ta. Tên?'], [K, 'Kael.']);
      draw(c); await c.wait(0.5);
      await c.say([MAELOR, 'Cái tên ấy đã giết Aelion!'], [SERA, 'Aelion là ông tôi, không phải ông của các người. Hắn đã cứu người của tôi. Hạ cung xuống.'], [KING, '...Hạ xuống.'], [KING, 'Kẻ mang cái tên ấy năm xưa chết hay sống thì cũng không trẻ thế này. Nhưng ta sẽ không để một cái tên như thế chạm vào sách của ta mà không trả giá.']);
      if (old.arm) { c.burst({ x: c.pos.x, y: c.pos.y + 0.9, z: c.pos.z }, [0.3, 0.08, 0.5], 12, 1.2); c.sfx('hiss', -10, 0.8); await c.say([MAELOR, 'Nhìn xuống chân hắn kìa. Cỏ chết. Thứ nhỏ ra từ tay hắn vừa giết một bụi cỏ sáu trăm tuổi.']); }
      if (old.stone) await c.say([KING, 'Còn một chuyện. Khu rừng phía nam im bặt từ mùa thu. Có kẻ đã móc tim nó ra. Ngươi có biết là ai không?'], [K, '...'], [KING, 'Ta hỏi vậy thôi. Rễ cây đã nói với ta rồi.']);
      if (old.crystal) await c.say([KING, 'Kết giới Peacehaven vỡ cũng là tay ngươi. Mỗi con quái thoát ra từ đó, người của ta phải đếm bằng máu.']);
      await c.say([K, 'Tôi cần người đọc cuốn sách này. Đọc xong tôi sẽ đi.'], [KING, 'Phía bắc có người đang chặt cây của rừng ta. Họ là người, ngươi cũng là người. Đi mà nói chuyện với họ. Xong việc, Oriel sẽ đọc sách cho ngươi.'], [KING, 'Mười năm một nhát rìu, ta còn chịu được. Đêm nào cũng một cây, thì không.']);
      await c.say([K, 'Tay nhà vua đang run.'], [SERA, 'Không. Ngươi nhìn nhầm rồi.']);
      to(AT.rìu); c.save(); return;
    }
    if (n === AT.họp) { await council(c); return; }
    if (n === AT.cầu) { await c.say([KING, 'Trăng chưa lên đỉnh cây. Cầu vẫn cần người.']); if (await c.ask('Tôi quay lại cầu ngay.', 'Cho tôi băng lại vết thương đã.') === 0) await c.enter(BRIDGE); return; }
    if (n === AT.sáng) { await morning(c); return; }
    await c.say([KING, n === AT.rìu ? 'Ta vẫn nghe tiếng rìu. Đi đi.' : n === AT.sách ? (stayed() ? 'Ngươi nhận tội thay cho họ. Được. Vậy mỗi cây họ chặt, ta rút một cung thủ khỏi bờ vực để đi trồng lại. Đấy là giá.' : 'Tiếng rìu tắt rồi. Ta không hỏi họ đi đâu, và ngươi cũng đừng kể. Oriel đang chờ.') : n === AT.tiễn ? 'Seraphina chờ ngươi ở cổng đông. Con bé ghét bị bắt chờ.' : 'Một cái cây con mọc giữa phòng ta sáng nay. Màu bạc. Ta không biết nó từng tên là gì.']);
  });
}

// ------------------------------------------------------------ trại đốn củi
function bertram(c) {
  return c.scene(async () => {
    const n = stage();
    if (n < AT.rìu) { await c.say([BERTRAM, 'Củi không bán. Muốn sưởi thì ngồi xuống, đừng hỏi nhiều.']); return; }
    if (n > AT.rìu) { await c.say([BERTRAM, n < AT.họp ? 'Hai mươi ba người qua được mùa đông này là nhờ cậu. Tôi nhớ. Tôi không có gì để trả, nhưng tôi nhớ.' : 'Tiếng tù và hả? Tôi nghe rồi. Rìu thì chúng tôi có.']); return; }
    if (old.burned) await c.say(['Đứa bé', 'Mẹ ơi, cái tay! Cái tay trên hải đăng!'], [BERTRAM, 'Đứng dậy đi, mọi người. Là người đó đấy. Đêm ấy cả tàu nhìn thấy lửa của cậu ta mà vào bờ.']);
    if (old.sunk) await c.say([BERTRAM, 'Vợ con tôi đi chuyến tàu sau. Đêm đó hải đăng không sáng. Sáng ra tôi nhặt được cái giày của thằng bé. Cậu có việc gì thì nói nhanh lên, tôi còn phải chặt cho xong cái này.']);
    if (old.plague) await c.say([BERTRAM, 'Đứng xa ra, chúng tôi đang ho. Tàu vào bến nhờ cái tiếng thét trên hải đăng. Người bệnh cũng vào theo. Hai ngôi mộ kia là của hai đứa cùng tàu.']);
    await c.say([K, 'Vua Elf muốn các người thôi chặt cây.'], [BERTRAM, 'Chúng tôi chạy từ Đồng Hoang Triumph. Qua ba thành phố, cả ba đều đóng cổng. Hai mươi ba người, một nửa là trẻ con.'],
      [BERTRAM, old.sunk ? 'Cậu nói với tôi về cây à? Tuần trước tôi chôn hai đứa nhỏ chết rét. Cái cây kia bao nhiêu tuổi? Tám trăm? Con tôi mới có bốn tuổi.' : 'Cậu nói với tôi về cây à? Tuần trước tôi chôn hai đứa nhỏ chết rét. Cái cây kia bao nhiêu tuổi? Tám trăm? Con tôi bốn tuổi.']);
    if (await c.ask('Dập lửa, đi ngay trong đêm nay.', 'Cứ ở lại. Tôi sẽ chịu tội với vua.') === 0) {
      await c.say([BERTRAM, 'Đi đâu? Cậu chỉ cho tôi xem đi đâu? Phía bắc à? Ngoài kia không có gì ngoài gió.'], [BERTRAM, 'Không. Lần này thì không. Muốn dập lửa này thì bước qua tôi!']);
      if (!(await c.duel('bertram', { name: 'Bertram', hp: 150, dmg: 12, speed: 2.7, toast: 'Bertram vác rìu chặn trước bếp lửa!' }))) { await c.say([BERTRAM, 'Đi đi. Và đừng quay lại.']); return; }
      await c.say([BERTRAM, '...Dừng tay. Con tôi đang nhìn.'], [BERTRAM, 'Gói đồ lại, mọi người. Lên phía bắc. Người ta bảo quá con dốc có cái hang tránh gió.'], ['Đứa bé', 'Mình lại đi nữa hả ba?']);
      await c.black(() => { choose('camp', 'EXPELLED'); to(AT.sách); });
    } else {
      await c.say([BERTRAM, 'Cậu... nói thật đấy à?'], [K, 'Chặt cây đổ trước, cây sống sau. Còn lại để tôi nói.'], [BERTRAM, 'Cậu chẳng nợ gì chúng tôi cả. Người ta mà tự dưng tốt với mình là tôi sợ lắm.'], [LOGGER, 'Kệ cậu ta, Bertram. Cứ chặt đi. Đêm nay lạnh hơn đêm qua.']);
      choose('camp', 'SHELTERED'); to(AT.sách);
    }
    c.save();
  });
}

// ------------------------------------------------------------ thư viện
function oriel(c) {
  return c.scene(async () => {
    const n = stage();
    if (n !== AT.sách) { await c.say([ORIEL, n < AT.sách ? 'Đức vua chưa cho phép ta mở miệng với ngươi.' : chose('memory') === 'ORIEL' ? 'Có một cô gái cứ tới hỏi thăm ta. Dễ thương lắm. Ngươi có biết cô ấy là con nhà ai không?' : 'Ngươi còn nhớ mình đã đưa cho cuốn sách thứ gì không? Không à. Vậy thì nó lấy đủ rồi.']); return; }
    await c.say([ORIEL, stayed() ? 'Ngươi là kẻ để cho họ chặt tiếp. Ta nghe rồi. Đức vua vẫn giữ lời, còn ta thì chỉ làm theo lời đức vua.' : 'Ngươi là kẻ đuổi họ đi. Rừng cảm ơn ngươi. Ta thì ta nghe có tiếng trẻ con khóc lúc nửa đêm.'], [ORIEL, 'Để sách lên rễ cây. Ừ. Chữ này không đọc bằng mắt.'], [ORIEL, 'Nó đòi một ký ức, còn ấm, của người đang sống. Rồi nó mới chịu nói. Trong thành này còn mình ta biết đọc, vì những người khác đã trả hết rồi.']);
    const mine = await c.ask('Lấy của tôi.', 'Bà đọc đi. Tôi không còn gì để đưa.') === 0;
    if (mine) await c.say([ORIEL, 'Ngươi có ít quá. Một buổi sáng. Một bát cháo. Có ai đó đang thổi cho nguội.'], [K, 'Khoan. Cái đó...']);
    else await c.say([ORIEL, 'Kẻ nào tới đây cũng nói câu ấy. Thôi được. Ta sống lâu, ta còn nhiều.'], [ORIEL, 'Có một đứa bé. Nó tập đi, bám vào đúng cái rễ này. Nó cười. Nó tên là...']);
    c.sfx('glitch', -8, 0.7); c.h._flash?.(new Color(...(mine ? [0.45, 0.2, 0.8] : [0.8, 1, 0.92]), 0.7), 1.2); await c.wait(1.1);
    if (mine) { choose('memory', 'KAEL'); c.rot(10); await c.say([K, '...Buổi sáng đầu tiên tôi tỉnh dậy ở Peacehaven. Có ai ngồi cạnh giường không nhỉ?'], [ORIEL, 'Đừng cố. Chỗ ấy giờ trống rồi.']); }
    else { choose('memory', 'ORIEL'); await c.say([ORIEL, '...Tên là gì nhỉ. Lạ thật. Ta vừa định nói gì với ngươi?']); }
    await c.say(['Trang sách', '"Hắc Thiết không ăn thịt. Nó ăn tên. Người mang nó sẽ quên dần mình là ai, cho tới khi có kẻ khác gọi hộ."'], ['Trang sách', '"Có một giống lúa mì làm nó ngủ. Hạt cuối cùng đã trao cho học trò loài người, cất ở Veritas."'], [ORIEL, 'Veritas. Trường học trong lòng Kinh đô Aurelia. Đường tới đó qua Trấn Dawnlight, mà Dawnlight thì đang chặn mọi người lạ.']);
    S.add_codex('RELIC_SILVER_PAGE');
    c.sfx('horn', -4, 0.6); c.h._shake(0.12, 1.4); await c.wait(1.1); c.sfx('horn', -7, 0.52); await c.wait(0.8); c.sfx('horn', -9, 0.7);
    await c.say([ORIEL, 'Từ phía bắc. Lần này không phải một chiếc.'], [ORIEL, 'Chạy tới cung đi. Nhanh lên.']);
    c.h._set_clock(20.6 * 60); to(AT.họp); c.save();
  });
}

// ------------------------------------------------------------ hội đồng trong đêm
async function council(c) {
  await c.say([LIOREN, 'Ba nghìn. Có thể hơn. Chúng cầm đuốc đi theo đường đèn.'], [KING, 'Suốt năm trăm năm ta dệt màn sương ấy bằng tuổi thọ của mình. Một đêm là rách. Kael, ngươi thắp đèn, ngươi cũng biết vì sao chúng tới được đây.'], [K, 'Tôi biết.'],
    [LIOREN, 'Chúng xuống từ Dãy Photonic. Cửa bắc của Người Lùn bỏ trống từ ngày họ dời sang Iron-Soul. Không còn ai đốt lửa báo.'], [KING, 'Năm ấy Durinor xin ta phép hàn băng. Ta đóng cổng. Ta nghĩ mình đang phạt Người Lùn.'],
    [SERA, 'Chỉ có một lối qua khe vực là Cầu Rễ Bạc. Sao không chặt cầu?'], [KING, 'Cầu ấy là rễ của Đại Thụ Mẹ. Chặt nó, cả thành phố chết trước khi orc tới. Ta có thể gọi rễ lên, một lần. Nhưng cần thời gian.'], [K, 'Bao lâu?'], [KING, 'Tới khi trăng lên đỉnh cây. Đừng để một tên nào qua được cầu.']);
  const debts = [old.crystal && [SERA, 'Nửa đội của ta vẫn kẹt ở phía nam vì đám quái Peacehaven. Hàng sẽ mỏng.'], old.lyra && [LIOREN, 'Còn hai người đi dò quanh nhà thờ Peacehaven từ mùa thu thì không về. Không ai biết vì sao. Thiếu họ, mỗi loạt tên sẽ chậm hơn.'], old.stone && [KING, 'Rừng phía nam không còn tim để đáp lời. Loạt tên nào ta gọi cũng sẽ tới muộn.'], stayed() && [MAELOR, 'Mười cung thủ đang đi trồng lại cây cho đám người của hắn. Giờ thì hắn tự đếm xem thiếu bao nhiêu mũi tên.']].filter(Boolean);
  if (debts.length) await c.say(...debts);
  await c.say([LIOREN, 'Dân Xóm Rêu vẫn ở bên kia cầu. Mười một người. Họ đang chạy về đây, nhưng đuốc của orc ở ngay sau lưng họ.'], [SERA, 'Nếu dựng rào cọc giữa cầu thì phải dựng bây giờ.']);
  const i = await c.ask('Dựng rào chắn ngay. Không chờ được nữa.', 'Để cầu trống cho họ chạy qua.');
  choose('moss', i ? 'OPEN' : 'BARRED');
  if (i) await c.say([MAELOR, 'Mười một người, đổi lấy cả thành phố không có rào. Con người tính toán lạ thật.'], [KING, 'Họ là người Elf, Maelor. Hắn vừa chọn thay cho ngươi đấy.']);
  else await c.say([LIOREN, 'Họ đã nhìn thấy cầu rồi. Họ đang vẫy.'], [SERA, '...Dựng rào đi. Ta sẽ đứng ở đó. Phải có người nhìn họ.']);
  await c.say([SERA, 'Cầm lấy cái tù và này. Thổi lên, chỉ vào đâu là tên của ta rơi xuống đó.']);
  s('phase', 0); s('line', null); c.h._set_clock(22 * 60); to(AT.cầu); c.save();
  await c.enter(BRIDGE);
}

// ------------------------------------------------------------ sáng hôm sau
async function morning(c) {
  await c.say([KING, 'Lại gần đây. Tay này không nhấc lên được nữa, ngươi phải tự tới mà cầm.'], [KING, 'Sương không còn. Ta cũng không dệt lại được. Từ hôm nay, rừng này phải học cách có hàng xóm.'],
    [KING, 'Mà mặt bắc thì vẫn trống. Chừng nào Dãy Photonic chưa có người về giữ cửa, sang năm sẽ lại có một đạo quân khác. Năm trăm năm trước ta đóng cổng trước mặt Durinor. Giờ ta phải viết cho ông ấy một lá thư mà ta không biết bắt đầu thế nào.'],
    [KING, 'Aelion gửi cho ta một lá thư trước trận cuối. Nó viết: "Có một người đi cạnh Kael. Nếu chỉ một người trong chúng con về, con mong là người ấy." Nó quên viết tên.'], [KING, 'Cháu gái nó đọc lá thư ấy từ hồi còn chưa giương nổi cung. Nó sẽ không để yên đâu.'],
    [KING, 'Ngươi mang cái tên ta căm ghét nhất, và đứng trên cây cầu ấy tới phút cuối. Ta không hiểu. Ta già rồi, ta chịu được việc không hiểu.']);
  if (stayed()) await c.say([MAELOR, 'Người đốn củi tên Bertram chết ở giữa cầu. Trong tay ông ta vẫn còn cái rìu đã chặt cây của chúng ta.'], [KING, 'Khắc tên ông ta lên cột cầu. Bằng chữ của ông ta.']);
  if (left()) await c.say([LIOREN, 'Trên cờ của chúng có treo áo trẻ con. Áo của con người. Ta không biết lấy ở đâu.'], [K, '...']);
  await c.say([KING, 'Hai lá thư. Lá này cho Trấn Dawnlight. Nó giới thiệu ngươi, và nó cầu viện. Năm trăm năm rồi Sylvalen mới lại xin loài người một điều gì.'], [KING, 'Lá kia gửi Vua Durinor ở Dãy Iron-Soul. Bên trong chỉ có một câu. Ta mất cả đêm mới viết xong câu ấy.']);
  S.give_item('item_caelor_letter'); S.give_item('item_durinor_letter'); if (!step(5)) setStep(5, 1);
  await c.say([KING, 'Đi đi. Seraphina chờ ở cổng đông. Nó bảo có thứ muốn đưa cho ngươi.']);
  to(AT.tiễn); c.save();
}
function farewell(c) {
  return c.scene(async () => {
    await c.say([SERA, 'Ta đi với ngươi.'], [K, 'Chân cô còn đang băng.'], [SERA, 'Chân thì đi bộ được. Đường dài thì ta có con tuần lộc. Ngươi cứ lo con ngựa của ngươi.'], [K, 'Còn đội tuần rừng?'], [SERA, 'Lioren giữ. Đội còn mười bốn người, bớt ta là mười ba. Đêm nào rừng cháy mà ta không có ở đây thì đó là lỗi của ta.'],
      [SERA, 'Ông ta viết có một người đi cạnh Kael tới trận cuối. Ta muốn biết người ấy là ai, và vì sao cây cung chỉ kêu khi ngươi nói tên mình.']);
    await c.say(chose('scout') === 'CHASED' ? [SERA, 'Lông tên này là của Taniel. Cậu ấy vót nó hôm trước khi ngươi thắp đèn. Giữ lấy.'] : [SERA, 'Taniel vót cái này, từ hồi còn hai tay. Cậu ấy bảo đưa cho ngươi. Ta không hỏi cậu ấy vì sao.']);
    S.give_item('item_sera_feather'); const f = c.who('farewell'); Object.assign(c.pal.a, { x: f.x, y: f.y, z: f.z }); c.pal.trail = [{ x: f.x, y: f.y, z: f.z }]; c.pal.placed = true;
    to(AT.xong); c.save();
    c.h._toast('Seraphina đi cùng bạn.'); c.h._toast('Hết Chương 3: Lá Bạc Trong Sương');
  });
}
const mother = (c) => c.scene(async () => {
  await c.say([MOTHER, 'Ngươi từ phía nam tới phải không? Con trai ta đi dò đường quanh nhà thờ Peacehaven từ mùa thu. Hai đứa đi cùng nhau.'], [MOTHER, 'Nó hay quên ăn. Ngươi có gặp nó không?'], [K, '...Không. Tôi không gặp.']);
  if (stage() >= AT.sáng) await c.say([MOTHER, 'Đêm qua ta cứ nghĩ nó sẽ về kịp trận đánh. Chắc đường xa.']); else await c.say([MOTHER, 'Ừ. Rừng rộng lắm. Ta vẫn để đèn.']);
});

/** Lời dân Sylvalen buột miệng, đổi theo chuyện vừa xảy ra (sylvalen/people.js TALK). null: như cũ. */
export function gossip() {
  const n = stage(); if (n < AT.thành) return null;
  if (n < AT.sáng) return { dân: ['Tên nó là Kael. Kael thật đấy.', n > AT.rìu && stayed() ? 'Đêm qua lại thêm một cây nữa đổ. Hắn bảo cứ để họ chặt.' : 'Sương tan rồi. Từ bé tới giờ ta chưa thấy trời rộng thế này.', 'Đừng để trẻ con lại gần hắn.'], nàng: ['Hắn thắp đèn. Chính hắn.', 'Nghe bảo Seraphina đứng ra nhận nợ cho hắn.', 'Hoa chuông đêm nay không sáng.'], tuần: ['Bỏ tay khỏi chuôi kiếm.', 'Thủ lĩnh tha cho ngươi. Ta thì đang nghĩ.'], quý: ['Cái tên ấy, trong thành này, giữa ban ngày.', 'Đức vua ho cả đêm.'] };
  return { dân: ['Mỗi cái cây bạc trên đồi là một tên orc. Đừng cho trẻ con trèo.', chose('moss') === 'OPEN' ? 'Mười một người Xóm Rêu còn sống. Nhà ta đang cho ba người ngủ nhờ.' : 'Xóm Rêu không ai về. Bên kia rào họ gọi tên chúng ta. Gọi từng người một.', 'Một phần ba lá của Đại Thụ Mẹ rụng trong một đêm.'],
    nàng: ['Tóc đức vua bạc hết rồi.', stayed() ? 'Người đốn củi ấy chết trên cầu của chúng ta. Vợ ông ta hỏi ta xin một bó hoa.' : 'Ai lại treo áo trẻ con lên cờ. Lấy đâu ra áo trẻ con...', chose('memory') === 'ORIEL' ? 'Oriel gặp con gái mà chào như người lạ.' : 'Con người ấy không nhớ nổi tên người đã nấu cháo cho mình.'],
    tuần: ['...Đi đi. Đường này ngươi đi được.', chose('scout') === 'CHASED' ? 'Ta mang áo của Taniel về cho mẹ cậu ấy. Bà hỏi áo còn giặt được không.' : 'Taniel tập thổi tù và bằng một tay. Nghe dở lắm. Không ai bảo cậu ấy dừng.', 'Lính Người Lùn mà còn ở cửa bắc thì đêm qua đâu có thế.'],
    quý: ['Ta đã giương cung vào hắn. Ta vẫn chưa quyết là mình sai.', 'Đức vua viết thư cho Người Lùn. Tay run tới ba lần phải thay giấy.'] };
}
