// During travel the dish, sleeve and fingers are pixels in the same frame.
import {
  $add, $bind, $c, $consts, $float, $int, $mul, $sub, $t, Color, GdNode, Image, ImageTexture, Rect2i, Sprite3D, 
  Vector2, Vector2i, Vector3,
} from './gd.js';

// Coordinates in Kael's 64px west-facing frame. Elbow, palm, rim centre,
// rim height, tilt, drained, duration. Duplicate contact poses lock the rim
// while fingers close or open. The east-facing sheet is mirrored as a unit.
const POSES = [[32, 44, 32, 49, 21, 45, 0, 0, 0.12], [31, 44, 28, 49, 21, 45, 0, 0, 0.10], [30, 44, 25, 48, 21, 45, 0, 0, 0.12], [29, 44, 23, 48, 21, 45, 0, 0, 0.24], [29, 44, 24, 47, 22, 44, 0, 0, 0.10], [29, 44, 25, 46, 23, 43, 0, 0, 0.19], [29, 44, 24, 44, 22, 41, 0, 0, 0.10], [29, 43, 24, 42, 22, 39, 0, 0, 0.10], [29, 42, 24, 40, 22, 37, 0, 0, 0.10], [29, 41, 24, 38, 22, 35, 0, 0, 0.18], [29, 40, 24, 37, 22, 34, 1, 0, 0.23], [29, 39, 24, 36, 22, 33, 2, 0, 0.22], [29, 39, 24, 36, 22, 33, 2, 1, 0.23], [29, 40, 24, 37, 22, 34, 1, 1, 0.14], [29, 41, 24, 38, 22, 35, 0, 1, 0.10], [29, 42, 24, 40, 22, 37, 0, 1, 0.10], [29, 43, 24, 42, 22, 39, 0, 1, 0.10], [29, 44, 24, 44, 22, 41, 0, 1, 0.10], [29, 44, 25, 46, 23, 43, 0, 1, 0.32], [29, 44, 24, 47, 22, 44, 0, 1, 0.12], [29, 44, 23, 48, 21, 45, 0, 1, 0.25], [30, 44, 25, 48, 21, 45, 0, 1, 0.12], [31, 44, 28, 49, 21, 45, 0, 1, 0.12], [32, 44, 32, 49, 21, 45, 0, 1, 0.10]];

// Bảng màu lấy từ chính hình của Lyra. k viền, L/M/D vải xanh sáng/vừa/tối, c/C cổ tay áo, s/S/t da, b/B thắt lưng.
const INKS = { k: '2d1f22', L: '8e8f6e', M: '7b7f60', D: '5f6049', c: 'ead9bb', C: 'bfa88a', s: 'f5c49b', S: 'cb8b66', t: 'ffd6ac', b: '8a6c4c', B: '694e3b', g: '7f8f5f', G: '6a7750', h: '564f3e', w: 'd3bd98', W: 'a68c6b' };
// Mặt nghiêng (hướng trái), từ x=24, y=41: gỡ cây đèn, giữ nguyên tay áo gốc của Lyra.
const SIDE_BODY = ['__..', '___k', '___k', '__k.', '__k.', '__k.', '__k.', '__k.', '__k.', '__k.', '____', '____', '____', '____', '____', '____'];
// Cẳng tay và bàn tay nối vào tay áo gốc, từ x=24, y=46.
const ARM_REACH = ['__k..', '_kww.', '_kwwW', '_kWWW', '__kkkk', '____k'];
const ARM_HALF = ['__k..', '_kww.', '_kswW', '_kSsWk', '__kkk.', '____k'];
const ARM_REST = ['__k..', '__kwW', '__kwW', '__kss', '__kSs', '___kk'];
// Bàn tay giữ thành bát ở chính diện, từ x=36.
const HAND = ['.wk', 'sSw', 'Sskk'];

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
  _half = null;
  _npc = null;

  /** npc: mục của Lyra trong danh sách NPC; quay mặt nói chuyện sẽ trả hình về npc.base_tex nên phải đổi cả hai. */
  setup(giver, receiver, actor, npc = null) {
    this._npc = npc;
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
    this._half = this._carry_sheet(src, 4);
    this._wear(this._full);
    this._lyra.frame_coords = new Vector2i(0, 14);
  }

  _wear(t) {
    this._lyra.texture = t;
    if (this._npc !== null) this._npc.base_tex = t;
  }

  finish() {
    this._wear(this._original);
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

  /** Vẽ một mảng điểm ảnh theo chữ; '.' giữ nguyên hình cũ, '_' xoá trong suốt. */
  _stamp(img, rows, x0, y0, mirror = null) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === '.') return;
      const x = mirror === null ? x0 + i : mirror - x0 - i;
      img.set_pixel(x, y0 + j, ch === '_' ? Color.TRANSPARENT : new Color(INKS[ch]));
    }));
  }

  // Lyra vốn xách đèn: gỡ đèn cũ, giữ tay áo gốc rồi vẽ cẳng tay bưng bát, nên lúc nào cũng chỉ có hai tay.
  _carry_pose(img, dir, mode, col, bob) {
    const y = 45 + bob;
    if (dir === 4) {
      // Đi quay lưng: bát ở trước bụng nên không thấy. Nửa áo choàng bên xách đèn lấy đối xứng từ nửa bên kia.
      const half = img.duplicate();
      half.flip_x();
      img.fill_rect(new Rect2i(33, 41, 15, 16), Color.TRANSPARENT);
      img.blit_rect(half, new Rect2i(31, 41, 15, 16), new Vector2i(33, 41));   // trục thân ở x = 32,5
      return;
    }
    if (dir === 0) {
      // Chính diện: cánh tay không xách đèn vốn đã gập trước bụng, lấy đối xứng cho tay kia rồi đặt bát giữa hai bàn tay.
      const other = img.duplicate();
      other.flip_x();
      img.fill_rect(new Rect2i(14, 41, 13, 23), Color.TRANSPARENT);
      img.blit_rect(other, new Rect2i(20, 41, 6, 16), new Vector2i(24, 41));
      this._draw_bowl(img, [0, 0, 0, 0, 34, y, 0, mode], col % 3);
      for (const m of [null, 67]) this._stamp(img, HAND, 36, y + 1, m);
      return;
    }
    this._stamp(img, SIDE_BODY, 24, 41);
    if (mode === 3 || mode === 4) {
      this._stamp(img, mode === 3 ? ARM_REST : ARM_HALF, 24, 46);
      return;
    }
    this._stamp(img, ARM_REACH, 24, 46 + bob);
    if (mode < 2) {
      this._draw_bowl(img, [0, 0, 0, 0, 23, y, 0, mode], col % 3);
    }
    // bàn tay đỡ dưới đáy bát, ngón cái giữ thành bát
    this._stamp(img, ['....t', '.ssss', '.kSSS', '..kkk'], 21, y + 2);
  }

  _transfer_frame(action, i) {
    action.frame = i;
    this._wear(i <= 4 || i >= 19 ? this._open : i === 5 || i === 18 ? this._half : this._rest);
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
      // cánh tay trên là áo da, cẳng tay mang giáp bạc như hình gốc
      this._stroke(img, shoulder, elbow, 5, ink);
      this._stroke(img, shoulder, elbow, 3, new Color('5c3a30'));
      this._stroke(img, elbow, grip, 5, ink);
      this._stroke(img, elbow, grip, 3, new Color('65605f'));
      this._stroke(img, $sub(elbow, Vector2i.DOWN), $sub(grip, Vector2i.DOWN), 1, new Color('9a9893'));
      img.blit_rect(base, new Rect2i(29, 36, 6, 6), new Vector2i(29, 36));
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

  _overlay(fine, base, pose) {
    const out = fine.duplicate(), a = base.cx.getImageData(0, 0, 64, 64).data, b = pose.cx.getImageData(0, 0, 64, 64).data;
    for (let i = 0; i < a.length; i += 4) {
      if (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2] && a[i + 3] === b[i + 3]) continue;
      out.cx.fillStyle = `rgb(${b[i]},${b[i + 1]},${b[i + 2]})`;
      out.cx.fillRect((i / 4 % 64) * 2, Math.floor(i / 256) * 2, 2, 2);
    }
    return out;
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
    // tay và bát vẽ theo ô 64 điểm, phóng đôi rồi chồng lên hình mịn 128 điểm ở những chỗ có thay đổi
    const fine = source.get_region(new Rect2i(0, 256, 128, 128)), base = Image.create(64, 64, false, Image.FORMAT_RGBA8);
    base.cx.imageSmoothingEnabled = false;
    base.cx.drawImage(fine.cv, 0, 0, 64, 64);
    let sheet = Image.create(128 * POSES.size(), 128, false, Image.FORMAT_RGBA8);
    for (let i = 0, n1 = POSES.size(); i < n1; i++) {
      sheet.blit_rect(this._overlay(fine, base, this._pose(base, POSES[i], i)), new Rect2i(0, 0, 128, 128), new Vector2i(i * 128, 0));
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
    this._wear(this._empty);
    action.hide();
    action.queue_free();
    actor.show();
  }
}
$consts(MedicineScene, { POSES, });
