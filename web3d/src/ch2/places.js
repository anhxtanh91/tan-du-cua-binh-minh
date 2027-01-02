import { inXom } from '../map/hamlets.js';
// Những chỗ diễn cảnh ngoài trời của Chương 2: [x, z, bán kính], chỉ có cỏ hoa, không có cây to mọc xuyên đồ vật hay che mặt nhân vật (map/wild.js).
export const CLEAR = [[33, -130, 8], [25, -128, 6], [27, -135, 4], [16.6, -131, 3], [-98, -180, 8], [-65, -305, 10], [-50, -251, 11], [-156, 20, 17], [-140, -90, 9], [-80, -186, 6], [-135, -346, 6], [-138, -354, 6], [-147, -356, 9], [47, -30, 3]];
// Chương 3 (ch3/garden.js): để riêng vì CLEAR còn định hình vành đồi (map/rings.js), thêm vào đó là đất đổi theo.
// Thuê thủy thủ (crew/crew.js): lò thuốc súng, bãi đóng hòm, đống lửa dụ tàu.
// Chương 4 (ch4/town.js): trại ngoài cổng Sylvalen của Trấn Dawnlight.
const CLEAR3 = [[133, -757, 12], [155, -905, 8], [151, -907, 5], [182, -625, 8], [288, -454, 9], [-9, -115, 12], [-180, -9, 10], [-50, -273, 10],
  // mười chuỗi phụ Chương 4 (ch4/chains): bãi chôn, trại Khăn Đỏ, xe bột, cây của Wick, khe đá, lá phổi, chỗ rình, bìa rừng của thầy gọi hồn
  [401.2, -384, 8], [466, -424, 10], [313, -279, 7], [336, -271, 7], [190, -405, 8], [214, -349, 4], [420, -361, 7], [436, -413, 7],
  // chỗ của mười chuỗi phụ (ch3/chains)
  [15, -627, 9], [119, -887, 8], [162, -781, 7], [189, -775, 11], [2, -934, 5], [13, -953, 9], [45, -967, 10], [-94, -757, 10], [-85, -911, 10], [98, -729, 9], [89, -690, 13], [-11, -618, 8], [-23, -634, 5], [128, -536, 5], [101, -562, 8], [143, -607, 10], [281, 24, 13], [281, 9, 9], [306, -31, 4]];
const STAGES = [...CLEAR, ...CLEAR3];
export const isStage = (x, z) => inXom(x, z) || STAGES.some(([u, v, r]) => Math.hypot(x - u, z - v) < r);
