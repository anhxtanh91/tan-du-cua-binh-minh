"""Sinh atlas nền cho thế giới mở: assets/world/terrain_atlas.png (256 x 256*N), mỗi hàng một loại nền,
lặp liền mạch, chỉ dùng màu trong bảng 64 màu chung (tools/palette.npy) để đồng bộ với làng.
Thứ tự hàng: 0 đất, 1 cát, 2 đá núi, 3 tro (Bóng Tối), 4 bùn đầm, 5 đá lát, 6 tuyết, 7 đất cháy, 8 đá đen.
"""
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(__file__), "..")
S = 256
rng = np.random.default_rng(11)


def noise(sigma, seed):
    r = np.random.default_rng(seed).random((S, S))
    n = nd.gaussian_filter(r, sigma, mode="wrap")
    return (n - n.mean()) / (n.std() + 1e-6)


def levels(n, cols, cuts):
    out = np.zeros((S, S, 3), np.uint8)
    idx = np.digitize(n, cuts)
    for i, c in enumerate(cols):
        out[idx == i] = c
    return out


def pebbles(img, count, light, mid, dark, seed, size=(1, 3)):
    r = np.random.default_rng(seed)
    for _ in range(count):
        x, y = r.integers(0, S, 2)
        w = r.integers(size[0], size[1] + 1)
        h = max(1, w - r.integers(0, 2))
        for dy in range(h):
            for dx in range(w):
                img[(y + dy) % S, (x + dx) % S] = mid
        for dx in range(w):
            img[y % S, (x + dx) % S] = light
            img[(y + h) % S, (x + dx) % S] = dark
    return img


def base(cols, cuts, seed, s1=6, s2=1.2, w2=0.35):
    n = noise(s1, seed) + w2 * noise(s2, seed + 1)
    return levels(n, cols, cuts)


tiles = []
# 0 đất đường
t = base([(147, 106, 68), (152, 116, 86), (167, 130, 87), (167, 130, 87), (190, 156, 116)], [-1.3, -0.6, 0.6, 1.4], 1)
tiles.append(pebbles(t, 160, (190, 156, 116), (140, 125, 106), (129, 96, 67), 2))
# 1 cát
t = base([(190, 156, 116), (218, 191, 147), (218, 191, 147), (221, 187, 114), (218, 204, 178)], [-1.2, -0.3, 0.7, 1.4], 3)
tiles.append(pebbles(t, 60, (248, 234, 181), (218, 204, 178), (190, 156, 116), 4, (1, 2)))
# 2 đá núi
t = base([(82, 80, 78), (105, 94, 76), (111, 111, 108), (139, 137, 131), (170, 162, 145)], [-1.3, -0.5, 0.4, 1.2], 5, 5, 1.0, 0.5)
cr = np.abs(noise(3, 51)) < 0.06
t[cr] = (59, 52, 47)
tiles.append(pebbles(t, 120, (170, 162, 145), (139, 137, 131), (82, 80, 78), 6, (2, 4)))
# 3 tro
t = base([(34, 29, 46), (49, 40, 64), (62, 55, 76), (84, 67, 86), (113, 104, 129)], [-1.3, -0.4, 0.6, 1.5], 7)
emb = np.random.default_rng(8).random((S, S)) > 0.9985
t[emb] = (184, 98, 225)
tiles.append(pebbles(t, 80, (113, 104, 129), (84, 67, 86), (34, 29, 46), 9))
# 4 bùn đầm
t = base([(46, 71, 51), (61, 92, 57), (77, 111, 59), (90, 69, 53), (105, 94, 76)], [-1.1, -0.2, 0.6, 1.3], 10, 7, 1.4, 0.45)
tiles.append(pebbles(t, 70, (125, 141, 93), (77, 111, 59), (46, 71, 51), 12, (1, 2)))
# 5 đá lát (ô 16x12 lệch hàng)
t = np.zeros((S, S, 3), np.uint8)
n = noise(1.0, 13)
for y in range(S):
    for x in range(S):
        row = y // 12
        xo = (x + (8 if row % 2 else 0)) % 16
        yo = y % 12
        if xo == 0 or yo == 0:
            t[y, x] = (82, 80, 78)
        elif yo == 1 or xo == 1:
            t[y, x] = (170, 162, 145)
        else:
            t[y, x] = (139, 137, 131) if n[y, x] < 0.4 else (140, 125, 106)
tiles.append(t)
# 6 tuyết
t = base([(163, 150, 178), (218, 204, 178), (248, 234, 181), (248, 234, 181), (230, 195, 243)], [-1.4, -0.6, 0.8, 1.8], 14)
tiles.append(pebbles(t, 50, (248, 234, 181), (170, 162, 145), (113, 104, 129), 15))
# 7 đất cháy (chiến trường)
t = base([(59, 52, 47), (90, 69, 53), (109, 77, 53), (129, 96, 67), (140, 125, 106)], [-1.2, -0.4, 0.5, 1.3], 16)
tiles.append(pebbles(t, 120, (152, 116, 86), (105, 94, 76), (38, 23, 17), 17))
# 8 đá đen
t = base([(1, 1, 2), (34, 29, 46), (59, 52, 47), (82, 80, 78), (111, 111, 108)], [-1.2, -0.3, 0.6, 1.4], 18, 4, 1.0, 0.5)
tiles.append(pebbles(t, 100, (111, 111, 108), (59, 52, 47), (1, 1, 2), 19, (2, 4)))

atlas = np.concatenate(tiles, 0)
os.makedirs(os.path.join(ROOT, "assets/world"), exist_ok=True)
Image.fromarray(atlas).save(os.path.join(ROOT, "assets/world/terrain_atlas.png"))
print(atlas.shape)
