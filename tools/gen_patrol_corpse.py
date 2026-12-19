"""Xác lính tuần tra biên giới + chân tháp canh đổ nát ở Rừng Dawnlight (v1.02, người dùng: "cái gì đây, vẽ chi tiết").
Ra (vẽ độ phân giải gốc, phóng 2x nearest, viền tối 1px như các sprite khác):
  assets/hd2d/octo/patrol_corpse.png  lính nằm úp nghiêng: mũ sắt rơi, áo giáp xích + áo choàng khoác xanh lam bạc màu
                                      có huy hiệu, thắt lưng da, ủng; giáo gãy nằm cạnh; mảnh giấy nhàu sáng nhẹ trong tay
  assets/hd2d/octo/tower_ruin.png     chân tháp canh đá sụp: khối tường cong vỡ nham nhở, rêu, gạch rơi, cỏ mọc chân"""
import numpy as np
from PIL import Image
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "hd2d", "octo")
rng = np.random.default_rng(1404)
OUTL = (26, 22, 26)


def outline(img):
    a = img[:, :, 3] > 0
    e = np.zeros_like(a)
    e[1:, :] |= a[:-1, :] & ~a[1:, :]
    e[:-1, :] |= a[1:, :] & ~a[:-1, :]
    e[:, 1:] |= a[:, :-1] & ~a[:, 1:]
    e[:, :-1] |= a[:, 1:] & ~a[:, :-1]
    img[e] = (*OUTL, 255)
    return img


def save2x(img, name):
    Image.fromarray(img.astype(np.uint8), "RGBA").resize((img.shape[1] * 2, img.shape[0] * 2), Image.NEAREST).save(os.path.join(OUT, name))


# ------------------------------------------------------------------ xác lính
W, H = 80, 36
yy, xx = np.mgrid[0:H, 0:W].astype(float)
img = np.zeros((H, W, 4), np.float32)


def ell(cx, cy, rx, ry, rot=0.0):
    c, s = np.cos(rot), np.sin(rot)
    u = ((xx - cx) * c + (yy - cy) * s) / rx
    v = (-(xx - cx) * s + (yy - cy) * c) / ry
    return u * u + v * v <= 1.0


def seg(x0, y0, x1, y1, r):
    px, py = xx - x0, yy - y0
    dx, dy = x1 - x0, y1 - y0
    t = np.clip((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
    return np.hypot(px - t * dx, py - t * dy) <= r


def paint(mask, pal, light_axis=1, base=0.5, noise=0.08):
    """Tô vùng mask bằng bảng màu pal, sáng phía trên (nắng từ trên-trái)."""
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return
    y0, y1 = ys.min(), ys.max() + 1
    for y, x in zip(ys, xs):
        t = (y - y0) / max(1, y1 - y0)
        v = base + 0.45 * (0.5 - t) + rng.uniform(-noise, noise)
        img[y, x, :3] = pal[int(np.clip(v, 0, 0.999) * len(pal))]
        img[y, x, 3] = 255


SPEAR = [(70, 50, 34), (98, 72, 48), (128, 98, 66)]
STEEL = [(58, 62, 72), (88, 94, 106), (128, 134, 146), (176, 182, 192)]
CLOAK = [(30, 40, 60), (44, 58, 84), (62, 80, 110), (86, 106, 136)]
MAIL = [(52, 54, 60), (78, 82, 90), (108, 112, 120)]
LEATHER = [(48, 32, 24), (72, 50, 34), (98, 70, 48)]
SKIN = [(120, 84, 66), (156, 114, 88), (186, 142, 110)]
HAIR = [(40, 30, 26), (62, 46, 36)]

# giáo gãy nằm chéo phía sau
paint(seg(4, 10, 46, 4, 0.9), SPEAR)
paint(ell(48, 4, 3.0, 1.4, -0.15), STEEL, base=0.7)  # mũi giáo
paint(seg(52, 30, 66, 33, 0.9), SPEAR)  # khúc giáo gãy phía trước
# chân duỗi về bên trái: quần vải xám sẫm + ủng da cổ cao
TROUS = [(40, 40, 46), (58, 58, 66), (78, 78, 86)]
paint(seg(12, 21, 24, 21, 2.0), TROUS, base=0.5)
paint(seg(12, 26, 24, 24, 2.0), TROUS, base=0.4)
paint(seg(6, 21, 12, 21, 2.1), LEATHER, base=0.5)
paint(seg(5, 26, 12, 26, 2.1), LEATHER, base=0.4)
paint(ell(4.5, 22.2, 1.6, 1.4), LEATHER, base=0.2)
paint(ell(3.5, 27.2, 1.6, 1.4), LEATHER, base=0.15)
# thân: giáp xích ở hông, áo choàng xanh phủ lưng
paint(ell(34, 22, 15, 7.5), MAIL, base=0.5)
cloak = ell(36, 19, 15, 7.0, -0.08) & (yy < 25 + 0.12 * (xx - 30))
paint(cloak, CLOAK, base=0.62)
# nếp gấp áo choàng
for fx in [26, 31, 37, 43]:
    for y in range(13, 25):
        x = fx + (y - 13) // 4
        if cloak[y, x]:
            img[y, x, :3] = CLOAK[0]
            if cloak[y, x - 1]:
                img[y, x - 1, :3] = CLOAK[3]
# huy hiệu tháp canh trên áo choàng (khiên nhỏ màu vàng đồng, sờn)
paint(ell(38, 17, 2.6, 3.0), [(120, 92, 40), (168, 132, 58), (204, 170, 84)], base=0.6)
img[17, 38, :3] = CLOAK[0]
img[16, 38, :3] = CLOAK[0]
# thắt lưng da + khoá
paint(seg(22, 23, 48, 26, 1.0), LEATHER, base=0.5)
img[24, 35, :3] = STEEL[3]
img[25, 35, :3] = STEEL[2]
# vai + cánh tay vươn ra, tay nắm mảnh giấy
paint(ell(50, 18, 5, 4.5), MAIL, base=0.55)
paint(seg(52, 21, 62, 26, 2.0), MAIL, base=0.5)
paint(ell(64, 27, 2.0, 1.8), SKIN, base=0.5)
# đầu nghiêng, tóc rối
paint(ell(56, 13, 4.6, 4.0), HAIR, base=0.5)
paint(ell(58, 16, 3.0, 2.2), SKIN, base=0.4)
# mũ sắt rơi lăn ra bên phải
paint(ell(70, 14, 5.0, 4.0) & (yy < 15.5), STEEL, base=0.6)
paint(ell(70, 15.5, 6.0, 1.3), STEEL, base=0.35)
img[11, 68, :3] = STEEL[3]
img[12, 67, :3] = STEEL[3]
# vết máu khô sẫm dưới thân
for _ in range(60):
    x = int(rng.normal(40, 10)); y = int(rng.normal(30, 1.5))
    if 0 <= x < W and 0 <= y < H and img[y, x, 3] == 0:
        img[y, x] = (70, 26, 26, 255)
img = outline(img)
# mảnh giấy nhàu sáng (vẽ sau viền để nổi lên)
for (x, y) in [(66, 28), (67, 28), (68, 28), (66, 29), (67, 29), (68, 29), (69, 29), (67, 30), (68, 30)]:
    img[y, x] = (250, 236, 186, 255)
img[29, 67, :3] = (210, 190, 140)
save2x(img, "patrol_corpse.png")

# ------------------------------------------------------------------ chân tháp đổ nát
W2, H2 = 72, 76
img2 = np.zeros((H2, W2, 4), np.float32)
STONE = [(52, 52, 58), (72, 72, 78), (94, 92, 96), (118, 114, 114), (144, 138, 132)]
MOSS = [(52, 78, 38), (74, 102, 46), (100, 126, 56)]
cx = W2 / 2
top_l, top_r = 10, 30  # đỉnh tường vỡ: cao bên trái, thấp bên phải
for x in range(6, W2 - 6):
    t = (x - 6) / (W2 - 12)
    top = int(top_l + (top_r - top_l) * t + 6 * np.sin(t * 9.0) * (rng.random() < 0.9) + rng.integers(-2, 3))
    bot = H2 - 8 + int(3 * np.sin(t * np.pi))  # chân cong (tháp tròn)
    for y in range(max(0, top), min(H2, bot)):
        img2[y, x, 3] = 255
# gạch xếp theo hàng cong
row_h = 6
for y in range(H2):
    for x in range(W2):
        if img2[y, x, 3] == 0:
            continue
        t = (x - 6) / (W2 - 12)
        curve = 3 * np.sin(t * np.pi)
        ry = y - curve
        row = int(ry // row_h)
        off = (row % 2) * 5
        bw = 10
        in_mortar = (ry % row_h) < 1 or ((x + off) % bw) < 1
        shade = 0.25 + 0.55 * (1 - abs(t - 0.38) * 1.6)  # tròn: sáng giữa-trái, tối hai mép
        v = shade + rng.uniform(-0.08, 0.08) + 0.06 * ((row * 7 + (x + off) // bw * 3) % 3 - 1)
        col = STONE[int(np.clip(v, 0, 0.999) * len(STONE))]
        if in_mortar:
            col = STONE[0]
        img2[y, x, :3] = col
# rêu phủ mép trên và loang xuống
for x in range(W2):
    ys = np.where(img2[:, x, 3] > 0)[0]
    if len(ys) == 0:
        continue
    t0 = ys.min()
    L = int(rng.integers(2, 7))
    for k in range(L):
        img2[t0 + k, x, :3] = MOSS[2 if k == 0 else (1 if k < 3 else 0)]
    if rng.random() < 0.15:
        for k in range(L, L + int(rng.integers(3, 12))):
            if t0 + k < H2 and img2[t0 + k, x, 3] > 0:
                img2[t0 + k, x, :3] = MOSS[0]
# lỗ cửa sổ hẹp bị vỡ
for y in range(30, 44):
    for x in range(30, 36):
        if img2[y, x, 3] > 0:
            img2[y, x, :3] = (22, 20, 26) if y > 31 else STONE[1]
img2 = outline(img2)
# gạch rơi và cỏ ở chân
for _ in range(9):
    bx = int(rng.integers(2, W2 - 8)); by = int(rng.integers(H2 - 8, H2 - 3))
    for dy in range(3):
        for dx in range(5):
            img2[by + dy, bx + dx] = (*STONE[3 - dy], 255)
    img2[by + 3, bx:bx + 5] = (*OUTL, 255)
for _ in range(70):
    x = int(rng.integers(0, W2)); L = int(rng.integers(2, 7))
    for k in range(L):
        y = H2 - 2 - k
        img2[y, x] = (*[(70, 90, 40), (100, 122, 52), (146, 156, 76)][min(2, k * 3 // L)], 255)
save2x(img2, "tower_ruin.png")
print("ok")
