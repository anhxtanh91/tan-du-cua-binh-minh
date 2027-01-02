// Chuỗi 1 tới 5: Cái Bóng Bị Đục, Hai Chén Trà, Trang Bị Cạo, Con Lợn Già, Người Hỏi Đường. Lời thoại theo docs/chapter3/05.Chuoi-nhiem-vu-phu.md.
import { K, at, beat, city, clock, close, count, door, early, end, exit, go, got, has, look, pick, put, sera, spot, step, tell, till } from './kit.js';

const IT = 'Ithil', SO = 'Lính tuần rừng', LI = 'Lirael', AL = 'Aldwin', TH = 'Thalion', MA = 'Trưởng lão Maelor', HA = 'Haleth', OS = 'Oswald', HE = 'Bà Hedda', KID = 'Lũ trẻ';
export const GREY = [0.86, 0.9, 0.94], GOLDEN = [1.16, 1.06, 0.84], SNOW = [1.18, 1.22, 1.3], HAL = [0.72, 0.86, 0.66], THA = [0.96, 0.9, 1.06], SOLDIER = [0.9, 0.9, 1.05], FOG = [0.72, 0.78, 0.9], INK = [0.13, 0.12, 0.18];
const ELF = [['aelion', SOLDIER], ['oriel', [0.9, 0.96, 0.9]], ['faelar', [0.9, 0.96, 1]], ['oriel', [1.05, 0.92, 1]], ['aelion', [0.92, 1, 0.86]], ['faelar', [1, 0.95, 0.86]]];
/** Một đám người Elf: list [x, z, dx, dz]. */
export const elves = (f, list, from = 0) => list.map(([x, z, dx = 0, dz = 1], i) => { const [q, tint] = ELF[(i + from) % ELF.length]; return f.extra(q, x, z, { tint, dir: [dx, dz] }); });
/** Seraphina đã đi cùng thì cũng có mặt trong cảnh. */
const pal = (f, x, z, dx, dz) => (sera() ? f.extra('seraphina', x, z, { dir: [dx, dz] }) : null);
/** Phóng to một con thú diễn trong cảnh phim. */
export const big = (a, k) => { a.spr.pixel_size *= k; return a; };

// ============================================================ 1. Cái Bóng Bị Đục
const BITS = ['bàn tay', 'áo choàng', 'ủng'], DAI = (c) => c.city(0, 17.5);
const SHADOW = {
  key: 'bóng', name: 'Cái Bóng Bị Đục',
  steps: ['', 'Đêm xuống, nấp cạnh đài Aelion xem ai đục đá', () => (count(...BITS) < 3 ? `Tìm ba mảnh của người bị đục bỏ: bậc qua suối phía nam quảng trường, lối ra cổng nam, bãi đá cũ ngoài cổng nam (${count(...BITS)}/3)` : 'Mang ba mảnh tượng về đài Aelion cho Ithil')],
  ends: { RAISE: 'Trên đài từng có lại ba người, được một đêm. Giờ không còn ai, kể cả Aelion. Ithil không cầm đục được nữa.', SMOOTH: 'Aelion đứng một mình. Ithil mài phẳng dấu chân cuối cùng rồi quên mất vì sao mình ở đó.' },
  cast: [
    { id: 'gác đài', sheet: 'aelion', tint: SOLDIER, at: city(5.8, 23), face: [-1, 0], still: true, when: early, fresh: () => at('bóng') === 0, goal: () => at('bóng') < 2, act: (c) => guard(c), say: () => (end('bóng') ? null : at('bóng') === 0 ? ['Đêm qua lại có tiếng đục.', 'Nghe thì gần, tới nơi thì không có ai.'] : null) },
    { id: 'ithil', sheet: 'faelar', tint: GREY, at: city(3.9, 21), face: [-1, 0.2], still: true, when: () => early() && at('bóng') >= 2, goal: () => at('bóng') === 2 && count(...BITS) === 3, act: (c) => ithil(c), say: () => (end('bóng') ? null : ['Năm trăm năm rồi mà mép đục còn sắc.', 'Một sải tay. Rồi nửa sải nữa.']) },
  ],
  things: [
    { id: 'bóng tượng', piece: 'bóng tượng', at: city(0.4, 21.9, { y: 0.03 }), when: () => early() && !end('bóng'), goal: false, r: 1.8, tip: 0.4, text: 'Nhìn cái bóng dưới đài', act: (c) => c.say([K, 'Một pho tượng. Ba cái bóng.']) },
    pick('bàn tay', { piece: 'bàn tay đá', at: city(12.2, 32.6, { y: 0.02 }), text: 'Cạy bậc đá qua suối', toast: 'Nhặt được: Bàn tay đá', line: ['Mòn nhẵn cả rồi. Vẫn còn năm ngón.'] }),
    pick('áo choàng', { piece: 'áo choàng đá', at: city(-1.6, 112, { y: 0.01 }), text: 'Lật viên đá lát đường', toast: 'Nhặt được: Vạt áo choàng đá', line: ['Lật lên mới thấy nếp vải. Người ta lát nó úp mặt xuống.'] }),
    pick('ủng', { piece: 'ủng đá', at: city(30, 152.4, { y: 0.01 }), text: 'Lấy đôi ủng đá', toast: 'Nhặt được: Đôi ủng đá', block: () => (beat('golem') ? '' : 'Con golem đứng ngay trên nó.'), line: ['Một chiếc mòn gót hơn chiếc kia. Như người hay đứng dồn về một chân.'] }),
    { id: 'bãi đá cũ', piece: 'bãi đá cũ', at: city(30, 154), when: early, solid: [[-3.4, -3.8, 1.9, 1.2, 1.2]] },
    { id: 'đài đổ', piece: 'đài đổ', at: city(0, 17.5), when: () => end('bóng') === 'RAISE', solid: [[0, 0, 4.6, 4.4, 0.6]], goal: false, r: 4.4, tip: 2, text: 'Nhìn cái đài', act: (c) => c.say([K, 'Ba đôi chân đá. Không ai dọn.']) },
    { id: 'hoa dưới chân tượng', piece: 'hoa dưới chân tượng', at: city(0, 20.8, { y: 0.02 }), when: () => end('bóng') === 'SMOOTH', goal: false, r: 1.8, tip: 0.6, text: 'Nhìn hoa dưới chân tượng', act: (c) => c.say([K, 'Hoa mới hái. Đều đặt ở bên trái. Bên phải để trống, không đứa nào biết vì sao.']) },
  ],
  wilds: [{ id: 'golem', at: (c) => c.city(30, 156), when: early, r: 9, aggro: 8, foes: [['golem', 0, 0, { boss: true, display_name: 'Golem canh bãi đá', max_hp: 460 }]], clear: (c) => c.h._toast('Golem canh bãi đá đã đổ') }],
};
const guard = (c) => c.scene(async () => {
  const k = at('bóng');
  if (end('bóng')) return tell(c, SO, end('bóng') === 'RAISE' ? 'Lính được lệnh không can. Tôi đã đứng đây, và không can.' : 'Yên rồi. Cũng lạ, tôi lại thấy thiếu tiếng đục.');
  if (k === 0) { await tell(c, SO, 'Mấy đêm nay có kẻ đục đá quanh đài Aelion. Tới nơi thì chẳng thấy ai.', 'Lính đi giày lính, nó nghe thấy từ xa. Ngươi thì không ai để ý.'); if (await c.ask('Đêm nay tôi nấp ở đây.', 'Tượng của các người, các người canh.') !== 0) return; step('bóng', 1); c.save(); }
  if (at('bóng') === 1) { if (!await till(c, 23, 'Nấp sau bồn hoa chờ tới khuya.')) return; return carve(c); }
  return tell(c, SO, 'Thợ tạc tượng à? Năm trăm năm tôi chưa thấy ông ta cười.');
});
const carve = async (c) => {
  await c.play(DAI(c), async (f) => {
    f.kael(-4.4, 5.2, 1, -0.6); f.shot([-1.6, 1.2, 3.6], { zoom: 0.9, look: 'night' }); await c.wait(1); const i = f.extra('faelar', 7.6, 5, { tint: GREY, dir: [-1, 0] }); await f.focus([2.4, 1.2, 3.4], 1.6, 0.8); await f.walk(i, 3, 3.5, 1.1); f.face(i, -0.6, -1);
    for (let n = 0; n < 3; n++) { f.sfx('stone', 0.3, 1.5); f.puff(2.5, 0.7, 2.6, [0.8, 0.82, 0.78], 3, 0.3); await c.wait(0.55); } const s = f.prop('bóng tượng', 0.4, 0.03, 4.4); await f.focus([0.4, 0.3, 4.2], 1.3, 0.56); await c.wait(1.8); void s;      // cái bóng có ba người
    await Promise.all([f.kaelWalk(0.4, 4.6, 1.3), f.focus([1.6, 1, 3.8], 1.2, 0.64)]); f.turn(1, -0.3); f.face(i, -1, 0.3); await c.say([K, 'Ông phá tượng à?'], [IT, 'Ta tạc nó. Ta đang đo lại chỗ trống bên cạnh.']); await c.wait(0.5); await c.say([IT, 'Lúc ta giao tượng, trên đài này có ba người.']); await f.focus([-0.8, 1.9, 1.4], 1.2, 0.62); await c.wait(1.4);
    f.face(i, 0, -1); await c.say([IT, 'Hội đồng bảo đục. Người thứ nhất thì ta hiểu, kẻ phản bội mà. Người thứ hai thì chẳng ai nhớ nổi mặt để bảo ta tạc đúng hay sai.'], [IT, 'Đá vụn đem lát đường. Bàn tay làm bậc qua suối. Áo choàng nằm úp trên lối ra cổng nam. Đôi ủng ở bãi đá cũ, ngoài cổng.']);
    if (count(...BITS)) { const b = f.prop('mảnh tượng xếp', 0.6, 0.02, 5.1); await f.focus([0.6, 0.5, 4.9], 0.9, 0.5); await c.say([IT, 'Cậu nhặt thứ đó lên làm gì? Năm trăm năm nay ai cũng giẫm lên nó.']); void b; }
  });
  step('bóng', 2); c.save();
};
const ithil = (c) => c.scene(async () => {
  if (end('bóng')) return tell(c, IT, ...(end('bóng') === 'RAISE' ? ['Ta vẫn nhớ đường đục. Chỉ là tay không nhớ nữa.'] : ['Cậu là ai? Mà ta đang làm gì ở đây nhỉ?', 'Chỗ này trống. Chắc xưa nay vẫn trống.']));
  if (count(...BITS) < 3) return tell(c, IT, has('ủng') || beat('golem') ? 'Còn thiếu. Xem dưới chân mình ấy, người ta lát đường bằng nó.' : 'Bãi đá cũ có con golem canh. Nó coi đá nào cũng là của nó.');
  if (!await till(c, 19, 'Chờ trời tối rồi hãy ghép.', 'Lát nữa tôi quay lại.')) return; await stone(c);
});
const stone = async (c) => {
  let i;
  await c.play(DAI(c), async (f) => {
    const w = f.take('ithil'); put(f, w, -2.5, 4.2, 0.2, -1); f.kael(0.6, 5, -0.6, -1); const p = f.prop('mảnh tượng xếp', -1, 0.02, 4.9); f.lamp(-1, 2, 4.6, 2.2, 7, [1, 0.8, 0.5]); f.shot([-0.8, 0.9, 4.2], { zoom: 0.74, look: 'night', instant: true }); await c.wait(1.2);
    for (let n = 0; n < 3; n++) { f.sfx('stone', 0.35, 1.2 + n * 0.1); f.puff(-1, 0.4, 4.6, [0.85, 0.87, 0.82], 5, 0.5); await c.wait(0.5); }
    await f.dark(() => { f.drop(p); f.prop('tượng bạn', -1.55, 0.02, 3.5).position.y += 0.05; put(f, w, -3, 4.5, 1, -0.5); f.kael(-0.1, 4.9, -0.8, -1); f.shot([-1.1, 1.5, 3.4], { zoom: 0.7, instant: true }); }); await c.wait(1.4); const s = pal(f, 2.2, 4.4, -1, -0.2);
    await f.focus([-0.5, 1.95, 3.4], 1.4, 0.42); await c.wait(1.6); await c.say([IT, 'Tay đặt trên vai. Ta đã quên là mình tạc nó đặt trên vai.']); await f.focus([-0.4, 1.3, 3.8], 0.9, 0.56); await f.kaelWalk(-0.42, 4.05, 0.8); f.turn(-0.3, -1); await c.wait(0.6); f.sfx('chime', 0.35, 0.7); f.riseMotes(-0.45, 1.5, 3.7, '#c8fff0', 8, 0.25); await f.focus([-0.45, 1.75, 3.6], 1, 0.36); await c.wait(1.7);      // tay Kael vừa khít bàn tay đá
    await f.focus([-1.8, 1.2, 4.1], 1, 0.5); f.face(w, 1, -0.2); await c.wait(1.8); f.face(w, 0, 1); await c.wait(0.8);      // Ithil thấy, và không hỏi
    if (s) { await f.focus([0.5, 1.2, 4], 0.8, 0.6); await f.walk(s, 0.5, 4.4, 0.8); f.face(s, -1, -0.3); await c.wait(1.1); f.face(s, -0.9, 0.2); await c.wait(1.5); f.face(s, 0.6, 1); await c.wait(0.8); }      // so bàn tay đá với tay Kael
    await c.say([IT, 'Dựng lại thì đêm nay xong. Để vậy thì mai ta mài nốt dấu chân.']); i = await c.ask('Dựng lại đi. Đủ ba người.', 'Để một mình Aelion thôi.');
    if (i === 0) await f.dark(() => { f.prop('tượng ba người', 0, 0, 0); f.props.find((m) => m.position.x < f.o.x - 1.4 && m.position.x > f.o.x - 1.7)?.removeFromParent(); put(f, w, 0.6, 5.2, 0, -1); f.kael(2, 5.4, -0.3, -1); if (s) s.hidden = true; f.shot([0, 2.2, 1.6], { zoom: 0.98, look: 'silver', instant: true }); });
    else await f.dark(() => { for (const m of f.props) if (Math.abs(m.position.x - f.o.x + 1.55) < 0.1) m.visible = false; f.prop('dấu chân trống', -1.6, 0.03, 4); put(f, w, -1.6, 4.5, 0, -1); f.kneel(w, true, { sfx: false }); f.kael(0.8, 5.2, -1, -0.4); if (s) s.hidden = true; f.shot([-1.3, 0.8, 4.2], { zoom: 0.56, instant: true }); });
    await c.wait(2.4);
  });
  await go(c, DAI(c), i === 0 ? 7 : 9, async (f) => {
    if (i === 0) {
      f.prop('tượng ba người', 0, 0, 0); const l = elves(f, [[-5.5, 5, 1, -0.5], [-4, 6, 0.6, -1], [4.2, 5.8, -0.6, -1], [5.6, 4.8, -1, -0.4], [-6.4, 3.4, 1, -0.2], [6.4, 3.3, -1, -0.2]]), w = f.take('ithil'); put(f, w, 0.4, 5.6, 0, -1); f.kael(-2.2, 7.4, 0.4, -1); f.shot([0, 1.6, 3], { zoom: 1.06, look: 'dawn', instant: true }); await c.wait(1.6); await Promise.all(l.map((a, n) => f.walk(a, (n % 2 ? 1 : -1) * (2.6 + (n >> 1) * 0.8), 3.7 + (n % 3) * 0.3, 1.5))); for (const a of l) f.face(a, 0, -1);
      for (let n = 0; n < 3; n++) { f.sfx('thud', 0.4, 0.7); f.shake(0.05, 0.25); await c.wait(0.45); } c.chains.stone(false); f.props.filter((m) => m.position.x === f.o.x && m.position.z === f.o.z).forEach((m) => { m.visible = false; }); f.prop('đài đổ', 0, 0, 0); f.sfx('thud', 1, 0.5); f.shake(0.2, 0.7); for (let n = 0; n < 7; n++) f.puff(-2.4 + n * 0.8, 0.7, 1.8, [0.85, 0.87, 0.82], 14, 1.6); await c.wait(1.8);
      await Promise.all([...l.slice(0, 2).map((a, n) => f.walk(a, 0.4 + (n ? 0.9 : -0.9), 5.4, 1.4)), f.focus([0.4, 1, 4.9], 1, 0.66)]); await Promise.all([f.walk(w, 0.4, 4.2, 0.7), ...l.slice(0, 2).map((a, n) => f.walk(a, 0.4 + (n ? 0.75 : -0.75), 4.3, 0.75))]); f.kneel(w); await c.wait(0.9); await f.dark(() => { for (const a of l) a.hidden = true; }, 0.9); f.sfx('stone', 0.7, 0.6); await f.focus([0.4, 0.7, 4.3], 1, 0.46); f.tremble(w, 1.6); await c.wait(2.4);      // họ bắt ông đặt tay lên đài đá
      await f.dark(null, 0.5); if (c.show) c.chains.stone(true);
    } else {
      const w = f.take('ithil'); put(f, w, -1.6, 4.6, 0, -1); f.kael(1.4, 5.4, -1, -0.4); const l = [['kid', 3.6, 6], ['girl', 4.4, 6.6]].map(([q, x, z]) => f.extra(q, x, z, { dir: [-1, -0.5], tint: [0.95, 1, 0.95] })), h = f.prop('bó hoa', 3.4, 0.45, 6); f.shot([0.4, 1, 4.6], { zoom: 0.8, look: 'dawn', instant: true }); const g = f.walk(l[0], -0.3, 4.1, 1.3); f.walk(l[1], 0.5, 4.5, 1.3); await c.anim(3.2, () => { h.position.x = l[0].x - 0.18; h.position.z = l[0].z + 0.1; }); await g; h.position.y = f.o.y + 0.04; f.face(l[0], 0, -1); f.kneel(l[0]); await c.wait(1.2); f.kneel(l[0], false, { sfx: false }); f.walk(l[0], 5.4, 6.6, 1.6); f.walk(l[1], 6.2, 7, 1.6);
      await f.focus([-0.8, 1.1, 4.8], 1.4, 0.54); f.face(w, 0.3, -1); await c.wait(1.1); f.face(w, 1, 0.4); await c.say([IT, 'Này cậu. Ta đang làm gì ở đây nhỉ?']); await f.focus([-1.6, 0.4, 4], 1.4, 0.4); await c.wait(1.8);
    }
  });
  close(c, 'bóng', i ? 'SMOOTH' : 'RAISE', 'Cái Bóng Bị Đục', 40);
};

// ============================================================ 2. Hai Chén Trà
const TEAS = {
  key: 'trà', name: 'Hai Chén Trà',
  steps: ['', 'Xách nước lên gác quán trà cho Lirael', () => (has('cuộn chỉ') ? 'Mang cuộn chỉ sương về gác quán trà' : 'Tìm cuộn chỉ sương trong hang nhện, dưới chân vách đá phía đông Sylvalen')],
  ends: { TIED: 'Aldwin ba mươi tuổi, mỗi sáng mang hai chén trà lên gác. Lirael dặn anh đừng mang gương lên.', BURNED: 'Aldwin tự tay ném cuộn chỉ vào lò. Lirael vẫn pha hai chén, ai ngồi vào ghế ấy cũng được gọi là Aldwin.' },
  cast: [
    { id: 'lirael', sheet: 'oriel', tint: GOLDEN, at: city(21.2, -30.6), face: [0.2, 1], when: () => early() && (at('trà') === 0 || end('trà') === 'BURNED'), fresh: () => true, goal: () => at('trà') === 0, act: (c) => shop(c), say: () => (end('trà') ? ['Trà xong rồi, Aldwin.'] : ['Hai chén. Một chén để đấy.', 'Trên gác toàn đồ cũ thôi.']) },
    { id: 'lirael_in', sheet: 'oriel', tint: GOLDEN, zone: 'elf_tea', at: [-0.5, -1.35], r: 2.6, face: [-1, -0.2], still: true, when: () => [1, 2].includes(at('trà')), goal: () => at('trà') === 1 || has('cuộn chỉ'), act: (c) => attic(c) },
    { id: 'lirael_bạc', sheet: 'oriel', tint: SNOW, zone: 'elf_tea', at: [2.5, -1.9], face: [0, -1], still: true, when: () => end('trà') === 'TIED', act: (c) => tell(c, LI, 'Cậu đừng nhìn. Anh ấy còn chưa nhìn.', 'Nói với anh ấy trà hôm nay ngon.') },
    { id: 'aldwin', sheet: 'oldman1', tint: [0.96, 0.95, 1], zone: 'elf_tea', at: [-2.55, -1.62], lift: 0.5, pose: 'lie', r: 2.2, still: true, when: () => at('trà') < 3, act: (c) => c.say([AL, at('trà') < 2 ? 'Ai đấy? Chân nặng thế này không phải Lirael.' : 'Cô ấy lại đứng ngoài cầu thang nghe tôi thở.']) },
    { id: 'aldwin_trẻ', sheet: 'farmer', tint: [1, 0.96, 0.92], at: city(21.2, -30.6), face: [0.2, 1], when: () => end('trà') === 'TIED', act: (c) => tell(c, AL, 'Cô ấy không cho tôi lên quá ba bậc thang cuối.', 'Tay tôi hết run rồi. Tôi bưng hai chén không sánh giọt nào.'), say: () => 'Hai chén. Mang lên ngay đây.' },
  ],
  things: [
    { id: 'bàn trà', piece: 'bàn trà ngoài', at: city(19, -29.6), when: early, solid: [[0, 0, 1, 0.7, 0.66]], goal: false, r: 1.8, tip: 1, text: () => (end('trà') === 'BURNED' ? 'Ngồi vào ghế trống' : 'Nhìn bàn trà'), act: (c) => c.say(...(end('trà') === 'BURNED' ? [[LI, 'Anh ngồi đi, Aldwin. Còn nóng.'], [K, '...Ừ.']] : [[K, 'Hai chén. Một chén nguội từ sáng.']])) },
    door('elf_tea', 23.5, -32.2, 'Lên gác quán trà', early, { act: (c) => up(c) }), exit('elf_tea', 0, 2.7),
    look('ảnh cưới', { zone: 'elf_tea', at: [-0.55, -2.5], r: 1.5, tip: 2, when: () => true, text: 'Nhìn bức ảnh cưới', lines: () => [end('trà') === 'TIED' ? 'Giờ thì người đàn ông trong ảnh giống hệt. Người đàn bà thì không.' : 'Ngày cưới, năm mươi năm trước. Ông ấy khác hẳn. Cô ấy thì y như bây giờ.'] }),
    { id: 'cửa elf_spider', at: city(134, -106), when: early, r: 3, text: 'Chui vào hang', goal: false, act: (c) => c.enter('elf_spider') }, { id: 'tơ nhện', piece: 'tơ nhện', at: city(134, -106), when: early }, exit('elf_spider', 0, 4.2),
    pick('cuộn chỉ', { piece: 'cuộn chỉ', zone: 'elf_spider', at: [3.1, -3], up: 0.05, tip: 0.7, text: 'Gỡ cuộn chỉ khỏi ổ trứng', toast: 'Nhặt được: Cuộn chỉ sương', block: () => (beat('nhện') ? '' : 'Con nhện mẹ chưa chịu bỏ ổ.'), line: ['Ấm như tay người.'] }),
  ],
  wilds: [{ id: 'nhện', zone: 'elf_spider', at: () => [0, 0], box: [4.9, 3.8], when: early, aggro: 9, foes: [['spider', 0.4, -2, { boss: true, display_name: 'Nhện Mẹ', max_hp: 320, dmg: 15, px: 0.055, tall: 2.5, speed: 2.7 }], ['spider', -2.6, -1], ['spider', 2.6, 0]], clear: (c) => c.h._toast('Hang nhện đã im') }],
};
const up = (c) => c.scene(async () => {
  if (at('trà') === 0) return c.say([K, has('nghe ho') ? 'Lại tiếng ho ấy. Không phải giọng Elf.' : 'Trên gác có người ho. Cửa cài.']).then(() => { got('nghe ho'); });
  if (end('trà') === 'BURNED') return c.say([K, 'Cầu thang phủ bụi. Cô ấy không lên đây nữa.']); await c.enter('elf_tea');
});
const shop = (c) => c.scene(async () => {
  if (end('trà')) return tell(c, LI, 'Anh về rồi à, Aldwin? Ngồi đi, em rót trà.');
  if (has('cuộn chỉ')) { await c.play(c.city(21.2, -30.6), async (f) => { const l = f.take('lirael'); put(f, l, 0, 0, 0.5, 1); f.kael(1, 1.5, -0.5, -1); f.shot([0.3, 1, 0.4], { zoom: 0.62 }); await c.wait(0.9); f.tremble(l, 0.8); f.sfx('slap', 0.5, 1.6); f.prop('chén vỡ', -0.1, 0.02, 0.5); await f.focus([-0.05, 0.3, 0.4], 0.6, 0.4); await c.wait(1.3); await f.focus([0.4, 1, 0.4], 0.8, 0.58); await c.say([LI, 'Thứ trong túi cậu... Cậu lấy ở đâu?'], [K, 'Trong hang nhện.'], [LI, 'Lên gác đi. Tôi kể cho cậu nghe cuộn chỉ ấy của ai.']); }); } else await c.say([LI, 'Cậu khoẻ tay thế kia, xách giùm tôi thùng nước lên gác. Chân tôi đau.'], [K, 'Chân cô vừa chạy ra chợ.'], [LI, 'Cậu cứ xách đi. Lên tới nơi thì đừng nói to.']);
  if (await c.ask('Đưa thùng nước đây.', 'Cô tự xách đi.') === 0) { step('trà', 1); c.save(); await c.enter('elf_tea'); }
});
const attic = (c) => c.scene(async () => {
  if (at('trà') === 1) {
    await c.play('elf_tea', async (f) => {
      const l = f.take('lirael_in'), a = f.take('aldwin'); a.lift = 0.5; a.setPose('lie', { loop: true, speed: 4.5 }); put(f, l, 0.3, -0.6, -1, -0.4); f.kael(1, 1.6, -1, -0.7); f.shot([-1, 1, -0.8], { zoom: 0.84, instant: true }); await c.wait(1); f.sfx('cloth', 0.6, 0.6); await f.focus([-2.5, 0.9, -1.5], 1.3, 0.5); await c.wait(1.3);
      await c.say([AL, 'Khách à? Cô bảo cậu ta là thợ xách nước chứ gì.'], [LI, 'Aldwin. Nằm yên.']); await f.focus([-0.55, 1.75, -2.9], 1.5, 0.42); await c.wait(2); await f.focus([-1, 1.05, -0.9], 1.2, 0.62); f.face(l, -1, -0.3);      // ảnh cưới: cô vẫn y như thế
      await c.say([AL, 'Hồi mới cưới, người ta tưởng tôi là anh cô ấy. Rồi tưởng là cha. Giờ thì tôi không xuống nhà nữa.']); const g = f.prop('hai chén', 0.66, 0.62, -1.5); await f.walk(l, 0.6, -0.75, 0.8); f.face(l, 0, -1); await c.wait(0.9); f.drop(g); const q = f.prop('hai chén', -1.5, 0.5, -1.35); await f.walk(l, -1.05, -0.85, 0.8); f.face(l, -1, -0.5); await c.wait(1.4); void q; await f.walk(l, 0.7, 0.9, 1); f.face(l, 0.3, 0.8); await f.focus([0.9, 1, 0.9], 1, 0.56);
      await c.say([LI, 'Anh ấy không qua nổi mùa xuân.'], [LI, 'Đức vua dệt sương bằng tuổi thọ của mình. Có một cuộn chỉ bị nhện tha đi, vào hang dưới chân vách đá phía đông.']); if (has('cuộn chỉ')) await c.say([K, 'Cuộn này.'], [LI, 'Cậu cầm chắc nhé. Trong đó là ba mươi năm của một người.']);
    });
    step('trà', 2); c.save(); if (!has('cuộn chỉ')) return;
  }
  if (!has('cuộn chỉ')) return tell(c, LI, 'Vách đá phía đông, ngoài thành. Tơ giăng trắng cửa hang.'); await thread(c);
});
const thread = async (c) => {
  let i;
  await c.play('elf_tea', async (f) => {
    const l = f.take('lirael_in'), a = f.take('aldwin'); a.lift = 0.5; a.setPose('lie', { loop: true, speed: 4.5 }); put(f, l, -1.2, -0.7, -1, -0.6); f.kael(0.3, -0.1, -1, -0.5); const t = f.prop('cuộn chỉ', -0.75, 0.62, -0.25); f.shot([-1.5, 1, -0.9], { zoom: 0.62, look: 'night', instant: true }); await c.wait(1.1); f.lamp(-0.8, 1, -0.3, 1.6, 3, [1, 0.94, 0.8]); await c.say([LI, 'Một đầu buộc vào tay tôi. Đầu kia cậu buộc vào tay anh ấy.']);
    f.sfx('chime', 0.3, 0.8); f.riseMotes(-1.2, 1, -0.6, '#ffe7a6', 8, 0.3); await f.focus([-2.4, 0.9, -1.4], 1.2, 0.42); await c.wait(1.6); await c.say([LI, 'Anh ấy đang ngủ. Buộc đi, trước khi tôi nghĩ kỹ.']); await f.focus([-1, 1, -0.7], 0.8, 0.58); i = await c.ask('Buộc đi.', 'Ông ấy chưa đồng ý.');
    if (i === 0) {
      await f.kaelWalk(-1.5, -0.35, 0.8); f.turn(-1, -0.7); f.drop(t); f.sfx('chime', 0.6, 0.6); f.riseMotes(-2.5, 0.8, -1.5, '#ffe7a6', 26, 0.8); f.look('memoryWarm'); await f.focus([-2.3, 1, -1.2], 1, 0.5); await c.wait(1.4); f.flash([1, 0.95, 0.8], 0.6, 1.2); a.hidden = true; const y = f.extra('farmer', -1.9, -0.55, { dir: [0.4, 1], tint: [1, 0.96, 0.92] }); l.hidden = true; const s = f.extra('oriel', -0.4, -1, { tint: SNOW, dir: [-1, 0.1] }); f.kael(0.9, 0.9, -1, -0.5); await c.wait(1.2); f.face(y, 1, 0.1); await f.focus([-1, 1.05, -0.7], 1, 0.5); await c.wait(1.2); f.face(s, 0.3, -1); await c.wait(0.8); await c.say([AL, 'Lirael?'], [LI, 'Xuống nhà đi anh. Đun nước giúp em.']);
      await Promise.all([f.walk(y, 0.4, 2.7, 1.4), f.focus([0, 1, 0.9], 1.6, 0.74)]); y.hidden = true; await f.focus([-0.4, 1.05, -0.9], 1.2, 0.46); f.kneel(s); await c.wait(2);      // tóc cô bạc trong một đêm
    } else {
      await c.wait(0.8); a.setPose(null); a.lift = 0; put(f, a, -1.9, -0.6, 1, 0.1); f.sfx('cloth'); await f.focus([-1.1, 1, -0.5], 0.9, 0.52); await c.wait(1); await c.say([AL, 'Cái gì đấy, Lirael?']); await c.wait(0.8); f.tremble(l, 1.2); await f.walk(a, -1.05, -0.2, 0.6); f.drop(t); const h = f.prop('cuộn chỉ', -0.8, 0.7, -0.1), w = f.walk(a, 3.1, -1.35, 0.7); f.kael(0.3, 1.3, 0.8, -0.8); f.focus([2.2, 1, -1.2], 3, 0.56); await c.anim(6.2, () => { h.position.x = a.x + 0.2; h.position.z = a.z + 0.14; }); await w; f.face(a, 0.5, -1); await c.wait(0.9);
      await c.say([AL, 'Ba mươi năm của ai thì người ấy sống. Tôi sống phần tôi rồi.']); await f.throwObj(h, [3.3, 0.8, -1.5], [3.5, 0.35, -2.1], 0.3, 0.5, 3); f.drop(h); f.sfx('ember', 0.8); f.lamp(3.4, 0.9, -1.8, 3, 6, [1, 0.8, 0.4]); f.riseMotes(3.4, 0.7, -1.9, '#ffe7a6', 20, 0.4); await c.wait(1.2); await f.walk(l, 2.2, -0.8, 1.2); f.face(l, 1, -0.4); f.kneel(l); await c.wait(1.8);
    }
  });
  await go(c, c.city(20.6, -30), i === 0 ? 7 : 8, async (f) => {
    f.kael(-3.2, 2.4, 1, -0.6); if (i === 0) { const y = f.extra('farmer', -0.6, 0.9, { tint: [1, 0.96, 0.92], dir: [-0.6, -1] }), t = f.prop('hai chén', -0.3, 0.9, 1.15); f.shot([0.4, 1, 0.4], { zoom: 0.72, look: 'dawn', instant: true }); await c.wait(1.4); f.face(y, 1, -0.4); f.focus([2, 1, -0.9], 3, 0.72); const w = f.walk(y, 2.7, -1.5, 1); await c.anim(3.6, () => { t.position.x = y.x + 0.25; t.position.z = y.z + 0.12; }); await w; f.face(y, 0, -1); await c.say([AL, 'Trà đây em. Sao trên ấy tối thế? Để anh mang cái gương lên cho sáng.'], [LI, 'Đừng. Để ngoài cửa cho em.']); t.position.set(f.o.x + 2.9, f.o.y + 0.04, f.o.z - 1.35); await c.wait(1); await f.walk(y, 0.9, 0.8, 0.8); f.face(y, 0.8, -1); await c.wait(1.8); } else { const l = f.take('lirael'); put(f, l, -0.9, -0.5, 0, 1); f.shot([-1.2, 0.95, 0.4], { zoom: 0.66, look: 'dusk', instant: true }); await c.wait(1.2); f.face(l, -1, 0.5); await f.nod(l); await c.wait(0.6); await f.kaelWalk(-2.5, 1.1, 0.9); f.turn(1, -0.3); await c.wait(0.5); f.face(l, -1, 0.4); await c.say([LI, 'Anh ngồi đi, Aldwin. Còn nóng.']); await f.focus([-1.6, 0.75, 0.4], 1.2, 0.42); await c.wait(2.2); }
  });
  close(c, 'trà', i ? 'BURNED' : 'TIED', 'Hai Chén Trà', 40);
};

// ============================================================ 3. Trang Bị Cạo
const SCRAPS = ['vụn 1', 'vụn 2', 'vụn 3'], LIB = 'elf_library', dark = (c) => !!c.h._is_night;
const PAGE = {
  key: 'sách', name: 'Trang Bị Cạo',
  steps: ['', () => (beat('bóng mực') ? 'Nói chuyện với Thalion trong Thư Viện Rễ Già' : 'Đêm xuống, thức canh Thư Viện Rễ Già cùng Thalion'), () => (count(...SCRAPS) < 3 ? `Nhặt vụn giấy cạo ở ba chỗ: máng nước sau thư viện, lò sưởi của hội đồng, tổ chim ở Đền Trăng (${count(...SCRAPS)}/3)` : 'Mang vụn giấy về cho Thalion ghép lại'), 'Đêm xuống, vào Thư Viện Rễ Già tìm người cạo sách'],
  ends: { HANG: 'Trang nhật ký treo ở cổng bắc. Maelor ngồi trước cổng, không ai mở cho ông. Nhiều lính trẻ bỏ lại lá bạc.', SCRAPED: 'Không còn chữ nào. Đêm đêm lũ trẻ ngủ mà tay gõ ba tiếng xuống sàn.' },
  cast: [
    { id: 'thalion', sheet: 'aelion', tint: THA, at: city(-47.8, -72.2), face: [0.3, 1], when: early, fresh: () => at('sách') === 0, goal: () => at('sách') < 2 || (at('sách') === 2 && count(...SCRAPS) === 3), act: (c) => thalion(c), say: () => (end('sách') ? null : ['Sáng nay lại trắng thêm một trang.', 'Mực không tự bay đi được.']) },
    { id: 'thalion_in', sheet: 'aelion', tint: THA, zone: LIB, at: [-2.2, 1.5], face: [1, -0.3], when: () => at('sách') === 1, goal: () => beat('bóng mực'), act: (c) => thalion(c) },
    { id: 'maelor đêm', sheet: 'maelor', zone: LIB, at: [1.3, -0.7], r: 3, face: [-0.8, -0.6], still: true, when: (c) => at('sách') === 3 && dark(c), goal: () => true, act: (c) => knife(c) },
    { id: 'maelor cổng', sheet: 'maelor', at: city(3.8, -125.6), pose: 'kneel', face: [-0.5, -1], still: true, when: () => end('sách') === 'HANG', act: (c) => tell(c, MA, 'Ta gõ rồi. Ba lần mỗi ngày. Ta đang đếm.', 'Đứa bé nhất trong bọn họ đi chân đất. Ta nhớ, vì ta đã nhìn qua khe cổng.') },
  ],
  things: [
    { id: 'máng nước', piece: 'máng nước', at: city(-47, -100.5), when: early, solid: [[0, 0, 1.8, 0.5, 0.5]] }, { id: 'lò hội đồng', piece: 'lò hội đồng', at: city(36.2, 21.4, { y: 0.16 }), when: early, solid: [[0, 0, 0.8, 0.8, 0.7]] }, { id: 'tổ chim', piece: 'tổ chim', at: city(-18.4, -64.4), when: early },
    pick('vụn 1', { piece: 'vụn giấy', at: city(-46.2, -99.8, { y: 0.02 }), tip: 0.6, text: 'Vớt vụn giấy ở máng nước', toast: () => `Vụn giấy cạo ${count(...SCRAPS)}/3`, line: ['Chữ bị nước ăn mất nửa. Còn "trẻ con".'] }),
    pick('vụn 2', { piece: 'vụn giấy', at: city(36.2, 22.3, { y: 0.19 }), tip: 0.9, text: 'Bới tro lò sưởi', toast: () => `Vụn giấy cạo ${count(...SCRAPS)}/3`, line: ['Ai đó đốt vội, cháy không hết. Còn "sang ngày thứ tư".'] }),
    pick('vụn 3', { piece: 'vụn giấy', at: city(-18.4, -63.9, { y: 0.02 }), tip: 1, text: 'Gỡ giấy trong tổ chim', toast: () => `Vụn giấy cạo ${count(...SCRAPS)}/3`, line: ['Chim lót tổ bằng một cái tên. Maelor.'] }),
    look('vũng mực khô', { zone: LIB, piece: 'vũng mực', at: [-1.6, 0.9], up: 0.01, r: 1.6, tip: 0.5, when: () => beat('bóng mực') && !end('sách'), text: 'Nhìn vết mực trên sàn', lines: 'Mực còn ướt. Có dấu chân đi ra khỏi kệ sách.' }),
    look('trang treo', { piece: 'trang treo cổng', at: city(-4.2, -123.6), when: () => end('sách') === 'HANG', r: 2.2, tip: 2, text: 'Đọc trang nhật ký cổng bắc', lines: () => ['Người Lùn tới cổng, có trẻ con. Cổng đóng. Gõ ba ngày. Sang ngày thứ tư thì không gõ nữa.'] }), { id: 'lá bạc tháo ra', piece: 'lá bạc tháo ra', at: city(-2.6, -122.6, { y: 0.01 }), when: () => end('sách') === 'HANG', goal: false, r: 1.6, tip: 0.5, text: 'Nhìn đống lá bạc', act: (c) => c.say([K, 'Lá bạc trên áo lính. Mười lăm chiếc, chưa kể những chiếc gió cuốn đi.']) },
  ],
  wilds: [{ id: 'bóng mực', zone: LIB, at: () => [0, 0], box: [4.4, 3], when: (c) => early() && dark(c), aggro: 9, foes: [['ghost', -2.6, -1.6], ['ghost', 2.8, -1.4], ['ghost', 0.2, 0.8], ['ghost', -3.4, 0.8]].map(([k, x, z]) => [k, x, z, { display_name: 'Bóng Mực', max_hp: 62, glow: false, dye: INK }]), clear: (c) => c.h._toast('Những cái bóng tan thành vũng mực') }],
};
const thalion = (c) => c.scene(async () => {
  const k = at('sách');
  if (end('sách')) return tell(c, TH, ...(end('sách') === 'HANG' ? ['Hai đứa bạn tôi đã trả lại lá bạc. Chúng hỏi tôi đọc sớm hơn thì có khác không.'] : ['Đêm qua tôi lại mơ. Ba tiếng. Rồi im.', 'Tôi chép lại cả quyển rồi. Trang ấy tôi để trắng, và tay tôi không chịu lật qua.']));
  if (k === 0) {
    await c.say([TH, 'Sách của thư viện cứ sáng ra là trắng thêm một trang. Bà Oriel bảo tại ẩm.'], ...(beat('bóng mực') ? [[TH, 'Mà sáng nay thì khác. Trên sàn đầy mực khô, như có người đánh nhau với nó.'], [K, 'Nó đánh trước.']] : [[TH, 'Đêm nay tôi thức canh. Cậu thức cùng tôi nhé? Tôi... không quen ở một mình với sách.']])); if (await c.ask('Tôi thức cùng.', 'Ngủ đi. Giấy thì có gì mà canh.') !== 0) return; step('sách', 1); c.save();
  }
  if (at('sách') === 1) {
    if (!beat('bóng mực')) { if (!await till(c, 23.5, 'Ngồi đây chờ tới nửa đêm.')) return; if (c.h._cur_zone !== LIB) await c.enter(LIB); return rise(c); }
    await found(c); return;
  }
  if (k === 2) return count(...SCRAPS) < 3 ? tell(c, TH, count(...SCRAPS) ? 'Mép này khớp mép kia. Còn thiếu.' : 'Người ta cạo xong phải vứt đi đâu đó. Nước, lửa, hoặc gió.') : join(c);
  return tell(c, TH, 'Đêm nào người ấy cũng tới. Tôi biết tiếng gậy. Tôi không dám vào.');
});
const rise = async (c) => {
  await c.play(LIB, async (f) => {
    const t = f.take('thalion_in'); put(f, t, -2.6, 1.9, 1, -0.5); f.kael(-1.4, 2.5, 0.6, -1); f.shot([-1.2, 1, 1], { zoom: 0.84, look: 'night', instant: true }); await c.wait(1.2); await f.focus([2.4, 1.2, -2.6], 1.5, 0.6); f.sfx('paper', 0.35, 0.7); const p = f.prop('vũng mực', 2.4, 0.01, -2.4); p.scale.setScalar(0.1); await c.anim(1.5, (u) => p.scale.setScalar(0.1 + u)); const g = f.extra('ghost', 2.4, -2, { tint: INK, alpha: 0 }); await f.fade(g, 1, 1); await c.wait(0.5);
    const q = f.prop('vũng mực', -2.8, 0.01, -1.8), h = f.extra('ghost', -2.8, -1.5, { tint: INK, alpha: 0 }); await f.focus([-1.4, 1, -0.6], 1, 0.82); await f.fade(h, 1, 0.8); void q; f.tremble(t, 1); await Promise.all([f.walk(g, 1, -0.3, 1), f.walk(h, -1.8, -0.2, 1)]); await c.say([TH, 'Chữ... chữ đang đi.']);
  });
};
const found = (c) => c.play(c.h._cur_zone === LIB ? LIB : c.city(-47.8, -72.2), async (f) => {
  const inn = f.zone === LIB, t = f.take(inn ? 'thalion_in' : 'thalion'); put(f, t, -0.5, inn ? 0.8 : 0, 1, 0.4); f.kael(1, inn ? 1.6 : 0.8, -1, -0.5); const p = f.prop('vụn giấy', 0.2, 0.02, inn ? 1.2 : 0.5); f.shot([0.2, 0.9, inn ? 1 : 0.4], { zoom: 0.62 }); await c.wait(1); f.kneel(t); await f.focus([0.2, 0.25, inn ? 1.1 : 0.4], 1, 0.38); await c.wait(1.5); void p; f.kneel(t, false); f.face(t, 1, 0.3); await f.focus([0.2, 1, inn ? 1 : 0.4], 0.8, 0.56);
  await c.say([TH, 'Vụn giấy. Với một sợi tóc bạc, dài thế này.'], [TH, 'Chữ không tự đi. Có người cạo nó, mà chữ bị cạo thì không chịu nằm yên.'], ...(count(...SCRAPS) ? [[K, 'Loại giấy này tôi nhặt được rồi.']] : [[TH, 'Cạo xong thì phải vứt đi đâu đó. Nước, lửa, hoặc gió. Cậu tìm giúp tôi.']]));
}).then(() => { step('sách', 2); c.save(); });
const join = async (c) => {
  await c.play(c.city(-47.8, -72.2), async (f) => {
    const t = f.take('thalion'); put(f, t, 0, 0, 0.3, 1); f.kael(1.3, 1, -1, -0.4); f.shot([0.4, 1, 0.5], { zoom: 0.66 }); await c.wait(0.8); for (let n = 0; n < 3; n++) { f.sfx('cloth', 0.5, 1.4 + n * 0.1); const v = f.prop('vụn giấy', -0.2 + n * 0.25, 0.03, 0.9); await c.wait(0.4); void v; } await f.dark(() => { f.prop('trang nhật ký', 0.1, 0.04, 1.05); f.kneel(t, true, { sfx: false }); f.shot([0.1, 0.2, 0.85], { zoom: 0.3, instant: true }); }); await c.wait(3.4);
    await c.say([TH, 'Nhật ký cổng bắc. Mùa đông năm Người Lùn mất nhà.'], [TH, 'Người Lùn tới cổng, có trẻ con. Cổng đóng. Gõ ba ngày. Sang ngày thứ tư thì không gõ nữa.']); await f.focus([0.3, 1, 0.5], 1, 0.56); f.kneel(t, false); f.face(t, 0, 1); await c.wait(0.8); await c.say([TH, 'Người ra lệnh: Maelor. Tóc bạc. Đêm nào tôi cũng nghe tiếng gậy.']);
  });
  step('sách', 3); c.save();
};
const knife = (c) => c.scene(async () => {
  let i;
  await c.play(LIB, async (f) => {
    const m = f.take('maelor đêm'); put(f, m, 1.5, -1.2, -1, -0.5); f.kael(-0.6, 1.6, 0.7, -1); f.shot([0.9, 1.1, -1.2], { zoom: 0.54, look: 'night', instant: true }); for (let n = 0; n < 3; n++) { f.sfx('paper', 0.25, 1.9); f.puff(0.7, 1, -1.9, [0.9, 0.86, 0.72], 3, 0.25); await c.wait(0.55); } await f.focus([0.5, 1, 0], 1.2, 0.72); f.sfx('step', 0.3); await c.wait(0.5); f.face(m, -0.9, 0.7);
    await c.say([K, 'Đức vua bảo đóng cổng.'], [MA, 'Đúng. Ngài bảo đóng cổng.'], [MA, 'Nhưng người gác có hỏi thêm một câu: "Còn bọn trẻ thì sao?"']); await c.wait(0.8); await f.focus([1.4, 1.2, -1.1], 0.9, 0.48); f.tremble(m, 1); await c.say([MA, 'Ta trả lời thay ngài. Tới giờ ngài vẫn chưa biết có câu hỏi ấy.']); await f.focus([0.6, 1, -0.1], 0.8, 0.66);
    i = await c.ask('Treo nó lên cổng bắc. Ai đi qua cũng phải đọc.', 'Cạo nốt đi.');
    if (i === 0) { await f.walk(m, 0.9, 0.6, 1.2); f.face(m, -0.7, 0.6); await c.say([MA, 'Cái thành này còn đứng được là nhờ không ai biết. Bỏ trang giấy xuống.']); }
    else { f.face(m, -1, -0.5); await f.focus([1.1, 1, -1.5], 0.9, 0.46); for (let n = 0; n < 4; n++) { f.sfx('paper', 0.25, 1.9); f.puff(0.7, 1, -1.9, [0.9, 0.86, 0.72], 4, 0.3); await c.wait(0.5); } await c.wait(0.4); await f.nod(m); await c.say([MA, 'Xong.']); await c.wait(1.2); }
  });
  if (i === 0) {
    put({ o: c.h.ZONE_OFFSETS[LIB], face: () => {} }, c.who('maelor đêm'), 0.9, 0.6); if (!await c.duel('maelor đêm', { name: 'Maelor', hp: 150, dmg: 12, speed: 2.5, toast: 'Maelor cầm gậy chặn cửa!' })) return; await tell(c, MA, 'Đi đi. Ta già rồi, mà cái cổng thì vẫn ở đó.');
    await go(c, c.city(-3, -123.6), 7, async (f) => {
      c.who('maelor cổng').hidden = true; const p = f.prop('trang treo cổng', -1.2, 0, 0); f.kael(0.2, 1.3, -0.8, -1); f.shot([-0.6, 1.2, 0.4], { zoom: 0.72, look: 'dawn', instant: true }); f.sfx('thud', 0.5, 1.4); await c.wait(0.4); f.sfx('thud', 0.5, 1.5); await f.focus([-1.2, 1.5, 0], 1.2, 0.4); await c.wait(2); void p; const l = elves(f, [[7, 1.4, -1, 0], [8, 2.2, -1, 0], [9, 1.2, -1, 0], [10, 2, -1, 0]]); await f.kaelWalk(-3.4, 2, 1.4); f.turn(1, -0.2); await f.focus([0.4, 1, 0.8], 1, 0.86);
      await Promise.all(l.map((a, n) => f.walk(a, -0.4 + n * 0.85, 1 + (n % 2) * 0.55, 2))); for (const a of l) f.face(a, -0.8, -0.8); await c.wait(1.6); f.face(l[0], 0, 1); f.sfx('stone', 0.35, 1.7); f.prop('lá bạc tháo ra', 0.3, 0.02, 1.9); await f.nod(l[0]); f.walk(l[0], 7, 1.8, 1.3); await c.wait(0.6); f.face(l[1], 0, 1); f.sfx('stone', 0.35, 1.8); await f.nod(l[1]); f.walk(l[1], 8, 2.6, 1.3); await f.focus([0.4, 0.3, 1.7], 1.2, 0.44); await c.wait(1.4);
      await f.dark(() => { for (const a of l) a.hidden = true; f.look('dusk', true); const m = f.extra('maelor', 6.6, -2, { dir: [-0.5, -1], kneel: true }); f.shot([5.6, 1, -1.9], { zoom: 0.74, instant: true }); f.kael(-3.4, 2, 1, -0.8); void m; }); for (let n = 0; n < 3; n++) { f.sfx('thud', 0.5, 0.9); await c.wait(0.6); } await c.wait(1.6);      // giờ thì ông gõ cổng
    });
  } else await go3(c);
  close(c, 'sách', i ? 'SCRAPED' : 'HANG', 'Trang Bị Cạo', 40);
});
/** Đêm sau: Thalion ngủ gục, rồi tới lũ trẻ ngủ ở góc đọc sách. Tay chúng gõ ba tiếng. */
const go3 = async (c) => {
  await c.black(() => clock(c, 23));
  await c.play(LIB, async (f) => {
    c.who('maelor đêm').hidden = true; const t = f.extra('aelion', -1.5, 1.2, { tint: THA, dir: [1, 0.2], down: true, breathe: true }), l = [['kid', 0.8, 1.5], ['girl', 2.1, 1.1], ['boy2', 1.6, 2.2]].map(([q, x, z]) => f.extra(q, x, z, { tint: [0.94, 1, 0.95], down: true, breathe: true, dir: [-1, 0.2] })); f.kael(-3.8, 3, 1, -0.6); f.shot([-1.5, 0.5, 1.2], { zoom: 0.52, look: 'night', instant: true });
    const tap = async (a) => { for (let n = 0; n < 3; n++) { f.sfx('thud', 0.45, 1.5); f.puff(a.x - f.o.x + 0.3, 0.06, a.z - f.o.z + 0.15, [0.6, 0.55, 0.45], 2, 0.2); await c.wait(0.42); } }; await c.wait(1.2); await tap(t); await c.wait(0.7); await f.focus([1.5, 0.5, 1.5], 1.4, 0.58); await c.wait(0.8); await tap(l[0]); await c.wait(0.5); await tap(l[1]); await c.wait(0.3); await Promise.all(l.map(tap)); await c.wait(1.6);
  });
  await c.leave(c.city(-45.5, -74.8), 'Sylvalen');
};

// ============================================================ 4. Con Lợn Già
const BO = [204, 8];
const BOAR = {
  key: 'lợn', name: 'Con Lợn Già',
  steps: ['', 'Theo Haleth xem hàng cây gãy trong rừng phía đông', 'Tìm con lợn già ở cuối vòng dấu chân, phía đông hàng cây gãy', 'Nói chuyện với Haleth bên con lợn già'],
  ends: { PULLED: 'Mảnh sắt tan vào tay Kael. Con lợn đứng dậy, vẫn nhớ đau, và đêm ấy húc sập nhà của anh trai Haleth.', KILLED: 'Khu rừng phía đông hết mùi sắt. Chim bỏ đi. Lũ trẻ cạo hình vẽ trên vách.' },
  cast: [
    { id: 'haleth', sheet: 'aelion', tint: HAL, at: city(124, 8), face: [1, 0.2], when: () => early() && !(beat('lợn già') && !end('lợn')) && at('lợn') !== 3, fresh: () => at('lợn') === 0, goal: () => at('lợn') === 0, act: (c) => haleth(c), say: () => (end('lợn') ? null : ['Dấu này bằng cái mâm.', 'Nó đi vòng tròn. Cả đêm.']) },
    { id: 'haleth_rừng', sheet: 'aelion', tint: HAL, at: city(BO[0] - 2.6, BO[1] + 2), face: [1, -0.6], pose: 'kneel', still: true, when: () => early() && beat('lợn già') && !end('lợn'), fresh: () => at('lợn') === 0, goal: () => true, act: (c) => iron(c) },
    { id: 'trẻ vẽ lợn', sheet: 'kid', tint: [0.94, 1, 0.94], at: city(-69, -15.4), face: [0, -1], when: early, act: (c) => tell(c, KID, end('lợn') === 'KILLED' ? 'Em cạo đi rồi. Nhìn nó cứ như nó nhìn lại.' : end('lợn') === 'PULLED' ? 'Nó giận ai thế chú? Nó chưa bao giờ giận.' : 'Nó to hơn cả cây! Bà em bảo hồi bà bé nó cũng to thế.') },
  ],
  things: [
    { id: 'hàng cây gãy', piece: 'hàng cây gãy', at: city(177, 2), when: early, solid: [[-4, -1.6, 0.8, 0.8, 1.2], [-1.4, 0.4, 0.8, 0.8, 1.2], [1.6, -1, 0.8, 0.8, 1.2], [4.2, 0.6, 0.8, 0.8, 1.2]], r: 3.4, tip: 1.6, goal: false, giver: true, wants: () => at('lợn') === 1, fresh: () => false, text: 'Xem hàng cây gãy', act: (c) => trees(c) },
    { id: 'dấu chân vòng', piece: 'dấu chân vòng', at: city(BO[0], BO[1], { y: 0.01 }), when: () => early() && !end('lợn') },
    { id: 'lợn già quỵ', piece: 'lợn già quỵ', at: city(...BO), when: () => early() && beat('lợn già') && !end('lợn'), solid: [[0, 0, 2.4, 0.9, 1.4]] },
    { id: 'vách vẽ lợn', piece: 'vách vẽ lợn', at: city(-69, -17), when: () => early() && end('lợn') !== 'KILLED', solid: [[0, 0, 2.2, 0.3, 1.5]] }, { id: 'vách đã cạo', piece: 'vách đã cạo', at: city(-69, -17), when: () => end('lợn') === 'KILLED', solid: [[0, 0, 2.2, 0.3, 1.5]] },
    { id: 'nhà sập', piece: 'nhà sập', at: city(-76, -11), when: () => end('lợn') === 'PULLED', solid: [[0, 0, 4.2, 2, 1]], goal: false, r: 3, tip: 1.6, text: 'Nhìn căn nhà sập', act: (c) => c.say([K, 'Nhà của anh trai Haleth. Cái nỏ vẫn treo trên vách, chưa kịp với tới.']) },
  ],
  wilds: [{ id: 'lợn già', at: (c) => c.city(...BO), when: early, r: 11, aggro: 9, foes: [['boar', 0, 0, { boss: true, display_name: 'Con Lợn Già', max_hp: 430, dmg: 20, px: 0.058, tall: 2.9, speed: 2.9, hit: { kind: 'húc', range: 9, pace: 12, r: 1.5 } }]], clear: (c) => { if (at('lợn') === 2 || at('lợn') === 1) step('lợn', 3); c.save(); c.h._toast('Con lợn già quỵ xuống, còn thở'); } }],
};
const haleth = (c) => c.scene(async () => {
  const k = at('lợn');
  if (end('lợn')) return tell(c, HA, ...(end('lợn') === 'PULLED' ? ['Anh tôi dặn đừng bao giờ bắn nó. Anh ấy giữ lời tới cùng.', 'Nhựa cây trong lại rồi. Cậu nhìn mà xem. Tôi thì chưa nhìn được.'] : ['Sáng nay không có con chim nào. Tôi đi dò dấu mà không biết dò cái gì.']));
  if (k === 0) { await tell(c, HA, 'Ngoài kia có hàng cây bị húc gãy. Ba trăm năm nay nó chưa từng đụng vào một cái cây.', 'Tôi muốn người khác nhìn cùng tôi. Kẻo tôi lại nhìn bằng bụng.'); if (await c.ask('Dẫn tôi ra xem.', 'Lợn thì có gì mà xem.') !== 0) return; step('lợn', 1); c.save(); return tell(c, HA, 'Đi thẳng về phía đông. Cậu sẽ ngửi thấy trước khi nhìn thấy.'); }
  return tell(c, HA, k === 1 ? 'Hàng cây ở phía đông, ngay sau bãi cỏ.' : 'Đừng đánh nếu nó chưa quay lại nhìn cậu.');
});
const trees = (c) => c.scene(async () => {
  if (at('lợn') !== 1) return c.say([K, end('lợn') === 'PULLED' ? 'Nhựa trong lại rồi.' : end('lợn') ? 'Nhựa khô rồi, đen cứng như sắt.' : 'Thân cây to bằng người ôm. Gãy ngang. Nhựa chảy ra đen.']);
  await c.play(c.city(177, 2), async (f) => {
    const h = f.extra('aelion', -2.6, 2.6, { tint: HAL, dir: [1, -0.6] }); f.kael(-0.6, 3, 0.2, -1); f.shot([0, 1, 1], { zoom: 0.94 }); await c.wait(1.2); await f.walk(h, -1.2, 1.9, 1.3); f.face(h, 0, -1); f.kneel(h); await f.focus([-1.3, 0.5, 1], 1.2, 0.46); await c.wait(1.6); await c.say([HA, 'Nhựa đen. Cây nào nó húc cũng chảy ra thế này.']); f.kneel(h, false); await f.focus([1, 0.9, 2.2], 1.2, 0.8); f.face(h, 1, 0.2); await c.say([HA, 'Dấu chân đi vòng tròn mãi một chỗ. Nó không đi kiếm ăn.'], [HA, 'Nó đang đau.']); await c.wait(0.6);
  });
  step('lợn', beat('lợn già') ? 3 : 2); c.save();
});
const iron = (c) => c.scene(async () => {
  let i; const P = (q) => q.city(...BO), early0 = at('lợn') === 0;
  await c.play(P(c), async (f) => {
    const h = f.take('haleth_rừng'); put(f, h, -1.9, 1.5, 1, -0.6); h.setPose('kneel', { loop: true, speed: 9 }); f.kael(1.4, 2.4, -0.6, -1); f.shot([-0.3, 0.9, 0.7], { zoom: 0.78, look: 'dusk' }); await c.wait(1.3); if (early0) await c.say([HA, 'Ai đánh nó?'], [K, 'Tôi. Nó lao vào tôi trước.'], [HA, 'Ba trăm năm nó chưa húc ai. Cậu có hỏi vì sao không?']); await f.focus([0.1, 1.5, 0.3], 1.2, 0.4); const m = f.prop('mảnh sắt', 0.1, 1.55, 0.35); m.rotation.z = 0.7; await c.wait(1.6);
    await c.say([HA, 'Hắc Thiết. Cắm giữa bờm.'], [HA, 'Đầu kia quấn vải cho khỏi đứt tay. Tên lạc thì không ai quấn vải.']); got('mẩu lợn'); await f.focus([0.3, 1, 0.9], 1, 0.6); await c.say([HA, 'Có người đứng sát bên nó mà cắm vào. Nó để cho đứng.']); await f.kaelWalk(0.7, 1.5, 0.9); f.turn(-0.6, -1); f.tremble(f.kaelStand, 1.2); f.sfx('paper', 0.4, 0.6); f.puff(0.4, 1.3, 0.9, [0.4, 0.25, 0.6], 8, 0.7); await c.wait(1.3); await c.say([K, 'Tay tôi kéo về phía nó.'], [HA, 'Vậy thì chỉ cậu rút được. Hoặc cậu cho nó đi.']);
    i = await c.ask('Để tôi rút.', 'Đừng để nó đau nữa.'); const body = () => { c.root.traverse((q) => { if (Math.hypot(q.position.x - f.o.x, q.position.z - f.o.z) < 0.4 && q.parent === c.root && q.children.length === 1 && q.children[0].children?.length === 1) q.visible = false; }); };
    if (i === 0) {
      f.sfx('stone', 0.6, 0.5); await f.focus([0.5, 1.2, 0.8], 0.7, 0.44); f.drop(m); f.flash([0.5, 0.3, 0.8], 0.4, 0.8); f.puff(0.6, 1.3, 1, [0.35, 0.2, 0.55], 20, 1.2); f.kaelKneel(); await c.wait(1.4); body(); const b = big(f.extra('boar', 0, 0, { dir: [1, 0.1] }), 2.1); b.afloat = h.y; b.draw(0, true); f.sfx('thud', 0.7, 0.6); f.shake(0.08, 0.3); f.face(h, 1, -0.3); h.setPose(null); await f.focus([1.2, 1.2, 0], 1, 0.9); await c.wait(1.1); await f.walk(b, 7, -3, 1.5); await c.wait(0.6);
    } else { await c.wait(0.5); await f.focus([0.2, 0.9, 0.4], 0.8, 0.5); f.face(h, -1, 0.5); await f.dark(() => { f.sfx('arrow', 0.8, 0.8); body(); f.drop(m); h.setPose(null); put(f, h, -1.6, 1.2, 1, -0.4); f.shot([0, 0.9, 0.5], { zoom: 0.72, instant: true }); }, 0.9); f.leaves(0, 1.2, 0, 14, 1.4); f.kneel(h); await c.wait(2.2); }
  });
  if (i === 0) { c.chains.sting(); await go(c, c.city(-76, -10), 23, async (f) => {
    const h = f.extra('farmer', -0.4, 2.4, { tint: HAL, dir: [1, 0] }); f.kael(-7, 4.6, 1, -0.5); c.who('trẻ vẽ lợn').hidden = true; f.shot([0.6, 1.1, 1], { zoom: 0.82, look: 'night', instant: true }); await c.wait(1); const b = big(f.extra('boar', 9, 1.4, { dir: [-1, 0] }), 2.1); f.sfx('thud', 0.5, 0.6); f.shake(0.06, 0.3); f.face(h, 1, -0.1); await c.wait(0.5); await f.walk(b, 1.3, 1, 7.5); f.sfx('thud', 1, 0.5); f.shake(0.25, 0.7); const r = f.prop('nhà sập', 0, 0, -1); for (let n = 0; n < 6; n++) f.puff(-1.6 + n * 0.7, 0.9, 0, [0.6, 0.52, 0.4], 14, 1.8); void r; await f.collapse(h); await f.walk(b, -9, -0.6, 4);      // nó vẫn còn nhớ đau
    await f.dark(() => { clock(c, 6.2); f.look('dawn', true); const s = f.extra('aelion', -0.2, 2.9, { tint: HAL, dir: [-0.2, -1], kneel: true }); f.shot([-0.3, 0.8, 1.9], { zoom: 0.62, instant: true }); void s; }); await c.wait(2.6); }); } else await go(c, c.city(-69, -14.2), 17, async (f) => {
    c.who('trẻ vẽ lợn').hidden = true; const h = f.extra('aelion', 2.4, 0.6, { tint: HAL, dir: [-1, 0.2] }), l = elves(f, [[0.4, 2, 1, -0.6], [3.9, 2.2, -0.6, -1], [-0.8, 1.2, 1, -0.2]]), k = [['kid', -1, -1.6], ['girl', 0.5, -1.7]].map(([q, x, z]) => f.extra(q, x, z, { tint: [0.94, 1, 0.94], dir: [0, -1] })); f.kael(-4, 3, 1, -0.5); f.shot([1.6, 1, 0.8], { zoom: 0.78, look: 'dusk', instant: true }); const b = f.prop('bát cháo', 1.6, 0.02, 0.9); await c.wait(1.2); await f.walk(h, 1.4, 1.2, 0.9); f.face(h, -1, 0.3); await c.wait(1); await f.nod(l[0]); await Promise.all(l.map((a, n) => f.walk(a, n === 1 ? 7 : -6, 3 + n * 0.5, 1.1))); void b; await c.say([HA, 'Không ai đói cả.']); await f.focus([-0.2, 0.9, -2], 1.4, 0.56); for (let n = 0; n < 5; n++) { f.sfx('paper', 0.25, 1.8); f.puff(-0.5 + (n % 2), 0.8, -2.6, [0.9, 0.86, 0.76], 4, 0.35); await c.wait(0.45); } const v = f.prop('vách đã cạo', 0, 0, -2.78); void v; await c.wait(2); });
  close(c, 'lợn', i ? 'KILLED' : 'PULLED', 'Con Lợn Già', 50);
});

// ============================================================ 5. Người Hỏi Đường
const MIST = { x: 143, z: -607 }, LOST = ['cái gùi', 'chiếc lược', 'chiếc giày'], BRIDE = { x: 105.6, z: -568.6 }, groom = [1.02, 0.98, 0.9];
const ROAD = {
  key: 'đường', name: 'Người Hỏi Đường',
  steps: ['', () => (beat('sương') ? `Nhặt lại đồ của những người đi lạc trong vũng sương (${count(...LOST)}/3)` : 'Theo dấu chân ướt tới vũng sương cuối, phía nam Xóm Đèn Sương'), 'Về Xóm Đèn Sương gặp Oswald'],
  ends: { SEEN: 'Bà Hedda sờ mặt Oswald và bảo anh ta nhầm nhà. Đêm đó bà mất. Oswald ngồi ngoài hiên, vẫn hai mươi tuổi.', SENT: 'Oswald đi tiếp, tin cô dâu đang chờ ở xóm sau. Bà Hedda vẫn hỏi ai vừa gọi tên bà.' },
  cast: [
    { id: 'oswald', sheet: 'lorcan', tint: groom, at: spot(128, -536), face: [-1, -0.3], when: () => early() && at('đường') === 0, fresh: () => true, goal: () => true, act: (c) => lost(c), say: () => ['Xin hỏi, lối nào về xóm?', 'Chiều nay tôi cưới. Tôi chỉ đi hái bó hoa.'] },
    { id: 'oswald_xóm', sheet: 'lorcan', tint: groom, at: spot(101.4, -560.4), face: [-0.4, -1], when: () => [1, 2].includes(at('đường')), goal: () => at('đường') === 2, act: (c) => wed(c), say: () => 'Tôi trồng nó tuần trước. Cao tới đầu gối thôi.' },
    { id: 'oswald_hiên', sheet: 'lorcan', tint: groom, at: spot(106.9, -569), face: [0, 1], pose: 'kneel', still: true, when: () => end('đường') === 'SEEN', act: (c) => c.say([OS, 'Người ta bảo bà cụ ấy không có ai thân thích.'], [OS, 'Tay bà giống tay cô ấy lắm.']) },
    { id: 'hedda', sheet: 'grandma', tint: [1.14, 1.12, 1.1], at: spot(BRIDE.x, BRIDE.z), face: [0.5, 1], still: true, when: () => early() && end('đường') !== 'SEEN', act: (c) => hedda(c), say: () => ['Hôm nay có gió từ rừng.', 'Áo này may cho đám cưới đấy.'] },
  ],
  things: [
    { id: 'cây táo', piece: 'cây táo', at: spot(99.4, -569.6), when: early, solid: [[0, 0, 0.8, 0.8, 3]], goal: false, r: 2, tip: 2, text: 'Nhìn cây táo', act: (c) => c.say([K, 'Cây này cũng phải bảy, tám mươi năm.']) }, { id: 'ghế bà cụ', piece: 'ghế bà cụ', at: spot(BRIDE.x, BRIDE.z - 0.4), when: early },
    { id: 'vũng sương', piece: 'vũng sương', at: spot(MIST.x, MIST.z), when: () => early() && !beat('sương') }, { id: 'sương mỏng', piece: 'sương mỏng', at: spot(MIST.x, MIST.z), when: () => beat('sương') && !end('đường') },
    ...[[-3.4, 1.4], [3, 2.2], [0.6, -2.8]].map(([x, z], i) => pick(LOST[i], { piece: LOST[i], at: spot(MIST.x + x, MIST.z + z, { y: 0.02 }), when: () => early() && beat('sương'), tip: 0.7, text: ['Nhặt cái gùi', 'Nhặt chiếc lược', 'Nhặt chiếc giày bé'][i], toast: () => `Đồ của người đi lạc ${count(...LOST)}/3`, line: [['Quai gùi buộc kiểu người đi chợ phiên.'], ['Còn vướng một sợi tóc đen.'], ['Bằng nửa bàn tay. Chỉ có một chiếc.']][i], after: async (c) => { if (at('đường') === 1 && count(...LOST) === 3) { step('đường', 2); c.save(); } } })),
    { id: 'bó hoa khô', piece: 'bó hoa khô', at: spot(BRIDE.x - 0.5, BRIDE.z + 0.7, { y: 0.02 }), when: () => end('đường') === 'SEEN', goal: false, r: 1.5, tip: 0.5, text: 'Nhìn bó hoa', act: (c) => c.say([K, 'Hái từ bảy mươi tám năm trước. Sáng nay mới héo.']) },
  ],
  wilds: [{ id: 'sương', at: () => MIST, when: early, r: 9, aggro: 8, foes: [[-3.4, 1.4], [3, 2.2], [0.6, -2.8], [4.4, -2], [-4, -2.2]].map(([x, z]) => ['ghost', x, z, { display_name: 'Người Đi Lạc', max_hp: 78, dye: FOG }]), clear: (c) => c.h._toast('Trong sương không còn ai gọi nhau') }],
};
const lost = (c) => c.scene(async () => {
  await c.say([OS, 'Xin lỗi, anh chỉ tôi lối về Xóm Đèn Sương được không? Sáng nay tôi vào rừng hái hoa, loanh quanh thế nào lại ra đây.'], [OS, 'Chiều nay tôi cưới.'], ...(beat('sương') ? [[OS, 'Lạ thật. Lúc nãy trong rừng còn người gọi nhau.']] : [])); if (await c.ask('Đi theo tôi.', 'Xóm ở ngay kia. Anh tự đi được.') !== 0) return;
  await go(c, { x: 101.6, z: -561 }, null, async (f) => {
    const o = f.extra('lorcan', 8, 3, { tint: groom, dir: [-1, -0.3] }), b = f.prop('bó hoa', 7.8, 0.75, 3.1); f.kael(6.6, 3.6, -1, -0.3); f.shot([4.4, 1, 1.6], { zoom: 0.84, look: 'dusk', instant: true }); const w = f.walk(o, 0.6, 0.6, 1.7); f.kaelWalk(2, 1.5, 1.45); f.focus([0.4, 1, 0], 4, 0.84); await c.anim(4.6, () => { b.position.x = o.x - 0.2; b.position.z = o.z + 0.12; }); await w; f.face(o, -0.5, -1); await c.wait(0.9); await f.focus([-2, 3.6, -8], 1.9, 0.98); await c.wait(1.6); await f.focus([0.4, 1, 0.4], 1.2, 0.56);      // cây táo cao hơn mái nhà
    await c.say([OS, 'Cây táo ấy tôi trồng tuần trước. Cao tới đầu gối thôi.']); f.tremble(o, 0.9); await c.wait(1.1); if (!beat('sương')) await c.say([OS, 'Trong rừng còn người gọi nhau. Tôi nghe rõ lắm. Một đứa bé, một bà bán gùi.']);
    await c.say([OS, 'Có một người đi thẳng, không dò chân, như thể sương tránh ra cho hắn. Hắn chỉ đường cho tôi.'], [K, 'Chỉ đúng không?'], [OS, '...Tôi đã đi theo hướng ấy. Mãi tới sáng nay.']);
  });
  got('mẩu sương'); step('đường', count(...LOST) === 3 ? 2 : 1); c.save();
});
const hedda = (c) => c.scene(async () => {
  if (end('đường') === 'SENT') return tell(c, HE, 'Hôm nọ có ai gọi tên ta. Giọng trẻ lắm. Cậu có biết ai không?'); await c.say([HE, 'Cậu đi từ phía rừng ra à? Có gặp ai cầm hoa không?'], [K, at('đường') ? '...Để tôi hỏi.' : 'Không, thưa bà.'], [HE, 'Chín mươi bảy tuổi rồi mà chiều nào ta cũng hỏi câu ấy.']);
});
const wed = (c) => c.scene(async () => {
  if (at('đường') === 1) return tell(c, OS, beat('sương') ? 'Họ thôi gọi rồi. Cậu có thấy gì không?' : 'Vũng sương ở phía nam xóm. Dấu chân tôi còn ướt, cậu lần theo mà xuống.');
  let i;
  await c.play(BRIDE, async (f) => {
    const o = f.take('oswald_xóm'), h = f.take('hedda'); put(f, h, 0, 0, 0.5, 1); h.setPose('kneel', { loop: true, speed: 9 }); put(f, o, 5.4, 4, -1, -0.5); f.kael(3.4, 3.2, 0.9, 0.2); const b = f.prop('bó hoa', 5.2, 0.75, 4.1); f.shot([3.6, 1, 2.8], { zoom: 0.78, look: 'dusk', instant: true }); await c.wait(0.8); await c.say([K, 'Gùi, lược, một chiếc giày. Họ đi rồi.'], [OS, 'Cảm ơn anh. Tôi muộn giờ cưới mất. Hedda! Hedda ơi!']); f.face(h, 0.8, 0.9); await f.focus([0.2, 0.9, 0.3], 1.4, 0.48); f.tremble(h, 1); await c.wait(1.4); await f.focus([2.4, 1, 2.2], 1, 0.84); await c.say([OS, 'Cô ấy mười chín tuổi, tóc đen. Nhà cô ấy đâu rồi? Hình như là nhà này.']);
    i = await c.ask('Cô ấy ngồi kia.', 'Xóm ấy không còn nữa. Đi tiếp đi.');
    if (i === 0) {
      f.face(o, -1, -0.6); await c.wait(0.9); const w = f.walk(o, 0.85, 0.75, 0.8); f.focus([0.5, 0.95, 0.4], 3.4, 0.5); await c.anim(6.2, () => { b.position.x = o.x - 0.2; b.position.z = o.z + 0.1; }); await w; f.face(o, -1, -0.4); f.kneel(o); b.position.y = f.o.y + 0.45; await c.wait(1); f.face(h, 1, 0.5); await f.nod(h); await c.wait(1.2); await c.say([HE, 'Mặt cậu nhẵn quá.']); await c.wait(0.9); f.riseMotes(0.4, 0.7, 0.5, '#ffe7a6', 8, 0.4); await c.say([HE, 'Cậu nhầm nhà rồi, cậu ạ. Nhưng hoa thì đẹp.']); await c.wait(1);
      await f.dark(() => { f.look('night', true); b.position.set(f.o.x + 0.25, f.o.y + 0.45, f.o.z + 0.25); put(f, o, 1.5, 0.3, 0.4, 1); h.setPose('kneel', { loop: false, frame: 0 }); f.kael(4.6, 3.4, -1, -0.5); f.shot([0.6, 0.8, 0.5], { zoom: 0.56, instant: true }); }); await c.wait(1.8); await f.nod(h, 1.4); await c.wait(1); await f.dark(() => { h.hidden = true; f.look('dawn', true); f.drop(b); f.prop('bó hoa khô', 0, 0.5, -0.3); }); await c.wait(2.4);
    } else {
      await c.wait(0.9); await c.say([OS, 'Xóm sau à? Chắc tôi rẽ nhầm. Cảm ơn anh.']); const w = f.walk(o, 13, 6.4, 1.5); f.focus([6, 1, 3.6], 3.2, 0.9); await c.anim(5.6, () => { b.position.x = o.x + 0.2; b.position.z = o.z + 0.1; }); await w; f.sfx('step', 0.2); await f.focus([0.5, 0.95, 0.5], 1.6, 0.48); await f.kaelWalk(1.5, 1.5, 1); f.turn(-1, -0.6); f.face(h, 1, 0.9); await c.wait(1.1); await c.say([HE, 'Ai vừa gọi tên ta đấy?'], [K, 'Một người hỏi đường.'], [HE, 'Giọng trẻ nhỉ.']); await c.wait(1.8);
    }
  });
  if (i) c.h._set_clock(19 * 60); else clock(c, 7); close(c, 'đường', i ? 'SENT' : 'SEEN', 'Người Hỏi Đường', 40);
});
export const CITY = [SHADOW, TEAS, PAGE, BOAR, ROAD];
export const cityRun = { bóng: (c) => c.scene(() => stone(c)), trà: (c) => c.scene(() => thread(c)), sách: knife, lợn: iron, đường: wed, 'bóng đêm': (c) => c.scene(() => carve(c)), 'trà gác': attic, 'sách mực': (c) => c.scene(() => rise(c)), 'sách ghép': (c) => c.scene(() => join(c)), 'đường xóm': lost };
