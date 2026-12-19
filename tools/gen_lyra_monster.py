"""Sinh sprite boss "Lyra Hóa Quỷ" (Lyra dạng quái vật) cho trận đấu ở Hầm Mộ.

v0.97 (người dùng: boss không được quá to, chỉ cỡ người thường):
dựng trực tiếp từ khung pixel Lyra biến dị (assets/allies/lyra_dark_*.png, cùng tỉ lệ với Kael),
cắt bỏ chân dưới gấu áo, thay bằng chùm xúc tu bóng tối ngắn uốn lượn làm thân lơ lửng,
thêm gai pha lê Hư Không sau vai. Tổng chiều cao ~42px (Kael ~34px).

Đầu ra: assets/boss_lyra/idle_0..5.png, cast_0..3.png, slam_0..3.png (80x64, nền trong suốt,
chân xúc tu chạm mép dưới).

Chạy:  python3 tools/gen_lyra_monster.py
"""
import math
import os

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALLIES = os.path.join(ROOT, "assets/allies")
OUT = os.path.join(ROOT, "assets/boss_lyra")
W, H = 80, 64
PASTE = (8, 0)      # vị trí dán khung 64x64 gốc vào canvas
HEM_Y = 54          # gấu áo trong khung gốc; phần dưới (chân) bị cắt
OUTLINE = (16, 8, 22, 255)
TENT_DARK = (30, 12, 44, 255)
TENT_MID = (70, 28, 102, 255)
TENT_HI = (150, 70, 210, 255)
VEIN = (214, 130, 255, 255)


def load(kind: str, i: int) -> Image.Image:
    im = Image.open(os.path.join(ALLIES, "lyra_dark_%s_%d.png" % (kind, i))).convert("RGBA")
    px = im.load()
    for y in range(HEM_Y, im.height):  # bỏ chân dưới gấu áo
        for x in range(im.width):
            px[x, y] = (0, 0, 0, 0)
    return im


def draw_tentacles(d: ImageDraw.ImageDraw, t: float, reach: float) -> None:
    cx = PASTE[0] + 32
    top = PASTE[1] + HEM_Y - 3
    n = 7
    for i in range(n):
        u = i / (n - 1) - 0.5
        x0 = cx + u * 14
        spread = u * (22 + reach * 18)
        pts = []
        steps = 10
        for k in range(steps + 1):
            v = k / steps
            wob = math.sin(t * 3.0 + i * 1.9 + v * 4.0) * (0.6 + v * 1.4)
            x = x0 + spread * v * v + wob
            y = top + (H - 1 - top) * v - abs(u) * 3 * v * v
            pts.append((x, y))
        for k in range(steps):
            v = k / steps
            wdt = 3 if v < 0.45 else (2 if v < 0.8 else 1)
            d.line([pts[k], pts[k + 1]], fill=TENT_MID if (i + k) % 3 else TENT_DARK, width=wdt)
        d.point(pts[2], fill=VEIN)
        d.point(pts[6], fill=TENT_HI)


def draw_spikes(img: Image.Image, glow: float) -> None:
    """Gai pha lê Hư Không mọc sau vai (vẽ trước thân để nằm phía sau)."""
    d = ImageDraw.Draw(img)
    ox, oy = PASTE
    hl = (int(170 + 70 * glow), 110, 255, 255)
    for bx, by, tx, ty in [(22, 34, 15, 24), (24, 32, 21, 20), (42, 33, 47, 21), (44, 35, 52, 26)]:
        bx, by, tx, ty = bx + ox, by + oy, tx + ox, ty + oy
        d.polygon([(bx - 1.5, by), (tx, ty), (bx + 1.5, by)], fill=(76, 36, 118, 255))
        d.line([(bx, by), ((bx + tx) / 2, (by + ty) / 2)], fill=hl, width=1)


def outline(img: Image.Image) -> Image.Image:
    a = img.getchannel("A").point(lambda v: 255 if v > 90 else 0)
    grown = a.filter(ImageFilter.MaxFilter(3))
    base = Image.new("RGBA", img.size, (0, 0, 0, 0))
    base.paste(Image.new("RGBA", img.size, OUTLINE), (0, 0), grown)
    base.alpha_composite(img)
    return base


def frame(body: Image.Image, t: float, reach: float, glow: float, lift: int = 0) -> Image.Image:
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw_spikes(img, glow)
    draw_tentacles(ImageDraw.Draw(img), t, reach)
    img.alpha_composite(body, (PASTE[0], PASTE[1] - lift))
    img = outline(img)
    img.putalpha(img.getchannel("A").point(lambda v: 255 if v > 90 else 0))
    return img


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    idle = [load("idle", i) for i in range(4)]
    cast = [load("cast", i) for i in range(4)]
    for i in range(6):
        frame(idle[i % 4], i * 0.5, 0.0, 0.3).save(os.path.join(OUT, "idle_%d.png" % i))
    for i in range(4):
        frame(cast[i], 2.0 + i * 0.5, 0.15, [0.4, 0.7, 1.0, 0.6][i]).save(os.path.join(OUT, "cast_%d.png" % i))
    for i in range(4):
        frame(idle[0], 4.0 + i * 0.6, [0.0, 0.5, 1.4, 0.8][i], 0.4, lift=[1, 2, 0, 0][i]).save(os.path.join(OUT, "slam_%d.png" % i))
    print("ok ->", OUT)


if __name__ == "__main__":
    main()
