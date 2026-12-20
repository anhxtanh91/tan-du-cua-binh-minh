"""House sparrow sprite sheet, 32x32 frames facing right (v1.03j).
Frames: 0 sit, 1 peck, 2 look back, 3 flap up, 4 flap mid, 5 flap down, 6 glide.
Writes assets/hd2d/notice/sparrow.png (224x32)."""
import math
from PIL import Image, ImageDraw

OUT = "assets/hd2d/notice/sparrow.png"
# palette of a male house sparrow
OUTL = (38, 26, 20)
BACK = (132, 86, 50)      # chestnut mantle
BACK_L = (170, 118, 70)
STREAK = (52, 34, 24)     # black streaks on back
BUFF = (204, 176, 128)    # buff edges
CROWN = (128, 126, 124)   # grey crown
NAPE = (140, 84, 48)      # chestnut nape stripe
CHEEK = (222, 220, 210)
BIB = (30, 26, 26)
BELLY = (196, 194, 186)
BELLY_D = (160, 158, 150)
WINGBAR = (236, 232, 216)
PRIM = (70, 52, 40)
PRIM_L = (112, 86, 64)
TAIL = (84, 62, 46)
BEAK = (54, 50, 52)
BEAK_L = (96, 92, 96)
LEG = (190, 150, 130)
EYE = (12, 10, 10)


def ell(d, cx, cy, rx, ry, col):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=col)


def outline(im):
    px = im.load()
    w, h = im.size
    add = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    X, Y = x + dx, y + dy
                    if 0 <= X < w and 0 <= Y < h and px[X, Y][3] > 0 and px[X, Y][:3] != OUTL:
                        add.append((x, y))
                        break
    for x, y in add:
        px[x, y] = OUTL + (255,)


def body(d, px, flying=False):
    # tail (behind)
    if flying:
        d.polygon([(4, 15), (10, 14), (10, 18), (3, 18)], fill=TAIL + (255,))
    else:
        d.polygon([(1, 25), (10, 18), (12, 21), (4, 27)], fill=TAIL + (255,))
        d.line([(3, 25), (10, 20)], fill=PRIM_L + (255,))
        d.line([(2, 26), (4, 27)], fill=BUFF + (255,))
    # body: belly + back
    ell(d, 15, 18, 8, 6, BELLY + (255,))
    ell(d, 13, 16, 7, 4, BACK + (255,))
    # belly shading
    for x in range(9, 22):
        for y in range(20, 25):
            if px[x, y][3] and px[x, y][:3] == BELLY and y >= 22:
                px[x, y] = BELLY_D + (255,)
    # back streaks
    for (x, y) in [(9, 15), (10, 16), (12, 14), (13, 15), (15, 14), (16, 15), (11, 17), (14, 16)]:
        px[x, y] = STREAK + (255,)
    for (x, y) in [(10, 15), (13, 14), (16, 14)]:
        px[x, y] = BACK_L + (255,)


def folded_wing(d, px):
    # closed wing on the side: coverts chestnut, white bar, dark primaries with buff edges
    d.polygon([(9, 17), (18, 16), (19, 19), (14, 22), (6, 21)], fill=BACK + (255,))
    d.line([(10, 18), (17, 17)], fill=WINGBAR + (255,))
    d.polygon([(6, 20), (14, 20), (13, 22), (5, 22)], fill=PRIM + (255,))
    for x in range(6, 14, 2):
        px[x, 21] = PRIM_L + (255,)
    for (x, y) in [(12, 19), (15, 19), (17, 18)]:
        px[x, y] = BUFF + (255,)


def head(d, px, hx, hy, look_back=False, peck=False):
    if peck:
        hy += 6
        hx += 3
    ell(d, hx, hy, 4, 4, CROWN + (255,))
    sgn = -1 if look_back else 1
    # chestnut stripe behind eye down the nape
    for i in range(4):
        px[hx - sgn * (1 + i), hy - 1 + (i // 2)] = NAPE + (255,)
    # white cheek
    ell(d, hx + sgn * 1, hy + 2, 2, 1, CHEEK + (255,))
    # black bib under the beak
    d.polygon([(hx + sgn * 1, hy + 3), (hx + sgn * 4, hy + 3), (hx + sgn * 2, hy + 6)], fill=BIB + (255,))
    # eye with a white glint
    px[hx + sgn * 2, hy - 1] = EYE + (255,)
    px[hx + sgn * 2, hy] = EYE + (255,)
    # thick conical beak
    bx = hx + sgn * 4
    px[bx, hy] = BEAK + (255,)
    px[bx, hy + 1] = BEAK + (255,)
    px[bx + sgn, hy + (1 if peck else 0)] = BEAK_L + (255,)
    px[bx + sgn * 2, hy + (2 if peck else 1)] = BEAK + (255,)


def legs(px):
    for x in (14, 17):
        px[x, 24] = LEG + (255,)
        px[x, 25] = LEG + (255,)
        px[x + 1, 25] = LEG + (255,)
        px[x - 1, 25] = LEG + (255,)


def wing_open(d, px, phase):
    """Spread wing drawn as a fan of feathers from the shoulder (side view)."""
    root = (13, 15)
    if phase == "up":
        tips = [(9, 4), (11, 2), (13, 1), (15, 1), (17, 2), (19, 3), (20, 6), (19, 9)]
    elif phase == "mid":
        tips = [(6, 9), (9, 8), (12, 7), (15, 7), (18, 7), (21, 8), (24, 9), (25, 11)]
    elif phase == "down":
        root = (13, 18)
        tips = [(8, 26), (10, 28), (12, 29), (14, 30), (16, 29), (18, 28), (19, 26), (19, 23)]
    else:  # glide: long flat wing
        tips = [(4, 12), (8, 11), (12, 10), (16, 10), (20, 10), (24, 11), (27, 12), (28, 14)]
    # feather fill
    d.polygon([root] + tips, fill=PRIM + (255,))
    # individual flight feathers: light edge line on every other feather
    for i, t in enumerate(tips):
        if i % 2 == 0:
            d.line([root, t], fill=PRIM_L + (255,))
    for t in tips:
        px[t[0], t[1]] = BUFF + (255,)
    # chestnut coverts + white wing bar near the shoulder
    mid = tips[len(tips) // 2]
    cx = (root[0] * 2 + mid[0]) / 3
    cy = (root[1] * 2 + mid[1]) / 3
    ell(d, int(cx), int(cy), 3, 2, BACK + (255,))
    bx = (root[0] + mid[0]) / 2
    by = (root[1] + mid[1]) / 2
    d.line([(int(bx) - 3, int(by)), (int(bx) + 3, int(by))] if phase in ("mid", "glide") else [(int(bx), int(by) - 2), (int(bx) + 1, int(by) + 2)], fill=WINGBAR + (255,))


def frame(kind):
    im = Image.new("RGBA", (32, 32))
    d = ImageDraw.Draw(im)
    px = im.load()
    if kind in ("sit", "peck", "look"):
        body(d, px)
        folded_wing(d, px)
        legs(px)
        head(d, px, 19 if kind == "look" else 21, 12, look_back=(kind == "look"), peck=(kind == "peck"))
    else:
        if kind in ("down", "mid", "glide"):
            body(d, px, flying=True)
            head(d, px, 22, 13)
            wing_open(d, px, kind)
        else:
            wing_open(d, px, kind)
            body(d, px, flying=True)
            head(d, px, 22, 13)
        # tucked feet
        px[15, 24] = LEG + (255,)
        px[16, 24] = LEG + (255,)
    outline(im)
    return im


kinds = ["sit", "peck", "look", "up", "mid", "down", "glide"]
sheet = Image.new("RGBA", (32 * len(kinds), 32))
for i, k in enumerate(kinds):
    sheet.paste(frame(k), (i * 32, 0))
sheet.save(OUT)
print("ok", sheet.size)
