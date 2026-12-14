"""Cắt lại lửa trại từ assets/source/campfire_sheet.png: 11 ô 48x48 (528/48), giữ cùng vị trí mỗi ô
để lửa không trôi; đưa về bảng màu chung (tools/palette.npy), thêm viền 1px + dày phía dưới/phải."""
import glob, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
P = np.load(os.path.join(HERE, "palette.npy")).astype(float)
BASE = np.array([40, 30, 28.0])
quant = lambda c: P[np.argmin(((P[None] - c[:, None]) ** 2).sum(-1), 1)]


def shift(x, dy, dx):
    o = np.zeros_like(x)
    H, W = x.shape[:2]
    o[max(dy, 0):H + min(dy, 0), max(dx, 0):W + min(dx, 0)] = x[max(-dy, 0):H + min(-dy, 0), max(-dx, 0):W + min(-dx, 0)]
    return o


def is_glow(rgb):
    return (rgb.max(2) > 232) & (rgb.mean(2) > 185)


def outline(a, dirs, mix, need_dark):
    rgb = a[..., :3].astype(float)
    m = a[..., 3] > 40
    src = m & ~is_glow(rgb)
    if need_dark:
        src &= rgb.mean(2) < 75
    acc = np.zeros(rgb.shape)
    cnt = np.zeros(m.shape)
    blocked = np.zeros(m.shape, bool)
    for dy, dx in dirs:
        s = shift(src, dy, dx)
        acc += shift(rgb, dy, dx) * s[..., None]
        cnt += s
        blocked |= shift(m & is_glow(rgb), dy, dx)
    cand = ~m & (cnt > 0) & ~blocked
    if cand.any():
        nb = acc[cand] / cnt[cand][:, None]
        a[cand, :3] = quant(mix * nb + (1 - mix) * BASE).astype(np.uint8)
        a[cand, 3] = 255
    return a


sheet = np.array(Image.open(os.path.join(ROOT, "assets/source/campfire_sheet.png")).convert("RGBA"))
out = os.path.join(ROOT, "assets/env/campfire_anim")
for f in glob.glob(out + "/f*.png*"):
    os.remove(f)
n = sheet.shape[1] // 48
for i in range(n):
    a = sheet[:, i * 48:(i + 1) * 48].copy()
    a[a[..., 3] <= 40] = 0
    m = a[..., 3] > 40
    a[m, :3] = quant(a[m, :3].astype(float)).astype(np.uint8)
    a[m, 3] = 255
    a = outline(a, ((1, 0), (-1, 0), (0, 1), (0, -1)), 0.28, False)
    a = outline(a, ((1, 0), (0, 1)), 0.6, True)
    Image.fromarray(a).save(f"{out}/f{i:02d}.png")
print("frames", n)
