// Quái/địch đơn giản dùng sheet anim8 (12 cột x 16 hàng, ô 64px) cho nhiệm vụ phụ Chương 1:
// toán cướp rừng của Vane, Bóng Ma Tinh Nhuệ ở nghĩa trang, quái Hư Không khi Rừng Dawnlight mục rữa.
// Đuổi theo Kael khi lại gần, gồng (đỏ lên) rồi chém; Kael né/đỡ/parry như với Quỷ Tro.
import {
  $add, $c, $int, $mul, $neg, $sub, $t, BaseMaterial3D, Color, Dict, GeometryInstance3D, Label3D, Node3D, Rect2, 
  ResourceLoader, Signal, Sprite3D, SpriteBase3D, Vector2, Vector2i, Vector3, clampf, load,
} from './gd.js';
import { SaveManager } from './saveManager.js';

export class SideEnemy extends Node3D {
  died = new Signal();
  host = null;
  venom = false;
  aquatic = false; // quái thủy sinh: Móc Câu Bạc đánh đau hơn 15%
  display_name = '';
  sheet_path = 'res://assets/anim8/ranger.png';
  tint = Color.WHITE;
  px = 0.035;
  max_hp = 60;
  dmg = 10;
  speed = 2.6;
  aggro = 7.5;
  reach = 1.5;
  windup_t = 0.45;
  cd_base = 1.3;
  home = Vector3.ZERO;
  leash = 12;
  bounds = new Rect2(-12, -9.5, 24, 19);
  gold_drop = 6;
  bar_color = new Color(0.95, 0.24, 0.28);
  glow = false; // bóng ma: tự phát sáng mờ, nhìn thấy được trong đêm
  hp = 60;
  dead = false;
  _dying = 0;
  _spr = null;
  _bar = new Dict();
  _atk_cd = 1;
  _windup = 0;
  _strike = 0;
  _hurt = 0;
  _anim = 0;
  _dir = 0;
  _label = null;
  root_t = 0; // giây còn bị trói
  gore = 'máu'; // chảy máu gì khi bị chém (engine/gore.js)
  boss = false; // trùm: gục bằng đòn kết liễu
  // các loài có đòn riêng (map/mobs.js)
  rows = 16; // 24: tờ hình có thêm tám hàng ra đòn
  tall = 2.05; // thanh máu cao bao nhiêu mét
  hit = null; // bắn, ném, giậm (shots.js); không có thì chém
  skit = 0; // chém xong nhảy lùi mấy giây
  heal = false; // chữa thương cho đồng bọn
  roar = false; // gầm cho đồng bọn hăng máu
  _back = 0;
  _rage = 0;
  _call = 0; // giây còn phải chờ mới chữa, gầm được nữa
  _look = 0;
  _sees = true;
  _aim = null; // hướng ngắm (Vector2) hoặc chỗ nện {x, y, z}

  setup(h) {
    this.host = $c(h);
    this.hp = this.max_hp;
    this.home = this.position.copy();
    this._spr = new Sprite3D();
    if (this.sheet_path !== '' && $t(ResourceLoader.exists(this.sheet_path))) {
      this._spr.texture = load(this.sheet_path);
    }
    this._spr.hframes = 12;
    this._spr.vframes = this.rows;
    this._spr.pixel_size = this.px;
    this._spr.offset = new Vector2(0, 27);
    this._spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST;
    this._spr.shaded = !this.glow;
    this._spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD;
    this._spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON;
    this._spr.modulate = this.tint.copy();
    this.add_child(this._spr);
    this._bar = this.host._make_hp_bar_3d(this, this.tall, 0.95, this.bar_color);
    if (this.display_name !== '') {
      this._label = new Label3D();
      this._label.text = this.display_name;
      this._label.pixel_size = 0.006;
      this._label.font_size = 28;
      this._label.outline_size = 8;
      this._label.modulate = new Color(1, 0.82, 0.70);
      this._label.billboard = BaseMaterial3D.BILLBOARD_ENABLED;
      this._label.no_depth_test = true;
      this._label.position = new Vector3(0, this.tall + 0.25, 0);
      this.add_child(this._label);
    }
  }

  // ranged: đòn từ xa (sóng kiếm Q, bùa E), không xét khoảng cách tới Kael.
  take_hit(amount, ranged = false) {
    if (this.dead || this._dying > 0) {
      return false;
    }
    let pp = this.host._player.position.copy();
    let me = this.global_position.copy();
    if (!ranged && new Vector2(pp.x - me.x, pp.z - me.z).length() > 2.9) {
      return false;
    }
    if (this.aquatic && SaveManager.has_item('item_silver_hook')) {
      amount = Math.round(amount * 1.15);
    }
    this.hp -= amount;
    this._hurt = 0.2;
    this._windup = amount >= 20 ? 0 : this._windup; // đòn thứ 3 trong chuỗi làm khựng đòn đang gồng
    if (this.hit != null && amount >= 20) {
      this._atk_cd = Math.max(this._atk_cd, 0.6);
    }
    this.host._spawn_hit_burst_3d($add(me, new Vector3(0, 0.9, 0)), new Color(1.45, 1.18, 0.68, 1), 2.1, new Color(1, 0.80, 0.36), 10);
    this.host._on_hit(me, amount);
    if (this.hp <= 0) {
      this._dying = 0.5;
      this._bar.root.visible = false;
      if (this.boss) {
        this.host.finish(this);
      }
      if (this.gold_drop > 0) {
        SaveManager.add_gold(this.gold_drop);
      }
    }
    return true;
  }

  tick(delta) {
    if (this.dead) {
      return;
    }
    if (this._dying > 0) {
      this._dying -= delta;
      this._spr.modulate.a = clampf(this._dying / 0.5, 0, 1);
      this._spr.position.y = (0.5 - this._dying) * -0.4;
      if (this._dying <= 0) {
        this.dead = true;
        this.visible = false;
        this.died.emit();
      }
      return;
    }
    let fill = this._bar.fill;
    fill.scale.x = Math.max(0.001, this.hp / this.max_hp);
    this._hurt = Math.max(0, this._hurt - delta);
    let pp = this.host._player.position.copy();
    let me = this.global_position.copy();
    let to_p = new Vector2(pp.x - me.x, pp.z - me.z);
    let dist = to_p.length();
    let col = this.tint.copy();
    let moving = false;
    this._rage = Math.max(0, this._rage - delta);
    this._call -= delta;
    let speed = this.speed * (this._rage > 0 ? 1.4 : 1);
    if (this._rage > 0) {
      col = new Color(this.tint.r * 1.1, this.tint.g * 0.92, this.tint.b * 0.86);
    }
    if (this.root_t > 0) { // bị bùa E trói chân: đứng yên, đứt đòn đang gồng
      this.root_t -= delta;
      this._windup = this._strike = 0;
      col = new Color(this.tint.r * 1.25, this.tint.g * 0.7, this.tint.b * 0.65);
    } else if (this._strike > 0) {
      this._strike -= delta;
    } else if (this._windup > 0) {
      this._windup -= delta;
      // loài có hình ra đòn riêng thì chỉ hơi ửng đỏ
      col = this.rows > 16 ? new Color(this.tint.r * 1.06, this.tint.g * 0.94, this.tint.b * 0.92) : new Color(this.tint.r * 1.5, this.tint.g * 0.75, this.tint.b * 0.7);
      if (this.hit != null) {
        this._take_aim(me, pp, to_p);
      }
      if (this._windup <= 0 && this.hit != null) {
        this._strike = 0.4;
        this._release(me, pp, dist);
        this._atk_cd = this.cd_base * (this._rage > 0 ? 0.6 : 1);
      } else if (this._windup <= 0) {
        this._strike = this.rows > 16 ? 0.4 : 0.25;
        this._back = this.skit;
        let v2 = dist > 0.01 ? to_p.normalized() : new Vector2(0, 1);
        this.host._spawn_slash_fx_3d(me, v2, this.host._slash_crimson_tex, new Color(1.45, 0.70, 0.78, 1), 2.4, -34, 24, new Color(1, 0.32, 0.36));
        if (dist < this.reach + 0.75) {
          this._hit_player();
        }
        this._atk_cd = this.cd_base * (this._rage > 0 ? 0.6 : 1);
      }
    } else if (dist < this.aggro && new Vector2(this.position.x - this.home.x, this.position.z - this.home.z).length() < this.leash) {
      this._dir = this.host._vec_to_dir8(to_p);
      this._back -= delta;
      let shy = this.hit?.near ?? 0; // kẻ bắn xa giữ khoảng cách, hết giờ nghỉ mà Kael vẫn sát bên thì cứ bắn
      if (this.hit != null) {
        this._atk_cd -= delta;
      }
      if (this._rally(me)) {
        // đang gầm, đang chữa
      } else if (dist > (this.hit?.range ?? this.reach) || !this._in_sight(me, pp, delta)) {
        this._walk($mul(to_p.normalized(), speed * delta));
        moving = true;
      } else if ((this._back > 0 || (dist < shy && this._atk_cd > 0)) && this._walk($mul(to_p.normalized(), -0.8 * speed * delta), true)) {
        moving = true;
      } else {
        if (this.hit == null) {
          this._atk_cd -= delta;
        }
        if (this._atk_cd <= 0) {
          this._windup = this.windup_t;
          this._aim = null;
        }
      }
    } else {
      // quay về chỗ đứng
      let back = new Vector2(this.home.x - this.position.x, this.home.z - this.position.z);
      if (back.length() > 0.3) {
        let mv2 = $mul($mul($mul(back.normalized(), this.speed), 0.6), delta);
        this.position.x += mv2.x;
        this.position.z += mv2.y;
        this._dir = this.host._vec_to_dir8(back);
        moving = true;
      }
    }
    this._spr.modulate = (this._hurt > 0 ? new Color(1.8, 0.7, 0.7) : col).copy();
    this._anim += delta * (moving ? 20 : 8);
    if (this.sheet_path === '') {
      this._spr.position.y = 0.1 * Math.sin(this._anim);
      this._spr.scale.y = 1 + 0.09 * Math.sin(4 * this._anim);
    } else if (this.rows > 16 && (this._windup > 0 || this._strike > 0)) {
      let f = this._windup > 0 ? Math.min(6, $int((1 - this._windup / this.windup_t) * 9)) : 7 + Math.min(4, $int((1 - this._strike / 0.4) * 5));
      this._spr.frame_coords = new Vector2i(f, this._dir + 16);
    } else {
      this._spr.frame_coords = new Vector2i($int(this._anim) % 12, this._dir + (moving ? 8 : 0));
    }
    // không đứng chồng lên Kael
    if (dist < 0.9 && dist > 0.01) {
      let push = $mul($neg(to_p.normalized()), (0.9 - dist));
      this.position.x += push.x;
      this.position.z += push.y;
    }
  }

  /** Bước đi trong vùng của mình; careful: vướng tường, nước thì thôi. Trả về có bước được không. */
  _walk(mv, careful = false) {
    let x = clampf(this.position.x + mv.x, this.bounds.position.x, this.bounds.end.x);
    let z = clampf(this.position.z + mv.y, this.bounds.position.y, this.bounds.end.y);
    if (careful) {
      let ph = this.host._player.physics;
      let g = this.global_position;
      let k = 0.5 / Math.max(0.001, mv.length());
      let keep = ph.curY;
      ph.curY = g.y;
      let bad = ph.blocked({ x: g.x + mv.x * k, y: g.z + mv.y * k });
      ph.curY = keep;
      if (bad || new Vector2(x - this.home.x, z - this.home.z).length() > this.leash - 0.5) {
        return false;
      }
    }
    this.position.x = x;
    this.position.z = z;
    return true;
  }

  /** Kẻ bắn thẳng cần thấy Kael; dò lại bốn lần mỗi giây. */
  _in_sight(me, pp, delta) {
    if (this.hit?.kind !== 'bắn' || this.host.shots == null) {
      return true;
    }
    this._look -= delta;
    if (this._look <= 0) {
      this._look = 0.25;
      this._sees = this.host.shots.clear(me, pp);
    }
    return this._sees;
  }

  /** Lúc lấy đà: ngắm theo Kael rồi chốt hướng trước khi buông tay, nhờ vậy bước sang bên là né được. */
  _take_aim(me, pp, to_p) {
    let k = 1 - Math.max(0, this._windup) / this.windup_t;
    if (this.hit.kind === 'giậm') {
      this._aim ??= { x: pp.x, y: me.y, z: pp.z };
      this.host.shots.warn(this, this._aim, this.hit.r, k);
      return;
    }
    if (this._aim == null || this._windup > 0.3) {
      this._aim = to_p.length() > 0.01 ? to_p.normalized() : new Vector2(0, 1);
      this._dir = this.host._vec_to_dir8(this._aim);
    }
    if (this.hit.kind === 'bắn') {
      this.host.shots.aim(this, this._aim, this.hit.range + 1, k);
    }
  }

  _release(me, pp, dist) {
    let { shots } = this.host;
    if (this.hit.kind === 'bắn') {
      shots.fire(this, this.hit, this._aim);
      this.host._play_sfx('hiss', -14, 1.7);
    } else if (this.hit.kind === 'ném') {
      shots.lob(this, this.hit, pp, clampf(0.55 + dist * 0.06, 0.6, 1.1));
      this.host._play_sfx('hiss', -14, 1.1);
    } else {
      let at = this._aim;
      this.host._spawn_hit_burst_3d(new Vector3(at.x, at.y + 0.3, at.z), new Color(1.3, 1.1, 0.8, 1), this.hit.r * 2, new Color(0.9, 0.7, 0.45), 14);
      shots.quake(at, 0.8);
      if (Math.hypot(pp.x - at.x, pp.z - at.z) < this.hit.r + 0.15) {
        this._hit_player(false);
      }
    }
  }

  /** Pháp sư chữa thương, đầu lĩnh gầm; trả về true nếu vừa làm. */
  _rally(me) {
    if (this._call > 0 || (!this.heal && !this.roar)) {
      return false;
    }
    let near = this.host._side._enemies.map((e) => e.node).filter((n) => n !== this && n.visible && !n.dead && n._dying <= 0 && $sub(n.global_position, me).length() < 11);
    let todo = this.heal ? near.filter((n) => n.hp < n.max_hp * 0.7) : near;
    if (todo.length === 0) {
      this._call = 1;
      return false;
    }
    for (const n of todo) {
      let c = this.heal ? new Color(0.6, 1.5, 0.6, 1) : new Color(1.6, 0.6, 0.4, 1);
      if (this.heal) {
        n.hp = Math.min(n.max_hp, n.hp + n.max_hp * 0.3);
      } else {
        n._rage = 6;
      }
      this.host._spawn_hit_burst_3d($add(n.global_position, new Vector3(0, 1, 0)), c, 1.8, c, 6);
    }
    if (this.roar) {
      this.host._play_sfx('horn', -9, 0.55);
    }
    this._call = this.heal ? 6 : 12;
    return true;
  }

  /** direct: đòn đánh thẳng vào người nên đỡ đúng nhịp được; vụ nổ thì không. Trả về 'né', 'dội', 'đỡ' hoặc 'trúng'. */
  _hit_player(direct = true) {
    if (this.host._p_dash_t > 0) {
      return 'né';
    }
    let pp = this.host._player.position.copy();
    if (direct && this.host._p_parry_t > 0) {
      this.host._play_sfx('clang', -1, 1.55);
      this.host._spawn_hit_burst_3d($add(pp, new Vector3(0, 1, 0)), new Color(1.6, 1.48, 0.92, 1), 3, new Color(1, 0.92, 0.52), 14);
      this.host._toast('PARRY HOÀN HẢO!');
      this._windup = 0;
      this._atk_cd = this.cd_base + 0.6;
      return 'dội';
    }
    let d = this.dmg;
    if (this.venom && this.host._side.sq('sq05') === 'BURN') {
      d *= 0.95;
    }
    if (this.host.has_method('_side_damage_mult')) {
      d *= this.host._side_damage_mult();
    }
    if (this.host._p_guarding) {
      d *= 0.4;
    }
    this.host._p_hp = Math.max(1, this.host._p_hp - d);
    this.host._p_hurt_t = 0.22;
    this.host._shake(0.20, 0.18);
    this.host._spawn_hit_burst_3d($add(pp, new Vector3(0, 0.95, 0)), new Color(1.4, 0.45, 0.45, 0.95), 1.8, new Color(1, 0.30, 0.28), 8);
    return this.host._p_guarding ? 'đỡ' : 'trúng';
  }
}
