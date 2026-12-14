"""Tạo chu kỳ đi 4 frame cho Kael từ frame đứng của sheet (sheet gốc không có chu kỳ đi thật:
f02/f03 gần như giống hệt, f14 là frame lướt).
- f28-f31: đi xuống (từ f01), f32-f35: đi lên (từ f02): đứng / nhấc chân trái / đứng / nhấc chân phải,
  lúc nhấc chân thì thân nhô lên 1px.
- f36-f39: đi ngang (từ f04 và f06, đã cùng quay phải): bước / thân nhô / bước / thân nhô."""
import sys
import numpy as np
from PIL import Image

root = sys.argv[1] if len(sys.argv) > 1 else "assets/kael"
LEG = 31  # hàng bắt đầu phần chân


def load(f):
    return np.array(Image.open(f"{root}/f{f:02d}.png").convert("RGBA"))


def body_up(a, n=1):
    b = a.copy()
    b[0:LEG - n] = a[n:LEG]
    b[LEG - n:LEG] = a[LEG - n:LEG]
    return b


def lift(a, left, n=2):
    b = a.copy()
    al = a[..., 3] > 0
    xs = np.where(al.any(0))[0]
    cx = (xs.min() + xs.max() + 1) // 2
    cols = slice(0, cx) if left else slice(cx, a.shape[1])
    seg = a[LEG:, cols].copy()
    H = seg.shape[0]
    new = np.zeros_like(seg)
    new[0:H - n] = seg[n:H]          # cả cẳng chân nhích lên n px
    keep = seg[0:n]                  # giữ phần đùi trên cùng để chân không hở
    new[0:n][keep[..., 3] > 0] = keep[keep[..., 3] > 0]
    b[LEG:, cols] = new
    return b


def save(a, f):
    Image.fromarray(a).save(f"{root}/f{f:02d}.png")


for src, base in ((1, 28), (2, 32)):
    a = load(src)
    save(a, base)
    save(body_up(lift(a, True)), base + 1)
    save(a, base + 2)
    save(body_up(lift(a, False)), base + 3)
s1, s2 = load(4), load(6)
save(s1, 36)
save(body_up(s1), 37)
save(s2, 38)
save(body_up(s2), 39)
