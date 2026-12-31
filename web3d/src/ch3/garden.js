// Chuỗi nhiệm vụ phụ của Chương 3 "Vườn Tên" (docs/chapter3/04.Chuong-3.md): ba nhiệm vụ nối nhau quanh một cái cây không chịu lớn.
// cây: Cây Không Chịu Lớn, tên: Mười Hai Mũi Tên, vườn: Những Người Không Có Cây. Mỗi lựa chọn đều có người phải trả giá.
import { SaveManager as S } from '../ch1/saveManager.js';
import { model } from '../ch2/rooms.js';
import { dist } from '../map/actor.js';
import { AT, SQ3, ends3, g, s, sat, stage } from './quest.js';

const K = 'Kael', IL = 'Ilvaine', FA = 'Faelar', WIFE = 'Berta', WREN = 'Bé Wren', TH = 'Đội trưởng Theron', { sin, cos } = Math;
export const GARDEN = { x: 133, z: -757 }, POST = { x: 155, z: -905 }, WEAVER = { x: 182, z: -626 };
const at = (p, dx, dz, more) => () => ({ x: p.x + dx, z: p.z + dz, ...more });
const step = (k, n) => { S.set_stage(SQ3[k], n); S.set_quest(SQ3[k], n >= 4 ? 'COMPLETED' : 'ACTIVE'); }, open = () => stage() >= AT.thành, past = (k, o) => ends3(k) === o;
const close = (c, k, o, name) => { S.set_flag(`sq03_${SQ3[k].slice(6, 8)}_outcome`, o); step(k, 4); c.save(); c.h._toast(`Hoàn thành: ${name}`); };
const home = () => !past('cây', 'BROUGHT_BACK') && !(sat('cây') === 3 && g('faelar') === 'BACK');

// ------------------------------------------------------------ đồ vật
const sprout = (k, x, z, h, leaf = '#cfe3e0', bark = '#aebdbd') => { k.bar(bark, [x, 0, z], [x + h * 0.05, h, z], 0.03 + h * 0.016, { top: 0.014 }); for (let i = 0; i < 5; i++) { const a = i * 2.4, y = h * (0.45 + i * 0.12); k.bar(bark, [x, y, z], [x + cos(a) * h * 0.2, y + h * 0.13, z + sin(a) * h * 0.2], 0.014, { n: 4 }); k.lump(leaf, x + cos(a) * h * 0.22, y + h * 0.16, z + sin(a) * h * 0.22, h * 0.15, h * 0.1, h * 0.15, { rough: 0.3, seed: i + Math.round(x * 7) }); } };
const slab = (k, x, z, ry = 0) => k.box('rock', x, 0, z, 0.34, 0.3, 0.1, { ry, t: 0.85 });
const YARD = model((k) => {      // vòng đá thấp, mười một cái cây bạc cao thấp khác nhau, mỗi cây một phiến tên
  for (let i = 0; i < 26; i++) { const a = 0.35 + (i / 26) * 5.98 - Math.PI / 2 * -1; k.lump('boulder', cos(a) * 5, 0.02, sin(a) * 4.4, 0.3, 0.2, 0.26, { rough: 0.5, seed: i, t: 0.8 }); }
  [[-3.6, -1.2, 2], [-2.5, -2.7, 2.6], [-1.1, -3.3, 1.7], [0.4, -3.1, 2.9], [1.9, -2.9, 2.2], [3.2, -2, 1.8], [3.9, -0.5, 2.5], [-4, 0.5, 1.4], [-2.2, -1.1, 1.8], [2.2, -1.1, 1.5], [0.9, -1.6, 2.1]].forEach(([x, z, h], i) => { sprout(k, x, z, h, i % 2 ? '#cfe3e0' : '#bcd8d2'); slab(k, x, z + 0.42, sin(i * 3) * 0.2); });
});
const FEEBLE = model((k) => { k.lump('soil', 0, 0, 0.1, 0.95, 0.2, 0.75, { n: 2, rough: 0.2, t: 0.8 }); sprout(k, 0, 0, 0.95, '#9a8f6a', '#8d8a78'); slab(k, 0, 0.5); k.lathe('#6b5230', 0.8, 0.1, 0.4, [[0.13, 0], [0.17, 0.26], [0.15, 0.26]], { n: 10 }); });
const PIT = model((k) => { k.lump('soil', 0, 0, 0.1, 0.95, 0.2, 0.75, { n: 2, rough: 0.2, t: 0.8 }); k.lump('#2b2118', 0, 0.18, 0, 0.42, 0.05, 0.34, { n: 1 }); k.lump('soil', 0.4, 0.02, 0.2, 0.26, 0.14, 0.2, { rough: 0.4 }); });
const TWELVE = model((k) => { k.lump('soil', 0, 0, 0.35, 3.2, 0.2, 0.95, { n: 2, rough: 0.2, t: 0.8 }); for (let i = 0; i < 12; i++) sprout(k, -2.75 + i * 0.5, (i % 2) * 0.7, 0.55 + (i % 3) * 0.12, '#e4f3f0', '#c9d6d6'); });
const TORN = model((k) => { k.lump('soil', 0, 0, 0.35, 3.2, 0.2, 0.95, { n: 2, rough: 0.2, t: 0.8 }); for (let i = 0; i < 12; i++) { const x = -2.75 + i * 0.5, z = (i % 2) * 0.7; if (i % 4 === 1) { k.bar('#8d8a78', [x, 0.05, z], [x + 0.5, 0.08, z + 0.2], 0.03); k.lump('#6e6a55', x + 0.5, 0.06, z + 0.2, 0.12, 0.05, 0.1); } else sprout(k, x, z, 0.7 + (i % 3) * 0.14, '#e4f3f0', '#c9d6d6'); } });
const TOWER = model((k) => {      // chốt gác bỏ hoang: sàn gỗ trên bốn cột, một góc đã sập, sợi dây cắt dở
  for (const [x, z, h] of [[-1.3, -1.1, 3.2], [1.3, -1.1, 3.2], [-1.3, 1, 3.2], [1.3, 1, 1.3]]) k.box('log', x, 0, z, 0.24, h, 0.24, { t: 0.62 });
  k.box('plank', -0.2, 2.5, -0.2, 2.6, 0.12, 2.2, { grain: 1, t: 0.6, rz: -0.06 }); k.bar('log', [1.3, 1.2, 1], [2.6, 0.1, 1.8], 0.1); k.bar('log', [-1.3, 0.4, -1.1], [1.3, 2.2, -1.1], 0.06); k.gable('thatch', -0.3, 3.2, -0.2, 2.9, 2.6, 0.9, { t: 0.55 });
  k.bar('#a58d5e', [0.3, 2.5, 1], [0.34, 1.1, 1.06], 0.025, { n: 5 }); k.box('plank', 2, 0.02, 1.2, 1.3, 0.06, 0.3, { grain: 1, t: 0.55, ry: 0.4 });
});
const arrow = (k, x, z, i) => { k.bar('#a98a5a', [x, 0.1, z], [x + sin(i * 2.1) * 0.12, 0.78, z + cos(i * 1.7) * 0.1], 0.016, { n: 5 }); k.box('#8fc0a0', x + sin(i * 2.1) * 0.12, 0.7, z + cos(i * 1.7) * 0.1, 0.09, 0.15, 0.02, { ry: i }); };
const MOUND = (n) => model((k) => { k.lump('soil', 0, 0, 0, 2.5, 0.28, 1.15, { n: 2, rough: 0.25, t: 0.75 }); for (let i = 0; i < 9; i++) k.lump('#3c5230', cos(i * 2.4) * 1.9, 0.12, sin(i * 2.4) * 0.8, 0.34, 0.09, 0.26, { seed: i, rough: 0.3 }); for (let i = 0; i < n; i++) arrow(k, -2 + i * 0.36, (i % 2 ? 0.28 : -0.24), i); k.bar('#7a5a2c', [1.7, 0.14, 1.05], [1.95, 0.14, 1.15], 0.05); k.lump('#7a5a2c', 1.75, 0.2, 1.05, 0.06, 0.09, 0.06); });
const NEST = model((k) => {      // chòi của người đan giỏ
  k.box('rock', 0, 0, 0, 4.4, 0.14, 3.4, { t: 0.7 }); k.box('plank', 0, 0.14, -0.2, 3.7, 2.1, 2.5, { grain: 1, t: 0.85 }); k.gable('thatch', 0, 2.2, -0.2, 4.7, 3.7, 1.5, { t: 0.95 }); k.box('doorwood', 0.6, 0.14, 1.08, 0.9, 1.75, 0.1); k.box('#7fae9a', -0.95, 0.95, 1.07, 0.8, 0.7, 0.04);
  [[2.6, 1.5, 0.3], [3.2, 1.2, 0.36], [2.9, 2.1, 0.24], [-2.7, 1.4, 0.32]].forEach(([x, z, r], i) => { k.lathe(['#b58a4a', '#a0763a', '#c9a05c'][i % 3], x, 0, z, [[r * 0.75, 0], [r, r * 0.7], [r * 0.9, r * 1.2], [r * 0.8, r * 1.2]], { n: 10 }); }); for (let i = 0; i < 7; i++) k.bar('#a89058', [-2.4 - (i % 3) * 0.12, 0, -0.6 + i * 0.09], [-2.2, 1.5, -0.5 + i * 0.06], 0.02, { n: 4 });
});
const QUIVER = model((k) => { k.bar('#5a4630', [-0.42, 0.1, 0], [0.22, 0.12, 0], 0.09); k.bar('#8fc0a0', [-0.2, 0.11, 0], [-0.12, 0.112, 0], 0.096); for (let i = 0; i < 12; i++) { const y = 0.07 + (i % 4) * 0.03, z = -0.045 + Math.floor(i / 4) * 0.045, e = 0.42 + (i % 3) * 0.05; k.bar('#a98a5a', [0.1, y, z], [e, y + 0.02, z * 1.4], 0.009, { n: 4 }); k.box('#8fc0a0', e - 0.03, y, z * 1.4, 0.09, 0.04, 0.012); } });
const TRACKS = model((k) => { for (let i = 0; i < 11; i++) k.lump('#2b2118', (i % 2 ? 0.13 : -0.13) + i * 0.09, 0.01, i * 0.72, 0.075, 0.025, 0.15, { n: 1, seed: i }); });
export const GARDEN_PIECE = { 'dấu giày': TRACKS, 'bao tên cũ': QUIVER, 'vườn tên': YARD, 'cây còi': FEEBLE, 'hố cây': PIT, 'mười hai cây': TWELVE, 'mười hai cây gãy': TORN, 'chốt gác': TOWER, 'gò tên': MOUND(12), 'gò trống': MOUND(0), 'chòi đan giỏ': NEST };

// ------------------------------------------------------------ người và vật
export const GARDEN_CAST = [
  { id: 'ilvaine', sheet: 'oriel', tint: [0.8, 0.86, 0.96], at: at(GARDEN, 1.2, 1.5), face: [-1, -0.4], when: open, fresh: () => sat('cây') === 0, goal: () => [0, 3].includes(sat('cây')) || (sat('cây') >= 4 && sat('tên') === 0) || (sat('tên') >= 4 && [0, 2].includes(sat('vườn'))), act: (c) => ilvaine(c), say: () => sat('vườn') >= 4 ? null : ['Uống đi. Uống đi con.', 'Cây bên cạnh đã cao bằng mái nhà rồi đấy.'] },
  { id: 'faelar', sheet: 'faelar', at: at(WEAVER, 1.2, 3), face: [0, 1], when: () => open() && sat('cây') >= 2 && home(), goal: () => sat('cây') === 2, act: (c) => weaver(c), say: () => ['Mây phải ngâm qua đêm mới dẻo.', 'Wren, đừng ra xa quá.'] },
  { id: 'berta', sheet: 'hanna', tint: [0.94, 0.9, 0.86], at: at(WEAVER, -1.4, 2.6), when: () => open() && sat('cây') >= 2, act: (c) => c.say([WIFE, home() ? 'Giỏ thì mười đồng. Còn chuyện hỏi đường thì tôi không biết đường nào hết.' : 'Đêm nào nó cũng để cửa. Anh ấy đi rồi thì cửa để làm gì.']) },
  { id: 'wren', sheet: 'girl', scale: 0.72, tint: [0.96, 1, 0.92], at: at(WEAVER, 3, 3.4), when: () => open() && sat('cây') >= 2, act: (c) => c.say([WREN, home() ? 'Tai con dài hơn tai mẹ này. Bố bảo tại con hay nghe lén.' : 'Bố con đi tưới cây cho bà. Chú có thấy bố con không?']) },
  { id: 'theron', sheet: 'aelion', tint: [0.72, 0.78, 0.92], scale: 1.05, at: (c) => c.city(-30, 30), when: () => open() && !g('theron'), goal: () => sat('tên') === 1, act: (c) => theron(c), say: () => past('tên', 'KEPT_QUIET') ? 'Đứng thẳng lên. Hai mươi năm nay ta chưa mất một người nào.' : 'Kéo dây tới tai. Đừng nhìn mặt, nhìn vai.' },
];
export const GARDEN_THINGS = [
  { id: 'vườn tên', piece: 'vườn tên', at: at(GARDEN, 0, 0), when: () => true },
  { id: 'cây còi', piece: 'cây còi', at: at(GARDEN, 0, 0.6), when: () => !past('cây', 'BROUGHT_BACK') },
  { id: 'hố cây', piece: 'hố cây', at: at(GARDEN, 0, 0.6), when: () => past('cây', 'BROUGHT_BACK') },
  { id: 'cây mới trong vườn', piece: 'mười hai cây', at: at(GARDEN, 0, 2.7), when: () => past('vườn', 'IN_GARDEN') && !g('torn') },
  { id: 'cây gãy trong vườn', piece: 'mười hai cây gãy', at: at(GARDEN, 0, 2.7), when: () => past('vườn', 'IN_GARDEN') && !!g('torn') },
  { id: 'chốt gác', piece: 'chốt gác', at: at(POST, -4.4, -2.4), solid: [[-1.3, -1.1, 0.4, 0.4, 3], [1.3, -1.1, 0.4, 0.4, 3], [-1.3, 1, 0.4, 0.4, 3], [1.3, 1, 0.4, 0.4, 1.3]], when: () => true },
  { id: 'gò tên', piece: 'gò tên', at: at(POST, 0, 0), show: () => sat('vườn') < 2, when: () => (sat('cây') === 1 && !!g('postClear')) || (sat('vườn') === 1), r: 3.4, tip: 1.3, text: () => sat('vườn') === 1 ? 'Đọc mười hai cái tên' : 'Gạt lớp rêu trên gò đất', act: (c) => (sat('vườn') === 1 ? rise(c) : mound(c)) },
  { id: 'gò trống', piece: 'gò trống', at: at(POST, 0, 0), when: () => sat('vườn') >= 2 },
  { id: 'cây ở chốt gác', piece: 'mười hai cây', at: at(POST, 0, -0.35), when: () => past('vườn', 'AT_POST') },
  { id: 'chòi đan giỏ', piece: 'chòi đan giỏ', at: at(WEAVER, 0, 0), solid: [[0, -0.2, 3.9, 2.7, 2.2]], when: () => true },
];
export const GARDEN_NAMES = { ilvaine: 'Ilvaine (Vườn Tên)', faelar: 'Faelar', berta: 'Berta', wren: 'Bé Wren', theron: 'Đội trưởng Theron' };

/** Chốt gác bỏ hoang có quái làm tổ: đến gần thì đánh. */
export function gardenTick(c, pos, dt, out) {
  if (S.has_item('item_name_leaf')) {      // lá bạc của Ilvaine: đứng yên hai giây thì vết thương khép dần
    const l = c.rest ??= { x: 0, z: 0, t: 0 }, h = c.h; if (Math.abs(l.x - pos.x) + Math.abs(l.z - pos.z) > 0.02) Object.assign(l, { x: pos.x, z: pos.z, t: 0 }); else if ((l.t += dt) > 2 && h._p_hp < h._p_max_hp) { h._p_hp = Math.min(h._p_max_hp, h._p_hp + dt); h._sync_hud(); }
  }
  if (!out || c.live || c.fighting || c.ch.gallery) return;
  if (sat('cây') === 1 && !g('postClear') && dist(POST, pos) < 13) c.scene(async () => {
    const { x, z } = POST; await c.say([K, 'Có thứ gì ở dưới sàn chốt gác.']);
    if (await c.waves([[['goblin', x - 6, z - 4], ['goblin', x + 6, z - 3], ['goblin', x - 2, z - 8]], [['orc', x + 2, z - 9], ['goblin_bow', x - 8, z - 5]]], POST, 36)) { s('postClear', 1); c.save(); }
  });
  // cây trồng cạnh người Elf: hôm sau quay lại thì có kẻ đã bẻ
  if (past('vườn', 'IN_GARDEN') && !g('torn') && dist(GARDEN, pos) > 90) s('torn', 1);
}

// ------------------------------------------------------------ 1. Cây Không Chịu Lớn
async function ilvaine(c) {
  if (c.live) return; const a = sat('cây'), b = sat('tên'), v = sat('vườn');
  if (a === 0) return c.scene(async () => {
    await c.film.play(GARDEN, async (f) => { const il = f.take('ilvaine'); f.kael(2.4, 3.2, -0.6, -1); f.face(il, -1, -0.5); f.view([-3.6, 3, 7.4], [0.3, 1.2, -1.4]); await f.pan([-2, 1.5, 4], [0.3, 0.6, 0.6], 3.4); f.puff(0.1, 0.4, 0.8, [0.5, 0.7, 0.9], 6, 0.6); c.sfx('hiss', -26, 1.7); await c.wait(1.2); await f.pan([-1.2, 1, 2.6], [0.05, 0.55, 0.5], 1.8); await c.wait(0.8); });      // giữa những cây cao có một cây chưa tới đầu gối
    await c.say([IL, 'Hai mươi năm ta tưới nó. Mười một cây kia trồng sau, cây nào cũng cao hơn ta rồi.'], [IL, 'Cây chỉ lớn khi người dưới tên ấy đã chết thật. Con trai ta gác ở Chốt Cũ phía bắc. Đi xem hộ ta. Ta không dám.']);
    if (await c.ask('Tôi sẽ lên đó xem.', 'Có những chuyện không nên biết đâu, bà ạ.') === 0) { step('cây', 1); c.save(); }
  });
  if (a < 3) return c.say([IL, a === 1 ? 'Chốt Cũ ở phía bắc vườn này. Người ta bỏ nó từ mùa đông ấy.' : 'Ngươi tìm được gì rồi phải không? Đừng nói. Đi cho hết đã.']);
  if (a === 3) return g('faelar') === 'BACK' ? comeHome(c) : buried(c);
  if (b === 0) return c.scene(async () => {
    await c.say([K, 'Ở chốt gác có mười hai mũi tên cắm trên một cái gò. Lông xanh.'], [IL, 'Lông xanh là tên của Theron. Cả thành này tập bắn với ông ấy. Bây giờ ông ấy đang dạy lũ trẻ ở phía tây thành.'], [IL, 'Mười hai người. Vườn ta không có tên nào của họ cả.']);
    if (await c.ask('Để tôi mang một mũi tới hỏi ông ta.', 'Tôi cần nghỉ đã.') === 0) { step('tên', 1); c.save(); }
  });
  if (b < 4) return c.say([IL, 'Theron dạy bắn ở phía tây thành. Ông ấy thích đứng chỗ nắng.']);
  if (v === 0) return c.scene(async () => {
    await c.say([IL, 'Mười hai cái tên. Ngươi đọc cho họ nghe đi, ngay trên gò ấy, lúc đêm xuống. Không ai gọi thì họ không biết đường mà đi.']);
    if (await c.ask('Đêm nay tôi sẽ đọc.', 'Để khi khác.') === 0) { step('vườn', 1); c.save(); }
  });
  if (v === 1) return c.say([IL, 'Đọc chậm thôi. Hai mươi năm rồi không ai gọi họ.']);
  if (v === 2) return plant(c);
  return c.say([IL, past('vườn', 'IN_GARDEN') ? 'Người ta thôi chào ta rồi. Ba cây bị bẻ. Ta trồng lại, họ lại bẻ.' : 'Ta mới lên chốt gác về. Cây ở đó lớn nhanh lắm. Chẳng có ai tới thăm, trừ ta.']);
}
const mound = (c) => c.scene(async () => {
  await c.film.play(POST, async (f) => {
    f.kael(1.6, 2.4, -0.4, -1); f.view([4.4, 3, 6.6], [0, 0.6, -0.6]); await c.wait(0.8); f.puff(0.4, 0.4, 0.6, [0.3, 0.42, 0.24], 12, 1.2); c.sfx('hiss', -16, 0.9); await c.wait(0.7);
    f.view([-2.9, 0.9, 1.9], [-2, 0.5, 0]); await f.pan([2.4, 0.9, 1.9], [1.9, 0.5, 0], 5);      // máy trôi dọc mười hai mũi tên, tới chiếc giày trẻ con
    await c.wait(1.2); await c.say([K, 'Mười hai.']);
    f.view([-3, 1.6, 2.6], [-4.1, 1.9, -1.4]); await c.wait(1.8); f.view([-2.2, 1.7, 4.4], [-3.2, 0.3, 1.2]); const bag = f.prop('bao tên cũ', -3.6, 0.05, 1.5, 0.3); f.kael(-2.2, 1.2, -1, 0.3); await f.pan([-3.4, 1, 2.9], [-3.5, 0.15, 1.4], 1.6); await c.wait(0.8); f.drop(bag); const held = f.prop('bao tên cũ', -2.45, 0.72, 1.5, 0.15); f.view([-3.4, 1.6, 4.4], [-2.3, 0.95, 1.2]); f.turn(-0.4, 1); c.sfx('clang', -22, 1.6); await c.say([K, 'Bao tên này còn nguyên mười hai mũi. "Faelar".']);      // sợi dây cắt dở, bao tên chưa bắn mũi nào
    f.drop(held); f.prop('dấu giày', -2.9, 0.02, 1.8); f.turn(0.2, 1); f.view([-5, 2.4, -2.4], [-1.8, 0.6, 5]); await f.pan([-4.2, 3, -0.6], [-1, 0.6, 12], 3);
  });
  await c.say([K, 'Cậu ta không bắn. Cậu ta bỏ chạy về phía nam.']); step('cây', 2); c.save();
});
const weaver = (c) => c.scene(async () => {
  if (sat('cây') !== 2) { await c.say([FA, home() && sat('cây') >= 4 ? 'Bà vẫn tưới nó à? ...Đừng kể nữa.' : 'Giỏ còn ướt, mai hãy tới.']); return; }
  await c.film.play(WEAVER, async (f) => {
    const fa = f.take('faelar'), w = f.take('wren'), be = f.take('berta'), P = (a, x, z) => { a.x = f.o.x + x; a.z = f.o.z + z; }; P(w, 2.3, 3.2); P(fa, 1.3, 2.7); f.face(fa, 1, 0.4); f.face(w, -1, -0.2); f.kael(2.2, 6.6, -0.3, -1);
    f.view([4.6, 2.2, 6.4], [1.6, 0.8, 2.8]); await c.wait(1.6); f.view([-0.4, 1.9, 8.2], [1.4, 0.7, 3.4]); f.prop('bao tên cũ', 0.5, 0.05, 4.4, 0.3); c.sfx('clang', -16, 1.4); await c.wait(0.9); f.face(fa, 0, 1); await c.wait(1);      // Kael ném bao tên xuống đất
    f.view([4.4, 1.8, 6.6], [1.6, 0.85, 3.2]); await f.walk(fa, 1.9, 3.8, 2.6); f.face(fa, -0.3, 1); f.face(be, 1, 0.5); await c.wait(0.8);      // anh ta bước lên đứng che con bé
    await c.say([FA, 'Wren, vào nhà với mẹ.']); f.walk(w, 0.4, 1.9, 1.6); await c.wait(1.1);
    await c.say([FA, 'Họ bảo bắn. Có đứa còn thấp hơn con bé bây giờ.'], [FA, 'Tôi treo cung lên rồi tụt dây xuống. Tôi nghe đủ mười hai tiếng.']); f.view([1, 1.5, 6], [1.9, 1.2, 3.8]); await c.wait(1);
  });
  const i = await c.ask('Mẹ anh vẫn tưới cây cho anh. Về gặp bà đi.', 'Tôi chưa từng tới đây.');
  if (i === 0) {
    s('faelar', 'BACK');
    await c.film.play(WEAVER, async (f) => { const fa = f.take('faelar'), w = f.take('wren'); w.x = f.o.x + 0.6; w.z = f.o.z + 2; f.kael(3.4, 5, -1, -0.3); fa.x = f.o.x + 1.9; fa.z = f.o.z + 3.8; f.view([4, 2.2, 8.6], [1, 0.9, 2.6]); f.face(fa, -0.6, -1); await c.wait(1.6); f.walk(fa, 0.4, 13, 1.3); await c.wait(1.6); await f.walk(w, 0.9, 4.4, 1.7); f.face(w, 0, 1); await c.wait(1.4); await f.pan([1.8, 1.3, 2.4], [0.7, 0.8, 12], 2.6); await c.wait(1); });
  } else { s('faelar', 'DEAD'); await c.say([FA, 'Cầm lấy cái này. Nói với bà... Không. Đừng nói gì.']); S.give_item('item_faelar_tag'); }
  step('cây', 3); c.save();
});
const comeHome = (c) => c.scene(async () => {
  await c.film.play(GARDEN, async (f) => {
    const il = f.take('ilvaine'); f.kael(3.2, 3.6, -1, -0.4); const fa = f.extra('faelar', -1.2, 11, { dir: [0, -1] }), g1 = f.extra('aelion', -2.6, 13.5, { tint: [0.9, 0.9, 1.05], dir: [0, -1] }), g2 = f.extra('aelion', -0.2, 13.5, { tint: [0.9, 0.9, 1.05], dir: [0, -1] });
    f.face(il, -1, -0.4); f.view([3.6, 2.6, 7.6], [-0.2, 0.9, 1.6]); await f.walk(fa, -0.9, 3.6, 1.2); f.face(il, -1, 0.9); await c.wait(1.4); c.sfx('clang', -14, 0.9); await c.wait(0.5); await f.walk(il, -0.2, 2.7, 0.9);
    f.view([1.9, 1.6, 5.6], [-0.5, 1.1, 2.9]); await c.wait(0.7); c.sfx('clang', -8, 2.6); f.face(fa, -1, 0.3); c.h._shake(0.05, 0.15); await c.wait(1.2); f.face(fa, 0.6, -0.8); f.kneel(fa); await f.walk(il, -0.62, 3.1, 0.6); await c.wait(2.2);      // bà tát, rồi ôm
    f.walk(g1, -2.4, 5.4, 1.5); await f.walk(g2, 0.2, 5.6, 1.5); await c.say(['Lính tuần rừng', 'Bà Ilvaine. Luật là luật.']); f.kneel(fa, false); await c.wait(0.6); f.walk(fa, -1.1, 14, 1.1); f.walk(g1, -2.3, 14.4, 1.1); await f.walk(g2, 0.1, 14.4, 1.1);
    f.view([1.7, 1.3, 3.2], [0, 0.4, 0.6]); await f.walk(il, 1.15, 1.1, 1); f.kneel(il); c.sfx('hiss', -8, 0.5); f.puff(0, 0.3, 0.6, [0.4, 0.3, 0.2], 14, 1); await c.wait(1.6); f.kneel(il, false); await c.say([IL, 'Người sống thì không cần cây.']);
  });
  close(c, 'cây', 'BROUGHT_BACK', 'Cây Không Chịu Lớn'); c.gold(60);
});
const buried = (c) => c.scene(async () => {
  await c.film.play(GARDEN, async (f) => {
    const il = f.take('ilvaine'); f.kael(-1, 2.6, 0.5, -1); f.face(il, -1, 0.4); f.view([2.9, 2, 5.6], [0, 0.8, 1]); await c.say([K, 'Anh ấy chết rồi. Ở chốt gác.']); await c.wait(0.8); c.sfx('clang', -20, 2); f.prop('thư', -0.2, 0.05, 1.3); await c.wait(1);
    f.view([-0.2, 1, 3.4], [-0.9, 0.15, 2.5]); await c.wait(1.8); f.view([2, 1.6, 4.4], [0.6, 1.1, 1.2]); await c.say([IL, 'Đế giày ngươi dính vụn mây. Trên chốt gác thì ai đan giỏ?']); f.turn(-1, 0.2); await c.wait(1.8);      // bà nhìn xuống đôi giày của Kael
    await c.say([IL, '...Ừ. Nó chết rồi.']); await f.walk(il, 1.45, 1.1, 0.8); f.face(il, -1, -0.3); f.puff(0.1, 0.4, 0.8, [0.5, 0.7, 0.9], 8, 0.6); c.sfx('hiss', -24, 1.7); await f.pan([1.6, 1.1, 3.4], [0.1, 0.45, 0.6], 2.6); await c.wait(1.2);      // và lại tưới cái cây
  });
  S.take_item('item_faelar_tag'); close(c, 'cây', 'LEFT_DEAD', 'Cây Không Chịu Lớn'); c.gold(30);
});

// ------------------------------------------------------------ 2. Mười Hai Mũi Tên
const theron = (c) => c.scene(async () => {
  if (sat('tên') !== 1) { await c.say([TH, sat('tên') >= 4 ? 'Ngươi hứa rồi. Ta nhớ mặt những người hứa.' : 'Đứng ngoài vạch. Tên không phân biệt tai tròn hay tai nhọn đâu.']); return; }
  const p = { x: c.who('theron').x, z: c.who('theron').z };
  await c.film.play(p, async (f) => {
    const th = f.take('theron'), kids = [[2.6, -0.4], [3.4, 0.7], [2.9, 1.8]].map(([x, z], i) => f.extra(i % 2 ? 'oriel' : 'aelion', x, z, { scale: 0.62, tint: [1, 1.02, 0.9], dir: [-1, 0] })); f.kael(-2.7, 1.9, 1, -0.6); f.face(th, 1, 0.3); f.view([0.6, 2, 6.4], [0.7, 0.9, 0.4]); await c.wait(1.2);
    c.sfx('clang', -16, 1.8); const m = f.prop('tên giương', -0.75, 1.05, 1.2, 0.9); m.scale.setScalar(0.8); f.face(th, -0.6, 1); f.view([-2.2, 1.6, 4], [-0.2, 1.1, 0.5]); await c.wait(1.7); f.view([1.2, 1.5, 2.9], [0, 1.2, 0]); await c.wait(1); f.drop(m); c.sfx('clang', -6, 2.9); await c.wait(0.8);      // ông bẻ gãy mũi tên
    for (const a of kids) f.face(a, 1, 0); await c.say([TH, 'Nghỉ. Về nhà hết đi.']); for (const [i, a] of kids.entries()) f.walk(a, 11, i * 1.2 - 1, 2.6); await c.wait(1.8);
    await c.say([TH, 'Mùa đông ấy trong kho còn lúa cho chín mươi ngày. Ta đếm hai lần.'], [TH, 'Ta nhặt cái này trong túi của một đứa. Tên họ ở trong đó. Đêm nào ta cũng đọc.']); f.prop('thư', 0.42, 0.95, 0.5); f.view([0.9, 1.4, 2.4], [0.3, 1, 0.2]); await c.wait(1.6);
  });
  const i = await c.ask('Vậy thì đêm nay ông đọc to lên, trước mặt họ.', 'Đưa danh sách đây. Tôi sẽ không nói với ai.');
  if (i === 0) { await c.say([TH, '...Ừ. Nặng quá rồi.']); await c.walk('theron', p.x + 9, p.z + 2, 1.5); s('theron', 'GRAVE'); } else await c.say([TH, 'Ngươi là người tốt. Người tốt như ngươi thì thành này đầy.']);
  S.give_item('item_twelve_names'); close(c, 'tên', i ? 'KEPT_QUIET' : 'MADE_TO_READ', 'Mười Hai Mũi Tên');
});

// ------------------------------------------------------------ 3. Những Người Không Có Cây
const rise = (c) => c.scene(async () => {
  const { x, z } = POST, here = g('theron') === 'GRAVE'; let th;
  if (!c.h._is_night) { if (await c.ask('Ngồi đây chờ trời tối.', 'Đêm hãy quay lại.') !== 0) return; await c.black(() => c.h._set_clock(22.5 * 60)); }
  await c.film.play(POST, async (f) => {
    const L = [[-1.6, 0.6], [0.2, 0.9], [1.7, 0.5], [-0.7, -0.5], [1, -0.6]]; f.kael(2.3, 3, -0.6, -1); f.prop('đèn dầu', 0.5, 0.02, 2.3); f.lamp(0.5, 1.1, 2.6, 2.6, 9); f.lamp(0, 2.6, -2.5, 1.4, 10, [0.5, 0.72, 1]); if (here) { th = f.extra('aelion', -1.2, 2.7, { tint: [0.72, 0.78, 0.92], scale: 1.05, dir: [0.3, -1] }); f.prop('thư', -0.9, 0.95, 2.4); } else f.prop('thư', 1.4, 0.95, 2.9);
    f.view([3.4, 2.2, 7.6], [0, 0.8, 0.8]); await f.pan([1.8, 1.5, 5.6], [0, 0.6, 0.6], 3); await c.say([here ? TH : K, 'Anselm. Greta. Greta con. Tobin.']); c.sfx('hiss', -20, 0.7); f.puff(-1.4, 0.3, 0.3, [0.5, 0.9, 1], 8, 1); await c.wait(0.8);
    await c.say([here ? TH : K, 'Hai anh em nhà Orrin. Bà Maud. Sela. Peg.']); c.h._shake(0.05, 1); for (const [a, b] of L) { f.puff(a, 0.3, b, [0.35, 0.28, 0.2], 10, 1.2); c.sfx('hiss', -14, 0.5); await c.wait(0.3); }
    const dead = L.map(([a, b], i) => { const q = f.extra('thrall', a, b, { tint: [0.72, 0.72, 0.9], dir: [0, 1] }); q.lift = -1.3; return q; }); await c.anim(2.2, (u) => dead.forEach((q) => { q.lift = -1.3 * (1 - u); })); await c.wait(0.6);
    if (here) {      // Theron buông cung, bước vào giữa họ
      await c.say([TH, 'Đừng rút kiếm vì ta.']); const bow = f.prop('tên giương', -1.4, 0.05, 3.2, 1.2); bow.rotation.z = Math.PI / 2; c.sfx('clang', -12, 0.9); f.kneel(th); for (const q of dead) f.walk(q, -1.2 + (q.x - f.o.x) * 0.3, 2 + (q.z - f.o.z) * 0.2, 1.1); await f.pan([2.4, 3.2, 7.2], [-0.8, 0.5, 1.8], 1.8);
      f.flash([0, 0, 0], 0.9, 0.9); c.sfx('hiss', -4, 0.4); c.sfx('clang', -8, 0.4); await c.wait(0.5); f.lie(th); s('theron', 'DEAD'); await c.wait(1.2);
    } else { f.view([3.4, 1.7, 5], [1.4, 1, 2.6]); f.turn(-0.3, -1); await c.wait(1); }
  });
  if (!await c.waves([[['thrall', x - 3, z - 1], ['thrall', x + 3, z - 1], ['thrall', x, z - 3], ['thrall', x - 1, z + 4]], [['thrall', x - 5, z], ['thrall', x + 5, z], ['thrall', x - 3, z - 5], ['thrall', x + 3, z - 5]], [['thrall', x - 4, z + 3], ['thrall', x + 4, z + 3], ['thrall', x - 1, z - 6], ['thrall', x + 1, z - 6]]], POST, 34)) { if (here) s('theron', 'GRAVE'); return; }
  await c.film.play(POST, async (f) => {
    f.kael(1.2, 3, -0.2, -1); if (here) f.extra('aelion', -1.4, 2.2, { tint: [0.72, 0.78, 0.92], down: true }); f.lamp(0.5, 1.1, 2.6, 2.4, 9); f.lamp(0, 2.2, -1.5, 1.6, 10, [0.6, 0.85, 1]); f.view([0.4, 1.8, 6.4], [0, 0.6, 0]); await c.wait(1); await c.say([K, 'Wendel. Aldous. Đứa bé chưa có tên.']);
    for (let i = 0; i < 12; i++) { f.puff(-2 + i * 0.36, 0.5, i % 2 ? 0.28 : -0.24, [0.9, 1.2, 1.1], 5, 0.7); f.leaves(-2 + i * 0.36, 1, 0, 1, 0.3); c.sfx('clang', -26, 1.8 + i * 0.08); await c.wait(0.24); } step('vườn', 2); await f.pan([0.2, 4.4, 8], [0, 0.5, -1], 3);      // từng mũi tên tan thành lá bạc
  });
  S.take_item('item_twelve_names'); S.give_item('item_silver_seeds'); step('vườn', 2); c.save();
});
const plant = (c) => c.scene(async () => {
  await c.say([IL, 'Mười hai hạt. Vậy là họ nghe thấy rồi.'], [IL, 'Trong vườn chỉ còn đúng một luống. Ta để dành nó cho những người sẽ chết ở cây cầu phía bắc.']);
  const i = await c.ask('Trồng họ ở đây, cạnh người của bà.', 'Trồng ở chốt gác, chỗ họ đang nằm.');
  if (i === 0) await c.film.play(GARDEN, async (f) => {
    const il = f.take('ilvaine'); f.kael(-2.8, 3.8, 1, -0.4); il.x = f.o.x + 3; il.z = f.o.z + 2.4; f.face(il, -1, 0.2); f.view([0.6, 2.6, 7.8], [0, 0.4, 2.4]); f.kneel(il); for (let k = 0; k < 6; k++) { f.puff(-2.5 + k, 0.1, 2.9, [0.4, 0.3, 0.2], 5, 0.5); c.sfx('hiss', -24, 1.2); await c.wait(0.28); }
    const m = f.prop('mười hai cây', 0, 0, 2.7); m.scale.set(1, 0.02, 1); await c.anim(2.6, (u) => m.scale.set(1, 0.02 + 0.98 * u * (2 - u), 1)); f.kneel(il, false);
    const l = [['oriel', -5.4, 7.6], ['aelion', -4.2, 8.4], ['maelor', 5.4, 7.8], ['aelion', 4.2, 8.6]].map(([q, a, b]) => f.extra(q, a, b, { dir: [-a, -b] })); f.view([0.4, 2.2, -1.6], [0, 1, 7]); await c.wait(2); await f.walk(l[1], -2.6, 5, 1.3); await c.say(['Người Elf', 'Con ta nằm hàng đầu. Bên cạnh nó là ai đây?']); for (const a of l) f.walk(a, (a.x - f.o.x) * 1.6, 15, 1.4); f.face(il, 0, 1); await c.wait(2.4);      // họ quay lưng bỏ đi, từng người một
  });
  else {
    const p = c.h._player.position, q = { x: p.x, z: p.z }; await c.carry(POST.x + 2.6, POST.z + 3.2, null, true);
    await c.film.play(POST, async (f) => {
      const il = f.extra('oriel', -1.4, 2.3, { tint: [0.8, 0.86, 0.96], dir: [0.5, -1] }); f.kael(1.8, 2.8, -0.6, -1); f.view([2.4, 2.6, 7.6], [0, 0.5, 0]); f.kneel(il); for (let k = 0; k < 6; k++) { f.puff(-2.4 + k * 0.9, 0.3, 0, [0.4, 0.3, 0.2], 5, 0.5); c.sfx('hiss', -24, 1.2); await c.wait(0.28); }
      const m = f.prop('mười hai cây', 0, 0.12, -0.35); m.scale.set(1, 0.02, 1); await c.anim(2.6, (u) => m.scale.set(1, 0.02 + 0.98 * u * (2 - u), 1)); f.kneel(il, false); f.leaves(0, 1.4, 0.4, 10, 2); await c.wait(1); await c.say([IL, 'Đường lên đây xa quá. Sẽ không ai tới đâu, trừ ta.']); await f.pan([0.4, 7, 13], [0, 0.4, 0], 4);
    });
    await c.carry(q.x, q.z, null, true);
  }
  S.take_item('item_silver_seeds'); close(c, 'vườn', i ? 'AT_POST' : 'IN_GARDEN', 'Những Người Không Có Cây'); c.gold(150); S.give_item('item_name_leaf');
});
/** Cho trang xem lại cảnh (gallery.js). */
export const gardenClip = { ilvaine, mound, weaver, theron, rise, plant, to: step };
