"""Texture & sprite thiên nhiên kiểu Octopath (HD-2D) theo ảnh mẫu assets/source/octo_ref/ (v1.01):
  assets/hd2d/octo/grass_top.png    mặt cỏ trên các bậc đất (tile 2 chiều)
  assets/hd2d/octo/terrace_side.png vách đất đá của bậc thềm, rêu và cỏ rủ (tile ngang + dọc)
  assets/hd2d/octo/grass_lip.png    viền cỏ rủ xuống mép bậc (RGBA, tile ngang)
  assets/hd2d/octo/gravel_path.png  lối sỏi xám nhạt giữa các bậc thềm
  assets/hd2d/octo/pine_0..3.png    thông cao nhiều tầng lá, có viền tối 1px
  assets/hd2d/octo/grass_clump.png  bụi cỏ cao rải trên mặt đất
Vẽ ở độ phân giải gốc rồi phóng 2x nearest để hạt pixel đồng bộ với nhân vật."""
import numpy as np
from PIL import Image

OUT = "assets/hd2d/octo/"
rng = np.random.default_rng(1905)


def smooth_noise(n, cutoff, seed):
    """Nhiễu tần thấp tuần hoàn (tile được) bằng lọc FFT."""
    r = np.random.default_rng(seed)
    w = r.standard_normal((n, n))
    f = np.fft.fft2(w)
    ky = np.fft.fftfreq(n)[:, None]
    kx = np.fft.fftfreq(n)[None, :]
    k = np.sqrt(kx * kx + ky * ky)
    f *= np.exp(-(k / cutoff) ** 2)
    out = np.real(np.fft.ifft2(f))
    out -= out.min()
    out /= max(1e-6, out.max())
    return out


def save2x(arr, name):
    mode = "RGBA" if arr.shape[2] == 4 else "RGB"
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode)
    im = im.resize((im.width * 2, im.height * 2), Image.NEAREST)
    im.save(OUT + name)


def palette_map(v, cols):
    """v trong [0,1] -> chọn màu theo bậc (giữ chất pixel, không gradient mượt)."""
    cols = np.array(cols, np.float32)
    i = np.clip((v * len(cols)).astype(int), 0, len(cols) - 1)
    return cols[i]


# ---------------------------------------------------------------- mặt cỏ
N = 128
GRASS = [(56, 74, 36), (70, 90, 40), (86, 106, 46), (102, 122, 52), (122, 138, 60), (146, 156, 76)]
big = smooth_noise(N, 0.03, 1)
mid = smooth_noise(N, 0.09, 2)
v = 0.55 * big + 0.35 * mid + 0.10 * rng.random((N, N))
top = palette_map(v, GRASS)
# nét lá cỏ: vệt 1x3 sáng/tối
for _ in range(900):
    x, y = rng.integers(0, N), rng.integers(0, N)
    dark = rng.random() < 0.55
    c = np.array(GRASS[0] if dark else GRASS[5], np.float32)
    ln = rng.integers(2, 4)
    for k in range(ln):
        top[(y - k) % N, (x + (k if rng.random() < 0.3 else 0)) % N] = c
# hoa dại lác đác
for _ in range(26):
    x, y = rng.integers(0, N), rng.integers(0, N)
    top[y, x] = (236, 226, 150) if rng.random() < 0.6 else (230, 230, 236)
save2x(top, "grass_top.png")

# ---------------------------------------------------------------- vách bậc thềm
SIDE = [(44, 40, 34), (58, 52, 42), (72, 64, 50), (86, 78, 62), (102, 94, 76), (118, 110, 90)]
pts = np.stack([rng.uniform(0, N, 70), rng.uniform(0, N, 70)], 1)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
best = np.full((N, N), 1e9, np.float32)
second = np.full((N, N), 1e9, np.float32)
idx = np.zeros((N, N), np.int32)
for i, (px, py) in enumerate(pts):
    for ox in (-N, 0, N):
        for oy in (-N, 0, N):
            dx = (xx - (px + ox)) * 0.6
            dy = (yy - (py + oy)) * 1.1
            d = np.sqrt(dx * dx + dy * dy)
            m = d < best
            second = np.where(m, best, np.minimum(second, d))
            idx = np.where(m, i, idx)
            best = np.where(m, d, best)
edge = second - best
cy = pts[idx, 1]
vy = ((yy - cy + N / 2) % N) - N / 2
stone_v = 0.45 + 0.25 * ((idx * 37 % 11) / 10.0) - 0.035 * vy + 0.1 * smooth_noise(N, 0.08, 3)
side = palette_map(np.clip(stone_v, 0, 0.999), SIDE)
side[edge < 1.1] = SIDE[0]
moss = smooth_noise(N, 0.06, 4)
mm = (moss > 0.62) & (edge > 1.1)
side[mm] = side[mm] * 0.45 + np.array([70, 98, 46], np.float32) * 0.55
# cỏ mọc rủ trên mặt vách
for _ in range(160):
    x, y = rng.integers(0, N), rng.integers(0, N)
    if moss[y, x] < 0.45:
        continue
    for k in range(rng.integers(2, 6)):
        side[(y + k) % N, x] = GRASS[1 + (k == 0)]
save2x(side, "terrace_side.png")

# ---------------------------------------------------------------- viền cỏ rủ
W, H = 128, 32
lip = np.zeros((H, W, 4), np.float32)
lipv = 0.6 * smooth_noise(W, 0.08, 5)[:H, :] + 0.4 * rng.random((H, W))
base_len = 5 + (smooth_noise(W, 0.1, 6)[0] * 7).astype(int)
for x in range(W):
    L = int(base_len[x] + rng.integers(0, 6))
    for y in range(min(H, L)):
        t = y / max(1, L)
        c = np.array(palette_map(np.array([[lipv[y, x] * (1.0 - 0.6 * t)]]), GRASS)[0, 0])
        if y == 0:
            c = np.array(GRASS[5], np.float32)
        elif y == L - 1:
            c = np.array((34, 52, 28), np.float32)
        lip[y, x, :3] = c
        lip[y, x, 3] = 255
save2x(lip, "grass_lip.png")

# ---------------------------------------------------------------- lối sỏi
GRAV = [(104, 102, 92), (122, 120, 108), (140, 136, 122), (158, 154, 138), (176, 170, 152)]
g = 0.5 * smooth_noise(N, 0.05, 7) + 0.5 * rng.random((N, N))
path = palette_map(g, GRAV)
g = 0.7 * smooth_noise(N, 0.05, 7) + 0.3 * rng.random((N, N))
path = palette_map(g * 0.8 + 0.1, GRAV)
for _ in range(260):
    x, y = rng.integers(0, N - 3), rng.integers(0, N - 2)
    w2 = int(rng.integers(2, 4))
    path[y, x:x + w2] = GRAV[4]
    path[y + 1, x:x + w2] = GRAV[2]
    path[y + 2, x:x + w2] = GRAV[0]
save2x(path, "gravel_path.png")


# ---------------------------------------------------------------- cây thông
def pine(seed, w, h, tiers):
    r = np.random.default_rng(seed)
    img = np.zeros((h, w, 4), np.float32)
    PINE = [(16, 32, 28), (24, 48, 36), (34, 64, 44), (48, 84, 54), (70, 108, 64)]
    cx = w / 2
    trunk_h = int(h * 0.12)
    for y in range(h - trunk_h, h):
        for x in range(int(cx - 2), int(cx + 2)):
            img[y, x] = (*((74, 52, 38) if x < cx else (54, 38, 30)), 255)
    top_y = 2
    bot_y = h - trunk_h + 3
    tier_h = (bot_y - top_y) / ((tiers - 1) * 0.78 + 1.35)
    for t in range(tiers):
        y0 = top_y + t * tier_h * 0.78
        y1 = y0 + tier_h * 1.35
        half = (w * 0.5 - 2) * (0.30 + 0.70 * (t + 1) / tiers)
        for y in range(int(y0), min(h, int(y1))):
            f = (y - y0) / max(1.0, (y1 - y0))
            hw = half * (0.15 + 0.85 * f) + r.uniform(-1.2, 1.2)
            for x in range(int(cx - hw), int(cx + hw) + 1):
                if x < 0 or x >= w:
                    continue
                # mép dưới mỗi tầng răng cưa rủ xuống
                if f > 0.82 and r.random() < (f - 0.82) * 4.0:
                    continue
                side = (x - cx) / max(1.0, hw)
                light = 0.55 - 0.45 * side - 0.55 * f + r.uniform(-0.12, 0.12)
                ci = int(np.clip((light + 0.6) / 1.4 * len(PINE), 0, len(PINE) - 1))
                img[y, x] = (*PINE[ci], 255)
    # viền tối 1px
    a = img[:, :, 3] > 0
    out = img.copy()
    edge = np.zeros_like(a)
    edge[1:, :] |= a[:-1, :] & ~a[1:, :]
    edge[:-1, :] |= a[1:, :] & ~a[:-1, :]
    edge[:, 1:] |= a[:, :-1] & ~a[:, 1:]
    edge[:, :-1] |= a[:, 1:] & ~a[:, :-1]
    out[edge] = (14, 26, 22, 255)
    return out


for i, (w, h, t) in enumerate([(54, 124, 6), (46, 106, 5), (60, 140, 7), (40, 88, 4)]):
    save2x(pine(100 + i, w, h, t), "pine_%d.png" % i)

# ---------------------------------------------------------------- bụi cỏ cao
cw, ch = 24, 16
cl = np.zeros((ch, cw, 4), np.float32)
for b in range(22):
    x = int(rng.integers(2, cw - 2))
    L = int(rng.integers(5, ch))
    lean = rng.uniform(-0.35, 0.35)
    for k in range(L):
        y = ch - 1 - k
        xx2 = int(round(x + lean * k))
        if 0 <= xx2 < cw:
            c = GRASS[min(5, 1 + k * 5 // L)]
            cl[y, xx2] = (*c, 255)
a = cl[:, :, 3] > 0
edge = np.zeros_like(a)
edge[:, 1:] |= a[:, :-1] & ~a[:, 1:]
edge[:, :-1] |= a[:, 1:] & ~a[:, :-1]
edge[:-1, :] |= a[1:, :] & ~a[:-1, :]
cl[edge] = (24, 40, 22, 255)
save2x(cl, "grass_clump.png")
print("ok")
