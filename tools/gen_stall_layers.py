"""Tách sạp chợ thành 2 lớp để người bán đứng sau quầy:
assets/env/stall_front.png (mái nâng cao thêm 14px, quầy, cột; chừa khoảng trống) và
assets/env/stall_back.png (vách gỗ tối phía trong khoảng trống). Chạy một lần."""
import os
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..")
a = np.asarray(Image.open(os.path.join(ROOT, "assets/env/stall.png")).convert("RGBA"))
RAISE = 14
top, rest = a[:26], a[26:]
filler = np.repeat(a[28:29], RAISE, axis=0)          # hàng chỉ có cột và vách hai bên
front = np.concatenate([top, filler, rest], axis=0)
H, W = front.shape[:2]
Image.fromarray(front).save(os.path.join(ROOT, "assets/env/stall_front.png"))

back = np.zeros_like(front)
x0, x1 = 15, 51
y0, y1 = 24, 26 + RAISE + 12
for y in range(y0, y1):
    for x in range(x0, x1):
        if front[y, x, 3] < 128:
            c = (112, 84, 58) if (x - x0) % 7 else (88, 64, 44)
            if y < 26 + 3:
                c = (70, 50, 36)                          # bóng dưới mái
            back[y, x] = (*c, 255)
Image.fromarray(back).save(os.path.join(ROOT, "assets/env/stall_back.png"))
print(front.shape)
