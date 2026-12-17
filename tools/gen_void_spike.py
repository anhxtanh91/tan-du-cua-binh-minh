"""Cột Hư Không (Malakor pha 2): chùm pha lê hư không trồi lên từ mặt đất, pixel art vẽ tay bằng đa giác
ở đúng độ phân giải gốc (không khử răng cưa). 8 frame: trồi lên -> vươn cao -> đứng -> nứt -> vỡ vụn.
Xuất assets/fx/void_spike/fNN.png (48x60, chân cụm ở (24,52))."""
import math, random
from PIL import Image, ImageDraw

W, H, BX, BY = 48, 60, 24, 52
OUT = (14, 5, 24, 255)
DARK = (44, 16, 74, 255)
MID = (98, 50, 170, 255)
LIGHT = (168, 118, 240, 255)
HI = (236, 214, 255, 255)
GLOW = (150, 90, 230, 110)

# (x chân, độ cao, nửa bề ngang, nghiêng)  — sắp xếp từ sau ra trước
CRYSTALS = [(-9, 26, 4, -0.28), (8, 30, 4, 0.22), (0, 44, 6, 0.02), (-14, 16, 3, -0.5), (14, 18, 3, 0.45), (-4, 20, 4, -0.12), (5, 14, 3, 0.15)]
HF = [0.25, 0.65, 1.08, 1.0, 1.0, 0.92, 0.55, 0.2]
FRAMES = len(HF)


def crystal(d, x0, h, w, lean, k, crack):
    hh = h * k
    if hh < 2:
        return
    bx, by = BX + x0, BY + (abs(x0) * 0.12)
    tip = (bx + math.sin(lean) * hh, by - math.cos(lean) * hh)
    sh = (bx + math.sin(lean) * hh * 0.72, by - math.cos(lean) * hh * 0.72)
    l, r = (bx - w, by), (bx + w, by)
    ml, mr = (sh[0] - w * 0.75, sh[1]), (sh[0] + w * 0.75, sh[1])
    ridge_b = (bx + w * 0.2, by)
    poly = [l, ml, tip, mr, r]
    d.polygon(poly, fill=DARK, outline=OUT)
    # mặt phải sáng
    d.polygon([ridge_b, (sh[0] + w * 0.1, sh[1]), tip, mr, r], fill=MID)
    # sống pha lê sáng + đỉnh trắng
    d.line([ridge_b, (sh[0] + w * 0.1, sh[1]), tip], fill=LIGHT)
    d.line([tip, (tip[0] + (sh[0] - tip[0]) * 0.4 + 0.5, tip[1] + (sh[1] - tip[1]) * 0.4)], fill=HI)
    # vạch phản chiếu ngắn trên mặt tối
    d.line([(bx - w * 0.5, by - 2), (ml[0] + w * 0.2, ml[1] + 3)], fill=MID)
    d.polygon(poly, outline=OUT)
    if crack:
        rnd = random.Random(int(x0 * 7 + h))
        y = by - hh * rnd.uniform(0.3, 0.6)
        x = bx + math.sin(lean) * (by - y) - w * 0.5
        d.line([(x, y), (x + w * 0.5, y - 2), (x + w, y + 1)], fill=OUT)


for f in range(FRAMES):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    # vết nứt tối dưới chân
    g = ImageDraw.Draw(im)
    g.ellipse([BX - 17, BY - 5, BX + 17, BY + 5], fill=(10, 2, 16, 200))
    g.ellipse([BX - 12, BY - 3, BX + 12, BY + 3], fill=(40, 10, 60, 220))
    # quầng sáng 1px quanh cụm ở các frame đang bùng
    if 1 <= f <= 4:
        gl = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        gd = ImageDraw.Draw(gl)
        for c in CRYSTALS:
            k = HF[f]
            x0, h, w, lean = c
            hh = h * k + 2
            bx, by = BX + x0, BY
            tip = (bx + math.sin(lean) * hh, by - math.cos(lean) * hh)
            gd.polygon([(bx - w - 2, by), tip, (bx + w + 2, by)], fill=GLOW)
        im.alpha_composite(gl)
    d = ImageDraw.Draw(im)
    for i, c in enumerate(CRYSTALS):
        k = HF[f] * (1.0 if f > 1 or i < 3 else 0.6)
        crystal(d, *c, k, crack=f >= 5)
    # đá vụn + đốm sáng
    rnd = random.Random(f)
    if f >= 1:
        for _ in range(6 if f < 6 else 10):
            x = BX + rnd.randint(-18, 18)
            y = BY - rnd.randint(0, 6 + (f >= 6) * 20)
            d.point((x, y), fill=OUT if rnd.random() < 0.5 else MID)
    if 2 <= f <= 4:
        for _ in range(4):
            x = BX + rnd.randint(-14, 14)
            y = BY - rnd.randint(10, 46)
            if im.getpixel((x, y))[3] == 0:
                d.point((x, y), fill=HI)
    im.save(f'assets/fx/void_spike/f{f + 1:02d}.png')
