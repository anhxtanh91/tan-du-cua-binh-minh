"""Cắt nhà, sạp, dân, gà... từ ảnh mẫu chợ của người dùng (assets/source/market_ref.png, 2720x1530)
bằng GrabCut, thu nhỏ theo tỉ lệ Kael (Kael trong ảnh ~154px -> 46px), đặt gốc ở chân vật.
Toạ độ trong bảng là toạ độ ảnh hiển thị 2000x1125 (nhân 1.36 ra ảnh gốc).
Ghi assets/env/mref/*.png và scripts/market_layout.gd (vị trí tương đối so với tâm đài phun nước)."""
import cv2, numpy as np, os, sys
from scipy import ndimage as ndi
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets/source/market_ref.png")
OUT = os.path.join(ROOT, "assets/env/mref")
K = 1.36            # hiển thị -> gốc
SC = 0.30           # gốc -> game
ORIGIN = (1000, 760)  # tâm đài phun nước (hiển thị)

# tên: (hộp, chân, loại, [vùng nền chắc chắn], [vùng vật chắc chắn])
OBJ = {
 "fountain":   ((866, 628, 1138, 840), (1000, 800), "fountain", [], [("e", 1001, 752, 128, 80), (975, 632, 1028, 690)], True),
 "st_nongsan": ((578, 372, 862, 672), (715, 640), "stall", [], [(600, 400, 840, 470), (600, 470, 830, 640)]),
 "st_vukhi":   ((1112, 372, 1420, 648), (1285, 632), "stall", [(1140, 555, 1212, 672), (1300, 615, 1372, 672), (1130, 300, 1150, 470)], [(1160, 380, 1405, 470), (1165, 470, 1405, 625)]),
 "st_duoclieu":((1413, 368, 1662, 682), (1540, 670), "stall", [], [(1420, 375, 1655, 400), (1425, 410, 1650, 500), (1430, 500, 1645, 660)]),
 "st_ca":      ((375, 748, 805, 1028), (610, 1005), "stall", [(722, 930, 805, 1032)], [(485, 760, 740, 840), (490, 840, 735, 1000), (385, 865, 480, 1005)]),
 "st_vai":     ((1250, 748, 1625, 1022), (1390, 1005), "stall", [], [(1265, 760, 1515, 850)]),
 "h_ren":      ((468, 0, 872, 300), (640, 268), "house", [(742, 215, 805, 330), (640, 228, 725, 305), (455, 262, 525, 380)], [(520, 0, 750, 60)]),
 "h_tr":       ((1148, 0, 1612, 282), (1300, 266), "house", [(1450, 236, 1570, 292)], [(1150, 0, 1600, 150), (1165, 150, 1445, 262)]),
 "wagon":      ((322, 418, 582, 682), (455, 640), "prop", [(404, 300, 434, 470)], []),
 "bench":      ((1452, 238, 1568, 288), (1510, 284), "bench", [], []),
 "anvil":      ((645, 232, 720, 300), (682, 296), "prop", [], []),
 "farmer":     ((292, 688, 470, 800), (380, 792), "walker", [], []),
 "oldman1":    ((1145, 558, 1210, 672), (1178, 666), "villager", [], []),
 "oldwoman":   ((1310, 618, 1368, 738), (1340, 732), "villager", [], []),
 "boy":        ((1135, 880, 1195, 1002), (1165, 996), "villager", [], []),
 "oldman2":    ((805, 880, 868, 990), (838, 984), "villager", [], []),
 "girl":       ((725, 935, 800, 1032), (768, 1026), "villager", [], []),
 "smith":      ((745, 218, 802, 325), (775, 320), "villager", [], []),
 "guard1":     ((455, 268, 520, 378), (487, 372), "guard", [], []),
 "guard2":     ((1735, 768, 1805, 918), (1772, 908), "guard", [], []),
 "chick_b":    ((1472, 298, 1525, 355), (1498, 350), "chicken", [], []),
 "chick_w":    ((1525, 298, 1580, 355), (1552, 346), "chicken", [], []),
 "chick_w2":   ((240, 900, 300, 958), (268, 950), "chicken", [], []),
}


def cut(im, name, box, bgs, fgs, only=False):
    x0, y0, x1, y1 = [int(round(v * K)) for v in box]
    sub = im[y0:y1, x0:x1].copy()
    h, w = sub.shape[:2]
    m = np.full((h, w), cv2.GC_PR_FGD, np.uint8)
    b = 3
    m[:b, :] = m[-b:, :] = cv2.GC_BGD
    m[:, :b] = m[:, -b:] = cv2.GC_BGD
    if y0 == 0:   # nóc nhà bị cắt mép ảnh: mép trên vẫn là vật
        m[:b, b:-b] = cv2.GC_PR_FGD
    for r in fgs:
        if r[0] == "e":
            yy, xx = np.mgrid[0:h, 0:w]
            cx, cy, rx, ry = [v * K for v in r[1:]]
            m[((xx + x0 - cx) / rx) ** 2 + ((yy + y0 - cy) / ry) ** 2 <= 1.0] = cv2.GC_FGD
            continue
        a = [int(round(v * K)) for v in r]
        m[max(0, a[1] - y0):max(0, a[3] - y0), max(0, a[0] - x0):max(0, a[2] - x0)] = cv2.GC_FGD
    for r in bgs:
        a = [int(round(v * K)) for v in r]
        m[max(0, a[1] - y0):max(0, a[3] - y0), max(0, a[0] - x0):max(0, a[2] - x0)] = cv2.GC_BGD
    if only:
        return sub, ndi.binary_fill_holes(m == cv2.GC_FGD), (x0, y0)
    bgm = np.zeros((1, 65)); fgm = np.zeros((1, 65))
    cv2.grabCut(sub, m, None, bgm, fgm, 8, cv2.GC_INIT_WITH_MASK)
    a = (m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)
    # bỏ mảnh vụn, lấp lỗ
    lab, n = ndi.label(a)
    if n:
        sizes = ndi.sum(a, lab, range(1, n + 1))
        keep = [i + 1 for i, s in enumerate(sizes) if s >= max(sizes) * 0.04]
        a = np.isin(lab, keep)
    a = ndi.binary_fill_holes(a)
    a = ndi.binary_opening(a, iterations=1)
    if name in DEGREEN:
        a = degreen(sub, a)
    return sub, a, (x0, y0)


DEGREEN = {"st_ca", "h_tr", "h_ren", "st_vukhi", "st_nongsan", "st_duoclieu", "st_vai", "wagon"}


def degreen(sub, a):
    """Gọt mảng cỏ nền còn dính mép vật: điểm xanh lá nối với vùng trong suốt thì bỏ, lặp tới khi hết."""
    r, g, b = [sub[..., i].astype(int) for i in range(3)]
    green = (g > r + 12) & (g > b + 10)
    for _ in range(200):
        edge = ndi.binary_dilation(~a) & a & green
        if not edge.any():
            break
        a = a & ~edge
    return ndi.binary_opening(a, iterations=1)


def shrink(rgb, a):
    h, w = a.shape
    nw, nh = max(1, round(w * SC)), max(1, round(h * SC))
    af = a.astype(np.float32)
    pm = rgb.astype(np.float32) * af[..., None]
    pm_s = cv2.resize(pm, (nw, nh), interpolation=cv2.INTER_AREA)
    a_s = cv2.resize(af, (nw, nh), interpolation=cv2.INTER_AREA)
    col = pm_s / np.maximum(a_s[..., None], 1e-4)
    alpha = (a_s > 0.5).astype(np.uint8) * 255
    col = np.clip(col, 0, 255).astype(np.uint8)
    return np.dstack([col, alpha])


def outline(rgba):
    # viền 1px sẫm quanh vật (quy ước của dự án: mọi thứ có viền)
    a = rgba[..., 3] > 0
    pad = np.pad(rgba, ((1, 1), (1, 1), (0, 0)))
    ap = np.pad(a, 1)
    grow = ndi.binary_dilation(ap) & ~ap
    pad[grow] = (40, 30, 26, 255)
    return pad


def main():
    im = cv2.imread(SRC)[..., ::-1].copy()
    os.makedirs(OUT, exist_ok=True)
    rows = []
    for name, spec in OBJ.items():
        box, foot, kind, bgs, fgs = spec[:5]
        sub, a, (x0, y0) = cut(np.ascontiguousarray(im), name, box, bgs, fgs, len(spec) > 5)
        # đặt chân ở giữa đáy: đệm ảnh cho cân hai bên
        fx = foot[0] * K - x0
        fy = foot[1] * K - y0
        ys, xs = np.nonzero(a)
        top = ys.min()
        left = xs.min(); right = xs.max() + 1
        half = max(fx - left, right - fx)
        L = int(np.floor(fx - half)); R = int(np.ceil(fx + half))
        bot = int(max(fy, ys.max() + 1))
        H = bot - top
        canvas = np.zeros((H, R - L, 3), np.uint8)
        am = np.zeros((H, R - L), bool)
        sx0, sx1 = max(L, 0), min(R, a.shape[1])
        sy1 = min(bot, a.shape[0])
        canvas[0:sy1 - top, sx0 - L:sx1 - L] = sub[top:sy1, sx0:sx1]
        am[0:sy1 - top, sx0 - L:sx1 - L] = a[top:sy1, sx0:sx1]
        rgba = outline(shrink(canvas, am))
        # chân ở sát đáy ảnh: chừa phần viền dưới, dịch 1px
        Image.fromarray(rgba).save(os.path.join(OUT, name + ".png"))
        below = (bot - fy) * SC   # phần ảnh nằm dưới chân
        off = ((foot[0] - ORIGIN[0]) * K * SC, (foot[1] - ORIGIN[1]) * K * SC + below)
        rows.append((name, kind, off, rgba.shape[1], rgba.shape[0]))
        print(name, rgba.shape[1], "x", rgba.shape[0], "off", tuple(round(v) for v in off))
    with open(os.path.join(ROOT, "scripts/market_layout.gd"), "w") as f:
        f.write("## Sinh tự động bởi tools/cut_market_ref.py — bố cục chợ y như ảnh mẫu (gốc = tâm đài phun nước).\n")
        f.write("const ITEMS := [\n")
        for name, kind, off, w, h in rows:
            f.write('\t["%s", "%s", Vector2(%d, %d), Vector2(%d, %d)],\n' % (name, kind, round(off[0]), round(off[1]), w, h))
        f.write("]\n")


main()
