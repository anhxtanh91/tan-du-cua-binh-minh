"""Sửa dáng chạy chéo của sói (assets/anim8/wolf.png).

Hàng đi bộ chéo SW (9) và NE (13) được tạo bằng cách kéo giãn/chồng hình nên mỗi khung có hai
con sói lệch nhau, nhìn như sói 6 chân. Thay bằng khung chạy ngang cùng hướng mặt:
SW <- W (hàng 10), NE <- E (hàng 14). Sau đó chạy tools/gen_wolf_variants.py để tạo lại
wolf_grey.png và wolf_silver.png."""
from PIL import Image

P = "assets/anim8/wolf.png"
CELL = 64
im = Image.open(P).convert("RGBA")
for bad, good in ((9, 10), (13, 14)):
    row = im.crop((0, good * CELL, im.width, (good + 1) * CELL))
    im.paste(row, (0, bad * CELL))
im.save(P)
print("fixed", P)
