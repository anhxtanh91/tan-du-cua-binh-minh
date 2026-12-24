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


def finish(rgb, a, name, box=None, fade=True, sharpen=False):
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
        edge = H - 6 - 70 * np.clip((x - 0.45) / 0.55, 0, 1) ** 2 + jag - 6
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
    for name in ("eron", "mira", "refugee_woman", "village_boy", "clara"):
        if os.path.exists(os.path.join(SRC, name + ".png")):
            rgb = np.array(Image.open(os.path.join(SRC, name + ".png")).convert("RGB"))
            finish(*key(rgb), name, sharpen=True)
    for name, keep in (("wraith", 0.72), ("malakor", 0.62), ("aelion", 0.74), ("lyra_dark", 0.72), ("thrain", 0.84)):
        dewhite(name, keep)
