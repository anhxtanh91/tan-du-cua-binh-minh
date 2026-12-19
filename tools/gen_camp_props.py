"""Đồ vật trại cướp rừng vẽ pixel art (v1.02, người dùng: "vẽ chi tiết hơn" — lều tam giác trơn):
  assets/hd2d/octo/tent_a.png, tent_b.png : lều vải bạt chắp vá, cọc gỗ chéo đầu lều, dây néo + cọc đất,
                                          miệng lều tối hé mở, nếp vải chùng, miếng vá màu, mép vải sờn, bóng đổ ở chân
  assets/hd2d/octo/loot_chest.png        : rương gỗ nẹp sắt, nắp cong, ổ khoá đồng, vài đồng vàng + vải lụa lòi ra
Vẽ độ phân giải gốc, phóng 2x nearest, viền tối 1px."""
import numpy as np
from PIL import Image
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "hd2d", "octo")
OUTL = (24, 18, 16)
P = lambda *c: np.array(c, np.float32)


def outline(img):
    a = img[:, :, 3] > 0
    e = np.zeros_like(a)
    e[1:, :] |= a[:-1, :] & ~a[1:, :]
    e[:-1, :] |= a[1:, :] & ~a[:-1, :]
    e[:, 1:] |= a[:, :-1] & ~a[:, 1:]
    e[:, :-1] |= a[:, 1:] & ~a[:, :-1]
    img[e, :3] = OUTL
    img[e, 3] = 255


def save2x(img, name):
    Image.fromarray(img.astype(np.uint8), "RGBA").resize((img.shape[1] * 2, img.shape[0] * 2), Image.NEAREST).save(os.path.join(OUT, name))


def line(img, x0, y0, x1, y1, col, w=1):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 1.5) + 1
    for t in np.linspace(0, 1, n):
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        for dx in range(w):
            xi, yi = int(round(x)) + dx, int(round(y))
            if 0 <= xi < img.shape[1] and 0 <= yi < img.shape[0]:
                img[yi, xi, :3] = col
                img[yi, xi, 3] = 255


def tent(seed, canvas):
    """canvas: 6 màu tối->sáng của vải bạt."""
    r = np.random.default_rng(seed)
    W, H = 96, 72
    img = np.zeros((H, W, 4), np.float32)
    apex = (48 + r.integers(-3, 4), 12)
    base_y = H - 8
    left, right = 8, W - 8
    # mái: hai mặt — mặt trái bắt nắng, mặt phải tối; đường viền mái chùng xuống (võng)
    for y in range(apex[1], base_y + 1):
        t = (y - apex[1]) / (base_y - apex[1])
        xl = apex[0] - (apex[0] - left) * t
        xr = apex[0] + (right - apex[0]) * t
        for x in range(int(xl), int(xr) + 1):
            on_left = x < apex[0] - (apex[0] - left) * 0.0 + (x - apex[0]) * 0 and x < apex[0]
            u = (x - xl) / max(1, xr - xl)
            sag = 0.06 * np.sin(u * np.pi * 3)  # vải chùng giữa các cọc
            if x < apex[0] + 2 * t:
                v = 0.72 - 0.25 * t + sag + r.uniform(-0.04, 0.04)
            else:
                v = 0.36 - 0.18 * t + sag + r.uniform(-0.04, 0.04)
            # nếp vải chéo từ đỉnh xuống
            if int(x - apex[0] - (y - apex[1]) * 0.15 * (1 if x > apex[0] else -1)) % 11 == 0:
                v -= 0.18
            img[y, x, :3] = canvas[int(np.clip(v, 0, 0.999) * len(canvas))]
            img[y, x, 3] = 255
    # sống mái (đường nối giữa hai mặt)
    line(img, apex[0], apex[1], apex[0] + 6, base_y, canvas[1])
    # miệng lều tối hé mở (tam giác trên mặt sáng), vạt cửa vén
    door_top = apex[1] + 18
    for y in range(door_top, base_y + 1):
        t = (y - door_top) / (base_y - door_top)
        cx = apex[0] - 4
        hw = 2 + 9 * t
        for x in range(int(cx - hw), int(cx + hw * 0.6) + 1):
            img[y, x, :3] = P(18, 14, 14) if x > cx - hw + 1 else canvas[0]
    for y in range(door_top + 4, base_y + 1):  # vạt cửa vén sang trái
        t = (y - door_top - 4) / (base_y - door_top - 4)
        x = int(apex[0] - 4 - (2 + 9 * t)) - 1
        for k in range(3):
            img[y, x - k, :3] = canvas[5 - k]
    line(img, apex[0] - 14, base_y - 18, apex[0] - 4, door_top + 2, P(150, 120, 80))  # dây buộc vạt
    # miếng vá màu khác + đường chỉ khâu
    for (px, py, pw, ph, col) in [(apex[0] + 10, 40, 9, 7, P(110, 92, 64)), (apex[0] - 20, 46, 8, 6, P(150, 128, 92))]:
        for y in range(py, py + ph):
            for x in range(px, px + pw):
                if img[y, x, 3] > 0 and not (img[y, x, :3] == P(18, 14, 14)).all():
                    img[y, x, :3] = col * (0.75 if x > apex[0] else 1.0)
        for x in range(px, px + pw, 2):
            img[py, x, :3] = P(60, 46, 34)
            img[py + ph - 1, x, :3] = P(60, 46, 34)
    # mép vải sờn ở chân: răng cưa
    for x in range(left, right):
        if r.random() < 0.4:
            img[base_y, x, 3] = 0
    # cọc gỗ chéo nhô lên đầu lều
    line(img, apex[0] - 6, apex[1] + 4, apex[0] + 4, apex[1] - 8, P(110, 78, 48), 2)
    line(img, apex[0] + 6, apex[1] + 4, apex[0] - 4, apex[1] - 8, P(86, 60, 38), 2)
    outline(img)
    # dây néo + cọc đất hai bên (vẽ sau viền, mảnh)
    for (sx, ex) in [(left + 8, 2), (right - 8, W - 3)]:
        line(img, sx, 34, ex, base_y + 4, P(170, 150, 110))
        line(img, ex, base_y + 1, ex, base_y + 6, P(90, 64, 40), 2)
    # bóng đổ ở chân
    for x in range(left - 2, right + 3):
        for y in range(base_y + 1, base_y + 4):
            if img[y, x, 3] == 0:
                img[y, x] = (30, 34, 22, 150)
    return img


CANVAS_A = [P(70, 54, 38), P(96, 76, 52), P(124, 100, 70), P(150, 124, 88), P(176, 152, 112), P(204, 182, 140)]
CANVAS_B = [P(56, 50, 40), P(78, 72, 56), P(102, 96, 74), P(126, 120, 92), P(150, 144, 112), P(176, 170, 136)]
save2x(tent(11, CANVAS_A), "tent_a.png")
save2x(tent(12, CANVAS_B), "tent_b.png")

# ------------------------------------------------------------------ rương chiến lợi phẩm
W, H = 40, 32
img = np.zeros((H, W, 4), np.float32)
WOOD = [P(56, 34, 24), P(82, 52, 34), P(110, 72, 46), P(138, 96, 60), P(166, 120, 78)]
IRON = [P(40, 40, 44), P(70, 70, 76), P(110, 110, 116), P(160, 160, 166)]
BR = [P(130, 94, 36), P(190, 146, 60), P(236, 200, 110)]
rng = np.random.default_rng(5)
# thân rương
for y in range(13, 29):
    for x in range(4, 36):
        v = 0.55 - 0.3 * (y - 13) / 16 + (0.12 if (y - 13) % 4 == 0 else 0) * -1 + rng.uniform(-0.05, 0.05)
        img[y, x, :3] = WOOD[int(np.clip(v, 0, 0.999) * 5)]
        img[y, x, 3] = 255
# nắp cong
for y in range(5, 14):
    for x in range(4, 36):
        dy = 13 - y
        if dy > 8 * np.sqrt(max(0, 1 - ((x - 20) / 17) ** 2)) * 1.05:
            continue
        v = 0.85 - 0.06 * (8 - dy) + rng.uniform(-0.05, 0.05) - (0.15 if x % 6 == 0 else 0)
        img[y, x, :3] = WOOD[int(np.clip(v, 0, 0.999) * 5)]
        img[y, x, 3] = 255
# nẹp sắt + đinh tán
for x in (8, 31):
    for y in range(5, 29):
        if img[y, x, 3] > 0:
            for k in range(2):
                img[y, x + k, :3] = IRON[2 if k == 0 else 1]
    for y in range(8, 28, 4):
        img[y, x, :3] = IRON[3]
for x in range(4, 36):
    img[13, x, :3] = IRON[1]
    img[14, x, :3] = IRON[2]
    img[28, x, :3] = IRON[0]
# ổ khoá đồng
for y in range(13, 19):
    for x in range(18, 23):
        img[y, x, :3] = BR[1] if y > 13 else BR[2]
img[16, 20, :3] = P(30, 20, 14)
img[17, 20, :3] = P(30, 20, 14)
outline(img)
# vàng + vải lụa đỏ lòi ra khe nắp (sau viền)
for (x, y, c) in [(12, 12, BR[2]), (13, 12, BR[1]), (14, 11, BR[2]), (26, 12, BR[1]), (27, 11, BR[2]), (28, 12, BR[0])]:
    img[y, x] = (*c, 255)
for k in range(6):
    img[13 + k, 33 + (k % 2), :3] = P(150, 40, 46) if k % 2 else P(190, 64, 66)
    img[13 + k, 33 + (k % 2), 3] = 255
for x in range(3, 38):
    for y in range(29, 31):
        if img[y, x, 3] == 0:
            img[y, x] = (30, 34, 22, 150)
save2x(img, "loot_chest.png")
print("ok")
