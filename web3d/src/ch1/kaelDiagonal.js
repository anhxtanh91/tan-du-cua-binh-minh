// Khung chém theo 4 hướng chéo (chuyển từ kael_diagonal.gd; ảnh hd2d/kael_diag.png do tools/kael/swing.py ghép).
import { Input, Vector2, Vector2i, KEY_A, KEY_D, KEY_W, KEY_S, KEY_LEFT, KEY_RIGHT, KEY_UP, KEY_DOWN, clampf } from './gd.js';
import { mirror } from '../engine/mirror.js';
import { pad } from '../engine/gamepad.js';

const down = (a, b) => (Input.is_key_pressed(a) || Input.is_key_pressed(b) ? 1 : 0);

export class KaelDiagonal {
  static input_axis() { return pad.move.x || pad.move.z ? new Vector2(mirror.k * pad.move.x, pad.move.z) : new Vector2(mirror.k * (down(KEY_D, KEY_RIGHT) - down(KEY_A, KEY_LEFT)), down(KEY_S, KEY_DOWN) - down(KEY_W, KEY_UP)); }
  static play(sprite, atlas, dir, combo, time_left) {
    if (sprite.texture !== atlas) { sprite.texture = atlas; sprite.hframes = 6; sprite.vframes = 24; }
    sprite.flip_h = false;
    const d8 = ((dir % 8) + 8) % 8;
    sprite.frame_coords = new Vector2i(clampf(1 - time_left / 0.28, 0, 0.999) * 6, d8 * 3 + combo - 1);
  }
}
