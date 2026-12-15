"""Sạp chợ theo chủ đề (theo ảnh mẫu chợ của bạn): đổi màu mái, thay hàng trên quầy và đồ treo trên vách.
Đầu vào: assets/env/stall_front.png, stall_back.png (từ tools/gen_stall_layers.py).
Ra: assets/env/market/stall_front_<chủ đề>.png, stall_back_<chủ đề>.png
Chạy: python3 tools/gen_market_assets.py
"""
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..")
ENV = os.path.join(ROOT, "assets/env")
OUT = os.path.join(ENV, "market")
os.makedirs(OUT, exist_ok=True)
OUTLINE = (59, 52, 47)

THEMES = {
    "nongsan": ((238, 234, 224), (196, 60, 50)),
    "vukhi": ((132, 94, 62), (98, 68, 46)),
    "duoclieu": ((96, 128, 196), (66, 94, 164)),
    "ca": ((238, 232, 212), (204, 196, 172)),
    "vai": ((156, 96, 176), (120, 68, 144)),
}


def lum(c):
    return 0.299 * c[..., 0] + 0.587 * c[..., 1] + 0.114 * c[..., 2]


def recolor_awning(a, ca, cb):
    out = a.copy()
    reg = out[:26]
    rgb = reg[..., :3].astype(float)
    alpha = reg[..., 3] > 0
    isout = (np.abs(rgb - np.array(OUTLINE)).sum(2) < 12) | (lum(rgb) < 90)
    sat = rgb.max(2) - rgb.min(2)
    L = lum(rgb) / 200.0
    for y in range(reg.shape[0]):
        for x in range(reg.shape[1]):
            if not alpha[y, x] or isout[y, x]:
                continue
            base = np.array(ca if sat[y, x] < 50 else cb, float)
            reg[y, x, :3] = np.clip(base * (0.55 + 0.5 * L[y, x]), 0, 255).astype(np.uint8)
    return out


def px(img, x, y, c):
    if 0 <= y < img.shape[0] and 0 <= x < img.shape[1]:
        img[y, x, :3] = c
        img[y, x, 3] = 255


def rect(img, x0, y0, w, h, c):
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            px(img, x, y, c)


def clear_counter(f):
    """Xoá thùng hàng gốc, vẽ mặt quầy gỗ trơn."""
    for y in range(47, 58):
        for x in range(9, 57):
            c = (167, 130, 87) if y == 47 else ((109, 77, 53) if y == 57 else ((147, 106, 68) if y % 3 else (129, 96, 67)))
            px(f, x, y, c)


def sword(img, x, y, length, horiz=False):
    blade, hi, hilt = (176, 180, 188), (226, 230, 236), (110, 72, 40)
    if horiz:
        rect(img, x, y, length, 1, blade)
        rect(img, x, y - 1, length, 1, hi)
        rect(img, x - 3, y - 2, 1, 4, (90, 90, 96))
        rect(img, x - 6, y - 1, 3, 2, hilt)
    else:
        rect(img, x, y, 2, length, blade)
        px(img, x, y, hi)
        rect(img, x - 2, y + length, 6, 1, (90, 90, 96))
        rect(img, x, y + length + 1, 2, 3, hilt)


def shield(img, cx, cy, r, face, rim=(120, 120, 128)):
    for y in range(-r, r + 1):
        for x in range(-r, r + 1):
            d = x * x + y * y
            if d <= r * r:
                px(img, cx + x, cy + y, rim if d > (r - 1.3) ** 2 else face)
    px(img, cx, cy, (210, 200, 120))


def bottle(img, x, y, c):
    rect(img, x, y + 2, 3, 4, c)
    px(img, x, y + 2, tuple(min(255, v + 60) for v in c))
    rect(img, x + 1, y, 1, 2, (200, 190, 170))
    px(img, x + 1, y - 1, (110, 72, 40))


def fish(img, x, y, c=(140, 160, 176)):
    rect(img, x, y, 6, 2, c)
    rect(img, x + 1, y - 1, 4, 1, tuple(min(255, v + 40) for v in c))
    px(img, x + 6, y - 1, c)
    px(img, x + 6, y + 2, c)
    px(img, x + 1, y, (30, 30, 40))


def cloth(img, x, y, c):
    rect(img, x, y, 8, 3, c)
    rect(img, x, y, 8, 1, tuple(min(255, v + 50) for v in c))
    rect(img, x, y + 3, 8, 1, tuple(max(0, v - 50) for v in c))


def robe(img, x, y, c):
    for k in range(10):
        w = 3 + k // 3
        rect(img, x - w // 2, y + k, w, 1, c if k % 4 else tuple(max(0, v - 30) for v in c))
    px(img, x, y - 1, (110, 72, 40))


def herbs(img, x, y):
    for k in range(4):
        rect(img, x + k, y - k % 2, 1, 4, (70, 130, 60) if k % 2 else (100, 160, 70))
    rect(img, x, y + 3, 4, 1, (120, 90, 50))


def make(theme):
    f = np.asarray(Image.open(os.path.join(ENV, "stall_front.png")).convert("RGBA")).copy()
    b = np.asarray(Image.open(os.path.join(ENV, "stall_back.png")).convert("RGBA")).copy()
    ca, cb = THEMES[theme]
    f = recolor_awning(f, ca, cb)
    if theme == "vukhi":
        clear_counter(f)
        for k, x in enumerate((20, 27, 34)):
            sword(b, x, 29, 10)
        shield(b, 44, 34, 4, (150, 40, 40))
        shield(b, 15, 34, 4, (60, 80, 150))
        sword(f, 18, 50, 12, True)
        sword(f, 38, 53, 12, True)
        shield(f, 50, 50, 3, (150, 110, 50))
    elif theme == "duoclieu":
        clear_counter(f)
        rect(b, 15, 36, 36, 1, (90, 64, 44))           # kệ
        for k, c in enumerate([(200, 50, 60), (70, 170, 80), (150, 70, 190), (60, 140, 200), (220, 170, 60), (200, 50, 60)]):
            bottle(b, 17 + k * 6, 30, c)
        for k, c in enumerate([(70, 190, 90), (160, 80, 200), (200, 60, 70), (70, 190, 90)]):
            bottle(f, 14 + k * 5, 47, c)
        herbs(f, 40, 49)
        herbs(f, 47, 50)
    elif theme == "ca":
        clear_counter(f)
        for k in range(5):
            rect(b, 18 + k * 7, 27, 2, 7, (150, 60, 45) if k % 2 else (170, 80, 55))
            px(b, 18 + k * 7, 27, (90, 64, 44))
        for k in range(3):
            fish(f, 12 + k * 8, 49)
            fish(f, 15 + k * 8, 53, (150, 168, 184))
        rect(f, 40, 49, 7, 4, (190, 90, 90))
        rect(f, 48, 50, 6, 3, (170, 70, 70))
        rect(f, 40, 49, 7, 1, (230, 150, 150))
    elif theme == "vai":
        clear_counter(f)
        for k, c in enumerate([(80, 120, 170), (150, 90, 170), (190, 80, 70), (90, 150, 110)]):
            robe(b, 20 + k * 8, 28, c)
        for k, c in enumerate([(190, 70, 70), (70, 110, 170), (210, 180, 90), (140, 80, 160), (80, 150, 110)]):
            cloth(f, 11 + k * 9, 50 - (k % 2), c)
    Image.fromarray(f).save(os.path.join(OUT, "stall_front_%s.png" % theme))
    Image.fromarray(b).save(os.path.join(OUT, "stall_back_%s.png" % theme))
    return f, b


if __name__ == "__main__":
    tiles = []
    for t in THEMES:
        f, b = make(t)
        c = Image.new("RGBA", (f.shape[1], f.shape[0]), (120, 160, 90, 255))
        c.alpha_composite(Image.fromarray(b))
        c.alpha_composite(Image.fromarray(f))
        tiles.append(c)
    s = Image.new("RGBA", (70 * len(tiles), 80), (0, 0, 0, 255))
    for k, t in enumerate(tiles):
        s.paste(t, (k * 70, 0))
    s.resize((s.width * 4, s.height * 4), Image.NEAREST).save("/tmp/aeth/stalls.png")
