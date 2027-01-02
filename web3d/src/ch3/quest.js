// Tiến độ Chương 3 "Lá Bạc Trong Sương" (kịch bản: docs/chapter3/04.Chuong-3.md) đọc từ bản lưu: dòng mục tiêu, nhật ký, và món nợ của các lựa chọn cũ trong trận giữ cầu.
// Phần diễn: opening.js (làng, đèn, trinh sát), court.js (Sylvalen), battle.js (trận Cầu Rễ Bạc).
import { SaveManager as S } from '../ch1/saveManager.js';
import { roadObjective, step, zoneOpen } from '../map/roads.js';
import { freed } from '../map/zones.js';

export const MQ3 = 'MQ_03_SILVER_LEAF', BRIDGE = 'root_bridge';
/** Các chặng, theo thứ tự. */
export const AT = { hỏi: 0, lều: 1, mồi: 2, mang: 3, đèn: 4, sương: 5, thành: 6, rìu: 7, sách: 8, họp: 9, cầu: 10, sáng: 11, tiễn: 12, xong: 13 };
export const g = (k, d = false) => S.g(`ch3/${k}`, d), s = (k, v) => S.s(`ch3/${k}`, v);
export const stage = () => S.stage(MQ3);
export const to = (n) => { S.set_stage(MQ3, n); S.set_quest(MQ3, n >= AT.xong ? 'COMPLETED' : 'ACTIVE'); };
/** Lựa chọn: pip NAMED | PAID, scout CHASED | STAYED, camp EXPELLED | SHELTERED, memory KAEL | ORIEL, moss BARRED | OPEN. */
export const chose = (k) => g(`chose/${k}`, ''), choose = (k, v) => s(`chose/${k}`, v);
/** Chương mở ra khi Kael sang được Làng Lúa Vàng. */
export const opened3 = () => S.stage('MQ_02_BLIND_LIGHTHOUSE') >= 4 && (zoneOpen(3) || freed.has(3) || stage() > 0);
/** Trận giữ cầu đã xong. */
export const won = () => stage() >= AT.sáng;

/** Chuỗi nhiệm vụ phụ "Vườn Tên" (garden.js). Bước: 0 chưa nhận, 4 xong. */
export const SQ3 = { cây: 'SQ_03_01_STUNTED_TREE', tên: 'SQ_03_02_TWELVE_ARROWS', vườn: 'SQ_03_03_NO_TREE' };
export const sat = (k) => S.stage(SQ3[k]), ends3 = (k) => (sat(k) >= 4 && S.flag(`sq03_${SQ3[k].slice(6, 8)}_outcome`)) || '';
const SIDE = {
  cây: ['Cây Không Chịu Lớn', ['', 'Lên Chốt Gác Cũ phía bắc Vườn Tên, xem gò đất dưới chân chốt.', 'Theo dấu giày về phía nam, qua khỏi Vườn Tên, tìm chủ của bao tên.', 'Về Vườn Tên ngoài cổng đông Sylvalen gặp bà Ilvaine.'], { BROUGHT_BACK: 'Faelar đã về gặp mẹ và bị lính tuần rừng dẫn đi. Berta và bé Wren ở lại một mình.', LEFT_DEAD: 'Kael nói Faelar đã chết. Bà Ilvaine biết là không phải, và vẫn tưới cái cây.' }],
  tên: ['Mười Hai Mũi Tên', ['', 'Mang mũi tên lông xanh tới hỏi Đội trưởng Theron, ở phía tây trong thành Sylvalen.'], { MADE_TO_READ: 'Theron sẽ tự đọc tên những người ông đã bắn.', KEPT_QUIET: 'Kael giữ kín chuyện của Theron. Ông vẫn dạy lũ trẻ bắn cung.' }],
  vườn: ['Những Người Không Có Cây', ['', 'Đêm xuống, đọc mười hai cái tên trên gò đất ở Chốt Gác Cũ.', 'Mang mười hai hạt bạc về cho bà Ilvaine ở Vườn Tên.'], { IN_GARDEN: 'Mười hai người có cây trong Vườn Tên. Người Elf thôi tới vườn, và có kẻ bẻ cây ban đêm.', AT_POST: 'Mười hai cây bạc mọc ở Chốt Gác Cũ. Không ai tới thăm, trừ bà Ilvaine.' }],
};
const sideRows = () => Object.keys(SIDE).filter((k) => sat(k)).map((k) => { const [name, steps, ends] = SIDE[k], end = sat(k) >= 4; return [name, 'Nhiệm vụ phụ · Chương 3', end, end ? ends[ends3(k)] : steps[sat(k)]]; });

const TEXT = [
  'Tới Làng Lúa Vàng, hỏi trưởng làng Hobart về người bán Elf',
  'Tìm túp lều của người bán Elf, qua khỏi thửa ruộng cuối phía tây Làng Lúa Vàng',
  'Lấy lại mồi lửa Elf từ tay trưởng làng Hobart. Có người biết đêm kho lúa cháy đã xảy ra chuyện gì',
  'Mang mồi lửa về lều cho Eiran',
  '',
  'Qua cây cầu phía bắc, theo lối sương vừa tách vào Rừng Blackmist',
  'Vào gặp Vua Caelor ở Cung Lá Bạc, phía bắc thành Sylvalen',
  'Nói chuyện với nhóm người đốn củi ở phía bắc Sylvalen, phía đông Xóm Rêu',
  'Tới Thư Viện Rễ Già ở Sylvalen, nhờ Oriel đọc cuốn sách',
  'Tù và nổi lên từ phía bắc! Chạy về Cung Lá Bạc gặp Vua Caelor',
  'Giữ Cầu Rễ Bạc cho tới khi trăng lên đỉnh cây',
  'Vào Cung Lá Bạc gặp Vua Caelor',
  'Seraphina chờ ở cổng đông Sylvalen',
];
export function ch3Objective() {
  if (!opened3() || stage() >= AT.xong) return '';
  return stage() === AT.đèn && step(4) ? roadObjective() : TEXT[stage()] || 'Thắp lại ba ngọn đèn Elf dọc bờ đông sông';
}
/** Dòng nhật ký của mười chuỗi phụ (chains/index.js). */
export const ROWS3 = [];
export function ch3Journal() {
  if (!opened3()) return [];
  const over = stage() >= AT.xong;
  return [['Lá Bạc Trong Sương', 'Nhiệm vụ chính · Chương 3', over, over ? 'Cầu Rễ Bạc đã giữ được. Sương Blackmist không còn nữa.' : ch3Objective()], ...sideRows(), ...ROWS3.flatMap((f) => f())];
}

const past = (k) => S.flag(k) ?? '';
/** Những việc Kael đã làm ở Chương 1 và Chương 2, đọc lại từ bản lưu. */
export const old = {
  get crystal() { return past('mq01_outcome') === 'DESTROYED_CRYSTAL'; }, get lyra() { return past('mq01_outcome') === 'SPARED_LYRA_SECRET'; }, get arm() { return past('mq01_outcome') === 'SACRIFICED_SELF'; },
  get sunk() { return past('mq02_outcome') === 'FREED_WRAITH'; }, get plague() { return past('mq02_outcome') === 'KEPT_TORTURE_BEACON'; }, get burned() { return past('mq02_outcome') === 'BURNED_OWN_ARM_FUEL'; },
  get oil() { return past('sq02_02_outcome') === 'DELIVERED_TO_HANNA'; }, get stone() { return past('dawn_woods_state') === 'DYING_ROT'; },
};
/** Trận giữ cầu nặng nhẹ ra sao: mọi lựa chọn từ đầu truyện tới giờ cộng lại. */
export function fate() {
  const camp = chose('camp') === 'SHELTERED';
  return {
    line: 100 - (old.crystal ? 15 : 0) - (chose('moss') === 'OPEN' ? 30 : 0),
    horn: 11 + (old.lyra ? 2 : 0) + (old.stone ? 2 : 0) + (camp ? 2 : -2) + (g('theron') ? 1 : 0),      // giây chờ giữa hai loạt tên
    rain: camp ? 60 : 84,
    pain: old.arm ? 1.15 : 1,
    start: old.burned ? 0.75 : 1,
    axes: camp ? (old.sunk ? 3 : old.burned ? 7 : 5) : 0,      // người của Bertram ra cầu
    axeHp: old.plague ? 60 : 110,
    blue: old.oil, balls: old.oil ? 3.4 : 5.2,      // đá lửa của orc
    stakes: chose('moss') === 'BARRED', trolls: chose('scout') === 'STAYED', clothes: chose('camp') === 'EXPELLED',
  };
}
