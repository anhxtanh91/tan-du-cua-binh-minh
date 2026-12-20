"""Burlap grain sacks with the Vance house crest (SQ03 overturned wagon), v1.03k.
Writes assets/hd2d/sacks/{burlap,crest,grain}.png"""
import random
from PIL import Image, ImageDraw

OUT = "assets/hd2d/sacks/"
R = random.Random(5)


def cl(c):
    return tuple(max(0, min(255, int(v))) for v in c)


def burlap():
    W = H = 64
    im = Image.new("RGB", (W, H))
    px = im.load()
    for y in range(H):
        for x in range(W):
            # plain weave: alternating warp/weft highlights in 2px cells
            cell = ((x // 2) + (y // 2)) % 2
            base = (168, 142, 100) if cell else (148, 122, 84)
            if x % 2 == 0 and cell:
                base = (182, 156, 112)
            if y % 2 == 1 and not cell:
                base = (132, 108, 74)
            n = R.randint(-8, 8)
            px[x, y] = cl((base[0] + n, base[1] + n, base[2] + n))
    # slubs (thick threads) and dirt stains
    for _ in range(10):
        y = R.randrange(H)
        x0 = R.randrange(W)
        for i in range(R.randint(6, 14)):
            px[(x0 + i) % W, y] = (190, 166, 122)
    for _ in range(5):
        cx, cy, r = R.randrange(W), R.randrange(H), R.randint(3, 7)
        for y in range(cy - r, cy + r):
            for x in range(cx - r, cx + r):
                if (x - cx) ** 2 + (y - cy) ** 2 < r * r and R.random() < 0.7:
                    c = px[x % W, y % H]
                    px[x % W, y % H] = cl((c[0] * 0.82, c[1] * 0.80, c[2] * 0.78))
    # a darker stitched seam down one side (u=0 edge wraps to the back)
    for y in range(H):
        px[0, y] = (96, 76, 52)
        if y % 4 < 2:
            px[1, y] = (210, 190, 150)
    im.save(OUT + "burlap.png")


def crest():
    """Stencilled Vance crest: solid red shield, wheat sheaf left as bare burlap, worn edges."""
    W = H = 32
    im = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(im)
    ink = (132, 32, 36, 235)
    d.polygon([(4, 3), (27, 3), (27, 16), (15.5, 29), (4, 16)], fill=ink)
    hole = (0, 0, 0, 0)
    # wheat sheaf cut out of the shield
    for sx in (11, 15, 20):
        d.line([(sx, 9), (15, 23)], fill=hole, width=1)
        d.ellipse([sx - 1, 5, sx + 1, 10], fill=hole)
    d.line([(12, 18), (19, 18)], fill=hole, width=2)
    d.line([(6, 5), (25, 5)], fill=(160, 56, 52, 235))
    px = im.load()
    for y in range(H):
        for x in range(W):
            if px[x, y][3]:
                r = R.random()
                if r < 0.12:
                    px[x, y] = (0, 0, 0, 0)              # flaked ink
                elif r < 0.35:
                    px[x, y] = (156, 58, 54, 200)
    im.save(OUT + "crest.png")


def grain():
    W = H = 32
    im = Image.new("RGB", (W, H), (176, 140, 70))
    px = im.load()
    for _ in range(260):
        x, y = R.randrange(W), R.randrange(H)
        c = R.choice([(222, 190, 112), (200, 166, 88), (236, 210, 140), (150, 116, 56)])
        px[x, y] = c
        if x + 1 < W:
            px[x + 1, y] = cl((c[0] * 0.8, c[1] * 0.8, c[2] * 0.8))
    im.save(OUT + "grain.png")


burlap()
crest()
grain()
print("ok")
