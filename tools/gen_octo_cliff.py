"""Vách đất kiểu ảnh mẫu chân núi của người dùng (v1.02): thớ đất/rễ dựng đứng, mỗi thớ có viền sáng bên trái,
khe tối giữa các thớ, đứt gãy ngang lác đác; và dải cỏ mọc thẳng lên ôm chân vách.
  assets/hd2d/octo/cliff_roots.png   (tile 2 chiều, chiếu triplanar lên vách bậc thềm)
  assets/hd2d/octo/grass_fringe.png  (RGBA, tile ngang; v=0 gốc cỏ ở dưới, ngọn ở trên)
Vẽ ở độ phân giải gốc rồi phóng 2x nearest."""
import numpy as np
from PIL import Image

OUT = "assets/hd2d/octo/"
rng = np.random.default_rng(2612)


def smooth_noise(n, cutoff, seed):
    r = np.random.default_rng(seed)
    f = np.fft.fft2(r.standard_normal((n, n)))
    k = np.sqrt(np.fft.fftfreq(n)[None, :] ** 2 + np.fft.fftfreq(n)[:, None] ** 2)
    f *= np.exp(-(k / cutoff) ** 2)
    o = np.real(np.fft.ifft2(f))
    o -= o.min()
    return o / max(1e-6, o.max())


def save2x(arr, name):
    mode = "RGBA" if arr.shape[2] == 4 else "RGB"
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode)
    im.resize((im.width * 2, im.height * 2), Image.NEAREST).save(OUT + name)


N = 128
COL = np.array([(38, 30, 24), (60, 46, 34), (84, 66, 48), (108, 86, 62), (134, 110, 80), (164, 140, 104), (196, 176, 136)], np.float32)
img = np.zeros((N, N, 3), np.float32)
warp = smooth_noise(N, 0.05, 11)
tone = smooth_noise(N, 0.04, 12)
# chia thành các thớ dọc rộng 3..7px, mép lượn theo nhiễu (tile ngang)
x = 0
edges = []
while x < N:
    w = int(rng.integers(3, 8))
    edges.append((x, min(N, x + w)))
    x += w
for (x0, x1) in edges:
    base = rng.uniform(0.22, 0.5)
    # mỗi thớ chia thành từng đoạn so le: đỉnh đoạn sáng bo tròn, tối dần xuống dưới (như vảy rễ trong ảnh mẫu)
    cuts = [0]
    while cuts[-1] < N:
        cuts.append(cuts[-1] + int(rng.integers(9, 22)))
    off = int(rng.integers(0, 12))
    for y in range(N):
        yy = (y + off) % N
        seg = max(c for c in cuts if c <= yy)
        nxt = min(c for c in cuts if c > yy)
        ty = (yy - seg) / max(1, nxt - seg)
        sh = int(round((warp[y, x0 % N] - 0.5) * 3.0))
        a_, b_ = x0 + sh, x1 + sh
        w = b_ - a_
        for xx in range(a_, b_):
            t = (xx - a_) / max(1, w - 1)
            v = base + 0.2 * (tone[y, xx % N] - 0.5) + 0.32 * (1.0 - ty) - 0.12
            v += 0.16 if t < 0.3 else (-0.18 if t > 0.78 else 0.0)
            if yy == seg and (t < 0.15 or t > 0.85):
                v = 0.08  # góc bo của đỉnh đoạn
            elif yy == seg:
                v = min(0.999, v + 0.15)
            if nxt - yy == 1:
                v = 0.02  # khe ngang dưới đoạn
            img[y, xx % N] = COL[int(np.clip(v, 0, 0.999) * len(COL))]
        img[y, b_ % N] = COL[0]
# vệt sáng ngắn dọc (chỗ rễ lồi bắt nắng như ảnh mẫu)
for _ in range(50):
    xx, y = int(rng.integers(0, N)), int(rng.integers(0, N))
    for k in range(int(rng.integers(2, 5))):
        img[(y + k) % N, xx] = COL[6] if k == 0 else COL[5]
# rêu lốm đốm
moss = smooth_noise(N, 0.07, 13)
m = moss > 0.7
img[m] = img[m] * 0.5 + np.array([74, 96, 44], np.float32) * 0.5
save2x(img, "cliff_roots.png")

# ---------------------------------------------------------------- dải cỏ chân vách (ngọn hướng lên)
# v1.02: cùng một kiểu với bụi cỏ sọc (grass_clump) theo yêu cầu "cỏ dùng 1 loại": lá ô liu xen nét tối, viền tối
W, H = 128, 32
fr = np.zeros((H, W, 4), np.float32)
GRASS = [(56, 74, 36), (70, 90, 40), (86, 106, 46), (102, 122, 52), (122, 138, 60), (146, 156, 76)]
for b in range(150):
    x = int(rng.integers(0, W))
    L = int(rng.integers(8, H - 2))
    lean = rng.uniform(-0.3, 0.3)
    for k in range(L):
        y = H - 1 - k
        xx = int(round(x + lean * k)) % W
        fr[y, xx, :3] = GRASS[min(5, 1 + k * 5 // L)]
        fr[y, xx, 3] = 255
a_ = fr[:, :, 3] > 0
edge = np.zeros_like(a_)
edge[:, 1:] |= a_[:, :-1] & ~a_[:, 1:]
edge[:, :-1] |= a_[:, 1:] & ~a_[:, :-1]
edge[:-1, :] |= a_[1:, :] & ~a_[:-1, :]
fr[edge] = (24, 40, 22, 255)
save2x(fr, "grass_fringe.png")
print("ok")
