"""Tuần lộc của Seraphina: đổi lông con hươu đực sẵn có (hd2d/animals/stag.png), phủ tấm yên Elf, ghép Seraphina (anim8) lên lưng.
Ra hai tấm cùng khổ 12 cột x 8 hướng: reindeer.png (không người) và reindeer_sera.png. Chạy: python3 tools/ch3/reindeer.py (cần pillow, numpy)."""
import os
import numpy as np
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(__file__), '../../public/assets/')
SRC = Image.open(R + 'hd2d/animals/stag.png').convert('RGBA'); SERA = Image.open(R + 'anim8/seraphina.png').convert('RGBA')
CW, CH, Z, W, H, FOOT = 96, 80, 1.6, 176, 176, 170      # ô gốc, độ phóng, ô mới, chân đứng ở dòng FOOT
SEAT = [48, 53, 57, 52, 48, 43, 38, 42]                 # cột ngồi theo hướng S SW W NW N NE E SE (toạ độ ô gốc)
RUFF = [(48, 44, 11, 15), (36, 42, 9, 14), (31, 40, 9, 13), (35, 40, 8, 11), None, (60, 40, 8, 11), (64, 40, 9, 13), (59, 42, 9, 14)]


def coat(cell, row):
    a = np.asarray(cell).astype(float); rgb, al = a[..., :3], a[..., 3]
    lum = rgb @ [0.35, 0.5, 0.15]; yy, xx = np.mgrid[0:CH, 0:CW]
    red = (rgb[..., 0] - rgb[..., 2] > 45) & (al > 60)
    ramp = lambda l, c: np.stack([np.interp(l, [20, 60, 105, 150, 210], [q[i] for q in c]) for i in range(3)], -1)
    fur = ramp(lum, [(34, 26, 28), (68, 55, 52), (124, 106, 94), (168, 150, 132), (226, 214, 196)])
    pale = ramp(lum, [(52, 44, 46), (120, 108, 102), (206, 194, 176), (234, 226, 210), (250, 246, 236)])
    out = rgb.copy(); body = red & (yy > 25); out[body] = fur[body]
    horn = (al > 60) & (yy <= 25); out[horn] = (ramp(lum, [(40, 30, 28), (92, 74, 62), (150, 126, 100), (196, 172, 138), (238, 220, 188)]))[horn]
    if RUFF[row]:
        x, y, rx, ry = RUFF[row]; f = ((1.15 - ((xx - x) / rx) ** 2 - ((yy - y) / ry) ** 2) * 2.2).clip(0, 1)[..., None] * (0.6 if row in (3, 5) else 1); out = np.where(body[..., None], out * (1 - f) + pale * f, out)
    return Image.fromarray(np.dstack([out, al]).clip(0, 255).astype('uint8'))


def grow(cell):
    """Phóng con vật lên khổ nét của tấm ngựa, giữ mép sắc."""
    g = cell.resize((round(CW * Z), round(CH * Z)), Image.LANCZOS); a = np.asarray(g).copy(); a[..., 3] = np.where(a[..., 3] > 120, 255, 0)
    base = Image.new('RGBA', (W, H)); base.paste(Image.fromarray(a), (ox, oy)); return base


ox, oy = round(W / 2 - 48 * Z), round(FOOT - 78 * Z)
at = lambda x, y: (round(ox + x * Z), round(oy + y * Z))


def seat(src, row, col):
    al = np.asarray(src)[..., 3] > 100
    if row in (0, 4):
        top = lambda c: np.argmax((np.asarray(SRC.crop((c * CW, row * CH, (c + 1) * CW, (row + 1) * CH)))[..., 3] > 100).any(1))
        return 41 + int(top(col)) - int(top(0))
    ys = np.nonzero(al[30:62, SEAT[row]])[0]; return 30 + (int(ys[0]) if len(ys) else 11)


def blanket(im, row, sy):
    """Tấm phủ xanh viền bạc, uốn theo sáng tối của lưng."""
    if row == 0: return
    x = SEAT[row]; m = Image.new('L', im.size); d = ImageDraw.Draw(m); w = 8 if row in (2, 6) else 7 if row != 4 else 10; low = 15 if row != 4 else 9; sk = 0
    pts = [at(x - w, sy - 3), at(x + w, sy - 3), at(x + w + sk, sy + low - 3), at(x, sy + low), at(x - w + sk, sy + low - 3)]
    d.polygon(pts, fill=1); d.line([pts[2], pts[3], pts[4]], fill=2, width=3); d.line([pts[1], pts[2]], fill=2, width=2); d.line([pts[0], pts[4]], fill=2, width=2)
    a = np.asarray(im).copy(); m = np.asarray(m); on = a[..., 3] > 0; l = (a[..., :3] @ np.array([0.35, 0.5, 0.15]) / 118).clip(0.45, 1.35)[..., None]
    for k, c in ((1, (44, 104, 84)), (2, (190, 206, 208))): s = on & (m == k); a[s, :3] = (np.array(c) * l)[s].clip(0, 255)
    im.paste(Image.fromarray(a))


def leg(d, pts):
    for w, c in ((12, (24, 20, 24, 255)), (8, (62, 50, 44, 255))): d.line(pts, fill=c, width=w, joint='curve')
    (x0, y0), (x1, y1) = pts[-2:]; toe = (x1, y1); d.line([((x0 + x1) // 2, (y0 + y1) // 2), toe], fill=(24, 20, 24, 255), width=12); d.line([((x0 + x1) // 2, (y0 + y1) // 2), toe], fill=(96, 66, 44, 255), width=8)


def ride(deer, row, col, sy):
    x = SEAT[row]; sx, py = at(x, sy + 1); im = Image.new('RGBA', (W, H))
    man = SERA.crop((col % 12 * 64, row * 64, col % 12 * 64 + 64, row * 64 + 46)).resize((128, 92), 0); lean = {4: 5, 5: 7, 6: 3, 7: 5}.get(col, 0) * [0, -1, -1, -1, 0, 1, 1, 1][row]
    body = Image.new('RGBA', (W, H)); body.alpha_composite(man, (sx - 64 + lean, py - 88 - (14 if row == 0 else 0)))
    if row == 0:      # nhìn từ trước: đầu và gạc con vật che trước người
        d = ImageDraw.Draw(im); leg(d, [(sx - 10, py + 2), (sx - 17, py + 14), (sx - 17, py + 30)]); leg(d, [(sx + 10, py + 2), (sx + 17, py + 14), (sx + 17, py + 30)]); im.alpha_composite(body); im.alpha_composite(deer); return im
    im.alpha_composite(deer); d = ImageDraw.Draw(im); s = [0, -1, -1, -1, 0, 1, 1, 1][row]
    if row == 4: leg(d, [(sx - 10, py), (sx - 16, py + 12), (sx - 16, py + 30)]); leg(d, [(sx + 10, py), (sx + 16, py + 12), (sx + 16, py + 30)])
    else: leg(d, [(sx, py), (sx + s * 9, py + 14), (sx + s * 5, py + 34)])
    im.alpha_composite(body)
    if row in (1, 7):      # nhìn chéo từ trước: cổ và đầu nằm trước người
        near = deer.copy(); a = np.asarray(near).copy(); xx = np.arange(W); cut = at(x + s * 9, 0)[0]; a[:, (xx > cut) if s < 0 else (xx < cut), 3] = 0; im.alpha_composite(Image.fromarray(a))
    return im


bare, up = (Image.new('RGBA', (W * 12, H * 8)) for _ in 'ab')
for r in range(8):
    for c in range(12):
        src = SRC.crop((c * CW, r * CH, (c + 1) * CW, (r + 1) * CH)); sy = seat(src, r, c); deer = grow(coat(src, r))
        if c not in (2, 3): blanket(deer, r, sy)
        bare.paste(deer, (c * W, r * H)); up.paste(ride(deer, r, c, sy), (c * W, r * H))
def flat(im):      # ít màu cho ra nét điểm ảnh, tấm ảnh cũng nhẹ đi
    a = im.getchannel('A').point(lambda v: 255 if v > 120 else 0); q = im.convert('RGB').quantize(72, dither=0).convert('RGBA'); q.putalpha(a); return Image.composite(q, Image.new('RGBA', im.size), a)


bare, up = flat(bare), flat(up)
bare.save(R + 'hd2d/animals/reindeer.png', optimize=True); up.save(R + 'hd2d/animals/reindeer_sera.png', optimize=True)
