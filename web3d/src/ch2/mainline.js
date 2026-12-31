// Nhiệm vụ chính Chương 2 (docs/chapter2/03.Chuong-2.md, phần A): chốt lính, Bến Thuyền Gió trong sương, Bóng Ma Non trên đỉnh hải đăng, con tàu tị nạn, phòng lưu trữ.
import { Color, Vector3 } from '../ch1/gd.js';
import { SaveManager as S } from '../ch1/saveManager.js';
import { dist } from '../map/actor.js';
import { MQ, at, g, outcome, route, s } from './quest.js';
import { publish } from './sides.js';

const CAP = 'Đội trưởng tuần tra', YOUNG = 'Lính trẻ', FISH = 'Người bán cá', BRAM = 'Trưởng bến cảng Corwin', ORIN = 'Lão gác tháp Wystan', GHOST = 'Bóng Ma Non', K = 'Kael';
const ch1 = () => S.flag('mq01_outcome'), broke = () => ch1() === 'DESTROYED_CRYSTAL', stage = () => S.stage(MQ);
/** Chốt lính trên đường phía bắc Peacehaven, ngay sau ngã rẽ xuống biển (31, -124). */
const p = (x, z, more) => () => ({ x, z, ...more }), before = () => route() === 'APPROACH';
const to = (n) => S.set_stage(MQ, n);

export const MAIN_CAST = [
  { id: 'cap', fresh: () => true, sheet: 'guard1', at: p(34.5, -132.6), fixed: true, face: [0, 1], when: () => true, text: 'Nói chuyện', goal: () => stage() === 0 && route() === 'APPROACH', act: (c) => c.live || (route() === 'APPROACH' ? patrol(c) : c.say([CAP, 'Đường vẫn đóng. Quay lại đi.'])), say: () => 'Từ phía làng ra thì không được vào trấn!' },
  { id: 'young', sheet: 'guard2', at: p(36.5, -132), fixed: true, face: [0, 1], when: () => true, act: (c) => c.say([YOUNG, broke() ? 'Đứng sau vạch! Ta không muốn dùng tới giáo đâu.' : ch1() === 'SACRIFICED_SELF' ? 'Đừng... đừng đưa cái tay đó lại gần đây.' : 'Đội trưởng bảo đóng thì là đóng.']) },
  { id: 'fish', sheet: 'grandma', at: () => before() ? { x: 24, z: -125.8 } : { x: 25.4, z: -132.6 }, when: () => stage() < 3, act: (c) => route() === 'APPROACH' ? patrol(c) : c.say([FISH, 'Rẽ ở chỗ dải lưới mắc trên cành, cứ theo lối mòn mà đi. Qua chuồng ngựa là ngửi thấy mùi cá nhà ta rồi.']), say: () => route() === 'APPROACH' ? 'Cậu gì ơi, phụ ta cái xe với!' : 'Cá tươi đây... mà chẳng ai cho vào trấn bán.' },
  { id: 'runner', sheet: 'walker', tint: [0.8, 0.76, 0.76], at: p(38.4, -127.6), when: () => broke() && stage() === 0, act: (c) => c.say(['Người tị nạn nam', 'Đừng lại gần tôi. Tôi thấy ngươi ở nhà thờ đêm đó.']) },
  // người tị nạn ở lối vào làng
  { id: 'ref_m', sheet: 'ranger', tint: [0.78, 0.74, 0.74], at: () => ({ x: -96.5, z: -180.6 }), when: () => broke(), act: (c) => c.say(['Người tị nạn nam', 'Đi đi. Nhìn thấy cái thẻ tên đó là tôi lại nghe tiếng làng cháy.']), say: () => 'Hắn vẫn còn quanh quẩn ở đây...' },
  { id: 'ref_f', sheet: 'lady', tint: [0.72, 0.7, 0.74], at: () => ({ x: -99, z: -180 }), when: () => broke(), act: (c) => c.say(['Người tị nạn nữ', 'Con tôi mới ngủ được. Xin đừng đứng ở đây.']) },
  { id: 'porter', sheet: 'porter', at: () => ({ x: -96.5, z: -180.6 }), when: () => !broke(), act: (c) => c.say(['Gã khuân vác', outcome('mq') === 'KEPT_TORTURE_BEACON' ? 'Tàu vào được thì vào rồi. Nhưng đêm nay cả dãy nhà phía đông ho không dứt.' : 'Bịt miệng lại nếu định vào trong. Người bệnh nằm kín cả mái hiên.']), say: () => stage() >= 3 ? null : 'Ngoài khơi lại dạt thêm tàu chở người bệnh.' },
  ...[['sick1', 'oldman', -95.4, -183.2], ['sick2', 'lady', -100.4, -181.4], ['sick3', 'farmer', -99.4, -178.6]].map(([id, sheet, x, z]) => ({ id, sheet, tint: [0.6, 0.63, 0.66], at: () => ({ x, z }), when: () => !broke(), act: (c) => c.say(['Người bệnh', 'Lạnh quá... Sương vào tới trong phổi rồi.']), say: () => ['Khụ... khụ...', 'Nước... ai cho tôi xin ngụm nước.'] })),
  // người của con tàu tị nạn, sau khi nó cập bến
  ...[['pas1', 'shopper', -43, -5.6], ['pas2', 'walker', -46.6, -6], ['pas3', 'girl', -41.4, -1.4], ['pas4', 'farmer', -24, 2]].map(([id, sheet, x, z], i) => ({ id, sheet, deck: true, tint: [0.7, 0.72, 0.74], at: (c) => c.deck(x, z), when: () => stage() >= 3 && ['KEPT_TORTURE_BEACON', 'BURNED_OWN_ARM_FUEL'].includes(outcome('mq')), act: (c) => c.say(['Hành khách', outcome('mq') === 'KEPT_TORTURE_BEACON' ? 'Có tiếng ai thét trong sương. Chúng tôi cứ nhắm hướng đó mà bẻ lái. Khụ... Ở đây có thầy thuốc không?' : ['Lửa tím. Cả đời tôi chưa thấy ngọn hải đăng nào màu tím.', 'Thuyền trưởng bám theo luồng sáng đó mà vào. Ai đã thắp nó vậy?', 'Mẹ bảo đêm qua có người đốt tay mình cho tụi con thấy đường.', 'Chúng tôi còn sống. Cả tàu còn sống.'][i]]), say: () => outcome('mq') === 'KEPT_TORTURE_BEACON' ? ['Khụ... khụ khụ...', 'Mắt tôi mờ quá.'] : ['Nhìn kìa, đèn vẫn còn cháy!'] })),
  { id: 'bram', fresh: () => stage() === 0, sheet: 'bram', deck: true, at: (c) => c.deck(-46.6, 2.4), when: () => true, goal: () => stage() === 0 && route() === 'HARBOR' || stage() >= 3 && !g('paid'), act: (c) => bram(c), say: () => rumour() },
  { id: 'orin', sheet: 'orin', zone: 'lh_top', at: [1.6, 0.9], when: () => true, act: (c) => orin(c), goal: () => stage() === 1 },
  { id: 'wraith', sheet: 'ghost', zone: 'lh_top', at: [0, -1.25], scale: 0.85, tint: [1.15, 1.5, 1.9], glow: true, lift: 0.8, still: true, when: () => stage() < 3 || outcome('mq') === 'KEPT_TORTURE_BEACON' },
];
const rumour = () => ({ FREED_WRAITH: ['Sáng nay ván tàu dạt vào chân cầu. Cả một cái rương đồ trẻ con.', 'Hết tiếng còi rồi. Mà cũng hết cả con tàu.'], KEPT_TORTURE_BEACON: ['Tàu vào được, nhưng dịch bệnh cũng vào theo.', 'Đêm nào nó cũng thét. Dân bến nhét sáp vào tai mà ngủ.'], BURNED_OWN_ARM_FUEL: ['Tàu cập bến đủ cả người. Ta chưa thấy lửa hải đăng màu đó bao giờ.', 'Thuyền ra khơi lại được rồi!'] }[outcome('mq')] ?? 'Ba đêm rồi không có đèn...');

/** Mỏm đá có hải đăng: (dx, dz) tính từ chân tháp. */
const hill = (dx, dz, more = {}) => (c) => ({ x: c.lh.x + dx, z: c.lh.z + dz + c.wide, ...more });
export const MAIN_THINGS = [
  { id: 'biển', piece: 'biển hai dòng', at: p(47.4, -31), show: () => true, when: () => true, goal: false, text: 'Xem biển chỉ đường', act: (c) => c.say(['Biển chỉ đường', 'Dòng trên ghi "Dawnlight". Dòng dưới vẽ một con cá. Ai đó đã đóng một chiếc đinh xuyên qua nó.'], [K, 'Vệt bánh xe bò còn mới. Theo nó hỏi đường xuống biển vậy.']) },
  { id: 'xe', piece: 'xe cá', at: () => before() ? { x: 26.2, z: -128, ry: 2.36 } : { x: 27.6, z: -135.4, ry: 2 }, when: () => stage() < 3 },
  { id: 'lưới', piece: 'cành lưới', at: p(16.6, -131.4), when: () => true },
  { id: 'lửa', piece: 'lửa trại', at: () => ({ x: -98, z: -182 }), when: () => true },
  { id: 'cổng', piece: 'cổng khoá', at: hill(0, 7.4), solid: [[0, 0, 11, 0.8, 3]], when: () => !g('gate'), r: 2.8, tip: 1.6, text: 'Mở cổng đá', goal: true, act: (c) => gate(c) },
  { id: 'cổng mở', piece: 'cổng mở', at: hill(0, 7.4), solid: [[-3.1, 0, 4, 0.8, 3], [3.1, 0, 4, 0.8, 3]], when: () => g('gate') },
  ...[[-2.2, 5.2], [2.2, 5.2], [-2.4, 3], [2.4, 3]].map(([x, z], i) => ({ id: `bệ ${i}`, piece: 'bệ đá sáng', at: hill(x, z), solid: [[0, 0, 0.8, 0.8, 1]], when: () => true })),
  { id: 'cửa tháp', at: hill(0, 2.1), when: () => g('gate'), text: 'Leo lên đỉnh tháp', get goal() { return stage() < 4 ? undefined : false; }, act: (c) => c.enter('lh_top') },
  { id: 'xuống', zone: 'lh_top', at: [3.1, 3.5], when: () => stage() !== 2, goal: false, text: 'Xuống chân tháp', act: (c) => c.leave({ x: c.lh.x, z: c.lh.z + 3.2 + c.wide }, 'Hải Đăng Bình Minh') },
  { id: 'lưu trữ', zone: 'lh_top', at: [-3.1, -1.6], when: () => stage() >= 3, get goal() { return stage() === 3 ? undefined : false; }, text: 'Vào phòng lưu trữ', act: (c) => c.enter('lh_archive') },
  { id: 'ra lưu trữ', zone: 'lh_archive', at: [3, 1.9], when: () => true, goal: false, text: 'Trở ra đỉnh tháp', act: (c) => c.h._enter_zone('lh_top', new Vector3(-2.7, 0.05, -1)) },
  { id: 'cuộn giấy', zone: 'lh_archive', at: [0.2, 0.75], up: 0.8, tip: 0.6, when: () => stage() === 3, text: 'Xem cuộn giấy cũ', act: (c) => archive(c) },
  ...[[18.4, 27.7, 0.4], [22.4, 31.7, 1.3]].map(([x, z, ry], i) => ({ id: `mảnh ${i}`, piece: 'mảnh tàu', at: (c) => ({ x: c.lh.x + x, z: c.lh.z + z, ry }), when: () => stage() >= 3 && outcome('mq') === 'FREED_WRAITH' })),
];

/** Những cảnh tự diễn khi Kael tới nơi. */
export function mainTick(c, pos, dt, room) {
  if (c.live) return;
  if (stage() === 0 && !room) {
    if (route() === 'APPROACH') {
      const cap = c.cast[0], cart = c.thing('xe');
      if (cap.on && (dist(cap, pos) < 8 || dist(cart, pos) < 5.5)) { patrol(c); return; }
    }
    if (route() === 'STOPPED' && dist(c.thing('lưới'), pos) > 24 && pos.x < 0) { s('route', 'FOREST_EDGE'); c.save(); }
    if (route() !== 'HARBOR' && dist(c.thing('lửa'), pos) < 9.5) { harbour(c); return; }
  }
  if (room?.id === 'lh_top' && stage() === 1) { orin(c); return; }
  // tiếng rít vọng từ ngọn tháp
  if ((stage() < 2 && route() === 'HARBOR' || outcome('mq') === 'KEPT_TORTURE_BEACON' && c.h._is_night) && !room && (c.cry = (c.cry ?? 20) - dt) < 0) { c.cry = 35 + Math.random() * 25; if (dist(pos, c.lh) < 230) c.sfx('glitch', -16, 2.1); }
}

// ------------------------------------------------------------ mở chương: chốt lính trước đường lên trấn
function patrol(c) {
  return c.scene(async () => {
    const o = ch1(), cart = c.thing('xe');
    c.who('cap').look(c.pos); c.who('young').look(c.pos);
    await c.say([CAP, 'Dừng lại! Có tin báo từ Peacehaven. Từ giờ đến khi có lệnh mới, không ai từ phía làng được vào trấn.']);
    if (o === 'DESTROYED_CRYSTAL') await c.say(['Người tị nạn nam', 'Cái thẻ tên đó... KAEL. Chính là hắn!'], [YOUNG, 'Đứng sau vạch! Người ta bảo chính hắn đập vỡ kết giới.']);
    else if (o === 'SACRIFICED_SELF') { c.burst({ x: c.pos.x, y: 0.4, z: c.pos.z }, [0.2, 0.05, 0.35], 6, 0.8); await c.say([YOUNG, 'Đội trưởng… nhìn tay hắn kìa.']); }
    else await c.say([CAP, 'Chúng ta còn chưa biết chuyện gì xảy ra dưới nhà thờ. Đừng để ai qua.']);
    await c.say([K, 'Tôi chỉ cần xuống biển. Có ai ở đây biết đường đến Bến Thuyền Gió không?'], [CAP, 'Qua chốt này là đường lên trấn. Muốn đi tiếp lên Aurelia cũng phải qua đây. Quay lại đi.']);
    // Kael đỡ càng xe giúp bà bán cá
    if (cart.m) { c.who('fish').look(cart); await c.h._frame_shot(new Vector3(cart.x, 0.8, cart.z), 0.7).finished; c.sfx('clang', -14, 0.5); await c.anim(1.1, (u) => { cart.m.rotation.z = Math.sin(u * Math.PI) * 0.16; cart.m.position.y = Math.sin(u * Math.PI) * 0.25; }); }
    await c.say([FISH, 'Thấy dải lưới mắc trên cành kia không? Rẽ ở đấy, cứ theo lối mòn mà đi. Qua chuồng ngựa là ngửi thấy mùi cá nhà ta rồi.'], [K, 'Từ bến có nhìn thấy hải đăng không?'], [FISH, 'Ban ngày thì có. Ba đêm nay, con trai ta phải đếm tiếng sóng vỗ vào chân cầu để chèo về.']);
    await c.black(() => { s('route', 'STOPPED'); c.key = null; });
    c.h._toast('Mục tiêu mới: rẽ ở dải lưới mắc trên cành, theo lối mòn xuống Bến Thuyền Gió.');
  });
}

// ------------------------------------------------------------ cảnh 1: bến trong sương
function harbour(c) {
  return c.scene(async () => {
    const m = c.h._minutes, late = m > 17.5 * 60 || m < 5 * 60;
    await c.black(() => { s('route', 'HARBOR'); if (!late) c.h._set_clock(17.5 * 60); c.fogK = 1; });
    c.sfx('glitch', -10, 2); c.h._shake(0.12, 0.4);
    await c.wait(0.9);
    if (broke()) {
      for (const id of ['ref_m', 'ref_f']) { const a = c.who(id); a.look(c.pos); }
      await c.walk('ref_m', c.who('ref_m').x - 1.2, c.who('ref_m').z + 0.4, 2.6); c.who('ref_m').look(c.pos);
      await c.say(['Người tị nạn nam', 'Là hắn! Đúng là thằng mang thẻ tên KAEL đó! Hắn đập vỡ pha lê kết giới ở Làng Peacehaven, cả nửa làng bị quái cắn nát rồi!'], ['Người tị nạn nữ', 'Cút đi! Đừng mang cái thứ xui xẻo của ngươi tới dìm chết cả cái cảng này nữa!'], ['Dân chài', 'Coi chừng thằng đó. Rút dao ra.']);
    } else { c.who('porter').look(c.pos); await c.say(['Gã khuân vác', 'Từ ngoài khơi lại dạt thêm mấy con tàu chở người bệnh. Nếu không có việc gấp thì rời khỏi đây trước khi sương dày lên đi, người lạ.']); }
    c.h._toast('Tìm Trưởng bến cảng Corwin trên sàn tre đầu làng chài.');
  });
}

async function bram(c) {
  if (c.live) return;
  if (at('sổ') === 2 && await c.ask('Đưa Sổ Điểm Danh Hạm Đội cho Corwin công bố.', 'Chuyện khác.') === 0) return publish(c);
  if (stage() === 0) return c.scene(async () => {
    s('route', 'HARBOR');
    await c.say([BRAM, 'Lại một kẻ lang thang dính mùi từ Vết Nứt Balance. Nếu là người bình thường thì ta đã đuổi đi ngay rồi... nhưng giờ cả cái cảng này chẳng còn ai dám bước chân lên vách đá nữa.']);
    if (await c.ask('Tiếng gì vừa vọng xuống từ ngọn tháp kia?', 'Ta cần đi dọc bờ biển tới Cảng Aethelport. Có tàu nào rời bến không?') === 1) await c.say([BRAM, 'Không có con tàu nào dám nhổ neo đâu. Ngoài khơi, lũ Cướp Biển Hư Không chặn hết lối ra Cảng Aethelport.']);
    else await c.say([BRAM, 'Từ Tháp Canh Bình Minh trên đỉnh vách đá. Không ai biết nó là tiếng gì.']);
    await c.say([BRAM, 'Còn trong sương thì ngọn hải đăng trên Tháp Canh Bình Minh tắt lịm ba đêm nay rồi. Từ khi ánh sáng tắt, mỗi đêm lại có tiếng còi báo động rợn người rít lên như tiếng người bị xé xác.'], [BRAM, 'Lão gác tháp mù Wystan vẫn cố bám trụ trên đó. Ngươi mang kiếm, lại chẳng giống kẻ dễ chết... leo lên kiểm tra xem lão còn sống không, và vì sao ngọn hải đăng lại tắt.'], [BRAM, 'Chỉ cần tàu bè còn đường tránh đá ngầm đêm nay, ta sẽ trả công xứng đáng. Đi vòng theo bờ vịnh lên mỏm phía bắc là thấy cổng đá. Chìa khóa đây.']);
    S.give_item('item_watchtower_gate_key'); to(1);
  });
  if (stage() < 3) return c.say([BRAM, 'Đi vòng theo bờ vịnh lên mỏm phía bắc. Cổng đá nằm ngay chân tháp. Nhanh lên, trời tối rồi.']);
  const o = outcome('mq');
  if (!g('paid')) return c.scene(async () => {
    if (o === 'FREED_WRAITH') await c.say([BRAM, 'Tiếng còi tắt rồi. Ta đứng ở đây nghe gỗ vỡ ngoài đá ngầm. Nghe cả tiếng người.'], [K, 'Trong tháp là một linh hồn trẻ con. Wystan đã xích nó.'], [BRAM, 'Ta không hỏi ngươi có lý do hay không. Ta chỉ đếm số người dạt vào sáng nay.']);
    else if (o === 'KEPT_TORTURE_BEACON') { await c.say([BRAM, 'Tàu vào được rồi. Ta giữ lời, đây là tiền công của ngươi.'], [BRAM, 'Nhưng ngươi thấy họ chưa? Da xám, ho ra nước đen. Ta vừa cứu một con tàu hay vừa rước dịch bệnh vào bến?'], [K, 'Cả hai.']); c.gold(200); }
    else { await c.say([BRAM, 'Cả con tàu bám theo thứ ánh sáng tím đó mà vào. Không thiếu một ai.'], [BRAM, 'Tay ngươi... Thôi, ta không hỏi. Cầm lấy, dân bến góp lại đấy.']); c.gold(200); }
    s('paid', true);
  });
  return c.say([BRAM, { FREED_WRAITH: 'Dân chài lại đếm tiếng sóng mà chèo. Ít ra bây giờ đêm yên tĩnh.', KEPT_TORTURE_BEACON: 'Ta cho dọn dãy nhà phía đông làm chỗ cho người bệnh. Ngươi đừng ở lại lâu.', BURNED_OWN_ARM_FUEL: 'Đêm nào cũng có người ra đầu cầu nhìn ngọn đèn. Họ không biết nó cháy bằng gì. Ta cũng không nói.' }[o]]);
}

// ------------------------------------------------------------ cảnh 2 và 3: đỉnh tháp
async function gate(c) {
  if (!S.has_item('item_watchtower_gate_key')) { c.sfx('clang', -14, 0.7); await c.say([K, 'Khoá rồi. Ổ khoá còn mới, chắc người ở bến giữ chìa.']); return; }
  c.sfx('clang', -5, 0.6); s('gate', true); c.save(); c.h._toast('Cổng đá đã mở.');
}

function orin(c) {
  if (stage() !== 1) {
    const o = outcome('mq');
    return c.say([ORIN, stage() === 3 ? 'Phòng lưu trữ ở góc sau kia. Tự vào mà tìm.' : { FREED_WRAITH: 'Ngươi cho nó yên rồi. Còn những người dưới kia thì ai cho họ yên?', KEPT_TORTURE_BEACON: 'Đêm nào ta cũng xin lỗi nó. Nó chưa bao giờ trả lời.', BURNED_OWN_ARM_FUEL: 'Ta không thấy được ngọn lửa của ngươi. Nhưng ta nghe mái chèo ngoài kia đi thẳng hàng.' }[o]]);
  }
  return c.scene(async () => {
    const { h } = c, R = c.rooms.lh_top, { o } = R, old = c.who('orin'), kid = c.who('wraith'), shot = (x, y, z, t) => h._frame_shot(new Vector3(o.x + x, o.y + y, o.z + z), t).finished;
    c.playing = true;
    try {
      old.look({ x: old.x - 1.6, z: old.z - 2 });
      await shot(0.6, 1, -0.4, 0.9); c.sfx('clang', -16, 0.4); await c.wait(0.4);
      old.look(c.pos); await c.wait(0.3);
      await c.say([ORIN, 'Đứng yên! Ta nghe thấy mùi máu khô và... mùi tro của Vết Nứt Balance trên tay ngươi. Lũ Cướp Biển Hư Không cử ngươi tới đập nát cái tháp cuối cùng này à?'], [K, 'Ta không phải cướp biển. Corwin ở Bến Thuyền Gió nhờ ta lên xem vì sao hải đăng tắt.'], [ORIN, 'Corwin còn nhớ tới cái tháp này sao? Thế thì giỏi hơn lũ quan lại rồi! Kinh Đô Aurelia, Giáo Hội, cả đám quý tộc giàu nứt đố đổ vách ở Cảng Aethelport... từ ngày Lời Thề Sun & Tide bị vứt vào sọt rác, bọn chúng cắt sạch ngân sách bảo trì. Dầu quang năng không còn một giọt, đá sáng thì vỡ nát!']);
      S.add_codex('ORAL_HARBOR_SUN_AND_TIDE');
      // cần gạt: xích siết, tiếng thét
      await c.walk('orin', o.x + 2.3, o.z + 0.2, 1.6); old.look({ x: o.x, z: o.z - 1.3 });
      const pull = async (a, loud = 1) => { await c.anim(0.35, (u) => { R.lever.rotation.z = -0.5 + (a + 0.5) * u; }); c.sfx('glitch', -2, 2); h._shake(0.3 * loud, 0.9); h._flash(new Color(0.35, 0.65, 1, 0.4 * loud), 0.7); await c.anim(1.1, (u) => { kid.lift = 0.8 + Math.sin(u * 60) * 0.04; R.lights.cage.light_energy = 2 + Math.abs(Math.sin(u * 40)) * 3 * loud; }); kid.lift = 0.62; };
      await shot(0, 1.4, -1.2, 0.7); await pull(0.5);
      await c.say([GHOST, 'Aaaargh! Đau quá... thả ra... lạnh quá...']);
      R.lights.cage.light_energy = 0.9; await c.anim(0.4, (u) => { R.lever.rotation.z = 0.5 - u; });
      await c.say([K, 'Ngươi đang tra tấn một linh hồn!'], [ORIN, 'Câm mồm đi kẻ có mắt! Ngươi tưởng ta thích nghe tiếng nó khóc mỗi đêm à? Không có lửa hiệu, ta biết lấy cái quái gì dẫn đường cho tàu bè khỏi lao vào bãi đá ngầm kia?'], [ORIN, 'Lũ yêu quái từ Đồng Hoang Triumph thì tràn dọc tuyến tháp bỏ hoang này xuống từng ngày. Giữ một con ma kêu gào, hay để hàng chục người sống chìm xác dưới đáy biển, ngươi tự chọn đi!']);
      // con tàu hiện ra trong sương
      const { sea } = R, { ship } = sea; ship.visible = true; sea.sunk = false; ship.rotation.set(0, 0, 0);
      const course = (u) => { ship.position.x = 7 - u * 5; ship.position.z = -17.5 + u * 3.5; ship.rotation.y = 2.75; ship.rotation.z = Math.sin(u * 14) * 0.09; };
      course(0); const sail = c.anim(5.5, course);
      await shot(-0.6, -0.2, -6.6, 1.4); await c.wait(0.8); c.sfx('horn', -14, 0.8);
      await c.say(['Người trên tàu', 'Cứu với! Chúng tôi trốn thoát từ rìa Đồng Hoang Triumph và đám Cướp Biển Hư Không! Trên tàu toàn người bệnh, chúng tôi không thấy đá ngầm!']);
      await sail; to(2);
      c.burst({ x: c.pos.x, y: c.pos.y + 0.7, z: c.pos.z }, [0.35, 0.08, 0.6], 10, 1.2);
      const i = await c.ask('Không ai được sống nhờ tiếng khóc của nó. Ta sẽ chém đứt xích!', 'Trên tàu còn hàng chục mạng người. Wystan, kéo cần đi.', 'Ta sẽ thả nó ra, rồi lấy chính cánh tay này thắp hải đăng!');
      const steer = (x0, z0, x1, z1, t) => c.anim(t, (u) => { const e = u * u * (3 - 2 * u); ship.position.x = x0 + (x1 - x0) * e; ship.position.z = z0 + (z1 - z0) * e; ship.rotation.z = Math.sin(u * 16) * 0.06; });
      const free = async () => {
        await shot(0, 1.3, -1, 0.6); c.sfx('clang', 0, 0.9); h._shake(0.35, 0.4); h._flash(new Color(0.8, 0.9, 1, 0.7), 0.5);
        R.cage.visible = R.chains.visible = R.glass.visible = false; R.broken.visible = true; for (let j = 0; j < 3; j++) c.burst({ x: o.x + (j - 1) * 0.7, y: o.y + 1.4, z: o.z - 1.1 }, [0.6, 0.85, 1.3], 12, 1.6);
        await c.anim(0.9, (u) => { kid.lift = 0.62 - 0.55 * u; });
      };
      const fade = () => c.anim(2.2, (u) => { kid.lift = 0.07 + u * 2.6; const k = 1 - u * 0.95; kid.spr?.scale && (kid.spr.scale = new Vector3(k, k, k)); if (Math.random() < 0.3) c.burst({ x: kid.x + Math.random() - 0.5, y: o.y + 0.8 + u * 2.4, z: kid.z + 0.2 }, [0.45, 0.8, 1.4], 4, 0.7); R.lights.cage.light_energy = 2 * (1 - u); });
      if (i !== 1) {      // thả bóng ma là trái ý Wystan
        await c.say([K, i === 0 ? 'Không ai được sống nhờ tiếng khóc của nó.' : 'Ta sẽ thả nó ra. Lửa thì ta lo.'], [ORIN, 'Đụng vào sợi xích đó thì bước qua xác ta! Ta mù chứ tay ta chưa yếu!']);
        await h._return_shot(); await c.duel('orin', { name: ORIN, hp: 135, dmg: 12, speed: 2.5, stay: true, toast: 'Wystan vung cây gậy sắt, lao vào Kael!' });
        await c.say([ORIN, 'Khụ... ngươi không biết mình đang làm gì đâu...']);
      }
      if (i === 0) {
        await free(); await c.say([GHOST, 'Cảm ơn... ấm quá...']); await fade();
        await c.say([ORIN, 'Không... không! Đám đá ngầm... ngươi giết hết họ rồi!']);
        await shot(-1.6, -0.2, -6.6, 0.9); await steer(2, -14, -2.9, -11.2, 2.4);
        c.sfx('clang', 0, 0.35); c.sfx('clang', -4, 0.5); h._shake(0.5, 0.8); sea.sunk = true; const y = ship.position.y;
        await c.anim(3.6, (u) => { ship.position.y = y - u * u * 2.6; ship.rotation.z = u * 0.75; ship.rotation.x = u * 0.2; }); ship.visible = false;
        S.add_axis('light_zeal', 2); S.add_axis('chaos_index', 2); S.s('harbor_state/refugee_ship', 'SUNK'); S.s('harbor_state/wraith_freed', true); S.set_flag('mq02_outcome', 'FREED_WRAITH');
      } else if (i === 1) {
        await c.say([ORIN, 'Tha thứ cho ta... hãy kêu lớn lên đi...']);
        await shot(0, 1.3, -1.2, 0.6); await pull(0.7, 1.5); c.sfx('glitch', 0, 2.3); await c.say([GHOST, 'AAAAAAAAAAH...']);
        await shot(0.6, -0.2, -6.6, 0.9); await Promise.all([steer(2, -14, 10.5, -10.5, 4.2), c.anim(4.2, (u) => { ship.rotation.y = 2.75 - u * 1.1; })]); ship.visible = false;
        S.add_axis('human_sacrifice', 2); S.add_axis('void_corruption', 2); S.s('harbor_state/plague_outbreak', true); S.s('harbor_state/refugee_ship', 'DOCKED'); S.set_flag('mq02_outcome', 'KEPT_TORTURE_BEACON');
      } else {
        await free();
        await c.black(() => { const p = h._player.position; p.x = o.x - 1.7; p.z = o.z + 0.9; });
        await shot(-1.9, 1.2, 0, 0.6);
        c.sfx('hiss', 0, 0.6); R.flame.visible = true; h._shake(0.4, 1.2); h._flash(new Color(0.5, 0.2, 0.9, 0.7), 0.9);
        await c.anim(1.2, (u) => { R.flame.scale.set(0.3 + u * 0.7, u * 1.25, 0.3 + u * 0.7); R.lights.pan.light_energy = u * 4; }); sea.beam.visible = true;
        await c.say([ORIN, 'Mùi gì thế này... ngươi điên rồi à? Ngươi đang tự thiêu chính mình bằng thứ đó đấy!'], [K, 'Cầm lái cho chắc đi, mấy người dưới kia...']);
        kid.look(c.pos); await shot(-0.8, 1.2, -0.8, 0.6); await fade();
        await shot(0.6, -0.2, -6.6, 0.9); await Promise.all([steer(2, -14, 10.5, -10.5, 4), c.anim(4, (u) => { ship.rotation.y = 2.75 - u * 1.1; sea.beam.rotation.y = Math.PI - 0.12 - u * 0.4; })]); ship.visible = false;
        S.add_axis('light_zeal', 1); S.s('harbor_state/refugee_ship', 'DOCKED'); S.s('harbor_state/wraith_freed', true); S.set_flag('mq02_outcome', 'BURNED_OWN_ARM_FUEL'); S.add_rot(15); h._hud.blink_rot?.(3);
      }
      to(3);
      await shot(1.2, 1, 0.4, 0.8); old.look(c.pos);
      await c.say([ORIN, 'Trong phòng lưu trữ kia có mấy cuộn giấy cũ từ thời đại chiến. Thứ duy nhất còn sót lại mà lũ quan lại chưa kịp bán phế liệu. Nếu cánh tay ngươi sắp mục rữa rồi... thì tự vào mà tìm đường sống đi.']);
      await h._return_shot();
    } finally { c.playing = false; kid.lift = 0.8; }
  });
}

// ------------------------------------------------------------ cảnh 4: phòng lưu trữ
function archive(c) {
  return c.scene(async () => {
    S.give_item('item_plague_treatise'); S.add_codex('RELIC_PLAGUE_TREATISE');
    await c.say([K, 'Tôi không đọc được chữ nào. Nhưng cánh tay đen trong hình này giống hệt tay tôi. Bên cạnh là một bông lúa với một chiếc lá bạc.']);
    c.sfx('clang', -20, 0.6); await c.wait(0.5);
    await c.say([ORIN, 'Đưa đây, để ta sờ. Nét lún, không có góc. Chữ Elf cổ. Cả đời ta chưa gặp người nào đọc được thứ này.'], [K, 'Vậy tôi đi tìm người Elf.'],
      [ORIN, 'Sương Blackmist đóng kín rừng rồi. Ai vào cũng quay ra đúng chỗ cũ. Nhưng bên kia cây cầu gãy, ở Làng Lúa Vàng, có một thằng bán Elf.'], [ORIN, 'Đừng hỏi dân làng về nó. Hỏi là họ nhổ nước bọt.']);
    to(4); S.set_quest(MQ, 'COMPLETED'); c.save();
    c.ch.g.ui.showRegion('Hết Chương 2');
    c.h._toast('Hoàn thành: Ngọn Hải Đăng Mù. Muốn sang Làng Lúa Vàng thì tìm thợ đá Odo ở cầu đá phía đông Peacehaven.');
  });
}
