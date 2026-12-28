import {
  $add, $c, $consts, $int, BaseMaterial3D, Color, Dict, GdObject, Rect2, Sprite3D, SpriteBase3D, StandardMaterial3D, Vector2, Vector3,
  fposmod, load,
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
  _hive_2d = null;
  smoker = null;
  swarm = [];
  remaining = 0;
  normal_hp = 100;

  mat(c) {
    let m = new StandardMaterial3D();
    m.albedo_color = new Color(c);
    return m;
  }

  _ensure_hive_2d() {
    if (this._hive_2d || !this.hive) return;
    // Ẩn khối tổ ong 3D cũ, thay bằng sprite 2D tổ ong nhiễm mật đen cùng phong cách boss cua
    if ('mesh' in this.hive) this.hive.mesh = null;
    if (this.hive.get_children) {
      for (const ch of this.hive.get_children()) {
        if (ch && ch !== this._hive_2d) ch.visible = false;
      }
    }
    const spr = new Sprite3D();
    Object.assign(spr, {
      texture: load('res://assets/hd2d/beehive_2d.png'),
      hframes: 1,
      vframes: 1,
      frame: 0,
      pixel_size: 0.022,
      offset: new Vector2(0, 72),
      flip_h: false,
      billboard: BaseMaterial3D.BILLBOARD_ENABLED,
      alpha_cut: SpriteBase3D.ALPHA_CUT_DISCARD,
      shaded: true,
      cast_shadow: 1,
      position: new Vector3(0, 0, 0),
    });
    this.hive.add_child(spr);
    this._hive_2d = spr;
  }

  spawn() {
    this._ensure_hive_2d();
    this.hive.show();
    if (this._hive_2d) this._hive_2d.visible = true;
    // Đồng bộ cấu hình sheet 12x24 8 hướng giống river_crab để boss không bao giờ biến mất
    let queen = this.q.get_ref()._spawn_enemy('woods', 'queen', new Dict({
      display_name: 'Ong Chúa Đột Biến',
      max_hp: 135,
      dmg: 13,
      speed: 3.7,
      gold_drop: 0,
      venom: true,
      sheet_path: 'res://assets/boss_hd8/queen.png',
      rows: 24,
      px: 0.044,
      tall: 2.35,
      windup_t: 0.56,
      cd_base: 1.48,
      reach: 2.1,
      hit: { kind: 'giậm', range: 2.5, r: 1.75 },
      gore: 'ong',
      bounds: new Rect2(OAK.x - 5, OAK.z - 4, 10, 12),
    }), $add(OAK, new Vector3(0, 0, 1.6)));
    queen._spr.hframes = 12;
    queen._spr.vframes = 24;
    queen._spr.frame = 0;
    queen._spr.flip_h = false;
    queen._spr.alpha_cut = 1;
    queen._spr.offset = new Vector2(0, 33);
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
    if (this._hive_2d) this._hive_2d.visible = false;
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
    if (this.hive) {
      this._ensure_hive_2d();
      if (this._hive_2d) this._hive_2d.visible = s < 2 && this.hive.visible;
    }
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
      let n = await side._choose(['Tại sao đàn ong lại hung dữ thế?', 'Tôi có thể giúp ông kiểm tra ngoài đó.']);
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
      let answer = ['Đốt là phải. Nhưng đó là tổ mẹ, ngươi hiểu không? Sáng nay mấy thùng ong sau chòi ta rụng chết đầy đất. Bốn mươi năm nuôi ong của ta tắt theo cái tổ đó rồi.', 'Ngươi định giữ thứ quái quỷ đó à? Đưa đây! Ta đập nát nó trước khi nó hại thêm ai!', 'Ta hỏi Maren rồi. Muốn vào trong thì phải nộp vàng chỗ ở, rồi ghi tên vào cuốn sổ của làng. Bà ấy hỏi ta còn người thân nào không. Ta bảo không, thì bà ấy gật đầu. Ta không có vàng. Ngươi khuyên thì ngươi trả giúp ta.'];
      if (n === 1) {
        this.orin.position.z -= 0.38;
      }
      await this.h._say([['Kael', $c(kael[n])], ['Orin', $c(answer[n])]]);
      if (n === 1) {
        if (!(await side.duel('beekeeper', { name: 'Orin', hp: 85, dmg: 8, speed: 2.4, toast: 'Orin vung cây gậy, lao tới giật hũ mật!' }))) {
          return;
        }
        await this.h._say([['Orin', 'Khụ... thôi được, tùy ngươi. Cứ cầm lấy 3 lọ này đi, nhưng uống vào đừng có trách ta.']]);
      }
      this.reward(n);
    } else if (m1 === 3) {
      if (side.sq(KEY) === 'MOVE' && $int(SaveManager.g('kael_status/current_chapter', 1)) >= 2) {
        await this.h._say([['Kael', 'Ông nghe tin gì về lính tuần tra không?'], ['Orin', 'Nghe bảo họ chặn cả xe chở mật trước cổng Dawnlight. Cứ men bìa rừng về đông bắc. Dân chài vẫn dùng lối ấy để lên đây đổi muối lấy sáp.']]);
      } else {
        await this.h._say([['Orin', { BURN: 'Thùng ong trống cả rồi. Sáng nào ta cũng ra mở nắp xem, quen tay thôi.', KEEP: 'Đêm qua ta lại nghe tiếng vo ve. Nó phát ra từ người ngươi đấy.', MOVE: 'Ở đây ban đêm yên lắm. Chẳng có tiếng ong, ta không ngủ được.' }[side.sq(KEY)]]]);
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
      side.set_st('medium', side.st('medium') + 2);
      SaveManager.add_rot(2); // Kael hít phải khói mật đen khi đốt tổ
      this.h._toast('Kháng Độc +5% • 2 Bình Máu vừa [4] • Khói mật đen: mục rữa +2');
    } else if (n === 1) {
      side.set_st('honey', side.st('honey') + 3);
      SaveManager.add_rot(1);
      this.h._toast('3 Lọ Mật Đen [3] • Mục rữa +1');
    } else if (n === 2) {
      side.set_st('honey', side.st('honey') + 1);
      SaveManager.give_item('raw_cloak', true);
      SaveManager.add_gold(-Math.min(40, SaveManager.gold())); // vàng chỗ ở của Orin
      this.relocate();
      this.h._toast('Áo Choàng Da Thô • 1 Lọ Mật Đen [3]');
    }
  }
}
$consts(Apiary, { OAK, HOME, KEY, });
