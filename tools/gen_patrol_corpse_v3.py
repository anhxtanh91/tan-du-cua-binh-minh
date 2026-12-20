"""Xác lính tuần tra biên giới ở Rừng Dawnlight, vẽ lại v1.04i.

Người dùng (trên bản v1.04h): "vẽ chi tiết hơn". Giữ nguyên kích thước ngoài game (dài cỡ Kael đứng), nhưng vẽ ở
độ phân giải gấp đôi: 136x60 điểm ảnh thật, game đặt pixel_size 0.017 (bản trước vẽ 68x30 rồi phóng 2x).
Thêm: vòng giáp xích, viền vàng và đường may trên áo khoác lính, huy hiệu mặt trời có tia, vết máu và rách trên
áo, giáp vai nhiều lớp có đinh tán, cổ tay áo, găng có ngón, tờ giấy có chữ viết, tóc từng lọn, lông mày, mi mắt,
râu lún phún, vệt máu khô ở thái dương, ủng có dây buộc và khoá, mũ sắt có sống mũ, quai da, vết móp và gỉ.
Ra: assets/hd2d/octo/patrol_corpse.png
"""
import math
import os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "hd2d", "octo", "patrol_corpse.png")
W, H = 136, 60
img = np.zeros((H, W, 4), np.uint8)
z = np.full((H, W), -1, np.int32)
rng = np.random.default_rng(91)
OUTL = (24, 18, 20)


def put(x, y, c, zz=0):
    x = int(round(x)); y = int(round(y))
    if 0 <= x < W and 0 <= y < H and z[y, x] <= zz:
        img[y, x] = (*[int(max(0, min(255, v))) for v in c], 255)
        z[y, x] = zz


def line(x0, y0, x1, y1, cfun, zz=0, w=1):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    for i in range(n + 1):
        t = i / n
        x = x0 + (x1 - x0) * t
        y = y0 + (y1 - y0) * t
        for k in range(w):
            put(x, y + k, cfun(t, k), zz)


def ramp(cols, s):
    s = min(0.999, max(0.0, s))
    return cols[int(s * len(cols))]


def shade(c, f):
    return tuple(int(max(0, min(255, v * f))) for v in c)


GROUND_Y = 50
WOOD = [(52, 34, 22), (84, 58, 36), (116, 84, 54), (146, 110, 72), (176, 140, 96)]
STEEL = [(56, 60, 70), (90, 96, 108), (128, 134, 146), (168, 174, 184), (214, 218, 224), (244, 246, 248)]
RUST = [(96, 52, 30), (128, 72, 38)]
BRASS = [(96, 66, 22), (150, 110, 40), (204, 162, 70), (240, 210, 120)]
PANTS = [(40, 36, 36), (58, 52, 50), (76, 70, 66), (96, 88, 82), (116, 108, 98)]
BOOT = [(30, 20, 16), (52, 36, 24), (78, 54, 34), (106, 76, 48), (134, 100, 66)]
MAIL = [(46, 50, 56), (78, 82, 90), (112, 116, 124), (150, 154, 162), (190, 194, 200)]
BLUE = [(24, 32, 56), (36, 50, 82), (52, 70, 110), (72, 94, 138), (98, 122, 164), (132, 156, 192)]
GOLD = [(110, 76, 18), (168, 124, 34), (214, 172, 60), (246, 216, 120)]
SKIN = [(104, 80, 74), (132, 106, 96), (160, 134, 120), (184, 160, 144), (204, 184, 168)]
HAIR = [(28, 18, 14), (46, 30, 20), (68, 46, 30), (94, 66, 42), (122, 90, 58)]
LEATHER = [(48, 32, 22), (72, 50, 32), (100, 72, 46), (130, 98, 64)]
BLOOD = [(40, 10, 12), (58, 16, 16), (78, 24, 22), (104, 34, 30)]

# ---- vũng máu khô dưới người (không viền), loang thành vệt
for y in range(GROUND_Y - 6, GROUND_Y + 6):
    for x in range(20, 108):
        u = (x - 64) / 38.0
        v = (y - GROUND_Y) / (5.0 + 1.5 * math.sin(x * 0.21))
        d = u * u + v * v + rng.normal(0, 0.05)
        if d <= 1.0:
            c = BLOOD[1] if d > 0.6 else BLOOD[0]
            if d > 0.88:
                c = BLOOD[2]
            if rng.random() < 0.05:
                c = BLOOD[3]
            put(x, y, c, 0)
for (bx, by, r) in [(108, 52, 1.6), (112, 49, 1.2), (16, 51, 1.4), (24, 55, 1.1), (100, 56, 1.3)]:   # giọt bắn
    for y in range(int(by - r) - 1, int(by + r) + 2):
        for x in range(int(bx - r) - 1, int(bx + r) + 2):
            if (x - bx) ** 2 + (y - by) ** 2 <= r * r:
                put(x, y, BLOOD[1], 0)

# ---- giáo gãy: cán sau người, nửa có mũi lăn ra trước
def shaft(x0, y0, x1, y1, zz):
    def cf(t, k):
        c = [WOOD[3], WOOD[2], WOOD[1]][k]
        if int(t * 60) % 9 == 0:
            c = shade(c, 0.8)          # vân gỗ
        return c
    line(x0, y0, x1, y1, cf, zz, 3)
shaft(3, 30, 44, 21, 1)
for (dx, dy, c) in [(44, 20, 4), (45, 21, 3), (46, 20, 4), (47, 21, 2), (45, 22, 1), (46, 23, 0), (48, 22, 3), (45, 19, 3)]:
    put(dx, dy, WOOD[c], 1)            # đầu gãy tua tủa
for x in [10, 11, 12]:                 # vòng da quấn tay cầm
    line(x, 28 - (x - 10) * 0.22, x, 31, lambda t, k: LEATHER[1 + (x % 2)], 2)
shaft(95, 22, 112, 17, 2)
for (dx, dy, c) in [(94, 22, 4), (93, 23, 2), (94, 24, 1), (92, 22, 3)]:
    put(dx, dy, WOOD[c], 2)
for k in range(4):                     # đai đồng
    put(112, 16 + k, BRASS[3 - k], 3); put(113, 16 + k, BRASS[2 - min(k, 2)], 3)
for i in range(15):                    # mũi giáo hình lá, có gờ giữa
    hw = [0, 1, 2, 2, 3, 3, 3, 3, 2, 2, 2, 1, 1, 0, 0][i]
    cy = 17.5 - i * 0.28
    for k in range(-hw, hw + 1):
        s = 0.85 if k < 0 else (0.62 if k == 0 else 0.3)
        if k == -hw:
            s = 0.98
        put(114 + i, cy + k, ramp(STEEL, s), 3)
put(118, 15, STEEL[5], 4); put(119, 15, STEEL[5], 4)
put(122, 17, RUST[0], 4); put(123, 17, RUST[1], 4)

# ---- chân: quần vải thuôn từ hông tới cổ chân, gối gập nhẹ, ủng có dây buộc
def leg(cy0, dark, zz):
    # (x, tâm y, nửa bề dày) dọc theo chân, từ hông (phải) tới cổ chân (trái)
    prof = [(46, cy0 - 1.0, 4.6), (38, cy0 - 0.4, 4.3), (32, cy0 + 0.4, 3.8), (28, cy0 + 0.6, 3.3), (24, cy0 + 0.6, 3.0)]
    for x in range(24, 47):
        for i in range(len(prof) - 1):
            if prof[i + 1][0] <= x <= prof[i][0]:
                t = (x - prof[i + 1][0]) / float(prof[i][0] - prof[i + 1][0])
                c = prof[i + 1][1] + (prof[i][1] - prof[i + 1][1]) * t
                hw = prof[i + 1][2] + (prof[i][2] - prof[i + 1][2]) * t
                break
        for y in range(int(math.floor(c - hw)), int(math.ceil(c + hw)) + 1):
            v = (y - (c - hw)) / (2 * hw)
            sh = 0.88 - v * 0.62 - dark * 0.22
            if x in (31, 32) and 0.25 < v < 0.9:
                sh -= 0.18             # nếp gối
            if (x * 7 + y * 3) % 13 == 0:
                sh += 0.08             # vải sờn
            put(x, y, ramp(PANTS, sh), zz)
    for x in range(30, 35):            # miếng vá da ở gối
        for y in range(int(cy0 - 2), int(cy0 + 1)):
            put(x, y, ramp(LEATHER, 0.7 - (y - cy0 + 2) * 0.12 - dark * 0.2), zz)
    put(30, cy0 - 2, LEATHER[3], zz); put(34, cy0, LEATHER[0], zz)
    # ủng: ống ủng x 16-25, bàn chân chúc mũi xuống đất ở x 11-16
    top = cy0 - 3.2
    for x in range(18, 26):
        for y in range(int(top), int(cy0 + 4)):
            v = (y - top) / (cy0 + 4 - top)
            put(x, y, ramp(BOOT, 0.88 - v * 0.6 - dark * 0.22 + (0.15 if x == 19 else 0)), zz)
    for x in range(13, 19):
        y0 = int(top) + (18 - x) // 2
        for y in range(y0, int(cy0 + 6)):
            v = (y - y0) / max(1.0, cy0 + 6 - y0)
            put(x, y, ramp(BOOT, 0.9 - v * 0.6 - dark * 0.22), zz)
    for x in range(13, 26):            # đế
        yb = int(cy0 + 6) if x < 19 else int(cy0 + 4)
        put(x, yb, (22, 16, 12), zz)
    for x in range(19, 24, 2):         # dây buộc chéo
        put(x, top + 1, LEATHER[3], zz + 1); put(x + 1, top + 2, LEATHER[2], zz + 1)
    for y in range(int(top) - 1, int(cy0 + 4)):   # cổ ủng gập
        put(25, y, BOOT[3], zz + 1); put(26, y, BOOT[2], zz + 1)
    put(20, cy0 + 1, BRASS[2], zz + 1); put(21, cy0 + 1, BRASS[1], zz + 1)   # khoá ủng
leg(36, 1, 4)    # chân trái phía sau
leg(44, 0, 5)    # chân phải phía trước

# ---- giáp xích lộ ra dưới vạt áo (vòng nhỏ đan xen)
for x in range(38, 72):
    for y in range(26, 48):
        if (x - 54) ** 2 / 256.0 + (y - 37) ** 2 / 110.0 <= 1.0:
            ring = ((x + (y // 2) % 2) % 2 == 0)
            s = 0.75 - (y - 26) * 0.025 + (0.18 if ring else -0.1)
            if y % 2 == 1:
                s -= 0.15
            put(x, y, ramp(MAIL, s), 6)

# ---- áo khoác lính xanh lam (lưng hướng lên), viền vàng, vạt rách
cx, cy, rx, ry = 54, 34, 15.0, 11.0
for x in range(37, 71):
    for y in range(22, 47):
        u = (x - cx) / rx
        v = (y - cy) / ry
        hem = 0.9 + 0.1 * math.sin(x * 1.3)            # vạt dưới rách lởm chởm
        if u * u + v * v <= 1.0 and v < hem and not (y >= 42 and x > 63):
            s = 0.66 - v * 0.32 - u * 0.1
            if (x - 42) % 7 == 0 and y > 28:
                s -= 0.2                               # nếp vải
            if (x - 43) % 7 == 0 and y > 28:
                s += 0.1
            c = ramp(BLUE, s)
            edge_d = u * u + v * v
            if edge_d > 0.8 or v > hem - 0.12:
                c = ramp(GOLD, 0.7 - v * 0.4)          # viền vàng
            elif edge_d > 0.7 and (x + y) % 3 == 0:
                c = ramp(BLUE, s + 0.25)               # đường may
            put(x, y, c, 7)
# vết máu thấm và chỗ rách trên áo
for (bx, by, r) in [(60, 39, 3.2), (63, 41, 2.0)]:
    for y in range(int(by - r), int(by + r) + 1):
        for x in range(int(bx - r), int(bx + r) + 1):
            if (x - bx) ** 2 + (y - by) ** 2 * 1.4 <= r * r and z[y, x] == 7 and rng.random() < 0.85:
                put(x, y, BLOOD[1 if (x + y) % 2 else 2], 7)
for (dx, dy) in [(58, 38), (59, 38), (60, 37), (61, 37), (59, 39)]:   # vết chém rách vải
    put(dx, dy, OUTL, 8)
put(60, 38, MAIL[3], 8)
# huy hiệu mặt trời có 8 tia
EX, EY = 52, 31
for y in range(EY - 3, EY + 4):
    for x in range(EX - 3, EX + 4):
        d = math.hypot(x - EX, y - EY)
        if d <= 2.6:
            put(x, y, ramp(GOLD, 0.95 - d * 0.18 - (y - EY) * 0.06), 8)
for k in range(8):
    a = k * math.pi / 4
    for r in (3.6, 4.6):
        put(EX + math.cos(a) * r, EY + math.sin(a) * r * 0.9, GOLD[2] if r < 4 else GOLD[1], 8)
put(EX, EY, GOLD[0], 9)
# thắt lưng da + khoá đồng + túi nhỏ
for y in range(25, 46):
    if z[y, 44] >= 6:
        put(43, y, LEATHER[1], 9); put(44, y, LEATHER[2], 9); put(45, y, LEATHER[1], 9); put(46, y, LEATHER[0], 9)
for y in range(31, 36):
    for x in range(42, 48):
        b = (x in (42, 47) or y in (31, 35))
        put(x, y, BRASS[2] if b else LEATHER[1], 10)
put(44, 33, BRASS[3], 10); put(45, 33, BRASS[1], 10)
# bao kiếm rỗng chúc xuống đất, mũi bọc đồng
line(28, 47, 46, 48.5, lambda t, k: [LEATHER[2], LEATHER[1], LEATHER[0]][k], 3, 3)
for k in range(3):
    put(26, 47 + k, BRASS[2 - k], 3); put(27, 47 + k, BRASS[2 - k], 3)

# ---- giáp vai 3 lớp có đinh tán
for lame in range(3):
    ox, oy = 66 + lame * 1.5, 28 + lame * 3
    for x in range(int(ox - 7), int(ox + 7)):
        for y in range(int(oy - 3), int(oy + 4)):
            u = (x - ox) / 6.5
            v = (y - oy) / 3.4
            if u * u + v * v <= 1.0:
                s = 0.9 - (v + 1) * 0.28 - lame * 0.08 - u * 0.08
                put(x, y, ramp(STEEL, s), 9 + lame)
    put(ox - 4, oy + 1, BRASS[2], 9 + lame); put(ox + 3, oy + 1, BRASS[2], 9 + lame)
    for x in range(int(ox - 6), int(ox + 6)):
        put(x, oy + 3, STEEL[0], 9 + lame)      # khe giữa các lớp
put(64, 26, STEEL[5], 12); put(65, 26, STEEL[5], 12); put(67, 25, STEEL[4], 12)
put(70, 33, RUST[0], 12); put(71, 34, RUST[1], 12)

# ---- tay phải duỗi về trước: ống tay, cổ tay áo vàng, găng da có ngón
for x in range(70, 92):
    for y in range(38, 44):
        s = 0.72 - (y - 38) * 0.11
        if x % 6 == 0:
            s -= 0.15
        put(x, y, ramp(BLUE, s), 8)
for y in range(38, 44):
    put(88, y, GOLD[2], 9); put(89, y, GOLD[1], 9)
for x in range(90, 97):
    for y in range(38, 44):
        put(x, y, ramp(LEATHER, 0.85 - (y - 38) * 0.12), 9)
for (fx, fy) in [(97, 40), (97, 41), (98, 41), (97, 42), (98, 42), (99, 43), (96, 43), (97, 43)]:
    put(fx, fy, LEATHER[2] if fy < 42 else LEATHER[1], 10)
put(92, 39, LEATHER[3], 10); put(94, 39, LEATHER[3], 10)
# tờ giấy nhàu trong tay, có dòng chữ, sáng nhẹ
PAPER = [(196, 180, 140), (222, 208, 168), (240, 230, 196), (252, 248, 224)]
for x in range(98, 106):
    for y in range(36, 43):
        if not ((x == 105 and y < 38) or (x == 98 and y > 41)):
            s = 0.85 - abs(x - 101) * 0.05 - (y - 36) * 0.06 + (0.2 if (x + y) % 5 == 0 else 0)
            put(x, y, ramp(PAPER, s), 11)
for y in (38, 40):
    for x in range(100, 105):
        if (x + y) % 3 != 0:
            put(x, y, (110, 88, 60), 12)
put(102, 42, (150, 40, 34), 12); put(103, 42, (120, 30, 28), 12)   # dấu niêm đỏ

# ---- đầu nằm nghiêng, má áp đất
HX, HY = 79, 33
for x in range(68, 90):
    for y in range(23, 44):
        u = (x - HX) / 9.0
        v = (y - HY) / 9.0
        if u * u + v * v <= 1.0:
            face = (v > 0.12 and u > -0.3)
            if face:
                s = 0.8 - v * 0.45 + u * 0.05
                put(x, y, ramp(SKIN, s), 10)
            else:
                strand = math.sin((x * 0.9 + y * 0.55)) > 0.3
                s = 0.6 - v * 0.35 - u * 0.15 + (0.25 if strand else -0.05)
                put(x, y, ramp(HAIR, s), 10)
# lọn tóc rối dựng lên và rủ xuống trán
for (dx, dy, c) in [(72, 24, 3), (73, 23, 2), (76, 23, 3), (77, 22, 2), (80, 23, 4), (81, 24, 3), (84, 25, 2),
                    (85, 26, 3), (70, 27, 2), (69, 29, 1), (80, 34, 2), (81, 35, 1), (83, 34, 2)]:
    put(dx, dy, HAIR[c], 11)
# tai
for (dx, dy, c) in [(75, 36, 2), (76, 36, 3), (75, 37, 1), (76, 37, 2), (76, 38, 1)]:
    put(dx, dy, SKIN[c], 11)
# lông mày, mắt nhắm có mi, mũi, môi, râu lún phún
for x in range(81, 86):
    put(x, 35, HAIR[1], 11)
for x in range(82, 86):
    put(x, 37, (64, 42, 40), 11)
put(86, 38, (64, 42, 40), 11)
put(83, 38, SKIN[1], 11); put(84, 38, SKIN[1], 11)      # quầng mắt thâm
for (dx, dy) in [(87, 38), (88, 39), (88, 40)]:
    put(dx, dy, SKIN[3], 11)                            # sống mũi
put(87, 40, SKIN[1], 11)
put(85, 41, (110, 70, 66), 11); put(86, 41, (96, 60, 58), 11)
for (dx, dy) in [(80, 40), (82, 41), (84, 42), (81, 42), (83, 40)]:
    put(dx, dy, SKIN[1], 11)
# vệt máu khô ở thái dương chảy xuống đất
for (dx, dy, c) in [(79, 33, 2), (80, 34, 2), (80, 35, 1), (79, 36, 1), (79, 37, 0), (78, 38, 1), (78, 39, 0)]:
    put(dx, dy, BLOOD[c + 1], 12)
# cổ áo giáp xích
for y in range(31, 42):
    put(69, y, MAIL[2 + (y % 2)], 9); put(70, y, MAIL[1 + (y % 2)], 9)

# ---- mũ sắt lăn ra trước, nằm nghiêng: vòm, sống mũ, vành, quai da
MX, MY = 113, 43
for x in range(102, 125):
    for y in range(34, 48):
        u = (x - MX) / 10.0
        v = (y - MY) / 7.5
        if u * u + v * v <= 1.0 and y <= 46:
            s = 0.5 - v * 0.26 - u * 0.2
            put(x, y, ramp(STEEL, s), 6)
for y in range(36, 47):                                 # sống mũ
    put(MX - 1, y, STEEL[3], 7); put(MX, y, STEEL[1], 7)
for x in range(101, 126):                               # vành mũ
    put(x, 46, STEEL[1], 7); put(x, 47, STEEL[0], 7)
for x in range(104, 124, 3):                            # đinh tán
    put(x, 44, BRASS[2], 8); put(x, 45, BRASS[0], 8)
for (dx, dy) in [(106, 38), (107, 37), (108, 36), (105, 39)]:
    put(dx, dy, STEEL[5], 8)                            # ánh sáng
for (dx, dy, c) in [(117, 39, 0), (118, 40, 0), (118, 39, 1), (119, 41, 1)]:
    put(dx, dy, STEEL[c], 8)                            # vết móp
for (dx, dy) in [(120, 43), (121, 44), (109, 42)]:
    put(dx, dy, RUST[(dx + dy) % 2], 8)                 # gỉ
line(124, 47, 130, 49, lambda t, k: LEATHER[2 - k], 6, 2)   # quai da đứt
put(131, 49, BRASS[2], 7)

# ---- viền trong: tách chân trước khỏi chân sau, áo khỏi chân
for y in range(H - 1):
    for x in range(W):
        if z[y, x] == 4 and z[y + 1, x] == 5:
            img[y, x] = (*OUTL, 255)
        if z[y, x] in (4, 5) and x + 1 < W and z[y, x + 1] in (6, 7):
            img[y, x] = (*shade(img[y, x, :3], 0.55), 255)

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

# ---- lá khô rơi quanh (không viền), mỗi lá 3-4 điểm ảnh có gân
for _ in range(20):
    x = int(rng.integers(2, W - 4)); y = int(rng.integers(GROUND_Y - 2, H - 2))
    base = [(150, 90, 30), (182, 122, 42), (122, 72, 26), (164, 70, 30)][int(rng.integers(0, 4))]
    for (dx, dy, f) in [(0, 0, 1.0), (1, 0, 1.15), (1, -1, 0.9), (2, -1, 1.1), (-1, 1, 0.55)]:
        xx, yy = x + dx, y + dy
        if 0 <= xx < W and 0 <= yy < H and (img[yy, xx, 3] == 0 or z[yy, xx] == 0):
            img[yy, xx] = (*shade(base, f), 255)

Image.fromarray(img, "RGBA").save(OUT)
print("saved", OUT, W, H)
