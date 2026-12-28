// Bốn nhiệm vụ phụ ở Bến Thuyền Gió (docs/chapter2/03.Chuong-2.md, phần B): Tide, Isolde, Doran, Lena.
import { GS } from '../ch1/gameState.js';
import { SaveManager as S } from '../ch1/saveManager.js';
import { dist } from '../map/actor.js';
import { SQ, at, g, outcome, s } from './quest.js';

const TIDE = 'Lão ngư Tide', HANNA = 'Thợ làm đèn Isolde', VEX = 'Kẻ buôn lậu Vex', DORAN = 'Quân nhu Doran', LENA = 'Người mẹ Lena', ALDOUS = 'Tu sĩ Aldous', BRAM = 'Trưởng bến cảng Corwin', K = 'Kael', KIN = 'Người nhà nạn nhân';
const step = (k, n) => { S.set_stage(SQ[k], n); S.set_quest(SQ[k], n >= 4 ? 'COMPLETED' : 'ACTIVE'); };
const end = (c, k, i, o, name) => { S.set_flag(`sq02_0${i}_outcome`, o); step(k, 4); c.save(); c.h._toast(`Hoàn thành: ${name}`); };
const over = (k, o) => at(k) >= 4 && outcome(k) === o;
/** Vũng cát phía nam xưởng tàu, nơi xác tàu của Tide mắc lại. */
const WRECK = { x: -121, z: -129.5 };

/** Lena đứng gần mép mỏm, nhìn ra biển. */
const lenaAt = (c) => c.wide ? { x: c.lh.x + 9, z: c.lh.z + 13.4 } : { x: c.lh.x + 12.5, z: c.lh.z + 17 };
export const SIDE_CAST = [
  { id: 'tide', fresh: () => at('chuông') === 0, sheet: 'tide', deck: true, at: (c) => c.deck(43.6, 13), when: () => !over('chuông', 'EXPOSED_CAPTAIN'), goal: () => at('chuông') === 0 || at('chuông') === 2, act: (c) => tide(c), say: () => at('chuông') ? null : 'Nước rút rồi kìa...' },
  ...[['kin1', 'lady', 41.4, 11.6], ['kin2', 'oldman', 41.2, 14.6], ['kin3', 'farmer', 42, 16.8]].map(([id, sheet, x, z]) => ({ id, sheet, deck: true, tint: [0.92, 0.88, 0.88], at: (c) => c.deck(x, z), when: () => at('chuông') >= 2 && !over('chuông', 'COVERED_CAPTAIN'), act: (c) => c.say([KIN, over('chuông', 'EXPOSED_CAPTAIN') ? 'Sáu năm tôi mang cơm cho lão ta. Sáu năm.' : 'Con tôi đi chuyến tàu của lão Tide. Lão bảo sóng cuốn nó đi.']), say: () => over('chuông', 'EXPOSED_CAPTAIN') ? 'Sáng nay không ai thấy chiếc bè đâu nữa.' : null })),
  { id: 'hanna', fresh: () => at('dầu') === 0, sheet: 'hanna', deck: true, at: (c) => c.deck(-7.2, 12.4), when: () => true, goal: () => at('dầu') === 0 || at('dầu') === 2 || at('dầu') === 3, act: (c) => hanna(c), say: () => over('dầu', 'DELIVERED_TO_HANNA') ? ['Đêm qua cả bến sáng như ban ngày.', 'Dạo này ai cũng dụi mắt...'] : over('dầu', 'DESTROYED_TAINTED_OIL') ? 'Tiệm đóng cửa rồi.' : 'Khụ... khụ...' },
  { id: 'vex', sheet: 'vex', zone: 'lh_cellar', at: [1.2, -1], when: () => at('dầu') === 1 },
  { id: 'doran', fresh: () => at('sổ') === 0, sheet: 'doran', deck: true, at: (c) => c.deck(48.6, -7.6), when: () => !over('sổ', 'RETURNED_MANIFEST_PUBLIC'), goal: () => at('sổ') === 0 || at('sổ') === 2, act: (c) => doran(c), say: () => at('sổ') >= 4 ? 'Không nói gì hết... không nói gì hết...' : 'Rượu... còn giọt nào không?' },
  { id: 'lena', fresh: () => at('hứa') === 0, sheet: 'lena', at: (c) => lenaAt(c), face: [-1, 0], when: () => true, goal: () => at('hứa') === 0 || at('hứa') === 3, act: (c) => lena(c), say: () => over('hứa', 'KEPT_ILLUSION') ? 'Đêm nay sóng êm quá.' : at('hứa') >= 4 ? null : 'Con ơi...' },
  { id: 'aldous', sheet: 'aldous', at: () => ({ x: -78.4, z: -186.6 }), when: () => at('hứa') < 4 || over('hứa', 'TOLD_TRUTH_TO_LENA') ? at('hứa') >= 1 && at('hứa') < 3 : false, goal: () => at('hứa') === 2, act: (c) => aldous(c), say: () => ['Lách cách... Lên sáu! Tiền về tay ta!', 'Ha ha ha! Rót nữa đi!'] },
  ...[['drunk1', 'porter', -80.6, -187.6], ['drunk2', 'noble', -79.8, -185.2]].map(([id, sheet, x, z]) => ({ id, sheet, tint: [0.85, 0.8, 0.8], at: () => ({ x, z }), when: () => at('hứa') >= 1 && at('hứa') < 3, act: (c) => c.say(['Gã say', 'Đang vui. Đừng có đứng chắn đèn của bọn ta.']) })),
];
/** Đồ nhặt được, cửa hang, nắp hầm. */
export const SIDE_THINGS = [
  { id: 'xác tàu', piece: 'xác tàu', at: () => ({ ...WRECK, ry: 0.25 }), solid: [[0, -0.2, 6.6, 1.9, 2]], when: () => true },
  { id: 'hòm', piece: 'hòm sắt', at: () => ({ x: WRECK.x + 3.4, z: WRECK.z + 2.6, ry: -0.3 }), show: () => at('chuông') < 2, when: (c) => at('chuông') === 1 && g('bell') && !c.alive, text: 'Mở hòm sắt', act: (c) => chest(c) },
  { id: 'tiệm đèn', piece: 'tiệm đèn', at: (c) => { const p = c.deck(-7.2, 10.6); return { ...p, y: 0.1 }; }, when: () => true },
  { id: 'nắp hầm', piece: 'nắp hầm', at: (c) => ({ x: c.lh.x + 9.5, z: c.lh.z + 9 }), when: () => at('dầu') >= 1, get goal() { return at('dầu') === 1 ? undefined : false; }, text: 'Mở nắp hầm', act: (c) => at('dầu') >= 2 ? c.say([K, 'Kho trống rồi.']) : c.enter('lh_cellar'), show: () => true },
  { id: 'lên hầm', zone: 'lh_cellar', at: [3, 2], when: () => at('dầu') !== 1, text: 'Leo lên mặt đất', goal: false, act: (c) => c.leave({ x: c.lh.x + 9.5, z: c.lh.z + 11 }, 'Hải Đăng Bình Minh') },
  { id: 'miệng hang', piece: 'miệng hang', at: () => ({ x: -140, z: -91 }), solid: [[0, -1.9, 7.6, 3, 3]], show: () => true, when: () => at('sổ') >= 1, get goal() { return at('sổ') === 1 ? undefined : false; }, r: 3.2, tip: 1.5, text: 'Vào hang', act: (c) => c.enter('sea_cave') },
  { id: 'ra hang', zone: 'sea_cave', at: [4.4, 3], when: () => true, goal: false, text: 'Ra ngoài bãi cát', act: (c) => { const q = c.thing('miệng hang'); return c.leave({ x: q.x, z: q.z + 3 }, 'Bờ Biển Phía Nam'); } },
  { id: 'hộp chì', zone: 'sea_cave', at: [1.9, -0.1], tip: 0.7, when: () => at('sổ') === 1, text: 'Phá khóa hộp chì', act: (c) => leadBox(c) },
  { id: 'kiếm gãy', piece: 'hòm sắt', at: (c) => { const p = c.deck(50, -8.6); return { ...p, y: 1.4 }; }, when: () => over('sổ', 'RETURNED_MANIFEST_PUBLIC') && !g('sword'), text: 'Lục chòi bỏ trống của Doran', act: (c) => { s('sword', true); S.give_item('item_flagship_broken_sword'); c.save(); } },
  { id: 'dây chuyền', piece: 'dây chuyền', at: (c) => ({ x: c.lh.x - 5.6, z: c.lh.z + 5.4 + c.wide }), tip: 0.8, show: () => at('hứa') === 1, when: () => at('hứa') === 1, text: 'Nhặt mặt dây chuyền san hô trắng', act: (c) => { S.give_item('item_white_coral_pendant'); step('hứa', 2); c.save(); } },
  { id: 'bàn xúc xắc', piece: 'bàn xúc xắc', at: () => ({ x: -79.6, z: -186.7 }), solid: [[0, 0, 0.9, 0.9, 1]], when: () => at('hứa') >= 1 && at('hứa') < 3 },
  { id: 'đống hàng', piece: 'chồng hòm', at: () => ({ x: -82.6, z: -185.4 }), solid: [[0, 0, 1.6, 1.2, 1.6]], when: () => true },
  { id: 'kho báu', at: (c) => ({ x: c.lh.x + 37, z: c.lh.z + 28 }), when: () => S.has_item('item_west_treasure_map') && !g('dug'), text: 'Đào chỗ đánh dấu X', act: (c) => dig(c) },
];

/** Quái canh xác tàu, tiếng xúc xắc trong hẻm, Vex trong kho ngầm. */
export function sideTick(c, pos, dt, room) {
  if (c.live) return;
  if (!room && at('chuông') === 1 && !g('bell')) {
    const W = c.thing('xác tàu'), d = dist(W, pos);
    if (!c.foes.length && d < 26) for (const [x, z] of [[-3.2, 3.6], [1.2, 4.6], [5, 3.2]]) c.foe('san hô', W.x + x, W.z + z);
    if (c.foes.length && !c.alive) { s('bell', true); c.h._toast('Bãi đá đã yên. Mở hòm sắt cạnh xác tàu.'); }
    if (c.foes.length && d > 55) c.clear();
  }
  if (c.foes.length && !c.alive && (c.sweep = (c.sweep ?? 5) - dt) < 0) { c.sweep = 5; c.clear(); }
  if (room?.id === 'lh_cellar') { const r = room, o = outcome('dầu'), left = at('dầu') === 1; r.oil.visible = left; r.spill.visible = o === 'DESTROYED_TAINTED_OIL' || g('oilBroken'); r.lights.oil.light_energy = left ? 2.4 : 0.5; if (left) cellar(c); }
  if (room?.id === 'sea_cave') room.leadBox.visible = at('sổ') === 1;
  if (room?.id === 'lh_archive') room.scroll.visible = !S.has_item('item_plague_treatise');
  if (!room && at('hứa') === 2 && !g('heard') && dist(c.who('aldous'), pos) < 9 && c.cast.find((q) => q.id === 'aldous').on) aldous(c);
}

// ------------------------------------------------------------ 1. Tiếng Chuông Dưới Lòng Biển
async function tide(c) {
  if (c.live) return;
  const n = at('chuông');
  if (n === 0) {
    await c.say([TIDE, 'Này người lạ... ngoài kia có xác tàu cũ của ta. Khi nước rút, chiếc La Bàn Hắc Thiết vẫn còn trong hòm sắt. Lão già cụt tay này không lội ra được nữa... lấy giúp ta kỷ vật cuối cùng của anh em đoàn tàu được không?']);
    if (await c.ask('Tôi sẽ lấy nó về cho ông.', 'Để khi khác.') === 0) { step('chuông', 1); await c.say([TIDE, 'Nó mắc ở vũng cát phía nam xưởng tàu của Torvin. Coi chừng lũ san hô, chúng biết đi đấy.']); c.save(); }
    return;
  }
  if (n === 1) return c.say([TIDE, 'Vũng cát phía nam xưởng tàu. Khi nước rút là thấy cột buồm.']);
  if (n >= 4) return c.say([TIDE, 'Ta với ngươi không quen nhau. Đi đi.']);
  await c.say([TIDE, 'Ngươi lấy được la bàn rồi? Đưa đây... còn cuốn sổ đó, ngươi chưa đọc chứ?']);
  const i = await c.ask('Ta đọc rồi. Người nhà sáu thủy thủ kia cũng phải được đọc.', 'Cuốn sổ đây. Chuyện này chỉ ông và ta biết.', 'Để ta nghĩ thêm đã.');
  if (i === 2) return;
  await c.scene(async () => {
    const a = c.who('tide');
    if (i === 0) {
      await c.say([TIDE, 'Cất cuốn sổ đó đi! Còn một tay ta cũng đủ dìm ngươi xuống cạnh sáu đứa kia!']);
      if (!await c.duel('tide', { name: TIDE, hp: 130, dmg: 12, speed: 2.4, toast: 'Lão Tide giật cây móc sắt, lao vào Kael!' })) return;
      await c.say([TIDE, 'Khụ... Sáu năm rồi. Đêm nào ta cũng nghe tiếng chúng nó.']);
    }
    S.take_item('item_voyage_log');
    if (i === 0) {
      c.sfx('clang', -12, 0.5);
      for (const id of ['kin1', 'kin2', 'kin3']) c.who(id).look(a);
      await c.say([K, 'Đọc đi. Đêm thứ tư.'], [KIN, 'Trói vào mỏ neo... Con tôi. Nó mới mười bảy tuổi!'], [KIN, 'Trói lão lại! Cho lão ra ngoài đó mà gặp chúng nó!']);
      await Promise.all(['kin1', 'kin2'].map((id, j) => c.walk(id, a.x + 1.1, a.z + (j ? 0.6 : -0.6), 3)));
      const p = c.map(50.6, 13), raft = c.raft ??= c.make('bè gỗ'), tc = c.cast.find((q) => q.id === 'tide');
      await c.black(() => { raft.position.set(p.x, -0.75, p.z); c.root.add(raft); tc.acting = true; a.afloat = -0.55; a.x = p.x; a.z = p.z; a.look(c.pos); });
      const go = c.anim(7, (u) => { a.x = raft.position.x = p.x - u * u * 26; raft.position.y = -0.75 + Math.sin(u * 20) * 0.05; });
      await c.wait(0.8); await c.say([TIDE, 'Ta muốn sống! Đứa nào ở hoàn cảnh đó chẳng làm thế!']);
      await go; raft.removeFromParent(); tc.acting = false; a.afloat = null;
      S.give_item('item_silver_hook');
      end(c, 'chuông', 1, 'EXPOSED_CAPTAIN', 'Tiếng Chuông Dưới Lòng Biển');
    } else {
      S.take_item('item_iron_compass');
      c.sfx('hiss', -8, 1.2); c.burst({ x: a.x, y: a.y + 0.6, z: a.z + 0.3 }, [1.4, 0.7, 0.2], 14, 1.3);
      await c.say([TIDE, 'Ngậm miệng lại là tốt cho cả hai. Cầm lấy đi rồi rời khỏi đây.']);
      c.gold(220); S.give_item('item_west_treasure_map');
      end(c, 'chuông', 1, 'COVERED_CAPTAIN', 'Tiếng Chuông Dưới Lòng Biển');
    }
  });
}
const chest = (c) => c.scene(async () => {
  c.sfx('clang', -6, 0.7); S.give_item('item_iron_compass'); S.give_item('item_voyage_log');
  await c.say(['Nhật Ký Hải Trình', 'Đêm thứ tư... quái biển bám theo không dứt. Ta đã trói 6 thủy thủ trẻ vào mỏ neo rồi đẩy xuống nước. Thuyền nhẹ hẳn, lũ quái quay sang ăn thịt họ. Ta sống rồi...'], [K, 'Kỷ vật của anh em đoàn tàu.']);
  step('chuông', 2);
});
const dig = (c) => c.scene(async () => {
  c.sfx('clang', -10, 0.5); c.burst({ x: c.pos.x, y: 0.2, z: c.pos.z - 0.6 }, [0.9, 0.75, 0.45], 14, 1.4);
  await c.black(() => s('dug', true)); await c.say([K, 'Một hòm tiền của cướp biển. Lão Tide biết chỗ này mà không dám quay lại.']);
  c.gold(250); GS.items.potion = (Number(GS.items.potion) || 0) + 2; S.take_item('item_west_treasure_map');
});

// ------------------------------------------------------------ 2. Ngọn Lửa Trong Đèn Dầu Cá Voi
async function hanna(c) {
  if (c.live) return;
  const n = at('dầu');
  if (n === 0) {
    await c.say([HANNA, 'Tối nay sương độc dày lắm. Phiền ngươi xuống kho ngầm dưới chân đồi Tháp Canh Bình Minh lấy giúp ta thùng dầu phát quang xanh lam lão Wystan để phần.']);
    if (await c.ask('Được, tôi đi lấy.', 'Để khi khác.') === 0) { step('dầu', 1); await c.say([HANNA, 'Nắp hầm gỗ nằm bên trái cổng đá, dưới chân dốc. Khụ... cảm ơn ngươi.']); c.save(); }
    return;
  }
  if (n === 1) return c.say([HANNA, 'Kho ngầm ở dưới chân dốc hải đăng, bên trái cổng đá.']);
  if (n === 2 || n === 3) return c.scene(async () => {
    if (g('oilBroken')) {
      await c.say([K, 'Thùng dầu tôi đập rồi. Nó không phải dầu cá voi. Là dịch tủy lấy từ xác người chết vì Dịch Hư Không. Hít khói lâu thì mù, rồi thối phổi.'], [HANNA, 'Thảo nào mắt ông ta... và cả mắt tôi...'], ['', 'Đêm đó cả bến tối om. Hai chiếc thuyền chài về muộn đâm vào bãi đá, năm người không về nữa.'], [HANNA, 'Nếu tôi thắp đèn thì họ còn sống. Còn thắp thì cả bến mù dần. Cầm cây đèn này đi, tôi không muốn nhìn thấy nó.']);
      S.give_item('item_old_bronze_lantern'); S.s('harbor_state/night_visibility_mult', 0.8);
      end(c, 'dầu', 2, 'DESTROYED_TAINTED_OIL', 'Ngọn Lửa Trong Đèn Dầu Cá Voi');
    } else {
      await c.say([HANNA, 'May quá có ngươi! Tối nay đèn sáng rực cả cảng rồi.']);
      S.take_item('item_tainted_oil'); c.gold(160); S.s('harbor_state/hanna_discount', 0.3); S.s('harbor_state/night_ambush_mult', 0.7); S.s('harbor_state/fishermen_blinding', true);
      end(c, 'dầu', 2, 'DELIVERED_TO_HANNA', 'Ngọn Lửa Trong Đèn Dầu Cá Voi');
    }
  });
  if (over('dầu', 'DESTROYED_TAINTED_OIL')) return c.say([HANNA, 'Tôi cất hết đèn rồi. Tối thì tối, còn hơn để cả bến mù theo tôi.']);
  await c.say([HANNA, 'Khách quen của ta đây rồi. Thuốc men ta để giá rẻ cho ngươi.']);
  const cost = Math.round(20 * (1 - S.g('harbor_state/hanna_discount', 0)));
  if (await c.ask(`Mua Bình thuốc hồi máu • ${cost} vàng`, 'Thôi, cảm ơn cô.') !== 0) return;
  if (S.gold() < cost) { c.h._toast('Không đủ vàng.'); return; }
  c.gold(-cost); GS.items.potion = (Number(GS.items.potion) || 0) + 1; c.h._toast('Nhận: Bình thuốc hồi máu'); c.save();
}
const cellar = (c) => c.scene(async () => {
  const v = c.who('vex'), r = c.rooms.lh_cellar; v.look(c.pos);
  await c.wait(0.6); c.sfx('clang', -18, 0.7);
  await c.say([VEX, 'Chậm thôi anh bạn! Dầu cá voi cái nỗi gì... thứ này là dịch tủy chiết xuất từ xác người chết vì Dịch Hư Không đấy. Đốt lên thì đuổi được quái thật, nhưng ai hít khói lâu cũng mù dần rồi thối phổi mà chết. Con nhỏ làm đèn kia cứ tưởng mình đang cứu cảng!']);
  const i = await c.ask('Thứ này không được thắp lên. Ta sẽ đập vỡ nó!', 'Cảng cần ánh sáng. Ta vẫn mang về cho Isolde.');
  if (i === 0) {
    await c.say([VEX, 'Đụng vào cái thùng đó thì ngươi nằm lại đây luôn!']);
    if (!await c.duel('vex', { name: VEX, hp: 120, dmg: 12, speed: 3, windup: 0.4, cd: 1.1, toast: 'Vex rút dao, lao vào Kael!' })) return;
    c.sfx('clang', 0, 0.5); c.h._shake(0.3, 0.4); c.burst({ x: r.o.x, y: r.o.y + 0.7, z: r.o.z - 1 }, [0.25, 0.9, 1.2], 20, 2.2); r.oil.visible = false; r.spill.visible = true; s('oilBroken', true); await c.say([VEX, 'Đồ điên! Ngươi vừa đổ nửa năm công sức của ta xuống cống!']); }
  else { S.give_item('item_tainted_oil'); r.oil.visible = false; await c.say([VEX, 'Khôn đấy. Biết mà im thì sống lâu.']); }
  await c.black(() => step('dầu', 2));
});

// ------------------------------------------------------------ 3. Mảnh Vỡ Của Con Tàu Đắm
async function doran(c) {
  if (c.live) return;
  const n = at('sổ');
  if (n === 0) {
    await c.say([DORAN, 'Trong hang động ven biển phía nam... có xác con tàu cũ của hạm đội. Lấy giùm ta chiếc hộp chì đựng Sổ Điểm Danh Hạm Đội. Có tên mấy thằng bạn cũ của ta trong đó...']);
    if (await c.ask('Tôi sẽ tìm nó.', 'Ông say rồi, để khi khác.') === 0) { step('sổ', 1); await c.say([DORAN, 'Cứ đi theo bãi cát về phía nam. Miệng hang đen ngòm, nhìn là thấy.']); c.save(); }
    return;
  }
  if (n === 1) return c.say([DORAN, 'Hang ở phía nam, theo bãi cát mà đi. Hộp bằng chì... nặng lắm...']);
  if (n >= 4) return c.say([DORAN, 'Vàng thì ngươi cầm rồi. Còn muốn gì nữa?']);
  await c.say([DORAN, 'Tìm thấy sổ chưa? Đưa ta... đưa ta xem tên tụi nó...']);
  const i = await c.ask('Ta thấy cả tờ lệnh tráo thuốc của ông rồi. Im lặng cũng có giá đấy.', 'Chưa thấy.');
  if (i === 1) return;
  await c.scene(async () => {
    const a = c.who('doran'); c.h._shake(0.1, 0.3);
    await c.say([K, 'Hàng trăm người uống sỏi thay thuốc. Tên họ ở trong này đủ cả.'], [DORAN, 'Im lặng? Chỉ có người chết mới im lặng!']);
    if (!await c.duel('doran', { name: DORAN, hp: 125, dmg: 13, speed: 2.5, toast: 'Doran đập vỡ chai rượu, lao vào Kael!' })) return;
    await c.walk('doran', a.x + 1, a.z - 0.6, 2.6); c.sfx('clang', -12, 0.6); await c.wait(0.5); await c.walk('doran', a.x - 1, a.z + 0.6, 2.6); a.look(c.pos);
    c.sfx('hiss', -8, 1.1); c.burst({ x: a.x, y: a.y + 0.6, z: a.z + 0.3 }, [1.4, 0.7, 0.2], 14, 1.3); S.take_item('item_fleet_manifest');
    await c.say([DORAN, 'Cầm đi... cầm hết chỗ vàng với chiếc nhẫn này đi, đừng nói với ai cả!']);
    c.gold(300); S.give_item('item_anti_rot_ring');
    end(c, 'sổ', 3, 'BLACKMAILED_DORAN', 'Mảnh Vỡ Của Con Tàu Đắm');
  });
}
const leadBox = (c) => c.scene(async () => {
  c.sfx('clang', -3, 0.8); c.h._shake(0.12, 0.2); await c.wait(0.4); S.give_item('item_fleet_manifest');
  await c.say(['Lệnh Chuyển Tiền Bí Mật', 'Giao quân nhu Doran: dỡ toàn bộ rương thuốc giải Hư Không, thay bằng đá sỏi. Chỗ trống xếp vàng thỏi lên thuyền cứu sinh của hắn.'], [K, 'Tờ này kẹp ngay giữa trang sổ. Hắn biết nó ở đây.']);
  step('sổ', 2);
});
/** Đưa sổ cho Corwin công bố trước bến (gọi từ mainline.js). */
export const publish = (c) => c.scene(async () => {
  const b = c.who('bram');
  await c.say([K, 'Sổ điểm danh của hạm đội. Đọc tờ giấy kẹp ở giữa.'], [BRAM, 'Đá sỏi... Hắn cho lính uống sỏi. Bao nhiêu năm ta còn để dành rượu cho hắn.']);
  // Doran nghe tin, chạy tới giật lại tờ giấy
  const D = c.cast.find((q) => q.id === 'doran'), a = D.a;
  try {
    await c.black(() => { const p = c.deck(-43.2, 3.4); D.acting = true; Object.assign(a, { x: p.x, z: p.z }); a.look(c.pos); });
    await c.say([DORAN, 'Tờ giấy đó mà ra khỏi đây thì ta chết chắc. Vậy thì ngươi chết trước!']);
    if (!await c.duel('doran', { name: DORAN, hp: 125, dmg: 13, speed: 2.5, toast: 'Doran đập vỡ chai rượu, lao vào Kael!' })) return;
    await c.say([DORAN, 'Đừng... đừng đọc tên họ lên...']);
  } finally { if (at('sổ') < 3) { D.acting = false; Object.assign(a, { x: D.x, z: D.z }); } }
  c.sfx('hiss', -14, 1.8); c.burst({ x: b.x, y: b.y + 1, z: b.z + 0.3 }, [1.1, 1, 0.85], 12, 1);
  await c.say([BRAM, 'Người đâu! Tống cổ Doran ra khỏi cổng. Từ hôm nay bến này không có chỗ cho hắn!'], [DORAN, 'Ngoài đó toàn sương với quái... Corwin, ta với ngươi uống với nhau mười năm rồi mà!'], ['', 'Cổng khép lại sau lưng Doran. Tiếng đập cửa kéo dài tới nửa đêm thì im hẳn.']);
  S.take_item('item_fleet_manifest');
  await c.black(() => { D.acting = false; end(c, 'sổ', 3, 'RETURNED_MANIFEST_PUBLIC', 'Mảnh Vỡ Của Con Tàu Đắm'); });
  await c.say([BRAM, 'Nghe chuyện sỏi thay thuốc xong, nửa đội gác bỏ về. Từ nay cổng này đêm nào cũng thiếu người. Chòi của Doran ở cuối cầu phía đông, còn gì thì ngươi cứ lấy.']);
});

// ------------------------------------------------------------ 4. Lời Hứa Với Biển Sâu
async function lena(c) {
  if (c.live) return;
  const n = at('hứa');
  if (n === 0) {
    await c.say([LENA, 'Con trai tôi chìm ngoài bãi đá kia... Tôi đã dốc hết 100 Vàng dành dụm nhờ Tu Sĩ Aldous làm lễ cầu siêu. Nhưng nó vẫn chưa yên... anh tìm giúp tôi Mặt Dây Chuyền San Hô Trắng trên cổ nó được không?']);
    if (await c.ask('Tôi sẽ tìm.', 'Xin lỗi, tôi phải đi.') === 0) { step('hứa', 1); await c.say([LENA, 'Bãi đá ngay dưới chân tháp... Sóng hay đưa đồ của người ta vào đó.']); c.save(); }
    return;
  }
  if (n === 1) return c.say([LENA, 'Bãi đá dưới chân tháp. Nó đeo sợi dây đó từ hồi biết đi.']);
  if (n === 2) return c.say([LENA, 'Anh tìm thấy rồi sao? Anh giữ hộ tôi thêm một lát. Tu Sĩ Aldous hay ngồi ở lối vào làng chài... nhờ ông ấy đọc kinh lên sợi dây rồi hãy đưa tôi.']);
  if (n >= 4) return c.say(...(over('hứa', 'KEPT_ILLUSION') ? [[LENA, 'Tôi bán cái chăn của nó được 12 Vàng rồi. Còn 88 nữa là đủ làm lễ tháng sau.']] : [['', '...'], [K, 'Cô ấy không quay lại nhìn.']]));
  await c.scene(async () => {      // đã lấy lại được 100 vàng từ Aldous
    const a = c.who('lena');
    await c.say([K, 'Đây là dây chuyền của cậu bé. Còn đây là 100 vàng của cô. Aldous chưa từng làm lễ. Hắn nhỏ vài giọt nước muối rồi đem tiền đi đánh bạc.']);
    S.take_item('item_white_coral_pendant'); a.look({ x: a.x - 1, z: a.z }); await c.wait(1.6);
    await c.say([LENA, '...'], [LENA, 'Anh giữ lấy tiền đi. Tôi không cần nữa.']);
    c.gold(100); end(c, 'hứa', 4, 'TOLD_TRUTH_TO_LENA', 'Lời Hứa Với Biển Sâu');
  });
}
async function aldous(c) {
  if (c.live) return;
  if (at('hứa') < 2) return c.say([ALDOUS, 'Cầu siêu thì 100 Vàng. Không có thì đừng làm phiền kẻ tu hành.']);
  s('heard', true);
  await c.scene(async () => {
    c.sfx('clang', -20, 2.2);
    await c.say([ALDOUS, 'Con mụ điên trên mỏm đá ấy hả? Nhỏ vài giọt nước muối, lẩm bẩm ba câu vớ vẩn là vét gọn 100 Vàng! Đứa con chết rồi còn làm lễ cầu siêu gì cho tốn công!']);
    const i = await c.ask('Trả lại đủ 100 Vàng của cô ấy, ngay.', 'Đứng dậy. Ra mỏm đá, làm một buổi lễ tử tế cho con cô ấy.');
    const a = c.who('aldous'); a.look(c.pos);
    await c.say([ALDOUS, 'Tiền đã vào túi ta thì là của ta. Muốn sai bảo ta hả? Bước qua xác ta đã!']);
    if (!await c.duel('aldous', { name: ALDOUS, hp: 115, dmg: 11, speed: 2.7, toast: 'Aldous hất đổ bàn xúc xắc, lao vào Kael!' })) return;
    c.sfx('clang', -4, 1.1); c.h._shake(0.15, 0.25);
    if (i === 0) { await c.say([ALDOUS, 'Khoan! Khoan đã! Đây, đủ 100, không thiếu một đồng!'], [K, 'Biến khỏi bến này.']); await c.black(() => step('hứa', 3)); c.h._toast('Mang 100 vàng và mặt dây chuyền về cho Lena.'); return; }
    await c.say([ALDOUS, 'Được, được... bỏ kiếm xuống đã...']);
    const L = c.cast.find((q) => q.id === 'lena'), ac = c.cast.find((q) => q.id === 'aldous');
    await c.black(() => { const spot = c.land(lenaAt(c).x, lenaAt(c).z), p = c.h._player.position, k = c.land(spot.x + 1.8, spot.z + 2.2); p.x = k.x; p.y = 0.1; p.z = k.z; Object.assign(L, spot, { ready: true, acting: true }); Object.assign(L.a, spot); ac.acting = true; const q = c.land(spot.x - 1.9, spot.z + 0.7); Object.assign(a, q); a.look(L.a); L.a.look({ x: spot.x - 1, z: spot.z }); c.ch.map.stream(p); });
    await c.wait(0.6);
    await c.say([ALDOUS, 'Xin biển nhận lấy đứa trẻ này, và trả nó lại cho giấc ngủ. Sóng đừng lay nó nữa. Đêm đừng gọi nó nữa.']);
    for (let j = 0; j < 4; j++) { c.burst({ x: L.a.x - 1 + Math.random(), y: 1 + j * 0.4, z: L.a.z }, [1.3, 1.15, 0.7], 6, 0.8); await c.wait(0.45); }
    L.a.look(c.pos); S.take_item('item_white_coral_pendant');
    await c.say([K, 'Dây chuyền của cậu bé đây.'], [LENA, 'Cảm ơn anh... giờ tôi nghe thấy sóng êm hơn rồi. Tu Sĩ Aldous thiêng quá. Tôi sẽ dành dụm tiếp, tháng sau nhờ ông ấy làm thêm một lễ nữa.'], [ALDOUS, 'Tất nhiên rồi, thưa cô. Vẫn 100 Vàng thôi.']);
    S.give_item('item_fisher_charm');
    await c.black(() => { L.acting = ac.acting = false; end(c, 'hứa', 4, 'KEPT_ILLUSION', 'Lời Hứa Với Biển Sâu'); });
  });
}
