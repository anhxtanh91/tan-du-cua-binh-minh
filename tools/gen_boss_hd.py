"""Malakor (Prologue): assets/boss -> assets/boss_hd.
Giữ nguyên từng pixel gốc (không lượng tử hoá, không lọc), chỉ tăng tương phản nhẹ cho giáp đen nổi
trên nền đỏ và thêm viền tối 1px (luật style: mọi thứ đều có viền)."""
import os
import numpy as np
from PIL import Image

src, dst = 'assets/boss', 'assets/boss_hd'
os.makedirs(dst, exist_ok=True)
for i in range(1, 25):
    f = np.array(Image.open(f'{src}/f{i:02d}.png').convert('RGBA')).astype(float)
    H, W = f.shape[:2]
    al = f[:, :, 3] > 40
    rgb = f[:, :, :3]
    rgb = (rgb - 55) * 1.22 + 55 + 12
    out = np.zeros((H + 2, W + 2, 4), np.uint8)
    o = out[1:-1, 1:-1]
    o[:, :, :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    o[:, :, 3] = np.where(al, 255, 0)
    a2 = out[:, :, 3] > 0
    nb = np.zeros_like(a2)
    for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        nb |= np.roll(np.roll(a2, dy, 0), dx, 1)
    out[nb & ~a2] = [14, 6, 20, 255]
    Image.fromarray(out).save(f'{dst}/f{i:02d}.png')
