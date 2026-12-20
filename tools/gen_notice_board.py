"""Pixel art for the village notice board and the sparrows that perch on it (v1.03i).
Writes assets/hd2d/notice/board_face.png and sparrow.png."""
import random
from PIL import Image, ImageDraw

OUT = "assets/hd2d/notice/"
R = random.Random(21)


def clamp(c):
    return tuple(max(0, min(255, int(v))) for v in c)


def mix(a, b, t):
    return tuple(max(0, min(255, int(a[i] + (b[i] - a[i]) * t))) for i in range(3))


def board_face():
    W, H = 120, 72
    im = Image.new("RGBA", (W, H))
    px = im.load()
    # vertical backing planks
    x = 0
    while x < W:
        pw = R.randint(13, 17)
        base = R.choice([(104, 74, 50), (94, 66, 44), (112, 80, 54)])
        for xx in range(pw):
            for y in range(H):
                c = base
                if xx == 0:
                    c = (52, 36, 24)
                elif xx == 1:
                    c = clamp(mix(base, (150, 116, 82), 0.3))
                if (y * 3 + xx * 7 + x) % 23 == 0:
                    c = mix(c, (70, 48, 32), 0.5)
                n = R.randint(-5, 5)
                if x + xx < W:
                    px[x + xx, y] = clamp((c[0] + n, c[1] + n, c[2] + n) + (255,))
        x += pw
    # nail heads on planks
    for y in (3, H - 4):
        for xx in range(6, W, 15):
            px[xx, y] = (40, 40, 44, 255)
            px[xx, y - 1] = (120, 120, 126, 255)
    d = ImageDraw.Draw(im)

    def paper(x0, y0, w, h, col=(236, 226, 196), torn=False):
        for yy in range(h):
            for xx in range(w):
                if torn and yy == h - 1 and R.random() < 0.5:
                    continue
                c = col
                if yy == 0 or xx == 0:
                    c = mix(col, (255, 250, 232), 0.5)
                if xx == w - 1 or yy == h - 1:
                    c = mix(col, (160, 146, 116), 0.6)
                n = R.randint(-6, 4)
                px[x0 + xx, y0 + yy] = clamp((c[0] + n, c[1] + n, c[2] + n)) + (255,)
        # shadow
        for yy in range(1, h + 1):
            if x0 + w < W:
                Y = min(H - 1, y0 + yy)
                px[x0 + w, Y] = clamp(mix(px[x0 + w, Y][:3], (30, 20, 14), 0.6)) + (255,)
        for xx in range(1, w + 1):
            if y0 + h < H and x0 + xx < W:
                px[x0 + xx, y0 + h] = clamp(mix(px[x0 + xx, y0 + h][:3], (30, 20, 14), 0.6)) + (255,)

    def pin(x, y, col=(186, 40, 36)):
        px[x, y] = col + (255,)
        px[x + 1, y] = mix(col, (0, 0, 0), 0.4) + (255,)
        px[x, y - 1] = mix(col, (255, 255, 255), 0.5) + (255,)

    def lines(x0, y0, w, n, gap=3, col=(70, 56, 48)):
        for i in range(n):
            ln = R.randint(w // 2, w)
            for xx in range(ln):
                if R.random() < 0.85:
                    px[x0 + xx, y0 + i * gap] = col + (255,)

    # 1. "MẤT TÍCH" wanted poster with a face sketch
    paper(6, 6, 26, 34)
    d.rectangle([9, 8, 28, 10], fill=(120, 34, 30))      # red header bar
    for i in range(6):
        px[11 + i * 3, 9] = (236, 220, 200, 255)
    # face sketch
    d.ellipse([13, 13, 24, 26], outline=(64, 50, 44))
    px[16, 18] = px[21, 18] = (64, 50, 44, 255)
    d.line([17, 22, 20, 22], fill=(64, 50, 44))
    d.line([12, 15, 14, 12], fill=(64, 50, 44)); d.line([25, 15, 23, 12], fill=(64, 50, 44))
    lines(9, 30, 18, 3)
    pin(18, 7)
    # 2. tilted note list
    paper(36, 10, 22, 26, (228, 214, 178))
    lines(39, 14, 16, 7)
    pin(46, 11, (60, 90, 160))
    # 3. map scrap with a red X (woods)
    paper(62, 5, 28, 22, (214, 196, 150))
    for i in range(30):
        x = 64 + i * 24 // 30
        y = 18 + int(4 * __import__("math").sin(i / 4.0))
        px[x, y] = (96, 120, 150, 255)          # river
    for (tx, ty) in [(68, 9), (72, 11), (78, 8), (84, 10)]:
        d.polygon([(tx, ty + 4), (tx + 2, ty), (tx + 4, ty + 4)], fill=(70, 100, 60))
    d.line([80, 20, 84, 24], fill=(170, 30, 30)); d.line([84, 20, 80, 24], fill=(170, 30, 30))
    pin(76, 6)
    # 4. small torn notice
    paper(64, 32, 18, 16, (238, 230, 206), torn=True)
    lines(66, 36, 13, 3)
    pin(72, 33, (190, 160, 40))
    # 5. sun-bleached old poster, half torn off
    paper(94, 8, 20, 30, (210, 204, 186))
    for yy in range(20, 38):
        for xx in range(94, 114):
            if yy > 20 + (xx - 94) * 0.8:
                px[xx, yy] = clamp(mix(px[xx, yy][:3], (104, 74, 50), 0.85)) + (255,)
    lines(96, 12, 14, 3, 3, (120, 110, 100))
    pin(103, 9, (60, 60, 64))
    # 6. lower row: reward notice + church schedule
    paper(8, 46, 30, 20, (240, 232, 210))
    d.rectangle([11, 48, 34, 50], fill=(200, 160, 50))
    lines(11, 53, 22, 4)
    pin(22, 47)
    paper(42, 42, 18, 24, (226, 220, 236))
    d.line([50, 45, 50, 51], fill=(170, 130, 40)); d.line([48, 47, 52, 47], fill=(170, 130, 40))  # sun cross
    lines(44, 54, 13, 4)
    pin(50, 43, (60, 90, 160))
    paper(88, 44, 26, 22, (232, 222, 192))
    lines(91, 48, 20, 6)
    pin(100, 45)
    im.save(OUT + "board_face.png")


def sparrow():
    """4 frames, 16x16, facing right: sit, peck, wings up, wings down."""
    BR = (120, 84, 52); DK = (70, 46, 30); LT = (206, 186, 150); BE = (232, 216, 184)
    BK = (30, 24, 22); BEAK = (214, 160, 60); CAP = (96, 62, 40)
    frames = []
    def body(px, peck=False):
        oy = 2 if peck else 0
        # body ellipse
        for y in range(7, 13):
            for x in range(4, 12):
                if ((x - 7.5) / 4.2) ** 2 + ((y - 9.8) / 3.2) ** 2 <= 1:
                    px[x, y] = BR + (255,)
        for y in range(10, 13):
            for x in range(6, 11):
                if ((x - 8.5) / 2.8) ** 2 + ((y - 11) / 1.8) ** 2 <= 1:
                    px[x, y] = BE + (255,)
        # tail
        for i, (x, y) in enumerate([(3, 8), (2, 8), (1, 7), (2, 7), (3, 7)]):
            px[x, y] = DK + (255,)
        # head
        hx, hy = 11, 6 + oy
        for y in range(hy - 2, hy + 2):
            for x in range(hx - 2, hx + 2):
                if (x - hx + 0.5) ** 2 + (y - hy + 0.5) ** 2 <= 4.2:
                    px[x, y] = BR + (255,)
        px[hx - 1, hy - 2] = CAP + (255,); px[hx, hy - 2] = CAP + (255,)
        px[hx, hy - 1] = BK + (255,)           # eye
        px[hx + 1, hy] = LT + (255,)          # cheek
        px[hx + 2, hy] = BEAK + (255,); px[hx + 3, hy + (1 if peck else 0)] = BEAK + (255,)
        # legs
        px[7, 13] = px[9, 13] = (150, 110, 80, 255)
    def wing(im, up):
        d = ImageDraw.Draw(im)
        if up:
            d.polygon([(5, 8), (6, 1), (8, 0), (11, 8)], fill=DK + (255,))
            d.line([(7, 2), (9, 7)], fill=LT + (255,))
            d.line([(6, 3), (7, 7)], fill=BR + (255,))
        else:
            d.polygon([(5, 9), (11, 9), (9, 15), (6, 15)], fill=DK + (255,))
            d.line([(7, 10), (8, 14)], fill=LT + (255,))
    for f in range(4):
        im = Image.new("RGBA", (16, 16))
        p = im.load()
        body(p, peck=(f == 1))
        if f < 2:
            for (x, y) in [(6, 8), (7, 8), (8, 8), (7, 9), (6, 9)]:
                p[x, y] = DK + (255,)          # folded wing
        else:
            wing(im, f == 2)
            p = im.load()
            for x in (7, 9):
                p[x, 13] = (0, 0, 0, 0)        # legs tucked in flight
        frames.append(im)
    sheet = Image.new("RGBA", (64, 16))
    for i, f in enumerate(frames):
        sheet.paste(f, (i * 16, 0))
    sheet.save(OUT + "sparrow.png")


board_face()
# sparrow.png is now drawn by tools/gen_sparrow.py (32px frames); the old 16px sparrow() is kept for reference.
print("ok")
