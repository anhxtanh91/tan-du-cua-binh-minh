import {
  $c, $consts, $fmt, $in, $int, $mul, $t, CanvasLayer, Control, Input, InputEventKey, InputEventMouseButton, 
  KEY_ENTER, KEY_ESCAPE, KEY_F, KEY_SPACE, KEY_X, MOUSE_BUTTON_LEFT, RandomNumberGenerator, clampf, move_toward, 
  randf_range, Color, Rect2, Vector2, fposmod,
} from './gd.js';
import { SaveManager } from './saveManager.js';

const FISH = ['Cá diếc', 'Cá chép vàng', 'Cá trắm', 'Cá hồi bạc', 'Cá thu', 'Cá ngừ vây xanh'];
const VALUE = [3, 6, 6, 10, 9, 16];
const WAIT = 0, BITE = 1, REEL = 2, END = 3;
// All heights measured from the bottom of a 178px water column.
const HEIGHT = 178;

const WATER = ['Suối Peacehaven', 'Khúc Suối Nam', 'Biển Tây Nam'];
const DEPTHS = ['387780', '2c646e', '285860', '214952', '1d424e', '1c3d4b', '183743', '142f3a', '112a36'];
const WAVES = ['193541', '1c4350', '205260', '266474', '287484'];

export class Fishing extends CanvasLayer {
  site = 0;
  place = '';
  phase = WAIT;
  timer = 0;
  clock = 0;
  marker = 0;
  target = 0;
  progress = 0.3;
  speed = 0;
  fish_speed = 0;
  aim = 0;
  change = 0;
  rare = false;
  rng = new RandomNumberGenerator();
  message = '';
  panel = new Control();

  constructor() {
    super();
    this.process_mode = 3; // chạy cả khi thế giới tạm dừng
    this.add_child(this.panel);
    this.panel.draw.connect(() => this.paint());
    this.hide();
  }

  rect(x, y, w, h, c) { this.panel.draw_rect(new Rect2(x, y, w, h), new Color(c)); }
  caption(txt, y, size, c) { this.panel.draw_string(null, new Vector2(40, y), txt, 1, 400, size, new Color(c)); }

  paint() {
    const t = this.clock;
    if (this.phase === REEL) {
      this.rect(185, 5, 110, 207, 'd4ac65');
      this.rect(187, 7, 106, 203, '10222b');
      this.caption(this.place || WATER[this.site], 21, 11, 'ffdc94');
      for (let i = 0; i < 9; i++) {
        this.rect(194, 26 + i * 20, 70, 20, DEPTHS[i]);
        this.rect(194, 26 + i * 20, 6, 1, 'bdc8ae');
        this.rect(204 + fposmod(i * 23, 52), 203 - fposmod(i * 37 + t * 21, 172), 2, 2, '86bbc6');
      }
      const r = this.radius(), top = 204 - this.marker - r, inside = Math.abs(this.marker - this.target) <= r;
      this.rect(196, top, 66, 2 * r, inside ? '67db9c99' : '65bf8d55');
      for (const y of [top, top + 2 * r - 2]) this.rect(196, y, 66, 2, 'aaf5b7');
      const y = 204 - this.target, x = 228 + Math.sin(t * 6) * 4, tone = this.rare ? 'ffc759' : 'd5faf5';
      this.rect(x - 13, y - 5, 4, 10, tone);
      this.rect(x - 9, y - 2, 18, 5, tone);
      this.rect(x - 6, y - 5, 14, 10, tone);
      this.rect(x - 3, y - 7, 5, 3, 'e47a46');
      this.rect(x + 8, y - 3, 4, 6, tone);
      this.rect(x + 5, y - 3, 2, 3, '1c1e29');
      this.rect(271, 26, 14, 178, '071218');
      this.rect(273, 204 - 178 * this.progress, 10, 178 * this.progress, inside ? 'ffcc65' : 'df8164');
      this.rect(62, 215, 356, 46, '0c1b25f5');
      this.caption('Giữ F để nâng  •  Thả để hạ  •  X để rời', 233, 12, 'fcdaa1');
      this.caption($fmt('Giữ cá trong vùng xanh   ·   %d%%', $int(this.progress * 100)), 251, 11, 'a8e1cc');
      return;
    }
    this.rect(60, 139, 360, 113, 'd9b477');
    this.rect(61, 140, 358, 111, '0d1b24');
    this.caption(this.place || WATER[this.site], 157, 12, 'ffdf9b');
    WAVES.forEach((c, i) => this.rect(69, 163 + i * 7, 342, 7, c));
    for (let i = 0; i < 36; i++) this.rect(72 + fposmod(i * 97 + t * 13, 318), 167 + ((i * 19) % 29), 5 + (i % 12), 1, '84d5c990');
    const x = 240 + 6 * Math.sin(t * 2), y = 182 + 2 * Math.sin(t * 4) + (this.phase === BITE ? 11 : 0);
    this.panel.draw_line(new Vector2(80, 164), new Vector2(x, y), new Color('f9efc5'), 1);
    for (let i = 0; i < 3; i++) this.panel.draw_arc(new Vector2(x, 188), 3 + fposmod(t * 10 + 5 * i, 15), 0, Math.PI * 2, 20, new Color('a1edd788'));
    this.rect(x - 3, y - 7, 6, 7, 'f95f40');
    this.rect(x - 3, y, 6, 5, 'fff6cb');
    this.caption(this.message, 216, 13, this.phase === BITE ? 'ffcd73' : 'fff2d4');
    this.caption((this.phase === WAIT ? 'F khi phao chìm' : this.phase === BITE ? 'F  •  Giật cần' : 'F  •  Thả lại') + '       X  •  Rời đi', 238, 11, '93d8cb');
  }

  start(where) {
    if (this.visible || !SaveManager.has_item('steel_hook') || this.get_tree().paused) {
      return;
    }
    this.site = where;
    this.show();
    this.get_tree().paused = true;
    this.set_process(true);
    this.cast();
  }

  cast() {
    this.phase = WAIT;
    this.timer = randf_range(1.3, 3.4);
    this.progress = 0.3;
    this.message = 'Chờ phao chìm…';
  }

  close() {
    this.hide();
    this.set_process(false);
    this.get_tree().paused = false;
  }

  finish(msg) {
    this.phase = END;
    this.message = msg;
    this.timer = 0.45;
  }

  radius() {
    return $c([34, 28, 23][this.site]);
  }

  strike() {
    if (this.phase === WAIT) {
      this.finish('Giật quá sớm • Cá đã bơi đi');
    } else if (this.phase === BITE) {
      this.phase = REEL;
      this.speed = 0;
      this.fish_speed = 0;
      this.change = 0.55;
      this.marker = this.radius();
      this.target = this.marker + 7;
      this.aim = this.target;
      this.rare = this.rng.randf() < 0.25;
    } else if (this.phase === END) {
      if (this.timer <= 0) {
        this.cast();
      }
    }
  }

  reel(dt, lift) {
    let r = this.radius();
    this.speed = clampf(this.speed + (lift ? 510 : -395) * dt, -195, 184);
    this.marker += this.speed * dt;
    if (this.marker < r) {
      this.marker = r;
      this.speed = Math.abs(this.speed) * 0.35;
    } else if (this.marker > HEIGHT - r) {
      this.marker = HEIGHT - r;
      this.speed = 0;
    }
    this.change -= dt;
    let pace = $mul([49, 73, 98][this.site], (this.rare ? 1.16 : 1));
    if (this.change <= 0) {
      this.change = this.rng.randf_range(0.72, 1.68) - 0.12 * this.site;
      this.aim = clampf(this.target + this.rng.randf_range(-1, 1) * pace * 1.5, 7, HEIGHT - 7);
      if (Math.abs(this.aim - this.target) < 26) {
        this.aim = clampf(this.target + (this.target < 90 ? 36 : -36), 7, HEIGHT - 7);
      }
    }
    this.fish_speed = move_toward(this.fish_speed, clampf((this.aim - this.target) * 4, -pace, pace), dt * pace * 6);
    this.target = clampf(this.target + this.fish_speed * dt, 6, HEIGHT - 6);
    this.progress = clampf(this.progress + dt * (Math.abs(this.target - this.marker) <= r ? (0.165 - 0.018 * this.site) : -0.19), 0, 1);
    if (this.progress <= 0) {
      this.finish('Cá đã tuột khỏi lưỡi câu');
    } else if (this.progress >= 1) {
      let idx = 2 * this.site + $int(this.rare);
      SaveManager.add($fmt('ch01_side/fish%d', idx), 1);
      this.finish($fmt('Bắt được %s  •  %d vàng tại Haldor', FISH[idx], VALUE[idx]));
    }
  }

  _input(e) {
    if (!this.visible) {
      return;
    }
    this.get_viewport().set_input_as_handled();
    if (e instanceof InputEventMouseButton && $t(e.pressed) && e.button_index === MOUSE_BUTTON_LEFT) {
      this.strike();
    }
    if (!(e instanceof InputEventKey) || !$t(e.pressed) || $t(e.echo)) {
      return;
    }
    if ($in(e.keycode, [KEY_ESCAPE, KEY_X])) {
      this.close();
    } else if ($in(e.keycode, [KEY_F, KEY_SPACE, KEY_ENTER])) {
      this.strike();
    }
  }

  _process(dt) {
    this.clock += dt;
    this.timer -= dt;
    if (this.phase === REEL) {
      let lift = Input.is_key_pressed(KEY_F) || Input.is_key_pressed(KEY_SPACE) || Input.is_key_pressed(KEY_ENTER) || Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT);
      let left = Math.min(dt, 0.12);
      while (left > 0 && this.phase === REEL) {
        let step = Math.min(left, 1 / 120);
        this.reel(step, lift);
        left -= step;
      }
    } else if (this.timer <= 0) {
      if (this.phase === WAIT) {
        this.phase = BITE;
        this.timer = 1.65 - 0.23 * this.site;
        this.message = 'CÁ CẮN CÂU!   •   Nhấn F';
      } else if (this.phase !== END) {
        this.finish('Cá đã tuột khỏi lưỡi câu');
      }
    }
    this.panel.queue_redraw();
  }
}
$consts(Fishing, { WATER, FISH, VALUE, WAIT, BITE, REEL, END, HEIGHT, });
