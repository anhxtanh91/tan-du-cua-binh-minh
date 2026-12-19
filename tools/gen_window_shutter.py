"""Cửa sổ nhà dân (128x128) -> assets/hd2d/window_shutter.png (mọi nhà trong làng dùng chung).
Vẽ cùng style với tường nhà khung gỗ (wall_octo_front.png): gỗ nâu sẫm có viền sáng 1px, viền đen,
mảng màu phẳng, ít chi tiết vụn. Giữ bố cục cửa sổ cũ: cánh chớp ván xanh có thanh giằng chéo
(giống dầm chéo của tường), kính 3x3 màu hổ phách ấm, hộp hoa gỗ cùng màu dầm với hoa hồng/tím."""
import numpy as np
from PIL import Image

W = H = 128
a = np.zeros((H, W, 4), np.uint8)
rng = np.random.default_rng(7)
# bảng màu lấy từ tường nhà
OUT = (28, 18, 12)
WD = (58, 40, 28)      # gỗ dầm
WL = (88, 64, 44)      # viền sáng gỗ
WS = (40, 28, 20)      # bóng gỗ
G0, G1, G2, G3 = (26, 48, 26), (38, 76, 38), (56, 104, 52), (84, 140, 78)  # xanh cánh chớp (dịu)
P0, P1, P2 = (110, 76, 40), (150, 108, 56), (196, 150, 80)  # kính hổ phách


def rect(x0, y0, x1, y1, c):
    a[y0:y1, x0:x1] = (*c, 255)


def px(x, y, c):
    if 0 <= x < W and 0 <= y < H:
        a[y, x] = (*c, 255)


def box(x0, y0, x1, y1, fill, hi, sh):
    rect(x0, y0, x1, y1, OUT)
    rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, fill)
    a[y0 + 1, x0 + 1:x1 - 1, :3] = hi
    a[y0 + 1:y1 - 1, x0 + 1, :3] = hi
    a[y1 - 2, x0 + 2:x1 - 1, :3] = sh
    a[y0 + 2:y1 - 1, x1 - 2, :3] = sh


def line(x0, y0, x1, y1, c, w=1):
    n = max(abs(x1 - x0), abs(y1 - y0)) + 1
    for t in np.linspace(0, 1, n):
        x = int(round(x0 + (x1 - x0) * t)); y = int(round(y0 + (y1 - y0) * t))
        for k in range(w):
            px(x, y + k, c)


# ---- kính (sau khung)
GX0, GX1, GY0, GY1 = 34, 94, 16, 96
rect(GX0, GY0, GX1, GY1, P1)
# ánh sáng ấm trong phòng: dưới sáng hơn, trên tối hơn
for y in range(GY0, GY1):
    t = (y - GY0) / (GY1 - GY0)
    if t < 0.3:
        a[y, GX0:GX1, :3] = P0
# vệt phản chiếu chéo trên từng ô
cw, ch = (GX1 - GX0) // 3, (GY1 - GY0) // 3
for i in range(3):
    for j in range(3):
        x0, y0 = GX0 + i * cw, GY0 + j * ch
        for k in range(5):
            px(x0 + 4 + k, y0 + 10 - k, P2)
            px(x0 + 5 + k, y0 + 10 - k, P2)
        px(x0 + 3, y0 + 3, P2)
# ô giữa ấm nhất (ánh nến)
rect(GX0 + cw + 3, GY0 + ch + 3, GX0 + 2 * cw - 3, GY0 + 2 * ch - 3, P2)

# ---- song cửa (gỗ dầm)
for i in (1, 2):
    x = GX0 + i * cw
    rect(x - 2, GY0, x + 2, GY1, OUT); rect(x - 1, GY0, x + 1, GY1, WD); a[GY0:GY1, x - 1, :3] = WL
    y = GY0 + i * ch
    rect(GX0, y - 2, GX1, y + 2, OUT); rect(GX0, y - 1, GX1, y + 1, WD); a[y - 1, GX0:GX1, :3] = WL

# ---- khung cửa
for (x0, y0, x1, y1) in ((28, 10, 100, 17), (28, 95, 100, 102), (28, 10, 35, 102), (93, 10, 100, 102)):
    box(x0, y0, x1, y1, WD, WL, WS)
# lanh tô nhô ra
box(24, 6, 104, 13, WD, WL, WS)
for x in range(30, 100, 9):
    px(x, 9, WS); px(x + 1, 9, WS)  # vân gỗ

# ---- cánh chớp ván + giằng chữ Z
def shutter(x0, x1, flip):
    y0, y1 = 14, 100
    rect(x0, y0, x1, y1, OUT)
    rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, G2)
    # ván dọc
    for x in range(x0 + 1, x1 - 1):
        k = (x - x0 - 1) % 6
        if k == 0:
            a[y0 + 1:y1 - 1, x, :3] = G0
        elif k == 1:
            a[y0 + 1:y1 - 1, x, :3] = G3
        elif k == 5:
            a[y0 + 1:y1 - 1, x, :3] = G1
    # vân ván ngẫu nhiên
    for _ in range(30):
        x = int(rng.integers(x0 + 2, x1 - 2)); y = int(rng.integers(y0 + 2, y1 - 6))
        for k in range(int(rng.integers(2, 5))):
            if tuple(a[y + k, x, :3]) == G2:
                a[y + k, x, :3] = G1
    # thanh ngang trên/dưới + chéo
    for yb in (y0 + 8, y1 - 14):
        rect(x0 + 1, yb - 1, x1 - 1, yb + 6, OUT)
        rect(x0 + 1, yb, x1 - 1, yb + 5, G2)
        a[yb, x0 + 1:x1 - 1, :3] = G3
        a[yb + 4, x0 + 1:x1 - 1, :3] = G1
    ya, yb = y0 + 13, y1 - 15
    xa, xb = (x0 + 2, x1 - 4) if not flip else (x1 - 4, x0 + 2)
    line(xa, yb - 3, xb, ya, OUT, 6)
    line(xa, yb - 2, xb, ya + 1, G2, 4)
    line(xa, yb - 2, xb, ya + 1, G3, 1)
    # bản lề sắt phía trong
    hx = x1 - 3 if not flip else x0 + 1
    for yy in (y0 + 9, y1 - 13):
        rect(hx, yy, hx + 3, yy + 3, (40, 36, 34))
        px(hx + 1, yy + 1, (96, 90, 84))


shutter(6, 30, False)
shutter(98, 122, True)

# ---- hộp hoa (gỗ dầm)
BX0, BX1, BY0, BY1 = 22, 106, 98, 116
box(BX0, BY0, BX1, BY1, WD, WL, WS)
for x in range(BX0 + 14, BX1 - 4, 14):
    a[BY0 + 2:BY1 - 2, x, :3] = WS
    a[BY0 + 2:BY1 - 2, x + 1, :3] = WL
# đất
rect(BX0 + 2, BY0 - 1, BX1 - 2, BY0 + 1, (46, 32, 24))
# lá + hoa
LEAF = [(30, 62, 32), (48, 94, 44), (72, 126, 60)]
PET = [((150, 72, 110), (206, 120, 160), (236, 176, 200)),
       ((104, 74, 150), (150, 118, 206), (200, 170, 236)),
       ((170, 70, 76), (220, 116, 120), (244, 176, 170))]
for _ in range(70):
    x = int(rng.integers(BX0 + 2, BX1 - 2)); y = int(rng.integers(BY0 - 9, BY0 + 2))
    c = LEAF[int(rng.integers(0, 3))]
    px(x, y, LEAF[0]); px(x + 1, y, c); px(x, y - 1, c)
for i in range(14):
    x = BX0 + 5 + i * 6 + int(rng.integers(-1, 2)); y = BY0 - 6 + int(rng.integers(-3, 3))
    d, m, l = PET[i % 3]
    for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
        px(x + dx, y + dy, m)
    px(x - 1, y - 1, d); px(x + 1, y + 1, d); px(x + 1, y - 1, l)
    px(x, y, (240, 214, 120))
# dầm đỡ hộp hoa
for bx in (30, 94):
    rect(bx, BY1, bx + 5, BY1 + 6, OUT)
    rect(bx + 1, BY1, bx + 4, BY1 + 5, WD)
    a[BY1:BY1 + 5, bx + 1, :3] = WL

Image.fromarray(a).save("assets/hd2d/window_shutter.png")
print("ok")
