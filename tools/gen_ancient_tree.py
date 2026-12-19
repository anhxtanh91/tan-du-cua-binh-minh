"""Cây cổ thụ khổng lồ ở Khu Rừng Thiêng (v1.02, người dùng: "cây này cho thành cây cổ thụ").
Thân sồi già to bè, vặn xoắn, nhiều thớ vỏ sâu, bướu và hốc; rễ lớn trồi lên bò toả ra đất; cành chính
vươn ngang; tán lá rộng nhiều tầng vòm (từng chùm lá có mép sáng nắng trái, lòng tối); rêu và dây leo rủ.
Ra assets/hd2d/octo/ancient_tree.png (vẽ độ phân giải gốc, phóng 2x nearest, viền tối 1px)."""
import numpy as np
from PIL import Image
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "hd2d", "octo", "ancient_tree.png")
rng = np.random.default_rng(1991)
W, H = 200, 210
yy, xx = np.mgrid[0:H, 0:W].astype(float)
img = np.zeros((H, W, 4), np.float32)
P = lambda *c: np.array(c, np.float32)
BARK = [P(30, 22, 20), P(46, 34, 28), P(64, 48, 36), P(86, 66, 48), P(110, 88, 64), P(138, 114, 84)]
MOSS = [P(48, 70, 34), P(70, 96, 42), P(98, 124, 54)]
LEAF = [P(14, 30, 22), P(22, 44, 28), P(32, 60, 34), P(46, 80, 40), P(64, 102, 46), P(88, 126, 54), P(120, 152, 66), P(160, 184, 90)]
cx = W / 2


def put(y, x, col):
    if 0 <= x < W and 0 <= y < H:
        img[y, x, :3] = col
        img[y, x, 3] = 255


# ---------------- thân + rễ: mặt cắt ngang rộng dần xuống gốc, mép lượn bướu
trunk_top, base = 92, H - 14
for y in range(trunk_top, base + 1):
    t = (y - trunk_top) / (base - trunk_top)
    hw = 13 + 8 * t + 34 * t ** 4  # loe mạnh ở gốc thành rễ
    wob_l = 3 * np.sin(y * 0.11) + 2 * np.sin(y * 0.31 + 1)
    wob_r = 3 * np.sin(y * 0.13 + 2) + 2 * np.sin(y * 0.27)
    xl, xr = cx - hw + wob_l, cx + hw + wob_r
    for x in range(int(xl), int(xr) + 1):
        u = (x - xl) / max(1, xr - xl)  # 0 trái .. 1 phải
        # thớ vỏ dọc xoắn nhẹ
        ridge = np.sin((x - cx) * 0.55 + y * 0.06 + 2 * np.sin(y * 0.04)) * 0.5 + 0.5
        v = 0.72 - 0.62 * u + 0.2 * (ridge - 0.5) + rng.uniform(-0.05, 0.05)
        if ridge < 0.16:
            v = 0.02  # khe sâu giữa các thớ
        put(y, x, BARK[int(np.clip(v, 0, 0.999) * len(BARK))])
# rễ lớn trồi lên bò ra hai bên
for (sx, ex, ey, r0) in [(cx - 30, 8, base + 6, 7), (cx - 14, cx - 46, base + 10, 5), (cx + 28, W - 10, base + 5, 7),
                         (cx + 12, cx + 52, base + 11, 5), (cx, cx - 6, base + 12, 6)]:
    for t in np.linspace(0, 1, 120):
        x = sx + (ex - sx) * t
        y = base - 18 + (ey - base + 18) * (t ** 0.6) + 3 * np.sin(t * 7)
        r = r0 * (1 - 0.75 * t)
        for dy in range(-int(r) - 1, int(r) + 2):
            for dx in range(-1, 2):
                if dy * dy <= r * r:
                    s = (dy + r) / (2 * r + 0.01)
                    put(int(y + dy), int(x + dx), BARK[4 if s < 0.3 else (3 if s < 0.55 else (2 if s < 0.8 else 1))])
# hốc cây tối hình bầu dục + bướu
for y in range(140, 162):
    for x in range(int(cx - 6), int(cx + 6)):
        if ((x - cx + 0.5) / 6) ** 2 + ((y - 151) / 11) ** 2 <= 1:
            put(y, x, P(14, 10, 10) if ((x - cx + 0.5) / 4.8) ** 2 + ((y - 152) / 9.5) ** 2 <= 1 else BARK[4])
for (bx, by) in [(cx - 18, 120), (cx + 16, 168)]:
    for y in range(int(by - 5), int(by + 6)):
        for x in range(int(bx - 6), int(bx + 7)):
            d = ((x - bx) / 6) ** 2 + ((y - by) / 5) ** 2
            if d <= 1:
                put(y, x, BARK[int(np.clip(0.9 - 0.7 * (y - by + 5) / 10 - 0.1 * d, 0, 0.999) * 6)])
# rêu bám phía trên rễ và nửa trái thân
for _ in range(900):
    x = int(rng.normal(cx - 10, 26)); y = int(rng.uniform(trunk_top, base + 8))
    if 0 <= x < W and 0 <= y < H and img[y, x, 3] > 0 and rng.random() < 0.5 + 0.4 * (y > base - 20):
        img[y, x, :3] = MOSS[int(rng.integers(0, 3))]
# ---------------- cành chính vươn ngang
for (x0, y0, x1, y1, r0) in [(cx - 6, 104, cx - 70, 66, 6), (cx + 6, 100, cx + 74, 62, 6), (cx, 96, cx - 10, 40, 6),
                             (cx - 40, 84, cx - 60, 48, 3.5), (cx + 40, 80, cx + 58, 44, 3.5)]:
    for t in np.linspace(0, 1, 160):
        x = x0 + (x1 - x0) * t + 5 * np.sin(t * 5)
        y = y0 + (y1 - y0) * t
        r = r0 * (1 - 0.6 * t)
        for dy in range(-int(r) - 1, int(r) + 2):
            if dy * dy <= r * r:
                s = (dy + r) / (2 * r + 0.01)
                put(int(y + dy), int(x), BARK[4 if s < 0.35 else (2 if s < 0.75 else 1)])

# ---------------- tán lá: nhiều vòm chùm lá, vẽ từ sau ra trước
def clump(cx0, cy0, rx, ry, shade0):
    # thân chùm: lòng tối
    for y in range(int(cy0 - ry), int(cy0 + ry) + 1):
        for x in range(int(cx0 - rx), int(cx0 + rx) + 1):
            d = ((x - cx0) / rx) ** 2 + ((y - cy0) / ry) ** 2
            wob = 0.12 * np.sin(np.arctan2(y - cy0, x - cx0) * 7 + cx0)
            if d <= 1 + wob:
                ty = (y - (cy0 - ry)) / (2 * ry)
                tx = (x - (cx0 - rx)) / (2 * rx)
                v = shade0 + 0.42 * (0.5 - ty) + 0.22 * (0.5 - tx) + rng.uniform(-0.07, 0.07)
                put(y, x, LEAF[int(np.clip(v, 0, 0.999) * len(LEAF))])
    # chùm lá nhỏ nổi trên bề mặt phía trên-trái (bắt nắng)
    for _ in range(int(rx * ry * 0.09)):
        a = rng.uniform(np.pi * 0.9, np.pi * 2.1)
        d = rng.uniform(0.3, 0.95)
        lx, ly = cx0 + np.cos(a) * rx * d, cy0 + np.sin(a) * ry * d
        for k in range(int(rng.integers(3, 7))):
            ang = rng.uniform(0, np.pi)
            for j in range(3):
                put(int(ly + np.sin(ang) * j * 0.6), int(lx + np.cos(ang) * j), LEAF[min(7, int((shade0 + 0.5) * 8) - j)])


canopy = [(cx - 62, 58, 30, 22, 0.18), (cx + 64, 54, 30, 22, 0.15), (cx - 8, 30, 38, 24, 0.2), (cx + 30, 40, 30, 20, 0.22),
          (cx - 36, 44, 32, 22, 0.3), (cx + 52, 72, 26, 16, 0.25), (cx - 72, 80, 24, 15, 0.3), (cx + 6, 62, 44, 26, 0.34),
          (cx - 30, 76, 30, 16, 0.38), (cx + 34, 84, 28, 14, 0.32), (cx - 4, 18, 26, 16, 0.42)]
for c in canopy:
    clump(*c)
# dây leo rủ từ tán xuống
for _ in range(16):
    x = int(rng.uniform(cx - 85, cx + 85)); y0 = int(rng.uniform(70, 96))
    L = int(rng.integers(10, 34))
    for k in range(L):
        xx_ = x + int(1.5 * np.sin(k * 0.3))
        if img[y0 + k, xx_, 3] == 0 or k > 3:
            put(y0 + k, xx_, MOSS[1] if k % 3 else MOSS[2])
# ---------------- viền tối 1px
a = img[:, :, 3] > 0
e = np.zeros_like(a)
e[1:, :] |= a[:-1, :] & ~a[1:, :]
e[:-1, :] |= a[1:, :] & ~a[:-1, :]
e[:, 1:] |= a[:, :-1] & ~a[:, 1:]
e[:, :-1] |= a[:, 1:] & ~a[:, :-1]
img[e, :3] = P(10, 14, 12)
img[e, 3] = 255
# cỏ mọc quanh gốc (cùng kiểu bụi cỏ sọc)
for _ in range(110):
    x = int(rng.integers(6, W - 6)); L = int(rng.integers(3, 8))
    for k in range(L):
        put(H - 2 - k, x, [P(70, 90, 40), P(102, 122, 52), P(146, 156, 76)][min(2, k * 3 // L)])
Image.fromarray(img.astype(np.uint8), "RGBA").resize((W * 2, H * 2), Image.NEAREST).save(OUT)
print("ok")
