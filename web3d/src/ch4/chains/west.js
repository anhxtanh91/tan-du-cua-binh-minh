// Chuỗi 1 tới 5: Bột Trắng, Vở Diễn Cuối Cùng, Ba Chiếc Chìa Khoá, Người Trực Ba Ca, Sau Cánh Cửa Thép.
import { end as end3 } from '../../ch3/chains/kit.js';
import { SaveManager as S } from '../../ch1/saveManager.js';
import { chose, ends4, fed, g, pulled } from '../quest.js';
import { Wilds, at, city, close, count, door, early, end, exit, go, got, has, inner, K, look, pick, put, step, till } from './kit.js';

const WI = 'Thủ kho Wilmot', EL = 'Sơ Elspeth', SA = 'Sabine', KID = 'Lũ trẻ', BA = 'Quý ông Bastian', PE = 'Perrin', EM = 'Emmon', HI = 'Đội trưởng Hild', BO = 'Cậu bé', GU = 'Bà Gunnild', GA = 'Garrod', DAM = 'Đám người';
const DARK = [0.22, 0.24, 0.36], RED = [1.05, 0.5, 0.44], BASTIAN = [0.9, 0.86, 0.95], DWARF = 0.8;
const beat = Wilds.beat, tell = (c, who, ...l) => c.say(...l.map((t) => [who, t]));

// ============================================================ 1. Bột Trắng
const TRAIL = [[44, 36.6], [38, 37.6], [31, 37.3], [23, 37.4], [14, 37.3], [5, 36.6], [1.4, 29], [-1, 21], [-10, 19.6], [-19, 19.6], [-26, 18.6]];
const marks = (c) => inner(c, 'dl_store').marks.set(ends4('rào') === 'OPENED' ? 40 : 62);
const WHITE = {
  key: 'bột', name: 'Bột Trắng',
  steps: ['', 'Đêm xuống, canh Kho Chung cùng thủ kho Wilmot', 'Lần theo vệt bột rơi trên đá', 'Về Kho Chung nói với Wilmot', 'Xe bột từ Làng Lúa Vàng chưa tới. Ra đường phía nam trấn tìm xe, đẩy về kho', 'Đêm xuống, vào Kho Chung'],
  ends: { OPEN: 'Cửa kho mở. Không ai phải ăn vôi nữa. Một bà cụ nằm lại trước cửa, tay còn nắm cái rá.', SHUT: 'Wilmot rây tiếp. Cháo loãng và trắng. Có một cái nôi đem ra phơi nắng rồi không ai đem vào.' },
  cast: [
    { id: 'wilmot', sheet: 'oldman1', at: city(37, 36.6), face: [0, 1], still: true, when: (c) => early() && !(at('bột') === 5 && c.h._is_night), fresh: () => at('bột') === 0, goal: () => [0, 1, 3].includes(at('bột')) || (at('bột') === 4 && has('xe về')), act: (c) => wilmot(c), say: () => (end('bột') ? null : ['Hai mươi bao. Hai mươi mốt. Để tôi đếm lại.', 'Kho còn đầy. Cứ nói với mọi người là kho còn đầy.']) },
    { id: 'wilmot_in', sheet: 'oldman1', zone: 'dl_store', at: [0.5, -1.72], r: 3.6, face: [0, 1], still: true, when: () => at('bột') === 5, goal: () => true, act: (c) => sieve(c) },
    { id: 'elspeth', sheet: 'aldous', tint: [0.94, 0.94, 1.02], at: city(-31.4, 17.2), face: [0.3, 1], when: early, goal: () => at('bột') === 2, act: (c) => nun(c), say: () => ['Còn nóng đấy.', 'Cháo này của ai tới trước.'] },
  ],
  things: [
    { id: 'nồi cháo sơ', piece: 'nồi cháo sơ', at: city(-32.9, 17.6), when: early, solid: [[0, 0, 0.9, 0.8, 0.9]] },
    ...TRAIL.map(([x, z], i) => ({ id: `vệt bột ${i + 1}`, piece: 'vệt bột', at: city(x, z, { y: 0.02 }), ry: i * 1.3, when: () => at('bột') === 2, r: 1.5, tip: 0.5, text: 'Xem vệt bột', act: (c) => c.say([K, i < 5 ? 'Bột. Còn khô.' : 'Vệt bột đi về phía Nhà Nguyện.']) })),
    { id: 'xe bột', piece: 'xe bột', at: city(5, 100), ry: 0.4, when: () => early() && !has('xe về'), goal: false, r: 3, tip: 1.6, solid: [[0, 0, 2.4, 1.4, 1.2]], text: 'Đẩy xe bột về Kho Chung', act: (c) => cart(c) },
    { id: 'xe ở kho', piece: 'xe bột', at: city(45.6, 37.8), ry: 1.5, when: () => has('xe về') && at('bột') < 5, goal: false, solid: [[0, 0, 2.4, 1.4, 1.2]] },
    { id: 'cửa dl_store', at: city(40.4, 35.5), when: early, r: 2.4, goal: false, text: () => (at('bột') === 5 ? 'Vào Kho Chung' : 'Nhìn cửa Kho Chung'), act: (c) => storeDoor(c) },
    exit('dl_store', 3.4, 3),
    { id: 'rá của bà cụ', piece: 'cái rá', at: city(41.3, 36.4, { y: 0.02 }), when: () => end('bột') === 'OPEN', goal: false, r: 1.8, tip: 0.6, text: 'Nhìn cái rá', act: (c) => c.say([K, 'Không ai nhặt. Bột trong rá còn nguyên.']) },
    { id: 'nôi phơi nắng', piece: 'nôi', at: city(11, 49.4, { y: 0.02 }), ry: 0.3, when: () => end('bột') === 'SHUT', goal: false, r: 1.8, tip: 0.9, text: 'Nhìn cái nôi', act: (c) => c.say([K, 'Chăn đã phơi khô. Không ai ra lấy vào.']) },
  ],
  wilds: [{ id: 'xe bột', at: (c) => c.city(5, 100), when: early, r: 9, foes: [['goblin', -2.6, 1.4], ['goblin', 2.7, 1.2], ['goblin', 0.4, 2.6], ['goblin_bow', -4.6, -2.4]], clear: (c) => c.h._toast('Xe bột không còn ai canh') }],
};
/** Kael đã đốt thửa ruộng hạt đen ở Chương 3. */
const burnt = () => end3('hạt') === 'BURNED';
const loc = (k) => at('bột') === k;
const cart = (c) => c.scene(async () => {
  if (!beat('xe bột')) return c.say([K, 'Bọn goblin còn quanh đây. Chưa đẩy đi được.']);
  if (await c.ask('Đẩy xe về Kho Chung.', 'Để đó đã.') !== 0) return;
  const p = c.city(43, 39.4); await c.carry(p.x, p.z, () => { got('xe về'); c.h._minutes = Math.min(1439, c.h._minutes + 30); }); c.save(); await c.say([K, 'Nặng hơn bột thường.']);
});
const storeDoor = (c) => c.scene(async () => {
  if (end('bột')) return c.say([K, end('bột') === 'OPEN' ? 'Cửa mở toang. Trong kho còn lại toàn bao trấu.' : 'Cửa cài then. Bên trong có tiếng rây.']);
  if (!loc(5)) return c.say([K, 'Ổ khoá to bằng nắm tay. Qua khe cửa thấy bao xếp tới nóc.']);
  if (!await till(c, 22, 'Chờ ở đây tới khuya.')) return; marks(c); await c.enter('dl_store');
});
const wilmot = (c) => c.scene(async () => {
  const k = at('bột');
  if (end('bột')) return tell(c, WI, end('bột') === 'OPEN' ? 'Hết rồi. Giờ thì ai cũng biết là hết rồi.' : fed() ? 'Kho còn đầy. Còn đầy mà, đúng không?' : 'Mười bao bột, năm bao vôi. Tôi làm được tới mùa gặt.');
  if (burnt() && !has('lúa muộn')) { got('lúa muộn'); await c.say([WI, 'Lúa từ Làng Lúa Vàng năm nay về muộn. Nghe nói cháy mất mấy thửa.']); }
  if (k === 0) {
    await c.say(...(has('xe về') ? [[WI, 'Xe này cậu đẩy về à? Để đấy. Đừng ai mở.']] : []), [WI, 'Mỗi tuần kho mất ba bao. Khoá không gãy. Đêm nay cậu đứng đây với tôi.']);
    if (has('gặp sơ')) { const i = await c.ask('Tôi biết ba bao ấy ở đâu. Trong nồi cháo ở Nhà Nguyện.', 'Chuyện của ông, ông lo.'); if (i === 0) { step('bột', 3); c.save(); await report(c); } return; }
    if (await c.ask('Đêm nay tôi canh.', 'Chuyện của ông, ông lo.') === 0) { step('bột', 1); c.save(); } return;
  }
  if (k === 1) { if (!c.h._is_night) { await tell(c, WI, 'Nó chỉ tới lúc nửa đêm.'); if (!await till(c, 23.6, 'Ngồi đây chờ tới nửa đêm.')) return; } return shadow(c); }
  if (k === 2) return tell(c, WI, 'Bột rơi đầy đường kìa. Đi đi, kẻo gió thổi mất.');
  if (k === 3) return report(c);
  if (k === 4) return has('xe về') ? unload(c) : tell(c, WI, 'Xe phải tới từ hôm qua. Đường phía nam, qua cổng là thấy.');
  return tell(c, WI, 'Khuya rồi hãy tới. Cửa kho tôi không khoá.');
});
const report = async (c) => {
  await c.say([K, 'Ba bao ấy vào nồi cháo của Sơ Elspeth. Cho người ngoài rào.'], [WI, 'Ba bao... Sơ nấu rồi à? Có ai ăn chưa?']); await c.wait(0.5); await c.say([WI, has('xe về') ? 'Thôi. Dỡ xe đi. Cậu giúp tôi một tay.' : 'Thôi. Xe cuối tháng chưa tới. Cậu ra đường phía nam xem giùm.']);
  step('bột', 4); c.save(); if (has('xe về')) await unload(c);
};
const shadow = (c) => c.play(c.city(41, 37), async (f) => {
  const w = f.take('wilmot'); put(f, w, -4.4, 1.2, 1, -0.2); f.kael(-3.2, 1.6, 1, -0.4); f.shot([-1.8, 1, 0.6], { zoom: 0.86, look: 'night' }); await c.wait(1); await f.focus([2.4, 1, -0.4], 1.4, 0.66);
  const s = f.extra('aldous', 3.6, -0.6, { tint: DARK, dir: [0, 1] }), b = f.prop('bao bục', 3.75, 0.85, -0.5); b.scale.setScalar(0.62); f.sfx('cloth'); await c.wait(0.9);
  const go = f.walk(s, 3.4, 4.6, 1.3); await c.anim(3.6, (u) => { b.position.x = s.x + 0.14; b.position.z = s.z + 0.1; if (u > 0.2 && Math.random() < 0.3) f.puff(s.x - f.o.x, 0.5, s.z - f.o.z, [0.9, 0.88, 0.8], 2, 0.3); }); await go; f.drop(b); s.hidden = true; const v = f.prop('vệt bột', 3.4, 0.02, 1.4); await f.focus([3.4, 0.3, 1.4], 1, 0.42); await c.wait(1.2); void v;
}).then(() => { step('bột', 2); c.save(); c.h._toast('Lần theo vệt bột'); });
const nun = (c) => c.scene(async () => {
  const k = at('bột');
  if (end('ngựa') === 'GIVE' && has('ngày thư') && c.h._side._day() <= g('có/ngày thư')) return c.say([K, 'Nồi cháo nguội. Hôm nay Sơ không khuấy.'], [EL, 'Hai trăm lính. Họ đã định đến.']);
  if (k === 2) {
    await c.play(c.city(-32, 17.4), async (f) => { const e = f.take('elspeth'); put(f, e, -0.1, 0, -1, 0.3); f.kael(1.6, 1.4, -1, -0.7); const l = [['grandma', -2.7, 0.9], ['boy2', -2, 1.7]].map(([q, x, z]) => f.extra(q, x, z, { dir: [1, -0.5], tint: [0.76, 0.73, 0.7] })); f.lamp(-0.9, 0.8, 0.6, 1.8, 6, [1, 0.64, 0.32]); f.shot([-0.6, 0.9, 0.5], { zoom: 0.78, look: c.h._is_night ? 'camp' : 'default' }); await c.wait(1.4); f.face(e, 1, 0.8); await f.focus([0.3, 0.95, 0.5], 0.9, 0.6); await c.wait(1); const b = f.prop('bát cháo', 0.45, 0.85, 0.45); f.sfx('clang'); f.puff(0.45, 1.05, 0.45, [0.8, 0.8, 0.8], 4, 0.35); await c.wait(1); f.drop(b); f.face(l[1], 0, 1); await c.say([EL, 'Ngoài rào cũng có người biết đói.']); await c.wait(0.7); });
    step('bột', 3); got('gặp sơ'); c.save(); return;
  }
  if (!has('gặp sơ') && k < 2) { got('gặp sơ'); c.save(); return c.say([EL, 'Một bát thôi nhé. Còn người đứng ngoài rào.'], [K, 'Bao bột dưới gầm bàn có đóng dấu Kho Chung.'], [EL, 'Ngoài rào cũng có người biết đói.']); }
  if (end('bột') === 'OPEN') return tell(c, EL, 'Bà cụ ấy tuần nào cũng tới đây. Hôm đó tôi bảo bà ra kho mà lấy, ở đó nhiều hơn.');
  if (end('bột') === 'SHUT') return tell(c, EL, 'Tôi nếm thấy vôi rồi. Tôi vẫn múc.');
  return tell(c, EL, 'Cậu ăn rồi thì đứng lùi lại cho người sau.');
});
const unload = (c) => c.play(c.city(44, 38), async (f) => {
  const w = f.take('wilmot'); put(f, w, -1.2, 0.5, 1, -0.2); f.kael(0.4, 1.5, 0.3, -1); f.shot([0.4, 0.9, 0.2], { zoom: 0.8 }); await c.wait(1.2); const b = f.prop('bao bục', -0.35, 0.5, 0.9); f.sfx('thud'); c.h._shake(0.05, 0.2); await c.anim(0.35, (u) => { b.position.y = f.o.y + 0.5 * (1 - u * u); }); f.puff(-0.1, 0.3, 1.5, [0.95, 0.94, 0.9], 16, 1); await f.focus([-0.1, 0.25, 1.4], 1, 0.4); await c.wait(1.8); await c.say([K, 'Dưới lớp bột là vôi.']); f.face(w, -1, 0.2); await f.focus([-1, 1, 0.5], 0.8, 0.58); await c.wait(1.2); await c.say([WI, 'Khuya cậu vào kho. Đừng nói với ai.']);
}).then(() => { step('bột', 5); c.save(); });
const sieve = (c) => c.scene(async () => {
  let i; marks(c);
  await c.play('dl_store', async (f) => {
    const w = f.take('wilmot_in'); put(f, w, 0.5, -1.72, 0, 1); f.kael(0.5, 0.9, 0, -1); f.shot([-3, 1.5, -2.6], { zoom: 0.72, look: 'night', instant: true }); await f.focus([-2.2, 0.5, -1.5], 2.4, 0.52); f.sfx('cloth'); await c.wait(1.1);      // bao trấu bục, vỏ trấu chảy ra
    await f.focus([0.75, 1.65, -3.2], 1.6, 0.52); await c.wait(1.6); await f.focus([0.9, 0.9, -1.2], 1.1, 0.6); for (let k = 0; k < 4; k++) { c.sfx('hiss', -24, 1.7); f.puff(0.5, 0.55, -0.9, [0.95, 0.94, 0.9], 5, 0.4); await c.wait(0.5); }      // những gạch đếm ngày, rồi cái rây
    await c.say([WI, `${ends4('rào') === 'OPENED' ? 'Bốn mươi' : 'Sáu mươi hai'} ngày nữa mới gặt. Hai phần ba chỗ kia là trấu.`]); i = await c.ask('Mở cửa kho. Cho cả trấn nhìn.', 'Đóng cửa lại. Ông rây tiếp đi.');
    if (i === 0) { await f.focus([1.6, 1, 0.6], 0.8, 0.84); await f.walk(w, 1.6, -0.1, 1.8); await f.walk(w, 2.6, 1.3, 1.8); f.face(w, -1, -0.2); await c.say([WI, 'Cậu mở là họ giết nhau ngay trước cửa. Bước qua tôi đã.']); }
    else { f.face(w, 0, 1); for (let k = 0; k < 3; k++) { c.sfx('hiss', -22, 1.6); f.puff(0.5, 0.55, -0.9, [0.97, 0.97, 0.95], 5, 0.4); await c.wait(0.6); } }
  });
  if (i === 0) {
    const w = c.who('wilmot_in'); put({ o: c.h.ZONE_OFFSETS.dl_store, face: () => {} }, w, 2.6, 1.3); if (!await c.duel('wilmot_in', { name: 'Wilmot', hp: 120, dmg: 10, speed: 2.5, toast: 'Wilmot cầm giáo chắn cửa kho!' })) return;
    await go(c, 40.6, 35.5, 6.4, async (f) => {
      c.who('wilmot').hidden = true; f.kael(-4.6, 1.2, 1, -0.3); f.shot([0, 0.9, 0.2], { zoom: 0.94, look: 'dawn', instant: true });
      const l = [['farmer', -8, 0.6], ['hanna', 8, 0.5], ['porter', -9, 0.1], ['lady', 9, 0.1], ['farmer', 10, 0.7], ['shopper', -10, 0.8]].map(([q, x, z], k) => f.extra(q, x, z, { dir: [x < 0 ? 1 : -1, 0], tint: [0.86 - (k % 3) * 0.05, 0.82, 0.8] })), ba = f.extra('grandma', 3.4, 0.9, { dir: [-1, 0] }), ra = f.prop('cái rá', 3.1, 0.45, 1); ra.scale.setScalar(0.6);
      await Promise.all([f.walk(ba, 0.7, 0.8, 0.9), c.anim(3, () => { ra.position.x = ba.x - 0.25; ra.position.z = ba.z + 0.12; }), ...l.map((a, k) => f.walk(a, -1.4 + k * 0.5, -0.5 + (k % 2) * 0.35, 2.8))]);
      for (let k = 0; k < 5; k++) { f.sfx(k % 2 ? 'thud' : 'cloth'); f.puff(-0.9 + k * 0.45, 0.6, -0.4, [0.95, 0.94, 0.9], 9, 0.8); f.shake(0.05, 0.2); await c.wait(0.3); } ra.position.y = f.o.y + 0.02; await Promise.all([f.collapse(ba), ...l.slice(1, 4).map((a, k) => f.walk(a, 0.2 + k * 0.5, 0.5, 2.4))]);
      await Promise.all(l.map((a, k) => f.walk(a, (k % 2 ? 1 : -1) * (7 + k), 0.2 + (k % 3) * 0.3, 2.6))); await f.focus([0.5, 0.4, 0.8], 1.4, 0.54); await c.wait(2.4);
    });
  } else await go(c, 11, 49, 8, async (f) => {
    const h = f.extra('hanna', 2.6, -1.4, { dir: [-0.6, 1], tint: [0.9, 0.84, 0.82] }), b = f.prop('nôi', 2.3, 0.45, -1.1), kid = f.extra('boy2', -2.6, 0.9, { dir: [1, 0.3] }); f.kael(-4.2, 2.6, 1, -0.5); f.shot([-1.6, 0.8, 0.5], { zoom: 0.72, look: 'dawn', instant: true }); f.kneel(kid); f.tremble(kid, 1.4); await c.wait(1.6);      // thằng bé ôm bụng
    await f.focus([1, 0.9, 0], 1, 0.74); const g = f.walk(h, 0.2, 0.1, 0.9); await c.anim(3, () => { b.position.x = h.x - 0.1; b.position.z = h.z + 0.35; }); await g; b.position.set(f.o.x, f.ground(0, 0.5) + 0.02, f.o.z + 0.5); f.sfx('thud', 0.5); await c.wait(1); f.kneel(h); await c.wait(1.3); f.kneel(h, false); await f.walk(h, 2.6, -1.6, 0.6); h.hidden = true; await f.focus([0, 0.4, 0.5], 1.6, 0.44); f.look('dusk'); await c.wait(2.4);      // cái nôi ở lại ngoài sân
  });
  close(c, 'bột', i ? 'SHUT' : 'OPEN', 'Bột Trắng', 30);
});

// ============================================================ 2. Vở Diễn Cuối Cùng
const PAGES = ['trang 1', 'trang 2', 'trang 3'], sabine = [1.12, 1.14, 1.2];
const PLAY = {
  key: 'kịch', name: 'Vở Diễn Cuối Cùng',
  steps: ['', 'Lách qua cửa đóng ván vào Nhà Hát Ba Ngả', () => `Tìm ba tờ kịch bản của Sabine: cửa sổ quán rượu, sạp cá, gầm sàn diễn (${count(...PAGES)}/3)`, 'Đêm xuống, tới Nhà Hát xem Sabine diễn'],
  ends: { PLAY: 'Sabine diễn trọn vở với một người đáp lời. Diễn xong bà ngồi xuống bậc sàn diễn và không dậy nữa.', NAMED: 'Sabine đốt phông màn ngay trên sàn. Từ đó trong nhà hát không còn tiếng gì.' },
  cast: [
    { id: 'trẻ 1', sheet: 'boy2', at: city(-8.2, 8.6), face: [1, 0.4], when: early, fresh: () => at('kịch') === 0, goal: () => at('kịch') === 0, act: (c) => kids(c), say: () => (end('kịch') ? null : ['Tối qua lại có tiếng vỗ tay.', 'Ma mà cũng biết vỗ tay à?']) },
    { id: 'trẻ 2', sheet: 'girl', at: city(-9.6, 9.5), face: [1, -0.4], when: early, act: (c) => kids(c) },
    { id: 'sabine', sheet: 'elder_f', tint: sabine, zone: 'dl_stage', at: [-0.9, -1], r: 3, face: [0, 1], still: true, when: () => early() && !end('kịch'), goal: () => at('kịch') === 1 || at('kịch') === 3 || (at('kịch') === 2 && count(...PAGES) === 3), act: (c) => lead(c) },
  ],
  things: [
    door('dl_stage', -38, -4.8, 'Lách qua cửa Nhà Hát Ba Ngả'), exit('dl_stage', 4.6, 3.8),
    pick('trang 1', { piece: 'tờ kịch bản', at: city(17.6, 36.3, { y: 0.35 }), tip: 0.9, text: 'Gỡ tờ giấy dán cửa sổ', item: 'item_script_page', line: ['Kịch bản. Hai thứ chữ trên một trang. Chữ thứ hai mảnh và nghiêng.'] }),
    pick('trang 2', { piece: 'tờ kịch bản', at: city(21, 18.9, { y: 0.35 }), tip: 0.9, text: 'Lấy tờ giấy gói cá', item: 'item_script_page', line: ['Tanh mùi cá. Lời thoại này viết bằng tiếng Elf.'] }),
    pick('trang 3', { piece: 'tờ kịch bản', zone: 'dl_stage', at: [-3.5, -0.9], up: 0.06, tip: 0.6, text: 'Mở nắp sàn diễn', item: 'item_script_page', line: ['Chuột lót ổ bằng trang này. Đoạn kết ở bến sông.'] }),
    look('sổ vé', { zone: 'dl_stage', piece: 'sổ vé', at: [-5.3, 1.6], up: 0.02, tip: 0.7, when: early, text: 'Giở sổ vé cũ', lines: () => { const first = !has('mẩu kịch'); got('mẩu kịch'); return ['Ba năm trước. Hàng cuối, cùng một ghế, bảy đêm liền. Ô ký tên chỉ có một chữ.', ...(first && !end('kịch') ? [[SA, 'Ông khách ấy à? Mặt mũi thì tôi không nhớ. Ông ta vỗ tay chậm hơn người khác một nhịp.']] : [])]; } }),
    look('hai cái gương', { zone: 'dl_stage', at: [4.4, -1.3], r: 1.6, when: early, text: 'Nhìn hai cái gương', lines: () => ['Hai cái gương, hai cái ghế. Gương bên này mờ bụi. Gương bên kia không có một hạt.', ...(end('kịch') ? [] : [[SA, pulled() ? 'Chỗ ấy của Ilthas. Ngày nào tôi cũng lau.' : 'Ngày nào tôi cũng lau. Lau cho ai thì tôi chịu.']])] }),
    look('bậc sàn diễn', { zone: 'dl_stage', piece: 'nến cháy dở', at: [-0.2, 0.75], up: 0.01, tip: 0.6, when: () => end('kịch') === 'PLAY', text: 'Nhìn bậc sàn diễn', lines: 'Nến cháy tới sáng. Lũ trẻ để lại ba cái kẹo.' }),
    look('phông tro', { zone: 'dl_stage', piece: 'phông tro', at: [0, -2], up: 0.03, tip: 0.6, when: () => end('kịch') === 'NAMED', text: 'Nhìn tro trên sàn', lines: 'Cháy hết rồi. Trong tro còn một mẩu tay áo lụa.' }),
  ],
};
const kids = (c) => c.scene(async () => {
  if (end('kịch')) return tell(c, KID, end('kịch') === 'PLAY' ? 'Vở kịch chưa hết đâu chú. Bà ấy chỉ ngồi nghỉ thôi.' : 'Con ma đi rồi. Trong ấy im lắm.');
  if (at('kịch') > 0) return tell(c, KID, 'Chú vào đó thật à? Ma có răng không chú?');
  await tell(c, KID, 'Trong nhà hát có ma! Đêm nào nó cũng nói một mình, xong nó vỗ tay.'); if (await c.ask('Để chú vào xem con ma.', 'Ma thì để nó yên.') === 0) { step('kịch', 1); c.save(); }
});
const lead = (c) => c.scene(async () => {
  const k = at('kịch');
  if (k < 2) {
    let i;
    await c.play('dl_stage', async (f) => {
      const s = f.take('sabine'); put(f, s, -0.9, -1, 1, 0.1); f.kael(3.4, 2.1, -0.8, -0.8); f.shot([0, 1.1, -1.4], { zoom: 0.92, look: 'night', instant: true }); await c.wait(1.2); await c.say([SA, 'Nước lên rồi. Anh tính đi chuyến này thật sao?']); await f.focus([0.3, 1, -1], 1.2, 0.72); await c.wait(2.6);      // bà chờ đúng bằng một câu trả lời
      await c.say([SA, 'Ừ. Thì tôi cũng nói thế.']); await c.wait(1.6); f.face(s, 0, 1); await f.focus([-0.9, 1, -0.9], 1, 0.58); for (let n = 0; n < 4; n++) { f.sfx('slap', 0.35, 1.3); await c.wait(0.45); } await c.wait(0.6);      // hết màn, tự vỗ tay
      await c.say([K, 'Vai kia ai đóng?'], [SA, pulled() ? 'Ilthas. Tôi nhớ ra rồi. Nhớ ra thì vẫn phải diễn, ghế còn đó mà.' : 'Vai kia hả? Vở này có một người thôi. Xưa nay vẫn thế.']); await c.say([SA, 'Đoạn kết tôi quên mất. Ba tờ cuối người ta xé đi dán cửa, gói cá.']); i = await c.ask('Tôi đi tìm ba tờ ấy.', 'Bà diễn tới đó thôi.');
    });
    if (i === 0) { step('kịch', 2); c.save(); if (count(...PAGES) === 3) await c.say([K, 'Ba tờ này phải không? Tôi nhặt được rồi.']); } else return;
  }
  if (at('kịch') === 2) {
    if (count(...PAGES) < 3) return tell(c, SA, count(...PAGES) ? 'Còn thiếu. Nhớ xem cả dưới sàn diễn.' : 'Một tờ ở quán rượu, một tờ ở chợ cá, một tờ chuột tha xuống gầm sàn.');
    await c.play('dl_stage', async (f) => { const s = f.take('sabine'); put(f, s, 4.2, -2.3, 1, 0); f.kael(2.7, -0.2, 0.8, -0.5); f.shot([4.8, 1, -1.6], { zoom: 0.62, instant: true }); await c.wait(1.4); await f.walk(s, 4.2, -1, 0.7); f.face(s, 1, 0); f.sfx('cloth'); await f.focus([5.2, 1.1, -1], 1, 0.44); await c.wait(1.8); await c.say([SA, pulled() ? 'Chữ này của anh ấy. Nghiêng như người đi ngược gió.' : 'Chữ này của ai? Đẹp quá.']); f.face(s, -0.7, 0.7); await f.focus([4.1, 1, -0.9], 0.8, 0.6); await c.say([SA, 'Đêm nay tôi diễn trọn. Cậu đứng chỗ trống trên sàn cho khỏi trống.']); });
    for (let n = 0; n < 3; n++) S.take_item('item_script_page'); step('kịch', 3); c.save(); return;
  }
  if (!await till(c, 20, 'Chờ tới tối rồi diễn.')) return; await show(c);
});
const show = async (c) => {
  let i; const P = pulled();
  await c.play('dl_stage', async (f) => {
    const s = f.take('sabine'); put(f, s, -0.9, -1.5, 1, 0); f.kael(0.9, -1.5, -1, 0); const l = [['boy2', -0.7, 1.35], ['girl', 0.1, 1.35], ['pia', 0.9, 1.35]].map(([q, x, z]) => f.extra(q, x, z, { dir: [0, -1] })); for (let n = 0; n < 6; n++) f.lamp(-3.5 + n * 1.4, 0.4, 0.4, 0.5, 2.6, [1, 0.7, 0.35]);
    f.shot([0, 1, -0.3], { zoom: 1, look: 'night', instant: true }); await c.wait(1.8); await f.focus([0, 1, -1.5], 1.4, 0.7); await c.say([SA, 'Nước lên rồi. Anh tính đi chuyến này thật sao?']); await f.focus([0.9, 1.05, -1.5], 0.8, 0.54); await c.wait(0.6);
    i = await c.ask('Nước lên rồi. Tôi đi trước, em đứng đó cho tôi nhìn thêm một lát.', P ? 'Anh ấy không tới đâu. Bà về đi.' : 'Chỗ này từng có một người. Tên anh ấy là Ilthas.');
    if (i === 0) {
      f.face(s, 1, 0.1); await f.focus([0, 1, -1.5], 1, 0.62); f.tremble(s, 0.9); await c.wait(1); await c.say([SA, 'Anh trả lời rồi.']); await f.walk(s, 0.15, -1.5, 0.6); await c.wait(1.2); await c.say([K, 'Tới mùa nước sau, em đừng ra bến.'], [SA, 'Tôi ra chứ. Tôi vẫn ra đấy thôi.']); await f.kaelWalk(3.2, -2.6, 0.9); await c.wait(0.8);      // người kia đi trước
      await f.walk(s, -0.2, 0.0, 0.6); f.face(s, 0.6, -0.8); f.kneel(s); await f.focus([-0.2, 0.9, 0.3], 1.2, 0.66); await c.wait(1); for (let n = 0; n < 5; n++) { f.sfx('slap', 0.4, 1.4); await c.wait(0.28); } await c.wait(0.8); await f.nod(s); f.look('dawn'); await c.wait(1.6); for (const a of l) f.kneel(a, true, { sfx: false }); await f.focus([0, 0.9, 0.5], 1.6, 0.9); await c.wait(2.6);      // lũ trẻ ngồi đợi màn sau
    } else {
      await c.wait(0.8); f.face(s, 0, 1); await f.focus([-0.9, 1.05, -1.4], 0.9, 0.54); f.tremble(s, 1.1); await c.wait(1.3); f.sfx('cloth', 1, 0.7); f.sfx('cloth', 1, 0.9); await c.say([SA, P ? 'Tôi biết. Tôi biết chứ.' : 'Ilthas. Vậy là tôi không điên.']); await f.walk(s, -2.6, -2.9, 1.5); f.face(s, 0, -1); f.sfx('ember'); const b = f.prop('phông cháy', 0, 0.02, -3.2); b.scale.y = 0.1; f.lamp(0, 1.6, -2.6, 3, 9, [1, 0.5, 0.2]);
      for (const [n, a] of l.entries()) f.walk(a, 4.4, 3.6 + n * 0.1, 3); await Promise.all([f.focus([0, 1.2, -2], 1.4, 0.94), c.anim(2.2, (u) => { b.scale.y = 0.1 + u * 1.2; if (Math.random() < 0.25) f.puff((Math.random() - 0.5) * 7, 1.4, -3, [1.6, 0.7, 0.2], 6, 0.8); })]); f.kaelWalk(2.6, 1, 1.8); await f.walk(s, -0.5, -0.2, 0.8); f.face(s, 0, -1); await c.wait(2);
    }
  });
  const p = c.city(-38, -3.6); await c.carry(p.x, p.z, () => c.h._set_clock(i ? 1380 : 6.4 * 60 + 0), true); close(c, 'kịch', i ? 'NAMED' : 'PLAY', 'Vở Diễn Cuối Cùng', 30);
};

// ============================================================ 3. Ba Chiếc Chìa Khoá
const KEYS = ['chìa Elf', 'chìa Lùn'], SHUTS = [[-20.3, 36], [-34.6, 36], [13.3, 47.5]];
const VAULT = {
  key: 'khoá', name: 'Ba Chiếc Chìa Khoá',
  steps: ['', () => `Tìm hai chiếc chìa còn lại: nhà buôn Elf ở phía nam trấn, sân sau nhà buôn Lùn ở phía đông (${count(...KEYS)}/2)`, 'Xuống hầm Ngân Hàng cùng Bastian'],
  ends: { BURN: 'Giấy nợ của bốn mươi nhà cháy hết. Sáng hôm sau cửa sổ nhà Bastian không mở nữa.', RETURN: 'Bastian giữ giấy nợ. Trong tuần ấy ba nhà ở Xóm Nam bị đóng ván.' },
  cast: [
    { id: 'bastian', sheet: 'lord', tint: BASTIAN, at: city(33.8, -3.9), face: [0, 1], still: true, when: () => early() && at('khoá') !== 2 && end('khoá') !== 'BURN', fresh: () => at('khoá') === 0, goal: () => at('khoá') === 0 || (at('khoá') === 1 && count(...KEYS) === 2), act: (c) => lord(c), say: () => (end('khoá') ? null : ['Bạc thật. Giá nào cũng được.', 'Bộ này vua từng dùng. Một lần.']) },
    { id: 'bastian_in', sheet: 'lord', tint: BASTIAN, zone: 'dl_bank', at: [-0.1, 0.5], r: 3, face: [0, 1], still: true, when: () => at('khoá') === 2, goal: () => true, act: (c) => notes(c) },
    { id: 'bị đuổi 1', sheet: 'hanna', tint: [0.86, 0.8, 0.78], at: city(60.4, -3), face: [0, 1], when: () => end('khoá') === 'RETURN', act: (c) => tell(c, 'Người ở Xóm Nam', 'Nợ của ông nội tôi. Ông ấy mất trước khi tôi đẻ.') },
    { id: 'bị đuổi 2', sheet: 'boy2', at: city(62.8, -2.6), face: [0, 1], when: () => end('khoá') === 'RETURN', act: (c) => tell(c, 'Đứa nhỏ', 'Ở đây cũng có mái. Chỉ thiếu tường thôi.') },
  ],
  things: [
    { id: 'bộ thìa', piece: 'bộ thìa', at: city(35.4, -3.8), when: () => early() && at('khoá') < 2, solid: [[0, 0, 1.2, 0.6, 0.7]] },
    pick('chìa Elf', { piece: 'chìa Elf', at: city(-12.6, 47.6, { y: 1.5 }), tip: 0.6, scale: 1.5, text: 'Với lấy chiếc chìa giữa đám dây leo', item: 'item_key_elf', line: 'Dây leo quấn ba vòng quanh chiếc chìa. Nó không muốn buông.' }),
    pick('chìa Lùn', { piece: 'chìa Lùn', at: city(-73, -6, { y: 0.04 }), when: () => beat('golem'), tip: 0.6, scale: 1.3, text: 'Nhặt chiếc chìa', item: 'item_key_dwarf', line: 'Ngã rồi mà tay nó vẫn khép quanh chiếc chìa. Chưa ai bảo nó thôi gác.' }),
    { id: 'cửa dl_bank', at: city(38, -4.9), when: early, r: 2.5, goal: false, text: () => (at('khoá') >= 2 ? 'Xuống hầm Ngân Hàng' : 'Nhìn cửa Ngân Hàng'), act: (c) => (at('khoá') >= 2 ? c.enter('dl_bank') : c.say([K, 'Ba ổ khoá trên một cánh cửa. Một to, một mảnh, một thấp.'])) }, exit('dl_bank', 0, 3.1),
    look('ngăn trống', { zone: 'dl_bank', at: [0, -2.1], r: 1.7, tip: 1.6, text: 'Đọc nhãn ngăn trống', when: () => at('khoá') >= 2, lines: () => { got('mẩu khoá'); return ['"Hiệp ước ba tộc". Ngăn trống.', 'Sổ mượn ghi: lấy ra ba năm trước. Người mượn ký một chữ. KAEL.', ...(chose('stake') ? ['Khế ước dưới chân cọc viết trên mặt sau một tờ giấy cũ. Giờ thì biết là tờ nào.'] : [])]; } }),
    look('tro giấy nợ', { zone: 'dl_bank', piece: 'giấy nợ cháy', at: [3.1, 0.6], up: 0.01, r: 1.8, when: () => end('khoá') === 'BURN', text: 'Nhìn tro giấy nợ', lines: 'Vẫn còn ấm. Cạnh chậu lửa có một thanh kiếm bỏ lại.' }),
    ...SHUTS.map(([x, z], i) => ({ id: `nhà đóng ván ${i + 1}`, piece: 'ván đóng cửa', at: city(x, z), when: () => end('khoá') === 'RETURN', goal: false, r: 2, tip: 1.9, text: 'Đọc tờ giấy trên cửa', act: (c) => c.say([K, '"Tịch biên. Chủ nợ: Bastian." Mực còn mới.']) })),
    { id: 'chăn dưới hiên', piece: 'chăn dưới hiên', at: city(61.4, -4.1, { y: 0.02 }), when: () => end('khoá') === 'RETURN' },
  ],
  wilds: [{ id: 'golem', at: (c) => c.city(-73, -6), when: early, r: 8, aggro: 6.5, foes: [['golem', 0, 0, { boss: true, display_name: 'Golem Giữ Cửa' }]], clear: (c) => c.h._toast('Con golem thôi gác') }],
};
const lord = (c) => c.scene(async () => {
  const k = at('khoá'), n = count(...KEYS);
  if (end('khoá')) return tell(c, BA, 'Ba nhà đầu tiên trả chậm. Tôi đã rất lịch sự.');
  if (k === 0) {
    await c.say([BA, 'Thìa bạc, bảy chiếc. Cậu trả bao nhiêu tôi cũng gật.'], [BA, 'Nhà tôi từng cho vua vay tiền. Dưới Ngân Hàng còn một cái hầm. Ba ổ khoá, ba tộc mỗi bên một chìa. Chìa của tôi đây, đeo ba năm rồi.']);
    if (await c.ask(n === 2 ? 'Hai chiếc kia tôi có rồi. Xuống xem.' : n ? 'Tôi có một chiếc rồi. Chiếc còn lại để tôi tìm.' : 'Hai chiếc kia để tôi tìm.', 'Ông giữ thìa mà ăn.') === 0) { step('khoá', 1); c.save(); if (n === 2) await down(c); } return;
  }
  if (n < 2) return tell(c, BA, !has('chìa Elf') && !has('chìa Lùn') ? 'Chìa Elf treo trong dây leo trước nhà buôn của họ. Chìa Lùn thì nằm trong tay một thứ biết đi, ở sân sau.' : has('chìa Elf') ? 'Còn chìa của người Lùn. Nó ở sân sau nhà buôn họ, trong tay thứ gác cửa.' : 'Còn chìa của người Elf. Tìm trong đám dây leo ấy.');
  await down(c);
});
const down = async (c) => { await c.say([BA, 'Đủ ba chiếc. Tay tôi run quá, cậu cầm đèn giùm.']); S.take_item('item_key_elf'); S.take_item('item_key_dwarf'); step('khoá', 2); c.save(); await c.enter('dl_bank'); };
const notes = (c) => c.scene(async () => {
  let i;
  await c.play('dl_bank', async (f) => {
    const b = f.take('bastian_in'); put(f, b, -0.7, 1.9, 0, -1); f.kael(0.8, 2.3, -0.2, -1); f.shot([0, 1.1, 1.6], { zoom: 0.66, look: 'night', instant: true });
    const k = [['chìa Người', -0.35], ['chìa Elf', 0], ['chìa Lùn', 0.35]].map(([q, x]) => { const m = f.prop(q, x, 1.15, 1.2); m.rotation.x = 1.3; return m; }); await f.focus([0, 1.15, 1.2], 1, 0.36); await c.anim(1.4, (u) => k.forEach((m) => { m.rotation.z = u * 1.57; })); c.sfx('clang', -4, 0.5); f.shake(0.06, 0.3); await c.wait(0.5); k.forEach((m) => f.drop(m));
    await f.focus([0, 1.2, -2.2], 1.8, 0.92); await c.wait(1.2); await f.walk(b, -1.3, -0.7, 0.9); f.face(b, 1, 0); await f.focus([-0.4, 1, -0.7], 1, 0.56); for (let n = 0; n < 3; n++) { f.sfx('paper'); await c.wait(0.6); } await c.say([BA, 'Nhà Garrod. Nhà Nessa. Nhà thợ giày. Bốn mươi nhà, còn nguyên dấu.']); await c.wait(0.6);      // tay ông thôi run
    i = await c.ask('Đốt hết.', 'Giấy này là của ông.');
    if (i === 0) { await f.kaelWalk(2.1, 1.3, 1.6); f.turn(0.7, -0.5); const t = f.prop('giấy nợ cháy', 3.1, 0.01, 0.6); t.scale.y = 0.3; f.sfx('ember'); f.lamp(3, 1, 0.8, 2.4, 6, [1, 0.5, 0.2]); await f.focus([1.3, 0.9, 0.6], 0.9, 0.72); await c.anim(1.2, (u) => { t.scale.y = 0.3 + u * 0.8; }); f.face(b, 1, 0.5); await f.walk(b, 0.4, 0.9, 1.6); f.sfx('clang'); await c.say([BA, 'Cậu có biết cậu vừa đốt cái gì không? Đó là tôi. Đó là tất cả những gì còn lại của tôi.']); }
    else { f.face(b, 1, 0.6); await c.wait(0.8); await f.walk(b, -1.1, 0.5, 0.9); f.face(b, 1, 0.5); f.sfx('clang', 1, 1.5); await f.focus([-0.2, 1, 1], 0.8, 0.58); await c.say([BA, 'Hai trăm. Đồng tiền thật đầu tiên của tôi sau ba năm. Cậu xứng đáng.']); }
  });
  if (i === 0) {
    put({ o: c.h.ZONE_OFFSETS.dl_bank, face: () => {} }, c.who('bastian_in'), -0.6, 1.6); if (!await c.duel('bastian_in', { name: 'Bastian', hp: 130, dmg: 13, speed: 2.9, toast: 'Bastian rút thanh kiếm gia bảo!' })) return;
    await c.play('dl_bank', async (f) => { const b = f.take('bastian_in'); put(f, b, 1.9, 1.3, 1, -0.3); f.kael(-0.6, 2.2, 1, -0.4); f.prop('giấy nợ cháy', 3.1, 0.01, 0.6); f.lamp(3, 1, 0.8, 2, 6, [1, 0.5, 0.2]); f.kneel(b); f.shot([2.2, 0.8, 0.9], { zoom: 0.62, look: 'night', instant: true }); await c.wait(2); f.sfx('ember', 0.6); await f.nod(b); await c.wait(2); });
    await c.out('dl_bank');
  } else await go(c, -20.3, 37.8, 8, async (f) => {
    const v = f.prop('ván đóng cửa', 0, 0, -1.8), h = f.extra('hanna', 0.9, 0.4, { dir: [-0.3, -1], tint: [0.86, 0.8, 0.78] }), k = f.extra('boy2', 1.6, 0.8, { dir: [-0.5, -1] }), g = f.extra('guard1', -1.3, -0.7, { dir: [0.5, -1] }); f.kael(-4.4, 2, 1, -0.5); f.shot([0, 1, -0.6], { zoom: 0.76, look: 'dawn', instant: true }); for (let n = 0; n < 3; n++) { f.sfx('chop'); f.puff(-0.5, 1.2, -1.6, [0.6, 0.5, 0.35], 4, 0.4); await c.wait(0.6); } await c.wait(0.5); void v; f.face(h, 1, 0.2); f.walk(k, 6, 1.6, 1); await f.walk(h, 5.4, 1, 1); await c.wait(0.4); f.face(g, 0, 1); await f.focus([0, 1.1, -1.6], 1, 0.5); await c.wait(1.6);
  });
  close(c, 'khoá', i ? 'RETURN' : 'BURN', 'Ba Chiếc Chìa Khoá', i ? 200 : 0);
});

// ============================================================ 4. Người Trực Ba Ca
const TORCH = [[74, -8], [72.6, -20], [67, -31], [71.6, 15]], CAMP = [158, -45], HOLE = [72.6, 22], lit = () => count(...TORCH.map((_, i) => `đuốc ${i + 1}`)), fell = () => has('ngã');
const WATCH = {
  key: 'ca', name: 'Người Trực Ba Ca',
  steps: ['', () => `Đi tuần dọc rào tây cùng Perrin, châm lại những cây đuốc đã tắt (${lit()}/4)`, 'Chui qua lỗ dưới chân rào, lần theo dấu giày lính ở phía tây bắc', 'Trại Khăn Đỏ đã tan. Nói chuyện với Emmon'],
  ends: { BACK: 'Emmon bị đóng dấu sắt lên trán, gác chỗ tối nhất. Perrin không nhìn Kael nữa.', RUN: 'Emmon chạy thoát. Perrin bị lột giáp, đuổi ra ngoài rào, và vẫn đi tuần mỗi đêm ở phía bên kia.' },
  cast: [
    { id: 'perrin', sheet: 'pg2', at: city(71, 4.6), face: [0, 1], still: true, when: () => early() && end('ca') !== 'RUN', fresh: () => at('ca') === 0, goal: () => at('ca') === 0 || (at('ca') === 1 && lit() === 4), act: (c) => perrin(c), say: () => (end('ca') ? null : ['Ai đó? ...À. Tôi không ngủ.', 'Ca sáng của tôi. Ca chiều cũng của tôi.']) },
    { id: 'perrin_out', sheet: 'pg2', tint: [0.8, 0.76, 0.74], at: city(95, 12), face: [-1, 0], when: () => end('ca') === 'RUN' && !fell(), act: (c) => tell(c, PE, 'Ca thứ ba. Ở phía này gió to hơn.') },
    { id: 'emmon', sheet: 'traitor', at: city(CAMP[0] + 2.4, CAMP[1] + 0.6), face: [0, 1], still: true, when: () => early() && !end('ca') && at('ca') !== 9, fresh: () => at('ca') < 2, goal: () => beat('khăn đỏ'), act: (c) => emmon(c) },
    { id: 'emmon_gác', sheet: 'traitor', tint: [0.9, 0.84, 0.84], at: city(66, -33.5), face: [0, 1], when: () => end('ca') === 'BACK' && !fell(), act: (c) => tell(c, EM, 'Chỗ này tối lắm. Họ bảo mắt tôi quen bóng tối rồi.') },
  ],
  things: [
    ...TORCH.flatMap(([x, z], i) => [
      { id: `đuốc ${i + 1}`, piece: 'đuốc rào tắt', at: city(x, z), when: () => early() && !has(`đuốc ${i + 1}`), goal: false, tip: 1.8, r: 2, text: 'Châm lại cây đuốc', act: (c) => c.scene(async () => { got(`đuốc ${i + 1}`); c.sfx('hiss', -12, 1.6); c.save(); if (at('ca') === 1) c.h._toast(`Đuốc dọc rào tây: ${lit()}/4`); }) },
      { id: `đuốc cháy ${i + 1}`, piece: 'đuốc rào cháy', at: city(x, z), when: () => has(`đuốc ${i + 1}`) },
    ]),
    { id: 'lỗ rào', piece: 'lỗ rào', at: city(...HOLE, { y: 0.02 }), ry: -Math.PI / 2, when: () => early() && end('ca') !== 'BACK', goal: false, r: 1.9, tip: 1, text: 'Chui qua lỗ dưới chân rào', act: (c) => crawl(c, 82, 23.5) },
    { id: 'lỗ rào ngoài', piece: 'lỗ rào', at: city(79, 23, { y: 0.05 }), ry: Math.PI / 2, when: () => early() && end('ca') !== 'BACK', goal: false, r: 1.9, tip: 1, text: 'Chui vào trong rào', act: (c) => crawl(c, 70.4, 22) },
    { id: 'trại Khăn Đỏ', piece: 'trại Khăn Đỏ', at: city(...CAMP, { y: 0.06 }), when: early, solid: [[-3.4, -2, 1.7, 2.1, 1.1], [3.3, -2.2, 1.7, 2.1, 1.1], [0, -4, 1.7, 2.1, 1.1], [0, 0, 1.1, 1, 0.6]] },
    { id: 'mũ cắm cọc', piece: 'mũ cắm cọc', at: (c) => c.city(...(end('ca') === 'RUN' ? [82, 15] : [66, -33.5])), when: fell, goal: false, r: 1.9, tip: 1.5, text: 'Nhìn cái mũ', act: (c) => c.say([K, end('ca') === 'RUN' ? 'Perrin. Ca thứ ba, phía ngoài rào.' : 'Emmon. Chúng vào đúng chỗ tối nhất.']) },
  ],
  wilds: [{ id: 'khăn đỏ', at: (c) => c.city(...CAMP), when: early, r: 11, foes: [['raider', -2.2, 2.2, { tint: RED, display_name: 'Cướp Khăn Đỏ' }], ['raider', 1.8, 3, { tint: RED, display_name: 'Cướp Khăn Đỏ' }], ['bandit', -4.6, 1.6, { tint: RED, display_name: 'Cướp Khăn Đỏ' }], ['brute', 0, 2, { tint: RED, display_name: 'Đầu Lĩnh Khăn Đỏ', boss: true, max_hp: 230 }]], clear: (c) => { if (at('ca') === 2) step('ca', 3); c.h._toast('Trại Khăn Đỏ tan. Có người ngồi sau đống củi'); } }],
};
const crawl = (c, x, z) => c.scene(async () => { f0(c); const p = c.city(x, z); await c.carry(p.x, p.z); if (x > 78 && at('ca') === 2) await c.say([K, 'Dấu giày lính. Đi về phía tây bắc, không vội.']); }), f0 = (c) => c.sfx('hiss', -20, 0.8);
const perrin = (c) => c.scene(async () => {
  const k = at('ca');
  if (end('ca') === 'BACK') return c.say([PE, '...']);
  if (k === 0) { await c.say([PE, 'Ca sáng, ca chiều, ca đêm. Bảng trực ghi thế. Tôi ngủ đứng quen rồi.'], [PE, 'Đuốc dọc rào tắt hết. Một mình tôi châm không xuể.']); if (await c.ask('Tôi đi tuần cùng anh một vòng.', 'Anh nên ngủ đi.') !== 0) return; step('ca', 1); c.save(); if (lit() < 4) return; }
  if (at('ca') === 1) {
    if (lit() < 4) return tell(c, PE, 'Dọc rào, cả hai phía cổng tây. Bốn cây tất cả.');
    if (!await till(c, 21, 'Chờ trời tối rồi đi vòng cuối.')) return;
    await go(c, 69, 20, null, async (f) => { const p = f.extra('pg2', -1.2, -3.6, { dir: [0.3, 1] }); f.kael(-2.2, -4.2, 0.4, 1); f.shot([0, 0.95, -1.6], { zoom: 0.9, look: 'night', instant: true }); f.kaelWalk(-1.2, -1.4, 1.2); await f.walk(p, 0, -0.6, 1.2); await c.wait(0.4); f.face(p, -1, -0.5); await f.focus([0, 1, -0.6], 0.8, 0.6); await c.say([PE, 'Khúc này đi vòng. Đừng nhìn.']); await f.walk(p, -4, 0.6, 1.3); await f.focus([3.4, 0.5, 2], 1.6, 0.5); await c.wait(1.8); await c.say([K, 'Đất còn mới.']); });
    step('ca', beat('khăn đỏ') ? 3 : 2); c.save(); return;
  }
  return tell(c, PE, 'Cậu nhìn rồi à. Tôi xin cậu. Nó mới mười chín.');
});
const emmon = (c) => c.scene(async () => {
  if (!beat('khăn đỏ')) return c.say([K, 'Bọn cướp còn đó.']);
  let i; const knew = at('ca') >= 2;
  await c.play(c.city(...CAMP), async (f) => {
    const e = f.take('emmon'); put(f, e, 2.6, 0.7, 0, 1); f.kneel(e); f.kael(1, 2.6, 0.6, -0.8); f.lamp(0, 1.1, 0.4, 3.4, 9, [1, 0.62, 0.3]); f.lamp(2.4, 1.6, 2, 1.5, 6, [0.75, 0.75, 1]); f.shot([2.2, 0.8, 1], { zoom: 0.64, look: 'camp' }); f.tremble(e, 1.2); await c.wait(1.5);
    await c.say([K, knew ? 'Emmon. Anh cậu trực ba ca để tên cậu không ai hỏi tới.' : 'Giày lính Dawnlight. Cậu kể cho chúng giờ đổi gác.'], [EM, knew ? 'Tôi biết. Đêm nào tôi cũng nhìn thấy đuốc của anh ấy.' : 'Một bữa ăn đổi một giờ. Anh tôi gác ở cổng tây. Perrin. Đừng nói với anh ấy.'], [EM, 'Luật của Hild là treo.']); f.kneel(e, false); f.face(e, -0.6, 0.8);
    i = await c.ask('Theo tôi về. Nói với Hild.', 'Chạy đi. Đừng dừng ở đâu hết.');
    if (i === 0) { f.face(e, -0.5, 0.9); await f.walk(e, 2.2, 1.6, 2); f.sfx('clang'); await c.say([EM, 'Tôi không về để bị treo trước mặt anh ấy!']); }
    else { await c.wait(0.6); f.face(e, 1, 0.2); const r = f.walk(e, 9, -1.5, 3.2); await f.focus([5, 0.9, 0], 1.4, 0.9); await r; e.hidden = true; await c.wait(0.8); }
  });
  if (i === 0) { put({ o: c.city(...CAMP), face: () => {} }, c.who('emmon'), 2.2, 2.2); if (!await c.duel('emmon', { name: 'Emmon', hp: 125, dmg: 12, speed: 3.1, toast: 'Emmon vung kiếm, mắt nhắm nghiền!' })) return; }
  await go(c, -43.4, 15.6, 8, async (f) => {
    const hi = f.extra('hild', -0.9, -0.6, { dir: [0.8, 0.5] }), p = f.extra('pg2', i ? 0.8 : 3.2, i ? 0.2 : 1.4, { dir: i ? [-1, -0.3] : [-1, -0.4] }), g1 = f.extra('guard1', -2.9, 0.8, { dir: [1, 0] }), g2 = f.extra('guard2', i ? 2.8 : 2, i ? -0.8 : -0.9, { dir: [-1, 0.3] }); f.kael(-3, 2.8, 0.8, -0.8);
    if (i === 0) {
      const e = f.extra('traitor', 0.7, 0.3, { dir: [-0.8, 0.5], kneel: true }); f.prop('sắt nung', -1.9, 0, -0.5); f.lamp(-1.9, 0.9, -0.4, 1.6, 4, [1, 0.5, 0.2]); f.shot([0.2, 0.95, 0.2], { zoom: 0.84, look: 'dawn', instant: true }); await c.wait(1.2); await c.say([HI, 'Tôi không treo cậu. Trấn thiếu người.']); f.face(p, 1, 0.2); await f.walk(hi, -0.1, 0, 0.8); await f.focus([3.1, 1, 1.4], 0.8, 0.5); c.sfx('hiss', -3, 0.7); f.puff(0.5, 1, 0.3, [0.8, 0.8, 0.8], 10, 0.8); f.tremble(p, 0.8); await c.wait(1.8); await f.focus([0.6, 0.85, 0.3], 1, 0.54); await f.nod(e); await c.wait(1.2); await f.focus([1.8, 1, 1], 0.9, 0.78); await f.walk(p, 7, 3, 1.3);      // Perrin quay mặt đi, không nhìn Kael
    } else {
      f.shot([0.2, 1, 0], { zoom: 0.84, look: 'dawn', instant: true }); await c.wait(1); await c.say([HI, 'Bảng trực có hai tên. Người đứng thì một. Emmon đâu?']); await c.wait(1.6); await c.say([HI, 'Cởi ra.']); f.sfx('clang'); f.prop('mũ trả lại', 0.5, 0, 1); await c.wait(0.6); f.sfx('clang', 1, 0.8); await f.focus([0.5, 0.4, 0.9], 0.8, 0.48); await c.wait(1.2); await f.focus([0.8, 1, 0.3], 0.8, 0.72); f.walk(g2, 2.6, 1.4, 1.2); await f.walk(p, 7, 2.8, 1.1); await c.wait(0.4); void g1;
    }
  });
  if (i === 1) await go(c, 85, 13, 23, async (f) => { const p = f.extra('pg2', 2.6, -1, { dir: [-1, 0], tint: [0.9, 0.86, 0.84] }); f.lamp(0, 2.2, 0.6, 2, 9, [0.62, 0.7, 1]); c.h._player_spr.visible = false; f.shot([-0.6, 1, -0.6], { zoom: 0.72, look: 'night', instant: true }); await f.walk(p, -1.6, -0.6, 0.9); f.face(p, 0, 1); await c.wait(1.6); c.h._player_spr.visible = true; });
  close(c, 'ca', i ? 'RUN' : 'BACK', 'Người Trực Ba Ca', 40);
});

// ============================================================ 5. Sau Cánh Cửa Thép
const STEEL = [-61.8, -4.4], MED = ['than', 'lá phổi'];
const MOB = [['smith', -1.6, 2.6], ['porter', 1.5, 2.8], ['shopper', -0.2, 3.7], ['porter', 2.9, 3.6]];
const DOOR = {
  key: 'thép', name: 'Sau Cánh Cửa Thép',
  steps: ['', () => `Kiếm than ở lò của Garrod và lá phổi ngoài bìa rừng đông nam cho người sau cánh cửa (${count(...MED)}/2)`, 'Một đám người mang cưa tới trước Nhà Buôn Khaz-Rûn'],
  ends: { OUT: 'Bà Gunnild thấy trời sau ba năm. Ra khỏi cổng bà đi một mình, không quay lại nhìn.', IN: 'Ba lưỡi cưa gãy. Bà Gunnild không gõ nữa. Cậu bé vẫn tới, gõ ba tiếng, đứng đợi.' },
  cast: [
    { id: 'cậu bé bánh', sheet: 'boy1', at: city(-59.4, -3.9), face: [-0.8, -0.6], when: early, fresh: () => at('thép') === 0, goal: () => at('thép') === 0, act: (c) => breadBoy(c), say: () => (end('thép') ? null : ['Cháu no rồi. Nửa này để dành.']) },
    ...MOB.map(([sheet, x, z], i) => ({ id: `đòi thép ${i + 1}`, sheet, tint: [0.88, 0.82, 0.78], at: city(STEEL[0] + x, STEEL[1] + z), face: [0, -1], still: true, when: () => at('thép') === 2, goal: () => i === 0, act: (c) => saw(c) })),
  ],
  things: [
    { id: 'khe gió', piece: 'khe gió', at: city(STEEL[0] + 1.5, -5.05, { y: 0.45 }), when: early },
    { id: 'cửa thép', at: city(...STEEL), when: early, goal: false, r: 2.3, tip: 1.6, text: () => (at('thép') === 1 && count(...MED) === 2 ? 'Chuyển than và lá qua khe' : at('thép') === 2 ? 'Đứng trước cửa thép' : 'Áp tai vào cửa thép'), act: (c) => steel(c) },
    pick('than', { piece: 'đống than', at: city(-57.4, 14.6, { y: 0.02 }), tip: 0.7, text: 'Lấy than', item: 'item_forge_coal', line: () => (at('thép') ? 'Garrod nhìn thấy. Ông không nói gì.' : 'Than tốt. Cháy lâu, ít khói.') }),
    pick('lá phổi', { piece: 'lá phổi', at: city(-94, 28), scale: 1.9, tip: 1.2, text: 'Hái lá phổi', item: 'item_lungwort', line: 'Lá phổi. Sắc lên uống thì đỡ ho.' }),
    { id: 'ngựa sắt trên bậc', piece: 'ngựa sắt', at: city(STEEL[0] - 1, STEEL[1] + 0.2, { y: 0.03 }), scale: 1.6, when: () => false },
  ],
};
const steel = (c) => c.scene(async () => {
  const k = at('thép');
  if (end('thép')) return c.say([K, end('thép') === 'OUT' ? 'Trong nhà có một cái giường thấp, một cái búa nhỏ, và một nghìn con ngựa sắt.' : 'Không có tiếng gì. Có người đang nín thở.']);
  if (k === 2) return stand(c);
  if (k === 1 && count(...MED) === 2) return feed(c);
  got('nghe búa'); c.save(); for (let i = 0; i < 4; i++) { c.sfx('clang', -24, 1.9); await c.wait(0.45); } await c.say([K, k ? 'Bà ấy đang ho.' : 'Cửa khoá từ bên trong. Có tiếng búa nhỏ, đều như đồng hồ.']);
});
const breadBoy = (c) => c.scene(async () => {
  if (end('thép') === 'OUT') return tell(c, BO, has('đặt ngựa') ? 'Cháu cho ông Dorgrin con ngựa rồi. Ông ấy ở một mình.' : 'Cổng ở hướng kia. Cháu đứng nhìn tới lúc không thấy nữa.');
  if (end('thép') === 'IN') { await c.play(c.city(STEEL[0], STEEL[1] + 1), async (f) => { const b = f.take('cậu bé bánh'); put(f, b, 1, -0.7, 0, -1); f.kael(3, 1.4, -1, -0.5); f.shot([0.8, 0.9, -0.6], { zoom: 0.58 }); for (let n = 0; n < 3; n++) { c.sfx('clang', -18, 1.5); await c.wait(0.5); } await c.wait(2.6); }); return tell(c, BO, 'Chắc bà ấy ngủ.'); }
  if (at('thép')) return tell(c, BO, 'Chú đừng nói to. Bà ấy sợ người biết.');
  let i;
  await c.play(c.city(STEEL[0], STEEL[1] + 1), async (f) => {
    const b = f.take('cậu bé bánh'); put(f, b, 1.5, -0.6, 0, -1); f.kael(3.4, 1.3, -1, -0.5); f.shot([1.2, 0.85, -0.7], { zoom: 0.56 }); const br = f.prop('bánh', 1.5, 0.72, -1); await c.wait(1); f.sfx('cloth'); await c.anim(0.9, (u) => { br.position.z = f.o.z - 1 - u * 0.5; br.scale.setScalar(1 - u * 0.6); }); f.drop(br); await c.wait(0.4);
    for (let n = 0; n < 3; n++) { c.sfx('clang', -14, 1.5); await c.wait(0.4); } await c.wait(1); for (let n = 0; n < 3; n++) { c.sfx('clang', -22, 1.9); await c.wait(0.4); } f.face(b, 1, 0.7); await f.focus([2.2, 0.95, 0], 0.9, 0.7); await c.wait(0.4);      // gõ ba tiếng, trong kia gõ lại ba tiếng
    await c.say([BO, 'Cháu không đói. Bà ấy ho suốt đêm, chú nghe không?']); i = await c.ask('Cháu cần gì cho bà ấy?', 'Chú không nghe thấy gì cả.');
  });
  if (i === 0) { await tell(c, BO, 'Than, cho ấm. Với lá phổi, mọc ngoài rào đông nam. Cháu không ra được.'); step('thép', 1); c.save(); if (count(...MED) === 2) await c.say([K, 'Hai thứ ấy chú có sẵn đây.']); }
});
const feed = async (c) => {
  await c.play(c.city(STEEL[0], STEEL[1] + 1), async (f) => {
    const b = f.take('cậu bé bánh'); put(f, b, 2.7, -0.4, -1, -0.3); f.kael(1.4, -0.5, 0, -1); f.shot([1.5, 0.7, -0.9], { zoom: 0.5 }); const a = f.prop('đống than', 1.2, 0.05, -0.95), d = f.prop('lá phổi', 1.8, 0.05, -0.95); a.scale.setScalar(0.6); d.scale.setScalar(0.6); await c.wait(0.8); f.sfx('stone', 0.5); await c.anim(1, (u) => { a.scale.setScalar(0.6 * (1 - u)); d.scale.setScalar(0.6 * (1 - u)); }); f.drop(a); f.drop(d);
    await c.say([GU, 'Đêm ấy họ đi từng nhà hỏi tên. Ta không đọc. Ta kéo cửa lại. Thế thôi, ba năm.']); const h = f.prop('ngựa sắt', 1.5, 0.62, -1); f.sfx('clang', 0.6, 1.7); await c.anim(0.8, (u) => { h.position.z = f.o.z - 1 + u * 0.28; }); await f.focus([1.5, 0.72, -0.8], 0.9, 0.3); await c.anim(1.8, (u) => { h.rotation.y = u * 2; }); await c.say([GU, 'Cho thằng bé. Nói với nó bánh ngon.']);
  });
  for (const k of ['item_forge_coal', 'item_lungwort']) S.take_item(k); step('thép', 2); c.save(); await tell(c, BO, 'Đẹp quá. Chú ơi, có ai tới kìa. Họ cầm cưa.');
};
const saw = (c) => c.scene(async () => { await tell(c, DAM, 'Rào cần thép. Cánh cửa này là thép. Nhà hoang, không của ai cả.'); await stand(c); });
const NAMED = ['Dorgrin.', 'Bofra.', 'Hulda. Thoric.', 'Con bé Marn nhà Thoric, sáu tuổi.'];
const stand = async (c) => {
  let i; const P = pulled(), G = chose('dorgrin') === 'SAID' && !P, O = c.city(STEEL[0], STEEL[1] + 1);
  await c.play(O, async (f) => {
    const l = MOB.map((q, n) => put(f, f.take(`đòi thép ${n + 1}`), q[1], q[2] - 1, 0, -1)), b = f.take('cậu bé bánh'); put(f, b, 2.5, -0.5, -0.6, 1); f.kael(0.2, -0.5, 0, 1); f.shot([0, 1, 0.9], { zoom: 0.92 }); const s = f.prop('cưa', -1.2, 0.8, 1.2); await c.wait(1.2); for (let n = 0; n < 3; n++) { c.sfx('clang', -18, 1.9); await c.wait(0.4); } f.face(l[0], 0, -1); await c.say([DAM, 'Cái gì gõ thế?']); await f.focus([0.4, 1, -0.4], 0.9, 0.64);
    i = await c.ask('Mở cửa đi bà. Tôi dắt bà ra cổng.', 'Bà khoá trong lại đi. Đừng gõ nữa.'); f.drop(s);
    if (i === 0) {
      c.sfx('clang', -4, 0.4); f.shake(0.06, 0.4); await c.wait(0.8); const gu = f.extra('fisher_elder_f', -0.5, -1.1, { dir: [0, 1], scale: DWARF, alpha: 0 }); await f.fade(gu, 1, 0.9); await f.focus([-0.3, 0.9, -0.5], 0.9, 0.56); await c.wait(1); await c.say([GU, 'Trời vẫn xanh. Lạ thật.']); f.walk(b, 0.3, -0.4, 1.4);
      if (P) {
        await f.focus([0, 1, 0.9], 1, 0.94); await Promise.all(l.map((a, n) => f.walk(a, a.x - f.o.x + (n % 2 ? 2.4 : -2.4), a.z - f.o.z, 1))); for (const a of l) { f.face(a, a.x < f.o.x ? 1 : -1, 0); } for (const [n, t] of NAMED.entries()) { await f.walk(gu, -0.3 + n * 0.1, 0 + n * 0.9, 0.7); await c.say([GU, t]); if (l[n]) f.nod(l[n]); } await c.wait(1.2);
      } else {
        await f.focus([0, 1, 0.9], 0.9, 0.9); await c.say([DAM, 'Lùn! Nó ở trong đó! Ba năm nó ăn bánh của ai?']); const st = f.prop('đá ném', 1.5, 1.2, 1.8); f.throwObj(st, [1.5, 1.2, 1.8], [-0.3, 0.9, -0.5]); await c.wait(0.5); f.sfx('stone'); if (G) { const ga = f.extra('garrod', -5, 2.2, { dir: [1, -0.3] }); await f.walk(ga, -0.9, 0.9, 2.4); f.face(ga, 0, 1); c.sfx('clang', -3, 0.6); await c.say([GA, 'Ai bước thêm một bước thì bước qua cái búa này.']); for (const n of [2, 3]) f.walk(l[n], l[n].x - f.o.x + 3, 6, 1.6); await c.wait(1); }
      }
    } else {
      for (let n = 0; n < 3; n++) { c.sfx('clang', -8, 0.9 + n * 0.1); f.puff(-0.2, 0.9, -1, [1.5, 0.9, 0.4], 9, 0.7); await c.wait(0.7); if (n === 1) { const k = f.prop('cưa', -0.5, 0.02, 0.2, 0.6); k.scale.setScalar(0.7); c.sfx('clang', -4, 0.5); } } f.prop('cưa', 0.5, 0.02, 0.5, -0.7).scale.setScalar(0.6); await c.say([DAM, 'Ba lưỡi rồi. Thép quỷ gì thế này. Về thôi.']); await Promise.all(l.map((a, n) => f.walk(a, 6 + n, 5, 1.6))); await f.walk(b, 1.5, -0.5, 1); f.face(b, 0, -1); await f.focus([1.3, 0.85, -0.6], 1, 0.54); for (let n = 0; n < 3; n++) { c.sfx('clang', -16, 1.5); await c.wait(0.45); } await c.wait(3);      // không có tiếng gõ lại
    }
  });
  if (i === 0) {
    if (!P) { const list = [['brute', -2, 3], ['bandit', 2, 3.4], ['raider', 0, 5], ['bandit', 3.4, 4.4]].slice(0, G ? 2 : 4), sh = ['smith', 'porter', 'shopper', 'porter']; if (!await c.waves([list.map(([k, x, z], n) => [k, O.x + x, O.z + z, { sheet_path: `res://assets/anim8/${sh[n]}.png`, display_name: 'Người đòi thép', yields: true, gold_drop: 0, max_hp: 60 + n * 8, dmg: 9 }])], O, 30)) return; }
    await go(c, -90, 1.4, 17, async (f) => { const gu = f.extra('fisher_elder_f', 1.6, 0.6, { dir: [-1, 0], scale: DWARF }), b = f.extra('boy1', 2.2, 1, { dir: [-1, 0] }); f.kael(4.4, 1.9, -1, -0.3); f.shot([0.6, 1, 0.3], { zoom: 0.84, look: 'dusk', instant: true }); await c.wait(0.8); f.walk(b, 0.9, 0.9, 0.8); await f.walk(gu, 0.1, 0.5, 0.8); await c.wait(1.2); f.face(gu, 1, 0.3); await c.wait(1); const w = f.walk(gu, -8, 0.3, 0.9); f.face(b, -1, 0); await f.focus([-1.6, 1, 0.3], 2.4, 1.02); await w; gu.hidden = true; await c.wait(1.4); });      // bà không quay lại
  }
  close(c, 'thép', i ? 'IN' : 'OUT', 'Sau Cánh Cửa Thép', 30);
};

export const WEST = [WHITE, PLAY, VAULT, WATCH, DOOR];
export const westRun = { bột: sieve, kịch: (c) => c.scene(() => show(c)), khoá: notes, ca: emmon, thép: (c) => c.scene(() => stand(c)) };
