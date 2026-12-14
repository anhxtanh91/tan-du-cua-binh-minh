"""Tạo frame chuyển động chung cho nhân vật từ một frame đứng (sheet gốc thiếu chu kỳ đi/thở).
Dùng: python3 tools/gen_motion.py <thư_mục> <frame_nguồn> <frame_đích_đầu> [walk]
- Luôn tạo: đích+0 = thở (thân trên hạ 1px).
- Nếu có 'walk': đích+1..đích+4 = đứng / nhấc chân trái + nhô thân / đứng / nhấc chân phải + nhô thân.
Hàng bắt đầu phần chân = 78% chiều cao hình (tính từ đỉnh đầu)."""
import sys
import numpy as np
from PIL import Image


def bbox(a):
    m = a[..., 3] > 0
    ys = np.where(m.any(1))[0]
    xs = np.where(m.any(0))[0]
    return ys.min(), ys.max(), xs.min(), xs.max()


def breath(a, leg):
    b = a.copy()
    b[1:leg + 1] = a[0:leg]
    b[0] = 0
    return b


def body_up(a, leg, n=1):
    b = a.copy()
    b[0:leg - n] = a[n:leg]
    return b


def lift(a, leg, left, n=2):
    b = a.copy()
    _, _, x0, x1 = bbox(a[leg:])
    cx = (x0 + x1 + 1) // 2
    cols = slice(0, cx) if left else slice(cx, a.shape[1])
    seg = a[leg:, cols].copy()
    new = np.zeros_like(seg)
    new[0:seg.shape[0] - n] = seg[n:]
    top = seg[0:n]
    new[0:n][top[..., 3] > 0] = top[top[..., 3] > 0]
    b[leg:, cols] = new
    return b


def main():
    d, src, dst = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    walk = len(sys.argv) > 4 and sys.argv[4] == "walk"
    a = np.array(Image.open(f"{d}/f{src:02d}.png").convert("RGBA"))
    y0, y1, _, _ = bbox(a)
    leg = int(y0 + (y1 - y0) * 0.78)
    out = [breath(a, leg)]
    if walk:
        out += [a, body_up(lift(a, leg, True), leg), a, body_up(lift(a, leg, False), leg)]
    for i, o in enumerate(out):
        Image.fromarray(o).save(f"{d}/f{dst + i:02d}.png")


main()
