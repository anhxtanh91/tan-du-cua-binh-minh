// Chương 3, phần Sylvalen (docs/chapter3/04.Chuong-3.md, cảnh 5 đến 8 và 10): Cung Lá Bạc, trại đốn củi, Thư Viện Rễ Già, hội đồng trong đêm, thư của nhà vua.
// Bản làm lại điện ảnh: máy quay orbit/FOV/DOF theo từng cảnh, cuộn sách, rào cọc sa bàn, hào quang ký ức tan biến mượt, Kael bước đi thật, lời thoại gọn giàu cảm xúc.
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
const WOE = () => old.plague ? ['Khụ... Tàu vào bờ, cái bệnh cũng theo lên.', 'Tuần trước hai đứa nhỏ hết ho rồi.'] : ['Ba thành phố, ba cánh cổng đóng.', 'Củi ướt. Đêm nay lại khói.'];

export const COURT_CAST = [
  { id: 'king', sheet: 'elf_king', zone: IN, at: [0, -2.9], r: 3.4, scale: 1.08, still: true, when: () => stage() < AT.sáng && inside(stage()), goal: () => [AT.thành, AT.họp, AT.cầu].includes(stage()), act: king },
  { id: 'king_old', sheet: 'elf_king_old', zone: IN, at: [0, -2.9], r: 3.4, scale: 1.08, still: true, when: () => stage() >= AT.sáng, goal: () => stage() === AT.sáng, act: king },
  { id: 'elder', sheet: 'maelor', zone: IN, at: [-2.7, -1.7], when: () => inside(stage()), act: (c) => c.say([MAELOR, stage() < AT.sáng ? 'Aelion từng đứng đúng chỗ ngươi, và bảo con người kia đáng tin.' : 'Hôm nay ta vẫn giương cung. Chỉ là bắn chậm hơn một chút.']) },
  { id: 'sera_in', sheet: 'seraphina', zone: IN, at: [2.6, -1.3], when: () => inside(stage()) && stage() < AT.sáng, act: (c) => c.say([SERA, stage() === AT.rìu ? 'Trại phía bắc thành, quá Xóm Rêu về đông.' : stage() === AT.sách ? 'Thư viện ở phía tây, dưới gốc cây già nhất.' : 'Chân này đứng được.']) },
  { id: 'lio_in', sheet: 'aelion', tint: [0.84, 1, 0.82], zone: IN, at: [4, 0.2], when: () => inside(stage()), act: (c) => c.say([LIOREN, stage() < AT.sáng ? 'Từ ngày ta giữ cửa, ngươi là người tai tròn đầu tiên.' : 'Sáng nay ta không dám đếm người Elf trở về.']) },
  ...[[-5.2, -0.4], [-5.2, 1.8], [5.2, 1.8], [5.2, -2]].map(([x, z], i) => ({ id: `lính ${i}`, sheet: 'aelion', tint: [0.9, 0.9, 1.05], zone: IN, at: [x, z], still: true, face: [x < 0 ? 1 : -1, 0.2], when: () => inside(stage()) })),
  { id: 'oriel', sheet: 'oriel', zone: LIB, at: [0.2, -0.9], when: () => inside(stage()), goal: () => stage() === AT.sách, act: oriel },
  { id: 'girl', sheet: 'oriel', tint: [1.1, 0.9, 1.05], scale: 0.94, at: city(-43.6, -72.6), when: () => chose('memory') === 'ORIEL' && stage() >= AT.sáng, act: (c) => c.say([GIRL, 'Bà ấy gọi tôi là khách... Đêm qua đã có chuyện gì trong thư viện vậy?'], [K, '...'], [GIRL, 'Chắc bà mệt. Mai tôi lại tới.']), say: () => 'Chắc là bà mệt thôi...' },
  { id: 'mother', sheet: 'oriel', tint: [0.8, 0.9, 0.82], at: city(4.6, 118), when: () => old.lyra && inside(stage()), act: (c) => mother(c), say: () => 'Có ai từ Peacehaven về không?' },
  { id: 'taniel_home', sheet: 'aelion', tint: [0.86, 0.9, 1.02], at: city(-6, 24), when: () => chose('scout') === 'STAYED' && inside(stage()), act: (c) => c.say([TANIEL, stage() < AT.sáng ? 'Tôi đang học buộc dây giày bằng một tay.' : 'Không bắn được thì tôi thổi tù và.']) },
  { id: 'bertram', sheet: 'porter', tint: [0.86, 0.82, 0.76], scale: 1.08, at: camp(0.6, 1.4), when: () => camped() && !(stayed() && stage() >= AT.sáng), goal: () => stage() === AT.rìu, act: bertram, say: () => stage() === AT.rìu ? ['Chặt sát gốc, đừng phí.', 'Còn một cây nữa.'] : 'Mài rìu đi. Đêm nay có việc.' },
  ...[['l1', 'farmer', -4.6, 0.6], ['l2', 'hanna', 4.4, -0.6], ['l3', 'grandma', 2.6, 3.4]].map(([id, sheet, x, z], i) => ({ id, sheet, tint: [0.76, 0.74, 0.72], at: camp(x, z), when: () => camped() && !(i === 0 && stayed() && stage() >= AT.sáng), act: (c) => c.say([LOGGER, stayed() ? (stage() >= AT.sáng ? 'Vợ Bertram bảo chôn anh ấy cạnh cây to nhất.' : 'Chưa từng thấy ai nhận tội hộ người lạ.') : WOE()[i % 2]]), say: () => stage() >= AT.sáng ? null : WOE() })),
  { id: 'l4', sheet: 'kid', tint: [0.85, 0.8, 0.78], at: camp(-3, 4), when: () => camped(), act: (c) => c.say(['Đứa bé', old.burned ? 'Mẹ ơi, cái tay trên ngọn hải đăng!' : 'Con đói từ hôm qua... nhưng mẹ bảo không được xin.']) },
  { id: 'wife', sheet: 'lady', tint: [0.6, 0.58, 0.62], at: camp(-1.6, 3), when: () => camped() && !old.sunk && stage() >= AT.rìu, act: (c) => c.say([WIFE, stayed() && stage() >= AT.sáng ? 'Tối qua tôi vẫn để phần cháo...' : 'Nó bốn tuổi, nhẹ chưa bằng bó củi.']) },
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
  { id: 'cửa cung đóng', at: city(34.5, -73.1), when: () => !inside(stage()), r: 2.6, text: 'Vào Cung Lá Bạc', goal: false, act: (c) => c.say(['Lính tuần rừng', 'Đức vua không tiếp con người.']) },
  { id: 'ra cung', zone: IN, at: [0, 4], when: () => true, goal: false, text: 'Ra ngoài', act: (c) => c.leave(out(c, 34.5, -72.4), 'Sylvalen') },
  { id: 'cửa thư viện', at: city(-45.5, -75.6), when: () => inside(stage()), r: 2.6, text: 'Vào Thư Viện Rễ Già', goal: false, act: (c) => stage() < AT.sách ? c.say(['Thư lại', 'Đức vua chưa cho phép.']) : c.enter(LIB) },
  { id: 'ra thư viện', zone: LIB, at: [0, 3.6], when: () => true, goal: false, text: 'Ra ngoài', act: (c) => c.leave(out(c, -45.5, -74.8), 'Sylvalen') },
  tent(1, -5, -3, 0.3), tent(2, 4.6, -3.4, -0.35), tent(3, -7.4, 2.6, 1.2), tent('lửa', 0, 0, 0, 'lửa trại', [[0, 0, 1, 1, 0.6]]), tent('củi', 6.4, 0.8, 0.4, 'đống củi', [[0, 0, 2, 1, 1]]), tent('xe', -2.6, -6.4, 0.2, 'xe bò', [[0, 0, 2.6, 1.6, 1.2]]),
  { id: 'gốc cây', piece: 'gốc cây chặt', at: camp(0, 0), when: () => inside(stage()) },
  { id: 'tro', piece: 'tro trại', at: camp(0, 0), when: () => left() },
  { id: 'mộ', piece: 'mộ trẻ', at: camp(-9.4, -2), when: () => inside(stage()) },
  { id: 'mộ to', piece: 'mộ Bertram', at: camp(-12, -2.2), when: () => stayed() && stage() >= AT.sáng },
  { id: 'áo trẻ', at: camp(1.6, 1.8), when: () => left(), goal: false, text: 'Nhìn chỗ trại cũ', act: (c) => c.say([K, stage() >= AT.sáng ? 'Giống hệt cái áo treo trên cờ orc...' : 'Tro còn ấm. Một cái áo trẻ con.']) },
];
const out = (c, dx, dz) => c.land(...Object.values(c.city(dx, dz)));

// ------------------------------------------------------------ phòng ngai
export function courtTick(c, pos, dt, room) {
  if (c.live || c.battle.on || c.ch.gallery) return;
  if (room?.id === IN && [AT.thành, AT.họp, AT.sáng].includes(stage()) && dist(c.who('king'), pos) < 5.4) king(c);
}

/** Kael đứng giữa phòng ngai: mũi tên giương lên, dịch tay rỉ xuống nền, tiếng rìu vang từ phía bắc. */
const audience = (c) => c.film.play(IN, async (f) => {
  const ki = f.take('king'), el = f.take('elder'), se = f.take('sera_in'), li = f.take('lio_in');
  const guards = [0, 1, 2, 3].map((i) => f.take(`lính ${i}`)), look = (l, dx, dz) => { for (const a of l) f.face(a, dx, dz); };
  f.kael(0, 2.2, 0, -1); look([ki, el, se], 0, 1); f.leaves(0, 3.2, -1.8, 12, 2.6);
  f.view([0, 4.6, 9.2], [0, 1.4, -2], { look: 'throne', fov: 44, drift: 0.03 });
  await f.pan([0, 1.9, 4.5], [0, 1.55, -2.9], 3.2);
  f.fov(36, 1.4);
  await c.say([KING, 'Tai tròn.'], [KING, 'Tên?'], [K, 'Kael.']);
  // Bốn mũi tên giương thẳng về phía Kael
  f.sfx('bowDraw', 0.8, 0.95); f.shake(0.05, 0.25);
  const aim = guards.map((a) => {
    const x = a.x - f.o.x, z = a.z - f.o.z, ry = Math.atan2(-x, 2.2 - z); a.look({ x: f.o.x, z: f.o.z + 2.2 });
    return f.prop('tên giương', x + Math.sin(ry) * 0.35, 1.08, z + Math.cos(ry) * 0.35, ry);
  });
  for (const m of aim) m.scale.setScalar(1.2);
  f.view([-4.4, 1.65, 4.3], [0.8, 1.15, 0.8], { fov: 38 }); await c.wait(0.85);
  await c.say([MAELOR, 'Cái tên đã giết Aelion!']);
  f.view([2.6, 1.68, 4.9], [0.2, 1.12, 0.9], { fov: 38 });
  await f.walk(se, 0.15, 0.85, 2.8); f.face(se, -0.5, -1); await c.wait(0.35);
  await c.say([SERA, 'Bắn thì bắn qua tôi trước.']);
  f.view([1.4, 1.62, 1.2], [0, 1.38, -2.9], { fov: 35 }); await c.wait(1.0);
  await c.say([KING, 'Hạ xuống.']);
  for (const m of aim) f.drop(m); f.sfx('cloth', 0.65, 0.85);
  if (old.arm) {
    const dead = f.prop('cỏ chết', 0.25, 0.02, 1.9); dead.scale.setScalar(0.12);
    f.view([1.5, 1.25, 3.8], [0.1, 0.28, 1.75], { look: 'blood', fov: 38 });
    f.sfx('blood', 0.65, 0.68); f.puff(0.25, 0.85, 2.0, [0.38, 0.08, 0.58], 12, 1.1);
    await c.anim(2.2, (u) => dead.scale.set(0.12 + u * 2.1, 1, 0.12 + u * 1.85));
    f.view([-0.7, 1.65, 1.5], [-2.7, 1.2, -1.7], { look: 'throne', fov: 36 });
    await f.walk(el, -3.3, -2.1, 1.1); await c.wait(0.8);
  }
  if (old.stone) {
    f.view([1.5, 1.65, 1.1], [0, 1.35, -2.9], { fov: 35 });
    await c.say([KING, 'Rừng phía nam im bặt từ mùa thu.']);
    f.view([1.1, 1.58, 3.9], [0, 1.15, 2.1], { fov: 36 }); await c.wait(1.1);
    await c.say([K, '...']);
  }
  if (old.crystal) {
    f.view([2.4, 1.95, 4.9], [0.6, 0.5, 1.4], { fov: 40 });
    await f.walk(li, 1.2, 1.35, 2.0); f.face(li, -1, 0.4); f.kneel(li, true, { bow: 0.16 });
    for (let i = 0; i < 3; i++) {
      f.prop('bao tên', 0.1 + i * 0.12, 0.02, 1.1 + i * 0.26, 0.22 - i * 0.22);
      f.sfx('thud', 0.4, 1.1 + i * 0.08); await c.wait(0.45);
    }
    await c.say([LIOREN, 'Đường về từ Peacehaven. Ba người.']);
    f.kneel(li, false); f.walk(li, 4, 0.2, 1.8);
  }
  // Kael giơ cuộn sách cổ bọc bạc
  f.view([1.4, 1.8, 4.7], [0, 1.12, 0.4], { fov: 38 });
  const tome = f.prop('cuộn sách', 0.05, 1.0, 1.72, 0.2);
  f.lamp(0.05, 1.1, 1.7, 1.4, 4, [0.8, 1.0, 0.94]); f.sfx('paper', 0.65, 1.0);
  await c.say([K, 'Tôi cần người đọc nó. Xong tôi sẽ đi.']);
  f.drop(tome);
  // Ba nhát rìu vọng từ phía bắc làm lá bạc rơi khỏi trần và vai vua run lên
  for (let i = 0; i < 3; i++) {
    f.sfx('chop', 0.72 + i * 0.12, 0.55 - i * 0.05); f.shake(0.06 + i * 0.04, 0.28 + i * 0.1);
    if (i === 0) look([...guards, el, li], 0.2, -1);
    if (i === 2) { f.view([-1.5, 1.65, 1.0], [0, 1.35, -2.9], { look: 'silver', fov: 35 }); f.leaves(0, 2.0, -2.6, 10, 0.45); }
    await c.wait(i === 2 ? 1.4 : 0.75);
  }
  await c.say([KING, 'Đêm nào cũng một cây. Đi nói chuyện với chúng, rồi Oriel đọc sách cho ngươi.']);
  f.leaves(0.2, 1.6, -2.4, 6, 0.4);
  await Promise.all([f.pan([-0.9, 1.42, 0.2], [0, 1.1, -2.9], 1.5), f.tremble(ki, 1.1, 0.045)]);
  f.view([0.5, 1.68, 4.3], [0.1, 1.15, -1.6], { look: 'throne', fov: 38 });
  await f.walk(se, 0.1, 0.1, 1.6); f.face(se, 0, 1); await c.wait(0.6);
  await c.say([SERA, 'Ngươi nhìn nhầm rồi. Đi đi.']);
});

function king(c) {
  const n = stage();
  return c.scene(async () => {
    if (n === AT.thành) { await audience(c); to(AT.rìu); c.save(); return; }
    if (n === AT.họp) { await council(c); return; }
    if (n === AT.cầu) {
      await c.say([KING, 'Trăng chưa lên đỉnh cây. Cầu vẫn cần người.']);
      if (await c.ask('Tôi quay lại cầu ngay.', 'Cho tôi băng lại vết thương đã.') === 0) await c.enter(BRIDGE);
      return;
    }
    if (n === AT.sáng) { await morning(c); return; }
    await c.say([KING, n === AT.rìu ? 'Ta vẫn nghe tiếng rìu.' : n === AT.sách ? (stayed() ? 'Mỗi cây họ chặt, ta rút một cung thủ đi trồng lại.' : 'Tiếng rìu tắt rồi. Oriel đang chờ.') : n === AT.tiễn ? 'Seraphina chờ ở cổng đông.' : 'Một cây con bạc mọc giữa phòng sáng nay.']);
  });
}

// ------------------------------------------------------------ trại đốn củi
/** Hai mươi ba người đi về bắc. Đứa bé làm rơi cái áo đỏ xuống bùn. */
async function exodus(c, f) {
  let line, kid;
  await f.dark(() => {
    choose('camp', 'EXPELLED'); to(AT.sách); c.h._set_clock(18.6 * 60); f.kael(3.0, 5.4, -0.4, -1);
    line = [['porter', -1, -9], ['farmer', 0.6, -7.6], ['grandma', -1.8, -6.4], ['hanna', 0.2, -5.2], ['farmer', -1.2, -4], ['lady', 0.8, -2.8], ['porter', -0.8, -1.6]].map(([k, x, z]) => {
      const a = f.extra(k, x, z, { tint: [0.76, 0.74, 0.72], dir: [0, -1] });
      a.pack = f.prop('tay nải', x + 0.28, 0.68, z + 0.08); return a;
    });
    kid = f.extra('kid', 0.5, 0.6, { tint: [0.85, 0.8, 0.78], dir: [0, -1] });
    f.view([2.6, 4.6, 11.4], [0, 0.85, -3], { look: 'dusk', fov: 44, drift: 0.03 });
  });
  const go = line.map((a) => f.walk(a, a.x - f.o.x, a.z - f.o.z - 11, 1.0));
  c.anim(11, () => { for (const a of line) a.pack.position.set(a.x + 0.28, a.y + 0.34, a.z + 0.06); });
  f.sfx('cloth', 0.5, 0.75);
  f.pan([1.4, 2.5, 7.2], [0.2, 0.8, -4], 4.5);
  await f.walk(kid, 0.4, -1.5, 0.82);
  f.face(kid, 0.5, 1); await c.wait(1.0);
  // áo rơi từ tay đứa bé xuống đất bùn
  const shirt = f.prop('áo trẻ', 0.55, 0.55, -1.35);
  await f.throwObj(shirt, [0.55, 0.55, -1.35], [0.62, 0.03, -1.18], 0.14, 0.52, 2.2);
  shirt.rotation.set(0, 0.2, 0); f.sfx('cloth', 0.65, 1.1);
  f.face(kid, 0, -1); const kidRun = f.walk(kid, 0.2, -12.5, 1.55);
  f.view([1.5, 0.95, 0.9], [0.45, 0.15, -2.5], { fov: 36 });
  await f.pan([1.8, 1.25, 1.8], [0.2, 0.48, -8], 4.2);
  await Promise.all([f.fade(kid, 0, 0.9), ...line.map((a) => f.fade(a, 0, 1.1))]);
  await Promise.allSettled([kidRun, ...go]);
  await f.dark(() => { f.cam = null; });
}

/** Bertram trao bát cháo ấm, Kael cúi xuống đưa cho đứa bé, rồi cây cổ thụ cuối cùng đổ xuống. */
async function oneMore(c, f) {
  const b = f.take('bertram'), kid = f.take('l4'); choose('camp', 'SHELTERED');
  f.kael(1.9, 3.0, -0.6, -1); f.face(b, 0.6, 1); f.lamp(0, 1.0, 0, 2.6, 11, [1, 0.68, 0.34]);
  f.view([3.5, 1.85, 5.9], [1.2, 0.98, 1.9], { look: 'camp', fov: 40, drift: 0.03 });
  const bowl = f.prop('bát cháo', 0.95, 0.88, 1.8); bowl.scale.setScalar(0.65);
  f.riseMotes(0.95, 1.0, 1.8, '#fff4d8', 5, 0.15);
  await f.throwObj(bowl, [0.95, 0.88, 1.8], [1.62, 0.84, 2.75], 0.16, 0.72, 0);
  f.sfx('thud', 0.25, 1.6); await c.wait(0.6);
  await c.say([BERTRAM, 'Cầm đi. Người ta tự dưng tốt, tôi sợ lắm.']);
  f.drop(bowl);
  f.pan([1.6, 2.4, 6.8], [0, 1.0, -3], 2.6); await f.walk(b, 2, -4.4, 2.5);
  f.view([4.2, 1.65, 6.4], [1.3, 0.78, 2.8], { fov: 38 }); f.walk(kid, 1.2, 3.6, 1.5);
  for (let i = 0; i < 4; i++) { f.sfx('chop', 0.9, 0.86 + i * 0.04); f.shake(0.06, 0.2); await c.wait(0.68); }
  await f.walk(kid, 1.45, 3.3, 1.2); f.face(kid, 1, -0.2);
  f.kaelKneel(true);
  const b2 = f.prop('bát cháo', 1.62, 0.56, 3.45); b2.scale.setScalar(0.62);
  f.sfx('thud', 0.22, 1.7); await c.wait(0.9); f.kaelKneel(false);
  // Cây cổ thụ đổ xuống: lá bạc phủ trắng cả khu trại
  f.sfx('treeFall', 1.0, 0.95); f.shake(0.28, 1.25); f.turn(0, -1);
  f.view([1.6, 1.7, 7.6], [1.4, 1.7, -2], { look: 'silver', fov: 44 });
  f.leaves(1.4, 3.4, 2.6, 26, 2.2); f.riseMotes(1.0, 0.8, 0.5, '#e8f6f2', 12, 2.0);
  await c.wait(2.8);
}

function bertram(c) {
  return c.scene(async () => {
    const n = stage();
    if (n < AT.rìu) { await c.say([BERTRAM, 'Củi không bán. Muốn sưởi thì ngồi xuống.']); return; }
    if (n > AT.rìu) { await c.say([BERTRAM, n < AT.họp ? 'Hai mươi ba người qua đông là nhờ cậu.' : 'Rìu thì chúng tôi có.']); return; }
    if (old.burned) await c.say(['Đứa bé', 'Cái tay trên hải đăng!'], [BERTRAM, 'Cả tàu thấy lửa của cậu mà vào bờ.']);
    if (old.sunk) await c.say([BERTRAM, 'Vợ con tôi ở chuyến tàu sau. Đêm đó đèn tắt.']);
    if (old.plague) await c.say([BERTRAM, 'Đứng xa ra, chúng tôi đang ho. Hai đứa nhỏ chết rồi.']);
    await c.say([K, 'Vua Elf bảo thôi chặt cây.'], [BERTRAM, 'Cả ba thành phố đều đóng cổng. Tuần trước tôi chôn hai đứa nhỏ. Con tôi bốn tuổi.']);
    if (await c.ask('Dập lửa, đi ngay trong đêm nay.', 'Cứ ở lại. Tôi sẽ chịu tội với vua.') === 0) {
      await c.say([BERTRAM, 'Đi đâu? Ngoài bắc chỉ có gió. Bước qua tôi trước!']);
      if (!(await c.duel('bertram', { name: 'Bertram', hp: 150, dmg: 12, speed: 2.7, toast: 'Bertram vác rìu chặn trước bếp lửa!' }))) { await c.say([BERTRAM, 'Đừng quay lại.']); return; }
      await c.say([BERTRAM, '...Dừng tay. Con tôi đang nhìn.'], ['Đứa bé', 'Mình lại đi nữa hả ba?']);
      await c.film.play(CAMP, (f) => exodus(c, f));
    } else {
      await c.say([BERTRAM, 'Cậu... nói thật à?']);
      await c.film.play(CAMP, (f) => oneMore(c, f));
      to(AT.sách);
    }
    c.save();
  });
}

// ------------------------------------------------------------ thư viện & ký ức
const VOID = -34;
async function melt(c, f, list, col = [0.85, 1.1, 1.05]) {
  for (const [m, x, y, z, a] of list) {
    if (a) { await f.dissolve(m, col, 1.1); continue; }
    f.leaves(x, y, z, 11, 0.75); f.riseMotes(x, y, z, col[0] > 1 ? '#ffe6a8' : '#c8fff0', 9, 0.65);
    f.puff(x, y, z, col, 10, 1.3); f.sfx('chime', 0.42, 0.9); m.visible = false; await c.wait(0.75);
  }
}

/** Ký ức của Kael: sáng đầu tiên ấm áp, người ngồi thổi nguội bát cháo rồi tan thành lá bạc. */
async function breakfast(c, f) {
  const z = VOID, p = [c.pos.x - f.o.x, c.pos.z - f.o.z], ori = f.take('oriel');
  f.view([1.6, 1.95, 2.4], [0.2, 0.9, -1.8], { look: 'library', fov: 40 });
  f.sfx('memory', 0.85, 0.9);
  for (let i = 0; i < 4; i++) { f.puff(0.2, 1, -2, [0.5, 0.28, 0.95], 8, 0.7 + i * 0.28); await c.wait(0.24); }
  f.flash([0.5, 0.25, 0.85], 0.78, 1.1);
  f.prop('hào quang ký ức', 0, 0, z);
  const bed = f.prop('giường ký ức', 0, 0, z), bowl = f.prop('bát cháo', 0.55, 0.6, z + 0.15);
  const warm = { tint: [1.16, 1.03, 0.84], glow: true };
  const me = f.extra('kael', -0.5, z - 0.35, { ...warm, dir: [1, 0.2] });
  const her = f.extra('maren', 0.95, z + 0.3, { ...warm, dir: [-1, 0] });
  me.lift = 0.06; f.kneel(her, true, { bow: 0.1, sfx: false });
  f.view([0.6, 2.1, z + 6.2], [0, 0.9, z], { look: 'memoryWarm', fov: 42, drift: 0.025 });
  f.riseMotes(0, 0.4, z, '#ffe6aa', 18, 2.0);
  await f.pan([0.4, 1.48, z + 3.7], [0.2, 0.95, z], 3.2);
  for (let i = 0; i < 3; i++) { f.puff(0.55, 0.85, z + 0.2, [0.95, 0.92, 0.85], 4, 0.55); await c.wait(0.52); }
  await f.walk(her, 0.72, z + 0.3, 0.4); f.nod(her, 0.55); await c.wait(0.8);
  await melt(c, f, [[her, 0.75, 0.9, z + 0.3, 1]], [1.15, 0.95, 0.65]);
  f.face(me, 0, 1); await c.wait(0.75);
  await melt(c, f, [[bowl, 0.55, 0.7, z + 0.2], [bed, 0, 0.5, z]], [1.05, 0.9, 0.68]);
  await c.wait(0.6); f.flash([0.45, 0.2, 0.8], 0.7, 0.95);
  f.kael(...p, 0, -1); f.face(ori, p[0] - 0.2, p[1] + 0.9);
  f.view([p[0] + 1.65, 1.6, p[1] + 2.35], [p[0], 1.1, p[1]], { look: 'library', fov: 36 }); await c.wait(1.0);
  await c.say([K, 'Có ai ngồi cạnh giường nhỉ?'], [ORIEL, 'Đừng cố.']);
}

/** Ký ức của Oriel: con gái tập đi bám rễ già rồi tan thành mưa lá bạc. */
async function firstSteps(c, f) {
  const z = VOID, ori = f.take('oriel'), p = [c.pos.x - f.o.x, c.pos.z - f.o.z];
  f.view([1.6, 1.95, 2.4], [0.2, 0.9, -1.8], { look: 'library', fov: 40 }); f.face(ori, 0, -1);
  f.sfx('memory', 0.85, 1.08);
  for (let i = 0; i < 4; i++) { f.puff(0.2, 1, -2, [0.7, 1.1, 1], 8, 0.7 + i * 0.28); await c.wait(0.24); }
  f.flash([0.8, 1, 0.92], 0.78, 1.1);
  f.prop('hào quang bạc', 0, 0, z);
  const r = f.prop('rễ ký ức', 0, 0, z), warm = { tint: [1.14, 1.1, 0.95], glow: true };
  const mom = f.extra('oriel', 1.85, z + 0.35, { ...warm, dir: [-1, 0] });
  const kid = f.extra('girl', -1.65, z + 0.2, { ...warm, scale: 0.56, dir: [1, 0] });
  f.kneel(mom, true, { bow: 0.12, sfx: false });
  f.view([0, 2.0, z + 6.0], [0, 0.72, z], { look: 'memorySilver', fov: 42, drift: 0.025 });
  f.riseMotes(0, 0.35, z, '#c8fff0', 18, 2.0);
  f.pan([0.3, 1.25, z + 3.8], [0.3, 0.6, z], 5.6);
  await f.walk(kid, -0.68, z + 0.25, 0.44); f.kneel(kid, true, { bow: 0.2 }); f.sfx('thud', 0.22, 1.8);
  await c.wait(0.7); f.kneel(kid, false); await c.wait(0.35);
  await f.walk(kid, 0.9, z + 0.3, 0.58); await c.wait(0.45);
  await melt(c, f, [[kid, 0.9, 0.5, z + 0.3, 1]], [0.85, 1.12, 1.08]);
  await c.wait(0.8); f.kneel(mom, false); f.face(mom, -0.4, 1); await c.wait(0.65);
  await melt(c, f, [[r, 0, 0.4, z]], [0.85, 1.12, 1.08]);
  f.flash([0.8, 1, 0.92], 0.7, 0.95); f.face(ori, 0, -1);
  f.view([1.65, 1.58, 1.55], [0.2, 1.1, -1], { look: 'library', fov: 36 }); await c.wait(1.0);
  f.face(ori, p[0] - 0.2, p[1] + 0.9); await c.wait(0.6);
  await c.say([ORIEL, 'Ta vừa định nói gì với ngươi?']);
}

function oriel(c) {
  return c.scene(async () => {
    const n = stage();
    if (n !== AT.sách) {
      await c.say([ORIEL, n < AT.sách ? 'Đức vua chưa cho phép.' : chose('memory') === 'ORIEL' ? 'Cô gái kia tới thăm hoài. Ngươi biết con nhà ai không?' : 'Không nhớ đưa gì cho sách à? Vậy nó lấy đủ rồi.']);
      return;
    }
    await c.say([ORIEL, stayed() ? 'Ngươi để họ chặt tiếp. Thôi, ta theo lệnh vua.' : 'Ngươi đuổi họ đi. Đêm qua ta nghe tiếng trẻ khóc.'], [ORIEL, 'Sách đòi một ký ức còn ấm.']);
    const mine = await c.ask('Lấy của tôi.', 'Bà đọc đi. Tôi không còn gì để đưa.') === 0;
    await c.film.play(LIB, (f) => (mine ? breakfast(c, f) : firstSteps(c, f)));
    choose('memory', mine ? 'KAEL' : 'ORIEL'); if (mine) c.rot(10);
    await c.say(['Trang sách', '"Hắc Thiết ăn tên. Người mang nó sẽ quên mình là ai."'], ['Trang sách', '"Giống lúa mì làm nó ngủ đang cất ở Veritas, lòng Aurelia."'], [ORIEL, 'Đi qua Trấn Dawnlight. Nhưng lính đang chặn hết người lạ.']);
    S.add_codex('RELIC_SILVER_PAGE');
    c.film.sfx('hornWave', 1.0, 0.8); c.h._shake(0.14, 1.3); await c.wait(1.0); c.film.sfx('hornWave', 0.72, 0.68);
    await c.say([ORIEL, 'Chạy tới cung đi!']);
    c.h._set_clock(20.6 * 60); to(AT.họp); c.save();
  });
}

// ------------------------------------------------------------ hội đồng trong đêm
async function warTable(c, f) {
  const li = f.take('lio_in'), se = f.take('sera_in'), el = f.take('elder'), ki = f.take('king');
  const M = f.prop('sa bàn', 0, 0.02, 0.5), top = [[0, 3.6, 3.55], [0, 0.12, 0.45]];
  const put = (a, x, z, dx, dz) => { a.x = f.o.x + x; a.z = f.o.z + z; f.face(a, dx, dz); };
  put(li, 3.2, -0.4, -1, 0.4); put(se, 3, 1.6, -1, -0.3); put(el, -3.1, -0.6, 1, 0.4); f.kael(-1.4, 3.0, 0.4, -1);
  f.lamp(0, 1.9, 0.5, 2.4, 7, [1, 0.82, 0.58]);
  f.view([0, 4.5, 8.8], [0, 0.8, 0], { look: 'night', fov: 44, drift: 0.03 });
  await f.pan([0, 3.0, 5.2], [0, 0.4, 0.25], 2.2);
  await c.say([LIOREN, 'Ba nghìn. Có thể hơn.']);
  f.view([0, 1.15, 1.55], [0, 0.36, -1.4], { fov: 38 }); f.sfx('hornWave', 0.65, 0.7); await c.wait(0.5);
  c.anim(8.5, (u) => M.march(u * 0.86)); await c.wait(1.8);
  await c.say([K, 'Cổng ấy bỏ trống à?'], [KING, 'Người Lùn từng canh. Cho tới năm ta không mở cửa.']);
  f.view([1.5, 1.68, 2.0], [0, 0.2, -0.4], { fov: 36 }); f.pan([1.05, 1.38, 1.85], [0, 0.2, 0], 4.2);
  for (const l of M.lamps) { l.scale.setScalar(1.75); f.sfx('chime', 0.35, 1.25); await c.wait(0.72); }
  f.view([-0.3, 1.55, 5.0], [-1.4, 1.15, 3.0], { fov: 36 }); f.turn(0.4, -1); await c.wait(1.2);
  f.view(...top, { fov: 40 }); f.pan([0, 2.35, 2.5], [0, 0.12, 0.65], 2.0); await c.wait(0.8);
  await c.say([SERA, 'Chỉ một cây cầu. Chặt nó đi.']);
  f.flash([0.7, 1, 0.9], 0.28, 0.6); f.puff(0, 0.6, 1.8, [0.8, 1.2, 1.1], 14, 1.15); f.sfx('chime', 0.65, 0.65);
  f.view([1.4, 1.72, 1.0], [0, 1.3, -2.9], { fov: 35 }); f.leaves(0, 1.9, -2.6, 10, 0.5); f.tremble(ki, 0.7, 0.035); await c.wait(1.3);
  await c.say([KING, 'Rễ Đại Thụ Mẹ đấy. Ta gọi rễ dậy được một lần. Giữ tới khi trăng lên đỉnh cây.']);
  const lose = async (n, line) => {
    f.view([0.2, 1.32, 2.5], [0, 0.2, 1.0], { fov: 36 }); await c.wait(0.35);
    for (const m of M.bows.filter((q) => q.visible).slice(-n)) { m.visible = false; f.sfx('ember', 0.35, 1.45); await c.wait(0.24); }
    await c.say(line);
  };
  if (old.crystal) await lose(4, [SERA, 'Nửa đội ta kẹt phía nam vì quái Peacehaven.']);
  if (old.lyra) await lose(2, [LIOREN, 'Hai người dò quanh nhà thờ không về.']);
  if (old.stone) await lose(2, [KING, 'Rừng nam không còn tim để đáp lời.']);
  if (stayed()) await lose(3, [MAELOR, 'Mười cung thủ đang đi trồng cây cho đám người đó.']);
  f.view([-1.3, 1.2, 1.5], [-1.2, 0.2, -0.3], { fov: 36 });
  for (const m of M.moss) m.visible = true; f.sfx('chime', 0.45, 1.5); await c.wait(0.7);
  await c.say([LIOREN, 'Dân Xóm Rêu. Mười một người bên kia cầu.']);
  const from = M.moss.map((m) => m.position.clone());
  f.pan([0.5, 1.1, 1.9], [-0.1, 0.2, 0.3], 3.0);
  c.anim(3.0, (u) => { M.moss.forEach((m, k) => m.position.set(from[k].x * (1 - u) + (k % 3 - 1) * 0.05 * u, 0.2, from[k].z + (0.28 - from[k].z) * u * 0.9)); M.march(0.86 + u * 0.08); });
  await c.wait(3.0);
  const i = await c.ask('Dựng rào chắn ngay. Không chờ được nữa.', 'Để cầu trống cho họ chạy qua.');
  if (i) {
    c.anim(1.4, (u) => M.moss.forEach((m, k) => m.position.set((k % 3 - 1) * 0.05, 0.22, 0.28 + u * (0.7 + k * 0.03))));
    await c.wait(1.4); await c.say([MAELOR, 'Mười một người, đổi lấy cả thành không rào.'], [KING, 'Hắn chọn thay ngươi rồi.']);
  } else {
    // rào cọc thu nhỏ dập thẳng xuống mặt sa bàn!
    M.stake.visible = true; const sy = M.stake.position.y;
    await c.anim(0.24, (u) => { M.stake.position.y = sy + (1 - u) * 0.45; });
    f.sfx('woodSlam', 0.95, 1.0); f.shake(0.11, 0.28); f.puff(0, 0.26, 1.05, [0.55, 0.44, 0.3], 10, 0.85);
    for (const m of M.moss) { m.visible = false; await c.wait(0.14); }
    await c.wait(0.8); f.view([1.4, 1.6, 4], [3, 1.25, 1.6], { fov: 36 }); f.face(se, 0, -1); await c.wait(1.0);
    await c.say([SERA, 'Ta sẽ đứng ở rào.']);
  }
  f.view([0.4, 1.75, 5.2], [-0.2, 1.1, 2.4], { fov: 38 });
  await f.walk(se, -0.5, 2.5, 1.45);
  await c.say([SERA, 'Thổi tù và. Chỉ đâu tên rơi xuống đó.']);
  return i;
}

async function council(c) {
  const i = await c.film.play(IN, (f) => warTable(c, f));
  choose('moss', i ? 'OPEN' : 'BARRED');
  s('phase', 0); s('line', null); c.h._set_clock(22 * 60); to(AT.cầu); c.save();
  if (!c.show) await c.enter(BRIDGE);
}

// ------------------------------------------------------------ sáng hôm sau & chia tay
async function morning(c) {
  await c.film.play(IN, async (f) => {
    const ki = f.take('king_old'), el = f.take('elder'), li = f.take('lio_in');
    f.kael(0, 2.0, 0, -1); f.face(ki, 0, 1);
    f.prop('cây non', -1.3, 0.02, 0.4); f.prop('giấy vò', -1.4, 0.05, -1.9);
    for (let i = 0; i < 3; i++) f.leaves((i - 1) * 2, 0.4, 0, 10, 1.6);
    f.view([-2.5, 0.72, 2.6], [-1.2, 0.45, 0.2], { look: 'dawn', fov: 40, drift: 0.025 });
    await f.pan([-0.5, 1.85, 4.9], [0, 1.32, -2.4], 3.8);
    // lá thư rơi chậm khỏi tay vua tóc trắng
    const l1 = f.prop('thư', 0.42, 0.96, -2.45), l2 = f.prop('thư', -0.2, 0.88, -2.6);
    f.view([1.3, 1.5, 0.6], [0.1, 1.0, -2.9], { fov: 35 }); await c.wait(0.7);
    const y0 = l1.position.y; f.sfx('paper', 0.6, 1.0);
    await c.anim(0.95, (u) => {
      l1.position.y = y0 - 0.86 * (u * u * (3 - 2 * u));
      l1.position.x = f.o.x + 0.42 + Math.sin(u * Math.PI * 2.5) * 0.14;
      l1.rotation.z = Math.sin(u * Math.PI * 2) * 0.65;
    });
    l1.rotation.z = 0; await c.wait(0.8);
    // Kael bước thật tới nhặt thư (không còn trượt tượng!)
    f.view([1.85, 1.5, 1.6], [0.2, 0.72, -1.8], { fov: 38 });
    await f.kaelWalk(0.32, -1.65, 1.5); f.kaelKneel(true); await c.wait(0.35);
    f.drop(l1); f.sfx('paper', 0.5, 1.2); await c.wait(0.35); f.kaelKneel(false);
    await c.say([KING, 'Cho Dawnlight. Năm trăm năm rồi Sylvalen mới lại xin loài người.']);
    f.view([-0.4, 0.8, 0.1], [-1.2, 0.1, -1.9], { fov: 36 }); await c.wait(1.3);
    f.view([1.3, 1.5, 0.6], [0, 1.1, -2.9], { fov: 35 }); f.drop(l2);
    await c.say([KING, 'Lá này cho Durinor. Cửa bắc của ông ấy vẫn bỏ trống.']);
    if (stayed()) {
      f.view([2.7, 1.75, 3.3], [-0.6, 0.8, -1.4], { fov: 38 });
      await f.walk(el, -1, -1.2, 0.92); f.kneel(el, true, { bow: 0.18 });
      f.prop('rìu', -0.6, 0.04, -0.8, 0.5); f.sfx('thud', 0.65, 0.78); await c.wait(1.2);
      f.view([0.4, 0.8, 0.9], [-0.6, 0.1, -0.9], { fov: 34 }); await c.wait(1.3);
      await c.say([KING, 'Khắc tên ông ta lên cột cầu.']);
      f.kneel(el, false); f.walk(el, -2.7, -1.7, 1.0);
    }
    if (left()) {
      f.view([2.7, 1.75, 3.2], [1, 0.8, -1], { fov: 38 });
      await f.walk(li, 1.3, -1, 1.2); f.face(li, -1, 0); f.kneel(li, true, { bow: 0.18 });
      f.prop('áo trẻ', 0.8, 0.03, -0.75); f.sfx('cloth', 0.65, 0.95); await c.wait(0.8);
      f.view([1.3, 0.75, 0.5], [0.8, 0.05, -0.8], { look: 'blood', fov: 34 }); await c.wait(1.6);
      await c.say([LIOREN, 'Trên cờ của chúng.']);
      f.view([1.3, 1.5, 1.6], [0, 1.15, -1.2], { look: 'dawn', fov: 36 }); f.turn(-1, 0.4); await c.wait(1.3);
      f.kneel(li, false); f.walk(li, 4, 0.2, 1.5);
    }
    f.view([-1.3, 1.5, 0.6], [0, 1.1, -2.9], { fov: 35 });
    const old1 = f.prop('thư', 0.3, 0.98, -2.5); old1.scale.setScalar(0.85); f.sfx('chime', 0.42, 1.0); await c.wait(0.8);
    await c.say([KING, 'Thư cuối của Aelion. "Có một người đi cạnh Kael... mong là người ấy."'], [KING, 'Nó quên viết tên. Cháu gái nó đọc thư ấy từ hồi chưa giương nổi cung.']);
    f.view([1.5, 1.58, 1.4], [0, 1.15, -1.2], { fov: 36 }); f.turn(0, 1); await c.wait(1.3);
  });
  S.give_item('item_caelor_letter'); S.give_item('item_durinor_letter'); if (!step(5)) setStep(5, 1);
  await c.say([KING, 'Seraphina chờ ở cổng đông.']);
  to(AT.tiễn); c.save();
}

function farewell(c) {
  return c.scene(async () => {
    await c.film.play(c.city(99, 1.6), async (f) => {
      const se = f.take('farewell'), n = 13;
      const rows = Array.from({ length: n }, (_, i) => f.extra('aelion', -3.4 - Math.floor(i / 2) * 1.35, i % 2 ? 2.2 : -2, { tint: [[0.84, 1, 0.82], [0.92, 0.95, 1.05], [0.85, 0.9, 0.7]][i % 3], dir: [0, i % 2 ? -1 : 1] }));
      f.deer(3.6, -1.4, 6); f.leaves(-1.2, 2.8, 0.2, 14, 3.0);
      const at = [se.x, se.z]; se.x = f.o.x - 13; se.z = f.o.z; f.kael(2.8, 1.6, -1, -0.2);
      const wrap = f.prop('dây cung', -12.9, 0.14, 0.08, 0.2); wrap.scale.set(0.45, 1.1, 0.45);
      f.view([4.2, 2.5, 5.6], [-4, 0.95, 0], { look: 'dawn', fov: 44, drift: 0.03 }); await c.wait(0.5);
      // Seraphina đi giữa hai hàng tuần rừng, chân còn băng, từng người quay lưng ra giữ rừng khi cô bước qua
      const go = f.walk(se, 0.2, 0.1, 1.25);
      c.anim(11, () => { wrap.position.set(se.x + 0.06, se.y + 0.16, se.z + 0.06); });
      f.pan([3.4, 1.85, 4.1], [-1, 1.0, 0], 8.2);
      c.anim(9.2, () => { for (const a of rows) if (se.x > a.x + 0.5) f.face(a, 0, a.z > f.o.z ? 1 : -1); });
      await go;
      f.face(se, -1, 0); f.view([1.85, 1.6, 2.8], [0.1, 1.18, 0], { fov: 36 }); await c.wait(1.3);
      f.face(se, 1, 0.5); f.kaelWalk(1.9, 1.0, 1.3); await c.wait(0.45);
      await c.say([SERA, 'Ta đi với ngươi.'], [K, 'Chân cô còn đang băng.']);
      f.view([5.2, 1.75, 2.4], [3.5, 1.08, -1.4], { fov: 36 }); await c.wait(1.3);
      f.view([1.9, 1.6, 2.8], [0.95, 1.1, 0.45], { fov: 36 });
      const plume = f.prop('lông tên', 0.55, 1.0, 0.45, 0.8);
      f.sfx('chime', 0.55, 1.35); f.riseMotes(0.55, 0.95, 0.45, '#d8fff0', 7, 0.25);
      await f.throwObj(plume, [0.55, 1.0, 0.45], [1.45, 1.02, 0.88], 0.14, 0.65, 0.8);
      await c.say([SERA, chose('scout') === 'CHASED' ? 'Taniel vót hôm trước khi ngươi thắp đèn.' : 'Taniel vót hồi còn hai tay. Giữ lấy.']);
      f.drop(plume);
      await c.say([SERA, 'Ta muốn biết ai đã đi cạnh Kael tới trận cuối.']);
      await c.wait(0.3); f.drop(wrap); [se.x, se.z] = at;
    });
    S.give_item('item_sera_feather'); const f = c.who('farewell');
    Object.assign(c.pal.a, { x: f.x, y: f.y, z: f.z }); c.pal.trail = [{ x: f.x, y: f.y, z: f.z }]; c.pal.placed = true;
    to(AT.xong); c.save();
    c.h._toast('Seraphina đi cùng bạn.'); c.h._toast('Hết Chương 3: Lá Bạc Trong Sương');
  });
}

const mother = (c) => c.scene(async () => {
  await c.say([MOTHER, 'Con trai ta đi dò quanh nhà thờ Peacehaven. Nó hay quên ăn. Ngươi gặp không?'], [K, '...Không.']);
  await c.say([MOTHER, stage() >= AT.sáng ? 'Đêm qua ta nghĩ nó về kịp trận đánh.' : 'Ta vẫn để đèn.']);
});

export function gossip() {
  const n = stage(); if (n < AT.thành) return null;
  if (n < AT.sáng) return { dân: ['Tên nó là Kael.', n > AT.rìu && stayed() ? 'Lại thêm một cây nữa đổ.' : 'Sương tan rồi.', 'Đừng để trẻ lại gần hắn.'], nàng: ['Hắn thắp đèn.', 'Seraphina đứng ra nhận nợ cho hắn.', 'Hoa chuông không sáng.'], tuần: ['Bỏ tay khỏi chuôi kiếm.', 'Ta vẫn đang nghĩ.'], quý: ['Cái tên ấy giữa ban ngày.', 'Đức vua ho cả đêm.'] };
  return { dân: ['Mỗi cây bạc trên đồi là một tên orc.', chose('moss') === 'OPEN' ? 'Mười một người Xóm Rêu còn sống.' : 'Bên kia rào họ gọi từng tên.', 'Đại Thụ Mẹ rụng một phần ba lá.'],
    nàng: ['Tóc đức vua bạc hết rồi.', stayed() ? 'Vợ ông đốn củi xin một bó hoa.' : 'Ai lại treo áo trẻ lên cờ...', chose('memory') === 'ORIEL' ? 'Oriel chào con gái như người lạ.' : 'Con người ấy quên tên người nấu cháo.'],
    tuần: ['Đường này ngươi đi được.', chose('scout') === 'CHASED' ? 'Mẹ Taniel hỏi áo còn giặt được không.' : 'Taniel thổi tù và bằng một tay.', 'Lính Người Lùn còn ở cửa bắc thì đâu có thế.'],
    quý: ['Ta chưa quyết mình sai.', 'Đức vua viết thư, tay run ba lần.'] };
}
export const courtClip = { king, bertram, oriel, farewell };
