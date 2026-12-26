// Tiến độ chuỗi nhiệm vụ "Cờ Đen Ngoài Khơi" mở xưởng đóng tàu, đọc được cả từ nhật ký (ch1/gameMenu.js). Phần diễn ở harbour.js.
import { SaveManager } from '../ch1/saveManager.js';
import { beaten } from '../ch1/wildBoss.js';
import { TRIPS } from './data.js';

export const CHAIN = 'Cờ Đen Ngoài Khơi';
/** Chỗ gỗ sồi và vải buồm nằm, toạ độ riêng của làng. */
export const WOOD = [[-50.2, 27.4], [-45.6, 30.2], [-42, 26.6]], CLOTH = [[1, 14.4], [28, 20.6], [-24, 3.4], [2.6, 0.4]];
export const g = (k, d = 0) => SaveManager.g(`sea/${k}`, d), s = (k, v) => SaveManager.s(`sea/${k}`, v);
/** Các bước. 7: xưởng đã mở. */
export const STEP = { NEW: 0, WOOD: 1, BRING: 2, CLOTH: 3, SEWN: 4, GUN: 5, RAID: 6, OPEN: 7 };

/** Việc đang phải làm, cho nhật ký và góc màn hình. */
export function seaQuest() {
  const st = g('stage'), n = g('got');
  if (st >= STEP.OPEN) { const t = g('trip'); return { name: CHAIN, done: true, text: t >= TRIPS.length ? 'Xưởng tàu đã mở, soái hạm Hắc Kình đã chìm. Ngoài khơi vẫn còn cướp lảng vảng, lên tàu lúc nào cũng được.' : `Xưởng đóng tàu ở Bến Thuyền Gió đã mở. ${g('ship', '') ? `Lên tàu ở bãi thuyền, việc tiếp theo: ${TRIPS[t].name}. ${TRIPS[t].brief}` : 'Gặp Torvin để mua con tàu đầu tiên.'}` }; }
  if (!st) return g('heard', false) ? { name: CHAIN, text: 'Ông cụ đóng tàu ở bãi thuyền phía nam Bến Thuyền Gió đang cần người giúp.' } : null;
  return { name: CHAIN, text: {
    [STEP.WOOD]: `Đánh đuổi toán cướp biển ở bãi cát phía tây bắc xưởng, lấy lại gỗ sồi (${n}/${WOOD.length}).`,
    [STEP.BRING]: 'Mang gỗ sồi về cho Torvin ở xưởng.',
    [STEP.CLOTH]: g('met', false) ? (n < CLOTH.length ? `Gom các cuộn vải buồm bị gió thổi lên các sàn tre của làng (${n}/${CLOTH.length}).` : 'Mang vải buồm về cho bà Mộc Miên ở chân cầu ván vào làng.') : 'Gặp bà Mộc Miên, thợ may buồm ở chân cầu ván vào làng.',
    [STEP.SEWN]: 'Báo với Torvin là buồm đã xong.',
    [STEP.GUN]: beaten('dorn') ? 'Lấy khẩu pháo đồng ở Bãi Xác Tàu, bờ biển phía nam.' : 'Hạ Dorn Cá Mập ở Bãi Xác Tàu, bờ biển phía nam (gần Xóm Muối Bờ Nam), lấy lại khẩu pháo đồng.',
    [STEP.RAID]: g('gunBack', false) ? 'Giữ xưởng tàu trước toán cướp biển đổ bộ.' : 'Đưa khẩu pháo đồng về cho Torvin ở xưởng.',
  }[st] };
}

