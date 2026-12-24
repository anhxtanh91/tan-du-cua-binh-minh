import {
  $add, $consts, $fmt, $len, $mul, BaseMaterial3D, Color, Dict, GdObject, Image, ImageTexture, Rect2, 
  StandardMaterial3D, TAU, Tween, Vector2, Vector3,
} from './gd.js';
import { Fishing } from './fishing.js';
import { SaveManager } from './saveManager.js';

const POINTS = [new Vector3(-10.6, 0, 21), new Vector3(-14, 0, 20.5), new Vector3(-17.5, 0, 21)];
const KEY = 'sq06';

export class Haldor extends GdObject {
  h = null;
  q = null;
  pieces = [];
  hook = null;
  held_plate = null;
  fishing = new Fishing();

  mat(s) {
    let m = new StandardMaterial3D();
    m.albedo_color = new Color(s);
    return m;
  }

  tick() {
    if (this.h._cur_zone !== 'village') {
      return;
    }
    let t = this.h._time_acc;
    this.hook.position.x = -0.18 + 0.1 * Math.sin(t * 11);
    this.hook.rotation.z = 0.22 * Math.cos(t * 11);
    for (let i = 0; i < 3; i++) {
      if (this.pieces[i].visible) {
        this.pieces[i].get_child(3).position.y = 0.87 + 0.14 * Math.sin(4 * t + i);
      }
    }
  }

  update_pieces() {
    let side = this.q.get_ref();
    for (let i = 0; i < 3; i++) {
      this.pieces[i].visible = side.st(KEY) === 1 && (side.st('plates') & (1 << i)) === 0;
    }
  }

  collect(i) {
    let side = this.q.get_ref();
    if (!this.pieces[i].visible) {
      return;
    }
    let bits = (side.st('plates') | (1 << i));
    side.set_st('plates', bits);
    SaveManager.give_item($fmt('rust%d', i), true);
    this.update_pieces();
    this.h._play_sfx('clang', -8, 1.4);
    this.h._toast($fmt('Giáp sắt cũ • %d / 3', (bits & 1) + ((bits >> 1) & 1) + (bits >> 2)));
    if (bits === 7) {
      side.set_st('last_plate', i);
      side.set_st(KEY, 2);
      this.ambush(i);
    }
  }

  ambush(i) {
    let crab = this.q.get_ref()._spawn_enemy('village', 'river_crab', new Dict({ display_name: 'Sinh Vật Rìa Suối', max_hp: 104, dmg: 12, speed: 3.8, gold_drop: 0, sheet_path: '', bounds: new Rect2(-19, 15, 15, 10) }), $add(POINTS[i], new Vector3(0, 0, 1.32)));
    let img = Image.create(25, 14, false, Image.FORMAT_RGBA8);
    let rows = ['..v..v.............v..v..', '.vpb.v.............v.bpv.', 'vppbbv.............vbbppv', 'vpppbv..r.......r..vbpppv', '.vbbv..bvbbbbbbbvb..vbbv.', '..bb..bbvpppppppvbb..bb..', '...bbbvvppvvvvvppvvbbb...', '.....bvvrwvvvvvwrvvb.....', '..bbbbvvrrvvvvvrrvvbbbb..', '.bb..bbvvvvvvvvvvvbb..bb.', 'bb.bbb.bbbpppppbbb.bbb.bb', '..bb..bb.bbbbbbb.bb..bb..', '.bb..bb...........bb..bb.', '....bb.............bb....'];
    let colors = new Dict({ v: '463364', p: '9460bc', b: '181329', r: 'ff3941', w: 'fff4c5' });
    for (let y = 0; y < rows.size(); y++) {
      for (let x = 0; x < $len(rows[y]); x++) {
        if (colors.has(rows[y][x])) {
          img.set_pixel(x, y, new Color(colors[rows[y][x]]));
        }
      }
    }
    crab._spr.texture = ImageTexture.create_from_image(img);
    crab._spr.pixel_size = 0.092;
    crab._spr.offset = new Vector2(0, 7);
    crab._spr.billboard = BaseMaterial3D.BILLBOARD_ENABLED;
    this.h._spawn_hit_burst_3d($add(crab.global_position, $mul(Vector3.UP, 0.3)), Color.AQUA, 2, Color.WHITE, 14);
    crab.died.connect((...a) => this.defeat(...a));
  }

  defeat() {
    let side = this.q.get_ref();
    if (side.st(KEY) !== 2) {
      return;
    }
    side.set_st(KEY, 3);
    SaveManager.give_item('black_scale', true);
    this.h._toast('Mảnh Vảy Đen • Trở lại gặp Haldor');
  }

  async talk() {
    let side = this.q.get_ref();
    this.h._face_each_other('haldor');
    const m1 = side.st(KEY);
    if (m1 === 0) {
      await this.h._say([['Haldor', 'Sống ở biển cả đời, về già tưởng được yên thân bên con suối nhỏ này... vậy mà ngay cả cá ở đây cũng bỏ đi hết rồi.'], ['Kael', 'Chuyện gì đã xảy ra với dòng suối vậy?'], ['Haldor', 'Nhìn dòng nước chảy xuôi ra hướng Bến Cảng kia đi. Sáng nay ta vớt được toàn mảnh giáp sắt rỉ sét trôi dạt vào bờ.'], ['Haldor', 'Không biết ngoài biển hay trên thượng nguồn đang có chuyện gì... Ngươi trẻ khỏe, ra đoạn suối phía Tây kiểm tra giúp ta xem. Coi chừng thứ gì đó đang ẩn dưới đáy nước.']]);
      side.set_st(KEY, 1);
      this.update_pieces();
      this.h._toast('Dấu Sắt Bên Suối • Tìm 3 mảnh giáp phía Tây');
    } else if (m1 === 1 || m1 === 2) {
      await this.h._say([['Haldor', 'Men theo bờ bên này, về phía Tây. Nhớ để mắt tới những chỗ nước sủi bọt.']]);
    } else if (m1 === 3) {
      this.hook.hide();
      this.held_plate.show();
      let turn = this.h.create_tween().set_pause_mode(Tween.TWEEN_PAUSE_PROCESS);
      turn.tween_property(this.held_plate, 'rotation:y', TAU, 1.8);
      await this.h._say([['Haldor', 'Chết tiệt... đây không phải giáp của lính làng Peacehaven. Kiểu rèn này là của đội tuần tra tuyến Bến Cảng...'], ['Haldor', 'Mà chúng ta lại tìm thấy chúng ngay ở con suối nối thẳng từ ngoài đó về.']]);
      this.held_plate.hide();
      this.hook.show();
      let n = await side._choose(['Cho Haldor xem cả Mảnh Vảy Đen', 'Giấu chiếc vảy, chỉ kể chuyện con quái']);
      if (n === 0) {
        await this.h._say([['Kael', 'Không chỉ có giáp đâu, tôi còn đánh bắt được thứ này dưới suối.'], ['Haldor', 'Quả nhiên... thứ bóng tối ngoài biển đang lan ngược vào đất liền rồi. Ta không còn trẻ để cầm gươm nữa, nhưng ta biết cách sống sót.'], ['Haldor', 'Cầm lấy thứ này đi, khi nào ra tới Bến Cảng, chắc chắn ngươi sẽ cần nó.'], ['Haldor', 'Đừng vào trấn. Ngay trước cổng Dawnlight, rẽ xuống bờ suối rồi men theo rừng về tây nam. Qua cầu là tới cảng. Hải đăng ở phía tây bến.']]);
      } else {
        await this.h._say([['Kael', 'Chỉ là một con quái sông hoang thôi, tôi xử lý rồi. Chắc đám lính đánh rơi đồ khi đi tuần.'], ['Haldor', 'Ngươi không giỏi nói dối đâu, nhóc ạ. Nhưng thôi, ta cũng chẳng ép. Ít nhất ngươi đã dọn sạch dòng suối giúp ta. Cầm ít tiền đi đường này.']]);
      }
      await this.h._say([['Haldor', 'Lưỡi câu này ta vừa mài xong. Thử ở cầu gỗ sau lưng ta đi. Có cá thì đem về đây, ta mua.']]);
      this.reward(n);
    } else if (m1 === 4) {
      let price = this.fish_price();
      if (price > 0) {
        if (await side._choose([$fmt('Bán cả giỏ cá • %d vàng', price), 'Giữ cá']) === 0) {
          this.sell();
        }
      } else {
        await this.h._say([['Haldor', 'Thử cầu gỗ sau lưng ta, cầu nhỏ dưới khúc suối phía nam hoặc cầu tàu ngoài biển. Đợi phao chìm rồi hẵng giật nhé.']]);
      }
    }
    this.h._sync_hud();
  }

  reward(n) {
    let side = this.q.get_ref();
    if (side.st(KEY) !== 3 || !SaveManager.has_item('black_scale')) {
      return;
    }
    side.set_st(KEY, 4);
    side.set_sq(KEY, n === 0 ? 'SHARE' : 'HIDE');
    for (let i = 0; i < 3; i++) {
      SaveManager.take_item($fmt('rust%d', i));
    }
    SaveManager.give_item('steel_hook', true);
    if (n === 0) {
      SaveManager.take_item('black_scale');
      SaveManager.give_item('survival', true);
      if (side.apiary.remaining > 0) {
        side.apiary.normal_hp += 15;
        this.h._p_max_hp = side.apiary.normal_hp * 0.9;
      } else {
        this.h._p_max_hp += 15;
      }
      this.h._p_hp = Math.min(this.h._p_hp + 15, this.h._p_max_hp);
    } else {
      SaveManager.add_gold(35);
    }
    this.h._toast((n === 0 ? 'Bí Kíp Sinh Tồn • +15 HP tối đa' : '+35 vàng') + ' • Mở câu cá');
  }

  fish_price() {
    let total = 0;
    for (let i = 0; i < Fishing.FISH.size(); i++) {
      total += $mul(this.q.get_ref().st($fmt('fish%d', i)), Fishing.VALUE[i]);
    }
    return total;
  }

  sell() {
    let total = this.fish_price();
    for (let i = 0; i < Fishing.FISH.size(); i++) {
      this.q.get_ref().set_st($fmt('fish%d', i), 0);
    }
    SaveManager.add_gold(total);
    this.h._toast($fmt('Bán cá • +%d vàng', total));
  }
}
$consts(Haldor, { POINTS, KEY, });
