"""Khúc gỗ đổ ở Vách Đá (v1.02, người dùng: "xấu quá, vẽ chi tiết thêm").
  assets/hd2d/octo/log_bark.png : vỏ cây (u = dọc thân, v = quanh chu vi), rãnh vỏ dọc thân, mắt gỗ, rêu phủ mặt trên
  assets/hd2d/octo/log_end.png  : mặt cắt đầu khúc gỗ, vân vòng tuổi, vết nứt toả, viền vỏ
Vẽ độ phân giải gốc, phóng 2x nearest."""
import numpy as np
from PIL import Image

OUT = "assets/hd2d/octo/"
rng = np.random.default_rng(77)
BARK = np.array([(50, 36, 28), (76, 56, 40), (102, 76, 54), (128, 98, 70), (156, 124, 90), (188, 158, 118)], np.float32)
MOSS = np.array([(46, 70, 30), (66, 96, 38), (92, 124, 48), (124, 152, 62)], np.float32)


def save2x(arr, name):
    mode = "RGBA" if arr.shape[2] == 4 else "RGB"
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode)
    im.resize((im.width * 2, im.height * 2), Image.NEAREST).save(OUT + name)


W, H = 160, 48  # u dọc thân, v quanh chu vi (v=0 và v=H nối nhau)
img = np.zeros((H, W, 3), np.float32)
# các dải vỏ chạy dọc thân, rộng 2..5px, mép lượn nhẹ, đứt đoạn
y = 0
while y < H:
    bw = int(rng.integers(2, 6))
    base = rng.uniform(0.3, 0.65)
    ph = rng.uniform(0, 6.28)
    seg_len = int(rng.integers(14, 40))
    for x in range(W):
        wob = int(round(np.sin(x * 0.07 + ph) * 1.2))
        brk = (x + int(ph * 10)) % seg_len == 0
        for k in range(bw):
            yy = (y + k + wob) % H
            t = k / max(1, bw - 1)
            v = base + (0.22 if t < 0.35 else (-0.15 if t > 0.75 else 0)) + rng.uniform(-0.06, 0.06)
            if brk:
                v = 0.05
            img[yy, x] = BARK[int(np.clip(v, 0, 0.999) * len(BARK))]
        img[(y + bw + wob) % H, x] = BARK[0]  # rãnh tối
    y += bw + 1
# chiếu sáng theo chu vi: v ~ H*0.25 là mặt trên (sáng), H*0.75 mặt dưới (tối)
for yy in range(H):
    lit = np.cos((yy / H - 0.25) * 2 * np.pi)
    img[yy] *= 0.86 + 0.22 * lit
# mắt gỗ
for _ in range(5):
    kx, ky = rng.integers(8, W - 8), rng.integers(4, H // 2 + 4)
    for dy in range(-3, 4):
        for dx in range(-4, 5):
            d = (dx / 4.0) ** 2 + (dy / 3.0) ** 2
            if d <= 1:
                c = BARK[0] if d > 0.7 else (BARK[4] if d < 0.25 else BARK[2])
                img[(ky + dy) % H, (kx + dx) % W] = c
# rêu phủ mảng trên lưng khúc gỗ
for _ in range(240):
    mx = rng.integers(0, W)
    my = int(np.clip(rng.normal(H * 0.22, H * 0.07), 0, H - 1))
    for k in range(int(rng.integers(1, 4))):
        img[(my + k) % H, (mx + rng.integers(-1, 2)) % W] = MOSS[int(rng.integers(0, 4))]
save2x(img, "log_bark.png")

# ---------------------------------------------------------------- mặt cắt
S = 40
end = np.zeros((S, S, 4), np.float32)
c = (S - 1) / 2.0
RING = np.array([(120, 84, 52), (150, 112, 72), (178, 140, 94), (204, 168, 116)], np.float32)
for yy in range(S):
    for xx in range(S):
        dx, dy = xx - c, yy - c
        d = np.hypot(dx, dy)
        ang = np.arctan2(dy, dx)
        rr = d + 0.8 * np.sin(ang * 3 + 1.0) * (d / c)
        if d > c + 0.3:
            continue
        if d > c - 2.2:
            col = BARK[1] if d > c - 1.0 else BARK[3]
        else:
            ring = int(rr / 2.3)
            col = RING[3 - (ring % 2) - (1 if d > c * 0.6 else 0)]
            if ring % 2 == 0 and (rr / 2.3 - ring) < 0.3:
                col = RING[0]
            if d < 1.5:
                col = RING[0]
            # nắng chiếu mặt cắt từ trên-trái
            col = col * (1.0 + 0.12 * (-dx - dy) / c)
        end[yy, xx, :3] = col
        end[yy, xx, 3] = 255
# vết nứt toả từ tâm
for a0 in rng.uniform(0, 2 * np.pi, 4):
    for t in np.linspace(1.5, c - 3, 22):
        a = a0 + 0.08 * np.sin(t)
        xx, yy = int(round(c + np.cos(a) * t)), int(round(c + np.sin(a) * t))
        end[yy, xx, :3] = (70, 46, 30)
save2x(end, "log_end.png")
print("ok")
