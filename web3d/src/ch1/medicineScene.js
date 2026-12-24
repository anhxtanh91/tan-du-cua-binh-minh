// During travel the dish, sleeve and fingers are pixels in the same frame.
import {
  $add, $bind, $c, $consts, $float, $int, $mul, $sub, $t, Color, GdNode, Image, ImageTexture, Rect2i, Sprite3D, 
  Vector2, Vector2i, Vector3,
} from './gd.js';

// Coordinates in Kael's 64px west-facing frame. Elbow, palm, rim centre,
// rim height, tilt, drained, duration. Duplicate contact poses lock the rim
// while fingers close or open. The east-facing sheet is mirrored as a unit.
const POSES = [[32, 44, 32, 49, 21, 45, 0, 0, 0.12], [31, 44, 28, 49, 21, 45, 0, 0, 0.10], [30, 44, 25, 48, 21, 45, 0, 0, 0.12], [29, 44, 23, 48, 21, 45, 0, 0, 0.24], [29, 44, 24, 47, 22, 44, 0, 0, 0.10], [29, 44, 25, 46, 23, 43, 0, 0, 0.19], [29, 44, 24, 44, 22, 41, 0, 0, 0.10], [29, 43, 24, 42, 22, 39, 0, 0, 0.10], [29, 42, 24, 40, 22, 37, 0, 0, 0.10], [29, 41, 24, 38, 22, 35, 0, 0, 0.18], [29, 40, 24, 37, 22, 34, 1, 0, 0.23], [29, 39, 24, 36, 22, 33, 2, 0, 0.22], [29, 39, 24, 36, 22, 33, 2, 1, 0.23], [29, 40, 24, 37, 22, 34, 1, 1, 0.14], [29, 41, 24, 38, 22, 35, 0, 1, 0.10], [29, 42, 24, 40, 22, 37, 0, 1, 0.10], [29, 43, 24, 42, 22, 39, 0, 1, 0.10], [29, 44, 24, 44, 22, 41, 0, 1, 0.10], [29, 44, 25, 46, 23, 43, 0, 1, 0.32], [29, 44, 24, 47, 22, 44, 0, 1, 0.12], [29, 44, 23, 48, 21, 45, 0, 1, 0.25], [30, 44, 25, 48, 21, 45, 0, 1, 0.12], [31, 44, 28, 49, 21, 45, 0, 1, 0.12], [32, 44, 32, 49, 21, 45, 0, 1, 0.10]];

export class MedicineScene extends GdNode {
  _giver = null;
  _receiver = null;
  _actor = null;
  _lyra = null;
  _original = null;
  _full = null;
  _empty = null;
  _open = null;
  _rest = null;

  setup(giver, receiver, actor) {
    this._actor = actor;
    this._giver = giver;
    this._receiver = receiver;
    this._lyra = giver.get_child(0);
    this._original = $c(this._lyra.texture);
    let src = this._original.get_image();
    if ($t(src.is_compressed())) {
      src.decompress();
    }
    src.convert(Image.FORMAT_RGBA8);
    this._full = this._carry_sheet(src, 0);
    this._empty = this._carry_sheet(src, 1);
    this._open = this._carry_sheet(src, 2);
    this._rest = this._carry_sheet(src, 3);
    this._lyra.texture = this._full;
    this._lyra.frame_coords = new Vector2i(0, 14);
  }

  finish() {
    this._lyra.texture = this._original;
  }

  _carry_sheet(src, mode) {
    let sheet = Image.create(768, 1024, false, Image.FORMAT_RGBA8);
    for (const row of [0, 2, 4, 6, 8, 10, 12, 14]) {
      if (mode >= 2 && row !== 2 && row !== 6) {
        continue;
      }
      let dir = row % 8;
      let source_dir = dir === 6 ? 2 : dir;
      let still = src.get_region(new Rect2i(0, source_dir * 64, 64, 64));
      for (let col = 0; col < 12; col++) {
        let frame_img = still.duplicate();
        // Keep the walking skirt and boots; the serving arm stays bent.
        if (row >= 8) {
          frame_img.blit_rect(src, new Rect2i(col * 64 + 25, (source_dir + 8) * 64 + 52, 14, 12), new Vector2i(25, 52));
        }
        let bob = row >= 8 && [2, 3].includes(col % 6) ? 1 : 0;
        this._carry_pose(frame_img, source_dir, mode, col, bob);
        if (dir === 6) {
          frame_img.flip_x();
        }
        sheet.blit_rect(frame_img, new Rect2i(0, 0, 64, 64), new Vector2i(col * 64, row * 64));
      }
    }
    return ImageTexture.create_from_image(sheet);
  }

  _carry_pose(img, dir, mode, col, bob) {
    let ink = new Color('352620');
    let cloth = new Color('77704e');
    let cuff = new Color('ece0be');
    let skin = new Color('e7a274');
    let y = 45 + bob;
    if (dir === 4) {
      // Walking away: the torso occludes the bowl, only its right edge shows.
      img.fill_rect(new Rect2i(37, 41, 10, 16), Color.TRANSPARENT);
      this._draw_bowl(img, [0, 0, 0, 0, 36, y, 0, mode], col % 3);
      img.fill_rect(new Rect2i(35, 41, 3, 9), cloth);
      img.fill_rect(new Rect2i(37, y + 1, 3, 3), ink);
      img.fill_rect(new Rect2i(37, y + 1, 2, 2), cuff);
      return;
    }
    if (dir === 0) {
      img.fill_rect(new Rect2i(16, 41, 11, 16), Color.TRANSPARENT);
      for (const side of [-1, 1]) {
        let shoulder = new Vector2i(32 + side * 6, 41);
        let hand = new Vector2i(32 + side * 4, y + 2);
        this._stroke(img, shoulder, hand, 5, ink);
        this._stroke(img, shoulder, hand, 3, cloth);
        img.fill_rect(new Rect2i(hand.x - 1, y, 3, 3), cuff);
      }
      this._draw_bowl(img, [0, 0, 0, 0, 32, y, 0, mode], col % 3);
      for (const x of [28, 35]) {
        img.fill_rect(new Rect2i(x - 1, y + 2, 3, 2), skin);
      }
      return;
    }
    if (mode === 3) {
      return;
    }
    let elbow = new Vector2i(30, 46 + bob);
    let palm = new Vector2i(24, y + 3);
    this._stroke(img, new Vector2i(32, 41), elbow, 5, ink);
    this._stroke(img, new Vector2i(32, 41), elbow, 3, cloth);
    this._stroke(img, elbow, palm, 4, ink);
    this._stroke(img, elbow, palm, 2, cloth);
    img.fill_rect(new Rect2i(26, y + 1, 2, 3), cuff);
    img.fill_rect(new Rect2i(21, y + 3, 6, 2), ink);
    if (mode < 2) {
      this._draw_bowl(img, [0, 0, 0, 0, 23, y, 0, mode], col % 3);
    }
    img.fill_rect(new Rect2i(22, y + 3, 4, 1), skin);
    img.fill_rect(new Rect2i(25, y + 2, 2, 2), skin);
    img.set_pixel(25, y + 2, new Color('ffcc92'));
  }

  _transfer_frame(action, i) {
    action.frame = i;
    this._lyra.texture = i <= 4 || i >= 19 ? this._open : this._rest;
  }

  _stroke(img, a, b, width, col) {
    let steps = Math.max(1, Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)));
    for (let i = 0, n1 = steps + 1; i < n1; i++) {
      let pt = new Vector2i(new Vector2(a).lerp(new Vector2(b), i / steps).round());
      img.fill_rect(new Rect2i($sub(pt, $mul(Vector2i.ONE, (width >> 1))), $mul(Vector2i.ONE, width)), col);
    }
  }

  _pose(base, p, index) {
    let img = base.duplicate();
    let elbow = new Vector2i(p[0], p[1]);
    let grip = new Vector2i(p[2], p[3]);
    let shoulder = new Vector2i(32, 39);
    let ink = new Color('302020');
    // Replace the hanging vambrace with the tunic beneath it.
    if (index > 0 && index < POSES.size() - 1) {
      img.fill_rect(new Rect2i(30, 41, 5, 9), new Color('492f26'));
      img.fill_rect(new Rect2i(33, 41, 2, 9), new Color('372321'));
      img.fill_rect(new Rect2i(30, 44, 5, 1), new Color('71503b'));
      this._stroke(img, shoulder, elbow, 5, ink);
      this._stroke(img, shoulder, elbow, 3, new Color('624337'));
      img.blit_rect(base, new Rect2i(29, 36, 6, 5), new Vector2i(29, 36));
      this._stroke(img, elbow, grip, 4, ink);
      this._stroke(img, elbow, grip, 2, new Color('796454'));
      this._stroke(img, $sub(elbow, Vector2i.DOWN), $sub(grip, Vector2i.DOWN), 1, new Color('ac9273'));
    }
    if ([10, 11, 12, 13].includes(index)) {
      img.fill_rect(new Rect2i(26, 31, 2, 1), new Color('683c30'));
      img.set_pixel(27, 30, new Color('cb8b62'));
    }
    this._draw_bowl(img, p, index);
    if (index > 0 && index < POSES.size() - 1) {
      img.fill_rect(new Rect2i(grip.x - 2, grip.y - 1, 4, 3), ink);
      img.fill_rect(new Rect2i(grip.x - 1, grip.y - 1, 3, 2), new Color('b77351'));
      img.set_pixel(grip.x - 1, grip.y - 1, new Color('f7bd87'));
      if (index >= 3 && index <= 20) {
        img.set_pixel(grip.x, grip.y - 2, new Color('eaa977'));
      }
    }
    return img;
  }

  _draw_bowl(img, p, index) {
    let ink = new Color('302020');
    // The far lip rises while the near edge stays at the mouth.
    for (let x = -4; x < 4; x++) {
      let y = p[5] + Math.round($float($mul(x, p[6])) / 4);
      let h = Math.abs(x * 2 + 1) < 5 ? 4 : (Math.abs(x * 2 + 1) < 7 ? 3 : 2);
      img.fill_rect(new Rect2i(p[4] + x, y, 1, h), ink);
      img.set_pixel(p[4] + x, y, new Color('f7c57b'));
      if (h >= 3) {
        img.set_pixel(p[4] + x, y + 1, new Color('ae5936'));
        if (p[7] === 0 && x >= -3 + $int(p[6]) * 2 && x <= 2) {
          img.set_pixel(p[4] + x, p[5] + $int(p[6]), new Color('98d27f'));
        }
      }
    }
    if (p[7] === 0 && p[6] === 0 && index < 8) {
      for (let j = 1; j < 5; j++) {
        img.set_pixel(p[4] - 2 + Math.round(Math.sin(index + j)), p[5] - j, new Color('a3b7ae'));
      }
    }
  }

  async serve() {
    let actor = this._actor;
    let source = actor.texture.get_image();
    if ($t(source.is_compressed())) {
      source.decompress();
    }
    source.convert(Image.FORMAT_RGBA8);
    let base = source.get_region(new Rect2i(0, 128, 64, 64));
    let sheet = Image.create(64 * POSES.size(), 64, false, Image.FORMAT_RGBA8);
    for (let i = 0, n1 = POSES.size(); i < n1; i++) {
      sheet.blit_rect(this._pose(base, POSES[i], i), new Rect2i(0, 0, 64, 64), new Vector2i(i * 64, 0));
    }
    let action = new Sprite3D();
    action.texture = ImageTexture.create_from_image(sheet);
    action.hframes = POSES.size();
    action.pixel_size = actor.pixel_size;
    action.offset = $c(actor.offset);
    action.shaded = $c(actor.shaded);
    action.modulate = actor.modulate.copy();
    action.cast_shadow = $c(actor.cast_shadow);
    action.texture_filter = $c(actor.texture_filter);
    action.alpha_cut = $c(actor.alpha_cut);
    action.flip_h = this._giver.global_position.x > this._receiver.global_position.x;
    this._receiver.add_child(action);
    action.position = $add(actor.position, new Vector3(0, 0, 0.025));
    actor.hide();
    this._transfer_frame(action, 0);
    let tw = this.create_tween();
    for (let i = 0, n2 = POSES.size(); i < n2; i++) {
      tw.tween_callback($bind((...a) => this._transfer_frame(...a), action, i));
      tw.tween_interval(POSES[i][8]);
    }
    await tw.finished;
    this._lyra.texture = this._empty;
    action.hide();
    action.queue_free();
    actor.show();
  }
}
$consts(MedicineScene, { POSES, });
