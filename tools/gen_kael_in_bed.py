"""Kael nằm trên giường (mở đầu Chương 1): lấy khung đứng mặt trước của assets/anim8/kael.png,
xoay nằm ngang (đầu bên trái, phía gối), đắp chăn chắp vá phủ từ vai xuống chân.
-> assets/hd2d/kael_in_bed.png"""
import numpy as np
from PIL import Image

src = Image.open("assets/anim8/kael.png").convert("RGBA").crop((0, 0, 64, 64))
body = src.crop(src.getbbox())                      # 20x34, mặt nhìn về camera
head = body.crop((2, 0, 18, 13))                    # đầu + tóc (16x13), giữ thẳng để thấy rõ mặt
# Kael nằm ngửa: đầu tựa gối bên trái, thân dưới chăn kéo sang phải
W, H = 50, 20
img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
pa = np.array(img)
# gối trắng ngà phía sau đầu
for y in range(4, 18):
    for x in range(0, 17):
        if ((x - 8) / 8.6) ** 2 + ((y - 11) / 7.2) ** 2 <= 1.0:
            edge = ((x - 8) / 8.6) ** 2 + ((y - 11) / 7.2) ** 2 > 0.78
            pa[y, x] = (176, 164, 140, 255) if edge else ((232, 224, 204, 255) if y < 12 else (212, 200, 176, 255))
img = Image.fromarray(pa)
img.paste(head, (1, 2), head)
a = np.array(img)
# chăn (theo ga trắng ngà của ảnh mẫu): phủ từ cổ (cách đỉnh đầu ~11px) tới hết chân, phồng nhẹ theo thân
x0 = 15
OUT = (92, 74, 60, 255)
PATCH = [(226, 214, 190), (214, 200, 174), (232, 222, 200), (206, 190, 164), (220, 206, 182)]
for x in range(x0, W - 1):
    t = (x - x0) / (W - 1 - x0)
    bulge = 1.5 * np.sin(t * np.pi) + (1 if t < 0.15 else 0)
    top = int(round(5 - bulge))
    bot = H - 2
    for y in range(max(top, 0), bot + 1):
        edge = (y == max(top, 0)) or y == bot or x == x0 or x == W - 2
        if edge:
            a[y, x] = OUT
            continue
        px = (x - x0) // 6
        py = (y - top) // 5
        c = np.array(PATCH[(px * 3 + py * 2) % len(PATCH)], np.float32)
        # nếp gấp: sáng ở mép trên, tối dần xuống dưới; đường chỉ khâu giữa các ô
        shade = 1.12 - 0.35 * (y - top) / max(bot - top, 1)
        if (x - x0) % 6 == 0 or (y - top) % 5 == 0:
            shade *= 0.80
        if (x + y) % 7 == 0 and (y - top) > 2:
            shade *= 0.9
        c = np.clip(c * shade, 0, 255)
        a[y, x] = (int(c[0]), int(c[1]), int(c[2]), 255)
# mép chăn gập lại ở cổ (dải vải trắng ngà)
for y in range(1, H - 2):
    if a[y, x0, 3] > 0:
        a[y, x0 + 1] = (226, 214, 188, 255)
        a[y, x0 + 2] = (198, 184, 158, 255)
# đầu nằm bên phải (gối kê ở đầu giường bên phải, như ảnh mẫu)
a = a[:, ::-1].copy()
Image.fromarray(a).save("assets/hd2d/kael_in_bed.png")
Image.fromarray(a).resize((W * 8, H * 8), Image.NEAREST).save("/tmp/kbed.png")
print(W, H)
