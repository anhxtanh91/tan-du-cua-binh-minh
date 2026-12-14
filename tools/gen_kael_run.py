"""Chu kỳ chạy ngang cho Kael từ 2 tư thế chạy thật của sheet (f15, f17, đều quay phải):
f42 = f15 bật lên 2px (pha bay), f43 = f17 bật lên 2px. Chu kỳ: f15, f42, f17, f43."""
import sys
import numpy as np
from PIL import Image

root = sys.argv[1] if len(sys.argv) > 1 else "assets/kael"
for src, dst in ((15, 42), (17, 43)):
    a = np.array(Image.open(f"{root}/f{src:02d}.png").convert("RGBA"))
    b = np.zeros_like(a)
    b[:-2] = a[2:]
    Image.fromarray(b).save(f"{root}/f{dst:02d}.png")
