"""Đồ cho phòng ngủ sau nhà thờ theo ảnh mẫu người dùng (assets/source/bedroom_ref):
- church_window_pair.png: cặp cửa sổ vòm nhọn kính trắng sáng, khung đá, hoa văn tròn trên đỉnh
- church_banner.png: cờ treo tím viền vàng, huy hiệu mặt trời, đuôi nhọn
- rug_red_diamond.png: thảm đỏ hoa văn quả trám, viền đậm
Vẽ ở độ phân giải gốc, viền 1px tối."""
import math
import numpy as np
from PIL import Image

OUT = "assets/hd2d/"


def outline(a, col=(22, 16, 20, 255)):
    m = a[..., 3] > 0
    o = np.zeros_like(m)
    o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]
    o &= ~m
    a[o] = col
    return a


# ---------------- cửa sổ đôi
W, H = 70, 120
a = np.zeros((H, W, 4), np.uint8)
STONE = [(86, 80, 82), (112, 104, 104), (140, 132, 128), (64, 58, 62)]
GLASS = [(238, 246, 255), (214, 230, 250), (190, 210, 238)]
LEAD = (120, 128, 150)


def lancet(cx, w, top, bot):
    """trả mặt nạ vòm nhọn: thân chữ nhật + chóp hai cung tròn"""
    ys, xs = np.mgrid[0:H, 0:W]
    r = w * 1.0
    spring = top + w * 0.9
    body = (np.abs(xs - cx) <= w / 2) & (ys >= spring) & (ys <= bot)
    arc = (((xs - (cx - w / 2 + r)) ** 2 + (ys - spring) ** 2 <= r * r) &
           ((xs - (cx + w / 2 - r)) ** 2 + (ys - spring) ** 2 <= r * r) &
           (ys < spring) & (ys >= top))
    return body | arc


outer = lancet(W / 2 - 0.5, 64, 2, 116)
inner_l = lancet(W / 2 - 15, 22, 26, 110)
inner_r = lancet(W / 2 + 14, 22, 26, 110)
ys, xs = np.mgrid[0:H, 0:W]
rose = (xs - (W / 2 - 0.5)) ** 2 + (ys - 20) ** 2 <= 8.5 ** 2
glass = inner_l | inner_r | rose
# khung đá: gạch xếp
for y in range(H):
    for x in range(W):
        if outer[y, x] and not glass[y, x]:
            row = y // 6
            brick = ((x + (row % 2) * 5) // 10)
            c = STONE[(brick + row) % 3]
            if y % 6 == 0 or (x + (row % 2) * 5) % 10 == 0:
                c = STONE[3]
            a[y, x] = (*c, 255)
# kính sáng, gradient trên sáng nhất + ô chì hình thoi
for y in range(H):
    for x in range(W):
        if glass[y, x]:
            g = GLASS[min(2, int((y / H) * 2.6))]
            if ((x + y) % 7 == 0) or ((x - y) % 7 == 0):
                g = LEAD
            a[y, x] = (*g, 255)
# hoa văn trong ô tròn: chữ thập lá
for d in range(-8, 9):
    for cx, cy in [(int(W / 2 - 0.5) + d, 20), (int(W / 2 - 0.5), 20 + d)]:
        if 0 <= cx < W and rose[cy, cx]:
            a[cy, cx] = (*LEAD, 255)
# bậu cửa
a[110:117, 2:W - 2] = (*STONE[2], 255)
a[110, 2:W - 2] = (*STONE[0], 255)
a = outline(a)
Image.fromarray(a).save(OUT + "church_window_pair.png")

# ---------------- cờ treo tím
W, H = 22, 64
b = np.zeros((H, W, 4), np.uint8)
PUR = [(58, 36, 84), (82, 52, 116), (108, 72, 146)]
GOLD = [(150, 110, 40), (214, 170, 70), (250, 220, 120)]
for y in range(H):
    tip = max(0, y - (H - 12))  # đuôi nhọn chữ V ngược
    for x in range(W):
        if y < 3:
            if 0 <= x < W:
                b[y, x] = (*GOLD[1], 255) if y == 1 else (*GOLD[0], 255)  # thanh treo
            continue
        if tip > 0 and abs(x - (W - 1) / 2) < tip * 0.95 - 0.5:
            continue  # khoét đuôi
        if x in (0, W - 1) or (tip > 0 and abs(abs(x - (W - 1) / 2) - (tip * 0.95 - 0.5)) < 1.0):
            b[y, x] = (*GOLD[1], 255)
            continue
        if x in (1, W - 2):
            b[y, x] = (*GOLD[0], 255)
            continue
        shade = PUR[2] if x < 5 else (PUR[0] if x > W - 6 else PUR[1])
        if (y // 4) % 2 == 0 and 5 <= x <= W - 6 and y > 40:
            shade = PUR[0]
        b[y, x] = (*shade, 255)
# huy hiệu mặt trời
cx, cy = (W - 1) / 2, 20
for y in range(H):
    for x in range(W):
        d = math.hypot(x - cx, y - cy)
        ang = math.atan2(y - cy, x - cx)
        if d < 3.2:
            b[y, x] = (*GOLD[2], 255)
        elif d < 6.5 and (abs(math.sin(ang * 4)) > 0.75):
            b[y, x] = (*GOLD[1], 255)
b = outline(b)
Image.fromarray(b).save(OUT + "church_banner.png")

# ---------------- thảm đỏ quả trám
W, H = 128, 84
r = np.zeros((H, W, 4), np.uint8)
RED = [(96, 18, 20), (140, 30, 26), (178, 52, 34), (214, 96, 56), (232, 156, 96)]
for y in range(H):
    for x in range(W):
        bx = min(x, W - 1 - x); by = min(y, H - 1 - y); bd = min(bx, by)
        if bd < 2:
            c = RED[0]
        elif bd < 4:
            c = RED[3]
        elif bd < 8:
            c = RED[1] if (x + y) % 4 else RED[3]
        elif bd < 9:
            c = RED[0]
        else:
            u = (x - W / 2) / 12.0; v = (y - H / 2) / 9.0
            dd = abs((u % 2) - 1) + abs((v % 2) - 1)  # lưới quả trám
            if dd < 0.18:
                c = RED[4]
            elif dd < 0.45:
                c = RED[3]
            elif dd > 1.75:
                c = RED[3]
            elif dd > 1.55:
                c = RED[0]
            else:
                c = RED[2] if dd < 1.0 else RED[1]
        r[y, x] = (*c, 255)
Image.fromarray(r).save(OUT + "rug_red_diamond.png")
for n in ["church_window_pair", "church_banner", "rug_red_diamond"]:
    im = Image.open(OUT + n + ".png")
    im.resize((im.width * 4, im.height * 4), Image.NEAREST).save("/tmp/%s.png" % n)
