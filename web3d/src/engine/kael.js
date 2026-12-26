// Hình của Kael (vẽ bằng tools/kael/gen_kael.py, mịn gấp đôi nhân vật thường): động tác nào nằm ở ô nào của hai tấm ảnh.
// Hướng 0-7 là S, SW, W, NW, N, NE, E, SE của thế giới. Khung hình soi gương thì lấy hướng đối diện rồi lật ngang,
// để giáp vai, bàn tay Hư Không và thanh kiếm luôn ở đúng bên người như trong chân dung.
import { tex } from '../materials.js';
import { mirror } from './mirror.js';
import DATA from './kael.json';

export const KAEL_IMGS = DATA.sheets.map((s) => s[0]);
export const KAEL_K = DATA.k;                       // mịn gấp mấy lần lưới điểm ảnh 0.035 m của các nhân vật khác
const CELL = DATA.cell;

/** Ô thứ i của động tác: {path, hf, vf, col, row, flip}. i vượt quá thì quay vòng. */
export function kaelCell(anim, dir, i = 0) {
  const flip = mirror.k < 0, d = flip ? (8 - dir) % 8 : dir, more = DATA.more[anim];
  if (more) { const at = more[d] + i; return { ...sheet(1), col: at % 16, row: Math.floor(at / 16), flip }; }
  const [s, c, r, n] = DATA.anims[anim];
  return { ...sheet(s), col: c + (i % n), row: r + d, flip };
}
const sheet = (s) => ({ path: DATA.sheets[s][0], hf: DATA.sheets[s][1], vf: DATA.sheets[s][2] });
/** Số ô của động tác. */
export const kaelLen = (anim) => DATA.anims[anim][3];
/** Ô ứng với quãng k (0..1) của một động tác diễn một lần. */
export const kaelAt = (anim, k) => Math.floor(Math.max(0, Math.min(0.999, k)) * kaelLen(anim));

/** Vẽ một ô lên canvas, cỡ size x size. raw: giữ nguyên hướng trong ảnh, không tính chuyện soi gương. */
export function drawKael(cx, anim, dir, i, x, y, size, raw = true) {
  const k = mirror.k; if (raw) mirror.k = 1;
  const c = kaelCell(anim, dir, i); mirror.k = k;
  cx.save(); cx.translate(x + (c.flip ? size : 0), y); if (c.flip) cx.scale(-1, 1);
  cx.drawImage(tex(c.path).image, c.col * CELL, c.row * CELL, CELL, CELL, 0, 0, size, size);
  cx.restore();
}
