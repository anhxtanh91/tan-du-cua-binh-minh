"""Sinh sprite boss "Lyra Hóa Quỷ" (Lyra dạng quái vật) cho trận đấu ở Hầm Mộ.

Thân trên lấy từ chân dung lyra_dark (để khớp mặt/áo choàng), thu nhỏ thành pixel art,
phần dưới là khối xúc tu bóng tối uốn lượn, sau lưng mọc gai pha lê Hư Không.
Đầu ra: assets/boss_lyra/idle_0..5.png, cast_0..3.png, slam_0..3.png (112x128, nền trong suốt).

Chạy:  python3 tools/gen_lyra_monster.py
"""
import math
import os
import random

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets/portraits/lyra_dark.png")
OUT = os.path.join(ROOT, "assets/boss_lyra")
W, H = 112, 140
WAIST_Y = 84  # nơi thân trên nối với khối xúc tu
OUTLINE = (14, 8, 20, 255)


def build_torso() -> Image.Image:
    src = Image.open(SRC).convert("RGBA")
    torso = src.crop((0, 0, 427, 456))
    tw = 86
    th = round(456 * tw / 427)
    torso = torso.resize((tw, th), Image.LANCZOS)
    # Da xám tím, áo tối hơn: lệch màu sang Hư Không
    rgb = torso.convert("RGB")
    rgb = ImageEnhance.Color(rgb).enhance(0.85)
    rgb = ImageEnhance.Brightness(rgb).enhance(0.82)
    rgb = ImageEnhance.Contrast(rgb).enhance(1.25)
    px = rgb.load()
    for y in range(rgb.height):
        for x in range(rgb.width):
            r, g, b = px[x, y]
            px[x, y] = (min(255, int(r * 0.95 + 6)), int(g * 0.88), min(255, int(b * 1.0 + 12)))
    a = torso.getchannel("A").point(lambda v: 255 if v > 110 else 0)
    torso = rgb.convert("RGBA")
    # Gấu áo rách tơi tả: cắt răng cưa phần dưới để xúc tu trồi ra
    rnd = random.Random(11)
    ap = a.load()
    for x in range(tw):
        cut = th - 16 + rnd.randint(-5, 5) + (4 if x % 5 < 2 else 0)
        for y in range(max(0, cut), th):
            ap[x, y] = 0
    torso.putalpha(a)
    # Mắt phát sáng (toạ độ mắt trên chân dung ~ (209,60) và (240,60))
    d = ImageDraw.Draw(torso)
    s = tw / 427
    for ex in (209, 240):
        cx, cy = round(ex * s), round(60 * s)
        d.point((cx, cy), fill=(255, 240, 255, 255))
        d.point((cx + 1, cy), fill=(230, 150, 255, 255))
    return torso


def draw_spikes(img: Image.Image, t: float, glow: float) -> None:
    d = ImageDraw.Draw(img)
    rnd = random.Random(7)
    bases = [(40, 40, -2.0), (46, 36, -1.75), (52, 34, -1.5), (70, 38, -1.2), (76, 42, -0.95), (36, 50, -2.4)]
    for bx, by, ang in bases:
        ln = 18 + rnd.randint(0, 12)
        ang += math.sin(t * 2.0 + bx) * 0.04
        tip = (bx + math.cos(ang) * ln, by + math.sin(ang) * ln)
        nrm = (-math.sin(ang) * 3.2, math.cos(ang) * 3.2)
        poly = [(bx + nrm[0], by + nrm[1]), tip, (bx - nrm[0], by - nrm[1])]
        d.polygon(poly, fill=(70, 34, 112, 255), outline=OUTLINE)
        mid = ((bx + tip[0]) / 2, (by + tip[1]) / 2)
        hl = int(170 + 80 * glow)
        d.line([(bx, by), mid], fill=(hl, 110, 255, 255), width=1)


def draw_tentacles(img: Image.Image, t: float, reach: float) -> None:
    d = ImageDraw.Draw(img)
    cx = W / 2
    n = 8
    for i in range(n):
        u = i / (n - 1) - 0.5  # -0.5..0.5
        x0 = cx + u * 40
        y0 = WAIST_Y - 12
        spread = u * (60 + reach * 34)
        pts = []
        steps = 18
        for k in range(steps + 1):
            v = k / steps
            wob = math.sin(t * 3.1 + i * 1.7 + v * 5.0) * (2.5 + v * 4.0)
            x = x0 + spread * v * v + wob
            y = y0 + (H - 4 - y0) * (v ** 0.85) - (abs(u) * 10 * v * v)
            pts.append((x, y))
        for k in range(steps):
            v = k / steps
            wdt = max(1, round((5.0 - 3.8 * v) * (1.0 - abs(u) * 0.4)))
            d.line([pts[k], pts[k + 1]], fill=(34, 14, 48, 255), width=wdt + 2)
        for k in range(steps):
            v = k / steps
            wdt = max(1, round((5.0 - 3.8 * v) * (1.0 - abs(u) * 0.4)))
            col = (66 + int(40 * (1 - v)), 28, 96 + int(30 * (1 - v)), 255)
            d.line([pts[k], pts[k + 1]], fill=col, width=wdt)
        # gân phát sáng dọc xúc tu
        for k in range(0, steps - 4, 3):
            d.point(pts[k], fill=(214, 120, 255, 255))


def draw_shroud(img: Image.Image, t: float) -> None:
    """Vạt áo rách hoá bóng tối buông xuống từ eo, tan dần vào khối xúc tu."""
    d = ImageDraw.Draw(img)
    cx = W / 2
    top = WAIST_Y - 10
    rnd = random.Random(3)
    n = 9
    for k in range(n):
        u = k / (n - 1) - 0.5
        x = cx + u * 40
        ln = 14 + rnd.randint(0, 10) - abs(u) * 8
        sway = math.sin(t * 2.2 + k * 1.3) * 1.6
        steps = 8
        for j in range(steps):
            v0, v1 = j / steps, (j + 1) / steps
            y0, y1 = top + ln * v0, top + ln * v1
            wdt = max(1, round(6 * (1.0 - v1 * 0.7)))
            # vải xanh rêu cũ ở trên, chuyển dần sang bóng tối tím
            c0 = (62, 74, 54)
            c1 = (46, 20, 64)
            col = tuple(int(c0[i] + (c1[i] - c0[i]) * min(1.0, v1 * 1.4)) for i in range(3)) + (255,)
            d.line([(x + sway * v0 + u * 6 * v0, y0), (x + sway * v1 + u * 6 * v1, y1)], fill=col, width=wdt)
    for k in range(6):
        a = t * 1.3 + k * 0.9
        d.point((cx - 15 + k * 6, WAIST_Y + 2 + math.sin(a) * 2), fill=(200, 110, 255, 255))


def outline(img: Image.Image) -> Image.Image:
    a = img.getchannel("A")
    grown = a.filter(ImageFilter.MaxFilter(3))
    base = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ol = Image.new("RGBA", img.size, OUTLINE)
    base.paste(ol, (0, 0), grown)
    base.alpha_composite(img)
    return base


def claw_glow(img: Image.Image, glow: float, orb_dx: float, orb_dy: float) -> None:
    d = ImageDraw.Draw(img)
    # Bàn tay pha lê bên phải chân dung (~(372,105)) -> toạ độ sprite
    s = 86 / 427
    ox, oy = 13 + 372 * s + orb_dx, 2 + 105 * s + orb_dy
    r = 3 + glow * 4
    d.ellipse((ox - r - 1, oy - r - 1, ox + r + 1, oy + r + 1), fill=(120, 60, 200, 160))
    d.ellipse((ox - r, oy - r, ox + r, oy + r), fill=(150, 230, 110, 235))
    d.ellipse((ox - r / 2, oy - r / 2, ox + r / 2, oy + r / 2), fill=(225, 255, 190, 255))


def frame(t: float, bob: float, reach: float, glow: float, orb=(0.0, 0.0), lift=0) -> Image.Image:
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw_spikes(img, t, glow)
    draw_tentacles(img, t, reach)
    torso = TORSO
    img.alpha_composite(torso, (13, 2 + round(bob) - lift))
    if glow > 0.0:
        claw_glow(img, glow, orb[0], orb[1] - lift)
    img = outline(img)
    q = img.convert("RGB").quantize(colors=64, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGBA")
    q.putalpha(img.getchannel("A").point(lambda v: 255 if v > 100 else 0))
    return q


TORSO = build_torso()


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    for i in range(6):
        t = i / 6 * math.tau / 3.1 * 3.1
        frame(i * 0.35, math.sin(i / 6 * math.tau) * 1.5, 0.0, 0.25).save(os.path.join(OUT, "idle_%d.png" % i))
    for i in range(4):
        g = [0.4, 0.8, 1.2, 0.6][i]
        frame(i * 0.5 + 2.0, -1, 0.2, g, (i * 3.0, -i * 2.0), lift=i).save(os.path.join(OUT, "cast_%d.png" % i))
    for i in range(4):
        r = [0.0, 0.6, 1.4, 0.8][i]
        lift = [2, 5, 0, 0][i]
        frame(i * 0.6 + 4.0, 0, r, 0.3, lift=lift).save(os.path.join(OUT, "slam_%d.png" % i))
    print("ok ->", OUT)


if __name__ == "__main__":
    main()
