"""Cắt mặt tiền nhà thờ từ ảnh mẫu của người dùng (assets/source/church_ref.png).

- Xoá 2 nhân vật đứng trước (lấp bằng phần đối xứng / hàng gạch phía trên).
- Bỏ hàng rào sắt vẽ sẵn (hàng rào được dựng 3D riêng), kéo chân tường xuống.
- Cánh phải bị cây che -> thay bằng cánh trái lật gương.
- Bỏ trời/cây phía sau bằng đa giác viền mái, thêm viền 1px.
Kết quả: assets/hd2d/church_facade.png (RGBA, 1px ảnh = 0.021 m trong game).
"""
import numpy as np
from PIL import Image, ImageDraw

SRC = "assets/source/church_ref.png"
OUT = "assets/hd2d/church_facade.png"
X0, X1, Y1 = 26, 500, 492  # khung cắt (ảnh gốc 574x671)
CX = 262.5                 # trục đối xứng (giữa cửa)

a = np.array(Image.open(SRC).convert("RGB")).astype(np.int16)

def mirror_fill(x0, x1, y0, y1):
    for x in range(x0, x1):
        a[y0:y1, x] = a[y0:y1, int(round(2 * CX - x))]

def shift_fill(x0, x1, y0, y1, dy):
    for y in range(y0, y1):
        a[y, x0:x1] = a[y - dy, x0:x1]

def stretch_fill(x0, x1, y0, y1, ysrc):
    a[y0:y1, x0:x1] = a[ysrc, x0:x1][None]

# 1. cô gái trước cửa: trụ trái cửa kéo thẳng xuống, mép cửa lấy từ nửa phải của cửa
stretch_fill(182, 219, 430, Y1, 429)
mirror_fill(219, 244, 430, Y1)
# 2. giáo sĩ bên trái -> lặp hàng gạch phía trên
shift_fill(44, 102, 424, Y1, 30)
# 3. hàng rào sắt vẽ sẵn -> kéo chân tường xuống
shift_fill(X0, 44, 458, Y1, 32)
stretch_fill(102, 182, 458, Y1, 456)
stretch_fill(306, 427, 458, Y1, 456)
# 4. cánh phải (tối, bị cây che) -> cánh trái lật gương
mirror_fill(427, X1, 150, Y1)

img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")
mask = Image.new("L", img.size, 0)
poly = [(251, 0), (273, 0), (432, 190), (428, 199), (2 * CX - 26, 296), (2 * CX - 26, Y1),
        (26, Y1), (26, 296), (97, 199), (93, 190)]
ImageDraw.Draw(mask).polygon(poly, fill=255)
img.putalpha(mask)
img = img.crop((X0, 0, X1, Y1))

# viền 1px tối quanh bóng
px = np.array(img)
al = px[..., 3] > 0
edge = np.zeros_like(al)
edge[1:-1, 1:-1] = al[1:-1, 1:-1] & ~(al[:-2, 1:-1] & al[2:, 1:-1] & al[1:-1, :-2] & al[1:-1, 2:])
px[edge] = (34, 28, 30, 255)
px[-1, :, :3] = (34, 28, 30)
Image.fromarray(px).save(OUT)
print(OUT, img.size)
