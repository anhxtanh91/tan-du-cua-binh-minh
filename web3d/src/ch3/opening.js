// Chương 3, phần đầu (docs/chapter3/04.Chuong-3.md, cảnh 2 đến 4): người bán Elf ở Làng Lúa Vàng, ba ngọn đèn, nhóm trinh sát bị vây trong sương.
import { Color, Vector3 } from '../ch1/gd.js';
import { SaveManager as S } from '../ch1/saveManager.js';
import { model } from '../ch2/rooms.js';
import { dist } from '../map/actor.js';
import { setStep, step, zoneOpen } from '../map/roads.js';
import { freed } from '../map/zones.js';
import { AT, choose, chose, g, old, s, stage, to } from './quest.js';

const K = 'Kael', EIRAN = 'Eiran', HOBART = 'Trưởng làng Hobart', NAN = 'Bé Nan', WIM = 'Thợ gặt Wim', SERA = 'Seraphina', TANIEL = 'Taniel', LIOREN = 'Lioren', PRICE = 120;
export const HUT = { x: 284, z: 11 }, SCOUT = { x: 140, z: -528 };
const at = (p, dx, dz, more) => () => ({ x: p.x + dx, z: p.z + dz, ...more });
const paid = () => chose('pip') === 'PAID', named = () => chose('pip') === 'NAMED';
/** Eiran còn ở lều: người phải nhận tội thì bỏ đi sau khi ba ngọn đèn cháy. */
const eiranHere = () => !(paid() && stage() > AT.đèn);

const TICH = model((k) => {      // lều của Eiran: vách ván vá víu, mái tranh, vết than trên vách, mũi tên xuyên chiếc lá khô trên cửa
  k.box('rock', 0, 0, 0, 5.2, 0.16, 4.2, { t: 0.7 });
  k.box('plank', 0, 0.16, -0.2, 4.4, 2.3, 3, { grain: 1, t: 0.72 }); for (const x of [-2.2, 2.2]) for (const z of [-1.7, 1.3]) k.box('log', x, 0.1, z, 0.22, 2.6, 0.22, { t: 0.7 });
  k.gable('thatch', 0, 2.35, -0.2, 5.4, 4.4, 1.7, { t: 0.82 });
  k.box('doorwood', 0.7, 0.16, 1.33, 1, 1.9, 0.1, { t: 0.85 }); k.box('beam', 0.7, 2.06, 1.36, 1.3, 0.14, 0.16, { grain: 1 }); k.box('curtain', -1.1, 1, 1.32, 0.9, 0.8, 0.04);
  for (const [x, y, w, h] of [[-0.35, 0.8, 0.1, 0.7], [-0.25, 1.1, 0.5, 0.09], [-1.9, 0.6, 0.5, 0.09], [-1.75, 0.45, 0.09, 0.5]]) k.box('#1c1814', x, y, 1.315, w, h, 0.02, { rz: 0.3 });
  k.bar('#a98a5a', [0.85, 1.62, 1.9], [0.7, 1.5, 1.36], 0.022, { n: 5 }); k.lump('#c9cfb4', 0.86, 1.63, 1.92, 0.05, 0.05, 0.1); k.lump('#7a5a2c', 0.72, 1.5, 1.42, 0.15, 0.2, 0.025, { rz: 0.4 });
  // chum thuốc nhuộm và vải phơi
  [['#3f4f9a', -3.1, 1], ['#8a3a4a', -3.3, 2.1], ['#4f7a48', -2.4, 1.9]].forEach(([c, x, z]) => { k.lathe('rock', x, 0, z, [[0.3, 0], [0.44, 0.3], [0.38, 0.62], [0.32, 0.62]], { n: 12, t: 0.75 }); k.lathe(c, x, 0.52, z, [[0.33, 0], [0, 0.01]], { n: 12, flat: 1 }); });
  for (const x of [2.9, 5.1]) k.bar('log', [x, 0, 0.6], [x, 2.1, 0.6], 0.06); k.bar('#8a7a5a', [2.9, 2, 0.6], [5.1, 2, 0.6], 0.015, { n: 4 }); [['#8a3a4a', 3.35], ['#3f4f9a', 4], ['#c79a42', 4.65]].forEach(([c, x]) => k.box(c, x, 0.85, 0.6, 0.55, 1.15, 0.03));
});
const TUFT = model((k) => { for (let i = 0; i < 7; i++) k.lump('#4a0c10', Math.cos(i * 2.4) * 0.28 * Math.sqrt(i), 0, Math.sin(i * 2.4) * 0.2 * Math.sqrt(i), 0.3, 0.02, 0.22, { n: 1 }); });

export const OPEN_CAST = [
  { id: 'eiran', sheet: 'walker', tint: [0.86, 1, 0.92], at: at(HUT, 0.7, 3.4), face: [0, 1], when: () => eiranHere(), goal: () => [AT.lều, AT.mang].includes(stage()), act: (c) => eiran(c), say: () => stage() > AT.đèn ? 'Đèn không chọn khách...' : ['Đỏ này nhuộm bằng rễ, không phải bằng máu. Đừng nhìn tôi như thế.', 'Ném đá thì đứng xa ra một chút.'] },
  { id: 'sera', sheet: 'seraphina', at: at(SCOUT, 1.6, -1.6), face: [0, 1], fixed: true, when: () => stage() === AT.sương, say: () => ['Taniel! Trả lời ta đi!', 'Còn bốn mũi tên. Ba. Còn ba.'] },
  { id: 'taniel', lies: true, sheet: 'aelion', tint: [0.86, 0.9, 1.02], at: at(SCOUT, 0, 0.2), face: [0, 1], fixed: true, still: true, when: () => stage() === AT.sương },
  { id: 'lioren', sheet: 'aelion', tint: [0.84, 1, 0.82], at: at(SCOUT, -1.9, -0.4), face: [-1, 0.4], fixed: true, when: () => stage() === AT.sương, say: () => 'Sương đâu rồi? Sao sương lại tan?' },
];

export const OPEN_THINGS = [
  { id: 'lều Eiran', piece: 'lều Eiran', at: at(HUT, 0, 0), solid: [[0, -0.2, 4.6, 3.2, 2.4], [-2.9, 1.7, 1.5, 1.7, 0.8]], when: () => true },
  { id: 'lều trống', at: at(HUT, 0.7, 2.2), when: () => !eiranHere(), goal: false, text: 'Gõ cửa', act: (c) => c.say([K, 'Không có ai. Mũi tên trên cửa cũng đã được nhổ đi rồi.']) },
  { id: 'vũng máu', piece: 'vũng máu', at: at(SCOUT, 0.2, 0.7), when: () => stage() === AT.sương },
];
export const OPEN_PIECE = { 'lều Eiran': TICH, 'vũng máu': TUFT };

// ------------------------------------------------------------ Làng Lúa Vàng
/** Người của làng (map/farmVillage.js) có việc trong chương. */
export function hosts(c) {
  const n = stage(), l = [], add = (name, act, goal, fresh) => { const a = c.folk(name); if (a) l.push({ a, act, goal, fresh }); };
  if (n === AT.hỏi) add(HOBART, hobart, true, true);
  if (n === AT.mồi) { add(NAN, nan, !g('nan')); add(HOBART, hobart, true); add(WIM, wim); }
  if (n > AT.mồi) { if (named()) add(NAN, (c) => c.say([NAN, 'Em không nói chuyện với anh.'])); else add(WIM, (c) => c.say([WIM, 'Thằng Pip nhà tôi dạo này đêm nào cũng dậy khóc. Hỏi thì nó không nói. Trẻ con ấy mà.'])); add(HOBART, (c) => c.say([HOBART, named() ? 'Lệ làng là lệ làng. Nhà Wim đi từ sớm, không ai ra tiễn. Cậu cũng nên đi đi.' : 'Tiền thì đủ rồi. Còn thằng tai cụt thì đừng để nó bước qua cái giếng này nữa.'])); }
  return l;
}
const hobart = (c) => c.scene(async () => {
  const n = stage();
  if (n === AT.hỏi) {
    await c.say([K, 'Tôi tìm một người bán Elf. Nghe nói ở quanh đây.'], [HOBART, 'Thằng tai cụt? Nó ở ngoài kia, qua khỏi thửa ruộng cuối phía tây. Làng này không bán bánh cho nó. Cậu mua gì của nó thì đừng mang vào đây.']);
    if (old.crystal) await c.say([HOBART, 'Mà khoan. Cái thẻ trên cổ cậu... Cậu là đứa đập vỡ kết giới Peacehaven. Từ hôm ấy đêm nào chúng tôi cũng phải thắp đuốc quanh kho. Hỏi đường xong thì đi đi.']);
    to(AT.lều); c.save(); return;
  }
  await c.say([K, 'Mồi lửa của mẹ Eiran. Ông đang giữ nó.'], [HOBART, 'Giữ làm tin. Năm ngoái kho lúa cháy, ba nhà nhịn đói tới tận tháng ba. Đêm đó nó đứng cạnh đám cháy. Trong làng này có đứa tai nhọn nào khác đâu.']);
  const know = g('nan'), opts = know ? ['Kho cháy vì Pip. Bé Nan nhìn thấy.'] : [], rich = S.gold() >= PRICE;
  if (rich) opts.push('Cứ coi như Eiran làm. Tiền kho tôi trả.');
  opts.push('Để tôi nghĩ thêm.');
  if (!rich) await c.say([HOBART, `Muốn chuộc thì ${PRICE} đồng vàng, đủ tiền lúa ba nhà. Không có thì thôi.`]); else await c.say([HOBART, `Cứ ${PRICE} đồng vàng là đủ tiền lúa ba nhà. Còn không thì chỉ cho tôi đứa nào đốt.`]);
  const i = await c.ask(...opts), pick = opts[i];
  if (pick.startsWith('Kho')) {
    await c.say([HOBART, 'Nan! Ra đây. Cháu nói lại xem nào.'], [NAN, '...Bạn ấy ngủ quên. Đèn đổ. Cháu hứa là không kể rồi mà.'], [WIM, 'Nó mới mười tuổi! Ông Hobart, ông xem nó lớn lên từ bé!'], [HOBART, 'Sáng mai.']);
    await c.film.play(c.folk(HOBART), (f) => exile(c, f));
    choose('pip', 'NAMED');
  } else if (pick.startsWith('Cứ')) {
    c.gold(-PRICE);
    await c.say([HOBART, 'Đủ. Giờ gọi nó ra đây. Trước mặt cả làng.']);
    await c.film.play(c.folk(HOBART), (f) => confess(c, f));
    choose('pip', 'PAID');
  } else return;
  S.give_item('item_elf_ember'); to(AT.mang); c.save();
});
/** Pip bị gọi tên: nhà Wim ra đi lúc mờ sáng, cả làng đóng cửa. */
async function exile(c, f) {
  let pip, wim, wife;
  await f.dark(() => {
    c.h._set_clock(5.3 * 60); f.kael(-3.4, 1.2, 1, 0);
    wim = f.extra('farmer', 1.2, 3, { dir: [0, 1] }); wife = f.extra('hanna', 2.3, 2.7, { dir: [0, 1] }); pip = f.extra('boy2', 1.8, 4, { dir: [0, 1] }); f.view([0, 5.2, 13], [0.6, 0.8, 2]);
  });
  const nan = c.folk(NAN), hob = c.folk(HOBART); nan?.look(wim); hob?.look(wim);
  f.pan([1.4, 2.6, 13.5], [1.6, 0.9, 5], 5); f.walk(wim, 1.2, 9, 1.05); f.walk(wife, 2.4, 9, 1.05); await f.walk(pip, 1.8, 7.4, 0.9);
  // thằng bé dừng lại, ngoái nhìn làng, đặt cây đèn xuống đất
  f.face(pip, -0.6, -1); await c.wait(1.6); f.prop('đèn dầu', 1.8, 0, 6.9); c.sfx('clang', -24, 1.9); await c.wait(1);
  await c.say([NAN, 'Pip...']); await f.walk(pip, 1.9, 9.4, 1.3); f.walk(wim, 1.2, 15, 1.1); f.walk(wife, 2.4, 15, 1.1); f.walk(pip, 1.8, 15, 1.1);
  await f.pan([0.6, 6.2, 10], [1.8, 0.6, 14], 4);
  await f.dark(() => { f.kael(-1.6, 1.4, 1, -1); f.cam = null; });
  await c.say([HOBART, 'Mồi lửa của nó đây. Cầm lấy rồi đi giùm.']);
}
/** Eiran nhận tội thay: quỳ giữa sân, không ai đứng ra. */
async function confess(c, f) {
  let e, wim, ring;
  await f.dark(() => {
    f.kael(4.2, 1.6, -1, 0.4); wim = f.extra('farmer', -3.6, 2.2, { dir: [1, 0.3] });
    ring = [['hanna', -4.4, 4], ['porter', -2.6, 0.9], ['grandma', 3.2, 4.4], ['farmer', 2.6, 0.6], ['lady', -3.2, 5.6]].map(([k, x, z]) => f.extra(k, x, z, { dir: [-x, 3 - z] }));
    e = f.extra('walker', 0.2, 10.5, { tint: [0.86, 1, 0.92], dir: [0, -1] }); f.view([0, 4.6, 12.5], [0, 0.9, 3]);
  });
  f.pan([0.4, 2.2, 9.2], [0, 0.9, 2.4], 5); await f.walk(e, 0.2, 3.4, 1.35);
  // một hòn đá bay ra từ đám đông
  c.sfx('clang', -18, 1.6); f.puff(0.2, 1.4, 3.4, [0.5, 0.42, 0.34], 7, 0.8); f.face(e, 1, 0.2); await c.wait(0.9); f.face(e, 0, -1); f.kneel(e); await c.wait(0.8);
  await c.say([EIRAN, 'Ta đốt kho lúa.']);
  f.view([-2, 1.6, 4.6], [-3.7, 1.25, 2.2]); await c.wait(1); f.face(wim, -1, -0.4); await c.wait(1.4);      // Wim quay mặt đi
  f.view([1.6, 1.7, 7], [0.1, 0.7, 2.2]); await c.wait(0.5); c.sfx('clang', -14, 2.2); f.puff(0.3, 0.25, 2.7, [1, 0.7, 0.3], 10, 0.9); await c.wait(1.1);      // mồi lửa ném xuống đất trước mặt
  await c.say([EIRAN, 'Các người nghe đủ chưa?']); f.kneel(e, false); f.walk(e, 0.2, 11, 1.3); for (const a of ring) f.face(a, a.x < f.o.x ? -1 : 1, -0.5); await f.pan([0.2, 4.6, 5.5], [0.1, 0.6, 9.5], 3.6);
  await f.dark(() => { f.cam = null; f.kael(1.2, 2.2, -0.4, -1); });
}
const nan = (c) => c.scene(async () => {
  if (g('nan')) { await c.say([NAN, 'Anh hứa là không nói ai đốt đâu nhé.']); return; }
  await c.say([NAN, 'Anh đi tìm chú tai cụt à? Chú ấy không xấu đâu. Chú ấy nhuộm cho em cái nơ này này.'], [K, 'Đêm kho lúa cháy, em có thấy gì không?'], [NAN, '...Em hứa với Pip rồi.'], [NAN, 'Pip ngủ quên trong đó. Bạn ấy mang đèn dầu vào đọc truyện. Bạn ấy khóc suốt mà ai cũng tưởng tại sợ lửa. Anh đừng nói với ông Hobart nhé. Nhà bạn ấy sẽ phải đi đấy.']);
  s('nan', true); c.save();
});
const wim = (c) => c.say([WIM, 'Kho lúa cháy à? Thằng cháu Pip nhà tôi suýt chết trong ấy đấy. Từ hôm đó đêm nào nó cũng giật mình. Tôi mà bắt được thằng tai cụt...']);

const eiran = (c) => c.scene(async () => {
  const n = stage();
  if (n <= AT.lều) {
    await c.say([EIRAN, 'Thuốc nhuộm thì xếp hàng bên trái. Ném đá thì đứng xa ra một chút, cửa này ta mới sửa.'], [K, 'Mũi tên trên cửa là của ai?'], [EIRAN, 'Bên ngoại ta. Còn chữ trên vách là của bên nội.']);
    await c.film.play(HUT, async (f) => { f.view([2.6, 2, 5], [0.8, 1.5, 1.4]); await f.pan([1.5, 1.6, 3.2], [0.8, 1.55, 1.4], 2.2); await c.wait(0.5); f.view([-0.4, 1.4, 4], [-0.6, 1.1, 1.3]); await f.pan([-1.6, 1.3, 3.8], [-1.6, 0.9, 1.3], 2.4); const e = f.take('eiran'); f.view([2.2, 1.7, 5], [0.7, 1.45, 3.4]); f.face(e, 1, 0.3); await c.wait(1.5); f.face(e, 0, 1); await c.wait(0.4); });
    await c.say([K, 'Anh đọc được cái này không?'], [EIRAN, '...Chữ cổ. Bông lúa, cánh tay đen, lá bạc. Ngươi nhặt nó ở đâu thì nên trả lại chỗ đó.'], [EIRAN, 'Mẹ dạy ta nói. Còn chữ thì rừng không dạy cho đứa con lai. Phải vào tận Sylvalen, tìm người giữ sách.'], [K, 'Sương đóng kín rừng rồi.']);
    if (n < AT.lều) return;
    await c.say(...(zoneOpen(4) || freed.has(4) ? [[EIRAN, 'Ba ngọn đèn ven sông đã cháy, ta thấy từ đây. Nhưng lửa thường thì đèn chỉ ngậm được một lúc. Phải có mồi lửa Elf.']] : [[EIRAN, 'Muốn rẽ sương thì phải thắp ba ngọn đèn cổ bên sông, bằng mồi lửa Elf.']]), [EIRAN, 'Mẹ ta có để lại một mồi. Hobart đang giữ nó, vì năm ngoái kho lúa cháy và trong làng chỉ có một đứa tai nhọn để đổ tội.'], [K, 'Anh có đốt không?'], [EIRAN, 'Ngươi là người đầu tiên hỏi câu đó.']);
    to(AT.mồi); c.save(); return;
  }
  if (n === AT.mồi) { await c.say([EIRAN, 'Hobart ở cạnh giếng làng. Đừng nói là ta nhờ, ông ấy sẽ nâng giá.'], [EIRAN, 'Trong cái làng ấy chỉ có trẻ con là chưa biết nói dối cho khéo. Đấy là ta nói thế thôi.']); return; }
  if (n === AT.mang) {
    await c.say([EIRAN, named() ? 'Ta thấy nhà Wim đi qua đây sáng nay. Thằng bé vẫy ta. Đừng bắt ta cảm ơn ngươi.' : 'Mồi lửa đây rồi. Có dính bùn một chút.']);
    await c.film.play(HUT, async (f) => {
      const e = f.take('eiran'), q = [0.7, 3.4]; f.kael(1.9, 4, -1, -0.4); f.face(e, 0.6, 1); f.view([1.9, 1.9, 7], [1.1, 1.1, 3.4]); await f.pan([1.5, 1.5, 5.6], [0.9, 1.05, 3.4], 1.6);
      c.sfx('hiss', -12, 1.5); f.puff(q[0] + 0.2, 1, q[1] + 0.2, [0.7, 0.08, 0.1], 10, 1.1); await c.wait(1);
      f.flash(old.arm ? [0.5, 0.2, 0.9] : [0.75, 1, 0.9], 0.4, 0.7); for (let i = 0; i < 5; i++) { f.puff(q[0] + 0.3, 1 + i * 0.12, q[1] + 0.2, old.arm ? [0.7, 0.3, 1.3] : [0.8, 1.2, 1], 6, 0.9); await c.wait(0.22); }
      if (old.arm) { f.turn(-1, 0); f.puff(1.8, 1, 4, [0.4, 0.1, 0.7], 14, 1.3); c.sfx('hiss', -8, 0.7); f.face(e, -1, -0.2); await c.wait(0.9); await c.say([EIRAN, 'Cầm bằng tay kia đi.']); }
      else await c.wait(0.6);
    });
    await c.say([EIRAN, 'Đèn sáng thì sương rẽ. Rẽ cho cả thứ đi sau ngươi. Đèn không chọn khách.']);
    if (paid()) await c.say([EIRAN, 'Thắp xong thì đừng quay lại đây tìm ta. Ta đi trước khi họ đổi ý.']);
    if (zoneOpen(4) || freed.has(4)) { await c.say([EIRAN, 'Đèn đang cháy sẵn, ta chỉ cần gửi máu theo sương. Đi về phía bắc, qua cầu. Nó sẽ mở cho ngươi.']); S.take_item?.('item_elf_ember'); to(AT.sương); }
    else { if (!step(4)) setStep(4, 1); to(AT.đèn); }
    c.save(); return;
  }
  await c.say([EIRAN, n >= AT.cầu ? 'Ta nghe hết rồi. Orc đi theo đèn của mẹ ta. Bên ngoại ta chắc đang có thêm một lý do nữa để cắm tên lên cửa.' : n === AT.đèn ? 'Ba ngọn đèn nằm dọc bờ đông sông, từ Xóm Bờ Đông đi lên phía bắc.' : 'Sương rẽ rồi. Ta nhìn thấy rừng từ cửa sổ. Hai mươi năm nay ta mới lại thấy nó.']);
});

/** Cho trang xem lại cảnh (gallery.js). */
export const folkClip = { hobart, eiran };

// ------------------------------------------------------------ những người trong sương
const lie = (c, id, on = true) => { const a = c.who(id); a.lift = on ? 0.34 : 0; if (a.node) a.node.rotation = new Vector3(0, 0, on ? Math.PI / 2 : 0); };
export function openTick(c, pos, dt, out) {
  const n = stage();
  if (n === AT.đèn && !c.ch.gallery && (zoneOpen(4) || freed.has(4)) && !c.live && !c.fighting) { c.scene(() => lampsLit(c)); return; }
  if (n !== AT.sương || !out) return;
  const t = c.cast.find((q) => q.id === 'taniel'); if (t.on) lie(c, 'taniel');
  if (c.ch.gallery) return;
  // trong lúc chờ Kael: Seraphina vẫn bắn vào sương
  if (!c.live && t.on && (c.shotT = (c.shotT ?? 1) - dt) < 0) { c.shotT = 1.4; const a = c.who('sera'), r = Math.random() * 3 - 1.5; c.arrows.shoot({ x: a.x, y: a.y + 1.2, z: a.z }, { x: a.x - 14 + r, y: 0.4, z: a.z + r * 5 }, { T: 0.45 }); c.sfx('clang', -30, 2.2); }
  if (!c.live && dist(SCOUT, pos) < 15) rescue(c);
}
export async function lampsLit(c) {
  const p = c.h._player.position;
  await c.wait(1.2);
  if (c.h._minutes % 1440 > 300 && c.h._minutes % 1440 < 1170) await c.black(() => c.h._set_clock(19.7 * 60));      // chờ tới lúc trời sập tối
  await c.film.play({ x: p.x, z: p.z }, async (f) => {
    // sương mở ra, và ở đầu kia có những ngọn đuốc đang đứng chờ
    const orcs = [[-4, -25], [-1.4, -27], [1.2, -25.6], [3.8, -27.6], [6, -25], [-6.4, -28]].map(([x, z], i) => { const at = c.land(p.x + x, p.z + z), a = f.extra(i % 3 ? 'orc' : 'goblin', at.x - p.x, at.z - p.z, { dir: [1, 0.2] }); a.torch = f.prop('đuốc orc', at.x - p.x + 0.4, 0, at.z - p.z + 0.1); return a; });
    f.turn(0, -1); f.view([0, 5.4, 14], [0, 1.6, -1]); await f.pan([0.6, 2.4, 4.6], [0, 1.4, -12], 3.2);
    f.view([1, 2.6, -14], [0, 1.1, -26]); await c.wait(1.4); for (const a of orcs) { f.face(a, 0, 1); await c.wait(0.16); }      // từng tên một quay đầu về phía ánh đèn
    c.sfx('horn', -12, 0.5); c.h._shake(0.06, 1.6); await c.wait(1); for (const a of orcs) { f.walk(a, a.x - p.x, a.z - p.z + 6, 1.5); } await c.anim(3, () => { for (const a of orcs) a.torch.position.set(a.x + 0.4, a.y, a.z + 0.1); });
    f.view([0.8, 1.7, 3.4], [0, 1.4, 0]); c.sfx('horn', -20, 0.5); await c.wait(1.8);
  });
  S.take_item?.('item_elf_ember'); to(AT.sương); c.save();
}
export const rescue = (c) => c.scene(async () => {
  const { x, z } = SCOUT, near = (list) => { c.shotT -= 1 / 60; if (c.shotT < 0 && list.length) { c.shotT = 1.1; const a = c.who('sera'), e = list.reduce((m, q) => (dist(q.global_position, a) < dist(m.global_position, a) ? q : m)), p = e.global_position; c.arrows.shoot({ x: a.x, y: a.y + 1.2, z: a.z }, { x: p.x, y: p.y + 0.9, z: p.z }, { T: 0.3, lift: 0.2, hit: () => { if (!e.dead) e.take_hit(9, true); } }); a.look(p); } };
  lie(c, 'taniel'); c.sfx('horn', -10, 0.85);
  await c.say([SERA, 'Lioren, lùi lại! Che cho Taniel!'], [SERA, 'Con người kia, tránh ra! Chúng ở khắp nơi!']);
  const ok = await c.waves([[['goblin', x - 9, z + 3], ['goblin', x + 9, z + 2], ['goblin', x - 6, z - 8]], [['goblin_bow', x + 11, z - 6], ['goblin', x - 9, z - 3], ['goblin', x + 8, z + 5], ['orc', x, z - 11]], [['orc', x - 10, z - 5], ['orc_axe', x + 10, z - 7], ['goblin', x - 8, z + 5], ['goblin', x + 8, z + 4]]], SCOUT, 34, near);
  if (!ok) return;
  const h = c.h, runner = c.land(x + 9, z - 13);
  await c.wait(0.4);
  let orc = null;
  await c.film.play(SCOUT, async (f) => {
    f.lie(f.take('taniel')); const se = f.take('sera'), li = f.take('lioren'); f.kael(1.4, 5, 0, -1); f.face(se, -0.1, 1); f.view([4.4, 2, 6.6], [1.4, 1.1, 1.4]);
    const bow = f.prop('tên giương', 1.6, 1.15, -1.1); c.sfx('clang', -16, 2.1); await c.wait(0.8);      // mũi tên cuối cùng, chĩa vào Kael
    await c.say([SERA, 'Đứng lại. Ngươi vào đây bằng cách nào?'], [K, 'Tôi thắp ba ngọn đèn bên sông.']);
    f.view([0.8, 1.6, 2], [1.6, 1.2, -1.6]); await c.wait(1.6); f.drop(bow); f.face(se, -0.8, 0.6); await c.wait(0.7); await c.say([SERA, 'Vậy ra là ngươi.']);
    // tên cuối cùng vùng dậy, cầm tù và chạy vào khoảng trống nơi từng là sương
    orc = f.extra('orc', 5, -7, { dir: [0.5, -1] }); c.sfx('horn', -8, 0.7); f.face(se, 0.6, -1); f.face(li, 1, -0.8); f.view([-1, 2.4, 3.4], [4.6, 1, -8]); f.walk(orc, runner.x - x, runner.z - z, 2.7); f.pan([0.4, 2.2, 1.4], [7, 1, -12], 2.6);
    await c.wait(0.6); c.arrows.shoot({ x: se.x, y: se.y + 1.2, z: se.z }, { x: x + 5, y: se.y + 0.1, z: z - 9 }, { T: 0.5 }); f.kneel(se); c.sfx('hiss', -14, 1.6); f.puff(1.6, 0.4, -1.4, [0.6, 0.06, 0.08], 10, 1); await c.wait(1.6);      // chân gãy khuỵu, tên cắm hụt
    f.view([-2.4, 1.6, 3.2], [0, 0.4, 0.2]); f.puff(0.1, 0.3, 0.4, [0.6, 0.06, 0.08], 12, 1.2); await f.pan([-1.5, 1.2, 2.4], [0, 0.4, 0.2], 1.4); f.kneel(se, false);
    await c.say([LIOREN, 'Taniel. Taniel!']);
  });
  const i = await c.ask('Tên kia thấy đường rồi. Tôi phải chặn nó!', 'Tôi giữ vết thương cho cậu ấy. Kệ nó.');
  if (i === 0) {
    choose('scout', 'CHASED');
    const p = h._player.position; await c.black(() => { const q = c.land(x + 6, z - 9); p.x = q.x; p.z = q.z; });
    await c.waves([[['orc', runner.x, runner.z], ['goblin', runner.x + 2, runner.z + 2]]], runner, 60);
    await c.black(() => { const q = c.land(x + 2, z + 6); p.x = q.x; p.z = q.z; });
    await c.film.play(SCOUT, async (f) => {
      // Kael cầm cái tù và về. Không ai ngẩng lên.
      f.lie(f.take('taniel')); const se = f.take('sera'), li = f.take('lioren'); f.kael(2, 6, -0.4, -1); f.kneel(li); f.face(li, 1, 0.3); f.kneel(se); f.face(se, -1, 0.7); f.view([0.4, 4.6, 9], [0, 0.5, 0.4]); await f.pan([0.2, 2.2, 5], [0, 0.45, 0], 4.2);
      c.sfx('clang', -20, 1.4); await c.wait(1.2); f.view([-0.9, 1, 1.7], [0.1, 0.3, 0.1]); f.leaves(0, 2.2, 0.3, 5, 0.6); await c.wait(3);
      await c.say([LIOREN, '...Cậu ấy gọi mẹ. Rồi thôi.']); f.view([3.6, 1.5, 7.4], [2, 1.2, 5.4]); f.turn(0, 1); await c.wait(1.6);
    });
  } else {
    choose('scout', 'STAYED');
    await c.film.play(SCOUT, async (f) => {
      f.lie(f.take('taniel')); const se = f.take('sera'), li = f.take('lioren'); f.kael(0.5, 1.4, -0.2, -1); f.kneel(se); f.face(se, -1, 0.6); f.view([2.6, 1.7, 4.4], [0.1, 0.5, 0.3]);
      await c.say([K, 'Lấy dây cung buộc trên khuỷu. Chặt nữa.']); c.sfx('hiss', -6, 0.6); f.flash([0.7, 0.05, 0.05], 0.45, 0.6); h._shake(0.12, 0.3); f.puff(0, 0.3, 0.3, [0.6, 0.06, 0.08], 16, 1.4); await c.wait(1.4);
      await c.say([TANIEL, 'Tôi không thấy tay tôi.'], [SERA, 'Nhìn ta này. Nhìn ta thôi.']);
      f.view([1.4, 2.6, 5.2], [0.8, 0.9, -4]); f.face(li, 0.4, -1); await c.wait(0.6); c.sfx('horn', -14, 0.6); await c.wait(1.5); c.sfx('horn', -18, 0.5); f.face(se, 0.3, -1); f.turn(0.3, -1); await c.wait(1.6);      // tù và đáp lại từ rất xa: nó đã về tới nơi
    });
  }
  await c.film.play(SCOUT, async (f) => {
    f.lie(f.take('taniel')); const se = f.take('sera'); f.kael(3.4, 0.6, -0.8, -0.8); f.face(se, 0.8, 0.8); f.view([4.6, 1.8, 3.6], [2.3, 1.2, -0.6]);
    await c.say([SERA, 'Tên ngươi là gì?'], [K, 'Kael.']);
    c.sfx('clang', -14, 2.6); f.flash([0.75, 1, 0.9], 0.25, 0.9); f.view([2.7, 1.6, 1.3], [1.7, 1.1, -1.6]); for (let i = 0; i < 4; i++) { f.puff(1.9, 1.1, -1.4, [0.8, 1.3, 1.1], 8, 0.8 + i * 0.25); await c.wait(0.3); }      // cây cung tự rung lên trong tay cô
    f.face(se, 0, 1); await c.wait(1); await c.say([SERA, 'Nó là của ông ta. Ta chưa từng nghe nó kêu.'], [SERA, 'Đừng nói cái tên ấy với ai cho tới khi gặp đức vua.']);
    f.pan([3.6, 2.4, 5.4], [2, 0.9, -1.6], 3); f.walk(se, 2.4, -3.4, 0.7); await c.wait(1.1); f.kneel(se); await c.wait(0.5); f.kneel(se, false); await c.wait(1.6);
  });
  if (old.crystal) await c.say([SERA, 'Một nửa người của ta kẹt ở rừng phía nam từ mùa thu. Quái từ Peacehaven tràn ra.']);
  to(AT.thành); c.save();
  await c.carry(...Object.values(c.city(0.5, 126)), () => { c.settle(); });
  await c.say([LIOREN, 'Cổng nam. Cứ đi thẳng lên phía bắc. Đừng dừng lại nói chuyện với ai.'], [SERA, chose('scout') === 'STAYED' ? 'Ta đưa Taniel về chỗ thầy thuốc. Gặp ngươi trong cung.' : 'Ta phải tới nhà mẹ Taniel trước. Gặp ngươi trong cung.']);
});
