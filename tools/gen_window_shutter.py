"""Cửa sổ nhà dân chi tiết (128x128) -> assets/hd2d/window_shutter.png (ghi đè; mọi nhà trong làng dùng chung).
Khung gỗ có lanh tô và bậu cửa, kính chia ô chì có rèm ren bên trong và ánh phản chiếu,
cánh chớp xanh có nan chớp đổ bóng, bản lề sắt, hộp hoa gỗ vân với hoa nhiều màu và dây thường xuân rủ xuống."""
import math
import numpy as np
from PIL import Image

W = H = 128
a = np.zeros((H, W, 4), np.uint8)
rng = np.random.default_rng(11)
OUT = (34, 22, 20, 255)


def px(x, y, c):
    if 0 <= x < W and 0 <= y < H:
        a[y, x] = (*c[:3], 255)


def rect(x0, y0, x1, y1, c):
    a[y0:y1, x0:x1] = (*c, 255)


def outline_rect(x0, y0, x1, y1):
    a[y0, x0:x1] = OUT; a[y1 - 1, x0:x1] = OUT; a[y0:y1, x0] = OUT; a[y0:y1, x1 - 1] = OUT


# ---- cánh chớp (trái, phải)
G = [(34, 74, 44), (48, 98, 58), (66, 124, 74), (96, 156, 96), (24, 52, 32)]
for sx0 in (8, 98):
    sx1 = sx0 + 23
    rect(sx0, 14, sx1, 96, G[1])
    # khung cánh
    rect(sx0, 14, sx1, 17, G[2]); rect(sx0, 93, sx1, 96, G[0])
    rect(sx0, 14, sx0 + 3, 96, G[2]); rect(sx1 - 3, 14, sx1, 96, G[0])
    rect(sx0, 53, sx1, 56, G[1]); a[53, sx0:sx1] = (*G[2], 255)
    # nan chớp: mỗi nan sáng ở trên, tối ở dưới
    for y in list(range(19, 52, 4)) + list(range(58, 92, 4)):
        a[y, sx0 + 3:sx1 - 3] = (*G[3], 255)
        a[y + 1, sx0 + 3:sx1 - 3] = (*G[2], 255)
        a[y + 2, sx0 + 3:sx1 - 3] = (*G[1], 255)
        a[y + 3, sx0 + 3:sx1 - 3] = (*G[4], 255)
    outline_rect(sx0, 14, sx1, 96)
    # bản lề sắt
    hx = sx1 if sx0 < 64 else sx0 - 4
    for hy in (22, 84):
        rect(hx - 2 if sx0 < 64 else hx, hy, (hx + 4) if sx0 < 64 else hx + 6, hy + 3, (58, 56, 62))
        a[hy, (hx - 2 if sx0 < 64 else hx):((hx + 4) if sx0 < 64 else hx + 6)] = (110, 108, 116, 255)

# ---- khung cửa sổ gỗ + lanh tô + bậu
WD = [(52, 32, 22), (82, 54, 34), (112, 76, 46), (142, 100, 62)]
rect(32, 8, 96, 100, WD[1])
rect(28, 6, 100, 13, WD[2]); a[6, 28:100] = (*WD[3], 255); a[12, 28:100] = (*WD[0], 255)  # lanh tô
for x in range(28, 100, 9):
    a[7:12, x] = (*WD[1], 255)
outline_rect(28, 6, 100, 13)
# kính
GL = [(86, 58, 36), (150, 104, 54), (214, 156, 78), (246, 206, 120)]
gx0, gy0, gx1, gy1 = 37, 16, 91, 94
for y in range(gy0, gy1):
    for x in range(gx0, gx1):
        t = (y - gy0) / (gy1 - gy0)
        c = GL[2] if t < 0.45 else GL[1]
        a[y, x] = (*c, 255)
# rèm ren hai bên trong kính (kem, nếp gấp)
for y in range(gy0, gy1):
    sway = int(2 * math.sin(y * 0.18))
    for x in range(gx0, gx0 + 11 + sway - (y - gy0) // 9):
        a[y, x] = (232, 220, 196, 255) if (x + y // 3) % 4 else (196, 182, 158, 255)
    for x in range(gx1 - 11 - sway + (y - gy0) // 9, gx1):
        a[y, x] = (232, 220, 196, 255) if (x + y // 3) % 4 else (196, 182, 158, 255)
# dây buộc rèm
for x in range(gx0, gx0 + 8):
    a[60, x] = (170, 60, 60, 255)
for x in range(gx1 - 8, gx1):
    a[60, x] = (170, 60, 60, 255)
# ánh phản chiếu chéo
for k in range(0, 30):
    for w in range(3):
        x = gx0 + 14 + k + w; y = gy0 + 2 + k
        if gx0 <= x < gx1 and y < gy1:
            c = a[y, x, :3].astype(int)
            a[y, x, :3] = np.clip(c + 40, 0, 255)
# song chì / đố cửa
for x in (gx0 + 17, gx0 + 36):
    rect(x, gy0, x + 2, gy1, WD[0]); a[gy0:gy1, x] = (*WD[2], 255)
for y in (gy0 + 25, gy0 + 51):
    rect(gx0, y, gx1, y + 2, WD[0]); a[y, gx0:gx1] = (*WD[2], 255)
rect(gx0 - 2, gy0 - 2, gx1 + 2, gy0, WD[0]); rect(gx0 - 2, gy1, gx1 + 2, gy1 + 2, WD[0])
rect(gx0 - 2, gy0, gx0, gy1, WD[0]); rect(gx1, gy0, gx1 + 2, gy1, WD[0])
outline_rect(32, 13, 96, 100)
# bậu đá
rect(26, 96, 102, 102, (150, 140, 128)); a[96, 26:102] = (196, 186, 170, 255); a[101, 26:102] = (96, 88, 82, 255)
outline_rect(26, 96, 102, 102)

# ---- hộp hoa gỗ
BX = [(70, 42, 26), (102, 64, 38), (132, 86, 50), (160, 110, 66)]
rect(30, 102, 98, 122, BX[1])
for y in range(102, 122):
    for x in range(30, 98):
        n = math.sin(y * 0.9 + math.sin(x * 0.12) * 1.6)
        a[y, x] = (*(BX[2] if n > 0.55 else (BX[0] if n < -0.7 else BX[1])), 255)
a[103, 30:98] = (*BX[3], 255)
for x in (44, 64, 84):
    a[103:121, x] = (*BX[0], 255)
for x in (34, 94):
    for y in (106, 117):
        a[y, x] = (180, 170, 150, 255)  # đinh
outline_rect(30, 102, 98, 122)
# lá + hoa trên hộp
LEAF = [(30, 70, 34), (50, 104, 46), (84, 140, 64)]
FL = [[(214, 80, 96), (244, 140, 150)], [(150, 96, 196), (196, 150, 232)], [(236, 200, 80), (252, 236, 150)], [(240, 236, 226), (255, 255, 255)]]
for i in range(260):
    x = int(rng.integers(30, 97)); y = int(rng.integers(86, 105))
    c = LEAF[int(rng.integers(0, 3))]
    for dx, dy in ((0, 0), (1, 0), (0, 1), (-1, 0)):
        px(x + dx, y + dy, c)
    px(x, y - 1, LEAF[2])
for i in range(34):
    x = int(rng.integers(32, 96)); y = int(rng.integers(86, 100))
    f = FL[i % 4]
    for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1), (-1, -1), (1, 1), (1, -1), (-1, 1)):
        px(x + dx, y + dy, f[0])
    for dx, dy in ((0, -2), (-2, 0), (2, 0), (0, 2)):
        px(x + dx, y + dy, f[0])
    px(x, y, (250, 220, 120))
    px(x - 1, y - 1, f[1])
# dây thường xuân rủ xuống trước hộp
for vx in (36, 52, 77, 92):
    y = 104
    x = vx
    for k in range(int(rng.integers(10, 20))):
        px(x, y, LEAF[1]); px(x + 1, y, LEAF[0])
        if k % 3 == 0:
            px(x - 1, y, LEAF[2])
        y += 1
        x += int(rng.integers(-1, 2))
Image.fromarray(a).save("assets/hd2d/window_shutter.png")
Image.fromarray(a).resize((W * 4, H * 4), Image.NEAREST).save("/tmp/ws_new.png")
