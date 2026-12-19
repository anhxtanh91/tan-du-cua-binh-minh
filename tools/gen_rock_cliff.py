"""Sinh texture vách đá pixel-art (assets/hd2d/rock_cliff.png) cho Vách Đá phía Bắc & Hang Sói (v1.00).
Khối đá Voronoi kéo dài theo chiều ngang (phân lớp), mỗi khối đổ bóng sáng trên-trái, khe nứt tối, rêu lốm đốm.
Vẽ ở 128px rồi phóng 2x nearest cho hạt pixel giống cobble.png. Liền mạch (tile) theo cả 2 chiều."""
import numpy as np
from PIL import Image

N = 128
rng = np.random.default_rng(7)
pts = []
for _ in range(46):
    pts.append((rng.uniform(0, N), rng.uniform(0, N)))
pts = np.array(pts)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
best = np.full((N, N), 1e9, np.float32)
second = np.full((N, N), 1e9, np.float32)
idx = np.zeros((N, N), np.int32)
for i, (px, py) in enumerate(pts):
    for ox in (-N, 0, N):
        for oy in (-N, 0, N):
            dx = (xx - (px + ox)) * 0.55   # khối dẹt theo chiều ngang (phân lớp đá)
            dy = (yy - (py + oy))
            d = np.sqrt(dx * dx + dy * dy)
            m = d < best
            second = np.where(m, best, np.minimum(second, d))
            idx = np.where(m, i, idx)
            best = np.where(m, d, best)
edge = second - best
base_cols = np.array([[112, 104, 96], [98, 92, 88], [124, 114, 100], [90, 86, 84], [106, 100, 92]], np.float32)
col = base_cols[idx % len(base_cols)].copy()
# đổ bóng: lấy hướng từ tâm khối, sáng phía trên-trái
cx = pts[idx, 0]
cy = pts[idx, 1]
vx = ((xx - cx + N / 2) % N) - N / 2
vy = ((yy - cy + N / 2) % N) - N / 2
shade = (-vx * 0.35 - vy * 0.9) / 14.0
shade = np.clip(shade, -1, 1)
col *= (1.0 + 0.22 * shade)[..., None]
# khe nứt
crack = edge < 0.9
col[crack] = [52, 48, 46]
rim = (edge >= 0.9) & (edge < 2.0)
col[rim] *= 0.78
# hạt sỏi + rêu
noise = rng.random((N, N))
col[(noise > 0.965) & ~crack] *= 1.12
moss = (noise < 0.035) & ~crack & (shade > 0.2)
col[moss] = [86, 112, 62]
# lượng tử hoá về bảng màu nhỏ cho đúng chất pixel
levels = 24
col = np.clip(col, 0, 255)
q = (np.round(col / 255.0 * (levels - 1)) / (levels - 1) * 255.0).astype(np.uint8)
img = Image.fromarray(q, "RGB").resize((N * 2, N * 2), Image.NEAREST)
img.save("assets/hd2d/rock_cliff.png")
print("ok")
