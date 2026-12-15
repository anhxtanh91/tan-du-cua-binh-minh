"""Nền từ bộ tile của bạn (assets/source/tiles_ground_v2.png): cỏ, đất, đá cuội.

1. Cắt khối 3x3 tile, xoá đường lưới của tờ giấy kẻ ô (inpaint), thu nhỏ 1/4, gom về ~14 màu cho rõ pixel.
2. Ghép ngẫu nhiên kiểu "image quilting" (Efros-Freeman, cắt theo đường sai khác nhỏ nhất, có lật ngang)
   để ra ảnh lớn không lặp lộ: assets/env/ground_grass_big.png (2048x1408), hàng 0 (đất) và 5 (đá cuội)
   của assets/world/terrain_atlas.png.
3. Tô lại đường đất và quảng trường của làng trong assets/env/ground_paths.png
   (bản gốc v13 giữ ở assets/source/ground_paths_v13.png).
Chạy: python3 tools/gen_ref_textures.py   (cần numpy, scipy, opencv, pillow)
"""
import os

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(__file__), "..")
SHEET = os.path.join(ROOT, "assets/source/tiles_ground_v2.png")
BLOCKS = {"grass": (105, 383, 512, 790), "dirt": (105, 848, 512, 1255), "cobble": (1077, 383, 1484, 790)}
EXT = os.path.join(ROOT, "assets/source/tiles_ext_v3.png")
EXT_BLOCKS = {"gravel": (934, 528, 1175, 768)}   # toạ độ ảnh hiển thị 2576 rộng
rng = np.random.default_rng(3)


def clean_block(im, box):
    x0, y0, x1, y1 = box
    b = im[y0:y1, x0:x1].copy()
    L = b.astype(np.float32).mean(2)

    def lines(A):
        res = np.zeros(A.shape[1], bool)
        for i in range(4, A.shape[1] - 4):
            ref = np.maximum(A[:, i - 3], A[:, i + 3])
            if (A[:, i] < ref - 2).mean() > 0.72:
                res[i] = True
        return res

    mask = np.zeros(L.shape, np.uint8)
    for i in np.nonzero(lines(L))[0]:
        mask[:, max(i - 1, 0):i + 2] = 1
    for i in np.nonzero(lines(L.T))[0]:
        mask[max(i - 1, 0):i + 2, :] = 1
    mask[:4], mask[-4:], mask[:, :4], mask[:, -4:] = 1, 1, 1, 1
    return cv2.inpaint(b, mask, 5, cv2.INPAINT_TELEA)[6:-6, 6:-6]


def shrink_quantize(a, k=14, f=4.0):
    s = np.asarray(Image.fromarray(a).resize((int(a.shape[1] / f), int(a.shape[0] / f)), Image.BOX)).astype(np.float32)
    px = s.reshape(-1, 3).copy()
    _, lab, c = cv2.kmeans(px, k, None, (3, 30, 0.5), 4, cv2.KMEANS_PP_CENTERS)
    return c.astype(np.uint8)[lab.ravel()].reshape(s.shape)


def min_cut(err):
    """Đường cắt dọc chi phí nhỏ nhất qua err (h x w) -> mặt nạ True = lấy patch mới."""
    h, w = err.shape
    E = err.copy()
    for y in range(1, h):
        prev = E[y - 1]
        left = np.r_[np.inf, prev[:-1]]
        right = np.r_[prev[1:], np.inf]
        E[y] += np.minimum(np.minimum(left, prev), right)
    path = np.zeros(h, int)
    path[-1] = int(np.argmin(E[-1]))
    for y in range(h - 2, -1, -1):
        x = path[y + 1]
        lo, hi = max(x - 1, 0), min(x + 2, w)
        path[y] = lo + int(np.argmin(E[y, lo:hi]))
    m = np.zeros((h, w), bool)
    for y in range(h):
        m[y, path[y]:] = True
    return m


def quilt(src, H, W, P=28, O=7, cands=160, flip=True):
    src = src.astype(np.float32)
    srcs = [src, src[:, ::-1]] if flip else [src]
    sh, sw = src.shape[:2]
    # tất cả patch ứng viên dựng sẵn để so nhanh
    allp = []
    for s in srcs:
        for sy in range(0, sh - P + 1):
            for sx in range(0, sw - P + 1):
                allp.append((s, sy, sx))
    step = P - O
    ny, nx = (H - O) // step + 1, (W - O) // step + 1
    out = np.zeros((ny * step + O, nx * step + O, 3), np.float32)
    for j in range(ny):
        for i in range(nx):
            y, x = j * step, i * step
            idx = rng.choice(len(allp), cands, replace=False)
            pts = np.stack([allp[k][0][allp[k][1]:allp[k][1] + P, allp[k][2]:allp[k][2] + P] for k in idx])
            e = rng.random(cands) * 1e-3
            if i > 0:
                e += ((pts[:, :, :O] - out[None, y:y + P, x:x + O]) ** 2).sum((1, 2, 3))
            if j > 0:
                e += ((pts[:, :O, :] - out[None, y:y + O, x:x + P]) ** 2).sum((1, 2, 3))
            # chọn ngẫu nhiên trong nhóm tốt nhất để tránh lặp
            good = np.argsort(e)[:6]
            best = pts[good[rng.integers(len(good))]]
            if i == 0 and j == 0:
                out[y:y + P, x:x + P] = best
                continue
            mask = np.ones((P, P), bool)
            if i > 0:
                err = ((best[:, :O] - out[y:y + P, x:x + O]) ** 2).sum(2)
                mask[:, :O] &= min_cut(err)
            if j > 0:
                err = ((best[:O, :] - out[y:y + O, x:x + P]) ** 2).sum(2)
                mask[:O, :] &= min_cut(err.T).T
            reg = out[y:y + P, x:x + P]
            reg[mask] = best[mask]
    return out[:H, :W].astype(np.uint8)


def main():
    im = np.asarray(Image.open(SHEET).convert("RGB"))
    src = {k: shrink_quantize(clean_block(im, b), f=(2.6 if k == "cobble" else 4.0)) for k, b in BLOCKS.items()}
    grass = quilt(src["grass"], 1408, 2048, P=30, O=8, cands=120)
    Image.fromarray(np.dstack([grass, np.full(grass.shape[:2], 255, np.uint8)])).save(
        os.path.join(ROOT, "assets/env/ground_grass_big.png"))
    dirt = quilt(src["dirt"], 256, 256, P=30, O=8, cands=200)
    cob = quilt(src["cobble"], 256, 256, P=44, O=12, cands=250, flip=False)
    atlas_p = os.path.join(ROOT, "assets/world/terrain_atlas.png")
    at = np.asarray(Image.open(atlas_p).convert("RGB")).copy()
    at[0:256] = dirt
    at[5 * 256:6 * 256] = cob
    # bộ tile mở rộng (assets/source/tiles_ext_v3.png): hàng 9 sỏi dăm (đường núi)
    ext = np.asarray(Image.open(EXT).convert("RGB"))
    K = ext.shape[1] / 2576.0
    eb = {k: tuple(int(v * K) for v in b) for k, b in EXT_BLOCKS.items()}
    grav = quilt(shrink_quantize(clean_block(ext, eb["gravel"]), f=3.2), 256, 256, P=30, O=8, cands=200)
    at = np.concatenate([at[:9 * 256], grav], 0)
    Image.fromarray(at).save(atlas_p)
    orig = os.path.join(ROOT, "assets/source/ground_paths_v13.png")
    pp = os.path.join(ROOT, "assets/env/ground_paths.png")
    gp = np.asarray(Image.open(orig).convert("RGBA")).copy()
    H, W = gp.shape[:2]
    alpha = gp[..., 3] > 0
    lab, n = nd.label(alpha)
    sizes = nd.sum(alpha, lab, range(1, n + 1))
    road = lab == (int(np.argmax(sizes)) + 1)
    yy, xx = np.mgrid[0:H, 0:W]
    plaza = alpha & ((xx - 720) ** 2 + (yy - 920) ** 2 < 90 ** 2)
    outline = np.abs(gp[..., :3].astype(int) - np.array([59, 52, 47])).sum(2) < 10
    td = np.tile(dirt, (H // 256 + 1, W // 256 + 1, 1))[:H, :W]
    tc = np.tile(cob, (H // 256 + 1, W // 256 + 1, 1))[:H, :W]
    m = road & ~outline
    gp[m, :3] = td[m]
    m = plaza & ~outline
    gp[m, :3] = tc[m]
    Image.fromarray(gp).save(pp)
    os.makedirs("/tmp/aeth", exist_ok=True)
    Image.fromarray(np.concatenate([dirt, cob, grass[:256, :256]], 1)).resize((1536, 512), Image.NEAREST).save("/tmp/aeth/tex_preview.png")
    Image.fromarray(grass[:400, :700]).resize((1400, 800), Image.NEAREST).save("/tmp/aeth/grass_preview.png")


if __name__ == "__main__":
    main()
