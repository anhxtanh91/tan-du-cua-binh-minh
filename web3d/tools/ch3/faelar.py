"""Faelar, người Elf sống giấu mình giữa loài người (nhiệm vụ phụ "Cây Không Chịu Lớn"): lấy tấm porter, đổi tóc đen thành vàng.
Ra anim8/faelar.png, tấm gốc giữ nguyên. Chạy: python3 tools/ch3/faelar.py (cần pillow)."""
import os
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '../../public/assets/anim8/')
im = Image.open(R + 'porter.png').convert('RGBA'); C = 64
RAMP = [(14, (96, 62, 30)), (26, (150, 104, 52)), (42, (196, 150, 82)), (999, (226, 188, 116))]
for cy in range(0, im.height, C):
    for cx in range(0, im.width, C):
        cell = im.crop((cx, cy, cx + C, cy + C)); box = cell.getbbox()
        if not box: continue
        q = cell.load(); tall = box[3] - box[1]
        for y in range(box[1], box[1] + (int(tall * 0.33) if tall > 25 else 8)):
            for x in range(box[0], box[2]):
                r, g, b, a = q[x, y]; lum = 0.3 * r + 0.59 * g + 0.11 * b
                if a < 128 or lum >= 75 or max(r, g, b) - min(r, g, b) >= 60: continue
                rim = any(not (0 <= x + i < C and 0 <= y + j < C) or q[x + i, y + j][3] < 128 for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                if not (rim and lum < 22): im.putpixel((cx + x, cy + y), next(c for top, c in RAMP if lum < top) + (a,))
im.save(R + 'faelar.png')
