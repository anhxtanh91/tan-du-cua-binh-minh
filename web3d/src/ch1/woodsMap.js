// v1.03 — Rừng Dawnlight mở rộng (người dùng: "map không chỉ là mảnh đất trống... có đường đi chỗ rẽ trái chỗ rẽ phải,
// phong cảnh đẹp, khe suối nước chảy dưới cầu gỗ, thung lũng núi non").
// 
// Bản đồ ~114 x 72 m (cũ 26 x 21 m):
//  - Đường mòn sỏi uốn lượn từ cổng làng (Đông) vào khoảng rừng trung tâm, rẽ nhánh tới:
//    xe hàng lật (Đông Bắc), thung lũng lên Vách Đá (Bắc), Rừng Thiêng (Tây), giếng cổ (Nam), hang sói (Tây Nam).
//  - Suối đổ xuống từ thác trên dãy núi phía Bắc, uốn qua rừng rồi chảy ra mép Tây; 3 cầu gỗ ở chỗ đường mòn vượt suối.
//  - Đồi cỏ nhiều tầng giữa các nhánh đường, dãy núi cao phía Bắc, rừng thông dày, đá ven suối, bụi cỏ hoa dại.
// Mặt đất là lưới cao độ (lòng suối lõm xuống), mọi thứ khác đứng ở y = 0.
import {
  $add, $c, $consts, $int, $mul, $neg, $sub, Dict, GdObject, Rect2, Vector2, Vector3,
} from './gd.js';

const RECT = new Rect2(-57, -36, 114, 72);
// Điểm neo dùng chung cho các script nhiệm vụ (toạ độ cục bộ trong khu "woods")
const ANCHORS = new Dict({ bee_oak: new Vector3(-34, 0, -9), village_exit: new Vector3(55.6, 0, 4), village_spawn: new Vector3(55.6, 0.05, 4), wagon_exit: new Vector3(41, 0, -34.4), wagon_spawn: new Vector3(41, 0.05, -34.4), cliff_exit: new Vector3(-9, 0, -34.4), cliff_spawn: new Vector3(-9, 0.05, -34.4), grove_exit: new Vector3(-55.6, 0, -8), grove_spawn: new Vector3(-55.6, 0.05, -8), well_exit: new Vector3(-3, 0, 34.4), well_spawn: new Vector3(-3, 0.05, 34.4), den_exit: new Vector3(-20, 0, 34.4), den_spawn: new Vector3(-20, 0.05, 34.4), hub: new Vector3(-9, 0, 2), relic: new Vector3(-13.6, 0, -2.6), ruin: new Vector3(-14.4, 0, -6), deer: new Vector3(24, 0, -5.6), herb: new Vector3(-19, 0, 6), chest: new Vector3(-30, 0, -10.6) });
const PATHS = new Dict({ main: [new Vector2(58, 4), new Vector2(51, 4), new Vector2(46, 6.3), new Vector2(41, 4.8), new Vector2(38, 0.4), new Vector2(32, -2), new Vector2(24, -1.2), new Vector2(16, 1.2), new Vector2(10, 2.6), new Vector2(3, 4.2), new Vector2(-4, 3.2), new Vector2(-9, 2)], wagon: [new Vector2(32, -2), new Vector2(31, -7), new Vector2(34, -11), new Vector2(39, -14), new Vector2(38, -19), new Vector2(36, -23), new Vector2(40, -28), new Vector2(41, -35.4)], cliff: [new Vector2(-9, 2), new Vector2(-11, -7), new Vector2(-6, -15), new Vector2(-8, -24), new Vector2(-9, -35.4)], grove: [new Vector2(-9, 2), new Vector2(-18, 0), new Vector2(-27, -5), new Vector2(-33, -4), new Vector2(-38, -1), new Vector2(-43, -3), new Vector2(-47, -8), new Vector2(-51, -9), new Vector2(-59, -8)], south: [new Vector2(-9, 2), new Vector2(-6.8, 7), new Vector2(-3, 12), new Vector2(-3, 16), new Vector2(-3, 22), new Vector2(-3, 26), new Vector2(-3, 38)], den: [new Vector2(-3, 25), new Vector2(-7.5, 27.5), new Vector2(-17.5, 30), new Vector2(-20, 34), new Vector2(-20, 38)] });

export class Woods extends GdObject {

  static smooth(pts, step_m = 1) {
    // Catmull-Rom qua các điểm điều khiển, lấy mẫu mỗi ~step_m mét.
    let out = [];
    let n = pts.size();
    for (let i = 0, n1 = n - 1; i < n1; i++) {
      let p0 = $c(pts[Math.max(i - 1, 0)]);
      let p1 = $c(pts[i]);
      let p2 = $c(pts[i + 1]);
      let p3 = $c(pts[Math.min(i + 2, n - 1)]);
      let steps = Math.max(2, $int(p1.distance_to(p2) / step_m));
      for (let s = 0, n2 = steps; s < n2; s++) {
        let t = s / steps;
        let t2 = t * t;
        let t3 = t2 * t;
        out.push($mul(0.5, $add($add($add($mul(2, p1), $mul($add($neg(p0), p2), t)), $mul($sub($add($sub($mul(2, p0), $mul(5, p1)), $mul(4, p2)), p3), t2)), $mul($add($sub($add($neg(p0), $mul(3, p1)), $mul(3, p2)), p3), t3))));
      }
    }
    out.push($c(pts[n - 1]));
    return out;
  }
}
$consts(Woods, { RECT, ANCHORS, PATHS, });
