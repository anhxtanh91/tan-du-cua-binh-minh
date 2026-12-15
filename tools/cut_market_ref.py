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
 "h_tr":       ((1148, 0, 1612, 282), (1300, 266), "house", [(1450, 236, 1570, 292), (1365, 262, 1425, 305)], [(1150, 0, 1600, 150), (1165, 150, 1445, 262)]),
 "chalkboard": ((1366, 236, 1424, 304), (1395, 298), "prop", [], []),
 "crate1":     ((396, 163, 454, 239), (425, 233), "prop", [], [(404, 172, 446, 232)]),
 "crate2":     ((441, 131, 496, 202), (468, 198), "prop", [], []),
 "barrel1":    ((436, 193, 494, 262), (465, 257), "prop", [], []),
 "fence1":     ((351, 171, 406, 230), (378, 225), "prop", [], []),
 "fence2":     ((436, 361, 612, 420), (524, 413), "prop", [], []),
 "fence3":     ((71, 608, 224, 670), (148, 663), "prop", [], []),
 "fence4":     ((1610, 71, 1699, 134), (1655, 128), "prop", [], []),
 "barrel2":    ((1116, 171, 1176, 244), (1146, 238), "prop", [], []),
 "crate3":     ((1599, 154, 1659, 232), (1629, 226), "prop", [], []),
 "barrel3":    ((1568, 204, 1626, 279), (1597, 273), "prop", [], []),
 "crate4":     ((1781, 458, 1844, 529), (1812, 523), "prop", [], [(1789, 466, 1836, 522)]),
 "barrel4":    ((1784, 518, 1844, 600), (1814, 593), "prop", [], []),
 "tree":       ((1720, 188, 1862, 362), (1795, 352), "tree", [], []),
 "sack1":      ((830, 516, 884, 587), (857, 581), "prop", [], []),
 "barrel5":    ((1638, 520, 1692, 592), (1665, 586), "prop", [], []),
 "rack":       ((1196, 866, 1260, 1015), (1232, 1009), "prop", [], []),
 "chick_y":    ((304, 148, 346, 186), (325, 181), "chicken", [], [(314, 158, 336, 179)]),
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
        if r[0] == "p":   # đa giác (toạ độ hiển thị)
            pm = np.zeros((h, w), np.uint8)
            pts = np.array([[(px * K - x0), (py * K - y0)] for px, py in r[1]], np.int32)
            cv2.fillPoly(pm, [pts], 1)
            m[pm > 0] = cv2.GC_FGD
            continue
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
    if a.sum() < a.size * 0.06:
        # GrabCut bỏ sót (vật mảnh như cột đèn): lấy điểm khác màu nền mép hộp
        bord = np.concatenate([sub[:3].reshape(-1, 3), sub[-3:].reshape(-1, 3), sub[:, :3].reshape(-1, 3), sub[:, -3:].reshape(-1, 3)]).astype(int)
        d = np.min(np.stack([np.abs(sub.astype(int) - c).sum(2) for c in bord[:: max(1, len(bord) // 40)]]), 0)
        a = ndi.binary_fill_holes(ndi.binary_opening(d > 40, iterations=1))
        if a.sum() < 20:
            a = np.zeros_like(a)
            a[3:-3, 3:-3] = True
        print("  (dự phòng màu)", name, int(a.sum()))
    return sub, a, (x0, y0)


DEGREEN = {"st_ca", "h_tr", "h_ren", "st_vukhi", "st_nongsan", "st_duoclieu", "st_vai", "wagon", "crate1", "crate2",
           "barrel1", "fence1", "fence2", "fence3", "fence4", "barrel2", "crate3", "barrel3", "crate4", "barrel4", "rack", "chalkboard", "sack1", "barrel5", "bench"}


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


def shrink(rgb, a, sc=None):
    sc = SC if sc is None else sc
    h, w = a.shape
    nw, nh = max(1, round(w * sc)), max(1, round(h * sc))
    af = a.astype(np.float32)
    pm = rgb.astype(np.float32) * af[..., None]
    pm_s = cv2.resize(pm, (nw, nh), interpolation=cv2.INTER_AREA)
    a_s = cv2.resize(af, (nw, nh), interpolation=cv2.INTER_AREA)
    col = pm_s / np.maximum(a_s[..., None], 1e-4)
    alpha = (a_s > 0.5).astype(np.uint8) * 255
    col = np.clip(col, 0, 255).astype(np.uint8)
    return np.dstack([col, alpha])


ROOF_FIX = {"h_tr", "h_ren"}
GABLE_M = {"h_ren": {"c": 88, "L": 28, "R": 146, "k": 0.62, "front": 5, "chim": (126, 137, 10)},
           "h_tr": {"c": 132, "L": 65, "R": 190, "k": 0.6, "front": 18, "wing": (186, 251, 14, 7)}}


def roof_fix(rgba, E=13, ins=0.75):
    """Ảnh gốc cắt mất nóc nhà ở mép trên: nối mái lên thêm E hàng, thu dần hai đầu (mái chóp),
    lát bằng mẫu ngói lấy từ chính mái, trên cùng có bờ nóc + viền sẫm."""
    a = rgba[..., 3] > 0
    top = int(np.argmax(a.any(1)))          # hàng đầu có điểm (sau viền 1px)
    row = a[top + 1]
    h, w = a.shape
    out = np.zeros((h + E, w, 4), np.uint8)
    out[E:] = rgba
    xs = np.nonzero(row)[0]
    if len(xs) == 0:
        return rgba
    # các đoạn liền nhau của mép bị cắt
    segs = np.split(xs, np.nonzero(np.diff(xs) > 1)[0] + 1)
    for sg in segs:
        l, r = int(sg[0]), int(sg[-1])
        if r - l < 12:
            continue
        # mẫu ngói: 8 hàng trên cùng, lấy ở cột sát mép trái của đoạn (thường là mái)
        P = 8
        # ô mẫu ngói đều nhất (ít chi tiết như cửa mái, đầu hồi) trong dải trên cùng
        best = None
        for px in range(l + 2, max(l + 3, r - 18), 2):
            for py in range(top + 1, top + 14, 2):
                c = rgba[py:py + P, px:px + 16, :3].astype(int)
                if c.shape[:2] != (P, 16) or (rgba[py:py + P, px:px + 16, 3] == 0).any():
                    continue
                v = c.std(axis=(0, 1)).sum() + abs(c.mean() - rgba[top + 1:top + 9, l:r, :3].mean()) * 0.5
                if best is None or v < best[0]:
                    best = (v, c)
        pat = best[1] if best is not None else rgba[top + 1:top + 1 + P, l + 1:l + 1 + 16, :3].astype(int)
        mean = pat.reshape(-1, 3).mean(0)
        for k in range(E):
            yy = E + top - 1 - k            # hàng mới (đi lên)
            inset = int(k * ins)            # mái chóp: thu vào dần
            x0, x1 = l + inset, r - inset
            if x1 - x0 < 4:
                break
            src = pat[(P - 1 - (k % P))]
            for x in range(x0, x1 + 1):
                out[yy, x, :3] = src[(x - l) % src.shape[0]]
                out[yy, x, 3] = 255
            out[yy, x0, :3] = (40, 30, 26)
            out[yy, x1, :3] = (40, 30, 26)
            last = (yy, x0, x1)
        # bờ nóc: hàng trên cùng sẫm + hàng ngay dưới là gạch nóc
        yy, x0, x1 = last
        out[yy, x0:x1 + 1, :3] = (40, 30, 26)
        cap = np.clip(mean * 0.7, 0, 255).astype(np.uint8)
        out[yy + 1, x0 + 1:x1, :3] = cap
        out[yy + 2, x0 + 1:x1, :3] = np.clip(mean * 1.15, 0, 255).astype(np.uint8)
        # mép cắt cũ: bỏ viền sẫm 1px (giờ là giữa mái)
        out[E + top, l:r + 1, :3] = out[E + top + 1, l:r + 1, :3]
    return out


DARK = (40, 30, 26)


def gable_fix(rgba, g):
    """Mái đầu hồi như nhà trong bộ nhà của bạn (Villager House): hai bờ mái trước chụm lại thành đỉnh,
    mái hai bên dựng lên thành hình chữ V ngược tới nóc, có sống nóc chạy về sau.
    Ngói được kéo dài theo đúng hướng dốc (chép chéo từ hàng dưới) nên vân ngói và bờ gỗ nối liền.
    g: c (cột đỉnh), L/R (mép mái ở hàng bị cắt), k (độ cao mái / nửa bề rộng), wing (x0, x1, cao, nghiêng),
       chim (x0, x1, cao) ống khói kéo thẳng lên."""
    a0 = rgba[..., 3] > 0
    top = int(np.argmax(a0.any(1))) + 1       # hàng thật đầu tiên dưới viền
    c, L, R = g["c"], g["L"], g["R"]
    h = int(round(max(c - L, R - c) * g.get("k", 0.6)))
    E = h + 4
    H, W = a0.shape
    out = np.zeros((H + E, W, 4), np.uint8)
    out[E:] = rgba
    T = E + top                                # hàng cắt trong ảnh mới
    out[T - 1] = 0
    out[T - 1, :, :] = out[T, :, :]
    T -= 1
    if "wing" in g:                            # cánh mái ngang (ngói xếp hàng ngang), nóc thấp hơn
        x0, x1, hh, P = g["wing"]
        for k in range(1, hh + 1):
            y = T - k
            xa, xb = x0, x1 - (k * 3) // 4
            for x in range(xa, xb + 1):
                out[y, x] = out[T + 1 + ((hh - k) % P), x0 + 2 + (x - x0) % 12]
            out[y, xb, :3] = DARK
        out[T - hh, x0:x1 - (hh * 3) // 4 + 1, :3] = DARK
    if "chim" in g:   # ống khói che ngói ở hàng cắt: thay bằng ngói bên cạnh trước khi kéo mái
        x0, x1, _ = g["chim"]
        out[T, x0 - 1:x1 + 2] = out[T, x0 - 1 - (x1 - x0 + 3):x1 + 2 - (x1 - x0 + 3)]
    for k in range(1, h + 1):
        y = T - k
        xl = int(round(L + (c - L) * k / h))
        xr = int(round(R - (R - c) * k / h))
        for x in range(xl, c):
            out[y, x] = out[y + 1, max(x - 1, 0)]
            out[y, x, 3] = 255
        for x in range(c, xr + 1):
            out[y, x] = out[y + 1, min(x + 1, W - 1)]
            out[y, x, 3] = 255
        out[y, max(xl - 1, 0), :3] = DARK; out[y, max(xl - 1, 0), 3] = 255
        out[y, min(xr + 1, W - 1), :3] = DARK; out[y, min(xr + 1, W - 1), 3] = 255
        if xl < xr:
            out[y, xl, :3] = np.clip(out[y, xl, :3].astype(int) * 0.7, 0, 255)
    # sống nóc: từ đỉnh hồi trước chạy thẳng về sau (lên trên màn hình)
    fa = g.get("front", 6)
    ridge = out[T - h:T - fa, c - 1:c + 2, :3]
    tile = out[T + 2, c - 12:c - 6, :3].astype(int).mean(0)
    out[T - h:T - fa, c - 1, :3] = np.clip(tile * 0.55, 0, 255)
    out[T - h:T - fa, c, :3] = np.clip(tile * 1.2, 0, 255)
    out[T - h:T - fa, c + 1, :3] = np.clip(tile * 0.8, 0, 255)
    out[T - h - 1, c - 2:c + 3, :3] = DARK; out[T - h - 1, c - 2:c + 3, 3] = 255
    if "chim" in g:
        x0, x1, ch = g["chim"]
        yb = T + 1
        while yb < T + 30 and (out[yb, x0:x1 + 1, 3] > 0).all() and abs(int(out[yb, (x0 + x1) // 2, :3].astype(int).sum()) - int(out[T + 1, (x0 + x1) // 2, :3].astype(int).sum())) < 200:
            yb += 1
        for y in range(T - ch, T + 1):
            out[y, x0:x1 + 1] = out[T + 1 + ((y - T) % 6), x0:x1 + 1]
        out[T - ch - 1, x0 - 1:x1 + 2] = (*DARK, 255)
        out[T - ch, x0 - 1:x1 + 2, :3] = np.clip(out[T - ch, x0:x1 + 1, :3].mean(0) * 0.75, 0, 255)
        out[T - ch:T + 1, x0 - 1, :3] = DARK; out[T - ch:T + 1, x0 - 1, 3] = 255
        out[T - ch:T + 1, x1 + 1, :3] = DARK; out[T - ch:T + 1, x1 + 1, 3] = 255
    return out[int(np.argmax((out[..., 3] > 0).any(1))):]


GABLE = GABLE_M
VEXT = {}   # tên: (E, P, y0, y1) kéo dài thẳng lên lặp P hàng đầu, đóng nóc bằng hàng y0..y1 (lật)
PRE = {}    # tên: hàm sửa ảnh thô trước khi vẽ bù mái


def vext(rgba, E, P, fr):
    a0 = rgba[..., 3] > 0
    top = int(np.argmax(a0.any(1))) + 1
    H, W = a0.shape
    out = np.zeros((H + E, W, 4), np.uint8)
    out[E:] = rgba
    T = E + top
    out[T - 1] = out[T]
    xs = np.nonzero(a0[top])[0]
    l, r = int(xs.min()), int(xs.max())
    band = rgba[fr[0]:fr[1]][::-1]
    for k in range(1, E + 1):
        y = T - 1 - k
        ins = (k * 2) // 3
        src = band[k - (E - len(band)) - 1] if k > E - len(band) else out[T + ((-k) % P)]
        out[y, l + ins:r - ins + 1] = src[l + ins:r - ins + 1]
        out[y, l + ins:r - ins + 1, 3] = 255
        out[y, l + ins, :3] = DARK; out[y, r - ins, :3] = DARK
    y = T - 1 - E
    out[y, l + (E * 2) // 3:r - (E * 2) // 3 + 1] = (*DARK, 255)
    return out[int(np.argmax((out[..., 3] > 0).any(1))):]


def outline(rgba):
    # viền 1px sẫm quanh vật (quy ước của dự án: mọi thứ có viền)
    a = rgba[..., 3] > 0
    pad = np.pad(rgba, ((1, 1), (1, 1), (0, 0)))
    ap = np.pad(a, 1)
    grow = ndi.binary_dilation(ap) & ~ap
    pad[grow] = (40, 30, 26, 255)
    return pad


# vùng chỉ xoá khỏi nền (cờ dây/cột vẽ bằng code, Kael, nhãn F, bong bóng thoại, dải cờ trên đường Bắc)
ERASE = [(860, 318, 1146, 378), (178, 328, 426, 412), (410, 318, 432, 472), (853, 308, 874, 478), (1133, 308, 1154, 478),
         (1606, 322, 1842, 412), (1603, 322, 1624, 472), (543, 1052, 864, 1125), (1143, 1048, 1464, 1125),
         (870, 66, 1152, 134), (948, 486, 1037, 614), (922, 448, 1078, 489), (1172, 322, 1398, 375)]
# vùng không dùng nền ảnh (UI của ảnh, nhà bị cắt mép ảnh): mờ dần ra nền thế giới
HIDE = [(0, 0, 458, 268), (1772, 0, 2000, 228), (0, 845, 244, 1125), (1626, 996, 2000, 1125),
        (0, 160, 192, 644), (180, 440, 248, 570), (1822, 156, 2000, 648), (0, 786, 198, 1125), (1812, 816, 2000, 1125)]


def plate(im, gmask):
    """Nền chợ = ảnh mẫu đã xoá vật thể (inpaint), thu nhỏ cùng tỉ lệ; alpha mờ dần ở mép và vùng UI."""
    H, W = im.shape[:2]
    for r in ERASE:
        a = [int(round(v * K)) for v in r]
        gmask[a[1]:a[3], a[0]:a[2]] = True
    nw, nh = round(W * SC), round(H * SC)
    small = cv2.resize(im, (nw, nh), interpolation=cv2.INTER_AREA)
    m = cv2.resize(gmask.astype(np.uint8) * 255, (nw, nh), interpolation=cv2.INTER_AREA) > 20
    m = ndi.binary_dilation(m, iterations=2)
    # lỗ sau khi xoá vật: lấp bằng texture cùng loại (cỏ / đất / đá cuội từ bộ tile của bạn) theo vật liệu gần nhất,
    # thay vì inpaint bị nhoè
    r_, g_, b_ = [small[..., i].astype(int) for i in range(3)]
    sat = np.max(small, 2).astype(int) - np.min(small, 2).astype(int)
    cls = np.where((g_ > r_ + 6) & (g_ > b_ + 8), 0, np.where(r_ - b_ > 52, 1, 2))   # 0 cỏ, 1 đất, 2 đá
    cls = ndi.median_filter(cls, 5)
    _, (iy, ix) = ndi.distance_transform_edt(m, return_indices=True)
    fill_cls = cls[iy, ix]
    grass = np.asarray(Image.open(os.path.join(ROOT, "assets/env/ground_grass_big.png")).convert("RGB"))
    atlas = np.asarray(Image.open(os.path.join(ROOT, "assets/world/terrain_atlas.png")).convert("RGB"))
    yy, xx = np.mgrid[0:nh, 0:nw]
    def mirror(t, n):
        t = t % (2 * n)
        return np.where(t < n, t, 2 * n - 1 - t)
    fy, fx = (yy * FILL_SCALE).astype(int), (xx * FILL_SCALE).astype(int)
    tex = [grass[(fy + 300) % grass.shape[0], (fx + 500) % grass.shape[1]],
           atlas[mirror(fy + 37, 256), mirror(fx + 91, 256)],
           atlas[5 * 256 + mirror(fy + 11, 256), mirror(fx + 23, 256)]]
    filled = small.copy()
    for k in range(3):
        sel = m & (fill_cls == k)
        filled[sel] = tex[k][sel]
    # mép lỗ: trộn nhẹ cho khỏi lộ đường cắt
    soft = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2)[..., None]
    small = (filled * soft + small * (1 - soft)).astype(np.uint8)
    small[m] = filled[m]
    hide = np.zeros((nh, nw), np.float32)
    for r in HIDE:
        a = [int(round(v * K * SC)) for v in r]
        hide[max(a[1], 0):a[3], max(a[0], 0):a[2]] = 1.0
    hide = cv2.GaussianBlur(hide, (0, 0), 7)
    yy, xx = np.mgrid[0:nh, 0:nw]
    edge = np.minimum.reduce([xx, yy, nw - 1 - xx, nh - 1 - yy]).astype(np.float32)
    fade = np.clip(edge / 36.0, 0, 1)
    # mép loang lổ theo nhiễu cho hoà vào cỏ, không thành viền thẳng
    rng = np.random.default_rng(5)
    nz = cv2.GaussianBlur(rng.random((nh, nw)).astype(np.float32), (0, 0), 3)
    nz = (nz - nz.min()) / (nz.max() - nz.min())
    alpha = np.clip(fade * (1.0 - np.clip(hide * 1.4, 0, 1)), 0, 1)
    alpha = np.where(alpha > nz * 0.9 + 0.05, 255, 0).astype(np.uint8)
    Image.fromarray(np.dstack([small, alpha])).save(os.path.join(OUT, "plate.png"))
    print("plate", nw, nh)


LAYOUT = "scripts/market_layout.gd"
FILL_SCALE = 1.0   # >1: thu nhỏ texture lấp lỗ (đá lát thành phố nhỏ hơn)
EXTRA_GD = ""
NOERASE = set()   # vật giữ nguyên trong nền (sprite chỉ đè lên, vd. thuyền trên nước)
KIND_SC = {
    "villager": 0.24,   # khớp chiều cao Kael (~37px)
    "guard": 0.23,      # lính cầm giáo cân đối với Kael
    "walker": 0.24,     # nông dân đẩy xe khớp cỡ Kael
    "chicken": 0.20,    # gà nhỏ đúng tỉ lệ so với người
    "stall": 0.26,      # sạp chợ cân đối với Kael và sạp thành phố
}   # tỉ lệ riêng theo loại (người/thú giữ cỡ Kael khi nhà/nền to hơn)
ROOF_INS = {}
ROOF_E = {}   # số hàng mái vẽ bù theo từng nhà


def main():
    im = cv2.imread(SRC)[..., ::-1].copy()
    os.makedirs(OUT, exist_ok=True)
    rows = []
    gmask = np.zeros(im.shape[:2], bool)
    for name, spec in OBJ.items():
        box, foot, kind, bgs, fgs = spec[:5]
        sub, a, (x0, y0) = cut(np.ascontiguousarray(im), name, box, bgs, fgs, len(spec) > 5)
        if name not in NOERASE:
            gmask[y0:y0 + a.shape[0], x0:x0 + a.shape[1]] |= ndi.binary_dilation(a, iterations=4)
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
        ssc = KIND_SC.get(kind, SC)
        rgba = outline(shrink(canvas, am, ssc))
        if y0 == 0 and os.environ.get("DUMP_TOP"):
            Image.fromarray(rgba).save("/tmp/raw_" + name + ".png")
        if name in PRE:
            rgba = PRE[name](rgba)
        if name in VEXT and y0 == 0:
            rgba = vext(rgba, *VEXT[name][:2], VEXT[name][2:])
        elif name in GABLE and y0 == 0:
            rgba = gable_fix(rgba, GABLE[name])
        elif name in ROOF_FIX and y0 == 0:
            rgba = roof_fix(rgba, ROOF_E.get(name, 13), ROOF_INS.get(name, 0.75))
        # chân ở sát đáy ảnh: chừa phần viền dưới, dịch 1px
        Image.fromarray(rgba).save(os.path.join(OUT, name + ".png"))
        below = (bot - fy) * ssc   # phần ảnh nằm dưới chân
        off = ((foot[0] - ORIGIN[0]) * K * SC, (foot[1] - ORIGIN[1]) * K * SC + below)
        rows.append((name, kind, off, rgba.shape[1], rgba.shape[0]))
        print(name, rgba.shape[1], "x", rgba.shape[0], "off", tuple(round(v) for v in off))
    plate(im, gmask)
    with open(os.path.join(ROOT, LAYOUT), "w") as f:
        f.write("## Sinh tự động bởi tools/cut_market_ref.py — bố cục chợ y như ảnh mẫu (gốc = tâm đài phun nước).\n")
        f.write("const PLATE_OFFSET := Vector2(%d, %d)   # góc trên trái của nền chợ so với tâm đài nước\n" % (-round(ORIGIN[0] * K * SC), -round(ORIGIN[1] * K * SC)))
        f.write("const ITEMS := [\n")
        for name, kind, off, w, h in rows:
            f.write('\t["%s", "%s", Vector2(%d, %d), Vector2(%d, %d)],\n' % (name, kind, round(off[0]), round(off[1]), w, h))
        f.write("]\n")
        f.write(EXTRA_GD)


if __name__ == "__main__":
    main()
