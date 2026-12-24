"""Vẽ ảnh lát mặt đất cho cọ tô trong chế độ xây dựng: cát, sỏi, bùn, lá rụng, tuyết, đất nâu (128x128, nối liền bốn phía)."""
import os
import numpy as np
from PIL import Image

N = 128
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'hd2d', 'ground')
Y, X = np.mgrid[0:N, 0:N]


def noise(rng, cells):
    """Nhiễu mượt lặp lại sau N điểm ảnh, giá trị 0..1."""
    g = rng.random((cells, cells))
    u, v = X / N * cells, Y / N * cells
    i, j = u.astype(int), v.astype(int)
    a, b = u - i, v - j
    a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    p = lambda di, dj: g[(j + dj) % cells, (i + di) % cells]
    return (p(0, 0) * (1 - a) + p(1, 0) * a) * (1 - b) + (p(0, 1) * (1 - a) + p(1, 1) * a) * b


def fbm(rng, cells):
    return noise(rng, cells) * 0.55 + noise(rng, cells * 2) * 0.3 + noise(rng, cells * 4) * 0.15


def ramp(v, colors):
    pal = np.array([[int(c[k:k + 2], 16) for k in (0, 2, 4)] for c in colors], np.uint8)
    return pal[np.clip((v * len(colors)).astype(int), 0, len(colors) - 1)]


def rgb(c):
    return [int(c[k:k + 2], 16) for k in (0, 2, 4)]


def dot(img, x, y, c):
    img[y % N, x % N] = rgb(c)


def spread(rng, n, gap):
    """n điểm rải đều, cách nhau ít nhất gap (tính cả qua mép)."""
    pts = []
    for _ in range(n * 40):
        p = rng.integers(0, N, 2)
        if all(np.hypot(*((p - q + N // 2) % N - N // 2)) >= gap for q in pts):
            pts.append(p)
        if len(pts) == n:
            break
    return pts


def sand(rng):
    base = fbm(rng, 4)
    wave = np.sin((Y / N * 9 + (noise(rng, 3) - 0.5) * 1.6 + (noise(rng, 6) - 0.5) * 0.5) * 2 * np.pi)
    v = 0.5 + (base - 0.5) * 0.5 + wave * 0.13 * (0.4 + noise(rng, 4)) + (rng.random((N, N)) - 0.5) * 0.17
    img = ramp(v, ['a98a58', 'bd9d67', 'cbad76', 'd6bb85', 'e0c894', 'ead6a6'])
    for x, y in spread(rng, 60, 6):
        c = ['8f7348', 'f3e6c0', '9c8f7a'][rng.integers(3)]
        dot(img, x, y, c)
        if rng.random() < 0.35:
            dot(img, x + 1, y, c)
            dot(img, x, y + 1, '8a6d43')
            dot(img, x + 1, y + 1, '8a6d43')
    return img


def pebbles(rng):
    img = ramp(fbm(rng, 8) * 0.6 + rng.random((N, N)) * 0.4, ['3f3a33', '4a443b', '565044'])
    tones = [['5d5a55', '7b7871', '96938b', 'b4b1a8'], ['5f5243', '7f705c', '9b8b73', 'b8a88e'], ['53565a', '6d7175', '878b8e', 'a6a9aa'], ['6b6256', '8f8676', 'aea593', 'cdc5b3'], ['5b4238', '7a5c4d', '957664', 'ad9080']]
    stones = [(p, rng.uniform(3.4, 5.4)) for p in spread(rng, 95, 9.2)] + [(p, rng.uniform(1.7, 3.0)) for p in spread(rng, 420, 4.6)]
    for (cx, cy), r in sorted(stones, key=lambda s: s[1]):
        t = tones[rng.choice(5, p=[.34, .24, .18, .16, .08])]
        a, k = rng.uniform(0, np.pi), rng.uniform(0.68, 0.95)
        m = int(r + 2)
        for dy in range(-m, m + 1):
            for dx in range(-m, m + 1):
                u, v = dx * np.cos(a) + dy * np.sin(a), (-dx * np.sin(a) + dy * np.cos(a)) / k
                d = np.hypot(u, v) / r
                if d > 1.0:
                    if d < 1.0 + 1.1 / r and dy > 0:
                        dot(img, cx + dx, cy + dy, '2f2b26')
                    continue
                lit = -(dx * 0.55 + dy * 0.85) / r + (rng.random() - 0.5) * 0.22
                dot(img, cx + dx, cy + dy, t[3] if lit > 0.52 else t[2] if lit > 0.02 else t[1] if lit > -0.52 else t[0])
    return img


def mud(rng):
    v = fbm(rng, 4) * 0.8 + noise(rng, 16) * 0.2
    img = ramp((v - 0.2) * 1.55 + (rng.random((N, N)) - 0.5) * 0.1, ['33251a', '3f2e20', '4b3828', '594330', '664e38'])
    pool = fbm(rng, 4)
    low = pool < 0.37
    img[low] = ramp((0.37 - pool) * 5 + noise(rng, 16) * 0.3, ['3a3227', '3d3a33', '46463f'])[low]
    rim = low & ~np.roll(low, 1, 0)
    img[rim] = rgb('241a12')
    img[low & ~np.roll(low, -1, 0)] = rgb('7d6a52')
    glint = low & (noise(rng, 16) > 0.72) & (Y % 3 == 0)
    img[glint] = rgb('79818a')
    for x, y in spread(rng, 55, 8):
        if not low[y, x]:
            dot(img, x, y, '7d6248')
            dot(img, x, y + 1, '291d14')
    return img


LEAF = [
    ['...oo', '.ohlo', 'ohvlo', 'olvmo', '.omo.', 'o....'],
    ['..oo...', '.ohlo..', 'ohlvmo.', '.olvmmo', '..ommo.', '...oo.b'],
    ['o.o.o', 'olhlo', '.lvm.', 'omvmo', '..v..'],
    ['.oooo.', 'ohllmo', '.ovvvb', '..ooo.'],
]


def leaves(rng):
    img = ramp(fbm(rng, 6) * 0.75 + rng.random((N, N)) * 0.25, ['33281c', '3f3222', '4a3b28', '56462f'])
    pals = [('432a19', '6d4425', '94602f', 'b5843f'), ('47341b', '78592c', 'a07d3b', 'c0a056'), ('3c2418', '633a26', '835038', 'a36d4c'), ('3a3a1c', '5c6128', '7d8436', 'a2a64e'), ('43241c', '6d3a2a', '8f5038', 'ac6c4a')]
    for x, y in spread(rng, 520, 3.9):
        s = np.array([list(r.ljust(8, '.')) for r in LEAF[rng.integers(len(LEAF))]])
        s = np.rot90(s, rng.integers(4))
        if rng.random() < 0.5:
            s = s[:, ::-1]
        o, d, m, h = pals[rng.choice(5, p=[.3, .22, .26, .12, .1])]
        c = {'o': o, 'm': d, 'v': o, 'l': m, 'h': h, 'b': '2b1c12'}
        for j in range(s.shape[0]):
            for i in range(s.shape[1]):
                if s[j, i] != '.':
                    dot(img, x + i, y + j, c[s[j, i]])
    for x, y in spread(rng, 14, 22):
        for k in range(rng.integers(5, 10)):
            dot(img, x + k, y + k // 3, '6d5236')
            dot(img, x + k, y + k // 3 + 1, '2b1c12')
    return img


def snow(rng):
    drift = np.sin((Y / N * 3 + X / N + (noise(rng, 4) - 0.5) * 1.2) * 2 * np.pi)
    v = 0.62 + (fbm(rng, 4) - 0.5) * 0.75 + drift * 0.12 + (rng.random((N, N)) - 0.5) * 0.08
    img = ramp(v, ['9fb2c9', 'b4c5d8', 'c8d6e4', 'd9e4ed', 'e7eef3', 'f3f7f9'])
    for x, y in spread(rng, 45, 9):
        dot(img, x, y, 'ffffff')
    for x, y in spread(rng, 9, 24):
        for dx, h in ((0, 3), (2, 4), (4, 2)):
            for k in range(h):
                dot(img, x + dx, y - k, '6f7f52' if k else '55643f')
        for dx in range(-1, 6):
            dot(img, x + dx, y + 1, '9fb2c9')
    return img


def dirt(rng):
    """Mặt đường đất nện: mảng đất đậm nhạt mềm, vài hòn đất nhỏ, không có sỏi xám."""
    v = fbm(rng, 3) * 0.75 + noise(rng, 16) * 0.25
    img = ramp((v - 0.24) * 1.75 + (rng.random((N, N)) - 0.5) * 0.12, ['6b4c31', '7a5839', '876342', '936e4a', '9e7953', 'aa865e'])
    for x, y in spread(rng, 46, 10):
        w = 2 + int(rng.integers(3))
        for dx in range(w):
            dot(img, x + dx, y, 'b8966c')
            dot(img, x + dx, y + 1, 'a07b55')
            dot(img, x + dx, y + 2, '5d412a')
    return img


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for i, f in enumerate((sand, pebbles, mud, leaves, snow, dirt)):
        Image.fromarray(f(np.random.default_rng(40 + i)).astype(np.uint8)).save(os.path.join(OUT, f.__name__ + '.png'))
