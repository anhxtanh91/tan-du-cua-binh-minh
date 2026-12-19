"""Sinh sprite 2 boss phụ Chương 1 (dùng khung boss của scripts/hd2d/lyra_boss.gd).

- assets/boss_guardian/: Vệ Thần Rừng Già (SQ_01) — cổ thụ khô mang hình hài quái thú rêu phong,
  dựng từ assets/env/tree_dead.png: phủ rêu, mắt hổ phách phát sáng, hốc miệng, tán lá rêu trên vai.
  Cao ~58px (Kael ~34px): to hơn người nhưng không khổng lồ.
- assets/boss_clara/: Oán linh Clara chết đuối (SQ_02) — dựng từ khung đứng của sheet lady (cô gái làng):
  da và áo tái xanh ướt sũng, mái tóc dài đen rủ xuống tận hông, gấu váy tan thành làn nước, mắt trắng.

Mỗi boss: idle_0..5, cast_0..3, slam_0..3 (nền trong suốt, chân chạm mép dưới).
Chạy:  python3 tools/gen_ch1_side_bosses.py
"""
import sys
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTLINE = (14, 10, 12, 255)


def outline(img: Image.Image, col=OUTLINE) -> Image.Image:
    a = img.getchannel("A").point(lambda v: 255 if v > 90 else 0)
    grown = a.filter(ImageFilter.MaxFilter(3))
    base = Image.new("RGBA", img.size, (0, 0, 0, 0))
    base.paste(Image.new("RGBA", img.size, col), (0, 0), grown)
    base.alpha_composite(img)
    base.putalpha(base.getchannel("A").point(lambda v: 255 if v > 90 else 0))
    return base


# ------------------------------------------------------------------ Vệ Thần Rừng Già
def guardian() -> None:
    out = os.path.join(ROOT, "assets/boss_guardian")
    os.makedirs(out, exist_ok=True)
    src = Image.open(os.path.join(ROOT, "assets/env/tree_dead.png")).convert("RGBA")
    W, H = 88, 72
    body_h = 64
    body = src.resize((round(src.width * body_h / src.height), body_h), Image.NEAREST)
    # Phủ rêu: điểm ảnh gỗ phía trên/ở cạnh được nhuộm xanh rêu theo nhiễu
    rnd = random.Random(3)
    px = body.load()
    for y in range(body.height):
        for x in range(body.width):
            r, g, b, a = px[x, y]
            if a < 100:
                continue
            n = rnd.random()
            if n < 0.30 + 0.25 * (1 - y / body.height):
                px[x, y] = (int(r * 0.45 + 30), int(g * 0.55 + 70), int(b * 0.35 + 20), 255)
            else:
                px[x, y] = (int(r * 0.85), int(g * 0.80), int(b * 0.70), 255)

    def frame(sway: float, eye: float, lean: float, roots: float, crown_t: float) -> Image.Image:
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        # rễ chân bám đất (lan rộng khi đập)
        cx = W // 2
        for i in range(6):
            u = i / 5 - 0.5
            x0 = cx + u * 12
            x1 = cx + u * (30 + roots * 14)
            d.line([(x0, H - 9), ((x0 + x1) / 2, H - 4), (x1, H - 1)], fill=(70, 48, 30, 255), width=3)
            d.line([(x0, H - 9), ((x0 + x1) / 2, H - 4)], fill=(96, 72, 44, 255), width=1)
        # thân (nghiêng/lắc bằng cách dịch từng hàng)
        b = body
        bw, bh = b.size
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        for y in range(bh):
            k = 1 - y / bh
            dx = round(sway * k * 2 + lean * k * 5)
            row = b.crop((0, y, bw, y + 1))
            layer.alpha_composite(row, (cx - bw // 2 + dx, H - bh - 1 + y))
        img.alpha_composite(layer)
        d = ImageDraw.Draw(img)
        # các cụm rêu lá bám trên cành (không phải một tán liền)
        crnd = random.Random(9)
        for i in range(14):
            x = cx + crnd.randint(-17, 17) + lean * 4 + sway * 1.5
            y = crnd.randint(4, 26)
            rr = crnd.randint(2, 4)
            d.ellipse((x - rr, y - rr + 1, x + rr, y + rr - 1), fill=(58, 96, 44, 255))
            d.point((x - 1, y - 1), fill=(118, 168, 78, 255))
            if i % 3 == 0:  # dây rêu rủ xuống
                d.line([(x, y + rr - 1), (x + 1, y + rr + 4 + crnd.randint(0, 4))], fill=(70, 110, 52, 255), width=1)
        # mặt: hốc mắt + mắt hổ phách + hốc miệng trên thân
        fx, fy = cx + round(lean * 3), 30
        for ex in (-4, 3):
            d.rectangle((fx + ex - 1, fy - 1, fx + ex + 2, fy + 1), fill=(20, 12, 8, 255))
            g = int(150 + 105 * eye)
            d.rectangle((fx + ex, fy - 1, fx + ex + 1, fy), fill=(255, g, 60, 255))
        d.polygon([(fx - 3, fy + 6), (fx + 3, fy + 6), (fx + 2, fy + 11), (fx - 2, fy + 11)], fill=(24, 14, 10, 255))
        if eye > 0.7:
            for k in range(5):
                d.point((fx - 2 + k, fy + 8 + (k % 2)), fill=(255, 190, 80, 255))
        return outline(img)

    for i in range(6):
        frame(math.sin(i / 6 * math.tau), 0.3, 0.0, 0.0, i * 0.6).save(os.path.join(out, "idle_%d.png" % i))
    for i in range(4):
        frame(0.0, [0.5, 0.8, 1.0, 0.7][i], -0.3, 0.1, i).save(os.path.join(out, "cast_%d.png" % i))
    for i in range(4):
        frame(0.0, 0.6, [0.4, 0.9, -0.2, 0.0][i], [0.0, 0.4, 1.2, 0.6][i], i).save(os.path.join(out, "slam_%d.png" % i))


# ------------------------------------------------------------------ Oán linh Clara
def clara() -> None:
    out = os.path.join(ROOT, "assets/boss_clara")
    os.makedirs(out, exist_ok=True)
    sheet = Image.open(os.path.join(ROOT, "assets/anim8/lady.png")).convert("RGBA")
    W, H = 72, 64

    def ghostify(cell: Image.Image) -> Image.Image:
        c = cell.copy()
        px = c.load()
        for y in range(c.height):
            for x in range(c.width):
                r, g, b, a = px[x, y]
                if a < 100:
                    continue
                lum = (r * 0.3 + g * 0.55 + b * 0.15) / 255
                px[x, y] = (int(70 + 120 * lum), int(95 + 125 * lum), int(120 + 125 * lum), 255)
        return c

    def frame(col: int, lift: int, arms: float, hair_t: float, eye: float) -> Image.Image:
        cell = ghostify(sheet.crop((col * 64, 0, col * 64 + 64, 64)))
        bb = cell.getbbox()
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        ox = (W - 64) // 2
        top = bb[1]
        # tóc dài ướt rủ sau lưng tới hông
        for k in range(9):
            hx = ox + 26 + k * 1.6
            pts = []
            for j in range(12):
                v = j / 11
                pts.append((hx + math.sin(hair_t + k + v * 3) * 1.2 + (k - 4) * v * 0.9, top - lift + 3 + v * 30))
            d.line(pts, fill=(16, 20, 30, 255), width=2)
        cell_l = cell.crop((0, 0, 64, 52))  # bỏ chân: thay bằng gấu váy tan thành nước
        img.alpha_composite(cell_l, (ox, -lift))
        d = ImageDraw.Draw(img)
        # mái tóc ướt đen phủ kín đầu, rủ hai bên má xuống tận ngực; chỉ hở một khe mặt tái với mắt trắng
        fx = ox + 32
        fy = top - lift + 7
        d.ellipse((fx - 7, top - lift - 1, fx + 7, fy + 4), fill=(16, 20, 30, 255))
        for sgn in (-1, 1):
            for k in range(3):
                x0 = fx + sgn * (4 + k)
                pts = [(x0, fy - 2)]
                for j in range(1, 8):
                    pts.append((x0 + sgn * (j * 0.25) + math.sin(hair_t + j + k) * 0.6, fy - 2 + j * 3))
                d.line(pts, fill=(16, 20, 30, 255), width=2)
        d.rectangle((fx - 2, fy, fx + 2, fy + 4), fill=(170, 200, 215, 255))
        d.line([(fx, fy - 1), (fx, fy + 5)], fill=(16, 20, 30, 255), width=1)
        e = int(200 + 55 * eye)
        d.point((fx - 1, fy + 2), fill=(e, 255, 255, 255))
        d.point((fx + 1, fy + 2), fill=(e, 255, 255, 255))
        # tay vươn ra (đòn) — hai vệt tay tái
        if arms > 0:
            for sgn in (-1, 1):
                x0, y0 = fx + sgn * 6, fy + 14
                x1, y1 = fx + sgn * (8 + arms * 10), fy + 10 - arms * 6
                d.line([(x0, y0), (x1, y1)], fill=(150, 185, 205, 255), width=2)
        # gấu váy tan thành nước nhỏ giọt
        hem = 52 - lift
        for k in range(10):
            x = ox + 22 + k * 2
            ln = 5 + (k * 7 % 5) + round(2 * math.sin(hair_t * 2 + k))
            d.line([(x, hem - 1), (x, min(H - 1, hem + ln))], fill=(90, 130, 160, 255), width=2)
            d.point((x, min(H - 1, hem + ln + 2)), fill=(150, 210, 235, 255))
        return outline(img, (8, 14, 24, 255))

    for i in range(6):
        frame(i * 2, 2 + round(math.sin(i / 6 * math.tau) * 1.5), 0.0, i * 0.7, 0.4).save(os.path.join(out, "idle_%d.png" % i))
    for i in range(4):
        frame(0, 3, [0.3, 0.7, 1.0, 0.6][i], 4 + i * 0.6, 1.0).save(os.path.join(out, "cast_%d.png" % i))
    for i in range(4):
        frame(0, [4, 6, 1, 2][i], [0.0, 0.4, 1.0, 0.5][i], 6 + i * 0.6, 0.8).save(os.path.join(out, "slam_%d.png" % i))


if __name__ == "__main__" and len(sys.argv) == 1:
    guardian()
    clara()
    print("ok")


def make_busts():
    """Ảnh bán thân cho khung thoại: phóng to khung idle_0 (nearest) rồi cắt phần trên."""
    for src, dst in (("assets/boss_guardian/idle_0.png", "assets/portraits/guardian.png"),
                     ("assets/boss_clara/idle_0.png", "assets/portraits/clara.png")):
        im = Image.open(src).convert("RGBA")
        bb = im.getbbox()
        im = im.crop(bb)
        h = int(im.height * 0.78)
        im = im.crop((0, 0, im.width, h))
        sc = max(1, 440 // h)
        im = im.resize((im.width * sc, im.height * sc), Image.NEAREST)
        im.save(dst)
        print(dst, im.size)


if __name__ == "__main__" and "--busts" in sys.argv:
    make_busts()


# ----------------------------------------------------------------------------- v1.00: Vệ Thần theo ảnh mẫu của người dùng
REF_GUARDIAN = "assets/source/guardian_ref.png"


def _crystal_mask(im: Image.Image) -> Image.Image:
    """Vùng xanh lục sáng (pha lê trên gậy, mắt, rune trên gạc)."""
    m = Image.new("L", im.size, 0)
    src = im.load()
    dst = m.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = src[x, y]
            if a > 40 and g > 150 and g > r + 40 and g > b - 10:
                dst[x, y] = 255
    return m


def _drop_specks(im: Image.Image, min_px: int) -> Image.Image:
    """Bỏ các đốm rời (cỏ lẻ, bụi) nhỏ hơn min_px điểm ảnh."""
    a = im.getchannel("A").load()
    W, H = im.size
    seen = set()
    out = im.copy()
    op = out.load()
    for y in range(H):
        for x in range(W):
            if a[x, y] < 20 or (x, y) in seen:
                continue
            comp, stack = [], [(x, y)]
            seen.add((x, y))
            while stack:
                cx, cy = stack.pop()
                comp.append((cx, cy))
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in seen and a[nx, ny] >= 20:
                        seen.add((nx, ny))
                        stack.append((nx, ny))
            if len(comp) < min_px:
                for cx, cy in comp:
                    op[cx, cy] = (0, 0, 0, 0)
    return out


def _pixelize(hi: Image.Image, W: int, H: int, body_h: int) -> Image.Image:
    hi = _drop_specks(hi, 400)
    bb = hi.getbbox()
    hi = hi.crop(bb)
    w = round(hi.width * body_h / hi.height)
    small = hi.resize((w, body_h), Image.LANCZOS)
    a = small.getchannel("A").point(lambda v: 255 if v > 110 else 0)
    rgb = small.convert("RGB").point(lambda v: min(255, int(v * 1.22 + 6)))
    rgb = rgb.quantize(colors=40, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")
    small = rgb.convert("RGBA")
    small.putalpha(a)
    frame = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    frame.alpha_composite(small, ((W - w) // 2, H - body_h - 1))
    return outline(frame)


def guardian_ref() -> None:
    out = os.path.join(ROOT, "assets/boss_guardian")
    os.makedirs(out, exist_ok=True)
    src = Image.open(os.path.join(ROOT, REF_GUARDIAN)).convert("RGBA")
    base = src.resize((src.width // 4, src.height // 4), Image.LANCZOS)   # 432x576 để biến hình nhanh
    glow = _crystal_mask(base)
    W, H, BODY = 72, 80, 74

    def brighten(im: Image.Image, k: float) -> Image.Image:
        lit = im.point(lambda v: min(255, int(v * k)))
        lit.putalpha(im.getchannel("A"))
        res = im.copy()
        res.paste(lit, (0, 0), glow)
        return res

    def halo(im: Image.Image, cx: int, cy: int, r: int, alpha: int) -> Image.Image:
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(120, 255, 150, alpha))
        lay = lay.filter(ImageFilter.GaussianBlur(r * 0.45))
        res = Image.new("RGBA", im.size, (0, 0, 0, 0))
        res.alpha_composite(lay)
        res.alpha_composite(im)
        return res

    def squash(im: Image.Image, sy: float) -> Image.Image:
        h2 = round(im.height * sy)
        res = Image.new("RGBA", im.size, (0, 0, 0, 0))
        res.alpha_composite(im.resize((im.width, h2), Image.LANCZOS), (0, im.height - h2))
        return res

    def lean(im: Image.Image, deg: float) -> Image.Image:
        # nghiêng quanh chân (đáy ảnh)
        pad = Image.new("RGBA", (im.width + 200, im.height + 100), (0, 0, 0, 0))
        pad.alpha_composite(im, (100, 100))
        return pad.rotate(deg, resample=Image.BICUBIC, center=(pad.width // 2, pad.height - 10))

    crys = (60, 110)  # tâm pha lê trên gậy (toạ độ ảnh 1/4)
    for i in range(6):
        t = i / 6 * math.tau
        im = brighten(base, 1.0 + 0.25 * (0.5 + 0.5 * math.sin(t)))
        im = squash(im, 1.0 - 0.012 * (0.5 + 0.5 * math.sin(t)))
        _pixelize(im, W, H, BODY).save(os.path.join(out, "idle_%d.png" % i))
    for i in range(4):
        k = [0.4, 0.8, 1.0, 0.7][i]
        im = brighten(base, 1.15 + 0.3 * k)
        im = halo(im, crys[0], crys[1], int(26 + 16 * k), int(70 + 70 * k))
        _pixelize(im, W, H, BODY).save(os.path.join(out, "cast_%d.png" % i))
    for i in range(4):
        deg = [4.0, 7.0, -6.0, -3.0][i]
        sy = [1.0, 0.98, 0.94, 0.97][i]
        im = lean(squash(base, sy), deg)
        _pixelize(im, W + 6, H, BODY - (2 if i == 2 else 0)).crop((3, 0, W + 3, H)).save(os.path.join(out, "slam_%d.png" % i))
    # ảnh bán thân cho khung thoại: phần trên của ảnh gốc (đầu, gạc, vai)
    bb = src.getbbox()
    bust = src.crop((bb[0], bb[1], bb[2], bb[1] + int((bb[3] - bb[1]) * 0.56)))
    bust = bust.resize((round(bust.width * 456 / bust.height), 456), Image.LANCZOS)
    bust.save(os.path.join(ROOT, "assets/portraits/guardian.png"))
    print("guardian_ref ok", bust.size)


if __name__ == "__main__" and "--guardian-ref" in sys.argv:
    guardian_ref()
