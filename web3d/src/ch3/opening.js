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
  { id: 'taniel', sheet: 'aelion', tint: [0.86, 0.9, 1.02], at: at(SCOUT, 0, 0.2), face: [0, 1], fixed: true, still: true, when: () => stage() === AT.sương },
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
    await c.say([HOBART, 'Con bé Nan... Nan! Ra đây. Cháu nói lại xem nào.'], [NAN, '...Bạn ấy ngủ quên. Đèn đổ. Cháu hứa là không kể rồi mà.'], [WIM, 'Nó mới mười tuổi! Ông Hobart, ông xem nó lớn lên từ bé!'], [HOBART, 'Lệ làng là lệ làng, Wim. Đốt kho thì mất phần lúa mùa đông, và phải đi. Ta... ta cho anh tới sáng mai.'], [HOBART, 'Đây, mồi lửa của nó. Cầm lấy rồi đi giùm. Nó sạch tội thì làng này cũng chẳng thương nó hơn đâu.']);
    choose('pip', 'NAMED');
  } else if (pick.startsWith('Cứ')) {
    c.gold(-PRICE);
    await c.say([HOBART, 'Đủ. Nhưng nó phải ra đây nhận tội trước cả làng. Nhận xong thì đi khỏi mắt chúng tôi, mùa này sang mùa khác cũng thế.']);
    await c.black(() => {});
    await c.say([EIRAN, 'Ta đốt kho lúa. Vì ta là đứa tai cụt. Các người nghe đủ chưa?'], [HOBART, 'Đủ rồi. Trả mồi lửa cho nó.'], [WIM, '...Cảm ơn cậu. Tôi không hiểu cậu làm thế để làm gì, nhưng cảm ơn cậu.']);
    choose('pip', 'PAID');
  } else return;
  S.give_item('item_elf_ember'); to(AT.mang); c.save();
});
const nan = (c) => c.scene(async () => {
  if (g('nan')) { await c.say([NAN, 'Anh hứa là không nói ai đốt đâu nhé.']); return; }
  await c.say([NAN, 'Anh đi tìm chú tai cụt à? Chú ấy không xấu đâu. Chú ấy nhuộm cho em cái nơ này này.'], [K, 'Đêm kho lúa cháy, em có thấy gì không?'], [NAN, '...Em hứa với Pip rồi.'], [NAN, 'Pip ngủ quên trong đó. Bạn ấy mang đèn dầu vào đọc truyện. Bạn ấy khóc suốt mà ai cũng tưởng tại sợ lửa. Anh đừng nói với ông Hobart nhé. Nhà bạn ấy sẽ phải đi đấy.']);
  s('nan', true); c.save();
});
const wim = (c) => c.say([WIM, 'Kho lúa cháy à? Thằng cháu Pip nhà tôi suýt chết trong ấy đấy. Từ hôm đó đêm nào nó cũng giật mình. Tôi mà bắt được thằng tai cụt...']);

const eiran = (c) => c.scene(async () => {
  const n = stage();
  if (n <= AT.lều) {
    await c.say([EIRAN, 'Thuốc nhuộm thì xếp hàng bên trái. Ném đá thì đứng xa ra một chút, cửa này ta mới sửa.'], [K, 'Mũi tên trên cửa là của ai?'], [EIRAN, 'Bên ngoại ta. Lá khô nghĩa là cành đã rụng, đừng tìm về cây. Còn vết than trên vách là bên nội.'], [EIRAN, 'Năm mười sáu tuổi ta tự cắt đầu tai cho giống người. Người thì vẫn gọi ta là tai cụt. Elf thì bảo ta tự xẻo thịt mình. Vậy là hai bên cuối cùng cũng đồng ý với nhau một chuyện.'],
      [K, 'Anh đọc được cái này không?'], [EIRAN, '...Chữ cổ. Bông lúa, cánh tay đen, lá bạc. Ngươi nhặt nó ở đâu thì nên trả lại chỗ đó.'], [EIRAN, 'Mẹ dạy ta nói. Còn chữ thì rừng không dạy cho đứa con lai. Phải vào tận Sylvalen, tìm người giữ sách.'], [K, 'Sương đóng kín rừng rồi.']);
    if (n < AT.lều) return;
    await c.say(...(zoneOpen(4) || freed.has(4) ? [[EIRAN, 'Ba ngọn đèn ven sông đã cháy, ta thấy từ đây. Nhưng lửa thường thì đèn chỉ ngậm được một lúc. Phải có mồi lửa Elf.']] : [[EIRAN, 'Muốn rẽ sương thì phải thắp ba ngọn đèn cổ bên sông, bằng mồi lửa Elf.']]), [EIRAN, 'Mẹ ta có để lại một mồi. Hobart đang giữ nó, vì năm ngoái kho lúa cháy và trong làng chỉ có một đứa tai nhọn để đổ tội.'], [K, 'Anh có đốt không?'], [EIRAN, 'Ngươi là người đầu tiên hỏi câu đó.']);
    to(AT.mồi); c.save(); return;
  }
  if (n === AT.mồi) { await c.say([EIRAN, 'Hobart ở cạnh giếng làng. Đừng nói là ta nhờ, ông ấy sẽ nâng giá.'], [EIRAN, 'Trong cái làng ấy chỉ có trẻ con là chưa biết nói dối cho khéo. Đấy là ta nói thế thôi.']); return; }
  if (n === AT.mang) {
    await c.say([EIRAN, named() ? 'Ta được trong sạch, còn một đứa bé mười tuổi thì ra đường. Đừng bắt ta cảm ơn ngươi.' : 'Ta đã nhận một tội không phải của ta, trước mặt những người vẫn tin là của ta. Cũng chẳng khác hôm qua mấy.']);
    c.sfx('hiss', -12, 1.5); c.burst({ x: c.who('eiran').x, y: 1.2, z: c.who('eiran').z }, [0.7, 0.08, 0.1], 10, 1.2);
    await c.say([EIRAN, 'Đèn chỉ nhận máu Elf. Một nửa của ta chắc cũng đủ.']);
    c.h._flash?.(new Color(...(old.arm ? [0.5, 0.2, 0.9] : [0.75, 1, 0.9]), 0.35), 0.5);
    if (old.arm) await c.say([EIRAN, 'Lửa ngả tím rồi. Cầm bằng tay kia đi. Cái thứ trong tay ngươi cũng đang nhìn nó đấy.']);
    await c.say([EIRAN, 'Nghe cho kỹ: đèn sáng thì sương rẽ cho ngươi, và rẽ cho bất cứ thứ gì đi sau ngươi. Đèn không chọn khách.']);
    if (paid()) await c.say([EIRAN, 'Thắp xong thì đừng quay lại đây tìm ta. Ta đi trước khi họ đổi ý.']);
    if (zoneOpen(4) || freed.has(4)) { await c.say([EIRAN, 'Đèn đang cháy sẵn, ta chỉ cần gửi máu theo sương. Đi về phía bắc, qua cầu. Nó sẽ mở cho ngươi.']); S.take_item?.('item_elf_ember'); to(AT.sương); }
    else { if (!step(4)) setStep(4, 1); to(AT.đèn); }
    c.save(); return;
  }
  await c.say([EIRAN, n >= AT.cầu ? 'Ta nghe hết rồi. Orc đi theo đèn của mẹ ta. Bên ngoại ta chắc đang có thêm một lý do nữa để cắm tên lên cửa.' : n === AT.đèn ? 'Ba ngọn đèn nằm dọc bờ đông sông, từ Xóm Bờ Đông đi lên phía bắc.' : 'Sương rẽ rồi. Ta nhìn thấy rừng từ cửa sổ. Hai mươi năm nay ta mới lại thấy nó.']);
});

// ------------------------------------------------------------ những người trong sương
const lie = (c, id, on = true) => { const n = c.who(id).node; if (n) n.rotation = new Vector3(0, 0, on ? Math.PI / 2 : 0); };
export function openTick(c, pos, dt, out) {
  const n = stage();
  if (n === AT.đèn && (zoneOpen(4) || freed.has(4)) && !c.live && !c.fighting) { c.scene(() => lampsLit(c)); return; }
  if (n !== AT.sương || !out) return;
  const t = c.cast.find((q) => q.id === 'taniel'); if (t.on) lie(c, 'taniel');
  // trong lúc chờ Kael: Seraphina vẫn bắn vào sương
  if (!c.live && t.on && (c.shotT = (c.shotT ?? 1) - dt) < 0) { c.shotT = 1.4; const a = c.who('sera'), r = Math.random() * 3 - 1.5; c.arrows.shoot({ x: a.x, y: a.y + 1.2, z: a.z }, { x: a.x - 14 + r, y: 0.4, z: a.z + r * 5 }, { T: 0.45 }); c.sfx('clang', -30, 2.2); }
  if (!c.live && dist(SCOUT, pos) < 15) rescue(c);
}
async function lampsLit(c) {
  await c.wait(1.4); c.sfx('horn', -20, 0.5); c.h._shake(0.05, 1.2);
  await c.wait(1.6);
  await c.say([K, 'Tù và... Xa lắm, tận phía bắc. Không phải người Elf thổi.']);
  S.take_item?.('item_elf_ember'); to(AT.sương); c.save();
}
const rescue = (c) => c.scene(async () => {
  const { x, z } = SCOUT, near = (list) => { c.shotT -= 1 / 60; if (c.shotT < 0 && list.length) { c.shotT = 1.1; const a = c.who('sera'), e = list.reduce((m, q) => (dist(q.global_position, a) < dist(m.global_position, a) ? q : m)), p = e.global_position; c.arrows.shoot({ x: a.x, y: a.y + 1.2, z: a.z }, { x: p.x, y: p.y + 0.9, z: p.z }, { T: 0.3, lift: 0.2, hit: () => { if (!e.dead) e.take_hit(9, true); } }); a.look(p); } };
  c.sfx('horn', -10, 0.85);
  await c.say([SERA, 'Lioren, lùi lại! Che cho Taniel!'], [SERA, 'Con người kia, tránh ra! Chúng ở khắp nơi!']);
  const ok = await c.waves([[['goblin', x - 9, z + 3], ['goblin', x + 9, z + 2], ['goblin', x - 6, z - 8]], [['goblin_bow', x + 11, z - 6], ['goblin', x - 9, z - 3], ['goblin', x + 8, z + 5], ['orc', x, z - 11]], [['orc', x - 10, z - 5], ['orc_axe', x + 10, z - 7], ['goblin', x - 8, z + 5], ['goblin', x + 8, z + 4]]], SCOUT, 34, near);
  if (!ok) return;
  const h = c.h, runner = c.land(x + 9, z - 13);
  await c.wait(0.5);
  await c.say([SERA, 'Đứng lại. Con người. Ngươi vào đây bằng cách nào?'], [K, 'Tôi thắp ba ngọn đèn bên sông.'], [SERA, 'Vậy ra là ngươi. Ta lớn lên trong màn sương ấy. Sáng nay nó mở ra, và chúng tràn vào.']);
  c.sfx('horn', -8, 0.7);
  await c.say([LIOREN, 'Còn một tên! Nó mang tù và, nó chạy về phía bắc!'], [SERA, 'Nó thấy đường rồi. Để nó về tới nơi là cả đạo quân kéo tới. Nhưng Taniel... cậu ấy đang mất máu.']);
  const i = await c.ask('Tên kia thấy đường rồi. Tôi phải chặn nó!', 'Tôi giữ vết thương cho cậu ấy. Kệ nó.');
  if (i === 0) {
    choose('scout', 'CHASED');
    const p = h._player.position; await c.black(() => { const q = c.land(x + 6, z - 9); p.x = q.x; p.z = q.z; });
    const done = await c.waves([[['orc', runner.x, runner.z], ['goblin', runner.x + 2, runner.z + 2]]], runner, 60);
    await c.black(() => { const q = c.land(x + 0.4, z + 2.6); p.x = q.x; p.z = q.z; });
    if (!done) await c.say([K, 'Nó chạy mất rồi.']);
    await c.say([K, 'Xong rồi. Nó không báo được cho ai nữa.'], [LIOREN, '...Cậu ấy gọi mẹ. Rồi thôi.'], [SERA, 'Taniel mới hai trăm tuổi. Người đời các ngươi gọi là trẻ con.']);
  } else {
    choose('scout', 'STAYED');
    await c.say([K, 'Lấy dây cung buộc trên khuỷu. Chặt nữa.'], [TANIEL, 'Tay... tay tôi đâu rồi? Tôi không thấy tay tôi.'], [SERA, 'Nhìn ta này. Nhìn ta thôi. Cậu còn sống.'], [LIOREN, 'Tiếng tù và tắt rồi. Nó đã về tới nơi.']);
  }
  await c.say([SERA, 'Tên ngươi là gì?'], [K, 'Kael.']);
  c.sfx('clang', -14, 2.6); h._flash?.(new Color(0.75, 1, 0.9, 0.18), 0.6);
  await c.wait(0.9);
  await c.say([SERA, 'Cây cung này là của ông ta. Năm trăm năm nay nó chưa từng kêu.'], [SERA, 'Đừng nói cái tên ấy với ai cho tới khi gặp đức vua. Họ sẽ bắn trước rồi mới hỏi.'], [K, 'Cô đi được không?'], [SERA, 'Rìu vào tới xương. Đi được tới nhà thì được. Đi theo ta.']);
  if (old.crystal) await c.say([SERA, 'Từ mùa thu, quái từ Peacehaven tràn cả vào rừng phía nam. Một nửa người của ta kẹt ở đó. Nếu không thì sáng nay đâu tới mức này.']);
  to(AT.thành); c.save();
  await c.carry(...Object.values(c.city(0.5, 126)), () => { c.settle(); });
  await c.say([LIOREN, 'Cổng nam. Cứ đi thẳng lối đá, qua Đại Thụ Mẹ rồi lên phía bắc là Cung Lá Bạc. Đừng dừng lại nói chuyện với ai.'], [SERA, chose('scout') === 'STAYED' ? 'Ta đưa Taniel về chỗ thầy thuốc. Gặp ngươi trong cung.' : 'Ta phải tới nhà mẹ Taniel trước. Gặp ngươi trong cung.']);
});
