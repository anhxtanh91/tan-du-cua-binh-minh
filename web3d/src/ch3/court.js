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
  if (c.live || c.battle.on || c.ch.gallery) return;
  if (room?.id === IN && [AT.thành, AT.họp, AT.sáng].includes(stage()) && dist(c.who('king'), pos) < 5.4) king(c);
}
/** Kael nói tên mình giữa phòng ngai. */
const audience = (c) => c.film.play(IN, async (f) => {
  const ki = f.take('king'), el = f.take('elder'), se = f.take('sera_in'), li = f.take('lio_in'), guards = [0, 1, 2, 3].map((i) => f.take(`lính ${i}`)), look = (l, dx, dz) => { for (const a of l) f.face(a, dx, dz); };
  f.kael(0, 1.9, 0, -1); look([ki], 0, 1); look([el, se], 0, 1); f.view([0, 4.8, 9.4], [0, 1.4, -2]); await f.pan([0, 1.9, 4.6], [0, 1.6, -3], 3.6);
  await c.say([KING, 'Tai tròn.']); await c.wait(0.8); await c.say([KING, 'Tên?'], [K, 'Kael.']);
  // cung giương lên từ bốn phía
  c.sfx('clang', -12, 1.9); const aim = guards.map((a) => { const x = a.x - f.o.x, z = a.z - f.o.z, ry = Math.atan2(-x, 1.9 - z); a.look(c.pos); return f.prop('tên giương', x + Math.sin(ry) * 0.25, 1.1, z + Math.cos(ry) * 0.25, ry); }); for (const m of aim) m.scale.setScalar(1.25);
  f.view([-4.7, 1.7, 4.4], [1.4, 1.15, 0.6]); await c.wait(1.2); await c.say([MAELOR, 'Cái tên ấy đã giết Aelion!']);
  f.view([2.6, 1.7, 5], [0.3, 1.1, 0.8]); await f.walk(se, 0.1, 0.7, 3); f.face(se, -0.5, -1); await c.wait(0.5); await c.say([SERA, 'Aelion là ông tôi. Bắn thì bắn qua tôi trước.']);
  f.view([1.6, 1.7, 1.1], [0, 1.35, -3]); await c.wait(1.8); await c.say([KING, 'Hạ xuống.']); for (const m of aim) f.drop(m); c.sfx('hiss', -20, 1.8);
  if (old.arm) {      // dịch từ tay Kael nhỏ xuống, cỏ chết loang ra tới chân Maelor
    const dead = f.prop('cỏ chết', 0.25, 0.02, 1.7); dead.scale.setScalar(0.1); f.view([1.5, 1.3, 3.8], [0.1, 0.25, 1.6]); f.puff(0.25, 0.8, 1.8, [0.3, 0.08, 0.5], 12, 1.1); c.sfx('hiss', -10, 0.8); await c.anim(2.6, (u) => dead.scale.set(0.1 + u * 2, 1, 0.1 + u * 1.8)); f.view([-0.6, 1.7, 1.6], [-2.7, 1.2, -1.7]); f.walk(el, -3.3, -2.1, 1); await c.wait(1.3);
  }
  if (old.stone) { f.view([1.6, 1.7, 1.1], [0, 1.35, -3]); await c.say([KING, 'Khu rừng phía nam im bặt từ mùa thu.']); f.view([1.1, 1.6, 3.9], [0, 1.15, 1.9]); await c.wait(1.6); await c.say([K, '...']); }
  if (old.crystal) {      // Lioren đặt ba bao tên không còn chủ xuống trước mặt Kael
    f.view([2.4, 2, 5], [0.7, 0.5, 1.4]); await f.walk(li, 1.2, 1.3, 2); f.face(li, -1, 0.4); f.kneel(li); for (let i = 0; i < 3; i++) { f.prop('bao tên', 0.1 + i * 0.1, 0.02, 1.05 + i * 0.24, 0.2 - i * 0.2); c.sfx('clang', -22, 0.8 + i * 0.1); await c.wait(0.55); } await c.say([LIOREN, 'Đường từ Peacehaven về. Ba người.']); f.kneel(li, false); f.walk(li, 4, 0.2, 1.8);
  }
  f.view([1.4, 1.9, 4.8], [0, 1.1, 0]); await c.say([K, 'Tôi cần người đọc cuốn sách này. Đọc xong tôi sẽ đi.']);
  // tiếng rìu từ phía bắc: cả phòng giật mình, tóc nhà vua rụng một chiếc lá
  c.sfx('clang', -10, 0.35); c.h._shake(0.05, 0.3); look([...guards, el, li], 0.2, -1); await c.wait(0.9); c.sfx('clang', -8, 0.32); c.h._shake(0.07, 0.3); await c.wait(0.5); f.view([-1.6, 1.7, 1], [0, 1.35, -3]); f.leaves(0, 1.9, -2.6, 4, 0.3); c.sfx('clang', -4, 0.26); c.h._shake(0.12, 0.6); await c.wait(2.2);
  await c.say([KING, 'Đêm nào cũng một cây. Chúng là người. Ngươi cũng là người. Đi mà nói chuyện với chúng, rồi Oriel sẽ đọc sách cho ngươi.']);
  f.leaves(0.2, 1.6, -2.4, 6, 0.4); await f.pan([-0.9, 1.4, 0], [0, 1.05, -3], 1.6); for (let i = 0; i < 6; i++) { ki.x = f.o.x + (i % 2 ? 0.02 : -0.02); await c.wait(0.12); } ki.x = f.o.x;      // tay nhà vua run
  f.view([0.4, 1.7, 4.4], [0.1, 1.2, -2]); await f.walk(se, 0.05, 0, 1.6); f.face(se, 0, 1); await c.wait(0.8); await c.say([SERA, 'Ngươi nhìn nhầm rồi. Đi đi.']);
});
function king(c) {
  const n = stage();
  return c.scene(async () => {
    if (n === AT.thành) {
      await audience(c);
      to(AT.rìu); c.save(); return;
    }
    if (n === AT.họp) { await council(c); return; }
    if (n === AT.cầu) { await c.say([KING, 'Trăng chưa lên đỉnh cây. Cầu vẫn cần người.']); if (await c.ask('Tôi quay lại cầu ngay.', 'Cho tôi băng lại vết thương đã.') === 0) await c.enter(BRIDGE); return; }
    if (n === AT.sáng) { await morning(c); return; }
    await c.say([KING, n === AT.rìu ? 'Ta vẫn nghe tiếng rìu. Đi đi.' : n === AT.sách ? (stayed() ? 'Ngươi nhận tội thay cho họ. Được. Vậy mỗi cây họ chặt, ta rút một cung thủ khỏi bờ vực để đi trồng lại. Đấy là giá.' : 'Tiếng rìu tắt rồi. Ta không hỏi họ đi đâu, và ngươi cũng đừng kể. Oriel đang chờ.') : n === AT.tiễn ? 'Seraphina chờ ngươi ở cổng đông. Con bé ghét bị bắt chờ.' : 'Một cái cây con mọc giữa phòng ta sáng nay. Màu bạc. Ta không biết nó từng tên là gì.']);
  });
}

// ------------------------------------------------------------ trại đốn củi
/** Hai mươi ba người đi về phía bắc. Đứa bé đánh rơi cái áo. */
async function exodus(c, f) {
  let line, kid;
  await f.dark(() => {
    choose('camp', 'EXPELLED'); to(AT.sách); c.h._set_clock(18.6 * 60); f.kael(3, 5.4, -0.4, -1);
    line = [['porter', -1, -9], ['farmer', 0.6, -7.6], ['grandma', -1.8, -6.4], ['hanna', 0.2, -5.2], ['farmer', -1.2, -4], ['lady', 0.8, -2.8], ['porter', -0.8, -1.6]].map(([k, x, z]) => { const a = f.extra(k, x, z, { tint: [0.76, 0.74, 0.72], dir: [0, -1] }); a.pack = f.prop('tay nải', x + 0.3, 0.7, z + 0.1); return a; }); kid = f.extra('kid', 0.5, 0.6, { tint: [0.85, 0.8, 0.78], dir: [0, -1] });
    f.view([2.4, 5, 12], [0, 0.8, -3]);
  });
  const go = line.map((a) => f.walk(a, a.x - f.o.x, a.z - f.o.z - 11, 1)); c.anim(12, () => { for (const a of line) a.pack.position.set(a.x + 0.28, a.y + 0.3, a.z + 0.06); });
  c.sfx('hiss', -22, 0.4); f.pan([1.4, 2.6, 7.4], [0.2, 0.8, -4], 5); await f.walk(kid, 0.4, -1.6, 0.8);
  f.face(kid, 0.5, 1); await c.wait(1.8); f.prop('áo trẻ', 0.6, 0.02, -1.3); f.face(kid, 0, -1); f.walk(kid, 0.2, -13, 1.5);      // nó ngoái lại nhìn Kael rồi chạy theo, áo rơi khỏi tay
  f.view([1.4, 0.9, 1], [0.4, 0.2, -3]); await f.pan([1.7, 1.2, 1.6], [0.2, 0.5, -8], 5); await Promise.all(go);
  await f.dark(() => { f.cam = null; });
}
/** Bertram dúi bát cháo vào tay Kael, rồi đi chặt cái cây cuối cùng của đêm. */
async function oneMore(c, f) {
  const b = f.take('bertram'), kid = f.take('l4'); choose('camp', 'SHELTERED'); f.kael(1.9, 3, -0.6, -1); f.face(b, 0.6, 1); f.view([3.6, 1.9, 6], [1.2, 1, 1.9]); const bowl = f.prop('bát cháo', 0.95, 0.85, 1.8); bowl.scale.setScalar(0.6);
  await c.wait(0.7); await c.anim(0.8, (u) => bowl.position.set(f.o.x + 0.95 + u * 0.65, f.o.y + 0.85, f.o.z + 1.8 + u * 0.95)); await c.wait(0.8); await c.say([BERTRAM, 'Cầm đi. Người ta mà tự dưng tốt với mình là tôi sợ lắm.']); f.drop(bowl);
  f.pan([1.6, 2.6, 7], [0, 1, -3], 3); await f.walk(b, 2, -4.4, 2.6); f.view([4.4, 1.7, 6.6], [1.2, 0.8, 2.8]); f.walk(kid, 1.2, 3.6, 1.6);
  for (let i = 0; i < 4; i++) { c.sfx('clang', -8, 0.36); c.h._shake(0.05, 0.2); await c.wait(0.75); }
  await f.walk(kid, 1.4, 3.3, 1.2); f.face(kid, 1, -0.2); { const b2 = f.prop('bát cháo', 1.6, 0.6, 3.45); b2.scale.setScalar(0.6); } await c.wait(1.3);      // Kael đưa bát cháo cho đứa bé
  c.sfx('hiss', -4, 0.3); c.sfx('clang', 0, 0.2); c.h._shake(0.28, 1.2); f.turn(0, -1); f.view([1.6, 1.7, 7.6], [1.4, 1.7, -2]); f.leaves(1.4, 3, 2.6, 16, 1.7); await c.wait(3.6);      // cây đổ: lá bạc rơi khắp trại
}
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
      await c.say([BERTRAM, '...Dừng tay. Con tôi đang nhìn.'], [BERTRAM, 'Gói đồ lại, mọi người.'], ['Đứa bé', 'Mình lại đi nữa hả ba?']);
      await c.film.play(CAMP, (f) => exodus(c, f));
    } else {
      await c.say([BERTRAM, 'Cậu... nói thật đấy à?']);
      await c.film.play(CAMP, (f) => oneMore(c, f));
      to(AT.sách);
    }
    c.save();
  });
}

// ------------------------------------------------------------ thư viện
const VOID = -34;      // ký ức diễn trong khoảng đen sau thư viện, không có gì chung quanh
/** Từng mảnh của ký ức tan thành lá bạc, trước hết là người. */
async function melt(c, f, list) { for (const [m, x, y, z, a] of list) { f.leaves(x, y, z, a ? 16 : 9, a ? 0.45 : 0.8); f.puff(x, y, z, [0.8, 1.1, 1.1], 12, 1.5); c.sfx('hiss', -14, 1.3); if (a) m.hidden = true; else m.visible = false; await c.wait(a ? 1.7 : 0.8); } }
/** Ký ức của Kael: buổi sáng đầu tiên, có người ngồi thổi cho nguội bát cháo. */
async function breakfast(c, f) {
  const z = VOID, p = [c.pos.x - f.o.x, c.pos.z - f.o.z], ori = f.take('oriel');
  f.view([1.6, 2, 2.4], [0.2, 0.9, -1.8]); c.sfx('glitch', -10, 0.7); for (let i = 0; i < 5; i++) { f.puff(0.2, 1, -2, [0.45, 0.25, 0.9], 8, 0.7 + i * 0.3); await c.wait(0.25); }
  f.flash([0.45, 0.2, 0.8], 0.8, 1.2); const bed = f.prop('giường ký ức', 0, 0, z), bowl = f.prop('bát cháo', 0.55, 0.6, z + 0.15), warm = { tint: [1.15, 1.02, 0.82], glow: true }, me = f.extra('kael', -0.5, z - 0.35, { ...warm, dir: [1, 0.2] }), her = f.extra('maren', 0.95, z + 0.3, { ...warm, dir: [-1, 0] }); me.lift = 0.1; her.lift = -0.05;
  f.view([0.6, 2.2, z + 6.4], [0, 0.9, z]); await f.pan([0.4, 1.5, z + 3.9], [0.2, 0.95, z], 3.4); for (let i = 0; i < 4; i++) { f.puff(0.55, 0.85, z + 0.2, [0.9, 0.9, 0.85], 4, 0.6); await c.wait(0.55); }      // hơi nóng bốc lên, người ấy thổi
  await f.walk(her, 0.72, z + 0.3, 0.4); await c.wait(1); c.sfx('glitch', -14, 0.5); await melt(c, f, [[her, 0.75, 0.9, z + 0.3, 1]]); f.face(me, 0, 1); await c.wait(0.9); await melt(c, f, [[bowl, 0.55, 0.7, z + 0.2], [bed, 0, 0.5, z]]); await c.wait(0.8);
  f.flash([0.45, 0.2, 0.8], 0.7, 1); f.kael(...p, 0, -1); f.face(ori, p[0] - 0.2, p[1] + 0.9); f.view([p[0] + 1.7, 1.6, p[1] + 2.4], [p[0], 1.1, p[1]]); await c.wait(1.2);
  await c.say([K, 'Có ai ngồi cạnh giường không nhỉ?'], [ORIEL, 'Đừng cố.']);
}
/** Ký ức của Oriel: con gái tập đi, bám vào cái rễ này. */
async function firstSteps(c, f) {
  const z = VOID, ori = f.take('oriel'), p = [c.pos.x - f.o.x, c.pos.z - f.o.z];
  f.view([1.6, 2, 2.4], [0.2, 0.9, -1.8]); f.face(ori, 0, -1); c.sfx('glitch', -10, 0.9); for (let i = 0; i < 5; i++) { f.puff(0.2, 1, -2, [0.7, 1.1, 1], 8, 0.7 + i * 0.3); await c.wait(0.25); }
  f.flash([0.8, 1, 0.92], 0.8, 1.2); const r = f.prop('rễ ký ức', 0, 0, z), warm = { tint: [1.15, 1.08, 0.9], glow: true }, mom = f.extra('oriel', 1.9, z + 0.35, { ...warm, dir: [-1, 0] }), kid = f.extra('girl', -1.7, z + 0.2, { ...warm, scale: 0.55, dir: [1, 0] }); mom.lift = -0.42;
  f.view([0, 2, z + 6.2], [0, 0.7, z]); f.pan([0.3, 1.2, z + 4], [0.3, 0.6, z], 6); await f.walk(kid, -0.7, z + 0.25, 0.42); f.kneel(kid); c.sfx('clang', -26, 2.4); await c.wait(0.8); f.kneel(kid, false); await c.wait(0.4); await f.walk(kid, 0.9, z + 0.3, 0.55); await c.wait(0.5);      // ngã, đứng dậy, đi tiếp về phía mẹ
  c.sfx('glitch', -14, 0.6); await melt(c, f, [[kid, 0.9, 0.5, z + 0.3, 1]]); await c.wait(1.1); mom.lift = 0; f.face(mom, -0.4, 1); await c.wait(0.8); await melt(c, f, [[r, 0, 0.4, z]]);
  f.flash([0.8, 1, 0.92], 0.7, 1); f.face(ori, 0, -1); f.view([1.7, 1.6, 1.6], [0.2, 1.1, -1]); await c.wait(1.3); f.face(ori, p[0] - 0.2, p[1] + 0.9); await c.wait(0.8);
  await c.say([ORIEL, 'Ta vừa định nói gì với ngươi?']);
}
function oriel(c) {
  return c.scene(async () => {
    const n = stage();
    if (n !== AT.sách) { await c.say([ORIEL, n < AT.sách ? 'Đức vua chưa cho phép ta mở miệng với ngươi.' : chose('memory') === 'ORIEL' ? 'Có một cô gái cứ tới hỏi thăm ta. Dễ thương lắm. Ngươi có biết cô ấy là con nhà ai không?' : 'Ngươi còn nhớ mình đã đưa cho cuốn sách thứ gì không? Không à. Vậy thì nó lấy đủ rồi.']); return; }
    await c.say([ORIEL, stayed() ? 'Ngươi là kẻ để cho họ chặt tiếp. Ta nghe rồi. Đức vua vẫn giữ lời, còn ta thì chỉ làm theo lời đức vua.' : 'Ngươi là kẻ đuổi họ đi. Rừng cảm ơn ngươi. Ta thì ta nghe có tiếng trẻ con khóc lúc nửa đêm.'], [ORIEL, 'Để sách lên rễ cây. Nó đòi một ký ức còn ấm, rồi nó mới chịu nói.']);
    const mine = await c.ask('Lấy của tôi.', 'Bà đọc đi. Tôi không còn gì để đưa.') === 0;
    await c.film.play(LIB, (f) => (mine ? breakfast(c, f) : firstSteps(c, f)));
    choose('memory', mine ? 'KAEL' : 'ORIEL'); if (mine) c.rot(10);
    await c.say(['Trang sách', '"Hắc Thiết không ăn thịt. Nó ăn tên. Người mang nó sẽ quên dần mình là ai, cho tới khi có kẻ khác gọi hộ."'], ['Trang sách', '"Có một giống lúa mì làm nó ngủ. Hạt cuối cùng đã trao cho học trò loài người, cất ở Veritas."'], [ORIEL, 'Veritas. Trường học trong lòng Kinh đô Aurelia. Đường tới đó qua Trấn Dawnlight, mà Dawnlight thì đang chặn mọi người lạ.']);
    S.add_codex('RELIC_SILVER_PAGE');
    c.sfx('horn', -4, 0.6); c.h._shake(0.12, 1.4); await c.wait(1.1); c.sfx('horn', -7, 0.52); await c.wait(0.8); c.sfx('horn', -9, 0.7);
    await c.say([ORIEL, 'Chạy tới cung đi. Nhanh lên.']);
    c.h._set_clock(20.6 * 60); to(AT.họp); c.save();
  });
}

// ------------------------------------------------------------ hội đồng trong đêm
/** Sa bàn giữa phòng ngai kể hết: quân từ đâu tới, theo đường nào, còn bao nhiêu người giữ cầu. Trả về lựa chọn của Kael. */
async function warTable(c, f) {
  const li = f.take('lio_in'), se = f.take('sera_in'), el = f.take('elder'), ki = f.take('king'), M = f.prop('sa bàn', 0, 0.02, 0.5), top = [[0, 3.7, 3.7], [0, 0.1, 0.45]], put = (a, x, z, dx, dz) => { a.x = f.o.x + x; a.z = f.o.z + z; f.face(a, dx, dz); };
  put(li, 3.2, -0.4, -1, 0.4); put(se, 3, 1.6, -1, -0.3); put(el, -3.1, -0.6, 1, 0.4); f.kael(-1.4, 3, 0.4, -1); f.view([0, 4.6, 9], [0, 0.8, 0]); await f.pan([0, 3.2, 5.4], [0, 0.4, 0.2], 2.2);
  await c.say([LIOREN, 'Ba nghìn. Có thể hơn.']);
  f.view([0, 1.1, 1.6], [0, 0.35, -1.4]); c.sfx('horn', -16, 0.45); await c.wait(0.7); c.anim(9, (u) => M.march(u * 0.86)); await c.wait(2);      // đuốc đổ ra từ cái cổng không ai canh
  await c.say([K, 'Cái cổng ấy không có ai canh à?'], [KING, 'Người Lùn canh. Cho tới năm họ gõ cửa nhà ta, và ta không mở.']);
  f.view([1.5, 1.7, 2], [0, 0.2, -0.4]); f.pan([1.1, 1.4, 1.9], [0, 0.2, 0], 5); for (const l of M.lamps) { l.scale.setScalar(1.7); c.sfx('clang', -22, 2); await c.wait(0.8); }      // từng ngọn đèn Kael đã thắp loé lên đúng lúc dòng đuốc đi qua
  f.view([-0.3, 1.6, 5.2], [-1.4, 1.2, 3]); f.turn(0.4, -1); await c.wait(1.7);
  f.view(...top); f.pan([0, 2.4, 2.6], [0, 0.1, 0.7], 2.4); await c.wait(1); await c.say([SERA, 'Chỉ có một cây cầu. Chặt nó đi.']);
  f.flash([0.7, 1, 0.9], 0.25, 0.6); f.puff(0, 0.6, 1.8, [0.8, 1.2, 1.1], 14, 1.2); c.sfx('hiss', -8, 0.5); f.view([1.4, 1.8, 1], [0, 1.3, -3]); f.leaves(0, 1.9, -2.6, 9, 0.5); await c.wait(1.7);      // cô vừa chạm vào cây cầu thì chính nhà vua rụng lá
  await c.say([KING, 'Rễ của Đại Thụ Mẹ đấy. Chặt nó thì khỏi cần orc.'], [KING, 'Ta gọi rễ dậy được, một lần. Giữ cầu cho ta tới khi trăng lên đỉnh cây.']);
  // các món nợ: từng đốm cung thủ trên sa bàn tắt đi
  const lose = async (n, line) => { f.view([0.2, 1.3, 2.6], [0, 0.2, 1]); await c.wait(0.4); for (const m of M.bows.filter((q) => q.visible).slice(-n)) { m.visible = false; c.sfx('hiss', -20, 1.6); await c.wait(0.28); } await c.say(line); };
  if (old.crystal) await lose(4, [SERA, 'Nửa đội của ta còn kẹt ở phía nam. Vì đám quái Peacehaven.']);
  if (old.lyra) await lose(2, [LIOREN, 'Hai người đi dò quanh nhà thờ Peacehaven thì không về.']);
  if (old.stone) await lose(2, [KING, 'Rừng phía nam không còn tim để đáp lời ta.']);
  if (stayed()) await lose(3, [MAELOR, 'Mười cung thủ đang đi trồng lại cây cho đám người của hắn.']);
  // mười một đốm trắng ở bên kia cầu
  f.view([-1.3, 1.2, 1.5], [-1.2, 0.2, -0.3]); for (const m of M.moss) m.visible = true; c.sfx('clang', -24, 2.2); await c.wait(0.8); await c.say([LIOREN, 'Dân Xóm Rêu. Mười một người, vẫn ở bên kia.']);
  const from = M.moss.map((m) => m.position.clone()); f.pan([0.5, 1.1, 1.9], [-0.1, 0.2, 0.3], 3.4); c.anim(3.4, (u) => { M.moss.forEach((m, k) => m.position.set(from[k].x * (1 - u) + (k % 3 - 1) * 0.05 * u, 0.2, from[k].z + (0.28 - from[k].z) * u * 0.9)); M.march(0.86 + u * 0.08); }); await c.wait(3.4);      // họ chạy về phía cầu, dòng đỏ sát sau lưng
  const i = await c.ask('Dựng rào chắn ngay. Không chờ được nữa.', 'Để cầu trống cho họ chạy qua.');
  if (i) { c.anim(1.4, (u) => M.moss.forEach((m, k) => m.position.set((k % 3 - 1) * 0.05, 0.22, 0.28 + u * (0.7 + k * 0.03)))); await c.wait(1.6); await c.say([MAELOR, 'Mười một người, đổi lấy cả thành phố không có rào.'], [KING, 'Họ là người Elf, Maelor. Hắn vừa chọn thay cho ngươi đấy.']); }
  else { c.sfx('clang', -6, 0.5); f.puff(0, 0.3, 1.1, [0.5, 0.4, 0.28], 10, 0.9); await c.wait(0.9); for (const m of M.moss) { m.visible = false; await c.wait(0.16); } await c.wait(1); f.view([1.4, 1.6, 4], [3, 1.3, 1.6]); f.face(se, 0, -1); await c.wait(1.2); await c.say([SERA, 'Ta sẽ đứng ở rào. Phải có người nhìn họ.']); }
  f.view([0.4, 1.8, 5.4], [-0.2, 1.1, 2.4]); f.face(se, -1, 0.5); await f.walk(se, -0.5, 2.5, 1.4); await c.say([SERA, 'Tù và. Thổi lên, chỉ vào đâu là tên của ta rơi xuống đó.']);
  return i;
}
async function council(c) {
  const i = await c.film.play(IN, (f) => warTable(c, f));
  choose('moss', i ? 'OPEN' : 'BARRED');
  s('phase', 0); s('line', null); c.h._set_clock(22 * 60); to(AT.cầu); c.save();
  if (!c.show) await c.enter(BRIDGE);
}

// ------------------------------------------------------------ sáng hôm sau
async function morning(c) {
  await c.film.play(IN, async (f) => {
    const ki = f.take('king_old'), el = f.take('elder'), li = f.take('lio_in'); f.kael(0, 1.8, 0, -1); f.face(ki, 0, 1); f.prop('cây non', -1.3, 0.02, 0.4); f.prop('giấy vò', -1.4, 0.05, -1.9); for (let i = 0; i < 3; i++) f.leaves((i - 1) * 2, 0.4, 0, 9, 1.6);
    f.view([-2.6, 0.7, 2.6], [-1.2, 0.45, 0.2]); await f.pan([-0.6, 1.9, 5], [0, 1.3, -2.4], 4);      // cây non bạc mọc giữa nền, rồi tới mái tóc trắng trên ngai
    const l1 = f.prop('thư', 0.42, 0.95, -2.45), l2 = f.prop('thư', -0.2, 0.86, -2.6); f.view([1.3, 1.5, 0.6], [0.1, 1, -3]); await c.wait(0.8); const y = l1.position.y; await c.anim(0.7, (u) => { l1.position.y = y - 0.82 * u * u; l1.rotation.z = u * 2.6; }); l1.rotation.z = 0; c.sfx('clang', -28, 1.8); await c.wait(1.5);      // lá thư tuột khỏi tay ông
    f.view([1.8, 1.5, 1.5], [0.2, 0.7, -1.9]); const p = c.h._player.position; await c.anim(1.5, (u) => { p.z = f.o.z + 1.8 - 3 * u; }); await c.wait(0.4); f.drop(l1); c.sfx('hiss', -26, 2); await c.wait(0.8);
    await c.say([KING, 'Lá ấy cho Trấn Dawnlight. Năm trăm năm rồi Sylvalen mới lại xin loài người một điều gì.']);
    f.view([-0.4, 0.8, 0.1], [-1.2, 0.1, -1.9]); await c.wait(1.8); f.view([1.3, 1.5, 0.6], [0, 1.1, -3]); f.drop(l2); await c.say([KING, 'Lá này cho Durinor. Chỉ có một câu.'], [KING, 'Cửa bắc của ông ấy vẫn bỏ trống. Không có người giữ thì sang năm lại có một đạo quân khác.']);
    if (stayed()) {      // Maelor, người từng giương cung, mang cái rìu của Bertram vào
      f.view([2.8, 1.8, 3.4], [-0.6, 0.8, -1.4]); await f.walk(el, -1, -1.2, 0.9); f.kneel(el); f.prop('rìu', -0.6, 0.04, -0.8, 0.5); c.sfx('clang', -16, 0.7); await c.wait(1.6); f.view([0.4, 0.8, 0.9], [-0.6, 0.1, -0.9]); await c.wait(1.6); await c.say([KING, 'Khắc tên ông ta lên cột cầu. Bằng chữ của ông ta.']); f.kneel(el, false); f.walk(el, -2.7, -1.7, 1);
    }
    if (left()) {      // Lioren gỡ từ cờ của chúng xuống
      f.view([2.8, 1.8, 3.2], [1, 0.8, -1]); await f.walk(li, 1.3, -1, 1.2); f.face(li, -1, 0); f.kneel(li); f.prop('áo trẻ', 0.8, 0.03, -0.75); await c.wait(1); f.view([1.3, 0.75, 0.5], [0.8, 0.05, -0.8]); await c.wait(2.2); await c.say([LIOREN, 'Trên cờ của chúng.']); f.view([1.3, 1.5, 1.6], [0, 1.15, -1.2]); f.turn(-1, 0.4); await c.wait(1.8); f.kneel(li, false); f.walk(li, 4, 0.2, 1.6);
    }
    f.view([-1.3, 1.5, 0.6], [0, 1.1, -3]); const old1 = f.prop('thư', 0.3, 0.98, -2.5); old1.scale.setScalar(0.85); await c.wait(1);
    await c.say([KING, 'Thư cuối của Aelion. "Có một người đi cạnh Kael. Nếu chỉ một người trong chúng con về, con mong là người ấy."'], [KING, 'Nó quên viết tên.']); f.view([1.5, 1.6, 1.4], [0, 1.15, -1.2]); f.turn(0, 1); await c.wait(1.8);
  });
  S.give_item('item_caelor_letter'); S.give_item('item_durinor_letter'); if (!step(5)) setStep(5, 1);
  await c.say([KING, 'Seraphina chờ ngươi ở cổng đông.']);
  to(AT.tiễn); c.save();
}
function farewell(c) {
  return c.scene(async () => {
    await c.film.play(c.city(99, 1.6), async (f) => {
      const se = f.take('farewell'), n = 13, rows = Array.from({ length: n }, (_, i) => f.extra('aelion', -3.4 - Math.floor(i / 2) * 1.35, i % 2 ? 2.2 : -2, { tint: [[0.84, 1, 0.82], [0.92, 0.95, 1.05], [0.85, 0.9, 0.7]][i % 3], dir: [0, i % 2 ? -1 : 1] })), deer = f.deer(3.6, -1.4, 6); void deer;
      const at = [se.x, se.z]; se.x = f.o.x - 13; se.z = f.o.z; f.kael(2.4, 1.4, -1, -0.2); f.view([4.2, 2.6, 5.6], [-4, 0.9, 0]); await c.wait(0.6);
      // cô đi giữa hai hàng tuần rừng, cà nhắc; mỗi người quay lưng ra canh rừng khi cô vừa đi qua
      const go = f.walk(se, 0.2, 0.1, 1.25); f.pan([3.4, 1.9, 4.2], [-1, 1, 0], 9); c.anim(10, () => { for (const a of rows) if (se.x > a.x + 0.5) f.face(a, 0, a.z > f.o.z ? 1 : -1); }); await go;
      f.face(se, -1, 0); f.view([1.8, 1.6, 2.9], [0.1, 1.2, 0]); await c.wait(1.7); f.face(se, 1, 0.5); await c.wait(0.5);
      await c.say([SERA, 'Ta đi với ngươi.'], [K, 'Chân cô còn đang băng.']); f.view([5.4, 1.8, 2.4], [3.4, 1.1, -1.4]); await c.wait(1.6); f.view([1.8, 1.6, 2.9], [0.9, 1.15, 0.4]);
      const plume = f.prop('tên giương', 0.55, 1, 0.45, 1.2); plume.scale.setScalar(0.5); await c.wait(0.9); await c.say([SERA, chose('scout') === 'CHASED' ? 'Taniel vót nó hôm trước khi ngươi thắp đèn. Giữ lấy.' : 'Taniel vót cái này, từ hồi còn hai tay. Cậu ấy bảo đưa cho ngươi.']); f.drop(plume);
      await c.say([SERA, 'Có một người đi cạnh Kael tới trận cuối. Ta muốn biết đó là ai.']); await c.wait(0.4); [se.x, se.z] = at;
    });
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
/** Cho trang xem lại cảnh (gallery.js). */
export const courtClip = { king, bertram, oriel, farewell };
