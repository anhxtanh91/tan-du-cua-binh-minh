"""Kael nằm ngửa trên giường (mở đầu Chương 1), nhìn từ trên xuống như ảnh mẫu:
đầu xoay ngang tựa gối ở đầu giường bên PHẢI (đỉnh đầu hướng về đầu giường, cằm hướng về chân),
chăn trắng ngà phủ từ cằm sang trái tới chân. Lấy đầu từ khung đứng mặt trước của assets/anim8/kael.png.
-> assets/hd2d/kael_in_bed.png"""
import numpy as np
from PIL import Image

src = Image.open("assets/anim8/kael.png").convert("RGBA").crop((0, 0, 64, 64))
body = src.crop(src.getbbox())
head = body.crop((2, 0, 18, 13))                    # đầu + tóc 16x13
head = head.rotate(-90, expand=True)                # đỉnh đầu quay sang phải -> 13x16
W, H = 50, 20
a = np.zeros((H, W, 4), np.uint8)
# gối ở bên phải
for y in range(1, 20):
    for x in range(33, 50):
        d = ((x - 41) / 8.4) ** 2 + ((y - 10) / 8.6) ** 2
        if d <= 1.0:
            a[y, x] = (176, 164, 140, 255) if d > 0.78 else ((234, 226, 206, 255) if x > 41 else (214, 202, 178, 255))
# chăn: từ cằm (x ~ 36) sang trái, phồng nhẹ theo thân
x1 = 34
OUT = (92, 74, 60, 255)
PATCH = [(226, 214, 190), (214, 200, 174), (232, 222, 200), (206, 190, 164), (220, 206, 182)]
for x in range(1, x1 + 1):
    t = (x1 - x) / (x1 - 1)
    bulge = 1.5 * np.sin(t * np.pi) + (1 if t < 0.2 else 0)
    top = int(round(5 - bulge))
    bot = H - 2
    for y in range(max(top, 0), bot + 1):
        if y == max(top, 0) or y == bot or x == 1 or x == x1:
            a[y, x] = OUT
            continue
        px = (x1 - x) // 6
        py = (y - top) // 5
        c = np.array(PATCH[(px * 3 + py * 2) % len(PATCH)], np.float32)
        shade = 1.12 - 0.35 * (y - top) / max(bot - top, 1)
        if (x1 - x) % 6 == 0 or (y - top) % 5 == 0:
            shade *= 0.80
        c = np.clip(c * shade, 0, 255)
        a[y, x] = (int(c[0]), int(c[1]), int(c[2]), 255)
# mép chăn gập ở cằm
for y in range(1, H - 2):
    if a[y, x1, 3] > 0:
        a[y, x1 - 1] = (226, 214, 188, 255)
        a[y, x1 - 2] = (198, 184, 158, 255)
img = Image.fromarray(a)
img.paste(head, (35, 2), head)
a = np.array(img)
Image.fromarray(a).save("assets/hd2d/kael_in_bed.png")
Image.fromarray(a).resize((W * 10, H * 10), Image.NEAREST).save("/tmp/kb.png")
