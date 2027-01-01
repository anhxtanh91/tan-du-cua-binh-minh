// Tiến độ chuỗi nhiệm vụ "Cờ Đen Ngoài Khơi" (mở xưởng đóng tàu, rồi tìm người cầm lái Hắc Kình), đọc được cả từ nhật ký (ch1/gameMenu.js). Phần diễn ở harbour.js và tale.js.
import { SaveManager } from '../ch1/saveManager.js';
import { beaten } from '../ch1/wildBoss.js';

export const CHAIN = 'Cờ Đen Ngoài Khơi';
/** Trại cướp giữ gỗ (vịnh cát đông bắc làng), chỗ gỗ sồi và vải buồm nằm, toạ độ riêng của làng. */
export const CAMP = [-103, -49], WOOD = [[-3.2, 0.4], [1.4, 3.2], [5, -0.4]].map(([x, z]) => [CAMP[0] + x, CAMP[1] + z]), CLOTH = [[1, 14.4], [28, 20.6], [-24, 3.4], [2.6, 0.4]];
export const g = (k, d = 0) => SaveManager.g(`sea/${k}`, d), s = (k, v) => SaveManager.s(`sea/${k}`, v);
/** Các bước. 7: xưởng đã mở. */
export const STEP = { NEW: 0, WOOD: 1, BRING: 2, CLOTH: 3, SEWN: 4, GUN: 5, RAID: 6, OPEN: 7 };

/** Có tàu rồi mà chưa đủ thủy thủ thì chưa ra khơi được (crew/quest.js, bước SAIL). */
export const shortHanded = () => !!g('ship', '') && SaveManager.g('crew/stage', 0) < 2;

/** Các bước của phần sau, chỉ tính khi xưởng đã mở (khoá sea/tale). */
export const TALE = { NOTE: 0, ASK: 1, GOLD: 2, DEBT: 3, BELL: 4, SAIL: 5, HUNT: 6, HOME: 7, DONE: 8 };
const TELL = {
  [TALE.NOTE]: 'Xưởng đã mở. Móc Sắt đánh rơi một túi da trên bãi cát trước xưởng, nhặt lên xem.',
  [TALE.ASK]: 'Đưa mảnh giấy của Móc Sắt cho Torvin xem.',
  [TALE.GOLD]: 'Đánh chìm tàu của Răng Vàng ở Khơi Tây, vớt cuốn sổ nợ trong rương của hắn.',
  [TALE.DEBT]: 'Mang cuốn sổ nợ về cho Torvin.',
  [TALE.BELL]: 'Đào cái chuông của Sao Mai ở vịnh cát phía đông bắc làng, chỗ bọn cướp từng đốt lửa.',
  [TALE.SAIL]: 'Mang cái chuông tới cho bà Mộc Miên ở chân cầu ván vào làng.',
  [TALE.HUNT]: 'Treo cờ sao, ra Biển Sương Tây tìm Hắc Kình.',
  [TALE.HOME]: 'Về xưởng, kể lại cho Torvin và bà Mộc Miên.',
};
/** Việc đang phải làm, cho nhật ký. */
export function seaQuest() {
  const st = g('stage'), n = g('got');
  if (st >= STEP.OPEN) {
    const at = g('tale');
    if (at >= TALE.DONE) return { name: CHAIN, done: true, text: g('end', '') === 'nhà' ? 'Rowan đã về nhà, ngày ngày đóng thuyền trả cho dân làng. Hắc Kình vẫn còn ngoài khơi, với kẻ khác cầm lái.' : 'Rowan ở lại với Sao Mai, bốn mươi thủy thủ về đủ. Hắc Kình vẫn còn ngoài khơi, với kẻ khác cầm lái.' };
    return { name: CHAIN, text: TELL[at] + (at === TALE.GOLD ? (g('ship', '') ? '' : ' Mua một con tàu ở xưởng trước đã.') + (g('told', false) && !g('heard12', false) ? ' Kể chuyện Rowan cho bà Mộc Miên ở chân cầu ván.' : '') : '') + (shortHanded() && (at === TALE.GOLD || at === TALE.HUNT) ? ' Tàu còn thiếu thủy thủ, chưa ra khơi được.' : '') };
  }
  if (!st) return g('heard', false) ? { name: CHAIN, text: 'Ông cụ đóng tàu ở bãi thuyền phía nam Bến Thuyền Gió đang cần người giúp.' } : null;
  return { name: CHAIN, text: {
    [STEP.WOOD]: `Đánh đuổi toán cướp biển ở vịnh cát phía đông bắc làng, lấy lại gỗ sồi (${n}/${WOOD.length}).`,
    [STEP.BRING]: 'Mang gỗ sồi về cho Torvin ở xưởng.',
    [STEP.CLOTH]: g('met', false) ? (n < CLOTH.length ? `Gom các cuộn vải buồm bị gió thổi lên các sàn tre của làng (${n}/${CLOTH.length}).` : 'Mang vải buồm về cho bà Mộc Miên ở chân cầu ván vào làng.') : 'Gặp bà Mộc Miên, thợ may buồm ở chân cầu ván vào làng.',
    [STEP.SEWN]: 'Báo với Torvin là buồm đã xong.',
    [STEP.GUN]: beaten('dorn') ? 'Lấy khẩu pháo đồng ở Bãi Xác Tàu, mỏm cát phía nam xưởng.' : 'Hạ Dorn Cá Mập ở Bãi Xác Tàu, men bờ biển từ xưởng xuống phía nam, lấy lại khẩu pháo đồng.',
    [STEP.RAID]: g('gunBack', false) ? 'Giữ xưởng tàu trước toán cướp biển đổ bộ.' : 'Đưa khẩu pháo đồng về cho Torvin ở xưởng.',
  }[st] };
}

