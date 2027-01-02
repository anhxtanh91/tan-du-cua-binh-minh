// Quái/địch đơn giản dùng sheet anim8 (12 cột x 16 hàng, ô 64px) cho nhiệm vụ phụ Chương 1:
// toán cướp rừng của Vane, Bóng Ma Tinh Nhuệ ở nghĩa trang, quái Hư Không khi Rừng Dawnlight mục rữa.
// Đuổi theo Kael khi lại gần, gồng (đỏ lên) rồi chém; Kael né/đỡ/parry như với Quỷ Tro.
import {
  $add, $c, $int, $mul, $neg, $sub, $t, BaseMaterial3D, Color, Dict, GeometryInstance3D, Label3D, Node3D, Rect2, 
  ResourceLoader, Signal, Sprite3D, SpriteBase3D, Vector2, Vector2i, Vector3, clampf, load,
} from './gd.js';
import { SaveManager } from './saveManager.js';
import { MOBS, mobCfg } from '../map/mobs.js';

const ATK_SHEETS = new Set([
  'wolf_grey', 'wolf_silver', 'wolf', 'ghost', 'slime', 'coral', 'thrall', 'knight',
  'ranger', 'vex', 'smith', 'guard2', 'guard', 'guard1', 'iron_guard', 'porter', 'traitor',
  'hild', 'thrain', 'aelion', 'seraphina', 'maelor',
  'oldman1', 'lord', 'shopper',
]);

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
  _base_tex = null;
  _atk_tex = null;
  _bar = new Dict();
  _atk_cd = 1;
  _windup = 0;
  _windup_max = 0.70;
  _strike = 0;
  _hurt = 0;
  _anim = 0;
  _dir = 0;
  _label = null;
  _warn = null;
  _lunge_dir = new Vector2(0, 1);
  root_t = 0; // giây còn bị trói
  gore = 'máu'; // chảy máu gì khi bị chém (engine/gore.js)
  yields = false; // hết máu thì chịu thua chứ không chết (duel.js)
  boss = false; // trùm: gục bằng đòn kết liễu
  // các loài có đòn riêng (map/mobs.js)
  rows = 16; // 24: tờ hình ô 80 px, có thêm tám hàng ra đòn
  tall = 2.05; // thanh máu cao bao nhiêu mét
  hit = null; // bắn, ném, giậm (shots.js); không có thì chém
  skit = 0; // chém xong nhảy lùi mấy giây
  heal = false; // chữa thương cho đồng bọn
  roar = false; // gầm cho đồng bọn hăng máu
  summon = null; // { k, n, every }: gọi quái loài k lên đánh cùng, nhiều nhất n con
  disguise = 0; // giả làm đồ vật tới khi Kael lại gần chừng này mét
  master = null; // kẻ đã gọi nó lên
  scares = 1; // ngựa sợ nó mấy phần (horse/fear.js)
  _back = 0;
  _rage = 0;
  _call = 0; // giây còn phải chờ mới chữa, gầm được nữa
  _look = 0;
  _sees = true;
  _awake = true;
  _rush = 0; // giây còn húc
  _bit = false; // cú húc này đã chạm Kael
  _blocked = false;
  _daze = 0; // giây còn choáng vì đâm vào tường hoặc bị đỡ đúng nhịp
  _aim = null; // hướng ngắm (Vector2) hoặc chỗ nện {x, y, z}

  setup(h) {
    this.host = $c(h);
    this.hp = this.max_hp;
    this.home = this.position.copy();
    if (Array.isArray(this.tint)) this.tint = new Color(...this.tint);      // màu viết gọn [đỏ, lục, lam]
    this._spr = new Sprite3D();
    if (this.sheet_path !== '' && $t(ResourceLoader.exists(this.sheet_path))) {
      this._spr.texture = load(this.sheet_path);
    }
    this._base_tex = this._spr.texture;
    const sm = this.sheet_path.match(/\/([^/]+)\.png$/);
    if (this.rows <= 16 && sm && ATK_SHEETS.has(sm[1])) {
      this._atk_tex = load(`res://assets/anim8/atk/${sm[1]}.png`);
    }
    this._spr.hframes = 12;
    this._spr.vframes = this.rows;
    this._spr.pixel_size = this.px;
    this._spr.offset = new Vector2(0, this.rows > 16 ? 33 : 27);      // chân ở hàng 60 của ô 64, hàng 74 của ô 80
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
    // Dấu báo đòn đặc trưng trên đầu quái khi gồng để người chơi nhìn rõ nhịp Đỡ / Parry
    this._warn = new Label3D();
    this._warn.text = '!';
    this._warn.pixel_size = 0.011;
    this._warn.font_size = 56;
    this._warn.outline_size = 14;
    this._warn.modulate = new Color(1, 0.35, 0.2);
    this._warn.billboard = BaseMaterial3D.BILLBOARD_ENABLED;
    this._warn.no_depth_test = true;
    this._warn.visible = false;
    this._warn.position = new Vector3(0, this.tall + 0.56, 0);
    this.add_child(this._warn);
    if (this.hit != null) {
      this._atk_cd += Math.random() * 0.9; // cả bầy khỏi ra đòn cùng một lúc
    }
    if (this.disguise > 0) {
      this._sleep();
    }
  }

  /** Rương quái nằm im như rương thật, không hiện tên và máu. */
  _sleep() {
    this._awake = false;
    this.scares = 0;
    this._bar.root.visible = this._label.visible = false;
    this._spr.frame_coords = new Vector2i(0, 0);
  }
  _wake() {
    this._awake = true;
    this.scares = 1;
    this._bar.root.visible = this._label.visible = true;
    this._atk_cd = 0.5;
    this.host._spawn_hit_burst_3d($add(this.global_position, new Vector3(0, 0.8, 0)), new Color(1.3, 1, 0.6, 1), 2.2, new Color(0.8, 0.6, 0.35), 12);
    this.host._play_sfx('clang', -8, 0.6);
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
    if (!this._awake) {
      this._wake();
    }
    this.hp -= amount;
    this._hurt = 0.2;
    this._windup = amount >= 20 ? 0 : this._windup; // đòn thứ 3 trong chuỗi làm khựng đòn đang gồng
    if (this.hit != null && amount >= 20) {
      this._atk_cd = Math.max(this._atk_cd, 0.6);
    }
    this.host._spawn_hit_burst_3d($add(me, new Vector3(0, 0.9, 0)), new Color(1.45, 1.18, 0.68, 1), 2.1, new Color(1, 0.80, 0.36), 10);
    this.host._on_hit(me, amount);
    if (this.hp <= 0 && this.yields) {
      this.dead = true;
      this._bar.root.visible = false;
      this.host._play_sfx('clang', -4, 0.6);
      return true;
    }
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
      if (this._warn) this._warn.visible = false;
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
    if (!this._awake) {
      if (dist < this.disguise) {
        this._wake();
      }
      return;
    }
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
      this._rush = 0;
    } else if (this._daze > 0) {
      this._daze -= delta;
      col = new Color(this.tint.r * 0.8, this.tint.g * 0.8, this.tint.b * 0.9);
    } else if (this._strike > 0) {
      this._strike -= delta;
      if (this._rush > 0) {
        this._charge(delta, dist);
      }
    } else if (this._windup > 0) {
      this._windup -= delta;
      if (dist < 10) this.host._enemy_danger_t = 0.14;
      const parryWin = this._windup <= 0.30;
      const hasAtk = this.rows > 16 || this._atk_tex != null;
      // Gồng đòn: sáng rực vàng-đỏ ở 0.30s cuối (nhịp Đỡ / Parry hoàn hảo) để người chơi nhận ra ngay
      col = parryWin
        ? new Color(this.tint.r * 1.45, this.tint.g * 1.12, this.tint.b * 0.72)
        : hasAtk
          ? new Color(this.tint.r * 1.22, this.tint.g * 0.92, this.tint.b * 0.86)
          : new Color(this.tint.r * 1.5, this.tint.g * 0.75, this.tint.b * 0.7);
      if (this.hit != null) {
        this._take_aim(me, pp, to_p);
      }
      if (this._windup <= 0 && this.hit != null) {
        this._strike = 0.52;
        this._release(me, pp, dist);
        this._atk_cd = this.cd_base * (this._rage > 0 ? 0.6 : 1);
      } else if (this._windup <= 0) {
        this._strike = hasAtk ? 0.52 : 0.28;
        this._back = this.skit;
        let v2 = dist > 0.01 ? to_p.normalized() : new Vector2(0, 1);
        this._lunge_dir = v2;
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
          const wt = Math.max(0.70, this.windup_t);
          this._windup = wt;
          this._windup_max = wt;
          this._lunge_dir = dist > 0.01 ? to_p.normalized() : new Vector2(0, 1);
          this._dir = this.host._vec_to_dir8(this._lunge_dir);
          this._aim = null;
        }
      }
    } else {
      if (this.disguise > 0 && dist > this.aggro + 4 && new Vector2(this.home.x - this.position.x, this.home.z - this.position.z).length() < 0.5) {
        this._sleep();
        return;
      }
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
    // Cập nhật dấu báo đòn (!) trên đầu quái khi gồng để người chơi nhìn rõ nhịp Đỡ / Parry
    if (this._warn) {
      if (this._windup > 0) {
        const wk = clampf(1 - this._windup / Math.max(0.05, this._windup_max || this.windup_t), 0, 1);
        const parryWin = this._windup <= 0.30;
        this._warn.visible = true;
        this._warn.position.y = this.tall + 0.50 + 0.14 * wk;
        this._warn.modulate = parryWin ? new Color(1, 0.94, 0.32) : new Color(1, 0.36, 0.18);
      } else {
        this._warn.visible = false;
      }
    }
    this._spr.modulate = (this._hurt > 0 ? new Color(1.8, 0.7, 0.7) : col).copy();
    this._anim += delta * (moving ? 20 : 8);
    if (this.sheet_path === '') {
      this._spr.position.y = 0.1 * Math.sin(this._anim);
      this._spr.scale.y = 1 + 0.09 * Math.sin(4 * this._anim);
    } else if ((this.rows > 16 || this._atk_tex != null) && (this._windup > 0 || this._strike > 0)) {
      const wMax = Math.max(0.05, this._windup_max || this.windup_t);
      const wk = this._windup > 0 ? clampf(1 - this._windup / wMax, 0, 0.999) : 0;
      const sk = this._strike > 0 ? clampf(1 - this._strike / 0.52, 0, 0.999) : 0;
      let f = this._windup > 0
        ? Math.min(5, $int(wk * 6))
        : this.hit?.kind === 'húc'
          ? (this._rush > 0 ? 6 + ($int(this._rush * 14) % 4) : 11)
          : 6 + Math.min(5, $int(sk * 6));
      // Động tác lấy đà (lùi chân tích lực) -> lao tới vung đòn -> thu chân (dịch vị trí thuần túy, không co kéo)
      const shift = this._windup > 0
        ? -0.28 * wk
        : (sk < 0.42 ? 0.38 * (sk / 0.42) : 0.38 * (1 - (sk - 0.42) / 0.58));
      this._spr.position.x = this._lunge_dir.x * shift;
      this._spr.position.z = this._lunge_dir.y * shift;
      this._spr.position.y = this._windup > 0 ? 0.04 * Math.sin(wk * Math.PI) : 0.06 * Math.sin(sk * Math.PI);
      this._spr.flip_h = false;
      if (this.rows > 16) {
        this._spr.frame_coords = new Vector2i(f, this._dir + 16);
      } else {
        if (this._spr.texture !== this._atk_tex) { this._spr.texture = this._atk_tex; this._spr.vframes = 8; }
        this._spr.frame_coords = new Vector2i(f, this._dir);
      }
    } else {
      this._spr.position.x = 0;
      this._spr.position.z = 0;
      this._spr.position.y = 0;
      if (this._atk_tex != null && this._spr.texture !== this._base_tex) { this._spr.texture = this._base_tex; this._spr.vframes = this.rows; }
      this._spr.flip_h = false;
      this._spr.frame_coords = new Vector2i($int(this._anim) % 12, this._dir + (moving || this.disguise > 0 ? 8 : 0));
    }
    // không đứng chồng lên Kael
    if (dist < 0.9 && dist > 0.01 && this._rush <= 0) {
      let push = $mul($neg(to_p.normalized()), (0.9 - dist));
      this.position.x += push.x;
      this.position.z += push.y;
    }
  }

  /** Bước đi trong vùng của mình; careful: vướng tường, nước thì thôi. Trả về có bước được không. */
  _walk(mv, careful = false) {
    this._blocked = false;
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
      this._blocked = !!bad;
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
    if ((this.hit?.kind !== 'bắn' && this.hit?.kind !== 'húc') || this.host.shots == null) {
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
      this.host.shots.aim(this, this._aim, this.hit.range + 1, k, this.hit);
    } else if (this.hit.kind === 'húc') {
      this.host.shots.aim(this, this._aim, this.hit.range + 1, k, { wide: 0.7 });
    }
  }

  /** Đang húc: lao theo hướng đã chốt; chạm Kael thì trúng đòn một lần, đâm vào tường hoặc bị đỡ đúng nhịp thì choáng. */
  _charge(delta, dist) {
    this._rush -= delta;
    let { x, z } = this.position;
    let went = this._walk($mul(this._aim, this.hit.pace * delta), true);
    if (!this._bit && dist < (this.hit.r ?? 1.05)) {
      this._bit = true;
      let r = this._hit_player();
      this._afflict(r);
      if (r === 'dội') {
        this._stagger();
        return;
      }
    }
    if (!went && this._blocked) {
      this.host.shots.quake(this.global_position, 0.8);
      this._stagger();
    } else if (!went || Math.hypot(this.position.x - x, this.position.z - z) < this.hit.pace * delta * 0.3) {
      this._rush = 0;
      this._strike = Math.min(this._strike, 0.25);
    }
  }
  _stagger() {
    this._rush = this._strike = 0;
    this._daze = 1.5;
  }

  /** Dư chấn của đòn: chậm chân, trúng độc. r: kết quả của _hit_player. */
  _afflict(r) {
    if ((r === 'trúng' || r === 'đỡ') && this.hit != null) {
      this.host.shots.afflict(this.hit, r === 'đỡ' ? 0.4 : 1);
    }
  }

  _release(me, pp, dist) {
    let { shots } = this.host;
    if (this.hit.kind === 'húc') {
      this._rush = (this.hit.range + 1) / this.hit.pace;
      this._strike = this._rush + 0.35;
      this._bit = false;
      this.host._play_sfx('hiss', -12, 0.7);
    } else if (this.hit.kind === 'mọc') {
      shots.grow(this, this.hit);
      this.host._play_sfx('hiss', -14, 0.6);
    } else if (this.hit.kind === 'bắn') {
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
        this._afflict(this._hit_player(false));
      }
    }
  }

  /** Pháp sư chữa thương, đầu lĩnh gầm; trả về true nếu vừa làm. */
  _rally(me) {
    if (this.summon != null) {
      return this._raise();
    }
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

  /** Gọi quái lên quanh mình. Kẻ gọi chết hoặc bị cất đi thì chúng tan theo (shots.js, herd). */
  _raise() {
    let { shots } = this.host;
    let { k, n, every } = this.summon;
    let left = n - shots.minions.filter((m) => m.node.master === this).length;
    if (this._call > 0 || left <= 0) {
      return false;
    }
    this._call = every;
    let kind = MOBS[k];
    for (let i = 0; i < Math.min(2, left); i++) {
      let a = this._dir * Math.PI / 4 + (i ? 1.3 : -1.3);
      let at = $add(this.position, new Vector3(Math.sin(a) * 1.8, 0, Math.cos(a) * 1.8));
      let node = this.host._side._spawn_enemy(this.host._cur_zone, 'gọi lên', new Dict({ ...mobCfg(kind), gold_drop: 0, max_hp: Math.round(kind.hp * 0.6), aggro: 16, leash: this.leash + 3, bounds: this.bounds, master: this }), at);
      node._dir = this._dir;
      shots.minions.push({ node, row: this.host._side._enemies.at(-1) });
      this.host._spawn_hit_burst_3d($add(node.global_position, new Vector3(0, 0.6, 0)), new Color(0.9, 0.55, 1.4, 1), 2, new Color(0.7, 0.45, 1), 10);
    }
    this.host._play_sfx('glitch', -14, 0.6);
    return true;
  }

  /** direct: đòn đánh thẳng vào người nên đỡ đúng nhịp được; vụ nổ thì không. Trả về 'né', 'dội', 'đỡ' hoặc 'trúng'. k: phần sát thương. */
  _hit_player(direct = true, k = 1) {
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
    let d = this.dmg * k;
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
