import {
  $add, $c, $consts, $int, BaseMaterial3D, Color, Dict, GdObject, Rect2, StandardMaterial3D, Vector2, Vector3, 
  fposmod,
} from './gd.js';
import { flip3 } from '../map/flip.js';
import { Woods } from './woodsMap.js';
import { SaveManager } from './saveManager.js';

const OAK = Woods.ANCHORS.bee_oak;
const HOME = flip3(34, 0, 26);
const KEY = 'sq05';

export class Apiary extends GdObject {
  flight = [];
  q = null;
  h = null;
  orin = null;
  hive = null;
  smoker = null;
  swarm = [];
  remaining = 0;
  normal_hp = 100;

  mat(c) {
    let m = new StandardMaterial3D();
    m.albedo_color = new Color(c);
    return m;
  }

  spawn() {
    this.hive.show();
    let queen = this.q.get_ref()._spawn_enemy('woods', 'queen', new Dict({ display_name: 'Ong Chúa Đột Biến', max_hp: 135, dmg: 13, speed: 3.7, gold_drop: 0, venom: true, bounds: new Rect2(OAK.x - 5, OAK.z - 4, 10, 12), sheet_path: '' }), $add(OAK, new Vector3(0, 0, 1.6)));
    queen._spr.texture = $c(this.swarm[0].texture);
    queen._spr.pixel_size = 0.085;
    queen._spr.offset = new Vector2(0, 12);
    queen._spr.billboard = BaseMaterial3D.BILLBOARD_ENABLED;
    queen.died.connect((...a) => this.defeated(...a));
  }

  defeated() {
    let side = this.q.get_ref();
    if (side.st(KEY) !== 1) {
      return;
    }
    side.set_st(KEY, 2);
    this.hive.hide();
    this.h._spawn_hit_burst_3d($add(this.hive.global_position, Vector3.UP), Color.GOLD, 2, Color.ORANGE, 16);
    SaveManager.give_item('dark_jar', true);
    SaveManager.give_item('wax', true);
    this.h._toast('Hũ Mật Đen + Mảnh Sáp Sạch • Về gặp Orin');
  }

  relocate() {
    this.orin.position = flip3(3, 0, 3);
    this.smoker.hide();
  }

  tick(dt) {
    this.tick_honey(dt);
    let s = this.q.get_ref().st(KEY);
    let t = this.h._time_acc;
    this.smoker.rotation.z = s < 2 ? 0.28 * Math.sin(17 * t) : 0;
    for (let i = 0; i < this.swarm.size(); i++) {
      let bee = $c(this.swarm[i]);
      bee.visible = s < 2 && (s === 1 || i < 6);
      if (!bee.visible) {
        continue;
      }
      let p = HOME.copy();
      if (s === 1) {
        let u = fposmod(i * 0.172 + t * 0.055, 1);
        if (i >= 61) {
          p = $add(OAK, new Vector3(0, 0, 0.75));
        } else if (i >= 29) {
          let at = fposmod((i - 29) / 32 + t * 0.038, 1) * (this.flight.size() - 1);
          let point = this.flight[$int(at)].lerp(this.flight[$int(at) + 1], at - $int(at));
          p = new Vector3(point.x, 0, point.y);
        } else if (i >= 5) {
          let path = [HOME.copy(), new Vector3(1.5, 0, 20), new Vector3(-2, 0, 13), new Vector3(-7, 0, 7), new Vector3(-12, 0, 1), new Vector3(-18, 0, 0), new Vector3(-24, 0, 0)];
          p = path[$int(u * 6)].lerp(path[$int(u * 6) + 1], fposmod(u * 6, 1));
        }
      }
      bee.position = $add(p, new Vector3(0.7 * Math.cos(t * 4 + i), 1.45 + 0.34 * Math.sin(t * 7 + i), 0.52 * Math.sin(t * 3 + i)));
      bee.scale.y = 0.83 + 0.26 * Math.sin(33 * t + i);
    }
  }

  reduce_hp() {
    this.normal_hp = this.h._p_max_hp;
    this.h._p_max_hp = this.normal_hp * 0.9;
    this.h._p_hp = Math.min(this.h._p_hp, this.h._p_max_hp);
  }

  drink() {
    let side = this.q.get_ref();
    if (this.remaining > 0 || side.st('honey') < 1) {
      return;
    }
    side.set_st('honey', side.st('honey') - 1);
    this.remaining = 5;
    SaveManager.s('ch01_side/honey_time', this.remaining);
    this.reduce_hp();
    this.h._toast('Mật Đen • −10% HP tối đa trong 5 giây');
  }

  tick_honey(dt) {
    if (this.remaining <= 0) {
      return;
    }
    let step = Math.min(dt, this.remaining);
    this.h._p_st = Math.min(this.h._p_max_st, this.h._p_st + this.h._p_max_st * 0.12 * step);
    this.remaining -= step;
    SaveManager.s('ch01_side/honey_time', this.remaining);
    if (this.remaining <= 0) {
      this.h._p_max_hp = this.normal_hp;
    }
  }

  async talk() {
    let side = this.q.get_ref();
    this.h._face_each_other('beekeeper');
    const m1 = side.st(KEY);
    if (m1 === 0) {
      await this.h._say([['Orin', 'Cút ra chỗ khác đi, nhóc. Lũ ong của ta đang phát điên lên rồi. Ngươi không muốn mặt sưng vù lên như quả bí ngô đâu.']]);
      let n = await side._choose(['Tò mò • Tại sao đàn ong lại hung dữ thế?', 'Thực tế • Tôi có thể giúp ông kiểm tra ngoài đó.']);
      if (n === 0) {
        await this.h._say([['Orin', 'Ngươi nhìn đi. Cả đời ta nuôi ong chưa bao giờ thấy mật đặc và hôi hám như thế này.'], ['Orin', 'Cứ mỗi khi hoàng hôn xuống, cả đàn lại bay tuốt ra ngoài vòm kết giới vàng, hướng về gốc cây sồi mục sâu trong Rừng Dawnlight.'], ['Orin', 'Thứ gì ở ngoài đó đang đầu độc chúng.']]);
      } else {
        await this.h._say([['Orin', 'Gan lắm. Nếu ngươi không ngại vài vết đốt thì cứ lần theo đường bay của chúng mà ra rìa rừng.'], ['Orin', 'Phá hủy cái ổ bệnh hoạn đó giúp ta... trước khi lũ ong tràn ngược vào cắn chết cả làng.']]);
      }
      side.set_st(KEY, 1);
      this.spawn();
      this.h._toast('Mật Đen • Theo đàn ong qua cổng Đông');
    } else if (m1 === 1) {
      await this.h._say([['Orin', 'Qua cổng Đông rồi băng qua cầu. Từ ngã tư trong rừng, đi về phía Rừng Thiêng. Đàn ong sẽ rẽ lên phía bắc, chỗ gốc sồi mục. Cẩn thận cái ngòi của ong chúa đấy.']]);
    } else if (m1 === 2) {
      await this.h._say([['Orin', 'Về rồi à? Lạ thật... tiếng vo ve quanh chòi ta bỗng nhiên im bặt. Ngươi tìm thấy gì ngoài đó?']]);
      let n = await side._choose(['Đốt tổ ong nhiễm bệnh', 'Đưa Orin xem Hũ Mật Đen', 'Khuyên Orin dọn vào làng']);
      let kael = ['Tôi đã thiêu rụi cái tổ đó rồi. Thứ mật đen ấy không dùng được đâu.', 'Tôi thu được một ít mật đen này. Có vẻ nó chứa thứ năng lượng rất lạ.', 'Rừng Dawnlight đang biến đổi rồi. Ông nên dọn chòi vào sâu bên trong kết giới đi.'];
      let answer = ['Đúng rồi... tiếc thì tiếc, nhưng giữ lại thứ đó chỉ tổ rước họa vào thân. Cảm ơn ngươi.', 'Ngươi định giữ thứ quái quỷ đó à? Thôi tùy ngươi... ta không dám chạm vào đâu. Cứ cầm lấy 3 lọ này đi, nhưng uống vào đừng có trách ta.', 'Chà, chắc ta cũng chẳng bám trụ nổi ở đây lâu nữa. Cầm lấy cái này đi, coi như lời cảm ơn của một lão già bướng bỉnh.'];
      if (n === 1) {
        this.orin.position.z -= 0.38;
      }
      await this.h._say([['Kael', $c(kael[n])], ['Orin', $c(answer[n])]]);
      this.reward(n);
    } else if (m1 === 3) {
      if (side.sq(KEY) === 'MOVE' && $int(SaveManager.g('kael_status/current_chapter', 1)) >= 2) {
        await this.h._say([['Kael', 'Ông nghe tin gì về lính tuần tra không?'], ['Orin', 'Nghe bảo họ chặn cả xe chở mật trước cổng Dawnlight. Cứ men bìa rừng về đông bắc. Dân chài vẫn dùng lối ấy để lên đây đổi muối lấy sáp.']]);
      } else {
        await this.h._say([['Orin', 'Khi nào hoa nở lại, ta sẽ để dành cho ngươi hũ mật đầu mùa.']]);
      }
    }
    this.h._sync_hud();
  }

  reward(n) {
    let side = this.q.get_ref();
    if (side.st(KEY) !== 2 || !SaveManager.has_item('dark_jar')) {
      return;
    }
    side.set_st(KEY, 3);
    side.set_sq(KEY, ['BURN', 'KEEP', 'MOVE'][n]);
    SaveManager.take_item('dark_jar');
    if (n === 0) {
      SaveManager.add_gold(15);
      side.set_st('medium', side.st('medium') + 2);
      this.h._toast('Kháng Độc +5% • 2 Bình Máu vừa [4] • 15 vàng');
    } else if (n === 1) {
      side.set_st('honey', side.st('honey') + 3);
      SaveManager.add_rot(1);
      this.h._toast('3 Lọ Mật Đen [3] • Mục rữa +1');
    } else if (n === 2) {
      side.set_st('honey', side.st('honey') + 1);
      SaveManager.give_item('raw_cloak', true);
      this.relocate();
      this.h._toast('Áo Choàng Da Thô • 1 Lọ Mật Đen [3]');
    }
  }
}
$consts(Apiary, { OAK, HOME, KEY, });
