"""Tạo frame thở cho Kael đứng yên: dịch phần thân trên (đầu tới thắt lưng) xuống 1px.
f25 = thở (trước, từ f01), f26 = thở (sau lưng, từ f02), f27 = thở (ngang, từ f04)."""
import sys
import numpy as np
from PIL import Image

root = sys.argv[1] if len(sys.argv) > 1 else "assets/kael"
WAIST = 28  # hàng đầu tiên của chân / vạt áo giữ nguyên
for src, dst in ((1, 25), (2, 26), (4, 27)):
    a = np.array(Image.open(f"{root}/f{src:02d}.png").convert("RGBA"))
    b = a.copy()
    b[1:WAIST + 1] = a[0:WAIST]
    b[0] = 0
    Image.fromarray(b).save(f"{root}/f{dst:02d}.png")
