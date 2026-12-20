"""Octopath-style pause menu art (v1.03l): parchment panel, tab banners, gold filigree
corners, pointing-glove cursor, coin and hourglass icons. Writes assets/ui/menu/*.png"""
import math
import random
from PIL import Image, ImageDraw, ImageFilter

OUT = "assets/ui/menu/"
R = random.Random(3)
GOLD = (214, 178, 104)
GOLD_L = (246, 222, 156)
GOLD_D = (126, 92, 44)
INK = (64, 40, 22)


def cl(c):
    return tuple(max(0, min(255, int(v))) for v in c)


def parchment(w, h, name):
    im = Image.new("RGBA", (w, h))
    px = im.load()
    # low-frequency stains via blurred noise
    n = Image.new("L", (w // 6 + 1, h // 6 + 1))
    npx = n.load()
    for y in range(n.height):
        for x in range(n.width):
            npx[x, y] = R.randint(0, 255)
    n = n.resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(4))
    npx = n.load()
    for y in range(h):
        for x in range(w):
            t = npx[x, y] / 255.0
            base = (232 - 30 * t, 208 - 34 * t, 160 - 40 * t)
            # darker burnt edges
            e = min(x, y, w - 1 - x, h - 1 - y)
            if e < 10:
                k = (10 - e) / 10.0
                base = (base[0] - 70 * k * k, base[1] - 70 * k * k, base[2] - 60 * k * k)
            g = R.randint(-6, 6)
            px[x, y] = cl((base[0] + g, base[1] + g, base[2] + g)) + (255,)
    # fibres and specks
    for _ in range(w * h // 90):
        x, y = R.randrange(w), R.randrange(h)
        c = px[x, y]
        px[x, y] = cl((c[0] - 22, c[1] - 24, c[2] - 22)) + (255,)
    # ragged alpha at the very edge
    for x in range(w):
        for y in (0, h - 1):
            if R.random() < 0.35:
                px[x, y] = (0, 0, 0, 0)
    for y in range(h):
        for x in (0, w - 1):
            if R.random() < 0.35:
                px[x, y] = (0, 0, 0, 0)
    im.save(OUT + name)


def tab(sel, name):
    """Dark lacquered banner with a gold rim; right end cut like a ribbon."""
    w, h = 120, 17
    im = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(im)
    top = (70, 52, 36) if sel else (30, 26, 24)
    bot = (40, 28, 18) if sel else (14, 12, 12)
    for y in range(h):
        t = y / (h - 1)
        c = cl((top[0] + (bot[0] - top[0]) * t, top[1] + (bot[1] - top[1]) * t, top[2] + (bot[2] - top[2]) * t))
        a = 235 if sel else 205
        d.line([(0, y), (w - 8, y)], fill=c + (a,))
    # ribbon notch on the right
    d.polygon([(w - 9, 0), (w - 1, 0), (w - 6, h // 2), (w - 1, h - 1), (w - 9, h - 1)], fill=cl(bot) + (225,))
    rim = GOLD if sel else (120, 98, 62)
    d.line([(0, 0), (w - 2, 0)], fill=rim + (255,))
    d.line([(0, h - 1), (w - 2, h - 1)], fill=GOLD_D + (255,))
    if sel:
        d.line([(0, 1), (w - 10, 1)], fill=GOLD_L + (120,))
        # warm glow from the left
        for x in range(40):
            for y in range(2, h - 2):
                c = im.getpixel((x, y))
                k = (40 - x) / 40.0 * 0.25
                im.putpixel((x, y), cl((c[0] + 90 * k, c[1] + 70 * k, c[2] + 30 * k)) + (c[3],))
    im.save(OUT + name)


def corner():
    """Gold filigree corner (top-left orientation), 18x18."""
    im = Image.new("RGBA", (18, 18))
    d = ImageDraw.Draw(im)
    d.line([(0, 0), (17, 0)], fill=GOLD + (255,))
    d.line([(0, 0), (0, 17)], fill=GOLD + (255,))
    d.line([(2, 2), (12, 2)], fill=GOLD_D + (255,))
    d.line([(2, 2), (2, 12)], fill=GOLD_D + (255,))
    d.arc([3, 3, 13, 13], 180, 270, fill=GOLD_L + (255,))
    d.arc([5, 5, 11, 11], 90, 360, fill=GOLD + (255,))
    d.ellipse([2, 2, 5, 5], fill=GOLD_L + (255,))
    d.point([(7, 8), (8, 7)], fill=GOLD_L + (255,))
    d.line([(13, 1), (16, 4)], fill=GOLD + (255,))
    d.line([(1, 13), (4, 16)], fill=GOLD + (255,))
    im.save(OUT + "corner.png")


def hand():
    """Pointing white glove cursor (Octopath style), 15x10, pointing right."""
    im = Image.new("RGBA", (15, 10))
    px = im.load()
    rows = [
        "...............",
        ".......#######.",
        "..#####WWWWWWW#",
        ".#WWWWW#######.",
        "#WWWWWWWWW#....",
        "#WWWWWWWW#.....",
        "#WWWWWWWWW#....",
        ".#WWWWWWW#.....",
        "..#######......",
        "...............",
    ]
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch == "#":
                px[x, y] = (40, 30, 26, 255)
            elif ch == "W":
                px[x, y] = (246, 240, 226, 255) if y < 5 else (214, 206, 190, 255)
    im.save(OUT + "hand.png")


def coin():
    im = Image.new("RGBA", (9, 9))
    d = ImageDraw.Draw(im)
    d.ellipse([0, 0, 8, 8], fill=GOLD_D + (255,))
    d.ellipse([1, 0, 7, 7], fill=GOLD + (255,))
    d.ellipse([2, 1, 5, 4], fill=GOLD_L + (255,))
    d.line([(4, 2), (4, 6)], fill=GOLD_D + (255,))
    im.save(OUT + "coin.png")


def hourglass():
    im = Image.new("RGBA", (7, 9))
    d = ImageDraw.Draw(im)
    d.line([(0, 0), (6, 0)], fill=GOLD + (255,))
    d.line([(0, 8), (6, 8)], fill=GOLD + (255,))
    d.polygon([(1, 1), (5, 1), (3, 4)], fill=(236, 218, 170, 255))
    d.polygon([(3, 4), (1, 7), (5, 7)], fill=(196, 160, 96, 255))
    d.line([(1, 1), (3, 4), (1, 7)], fill=GOLD_D + (255,))
    d.line([(5, 1), (3, 4), (5, 7)], fill=GOLD_D + (255,))
    im.save(OUT + "hourglass.png")


def pin():
    """Map pin for the player's position."""
    im = Image.new("RGBA", (9, 13))
    d = ImageDraw.Draw(im)
    d.ellipse([0, 0, 8, 8], fill=(150, 26, 26, 255), outline=(60, 10, 10, 255))
    d.ellipse([2, 2, 4, 4], fill=(250, 200, 180, 255))
    d.polygon([(2, 7), (6, 7), (4, 12)], fill=(120, 20, 20, 255))
    im.save(OUT + "pin.png")


parchment(232, 216, "parchment.png")
tab(False, "tab.png")
tab(True, "tab_sel.png")
corner()
hand()
coin()
hourglass()
pin()
print("ok")
