"""Chu kỳ chạy ngang trái/phải cho Kael, chỉ dùng nét vẽ gốc của sheet (f15, f17, quay phải).
Ở góc nhìn ngang hai chân trùng dáng, nên phân biệt chân trái/phải bằng sáng tối: chân phía xa tối, chân gần sáng.
f42 = f17 (sải rộng, chân sau là chân xa), f43 = f15 (pha khép), f44 = f17 đổi sáng tối (chân trước là chân xa),
f45 = f15 đổi sáng tối. Chu kỳ: f42, f43, f44, f45."""
import sys
import numpy as np
from PIL import Image

root = sys.argv[1] if len(sys.argv) > 1 else "assets/kael"
LEG = 28  # hàng bắt đầu phần chân (khung 39px của f15/f17)


def shade(a, far_side):
    """far_side='back': nửa sau của chân tối, nửa trước sáng; 'front': ngược lại"""
    b = a.astype(float)
    seg = b[LEG:]
    xs = np.where(seg[..., 3].any(0))[0]
    cx = (xs.min() + xs.max()) / 2.0
    cols = np.arange(a.shape[1])
    back = cols < cx
    dark = back if far_side == "back" else ~back
    k = np.where(dark, 0.68, 1.12)[None, :, None]
    lit = seg[..., 3:4] > 0
    seg[..., :3] = np.where(lit, np.clip(seg[..., :3] * k, 0, 255), seg[..., :3])
    b[LEG:] = seg
    return b.astype(np.uint8)


def load(f):
    return np.array(Image.open(f"{root}/f{f:02d}.png").convert("RGBA"))


frames = [shade(load(17), "back"), shade(load(15), "back"), shade(load(17), "front"), shade(load(15), "front")]
for i, f in enumerate(frames):
    Image.fromarray(f).save(f"{root}/f{42 + i:02d}.png")
