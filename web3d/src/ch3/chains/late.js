// Chuỗi 6 tới 10: Hạt Đen, Rừng Bạc Còn Thở, Tay Áo Trống, Lá Biết Nói, Màu Của Mẹ. Lời thoại theo docs/chapter3/05.Chuoi-nhiem-vu-phu.md.
import { MOBS } from '../../map/mobs.js';
import { chose, old } from '../quest.js';

import { K, SE, SMALL, at, beat, city, clock, close, count, door, early, end, exit, farm, go, got, has, late, look, pick, put, sera, spot, step, tell, till } from './kit.js';

const JO = 'Thợ xay Joss', GR = 'Chị Greta', MO = 'Mog', LO = 'Lioren', NI = 'Nimriel', MD = 'Maud', EI = 'Eiran', NE = 'Bà Nerwen', FA = 'Faron', KID = 'Đứa nhỏ';
const night = (c) => !!c.h._is_night, ORC = { rows: 24, px: MOBS.orc.px }, MOSS = [0.86, 0.92, 0.84];

// ============================================================ 6. Hạt Đen
const FIELD = { x: 281, z: 26 }, HOME = { x: 311, z: -45.8 }, WIM = () => chose('pip') === 'NAMED';
/** Ba thửa bên cạnh cũng cháy khi Kael đốt ruộng. */
export const NEXT = [[296, 17.2], [296, 26.5], [308.5, 26.5]];
const SLEEPERS = [['farmer', -2.6, 5.8], ['grandma', 3, 6.3], ['porter', 5.2, 5.5], ['hanna', -5, 6.6]];
const GRAIN = {
  key: 'hạt', name: 'Hạt Đen',
  steps: ['', 'Đêm xuống, theo chị Greta ra thửa ruộng cuối phía tây Làng Lúa Vàng', () => `Đánh bầy lợn rừng phá cối xay${beat('lợn điên') ? ' (xong)' : ''}, hái bông lúa hạt đen ở thửa ruộng cuối${has('hạt đen') ? ' (xong)' : ''}, rồi về gặp thợ xay Joss`, 'Cầm đuốc ra thửa ruộng cuối'],
  ends: { BURNED: 'Thửa ruộng cuối và ba thửa bên cạnh cháy trụi. Đứa trẻ hàng xóm tỉnh. Greta gọi tên con giữa tro, và không ai trả lời.', KEPT: 'Greta giữ lại một luống. Đứa trẻ hàng xóm không dậy. Giờ tới lượt Joss xin vợ một mẩu bánh.' },
  cast: [
    { id: 'joss', sheet: 'porter', tint: [1, 0.96, 0.88], at: spot(306.4, -31), face: [0.3, 1], when: () => farm() && end('hạt') !== 'KEPT', fresh: () => at('hạt') === 0, goal: () => at('hạt') < 2 || (at('hạt') === 2 && beat('lợn điên') && has('hạt đen')), act: (c) => joss(c), say: () => (end('hạt') ? ['Cối quay rồi. Chẳng có gì mà xay.'] : ['Vợ tôi dạo này hay đi lạnh chân.', 'Bột này sao cứ xám xám.']) },
    { id: 'greta', sheet: 'hanna', tint: [0.94, 0.88, 0.84], at: spot(HOME.x - 1.9, HOME.z + 0.7), face: [0, 1], when: (c) => farm() && !night(c) && end('hạt') !== 'BURNED', act: (c) => tell(c, GR, at('hạt') < 3 ? 'Dạo này tôi ngủ ngon lắm. Sáng dậy chân toàn đất.' : 'Nó vẫn bốn tuổi. Lần nào cúc áo cũng tuột một cái.') },
    { id: 'greta đêm', sheet: 'hanna', tint: [0.94, 0.88, 0.84], at: spot(FIELD.x + 0.4, FIELD.z + 5.6), face: [0, 1], still: true, pose: 'kneel', when: (c) => farm() && night(c) && end('hạt') !== 'BURNED', act: (c) => c.say([K, 'Chị Greta?'], [GR, 'Đứng yên nào. Còn một cái cúc nữa thôi.']) },
    { id: 'greta tro', sheet: 'hanna', tint: [0.8, 0.74, 0.72], at: spot(FIELD.x + 0.6, FIELD.z + 3), face: [0, 1], pose: 'kneel', still: true, when: () => end('hạt') === 'BURNED', act: (c) => tell(c, GR, 'Tôi gọi rồi. Chắc nó ngủ.') },
    ...SLEEPERS.map(([sheet, x, z], i) => ({ id: `người mộng ${i + 1}`, sheet, tint: [0.86, 0.82, 0.84], at: spot(FIELD.x + x, FIELD.z + z), face: [0, 1], still: true, when: (c) => farm() && night(c) && end('hạt') !== 'BURNED', act: (c) => c.say([K, 'Mắt mở. Không nhìn thấy tôi.']) })),
    { id: 'trẻ ngủ', sheet: 'boy2', tint: [0.96, 0.92, 0.9], at: spot(317, -45), pose: 'lie', still: true, when: () => farm() && at('hạt') >= 3 && end('hạt') !== 'BURNED', act: (c) => c.say([K, end('hạt') ? 'Nó vẫn ngủ. Mẹ nó đã thôi gọi.' : 'Ba ngày rồi. Khoé miệng còn vụn bánh.']) },
    { id: 'trẻ dậy', sheet: 'boy2', at: spot(317, -44), when: () => end('hạt') === 'BURNED', act: (c) => tell(c, KID, 'Cháu mơ thấy ông nội. Ông bảo cháu về đi.') },
    { id: 'joss xin', sheet: 'porter', tint: [0.9, 0.86, 0.82], zone: 'elf_mill', at: [-0.4, -0.9], face: [1, -0.2], still: true, when: () => end('hạt') === 'KEPT', act: (c) => tell(c, JO, 'Chỉ một mẩu thôi. Hôm nay nó gọi tôi là bố.') },
  ],
  things: [
    { id: 'ruộng hạt đen', piece: 'ruộng hạt đen', at: spot(FIELD.x, FIELD.z), when: (c) => farm() && end('hạt') !== 'BURNED' && !c.chains?.ash },
    pick('hạt đen', { piece: 'hạt đen', at: spot(FIELD.x - 2.2, FIELD.z + 5.1, { y: 0.02 }), when: farm, tip: 1, text: 'Hái bông lúa hạt đen', toast: 'Nhặt được: Hạt lúa đen', line: () => ['Đen như than, mà mùi thì thơm như bánh.', ...(WIM() ? ['Ruộng nhà Wim. Họ đi rồi, không ai gặt.'] : [])] }),
    { id: 'cánh cối gãy', piece: 'cánh cối gãy', at: spot(300, -30.5, { y: 0.02 }), when: () => farm() && end('hạt') !== 'BURNED', goal: false, r: 2, tip: 0.8, text: 'Nhìn cánh cối gãy', act: (c) => c.say([K, 'Lông lợn dính trên gỗ. Nó húc tới khi gãy cả nanh.']) },
    { id: 'đuốc đồng', piece: 'đuốc rào cháy', at: spot(FIELD.x + 1.4, FIELD.z + 7.4), when: () => at('hạt') === 3, r: 2.6, tip: 2, text: 'Cầm đuốc', giver: true, wants: () => true, fresh: () => false, act: (c) => torch(c) },
    { id: 'ruộng tro', piece: 'ruộng tro', at: spot(FIELD.x, FIELD.z), when: () => end('hạt') === 'BURNED' }, ...NEXT.map(([x, z], i) => ({ id: `ruộng tro ${i + 1}`, piece: 'ruộng tro', at: spot(x, z), when: () => end('hạt') === 'BURNED' })),
    { id: 'cửa elf_mill', at: spot(HOME.x, HOME.z), when: farm, r: 2.4, goal: false, text: 'Vào nhà thợ xay', act: (c) => c.enter('elf_mill') }, exit('elf_mill', 0, 2.9),
    look('bánh hạt đen', { zone: 'elf_mill', piece: 'bánh hạt đen', at: [0.55, -1.05], up: 0.77, tip: 1.2, when: () => end('hạt') !== 'BURNED', text: 'Nhìn mẻ bánh để riêng', lines: () => ['Ba cái bánh, hạt đen nhặt riêng từng hạt.', ...(end('hạt') === 'KEPT' ? ['Một cái bị bẻ rồi. Dấu tay đàn ông.'] : [])] }),
    look('áo trẻ', { zone: 'elf_mill', at: [-1.2, -2.5], r: 1.5, tip: 2, when: () => true, text: 'Nhìn cái áo nhỏ trên vách', lines: 'Áo đứa bé bốn tuổi. Cái cúc dưới cùng được khâu lại nhiều lần.' }),
  ],
  wilds: [{ id: 'lợn điên', at: () => ({ x: FIELD.x + 1, z: FIELD.z - 17 }), when: farm, r: 10, aggro: 9, foes: [['boar', -3, 0], ['boar', 3.4, 1.2], ['boar', 0.4, -2.8], ['boar', 0, 2.4, { boss: true, display_name: 'Lợn Nọc Hoá Điên', max_hp: 170, dmg: 15, px: 0.038, tall: 2 }]], clear: (c) => c.h._toast('Bầy lợn điên đã hết') }],
};
const joss = (c) => c.scene(async () => {
  const k = at('hạt');
  if (end('hạt')) return tell(c, JO, 'Làng đủ bánh tới tháng chạp. Sau đó thì tôi không biết. Nhưng thằng bé hàng xóm dậy rồi.');
  if (k === 0) { await c.say(...(beat('lợn điên') ? [[JO, 'Cối xay của tôi cảm ơn cậu. Giờ tới lượt vợ tôi.']] : []), [JO, 'Đêm nào vợ tôi cũng dậy, đi chân trần ra ruộng. Tôi gọi thì cô ấy không nghe.'], [JO, 'Tôi không dám đi theo. Cậu đi giúp tôi. Cậu không quen cô ấy, cậu nhìn được.']); if (await c.ask('Đêm nay tôi đi theo chị ấy.', 'Vợ anh thì anh đi.') !== 0) return; step('hạt', 1); c.save(); }
  if (at('hạt') === 1) { if (!await till(c, 23, 'Ngồi ở cối xay chờ tới khuya.')) return; return follow(c); }
  if (k === 2) return beat('lợn điên') && has('hạt đen') ? bake(c) : tell(c, JO, beat('lợn điên') ? 'Cậu hái cho tôi một bông ở thửa ấy. Tôi muốn nhìn tận mắt.' : 'Bầy lợn húc gãy cánh cối của tôi. Mắt chúng cũng đờ ra như mắt vợ tôi.');
  return tell(c, JO, 'Đuốc tôi cắm sẵn ở đầu ruộng. Tôi không châm được.');
});
const follow = async (c) => {
  await go(c, { x: FIELD.x, z: FIELD.z + 7 }, 23.4, async (f) => {
    for (const id of ['greta đêm', ...SLEEPERS.map((_, i) => `người mộng ${i + 1}`)]) c.who(id).hidden = true; const g = f.extra('hanna', 8, 1.6, { tint: [0.94, 0.88, 0.84], dir: [-1, 0] }), l = SLEEPERS.map(([q, x, z]) => f.extra(q, x, z - 7.4, { tint: [0.86, 0.82, 0.84], dir: [0, 1] })); f.kael(7, 4, -1, -0.6); f.shot([4.6, 1, 1.4], { zoom: 0.9, look: 'night', instant: true }); await c.wait(0.8); const w = f.walk(g, 0.6, 0.4, 1.05); f.kaelWalk(3.4, 2.8, 0.8); await Promise.all([w, f.focus([0.6, 1, 0.6], 5.4, 0.8)]);
    f.face(g, 0, 1); await c.wait(0.6); f.kneel(g); await f.focus([0.5, 0.8, 0.9], 1.3, 0.48); await c.wait(1.2); await f.nod(g); await c.say([GR, 'Lạnh thế này mà lại tuột cúc.']); await c.wait(1.3); await f.focus([0, 1, -0.6], 1.6, 1); for (const a of l) await f.nod(a, 0.4); await c.say([K, '...Không ai nhìn thấy ai.']); await c.wait(0.8);
  });
  step('hạt', 2); c.save();
};
const bake = async (c) => {
  await c.enter('elf_mill');
  await c.play('elf_mill', async (f) => {
    const j = f.extra('porter', -0.9, 0.6, { tint: [1, 0.96, 0.88], dir: [1, -0.5] }), g = f.extra('hanna', 1.9, -0.9, { tint: [0.94, 0.88, 0.84], dir: [0.7, -1] }); f.kael(0.3, 1.5, 0.3, -1); const h = f.prop('hạt đen', 0.55, 0.78, -0.95); h.rotation.z = 1.4; f.shot([0.5, 1, -0.6], { zoom: 0.78, instant: true }); await c.wait(1.1); await f.walk(j, -0.45, -0.1, 0.9); f.face(j, 1, -0.5); await f.focus([0.5, 0.9, -1], 1, 0.46); await c.wait(1.3); await c.say([JO, 'Hạt này mà xay lẫn vào thì ăn xong thấy người đã mất.']); f.face(j, 1, -0.2); await f.focus([1, 1.05, -0.7], 0.9, 0.56); await c.wait(1); await c.say([JO, 'Em biết từ bao giờ?']); f.face(g, -1, 0.3); await c.wait(0.9);
    await c.say([GR, 'Từ mùa gặt trước. Em nhặt riêng ra rồi. Bột của làng thì sạch.']); const b = f.prop('bánh hạt đen', 1.25, 0.78, -1); f.sfx('ember', 0.5); await f.focus([1.2, 0.85, -1], 0.9, 0.38); await c.wait(1.6); void b; await f.focus([0.6, 1.05, -0.5], 0.9, 0.66); await c.say([GR, 'Thằng bé nhà bên bẻ trộm một miếng. Ba hôm nay nó chưa dậy.']); f.tremble(j, 1); await c.wait(1); await c.say([JO, 'Gió đang thổi về phía ấy. Châm một mồi là cháy hết. Cậu cầm đuốc giùm tôi, tôi run tay lắm.']);
  });
  step('hạt', 3); c.save(); await c.leave({ x: HOME.x, z: HOME.z + 1 }, 'Làng Lúa Vàng');
};
const torch = (c) => c.scene(async () => {
  let i; if (!c.show && !await till(c, 21, 'Chờ trời tối hẳn.')) return;
  await c.play({ x: FIELD.x, z: FIELD.z + 7 }, async (f) => {
    for (const q of ['greta đêm', ...SLEEPERS.map((_, n) => `người mộng ${n + 1}`)]) c.who(q).hidden = true; const g = f.extra('hanna', -1.6, 0.3, { tint: [0.94, 0.88, 0.84], dir: [1, 0.5] }); f.kael(1.4, 1.2, -1, -0.4); const t = f.prop('đuốc rào cháy', 1.1, 0, 1.3); f.lamp(1.1, 1.8, 1.4, 3, 9, [1, 0.6, 0.28]); f.shot([0, 1, 0.5], { zoom: 0.74, look: 'night', instant: true }); await c.wait(1.2); if (WIM()) await c.say([K, 'Đất nhà Wim. Cũng vì tôi mà không ai gặt.']);
    await c.say([GR, 'Cho tôi giữ một luống thôi. Một luống cuối bờ.']); await c.wait(0.6); i = await c.ask('Đốt thửa này.', 'Để lại cho chị ấy một luống.');
    if (i === 0) {
      f.drop(t); f.face(g, 1, -0.2); await f.kaelWalk(0.4, -1.2, 1.2); f.turn(0, -1); f.sfx('ember', 1); const a = f.prop('lửa ruộng', 0, 0, -3.6); a.scale.set(0.2, 0.6, 0.6); f.lamp(0, 2.4, -4, 5, 20, [1, 0.5, 0.2]); f.kaelWalk(3.4, 1.8, 1.8); await Promise.all([c.anim(2.2, (u) => a.scale.set(0.2 + u * 0.9, 0.6 + u * 0.6, 0.6 + u * 0.4)), f.focus([0, 1.2, -2.6], 2, 1.05)]); const l = [-7.6, -11].map((z, n) => f.prop('lửa ruộng', n * 3, 0, z)); f.sfx('ember', 1, 0.7); await c.wait(0.8);
      const b = f.prop('lửa ruộng', 15, 0, -7), d = f.prop('lửa ruộng', 15, 0, -15); void l; void b; void d; await f.focus([6, 1.2, -4], 1.8, 1.25); await c.wait(1.2); c.chains.wheat(false); await f.dark(() => { for (const q of f.props) q.visible = false; c.thing('đuốc đồng').m && (c.thing('đuốc đồng').m.visible = false); f.lamps.length = 0; f.prop('ruộng tro', 0, 0.02, -7); c.chains.ash = true; clock(c, 6.3); put(f, g, 0.6, -4, 0, 1); f.kneel(g, true, { sfx: false }); f.kael(3.4, 0.4, -1, -1); f.look('dawn', true); f.shot([0.6, 0.8, -3.6], { zoom: 0.7, instant: true }); }); await c.wait(1.4); await f.nod(g); await c.say([GR, 'Tomi.']); await c.wait(1.4); await c.say([GR, 'Tomi ơi?']); await f.focus([0.6, 0.9, -4], 2, 1.05); await c.wait(1.8); if (c.show) c.chains.wheat(true); c.chains.ash = false;
    } else {
      f.drop(t); f.sfx('ember', 0.5, 0.6); f.lamps.length = 0; await c.wait(0.8); await f.walk(g, -0.6, -0.1, 0.7); f.face(g, 1, 0.3); f.kneel(g); const k = f.extra('kid', 0.15, 0.25, { tint: [0.8, 0.95, 1.2], dir: [-1, -0.1], alpha: 0, scale: SMALL, glow: true }); await f.focus([-0.2, 0.75, 0.2], 1.2, 0.42); await f.fade(k, 1, 1.4); await c.wait(0.9); await f.nod(g); await c.wait(1); f.riseMotes(0, 0.6, 0.2, '#c8e8ff', 8, 0.3); await f.nod(k); await c.wait(1.2); await f.fade(k, 0, 1.4); await c.wait(0.5);
    }
  });
  if (i) { await c.enter('elf_mill'); await c.play('elf_mill', async (f) => { c.who('joss xin').hidden = true; const g = f.extra('hanna', 1.95, -0.7, { tint: [0.94, 0.88, 0.84], dir: [-1, 0] }), j = f.extra('porter', -0.9, 0.9, { tint: [0.9, 0.86, 0.82], dir: [1, -0.6] }), b = f.prop('bánh hạt đen', 1, 0.78, -0.95); f.kael(-3, 1.9, 1, -0.5); f.shot([0.6, 1, -0.5], { zoom: 0.72, look: 'night', instant: true }); await c.wait(1); await f.walk(j, -0.35, -0.65, 0.7); f.face(j, 1, -0.1); f.kneel(j); await c.wait(0.8); await c.say([JO, 'Cho anh một mẩu.']); f.face(g, -1, 0.1); await c.wait(1.1); await f.nod(g); f.drop(b); f.prop('bánh hạt đen', 0.3, 0.78, -0.95); await f.focus([0.3, 0.9, -0.9], 1.3, 0.4); await c.wait(2); }); await c.leave({ x: HOME.x, z: HOME.z + 1 }, 'Làng Lúa Vàng'); }
  clock(c, 7); close(c, 'hạt', i ? 'KEPT' : 'BURNED', 'Hạt Đen', 40);
});

// ============================================================ 7. Rừng Bạc Còn Thở
const SUNK = -0.72, HILL = [27, -172], MOG = [27, -169.6];
const SILVERWOOD = {
  key: 'trống', name: 'Rừng Bạc Còn Thở',
  steps: ['', 'Theo tiếng trống vào rừng bạc ngoài cổng bắc', () => (beat('toán orc') ? 'Quay lại gặp Mog trong rừng bạc' : 'Đánh bật toán orc mang rìu ở mé đông rừng bạc'), 'Nói chuyện với Mog'],
  ends: { CUT: 'Ba mươi bảy orc bước ra khỏi cây, dìu nhau về phía bắc. Cả vạt đồi héo đen. Kho lương của đoàn chạy nạn trống trơn trong một đêm.', ROOTED: 'Đồi yên. Nhịp trống của Mog dừng giữa chừng. Seraphina đi vòng, không đi qua nữa.' },
  cast: [
    { id: 'mog', sheet: 'orc', ...ORC, tint: MOSS, at: city(...MOG), lift: SUNK, r: 3, face: [0, 1], still: true, when: () => sera() && !end('trống'), goal: () => [1, 3].includes(at('trống')) || (at('trống') === 2 && beat('toán orc')), act: (c) => mog(c), say: () => ['Tùng...', 'Còn nghe thì còn sống.'] },
  ],
  things: [
    { id: 'cây ấm', piece: 'cây ấm', at: city(13, -151), when: () => late() && end('trống') !== 'CUT', solid: [[0, 0, 0.8, 0.8, 3]], r: 2.4, tip: 1.9, goal: false, giver: true, wants: () => sera() && at('trống') === 0, fresh: () => true, text: () => (at('trống') ? 'Nhìn cây bạc' : 'Áp tay lên cây bạc'), act: (c) => warm(c) },
    { id: 'rừng bạc', piece: 'rừng bạc', at: city(...HILL), when: () => late() && !end('trống') }, { id: 'rừng hoa', piece: 'rừng hoa', at: city(...HILL), when: () => end('trống') === 'ROOTED' }, { id: 'rừng đen', piece: 'rừng đen', at: city(...HILL), when: () => end('trống') === 'CUT' },
    { id: 'gốc nhốt Mog', piece: 'gốc nhốt Mog', at: city(MOG[0], MOG[1] - 0.05), when: () => sera() && !end('trống'), solid: [[0, 0, 1, 0.9, 0.25]] }, { id: 'trống trận', piece: 'trống trận', at: city(MOG[0] + 0.2, MOG[1] + 0.95), when: () => sera() && end('trống') !== 'CUT', solid: [[0, 0, 0.9, 0.7, 0.6]] },
    { id: 'Mog thành cây', piece: 'Mog thành cây', at: city(...MOG), when: () => end('trống') === 'ROOTED', solid: [[0, 0, 0.9, 0.7, 2]], goal: false, r: 2.6, tip: 2.2, text: 'Nhìn cái cây cầm dùi trống', act: (c) => c.say([K, 'Hai cành chìa xuống mặt trống. Còn cách một gang tay.']) },
    { id: 'gốc cây non', piece: 'gốc cây non', at: city(60.4, -182), when: () => sera() && end('trống') !== 'CUT' },
  ],
  wilds: [{ id: 'toán orc', at: (c) => c.city(60, -184), when: sera, r: 10, aggro: 10, foes: [['orc', -3.4, 0.6], ['orc', 3.4, 0.8], ['orc_axe', 1.4, -3], ['orc_chief', 0, 1.6, { boss: true, display_name: 'Karg Ôm Cây' }]], clear: (c) => c.say([K, 'Ngã rồi mà tay vẫn ôm gốc cây.']) }],
};
const warm = (c) => c.scene(async () => {
  if (!sera()) return c.say([K, 'Vỏ cây bạc... ấm. Chắc do nắng.']);
  if (at('trống')) return c.say([K, end('trống') ? 'Lạnh rồi. Như mọi cái cây.' : 'Vẫn ấm.']);
  await c.play(c.city(13, -151), async (f) => {
    const s = f.extra('seraphina', -2.6, 2.4, { dir: [1, -0.5] }); f.kael(1.7, 2.2, -0.7, -0.8); f.shot([0, 1.2, 0.8], { zoom: 0.86, look: 'silver' }); await c.wait(0.9); await f.walk(s, -0.35, 0.75, 0.9); f.face(s, 0.2, -1); await f.focus([-0.2, 1.3, 0.5], 1.1, 0.5); await c.wait(1.2); f.sfx('thud', 0.6, 0.45); f.leaves(0, 2.4, 0.3, 6, 0.8); await c.wait(0.3); await f.walk(s, -0.9, 1.5, 2.4); f.face(s, 0.8, -0.7); await c.say([SE, 'Nó thở.']); await c.wait(0.7); await f.focus([0, 1.8, 0], 1, 0.8);
    for (let n = 0; n < 3; n++) { f.sfx('thud', 0.7, 0.4); f.shake(0.02, 0.2); f.leaves(0, 2.8, 0.2, 3, 1); await c.wait(1); } await f.focus([0, 1.1, 1.2], 0.9, 0.7); f.face(s, 0.6, -1); await c.say([K, 'Tiếng trống. Trong rừng.'], [SE, 'Trận ấy xong rồi mà. Ai còn đánh trống nữa?']);
  });
  step('trống', 1); c.save();
});
/** Trong cảnh của Mog: rễ và trống đã đứng sẵn ngoài trời. */
const mog = (c) => c.scene(async () => {
  const k = at('trống'); if (k === 3) return choose7(c);
  if (k === 0) return c.say([MO, 'Ngươi. Ngươi đứng ở giữa cầu, tay đen.'], [K, 'Ông còn sống.'], [MO, 'Nửa trên thôi.']);
  if (k === 2 && !beat('toán orc')) return tell(c, MO, 'Chúng ở mé đông, chặt từ cây nhỏ chặt vào. Chúng muốn cứu. Chặt kiểu ấy thì giết.');
  if (k === 2) { await tell(c, MO, 'Ta nghe rìu ngừng. Là ngươi.'); step('trống', 3); c.save(); return choose7(c); }
  await c.play(c.city(...MOG), async (f) => {
    const m = f.take('mog'); m.lift = SUNK; f.face(m, 0, 1); f.kael(1.9, 2.7, -0.8, -0.8); const s = f.extra('seraphina', 3.1, 3.2, { dir: [-1, -0.6] }); f.shot([0.3, 1.6, -0.6], { zoom: 1.15, look: 'silver' }); for (let n = 0; n < 2; n++) { f.sfx('thud', 0.8, 0.4); f.shake(0.02, 0.2); f.leaves(0, 2.6, -2, 7, 5); await c.wait(1.1); } await f.focus([0.3, 1, 0.6], 1.4, 0.64); f.sfx('thud', 0.8, 0.4); await c.wait(0.8); await c.say([K, 'Ông đánh cho ai nghe?'], [MO, 'Cho chúng nó. Ba mươi bảy đứa trong mấy cái cây này.'], [MO, 'Chừng nào còn nghe trống thì chúng biết mình chưa chết.']);
    f.face(s, -1, -0.2); await f.focus([0.2, 0.55, 0.4], 1.1, 0.42); await c.wait(1.5); await f.focus([0.3, 1, 0.6], 0.9, 0.6); await c.say([MO, 'Phép của ông vua già chỉ túm được nửa người ta. Từ đây xuống là rễ.'], [SE, 'Ai dẫn các ngươi qua sương?']); await c.wait(0.6); await c.say([MO, 'Một kẻ đi trước. Hắn không nhìn đèn. Hắn đếm bước, như người về nhà mình lúc tối.']); got('mẩu trống'); await f.focus([2.4, 1.1, 2.2], 0.9, 0.56); await c.wait(1.2); await f.focus([0.4, 1, 0.7], 0.9, 0.64);
    await c.say(...(beat('toán orc') ? [[MO, 'Ta nghe rìu ngừng. Là ngươi.']] : [[MO, 'Nghe không? Rìu. Anh em ta quay lại. Chúng mà chặt bừa thì không đứa nào ra được.']]));
  });
  step('trống', beat('toán orc') ? 3 : 2); c.save();
});
const choose7 = async (c) => {
  let i;
  await c.play(c.city(...MOG), async (f) => {
    const m = f.take('mog'), s = f.extra('seraphina', 3.2, 2.9, { dir: [-1, -0.5] }); m.lift = SUNK; f.kael(1.5, 2.6, -0.7, -0.9); f.shot([0.5, 1.1, 0.7], { zoom: 0.72, look: 'silver' }); await c.wait(1); await c.say([MO, 'Chặt đúng thớ này thì người ở trong bước ra được. Ta chỉ cho.'], [MO, 'Để thêm một mùa trăng thì rễ ăn hết.']); f.face(s, -0.7, -1); await c.wait(0.6); i = await c.ask('Chặt. Cho họ về.', 'Để rễ làm nốt.');
    if (i === 0) {
      f.sfx('chop', 1); await c.wait(0.5); await f.focus([0, 1.5, -3], 1.4, 1.2); for (let n = 0; n < 3; n++) { f.sfx('chop', 1, 0.9); f.shake(0.04, 0.2); f.leaves(-3 + n * 3, 2.8, -5, 10, 1.4); await c.wait(0.6); } await f.dark(() => { c.chains.grove('rừng đen'); f.look('dusk', true); });
      const l = [[-4.4, -5.6], [-1.4, -4.4], [2, -5.2], [5, -4.6], [-6, -2.2], [6.8, -2]].map(([x, z], n) => f.extra('orc', x, z, { tint: [0.74, 0.78, 0.74], dir: [0, 1] })); await c.wait(1.2); await Promise.all(l.map((a, n) => f.walk(a, 4 + n * 0.9 - (n % 2) * 1.4, -12 - (n % 3), 0.8 + (n % 3) * 0.06))); m.hidden = true; await f.focus([1, 0.7, -3], 1.8, 1.25); await c.wait(1.8);      // không tên nào cầm nổi vũ khí
    } else {
      await c.wait(0.5); await c.say([MO, 'Vậy ta đánh cho chúng ngủ.']); for (let n = 0; n < 4; n++) { f.sfx('thud', 0.8 - n * 0.13, 0.4); f.shake(0.02, 0.2); f.leaves(0, 2.6, -1, 3, 2); await c.wait(1 + n * 0.45); } await f.focus([0.2, 0.9, 0.5], 1.4, 0.46); await c.wait(1.2); await f.dark(() => { m.hidden = true; c.chains.grove('rừng hoa'); f.prop('Mog thành cây', 0, 0, 0); f.look('dawn', true); f.shot([0.2, 1.4, 0.3], { zoom: 0.84, instant: true }); put(f, s, 5.6, 4, -1, -0.3); }); await c.wait(1.8); await f.focus([0.2, 1.5, -2], 1.8, 1.3); await c.wait(1); await f.walk(s, 2.4, 4.6, 1); f.face(s, -0.8, -1); await c.wait(0.9); await f.walk(s, 9, 5.6, 1.3); await c.wait(1);      // cô đi vòng
    }
  });
  if (i === 0) await go(c, c.city(TENT[0], TENT[1] + 2), 6, async (f) => { for (const q of c.cast) if (/^(maud|trẻ ho)/.test(q.id)) q.a.hidden = true; const m = f.extra('farmer', -1.2, 1.8, { tint: [0.8, 0.76, 0.72], dir: [0.3, -1] }), w = f.extra('hanna', 1.4, 1.7, { tint: [0.8, 0.74, 0.72], dir: [-0.6, -1] }); f.kael(-5.4, 3.6, 1, -0.5); f.prop('bao gạo rỗng', -0.3, 0.02, 0.9); f.shot([0, 0.9, 1], { zoom: 0.74, look: 'dawn', instant: true }); await c.wait(1.2); f.kneel(m); await c.wait(0.9); f.face(w, -1, 0.1); await f.nod(w); await f.focus([-0.3, 0.3, 1], 1.4, 0.42); await c.wait(2); });
  c.chains.grove(null); close(c, 'trống', i ? 'ROOTED' : 'CUT', 'Rừng Bạc Còn Thở', 40);
};

// ============================================================ 8. Tay Áo Trống
const CAMP = [-70, -130], alive = () => chose('scout') === 'STAYED', WHO = () => (alive() ? 'Taniel' : 'Miriel'), TAN = [0.86, 0.9, 1.02], MIR = [1.14, 1.04, 0.84];
/** Người bắn cung: Taniel còn một tay, hoặc Miriel em gái cậu. */
const archer = (f, x, z, o = {}) => (alive() ? f.extra('aelion', x, z, { tint: TAN, ...o }) : f.extra('seraphina', x, z, { tint: MIR, scale: 0.86, ...o }));
const two = (id, more) => [{ ...more, id: `taniel ${id}`, sheet: 'aelion', tint: TAN, when: (c) => alive() && more.when(c) }, { ...more, id: `miriel ${id}`, sheet: 'seraphina', tint: MIR, scale: 0.86, when: (c) => !alive() && more.when(c) }];
const bow = (c, id) => c.cast.find((q) => q.id === `${alive() ? 'taniel' : 'miriel'} ${id}`).id;
const SLEEVE = {
  key: 'cung', name: 'Tay Áo Trống',
  steps: ['', 'Đêm xuống, tới bãi tập bắn phía tây xem ai lấy cung trong kho', () => `Theo những mũi tên rơi tới trại goblin trong rừng phía bắc, tìm ${WHO()}`, () => `Nói chuyện với ${WHO()} ở trại goblin`],
  ends: { SHOT: () => `${alive() ? 'Taniel' : 'Miriel'} bắn phát nào cũng trúng. Từ hôm ấy không ngủ được nữa, và không cười.`, LOWERED: 'Con goblin nhỏ lết đi. Bảy đêm sau, có tên bắn vào cổng bắc. Faron không còn mang cơm tới sân tập nữa.' },
  cast: [
    { id: 'lioren sân', sheet: 'aelion', tint: [0.84, 1, 0.82], at: city(-52, -2.6), face: [0, 1], when: late, fresh: () => at('cung') === 0, goal: () => at('cung') < 2, act: (c) => lioren(c), say: () => (end('cung') ? null : ['Kho cung lại thiếu một cây.', end('sách') === 'HANG' ? 'Sân tập vắng quá. Lá bạc thì chất một rổ.' : 'Nhặt tên đi. Đừng đếm.']) },
    ...two('sân', { at: city(-79, 28), face: [0, -1], still: true, when: (c) => (late() && night(c) && at('cung') === 1) || !!end('cung'), act: (c) => tell(c, WHO(), ...(end('cung') === 'SHOT' ? ['Trúng. Lần nào cũng trúng.', 'Tôi nhắm mắt cũng thấy nó giơ tay.'] : ['Faron hay để cơm ở gốc cây kia. Tôi vẫn ngoái ra xem.'])) }),
    ...two('trại', { at: city(CAMP[0] - 2.2, CAMP[1] + 4.6), face: [0.5, -1], still: true, when: () => [2, 3].includes(at('cung')), goal: () => at('cung') === 3 || beat('trại sói'), act: (c) => aim(c) }),
    { id: 'goblin nhỏ', sheet: 'goblin', rows: 24, px: MOBS.goblin.px * 0.74, at: city(CAMP[0] + 1.6, CAMP[1] + 2.4), face: [-0.4, 1], still: true, when: () => late() && beat('trại sói') && !end('cung'), act: (c) => c.say([K, 'Gãy một chân. Chưa thay răng. Nó cứ giơ hai tay lên.']) },
    { id: 'faron', sheet: 'faelar', tint: [0.92, 0.98, 0.86], at: city(-72.4, 30.6), face: [-1, -0.3], when: () => late() && end('cung') !== 'LOWERED', act: (c) => tell(c, FA, 'Tôi để cơm ở đây thôi. Người ta đang tập thì đừng gọi.', 'Sáng ra cà mèn sạch bong. Thế là được rồi.') },
  ],
  things: [
    { id: 'cà mèn', piece: 'cà mèn', at: city(-73.6, 31.4, { y: 0.02 }), when: late, goal: false, r: 1.5, tip: 0.6, text: 'Nhìn cái cà mèn', act: (c) => c.say([K, end('cung') === 'LOWERED' ? 'Rỗng. Không ai tới lấy về.' : 'Cơm còn ấm. Hai đôi đũa.']) },
    ...[[-78, 19.6], [-80.2, 20.6], [-76.8, 21.2]].map(([x, z], i) => ({ id: `tên rơi ${i + 1}`, piece: 'tên rơi', at: city(x, z, { y: 0.02 }), ry: i, when: () => late() && end('cung') !== 'SHOT' })),
    ...[[-75, -58], [-62, -96], [-66, -112]].map(([x, z], i) => ({ id: `mũi tên dọc đường ${i + 1}`, piece: 'tên rơi', at: city(x, z, { y: 0.02 }), ry: i * 2, when: () => at('cung') === 2, r: 1.8, tip: 0.6, text: 'Xem mũi tên rơi', act: (c) => c.say([K, ['Lông xanh. Tên tập của Đội Tuần Rừng.', 'Mũi này cắm sâu hơn. Dấu sói ở ngay bên.', 'Có mùi khói. Gần rồi.'][i]]) })),
    { id: 'trại goblin', piece: 'trại goblin', at: city(...CAMP), when: late, solid: [[-4.6, -2.8, 2, 1.8, 1.6], [4.4, -3, 2, 1.8, 1.6], [0, -5, 2, 1.8, 1.6]] }, { id: 'lửa trại goblin', piece: 'lửa trại nhỏ', at: city(...CAMP), when: () => late() && !beat('trại sói') }, { id: 'gốc cây đổ', piece: 'gốc cây đổ', at: city(CAMP[0] - 3.4, CAMP[1] + 5.6), when: late, solid: [[0, 0, 3.6, 0.9, 0.8]] },
  ],
  wilds: [{ id: 'trại sói', at: (c) => c.city(...CAMP), when: late, r: 10, aggro: 10, foes: [['goblin_rider', -3, 1], ['goblin_rider', 3.2, 1.4], ['goblin_rider', 0, -2], ['goblin_bow', 4.6, -0.6], ['wolf', -4.4, 2.2]], clear: (c) => { if (at('cung') === 2) step('cung', 3); c.save(); c.h._toast('Trại goblin đã tan'); } }],
};
const lioren = (c) => c.scene(async () => {
  const k = at('cung');
  if (end('cung')) return tell(c, LO, end('cung') === 'SHOT' ? 'Tay bắn giỏi nhất ta từng nhận. Ta ký vào sổ, và ước gì mình không phải ký.' : 'Faron gác thay cho một người ốm. Ngươi đừng kể với người kia là bắn bằng tên gì.');
  if (k === 0) { await c.say([LO, 'Đêm nào cũng có người lấy cung trong kho, sáng lại treo về chỗ cũ.'], ...(end('sách') === 'HANG' ? [[LO, 'Mười lăm đứa trả lá bạc rồi. Thế mà đêm vẫn có tiếng dây cung.']] : []), [LO, 'Bia không có mũi nào trúng. Ngươi xem giúp là ai. Ta đoán được, nên ta không muốn tự đi.']); if (await c.ask('Tôi đi xem.', 'Đoán được thì thôi.') !== 0) return; step('cung', 1); c.save(); }
  if (at('cung') === 1) { if (!await till(c, 23, 'Chờ ở sân tập tới khuya.')) return; return range(c); }
  return c.say([LO, 'Cung mất rồi. Người cũng không có trong phòng.'], [K, 'Tôi biết đi đâu mà tìm.']);
});
const range = async (c) => {
  await go(c, c.city(-79, 27), 23.4, async (f) => {
    for (const q of ['taniel sân', 'miriel sân', 'faron']) c.who(q).hidden = true; const a = archer(f, 0, 0.6, { dir: [0, -1] }); f.kael(5.6, 3.2, -1, -0.5); f.shot([0, 1.1, 0.2], { zoom: 0.66, look: 'night', instant: true }); await c.wait(1.1); f.sfx('bowDraw', 0.7); f.tremble(a, 1.1); await c.wait(1.2); f.sfx('arrow', 0.8); const t = f.prop('mũi tên rơi', 0, 1.1, 0); f.focus([0, 0.9, -3], 0.7, 0.86); await f.throwObj(t, [0, 1.15, 0], [0.5, 0.02, -4.6], 0.5, 0.5, 0); f.sfx('thud', 0.3, 1.5); await c.wait(1); await f.focus([0.4, 0.4, -5.4], 1, 0.7); await c.wait(1.3);      // tên rơi gần, không mũi nào tới bia
    await Promise.all([f.kaelWalk(1.9, 1.4, 1.2), f.focus([0.8, 1, 0.5], 1.2, 0.58)]); f.turn(-1, -0.3); f.face(a, 1, 0.4); await c.wait(0.6);
    await c.say(...(alive() ? [[K, 'Cậu kéo dây bằng răng.'], ['Taniel', 'Còn mỗi cách ấy. Môi thì sẽ chai đi thôi.'], ['Taniel', 'Đừng nói với Lioren. Cậu ấy sẽ tử tế với tôi.']] : [[K, 'Cây cung này cao hơn đầu em.'], ['Miriel', 'Của anh Taniel. Tay anh ấy dài hơn.'], ['Miriel', 'Đừng nói với chú Lioren. Chú ấy sẽ cất nó đi mất.']])); f.face(a, 0, -1); await f.focus([0, 1.1, 0.3], 1, 0.5); f.sfx('bowDraw', 0.7); await c.wait(1.6);
  });
  clock(c, 6.5); step('cung', beat('trại sói') ? 3 : 2); c.save(); await c.say([LO, alive() ? 'Sáng nay cây cung không về kho. Taniel cũng không về phòng.' : 'Sáng nay cây cung không về kho. Mẹ Miriel đi tìm con từ gà gáy.'], [K, 'Trại goblin phía bắc. Bọn đã đâm Taniel.']);
};
const aim = (c) => c.scene(async () => {
  if (at('cung') === 2) return tell(c, WHO(), 'Còn hai mũi. Anh đánh bên trái đi!');
  let i; const W = WHO();
  await c.play(c.city(CAMP[0], CAMP[1] + 3), async (f) => {
    const a = f.take(bow(c, 'trại')), g = f.take('goblin nhỏ'); put(f, a, -1.9, 1.4, 1, -0.6); put(f, g, 1.5, -0.5, -0.9, 0.6); f.kael(-0.7, 2.7, 0.7, -1); f.shot([0, 0.9, 0.7], { zoom: 0.76, look: 'dusk' }); await c.wait(1); await f.walk(g, 1.1, -0.3, 0.3); f.sfx('cloth', 0.4); await f.focus([1.1, 0.6, -0.2], 1.2, 0.42); await c.wait(1.6); await f.focus([-1.7, 1.1, 1.2], 1, 0.48); f.sfx('bowDraw', 0.9); await c.wait(1.1); await c.say([W, alive() ? 'Lần này tay tôi không run.' : 'Tay em hết run rồi.'], [K, 'Nó chưa thay răng.'], [W, alive() ? 'Con đâm tôi cũng cười như con nít.' : 'Anh em cũng chỉ hơn em ba tuổi.']); await f.focus([-0.2, 0.9, 0.6], 0.9, 0.74);
    i = await c.ask('Bắn đi.', 'Hạ cung xuống.');
    if (i === 0) { f.sfx('arrow', 1); const t = f.prop('mũi tên rơi', -1.6, 1.1, 1.1); await f.throwObj(t, [-1.5, 1.1, 1.1], [1, 0.6, -0.2], 0.1, 0.2, 0); f.sfx('thud', 0.6, 1.3); await f.dark(() => { g.hidden = true; f.drop(t); f.shot([-1.7, 1.1, 1.2], { zoom: 0.52, instant: true }); }, 0.8); f.face(a, 0, 1); await c.wait(1.2); await c.say([W, 'Trúng.']); await c.wait(1.6); }
    else { await c.wait(1); f.sfx('bowDraw', 0.4, 0.7); f.face(a, 0, 1); f.kneel(a); f.walk(g, 6.4, -3.6, 0.55); await c.wait(1.4); f.tremble(a, 2.2); await f.focus([-1.7, 0.8, 1.3], 1.2, 0.44); await c.wait(2); await f.kaelWalk(-1.1, 2.1, 0.8); f.turn(-1, -0.6); await c.wait(1.4); }      // khóc được, lần đầu từ hôm ấy
  });
  if (i === 0) await go(c, c.city(-79, 27), 23, async (f) => {
    for (const q of ['taniel sân', 'miriel sân', 'faron']) c.who(q).hidden = true; const a = archer(f, 0, 0.6, { dir: [0, -1] }), l = [['kid', 5.6, 2.2], ['girl', 6.4, 2.8]].map(([q, x, z]) => f.extra(q, x, z, { dir: [-1, -0.4], tint: [0.94, 1, 0.94] })); f.kael(-5, 3.6, 1, -0.5); f.shot([0, 1.1, -1], { zoom: 0.9, look: 'night', instant: true }); await c.wait(0.8); for (let n = 0; n < 3; n++) { f.sfx('bowDraw', 0.5); await c.wait(0.55); f.sfx('arrow', 0.9); const t = f.prop('mũi tên rơi', 0, 1.1, 0); await f.throwObj(t, [0, 1.15, 0], [(n - 1) * 0.1, 1.1 + (n % 2) * 0.1, -9.2], 0.3, 0.28, 0); f.sfx('woodSlam', 0.5, 1.5); } await f.focus([5, 0.9, 2], 1.3, 0.66); await c.wait(1); f.face(l[0], 1, 0.3); await f.walk(l[0], 11, 4, 1.2); f.walk(l[1], 12, 4.4, 1.2); await f.focus([0, 1, 0.5], 1.4, 0.5); f.face(a, 0, 1); f.kneel(a); await c.wait(1); f.look('dawn'); await c.wait(2.4); });      // tới sáng vẫn ngồi đó
  else await go(c, c.city(0, -123.4), 23.5, async (f) => {
    const a = f.extra('faelar', 0.8, 0.4, { tint: [0.92, 0.98, 0.86], dir: [0, -1] }), m = f.prop('cà mèn', 1.5, 0.02, 0.7); f.kael(-3.4, 5.4, 0.6, -1); f.lamp(0.8, 2, 1, 1.6, 7, [1, 0.8, 0.5]); f.shot([0.7, 1, 0.2], { zoom: 0.72, look: 'night', instant: true }); void m; await c.wait(1.3); await c.say([FA, 'Đổi gác xong là kịp mang cơm.']); await c.wait(0.6); f.sfx('arrow', 1); const t = f.prop('mũi tên rơi', 1, 1.2, -6); await f.throwObj(t, [1.4, 1.5, -8], [0.8, 1.1, 0.3], 0.2, 0.22, 0); f.sfx('thud', 0.8); f.drop(t); await f.collapse(a); await c.wait(0.8); await f.focus([1.3, 0.3, 0.7], 1.2, 0.44); await c.wait(2.4); });
  close(c, 'cung', i ? 'LOWERED' : 'SHOT', 'Tay Áo Trống', 40);
});

// ============================================================ 9. Lá Biết Nói
const SHOP = [114, 54], TENT = [104, 90], BASKETS = ['giỏ 1', 'giỏ 2'], SICK = () => (old.plague ? 8 : 5), DEAD = () => (old.plague ? 4 : 2), weak = () => end('trống') === 'CUT';
const SEED = [[-1.5, -0.75], [-0.75, -0.9], [0, -0.75], [0.75, -0.9], [1.5, -0.75], [-1.1, 0.1], [1.15, 0.1], [0.1, 0.05]], COUGH = ['kid', 'girl', 'boy2', 'kid', 'girl', 'boy2', 'girl', 'kid'];
const LEAVES = {
  key: 'lá', name: 'Lá Biết Nói',
  steps: ['', () => `Theo vệt lá rơi ra cổng đông, lấy lại ba giỏ lá (${count(...BASKETS)}/3)`, 'Tìm người mẹ chạy nạn tên Maud, trong rừng phía nam trại buôn lá'],
  ends: { BOILED: () => `${SICK() === 8 ? 'Tám' : 'Năm'} đứa trẻ ngồi dậy đòi ăn. Bài hát tắt trong nước sôi. Nimriel vẫn quét sân, áp từng chiếc lá lên tai rồi bỏ xuống.`, RETURNED: () => `Nimriel nghe con hát trọn bài. Ngoài bìa rừng có ${DEAD() === 4 ? 'bốn' : 'hai'} gò đất nhỏ.` },
  cast: [
    { id: 'nimriel', sheet: 'oriel', tint: [0.9, 0.93, 1], at: city(-21.4, 8), face: [0.3, 1], when: late, fresh: () => at('lá') === 0, goal: () => at('lá') === 0, act: (c) => sweep(c), say: () => (end('lá') === 'BOILED' ? ['...Không phải.', '...Cũng không phải.'] : ['Nhà Ilvaine, giỏ này. Nhà Theron, giỏ kia.', 'Đừng giẫm. Có người đang nói dở.']) },
    { id: 'maud', sheet: 'hanna', tint: [0.72, 0.68, 0.66], at: city(TENT[0] + 0.9, TENT[1] + 2), face: [-0.4, 1], still: true, when: late, goal: () => at('lá') === 2, act: (c) => maud(c), say: () => (end('lá') ? null : ['Nằm yên. Mẹ đang đun nước.', weak() ? 'Gạo thì để mai hẵng tính.' : 'Cháo chín rồi đây.']) },
    ...SEED.map(([x, z], i) => ({ id: `trẻ ho ${i + 1}`, sheet: COUGH[i], tint: [0.84, 0.82, 0.84], at: city(TENT[0] + x, TENT[1] + z), pose: 'lie', still: true, face: [0, 1], when: () => late() && i < SICK() - (end('lá') === 'RETURNED' ? DEAD() : 0) && end('lá') !== 'BOILED', act: (c) => c.say([KID, weak() ? '...' : 'Chú có bánh không?']) })),
    ...SEED.map(([x, z], i) => ({ id: `trẻ khoẻ ${i + 1}`, sheet: COUGH[i], at: city(TENT[0] + x * 1.5, TENT[1] + z + 1.6), when: () => end('lá') === 'BOILED' && i < SICK(), act: (c) => tell(c, KID, 'Nước lá ngọt lắm. Uống xong em mơ thấy ai hát.') })),
  ],
  things: [
    { id: 'dãy giỏ lá', piece: 'dãy giỏ lá', at: city(-18.8, 7), when: () => late() && end('lá') !== 'BOILED', solid: [[0, 0, 3.6, 0.6, 0.4]] }, { id: 'dãy giỏ trống', piece: 'dãy giỏ trống', at: city(-18.8, 7), when: () => end('lá') === 'BOILED', solid: [[0, 0, 3.6, 0.6, 0.4]] },
    ...[[-6, 25], [24, 3], [44, 2], [66, 1.6], [88, 1.6], [105, 10], [110, 28], [112, 42]].map(([x, z], i) => ({ id: `vệt lá ${i + 1}`, piece: 'vệt lá', at: city(x, z, { y: 0.02 }), when: () => at('lá') === 1, r: 1.6, tip: 0.5, text: 'Áp chiếc lá lên tai', act: (c) => c.say(['Chiếc lá', ['...con để phần mẹ cái cánh gà...', '...nhớ khép cửa chuồng dê nhé...', '...tôi không giận đâu. Tôi chỉ mệt...', '...ba cộng bốn là bảy, mẹ ạ...', '...cái áo ấy để lại cho em con...', '...đừng thắp đèn, tôi nhìn thấy rồi...', '...ai đấy? Ai đấy?...', '...hai, ba, bốn. Hết...'][i]]) })),
    { id: 'trại buôn lá', piece: 'trại buôn lá', at: city(...SHOP), when: late, solid: [[-3.8, -2.8, 2.3, 1.9, 1.5], [3.6, -3, 2.3, 1.9, 1.5], [0, -3.4, 2.1, 0.8, 0.7]] },
    ...[[-1.9, -2.2], [2, -2]].map(([x, z], i) => pick(BASKETS[i], { piece: 'giỏ lá', at: city(SHOP[0] + x, SHOP[1] + z, { y: 0.01 }), when: late, text: 'Lấy giỏ lá', toast: () => `Giỏ lá ${count(...BASKETS)}/3`, block: () => (beat('buôn lá') ? '' : 'Chưa đuổi được bọn buôn.'), line: () => (count(...BASKETS) === 2 ? ['Sổ buôn ghi: giỏ thứ ba mất đêm qua. Khách không có bò để đổi, tên Maud.', 'Dấu chân đất đi về phía nam.'] : ['Trong giỏ lao xao, như một căn phòng đông người.']), after: async (c) => { if (at('lá') === 1 && count(...BASKETS) === 2) { step('lá', 2); c.save(); } } })),
    { id: 'bạt Maud', piece: 'bạt Maud', at: city(...TENT), when: late }, { id: 'nồi lá', piece: 'nồi lá', at: city(TENT[0] - 0.4, TENT[1] + 2.6), when: () => late() && end('lá') !== 'RETURNED', solid: [[0, 0, 0.8, 0.7, 0.8]] },
    { id: 'bao gạo trại', piece: 'bao gạo trại', at: city(TENT[0] + 3, TENT[1] + 0.2), when: () => late() && !weak(), solid: [[0.2, 0, 1.2, 0.6, 0.8]] }, { id: 'bao gạo rỗng', piece: 'bao gạo rỗng', at: city(TENT[0] + 3, TENT[1] + 0.2, { y: 0.01 }), when: () => late() && weak() },
    { id: 'hai gò đất', piece: 'hai gò đất', at: city(TENT[0] - 5.4, TENT[1] + 0.4), when: () => end('lá') === 'RETURNED' && DEAD() === 2 }, { id: 'bốn gò đất', piece: 'bốn gò đất', at: city(TENT[0] - 5.8, TENT[1] + 0.4), when: () => end('lá') === 'RETURNED' && DEAD() === 4 },
  ],
  wilds: [{ id: 'buôn lá', at: (c) => c.city(...SHOP), when: late, r: 10, aggro: 9, foes: () => [['bandit', -2.6, 1.6], ['bandit', 2.8, 1.4], ['raider', 0, -0.9], ...(end('lợn') === 'KILLED' ? [['bandit', -4.4, 0.2], ['raider', 4.2, 0]] : [])].map(([k, x, z]) => [k, x, z, { display_name: k === 'raider' ? 'Chủ Buôn Lá' : 'Tay Buôn Lá' }]), clear: (c) => c.h._toast('Bọn buôn lá đã chịu thua') }],
};
const sweep = (c) => c.scene(async () => {
  const k = at('lá');
  if (end('lá')) return tell(c, NI, end('lá') === 'BOILED' ? 'Chiếc này không hát. Chiếc này cũng không. Để tôi quét nốt phía kia.' : 'Nó hát sai một chữ ở đoạn cuối. Hồi ấy tôi không sửa. May mà tôi không sửa.');
  if (k === 0) {
    if (count(...BASKETS) === 2) { await c.say([NI, 'Hai giỏ này cậu lấy ở đâu? Còn giỏ thứ ba?'], [NI, 'Giỏ thứ ba có chiếc lá của con gái tôi. Nó đang hát dở.'], [K, 'Một người tên Maud lấy. Phía nam trại buôn.']); if (await c.ask('Tôi đi tìm.', 'Hai giỏ là nhiều rồi.') === 0) { step('lá', 2); c.save(); } return; }
    await c.play(c.city(-21.4, 8), async (f) => { const n = f.take('nimriel'); put(f, n, 0, 0.4, 0.2, 1); f.kael(-2, 1.9, 1, -0.5); f.shot([0.5, 1, 0.5], { zoom: 0.74, look: 'silver' }); f.leaves(0.2, 3.4, 0.6, 12, 1.6); await c.wait(1.2); f.kneel(n); await c.wait(0.9); const v = f.prop('vệt lá', 0.3, 0.02, 1); await f.focus([0.2, 0.5, 0.8], 1, 0.44); await c.wait(1); f.drop(v); await f.nod(n); f.sfx('memory', 0.4); await c.wait(1.2); await c.say([NI, 'Ông này lúc nào cũng dặn khép cửa chuồng dê.']); f.kneel(n, false); f.face(n, -1, 0.4); await f.focus([0.2, 1, 0.5], 0.9, 0.62); await c.say([NI, 'Mỗi chiếc giữ giọng một người đã mất. Sáng nay tôi thiếu ba giỏ.'], [NI, 'Trong đó có con gái tôi. Nó hát dở một bài, tôi để dành, mỗi năm nghe một lần.']); });
    if (await c.ask('Lá rơi thành vệt kia kìa. Để tôi đi theo.', 'Lá thì năm sau lại rụng.') === 0) { step('lá', 1); c.save(); } return;
  }
  return tell(c, NI, k === 1 ? 'Lá rơi ra tới cổng đông. Cậu nhặt thì nhặt nhẹ tay.' : 'Còn một giỏ. Bài hát ở trong giỏ ấy.');
});
const maud = (c) => c.scene(async () => {
  if (end('lá')) return tell(c, MD, end('lá') === 'BOILED' ? 'Chúng nó đòi ăn suốt ngày. Cậu nghe mà xem, ồn không chịu được.' : 'Này cậu. Bài hát ấy có hay không?');
  if (at('lá') < 2) return tell(c, MD, 'Năm con bò đổi năm chiếc lá. Nhà tôi còn mỗi cái nồi.', 'Cậu đi đường cậu đi. Tôi có lấy gì của cậu đâu.');
  let i; const n = SICK();
  await c.play(c.city(...TENT), async (f) => {
    const m = f.take('maud'), p = f.extra('hanna', 0, 0, {}); p.hidden = true; put(f, m, 0.35, 2.3, -1, 0.3); f.kael(-1.9, 3.5, 1, -0.5); f.shot([0, 0.8, 0], { zoom: 0.92, look: 'dusk' }); for (let q = 0; q < 2; q++) { f.sfx('cloth', 0.6, 0.6); await c.wait(0.8); } await c.say([KID, weak() ? '...Mẹ.' : 'Mẹ ơi, nước sôi chưa?']); const v = f.prop('vệt lá', -0.05, 0.98, 2.6); await f.focus([0, 1, 2.4], 1.3, 0.46); f.puff(-0.4, 1, 2.6, [0.85, 0.88, 0.88], 5, 0.5); await c.wait(1);
    f.sfx('memory', 0.7, 1.15); f.riseMotes(0, 1.1, 2.6, '#c8fff0', 12, 0.3); await c.wait(1); await c.say(['Chiếc lá', '...trăng lên cành thứ bảy, mẹ nhớ đóng rèm...'], [K, 'Con bé đang hát dở.'], [MD, 'Tôi nghe rồi. Cả đêm qua tôi nghe.'], [MD, n === 8 ? 'Cái tàu dịch ấy cho chúng tôi lên bờ. Tám đứa. Cậu đếm lại đi.' : 'Năm đứa. Cậu đếm lại đi.']); await f.focus([-0.2, 0.9, 1.6], 0.9, 0.78);
    i = await c.ask('Thả vào đi.', 'Cái này của người ta. Đưa tôi.');
    if (i === 0) { await c.wait(0.7); f.sfx('memory', 0.7, 1.15); await f.focus([-0.35, 0.8, 2.6], 1, 0.36); await c.anim(1, (u) => { v.position.x = f.o.x - 0.05 - u * 0.35; v.position.y = f.ground(0, 2.6) + 0.98 - u * 0.25; }); f.drop(v); f.puff(-0.4, 1, 2.6, [0.8, 0.95, 0.9], 16, 0.9); f.sfx('cloth', 0.8, 0.5); await c.wait(2); }      // bài hát tắt giữa chừng
    else { await f.walk(m, -0.5 + 0.2, 3.3, 0.6); f.face(m, -1, 0.2); await c.wait(0.9); f.drop(v); f.sfx('paper', 0.6); await f.focus([-1, 1, 3.2], 0.9, 0.5); await c.wait(1.3); await f.kaelWalk(-4.6, 4.6, 1.1); f.face(m, 0, -1); await f.focus([0, 0.8, 1], 1.4, 0.8); f.kneel(m); await c.wait(1.6); }
  });
  if (i === 0) await go(c, c.city(...TENT), 7, async (f) => { for (const q of c.cast) if (/^trẻ ho/.test(q.id)) q.a.hidden = true; const m = f.take('maud'); put(f, m, 1, 2.1, -1, -0.2); f.kael(-3.8, 3.8, 1, -0.5); const l = SEED.slice(0, n).map(([x, z], q) => f.extra(COUGH[q], x, z, { dir: [0, 1], down: true })); f.shot([0, 0.8, 0.4], { zoom: 0.84, look: 'dawn', instant: true }); await c.wait(1); for (const a of l) { f.lie(a, false); f.kneel(a, true, { sfx: false }); await c.wait(0.25); } await c.say([KID, 'Mẹ ơi, đói.']); f.face(m, -0.6, -1); f.kneel(m); f.tremble(m, 1.6); await c.wait(2.2); });
  await go(c, c.city(-21.4, 8), i === 0 ? 8 : 18, async (f) => {
    const a = f.take('nimriel'); put(f, a, 0, 0.5, 0, 1); f.kael(-2.3, 2.2, 1, -0.6); f.shot([0.3, 1, 0.6], { zoom: 0.68, look: i ? 'dusk' : 'dawn', instant: true }); f.leaves(0.2, 3, 0.7, 10, 1.6); await c.wait(1);
    if (i === 0) for (let q = 0; q < 2; q++) { f.kneel(a); await c.wait(0.8); await f.nod(a); await c.wait(0.8); f.kneel(a, false); await c.wait(0.5); await f.walk(a, 0.9 * (q + 1), 0.6, 0.6); f.face(a, 0, 1); } else { await f.nod(a); f.sfx('memory', 0.9, 1.15); f.riseMotes(0.1, 1.2, 0.8, '#c8fff0', 16, 0.5); await f.focus([0, 1.2, 0.5], 1.3, 0.42); await c.say(['Chiếc lá', '...trăng lên cành thứ bảy, mẹ nhớ đóng rèm. Gió qua thì thôi, đừng gọi tên em.']); await c.wait(1.4); f.kneel(a); await c.wait(1.8); } });
  if (i) await go(c, c.city(TENT[0], TENT[1]), 7, async (f) => { const m = f.take('maud'); put(f, m, -4.4, 1.5, -0.4, -1); f.kael(-2.2, 2.5, -1, -0.4); f.prop(DEAD() === 4 ? 'bốn gò đất' : 'hai gò đất', -5.4, 0, 0.4); for (const q of c.cast) { const d = /^trẻ ho (\d)/.exec(q.id); if (d && +d[1] > SICK() - DEAD()) q.a.hidden = true; } f.shot([-4, 0.9, 1], { zoom: 0.72, look: 'dawn', instant: true }); await c.wait(1.8); f.face(m, 1, 0.5); await c.say([MD, 'Này cậu.'], [MD, 'Bài hát ấy có hay không?']); await c.wait(1.8); });
  close(c, 'lá', i ? 'RETURNED' : 'BOILED', 'Lá Biết Nói', 40);
});

// ============================================================ 10. Màu Của Mẹ
const CART = [5, 165], GRAVE = [-8, 149], DYES = ['rễ chàm', 'hoa chuông', 'mũi tên'], EIR = [0.86, 1, 0.92], NER = [1.08, 1.1, 1.2];
const COLOUR = {
  key: 'màu', name: 'Màu Của Mẹ',
  steps: ['', 'Mang gói màu xanh tới tiệm lụa của bà Nerwen, phía tây nam quảng trường Sylvalen. Đừng nói của ai', () => (count(...DYES) < 3 ? `Tìm rễ chàm bên suối phía đông quảng trường, hoa chuông ở Thềm Trăng, và mũi tên cắm lá khô ở xe của Eiran (${count(...DYES)}/3)` : 'Mang ba thứ về tiệm lụa cho bà Nerwen'), 'Chiều xuống, ra cổng nam Sylvalen gặp bà Nerwen'],
  ends: { TOLD: 'Bà Nerwen bước ra khỏi cổng, lần đầu sau mười bảy năm. Tay bà dừng lại trước hai vành tai bị cắt. Sáng hôm sau chiếc xe không còn ở đó.', HIDDEN: 'Tấm vải phủ lên một ngôi mộ trống trong tầm mắt Eiran. Năm sau bà vẫn mua màu, vẫn trả gấp ba.' },
  cast: [
    { id: 'eiran xe', sheet: 'walker', tint: EIR, at: city(CART[0] - 1.9, CART[1] + 0.8), face: [-0.3, -1], when: () => late() && end('màu') !== 'TOLD', fresh: () => at('màu') === 0, goal: () => at('màu') === 0 || (at('màu') === 2 && !has('mũi tên')), act: (c) => dyer(c), say: () => (end('màu') ? ['Màu chàm phải nhìn lúc trời âm u mới đúng.'] : ['Lính trên vọng lâu hôm nay bắn kém. Chắc gió.', 'Một tầm tên. Ta đo rồi.']) },
    { id: 'nerwen', sheet: 'oriel', tint: NER, zone: 'elf_silk', at: [0.6, -2.05], r: 3.2, face: [0, 1], still: true, when: () => at('màu') !== 3, goal: () => at('màu') === 1 || (at('màu') === 2 && count(...DYES) === 3), act: (c) => silk(c) },
    { id: 'nerwen cổng', sheet: 'oriel', tint: NER, at: city(1.4, 128.4), face: [0, 1], still: true, when: () => at('màu') === 3, goal: () => true, act: (c) => gate(c), say: () => 'Ai lại dựng xe ở chỗ ấy nhỉ?' },
  ],
  things: [
    { id: 'xe thuốc nhuộm', piece: 'xe thuốc nhuộm', at: city(...CART), when: () => late() && end('màu') !== 'TOLD', solid: [[0, 0, 2.5, 1.5, 1.2]] },
    { id: 'tên trên xe', piece: 'mũi tên cắm lá', at: city(CART[0] - 1.25, CART[1] + 0.1, { y: 0.72 }), when: () => late() && !has('mũi tên') && end('màu') !== 'TOLD' },
    { id: 'vết bánh xe', piece: 'vết bánh xe', at: city(...CART, { y: 0.01 }), when: () => end('màu') === 'TOLD', goal: false, r: 2.6, tip: 0.7, text: 'Nhìn vết bánh xe', act: (c) => c.say([K, 'Đi trong đêm. Không đi về phía làng nào cả.']) },
    door('elf_silk', -25.6, 25.6, 'Vào tiệm lụa', early), exit('elf_silk', 0, 3.1),
    pick('rễ chàm', { piece: 'rễ chàm', at: city(59.4, 22.6, { y: 0.01 }), when: late, text: 'Nhổ rễ chàm', toast: 'Nhặt được: Rễ chàm', line: ['Nhựa dính tay, rửa ở suối cũng không đi.'] }),
    pick('hoa chuông', { piece: 'hoa chuông hái', at: city(-15.4, -65.2, { y: 0.01 }), when: late, text: 'Hái hoa chuông', toast: 'Nhặt được: Hoa chuông', line: ['Chạm vào thì nó tắt. Buông ra lại sáng.'] }),
    { id: 'mộ phủ vải', piece: 'mộ phủ vải', at: city(...GRAVE), when: () => end('màu') === 'HIDDEN' && end('bóng') !== 'RAISE', solid: [[0, 0.3, 1.1, 1.9, 0.7]], goal: false, r: 2.4, tip: 1.3, text: 'Nhìn ngôi mộ', act: (c) => c.say([K, 'Một chiếc lá khắc trên bia. Bên dưới không có ai.']) },
    { id: 'mộ trơn', piece: 'mộ trơn', at: city(...GRAVE), when: () => end('màu') === 'HIDDEN' && end('bóng') === 'RAISE', solid: [[0, 0.3, 1.1, 1.9, 0.7]], goal: false, r: 2.4, tip: 1.3, text: 'Nhìn ngôi mộ', act: (c) => c.say([K, 'Một hòn đá trơn. Ithil không cầm đục được nữa.']) },
  ],
};
const dyer = (c) => c.scene(async () => {
  const k = at('màu');
  if (end('màu')) return tell(c, EI, 'Màu có bị phai không?', 'Người ta phủ nó ngoài nắng. Chàm thì sợ nắng.');
  if (k === 0) { await c.say([EI, 'Ta dựng xe ở đây. Gần hơn một bước là họ bắn, xa hơn thì không ai mua.'], [EI, 'Cầm gói này vào tiệm lụa giúp ta. Bà chủ tên Nerwen. Đừng nói của ai.']); if (await c.ask('Đưa đây.', 'Tự cậu mang vào.') === 0) { step('màu', 1); c.save(); c.h._toast('Nhận được: Gói màu xanh'); } return; }
  if (k === 2 && !has('mũi tên')) {
    await c.play(c.city(CART[0] - 1.9, CART[1] + 0.8), async (f) => { const e = f.take('eiran xe'); put(f, e, -0.3, 0.1, 1, -0.3); f.kael(-1.5, 1.4, 1, -0.7); f.shot([0.1, 1, 0], { zoom: 0.6 }); await c.say([K, 'Bà ấy cần một mũi tên cắm lá khô.']); await c.wait(0.8); f.face(e, 1, -0.5); await f.focus([0.7, 1.15, -0.6], 1.1, 0.38); await c.wait(1.6); f.sfx('woodSlam', 0.3, 1.6); await f.focus([-0.3, 1, 0.3], 0.9, 0.5); f.face(e, -1, 0.5); await c.wait(0.6); await c.say([EI, 'Năm ngoái có người cắm nó lên cửa lều ta. Ta treo đây cho nhớ.'], ...(chose('pip') === 'PAID' ? [[EI, 'Lần này đừng nhờ ta nhận gì nữa.']] : [[EI, 'Cầm đi. Ta không hỏi để làm gì.']])); await c.wait(0.5); });
    got('mũi tên'); c.save(); c.h._toast('Nhận được: Mũi tên cắm lá khô'); return;
  }
  return tell(c, EI, k === 1 ? 'Bà ấy có mở ra ngửi thì cứ để bà ấy ngửi.' : 'Bà ấy... có hỏi gì không?');
});
const silk = (c) => c.scene(async () => {
  const k = at('màu');
  if (k === 0) return tell(c, NE, 'Con người mua lụa thì hiếm. Cậu xem đi, sờ cũng được, nhưng rửa tay đã.');
  if (end('màu')) return tell(c, NE, end('màu') === 'TOLD' ? 'Ta đã định chạm vào nó. Ta thề là ta đã định.' : 'Mùa sau cậu có gặp người bán rong ấy thì nhắn giúp: ta mua hết.');
  if (k === 1) {
    await c.play('elf_silk', async (f) => { const n = f.take('nerwen'); put(f, n, 0.6, -2.05, 0, 1); f.kael(0.5, 0.3, 0, -1); const g = f.prop('gói màu', 0.6, 0.85, -1.15); f.shot([0.5, 1, -1], { zoom: 0.72, instant: true }); await c.wait(1); await c.say([NE, 'Gói này của ai?'], [K, 'Người ta nhờ tôi đưa.']); f.sfx('paper', 0.6); f.drop(g); f.prop('gói màu mở', 0.6, 0.85, -1.15); await f.focus([0.6, 0.95, -1.2], 1, 0.36); await c.wait(1.4); await f.nod(n); await c.wait(0.5); await f.focus([0.6, 1.05, -1.9], 0.9, 0.46); f.tremble(n, 1); await c.wait(1); f.kneel(n); await c.wait(1.2); await c.say([NE, 'Mười bảy năm nay năm nào ta cũng mua màu này, trả gấp ba. Người mang tới mỗi năm một khác.'], [NE, 'Chỉ một người biết pha. Con gái ta.']); await c.wait(0.8); f.kneel(n, false); await f.focus([0.5, 1, -1.2], 0.9, 0.62);
      await c.say([NE, 'Ta muốn nhuộm một tấm vải cho nó. Rễ chàm bên suối. Hoa chuông ở Thềm Trăng.'], [NE, 'Và một mũi tên cắm lá khô. Năm ngoái ta sai người mang đi doạ một gã bán rong. Nó không đáng bị dùng như thế.']); });
    step('màu', 2); c.save(); if (count('rễ chàm', 'hoa chuông')) await c.say([K, 'Mấy thứ này tôi nhặt được một ít rồi.']); return;
  }
  if (count(...DYES) < 3) return tell(c, NE, has('mũi tên') ? 'Còn thiếu. Chum nước ta đã đun sẵn.' : 'Mũi tên ấy chắc gã bán rong vứt đi rồi. Cậu cứ hỏi thử.');
  await c.play('elf_silk', async (f) => { const n = f.take('nerwen'); put(f, n, 2.7, 0, 1, -0.5); f.kael(1.2, 1.4, 1, -0.7); f.shot([3, 1, -0.3], { zoom: 0.6, look: 'dusk', instant: true }); for (let q = 0; q < 3; q++) { f.sfx('cloth', 0.5, 0.7); f.puff(3.6, 0.9, -0.6, [0.35, 0.5, 0.75], 6, 0.5); await c.wait(0.7); } await c.wait(0.4); await f.dark(() => { put(f, n, -2.9, 1.3, 0, -1); f.kneel(n, true, { sfx: false }); f.prop('vải liệm', -2.9, 0.62, 0.35); f.kael(-0.9, 1.9, -1, -0.5); f.shot([-2.6, 0.9, 0.5], { zoom: 0.52, instant: true }); }); await c.wait(1.8); await c.say([K, 'Vải cho ai?'], [NE, 'Vải liệm. Nó mất mười bảy năm rồi mà chưa ai phủ cho nó cái gì.'], [NE, 'Hôm trước có người bảo ta nó còn để lại một thứ gì đó. Nói tới đấy thì người ta im.']); await c.wait(0.9); await c.say([NE, 'Chiều nay ta ra cổng nam. Ở đó nhìn được xa.']); });
  step('màu', 3); c.save();
});
const gate = (c) => c.scene(async () => {
  let i; if (!c.show && c.h._minutes < 17 * 60 && await c.ask('Chờ tới chiều.', 'Lát nữa tôi quay lại.') !== 0) return;
  await go(c, c.city(1.4, 133.6), 17.6, async (f) => {
    const n = f.take('nerwen cổng'), q = f.prop('vải liệm', 0.1, 0.85, 0.55); q.scale.setScalar(0.7); put(f, n, 0, 0, 0, 1); f.kael(-1.7, 1.1, 1, -0.3); f.shot([0, 1, 0.4], { zoom: 0.7, look: 'dusk', instant: true }); await c.wait(1.2); c.who('eiran xe').hidden = false; f.peep(false); await f.focus([2.6, 1, 29], 3, 1.1); await c.wait(1.6); await f.focus([-0.4, 1, 0.5], 2, 0.6); f.peep(true); await c.say([NE, 'Cái xe kia dựng đúng một tầm tên. Người trên ấy biết rõ chỗ này lắm.']); f.face(n, -1, 0.5); await c.say([NE, 'Cậu này. Ai pha màu ấy?']);
    i = await c.ask('Cháu ngoại bà. Người ngồi trên xe kia.', 'Một người bán rong. Tôi không hỏi tên.'); f.face(n, 0, 1);
    if (i === 0) { f.tremble(n, 1); await c.wait(1.2); f.drop(q); await f.walk(n, 0.3, 4.4, 0.8); await c.wait(0.3); } else { await c.wait(1); await f.nod(n); await c.say([NE, 'Ừ. Năm sau ta lại mua.']); await c.wait(0.8); }
  });
  if (i === 0) await go(c, c.city(CART[0] - 2.4, CART[1] + 1.2), 18, async (f) => {
    const e = f.take('eiran xe'), n = f.extra('oriel', -5.4, -3.4, { tint: NER, dir: [1, 0.5] }); c.who('nerwen cổng').hidden = true; put(f, e, 0.4, 0, -1, -0.3); f.kael(-5.6, 2.6, 1, -0.5); f.shot([-0.9, 1, 0], { zoom: 0.84, look: 'dusk', instant: true }); await c.wait(0.8); await f.walk(n, -0.75, -0.05, 0.75); f.face(n, 1, 0.1); await f.focus([-0.2, 1.1, 0], 1.2, 0.46); await c.wait(1); await c.say([NE, 'Con có đôi mắt của mẹ con.']); await f.walk(n, -0.35, -0.02, 0.3); await f.focus([0.1, 1.3, 0], 0.9, 0.34); f.sfx('cloth', 0.5); await c.wait(0.9); f.face(n, 0.7, 0.7); await c.wait(0.28); f.face(n, 1, 0); await c.wait(0.9); f.face(e, 1, 0.3); await c.wait(1.4); await f.focus([0, 1, 0], 1, 0.6); await c.say([EI, 'Xe còn hàng. Bà mua gì không?']); await c.wait(1.2);      // tay bà dừng lại, chỉ một chớp mắt
    await f.dark(() => { e.hidden = true; n.hidden = true; for (const q of ['xe thuốc nhuộm', 'tên trên xe']) { const t = c.thing(q); if (t.m) t.m.visible = false; } f.prop('vết bánh xe', 2.4, 0.01, -1.2); const a = f.extra('oriel', -1.6, 0, { tint: NER, dir: [1, -0.4] }); f.prop('vải liệm', -1, 0.02, 0.5); void a; f.look('dawn', true); f.shot([0.6, 0.9, -0.4], { zoom: 0.84, instant: true }); }); await c.wait(2.8); });
  else await go(c, c.city(GRAVE[0], GRAVE[1] + 1), 18.4, async (f) => {
    const n = f.extra('oriel', -0.9, 1.4, { tint: NER, dir: [0.6, -0.8], kneel: true }), g = end('bóng') === 'RAISE' ? 'mộ trơn' : 'mộ phủ vải'; c.who('nerwen cổng').hidden = true; f.prop(g, 0, 0, -1); f.kael(-3.4, 3, 1, -0.6); f.shot([0, 0.8, -0.1], { zoom: 0.72, look: 'dusk', instant: true }); await c.wait(1.6); await f.nod(n); await c.wait(0.9); await f.focus([2, 1, 0.8], 1.3, 0.8); const e = f.extra('walker', 7, 3.6, { tint: EIR, dir: [-1, -0.3] }); await f.walk(e, 3.9, 1.7, 0.9); f.face(e, -1, -0.4); await c.wait(1.6); f.kneel(n, false); await f.walk(n, -2.6, -6, 1); n.hidden = true; await f.kaelWalk(2.6, 2.5, 1.2); f.turn(1, -0.3); f.face(e, -1, 0.3); await f.focus([2.4, 1, 1.6], 1, 0.6); await c.say([EI, 'Màu có bị phai không?']); await c.wait(2); });
  close(c, 'màu', i ? 'HIDDEN' : 'TOLD', 'Màu Của Mẹ', 50);
});
export const LATE = [GRAIN, SILVERWOOD, SLEEVE, LEAVES, COLOUR];
export const lateRun = { hạt: torch, trống: (c) => c.scene(() => choose7(c)), cung: aim, lá: maud, màu: gate, 'hạt đêm': (c) => c.scene(() => follow(c)), 'hạt bánh': (c) => c.scene(() => bake(c)), 'trống ấm': warm, 'trống mog': mog, 'cung đêm': (c) => c.scene(() => range(c)), 'lá quét': sweep, 'màu gói': silk, 'màu tên': dyer };

