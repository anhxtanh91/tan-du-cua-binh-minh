// Hai nhiệm vụ phụ của Chương 4: "Bài Hát Không Ai Viết" (Pia và cây đàn của Lorcan), "Hàng Người Ngoài Rào" (đêm canh trại ngoài cổng Sylvalen).
import { SaveManager as S } from '../ch1/saveManager.js';
import { AT, LUTE, at4, close4, ends4, old, pulled, stage, step4 } from './quest.js';
import { CAMP4, HI, K, PI, SE, TINT, camp, city } from './town.js';

const FE = 'Ông Fergus', PUB = 'Chủ quán', DAN = 120, KHO = 150, on = () => stage() >= AT.trọ, gone = () => ends4('rào') === 'WAITED', inTown = () => ends4('rào') === 'OPENED';
export const SONG_CAST = [
  { id: 'pia', sheet: 'girl', at: city(-3.4, 9.6), face: [0.4, 1], when: () => stage() >= AT.sáng, fresh: () => at4('hát') === 0, goal: () => [0, 2].includes(at4('hát')), act: (c) => pia(c), say: () => (ends4('hát') === 'SILENCED' ? null : ends4('hát') === 'GIVEN' ? ['Hỡi cô Elf bán lụa... hỡi chú Lùn bán chuông...', 'Lorcan ơi, Lorcan ơi, Lorcan là ai...'] : ['Hỡi cô Elf bán lụa... hỡi chú Lùn bán chuông...', 'Bài này cháu tự nghĩ ra đấy.']) },
];
export const SONG_THINGS = [
  { id: 'cửa quán rượu', at: city(14.7, 36.6), when: () => at4('hát') === 1, r: 2.8, text: 'Hỏi chuộc cây đàn', act: (c) => pub(c) },
];
export const FENCE_CAST = [
  { id: 'fergus', sheet: 'oldman1', tint: [0.8, 0.76, 0.72], at: camp(1.5, 0.9), face: [-1, 0.3], when: () => on() && !gone(), fresh: () => at4('rào') === 0, goal: () => at4('rào') < 4, act: (c) => fergus(c), say: () => (at4('rào') >= 4 ? null : ['Đêm nay lạnh hơn đêm qua.', 'Đơn của tôi viết lần thứ chín rồi.']) },
  ...[['ngoài 1', 'grandma', -2.3, 0.4], ['ngoài 2', 'farmer', 2.6, 0.2], ['ngoài 3', 'boy2', 0.6, -1.7]].map(([id, sheet, x, z], i) => ({ id, sheet, tint: [0.76, 0.73, 0.7], at: camp(x, z), when: on, act: (c) => c.say(['Người ngoài rào', inTown() ? 'Trong này ấm. Người ta không nhìn chúng tôi. Thế cũng được.' : old.burned ? 'Tay cậu là cái tay thắp đèn hôm ấy. Tối nay cậu cần thì gọi, chúng tôi cầm gậy được.' : old.plague ? 'Khụ... Đứng xa ra. Cả trại ho từ hôm xuống tàu.' : old.sunk ? 'Tàu ba mươi mốt người. Lên bờ được sáu.' : ['Chúng nó không vào trấn. Chúng nó vào đây.', 'Đứng sát rào thì đỡ gió. Lính cho đứng sát tới chín giờ.', 'Có giấy thì cháu được học chữ.'][i]]) })),
];
export const FENCE_THINGS = [
  { id: 'mộ Fergus', piece: 'mộ Fergus', at: (c) => ({ ...c.city(CAMP4[0] + 6.6, CAMP4[1] - 2) }), when: () => gone(), goal: false, text: 'Đọc tờ giấy trên mộ', act: (c) => c.say([K, '"Kính gửi ông thị trưởng, lần thứ chín". Mực đã nhoè.']) },
];
export const FENCE_NAMES = { pia: 'Pia', fergus: 'Ông Fergus', 'ngoài 1': 'Người ngoài rào 1', 'ngoài 2': 'Người ngoài rào 2', 'ngoài 3': 'Người ngoài rào 3', nessa_out: 'Nessa ở đài phun', garrod_out: 'Garrod ở đài phun', colm_out: 'Colm ở trại', 'trại rào': 'Trại ngoài rào' };

// ------------------------------------------------------------ Bài Hát Không Ai Viết
const pia = (c) => c.scene(async () => {
  const k = at4('hát'), end = ends4('hát');
  if (end) return c.say([PI, end === 'SILENCED' ? '...' : pulled() ? 'Cháu nhớ ra Lorcan rồi. Chú ấy còn nợ cháu câu cuối bài hát.' : 'Lorcan là ai hả chú? Chú nói tên ấy ra mà chú không kể.']);
  if (k === 0) {
    await c.say([PI, 'Hỡi cô Elf bán lụa, hỡi chú Lùn bán chuông... Cháu tự nghĩ ra đấy! Tối qua ngủ dậy là thuộc.'], [K, 'Chú biết người hát bài này. Đàn của anh ấy đâu?'], [PI, 'Cây đàn không của ai ấy ạ? Cô chủ trọ bán cho Quán Bánh Xe Gãy rồi. Quán ở phía nam quảng trường.']);
    if (await c.ask('Để chú đi chuộc nó về.', 'Để khi khác.') === 0) { step4('hát', 1); c.save(); } return;
  }
  if (k === 1) return c.say([PI, 'Cây đàn đứt một dây. Mà nghe vẫn hay lắm ạ.']);
  let i;
  await c.play(c.city(-3.4, 9.6), async (f) => {
    const p = f.take('pia'); f.kael(1.1, 0.9, -1, -0.6); f.face(p, 0.8, 0.6); const d = f.prop('đàn', 0.75, 0.62, 0.95); d.rotation.z = -0.9; f.shot([0.3, 0.85, 0.4], { zoom: 0.66 }); await c.wait(1.4);
    i = await c.ask('Đàn này của Lorcan. Giờ là của cháu.', 'Đừng hát bài đó nữa.');
    if (i === 0) { d.position.x = p.x + 0.02; d.position.z = p.z + 0.26; d.position.y = f.o.y + 0.42; f.face(p, 0, 1); await f.focus([0.0, 0.75, 0.2], 0.8, 0.54); for (let k = 0; k < 6; k++) { c.sfx('clang', -20, 2 + ([1, 1.12, 1.33, 1.12, 1.5, 0.75][k]) * 0.6); await c.wait(0.42); } const l = f.extra('maren', -2.8, 3.6, { dir: [1, -1] }); await f.walk(l, -1.6, 2.2, 1); await f.focus([-0.5, 0.85, 1.0], 0.9, 0.72); await c.wait(1.2); c.sfx('clang', -20, 2.6); f.face(p, 0.8, 0.5); await c.say([PI, 'Dây cứa tay đau quá. Nhưng cháu chơi tiếp nhé. Lorcan là ai hả chú?']); }
    else { f.drop(d); f.face(p, 0, 1); await f.focus([0.1, 0.8, 0.2], 0.8, 0.56); await c.wait(1.0); await c.say([PI, '...Bài nào ạ?']); await f.walk(p, -4.5, 1.4, 1.3); await f.focus([-0.8, 0.85, 0.6], 1.0, 0.76); await c.wait(1.4); }      // đài phun lặng đi
  });
  if (i === 0) S.take_item(LUTE); close4('hát', i ? 'SILENCED' : 'GIVEN'); c.gold(i ? 40 : 20); c.save(); c.h._toast('Hoàn thành: Bài Hát Không Ai Viết');
});
const pub = (c) => c.scene(async () => {
  await c.say([PUB, 'Đàn thì có. Một trăm hai mươi vàng. Gỗ tốt, mỗi tội không ai biết của ai.']);
  if (await c.ask('Một trăm hai mươi đây.', 'Đắt quá.') !== 0) return;
  if (S.gold() < DAN) return c.say([PUB, 'Túi cậu nhẹ thế này thì mua dây đàn cũng chưa đủ.']);
  c.gold(-DAN); S.give_item(LUTE); step4('hát', 2); c.save(); await c.say([PUB, 'Lạ nhỉ. Bán xong cứ thấy như vừa bán đồ của khách quen.']);
});

// ------------------------------------------------------------ Hàng Người Ngoài Rào
const fergus = (c) => c.scene(async () => {
  const k = at4('rào');
  if (k >= 4) return c.say([FE, 'Bả vai còn nhức. Mà nhức thì là còn sống.']);
  if (k === 0) {
    await c.say([FE, 'Đêm nào chúng cũng tới. Qua mặt cái rào mục ấy thì chúng quay đi. Còn chúng tôi thì chúng không quay đi.'], [FE, 'Trong kia có cái gì đó giữ cho người có tên. Chúng tôi chưa ai có tên.']);
    if (await c.ask('Đêm nay tôi canh cùng ông.', 'Ông xin vào trong đi.') === 0) { step4('rào', 1); c.save(); } return;
  }
  if (k === 1) {
    if (!c.h._is_night) { await c.say([FE, 'Trời tối chúng mới tới. Cậu ngồi xuống đây, còn chỗ gần lửa.']); if (await c.ask('Ngồi đây chờ trời tối.', 'Tối tôi quay lại.') !== 0) return; await c.black(() => c.h._set_clock(22.5 * 60)); }
    const { x, z } = c.city(...CAMP4), more = old.sunk || old.plague, less = old.burned;
    await c.say([SE, 'Nghe kìa. Chúng đi vòng qua rào.']);
    const a = [['goblin', x - 9, z - 8], ['goblin', x + 9, z - 8]], b = [['goblin', x - 11, z - 3], ['goblin_bow', x + 6, z - 13]], d = [['goblin', x + 11, z - 2], ['goblin_bow', x - 6, z - 13]];
    if (!less) { a.push(['goblin', x, z - 12]); d.push(['orc', x, z - 13]); } if (more) { a.push(['goblin', x + 5, z - 11]); b.push(['goblin', x + 10, z - 7], ['goblin', x - 8, z - 10]); d.push(['goblin_bomb', x - 10, z - 6]); }
    if (!await c.waves([a, b, d], { x, z }, 40)) return; step4('rào', 2); c.save();
  }
  let i;
  for (;;) {
    await c.play(c.city(...CAMP4), async (f) => {
      const fe = f.take('fergus'); f.lamp(0, 0.9, 0.3, 2, 8, [1, 0.62, 0.3]); f.lie(fe, true, { blood: true, breathe: true }); f.kael(0.6, 2, 0.9, -0.8); const ar = f.prop('tên giương', 1.5, 0.75, 0.75, 0.4); ar.rotation.x = 1; f.shot([1.1, 0.65, 1.1], { zoom: 0.72, look: 'camp', instant: true }); await c.wait(1.4); await f.focus([1.5, 0.55, 0.85], 0.9, 0.52); await c.wait(0.9);
      i = await c.ask('Mở kho chung. Đưa hết vào trong.', 'Ở lại đây. Tôi canh tới sáng.');
      f.lie(fe, false);
    });
    if (i === 1 || S.gold() >= KHO) break;
    await c.say([HI, 'Mở kho thì được. Nhưng bột trong ấy là của cả trấn. Một trăm năm mươi vàng, tôi mới ăn nói được với hội đồng.'], [K, 'Tôi không có đủ.']);
  }
  if (i === 0) {
    c.gold(-KHO); await c.play(c.city(0, -57), async (f) => { const hi = f.extra('guard2', 2, -0.6, { tint: TINT.hild, dir: [-0.4, -1] }); f.kael(-2.6, 0.8, 0.6, -1); f.shot([0, 1.0, -2.0], { zoom: 0.92, look: 'night', instant: true }); f.lamp(0.6, 2, 0.6, 2, 9); const l = [['grandma', 0.4, -9], ['farmer', -0.5, -10], ['oldman1', 0.5, -11], ['lady', -0.4, -12], ['boy2', 0.4, -13]].map(([q, x, z]) => f.extra(q, x, z, { tint: [0.8, 0.77, 0.74], dir: [0, 1] })); await Promise.all(l.map((a, k) => f.walk(a, -0.5 + (k % 2) * 0.9, 3.6 - k * 1.1, 2))); await c.wait(0.4); f.face(hi, -1, 0.3); f.turn(1, -0.3); await f.focus([0.0, 1.0, 0.2], 0.9, 0.82); await c.say([HI, 'Nửa tháng lương của tôi đấy. Đi nhanh lên, đừng để ai đếm.']); });
  } else {
    await c.black(() => c.h._set_clock(5.4 * 60)); await c.play(c.city(...CAMP4), async (f) => { const fe = f.take('fergus'); f.lie(fe, true, { blood: true, breathe: false }); f.kael(0.4, 1.9, 1, -0.6); f.prop('giấy vò', 1.9, 0.03, 1.3).scale.setScalar(0.5); f.shot([1.1, 0.65, 1.1], { zoom: 0.72, look: 'dawn', instant: true }); await c.wait(1.6); await f.focus([1.8, 0.35, 1.1], 2.0, 0.46); await c.wait(1.6); f.lie(fe, false); });      // tay còn nắm tờ đơn
  }
  close4('rào', i ? 'WAITED' : 'OPENED'); c.gold(i ? 40 : 0); c.save(); c.h._toast('Hoàn thành: Hàng Người Ngoài Rào');
});
export const sideClip = { pia, fergus };
