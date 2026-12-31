#!/usr/bin/env python3
"""Hình của Chương 3, ghép từ hình đã có trong game (hình gốc giữ nguyên): python3 tools/ch3/art.py (chạy ở web3d).
Tờ đi bộ: seraphina (từ aelion), elf_king, elf_king_old (từ noble), oriel (từ lady), maelor (từ sage). Ảnh bán thân: caelor, oriel, maelor, ghazrak."""
import colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
D = 'public/assets/'
load = lambda p: Image.open(D + p + '.png').convert('RGBA')

def hsv(a):
    c = a[..., :3].astype(float) / 255; mx = c.max(-1); mn = c.min(-1); d = mx - mn; h = np.zeros_like(mx); m = d > 1e-6
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    i = m & (mx == r); h[i] = ((g - b)[i] / d[i]) % 6
    i = m & (mx == g) & (mx != r); h[i] = (b - r)[i] / d[i] + 2
    i = m & (mx == b) & (mx != r) & (mx != g); h[i] = (r - g)[i] / d[i] + 4
    return h * 60, np.where(mx > 0, d / np.maximum(mx, 1e-6), 0), mx

def paint(a, mask, col, gain=1.0, lift=0.0, soft=0):
    """Nhuộm vùng mask sang màu col, giữ sáng tối của hình gốc."""
    v = a[..., :3].max(-1).astype(float) / 255 * gain + lift; c = np.array([int(col[i:i + 2], 16) for i in (1, 3, 5)], float)
    out = np.clip(v[..., None] * c * 1.25, 0, 255); w = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(soft)), float) / 255 if soft else mask.astype(float)
    a[..., :3] = (a[..., :3] * (1 - w[..., None]) + out * w[..., None]).astype(np.uint8)

def heads(a):
    """Từng ô 64: (x, y đỉnh đầu, hướng)."""
    for j in range(16):
        for i in range(12):
            cell = a[j * 64:j * 64 + 64, i * 64:i * 64 + 64, 3] > 128; rows = np.where(cell.sum(1) > 3)[0]
            if len(rows): yield i * 64, j * 64 + rows[0], j % 8, cell[rows[0] - 0:]

def ears(a, hair=None, long=0, crown=None, at=8):
    skin, dark = (236, 186, 146), (150, 104, 78)
    for X, Y, d, _ in heads(a):
        row = a[Y + at, X:X + 64, 3] > 128; xs = np.where(row)[0]
        top = np.where(a[Y + 3, X:X + 64, 3] > 128)[0]
        if not len(xs) or not len(top): continue
        mid = int(round(top.mean())); l, r = mid - 5, mid + 5
        if hair:
            c = [int(hair[i:i + 2], 16) for i in (1, 3, 5)]; back = d in (3, 4, 5)
            for v in range(long):
                for x in (range(mid - 5, mid + 6) if back else [l, l + 1, r - 1, r]):
                    if d == 2 and x < mid or d == 6 and x > mid: continue
                    y = Y + at + v
                    if back and abs(x - mid) > 5 - v / 5: continue
                    if back or v > 0: a[y, X + x] = [int(q * (0.7 + 0.12 * ((x * 7 + v // 5) % 3) + (0.08 if x < mid else 0))) for q in c] + [255]
        def ear(x, s):
            for ex, ey, q in [(0, 0, dark), (0, -1, skin), (1, -1, skin), (1, -2, skin), (2, -2, skin), (2, -3, skin)]: a[Y + at + ey, X + x + s * ex] = [*q, 255]
        if d in (0, 4): ear(l, -1); ear(r, 1)
        elif d in (2, 6): ear(mid + (2 if d == 2 else -2), 1 if d == 2 else -1)
        elif d in (1, 3): ear(r - 1, 1)
        else: ear(l + 1, -1)
        if crown:
            c = [int(crown[i:i + 2], 16) for i in (1, 3, 5)]
            for x in range(-4, 5):
                h = [2, 1, 3, 1, 4, 1, 3, 1, 2][x + 4]
                for v in range(h): a[Y + 3 - v, X + mid + x] = [min(255, int(q * (1.15 if v == h - 1 else 0.85))) for q in c] + [255]

def sheet(src, dst, f):
    a = np.array(load('anim8/' + src)); f(a); Image.fromarray(a).save(D + f'anim8/{dst}.png', optimize=True)

def head_mask(a, n):
    m = np.zeros(a.shape[:2], bool)
    for X, Y, d, _ in heads(a): m[Y:Y + n, X:X + 64] = True
    return m

def sera(a):
    h, s, v = hsv(a); hm = head_mask(a, 26)
    paint(a, hm & (h > 28) & (h < 62) & (s > 0.28) & (v > 0.3) & (a[..., 3] > 0) & ~((h < 32) & (s < 0.45)), '#c8542c', 1.0)
    paint(a, (h > 75) & (h < 170) & (s > 0.2), '#3f9a86', 1.35)
def robe(a):
    """Hai ống quần thành vạt áo dài chấm gót: tô kín giữa mép trái và mép phải, vạt loe dần."""
    for X, Y, d, _ in heads(a):
        foot = max(np.where((a[Y:Y + 40, X:X + 64, 3] > 128).any(1))[0]) + Y
        hip = np.where(a[Y + 19, X:X + 64, 3] > 128)[0]
        if not len(hip): continue
        l, r = max(hip.min(), int(hip.mean()) - 6), min(hip.max(), int(hip.mean()) + 6)
        for y in range(Y + 20, foot + 1):
            w = (y - Y - 20) // 6; xs = range(l - w, r + w + 1)
            for x in xs:
                k = 0.62 + 0.3 * (((x * 5) % 7) / 7) - (0.32 if x in (xs[0], xs[-1]) else 0) - (0.2 if y == foot else 0)
                a[y, X + x] = [int(60 * k), int(80 * k), int(160 * k), 255]
def king(hair):
    def f(a):
        robe(a); h, s, v = hsv(a); hm = head_mask(a, 13); body = ~hm; op = a[..., 3] > 0
        paint(a, body & op & (h > 190) & (h < 260) & (s > 0.2), '#cfd6ee', 1.8, 0.16)
        paint(a, body & op & (v < 0.36) & (s < 0.6) & ~((h > 190) & (h < 260)), '#8f95bd', 1.6, 0.12)
        paint(a, hm & op & (v < 0.5), hair, 1.1, 0.42)
        ears(a, hair, 13, '#cfe6ff')
    return f
def ori(a):
    h, s, v = hsv(a); hm = head_mask(a, 18); op = a[..., 3] > 0
    paint(a, hm & op & (v < 0.45), '#b9b4c6', 1.0, 0.36)
    b = ~hm & op; paint(a, b & (h > 170) & (h < 250), '#6a5a94', 1.5); paint(a, b & (h < 32) & (s > 0.25) & (v < 0.86), '#8a86a8', 1.1)
    ears(a, '#b9b4c6', 9)
def mae(a):
    h, s, v = hsv(a); paint(a, (h > 190) & (h < 270) & (s > 0.15) & (a[..., 3] > 0), '#4c7a5a', 1.6); ears(a)

# ------------------------------------------------------------ ảnh bán thân
def ear_from(im, x, y, size, flip):
    """Tai lấy từ ảnh Aelion (cùng một nét vẽ), đặt gốc tai vào (x, y)."""
    e = load('portraits/aelion'); k = 456 / e.height; m = Image.new('L', e.size, 0); ImageDraw.Draw(m).polygon([(113, 61), (131, 69), (147, 80), (152, 92), (150, 104), (143, 106), (134, 99), (122, 82)], fill=255); m = m.filter(ImageFilter.GaussianBlur(0.8)); e.putalpha(m); p = e.crop(EAR); p = p.resize((int(p.width * size), int(p.height * size)), Image.LANCZOS)
    if flip: p = p.transpose(Image.FLIP_LEFT_RIGHT)
    im.alpha_composite(p, (int(x - (p.width if not flip else 0)), int(y - p.height)))
EAR = (110, 58, 152, 112)
def busts():
    # vua Caelor: từ noble, tóc râu bạc, áo trắng xanh, tai Elf, vòng lá bạc trên trán
    im = load('portraits/noble'); a = np.array(im); h, s, v = hsv(a); op = a[..., 3] > 0; y = np.arange(a.shape[0])[:, None]; x = np.arange(a.shape[1])[None, :]
    skin = (h < 40) & (s > 0.2) & (v > 0.42); hair = op & ((y < 205) | (y < 236) & (x > 205) & (x < 288) & (s < 0.62)) & ~skin & (v < 0.62)
    paint(a, hair, '#dfe3ee', 1.25, 0.24, 1.2); paint(a, op & (y >= 190) & ~hair & ((h > 190) & (h < 280)), '#b9c4e2', 1.7, 0.1, 1); im = Image.fromarray(a)
    ear_from(im, 183, 128, 1.05, False); d = ImageDraw.Draw(im, 'RGBA')
    pts = [(180, 62), (200, 72), (228, 79), (258, 80), (284, 74), (297, 64)]; d.line(pts, fill=(60, 74, 104, 255), width=9, joint='curve'); d.line(pts, fill=(206, 224, 250, 255), width=5, joint='curve')
    for x, y0, q in [(194, 70, 14), (218, 77, 20), (247, 80, 32), (274, 77, 20), (291, 69, 14)]:
        leaf = [(x, y0 + 5), (x - q * 0.36, y0 - q * 0.45), (x, y0 - q * 1.25), (x + q * 0.36, y0 - q * 0.45)]; d.polygon(leaf, fill=(196, 216, 246, 255), outline=(60, 74, 104, 255)); d.line([(x, y0 + 3), (x, y0 - q)], fill=(120, 142, 184, 255), width=2)
    im.save(D + 'portraits/caelor.png', optimize=True)
    # Oriel: từ lady, tóc bạc, áo tím, tai Elf
    im = load('portraits/lady'); a = np.array(im); h, s, v = hsv(a); op = a[..., 3] > 0; y = np.arange(a.shape[0])[:, None]
    paint(a, op & (y < 235) & (v < 0.52) & ~((s > 0.45) & (v > 0.4)), '#c9c6d8', 1.35, 0.2, 1.2); paint(a, op & (h > 130) & (h < 220) & (s > 0.12), '#7d6fae', 1.5); im = Image.fromarray(a); ear_from(im, 132, 150, 0.95, False); im.save(D + 'portraits/oriel.png', optimize=True)
    # trưởng lão Maelor: từ elder
    im = load('portraits/elder'); a = np.array(im); h, s, v = hsv(a); op = a[..., 3] > 0; y = np.arange(a.shape[0])[:, None]; x = np.arange(a.shape[1])[None, :]
    paint(a, op & (y > 165) & (h < 50) & (s > 0.18) & (v < 0.62) & (x < 375), '#5f8f70', 1.45); im = Image.fromarray(a); ear_from(im, 196, 142, 1.1, False); im.save(D + 'portraits/maelor.png', optimize=True)
    # Ghazrak Nanh Gãy: từ thrain lật ngược, da xanh, râu tóc đen, hai nanh (một gãy), mắt đỏ
    im = load('portraits/thrain').transpose(Image.FLIP_LEFT_RIGHT); a = np.array(im); h, s, v = hsv(a); op = a[..., 3] > 0
    H = np.minimum(h, 360 - h); red = op & (H < 22) & (s > 0.5) & (v < 0.62); sk = op & (H < 34) & (s > 0.2) & (v > 0.4) & ~red
    paint(a, red, '#3a3430', 1.2); paint(a, sk, '#7fa04c', 1.0); im = Image.fromarray(a); d = ImageDraw.Draw(im, 'RGBA')
    for t in ([(228, 214), (222, 196), (224, 180), (231, 193), (240, 213)], [(262, 214), (264, 203), (268, 205), (271, 201), (274, 213)]): d.polygon(t, fill=(226, 214, 176, 255)); d.line(t + [t[0]], fill=(40, 34, 24, 255), width=2, joint='curve')
    for q in (232, 268): d.ellipse([q - 4, 148, q + 4, 153], fill=(255, 84, 40, 255), outline=(40, 10, 6, 255))
    im.save(D + 'portraits/ghazrak.png', optimize=True)
if __name__ == '__main__':
    sheet('aelion', 'seraphina', sera); sheet('noble', 'elf_king', king('#d9c98f')); sheet('noble', 'elf_king_old', king('#f1f3fa')); sheet('lady', 'oriel', ori); sheet('sage', 'maelor', mae); busts()


def seraphina_bust():
    """Seraphina là cháu gái của Aelion: giữ nguyên nét mặt trong ảnh Aelion, chỉ đổi tóc sang đỏ như hình đi bộ."""
    im = load('portraits/aelion'); a = np.asarray(im).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; lum = r * .35 + g * .5 + b * .15
    locks = [[(176, 144), (206, 144), (194, 210), (180, 210)], [(134, 112), (172, 130), (180, 147), (150, 137)], [(145, 60), (170, 12), (250, -4), (322, 22), (352, 78), (358, 122), (342, 132), (333, 100), (320, 74), (290, 76), (240, 88), (222, 118), (206, 150), (186, 146), (166, 134), (150, 126), (128, 100)],
             [(204, 140), (214, 132), (203, 190), (190, 292), (180, 292), (187, 200)], [(130, 180), (178, 205), (182, 250), (172, 330), (150, 330), (84, 312), (100, 250)], [(142, 222), (178, 222), (174, 402), (140, 402)],
             [(130, 434), (164, 432), (160, 524), (132, 528)], [(334, 200), (350, 176), (374, 268), (362, 292), (346, 284), (324, 392), (294, 392), (310, 300), (326, 250)], [(284, 424), (320, 426), (314, 546), (286, 546)]]
    z = Image.new('L', im.size); d = ImageDraw.Draw(z)
    for p in locks: d.polygon([(x / 2 + 60, y / 2) for x, y in p], fill=255)
    m = np.asarray(z.filter(ImageFilter.GaussianBlur(1.2))) / 255 * ((r >= g - 2) & (r - b > 6) & (lum > 24))
    m = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.6))) / 255
    ramp = np.stack([np.interp(lum, [0, 60, 110, 160, 205, 255], c) for c in ([18, 74, 134, 186, 222, 250], [8, 24, 46, 78, 122, 190], [8, 18, 26, 38, 66, 136])], -1)
    o = a.copy(); o[..., :3] = a[..., :3] * (1 - m[..., None]) + ramp * m[..., None]
    Image.fromarray(o.astype('uint8')).save(D + 'portraits/seraphina.png')


if __name__ == '__main__': seraphina_bust()
