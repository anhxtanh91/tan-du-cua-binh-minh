"""Pixel-art textures for the Peacehaven village well (v1.03i).
Writes assets/hd2d/well/*.png. Run: python3 tools/gen_village_well.py"""
import random
from PIL import Image

OUT = "assets/hd2d/well/"
rnd = random.Random(11)


def clamp(c):
    return tuple(max(0, min(255, int(v))) for v in c)


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(len(a)))


def stone_courses(w, h, rows, base_cols, moss_rows=0, name="", seed=0):
    """Rounded fieldstones in staggered courses, dark mortar, top-left light."""
    r = random.Random(seed)
    im = Image.new("RGB", (w, h), (46, 42, 40))
    px = im.load()
    rh = h // rows
    palette = [(132, 124, 112), (118, 112, 104), (142, 132, 116), (108, 104, 100), (126, 118, 102), (150, 140, 124)]
    for ri in range(rows):
        y0 = ri * rh
        x = -r.randint(0, 6) if ri % 2 else 0
        while x < w:
            sw = r.randint(base_cols - 3, base_cols + 4)
            col = r.choice(palette)
            for yy in range(1, rh - 1):
                for xx in range(1, sw - 1):
                    X = (x + xx) % w
                    Y = y0 + yy
                    # rounded corners
                    cx = min(xx - 1, sw - 2 - xx)
                    cy = min(yy - 1, rh - 2 - yy)
                    if cx + cy < 1:
                        continue
                    c = col
                    if yy == 1 or xx == 1:
                        c = mix(c, (200, 192, 176), 0.35)
                    elif yy == rh - 2 or xx == sw - 2:
                        c = mix(c, (40, 36, 34), 0.45)
                    n = r.randint(-9, 9)
                    c = (c[0] + n, c[1] + n, c[2] + n)
                    if r.random() < 0.04:
                        c = mix(c, (70, 66, 62), 0.6)
                    if ri >= rows - moss_rows and r.random() < 0.18 + 0.25 * (yy / rh):
                        c = mix(c, (74, 104, 46), 0.75)
                    px[X, Y] = clamp(c)
            x += sw
    # moss dripping into mortar on bottom courses
    for _ in range(w * moss_rows // 2):
        X = r.randrange(w)
        Y = h - 1 - r.randrange(max(1, rh * moss_rows))
        px[X, Y] = clamp(mix(px[X, Y], (82, 116, 50), 0.8))
    im.save(OUT + name)


def coping():
    """Flat dressed capstone: lighter top, chisel marks."""
    w, h = 24, 12
    im = Image.new("RGB", (w, h))
    px = im.load()
    for y in range(h):
        for x in range(w):
            c = (156, 148, 134)
            if y == 0 or x == 0:
                c = (190, 182, 166)
            if y == h - 1 or x == w - 1:
                c = (84, 78, 72)
            n = rnd.randint(-8, 8)
            c = (c[0] + n, c[1] + n, c[2] + n)
            if (x + y * 3) % 7 == 0 and 0 < y < h - 1:
                c = mix(c, (120, 114, 104), 0.5)
            px[x, y] = clamp(c)
    for _ in range(5):
        x, y = rnd.randrange(2, w - 2), rnd.randrange(2, h - 2)
        px[x, y] = (96, 124, 60)
    im.save(OUT + "coping.png")


def shingles():
    """Weathered wooden shingles, staggered rows, moss specks; texture v=0 is the ridge."""
    w, h = 48, 48
    im = Image.new("RGB", (w, h))
    px = im.load()
    rows = 6
    rh = h // rows
    for ri in range(rows):
        off = (ri % 2) * 4
        x = -off
        while x < w:
            sw = rnd.randint(6, 9)
            base = rnd.choice([(112, 84, 62), (100, 76, 58), (122, 92, 66), (92, 72, 56)])
            for yy in range(rh):
                for xx in range(sw):
                    X = (x + xx) % w
                    Y = ri * rh + yy
                    c = base
                    if xx == 0:
                        c = (44, 32, 26)
                    elif yy >= rh - 2:
                        c = mix(base, (48, 36, 28), 0.7 if yy == rh - 1 else 0.35)
                    elif xx == 1:
                        c = mix(base, (170, 140, 104), 0.3)
                    if (xx * 5 + yy) % 6 == 0:
                        c = mix(c, (80, 60, 46), 0.3)
                    n = rnd.randint(-6, 6)
                    c = (c[0] + n, c[1] + n, c[2] + n)
                    if rnd.random() < 0.05:
                        c = mix(c, (90, 112, 58), 0.7)
                    px[X, Y] = clamp(c)
            x += sw
    im.save(OUT + "shingles.png")


def timber():
    w, h = 16, 64
    im = Image.new("RGB", (w, h))
    px = im.load()
    for x in range(w):
        line = rnd.random() < 0.3
        for y in range(h):
            c = (98, 70, 48)
            if line:
                c = (74, 52, 36)
            if x == 0:
                c = (56, 40, 28)
            if x == w - 1:
                c = (130, 98, 70)
            n = rnd.randint(-5, 5)
            px[x, y] = clamp((c[0] + n, c[1] + n, c[2] + n))
    for _ in range(3):  # knots
        kx, ky = rnd.randrange(3, w - 3), rnd.randrange(4, h - 4)
        for dy in range(-2, 3):
            for dx in range(-1, 2):
                px[kx + dx, ky + dy] = (56, 38, 26) if abs(dx) + abs(dy) < 2 else (82, 58, 40)
    im.save(OUT + "timber.png")


def bucket():
    """Bucket staves with two iron hoops; wraps around a cylinder."""
    w, h = 48, 16
    im = Image.new("RGB", (w, h))
    px = im.load()
    for x in range(w):
        st = x // 4
        base = [(136, 98, 62), (124, 88, 56), (146, 106, 68)][st % 3]
        for y in range(h):
            c = base
            if x % 4 == 0:
                c = (70, 48, 32)
            if y in (2, 3, 11, 12):
                c = (64, 66, 72) if y in (2, 11) else (40, 40, 46)
                if x % 6 == 0:
                    c = (110, 112, 118)
            n = rnd.randint(-5, 5)
            px[x, y] = clamp((c[0] + n, c[1] + n, c[2] + n))
    im.save(OUT + "bucket.png")


def rope():
    w, h = 16, 16
    im = Image.new("RGB", (w, h))
    px = im.load()
    for y in range(h):
        for x in range(w):
            t = (x + y * 2) % 6
            c = (196, 164, 110) if t < 3 else (146, 116, 72)
            if t == 0:
                c = (220, 190, 136)
            px[x, y] = c
    im.save(OUT + "rope.png")


def water():
    w, h = 32, 32
    im = Image.new("RGB", (w, h))
    px = im.load()
    for y in range(h):
        for x in range(w):
            d = ((x - 16) ** 2 + (y - 16) ** 2) ** 0.5
            c = mix((22, 56, 82), (8, 22, 36), min(1, d / 18))
            if int(d) % 5 == 0 and d < 15:
                c = mix(c, (88, 150, 180), 0.45)
            px[x, y] = clamp(c)
    for _ in range(6):
        x, y = rnd.randrange(8, 24), rnd.randrange(8, 24)
        px[x, y] = (190, 226, 240)
    im.save(OUT + "water.png")


def inner_wall():
    stone_courses(64, 32, 4, 10, 0, "inner.png", seed=5)
    im = Image.open(OUT + "inner.png")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            t = y / im.height  # darker deeper down (v grows downward)
            px[x, y] = clamp(mix(px[x, y], (10, 12, 16), 0.45 + 0.45 * t))
    im.save(OUT + "inner.png")


stone_courses(96, 36, 4, 11, 1, "shaft.png", seed=3)
stone_courses(64, 16, 2, 10, 1, "plinth.png", seed=9)
inner_wall()
coping()
shingles()
timber()
bucket()
rope()
water()
print("ok")
