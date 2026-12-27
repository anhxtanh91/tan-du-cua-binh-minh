import {
  $consts, $fmt, $in, $int, $t, CanvasLayer, Control, Input, InputEventKey, InputEventMouseButton, 
  KEY_ENTER, KEY_ESCAPE, KEY_F, KEY_SPACE, KEY_X, MOUSE_BUTTON_LEFT, RandomNumberGenerator, clampf, move_toward, 
  randf_range, Color, Rect2, Vector2, fposmod,
} from './gd.js';
import { RARITY, TONE, bite, cm, keep, sizeOf } from './fishData.js';
import { STAGE, drawFish } from './fishMotion.js';
import { SaveManager } from './saveManager.js';

// Trong lúc câu không được để lộ món đang cắn: mọi món chung một hình cá, một màu, một cỡ vùng xanh; kéo lên rồi mới biết.
/** Nửa vùng xanh. */
const RADIUS = 32;
/** Độ khó khi kéo theo sức ghì 1..5 (bằng độ hiếm, rác thì ngẫu nhiên): tốc độ cá, tốc độ đầy thanh. */
const PACE = [0, 46, 62, 84, 108, 130], GAIN = [0, 0.172, 0.162, 0.152, 0.142, 0.132];
/** Bóng cá chung: nửa bề dày của từng cột điểm ảnh, từ mõm tới chót đuôi. */
const SHAPE = [1, 3, 4, 5, 6, 6, 7, 7, 7, 7, 6, 6, 5, 5, 4, 3, 2, 2, 3, 5, 6, 7, 5];
const WAIT = 0, BITE = 1, REEL = 2, END = 3, HAUL = 4;
// All heights measured from the bottom of a 178px water column.
const HEIGHT = 178;

const SHIFT = 136;                  // khung kéo cá cũng vậy
const CARD = 92;                    // thẻ khoe cá lệch sang phải, chừa chỗ cho Kael đang đỡ cá

const DEPTHS = ['387780', '2c646e', '285860', '214952', '1d424e', '1c3d4b', '183743', '142f3a', '112a36'];
const WAVES = ['193541', '1c4350', '205260', '266474', '287484'];

export class Fishing extends CanvasLayer {
  place = '';
  spot = 'l';                      // mã chỗ câu, xem PLACES trong fishData.js
  sky = () => 'clear';             // thời tiết và giờ hiện tại, scenes/chapter1.js gắn vào
  hour = () => 12;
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
  prey = null;                     // món đang cắn câu
  might = 1;                       // sức ghì 1..5, xem PACE
  got = null;                      // món vừa kéo lên: {f, size, first, best}
  stage = null;                    // cảnh Kael đỡ cá (catchScene.js), scenes/chapter1.js gắn vào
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
      this.rect(185 + SHIFT, 5, 110, 207, 'd4ac65');
      this.rect(187 + SHIFT, 7, 106, 203, '10222b');
      this.text(this.place, 240 + SHIFT, 21, 11, 'ffdc94');
      for (let i = 0; i < 9; i++) {
        this.rect(194 + SHIFT, 26 + i * 20, 70, 20, DEPTHS[i]);
        this.rect(194 + SHIFT, 26 + i * 20, 6, 1, 'bdc8ae');
        this.rect(204 + SHIFT + fposmod(i * 23, 52), 203 - fposmod(i * 37 + t * 21, 172), 2, 2, '86bbc6');
      }
      const r = RADIUS, top = 204 - this.marker - r, inside = Math.abs(this.marker - this.target) <= r;
      this.rect(196 + SHIFT, top, 66, 2 * r, inside ? '67db9c99' : '65bf8d55');
      for (const y of [top, top + 2 * r - 2]) this.rect(196 + SHIFT, y, 66, 2, 'aaf5b7');
      this.shadow(228 + SHIFT + Math.sin(t * 6) * 4, 204 - this.target, t, inside ? 0.6 : 1);
      this.rect(271 + SHIFT, 26, 14, 178, '071218');
      this.rect(273 + SHIFT, 204 - 178 * this.progress, 10, 178 * this.progress, inside ? 'ffcc65' : 'df8164');
      this.rect(62, 215, 356, 46, '0c1b25f5');
      this.caption('Giữ F để nâng  •  Thả để hạ  •  X để rời', 233, 12, 'fcdaa1');
      this.caption($fmt('Giữ cá trong vùng xanh   ·   %d%%', $int(this.progress * 100)), 251, 11, 'a8e1cc');
      return;
    }
    if (this.phase === HAUL) return;
    if (this.phase === END && this.got) { this.paintCatch(); return; }
    // khung chờ nằm bên phải, chừa chỗ cho Kael đang cầm cần
    const mid = 366, L = 262;
    this.rect(L, 100, 208, 113, 'd9b477');
    this.rect(L + 1, 101, 206, 111, '0d1b24');
    this.text(this.place, mid, 118, 12, 'ffdf9b');
    WAVES.forEach((c, i) => this.rect(L + 9, 124 + i * 7, 190, 7, c));
    for (let i = 0; i < 22; i++) this.rect(L + 11 + fposmod(i * 97 + t * 13, 172), 128 + ((i * 19) % 29), 5 + (i % 10), 1, '84d5c990');
    const x = mid + 6 * Math.sin(t * 2), y = 143 + 2 * Math.sin(t * 4) + (this.phase === BITE ? 11 : 0);
    this.panel.draw_line(new Vector2(L + 12, 125), new Vector2(x, y), new Color('f9efc5'), 1);
    for (let i = 0; i < 3; i++) this.panel.draw_arc(new Vector2(x, 149), 3 + fposmod(t * 10 + 5 * i, 15), 0, Math.PI * 2, 20, new Color('a1edd788'));
    this.rect(x - 3, y - 7, 6, 7, 'f95f40');
    this.rect(x - 3, y, 6, 5, 'fff6cb');
    this.text(this.message, mid, 178, 12, this.phase === BITE ? 'ffcd73' : 'fff2d4');
    this.text((this.phase === WAIT ? 'F khi phao chìm' : this.phase === BITE ? 'F  •  Giật cần' : 'F  •  Thả lại') + '       X  •  Rời đi', mid, 200, 10, '93d8cb');
  }

  /** Bóng cá chung cho mọi món đang cắn câu, tâm ở (x, y); k: độ mạnh khi quẫy. */
  shadow(x, y, t, k) {
    const x0 = Math.round(x - SHAPE.length / 2), y0 = Math.round(y);
    const wag = (i) => Math.round(3 * k * (i / SHAPE.length) ** 1.5 * Math.sin(t * 14 - i * 0.18));
    SHAPE.forEach((h, i) => this.rect(x0 + i - 1, y0 + wag(i) - h - 1, 3, 2 * h + 2, '10222b'));
    SHAPE.forEach((h, i) => this.rect(x0 + i, y0 + wag(i) - h, 1, 2 * h, 'd5faf5'));
    this.rect(x0 + 4, y0 - 3, 2, 2, '10222b');
  }

  /** Con cá đang quẫy, tâm ở (x, y), mỗi điểm ảnh rộng s. */
  fish(f, x, y, s, t) {
    const c = this.brush ??= Object.assign(document.createElement('canvas'), { width: STAGE.w, height: STAGE.h }).getContext('2d');
    if (!drawFish(c, f, t)) return;
    this.panel._cx.imageSmoothingEnabled = false;
    this.panel._cx.drawImage(c.canvas, x - (STAGE.w * s) / 2, y - (STAGE.h * s) / 2, STAGE.w * s, STAGE.h * s);
  }

  /** Thẻ khoe món vừa câu được. */
  paintCatch() {
    const { f, size, first, best } = this.got, tone = f.trash ? 'c9c2b0' : TONE[f.rare];
    this.rect(135 + CARD, 62, 210, 162, 'd9b477');
    this.rect(136 + CARD, 63, 208, 160, '0d1b24');
    this.rect(146 + CARD, 72, 188, 78, '193541');
    for (let i = 0; i < 26; i++) this.rect(148 + CARD + fposmod(i * 71 + this.clock * 9, 178), 76 + ((i * 29) % 70), 4 + (i % 7), 1, '84d5c938');
    const c = this.panel._cx;
    c.save();
    c.beginPath(); c.rect(146 + CARD, 72, 188, 78); c.clip(); // quẫy mạnh mấy cũng không tràn ra ngoài khung nước
    this.fish(f, 240 + CARD, 111, 4 / 3, this.clock - this.landed);
    c.restore();
    if (first) { this.rect(296 + CARD, 72, 38, 14, 'ffc759'); this.text('MỚI!', 315 + CARD, 82, 9, '2a1a08'); }
    this.text(f.name, 240 + CARD, 167, 14, 'fff2d4');
    this.text(f.trash ? 'Rác' : '★'.repeat(f.rare) + '  ' + RARITY[f.rare], 240 + CARD, 182, 10, tone);
    this.text(f.trash ? f.note : `Dài ${cm(size)}  •  ${f.price} vàng tại Haldor${best ? '  •  Kỷ lục!' : ''}`, 240 + CARD, 196, 9, best ? 'ffc759' : 'a8e1cc');
    this.text('F  •  Thả tiếp        X  •  Rời đi', 240 + CARD, 214, 9, '93d8cb');
  }
  text(txt, x, y, size, c) { this.panel.draw_string(null, new Vector2(x - 100, y), txt, 1, 200, size, new Color(c)); }

  start(where) {
    if (this.visible || !SaveManager.has_item('steel_hook') || this.get_tree().paused) {
      return;
    }
    this.spot = where;
    this.show();
    this.stage?.open();
    this.get_tree().paused = true;
    this.set_process(true);
    this.cast();
  }

  cast() {
    this.phase = WAIT;
    this.got = null;
    this.stage?.cast();
    this.prey = bite(this.spot, this.hour(), this.sky(), this.rng.randf());
    this.might = this.prey.rare || 1 + Math.floor(3 * this.rng.randf());
    this.timer = randf_range(1.3, 3.4);
    this.progress = 0.3;
    this.message = 'Chờ phao chìm…';
  }

  close() {
    this.stage?.leave();
    this.hide();
    this.set_process(false);
    this.get_tree().paused = false;
  }

  land() {
    const f = this.prey, size = sizeOf(f);
    this.got = { f, size, ...keep(f, size) };
    this.landed = this.clock;
    if (!this.stage) return this.finish('');
    this.phase = HAUL;               // cá vọt lên, Kael đỡ bằng hai tay, xong mới hiện thẻ
    this.stage.begin(f);
  }

  finish(msg) {
    this.phase = END;
    this.message = msg;
    this.timer = 0.45;
  }

  strike() {
    if (this.phase === WAIT) {
      this.finish('Giật quá sớm • Cá đã bơi đi');
    } else if (this.phase === BITE) {
      this.phase = REEL;
      this.speed = 0;
      this.fish_speed = 0;
      this.change = 0.55;
      this.marker = RADIUS;
      this.target = this.marker + 7;
      this.aim = this.target;
    } else if (this.phase === HAUL) {
      if (this.stage.held) this.finish(''); // sốt ruột thì bấm F để xem thẻ luôn
    } else if (this.phase === END) {
      if (this.timer <= 0) {
        this.cast();
      }
    }
  }

  reel(dt, lift) {
    const r = RADIUS;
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
    let pace = PACE[this.might];
    if (this.change <= 0) {
      this.change = this.rng.randf_range(0.72, 1.68) - 0.06 * this.might;
      this.aim = clampf(this.target + this.rng.randf_range(-1, 1) * pace * 1.5, 7, HEIGHT - 7);
      if (Math.abs(this.aim - this.target) < 26) {
        this.aim = clampf(this.target + (this.target < 90 ? 36 : -36), 7, HEIGHT - 7);
      }
    }
    this.fish_speed = move_toward(this.fish_speed, clampf((this.aim - this.target) * 4, -pace, pace), dt * pace * 6);
    this.target = clampf(this.target + this.fish_speed * dt, 6, HEIGHT - 6);
    this.progress = clampf(this.progress + dt * (Math.abs(this.target - this.marker) <= r ? GAIN[this.might] : -0.19), 0, 1);
    if (this.progress <= 0) {
      this.finish('Cá đã tuột khỏi lưỡi câu');
    } else if (this.progress >= 1) {
      this.land();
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
    this.stage?.update(dt, this.phase, (this.target - HEIGHT / 2) / (HEIGHT / 2));
    if (this.phase === HAUL) {
      if (this.stage.done) this.finish('');
    } else if (this.phase === REEL) {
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
        this.timer = 1.7 - 0.1 * this.might;
        this.message = 'PHAO CHÌM!   •   Nhấn F';
      } else if (this.phase !== END) {
        this.finish('Cá đã tuột khỏi lưỡi câu');
      }
    }
    this.panel.queue_redraw();
  }
}
$consts(Fishing, { WAIT, BITE, REEL, END, HAUL, HEIGHT, });
