// Chương 3, phần đầu (docs/chapter3/04.Chuong-3.md, cảnh 2 đến 4): người bán Elf ở Làng Lúa Vàng, ba ngọn đèn, nhóm trinh sát bị vây trong sương.
// Bản làm lại điện ảnh: góc máy mượt (orbit/FOV/drift/shake), đạo cụ sống (đá bay, mồi lửa, đèn dầu, tù và, dây cung), quỳ/nằm đúng mặt đất, lời gọn giàu hình ảnh.
import { Vector3 } from '../ch1/gd.js';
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
  [['#3f4f9a', -3.1, 1], ['#8a3a4a', -3.3, 2.1], ['#4f7a48', -2.4, 1.9]].forEach(([c, x, z]) => { k.lathe('rock', x, 0, z, [[0.3, 0], [0.44, 0.3], [0.38, 0.62], [0.32, 0.62]], { n: 12, t: 0.75 }); k.lathe(c, x, 0.52, z, [[0.33, 0], [0, 0.01]], { n: 12, flat: 1 }); });
  for (const x of [2.9, 5.1]) k.bar('log', [x, 0, 0.6], [x, 2.1, 0.6], 0.06); k.bar('#8a7a5a', [2.9, 2, 0.6], [5.1, 2, 0.6], 0.015, { n: 4 }); [['#8a3a4a', 3.35], ['#3f4f9a', 4], ['#c79a42', 4.65]].forEach(([c, x]) => k.box(c, x, 0.85, 0.6, 0.55, 1.15, 0.03));
});
const TUFT = model((k) => { for (let i = 0; i < 7; i++) k.lump('#4a0c10', Math.cos(i * 2.4) * 0.28 * Math.sqrt(i), 0, Math.sin(i * 2.4) * 0.2 * Math.sqrt(i), 0.3, 0.02, 0.22, { n: 1 }); });

export const OPEN_CAST = [
  { id: 'eiran', sheet: 'walker', tint: [0.86, 1, 0.92], at: at(HUT, 0.7, 3.4), face: [0, 1], when: () => eiranHere(), goal: () => [AT.lều, AT.mang].includes(stage()), act: (c) => eiran(c), say: () => stage() > AT.đèn ? 'Đèn không chọn khách...' : ['Đỏ này nhuộm bằng rễ, không phải bằng máu.', 'Ném đá thì đứng xa ra một chút.'] },
  { id: 'sera', sheet: 'seraphina', at: at(SCOUT, 1.6, -1.6), face: [0, 1], fixed: true, when: () => stage() === AT.sương, say: () => ['Taniel! Trả lời ta đi!', 'Còn ba mũi tên.'] },
  { id: 'taniel', lies: true, sheet: 'aelion', tint: [0.86, 0.9, 1.02], at: at(SCOUT, 0, 0.2), face: [0, 1], fixed: true, still: true, when: () => stage() === AT.sương },
  { id: 'lioren', sheet: 'aelion', tint: [0.84, 1, 0.82], at: at(SCOUT, -1.9, -0.4), face: [-1, 0.4], fixed: true, when: () => stage() === AT.sương, say: () => 'Sao sương lại tan?' },
];

export const OPEN_THINGS = [
  { id: 'lều Eiran', piece: 'lều Eiran', at: at(HUT, 0, 0), solid: [[0, -0.2, 4.6, 3.2, 2.4], [-2.9, 1.7, 1.5, 1.7, 0.8]], when: () => true },
  { id: 'lều trống', at: at(HUT, 0.7, 2.2), when: () => !eiranHere(), goal: false, text: 'Gõ cửa', act: (c) => c.say([K, 'Không còn ai. Mũi tên trên cửa cũng nhổ đi rồi.']) },
  { id: 'vũng máu', piece: 'vũng máu', at: at(SCOUT, 0.2, 0.7), when: () => stage() === AT.sương },
];
export const OPEN_PIECE = { 'lều Eiran': TICH, 'vũng máu': TUFT };

// ------------------------------------------------------------ Làng Lúa Vàng
export function hosts(c) {
  const n = stage(), l = [], add = (name, act, goal, fresh) => { const a = c.folk(name); if (a) l.push({ a, act, goal, fresh }); };
  if (n === AT.hỏi) add(HOBART, hobart, true, true);
  if (n === AT.mồi) { add(NAN, nan, !g('nan')); add(HOBART, hobart, true); add(WIM, wim); }
  if (n > AT.mồi) {
    if (named()) add(NAN, (c) => c.say([NAN, 'Em không nói chuyện với anh.']));
    else add(WIM, (c) => c.say([WIM, 'Đêm nào thằng Pip cũng giật mình khóc. Hỏi thì nó không nói.']));
    add(HOBART, (c) => c.say([HOBART, named() ? 'Lệ làng là lệ làng. Nhà Wim đi từ sớm rồi.' : 'Đủ tiền rồi. Đừng để thằng tai cụt bước qua giếng này nữa.']));
  }
  return l;
}

const hobart = (c) => c.scene(async () => {
  const n = stage();
  if (n === AT.hỏi) {
    await c.say([K, 'Tôi tìm người bán Elf.'], [HOBART, 'Thằng tai cụt? Qua thửa ruộng cuối phía tây. Mua gì thì đừng mang vào làng.']);
    if (old.crystal) await c.say([HOBART, 'Khoan... Cậu là đứa đập vỡ kết giới Peacehaven. Hỏi xong thì đi đi.']);
    to(AT.lều); c.save(); return;
  }
  await c.say([K, 'Trả mồi lửa của mẹ Eiran.'], [HOBART, 'Năm ngoái kho lúa cháy. Đêm đó chỉ có mỗi đứa tai nhọn đứng cạnh lửa.']);
  const know = g('nan'), opts = know ? ['Kho cháy vì Pip. Bé Nan nhìn thấy.'] : [], rich = S.gold() >= PRICE;
  if (rich) opts.push('Cứ coi như Eiran làm. Tiền kho tôi trả.');
  opts.push('Để tôi nghĩ thêm.');
  await c.say([HOBART, rich ? `${PRICE} vàng, đủ lúa ba nhà. Hoặc chỉ ra đứa nào đốt.` : `Chuộc thì ${PRICE} vàng. Không có thì thôi.`]);
  const i = await c.ask(...opts), pick = opts[i];
  if (pick.startsWith('Kho')) {
    await c.say([HOBART, 'Nan. Nói lại xem nào.'], [NAN, '...Bạn ấy ngủ quên. Đèn đổ.'], [WIM, 'Nó mới mười tuổi!'], [HOBART, 'Sáng mai.']);
    await c.film.play(c.folk(HOBART), (f) => exile(c, f));
    choose('pip', 'NAMED');
  } else if (pick.startsWith('Cứ')) {
    c.gold(-PRICE);
    await c.say([HOBART, 'Đủ. Gọi nó ra trước cả làng.']);
    await c.film.play(c.folk(HOBART), (f) => confess(c, f));
    choose('pip', 'PAID');
  } else return;
  S.give_item('item_elf_ember'); to(AT.mang); c.save();
});

/** Pip bị gọi tên: nhà Wim rời làng lúc mờ sáng, chiếc đèn dầu bỏ lại trên đất lạnh. */
async function exile(c, f) {
  let pip, wim, wife, heldLamp;
  await f.dark(() => {
    c.h._set_clock(5.3 * 60); f.kael(-3.0, 1.4, 1, 0.2);
    wim = f.extra('farmer', 1.1, 2.8, { dir: [0, 1] });
    wife = f.extra('hanna', 2.2, 2.5, { dir: [0, 1] });
    pip = f.extra('boy2', 1.7, 3.8, { dir: [0, 1] });
    heldLamp = f.prop('đèn dầu', 1.85, 0.55, 3.9);
    f.lamp(1.85, 0.9, 3.9, 1.9, 7, [1, 0.72, 0.36]);
    f.view([0.2, 4.4, 12.6], [0.9, 0.9, 2.4], { look: 'dawn', fov: 42, drift: 0.03 });
  });
  const nan = c.folk(NAN), hob = c.folk(HOBART); nan?.look(wim); hob?.look(wim);
  const carry = c.anim(3.8, () => { heldLamp.position.set(pip.x + 0.16, pip.y + 0.52, pip.z + 0.08); });
  f.pan([1.2, 2.1, 11.4], [1.6, 0.85, 5.2], 4.4);
  f.walk(wim, 1.1, 8.8, 1.0); f.walk(wife, 2.3, 8.8, 1.0);
  await f.walk(pip, 1.7, 7.2, 0.92); await carry;
  // Pip dừng lại, ngoái nhìn làng, khẽ đặt cây đèn xuống đất
  f.face(pip, -0.5, -1); await c.wait(0.8); f.kneel(pip, true, { bow: 0.16 });
  await c.anim(0.55, (u) => { heldLamp.position.set(f.o.x + 1.82, f.o.y + 0.52 * (1 - u) + 0.02, f.o.z + 7.12 - u * 0.25); });
  f.sfx('thud', 0.35, 1.45); f.puff(1.82, 0.06, 6.87, [0.55, 0.48, 0.36], 5, 0.45);
  await c.wait(0.6); f.kneel(pip, false); f.face(pip, -0.5, -1); await c.wait(0.6);
  await c.say([NAN, 'Pip...']);
  // Kael khẽ bước lại một nhịp rồi dừng
  f.kaelWalk(-1.8, 2.8, 1.15);
  const w1 = f.walk(wim, 1.1, 15.5, 1.05), w2 = f.walk(wife, 2.3, 15.5, 1.05), w3 = f.walk(pip, 1.7, 14.8, 1.25);
  f.fov(37, 3.2);
  await f.pan([0.9, 1.6, 9.2], [1.8, 0.45, 7.1], 2.8);
  await c.wait(0.7);
  await Promise.all([f.fade(wim, 0, 1.3), f.fade(wife, 0, 1.3), f.fade(pip, 0, 1.3)]);
  await Promise.allSettled([w1, w2, w3]);
  await f.dark(() => { f.kael(-1.6, 1.4, 1, -1); f.cam = null; });
  await c.say([HOBART, 'Mồi lửa đây. Cầm lấy rồi đi.']);
}

/** Eiran nhận tội thay: hòn đá bay từ đám đông, quỳ giữ hai chân trên đất, mồi lửa ném xuống trước mặt. */
async function confess(c, f) {
  let e, wim, ring;
  await f.dark(() => {
    f.kael(4.0, 1.8, -1, 0.35);
    wim = f.extra('farmer', -3.5, 2.2, { dir: [1, 0.3] });
    ring = [['hanna', -4.2, 4.1], ['porter', -2.6, 0.9], ['grandma', 3.1, 4.4], ['farmer', 2.5, 0.6], ['lady', -3.1, 5.6]].map(([k, x, z]) => f.extra(k, x, z, { dir: [-x, 3 - z] }));
    e = f.extra('walker', 0.2, 10.2, { tint: [0.86, 1, 0.92], dir: [0, -1] });
    f.view([0.2, 4.2, 12.2], [0.1, 1.0, 3.0], { look: 'dusk', fov: 42, drift: 0.035 });
  });
  f.pan([0.6, 2.0, 8.8], [0.1, 0.95, 2.8], 4.0);
  await f.walk(e, 0.2, 3.4, 1.35);
  // hòn đá thật bay vút ra từ đám đông bên trái
  const rock = f.prop('đá ném', -3.6, 1.25, 3.9);
  f.sfx('arrow', 0.35, 1.35);
  await f.throwObj(rock, [-3.6, 1.25, 3.9], [0.22, 1.28, 3.35], 0.85, 0.34, 9);
  f.sfx('stone', 0.85, 0.95); f.shake(0.11, 0.26); f.flash([0.85, 0.72, 0.56], 0.16, 0.25);
  f.puff(0.22, 1.25, 3.35, [0.58, 0.5, 0.4], 9, 0.9);
  f.throwObj(rock, [0.22, 1.28, 3.35], [0.85, 0.04, 3.65], 0.22, 0.26, 7);
  f.nod(e, 0.35); f.face(e, -1, 0.2); await c.wait(0.7);
  f.face(e, 0, -1); f.kneel(e, true, { bow: 0.2 }); await c.wait(0.7);
  f.fov(36, 1.6);
  await c.say([EIRAN, 'Ta đốt kho lúa.']);
  // Wim lặng lẽ quay mặt đi
  f.view([-1.8, 1.55, 4.4], [-3.5, 1.15, 2.2], { fov: 36 }); await c.wait(0.65); f.face(wim, -1, -0.5); f.nod(wim, 0.45); await c.wait(0.9);
  // Mồi lửa Elf ném xuống đất trước mặt Eiran
  f.view([1.6, 1.65, 6.8], [0.15, 0.7, 2.8], { fov: 40 });
  const shard = f.prop('mồi lửa', 0.1, 1.15, 0.8);
  f.lamp(0.25, 0.5, 2.6, 1.8, 6, [0.82, 1.0, 0.92]);
  await f.throwObj(shard, [0.1, 1.15, 0.8], [0.28, 0.08, 2.55], 0.55, 0.42, 5);
  f.sfx('ember', 0.75, 1.15); f.puff(0.28, 0.22, 2.55, [1, 0.82, 0.42], 12, 0.95);
  await c.wait(0.9);
  await c.say([EIRAN, 'Đủ chưa?']);
  f.kneel(e, false); f.drop(shard);
  for (const a of ring) f.face(a, a.x < f.o.x ? -1 : 1, -0.5);
  const leave = f.walk(e, 0.2, 11.4, 1.3);
  await f.pan([0.2, 3.8, 5.2], [0.2, 0.75, 9.6], 3.2);
  await f.fade(e, 0, 1.0); await leave;
  await f.dark(() => { f.cam = null; f.kael(1.2, 2.2, -0.4, -1); });
}

const nan = (c) => c.scene(async () => {
  if (g('nan')) { await c.say([NAN, 'Anh hứa đừng kể ai nghe nhé.']); return; }
  await c.say([NAN, 'Chú tai cụt nhuộm cho em cái nơ này này.'], [K, 'Đêm kho cháy, em thấy ai không?'], [NAN, '...Pip ngủ quên với cái đèn dầu. Anh đừng kể ông Hobart nhé. Nhà bạn ấy sẽ bị đuổi đấy.']);
  s('nan', true); c.save();
});
const wim = (c) => c.say([WIM, 'Thằng Pip suýt chết trong kho lúa. Tôi mà bắt được thằng tai cụt...']);

const eiran = (c) => c.scene(async () => {
  const n = stage();
  if (n <= AT.lều) {
    await c.say([EIRAN, 'Thuốc nhuộm bên trái. Ném đá thì đứng xa ra.'], [K, 'Mũi tên trên cửa?'], [EIRAN, 'Bên ngoại ta. Vết than là bên nội.']);
    await c.film.play(HUT, async (f) => {
      const e = f.take('eiran');
      f.view([2.6, 2.0, 4.9], [0.8, 1.5, 1.4], { look: 'dusk', fov: 40, drift: 0.03 });
      f.leaves(0.75, 2.2, 1.55, 6, 0.45);
      await f.pan([1.45, 1.62, 3.0], [0.78, 1.52, 1.38], 2.0);
      f.fov(34, 1.2); f.sfx('cloth', 0.35, 1.3); await c.wait(0.75);
      f.view([-0.4, 1.45, 3.9], [-0.7, 1.1, 1.3], { fov: 40 });
      await f.pan([-1.65, 1.28, 3.4], [-1.65, 0.9, 1.3], 2.0);
      f.view([2.2, 1.68, 4.8], [0.7, 1.38, 3.4], { fov: 38 });
      f.face(e, 1, 0.3); f.nod(e, 0.45); await c.wait(0.9); f.face(e, 0, 1); await c.wait(0.3);
    });
    await c.say([K, 'Đọc được không?'], [EIRAN, 'Bông lúa, cánh tay đen, lá bạc. Phải vào Sylvalen tìm người giữ sách.'], [K, 'Sương đóng kín rồi.']);
    if (n < AT.lều) return;
    await c.say(
      ...(zoneOpen(4) || freed.has(4) ? [[EIRAN, 'Ba đèn ven sông cháy rồi, nhưng thiếu mồi lửa Elf.']] : [[EIRAN, 'Rẽ sương phải thắp ba ngọn đèn cổ bằng mồi lửa Elf.']]),
      [EIRAN, 'Hobart giữ mồi của mẹ ta. Họ cần một đứa tai nhọn để đổ tội cháy kho.'],
      [K, 'Anh có đốt không?'],
      [EIRAN, 'Ngươi là người đầu tiên hỏi câu đó.'],
    );
    to(AT.mồi); c.save(); return;
  }
  if (n === AT.mồi) { await c.say([EIRAN, 'Hobart ở cạnh giếng. Đừng nhắc tên ta, ông ấy nâng giá.']); return; }
  if (n === AT.mang) {
    await c.say([EIRAN, named() ? 'Nhà Wim đi qua lúc sáng. Đừng bắt ta cảm ơn.' : 'Có dính bùn một chút.']);
    await c.film.play(HUT, async (f) => {
      const e = f.take('eiran'), q = [0.7, 3.4];
      f.kael(1.9, 4.0, -1, -0.4); f.face(e, 0.6, 1);
      f.view([2.2, 1.75, 6.2], [1.1, 1.05, 3.45], { look: old.arm ? 'blood' : 'silver', fov: 40, drift: 0.03 });
      const shard = f.prop(old.arm ? 'mồi lửa tím' : 'mồi lửa', q[0] + 0.25, 0.96, q[1] + 0.16);
      f.lamp(q[0] + 0.25, 1.0, q[1] + 0.2, 2.2, 6, old.arm ? [0.75, 0.35, 1.0] : [0.75, 1.0, 0.9]);
      await f.pan([1.5, 1.48, 5.2], [0.95, 1.02, 3.48], 1.5);
      // giọt máu nhỏ vào mồi lửa Elf
      f.sfx('blood', 0.75, 1.0); f.puff(q[0] + 0.22, 1.0, q[1] + 0.16, [0.75, 0.08, 0.12], 9, 0.95);
      f.shake(0.04, 0.2); await c.wait(0.8);
      f.sfx('ember', 0.8, 1.1); f.sfx('chime', 0.55, old.arm ? 0.78 : 1.1);
      f.flash(old.arm ? [0.55, 0.2, 0.95] : [0.75, 1.0, 0.9], 0.38, 0.65);
      f.riseMotes(q[0] + 0.25, 0.9, q[1] + 0.16, old.arm ? '#c88cff' : '#b8fff0', 14, 0.5);
      await c.anim(1.1, (u) => { shard.position.y = f.ground(q[0] + 0.25, q[1] + 0.16) + 0.96 + Math.sin(u * Math.PI) * 0.24; shard.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.35); });
      if (old.arm) {
        f.turn(-1, 0); f.sfx('blood', 0.65, 0.65); f.shake(0.08, 0.3);
        f.puff(1.85, 1.0, 4.0, [0.45, 0.12, 0.78], 14, 1.3);
        f.face(e, -1, -0.2); await c.wait(0.75);
        await c.say([EIRAN, 'Cầm bằng tay kia đi.']);
      } else { await c.wait(0.5); }
      f.drop(shard);
    });
    await c.say([EIRAN, 'Đèn không chọn khách. Ngươi qua được thì thứ sau lưng cũng qua.']);
    if (paid()) await c.say([EIRAN, 'Thắp xong đừng quay lại tìm ta.']);
    if (zoneOpen(4) || freed.has(4)) { await c.say([EIRAN, 'Đèn cháy rồi. Đi về phía bắc qua cầu.']); S.take_item?.('item_elf_ember'); to(AT.sương); }
    else { if (!step(4)) setStep(4, 1); to(AT.đèn); }
    c.save(); return;
  }
  await c.say([EIRAN, n >= AT.cầu ? 'Orc đi theo đèn của mẹ ta.' : n === AT.đèn ? 'Ba ngọn đèn dọc bờ đông sông, lên phía bắc.' : 'Hai mươi năm rồi ta mới thấy rừng mở ra.']);
});

export const folkClip = { hobart, eiran };

// ------------------------------------------------------------ những người trong sương
const lieGrounded = (c, id) => { const a = c.who(id); if (!a || !a.node) return; a.node._floor = false; a.lift = 0.08; a.node.rotation = new Vector3(-Math.PI / 2 + 0.30, 0, 0); };
export function openTick(c, pos, dt, out) {
  const n = stage();
  if (n === AT.đèn && !c.ch.gallery && (zoneOpen(4) || freed.has(4)) && !c.live && !c.fighting) { c.scene(() => lampsLit(c)); return; }
  if (n !== AT.sương || !out) return;
  const t = c.cast.find((q) => q.id === 'taniel'); if (t.on) lieGrounded(c, 'taniel');
  if (c.ch.gallery) return;
  if (!c.live && t.on && (c.shotT = (c.shotT ?? 1) - dt) < 0) {
    c.shotT = 1.4; const a = c.who('sera'), r = Math.random() * 3 - 1.5;
    c.arrows.shoot({ x: a.x, y: a.y + 1.2, z: a.z }, { x: a.x - 14 + r, y: 0.4, z: a.z + r * 5 }, { T: 0.45 });
    c.film.sfx('arrow', 0.25, 1.05);
  }
  if (!c.live && dist(SCOUT, pos) < 15) rescue(c);
}

/** Ba ngọn đèn cháy: đuốc sống của đạo quân orc hiện dần trong sương đêm. */
export async function lampsLit(c) {
  const p = c.h._player.position;
  await c.wait(0.9);
  if (c.h._minutes % 1440 > 300 && c.h._minutes % 1440 < 1170) await c.black(() => c.h._set_clock(19.7 * 60));
  await c.film.play({ x: p.x, z: p.z }, async (f) => {
    const orcs = [[-4, -25], [-1.4, -27], [1.2, -25.6], [3.8, -27.6], [6, -25], [-6.4, -28]].map(([x, z], i) => {
      const atp = c.land(p.x + x, p.z + z);
      const a = f.extra(i % 3 ? 'orc' : 'goblin', atp.x - p.x, atp.z - p.z, { dir: [1, 0.2], torch: [0.32, 0.0, 0.14] });
      f.lamp(atp.x - p.x, 2.0, atp.z - p.z, 2.1, 8, [1, 0.56, 0.22]);
      return a;
    });
    f.turn(0, -1);
    f.view([0.2, 5.2, 13.5], [0, 1.6, -2], { look: 'night', fov: 46, drift: 0.04 });
    await f.pan([0.6, 2.2, 4.4], [0, 1.4, -15], 3.0);
    f.view([1.0, 2.3, -15], [0, 1.25, -26], { fov: 38 });
    await c.wait(1.0);
    for (const a of orcs) { f.face(a, 0, 1); f.sfx('step', 0.22, 0.72); await c.wait(0.14); }
    f.sfx('hornWave', 0.9, 0.85); c.sfx('horn', -10, 0.52); f.shake(0.14, 1.4);
    f.hornRing(1.2, 1.8, -25.6, '#ff9848', 11, 1.35);
    await c.wait(0.9);
    const march = orcs.map((a) => f.walk(a, a.x - p.x, a.z - p.z + 6.5, 1.45));
    await Promise.all([f.pan([0.8, 2.0, -12], [0.2, 1.3, -21], 2.8), ...march]);
    f.view([0.9, 1.65, 3.2], [0, 1.25, 0], { fov: 36 });
    f.sfx('hornWave', 0.55, 0.75); await c.wait(1.5);
  });
  S.take_item?.('item_elf_ember'); to(AT.sương); c.save();
}

export const rescue = (c) => c.scene(async () => {
  const { x, z } = SCOUT;
  const near = (list) => {
    c.shotT -= 1 / 60;
    if (c.shotT < 0 && list.length) {
      c.shotT = 1.1; const a = c.who('sera'), e = list.reduce((m, q) => (dist(q.global_position, a) < dist(m.global_position, a) ? q : m)), p = e.global_position;
      c.arrows.shoot({ x: a.x, y: a.y + 1.2, z: a.z }, { x: p.x, y: p.y + 0.9, z: p.z }, { T: 0.3, lift: 0.2, hit: () => { if (!e.dead) e.take_hit(9, true); } });
      a.look(p); c.film.sfx('arrow', 0.3, 1.0);
    }
  };
  lieGrounded(c, 'taniel'); c.sfx('horn', -10, 0.85);
  await c.say([SERA, 'Lioren, che cho Taniel!'], [SERA, 'Con người, tránh ra!']);
  const ok = await c.waves([
    [['goblin', x - 9, z + 3], ['goblin', x + 9, z + 2], ['goblin', x - 6, z - 8]],
    [['goblin_bow', x + 11, z - 6], ['goblin', x - 9, z - 3], ['goblin', x + 8, z + 5], ['orc', x, z - 11]],
    [['orc', x - 10, z - 5], ['orc_axe', x + 10, z - 7], ['goblin', x - 8, z + 5], ['goblin', x + 8, z + 4]],
  ], SCOUT, 34, near);
  if (!ok) return;
  const h = c.h, runner = c.land(x + 9, z - 13);
  await c.wait(0.3);
  await c.film.play(SCOUT, async (f) => {
    f.lie(f.take('taniel'), true, { blood: true, breathe: true });
    const se = f.take('sera'), li = f.take('lioren');
    f.kael(1.4, 5, 0, -1); f.face(se, -0.1, 1);
    f.view([4.4, 2.0, 6.4], [1.4, 1.1, 1.4], { look: 'dusk', fov: 40, drift: 0.03 });
    const arrow = f.prop('tên giương', 1.6, 1.16, -0.95, 0.0);
    f.sfx('bowDraw', 0.65, 1.05); await c.wait(0.7);
    await c.say([SERA, 'Đứng lại. Ngươi vào bằng cách nào?'], [K, 'Tôi thắp ba ngọn đèn bên sông.']);
    f.view([0.9, 1.55, 1.9], [1.6, 1.18, -1.6], { fov: 35 }); await c.wait(1.0);
    f.drop(arrow); f.sfx('cloth', 0.45, 0.9); f.face(se, -0.8, 0.6); await c.wait(0.6);
    await c.say([SERA, 'Vậy ra là ngươi.']);
    // tên orc cuối vùng dậy, thổi tù và và chạy về phía bắc
    const orc = f.extra('orc', 5, -7, { dir: [0.5, -1] });
    const horn = f.prop('tù và', 5.25, 1.15, -6.9);
    f.sfx('hornWave', 0.95, 0.9); f.hornRing(5, 1.4, -7, '#ff9848', 8, 1.1); f.shake(0.08, 0.4);
    f.face(se, 0.6, -1); f.face(li, 1, -0.8);
    f.view([-0.9, 2.3, 3.3], [4.6, 1.1, -8], { fov: 44 });
    const run = f.walk(orc, runner.x - x, runner.z - z, 2.75);
    c.anim(2.2, () => { horn.position.set(orc.x + 0.25, orc.y + 1.12, orc.z + 0.05); });
    f.pan([0.4, 2.1, 1.4], [7.2, 1.0, -12], 2.4);
    await c.wait(0.5);
    c.arrows.shoot({ x: se.x, y: se.y + 1.2, z: se.z }, { x: x + 5, y: se.y + 0.12, z: z - 9 }, { T: 0.48 });
    f.sfx('arrow', 0.6, 1.05);
    f.kneel(se, true, { bow: 0.16 }); f.sfx('blood', 0.55, 1.0); f.puff(1.6, 0.4, -1.4, [0.65, 0.06, 0.08], 10, 0.95);
    await c.wait(1.3); await run; f.fade(orc, 0, 0.5); f.drop(horn);
    f.view([-2.2, 1.45, 3.0], [0, 0.35, 0.2], { look: 'blood', fov: 36 });
    f.puff(0.1, 0.25, 0.4, [0.65, 0.06, 0.08], 10, 1.1);
    await f.pan([-1.3, 1.12, 2.15], [0, 0.28, 0.2], 1.2);
    f.kneel(se, false);
    await c.say([LIOREN, 'Taniel... Taniel!']);
  });

  const i = await c.ask('Tên kia thấy đường rồi. Tôi phải chặn nó!', 'Tôi giữ vết thương cho cậu ấy. Kệ nó.');
  if (i === 0) {
    choose('scout', 'CHASED');
    const p = h._player.position; await c.black(() => { const q = c.land(x + 6, z - 9); p.x = q.x; p.z = q.z; });
    await c.waves([[['orc', runner.x, runner.z], ['goblin', runner.x + 2, runner.z + 2]]], runner, 60);
    await c.black(() => { const q = c.land(x + 2, z + 6); p.x = q.x; p.z = q.z; });
    await c.film.play(SCOUT, async (f) => {
      // Kael xách cái tù và về, lặng lẽ đặt xuống cạnh lá bạc
      f.lie(f.take('taniel'), true, { blood: true, breathe: false });
      const se = f.take('sera'), li = f.take('lioren');
      f.kael(2.1, 6.2, -0.4, -1); f.kneel(li, true, { sfx: false }); f.face(li, 1, 0.3); f.kneel(se, true, { sfx: false }); f.face(se, -1, 0.7);
      const horn = f.prop('tù và', 2.25, 0.78, 6.1, 0.5);
      f.view([0.5, 4.2, 8.8], [0, 0.55, 0.4], { look: 'dawn', fov: 40, drift: 0.025 });
      const kw = f.kaelWalk(1.4, 3.3, 1.25);
      c.anim(2.4, () => { const kp = f.kaelStand ?? c.h._player.position; horn.position.set(kp.x + 0.18, (kp.y ?? f.o.y) + 0.72, kp.z - 0.1); });
      await Promise.all([kw, f.pan([0.2, 2.0, 4.8], [0, 0.45, 0.2], 3.4)]);
      f.kaelKneel(true); await c.wait(0.35);
      horn.position.set(f.o.x + 1.15, f.ground(1.15, 2.8) + 0.03, f.o.z + 2.8);
      f.sfx('thud', 0.5, 1.2); await c.wait(0.8);
      f.view([-0.9, 1.0, 1.7], [0.1, 0.28, 0.1], { fov: 35 });
      f.leaves(0, 2.2, 0.3, 10, 0.65); await c.wait(2.4);
      await c.say([LIOREN, '...Cậu ấy gọi mẹ. Rồi thôi.']);
      f.kaelKneel(false);
    });
  } else {
    choose('scout', 'STAYED');
    await c.film.play(SCOUT, async (f) => {
      f.lie(f.take('taniel'), true, { blood: true, breathe: true });
      const se = f.take('sera'), li = f.take('lioren');
      f.kael(0.8, 1.7, -0.3, -1); f.kneel(se, true, { sfx: false }); f.face(se, -1, 0.6);
      f.view([2.5, 1.65, 4.2], [0.1, 0.48, 0.3], { look: 'blood', fov: 38, drift: 0.035 });
      await f.kaelWalk(0.45, 1.15, 1.4); f.kaelKneel(true);
      const cord = f.prop('dây cung', 0.18, 0.06, 0.42, 0.6);
      await c.say([K, 'Lấy dây cung buộc trên khuỷu. Chặt nữa.']);
      f.sfx('blood', 0.85, 0.75); f.flash([0.72, 0.06, 0.06], 0.42, 0.55); f.shake(0.12, 0.28);
      f.puff(0.05, 0.28, 0.32, [0.62, 0.06, 0.08], 14, 1.2); await c.wait(1.2);
      await c.say([TANIEL, 'Tôi không thấy tay tôi.'], [SERA, 'Nhìn ta này.']);
      f.view([1.4, 2.5, 5.2], [0.8, 0.9, -4], { look: 'night', fov: 44 });
      f.face(li, 0.4, -1); await c.wait(0.5);
      f.sfx('hornWave', 0.65, 0.72); f.hornRing(0.8, 1.2, -16, '#ff8e40', 14, 1.5); await c.wait(1.2);
      f.sfx('hornWave', 0.45, 0.64); f.face(se, 0.3, -1); f.turn(0.3, -1); await c.wait(1.4);
      f.drop(cord); f.kaelKneel(false);
    });
  }

  await c.film.play(SCOUT, async (f) => {
    f.lie(f.take('taniel'), true, { blood: true, breathe: chose('scout') === 'STAYED' });
    const se = f.take('sera');
    f.kael(3.4, 0.6, -0.8, -0.8); f.face(se, 0.8, 0.8);
    f.view([4.6, 1.75, 3.6], [2.2, 1.15, -0.6], { look: 'silver', fov: 38, drift: 0.025 });
    await c.say([SERA, 'Tên ngươi là gì?'], [K, 'Kael.']);
    // Cung Gãy của Aelion rung lên cộng hưởng
    f.sfx('chime', 0.9, 1.0); f.flash([0.75, 1.0, 0.92], 0.28, 0.85);
    f.view([2.75, 1.55, 1.2], [1.65, 1.08, -1.6], { fov: 34 });
    f.hornRing(1.65, 1.15, -1.55, '#c8fff0', 4.8, 1.1);
    f.riseMotes(1.65, 0.9, -1.55, '#c8fff0', 14, 0.5);
    f.tremble(se, 0.75, 0.035);
    await c.wait(1.1);
    f.face(se, 0, 1); await c.wait(0.8);
    await c.say([SERA, 'Nó là của ông ta. Chưa từng kêu.'], [SERA, 'Đừng nói tên ấy trước khi gặp đức vua.']);
    f.pan([3.6, 2.3, 5.2], [2.0, 0.85, -1.6], 2.8);
    await f.walk(se, 2.4, -3.2, 0.78); f.kneel(se, true, { bow: 0.14 }); await c.wait(0.5); f.kneel(se, false); await c.wait(1.1);
  });
  if (old.crystal) await c.say([SERA, 'Nửa đội ta kẹt ở phía nam từ mùa thu. Quái từ Peacehaven tràn ra.']);
  to(AT.thành); c.save();
  await c.carry(...Object.values(c.city(0.5, 126)), () => { c.settle(); });
  await c.say([LIOREN, 'Cổng nam. Thẳng lên bắc, đừng bắt chuyện với ai.'], [SERA, chose('scout') === 'STAYED' ? 'Ta đưa Taniel về thầy thuốc. Gặp trong cung.' : 'Ta ghé nhà mẹ Taniel trước. Gặp trong cung.']);
});
