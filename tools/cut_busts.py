"""Tách nền ảnh bán thân hội thoại: Haldor, Orin (nền tối phẳng), cắt nền màu các nhân vật phụ,
dọn vết trắng của Bóng Ma, Malakor và thu các ảnh toàn thân về bán thân.

Ảnh gốc ở assets/source/portraits_full/, kết quả ở assets/portraits/<tên>.png: nền trong suốt, cao 456,
mép dưới bo và mờ dần như các ảnh bán thân khác.
Chạy: python3 tools/cut_busts.py   (cần opencv-python-headless, numpy, pillow)
"""
import os

import cv2
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = os.path.join(ROOT, "assets", "source", "portraits_full")
OUT = os.path.join(ROOT, "assets", "portraits")
H = 456


def cut(rgb, near=16, far=60):
    """Mặt nạ 0..1 của nhân vật trên nền một màu: nền lấy từ hai mép trên, tinh chỉnh bằng GrabCut."""
    h, w = rgb.shape[:2]
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    k = h // 12
    bg = np.median(np.concatenate([lab[:k, :k].reshape(-1, 3), lab[:k, -k:].reshape(-1, 3)]), axis=0)
    d = np.linalg.norm(lab - bg, axis=2)
    flat = cv2.blur(d, (5, 5))
    # nền chắc chắn: gần màu nền và nối liền với mép ảnh
    _, lbl = cv2.connectedComponents((flat < near).astype(np.uint8))
    edge = np.unique(np.concatenate([lbl[0], lbl[: h // 2, 0], lbl[: h // 2, -1]]))
    sure = np.isin(lbl, edge[edge > 0])
    m = np.full((h, w), cv2.GC_PR_FGD, np.uint8)
    m[sure] = cv2.GC_PR_BGD
    m[cv2.erode(sure.astype(np.uint8), np.ones((9, 9))) > 0] = cv2.GC_BGD
    m[cv2.erode((d > far).astype(np.uint8), np.ones((5, 5))) > 0] = cv2.GC_FGD
    cv2.grabCut(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    a = np.isin(m, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
    n, lbl, st, _ = cv2.connectedComponentsWithStats(a)
    a = (lbl == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    # lấp lỗ thủng nhỏ bên trong người
    n, lbl, st, _ = cv2.connectedComponentsWithStats(1 - a)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < h * w * 0.004:
            a[lbl == i] = 1
    return cv2.GaussianBlur(cv2.erode(a, np.ones((3, 3))).astype(np.float32), (3, 3), 0)


def key(rgb):
    """Mặt nạ trên nền xanh lá / xanh dương tô phẳng, kèm khử ánh nền dính ở viền."""
    f = rgb.astype(np.float32)
    bg = np.median(np.concatenate([f[:12, :12].reshape(-1, 3), f[:12, -12:].reshape(-1, 3)]), axis=0)
    ch = int(np.argmax(bg - bg.min() * 0.5))
    other = np.delete(f, ch, axis=2).max(axis=2)
    spill = np.clip(f[..., ch] - other, 0, None)
    full = bg[ch] - np.delete(bg, ch).max()
    a = np.clip(1 - spill / full * 1.15, 0, 1)
    a = np.clip((a - 0.3) / 0.6, 0, 1)
    a[a > 0.86] = 1
    out = f.copy()
    m = a > 0
    out[m] = np.clip((f[m] - (1 - a[m, None]) * bg) / a[m, None], 0, 255)
    out[..., ch] = np.minimum(out[..., ch], np.delete(out, ch, axis=2).max(axis=2) + 6)
    return out.astype(np.uint8), a


def dewhite(name, keep):
    """Ảnh cắt cũ còn sót nền trắng giữa khói, áo: bỏ mảng trắng, giữ phần trên `keep` cho thành bán thân."""
    p = np.array(Image.open(os.path.join(SRC, name + ".png")).convert("RGBA")).astype(np.float32)
    f, a = p[..., :3], p[..., 3] / 255
    if name in ("wraith", "malakor"):
        lo, hi = f.min(axis=2), f.max(axis=2)
        grey = np.clip(1 - (hi - lo) / 60, 0, 1)
        white = np.clip((lo - 120) / 110, 0, 1) * grey          # khói vẽ trên giấy trắng: càng trắng càng trong
        a = a * (1 - white)
        u = np.clip(a / np.maximum(p[..., 3] / 255, 0.01), 0.15, 1)[..., None]
        f = np.where(white[..., None] > 0, np.clip((f - (1 - u) * 255) / u, 0, 255), f)
        n, lbl, st, _ = cv2.connectedComponentsWithStats((p[..., 3] > 40).astype(np.uint8))
        big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
        for i in range(1, n):                                   # chữ sót ở góc ảnh gốc
            if i != big and st[i, 1] < 60:
                a[lbl == i] = 0
    finish(f.astype(np.uint8), a.astype(np.float32), name, (0.24, 0, 0.88, keep) if name == "malakor" else (0, 0, 1, keep))


def pixel(rgb, a, cell=4, colors=56):
    """Đưa tranh nét mềm về lối vẽ của Haldor, Orin: điểm ảnh vuông rõ, sáng gắt một bên, chấm caro giữa hai sắc độ."""
    h, w = (v // cell * cell for v in a.shape)
    f, a = rgb[:h, :w].astype(np.float32), a[:h, :w]
    soft = cv2.GaussianBlur(f, (0, 0), 14)
    f = soft * 1.0 + (f - soft) * 1.55                                    # nếp nhăn, sợi vải nổi hơn
    f = 255 * np.clip(f / 255, 0, 1) ** 1.12                              # tối và đậm hơn
    grey = f.mean(axis=2, keepdims=True)
    f = grey + (f - grey) * 0.98
    lit = np.linspace(1.08, 0.76, w)[None, ::-1, None]                    # sáng từ phía mặt đang nhìn
    f = np.clip(f * lit * np.array([1.0, 0.98, 0.94]), 0, 255)
    small = cv2.resize(f, (w // cell, h // cell), interpolation=cv2.INTER_AREA)
    sa = cv2.resize(a, (w // cell, h // cell), interpolation=cv2.INTER_AREA)
    small = np.clip(small + (small - cv2.GaussianBlur(small, (0, 0), 1.0)) * 0.9, 0, 255)
    body = small[sa > 0.85].astype(np.float32)
    _, _, pal = cv2.kmeans(body[:: max(1, len(body) // 9000)], colors, None, (3, 25, 0.5), 2, cv2.KMEANS_PP_CENTERS)
    yy, xx = np.mgrid[: h // cell, : w // cell]
    dither = (((xx + yy) % 2) - 0.5)[..., None] * 13
    d = ((small + dither)[:, :, None, :] - pal[None, None]) ** 2
    out = pal[d.sum(axis=3).argmin(axis=2)].astype(np.uint8)
    up = lambda m: np.kron(m, np.ones((cell, cell), m.dtype))
    return np.dstack([up(out[..., i]) for i in range(3)]), up((sa > 0.85).astype(np.float32))


def finish(rgb, a, name, box=None, fade=True, sharpen=False, round_=70):
    """Cắt theo box (tỉ lệ), thu về cao 456, bo và làm mờ mép dưới."""
    h, w = a.shape
    if box:
        x0, y0, x1, y1 = (int(v * s) for v, s in zip(box, (w, h, w, h)))
        rgb, a = rgb[y0:y1, x0:x1], a[y0:y1, x0:x1]
    ys, xs = np.where(a > 0.05)
    rgb, a = rgb[ys.min():ys.max() + 1, xs.min():xs.max() + 1], a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    W = round(a.shape[1] * H / a.shape[0])
    im = Image.fromarray(np.dstack([rgb, (a * 255).astype(np.uint8)])).convert("RGBa").resize((W, H), Image.LANCZOS).convert("RGBA")
    if sharpen:
        im = im.filter(ImageFilter.UnsharpMask(3, 130, 2))
    p = np.array(im)
    if fade:
        rng = np.random.default_rng(7)
        jag = np.convolve(rng.normal(0, 1, W), np.ones(9) / 9, mode="same") * 9
        x = np.abs(np.linspace(-1, 1, W))
        edge = H - 6 - round_ * np.clip((x - 0.45) / 0.55, 0, 1) ** 2 + jag - 6
        y = np.arange(H)[:, None]
        p[..., 3] = (p[..., 3] * np.clip((edge[None] - y) / 16 + 0.5, 0, 1)).astype(np.uint8)
    Image.fromarray(p).save(os.path.join(OUT, name + ".png"))
    print(name, W, H)


def load(name):
    im = Image.open(os.path.join(SRC, name)).convert("RGB")
    im.thumbnail((1024, 1024), Image.LANCZOS)
    return np.array(im)


if __name__ == "__main__":
    for src, name, box in (("haldor.webp", "haldor", (0, 0, 1, 0.86)), ("orin_bees.webp", "orin_bees", None)):
        rgb = load(src)
        a = cut(rgb)
        if name == "orin_bees":                                 # tấm lưới che ong: nhìn xuyên qua được
            lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
            d = np.linalg.norm(lab - np.median(lab[:80, :80].reshape(-1, 3), axis=0), axis=2)
            veil = np.zeros_like(a)
            veil[: int(a.shape[0] * 0.56)] = 1
            veil[:, int(a.shape[1] * 0.33): int(a.shape[1] * 0.69)] = 0
            a = a * (1 - veil * np.clip((26 - cv2.blur(d, (3, 3))) / 14, 0, 1) * 0.85)
        finish(rgb, a, name, box, fade=src.startswith("haldor"))
    for name in ("eron", "mira"):                               # nền than tối, vai chạm mép ảnh
        rgb = load(name + ".png")
        a = cut(rgb, 9, 40)
        # khe hở giữa tóc và má: mảng phẳng đúng màu nền nằm lọt bên trong
        lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
        hole = (cv2.blur(np.linalg.norm(lab - np.median(lab[:60, :60].reshape(-1, 3), axis=0), axis=2), (7, 7)) < 9).astype(np.uint8)
        hole[int(len(hole) * 0.56):] = 0
        n, lbl, st, mid = cv2.connectedComponentsWithStats(hole)
        for i in range(1, n):                                   # vết nhọ trên má cũng gần màu nền: chỉ lấy khe lớn phía sau gáy
            if st[i, cv2.CC_STAT_AREA] < 500 or mid[i][0] < 0.69 * rgb.shape[1]:
                hole[lbl == i] = 0
        a = a * (1 - cv2.GaussianBlur(cv2.dilate(hole, np.ones((5, 5))).astype(np.float32), (3, 3), 0))
        finish(rgb, a, name, round_=175)
    for name, box in (("refugee_woman", (0.12, 0.05, 0.88, 0.80)), ("village_boy", (0.12, 0.05, 0.88, 0.86))):
        rgb = load(name + ".png")
        rgb = rgb[14:-14, 14:-14]                                # viền trắng quanh ảnh gốc
        h, w = rgb.shape[:2]
        rgb, a = key(rgb)
        y0, y1, x0, x1 = int(box[1] * h), int(box[3] * h), int(box[0] * w), int(box[2] * w)
        finish(*pixel(rgb[y0:y1, x0:x1], a[y0:y1, x0:x1], cell=3), name, round_=150)
    finish(*key(load("clara.png")), "clara")
    for name, keep in (("wraith", 0.72), ("malakor", 0.62), ("aelion", 0.74), ("lyra_dark", 0.72), ("thrain", 0.84)):
        dewhite(name, keep)
