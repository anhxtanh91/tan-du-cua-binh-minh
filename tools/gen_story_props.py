"""Đồ vật nhỏ cho cảnh Chương 1–2 (pixel art vẽ bằng đa giác ở độ phân giải gốc, viền tối 1px như mọi sprite).
stool, armor_old, sword_chipped, nametag, bowl, window, pedestal, lever, pipes, archive_door."""
from PIL import Image, ImageDraw
import numpy as np

OUT = (20, 12, 10, 255)
D = 'assets/interior/'


def outline(im):
    pad = Image.new('RGBA', (im.size[0] + 2, im.size[1] + 2), (0, 0, 0, 0))
    pad.paste(im, (1, 1))
    a = np.array(pad)
    al = a[:, :, 3] > 0
    nb = np.zeros_like(al)
    for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        nb |= np.roll(np.roll(al, dy, 0), dx, 1)
    a[nb & ~al] = OUT
    return Image.fromarray(a)


def new(w, h):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


# ghế đẩu gỗ
im, d = new(18, 14)
d.rectangle([2, 3, 15, 5], fill=(122, 82, 50, 255))
d.line([2, 3, 15, 3], fill=(158, 112, 70, 255))
for x in (3, 13):
    d.rectangle([x, 6, x + 1, 12], fill=(92, 60, 36, 255))
d.line([4, 9, 13, 9], fill=(92, 60, 36, 255))
outline(im).save(D + 'stool.png')

# giáp da cũ gấp lại
im, d = new(16, 10)
d.rectangle([1, 2, 14, 8], fill=(104, 70, 46, 255))
d.rectangle([1, 2, 14, 3], fill=(136, 96, 62, 255))
d.line([5, 2, 5, 8], fill=(80, 52, 32, 255))
d.line([10, 2, 10, 8], fill=(80, 52, 32, 255))
d.point([(3, 5), (12, 5)], fill=(190, 170, 120, 255))
outline(im).save(D + 'armor_old.png')

# trường kiếm sứt mẻ nằm ngang
im, d = new(34, 8)
d.rectangle([1, 3, 6, 4], fill=(90, 60, 40, 255))           # chuôi
d.rectangle([7, 1, 8, 6], fill=(150, 130, 90, 255))         # chắn
d.polygon([(9, 2), (30, 2), (32, 3), (30, 5), (9, 5)], fill=(170, 175, 185, 255))
d.line([9, 2, 30, 2], fill=(220, 225, 232, 255))
for x in (14, 21, 26):                                      # vết mẻ
    d.point([(x, 5), (x + 1, 5)], fill=(0, 0, 0, 0))
outline(im).save(D + 'sword_chipped.png')

# thẻ tên kim loại
im, d = new(8, 6)
d.rectangle([1, 1, 6, 4], fill=(168, 160, 140, 255))
d.line([1, 1, 6, 1], fill=(220, 212, 190, 255))
d.line([2, 3, 5, 3], fill=(90, 84, 70, 255))
outline(im).save(D + 'nametag.png')

# bát thảo dược bốc khói xanh nhạt
im, d = new(12, 12)
d.pieslice([1, 3, 10, 11], 0, 180, fill=(120, 86, 56, 255))
d.ellipse([1, 4, 10, 7], fill=(110, 170, 110, 255))
d.point([(3, 2), (5, 1), (7, 2), (6, 0)], fill=(170, 220, 170, 200))
outline(im).save(D + 'bowl.png')

# cửa sổ đóng kín có khe sáng (gắn trên tường)
im, d = new(24, 26)
d.rectangle([1, 1, 22, 24], fill=(70, 46, 30, 255))
d.rectangle([3, 3, 20, 22], fill=(96, 64, 40, 255))
for x in (6, 11, 16):
    d.line([x, 3, x, 22], fill=(70, 46, 30, 255))
d.line([3, 12, 20, 12], fill=(70, 46, 30, 255))
for x in (8, 13, 18):                                        # khe nắng
    d.line([x, 4, x, 21], fill=(255, 226, 150, 255))
outline(im).save(D + 'window.png')

# bệ đá Photonic Stone tắt ngấm, vỡ, phủ rêu đen
im, d = new(16, 24)
d.rectangle([3, 10, 12, 22], fill=(96, 98, 108, 255))
d.rectangle([1, 20, 14, 23], fill=(80, 82, 92, 255))
d.polygon([(4, 10), (6, 4), (9, 6), (11, 10)], fill=(70, 80, 96, 255))   # đá sáng tắt, vỡ
d.line([6, 5, 8, 9], fill=(40, 46, 58, 255))
for p in [(3, 14), (4, 15), (11, 18), (12, 17), (5, 21), (10, 21), (7, 12)]:
    d.point(p, fill=(30, 40, 28, 255))
outline(im).save(D + 'pedestal.png')

# cần gạt sắt rỉ
im, d = new(14, 22)
d.rectangle([3, 16, 10, 20], fill=(80, 70, 66, 255))
d.line([7, 16, 3, 3], fill=(130, 90, 60, 255), width=2)
d.ellipse([1, 1, 5, 5], fill=(150, 60, 40, 255))
outline(im).save(D + 'lever.png')

# ống đồng khuếch đại âm thanh
im, d = new(30, 46)
d.rectangle([12, 6, 16, 44], fill=(176, 110, 60, 255))
d.line([12, 6, 12, 44], fill=(220, 160, 100, 255))
d.polygon([(4, 0), (24, 0), (18, 8), (10, 8)], fill=(190, 120, 66, 255))
d.line([4, 0, 24, 0], fill=(236, 180, 120, 255))
for y in (16, 28, 40):
    d.rectangle([11, y, 17, y + 1], fill=(120, 72, 40, 255))
outline(im).save(D + 'pipes.png')

# cửa gỗ mục góc sau (phòng lưu trữ)
im, d = new(20, 30)
d.rectangle([1, 1, 18, 29], fill=(84, 56, 36, 255))
for x in (5, 10, 14):
    d.line([x, 2, x, 28], fill=(64, 42, 26, 255))
d.point([(15, 16)], fill=(190, 170, 110, 255))
d.line([2, 6, 17, 7], fill=(64, 42, 26, 255))
outline(im).save(D + 'archive_door.png')

# cửa kính lớn hướng biển Tây
im, d = new(30, 28)
d.rectangle([1, 1, 28, 26], fill=(60, 62, 70, 255))
d.rectangle([3, 3, 26, 24], fill=(86, 104, 120, 255))
d.line([14, 3, 14, 24], fill=(60, 62, 70, 255))
d.line([3, 13, 26, 13], fill=(60, 62, 70, 255))
d.line([5, 5, 10, 10], fill=(170, 190, 205, 255))
outline(im).save(D + 'sea_window.png')
