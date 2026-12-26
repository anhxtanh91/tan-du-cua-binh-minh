// Phím đi thành véc-tơ, đã tính khung hình soi gương.
import { Input, Vector2, KEY_A, KEY_D, KEY_W, KEY_S, KEY_LEFT, KEY_RIGHT, KEY_UP, KEY_DOWN } from './gd.js';
import { mirror } from '../engine/mirror.js';

const down = (a, b) => (Input.is_key_pressed(a) || Input.is_key_pressed(b) ? 1 : 0);

export class KaelDiagonal {
  static input_axis() { return new Vector2(mirror.k * (down(KEY_D, KEY_RIGHT) - down(KEY_A, KEY_LEFT)), down(KEY_S, KEY_DOWN) - down(KEY_W, KEY_UP)); }
}
