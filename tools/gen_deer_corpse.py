"""Xác hươu bị Hư Không hút cạn (Ch1 MQ) — pixel art chi tiết, nhìn nghiêng hơi từ trên.
Ra: assets/hd2d/octo/deer_corpse.png (sprite đứng) + deer_scorch.png (vệt đất cháy nằm phẳng).
Vẽ ở độ phân giải gốc rồi phóng 2x nearest như các asset octo khác."""
import numpy as np
from PIL import Image
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "hd2d", "octo")
rng = np.random.default_rng(7)

W, H = 96, 48
yy, xx = np.mgrid[0:H, 0:W].astype(float)
mask = np.zeros((H, W), bool)
part = np.zeros((H, W), np.int8)  # 1 thân, 2 đầu, 3 chân, 4 gạc, 5 bụng/sườn, 6 móng, 7 mắt


def ell(cx, cy, rx, ry, rot=0.0):
    c, s = np.cos(rot), np.sin(rot)
    dx, dy = xx - cx, yy - cy
    u = (dx * c + dy * s) / rx
    v = (-dx * s + dy * c) / ry
    return u * u + v * v <= 1.0


def seg(x0, y0, x1, y1, r0, r1=None):
    r1 = r0 if r1 is None else r1
    px, py = xx - x0, yy - y0
    dx, dy = x1 - x0, y1 - y0
    t = np.clip((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
    d = np.hypot(px - t * dx, py - t * dy)
    return d <= r0 + (r1 - r0) * t


def put(m, p):
    global mask
    part[m & (part == 0) | m & (p in (2, 7, 6))] = p
    mask |= m


# thân teo tóp: lưng cong, bụng hóp
body = ell(46, 30, 24, 9.5, -0.05) & ~ell(48, 44, 18, 6)
put(body, 1)
put(ell(26, 29, 8, 7), 1)  # hông sau
put(ell(64, 27, 9, 8, 0.2), 1)  # vai
# cổ + đầu ngoẹo xuống đất
put(seg(68, 26, 78, 33, 5.0, 3.6), 1)
put(ell(82, 35, 7, 4.6, 0.35), 2)
put(ell(88, 38, 3.6, 2.6, 0.4), 2)  # mõm
put(ell(76, 30, 2.2, 3.6, -0.6), 2)  # tai
# gạc: nhánh chạc
for a in [(79, 31, 72, 18), (72, 18, 66, 12), (72, 18, 74, 10), (75, 24, 80, 19), (66, 12, 61, 9), (81, 31, 83, 21), (83, 21, 88, 16), (83, 21, 81, 14)]:
    put(seg(*a, 0.9), 4)
# chân cứng đờ duỗi ra, gập khớp
legs = [((30, 34), (22, 40), (14, 43)), ((36, 35), (34, 41), (24, 45)), ((58, 34), (60, 40), (54, 45)), ((64, 32), (70, 38), (76, 43))]
for (a, b, c) in legs:
    put(seg(*a, *b, 2.6, 1.8), 3)
    put(seg(*b, *c, 1.6, 1.2), 3)
    put(ell(c[0], c[1], 1.6, 1.3), 6)
# đuôi ngắn
put(ell(20, 26, 2.4, 1.6, -0.5), 1)
put(ell(84.5, 33.5, 0.9, 0.9), 7)

# --- tô màu ---
pal = {
    "fur_hi": (128, 108, 82), "fur": (100, 82, 62), "fur_lo": (74, 60, 48), "fur_dk": (50, 40, 38),
    "belly": (150, 136, 112), "rib": (56, 44, 42), "bone": (214, 204, 180), "bone_lo": (160, 146, 124),
    "hoof": (40, 32, 34), "eye": (24, 18, 24), "void": (138, 70, 186), "void_hi": (196, 140, 236), "out": (34, 26, 30),
}
img = np.zeros((H, W, 4), np.uint8)
# ánh sáng từ trên-trái: dựa vào khoảng cách tới mép trên của từng cột
top = np.full(W, H, float)
for x in range(W):
    ys = np.where(mask[:, x])[0]
    if len(ys):
        top[x] = ys.min()
noise = rng.random((H, W))
for y in range(H):
    for x in range(W):
        if not mask[y, x]:
            continue
        p = part[y, x]
        d = y - top[x]
        n = noise[y, x]
        if p in (1, 2, 3):
            if d < 2.0 + n:
                c = pal["fur_hi"]
            elif d < 6 + 2 * n:
                c = pal["fur"]
            elif d < 11 + 2 * n:
                c = pal["fur_lo"]
            else:
                c = pal["fur_dk"]
            if p == 3 and n < 0.25:
                c = pal["fur_lo"]
        elif p == 4:
            c = pal["bone"] if (y + x) % 3 else pal["bone_lo"]
        elif p == 6:
            c = pal["hoof"]
        elif p == 7:
            c = pal["eye"]
        else:
            c = pal["fur"]
        img[y, x, :3] = c
        img[y, x, 3] = 255
# sườn lộ ra (bị hút cạn): các vệt cong song song trên thân
for i in range(6):
    cx = 38 + i * 4.2
    for t in np.linspace(-1, 1, 30):
        x = int(round(cx + 2.2 * t * t))
        y = int(round(30 + 6 * t))
        if 0 <= x < W and 0 <= y < H and part[y, x] == 1:
            img[y, x, :3] = pal["rib"]
            if x + 1 < W and part[y, x + 1] == 1:
                img[y, x + 1, :3] = pal["fur_hi"] if t < 0 else pal["fur"]
# hông xương chậu nhô
for t in np.linspace(0, 1, 12):
    x, y = int(26 + 6 * t), int(25 + 2 * np.sin(t * 3))
    if part[y, x] == 1:
        img[y, x, :3] = pal["bone_lo"]
# vết tím Hư Không: mạch máu toả từ vết cắn ở cổ
cx, cy = 70, 28
for k in range(7):
    ang = rng.uniform(0, 2 * np.pi)
    x, y = float(cx), float(cy)
    for s in range(14):
        ang += rng.uniform(-0.6, 0.6)
        x += np.cos(ang); y += np.sin(ang) * 0.7
        xi, yi = int(round(x)), int(round(y))
        if 0 <= xi < W and 0 <= yi < H and mask[yi, xi] and part[yi, xi] in (1, 2):
            img[yi, xi, :3] = pal["void"] if s > 2 else pal["void_hi"]
for (x, y) in [(70, 28), (71, 28), (70, 27), (69, 29)]:
    img[y, x, :3] = pal["void_hi"]
# viền 1px
a = img[:, :, 3] > 0
edge = np.zeros_like(a)
for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
    edge |= np.roll(np.roll(a, dy, 0), dx, 1)
edge &= ~a
img[edge] = (*pal["out"], 255)
Image.fromarray(img).resize((W * 2, H * 2), Image.NEAREST).save(os.path.join(OUT, "deer_corpse.png"))

# --- vệt đất cháy đen loang lổ, mạch tím ---
S = 96
yy2, xx2 = np.mgrid[0:S, 0:S].astype(float)
ang = np.arctan2(yy2 - S / 2, xx2 - S / 2)
rad = np.hypot((xx2 - S / 2) / (S * 0.46), (yy2 - S / 2) / (S * 0.36))
wob = 1 + 0.12 * np.sin(3 * ang + 1) + 0.08 * np.sin(7 * ang + 2) + 0.05 * np.sin(13 * ang)
r = rad / wob + rng.random((S, S)) * 0.12
sc = np.zeros((S, S, 4), np.uint8)
inner = r < 0.55
mid = (r >= 0.55) & (r < 0.85)
outer = (r >= 0.85) & (r < 1.0) & (rng.random((S, S)) < 0.55)
sc[inner] = (26, 20, 28, 235)
sc[mid] = (44, 36, 40, 210)
sc[outer] = (62, 56, 44, 170)
for k in range(9):
    a0 = rng.uniform(0, 2 * np.pi)
    x, y = S / 2, S / 2
    for s in range(40):
        a0 += rng.uniform(-0.5, 0.5)
        x += np.cos(a0); y += np.sin(a0) * 0.8
        xi, yi = int(x), int(y)
        if 0 <= xi < S and 0 <= yi < S and sc[yi, xi, 3] > 0:
            sc[yi, xi] = (112, 56, 150, 235) if s > 6 else (170, 110, 220, 245)
# cỏ héo khô quanh mép
for k in range(70):
    t = rng.uniform(0, 2 * np.pi)
    rr = rng.uniform(0.8, 1.0)
    x = int(S / 2 + np.cos(t) * S * 0.46 * rr)
    y = int(S / 2 + np.sin(t) * S * 0.36 * rr)
    for j in range(3):
        if 0 <= x < S and 0 <= y - j < S:
            sc[y - j, x] = (120, 104, 60, 230)
Image.fromarray(sc).resize((S * 2, S * 2), Image.NEAREST).save(os.path.join(OUT, "deer_scorch.png"))
print("ok")
