"""Vẽ lại dáng chạy ngang và chéo của sói (hàng 9-11, 13-15): đúng 4 chân.
Thân, đầu, đuôi lấy từ khung đứng yên; bốn chân vẽ lại từng khung.
Chạy ở gốc repo, sau đó chạy tools/gen_wolf_variants.py để làm sói xám và bạc."""
import math
from PIL import Image, ImageOps

PATH = "assets/anim8/wolf.png"
F, N = 64, 12
OUT = (73, 48, 36, 255)
NEAR = [(233, 183, 86, 255), (184, 139, 74, 255), (217, 192, 145, 255)]  # lông, bóng, bàn chân
FAR = [(148, 106, 66, 255), (110, 76, 52, 255), (164, 126, 88, 255)]
GROUND = 59

sheet = Image.open(PATH).convert("RGBA")
idle = sheet.crop((0, 2 * F, F, 3 * F))

body = Image.new("RGBA", (F, F))
for y in range(F):
    for x in range(F):
        p = idle.getpixel((x, y))
        if p[3] and (y <= 49 or (x >= 43 and y <= 53)):
            body.putpixel((x, y), p)
for x in range(22, 44):  # viền bụng
    body.putpixel((x, 50), OUT)


def leg(hip, foot, bend, pal):
    """Chân hai đốt; trả về {điểm: màu}."""
    mx, my = (hip[0] + foot[0]) / 2 + bend, (hip[1] + foot[1]) / 2
    px = {}
    for (ax, ay), (bx, by), w in ((hip, (mx, my), 3), ((mx, my), foot, 2)):
        for i in range(25):
            t = i / 24
            x, y = round(ax + (bx - ax) * t), round(ay + (by - ay) * t)
            for k in range(w):
                px[(x + k, y)] = pal[1] if k == w - 1 else pal[0]
    fx, fy = round(foot[0]), round(foot[1])
    for k in (-1, 0, 1):
        px[(fx + k, fy)] = pal[2]
    return px


def paint(img, px):
    for (x, y) in px:
        for dx, dy in ((1, 0), (-1, 0), (0, 1)):
            q = (x + dx, y + dy)
            if q not in px and y >= 50:
                img.putpixel(q, OUT)
    for q, c in px.items():
        img.putpixel(q, c)


def pose(phase, reach):
    """Bàn chân: nửa chu kỳ chạm đất kéo về sau (đầu hướng trái), nửa kia nhấc lên đưa tới trước."""
    a = phase % 1.0
    if a < 0.5:
        return -reach + 4 * reach * a, 0.0
    b = (a - 0.5) * 2
    return reach - 2 * reach * b, 4.0 * math.sin(math.pi * b)


frames = []
for i in range(N):
    t = i / N
    bob = round(0.6 - 0.6 * math.cos(4 * math.pi * t))
    im = Image.new("RGBA", (F, F))
    # (hông x, pha, độ gập gối, màu): chân chéo nhau đi cùng nhịp
    legs = [(22, 0.5, 1, FAR), (35, 0.0, 2, FAR), (27, 0.0, 1, NEAR), (39, 0.5, 2, NEAR)]
    for n, (hx, ph, bend, pal) in enumerate(legs):
        if n == 2:
            im.alpha_composite(body, (0, bob))
        dx, lift = pose(t + ph, 4)
        top = 47 if pal is NEAR else 49
        base = GROUND - (0 if pal is NEAR else 1)
        paint(im, leg((hx, top + bob), (hx + dx, base - lift), bend + lift * 0.3, pal))
    frames.append(im)

for i, im in enumerate(frames):
    for r in (9, 10, 11):
        sheet.paste(im, (i * F, r * F))
    for r in (13, 14, 15):
        sheet.paste(ImageOps.mirror(im), (i * F, r * F))
sheet.save(PATH)
