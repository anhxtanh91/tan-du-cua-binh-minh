// v1.35 — Cao độ trong làng Peacehaven theo ảnh mẫu của người dùng (assets/source/octo_ref2/village_ref.png):
// cả làng nằm trên vài TẦNG ĐẤT RỘNG chạy liền nhiều nhà (không phải mỗi nhà một mẩu đất riêng).
// Vách đất rêu bao quanh từng tầng, mép cỏ bo tròn rủ xuống, bậc thang gỗ ở chỗ đường đi cắt qua mép tầng.
// 
//   Tầng Bắc (cao 1.38):      quảng trường giếng, chợ Bramwell, nhà Rolf, nhà Hanna + vườn, nhà Maren + sân rào, đất phía sau tới hàng rào làng.
//   Tầng Bắc trên (cao 2.36): căn nhà phía Bắc, lùi vào trong tầng Bắc một bậc.
//   Sân Tây liền quảng trường (cao 1.38):  lò rèn, nhà Garan.
//   Nền nhà thờ (cao 2.96):   nhà thờ lùi vào trên nền cao hai cốt, sân trước rộng ở tầng Bắc (người dùng yêu cầu).
//   Mặt bằng thấp (0):       chân thang cổng Tây/Nam,
//                            cả dải nhà phía Nam (căn nhà phía Nam, nhà bà Elma, nhà Fenn — người dùng muốn hạ một cốt).
// 
// Cách làm: làng vẫn dựng ở y = 0 (ch1_builders + các module nhiệm vụ), rồi build() nâng mọi nút con nằm trong
// một tầng lên đúng độ cao tầng đó (đường đất thì để nguyên, bị mặt tầng che). Nhân vật di chuyển được ghim
// theo ground_y() mỗi khung hình (peacehaven_3d), nên đường đi của NPC không cần ghi độ cao.
import { $c, $consts, $float, $sub, $t, Dict, GdObject, Geometry2D, Vector2, clampf } from './gd.js';

// Các tầng: điểm điều khiển đường viền (khép kín, nối bằng Catmull-Rom), độ cao mặt tầng, độ cao chân vách.
const SHELVES = [new Dict({ name: 'north', h: 1.38, base: 0, pts: [new Vector2(-22.8, -2.4), new Vector2(-22.8, 2.6), new Vector2(-22.55, 6.5), new Vector2(-22.15, 10.6), new Vector2(-21.2, 11.85), new Vector2(-12, 11.9), new Vector2(-4.4, 11.85), new Vector2(-3.75, 10.8), new Vector2(-3.55, 7.75), new Vector2(-2.95, 7.05), new Vector2(3.5, 7), new Vector2(9, 6.75), new Vector2(14, 7.1), new Vector2(19, 7), new Vector2(21.9, 6.9), new Vector2(22.6, 5.8), new Vector2(22.8, 0), new Vector2(23.3, -4.2), new Vector2(24.2, -5), new Vector2(29, -5), new Vector2(33, -6.3), new Vector2(36, -5), new Vector2(39, -5), new Vector2(45, -6), new Vector2(46, -13), new Vector2(44, -18), new Vector2(38, -24), new Vector2(29, -28), new Vector2(23, -27), new Vector2(21.8, -21), new Vector2(20, -18), new Vector2(18, -17.3), new Vector2(14.4, -17.2), new Vector2(10.2, -17.4), new Vector2(7.4, -18.8), new Vector2(6.6, -22), new Vector2(0, -23), new Vector2(-8, -22), new Vector2(-13, -23.7), new Vector2(-17.4, -23.2), new Vector2(-19.7, -21.5), new Vector2(-21.6, -16.5), new Vector2(-22.4, -11), new Vector2(-22.8, -8)] }), new Dict({ name: 'north_hi', h: 2.36, base: 1.38, pts: [new Vector2(-8.7, -14.6), new Vector2(-7.9, -14), new Vector2(0, -14), new Vector2(8.2, -14), new Vector2(9, -14.6), new Vector2(8.4, -16.2), new Vector2(6.8, -18.4), new Vector2(5.9, -21.4), new Vector2(0, -22.4), new Vector2(-7.4, -21.4), new Vector2(-8.7, -20.2)] }), new Dict({ name: 'church', h: 2.96, base: 1.38, pts: [new Vector2(-21.1, -5), new Vector2(-20, -4.32), new Vector2(-10, -4.32), new Vector2(-9.1, -5.2), new Vector2(-9.1, -16), new Vector2(-9.55, -21.3), new Vector2(-12.3, -22.6), new Vector2(-16.8, -22.65), new Vector2(-19.52, -21), new Vector2(-20.7, -16), new Vector2(-21.3, -10)] }), new Dict({ name: 'ridge', h: 2.32, base: 1.38, pts: [new Vector2(23, -17), new Vector2(25, -15), new Vector2(34, -15), new Vector2(37, -16), new Vector2(35.65, -21.3), new Vector2(28, -24), new Vector2(23.5, -24)] })];
// Ít bậc thang thôi (người dùng: "đừng cho mỗi nhà 1 cái") — mỗi tầng một lối lên chung.
// Bậc thang khoét lõm vào vách tầng như ảnh mẫu (hai bên là vách đất, không hở):
// tầng, điểm trên mép tầng (x, z), hướng đi xuống (x, z), bề rộng.
const STAIRS = [['north', new Vector2(15, -17.2), Vector2.UP.copy(), 2.7], ['north', new Vector2(-14.6, 11.9), Vector2.DOWN.copy(), 3.2], ['north', new Vector2(0, 7), Vector2.DOWN.copy(), 4.8], ['north', new Vector2(-22.8, 0), Vector2.LEFT.copy(), 3.3], ['north', new Vector2(20.2, 7), Vector2.DOWN.copy(), 3.4], ['north', new Vector2(26, -5), Vector2.DOWN.copy(), 2.8], ['north', new Vector2(37, -5), Vector2.DOWN.copy(), 2.3], ['ridge', new Vector2(31, -15), Vector2.DOWN.copy(), 2.4], ['church', new Vector2(-14.6, -4.32), new Vector2(0, 1), 4], ['north_hi', new Vector2(4.6, -14), new Vector2(0, 1), 1.95]];
const RUN = 0.31; // chiều sâu mỗi bậc
let _outlines = []; // PackedVector2Array cho từng tầng (đã làm mượt + gợn nhẹ)
let _stair_info = []; // [top2, out2, width, base, hgt, L]

export class VillageLevels extends GdObject {

  /** Nạp đường viền tầng và bậc thang đã tính sẵn lúc nướng thế giới (world.json, mục "levels"). */
  static set_data(outlines, stairs) {
    _outlines = outlines.map((p) => p.reduce((o, v, i) => { if (i % 2) o.push(new Vector2(p[i - 1], v)); return o; }, []));
    _stair_info = stairs.map((s) => [new Vector2(...s[0]), new Vector2(...s[1]), ...s.slice(2)]);
  }

  // Độ cao mặt đất trong làng tại (x, z). with_stairs: tính cả dốc bậc thang.
  static ground_y(x, z, with_stairs = true) {
    let p = new Vector2(x, z);
    let best = 0;
    for (let i = 0, n1 = SHELVES.size(); i < n1; i++) {
      let hh = $float(SHELVES[i].h);
      if (hh > best && $t(Geometry2D.is_point_in_polygon(p, _outlines[i]))) {
        best = hh;
      }
    }
    if (with_stairs) {
      for (const si of _stair_info) {
        let top = $c(si[0]);
        let out = $c(si[1]);
        let rel = $sub(p, top);
        let along = rel.dot(out);
        let side = Math.abs(rel.dot(new Vector2(-out.y, out.x)));
        let L = $float(si[5]) + 0.3;
        if (side < $float(si[2]) * 0.5 + 0.05 && along > -0.05 && along < L) {
          let y = $float(si[3]) + $float(si[4]) * (1 - clampf(along / L, 0, 1));
          best = Math.max(best, y);
        }
      }
    }
    return best;
  }
}
$consts(VillageLevels, { SHELVES, STAIRS, RUN, });
