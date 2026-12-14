"""Cắt lại NPC từ assets/source/npc_sheet.png với hệ số riêng cho từng nhân vật để cao bằng Kael (~37px đầu tới chân).
Mỗi frame nằm trong khung 44x48, đáy ô sheet trùng đáy khung (code dùng offset (-22, -45)).
Sau đó: sửa viền nhạt, đưa về bảng màu chung, viền 1px + dày phía dưới/phải, tạo lại frame thở/đi (gen_motion)."""
import os, subprocess, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sheet_common as sc

ROOT = os.path.join(HERE, "..")
OUT = os.path.join(ROOT, "assets/npc")
BASE_SCALE = 0.17
XS = [74, 274, 475, 675, 876, 1076, 1277, 1477, 1677]
YS = [(102, 344), (546, 778), (981, 1204)]
# hệ số theo nhân vật (số frame trong sheet)
K = {}
for f in range(1, 9): K[f] = 1.09     # lính gác (thân ~33px, không tính mũi giáo)
for f in range(9, 14): K[f] = 1.06    # nữ tu Lyra
for f in range(14, 17): K[f] = 1.10   # giáo phái hư không
for f in range(17, 21): K[f] = 1.06   # Garan
for f in (21, 22): K[f] = 1.06        # thương nhân
for f in (23, 24): K[f] = 1.10        # ông lão, bà lão (lưng còng)
W, H = 44, 48

P = np.load(os.path.join(HERE, "palette.npy")).astype(float)
BASE = np.array([40, 30, 28.0])
quant = lambda c: P[np.argmin(((P[None] - c[:, None]) ** 2).sum(-1), 1)]


def shift(x, dy, dx):
    o = np.zeros_like(x)
    h, w = x.shape[:2]
    o[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = x[max(-dy, 0):h + min(-dy, 0), max(-dx, 0):w + min(-dx, 0)]
    return o


def outline(a, dirs, mix, need_dark):
    rgb = a[..., :3].astype(float)
    m = a[..., 3] > 40
    glow = (rgb.max(2) > 232) & (rgb.mean(2) > 185)
    src = m & ~glow
    if need_dark:
        src &= rgb.mean(2) < 75
    acc = np.zeros(rgb.shape)
    cnt = np.zeros(m.shape)
    blocked = np.zeros(m.shape, bool)
    for dy, dx in dirs:
        s = shift(src, dy, dx)
        acc += shift(rgb, dy, dx) * s[..., None]
        cnt += s
        blocked |= shift(m & glow, dy, dx)
    cand = ~m & (cnt > 0) & ~blocked
    if cand.any():
        nb = acc[cand] / cnt[cand][:, None]
        a[cand, :3] = quant(mix * nb + (1 - mix) * BASE).astype(np.uint8)
        a[cand, 3] = 255
    return a


src = os.path.join(ROOT, "assets/source/npc_sheet.png")
A = np.asarray(Image.open(src).convert("RGBA")).copy()
pal = sc.palette(src)
n = 0
for (y0, y1) in YS:
    for c in range(len(XS) - 1):
        n += 1
        cell = A[y0 + 4:y1 - 3, XS[c] + 4:XS[c + 1] - 3].copy()
        rgb = cell[:, :, :3].astype(int)
        L = rgb.mean(2)
        S = rgb.max(2) - rgb.min(2)
        cell[sc.flood_border((L > 195) & (S < 40)), 3] = 0
        cell = sc.clean_full(cell, pal)
        o = sc.post(sc.down(cell, BASE_SCALE * K[n]))
        canvas = np.zeros((H, W, 4), np.uint8)
        h, w = o.shape[:2]
        x0 = (W - w) // 2
        y0c = H - h
        canvas[max(y0c, 0):, max(x0, 0):max(x0, 0) + min(w, W)] = o[max(-y0c, 0):, max(-x0, 0):max(-x0, 0) + min(w, W)]
        p = f"{OUT}/f{n:02d}.png"
        Image.fromarray(canvas).save(p)
        sc.fix(p)
        a = np.array(Image.open(p).convert("RGBA"))
        m = a[..., 3] > 0
        a[m, :3] = quant(a[m, :3].astype(float)).astype(np.uint8)
        a = outline(a, ((1, 0), (-1, 0), (0, 1), (0, -1)), 0.28, False)
        a = outline(a, ((1, 0), (0, 1)), 0.6, True)
        Image.fromarray(a).save(p)

g = os.path.join(HERE, "gen_motion.py")
for args in (["1", "25"], ["9", "26"], ["12", "27", "walk"], ["19", "32", "walk"], ["21", "37", "walk"],
             ["23", "42", "walk"], ["24", "47", "walk"], ["1", "52", "walk"]):
    subprocess.run([sys.executable, g, OUT] + args, check=True)
print("npc frames", n)


# Garan rèn: sheet vẽ cái đe lệch chỗ giữa 2 frame (f17, f18) -> dịch f18 cho đe đứng yên
def anvil_x(f):
    """tâm chân đe = tâm hàng thấp nhất của hình"""
    al = np.array(Image.open(f"{OUT}/f{f:02d}.png").convert("RGBA"))[..., 3] > 0
    y = np.where(al.any(1))[0].max()
    xs = np.where(al[y])[0]
    return (xs.min() + xs.max()) / 2.0


dx = int(round(anvil_x(17) - anvil_x(18)))
a18 = np.array(Image.open(f"{OUT}/f18.png").convert("RGBA"))
Image.fromarray(np.roll(a18, dx, axis=1)).save(f"{OUT}/f18.png")
print("garan f18 shift", dx)
