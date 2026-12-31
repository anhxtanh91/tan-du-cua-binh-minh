// Chương 4, phần chính (docs/chapter4/05.Chuong-4.md cảnh 1 tới 9): sổ cổng, Lorcan, cái bát thừa, ba dấu vết, chiếc giày, tờ giấy của Ambrose, căn phòng khoá.
import { Color, Vector3 } from '../ch1/gd.js';
import { SaveManager as S } from '../ch1/saveManager.js';
import { AT, KEY, TRACES, choose, chose, ends4, found, g, old, opened4, pulled, s, stage, to } from './quest.js';

export const K = 'Kael', AM = 'Ambrose', HA = 'Thị trưởng Halric', LO = 'Lorcan', NE = 'Nessa', GA = 'Garrod', HI = 'Đội trưởng Hild', RU = 'Runa', CO = 'Colm', PI = 'Pia', SE = 'Seraphina';
export const TINT = { nessa: [0.95, 0.88, 0.82], runa: [0.66, 0.62, 0.66], garrod: [0.92, 0.86, 0.8], hild: [0.86, 0.9, 1.05] };
const HALL = 'dl_hall', INN = 'dl_inn', { sin, PI: P2 } = Math;
export const city = (dx, dz, more) => (c) => ({ ...c.city(dx, dz), ...more });
const n = () => stage(), on = (a, b = 99) => n() >= a && n() < b, over = () => on(AT.dấuTrấn);
/** Trại ngoài cổng Sylvalen: tâm trại cách tâm trấn. */
export const CAMP4 = [-20, -75], camp = (x, z, more) => (c) => (ends4('rào') === 'OPENED' ? { ...c.city(37 + x * 0.7, 40 + z * 0.4), ...more } : { ...c.city(CAMP4[0] + x, CAMP4[1] + z), ...more });
export const book = (c) => c.rooms[HALL].group.children[0].userData.book;
/** Trang sổ cổng đúng với tiến độ. */
export const page = (c, o = {}) => book(c).set({ lorcan: n() < AT.sáng || pulled() ? 1 : 0, kael: n() > AT.sổ ? 1 : 0, colm: chose('colm') === 'IN' && (n() < AT.giày || pulled()) ? 1 : 0, ...o });
/** Chuyển sang phòng khác giữa một cảnh phim: màn đen, vào phòng, f(film) tự gọi film.open() khi đã đặt máy; hết đoạn thì màn đen lại. */
export async function cut(c, zone, at, f) {
  const { h } = c, fade = (a, t) => h.create_tween().tween_property(h._fade_rect, 'color:a', a, t).finished; await fade(1, 0.5);
  if (h._cur_zone !== zone) await h._enter_zone(zone, new Vector3(at[0], 0.05, at[1]), false); h._cinematic_lock = true;
  await c.play(zone, async (q) => { q.open = () => fade(0, 0.7); h._fade_rect.color.a = 1; await f(q); await fade(1, 0.5); });
}
export const open = (c, t = 0.8) => c.h.create_tween().tween_property(c.h._fade_rect, 'color:a', 0, t).finished;
/** Bước lùi mà mặt vẫn nhìn (dx, dz). */
const back = (c, f, a, x, z, T, dx, dz) => { const x0 = a.x, z0 = a.z, X = f.o.x + x, Z = f.o.z + z; a.moving = true; a.speed = 1.3; f.face(a, dx, dz); return c.anim(T, (u) => { a.x = x0 + (X - x0) * u; a.z = z0 + (Z - z0) * u; if (u >= 1) a.moving = false; }); };

// ------------------------------------------------------------ người
export const TOWN_CAST = [
  { id: 'ambrose', sheet: 'aldous', zone: HALL, at: [0, -2.35], r: 3, face: [0, 1], still: true, when: () => on(AT.sổ) && !(chose('ambrose') === 'EXPOSED' && on(AT.phòng, AT.dấuTrấn)), fresh: () => n() === AT.sổ, goal: () => [AT.sổ, AT.sáng, AT.thư].includes(n()) || (n() === AT.dấuTrấn && chose('adela') === 'TOLD'), act: ambrose },
  { id: 'halric_hall', sheet: 'lord', zone: HALL, at: [3.7, -2.95], r: 2.6, face: [0, 1], still: true, when: () => on(AT.sổ, AT.phòng) || (over() && chose('adela') === 'KEPT'), goal: () => n() === AT.dấuTrấn, act: (c) => (n() === AT.dấuTrấn ? c.stamp() : c.say([HA, halricSays()])) },
  { id: 'tied', sheet: 'aldous', at: city(4.6, 11.4), face: [0, 1], still: true, when: () => chose('ambrose') === 'EXPOSED' && on(AT.phòng, AT.dấuTrấn), act: (c) => c.say([AM, 'Đi đi. Họ ném mỏi tay thì thôi.'], [AM, 'Tôi vẫn còn nhớ được mười một cái. Tôi đang đọc thầm.']) },
  { id: 'lorcan', sheet: 'bard', at: city(0.8, 9.4), face: [0, 1], when: () => n() === AT.trọ, fresh: () => true, goal: () => true, act: minstrel, say: () => ['Hỡi cô Elf bán lụa, hỡi chú Lùn bán chuông...', 'Đứt mất một dây rồi. Không sao, hát to lên là được.'] },
  { id: 'nessa', sheet: 'hanna', tint: TINT.nessa, zone: INN, at: [2.3, -2.1], r: 2.6, when: () => on(AT.trọ) && !(over() && pulled()), goal: () => n() === AT.dấu && !chose('joric'), act: ring },
  { id: 'colm_in', sheet: 'kid', scale: 0.7, tint: [0.9, 0.86, 0.82], zone: INN, at: [-2.6, -0.6], when: () => chose('colm') === 'IN' && on(AT.trọ, AT.giày), act: (c) => c.say([CO, old.burned ? 'Chú là cái tay trên ngọn hải đăng. Con không kể ai đâu.' : old.plague ? 'Khụ... Ở đây ấm. Mẹ con vào được không?' : 'Ở đây có cháo. Con để phần mẹ nửa bát.']) },
  { id: 'garrod', sheet: 'smith', tint: TINT.garrod, zone: 'dl_forge', at: [-0.4, 0.3], r: 2.4, when: () => on(AT.sổ) && !(over() && pulled()), goal: () => n() === AT.dấu && !chose('dorgrin'), act: anvil },
  { id: 'garrod_out', sheet: 'smith', tint: TINT.garrod, at: city(-2.4, 9.2), face: [0.3, -1], still: true, when: () => over() && pulled(), act: (c) => c.say([GA, chose('dorgrin') === 'SAID' ? 'Hai mươi năm, tôi với ông ấy chung một cái lò. Đèn này ông ấy đúc.' : 'Cậu thấy cái đe rồi mà không nói. Tôi không trách. Tôi chỉ không muốn nhìn cậu.']) },
  { id: 'nessa_out', sheet: 'hanna', tint: TINT.nessa, at: city(5.4, 8), face: [0, 1], still: true, when: () => over() && pulled(), act: (c) => c.say([NE, chose('joric') === 'SAID' ? 'Tôi ngồi đây cho thoáng. Ở nhà cái ghế nào cũng là của anh ấy.' : 'Chiếc nhẫn này, cậu đã đọc mặt trong. Cậu đọc rồi cậu im.']) },
  { id: 'hild', sheet: 'guard2', tint: TINT.hild, zone: 'dl_guard', at: [0.4, -0.9], r: 2.6, when: () => on(AT.sổ), goal: () => n() === AT.dấu && !chose('ilven'), act: helmet },
  { id: 'runa', sheet: 'lady', tint: TINT.runa, at: camp(-1.2, 1.3), face: [0.7, -0.6], when: () => on(AT.trọ), goal: () => n() === AT.giày, act: runa, say: () => (n() < AT.giày ? null : pulled() ? null : ['Giày của ai mà bé thế này.']) },
  { id: 'colm_out', sheet: 'kid', scale: 0.7, tint: [0.9, 0.86, 0.82], at: camp(-0.4, 1.9), when: () => (chose('colm') === 'OUT' && on(AT.trọ)), act: (c) => c.say([CO, n() < AT.sáng ? 'Lạnh thì mẹ con bảo đếm. Con đếm tới hai trăm rồi.' : 'Hai ngón chân của con đen rồi rụng. Không đau đâu. Mẹ con khóc thôi.']) },
  { id: 'hild_manor', sheet: 'guard2', tint: TINT.hild, zone: 'dl_manor', at: [1.7, 1.2], still: true, when: () => n() === AT.phòng && chose('ambrose') === 'USED' && (!!g('duel') || !!g('hild')), act: (c) => c.say([HI, 'Cậu hỏi ông ấy đi. Tôi cũng muốn nghe.']) },
  { id: 'halric', sheet: 'lord', zone: 'dl_manor', at: [-1.35, -1.5], r: 3.4, still: true, face: [1, 0.6], when: () => n() === AT.phòng, goal: () => true, act: nursery },
];
const halricSays = () => over() ? (pulled() ? 'Rào thủng ba chỗ. Tôi ký giấy xin gỗ rồi. Đừng nhìn tôi, tôi không ngủ được.' : 'Trấn yên. Sổ sạch. Cậu còn cần gì nữa không?') : n() < AT.sáng ? 'Cầu Sông Gương nay phải có dấu trấn. Sáng mai tôi mới đóng dấu.' : 'Dấu trấn khoá trong hầm. Hôm nay hầm không mở. Mai cậu quay lại.';

// ------------------------------------------------------------ cửa nhà và đồ vật
const door = (id, dx, dz, text, when, more = {}) => ({ id: `cửa ${id}`, at: city(dx, dz, more.y ? { y: more.y } : {}), when, r: 2.7, text, goal: false, act: (c) => c.enter(id), ...more });
const exit = (id, x, z, more = {}) => ({ id: `ra ${id}`, zone: id, at: [x, z], when: () => true, goal: false, text: 'Ra ngoài', act: (c) => c.out(id), ...more });
export const TOWN_THINGS = [
  door(HALL, -14.4, -13, 'Vào Toà Thị Chính', () => on(AT.sổ), { act: async (c) => { page(c); await c.enter(HALL); } }), exit(HALL, 0, 3.4),
  door(INN, 38, 13.5, 'Vào Quán Trọ Ba Ngả', () => on(AT.trọ) && !(over() && pulled()), { act: (c) => (n() === AT.trọ ? c.say([K, 'Quán chưa mở cửa. Người hát rong dưới đài phun chắc biết.']) : c.enter(INN)) }), exit(INN, 0, 3.6),
  { id: 'quán đóng', at: city(38, 13.5), when: () => over() && pulled(), r: 2.7, text: 'Gõ cửa quán trọ', goal: false, act: (c) => c.say([K, 'Cửa cài then trong. Trên bậc có một cái bát úp ngược.']) },
  door('dl_guard', -43.4, 14.4, 'Vào Đồn Vệ Binh', () => on(AT.dấu)), exit('dl_guard', 2, 2.6),
  door('dl_forge', -60.2, 13.3, 'Vào Lò Rèn', () => on(AT.dấu) && !(over() && pulled())), exit('dl_forge', 2, 2.8),
  { id: 'lò nguội', at: city(-60.2, 13.3), when: () => over() && pulled(), r: 2.7, text: 'Nhìn vào lò rèn', goal: false, act: (c) => c.say([K, 'Lò nguội. Cả hai cái đe đều phủ vải.']) },
  door('dl_manor', -34.2, -35.9, 'Vào nhà thị trưởng Halric', () => n() === AT.phòng, { y: 1.4 }), exit('dl_manor', 2.4, 2.6, { when: () => !!chose('adela') || n() !== AT.phòng || chose('ambrose') !== 'USED' || !!g('hild') }),
  { id: 'cửa hầm', zone: HALL, at: [-4.1, -1.3], when: () => n() === AT.hầm, r: 2, tip: 0.7, text: 'Xuống hầm', act: (c) => c.enter('dl_vault') },
  { id: 'hầm khoá', zone: HALL, at: [-4.1, -1.3], when: () => on(AT.sổ) && n() !== AT.hầm, r: 1.6, tip: 0.7, goal: false, text: 'Nhìn cửa hầm', act: (c) => c.say([K, over() ? 'Dưới đó giờ chỉ còn nền đá.' : 'Khoá sắt. Sờ vào thì lạnh buốt, mà giữa trưa.']) },
  { id: 'sổ cổng', zone: HALL, at: [0, -0.4], when: () => on(AT.dấu), r: 1.2, tip: 1, goal: false, text: 'Xem sổ cổng', act: (c) => c.scene(async () => { page(c); await c.play(HALL, async (f) => { f.shot([-0.05, 0.87, -1.12], { zoom: 0.34 }); await c.wait(2.6); }); }) },
  { id: 'ghế Joric', zone: INN, at: [-3.1, -1.2], when: () => on(AT.dấu), r: 1.3, tip: 1.2, goal: false, text: 'Nhìn cái ghế cạnh lò sưởi', act: (c) => c.say([K, 'Chỗ dựa lưng mòn theo vai một người to lớn. Nessa thì nhỏ người.']) },
  { id: 'trại rào', piece: 'trại rào', at: (c) => ({ ...c.city(...CAMP4), y: 0.1 }), solid: [[0, 0, 1.1, 1, 0.6], [-3, -1.6, 1.7, 2.2, 1.1], [2.9, -1.8, 1.7, 2.2, 1.1], [0.1, -3.4, 1.7, 2.2, 1.1]], when: () => opened4() && ends4('rào') !== 'OPENED' },
  { id: 'tro trại rào', piece: 'tro trại rào', at: (c) => ({ ...c.city(...CAMP4), y: 0.1 }), when: () => ends4('rào') === 'OPENED' },
  { id: 'cọc trói', piece: 'cọc trói', at: city(4.6, 11), when: () => chose('ambrose') === 'EXPOSED' && on(AT.phòng, AT.dấuTrấn) },
];

// ------------------------------------------------------------ Cảnh 1. Mực không khô
async function ambrose(c) {
  if (c.live) return;
  if (n() === AT.sổ) return register(c); if (n() === AT.sáng) return blank(c); if (n() === AT.thư) return paper(c);
  if (n() === AT.dấuTrấn && chose('adela') === 'TOLD') return c.stamp();
  return c.say([AM, over() ? (pulled() ? 'Hai cột sau tôi đang viết lại. Tay run quá.' : 'Mời cậu ghi tên. ...Cậu ghi rồi à? Lạ nhỉ, chữ còn ướt.') : n() === AT.trọ ? 'Chữ của cậu vẫn ướt. Năm nay mực kém.' : n() === AT.dấu ? 'Cậu đừng hỏi ở đây. Tường mỏng.' : 'Khẽ thôi.']);
}
const register = (c) => c.scene(async () => {
  let i = -1; page(c, { kael: 0, colm: 0, lorcan: 1 }); const b = book(c);
  await c.play(HALL, async (f) => {
    const am = f.take('ambrose'); f.take('halric_hall'); f.face(am, 0, 1); f.kael(-0.35, 0.1, 0, -1); const se = f.extra('seraphina', 0.85, 0.35, { dir: [-0.3, -1] });
    f.shot([0.1, 1.0, -1.2], { zoom: 0.82 }); await c.wait(0.9); await f.focus([-0.05, 0.87, -1.1], 1.6, 0.42); await c.anim(1.6, (u) => b.set({ kael: u })); c.sfx('hiss', -26, 1.8);
    await f.focus([-0.42, 0.87, -0.95], 0.8, 0.34); await c.wait(0.5);
    for (let k = 0; k < 3; k++) { f.puff(-0.35, 0.95, -0.95, [0.8, 0.72, 0.5], 6, 0.35); c.sfx('hiss', -22, 1.5); await c.wait(0.45); } await c.wait(0.8);      // rắc cát, cát trôi, chữ vẫn ướt
    f.face(am, 0.5, 1); await f.focus([0.15, 0.95, -1.2], 1.2, 0.56); await c.wait(1.0);      // hai cột Elf, Lùn trắng từ trên xuống dưới
    await f.focus([0.35, 1.05, -0.8], 0.9, 0.72); await c.say([AM, 'Người Elf thì... để trống. Lệnh thế.']); f.face(se, -1, -0.2); await c.wait(0.8);
    const ru = f.extra('lady', 2.7, 2.7, { tint: [0.8, 0.76, 0.8], dir: [-0.6, -1] }), co = f.extra('kid', 2, 2.9, { scale: 0.7, tint: [0.9, 0.86, 0.82], dir: [-0.6, -1] }), gu = f.extra('guard1', 2.9, 1.4, { dir: [0, 1] }); f.lamp(1.9, 1.9, 2.4, 1.7, 5.5); f.turn(0.8, 0.7); f.face(se, 0.7, 0.8); await f.focus([2.2, 0.85, 2.2], 0.9, 0.76);
    await c.wait(0.5); c.sfx('clang', -20, 0.7); await f.walk(gu, 2.75, 1.95, 1.4); f.face(gu, 0, 1); await f.walk(ru, 2.6, 3.1, 0.9); f.face(ru, -1, -1); await c.wait(0.5); f.kneel(ru); await f.focus([2.1, 0.75, 2.7], 0.8, 0.62); await c.wait(0.6);
    await c.say([RU, 'Ghi nó thôi cũng được. Nó nhỏ lắm, tốn có một dòng.']);
    i = await c.ask('Đứa bé đi với tôi. Ghi nó vào.', 'Giấy này chỉ có tên tôi thôi.');
    if (i === 0) { f.turn(0, -1); f.face(se, -0.4, -1); await f.walk(co, -0.05, 0.7, 1.7); f.face(co, 0, -1); await f.focus([-0.15, 0.87, -0.95], 1.0, 0.44); await c.anim(1.2, (u) => b.set({ colm: u })); await c.wait(0.6); await f.focus([2.2, 0.85, 2.8], 0.9, 0.76); f.kneel(ru, false); await c.wait(0.5); f.walk(gu, 2.7, 2.6, 0.8); await f.walk(ru, 2.4, 3.6, 0.7); f.face(ru, -0.9, -1); await c.wait(1.2); }
    else { await f.focus([2.2, 0.85, 2.8], 0.9, 0.76); f.turn(0, -1); f.kneel(ru, false); await c.wait(0.4); f.walk(co, 2, 3.7, 0.8); f.walk(gu, 2.7, 2.7, 0.8); await f.walk(ru, 2.6, 3.7, 0.8); c.sfx('clang', -10, 0.5); await c.wait(1); }
    ru.hidden = co.hidden = true; f.turn(1, -0.75); f.face(se, 0.8, -1); await f.focus([3.3, 1.05, -2.6], 1.0, 0.74); await c.wait(0.5); await c.say([HA, 'Cầu Sông Gương nay phải có dấu trấn. Sáng mai tôi mới đóng dấu.']);      // ông không ngẩng lên
  });
  choose('colm', i ? 'OUT' : 'IN'); c.done(AT.trọ);
});

// ------------------------------------------------------------ Cảnh 2, 3, 4, 5. Lorcan
async function minstrel(c) {
  if (c.live) return;
  await c.scene(async () => {
    const O = c.city(0, 3);
    await c.play(O, async (f) => {
      const lo = f.take('lorcan'), P = (a, x, z) => { a.x = f.o.x + x; a.z = f.o.z + z; }; P(lo, 0.8, 6.2); f.face(lo, 0, 1); f.kael(-2.6, 9.6, 0.7, -0.7); const se = f.extra('seraphina', -3.7, 9.9, { dir: [0.8, -0.7] }), pi = f.extra('girl', 2.6, 7.4, { speed: 2 });
      c.sfx('clang', -22, 2 + (1.2) * 0.6); f.shot([-0.3, 2.4, 0.5], { zoom: 0.75 }); await f.focus([0.5, 1.2, 5.8], 2.4, 0.82);      // tay tượng Elf gãy, rồi xuống người đang hát
      for (const [x, z] of [[1.9, 8.2], [0.4, 8.3], [-0.5, 7.3], [1.2, 7.7]]) { await f.walk(pi, x, z, 2.6); c.sfx('clang', -24, 2 + (1 + x * 0.1) * 0.6); } f.face(pi, 0, -1); await c.wait(0.5); f.face(lo, -0.7, 0.7); await f.focus([0.2, 1.0, 6.8], 0.9, 0.68); await c.wait(0.4);
      await c.say([LO, 'Tôi là Lorcan. Lor-can. Nhớ giùm nhé, đời này ít người nhớ tên thằng hát rong lắm.']);
      f.focus([1.8, 0.9, 8.4], 1.2, 0.92); f.walk(pi, 5, 6.2, 2); f.walk(se, 0.2, 9.9, 1.4); f.kaelWalk(1.0, 9.6, 1.5); await back(c, f, lo, 5.6, 8.6, 2.8, -1, 0.2);      // đi giật lùi để nói chuyện
    });
    await dinner(c); await night(c); await morning(c);
  });
}
const FOOD = [[-1.5, 0.45, 0, -1], [-0.45, 0.5, 0, -1], [-1.4, -1.45, 0, 1]];
async function dinner(c) {
  c.h._set_clock(20 * 60);
  await cut(c, INN, [-1.5, 0.45], async (f) => {
    const ne = f.take('nessa'), P = (a, x, z) => { a.x = f.o.x + x; a.z = f.o.z + z; }; f.kael(-1.5, 0.5, 0.3, -1); f.extra('seraphina', -0.4, 0.55, { dir: [-0.3, -1] }); const lo = f.extra('bard', -1.4, -1.5, { dir: [0.2, 1] }); P(ne, 0.9, -1.3); f.face(ne, -1, 0.6);
    f.shot([-0.6, 0.8, -0.5], { zoom: 0.84, look: 'dusk', instant: true }); f.open(); await c.wait(1.4); await f.focus([-0.65, 0.78, -0.6], 1.8, 0.64); await c.wait(0.7);      // bốn người, năm cái bát
    await f.focus([0.05, 0.85, -0.9], 1.0, 0.56); await f.walk(ne, 0.45, -1.45, 0.8); f.face(ne, -0.6, 0.7); await c.wait(1.2); c.sfx('hiss', -26, 1.4); for (let k = 0; k < 6; k++) { f.puff(0, 0.98 + k * 0.03, -0.82, [0.75, 0.75, 0.78], 3, 0.3); await c.wait(0.32); } await c.wait(1.0);      // chị vẫn múc đầy cái bát thứ năm; hơi bốc lên rồi tắt
    f.face(lo, 1, 0.4); await c.wait(1);
  });
}
async function night(c) {
  c.h._set_clock(24 * 60 - 1); page(c, { kael: 1, lorcan: 1 }); const b = book(c), l = Object.values(c.rooms[HALL].node.get_children()).filter((q) => 'light_energy' in q), e = l.map((q) => q.light_energy);
  await cut(c, HALL, [4.9, 3.4], async (f) => {
    c.h._player_spr.visible = false; f.take('ambrose').hidden = true; f.take('halric_hall').hidden = true; l.forEach((q) => { q.light_energy *= 0.12; }); f.lamp(0, 1.9, -0.6, 1.5, 4, [0.55, 0.62, 1]);
    f.shot([0, 0.9, -1.1], { zoom: 0.72, look: 'night', instant: true }); f.open(); await f.focus([-0.3, 0.87, -0.95], 2.8, 0.36); c.sfx('hiss', -12, 0.45); await c.anim(2.8, (u) => b.set({ lorcan: 1 - u })); await c.wait(0.8);      // mực rút dần về đầu nét
  });
  l.forEach((q, i) => { q.light_energy = e[i]; });
  await cut(c, INN, [4.7, 1.3], async (f) => {
    c.h._player_spr.visible = false; f.take('nessa').hidden = true; for (const d of c.cast) if (d.id === 'colm_in') f.take('colm_in').hidden = true;
    const lo = f.extra('bard', -2.7, -0.95, { dir: [0.5, 1] }), lute = f.prop('đàn', -2.45, 0.7, -0.7); lute.rotation.z = -1; lute.visible = false; f.shot([-2.6, 0.95, -0.95], { zoom: 0.68, look: 'night', instant: true }); f.open(); await c.wait(1.4); f.face(lo, 0.7, 0.7); await c.wait(0.8);
    await f.focus([-2.6, 1.0, -0.9], 1.0, 0.50); const tint = (u) => { lo.spr.modulate = new Color(1 - 0.35 * u, 1 - 0.1 * u, 1 + 0.5 * u, 1 - u * 0.92); lo.spr.alpha_cut = 0; };
    c.sfx('hiss', -14, 0.5); await c.anim(1.8, (u) => tint(u * 0.5)); f.face(lo, 0, 1); await c.anim(1.6, (u) => tint(0.5 + u * 0.35)); await c.anim(0.9, (u) => { tint(0.85 + u * 0.15); }); lo.hidden = true; lute.visible = true;      // anh ta há miệng gọi, không có tiếng
    await c.anim(0.35, (u) => { lute.position.y = f.o.y + 0.7 - 0.56 * u * u; lute.rotation.x = u * 1.3; }); c.sfx('clang', -8, 2.4); c.sfx('clang', -16, 2 + (0.6) * 0.6); f.puff(-2.45, 0.15, -0.7, [0.5, 0.45, 0.35], 6, 0.6); await c.wait(1.4);
    const se = f.extra('seraphina', 4.7, 0.4, { dir: [0, 1] }); f.lie(se, true, { pad: false, breathe: true }); se.lift = 0.75; await f.focus([4.6, 0.95, 0.4], 0.9, 0.62); await c.wait(0.6); f.lie(se, false); se.lift = 0.35; f.face(se, -1, 0.3); c.sfx('hiss', -20, 1.8); await c.wait(1.5);
  });
  c.h._player_spr.visible = true;
}
async function morning(c) {
  to(AT.sáng); c.h._set_clock(7.2 * 60);
  await cut(c, INN, [-0.6, 1.2], async (f) => {
    const ne = f.take('nessa'); ne.x = f.o.x + 0.7; ne.z = f.o.z - 1.3; f.face(ne, -1, 0.7); f.kael(-1, 0.7, 0.4, -1); const se = f.extra('seraphina', 0.1, 0.7, { dir: [0, -1] });
    f.shot([-0.55, 0.82, -0.55], { zoom: 0.76, look: 'dawn', instant: true }); f.open(); await c.wait(1.8); await f.focus([-0.2, 0.95, -0.35], 1.0, 0.74); await c.wait(0.5); await c.say([K, 'Lorcan đâu rồi?'], [NE, 'Ai cơ?']); f.face(se, -1, 0); f.turn(1, 0); await f.focus([-0.45, 1.0, 0.65], 0.8, 0.58); await c.wait(1.4);      // Seraphina quay sang nhìn Kael
  });
  c.save(); await open(c);
}
const blank = (c) => c.scene(async () => {
  page(c, { lorcan: 1 });
  await c.play(HALL, async (f) => {
    const am = f.take('ambrose'); page(c); f.kael(-0.4, 0.05, 0.1, -1); f.shot([-0.35, 0.87, -0.95], { zoom: 0.42 }); await c.wait(2.2); await f.focus([-0.15, 1.05, -1.55], 1.0, 0.70); await f.walk(am, -0.4, -2.1, 0.7); f.face(am, 0, 1); c.sfx('hiss', -22, 1.4); await c.wait(0.8);
    await c.say([AM, 'Mực kém. Năm nay mực kém lắm.']); await f.focus([-0.35, 1.1, -1.2], 0.9, 0.62); await c.wait(1.0); await c.say([K, 'Bàn ăn thừa một bát. Sổ thừa một dòng. Trong trấn này còn cái gì thừa nữa?']);
  });
  c.h._toast('Tìm những thứ thừa ra trong trấn'); c.done(AT.dấu);
});

// ------------------------------------------------------------ Cảnh 6. Ba thứ thừa ra
/** Kael hỏi xong thì chọn nói ra cái tên hay im. */
async function speak(c, k, line, hush, said, kept) {
  const i = await c.ask(line, hush); choose(k, i ? 'KEPT' : 'SAID'); if (i === 0) await said(); else await kept?.();
  if (found() === TRACES.length) { c.done(chose('colm') === 'IN' ? AT.giày : AT.thư); if (chose('colm') === 'IN') page(c, { colm: 0 }); } else c.save();
}
async function ring(c) {
  if (c.live) return;
  if (n() !== AT.dấu || chose('joric')) return c.say([NE, over() ? 'Khách mới hả? Cháo còn nóng.' : n() < AT.dấu ? 'Cháo tính theo đầu người. Mà tôi cứ múc dư.' : chose('joric') === 'SAID' ? 'Anh ấy ngáy to lắm. Tôi nhớ ra rồi. Cả quán này không ai tin tôi.' : 'Chiếc nhẫn này chật quá. Mà tháo ra thì tôi lại thấy lạnh tay.']);
  await c.scene(async () => {
    await c.play(INN, async (f) => {
      const ne = f.take('nessa'); f.kael(-1.7, 1.1, -0.7, -1); f.face(ne, -0.6, 1); f.shot([-2.6, 0.85, -1.4], { zoom: 0.78 }); await c.wait(1.6);      // cái ghế mòn theo vai người khác
      await Promise.all([f.walk(ne, -1.9, -1.9, 1.4), f.kaelWalk(-2, 0.4, 1.2)]); f.face(ne, 0, 1); f.turn(0, -1); await f.focus([-1.95, 1.0, -1.0], 0.8, 0.68); await c.wait(0.5); await c.say([NE, 'Nhặt được thôi. Đeo vào rồi tháo không ra.']);
      const r = f.prop('nhẫn', -1.6, 1.1, -0.9); r.rotation.x = 0.9; await f.focus([-1.6, 1.05, -0.9], 0.7, 0.36); c.sfx('clang', -24, 2 + (1.6) * 0.6); await c.anim(2.4, (u) => { r.rotation.y = u * 2.6; }); await c.say([K, 'Mặt trong có chữ. "Joric".']); f.drop(r); await f.focus([-1.95, 1.0, -1.0], 0.8, 0.68); await c.wait(0.4);
      await speak(c, 'joric', 'Joric. Chồng chị tên là Joric.', 'Nhẫn đẹp. Chị giữ cho kỹ.', async () => {
        f.face(ne, -1, 0.2); await c.wait(0.9); await f.focus([-2.7, 0.85, -1.3], 0.9, 0.66); await f.walk(ne, -2.75, -1.1, 0.9); f.face(ne, -0.4, -1); await c.wait(0.6); f.kneel(ne); c.sfx('hiss', -24, 0.7); await c.wait(1.6); await c.say([NE, 'Anh ấy ghét cháo loãng. Ba năm nay tôi nấu cháo đặc, mà tôi có thích đâu.']);
      }, async () => { f.face(ne, 0.5, 1); await f.walk(ne, 0.45, -1.45, 1.2); f.face(ne, -0.6, 0.7); await f.focus([0.2, 0.9, -1.0], 1.0, 0.68); await c.wait(1.4); });      // chị quay lại lau cái bát thừa
    });
  });
}
async function anvil(c) {
  if (c.live) return;
  if (n() !== AT.dấu || chose('dorgrin')) return c.say([GA, over() ? 'Đinh, móng ngựa, đai rào. Người Lùn đi rồi thì còn có thế.' : n() < AT.dấu ? 'Người Lùn bỏ trấn mà đi. Không ngoái lại lấy một lần.' : chose('dorgrin') === 'SAID' ? 'Tôi chửi ông ấy ba năm. Ba năm, trước mặt cả trấn.' : 'Cái đe lùn ấy hả? Để tôi bán sắt vụn.']);
  await c.scene(async () => {
    await c.play('dl_forge', async (f) => {
      const ga = f.take('garrod'); f.kael(1.1, 0.7, -0.6, -0.6); f.face(ga, 0, -1); f.shot([0.1, 0.9, -0.3], { zoom: 0.80 }); for (let k = 0; k < 3; k++) { c.sfx('clang', -12, 1.2); f.puff(-0.5, 0.95, -0.8, [1.4, 0.8, 0.3], 7, 0.6); await c.wait(0.55); } f.face(ga, 1, 0.3); await c.say([GA, 'Người Lùn bỏ trấn mà đi. Không ngoái lại lấy một lần.']);
      f.turn(0.4, -1); await f.focus([1.46, 0.5, -0.72], 1.4, 0.48); await c.wait(1.4);      // mặt đe lõm vì hai mươi năm búa, thấp ngang gối
      await c.say([K, 'Dưới đáy khắc hai cái tên. "Dorgrin". Bên cạnh là "Garrod". Cùng một nét đục.']); await f.focus([0.4, 0.95, -0.15], 0.9, 0.76); await c.wait(0.4);
      await speak(c, 'dorgrin', 'Dorgrin. Ông ấy không bỏ đi đâu cả.', 'Đe cũ thôi. Bán được giá đấy.', async () => {
        await c.wait(0.8); c.sfx('clang', -6, 0.6); f.puff(-0.1, 0.1, 0.5, [0.5, 0.45, 0.4], 6, 0.8); await Promise.all([f.walk(ga, 1.45, 0.05, 0.8), f.kaelWalk(-0.4, 1.0, 1.4)]); f.face(ga, 0, -1); f.turn(1, -0.5); await c.wait(0.5); f.kneel(ga); await f.focus([1.2, 0.7, -0.2], 0.9, 0.64); await c.wait(1.6); await c.say([GA, 'Tôi học nghề ở cái đe này. Quỳ xuống mới vừa tầm búa.']);      // quỳ xuống thì vừa bằng ông ấy
      }, async () => { f.face(ga, 0, -1); await f.walk(ga, -0.4, 0.3, 1); f.face(ga, 0, -1); c.sfx('clang', -10, 1.2); f.puff(-0.5, 0.95, -0.8, [1.4, 0.8, 0.3], 7, 0.6); await c.wait(1); });
    });
  });
}
async function helmet(c) {
  if (c.live) return; const SAID = chose('ilven') === 'SAID';
  if (n() !== AT.dấu || chose('ilven')) return c.say([HI, over() ? (pulled() ? (SAID ? 'Ba mươi mốt móc, ba mươi mốt người. Tôi viết lại bảng trực rồi.' : 'Cậu cầm cái mũ ấy trên tay. Cậu biết. Ra ngoài.') : 'Ba mươi người, đủ cả. Sao tôi cứ đếm lại nhỉ.') : n() < AT.dấu ? 'Elf không đứng gác cho ai bao giờ.' : SAID ? 'Ca đêm của anh ấy, từ nay tôi đứng mà biết là đứng cho ai.' : 'Đêm nào cũng thiếu một. Tôi đứng thay là xong.']);
  await c.scene(async () => {
    await c.play('dl_guard', async (f) => {
      const hi = f.take('hild'), se = f.extra('seraphina', 1.7, 0.8, { dir: [0, -1] }); f.kael(0.9, 0.9, -0.2, -1); f.face(hi, 0.3, 1); f.shot([-2.4, 1.5, -2.5], { zoom: 0.68 }); await f.focus([2.0, 1.25, -2.5], 3.6, 0.68);      // máy đi dọc ba mươi mốt cái móc
      await c.wait(0.7); await f.focus([1.0, 1.0, -0.4], 0.9, 0.78); await c.say([HI, 'Ba mươi người. Đêm nào cũng thiếu một, tôi đứng thay là xong.']); await f.walk(se, 2.4, -2.1, 1.2); f.face(se, 0, -1); await c.wait(0.7); const m = f.prop('mũ Ilven', 2.35, 0.95, -1.75); f.face(se, -0.3, 1); await f.focus([2.35, 1.05, -1.8], 0.9, 0.50); await c.wait(2.2);      // khe khoét cho tai dài
      await c.say([SE, '"Ilven". Khắc bên trong.']); f.face(hi, 1, -0.6); await f.focus([1.4, 1.05, -1.3], 0.8, 0.72); await c.wait(0.5);
      await speak(c, 'ilven', 'Ilven. Người thứ ba mươi mốt của chị.', 'Mũ này của ai chị cũng quên rồi à? Thôi.', async () => {
        await c.wait(0.7); await f.walk(hi, 1.8, -1.6, 0.9); f.face(hi, 1, -0.4); await f.focus([2.0, 1.05, -1.7], 0.8, 0.60); f.drop(m); const own = f.prop('mũ Ilven', 1.95, 0.92, -1.35); await c.wait(1.2); await c.say([HI, 'Anh ấy huýt sáo suốt ca. Tôi phạt anh ấy hai lần vì huýt sáo.']); await c.wait(0.6); f.drop(own);
      }, async () => { f.face(se, -0.6, 1); await c.wait(1.4); f.drop(m); await f.walk(se, 2.5, 0.6, 1); });
    });
  });
}

// ------------------------------------------------------------ Cảnh 7. Dòng của Colm
async function runa(c) {
  if (c.live) return;
  if (n() === AT.giày) return c.scene(async () => {
    const O = c.city(...CAMP4);
    await c.play(O, async (f) => {
      const ru = f.take('runa'); f.face(ru, 0.4, 1); f.kneel(ru); f.kael(0.9, 2.9, -1, -0.7); f.lamp(0, 0.8, 0.3, 1.6, 6, [1, 0.62, 0.3]); f.shot([-0.3, 0.7, 1.8], { zoom: 0.72, look: 'camp', instant: true }); await c.wait(1.2); const sh = f.prop('giày bé', -1, 0.42, 1.75, 0.5); await f.focus([-1.0, 0.55, 1.65], 0.9, 0.45); await c.anim(2.6, (u) => { sh.rotation.y = 0.5 + sin(u * P2 * 2) * 1.2; sh.rotation.z = sin(u * P2) * 0.7; });      // chị lật đi lật lại
      f.face(ru, 0.9, 0.7); await f.focus([-0.8, 0.8, 1.5], 0.8, 0.58); await c.say([RU, 'Cậu có biết ai đánh rơi không? Tôi nhặt được trong tay nải của tôi.']); await c.wait(0.6); await f.focus([0.75, 1.05, 2.8], 0.9, 0.56); await c.wait(1.6);      // Kael không trả lời được
    });
    c.done(AT.thư);
  });
  const lost = chose('colm') === 'IN' && n() > AT.giày;
  return c.say([RU, lost ? (pulled() ? 'Tôi gọi tên nó cả ngày. Colm. Giày nó đây. Nó đâu?' : 'Chiếc giày này xinh quá. Tôi giữ lại, lỡ có ai hỏi.') : chose('colm') === 'IN' ? 'Nó ngủ trong nhà rồi. Tôi ở ngoài này cũng thấy ấm.' : old.sunk ? 'Bố nó ở trên con tàu ấy. Hải đăng tắt đúng lúc tàu vào vịnh.' : old.burned ? 'Tay cậu... Chúng tôi vào được bờ là nhờ ngọn đèn xanh hôm ấy.' : 'Người ta bảo chờ. Chúng tôi chờ quen rồi.']);
}

// ------------------------------------------------------------ Cảnh 8. Tờ giấy trong tay áo
const paper = (c) => c.scene(async () => {
  let i;
  await c.play(HALL, async (f) => {
    const am = f.take('ambrose'); const ha = f.take('halric_hall'); ha.hidden = true; f.kael(0, 0.1, 0, -1); f.shot([0, 1.0, -1.2], { zoom: 0.74, look: 'night', instant: true }); await c.wait(0.6); const l = [f.prop('nhẫn', -0.7, 0.88, -0.9), f.prop('mũ Ilven', 0.75, 0.87, -0.95)]; c.sfx('clang', -16, 1.4); await c.wait(1.0);
    f.face(am, 0, 1); await f.focus([0, 1.1, -1.8], 0.8, 0.62); await c.wait(1.2); await f.focus([0.2, 0.88, -1.1], 0.8, 0.42); const li = f.prop('danh sách', 0.25, 0.9, -1.15); li.scale.set(0.8, 0.02, 0.8); c.sfx('hiss', -20, 1.6); await c.anim(1.6, (u) => { li.scale.set(0.8, 0.8 * Math.max(0.02, u), 0.8); }); await f.focus([0.22, 0.87, -1.3], 1.8, 0.36); await c.wait(1.0);      // tên Elf và tên Lùn kín cả trang
    await f.focus([0.0, 1.1, -1.6], 0.8, 0.66); await c.say([AM, 'Sáng nào tôi cũng chép lại trước khi quên. Đọc lên thì không thấy ai cả. Chỉ là chữ thôi.']);
    if (chose('colm') === 'IN') { await f.focus([0.25, 0.88, -1.0], 0.7, 0.40); await c.wait(1.0); await c.say([AM, 'Đêm qua là "Colm". Cậu có biết ai tên Colm không?']); }
    i = await c.ask('Đi với tôi. Hild phải đọc tờ này.', 'Đưa chìa khoá đây, rồi ông cứ viết tiếp.');
    if (i === 1) { f.drop(li); await f.walk(am, 0.35, -2.1, 0.7); f.face(am, 0, 1); c.sfx('clang', -12, 2); await c.say([AM, 'Cửa sau nhà thị trưởng. Tôi không đưa cậu cái gì hết nhé.']); await f.focus([0.2, 0.95, -1.4], 0.8, 0.58); await c.wait(1); }      // rồi ông mở sổ ra viết tiếp
  });
  choose('ambrose', i ? 'USED' : 'EXPOSED'); S.add_codex('RELIC_NAME_LEDGER');
  if (i === 0) await stoned(c); else await open(c);
  c.done(AT.phòng);
});
async function stoned(c) {
  const p = c.city(4.6, 14); await c.carry(p.x, p.z, null, true); c.settle?.();
  await c.play(c.city(4.6, 11), async (f) => {
    const am = f.take('tied'); am.x = f.o.x; am.z = f.o.z + 0.35; f.face(am, 0, 1); f.prop('cọc trói', 0, 0, 0); f.kael(4.4, 3.2, -1, -0.7); const hi = f.extra('guard2', 3.4, 1.8, { tint: TINT.hild, dir: [-1, 0] }), mob = [['farmer', -2.6, 3.4], ['grandma', -1.2, 4.3], ['maren', 0.4, 4.6], ['farmer', 1.8, 4.2], ['hanna', -3.4, 2.2]].map(([q, x, z], i) => f.extra(q, x, z, { dir: [-x, -z], tint: [0.9 - i * 0.04, 0.86, 0.8] }));
    f.shot([0.4, 0.95, 1.6], { zoom: 0.84, look: 'dusk', instant: true }); await c.wait(1); const fling = async (a) => { const st = f.prop('đá ném', a.x - f.o.x, 1.1, a.z - f.o.z), s0 = st.position.clone(); await c.anim(0.42, (u) => { st.position.x = s0.x + (am.x - s0.x) * u; st.position.z = s0.z + (am.z - s0.z) * u; st.position.y = s0.y + sin(u * P2) * 0.7; }); c.sfx('clang', -14, 0.5); f.puff(0, 1.1, 0.5, [0.6, 0.5, 0.45], 5, 0.7); st.position.y = f.o.y + 0.06; };
    await fling(mob[0]); await f.focus([0, 1.05, 0.5], 0.8, 0.62); await fling(mob[3]); await fling(mob[1]); await c.wait(0.8);
    await f.focus([3.6, 1.05, 2.3], 1.0, 0.64); const li = f.prop('danh sách', 3, 1.05, 2.1); li.rotation.x = -0.6; li.scale.setScalar(0.45); f.face(hi, -0.3, 1); await c.wait(1.8); f.face(hi, 0.7, 1); f.turn(-0.7, -1); await c.say([HI, 'Nửa đầu toàn chữ của hội đồng. Có chữ của bố tôi.'], [HI, 'Nhà thị trưởng ở trên thềm bắc. Lính của tôi đêm nay nhìn đi chỗ khác.']); await f.focus([0, 1.0, 0.4], 0.9, 0.66); fling(mob[4]); await c.wait(1.4);
  });
}

// ------------------------------------------------------------ Cảnh 9. Căn phòng khoá
async function nursery(c) {
  if (c.live) return;
  await c.scene(async () => {
    if (chose('ambrose') === 'USED' && !g('hild')) {
      await c.play('dl_manor', async (f) => { f.take('halric'); f.kael(0.4, 0.4, 1, 0.75); f.shot([1.2, 1.0, 1.1], { zoom: 0.76, look: 'night', instant: true }); const hi = f.extra('guard2', 2.4, 2.6, { tint: TINT.hild, dir: [-1, -0.6] }); c.sfx('clang', -4, 0.6); c.h._shake(0.08, 0.2); await c.wait(0.8); await f.walk(hi, 1.7, 1.4, 1.6); f.face(hi, -1, -0.75); c.sfx('clang', -6, 1.8); await c.say([HI, chose('ilven') === 'SAID' ? 'Cậu gọi được tên anh ấy cho tôi. Giờ cậu trèo cửa sau nhà thị trưởng. Bỏ kiếm xuống.' : 'Trộm vào nhà thị trưởng trong ca của tôi. Bỏ kiếm xuống.']); });
      s('duel', 1); const won = await c.duel('hild_manor', { name: HI, hp: 190, dmg: 13, speed: 2.9, toast: 'Đội trưởng Hild rút kiếm!' }); s('duel', false); if (!won) return;
      s('hild', 1); await c.say([HI, 'Thôi. Tôi già rồi hay cậu nhanh quá.'], [HI, 'Căn phòng này... tôi gác nhà này mười năm. Tôi chưa từng thấy căn phòng này.']); c.save();
    }
    let i;
    await c.play('dl_manor', async (f) => {
      const ha = f.take('halric'), P = (a, x, z) => { a.x = f.o.x + x; a.z = f.o.z + z; }; P(ha, -1.55, -1.4); f.face(ha, 1, 0.5); f.kneel(ha, true, { bow: 0.06, sfx: false }); f.kael(0.9, 0.9, -1, -0.8); f.shot([0.5, 0.6, -1.3], { zoom: 0.56, look: 'night', instant: true }); await c.wait(1.4); await f.focus([-1.3, 1.4, -2.7], 1.1, 0.58); await c.wait(2.0); await f.focus([-1.8, 0.7, -1.5], 1.0, 0.60); await c.wait(1.4);      // ngựa gỗ, chữ trên vách, vệt ngồi ở mép giường
      await f.focus([-0.6, 0.95, -0.5], 0.9, 0.78); await c.say([HA, 'Phòng chứa đồ. Tôi hay vào đây cho yên tĩnh. Sao cậu lại nhìn tôi như thế?']);
      i = await c.ask('Ông có một đứa con gái. Tên nó là Adela.', 'Phòng chứa đồ thôi. Đưa tôi chìa khoá hầm.');
      if (i === 0) { f.kneel(ha, false); await c.wait(0.9); f.face(ha, 0.4, -1); await f.focus([-0.7, 1.0, -1.9], 1.0, 0.62); await f.walk(ha, -0.7, -2.1, 0.6); f.face(ha, 0, -1); await c.wait(1.6); f.kneel(ha); await c.say([HA, 'Người bán bảo: tên đầu tiên phải là người ông thương nhất. Thì cọc mới tin ông.'], [HA, 'Tôi ký. Rồi tôi quên là tôi đã ký.']); await c.wait(0.6); }
      else { f.kneel(ha, false); f.face(ha, 1, 0.8); await c.wait(0.8); c.sfx('clang', -14, 2); await c.say([HA, 'Chìa đây. Khoá lại giùm tôi.']); await f.focus([-1.6, 0.75, -1.4], 0.9, 0.62); await c.wait(0.4); P(ha, -1.55, -1.4); f.kneel(ha, true, { bow: 0.06, sfx: false }); f.face(ha, 1, 0.5); await c.wait(1.5); }
    });
    choose('adela', i ? 'KEPT' : 'TOLD'); S.give_item(KEY); c.done(AT.hầm); if (!c.show) await c.out('dl_manor');
  });
}
export const townClip = { register, minstrel, blank, ring, anvil, helmet, runa, paper, nursery };

export function townTick(c, pos, dt, room) {
  if (room?.id === HALL && c.seen !== HALL) page(c); c.seen = room?.id;
}
