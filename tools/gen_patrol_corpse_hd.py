"""Xác lính tuần tra biên giới — bản chi tiết (v1.02, người dùng: "vẽ chi tiết hơn").
Vẽ ở độ phân giải gốc 160x76 (không phóng), mật độ điểm ảnh gấp đôi bản cũ:
áo giáp xích có vân vòng, áo choàng xanh bạc màu có nếp gấp + mép sờn + huy hiệu tháp canh thêu chỉ đồng,
thắt lưng da có khoá và túi, găng da, ủng cổ cao có dây buộc, quần vải, tóc rối, mặt nghiêng tái nhợt,
mũ sắt rơi có đinh tán và vết lõm, giáo gãy có vân gỗ + mũi sắt gỉ, vũng máu khô, lá rụng, mảnh giấy nhàu trong tay.
Ghi đè assets/hd2d/octo/patrol_corpse.png (game hiển thị ở pixel_size 0.016 như cũ)."""
import numpy as np
from PIL import Image
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "hd2d", "octo", "patrol_corpse.png")
rng = np.random.default_rng(1405)
W, H = 160, 76
yy, xx = np.mgrid[0:H, 0:W].astype(float)
img = np.zeros((H, W, 4), np.float32)
part = np.zeros((H, W), np.int16)  # để viền giữa các phần


def ell(cx, cy, rx, ry, rot=0.0):
    c, s = np.cos(rot), np.sin(rot)
    u = ((xx - cx) * c + (yy - cy) * s) / rx
    v = (-(xx - cx) * s + (yy - cy) * c) / ry
    return u * u + v * v <= 1.0


def seg(x0, y0, x1, y1, r0, r1=None):
    r1 = r0 if r1 is None else r1
    px, py = xx - x0, yy - y0
    dx, dy = x1 - x0, y1 - y0
    t = np.clip((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
    return np.hypot(px - t * dx, py - t * dy) <= r0 + (r1 - r0) * t


def shade(mask, pal, pid, base=0.5, grad=0.5, nz=0.05, tex=None):
    """Tô mask: sáng ở mép trên của chính vùng đó (nắng từ trên-trái), tối dần xuống."""
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return
    top = {}
    for y, x in zip(ys, xs):
        top[x] = min(top.get(x, 999), y)
    bot = {}
    for y, x in zip(ys, xs):
        bot[x] = max(bot.get(x, -1), y)
    for y, x in zip(ys, xs):
        h = max(1, bot[x] - top[x])
        t = (y - top[x]) / h
        v = base + grad * (0.5 - t) - 0.08 * (x - xs.mean()) / max(1, xs.std() * 3) + rng.uniform(-nz, nz)
        if tex is not None:
            v += tex(x, y)
        img[y, x, :3] = pal[int(np.clip(v, 0, 0.999) * len(pal))]
        img[y, x, 3] = 255
        part[y, x] = pid


P = lambda *c: np.array(c, np.float32)
WOOD = [P(54, 38, 26), P(78, 56, 36), P(104, 76, 50), P(132, 100, 66), P(160, 126, 86)]
IRON = [P(46, 42, 44), P(70, 66, 68), P(100, 96, 98), P(136, 132, 134), P(178, 176, 176), P(214, 214, 210)]
RUST = P(120, 66, 40)
CLOAK = [P(24, 30, 46), P(34, 44, 66), P(46, 60, 88), P(60, 78, 108), P(78, 98, 128), P(100, 120, 146)]
MAIL = [P(40, 42, 48), P(58, 62, 70), P(80, 84, 94), P(108, 112, 120), P(140, 144, 150)]
LEATH = [P(36, 24, 18), P(54, 36, 26), P(76, 52, 36), P(100, 72, 50), P(128, 96, 68)]
CLOTH = [P(34, 34, 40), P(48, 48, 56), P(64, 64, 72), P(82, 82, 90)]
SKIN = [P(104, 84, 78), P(132, 108, 98), P(160, 134, 120), P(184, 160, 144)]  # tái nhợt
HAIR = [P(30, 22, 20), P(46, 34, 28), P(66, 50, 38)]
BRASS = [P(110, 80, 34), P(156, 118, 52), P(198, 160, 78), P(232, 204, 120)]
BLOOD = [P(40, 20, 22), P(54, 26, 26), P(66, 32, 30)]

# --- vũng máu khô dưới thân (vẽ trước, nằm dưới mọi thứ)
pool = ell(82, 63, 30, 5) | ell(108, 64, 12, 3.5)
pool &= (np.sin(xx * 0.31) + np.cos(yy * 0.7 + xx * 0.11) + rng.random((H, W)) * 1.4) > -0.4
for y, x in zip(*np.where(pool)):
    img[y, x, :3] = BLOOD[int(rng.integers(0, 3))] if rng.random() < 0.9 else BLOOD[0]
    img[y, x, 3] = 235
    part[y, x] = 1

# --- giáo gãy: cán phía sau chéo lên, khúc gãy phía trước
grain = lambda x, y: 0.12 * np.sin(x * 0.9 + y * 2.5)
shade(seg(8, 22, 92, 8, 1.6), WOOD, 2, base=0.55, grad=0.6, tex=grain)
for (x, y) in [(92, 8), (93, 8)]:
    img[y, x, :3] = WOOD[0]
# đai sắt + mũi giáo hình lá có gỉ
shade(seg(90, 8.4, 95, 7.6, 2.0), IRON, 3, base=0.45)
tip = ell(103, 5.6, 9, 2.6, -0.16)
shade(tip, IRON, 3, base=0.6, grad=0.8)
for y, x in zip(*np.where(tip)):
    if rng.random() < 0.18:
        img[y, x, :3] = RUST
for t in np.linspace(0, 1, 14):
    x, y = int(96 + 14 * t), int(round(6.6 - 2.2 * t))
    img[y, x, :3] = IRON[5]  # gờ sống mũi giáo bắt sáng
# khúc cán gãy phía trước, đầu gãy tua sợi
shade(seg(104, 62, 134, 68, 1.6), WOOD, 2, base=0.5, grad=0.6, tex=grain)
for k in range(5):
    img[int(61 + k * 0.6), int(101 + (k % 2)), :3] = WOOD[4]
    img[int(61 + k * 0.6), int(101 + (k % 2)), 3] = 255

# --- chân: quần vải + ủng cổ cao có dây buộc
shade(seg(26, 40, 46, 40, 4.4, 4.8), CLOTH, 4, base=0.55)
shade(seg(26, 52, 46, 50, 4.4, 4.8), CLOTH, 4, base=0.42)
for (yb, base) in [(40, 0.55), (52, 0.4)]:
    boot = seg(8, yb + 1, 27, yb, 4.6, 4.4)
    shade(boot, LEATH, 5, base=base)
    shade(ell(6, yb + 2.5, 4.4, 3.4), LEATH, 5, base=base - 0.2)  # mũi ủng
    shade(seg(6, yb + 5.6, 26, yb + 5.0, 1.0), LEATH, 5, base=0.1)  # đế
    for k in range(4):  # dây buộc chéo
        x = 13 + k * 4
        for j in range(-2, 3):
            if boot[int(yb + j), x + j // 2]:
                img[int(yb + j), x + j // 2, :3] = LEATH[4]
    shade(seg(25, yb - 4.5, 27, yb + 4.5, 1.4), LEATH, 5, base=0.75, grad=0.2)  # cổ ủng gập

# --- thân: giáp xích (vân vòng), áo choàng phủ lưng
body = ell(70, 44, 30, 15)
ring = lambda x, y: 0.16 * (((x + (y // 2) % 2) % 3 == 0) | (y % 2 == 0)) - 0.08
shade(body, MAIL, 6, base=0.5, tex=ring)
cloak = ell(72, 38, 31, 14, -0.07) & (yy < 50 + 0.14 * (xx - 60))
cloak |= ell(46, 44, 10, 9) & (yy < 50)
fold = lambda x, y: 0.3 * np.sin((x - 0.35 * y) * 0.36) + 0.12 * np.sin((x + 0.2 * y) * 0.9)
shade(cloak, CLOAK, 7, base=0.55, grad=0.55, tex=fold)
# mép áo choàng sờn rách: hàng răng cưa + chỉ tua
for x in range(40, 104):
    ys = np.where(cloak[:, x])[0]
    if len(ys) == 0:
        continue
    yb = ys.max()
    if rng.random() < 0.45:
        img[yb, x, 3] = 0
        part[yb, x] = 0
    if rng.random() < 0.2:
        img[yb + 1, x, :3] = CLOAK[1]
        img[yb + 1, x, 3] = 255
        part[yb + 1, x] = 7
    img[yb - 1, x, :3] = CLOAK[0]  # đường viền gấu áo
# huy hiệu: khiên thêu chỉ đồng, hình tháp canh
shield = ell(76, 33, 5.2, 6.0) & (yy < 33 + 0.6 * (6 - abs(xx - 76)))
shade(shield, BRASS, 8, base=0.55, grad=0.6)
for y in range(29, 37):
    for x in (75, 76, 77):
        if shield[y, x]:
            img[y, x, :3] = CLOAK[1]  # thân tháp
for x in (74, 76, 78):
    img[29, x, :3] = CLOAK[1]  # răng cưa tháp
img[31, 76, :3] = BRASS[3]  # cửa sổ sáng

# --- thắt lưng da + khoá đồng + túi da
belt = seg(42, 47, 98, 53, 1.6)
shade(belt, LEATH, 9, base=0.5)
for y in range(48, 53):
    for x in range(66, 70):
        if belt[y, x] or y in (48, 52):
            img[y, x, :3] = BRASS[2] if (x in (66, 69) or y in (48, 52)) else LEATH[1]
            img[y, x, 3] = 255
pouch = ell(84, 55, 4.2, 3.6)
shade(pouch, LEATH, 9, base=0.45)
shade(seg(80.5, 53.5, 87.5, 53.5, 0.8), LEATH, 9, base=0.8)  # nắp túi
img[55, 84, :3] = BRASS[3]

# --- vai + cánh tay vươn ra, găng da nắm mảnh giấy
shade(ell(100, 34, 10, 8.5), MAIL, 6, base=0.6, tex=ring)
shade(ell(99, 31, 8, 4.5), CLOAK, 7, base=0.65)  # vạt áo choàng vắt qua vai
arm = seg(104, 40, 124, 52, 4.0, 3.4)
shade(arm, MAIL, 6, base=0.5, tex=ring)
shade(seg(118, 48, 125, 52.5, 3.6), LEATH, 5, base=0.5)  # cổ găng
shade(ell(129, 55, 4.4, 3.6), LEATH, 5, base=0.45)  # bàn tay đeo găng
for k in range(3):
    img[57, 127 + k * 2, :3] = LEATH[0]  # kẽ ngón

# --- đầu nghiêng: tóc rối, mặt tái, tai, râu lún phún
head = ell(112, 25, 8.6, 7.6)
hair_t = lambda x, y: 0.25 * np.sin(x * 1.3 + y * 0.6)
shade(head, HAIR, 10, base=0.5, grad=0.7, tex=hair_t)
face = ell(116, 30, 5.6, 4.4, 0.2)
shade(face, SKIN, 11, base=0.45, grad=0.6)
shade(ell(110, 29, 1.8, 2.4), SKIN, 11, base=0.4)  # tai
for (x, y) in [(116, 28), (117, 28), (118, 28)]:
    img[y, x, :3] = HAIR[0]  # lông mày
for (x, y) in [(117, 30), (118, 30)]:
    img[y, x, :3] = SKIN[0]  # mắt nhắm
for (x, y) in [(121, 30), (121, 31)]:
    img[y, x, :3] = SKIN[3]  # sống mũi bắt sáng
img[32, 119, :3] = SKIN[0]  # miệng
for (x, y) in [(112, 23), (113, 23), (114, 22), (115, 22), (113, 24), (115, 23), (116, 24)]:
    img[y, x, :3] = HAIR[1]  # tóc rủ xuống trán
for x in range(114, 121):
    if rng.random() < 0.6:
        img[33, x, :3] = HAIR[1]  # râu lún phún
for k in range(9):  # lọn tóc lòi ra
    x0 = 104 + k * 2
    for j in range(3):
        y = 18 - j + (k % 3)
        if 0 <= y < H:
            img[y, x0 + j // 2, :3] = HAIR[2 if j == 0 else 1]
            img[y, x0 + j // 2, 3] = 255
            part[y, x0 + j // 2] = 10

# --- mũ sắt rơi lăn ra bên phải: chỏm tròn, vành, đinh tán, vết lõm
dome = ell(141, 25, 10, 8.4) & (yy < 28)
shade(dome, IRON, 12, base=0.6, grad=0.9)
rim = ell(141, 28.5, 12, 2.6)
shade(rim, IRON, 12, base=0.35, grad=0.6)
for x in range(133, 150, 4):
    img[26, x, :3] = IRON[5]
    img[27, x, :3] = IRON[1]
for (x, y) in [(137, 19), (138, 19), (138, 20), (139, 18)]:
    img[y, x, :3] = IRON[5]  # vệt bóng
for (x, y) in [(145, 21), (146, 22), (145, 22)]:
    img[y, x, :3] = IRON[1]  # vết lõm

# --- lá rụng
for _ in range(14):
    x, y = int(rng.integers(4, W - 6)), int(rng.integers(58, H - 3))
    if img[y, x, 3] > 0 and part[y, x] != 1:
        continue
    col = [P(150, 96, 40), P(176, 124, 52), P(120, 70, 34)][int(rng.integers(0, 3))]
    for (dx, dy) in [(0, 0), (1, 0), (-1, 0), (0, -1), (1, 1)]:
        img[y + dy, x + dx, :3] = col
        img[y + dy, x + dx, 3] = 255
        part[y + dy, x + dx] = 13
    img[y, x, :3] = col * 0.7

# --- viền tối ngoài + viền mảnh giữa các phần lớn
a = img[:, :, 3] > 0
OUTL = P(22, 18, 22)
e = np.zeros_like(a)
e[1:, :] |= a[:-1, :] & ~a[1:, :]
e[:-1, :] |= a[1:, :] & ~a[:-1, :]
e[:, 1:] |= a[:, :-1] & ~a[:, 1:]
e[:, :-1] |= a[:, 1:] & ~a[:, :-1]
img[e, :3] = OUTL
img[e, 3] = 255
inner = np.zeros_like(a)
inner[1:, :] |= (part[1:, :] != part[:-1, :]) & (part[:-1, :] > 1) & (part[1:, :] > 1) & (part[1:, :] < part[:-1, :])
img[inner, :3] = img[inner, :3] * 0.55

# --- mảnh giấy nhàu (sau viền để nổi lên), nếp gấp và vết mực
paper = [(132, 56), (133, 56), (134, 56), (135, 56), (131, 57), (132, 57), (133, 57), (134, 57), (135, 57), (136, 57),
         (132, 58), (133, 58), (134, 58), (135, 58), (136, 58), (133, 59), (134, 59), (135, 59)]
for (x, y) in paper:
    img[y, x] = (246, 234, 190, 255)
for (x, y) in [(133, 57), (135, 58), (134, 59)]:
    img[y, x, :3] = (200, 182, 136)
for (x, y) in [(132, 58), (134, 57)]:
    img[y, x, :3] = (90, 70, 60)
for (x, y) in [(131, 56), (137, 58), (136, 56), (132, 59), (136, 59)]:
    img[y, x] = (*OUTL, 255)

Image.fromarray(img.astype(np.uint8), "RGBA").save(OUT)
print("ok")
