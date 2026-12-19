"""Hốc đá phát sáng dưới gốc cổ thụ ở Rừng Thiêng (v1.02, người dùng không muốn khối hộp + rễ ống trơn).
Ra assets/hd2d/octo/grove_shrine.png: tảng đá rêu phủ, giữa là hốc lõm sáng ấm (nơi Đá Tâm Dương nằm),
rễ cây cuộn ôm hai bên và bò ra mặt đất. Vẽ độ phân giải gốc, phóng 2x nearest, viền tối 1px."""
import numpy as np
from PIL import Image
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "hd2d", "octo")
rng = np.random.default_rng(88)
W, H = 96, 52
yy, xx = np.mgrid[0:H, 0:W].astype(float)
img = np.zeros((H, W, 4), np.float32)
STONE = [(48, 46, 50), (66, 64, 66), (88, 84, 84), (112, 106, 100), (138, 130, 120)]
MOSS = [(48, 72, 34), (70, 98, 42), (98, 126, 52), (132, 152, 66)]
ROOT = [(44, 30, 22), (70, 48, 32), (98, 70, 46), (128, 96, 64)]
GLOW = [(120, 70, 30), (190, 120, 48), (240, 180, 80), (255, 228, 150)]


def ell(cx, cy, rx, ry):
    return ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1.0


# khối đá: vài tảng tròn chồng lên nhau
rock = ell(48, 34, 26, 15) | ell(32, 38, 14, 11) | ell(64, 37, 15, 11) | ell(48, 24, 15, 10)
rock &= yy < H - 4
for y, x in zip(*np.where(rock)):
    # sáng trên-trái, tối dưới-phải; vân nứt
    v = 0.62 - 0.5 * (y - 14) / 36 - 0.18 * (x - 48) / 40 + rng.uniform(-0.07, 0.07)
    img[y, x, :3] = STONE[int(np.clip(v, 0, 0.999) * len(STONE))]
    img[y, x, 3] = 255
# vết nứt
for _ in range(7):
    x, y = rng.uniform(26, 70), rng.uniform(22, 44)
    a = rng.uniform(0, np.pi)
    for k in range(int(rng.integers(4, 10))):
        a += rng.uniform(-0.5, 0.5)
        x += np.cos(a); y += np.sin(a) * 0.6
        if rock[int(y), int(x)]:
            img[int(y), int(x), :3] = STONE[0]
# hốc lõm phát sáng ở giữa (vòm)
hollow = ell(48, 34, 9, 7.5) & (yy < 39)
for y, x in zip(*np.where(hollow)):
    d = np.hypot((x - 48) / 9, (y - 36) / 7.5)
    img[y, x, :3] = GLOW[int(np.clip(1.0 - d, 0, 0.999) * len(GLOW))]
# viền tối quanh hốc
edge_h = ell(48, 34, 10, 8.5) & ~hollow & rock & (yy < 40)
img[edge_h, :3] = STONE[0]
# rêu phủ đỉnh các tảng
for x in range(W):
    ys = np.where(rock[:, x])[0]
    if len(ys) == 0:
        continue
    t0 = ys.min()
    L = int(rng.integers(2, 6))
    for k in range(L):
        img[t0 + k, x, :3] = MOSS[3 if k == 0 else (2 if k < 2 else 1)]
    for k in range(int(rng.integers(0, 6))):
        y = t0 + L + k
        if y < H and rock[y, x] and rng.random() < 0.6:
            img[y, x, :3] = MOSS[0]


# rễ cây cuộn hai bên rồi bò ra đất
def root(pts, r0, r1):
    for i in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        for t in np.linspace(0, 1, 18):
            x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t
            rr = r0 + (r1 - r0) * (i + t) / (len(pts) - 1)
            m = ell(x, y, rr, rr)
            for yy2, xx2 in zip(*np.where(m)):
                s = (yy2 - (y - rr)) / max(1, 2 * rr)
                img[yy2, xx2, :3] = ROOT[3 if s < 0.3 else (2 if s < 0.6 else 1)]
                img[yy2, xx2, 3] = 255


root([(22, 14), (24, 26), (30, 36), (24, 44), (10, 48)], 3.0, 1.2)
root([(74, 12), (70, 24), (66, 34), (74, 43), (88, 48)], 3.0, 1.2)
root([(36, 20), (40, 30), (36, 46), (30, 50)], 1.8, 0.9)
root([(62, 22), (58, 44), (64, 50)], 1.6, 0.8)
# viền tối
a = img[:, :, 3] > 0
e = np.zeros_like(a)
e[1:, :] |= a[:-1, :] & ~a[1:, :]
e[:-1, :] |= a[1:, :] & ~a[:-1, :]
e[:, 1:] |= a[:, :-1] & ~a[:, 1:]
e[:, :-1] |= a[:, 1:] & ~a[:, :-1]
img[e] = (24, 20, 22, 255)
# cỏ mọc chân (cùng kiểu bụi cỏ sọc)
for _ in range(60):
    x = int(rng.integers(4, W - 4)); L = int(rng.integers(2, 6))
    for k in range(L):
        img[H - 2 - k, x] = (*[(70, 90, 40), (102, 122, 52), (146, 156, 76)][min(2, k * 3 // L)], 255)
Image.fromarray(img.astype(np.uint8), "RGBA").resize((W * 2, H * 2), Image.NEAREST).save(os.path.join(OUT, "grove_shrine.png"))
print("ok")
