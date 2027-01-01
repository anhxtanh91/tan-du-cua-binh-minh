// Tiến độ chuỗi "Bốn Chỗ Trên Boong" (thuê thủy thủ đoàn), đọc được cả từ nhật ký (ch1/questLog.js) và lúc ra khơi (sea/). Phần diễn ở tale.js.
// Khoá lưu, dưới crew/: stage (bước chung), at/<người> (bước riêng), on/<người> (đang đi cùng tàu), told (Kael nhận là Halvard sai tới), powder, anders, fire (ba lựa chọn), hal (Halvard ra sao), rate (phần công mỗi người).
import { SaveManager as S } from '../ch1/saveManager.js';
import { STEP as YARD, g as sea } from '../sea/quest.js';

export const CREW = 'Bốn Chỗ Trên Boong';
export const g = (k, d = 0) => S.g(`crew/${k}`, d), s = (k, v) => S.s(`crew/${k}`, v);
/** Các bước. MEET: đi gặp ba người, theo thứ tự nào cũng được; SAIL: ra khơi thử; HOME: về kể lại. */
export const STEP = { NEW: 0, MEET: 1, SAIL: 2, HOME: 3, DONE: 4 };
/** Người đã nhận lời đi. */
export const IN = 9, HANDS = ['petra', 'bodin', 'inga'];
export const at = (id) => g(`at/${id}`), go = (id, n) => s(`at/${id}`, n), aboard = (id) => g(`on/${id}`, false);
/** Có xưởng, có tàu rồi mới có người tới hỏi chuyện thuê thủy thủ. */
export const opened = () => sea('stage') >= YARD.OPEN && !!sea('ship', '');
/** Torvin đã chỉ Kael tới gặp Halvard (cảnh needHands, tale.js), hay Kael tự gặp trước rồi. */
export const sent = () => g('sent', false) || g('stage') > STEP.NEW;
export const gathered = () => HANDS.every((id) => at(id) === IN);

/** Thủy thủ đoàn giúp được gì trên biển, và những lựa chọn trên bờ đã đổi gì ngoài khơi. Đọc ở sea/voyage.js, sea/seaHud.js. */
export function crewGifts() {
  const on = aboard, o = { list: ['halvard', ...HANDS].filter(on) };
  if (on('petra')) o.reload = g('powder', '') === 'BURNED' ? 0.88 : 0.78;      // bàn tay bỏng nhồi pháo chậm hơn
  if (on('bodin')) o.mend = g('anders', '') === 'HIDDEN' ? 0.003 : 0.006;      // phần vỏ vá lại mỗi giây
  if (on('inga')) o.sight = true;
  if (on('halvard')) o.helm = 1.16;
  if (g('powder', '') === 'GIVEN') o.pirates = 1.12;      // mười thùng thuốc súng nằm trong pháo của cướp biển
  if (g('fire', '') === 'LIT') o.wrecks = 24;             // tàu vẫn đâm vào mũi đá, hàng trôi đầy biển
  return o;
}
/** Phần vàng của một chuyến phải chia cho thủy thủ (Halvard không lấy công). */
export const wages = (gold) => Math.round(gold * g('rate') * HANDS.filter(aboard).length);

const WHERE = { petra: 'Petra, thợ pháo, ở lò thuốc súng trên đồng cỏ phía đông xưởng', bodin: 'Bodin, thợ vá tàu, ở bãi cát phía nam xưởng, chưa tới Bãi Xác Tàu', inga: 'Inga, người canh cột buồm, ở mũi đất phía tây Xóm Lưới Gió' };
const DOING = { bodin: { 1: 'Tìm ba tấm thẻ tên trôi dạt trên bãi cát cho Bodin', 2: 'Mang ba tấm thẻ tên về cho Bodin' }, petra: { 2: 'Giành lại Leif cho Petra' } };
/** Dòng trong nhật ký, null khi chưa gặp Halvard. */
export function crewQuest() {
  const st = g('stage'); if (!opened() || !sent()) return null;
  if (!st) return { name: CREW, text: 'Tàu chưa ra khơi được vì thiếu thủy thủ. Hỏi Halvard, người đội mũ xanh đứng ở bãi cạnh tàu.' };
  if (st >= STEP.DONE) return { name: CREW, done: true, text: ended() };
  if (st === STEP.SAIL) return { name: CREW, text: 'Lên tàu cùng thủy thủ đoàn, ra khơi đánh chìm một tàu cướp.' };
  if (st === STEP.HOME) return { name: CREW, text: 'Lái tàu về bến.' };
  const left = HANDS.filter((id) => at(id) !== IN);
  return { name: CREW, text: left.length ? `${left.map((id) => DOING[id]?.[at(id)] ?? WHERE[id]).join('. ')}.` : 'Ba người đang chờ ở xưởng tàu. Về gặp họ và Halvard.' };
}
function ended() {
  const l = [aboard('petra') && 'Petra nhồi pháo', aboard('bodin') && 'Bodin vá vỏ tàu giữa biển', aboard('inga') && 'Inga canh cột buồm', aboard('halvard') && 'Halvard giữ dây buồm'].filter(Boolean).join(', ');
  return `${l}. Mỗi chuyến về bến, họ nhận ${Math.round(g('rate') * HANDS.filter(aboard).length * 100)} phần trăm số vàng.`;
}
