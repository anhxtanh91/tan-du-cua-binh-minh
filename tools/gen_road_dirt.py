"""Sinh texture đường đất pixel-art liền mạch (tileable) cho đường làng HD-2D: assets/hd2d/road_dirt.png.
Đất nện nhiều sắc độ, vệt bánh xe mờ, sỏi nhỏ có viền sáng/tối, vài vết nứt. Bảng màu nâu ấm hạn chế."""
import numpy as np
from PIL import Image
import sys

N = 256
rng = np.random.default_rng(7)


def tile_noise(scale, seed):
    r = np.random.default_rng(seed)
    g = r.random((scale, scale))
    # nội suy cosine, quấn biên để liền mạch
    xs = np.arange(N) * scale / N
    i0 = np.floor(xs).astype(int) % scale
    i1 = (i0 + 1) % scale
    t = xs - np.floor(xs)
    t = (1 - np.cos(t * np.pi)) / 2
    a = g[i0][:, i0] * (1 - t)[None, :] + g[i0][:, i1] * t[None, :]
    b = g[i1][:, i0] * (1 - t)[None, :] + g[i1][:, i1] * t[None, :]
    return a * (1 - t)[:, None] + b * t[:, None]


n = tile_noise(8, 1) * 0.5 + tile_noise(16, 2) * 0.3 + tile_noise(32, 3) * 0.2
# hai vệt bánh xe chạy dọc (theo trục X của texture = dọc con đường)
y = np.arange(N)
rut = np.zeros((N, N))
for c in (0.30, 0.70):
    d = np.abs((y / N) - c)
    rut += np.exp(-(d / 0.035) ** 2)[:, None]
rut *= 0.55 + 0.45 * tile_noise(4, 9)
v = n - rut * 0.22
v = (v - v.min()) / (v.max() - v.min())

pal = np.array([
    [92, 64, 44], [112, 80, 54], [132, 97, 66], [150, 113, 78], [166, 128, 90], [182, 145, 104],
], dtype=np.uint8)
idx = np.clip((v * len(pal)).astype(int), 0, len(pal) - 1)
# dither nhẹ kiểu ordered để chuyển sắc độ có hạt pixel
bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0 - 0.5
fv = v * len(pal) + np.tile(bayer, (N // 4, N // 4)) * 0.7
idx = np.clip(fv.astype(int), 0, len(pal) - 1)
img = pal[idx]

# sỏi
peb_hi = np.array([206, 184, 150], np.uint8)
peb = np.array([158, 140, 118], np.uint8)
peb_sh = np.array([84, 60, 42], np.uint8)
for _ in range(260):
    x, yy = rng.integers(0, N, 2)
    w = rng.integers(1, 4)
    h = rng.integers(1, 3)
    for dy in range(h):
        for dx in range(w):
            img[(yy + dy) % N, (x + dx) % N] = peb
    img[yy % N, x % N] = peb_hi
    for dx in range(w):
        img[(yy + h) % N, (x + dx) % N] = peb_sh
# vết nứt ngắn
for _ in range(26):
    x, yy = rng.integers(0, N, 2)
    for k in range(rng.integers(4, 10)):
        img[yy % N, x % N] = pal[0]
        x += rng.integers(0, 2)
        yy += rng.integers(-1, 2)

out = sys.argv[1] if len(sys.argv) > 1 else "assets/hd2d/road_dirt.png"
Image.fromarray(img).save(out)
print("saved", out)
