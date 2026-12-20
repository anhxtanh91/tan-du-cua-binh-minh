"""Xác lính tuần tra biên giới ở Rừng Dawnlight, vẽ lại v1.04h.

Người dùng: "vẽ chi tiết, chú ý tỷ lệ người". Bản cũ dài gần gấp đôi Kael. Bản này vẽ ở cùng mật độ điểm ảnh
với Kael (1 điểm ảnh gốc = 0.034 m, lưu phóng 2x, game đặt pixel_size 0.017), người nằm dài ~34 điểm ảnh
= đúng chiều cao Kael, đầu ~9 điểm ảnh như Kael.
Lính nằm sấp nghiêng, đầu về bên phải, má áp đất; mũ sắt lăn ra cạnh; tay phải duỗi về trước, nắm mảnh giấy
nhàu sáng nhẹ (chỗ người chơi kiểm tra); áo giáp xích dưới áo khoác lính xanh lam bạc có huy hiệu vàng;
thắt lưng da khoá đồng; quần vải, ủng da; giáo gãy làm hai; vũng máu khô; lá khô rơi quanh.
Ra: assets/hd2d/octo/patrol_corpse.png
"""
import os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "hd2d", "octo", "patrol_corpse.png")
W, H = 68, 30
img = np.zeros((H, W, 4), np.uint8)
z = np.full((H, W), -1, np.int32)
rng = np.random.default_rng(77)
OUTL = (26, 20, 22)


def put(x, y, c, zz=0):
    x = int(round(x)); y = int(round(y))
    if 0 <= x < W and 0 <= y < H and z[y, x] <= zz:
        img[y, x] = (*c, 255)
        z[y, x] = zz


def line(x0, y0, x1, y1, cfun, zz=0, w=1):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    for i in range(n + 1):
        t = i / n
        x = x0 + (x1 - x0) * t
        y = y0 + (y1 - y0) * t
        for k in range(w):
            put(x, y + k, cfun(t, k), zz)


def ellipse(cx, cy, rx, ry, cfun, zz=0):
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            u = (x - cx) / rx
            v = (y - cy) / ry
            if u * u + v * v <= 1.0:
                put(x, y, cfun(u, v, x, y), zz)


def ramp(cols, s):
    s = min(0.999, max(0.0, s))
    return cols[int(s * len(cols))]


GROUND_Y = 25

# ---- vũng máu khô (dưới cùng, không viền)
for y in range(GROUND_Y - 2, GROUND_Y + 3):
    for x in range(12, 52):
        u = (x - 31) / 18.0
        v = (y - GROUND_Y) / 2.6
        d = u * u + v * v + rng.normal(0, 0.08)
        if d <= 1.0:
            c = (64, 22, 20) if d > 0.55 else (48, 14, 14)
            if rng.random() < 0.08:
                c = (86, 34, 28)
            put(x, y, c, 0)

# ---- giáo gãy: nửa cán phía sau người, nửa có mũi giáo lăn ra trước
WOOD = [(58, 38, 24), (92, 64, 40), (124, 90, 58), (150, 114, 76)]
line(2, 15, 22, 11, lambda t, k: WOOD[2] if k == 0 else WOOD[1], 1, 2)
for i, (dx, dy) in enumerate([(22, 10), (23, 11), (23, 10), (24, 11)]):   # đầu gãy tua tủa
    put(dx, dy, WOOD[3] if i % 2 == 0 else WOOD[0], 1)
line(48, 10, 56, 8, lambda t, k: WOOD[2] if k == 0 else WOOD[1], 2, 2)
put(47, 11, WOOD[3], 2); put(47, 10, WOOD[0], 2)
STEEL = [(70, 76, 86), (120, 128, 138), (172, 178, 186), (222, 226, 230)]
for i in range(7):      # mũi giáo hình lá
    hw = [0, 1, 1, 2, 1, 1, 0][i]
    for k in range(-hw, hw + 1):
        put(57 + i, 8 - i * 0.2 + k, STEEL[2] if k < 0 else (STEEL[1] if k == 0 else STEEL[0]), 3)
put(58, 7, STEEL[3], 4)
put(56, 8, (150, 110, 40), 3); put(56, 9, (110, 80, 30), 3)   # đai đồng

# ---- chân (chân sau tối hơn), quần vải xám nâu, ủng da
PANTS = [(44, 40, 40), (66, 60, 58), (88, 82, 76), (108, 100, 92)]
BOOT = [(34, 24, 18), (62, 42, 28), (90, 62, 40), (120, 86, 56)]
def leg(y0, dark, zz):
    for x in range(11, 22):
        for y in range(y0, y0 + 4):
            s = 0.75 - (y - y0) * 0.18 - dark * 0.25 + (0.08 if x % 5 == 0 else 0)
            put(x, y, ramp(PANTS, s), zz)
    for x in range(6, 12):          # ủng, mũi ủng hơi chúc xuống đất
        for y in range(y0 - 1, y0 + 4 + (1 if x < 8 else 0)):
            s = 0.8 - (y - y0) * 0.17 - dark * 0.25
            put(x, y, ramp(BOOT, s), zz)
    for x in range(6, 12):
        put(x, y0 + 4 + (1 if x < 8 else 0), BOOT[0], zz)        # đế ủng
    put(11, y0, BOOT[3], zz + 1); put(11, y0 + 1, BOOT[2], zz + 1)  # cổ ủng gấp
leg(18, 1, 4)    # chân trái phía sau
leg(20, 0, 5)    # chân phải phía trước

# ---- thân: áo giáp xích lộ ra dưới vạt áo + áo khoác lính xanh lam
MAIL = [(70, 74, 80), (110, 114, 120), (150, 154, 160)]
for x in range(19, 36):
    for y in range(13, 24):
        if (x - 27) ** 2 / 64.0 + (y - 18.5) ** 2 / 30.0 <= 1.0:
            put(x, y, MAIL[(x + y) % 2 + (1 if y < 16 else 0)], 6)
BLUE = [(30, 40, 66), (46, 62, 98), (66, 88, 128), (92, 116, 156), (122, 146, 182)]
for x in range(19, 35):
    for y in range(12, 23):
        u = (x - 27) / 7.4
        v = (y - 17.0) / 5.6
        if u * u + v * v <= 1.0 and not (y >= 21 and x > 31):
            s = 0.7 - v * 0.38 - u * 0.12
            if (x - 21) % 4 == 0 and y > 14:
                s -= 0.18      # nếp vải
            put(x, y, ramp(BLUE, s), 7)
# huy hiệu: mặt trời vàng trên lưng áo
GOLD = [(120, 84, 20), (186, 140, 40), (236, 196, 80)]
for (dx, dy, c) in [(0, 0, 2), (1, 0, 1), (-1, 0, 1), (0, -1, 1), (0, 1, 1), (1, 1, 0), (-1, -1, 2), (-1, 1, 0), (1, -1, 1)]:
    put(27 + dx, 15 + dy, GOLD[c], 8)
for (dx, dy) in [(0, -2), (2, 0), (-2, 0), (0, 2)]:
    put(27 + dx, 15 + dy, GOLD[0], 8)
# thắt lưng da + khoá đồng (vạt áo vắt chéo ở eo)
for y in range(13, 23):
    put(21, y, (70, 48, 30), 8); put(22, y, (98, 70, 44), 8)
put(21, 17, (200, 160, 70), 9); put(22, 17, (150, 110, 40), 9); put(21, 18, (120, 84, 30), 9)
# bao kiếm rỗng đeo hông, chúc xuống đất
line(16, 22, 24, 23, lambda t, k: (52, 36, 26) if k else (84, 60, 38), 8, 2)
put(15, 22, (160, 128, 60), 9)

# ---- vai + cánh tay phải duỗi về trước dọc mặt đất
for x in range(31, 37):
    for y in range(13, 19):
        if (x - 33.5) ** 2 / 9.0 + (y - 15.5) ** 2 / 7.0 <= 1.0:
            put(x, y, ramp(STEEL, 0.75 - (y - 13) * 0.12), 9)       # giáp vai
SLEEVE = BLUE
for x in range(35, 46):
    for y in range(19, 22):
        put(x, y, ramp(SLEEVE, 0.62 - (y - 19) * 0.22), 8)
GLOVE = BOOT
for x in range(45, 48):
    for y in range(19, 22):
        put(x, y, ramp(GLOVE, 0.7 - (y - 19) * 0.22), 9)
put(48, 21, GLOVE[1], 9); put(48, 20, GLOVE[2], 9)   # ngón tay co
# mảnh giấy nhàu trong tay, sáng nhẹ
for (dx, dy, c) in [(0, 0, (246, 236, 200)), (1, 0, (226, 212, 170)), (0, -1, (236, 222, 182)), (1, -1, (250, 244, 214)), (2, 0, (200, 186, 146)), (1, 1, (190, 174, 132))]:
    put(49 + dx, 20 + dy, c, 10)

# ---- đầu nằm nghiêng, má áp đất, tóc nâu rối; da tái nhợt
SKIN = [(120, 96, 88), (158, 132, 118), (186, 162, 146)]
HAIR = [(36, 24, 18), (60, 40, 28), (88, 62, 42)]
for x in range(35, 45):
    for y in range(12, 22):
        u = (x - 39.6) / 4.6
        v = (y - 16.8) / 4.4
        if u * u + v * v <= 1.0:
            # nửa dưới-phải là mặt (quay xuống đất), còn lại là tóc
            if v > 0.15 and u > -0.35:
                put(x, y, ramp(SKIN, 0.75 - v * 0.6), 10)
            else:
                put(x, y, ramp(HAIR, 0.75 - v * 0.5 - u * 0.2 + (0.25 if (x + y) % 3 == 0 else 0)), 10)
put(38, 18, SKIN[0], 11)                            # tai
put(41, 19, (60, 40, 40), 11); put(42, 19, (60, 40, 40), 11)   # mắt nhắm
put(43, 20, SKIN[0], 11)                            # sống mũi chạm đất
put(36, 13, HAIR[2], 11); put(38, 12, HAIR[2], 11); put(40, 12, HAIR[1], 11)   # tóc rối dựng
# cổ áo giáp xích
for y in range(16, 21):
    put(35, y, MAIL[1 + (y % 2)], 9)

# ---- mũ sắt lăn ra phía trước, nằm nghiêng
for x in range(51, 62):
    for y in range(17, 25):
        u = (x - 56.5) / 5.0
        v = (y - 21.5) / 3.8
        if u * u + v * v <= 1.0 and y <= 23:
            s = 0.8 - v * 0.35 - u * 0.25
            put(x, y, ramp(STEEL, s), 6)
for x in range(51, 63):
    put(x, 23, STEEL[0], 7)                 # vành mũ
for x in range(53, 61, 2):
    put(x, 22, (150, 110, 40), 7)          # đinh tán đồng
put(54, 19, STEEL[3], 7); put(55, 18, STEEL[3], 7)   # ánh sáng trên vòm
put(58, 20, STEEL[0], 7); put(59, 21, STEEL[0], 7)   # vết móp

# ---- viền tối 1px (trừ vũng máu)
a = img[:, :, 3] > 0
blood = (z == 0)
solid = a & ~blood
edge = np.zeros_like(solid)
edge[1:, :] |= solid[:-1, :] & ~solid[1:, :]
edge[:-1, :] |= solid[1:, :] & ~solid[:-1, :]
edge[:, 1:] |= solid[:, :-1] & ~solid[:, 1:]
edge[:, :-1] |= solid[:, 1:] & ~solid[:, :-1]
img[edge] = (*OUTL, 255)

# ---- lá khô rơi quanh (sau viền, không viền)
for _ in range(14):
    x = int(rng.integers(1, W - 1)); y = int(rng.integers(GROUND_Y - 1, H - 1))
    if img[y, x, 3] == 0 or z[y, x] == 0:
        c = [(150, 90, 30), (180, 120, 40), (120, 70, 26)][int(rng.integers(0, 3))]
        img[y, x] = (*c, 255)
        if x + 1 < W and rng.random() < 0.5:
            img[y, x + 1] = (int(c[0] * 0.7), int(c[1] * 0.7), int(c[2] * 0.7), 255)

Image.fromarray(img, "RGBA").resize((W * 2, H * 2), Image.NEAREST).save(OUT)
print("saved", OUT, W * 2, H * 2)
