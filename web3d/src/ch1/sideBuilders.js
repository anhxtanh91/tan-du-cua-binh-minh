// Khu vực cho 4 nhiệm vụ phụ Chương 1 (02b.Nhiem_vu_phu_chuong_1.md):
//  - garan_house : nhà Garan (lò rèn tắt lửa, Toby nằm trên giường)            — SQ_01
//  - grove       : Khu Rừng Thiêng phía Tây Rừng Dawnlight, Đá Tâm Dương       — SQ_01
//  - well        : Giếng cổ bìa Nam Rừng Dawnlight + 3 manh mối               — SQ_02
//  - camp        : Trại cướp rừng Đông Nam                                    — SQ_02
//  - wagon       : Đoạn đường mòn phía Đông, xe hàng bị lật                     — SQ_03
// Cùng các đạo cụ thêm vào làng (mộ mới, quầy thuốc của Soren) và lối đi trong Rừng Dawnlight.
import {
  $consts, GdObject, StandardMaterial3D, Vector2,
} from './gd.js';

const LAKE_TRAIL = [new Vector2(0, -9.2), new Vector2(0, -7.4), new Vector2(1.8, -4.6), new Vector2(1.9, -1.6), new Vector2(3.6, 0.9), new Vector2(7, 0.3), new Vector2(10, -1.6), new Vector2(13, 0.5), new Vector2(16, 2.2), new Vector2(20, 2.6), new Vector2(23.5, 1.2), new Vector2(26, -1.4), new Vector2(29, 0.4), new Vector2(31.2, 0.5)];

export class SideBuilders extends GdObject {

  static _mat(c, rough = 0.9) {
    let m = new StandardMaterial3D();
    m.albedo_color = c.copy();
    m.roughness = rough;
    return m;
  }
}
$consts(SideBuilders, { LAKE_TRAIL, });
