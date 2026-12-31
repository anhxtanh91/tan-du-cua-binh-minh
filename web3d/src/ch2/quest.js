// Tiến độ Chương 2 (kịch bản: docs/chapter2/03.Chuong-2.md) đọc từ bản lưu: dòng mục tiêu ở góc màn hình và các dòng trong nhật ký.
// Phần diễn ở chapter2.js (dàn cảnh), mainline.js (nhiệm vụ chính), sides.js (4 nhiệm vụ phụ).
import { SaveManager as S } from '../ch1/saveManager.js';
import { roadJournal, roadObjective } from '../map/roads.js';
import { ch4Journal, ch4Objective } from '../ch4/quest.js';
import { ch3Journal, ch3Objective } from '../ch3/quest.js';

export const MQ = 'MQ_02_BLIND_LIGHTHOUSE';
export const SQ = { chuông: 'SQ_02_01_SUNKEN_BELL', dầu: 'SQ_02_02_WHALE_OIL_FLAME', sổ: 'SQ_02_03_WRECK_OF_THE_DAWN', hứa: 'SQ_02_04_PROMISE_TO_THE_DEEP' };
/** Biến riêng của chương, nằm ở khoá ch2/ trong bản lưu. */
export const g = (k, d = false) => S.g(`ch2/${k}`, d), s = (k, v) => S.s(`ch2/${k}`, v);
/** Chặng đường ở mốc 0: APPROACH, STOPPED (đã gặp lính), FOREST_EDGE (đang theo lối mòn), HARBOR (đã tới bến). */
export const route = () => g('route', 'APPROACH');
export const outcome = (k) => { const v = S.flag(k === 'mq' ? 'mq02_outcome' : `sq02_0${{ chuông: 1, dầu: 2, sổ: 3, hứa: 4 }[k]}_outcome`); return v && v !== 'NONE' ? v : ''; };
export const opened = () => S.quest(MQ) !== 'LOCKED';
/** Bước của một nhiệm vụ phụ: 0 chưa nhận, 1 đã nhận, 2 đã tìm ra sự thật, 3 đã chọn cách xử nhưng chưa xong, 4 xong. */
export const at = (k) => S.stage(SQ[k]);

export function ch2Objective() {
  if (!opened()) return '';
  const n = S.stage(MQ);
  if (n >= 4) return ch3Objective() || ch4Objective() || roadObjective();
  if (n === 3) return outcome('mq') ? 'Tìm trong phòng lưu trữ ở góc sau tầng đỉnh Hải đăng Bình Minh' : 'Quyết định ở Hải đăng Bình Minh';
  if (n === 2) return 'Quyết định số phận con tàu tị nạn ở Hải đăng Bình Minh';
  if (n === 1) return g('gate') ? 'Leo lên đỉnh Hải đăng Bình Minh' : 'Men theo bờ vịnh lên mỏm phía bắc, mở cổng đá chân Hải đăng Bình Minh';
  return {
    APPROACH: 'Rời Peacehaven theo đường phía bắc, hỏi đường xuống biển ở chốt lính',
    STOPPED: 'Rẽ phải ở cành cây mắc lưới, theo lối mòn xuống Bến Thuyền Gió',
    FOREST_EDGE: 'Theo lối mòn xuống Bến Thuyền Gió',
    HARBOR: 'Tìm Trưởng bến cảng Corwin trên sàn tre đầu làng chài',
  }[route()];
}

const SIDE = {
  chuông: ['Tiếng Chuông Dưới Lòng Biển', ['', 'Tìm hòm sắt trong xác tàu của lão Tide, ở dải cát phía bắc làng, trên đường ra hải đăng.', 'Mang la bàn và cuốn nhật ký về gặp lão Tide ở cầu tàu thấp phía tây làng chài.'], { EXPOSED_CAPTAIN: 'Cuốn nhật ký đã tới tay gia đình sáu thủy thủ trẻ. Lão Tide bị thả trôi trên bè.', COVERED_CAPTAIN: 'Cuốn nhật ký đã cháy. Chỉ Kael và lão Tide biết chuyện sáu thủy thủ trẻ.' }],
  dầu: ['Ngọn Lửa Trong Đèn Dầu Cá Voi', ['', 'Lấy thùng dầu xanh lam trong kho ngầm dưới chân dốc hải đăng.', 'Về tiệm đèn trên sàn chợ gặp Isolde.'], { DESTROYED_TAINTED_OIL: 'Thùng dầu tủy người đã đổ xuống cống đá. Tiệm đèn đóng cửa, bến tối, năm dân chài không về nữa.', DELIVERED_TO_HANNA: 'Isolde đã nhận thùng dầu. Cô không biết nó làm từ gì.' }],
  sổ: ['Mảnh Vỡ Của Con Tàu Đắm', ['', 'Tìm hộp chì trong hang ven biển, đi theo bãi cát về phía nam làng chài.', 'Đưa sổ điểm danh cho Trưởng bến cảng Corwin, hoặc quay lại chòi của Doran.'], { RETURNED_MANIFEST_PUBLIC: 'Corwin đã công bố lệnh chuyển tiền. Doran bị đuổi ra ngoài sương. Nửa đội gác bỏ về.', BLACKMAILED_DORAN: 'Doran đã đốt cuốn sổ và mua sự im lặng của Kael.' }],
  hứa: ['Lời Hứa Với Biển Sâu', ['', 'Tìm mặt dây chuyền san hô trắng ở bãi đá chân hải đăng.', 'Mang mặt dây chuyền về cho Lena. Có tiếng xúc xắc sau đống hàng cạnh lối vào làng chài.', 'Gặp Lena ở mỏm đá trên đường lên hải đăng.'], { TOLD_TRUTH_TO_LENA: 'Lena đã biết sự thật về lễ cầu siêu và nhận lại 100 vàng.', KEPT_ILLUSION: 'Aldous đã làm lại lễ cầu siêu tử tế. Lena không biết gì, và lại dành tiền cho lễ sau.' }],
};
/** Các dòng cho nhật ký (ch1/gameMenu.js): [tên, loại, xong chưa, chi tiết]. */
export function ch2Journal() {
  if (!opened()) return [];
  const done = S.stage(MQ) >= 4, rows = [['Ngọn Hải Đăng Mù', 'Nhiệm vụ chính · Chương 2', done, done ? 'Đã hoàn thành.' : ch2Objective()]];
  for (const k in SIDE) if (at(k)) { const [name, steps, ends] = SIDE[k], end = at(k) >= 4; rows.push([name, 'Nhiệm vụ phụ · Chương 2', end, end ? ends[outcome(k)] : steps[at(k)]]); }
  return [...rows, ...ch3Journal(), ...ch4Journal(), ...roadJournal()];
}
