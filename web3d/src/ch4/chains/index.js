// Gom mười chuỗi nhiệm vụ phụ của Chương 4 cho chapter4.js: người, đồ vật, quái có sẵn, phòng, nhật ký, cảnh xem lại.
import { AT, ROWS4, choose, g } from '../quest.js';
import { EAST, Mail, eastRun } from './east.js';
import { CHAIN, DONE, Wilds, at, count, end, got, step } from './kit.js';
import { PIECEC } from './props.js';
import { ROOMSC } from './rooms.js';
import { WEST, westRun } from './west.js';

export const CHAINS = [...WEST, ...EAST], all = (k) => CHAINS.flatMap((q) => q[k] ?? []);
export { PIECEC, ROOMSC };
export const CAST_C = all('cast'), THINGS_C = all('things'), WILDS_C = all('wilds');
export const SHEETS_C = ['oldman1', 'aldous', 'elder_f', 'lord', 'pg2', 'traitor', 'guard1', 'fisher_elder_f', 'boy1', 'boy', 'smith', 'porter', 'shopper', 'orin', 'oldman2', 'boatwright', 'fisher_girl', 'necromancer', 'skeleton', 'hild'];
export const DOORS_C = { dl_store: [40.4, 35.6, 0], dl_stage: [-38, -4.6, 0], dl_bank: [38, -4.6, 0], dl_grove: [-14, 48.2, 0], dl_clock: [13.6, -13.4, 0], dl_kids: [22.2, 47.9, 0] };
export const NAMES_C = {
  wilmot: 'Thủ kho Wilmot', elspeth: 'Sơ Elspeth', 'nồi cháo sơ': 'Nồi cháo Nhà Nguyện', 'trẻ 1': 'Đứa trẻ ở quảng trường 1', 'trẻ 2': 'Đứa trẻ ở quảng trường 2', bastian: 'Quý ông Bastian', 'bộ thìa': 'Bộ thìa bạc', 'bị đuổi 1': 'Người bị đuổi nhà 1', 'bị đuổi 2': 'Người bị đuổi nhà 2', 'chăn dưới hiên': 'Chăn dưới hiên Kho Lông Thú',
  perrin: 'Lính gác Perrin', perrin_out: 'Perrin ngoài rào', emmon: 'Emmon ở trại cướp', 'emmon_gác': 'Emmon gác chỗ tối', 'trại Khăn Đỏ': 'Trại Khăn Đỏ', 'cậu bé bánh': 'Cậu bé mang bánh', 'khe gió': 'Khe thông gió cửa thép', hadric: 'Người giữ ngựa Hadric', 'khe đá': 'Khe đá của người đưa thư', corbin: 'Thợ mộc Corbin', 'quan tài': 'Mười hai quan tài',
  'gác cổng nam': 'Lính gác cổng nam', 'người tên Joric': 'Người mang tên Joric', 'người ở xóm': 'Người phụ nữ ở Xóm Nam', 'wick trên cây': 'Wick trên cây', 'linnet đêm': 'Linnet ban đêm', 'posy nhà mới': 'Posy ở nhà mới', 'cây của Wick': 'Cây Wick trèo', 'cây trắng lớn': 'Cây trắng Sylvalen', 'dấu vôi': 'Dấu vôi trên cửa', 'đuốc ở mộ': 'Đuốc của Corbin',
  ...Object.fromEntries([1, 2, 3, 4].flatMap((i) => [[`đòi thép ${i}`, `Người đòi thép ${i}`], [`đuốc cháy ${i}`, `Đuốc rào ${i} đã châm`], [`đuốc ${i}`, `Đuốc rào ${i}`], [`rễ ${i}`, `Rễ trồi ${i}`], [`rễ đã chặt ${i}`, `Rễ đã chặt ${i}`]])),
};
/** Tên nhóm quái hiện trong F2. */
export const WILD_NAMES = { 'xe bột': 'Goblin chặn xe bột', golem: 'Golem giữ cửa', 'khăn đỏ': 'Cướp Khăn Đỏ ở trại', 'ma cây': 'Ma cây gốc rễ', 'sói khe đá': 'Sói ở khe đá', 'thầy gọi hồn': 'Thầy gọi hồn bìa rừng', 'mai phục': 'Khăn Đỏ rình ngoài rào', 'sói cây': 'Sói dưới cây Wick' };
/** Mọi thứ làm đổi cảnh ngoài phố. */
export const signC = (c) => [...Object.keys(CHAIN).map((k) => `${at(k)}${end(k)}`), Object.keys(g('có', {}) ?? {}).length, c.h._side?._day?.()].join();

/** Lời dân trấn nhặt từ việc của các chuỗi. */
export function rumours() {
  const r = {}, add = (k, t) => (r[k] ??= []).push(t);
  if (end('bột') === 'OPEN') add('mua', 'Hôm mở kho tôi cũng chen. Tôi có giẫm phải cái gì mềm.'); if (end('bột') === 'SHUT') { add('mua', 'Con tôi lại đau bụng. Chắc tại trời.'); add('buôn', 'Bột dạo này trắng ghê.'); }
  if (end('kịch') === 'NAMED') add('cụ', 'Nhà hát cháy phông. May mà không lan.'); if (end('kịch') === 'PLAY') add('cụ', 'Bà Sabine diễn hay lắm. Lũ trẻ kể thế.');
  if (end('khoá') === 'BURN') add('quý', 'Cửa sổ nhà ông Bastian sáng nay không mở.'); if (end('khoá') === 'RETURN') add('mua', 'Tuần này đóng ván ba nhà. Chưa tới nhà tôi.');
  if (end('ca')) add('lính', end('ca') === 'RUN' ? 'Ai đi tuần ngoài rào đêm đêm thế? Tay không có gì.' : 'Thằng Emmon trán có dấu rồi. Nhìn nó đi, đừng nhìn trán.');
  if (end('thép')) add('thợ', end('thép') === 'OUT' ? 'Tháo được cửa thép rồi. Vá được hai khúc rào.' : 'Ba lưỡi cưa, mà cửa không xước.'); if (end('rừng') === 'GROW') add('cụbà', 'Cây ấy nở trắng cả mái. Đẹp mà sợ.');
  if (end('ngựa') === 'GIVE') add('cụ', 'Hai trăm lính. Chỉ cần chờ chín ngày.'); if (end('giấy') === 'BURN') add('gác', 'Giấy đâu? Lật mặt sau. Giơ lên nắng.'); if (end('giấy') === 'KEEP') add('gác', 'Dạo này lắm người trùng tên quá.');
  return r;
}

// ------------------------------------------------------------ nhật ký
const HINT = ['mẩu kịch', 'mẩu khoá', 'mẩu ngựa'];
ROWS4.push(() => [
  ...CHAINS.filter((q) => at(q.key)).map((q) => { const n = at(q.key), over = n >= DONE, t = over ? q.ends[end(q.key)] : q.steps[n]; return [q.name, 'Nhiệm vụ phụ · Chương 4', over, typeof t === 'function' ? t() : t]; }),
  ...(count(...HINT) === 3 ? [['Người khách không vội', 'Ghi chép · Chương 4', false, 'Hắn ngồi xem kịch. Hắn thuê ngựa. Hắn sống ở đây cả tuần, và không ai thấy hắn vội.']] : []),
]);

// ------------------------------------------------------------ mỗi khung hình
/** Việc nhỏ của các chuỗi: con ngựa đưa thư, bánh răng đồng hồ, cây trắng trong nhà, vách gạch ở kho. */
export class ChainTick {
  constructor(c) { this.c = c; this.mail = new Mail(c); this.wilds = new Wilds(c, WILDS_C); }
  update(dt, pos, out, room) {
    const { c } = this; this.wilds.update(pos, out); this.mail.update(dt, pos, out);
    if (room?.id === 'dl_clock') for (const [m, v] of room.group.children[0].userData.gears) m.rotation.z += v * dt;
    if (room?.id === 'dl_grove' && !c.live) { const t = room.group.children[0].userData.tree; t.visible = end('rừng') !== 'BURN'; t.scale.setScalar(end('rừng') === 'GROW' ? 1.35 : 1); }
  }
  dispose() { this.wilds.dispose(); this.mail.free(); }
}
/** Quái vào Xóm Nam: người đang gác ở rào ngã đầu tiên. */
export const raided = () => { if (end('ca')) got('ngã'); };
/** Seraphina đang cất cung, sau khi tự tay đốt cây trắng. */
export const bowDown = (day) => day <= g('có/cất cung', -1);

// ------------------------------------------------------------ cảnh xem lại
const spot = (dx, dz) => (c) => { const p = c.city(dx, dz); return c.carry(p.x, p.z); }, room = (z) => (c) => c.enter(z), run = { ...westRun, ...eastRun };
const clip = (k, n, t, go, sub, more = {}) => ({ t: `Phụ: ${t}`, at: n ? AT.xong : AT.dấu, go, run: run[k], sub, ...more, set: () => { if (n) choose('stake', 'PULLED'); more.set?.(); } });
export const CLIPSC = [
  clip('bột', 0, 'cái rây', room('dl_store'), [['Mở kho', 0], ['Đóng cửa lại', 1]], { night: true, set: () => step('bột', 5) }),
  clip('kịch', 0, 'vở diễn cuối cùng', room('dl_stage'), [['Đọc lời người kia', 0], ['Nói tên Ilthas', 1]], { night: true, set: () => step('kịch', 3) }),
  clip('khoá', 0, 'hầm Ngân Hàng', room('dl_bank'), [['Đốt giấy nợ', 0], ['Trả giấy nợ', 1]], { set: () => step('khoá', 2) }),
  clip('ca', 0, 'Emmon và Perrin', spot(159, -42), [['Bắt về', 0], ['Thả đi', 1]], { night: true, set: () => { step('ca', 3); got('đánh khăn đỏ'); } }),
  clip('thép', 0, 'sau cánh cửa thép', spot(-61.8, -2), [['Dắt bà ra', 0], ['Dắt ra, Garrod đứng chắn', 0, () => choose('dorgrin', 'SAID')], ['Dắt ra, trấn đã nhớ', 0, () => choose('stake', 'PULLED')], ['Khoá trong lại', 1]], { set: () => step('thép', 2) }),
  clip('rừng', 0, 'hạt của ai', room('dl_grove'), [['Đốt', 0], ['Để nó mọc', 1]], { set: () => step('rừng', 1) }),
  clip('ngựa', 1, 'lá thư sáp vàng', spot(-3.4, -8), [['Đưa thư, Halric đọc', 0, () => choose('adela', 'KEPT')], ['Đưa thư, Hild đọc', 0, () => choose('adela', 'TOLD')], ['Đốt thư', 1]], { set: () => { step('ngựa', 3); for (const k of ['túi thư', 'thư 1', 'thư 2', 'thư 3']) got(k); } }),
  clip('mộ', 1, 'mười hai tấm bia', spot(96.2, -4), [['Khắc tên', 0], ['Để trống', 1]], { set: () => step('mộ', 3) }),
  { ...clip('mộ đêm', 1, 'đêm chôn', spot(97.2, -2), [['Khắc tên', 0], ['Để trống', 1]], { night: true, set: () => step('mộ', 2) }) },
  clip('giấy', 1, 'khuôn dấu', room('dl_clock'), [['Đốt khuôn dấu', 0], ['Làm tiếp', 1]], { set: () => { step('giấy', 4); choose('joric', 'SAID'); } }),
  clip('nhà', 1, 'ba cái giường', room('dl_kids'), [['Mỗi nhà một đứa', 0], ['Ở với nhau', 1]], { set: () => { step('nhà', 3); got('wick'); } }),
];
