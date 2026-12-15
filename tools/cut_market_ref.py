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


def _sample_tile_patch(rgba, x0, x1, y0, y1, ph=8, pw=12):
    """Tìm ô mẫu ngói ph x pw đều màu nhất (tránh cửa sổ, gỗ, ống khói) trong vùng [y0:y1, x0:x1]."""
    H, W = rgba.shape[:2]
    x0, x1 = max(0, x0), min(W, x1)
    y0, y1 = max(0, y0), min(H, y1)
    best = None
    region = rgba[y0:y1, x0:x1]
    if region.size == 0:
        return None
    valid = region[..., 3] > 0
    if not valid.any():
        return None
    rmean = region[..., :3][valid].astype(float).mean(0)
    for py in range(y0, max(y0 + 1, y1 - ph + 1), 2):
        for px in range(x0, max(x0 + 1, x1 - pw + 1), 2):
            sub = rgba[py:py + ph, px:px + pw]
            if sub.shape[:2] != (ph, pw) or (sub[..., 3] == 0).any():
                continue
            rgb = sub[..., :3].astype(float)
            # tránh vùng quá sáng (tường kem/gỗ trắng)
            if rgb.mean() > 175:
                continue
            score = rgb.std(axis=(0, 1)).sum() + np.abs(rgb.mean(axis=(0, 1)) - rmean).sum() * 0.45
            if best is None or score < best[0]:
                best = (score, sub[..., :3].copy())
    if best is not None:
        return best[1]
    # dự phòng: lấy dải đầu có pixel
    ys, xs = np.nonzero(valid)
    c = region[ys[0], xs[0], :3]
    return np.broadcast_to(c, (ph, pw, 3)).copy()


def roof_fix(rgba, E=13, ins=0.75):
    """Ảnh gốc cắt mất nóc nhà ở mép trên: nối mái lên thêm E hàng bằng mẫu ngói thật (lát lệch hàng),
    thu dần hai đầu (mái chóp), có bờ nóc gạch + viền sẫm, xóa lằn nối ở mép cắt cũ."""
    a = rgba[..., 3] > 0
    top = int(np.argmax(a.any(1)))
    row = a[top + 1]
    h, w = a.shape
    out = np.zeros((h + E, w, 4), np.uint8)
    out[E:] = rgba
    xs = np.nonzero(row)[0]
    if len(xs) == 0:
        return rgba
    segs = np.split(xs, np.nonzero(np.diff(xs) > 1)[0] + 1)
    for sg in segs:
        l, r = int(sg[0]), int(sg[-1])
        if r - l < 12:
            continue
        pat = _sample_tile_patch(rgba, l + 2, r - 2, top + 2, min(h, top + 24), ph=8, pw=14)
        P, PW = pat.shape[:2]
        mean = pat.reshape(-1, 3).mean(0)
        last = (E + top, l, r)
        for k in range(E):
            yy = E + top - 1 - k
            inset = int(k * ins)
            x0, x1 = l + inset, r - inset
            if x1 - x0 < 6:
                break
            stagger = (k // P) * (PW // 2)
            src = pat[(P - 1 - (k % P))]
            for x in range(x0, x1 + 1):
                out[yy, x, :3] = src[(x - l + stagger) % PW]
                out[yy, x, 3] = 255
            out[yy, x0, :3] = DARK
            out[yy, x1, :3] = DARK
            last = (yy, x0, x1)
        yy, x0, x1 = last
        out[yy, x0:x1 + 1, :3] = DARK
        out[yy + 1, x0 + 1:x1, :3] = np.clip(mean * 1.10, 0, 255).astype(np.uint8)
        if yy + 2 < E + top:
            out[yy + 2, x0 + 1:x1, :3] = np.clip(mean * 0.72, 0, 255).astype(np.uint8)
        # làm mượt đường nối mép cắt cũ (xóa viền đen nằm ngang giữa mái)
        seam = E + top
        out[seam, l + 1:r, :3] = ((out[seam - 1, l + 1:r, :3].astype(int) + out[seam + 1, l + 1:r, :3].astype(int)) // 2).astype(np.uint8)
    return out


DARK = (40, 30, 26)


def gable_fix(rgba, g):
    """Mái đầu hồi lát bằng mẫu ngói thật (2D staggered shingle) thay vì kéo sọc chéo,
    hai sườn mái sáng/tối nhẹ có khối 3D, sống nóc ngói sẫm gọn (không vẽ thanh trắng dọc),
    cánh mái ngang có bờ nóc gạch như mẫu bld_house."""
    a0 = rgba[..., 3] > 0
    top = int(np.argmax(a0.any(1))) + 1
    c, L, R = g["c"], g["L"], g["R"]
    h = int(round(max(c - L, R - c) * g.get("k", 0.56)))
    E = h + 6
    H, W = a0.shape
    out = np.zeros((H + E, W, 4), np.uint8)
    out[E:] = rgba
    T = E + top
    # xóa viền đen 1px nằm ngang ở mép cắt cũ trong phạm vi mái
    out[T - 1, L:R + 1] = out[T, L:R + 1]
    T -= 1

    # lấy mẫu ngói thật từ sườn trái (tránh dải gỗ/ống khói bên phải) rồi lật ngang cho sườn phải
    pat_l = _sample_tile_patch(rgba, L + 2, max(L + 16, c - 4), top + 2, min(H, top + 30), ph=8, pw=12)
    if pat_l is None:
        pat_l = _sample_tile_patch(rgba, min(R - 16, c + 4), R - 2, top + 2, min(H, top + 30), ph=8, pw=12)
    pat_r = pat_l[:, ::-1].copy()
    pl_h, pl_w = pat_l.shape[:2]
    pr_h, pr_w = pat_r.shape[:2]
    mean_l = pat_l.reshape(-1, 3).astype(float).mean(0)
    mean_r = pat_r.reshape(-1, 3).astype(float).mean(0)
    ridge_col = (mean_l + mean_r) * 0.5

    # cánh mái ngang (vd. cánh phải của h_tr): lát ngói thật + vát chóp + bờ nóc gạch
    if "wing" in g:
        x0, x1, hh, _ = g["wing"]
        pat_w = _sample_tile_patch(rgba, x0 + 2, min(W, x1 - 2), top + 2, min(H, top + 26), ph=8, pw=12)
        if pat_w is None:
            pat_w = pat_r
        pw_h, pw_w = pat_w.shape[:2]
        wmean = pat_w.reshape(-1, 3).astype(float).mean(0)
        out[T, x0:x1 + 1] = out[T + 1, x0:x1 + 1]
        for k in range(1, hh + 1):
            y = T - k
            xa = x0
            xb = min(W - 2, x1 - (k * 2) // 3)
            if xb <= xa + 2:
                break
            stagger = (k // pw_h) * (pw_w // 2)
            row_p = pat_w[pw_h - 1 - (k % pw_h)]
            for x in range(xa, xb + 1):
                out[y, x, :3] = row_p[(x - xa + stagger) % pw_w]
                out[y, x, 3] = 255
            out[y, xb + 1, :3] = DARK
            out[y, xb + 1, 3] = 255
        # bờ nóc gạch ngang của cánh mái (như bld_house)
        yt = T - hh
        xb_top = min(W - 2, x1 - (hh * 2) // 3)
        out[yt - 1, x0:xb_top + 2] = (*DARK, 255)
        out[yt, x0:xb_top + 1, :3] = np.clip(wmean * 1.12, 0, 255).astype(np.uint8)
        out[yt, x0:xb_top + 1, 3] = 255
        if yt + 1 < T:
            out[yt + 1, x0:xb_top + 1, :3] = np.clip(wmean * 0.72, 0, 255).astype(np.uint8)
        # làm mượt lằn nối cánh mái
        out[T, x0:x1, :3] = ((out[T - 1, x0:x1, :3].astype(int) + out[T + 1, x0:x1, :3].astype(int)) // 2).astype(np.uint8)

    # vẽ tam giác mái đầu hồi (lát ngói 2D có khối sáng/tối, không kéo sọc)
    for k in range(1, h + 1):
        y = T - k
        xl = int(round(L + (c - L) * k / h))
        xr = int(round(R - (R - c) * k / h))
        stagger_l = (k // pl_h) * (pl_w // 2)
        stagger_r = (k // pr_h) * (pr_w // 2)
        row_l = pat_l[pl_h - 1 - (k % pl_h)]
        row_r = pat_r[pr_h - 1 - (k % pr_h)]
        for x in range(xl, c):
            col = row_l[(x - L + stagger_l) % pl_w].astype(float) * 1.03
            out[y, x, :3] = np.clip(col, 0, 255).astype(np.uint8)
            out[y, x, 3] = 255
        for x in range(c, xr + 1):
            col = row_r[(x - c + stagger_r) % pr_w].astype(float) * 0.90
            out[y, x, :3] = np.clip(col, 0, 255).astype(np.uint8)
            out[y, x, 3] = 255
        # viền mái hai bên + bóng mép mái 1px
        if xl < c:
            out[y, xl, :3] = np.clip(out[y, xl, :3].astype(float) * 0.78, 0, 255).astype(np.uint8)
        if xr > c:
            out[y, xr, :3] = np.clip(out[y, xr, :3].astype(float) * 0.78, 0, 255).astype(np.uint8)
        out[y, max(xl - 1, 0)] = (*DARK, 255)
        out[y, min(xr + 1, W - 1)] = (*DARK, 255)

    # làm mượt đường nối giữa mái cũ và mái mới tại hàng T
    for x in range(L + 1, R):
        if out[T - 1, x, 3] > 0 and out[T + 1, x, 3] > 0:
            out[T, x, :3] = ((out[T - 1, x, :3].astype(int) + out[T + 1, x, :3].astype(int)) // 2).astype(np.uint8)

    # sống nóc gọn tự nhiên (cùng tông ngói, tối 1 bên - sáng vừa 1 bên, không vẽ que trắng!)
    fa = g.get("front", 6)
    y_ridge_end = min(T - 1, T - fa)
    for y in range(T - h, y_ridge_end):
        out[y, c - 1, :3] = np.clip(ridge_col * 0.68, 0, 255).astype(np.uint8)
        out[y, c, :3] = np.clip(ridge_col * 0.96, 0, 255).astype(np.uint8)
        if c + 1 < W:
            out[y, c + 1, :3] = np.clip(ridge_col * 0.62, 0, 255).astype(np.uint8)
    # đỉnh nóc gọn 3px
    out[T - h - 1, max(0, c - 1):min(W, c + 2)] = (*DARK, 255)

    # ống khói kéo thẳng lên (nếu có)
    if "chim" in g:
        x0, x1, ch = g["chim"]
        for y in range(T - ch, T + 1):
            out[y, x0:x1 + 1] = out[T + 1 + ((y - T) % 6), x0:x1 + 1]
        out[T - ch - 1, x0 - 1:x1 + 2] = (*DARK, 255)
        out[T - ch, x0 - 1:x1 + 2, :3] = np.clip(out[T - ch, x0:x1 + 1, :3].mean(0) * 0.78, 0, 255).astype(np.uint8)
        out[T - ch:T + 1, x0 - 1] = (*DARK, 255)
        out[T - ch:T + 1, x1 + 1] = (*DARK, 255)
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
    "prop": 0.24,       # thùng, đe, giá đồ, xe ngựa, hàng rào khớp cỡ Kael (~18-22px cho thùng)
    "bench": 0.26,      # ghế ngồi vừa Kael
    "fountain": 0.26,   # đài phun nước khớp cỡ đài thành phố (~94x73)
}   # tỉ lệ riêng theo loại (người/thú/vật giữ cỡ Kael khi nhà/nền to hơn)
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
