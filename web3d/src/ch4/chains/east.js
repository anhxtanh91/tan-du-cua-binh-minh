// Chuỗi 6 tới 10: Khu Rừng Trong Tường, Con Ngựa Tự Về, Mười Hai Quan Tài Rỗng, Giấy Của Người Đã Mất, Nhà Có Ba Đứa Nhỏ.
import { SaveManager as S } from '../../ch1/saveManager.js';
import { HorseSprite } from '../../horse/sprite.js';
import { dist } from '../../map/actor.js';
import { chose, ends4, fed, g, pulled } from '../quest.js';
import { Wilds, at, city, clock, close, count, early, end, exit, go, got, has, inner, K, late, look, pick, put, SE, SMALL, step, till } from './kit.js';

const HD = 'Hadric', HI = 'Đội trưởng Hild', HA = 'Thị trưởng Halric', CB = 'Thợ mộc Corbin', NE = 'Nessa', GA = 'Garrod', PI = 'Pia', GD = 'Lính gác', JO = 'Người mang tên Joric', ME = 'Merle', WO = 'Người phụ nữ', LI = 'Linnet', WK = 'Wick', PO = 'Posy';
const beat = Wilds.beat, tell = (c, who, ...l) => c.say(...l.map((t) => [who, t])), day = (c) => c.h._side._day(), DARK = [0.3, 0.3, 0.42], POOR = [0.78, 0.74, 0.72];
const swing = (c, n = 4) => c.anim(0.1, () => {}).then(async () => { for (let i = 0; i < n; i++) { c.sfx('clang', -14, 0.55); await c.wait(0.28); } });

// ============================================================ 6. Khu Rừng Trong Tường
const ROOT = [[-10, -53], [8, -33], [30, -51.4]], cut3 = () => count('rễ 1', 'rễ 2', 'rễ 3');
const GROVE = {
  key: 'rừng', name: 'Khu Rừng Trong Tường',
  steps: ['', () => (beat('ma cây') ? 'Về Nhà Buôn Sylvalen cùng Seraphina' : cut3() < 3 ? `Lần theo vết nứt ở phía bắc trấn, chặt ba chỗ rễ trồi (${cut3()}/3)` : 'Gốc rễ đã đứng dậy ở Xóm Cổng Bắc')],
  ends: { BURN: 'Cây trắng cháy. Ba ngôi nhà đứng vững. Seraphina tự tay châm lửa, và ba ngày không bắn đỡ Kael mũi tên nào.', GROW: 'Cây trắng vươn qua mái, lần đầu có lá. Ba nhà phải dọn đi. Một người quay lại với cái rìu, sáng ra chỉ thấy cái rìu.' },
  cast: [],
  things: [
    { id: 'cửa dl_grove', giver: 1, at: city(-14, 48.2), when: early, r: 2.6, tip: 1.6, text: 'Rẽ dây leo vào Nhà Buôn Sylvalen', fresh: () => at('rừng') === 0, goal: false, wants: () => at('rừng') === 0 || (at('rừng') === 1 && beat('ma cây')), act: (c) => grove(c) }, exit('dl_grove', 0, 3.5),
    look('cây non', { zone: 'dl_grove', at: [0, -0.1], tip: 1.8, r: 1.7, when: early, text: () => (end('rừng') === 'BURN' ? 'Nhìn gốc cây cháy' : 'Nhìn cây trắng'), lines: (c) => (end('rừng') === 'BURN' ? ['Còn cái hộp. Gỗ hộp cũng cháy một góc.'] : end('rừng') === 'GROW' ? [[SE, 'Nó có lá rồi. Ở Sylvalen người ta đặt tên cho cây khi nó ra lá.']] : at('rừng') ? [[SE, 'Nó không biết nó đang làm gì. Nó chỉ khát.']] : [[SE, '...']]) }),
    ...ROOT.flatMap(([x, z], i) => [
      { id: `rễ ${i + 1}`, piece: 'rễ trồi', at: city(x, z), ry: i * 2, scale: 1.15, when: () => early() && !has(`rễ ${i + 1}`) && end('rừng') !== 'GROW', goal: false, r: 2.2, tip: 1, solid: [[0, 0, 1, 0.9, 0.5]], text: 'Chặt chỗ rễ trồi lên', act: (c) => c.scene(async () => { for (let k = 0; k < 3; k++) { c.sfx('clang', -8, 0.6); c.burst({ x: c.city(x, z).x, y: c.pos.y + 0.4, z: c.city(x, z).z }, [0.9, 0.88, 0.78], 9, 1.2); await c.wait(0.4); } got(`rễ ${i + 1}`); c.save(); if (cut3() === 3) { c.h._shake(0.2, 1); c.sfx('horn', -6, 0.35); await c.say([SE, 'Kael. Cái gốc đang đứng dậy.']); } else if (!has('rễ nói')) { got('rễ nói'); await c.say([K, 'Rễ trắng. Nứt cả móng nhà, hút cạn giếng.']); } }) },
      { id: `rễ đã chặt ${i + 1}`, piece: 'rễ đã chặt', at: city(x, z, { y: 0.02 }), ry: i * 2, when: () => has(`rễ ${i + 1}`) },
    ]),
    { id: 'cây trắng lớn', piece: 'cây trắng', at: city(-16.3, 43.4, { y: 3.4 }), when: () => end('rừng') === 'GROW' },
    look('cái rìu bỏ lại', { piece: 'rìu bỏ lại', at: city(-11, 48.9, { y: 0.02 }), r: 1.7, tip: 0.6, when: () => end('rừng') === 'GROW', text: 'Nhìn cái rìu', lines: 'Rễ con đã quấn quanh cán. Mới một đêm.' }),
  ],
  wilds: [{ id: 'ma cây', at: (c) => c.city(30, -53), when: () => early() && cut3() === 3, r: 9, aggro: 12, foes: [['treant', 0, 0, { boss: true, tint: [1, 1, 1] }]], clear: (c) => c.h._toast('Gốc rễ nằm xuống') }],
};
const grove = (c) => c.scene(async () => {
  if (end('rừng')) return c.enter('dl_grove');
  const first = at('rừng') === 0, O = c.city(-14, 48.6);
  if (first) await c.play(O, async (f) => { const q = f.extra('seraphina', -0.5, 1.6, { dir: [0, -1] }); f.kael(1.4, 1.9, -0.6, -0.8); f.shot([0, 1, 0.4], { zoom: 0.74 }); await c.wait(0.8); await f.walk(q, -0.3, 0.1, 0.8); f.face(q, 0, -1); await f.focus([-0.3, 1.1, 0], 1, 0.5); c.sfx('hiss', -18, 0.35); f.leaves(-0.3, 1.5, -0.3, 7, 0.5); await c.wait(1.8); await c.say([K, 'Cô nghe thấy gì à?']); f.face(q, 0.6, 0.6); await c.wait(1.2); f.face(q, 0, -1); await c.wait(0.8); });
  await c.h._enter_zone('dl_grove', new c.h._player.position.constructor(0, 0.05, 2.8));
  c.h._cinematic_lock = true;
  if (first) {
    await c.play('dl_grove', async (f) => { const q = f.extra('seraphina', -1.5, 1.6, { dir: [0.6, -1] }); f.kael(0.8, 1.9, 0, -1); f.shot([0, 0.6, 1], { zoom: 0.9, instant: true }); await f.focus([0, 1, -0.8], 2, 0.62); await c.wait(1.4); await f.walk(q, -1, 0, 0.8); f.face(q, 0.5, -1); await f.focus([-0.4, 0.4, -0.5], 1, 0.46); await c.wait(1.4); await c.say([K, 'Một cái hộp hạt giống vỡ. Rễ chui qua nền, đi về phía bắc.']); });
    if (!beat('ma cây')) { if (await c.ask('Tôi đi chặt rễ trước đã.', 'Để yên vậy đã.') !== 0) return; step('rừng', 1); c.save(); return; }
    step('rừng', 1);
  }
  if (!beat('ma cây')) return c.say([SE, cut3() ? 'Còn rễ. Ta nghe chúng uống nước.' : 'Rễ đi về phía Xóm Cổng Bắc.']);
  await seed(c);
});
const seed = async (c) => {
  let i;
  await c.play('dl_grove', async (f) => {
    const q = f.extra('seraphina', -1, 0.3, { dir: [0.5, -1] }); f.kael(1, 1.2, -0.4, -1); f.shot([-0.3, 0.9, -0.2], { zoom: 0.72, instant: true }); f.kneel(q); await c.wait(0.8); const p = f.prop('thư cũ', -0.75, 0.6, 0); p.rotation.x = 0.9; f.sfx('paper'); await f.focus([-0.8, 0.8, 0], 1, 0.44); await c.wait(2); f.sfx('paper'); f.drop(p); f.kneel(q, false); f.face(q, 1, 0.5); await f.focus([-0.2, 1, 0.4], 0.8, 0.66);
    await c.say([SE, 'Ông ấy định trồng nó ở quảng trường. Mừng mười năm hiệp ước.'], [SE, 'Rồi không ai dạy nó dừng lại.']); const m = f.prop('mồi lửa', -0.7, 0.85, 0.5); await f.focus([-0.7, 0.9, 0.4], 0.8, 0.46); await c.wait(1.2); f.drop(m); await f.focus([0, 1, 0], 0.8, 0.72);      // cô đưa mồi lửa cho Kael xem rồi cất đi
    i = await c.ask('Đốt nó đi.', 'Để nó mọc.'); const t = inner(c, 'dl_grove').tree;
    if (i === 0) { await f.walk(q, -0.55, 0, 0.7); f.face(q, 0.5, -1); await c.wait(0.8); f.sfx('ember'); const b = f.prop('lửa gốc cây', 0, 0.02, -0.95); b.scale.y = 0.2; f.lamp(0, 1.4, -0.7, 2.8, 8, [1, 0.5, 0.2]); await c.anim(2, (u) => { b.scale.y = 0.2 + u * 0.8; }); await f.focus([-0.5, 1.05, 0], 1, 0.5); await c.wait(1.6); f.tremble(q, 1.4); await c.wait(1.8); await f.focus([0, 1, -0.6], 1, 0.7); await c.anim(1.4, (u) => { t.scale.y = 1 - u * 0.9; b.scale.y = 1 - u * 0.8; }); await c.wait(1); }
    else { f.kneel(q); await f.focus([-0.3, 1.1, -0.5], 1.2, 0.6); await c.anim(2.4, (u) => { t.scale.setScalar(1 + u * 0.35); if (Math.random() < 0.08) f.leaves(0, 2, -0.9, 3, 0.5); }); f.riseMotes(0, 0.6, -0.8); await c.wait(1.4); }
  });
  await c.out('dl_grove'); c.h._cinematic_lock = true;
  if (i === 1) {
    await go(c, -12.6, 49.6, 17, async (f) => { const q = f.extra('seraphina', -1, 0.3, { dir: [0, 1] }); f.kneel(q); f.prop('cây trắng', -3.7, 3.4, -6.2); f.kael(2.6, 1.6, -1, -0.5); f.shot([-0.8, 0.9, 0], { zoom: 0.7, look: 'dusk', instant: true }); f.leaves(-1, 2, 0, 9, 0.9); await c.wait(1.4); await f.focus([-2.4, 6.4, -4.6], 2, 1.05); await c.wait(1.8); });
    await go(c, -12.6, 49.6, 23.5, async (f) => { c.h._player_spr.visible = false; const m = f.extra('farmer', 6, 1.6, { tint: DARK, dir: [-1, 0] }); f.prop('cây trắng', -3.7, 3.4, -6.2); f.shot([0.6, 1, 0], { zoom: 0.9, look: 'night', instant: true }); const a = f.prop('rìu', 6, 0.7, 1.7), w = f.walk(m, 0.4, -0.2, 1.1); await c.anim(5, () => { a.position.x = m.x + 0.25; a.position.z = m.z + 0.2; }); await w; f.face(m, 0, -1); f.sfx('chop'); await c.wait(0.9); await f.dark(async () => { m.hidden = true; f.drop(a); f.prop('rìu bỏ lại', 0.9, 0.02, -0.4); clock(c, 7.5); f.look('default', true); f.shot([0.7, 0.5, -0.3], { zoom: 0.56, instant: true }); }); await f.focus([0.8, 0.4, -0.3], 1.2, 0.42); await c.wait(2.4); c.h._player_spr.visible = true; });
  } else { got('cất cung', day(c) + 3); inner(c, 'dl_grove').tree.visible = false; }
  close(c, 'rừng', i ? 'GROW' : 'BURN', 'Khu Rừng Trong Tường', 0);
};

// ============================================================ 7. Con Ngựa Tự Về
const RAVINE = [-118, -26], STAND = [53.7, 13.6], ROAD = [STAND, [49.9, 13.4], [49.9, 0.8], [12, -2.6], [-12, -2.6], [-40, 0.6], [-79, 0.4], [-92, -6], [-106, -17], [RAVINE[0] + 2.2, RAVINE[1] + 3.4]], LETTERS = ['thư 1', 'thư 2', 'thư 3'];
const HORSE = {
  key: 'ngựa', name: 'Con Ngựa Tự Về',
  steps: ['', 'Đi theo con ngựa đeo yên trống từ cánh cửa đóng ván cạnh Trạm Ngựa vào đường rừng phía đông', () => `Giao ba lá thư cũ ở Xóm Nam và cánh cửa đóng ván cạnh Trạm Ngựa (${count(...LETTERS)}/3)`, 'Lá thư có dấu sáp vàng gửi Toà Thị Chính'],
  ends: { GIVE: 'Trấn biết Aurelia đã nhận lời cứu. Cây cọc, và mọi cái tên, là thừa.', ASH: 'Lá thư cháy. Con ngựa vẫn về mỗi chiều, và chỉ mình Kael biết nó chờ giao cái gì.' },
  cast: [{ id: 'hadric', sheet: 'orin', at: city(58.4, 14), face: [-0.6, 1], when: late, fresh: () => at('ngựa') === 0, goal: () => at('ngựa') === 0, act: (c) => hadric(c), say: () => (end('ngựa') === 'GIVE' ? null : ['Chiều nó lại về cho xem.', 'Yên của nó, tôi không dám tháo.']) }],
  things: [
    look('cửa đóng ván', { piece: 'ván đóng cửa', at: city(53.7, 13), r: 2, tip: 2, when: () => late() && !(has('túi thư') && !has('thư 3')), text: 'Nhìn cánh cửa đóng ván', lines: () => (has('thư 3') ? 'Lá thư còn kẹt dưới khe cửa.' : 'Nhà người đưa thư. Bảng tên đã tróc.') }),
    { id: 'khe đá', piece: 'khe đá', at: city(...RAVINE), when: late, solid: [[-2.3, -1.3, 1.8, 1.6, 1.4], [2.3, -1.4, 2, 1.7, 1.6], [0, -2.3, 2.6, 1.9, 1.5]] },
    look('bộ xương', { piece: 'bộ xương', at: city(RAVINE[0], RAVINE[1] - 0.7, { y: 0.02 }), r: 1.8, tip: 0.8, when: late, text: 'Nhìn bộ xương', lines: 'Áo người đưa thư. Nằm đây ba năm, tay vẫn đè lên cái túi.' }),
    pick('túi thư', { piece: 'túi thư', at: city(RAVINE[0] + 0.9, RAVINE[1] + 0.2, { y: 0.02 }), when: late, tip: 0.8, text: 'Mở túi da', item: 'item_mail_bag', line: ['Ba lá thư thường, và một lá có dấu sáp vàng. Dấu của Aurelia.'], after: (c) => { if (at('ngựa') < 2) step('ngựa', 2); c.save(); } }),
    letter(1, 22.2, 47.8, (c) => c.say([K, '"Mẹ ơi, mùa xuân con về."'], ['Người hàng xóm', 'Bà ấy mất năm ngoái. Cửa sổ vẫn để đèn, tôi thắp giùm.'])),
    letter(2, -11.5, 36.6, (c) => c.play(c.city(-11.5, 37.2), async (f) => { const h = f.extra('hanna', -0.2, -0.3, { dir: [0.4, 1] }), b = f.extra('girl', -1, 0, { dir: [0.5, 1], scale: SMALL }), m = f.extra('farmer', -1.7, -0.5, { dir: [1, 0.3] }); f.kael(1.4, 1.5, -0.8, -0.8); f.shot([-0.2, 0.95, 0.2], { zoom: 0.66 }); const p = f.prop('thư cũ', 0.1, 0.85, 0.05); p.rotation.x = 0.8; f.sfx('paper'); await c.wait(1.6); await c.say([K, 'Thư của chồng chị. Anh ấy xin lỗi.']); await f.focus([-0.2, 1.05, -0.2], 0.9, 0.48); f.tremble(h, 1.2); await c.wait(1.8); f.face(b, 1, 0); await c.say(['Đứa nhỏ', 'Ai gửi thế mẹ?'], ['Người đàn bà', 'Người ta đưa nhầm nhà con ạ.']); f.drop(p); void m; await c.wait(0.6); })),
    letter(3, 53.7, 13.2, (c) => c.say([K, 'Gửi chính người đưa thư. "Đừng đi đường rừng."'])),
    { id: 'lá thư sáp vàng', piece: 'đuốc rào cháy', at: city(-2.2, -10), when: () => late() && has('túi thư') && !end('ngựa') && count(...LETTERS) === 3, r: 2.2, tip: 1.9, text: 'Lấy lá thư sáp vàng ra', act: (c) => relief(c) },
  ],
  wilds: [{ id: 'sói khe đá', at: (c) => c.city(RAVINE[0], RAVINE[1] + 1.6), when: late, r: 10, foes: [['wolf', -3, 1], ['wolf', 3.2, 0.6], ['wolf', 0.6, 3], ['wolf', -1.6, 3.6]], clear: (c) => c.h._toast('Bầy sói bỏ đi') }],
};
function letter(n, x, z, f) { return { id: `giao thư ${n}`, at: city(x, z), when: () => late() && has('túi thư') && !has(`thư ${n}`), r: 2.2, tip: 1.8, text: n === 3 ? 'Nhét lá thư dưới khe cửa' : 'Gõ cửa đưa thư', act: (c) => c.scene(async () => { c.sfx('clang', -20, 0.6); await f(c); got(`thư ${n}`); if (count(...LETTERS) === 3) step('ngựa', 3); c.save(); }) }; }
const hadric = (c) => c.scene(async () => {
  const k = at('ngựa');
  if (end('ngựa') === 'GIVE') return tell(c, HD, 'Nó thôi đi rồi. Tháo yên ra thấy lưng nó trắng một mảng.');
  if (end('ngựa') === 'ASH') return tell(c, HD, 'Chiều nào cũng thế. Cậu có biết nó chờ gì không?');
  if (k === 0) {
    await c.say([HD, 'Con ngựa kia, chiều nào cũng từ rừng về, đứng trước cánh cửa đóng ván ấy. Tối nó lại đi. Yên không có ai.']);
    if (has('túi thư')) await c.say([K, 'Người đưa thư nằm dưới khe đá. Túi thư đây.'], [HD, 'Ba năm. Tôi cứ tưởng cậu ấy bỏ việc.']); else if (await c.ask('Tôi đi theo nó xem sao.', 'Ngựa nhớ đường thôi mà.') !== 0) return;
    if (k === 0 && at('ngựa') === 0) step('ngựa', has('túi thư') ? 2 : 1); c.save();
  }
  if (!has('mẩu ngựa')) { got('mẩu ngựa'); c.save(); return c.say([HD, 'Đúng tuần cậu ấy mất tích có một ông khách tới thuê ngựa. Cả chuồng lùi vào vách, không con nào cho ông ta chạm.'], [HD, 'Ông ta cười, rồi đi bộ. Mặt thì... tôi chịu.']); }
  return tell(c, HD, has('túi thư') ? 'Thư của người ta, muộn cũng phải đưa.' : 'Nó chờ ở cửa đóng ván kia kìa. Cậu lại gần là nó đi.');
});
const relief = (c) => c.scene(async () => {
  let i; const kept = chose('adela') !== 'TOLD';
  await c.play(c.city(-3.4, -9.2), async (f) => { f.kael(-0.3, 0.6, 0.8, -0.3); f.lamp(1.2, 1.7, -0.8, 1.8, 6, [1, 0.6, 0.3]); f.shot([0.2, 1, 0], { zoom: 0.62, look: c.h._is_night ? 'night' : 'default' }); const p = f.prop('thư sáp vàng', 0.15, 0.95, 0.75); p.rotation.x = 0.9; f.sfx('paper'); await f.focus([0.15, 1, 0.7], 1, 0.32); await c.wait(1.2); await c.say([K, '"Đã nhận lời cầu viện. Hai trăm lính và đá xây tường sẽ lên đường ngay khi có thư trả lời."'], [K, 'Đề ngày trước hôm Halric mua cây cọc. Chín ngày.']); i = await c.ask('Thư gửi Toà Thị Chính. Tôi mang vào.', 'Lửa còn đỏ. Bỏ nó vào đi.'); if (i === 1) { await f.focus([0.8, 1.3, 0], 0.8, 0.5); await c.anim(0.8, (u) => { p.position.x = f.o.x + 0.15 + u * 1.05; p.position.y = f.o.y + 0.95 + Math.sin(u * 2.4) * 0.8; p.position.z = f.o.z + 0.75 - u * 1.5; }); f.sfx('ember'); f.puff(1.2, 1.7, -0.7, [1.6, 0.8, 0.3], 12, 0.8); f.drop(p); await c.wait(1.8); } });
  if (i === 0) {
    await c.enter('dl_hall'); c.h._cinematic_lock = true;
    await c.play('dl_hall', async (f) => {
      const am = f.take('ambrose'), r = f.extra(kept ? 'halric' : 'hild', 1.3, -1.9, { dir: [0, 1] }); f.take('halric_hall').hidden = true; f.face(am, 1, 0.2); f.kael(0.9, 0.3, 0.2, -1); const p = f.prop('thư sáp vàng', 1.2, 1, -1.2); p.rotation.x = 0.9; f.shot([1, 1.05, -1.2], { zoom: 0.66, instant: true }); f.sfx('paper'); await c.wait(1.6); await f.focus([1.3, 1.15, -1.7], 0.9, 0.46); f.tremble(r, 1.2); await c.wait(2); await c.say([kept ? HA : HI, 'Chín ngày.']); f.kneel(r); f.sfx('thud', 0.5); await f.focus([1.2, 0.9, -1.5], 1, 0.6); await c.wait(1.8);
      if (!kept) { f.kneel(r, false); await c.wait(0.8); f.drop(p); f.prop('mũ trả lại', 0.6, 0.86, -1.1); f.sfx('clang'); await f.focus([0.6, 0.95, -1.1], 0.9, 0.42); await c.wait(1); await c.say([HI, 'Ba mươi mốt móc. Giờ thì bớt một.']); await f.walk(r, 4.6, 1.5, 1.2); await c.wait(0.6); }
    });
    if (kept) { await go(c, 0, -57, 23, async (f) => { c.h._player_spr.visible = false; const h = f.extra('halric', 0.3, 3, { dir: [0, -1] }); f.shot([0, 1, -1.6], { zoom: 0.96, look: 'night', instant: true }); await f.walk(h, 0, -1.6, 0.8); await c.wait(1); f.face(h, 0, 1); await c.wait(1.4); await f.walk(h, 0, -9, 0.9); h.hidden = true; await c.wait(1.2); c.h._player_spr.visible = true; }); got('halric đi'); } else { got('hild đi'); await c.out('dl_hall'); }
    got('ngày thư', day(c));
  }
  S.take_item('item_mail_bag'); close(c, 'ngựa', i ? 'ASH' : 'GIVE', 'Con Ngựa Tự Về', 20);
});
/** Con ngựa đeo yên trống: chiều đứng trước cánh cửa, tối và sáng ở khe đá; Kael lại gần thì nó dẫn đường. */
class Mail {
  constructor(c) { this.c = c; this.i = 0; this.v = 0; }
  spot(n) { const [x, z] = ROAD[n]; return this.c.city(x, z); }
  free() { this.spr?.free(); this.spr = null; }
  update(dt, pos, out) {
    const { c } = this, hour = c.h._minutes / 60, tamed = end('ngựa') === 'GIVE', home = (hour >= 13 && hour < 21) || at('ngựa') === 1;
    if (!out || !late()) return this.free();
    if (!this.p || (!this.leading && dist(this.p, pos) > 70)) { this.i = home || tamed ? 0 : ROAD.length - 1; this.p = this.spot(this.i); this.leading = false; if (tamed) this.p = c.city(56.6, 14.6); }
    if (dist(this.p, pos) > 62 || c.ch.horses.race) { if (!this.leading) return this.free(); }
    this.spr ??= new HorseSprite(c.root, 'nâu_đen', { set: 'gear' }); if (this.spr.root.parent !== c.root) c.root.add(this.spr.root);
    const d = dist(this.p, pos); let v = 0;
    if (!tamed && !c.live && dt) {
      if (!this.leading && this.i === 0 && d < 4.2 && !has('túi thư')) { this.leading = true; c.sfx('hiss', -16, 0.6); c.h._toast('Con ngựa bỏ đi. Đi theo nó'); }
      if (this.leading && d < 15) { const q = this.spot(this.i + 1), l = dist(q, this.p); v = d < 7 ? 6.4 : 4.6; if (l < 0.5) { if (++this.i >= ROAD.length - 1) this.leading = false; } else { this.spr.face(q.x - this.p.x, q.z - this.p.z); this.p = { x: this.p.x + ((q.x - this.p.x) / l) * Math.min(l, v * dt), z: this.p.z + ((q.z - this.p.z) / l) * Math.min(l, v * dt) }; } }
      if (this.leading && d > 90) { this.leading = false; this.p = null; return; }
    }
    this.spr.play(v > 5.5 ? 'trot' : v > 0 ? 'walk' : this.i === 0 ? 'stand' : 'graze'); this.y = c.ch.physics.groundAt(this.p.x, this.p.z, this.y ?? 3, 3) ?? 0; this.spr.draw(dt, this.p.x, this.y, this.p.z, 1);
  }
}

// ============================================================ 8. Mười Hai Quan Tài Rỗng
/** Thầy gọi hồn là người: cao bằng người thường. */
const CALLER = { boss: true, px: 0.0252, tall: 1.8 };
const YARD = [93.2, -5], GIFTS = ['dây đàn', 'búa nhỏ', 'còi Ilven'], GX = (i) => [-5 + (i % 6) * 2, i < 6 ? -2.2 : 1];
const graveKind = (c) => (end('mộ') === 'BLANK' ? 'mộ trống' : fed() && day(c) > g('có/ngày khắc', 1e9) ? 'mộ vỡ' : 'mộ tên');
const COFFIN = {
  key: 'mộ', name: 'Mười Hai Quan Tài Rỗng',
  steps: ['', () => `Xin ba món đồ bỏ vào quan tài: sợi dây đàn của Lorcan (chỗ Pia), cây búa nhỏ của Dorgrin (Lò Rèn), cái còi của Ilven (Đồn Vệ Binh) (${count(...GIFTS)}/3)`, 'Đêm xuống, chôn mười hai quan tài cùng Corbin ở bãi đất ngoài rào tây', 'Corbin hỏi khắc gì lên mười hai tấm bia'],
  ends: { NAMED: 'Mười hai cái tên trên đá. Đêm nào cũng có tiếng gõ từ bên dưới. Corbin ngồi canh với cây đuốc.', BLANK: 'Mười hai tấm bia trống. Nessa đặt bát cháo trước một ngôi mộ, hôm sau đổi sang ngôi bên cạnh.' },
  cast: [{ id: 'corbin', sheet: 'oldman2', at: city(YARD[0] + 5.2, YARD[1] + 2.6), face: [-1, 0.2], when: late, fresh: () => at('mộ') === 0, goal: () => [0, 2, 3].includes(at('mộ')) || (at('mộ') === 1 && count(...GIFTS) === 3), act: (c) => corbin(c), say: () => (end('mộ') === 'NAMED' ? ['Nghe không? Lại gõ.'] : end('mộ') ? null : ['Rỗng thì nó kêu. Nghe gió kìa.']) }],
  things: [
    { id: 'quan tài', piece: 'mười hai quan tài', at: city(...YARD, { y: 0.02 }), when: () => late() && at('mộ') < 3, solid: [[0, -2.2, 11.4, 1.8, 0.5], [0, 1, 11.4, 1.8, 0.5]] },
    { id: 'mộ trống', piece: 'mộ trống', at: city(...YARD, { y: 0.02 }), when: () => at('mộ') === 3 || end('mộ') === 'BLANK', goal: false, r: 2.4, tip: 1.2, text: 'Nhìn những tấm bia trống', act: (c) => c.say([K, 'Mười hai tấm bia, không một nét đục.']) },
    { id: 'mộ tên', piece: 'mộ tên', at: city(...YARD, { y: 0.02 }), when: (c) => end('mộ') === 'NAMED' && graveKind(c) === 'mộ tên', goal: false, r: 3, tip: 1.2, text: 'Áp tai xuống đất', act: (c) => c.scene(async () => { if (c.h._is_night) for (let i = 0; i < 3; i++) { c.sfx('clang', -18, 0.45); await c.wait(0.6); } await c.say([K, c.h._is_night ? 'Có tiếng gõ. Từ bên dưới.' : 'Ban ngày thì im.']); }) },
    { id: 'mộ vỡ', piece: 'mộ vỡ', at: city(...YARD, { y: 0.02 }), when: (c) => end('mộ') === 'NAMED' && graveKind(c) === 'mộ vỡ', goal: false, r: 3, tip: 1.2, text: 'Nhìn những tấm bia vỡ', act: (c) => c.say([K, 'Chỉ những tấm mang tên Elf và tên Lùn bị đập. Nhát búa nào cũng kỹ.']) },
    { id: 'đuốc ở mộ', piece: 'đuốc rào cháy', at: city(YARD[0] + 6.2, YARD[1] + 1.6), when: () => end('mộ') === 'NAMED' },
    { id: 'bát trước mộ', piece: 'bát trước mộ', at: (c) => { const [x, z] = GX(c.h._side ? day(c) % 12 : 0); return c.city(YARD[0] + x, YARD[1] + z + 0.45); }, when: () => end('mộ') === 'BLANK', goal: false, r: 1.6, tip: 0.6, text: 'Nhìn bát cháo', act: (c) => c.say([K, 'Cháo của Nessa. Hôm qua nó ở ngôi khác.']) },
    { id: 'ngựa sắt trên mộ', piece: 'ngựa sắt', at: city(YARD[0] - 3, YARD[1] - 1.9, { y: 0.02 }), scale: 1.5, when: () => !!end('mộ') && end('thép') === 'OUT', goal: false, r: 1.5, tip: 0.6, text: 'Nhìn con ngựa sắt', act: (c) => c.say([K, 'Thằng bé mang nó ra đây. Đặt đúng ngôi của Dorgrin.']) },
    pick('dây đàn', { piece: 'dây đàn', at: city(-5, 10.4, { y: 0.45 }), when: late, tip: 0.6, scale: 1.3, text: 'Xin sợi dây đàn đứt của Lorcan', item: 'item_lute_string', line: () => [[PI, ends4('hát') === 'GIVEN' ? 'Dây đứt thì chú lấy đi. Cháu giữ cái chỗ nó buộc vào.' : 'Dây gì cơ ạ? ...Ừ thì chú lấy đi.']] }),
    pick('búa nhỏ', { piece: 'búa nhỏ', at: city(-62.8, 14.2, { y: 0.03 }), when: late, tip: 0.6, scale: 1.3, text: 'Xin cây búa nhỏ của Dorgrin', item: 'item_dwarf_hammer', line: () => [[GA, chose('dorgrin') === 'SAID' || pulled() ? 'Của ông ấy thì trả ông ấy. Cậu cầm đi, nhanh lên, kẻo tôi đổi ý.' : 'Búa trẻ con. Bỏ vào quan tài thì bỏ, tiếc làm gì.']] }),
    pick('còi Ilven', { piece: 'còi Ilven', at: city(-41, 15.2, { y: 0.03 }), when: late, tip: 0.6, scale: 1.6, text: 'Xin cái còi của Ilven', item: 'item_ilven_whistle', line: () => [[end('ngựa') === 'GIVE' && has('hild đi') ? GD : HI, chose('ilven') === 'SAID' || pulled() ? 'Tôi phạt anh ấy hai lần vì cái còi này.' : 'Còi cũ trong ngăn tủ. Thổi không kêu nữa.']] }),
    look('chuông vỡ', { piece: 'chuông vỡ', at: city(128, -34, { y: 0.02 }), tip: 0.6, when: () => late() && has('đánh thầy gọi hồn') && !has('thầy ở mộ'), text: 'Nhìn cái chuông vỡ', lines: 'Chuông nhỏ bằng nắm tay. Bên trong khắc toàn số hòm.' }),
  ],
  wilds: [{ id: 'thầy gọi hồn', at: (c) => c.city(128, -34), when: () => late() && at('mộ') < 3, r: 10, foes: [['necromancer', 0, 0, CALLER], ['skeleton', -2.6, 1.8], ['skeleton', 2.8, 1.4]], clear: (c) => c.h._toast('Tiếng chuông trong rừng tắt hẳn') }],
};
const corbin = (c) => c.scene(async () => {
  const k = at('mộ');
  if (end('mộ')) return tell(c, CB, end('mộ') === 'NAMED' ? (fed() ? 'Ban ngày có người đập. Ban đêm có người gõ. Tôi khắc lại thôi.' : 'Tôi không đóng bàn ghế cho ai nữa. Tôi ngồi đây, lỡ họ cần gì.') : 'Im. Im là tốt rồi, phải không?');
  if (k === 0) {
    await c.say(pulled() ? [CB, 'Cả trấn góp gỗ. Mười hai cái. Không có ai nằm vào.'] : [CB, 'Tay tôi cứ đo đúng mười hai cỡ người. Đóng xong mới hỏi mình đóng cho ai.'], [CB, 'Rỗng thì gió lùa, nó kêu. Phải có cái gì bỏ vào.']);
    if (await c.ask(count(...GIFTS) === 3 ? 'Ba món này là của họ.' : 'Tôi đi xin mấy món đồ của họ.', 'Gỗ tốt thế, đóng bàn đi.') !== 0) return; step('mộ', 1); c.save(); if (count(...GIFTS) < 3) return;
  }
  if (at('mộ') === 1) {
    if (count(...GIFTS) < 3) return tell(c, CB, 'Dây đàn chỗ con bé Pia. Búa ở Lò Rèn. Còi ở Đồn Vệ Binh. Ai giữ món nào cũng sẽ tiếc món ấy.');
    for (const q of ['item_lute_string', 'item_dwarf_hammer', 'item_ilven_whistle']) S.take_item(q); step('mộ', 2); c.save(); await tell(c, CB, 'Bỏ vào rồi. Hết kêu. Đêm nay hạ xuống, ban ngày người ta nhìn.');
  }
  if (at('mộ') === 2) { if (await till(c, 21, 'Chờ trời tối.')) await bury(c); return; }
  if (at('mộ') === 3) await carve(c);
});
const bury = async (c) => {
  const O = c.city(...YARD), calm = beat('thầy gọi hồn');
  await c.play(O, async (f) => {
    const co = f.take('corbin'); put(f, co, 3.4, 3, -0.4, -1); f.kael(5.8, 3.2, -1, -0.5); f.torchAttach(co); f.lamp(3.6, 1.6, 2.6, 2.2, 9, [1, 0.62, 0.3]); f.shot([2.6, 0.9, 1.6], { zoom: 0.94, look: 'night', instant: true }); for (let n = 0; n < 3; n++) { f.sfx('thud', 0.6); f.puff(-1 + n * 2, 0.2, 1.8, [0.45, 0.38, 0.28], 8, 0.9); await c.wait(0.7); } await c.say([CB, 'Cái thứ mười hai.']);
    if (calm) { await c.wait(1.6); await f.focus([3.6, 1, 2.4], 1, 0.66); return c.say([CB, 'Lạ. Đêm nào trong rừng cũng có tiếng chuông. Đêm nay thì không.']); }
    for (let n = 0; n < 3; n++) { c.sfx('clang', -16, 2.7); await c.wait(0.6); } f.face(co, 1, -0.6); const n = f.extra('necromancer', 11, -4, { dir: [-1, 0.4] }); n.spr.pixel_size = CALLER.px; f.lamp(11, 1.6, -3.6, 2, 6, [0.55, 0.45, 1]); await f.focus([9.6, 1.1, -3.4], 1.4, 0.84); await c.wait(1.6); void n; await f.focus([0, 0.7, 0], 1, 0.94); const b = f.prop('quan tài bật nắp', 0, 0.03, 0); void b; for (let k = 0; k < 6; k++) { const [x, z] = GX(k * 2); f.sfx('chop', 0.7, 0.6); f.puff(x, 0.5, z, [0.5, 0.45, 0.6], 8, 0.9); f.shake(0.05, 0.2); await c.wait(0.24); } for (const k of [1, 4, 7, 10]) { const [x, z] = GX(k); const q = f.extra('skeleton', x, z, { dir: [1, 0.6], alpha: 0 }); f.fade(q, 1, 0.6); } await c.wait(1.2);
  });
  if (!calm) { const X = O.x, Z = O.z; if (!await c.waves([[['skeleton', X - 3, Z - 4], ['skeleton', X + 2, Z - 4.4], ['skeleton_bow', X - 6, Z - 3]], [['necromancer', X + 9, Z - 5, CALLER], ['skeleton', X - 2, Z + 4], ['skeleton', X + 5, Z + 4]]], O, 40)) return; got('đánh thầy gọi hồn'); got('thầy ở mộ'); c.sfx('clang', -4, 2.2); }
  step('mộ', 3); c.save(); await carve(c);
};
const carve = async (c) => {
  let i; const O = c.city(...YARD);
  await c.play(O, async (f) => {
    const co = f.take('corbin'); put(f, co, 1.1, -1.1, 0, -1); f.kael(3, -0.2, -0.9, -0.4); f.shot([1.2, 0.8, -1.6], { zoom: 0.62, look: 'dawn', instant: true }); await c.wait(1.2); f.sfx('stone'); await c.say([CB, 'Đục đây. Khắc gì?']); i = await c.ask('Khắc tên họ lên.', 'Để trống.');
    if (i === 0) { const m = f.prop('mộ tên', 0, 0.03, 0); m.visible = false; for (let k = 0; k < 5; k++) { f.sfx('stone', 1, 1.2); f.puff(1, 0.75, -2, [0.7, 0.68, 0.62], 6, 0.5); await c.wait(0.42); } m.visible = true; await f.focus([0, 0.7, -1.9], 1.4, 0.84); await c.wait(2); f.look('night'); await c.wait(0.8); await swing(c, 3); f.face(co, 0, 1); await f.focus([1.1, 0.9, -1.2], 0.9, 0.56); await c.wait(1.6); }
    else { f.sfx('clang', 0.6, 0.8); await c.wait(0.8); await f.walk(co, 6, 2.4, 1); f.look('default'); const n = f.extra('nessa', -6.6, 0.4, { dir: [1, -0.4] }); await f.walk(n, -1, -0.5, 1.2); f.face(n, 0, -1); f.kneel(n); const b = f.prop('bát trước mộ', -1, 0.03, -1.2); await f.focus([-0.8, 0.6, -1.2], 1, 0.56); await c.wait(1.6); f.sfx('clang', 0.5, 1.4); await c.anim(1.4, (u) => { b.position.x = f.o.x - 1 + u * 2; }); f.kneel(n, false); await c.wait(1.6); }
  });
  if (i === 0) got('ngày khắc', day(c)); if (end('thép') === 'OUT') got('đặt ngựa'); close(c, 'mộ', i ? 'BLANK' : 'NAMED', 'Mười Hai Quan Tài Rỗng', 40);
};

// ============================================================ 9. Giấy Của Người Đã Mất
const YARDW = [56, 21], INK = [[54.4, 20.6], [49.9, 15], [49.9, 6], [43, 0.6], [33, 0.4], [24, -2], [17.4, -8], [14.4, -12.2]];
const PAPERS = {
  key: 'giấy', name: 'Giấy Của Người Đã Mất',
  steps: ['', 'Đi theo người mang giấy tên Joric tới Khu Kho Bãi phía tây trấn', 'Lần theo vệt mực xanh từ Khu Kho Bãi', 'Đêm xuống, canh ở Khu Kho Bãi', 'Lên gác đồng hồ Thương Hội nói với Merle'],
  ends: { BURN: 'Khuôn dấu cháy hết. Mười tám người bị dắt ra ngoài rào trong một buổi sáng.', KEEP: 'Mười tám người có mái nhà. Hai người lính không ai trả lời thay. Mỗi sáng Nessa múc cháo cho một người khách tên Joric.' },
  cast: [
    { id: 'gác cổng nam', sheet: 'guard1', at: city(4.6, 57.2), face: [0, 1], still: true, when: late, fresh: () => at('giấy') === 0, goal: () => at('giấy') === 0, act: (c) => gate(c) },
    { id: 'người tên Joric', sheet: 'boatwright', tint: [0.92, 0.9, 0.88], at: city(...YARDW), face: [-0.5, 1], when: () => late() && end('giấy') !== 'BURN', goal: () => at('giấy') === 1, act: (c) => stranger(c), say: () => ['Bánh nguội cũng là bánh.'] },
    { id: 'merle', sheet: 'shopper', zone: 'dl_clock', at: [1.9, -2], r: 3.2, face: [0, 1], still: true, when: () => late() && end('giấy') !== 'BURN', goal: () => at('giấy') === 2 || at('giấy') === 4, act: (c) => merle(c) },
    { id: 'em Merle', sheet: 'boy', zone: 'dl_clock', at: [-2, 1], when: () => end('giấy') === 'KEEP', act: (c) => tell(c, 'Em trai Merle', 'Em tên... để em xem giấy đã.') },
  ],
  things: [
    { id: 'cửa dl_clock', at: city(13.6, -13.6), when: late, r: 2.5, goal: false, text: 'Lên gác đồng hồ Thương Hội', act: (c) => c.enter('dl_clock') }, exit('dl_clock', -0.6, 2.8),
    ...INK.map(([x, z], i) => ({ id: `vết mực ${i + 1}`, piece: 'vết mực', at: city(x, z, { y: 0.02 }), ry: i, scale: 1.3, when: () => late() && at('giấy') === 2 })),
    { id: 'canh kho bãi', at: city(YARDW[0] - 2, YARDW[1] + 2), when: () => at('giấy') === 3, r: 3, tip: 1.6, text: 'Canh ở đây tới khuya', act: (c) => c.scene(async () => { if (await till(c, 23, 'Ngồi chờ sau đống hòm.')) await raid(c); }) },
    look('hai người dưới bạt', { piece: 'hai người dưới bạt', at: city(YARDW[0] + 4, YARDW[1] + 2.6), r: 2.2, tip: 1, when: () => at('giấy') === 4, text: 'Nhìn tấm bạt', lines: 'Hai người lính gác cổng nam. Mũ vẫn để ngay ngắn.' }),
    look('tro khuôn dấu', { zone: 'dl_clock', piece: 'khuôn dấu cháy', at: [-1.2, 1.1], r: 1.7, tip: 0.7, when: () => end('giấy') === 'BURN', text: 'Nhìn đống khuôn dấu', lines: 'Còn một tờ giấy chưa ghi tên, cháy mất nửa.' }),
  ],
  wilds: [{ id: 'mai phục', at: (c) => c.city(112, 18), when: () => late() && at('giấy') < 4 && !end('giấy'), r: 10, foes: [['raider', -1.6, 1, { tint: [1.05, 0.5, 0.44], display_name: 'Cướp Khăn Đỏ' }], ['bandit', 2.2, 1.4, { tint: [1.05, 0.5, 0.44], display_name: 'Cướp Khăn Đỏ' }], ['bandit', 0.4, -2, { tint: [1.05, 0.5, 0.44], display_name: 'Cướp Khăn Đỏ' }]], clear: (c) => c.h._toast('Bọn rình ngoài rào tan') }],
};
const gate = (c) => c.scene(async () => {
  if (end('giấy') === 'BURN') return tell(c, GD, 'Soi từng tờ. Lệnh mới. Giấy cậu thì... được rồi, đi đi.');
  if (end('giấy') === 'KEEP') return tell(c, GD, 'Hai thằng bạn tôi nằm ngoài kia. Chưa ai hỏi được kẻ nào mở cổng.');
  if (at('giấy')) return tell(c, GD, 'Người tên Joric vào Khu Kho Bãi, phía tây.');
  if (pulled()) { await tell(c, GD, 'Giấy đề tên Joric. Dấu thật.'); await c.wait(1.2); await tell(c, GD, 'Tôi vác quan tài của Joric. Cậu đi theo anh ta giùm tôi.'); } else await tell(c, GD, 'Có anh Joric nào vừa vào, giấy đúng dấu. Mà tên nghe quen quá, tôi cứ thấy gờn gợn.');
  if (await c.ask('Để tôi đi theo xem.', 'Đúng dấu thì cho qua.') === 0) { step('giấy', 1); c.save(); }
});
const stranger = (c) => c.scene(async () => {
  if (at('giấy') !== 1) return tell(c, JO, end('giấy') ? 'Joric. Tôi tên Joric. Đấy, không phải nhìn giấy nữa.' : 'Tôi làm việc thôi. Hỏi gì thì hỏi ông chủ kho.');
  await c.play(c.city(...YARDW), async (f) => { const j = f.take('người tên Joric'); put(f, j, 0, 0, 0.6, 0.8); f.kael(1.6, 1.3, -0.8, -0.7); f.shot([0.3, 1, 0.2], { zoom: 0.66 }); await c.wait(0.8); await c.say([K, 'Anh tên gì?']); const p = f.prop('giấy thông hành', 0.25, 0.85, 0.4); p.rotation.x = 0.9; f.sfx('paper'); await f.focus([0.25, 0.95, 0.35], 0.9, 0.4); await c.wait(1.8); await c.say([JO, 'Joric.']); await c.wait(0.8); f.drop(p); f.prop('vết mực', 0.5, 0.02, 0.9); await f.focus([0.5, 0.2, 0.9], 0.9, 0.36); await c.wait(1.2); await c.say([K, 'Mực xanh. Còn ướt.']); });
  step('giấy', has('gặp Merle') ? 3 : 2); c.save(); if (has('gặp Merle')) await c.say([K, 'Mực của Merle, trên gác đồng hồ.']);
});
const merle = (c) => c.scene(async () => {
  const k = at('giấy');
  if (end('giấy') === 'KEEP') return tell(c, ME, 'Tờ thứ hai mươi. Người ta vẫn tới.');
  if (k === 4) return seal(c);
  if (k === 3) return tell(c, ME, 'Khu Kho Bãi. Đêm nay. Đừng nói là tôi bảo.');
  if (k < 2 && has('gặp Merle')) return tell(c, ME, 'Cậu lại lên. Tôi vẫn ở đây thôi.');
  await c.play('dl_clock', async (f) => {
    const m = f.take('merle'); put(f, m, 1.9, -2, 0, 1); f.kael(-0.2, 1.4, 0.7, -0.8); f.shot([-1.6, 1.7, -2.4], { zoom: 0.66, instant: true }); c.sfx('clang', -24, 0.6); await f.focus([1.9, 1, -1.4], 2.4, 0.6); await c.wait(1.2); await c.say([ME, 'Ambrose dạy tôi chữ này. Tôi lấy tên những người không còn nữa. Sổ cũ có sẵn, không ai tới đòi.']);
    await f.focus([2.96, 0.9, 0.9], 1, 0.42); await c.wait(1); await c.say([ME, 'Tờ để riêng này là của em trai tôi. Nó đang ở trên đường.'], ...(chose('colm') ? [[ME, 'Còn tờ kia của chị Runa, trại ngoài cổng bắc.']] : [])); await c.wait(0.4);
  });
  got('gặp Merle'); if (k === 2) { await tell(c, ME, 'Có một tờ tôi bán nhầm người. Hắn hỏi giờ đổi gác. Đêm nay cậu xuống Khu Kho Bãi đi.'); step('giấy', 3); } c.save();
});
const raid = async (c) => {
  const O = c.city(...YARDW), { x, z } = O, t = { tint: [1.05, 0.5, 0.44], display_name: 'Cướp Khăn Đỏ' }, a = [['raider', x + 9, z + 3, t], ['bandit', x + 10, z - 1, t]], b = [['raider', x + 9, z, t], ['bandit', x + 8, z + 5, t]];
  if (!beat('mai phục')) { a.push(['bandit', x + 11, z + 5, t]); b.push(['brute', x + 11, z + 1, t]); } if (end('ca') === 'RUN') { a.push(['raider', x + 12, z + 1, t]); b.push(['bandit', x + 12, z + 4, t]); }
  c.sfx('horn', -8, 0.6); await c.say([GD, 'Cổng mở! Ai mở cổng từ bên trong?']); if (!await c.waves([a, b], O, 42)) return; got('đánh mai phục');
  await go(c, YARDW[0] + 2, YARDW[1] + 3, 6.2, async (f) => { f.prop('hai người dưới bạt', 1.6, 0, 0); const a1 = f.extra('guard1', 0, 0.4, { dir: [1, -0.2] }), a2 = f.extra('guard2', 3.5, 0.7, { dir: [-1, -0.2] }); f.kael(-1.6, 1.8, 1, -0.6); f.shot([1.4, 0.7, 0], { zoom: 0.76, look: 'dawn', instant: true }); await c.wait(2); void a1; await f.nod(a2); await c.wait(1.6); });
  step('giấy', 4); c.save();
};
const seal = async (c) => {
  let i;
  await c.play('dl_clock', async (f) => {
    const m = f.take('merle'); put(f, m, 1.9, -2, 0, 1); f.kael(0.2, 0.9, 0.6, -0.8); f.shot([1.5, 1, -1], { zoom: 0.7, instant: true }); await c.wait(1); await c.say([K, 'Hai người lính nằm dưới tấm bạt.'], [ME, 'Tôi nghe chuông rồi. Mười tám tờ kia toàn là người tử tế. Cậu muốn tôi làm gì?']); i = await c.ask('Đốt hết khuôn dấu.', 'Cứ làm tiếp. Tôi không thấy gì hết.');
    if (i === 0) { await f.kaelWalk(0.3, -0.4, 1.6); f.sfx('clang'); const b = f.prop('khuôn dấu cháy', -1.2, 0.02, 1.1); f.sfx('ember'); f.lamp(-1.2, 1, 1.1, 2.2, 6, [1, 0.5, 0.2]); f.turn(-1, 0.8); await f.focus([-0.9, 0.5, 0.9], 0.9, 0.6); await c.wait(1.2); void b; await f.focus([0.2, 1, 0], 0.7, 0.8); await f.walk(m, 0.4, -2.1, 2.4); await f.walk(m, -0.2, -0.4, 2.6); await c.say([ME, 'Em tôi sắp tới nơi rồi!']); }
    else { f.face(m, 0, 1); f.sfx('stone', 0.5, 1.4); await f.focus([1.8, 0.95, -1.2], 1, 0.46); await c.wait(1.8); }
  });
  if (i === 0) {
    put({ o: c.h.ZONE_OFFSETS.dl_clock, face: () => {} }, c.who('merle'), 0, 0); if (!await c.duel('merle', { name: 'Merle', hp: 105, dmg: 11, speed: 3.2, toast: 'Merle cầm dao khắc lao vào!' })) return;
    await go(c, 0, 58, 7.5, async (f) => { const g1 = f.extra('guard1', 2.6, -1.6, { dir: [-1, 0] }); f.kael(-4.4, -1.6, 1, 0.1); f.shot([0, 1, 0], { zoom: 1.02, look: 'dawn', instant: true }); const l = [['boatwright', 0], ['hanna', 1], ['boy2', 2], ['farmer', 3], [chose('colm') ? 'runa' : 'lady', 4], ['grandma', 5]].map(([q, n]) => f.extra(q, (n % 2) * 0.9 - 0.5, -3.4 - n * 1.1, { dir: [0, 1], tint: POOR })); await Promise.all(l.map((a, n) => f.walk(a, (n % 2) * 0.9 - 0.5, 7.5 - n * 1.1, 1.3))); void g1; await c.wait(1); });
  } else {
    await go(c, 38, 15.6, 7.5, async (f) => { const n = f.extra('nessa', 0.2, -0.4, { dir: [0.6, 1] }), j = f.extra('boatwright', 1.9, 0.5, { dir: [-1, -0.4] }); f.kael(-3, 1.9, 1, -0.5); f.prop('bát thừa', 0.5, 0.8, 0.05); f.shot([0.8, 1, 0], { zoom: 0.66, look: 'dawn', instant: true }); await c.wait(1.2); await c.say([NE, 'Cậu tên gì để tôi ghi?'], [JO, 'Joric.']); if (pulled() || chose('joric') === 'SAID') { f.sfx('clang', 0.6, 1.5); await f.focus([0.4, 1, -0.1], 0.9, 0.44); await f.nod(n); await c.wait(2.2); } else { await c.wait(0.8); await c.say([NE, 'Tên hay. Ngồi đi.']); } void j; await c.wait(1); });      // tay chị dừng lại ở cái tên ấy
  }
  close(c, 'giấy', i ? 'KEEP' : 'BURN', 'Giấy Của Người Đã Mất', 30);
};

// ============================================================ 10. Nhà Có Ba Đứa Nhỏ
const HOME = [22.2, 47.8], TREE = [28, 108], STEPS = [[9.4, 51.8], [12.4, 51.6], [15.6, 51.2], [18.8, 50.4], [21.2, 49.2]], TWIG = [[16, 69], [19, 79], [23, 89], [26, 98]], WOOD = 200;
const KIDS = {
  key: 'nhà', name: 'Nhà Có Ba Đứa Nhỏ',
  steps: ['', 'Lần theo dấu chân bé xíu từ chuồng gà ở Xóm Nam', 'Tìm Wick theo những cành khô rơi ở phía nam, ngoài rào', 'Về căn nhà ở Xóm Nam nói chuyện với Linnet'],
  ends: { SPLIT: 'Mỗi nhà một đứa. Cả ba qua được mùa đông. Đêm nào Linnet cũng đứng dưới hai ô cửa sổ.', TOGETHER: 'Ba đứa vẫn ngủ chung một giường. Linnet đi vác hàng, và nhóm bếp bằng tay trái.' },
  cast: [
    { id: 'người ở xóm', sheet: 'hanna', tint: [0.92, 0.86, 0.9], at: city(8, 50), face: [0, 1], when: late, fresh: () => at('nhà') === 0, goal: () => at('nhà') === 0, act: (c) => neighbour(c) },
    { id: 'linnet', sheet: 'girl', zone: 'dl_kids', at: [-1.2, -0.9], r: 2.4, when: () => late() && end('nhà') !== 'SPLIT', goal: () => at('nhà') === 1 || at('nhà') === 3, act: (c) => linnet(c) },
    { id: 'posy', sheet: 'fisher_girl', scale: 0.72, zone: 'dl_kids', at: [1, 0.5], when: () => late() && end('nhà') !== 'SPLIT', act: (c) => tell(c, PO, end('bột') === 'SHUT' ? 'Bụng con đau. Cháo trắng lắm.' : 'Áo kia của bố. Áo kia của mẹ. Bố mẹ đi chợ.') },
    { id: 'wick', sheet: 'boy', scale: 0.88, zone: 'dl_kids', at: [-0.1, 1.5], when: () => has('wick') && end('nhà') !== 'SPLIT', act: (c) => tell(c, WK, 'Củi cháu nhặt đấy. Ba con sói, cháu đếm đủ.') },
    { id: 'wick trên cây', sheet: 'boy', scale: 0.88, at: city(TREE[0] + 1, TREE[1] + 0.35, { y: 1.9 }), still: true, face: [0, 1], when: () => false, act: null },
    { id: 'linnet đêm', sheet: 'girl', at: city(-11.5, 37.6), face: [0, -1], still: true, when: (c) => end('nhà') === 'SPLIT' && c.h._is_night, act: (c) => tell(c, LI, 'Em nó ngủ rồi. Chú đừng gõ cửa.') },
    { id: 'posy nhà mới', sheet: 'fisher_girl', scale: 0.72, at: city(-10, 37.4), face: [0, 1], when: (c) => end('nhà') === 'SPLIT' && !c.h._is_night, act: (c) => tell(c, PO, 'Mẹ cháu ở trong nhà. Chị kia hay đứng ngoài này là ai hả chú?') },
  ],
  things: [
    { id: 'cửa dl_kids', at: city(...HOME), when: () => late(), r: 2.3, goal: false, text: () => (end('nhà') === 'SPLIT' ? 'Nhìn qua cửa sổ' : 'Gõ cửa căn nhà khói thấp'), act: (c) => (end('nhà') === 'SPLIT' ? c.say([K, 'Bếp nguội. Trên mắc còn hai chiếc áo.']) : c.enter('dl_kids')) }, exit('dl_kids', 2, 2.5),
    { id: 'dấu vôi', piece: 'dấu vôi', at: city(HOME[0] - 1.1, HOME[1] - 1.16, { y: 1.5 }), when: () => late() && end('khoá') === 'RETURN' },
    ...STEPS.map(([x, z], i) => ({ id: `dấu chân ${i + 1}`, piece: 'dấu chân bé', at: city(x, z, { y: 0.02 }), ry: 1.35, scale: 1.3, when: () => at('nhà') === 1 })),
    { id: 'vỏ trứng', piece: 'vỏ trứng', at: city(18, 49.6, { y: 0.02 }), when: () => late() && at('nhà') < 2, goal: false, r: 1.5, tip: 0.5, text: 'Nhìn vỏ trứng', act: (c) => c.say([K, 'Vỏ trứng. Dấu chân bé bằng bàn tay.']) },
    ...TWIG.map(([x, z], i) => ({ id: `cành khô ${i + 1}`, piece: 'cành khô', at: city(x, z), ry: i * 2, scale: 1.4, when: () => late() && !has('wick') })),
    { id: 'cây của Wick', piece: 'cây của Wick', at: city(...TREE), when: late, solid: [[0, 0, 0.5, 0.5, 2.4]] },
    { id: 'bế Wick', at: city(TREE[0] + 0.6, TREE[1] + 1.1), when: () => late() && !has('wick'), get goal() { return at('nhà') === 2; }, r: 2.6, tip: 2.6, text: 'Gọi đứa bé trên cây', act: (c) => rescue(c) },
  ],
  wilds: [{ id: 'sói cây', at: (c) => c.city(TREE[0], TREE[1] + 1.6), when: () => late() && !has('wick'), r: 9, foes: [['wolf', -2, 0.6], ['wolf', 2.2, 1], ['wolf', 0.2, 2.6]], clear: (c) => c.h._toast('Bầy sói bỏ đi. Có đứa bé trên cây') }],
};
const neighbour = (c) => c.scene(async () => {
  if (end('nhà')) return tell(c, WO, end('nhà') === 'SPLIT' ? 'Con bé nhà tôi ngoan. Nó gọi tôi bằng mẹ rồi.' : 'Trứng tôi để sẵn ngoài thềm. Không đứa nào lấy nữa.');
  if (at('nhà')) return tell(c, WO, pulled() ? 'Tôi nhớ bố mẹ chúng là ai. Cậu đừng bắt tôi nói.' : 'Ba đứa ấy hả? Tôi tưởng con nhà bên cạnh.');
  await tell(c, WO, 'Ai cứ lấy trứng trong chuồng nhà tôi. Lấy đúng ba quả, xếp lại rơm tử tế.'); if (await c.ask('Để tôi xem dấu chân.', 'Ba quả trứng thôi mà.') === 0) { step('nhà', 1); c.save(); }
});
const linnet = (c) => c.scene(async () => {
  const k = at('nhà');
  if (end('nhà')) return tell(c, LI, 'Tay này không nắm lại được. Tay kia cháu tập rồi.');
  if (k < 2) {
    await c.play('dl_kids', async (f) => { const l = f.take('linnet'), p = f.take('posy'); put(f, l, -0.5, -2.1, 0, -1); put(f, p, 1.1, 0.4, 0, -1); f.kael(1.4, 1.5, -0.8, -0.8); f.shot([0, 1, -1.6], { zoom: 0.72, instant: true }); await c.wait(1); f.sfx('cloth'); await f.focus([0, 1.45, -2.4], 1.2, 0.5); await c.wait(1.6); f.face(l, 0.5, 0.9); await f.focus([-0.2, 0.9, -1.2], 0.9, 0.66); await c.say([LI, 'Trứng cháu sẽ trả. Chú đừng nói với ai. Người ta đếm ra ba đứa thì người ta chia.'], [LI, has('wick') ? 'Wick kể có người bế nó về. Là chú ạ?' : 'Wick đi nhặt củi từ sáng. Nó bảy tuổi. Nó chưa về.']); });
    step('nhà', has('wick') ? 3 : 2); c.save(); if (at('nhà') !== 3) return;
  }
  if (at('nhà') === 2) return tell(c, LI, 'Nó chui qua rào phía nam. Nó hay đánh rơi cành khô.');
  await beds(c);
});
const rescue = (c) => c.scene(async () => {
  if (!beat('sói cây')) return c.say([WK, 'Ba con! Chú coi chừng!']);
  await c.play(c.city(...TREE), async (f) => { const w = f.extra('boy', 1, 0.35, { dir: [0, 1], scale: 0.88 }); w.lift = 1.75; f.kael(1.1, 1.7, 0, -1); const b = f.prop('bó củi', 1.05, 2.3, 0.6); f.shot([0.8, 1.5, 0.4], { zoom: 0.76 }); await c.wait(1.6); await c.say([WK, 'Chú đỡ củi trước.']); await f.kaelWalk(0.1, 1, 1); f.kael(0.1, 1, 1, -0.2); w.setPose('kneel', { loop: false, frame: 2 }); await c.anim(0.5, (u) => { w.lift = 1.75 * (1 - u * u); w.z = f.o.z + 0.35 + u * 0.2; b.position.y = f.o.y + 2.3 - 1.65 * u * u; b.position.x = f.o.x + 1.05 - 0.6 * u; }); w.lift = 0; w.setPose('kneel', { loop: false, frame: 4 }); f.sfx('thud', 0.4); await f.focus([0.7, 0.9, 0.6], 0.8, 0.5); w.setPose(null); f.face(w, -1, 0.3); await c.wait(1.8); });
  got('wick'); if (at('nhà') === 2) step('nhà', 3); c.save(); const p = c.city(HOME[0] - 0.4, HOME[1] + 1.4); await c.carry(p.x, p.z); await c.say([WK, 'Nhà cháu đây. Chị Linnet sắp mắng cháu rồi.']);
});
const beds = async (c) => {
  let i;
  for (;;) {
    await c.play('dl_kids', async (f) => { const l = f.take('linnet'), p = f.take('posy'), w = f.take('wick'); put(f, l, 0.5, -0.6, 0.4, 1); put(f, p, 1, -0.2, 0, 1); put(f, w, 0.1, -1, 0.4, 1); f.kael(-1.6, 1.2, 1, -0.6); [['hanna', 0.9, 2.1], ['farmer', 1.8, 1.9], ['grandma', 2.4, 0.4]].forEach(([q, x, z]) => f.extra(q, x, z, { dir: [-0.4, -1], tint: [0.9, 0.85, 0.84] })); f.shot([0.5, 0.9, 0], { zoom: 0.86, instant: true }); await c.wait(1.2); await c.say([WO, 'Sắp rét rồi. Ba nhà chúng tôi nuôi được. Mỗi nhà một đứa. Củi cho cả căn này qua mùa đông phải hai trăm vàng, ai lo nổi.']); await f.focus([0.5, 0.8, -0.5], 0.9, 0.56); f.face(p, -1, 0); await c.wait(1.4); i = await c.ask('Mỗi nhà một đứa.', `Ở với nhau. Tiền củi tôi để đây.`); });
    if (i === 0 || c.show || S.gold() >= WOOD) break; await c.say([K, 'Tôi không có đủ.']);
  }
  if (i === 1) c.gold(-WOOD);
  if (i === 0) {
    await go(c, -11.5, 37.8, 22, async (f) => { c.h._player_spr.visible = false; const l = f.extra('girl', 5, 1, { dir: [-1, 0] }); f.lamp(0.9, 1.5, -1.2, 1.8, 5, [1, 0.74, 0.4]); f.shot([1, 1, -0.2], { zoom: 0.82, look: 'night', instant: true }); await f.walk(l, 0.9, 0.2, 1); f.face(l, 0, -1); await f.focus([0.9, 1.1, -0.4], 1, 0.56); await c.wait(2); await f.walk(l, -6, 0.9, 1); await c.wait(0.4); });
    await go(c, -11.5, 37.8, 8, async (f) => { c.h._player_spr.visible = false; const m = f.extra('hanna', -0.6, -0.4, { dir: [0.6, 1] }), p = f.extra('fisher_girl', 0.2, 0.2, { dir: [-0.6, -0.6], scale: 0.72 }), l = f.extra('girl', 3, 1.2, { dir: [-1, -0.3] }); f.shot([0.8, 0.9, 0.3], { zoom: 0.76, look: 'dawn', instant: true }); await c.wait(1.2); await c.say([PO, 'Mẹ ơi, chị kia là ai?']); f.face(m, 1, 0.4); await c.wait(1.2); await f.nod(l); await f.walk(l, 7, 1.6, 0.9); c.h._player_spr.visible = true; });
  } else {
    await c.play('dl_kids', async (f) => { const l = f.take('linnet'), p = f.take('posy'), w = f.take('wick'); l.hidden = p.hidden = w.hidden = true; c.h._player_spr.visible = false; const a = [['boy', 1.45, 0.88], ['girl', 2.1, 1], ['fisher_girl', 2.7, 0.72]].map(([q, x, s2]) => { const t = f.extra(q, x, -1.75, { dir: [0, 1], scale: s2 }); t.lift = 0.1; return t; }); void a; f.shot([2, 0.8, -1.5], { zoom: 0.62, look: 'night', instant: true }); await c.wait(2.6); c.h._player_spr.visible = true; });
    await go(c, 54, 20.6, 9, async (f) => { c.h._player_spr.visible = false; const l = f.extra('girl', -2.4, 0.6, { dir: [1, 0] }), j = f.extra('porter', 1.8, -0.2, { dir: [-1, 0.4] }), b = f.prop('bao bục', -2.2, 0.75, 0.7); b.scale.setScalar(0.55); f.shot([-0.4, 0.9, 0.2], { zoom: 0.76, look: 'dusk', instant: true }); const g2 = f.walk(l, 0.2, 0.4, 0.8); await c.anim(3.2, () => { b.position.x = l.x + 0.1; b.position.z = l.z + 0.12; }); await g2; await c.anim(0.25, (u) => { b.position.y = f.o.y + 0.75 * (1 - u * u); }); f.sfx('thud'); f.shake(0.06, 0.25); f.kneel(l); f.face(j, -1, 0.2); await f.focus([0.3, 0.7, 0.4], 0.8, 0.5); f.tremble(l, 1.4); await c.wait(2.4); c.h._player_spr.visible = true; });
    const p = c.city(HOME[0], HOME[1] + 1); await c.carry(p.x, p.z, null, true);
  }
  c.h._player_spr.visible = true; close(c, 'nhà', i ? 'TOGETHER' : 'SPLIT', 'Nhà Có Ba Đứa Nhỏ', 0);
};

export const EAST = [GROVE, HORSE, COFFIN, PAPERS, KIDS];
export { Mail };
export const eastRun = { rừng: (c) => c.scene(() => seed(c)), ngựa: relief, mộ: (c) => c.scene(() => carve(c)), giấy: (c) => c.scene(() => seal(c)), nhà: (c) => c.scene(() => beds(c)), 'mộ đêm': (c) => c.scene(() => bury(c)) };
