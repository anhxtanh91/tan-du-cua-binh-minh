// Gom mười chuỗi nhiệm vụ phụ của Chương 3 cho chapter3.js: người, đồ vật, quái có sẵn, phòng, nhật ký, cảnh xem lại.
import { SaveManager as S } from '../../ch1/saveManager.js';
import { sheetOf } from '../../map/actor.js';
import { MOBS } from '../../map/mobs.js';
import { AT, ROWS3, choose, g, to } from '../quest.js';
import { CITY, cityRun } from './city.js';
import { CHAIN, DONE, Wilds, at, count, day, end, got, step, val } from './kit.js';
import { LATE, NEXT, lateRun } from './late.js';
import { PIECEC } from './props.js';
import { DOORS_C, ROOMSC } from './rooms.js';

export const CHAINS = [...CITY, ...LATE], all = (k) => CHAINS.flatMap((q) => q[k] ?? []);
export { DOORS_C, PIECEC, ROOMSC };
export const CAST_C = all('cast'), THINGS_C = all('things'), WILDS_C = all('wilds');
export const SHEETS_C = [...new Set([...CAST_C.map((q) => sheetOf(q.sheet)), 'girl', 'ghost', 'boar', 'spider', 'golem'])];
const many = (n, id, name) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${id} ${i + 1}`, `${name} ${i + 1}`]));
export const NAMES_C = {
  'gác đài': 'Lính gác đài Aelion', ithil: 'Thợ đá Ithil', 'bóng tượng': 'Bóng ba người', 'bãi đá cũ': 'Bãi đá cũ', 'đài đổ': 'Đài Aelion đã đổ', 'hoa dưới chân tượng': 'Hoa dưới chân tượng',
  lirael: 'Cô chủ quán Lirael', 'aldwin_trẻ': 'Aldwin trẻ', 'bàn trà': 'Bàn trà ngoài quán', 'tơ nhện': 'Tơ ở cửa hang nhện', thalion: 'Người học việc Thalion', 'maelor cổng': 'Maelor ở cổng bắc', 'máng nước': 'Máng nước sau thư viện', 'lò hội đồng': 'Lò sưởi hội đồng', 'tổ chim': 'Tổ chim Đền Trăng', 'lá bạc tháo ra': 'Lá bạc bỏ lại',
  haleth: 'Người dò dấu Haleth', 'haleth_rừng': 'Haleth bên con lợn già', 'trẻ vẽ lợn': 'Đứa trẻ vẽ lợn', 'hàng cây gãy': 'Hàng cây gãy', 'dấu chân vòng': 'Vòng dấu chân', 'lợn già quỵ': 'Con lợn già quỵ', 'vách vẽ lợn': 'Vách vẽ con lợn', 'vách đã cạo': 'Vách đã cạo', 'nhà sập': 'Căn nhà sập',
  oswald: 'Oswald, người hỏi đường', 'oswald_xóm': 'Oswald ở đầu xóm', 'oswald_hiên': 'Oswald ngoài hiên', hedda: 'Bà Hedda', 'cây táo': 'Cây táo của Oswald', 'ghế bà cụ': 'Ghế của bà Hedda', 'vũng sương': 'Vũng sương cuối', 'sương mỏng': 'Sương còn sót', 'bó hoa khô': 'Bó hoa khô',
  joss: 'Thợ xay Joss', greta: 'Chị Greta', 'greta đêm': 'Greta ban đêm', 'greta tro': 'Greta giữa tro', 'trẻ ngủ': 'Đứa trẻ hàng xóm ngủ', 'trẻ dậy': 'Đứa trẻ hàng xóm', 'ruộng hạt đen': 'Thửa ruộng hạt đen', 'cánh cối gãy': 'Cánh cối gãy', 'đuốc đồng': 'Đuốc ở đầu ruộng', 'ruộng tro': 'Ruộng đã cháy', ...many(4, 'người mộng', 'Người đi trong ngủ'), ...many(3, 'ruộng tro', 'Ruộng bên cạnh đã cháy'),
  mog: 'Mog, tên orc đánh trống', 'cây ấm': 'Cây bạc còn ấm', 'rừng bạc': 'Rừng bạc', 'rừng hoa': 'Rừng bạc ra hoa', 'rừng đen': 'Rừng bạc héo đen', 'gốc nhốt Mog': 'Gốc cây nhốt Mog', 'trống trận': 'Trống trận', 'Mog thành cây': 'Mog đã thành cây', 'gốc cây non': 'Gốc cây bạc non',
  'lioren sân': 'Lioren ở sân tập', 'taniel sân': 'Taniel ở bãi bắn', 'miriel sân': 'Miriel ở bãi bắn', 'taniel trại': 'Taniel ở trại goblin', 'miriel trại': 'Miriel ở trại goblin', 'goblin nhỏ': 'Con goblin nhỏ', faron: 'Faron mang cơm', 'trại goblin': 'Trại goblin cưỡi sói', 'lửa trại goblin': 'Lửa trại goblin', 'gốc cây đổ': 'Gốc cây đổ', ...many(3, 'tên rơi', 'Tên rơi ở bãi bắn'), ...many(3, 'mũi tên dọc đường', 'Tên rơi dọc đường'),
  nimriel: 'Người quét lá Nimriel', maud: 'Maud', 'dãy giỏ lá': 'Giỏ lá theo nhà', 'dãy giỏ trống': 'Giỏ lá bỏ trống', 'trại buôn lá': 'Trại buôn lá', 'bạt Maud': 'Lều bạt của Maud', 'nồi lá': 'Nồi của Maud', 'bao gạo trại': 'Gạo của Maud', 'bao gạo rỗng': 'Bao gạo rỗng', 'hai gò đất': 'Hai gò đất', 'bốn gò đất': 'Bốn gò đất', ...many(8, 'vệt lá', 'Vệt lá rơi'), ...many(8, 'trẻ ho', 'Đứa trẻ ốm'), ...many(8, 'trẻ khoẻ', 'Đứa trẻ đã khỏi'),
  'eiran xe': 'Eiran ở cổng nam', 'nerwen cổng': 'Bà Nerwen ở cổng nam', 'xe thuốc nhuộm': 'Xe thuốc nhuộm của Eiran', 'tên trên xe': 'Mũi tên trên xe', 'vết bánh xe': 'Vết bánh xe', 'mộ phủ vải': 'Ngôi mộ phủ vải', 'mộ trơn': 'Ngôi mộ không khắc',
};
const WILD_NAMES = { golem: 'Golem canh bãi đá', 'lợn già': 'Con Lợn Già', 'sương': 'Người đi lạc trong sương', 'lợn điên': 'Bầy lợn hoá điên', 'toán orc': 'Toán orc mang rìu', 'trại sói': 'Goblin cưỡi sói', 'buôn lá': 'Bọn buôn lá' };
/** Quái có sẵn hiện trong F2. */
export const wildSpots = (c) => WILDS_C.filter((q) => !q.zone).map((q) => { const p = q.at(c), k = MOBS[(typeof q.foes === 'function' ? q.foes(c) : q.foes)[0][0]]; return { id: `ch3/quái/${q.id}`, name: WILD_NAMES[q.id] ?? q.id, sheet: k.sheet, tint: k.tint, x: p.x, z: p.z, note: 'Chương 3, quái có sẵn' }; });
/** Mọi thứ làm đổi cảnh ngoài trời. */
export const signC = (c) => [...Object.keys(CHAIN).map((k) => `${at(k)}${end(k)}`), Object.keys(g('có', {}) ?? {}).length, +!!c.h._is_night, +!!c.chains?.ash].join();
/** Ra khỏi phòng id thì đứng ở đâu, tên vùng hiện lên là gì. */
export const doorC = (c, id) => { const d = DOORS_C[id]; return d && (Array.isArray(d) ? c.city(...d) : { ...d }); };
export const outName = { elf_tea: 'Sylvalen', elf_silk: 'Sylvalen', elf_spider: 'Rừng Blackmist', elf_mill: 'Làng Lúa Vàng' };

/** Lời dân Sylvalen nhặt từ việc của các chuỗi. */
export function rumours() {
  const r = {}, add = (k, ...t) => (r[k] ??= []).push(...t);
  if (end('bóng') === 'RAISE') add('dân', 'Hôm kéo dây tôi cũng có mặt. Dây đứt một lần.'), add('quý', 'Đá thì tạc lại được. Thợ tạc thì không.'); if (end('bóng') === 'SMOOTH') add('nàng', 'Hoa dưới chân Aelion sao cứ đặt lệch một bên?');
  if (end('trà') === 'TIED') add('nàng', 'Quán trà đổi chủ à? Anh kia trẻ quá.'); if (end('trà') === 'BURNED') add('dân', 'Cô Lirael gọi tôi là Aldwin. Tôi cứ ừ.');
  if (end('sách') === 'HANG') add('tuần', 'Ta đọc rồi. Ta ước gì mình không biết chữ.'), add('quý', 'Gỡ xuống thì ai cũng thấy chỗ trống.'); if (end('sách') === 'SCRAPED') add('dân', 'Con tôi ngủ mà tay cứ gõ. Ba tiếng.');
  if (end('lợn') === 'KILLED') add('tuần', 'Rừng phía đông không có con chim nào.'); if (end('lợn') === 'PULLED') add('tuần', 'Nhà sập thì dựng lại. Người thì thôi.');
  if (end('đường') === 'SENT') add('dân', 'Có chàng trai cầm bó hoa khô hỏi tôi lối về xóm.'); if (end('trống') === 'ROOTED') add('nàng', 'Rừng bạc ngoài cổng bắc ra hoa. Không con chim nào đậu.'); if (end('trống') === 'CUT') add('quý', 'Ba mươi bảy tên. Ai cho chúng đi?');
  if (end('cung') === 'SHOT') add('tuần', 'Tay bắn giỏi nhất đội. Chẳng ai rủ đi uống được.'); if (end('cung') === 'LOWERED') add('tuần', 'Faron gác thay ca người khác.'); if (end('lá') === 'BOILED') add('dân', 'Bà Nimriel nhặt lá rồi lại bỏ xuống.'); if (end('màu') === 'TOLD') add('nàng', 'Tiệm lụa không còn màu xanh ấy nữa.');
  return r;
}

// ------------------------------------------------------------ nhật ký
ROWS3.push(() => [
  ...CHAINS.filter((q) => at(q.key)).map((q) => { const n = at(q.key), over = n >= DONE, t = over ? q.ends[end(q.key)] : q.steps[n]; return [q.name, 'Nhiệm vụ phụ · Chương 3', over, typeof t === 'function' ? t() : t]; }),
  ...(count('mẩu lợn', 'mẩu sương', 'mẩu trống') === 3 ? [['Kẻ chỉ đường', 'Ghi chép · Chương 3', false, 'Hắn không lạc ở đây. Hắn từng sống ở đây.']] : []),
]);

// ------------------------------------------------------------ mỗi khung hình
const STING = 12, PARTS = ['rừng bạc', 'gốc nhốt Mog'];
/** Việc nhỏ của các chuỗi: quái có sẵn, dáng nằm và quỳ của người ngoài cảnh phim, pho tượng đổ, ruộng cháy, vết đen trên tay Kael. */
export class ChainTick {
  constructor(c) { this.c = c; this.wilds = new Wilds(c, WILDS_C); this.ash = false; }
  update(dt, pos, out, room) {
    const { c } = this; this.wilds.update(pos, out, room);
    if (!c.live) { if (out) { this.stone(end('bóng') !== 'RAISE'); this.wheat(end('hạt') !== 'BURNED'); } this.ache(); }
  }
  /** Người nằm, người quỳ ngoài cảnh phim; cảnh phim đang cầm ai thì thôi. */
  pose() { for (const q of this.c.cast) if (q.pose && q.on && !q.acting) { q.a.lift = q.lift ?? 0; if (q.a.pose !== q.pose) q.a.setPose(q.pose, { loop: true, speed: q.pose === 'lie' ? 4.5 : 9 }); } else if (q.lift && q.on && !q.acting) q.a.lift = q.lift; }
  /** Đài Aelion còn hay đã bị kéo đổ. Chỉ đổi cái đang hiện, không đụng vào bản đồ. */
  stone(on) {
    const t = this.c.ch.towns.list.find((q) => q.id === 'sylvalen' && q.ready), l = t?.loose; if (!l || (on && !l.ch3gone) || (!on && l.ch3gone)) return;
    l.index(); const it = [...l.keys.values()].find((q) => q.id === 'đài aelion'); if (!it) return; l.ch3gone = !on; const o = it.rec; if (!on) l.ch3home = o.now ?? { x: o.x, z: o.z, ry: o.ry, s: o.s, dy: 0 }; l.move(it, { ...l.ch3home, off: !on });
  }
  /** Lúa của ba thửa cạnh ruộng hạt đen. */
  wheat(on) { if (this.ash && on) return; for (const o of this.c.ch.map.objects) if (o.p === 'xây:ruộng lúa rộng' && o.obj && o.obj.visible !== on && NEXT.some(([x, z]) => Math.hypot(o.x - x, o.z - z) < 1)) { o.obj.visible = on; o.ch3off = !on; } if (!on) { const f = this.c.thing('ruộng hạt đen'); if (f.m) f.m.visible = false; } }
  /** Trong cảnh phim rừng bạc đổi dáng ngay; name rỗng thì trả lại. */
  grove(name) { this.wood?.removeFromParent(); this.wood = null; for (const k of PARTS) { const t = this.c.thing(k); if (t.m) t.m.visible = !name; } if (!name) return; const t = this.c.thing('rừng bạc'), m = this.wood = PIECEC[name](); m.position.set(t.x, t.y ?? 0, t.z); this.c.root.add(m); }
  /** Mảnh Hắc Thiết tan vào tay: máu tối đa bớt một ít cho tới khi ngủ đủ ba đêm. */
  sting() { got('gai', day(this.c) + 3); this.c.rot(6); }
  ache() { const { h } = this.c, on = val('gai', -1) > day(this.c); if (on === !!this.cut) return; this.cut = on; h._p_max_hp = on ? h._p_max_hp - STING : Math.min(100, h._p_max_hp + STING); h._p_hp = Math.min(h._p_hp, h._p_max_hp); h._sync_hud(); }
  dispose() { this.wilds.dispose(); this.wood?.removeFromParent(); }
}

// ------------------------------------------------------------ cảnh xem lại
const spot = (dx, dz) => (c) => { const p = c.city(dx, dz); return c.carry(p.x, p.z); }, map = (x, z) => (c) => c.carry(x, z), room = (z) => (c) => c.enter(z), run = { ...cityRun, ...lateRun }, two = (a, b) => [[a, 0], [b, 1]];
const clip = (k, n, t, go, sub, set, more = {}) => ({ t: `Phụ: ${t}`, at: n, go, run: run[k], ...(sub && { sub }), set, ...more });
const night = { night: true }, E = AT.sáng, X = AT.xong, N = AT.thành;
export const CLIPSC = [
  clip('bóng đêm', N, 'tiếng đục ban đêm', spot(-4, 23), null, () => step('bóng', 1), night),
  clip('bóng', N, 'ba đôi chân', spot(0.6, 22.6), [['Dựng lại', 0], ['Để một mình Aelion', 1], ['Dựng lại, Seraphina nhìn thấy', 0, () => { S3(X); }]], () => { step('bóng', 2); for (const k of ['bàn tay', 'áo choàng', 'ủng']) got(k); }, night),
  clip('trà gác', N, 'khách trên gác', room('elf_tea'), null, () => step('trà', 1)),
  clip('trà', N, 'hai đầu sợi chỉ', room('elf_tea'), two('Buộc', 'Không buộc'), () => { step('trà', 2); got('cuộn chỉ'); }, night),
  clip('sách mực', N, 'chữ biết đi', room('elf_library'), null, () => step('sách', 1), night),
  clip('sách ghép', N, 'nửa trang nhật ký', spot(-46.4, -71), null, () => { step('sách', 2); for (let i = 1; i < 4; i++) got(`vụn ${i}`); }),
  clip('sách', N, 'con dao cạo', room('elf_library'), two('Treo lên cổng', 'Cạo nốt'), () => step('sách', 3), night),
  clip('lợn', N, 'mảnh sắt', spot(203, 11), two('Rút ra', 'Một nhát'), () => { step('lợn', 3); got('đánh lợn già'); }),
  clip('đường xóm', N, 'bó hoa còn tươi', map(128, -534), null, () => {}),
  clip('đường', N, 'cô dâu', map(107, -565), two('Cô ấy ngồi kia', 'Đi tiếp đi'), () => { step('đường', 2); got('đánh sương'); }),
  clip('hạt đêm', AT.hỏi, 'người đi trong ngủ', map(285, 34), null, () => step('hạt', 1), night),
  clip('hạt bánh', AT.hỏi, 'mẻ bột thứ hai', map(311, -44), null, () => { step('hạt', 2); got('hạt đen'); got('đánh lợn điên'); }),
  clip('hạt', AT.hỏi, 'ngọn đuốc', map(282, 34), [['Đốt', 0], ['Để lại một luống', 1], ['Đốt ruộng nhà Wim', 0, () => choose('pip', 'NAMED')]], () => step('hạt', 3), night),
  clip('trống ấm', X, 'cây ấm', spot(14, -149), null, () => {}),
  clip('trống mog', X, 'tên orc đánh trống', spot(28.6, -167), null, () => step('trống', 1)),
  clip('trống', X, 'nhịp trống cuối', spot(28.6, -167), two('Chặt', 'Để rễ làm nốt'), () => { step('trống', 3); got('đánh toán orc'); }),
  clip('cung đêm', E, 'mũi tên rơi gần', spot(-76, 30), [['Taniel', 0, () => choose('scout', 'STAYED')], ['Miriel', 0, () => choose('scout', 'CHASED')]], () => step('cung', 1), night),
  clip('cung', E, 'kẻ cuối cùng', spot(-71, -126), [['Taniel bắn', 0, () => choose('scout', 'STAYED')], ['Taniel hạ cung', 1, () => choose('scout', 'STAYED')], ['Miriel bắn', 0, () => choose('scout', 'CHASED')], ['Miriel hạ cung', 1, () => choose('scout', 'CHASED')]], () => { step('cung', 3); got('đánh trại sói'); }),
  clip('lá quét', E, 'người quét lá', spot(-20.8, 10), null, () => {}),
  clip('lá', E, 'nồi nước đang sôi', spot(103, 94), [['Thả vào', 0], ['Đưa tôi', 1], ['Đưa tôi, tám đứa trẻ', 1, () => S3(null)]], () => { step('lá', 2); got('giỏ 1'); got('giỏ 2'); }),
  clip('màu gói', E, 'gói màu không đề tên', room('elf_silk'), null, () => step('màu', 1)),
  clip('màu tên', E, 'mũi tên cắm lá', spot(2, 167.4), [['Xem', 0], ['Từng bắt cậu nhận tội', 0, () => choose('pip', 'PAID')]], () => step('màu', 2)),
  clip('màu', E, 'tầm một mũi tên', spot(1.4, 130), two('Cháu ngoại bà', 'Một người bán rong'), () => step('màu', 3)),
];
function S3(n) { if (n === null) S.set_flag('mq02_outcome', 'KEPT_TORTURE_BEACON'); else to(n); }
