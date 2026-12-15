"""Sinh sprite công trình còn thiếu cho thế giới mở (tháp canh, tháp đổ, tháp Hắc Ám, hải đăng, cột đổ,
hang động, cổng Hư Không, pháo đài). Pixel art vẽ bằng code, dùng bảng màu chung + viền 1px như các sprite khác.
Kết quả: assets/world/*.png. Đây là hình tạm, sẽ thay khi có sheet thật.
"""
import os

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(ROOT, "assets/world")
OUTLINE = (34, 29, 46)
STONE = [(170, 162, 145), (139, 137, 131), (111, 111, 108), (82, 80, 78)]
MORTAR = (105, 94, 76)
DARK = [(113, 104, 129), (84, 67, 86), (62, 55, 76), (49, 40, 64)]
DMORTAR = (34, 29, 46)
WOOD = [(129, 96, 67), (90, 69, 53), (73, 50, 35)]
GLOW_Y = (233, 183, 86)
GLOW_P = (184, 98, 225)
rng = np.random.default_rng(5)


def canvas(w, h):
    return np.zeros((h, w, 4), np.uint8)


def put(a, x, y, c):
    if 0 <= y < a.shape[0] and 0 <= x < a.shape[1]:
        a[y, x, :3] = c
        a[y, x, 3] = 255


def rect(a, x0, y0, x1, y1, c):
    for y in range(y0, y1):
        for x in range(x0, x1):
            put(a, x, y, c)


def outline(a):
    m = a[..., 3] > 0
    o = np.zeros_like(m)
    o[1:, :] |= m[:-1, :]
    o[:-1, :] |= m[1:, :]
    o[:, 1:] |= m[:, :-1]
    o[:, :-1] |= m[:, 1:]
    o &= ~m
    # nét dày hơn ở đáy/phải (như phần còn lại của game)
    o2 = np.zeros_like(m)
    o2[1:, :] |= (m | o)[:-1, :]
    o2[:, 1:] |= (m | o)[:, :-1]
    o2 &= ~m & ~o
    out = np.zeros((a.shape[0] + 2, a.shape[1] + 2, 4), np.uint8)
    out[1:-1, 1:-1] = a
    big = np.zeros(out.shape[:2], bool)
    big[1:-1, 1:-1] = o | o2
    mm = np.zeros(out.shape[:2], bool)
    mm[1:-1, 1:-1] = m
    # thêm viền ngoài khung (cho pixel sát mép)
    edge = np.zeros_like(mm)
    edge[:-1] |= mm[1:]
    edge[1:] |= mm[:-1]
    edge[:, :-1] |= mm[:, 1:]
    edge[:, 1:] |= mm[:, :-1]
    big |= edge & ~mm
    out[big, :3] = OUTLINE
    out[big, 3] = 255
    return out


def bricks(a, x0, y0, x1, y1, pal, mortar, bw=8, bh=5, cyl=True):
    w = x1 - x0
    for y in range(y0, y1):
        row = (y - y0) // bh
        for x in range(x0, x1):
            xo = (x - x0 + (bw // 2 if row % 2 else 0)) % bw
            yo = (y - y0) % bh
            t = (x - x0) / max(w - 1, 1)
            shade = 0 if t < 0.25 else (1 if t < 0.6 else (2 if t < 0.85 else 3)) if cyl else 1
            if yo == bh - 1 or xo == 0:
                c = mortar
            else:
                c = pal[min(shade + (1 if rng.random() < 0.08 else 0), 3)]
                if yo == 0 and shade < 3:
                    c = pal[max(shade - 1, 0)]
            put(a, x, y, c)


def arch(a, cx, y_bottom, w, h, c, frame=None):
    r = w / 2
    for y in range(y_bottom - h, y_bottom):
        for x in range(int(cx - r), int(cx + r)):
            dy = y - (y_bottom - h + r)
            if dy < 0 and (x + 0.5 - cx) ** 2 + dy ** 2 > r * r:
                continue
            put(a, x, y, c)
    if frame:
        for x in range(int(cx - r) - 1, int(cx + r) + 1):
            put(a, x, y_bottom, frame)


def tower(w=40, h=118, pal=STONE, mortar=MORTAR, glow=GLOW_Y, ruined=False, roof=None, stripes=None):
    pad = 6
    a = canvas(w + pad * 2, h + 30)
    H = a.shape[0]
    base_y = H - 1
    x0, x1 = pad, pad + w
    top = H - h
    bricks(a, x0, top + 10, x1, base_y - 6, pal, mortar)
    # chân đế rộng
    bricks(a, x0 - 3, base_y - 8, x1 + 3, base_y + 1, pal, mortar, 10, 4)
    if stripes:
        for i, y in enumerate(range(top + 14, base_y - 10, 14)):
            if i % 2 == 0:
                for yy in range(y, min(y + 7, base_y - 10)):
                    for x in range(x0, x1):
                        t = (x - x0) / (w - 1)
                        put(a, x, yy, stripes[0] if t < 0.6 else stripes[1])
    # gờ + lỗ châu mai
    rect(a, x0 - 3, top + 6, x1 + 3, top + 10, pal[1])
    rect(a, x0 - 3, top + 9, x1 + 3, top + 10, pal[3])
    for i, x in enumerate(range(x0 - 3, x1 + 3, 6)):
        if i % 2 == 0:
            rect(a, x, top, min(x + 5, x1 + 3), top + 6, pal[0] if x < x0 + w * 0.5 else pal[2])
    # cửa sổ + cửa
    for wy in [top + 24, top + 56] if h > 90 else [top + 22]:
        arch(a, x0 + w // 2, wy + 10, 6, 10, (1, 1, 2))
        if glow:
            rect(a, x0 + w // 2 - 2, wy + 4, x0 + w // 2 + 2, wy + 9, glow)
    arch(a, x0 + w // 2, base_y - 1, 12, 18, WOOD[1], None)
    for y in range(base_y - 18, base_y - 1):
        put(a, x0 + w // 2, y, WOOD[2])
    put(a, x0 + w // 2 + 3, base_y - 9, GLOW_Y)
    if roof == "spike":
        # mái nhọn gai tối
        rh = 46
        for y in range(rh):
            hw = int((w / 2 + 4) * (y / rh))
            for x in range(x0 + w // 2 - hw, x0 + w // 2 + hw + 1):
                t = (x - (x0 + w // 2 - hw)) / max(2 * hw, 1)
                put(a, x, top - rh + y, pal[2] if t < 0.5 else pal[3])
        for sx in [x0 - 2, x1 + 1]:
            for y in range(14):
                put(a, sx, top - y, pal[3])
                put(a, sx + (1 if sx < x0 else -1), top - y + 3, pal[3])
        rect(a, x0 + w // 2 - 1, top - rh - 8, x0 + w // 2 + 1, top - rh, GLOW_P)
    elif roof == "lamp":
        rect(a, x0 + 4, top - 14, x1 - 4, top, (1, 1, 2))
        rect(a, x0 + 7, top - 12, x1 - 7, top - 2, GLOW_Y)
        for y in range(10):
            hw = int((w / 2 - 2) * (y / 10))
            for x in range(x0 + w // 2 - hw, x0 + w // 2 + hw + 1):
                put(a, x, top - 24 + y, (170, 80, 27))
    if ruined:
        # cắt đỉnh lởm chởm + mảng vỡ
        cut = top + 30
        for x in range(a.shape[1]):
            yc = cut + int(10 * np.sin(x * 0.7) + 14 * (x / a.shape[1]))
            a[:max(yc, 0), x] = 0
        for _ in range(5):
            cx, cy = rng.integers(x0 + 2, x1 - 2), rng.integers(cut + 20, base_y - 20)
            for y in range(cy, cy + 4):
                for x in range(cx, cx + rng.integers(3, 7)):
                    if a[y, min(x, a.shape[1] - 1), 3]:
                        put(a, x, y, mortar)
    return trim(outline(a))


def trim(a):
    ys, xs = np.nonzero(a[..., 3])
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def pillar(h=40, broken=True):
    a = canvas(22, h + 4)
    H = a.shape[0]
    rect(a, 1, H - 5, 21, H, STONE[1])
    rect(a, 1, H - 2, 21, H, STONE[3])
    for x in range(4, 18):
        t = (x - 4) / 13
        c = STONE[0] if t < 0.3 else (STONE[1] if t < 0.7 else STONE[2])
        if (x - 4) % 4 == 3:
            c = STONE[3] if t > 0.5 else STONE[2]
        for y in range(4, H - 5):
            put(a, x, y, c)
    if broken:
        for x in range(22):
            yc = 4 + int(8 * abs(np.sin(x * 0.9))) + (x // 3)
            a[:yc, x] = 0
    else:
        rect(a, 2, 0, 20, 4, STONE[0])
    return trim(outline(a))


def cave(w=78, h=50, void=False):
    a = canvas(w, h)
    pal = DARK if void else STONE
    # đống đá
    for _ in range(26):
        cx, cy = rng.integers(6, w - 6), rng.integers(10, h - 4)
        r = rng.integers(6, 13)
        for y in range(cy - r, cy + r):
            for x in range(cx - r, cx + r):
                if (x - cx) ** 2 + ((y - cy) * 1.3) ** 2 < r * r:
                    d = (x - cx) + (y - cy)
                    c = pal[0] if d < -r * 0.6 else (pal[1] if d < 0 else (pal[2] if d < r * 0.6 else pal[3]))
                    put(a, x, y, c)
    # cửa hang
    arch(a, w // 2, h, 30, 30, (1, 1, 2))
    if void:
        for y in range(h - 26, h):
            for x in range(w // 2 - 12, w // 2 + 12):
                d = ((x - w / 2) ** 2 + ((y - (h - 12)) * 1.4) ** 2) ** 0.5
                if a[y, x, :3].tolist() == [1, 1, 2]:
                    if d < 5:
                        put(a, x, y, (230, 195, 243))
                    elif d < 9:
                        put(a, x, y, GLOW_P)
                    elif d < 13:
                        put(a, x, y, (106, 65, 143))
    return trim(outline(a))


def fort(pal=STONE, mortar=MORTAR, glow=GLOW_Y, ruined=False):
    t = tower(30, 92, pal, mortar, glow, ruined=ruined)
    th, tw = t.shape[:2]
    W = 150
    a = canvas(W, th)
    # tường giữa
    wall_top = th - 62
    bricks(a, tw - 6, wall_top + 6, W - tw + 6, th - 1, pal, mortar, 10, 5, cyl=False)
    for i, x in enumerate(range(tw - 6, W - tw + 6, 6)):
        if i % 2 == 0:
            rect(a, x, wall_top, x + 5, wall_top + 6, pal[1])
    arch(a, W // 2, th - 1, 26, 34, (1, 1, 2))
    for y in range(th - 34, th - 1, 3):
        for x in range(W // 2 - 12, W // 2 + 13):
            if a[y, x, :3].tolist() == [1, 1, 2]:
                put(a, x, y, WOOD[2])
    if ruined:
        for x in range(tw, W - tw):
            yc = wall_top + int(9 * abs(np.sin(x * 0.31))) + 4
            a[:yc, x] = 0
    # ghép 2 tháp
    for (ox) in (0, W - tw):
        m = t[..., 3] > 0
        sub = a[0:th, ox:ox + tw]
        sub[m] = t[m]
    return trim(a)


os.makedirs(OUT, exist_ok=True)
items = {
    "tower": tower(),
    "tower_ruin": tower(ruined=True),
    "tower_dark": tower(pal=DARK, mortar=DMORTAR, glow=GLOW_P),
    "dark_spire": tower(46, 150, DARK, DMORTAR, GLOW_P, roof="spike"),
    "lighthouse": tower(30, 96, roof="lamp", stripes=[(248, 234, 181), (218, 204, 178)]),
    "pillar": pillar(),
    "pillar_full": pillar(broken=False),
    "cave": cave(),
    "cave_void": cave(void=True),
    "fort": fort(),
    "fort_dark": fort(DARK, DMORTAR, GLOW_P, ruined=True),
}
for k, v in items.items():
    Image.fromarray(v, "RGBA").save(os.path.join(OUT, k + ".png"))
    print(k, v.shape[1], v.shape[0])
# ảnh xem trước
W = sum(v.shape[1] + 8 for v in items.values())
Hh = max(v.shape[0] for v in items.values())
prev = Image.new("RGBA", (W, Hh), (120, 170, 80, 255))
x = 0
for v in items.values():
    im = Image.fromarray(v, "RGBA")
    prev.alpha_composite(im, (x, Hh - v.shape[0]))
    x += v.shape[1] + 8
prev.resize((W * 3, Hh * 3), Image.NEAREST).save("/tmp/aeth/structures.png")
