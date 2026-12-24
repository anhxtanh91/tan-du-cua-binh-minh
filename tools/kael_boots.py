#!/usr/bin/env python3
"""Vẽ ủng cho Kael ở các hàng nhìn thẳng mặt / thẳng lưng (đứng 0, 4; đi 8, 12) của assets/anim8/kael.png.
Bản cũ hai chân thon nhọn thành mũi nên trông như lơ lửng. Chạy một lần trên ảnh cũ: python3 tools/kael_boots.py [ảnh vào] [ảnh ra]"""
import sys
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else 'assets/anim8/kael.png'
OUT = sys.argv[2] if len(sys.argv) > 2 else SRC
S, ROWS = 64, (0, 4, 8, 12)
LINE, DARK, MID, LIGHT = (38, 22, 26, 255), (74, 42, 34, 255), (104, 60, 42, 255), (132, 80, 54, 255)
# mũi ủng: o viền, d tối, m vừa, l sáng
BOOT = ['odmmo', 'odlmo', 'omlmo', 'ooooo']
INK = {'o': LINE, 'd': DARK, 'm': MID, 'l': LIGHT}

im = Image.open(SRC).convert('RGBA')
px = im.load()
for r in ROWS:
    for c in range(im.width // S):
        x0, y0 = c * S, r * S
        low = {x: max((y for y in range(S) if px[x0 + x, y0 + y][3] > 128), default=-1) for x in range(S)}
        cx = [x for x in low if low[x] >= 50]
        mid = (min(cx) + max(cx)) / 2
        feet = []
        for side in (-1, 1):      # mỗi bên thân một bàn chân: chỗ thấp nhất, gần trục giữa hơn thì ưu tiên
            half = [x for x in cx if 1.5 <= (x - mid) * side <= 7]
            feet.append(max(half, key=lambda x: (low[x], -abs(abs(x - mid) - 3.5))))
        if feet[1] - feet[0] < 6:
            k = 6 - (feet[1] - feet[0])
            feet = [feet[0] - k // 2, feet[1] + k - k // 2]
        for x in feet:
            y = max(low[x], 58)
            for j, line in enumerate(BOOT):
                for i, ch in enumerate(line):
                    px[x0 + x - 2 + i, y0 + y - 3 + j] = INK[ch]
im.save(OUT)
