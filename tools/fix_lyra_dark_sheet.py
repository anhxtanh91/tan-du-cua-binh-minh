"""Dựng lại assets/anim8/lyra_dark.png (Lyra biến dị đứng trong Hầm Mộ).

Bản v0.95 (voxrig) dựng hỏng sheet này thành khối pha lê tím. Lyra biến dị chỉ đứng yên tại chỗ,
nên mọi ô (12 cột x 16 hàng, ô 64px) dùng 4 khung idle chính diện trong assets/allies/lyra_dark_idle_*.png.

Chạy:  python3 tools/fix_lyra_dark_sheet.py
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
frames = [Image.open(os.path.join(ROOT, "assets/allies/lyra_dark_idle_%d.png" % i)).convert("RGBA") for i in range(4)]
sheet = Image.new("RGBA", (64 * 12, 64 * 16), (0, 0, 0, 0))
for r in range(16):
    for c in range(12):
        sheet.paste(frames[c % 4], (c * 64, r * 64))
sheet.save(os.path.join(ROOT, "assets/anim8/lyra_dark.png"))
print("ok")
