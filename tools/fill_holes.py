"""Lấp lỗ trong suốt nằm kín bên trong sprite (do bước bỏ nền của sheet AI ăn vào chỗ màu nhạt, VD mặt khiên).
Lỗ = vùng trong suốt không nối ra mép ảnh và nhỏ hơn MAX px. Tô bằng màu trung bình của các pixel đặc xung quanh (lặp từ ngoài vào)."""
import sys, glob
from collections import deque
import numpy as np
from PIL import Image

MAX = int(sys.argv[2]) if len(sys.argv) > 2 else 40


def fill(path):
    a = np.array(Image.open(path).convert("RGBA"))
    H, W = a.shape[:2]
    empty = a[..., 3] == 0
    seen = np.zeros((H, W), bool)
    filled = 0
    for y0, x0 in zip(*np.nonzero(empty)):
        if seen[y0, x0]:
            continue
        comp, q, edge = [], deque([(y0, x0)]), False
        seen[y0, x0] = True
        while q:
            y, x = q.popleft()
            comp.append((y, x))
            if y in (0, H - 1) or x in (0, W - 1):
                edge = True
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < H and 0 <= nx < W and empty[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    q.append((ny, nx))
        if edge or len(comp) > MAX:
            continue
        todo = set(comp)
        while todo:
            done = []
            for y, x in todo:
                nb = [a[ny, nx, :3].astype(float) for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1))
                      if 0 <= ny < H and 0 <= nx < W and a[ny, nx, 3] > 0 and (ny, nx) not in todo]
                if nb:
                    done.append(((y, x), np.mean(nb, 0)))
            if not done:
                break
            for (y, x), c in done:
                a[y, x, :3] = c.astype(np.uint8)
                a[y, x, 3] = 255
                todo.discard((y, x))
            filled += len(done)
    if filled:
        Image.fromarray(a).save(path)
    return filled


for pat in sys.argv[1].split(","):
    for p in sorted(glob.glob(pat)):
        n = fill(p)
        if n:
            print(p, n)
