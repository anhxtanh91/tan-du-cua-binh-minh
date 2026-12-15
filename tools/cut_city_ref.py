"""Thành Phố Cảng Aethelport từ ảnh mẫu của người dùng (assets/source/city_ref_aethelport.png, 2720x1530).
Nhà, tường, bến cảng giữ nguyên trong nền (assets/env/cref/plate.png) + hình chữ nhật va chạm;
đèn, sạp, xe ngựa, thùng, ghế, bảng tin, đài nước, dân, lính, chó, mòng biển cắt ra thành sprite.
Toạ độ: ảnh hiển thị 2000x1125. Gốc = (1040, 420) = tâm thành phố trong thế giới. Chạy: python3 tools/cut_city_ref.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_market_ref as M
import numpy as np
from scipy import ndimage as ndi

M.SRC = os.path.join(M.ROOT, "assets/source/city_ref_aethelport.png")
M.OUT = os.path.join(M.ROOT, "assets/env/cref")
M.SC = 0.40          # nhà/nền phố: cửa cao hơn Kael rõ (người dùng: nhà bé quá)
M.KIND_SC = {k: 0.28 for k in ("villager", "guard", "dog", "bird")}   # người, thú giữ cỡ Kael
R = M.SC / 0.28


def S(v):
    return int(round(v * R))

M.ORIGIN = (1040, 420)
M.LAYOUT = "scripts/city_layout.gd"


def o(box, kind, foot=None, bgs=(), fgs=()):
    if foot is None:
        foot = ((box[0] + box[2]) / 2, box[3] - 3)
    return (box, foot, kind, list(bgs), list(fgs))


M.OBJ = {
    # đèn đường
    "lamp1": o((316, 268, 348, 402), "lamp"), "lamp2": o((878, 266, 928, 404), "lamp"),
    "lamp3": o((1076, 266, 1122, 404), "lamp"), "lamp4": o((1076, 428, 1122, 562), "lamp"),
    "lamp5": o((273, 680, 302, 826), "lamp"), "lamp6": o((878, 660, 928, 799), "lamp"),
    # sạp, đài nước, bảng tin, ghế
    "st_sach": o((1146, 450, 1277, 597), "stall", None, [], [(1155, 460, 1268, 560)]),
    "st_ca": o((1283, 450, 1412, 602), "stall", None, [], [(1290, 460, 1405, 560)]),
    "st_vai": o((1543, 458, 1692, 609), "stall", None, [(1505, 500, 1550, 612)], [(1552, 468, 1685, 570)]),
    "fountain": o((1372, 556, 1543, 724), "fountain", (1458, 712)),
    "board": o((1152, 624, 1258, 714), "board"),
    "bench1": o((1426, 488, 1512, 547), "bench"), "bench2": o((1647, 614, 1693, 709), "prop"),
    "bench3": o((1132, 810, 1178, 909), "prop"),
    # thùng, xe
    "barrel1": o((1088, 223, 1127, 274), "prop"), "barrel2": o((1388, 351, 1464, 404), "prop"),
    "barrel3": o((868, 168, 908, 264), "prop"), "barrel4": o((638, 336, 678, 384), "prop"),
    "barrel5": o((3, 328, 42, 378), "prop"), "crates1": o((33, 314, 104, 398), "prop"),
    "crate2": o((343, 290, 381, 358), "prop"), "barrel6": o((61, 745, 134, 796), "prop"),
    "crates3": o((630, 720, 702, 792), "prop"), "barrel7": o((840, 700, 878, 779), "prop"),
    "cargo": o((568, 890, 738, 969), "prop"), "barrel8": o((1128, 788, 1168, 834), "prop"),
    "barrel9": o((1663, 692, 1702, 742), "prop"),
    "wagon1": o((1758, 353, 1967, 462), "prop"), "wagon2": o((593, 720, 822, 864), "prop"),
    "wagon3": o((333, 835, 527, 964), "prop"),
    # dân, lính, thú
    "walker": o((253, 278, 289, 354), "villager"), "dog1": o((403, 363, 454, 404), "dog"),
    "gull1": o((83, 343, 120, 402), "bird"), "gull2": o((113, 343, 144, 377), "bird"),
    "noble": o((938, 234, 980, 314), "villager"), "oldman": o((613, 426, 647, 494), "villager"),
    "mage": o((648, 398, 687, 477), "villager"), "knight": o((833, 396, 908, 478), "guard"),
    "ranger": o((1020, 293, 1062, 369), "villager"), "hq_g1": o((1198, 306, 1244, 404), "guard"),
    "hq_g2": o((1348, 316, 1394, 404), "guard"), "cat": o((128, 785, 162, 816), "dog"),
    "dog2": o((198, 780, 250, 826), "dog"), "lord": o((323, 735, 367, 816), "villager"),
    "lady": o((370, 735, 414, 816), "villager"), "pg1": o((1068, 640, 1118, 724), "guard"),
    "pg2": o((1083, 745, 1132, 834), "guard"), "kid": o((1033, 800, 1074, 884), "villager"),
    "grandma": o((1260, 668, 1298, 747), "villager"), "boy1": o((1303, 658, 1333, 724), "villager"),
    "boy2": o((1338, 685, 1368, 744), "villager"), "bard": o((1518, 700, 1578, 786), "villager"),
    "sage": o((1608, 700, 1652, 779), "villager"), "dog3": o((1573, 600, 1622, 646), "dog"),
    "porter": o((1476, 840, 1524, 922), "villager"),
    "shopper": o((1511, 514, 1555, 614), "villager"), "lamp7": o((1116, 518, 1152, 752), "lamp"),
}
# nhà hàng trên bị mép ảnh cắt mất nóc: lấy nguyên khối (chỉ vùng fg) + vẽ bù mái
def blk(box):
    return (box, ((box[0] + box[2]) / 2, box[3] - 3), "house", [], [box], True)


M.OBJ.update({
    "c_inn": blk((366, 0, 676, 372)), "c_thuoc": blk((676, 0, 880, 372)), "c_hq": blk((1126, 0, 1466, 374)),
    # nhà phố dùng lại cho phần thành phố ngoài ảnh (cùng tỉ lệ)
    "th_xanh": o((128, 424, 318, 772), "house", None, [], [(140, 470, 305, 760)]),
    "th_do": o((316, 440, 494, 772), "house", None, [(320, 735, 420, 772)], [(328, 480, 482, 730)]),
    "th_ren": o((1468, 70, 1790, 372), "house", None, [], [(1500, 150, 1760, 360)]),
    "th_phai": o((1696, 436, 1892, 746), "house", None, [], [(1708, 480, 1880, 735)]),
})
M.ROOF_FIX = {"c_inn"}
M.ROOF_E = {"c_inn": S(30), "c_hq": S(34)}       # mái dốc cao tới sống nóc
M.ROOF_INS = {"c_inn": 0.55, "c_hq": 0.9}
M.GABLE = {"c_thuoc": {"c": S(37), "L": 1, "R": S(79), "k": 0.62, "front": S(14), "chim": (S(57), S(68), S(9))}}


def _inn_pre(a):
    # thanh HP của ảnh đè lên mái nhà trọ: phủ bằng ngói + cửa mái chép từ bên phải
    a = a.copy()
    a[S(12):S(44), 0:S(52)] = a[S(12):S(44), S(60):S(112)]
    return a


def _hq_pre(a):
    """Sở chỉ huy là toà thành: khối đá giữa là tháp, ảnh cắt mất đỉnh -> xây tiếp tường đá lên
    và đặt răng cưa (lấy từ lan can răng cưa phía dưới của chính toà nhà); hai sườn mái đá phiến
    thu dần vào chân tháp."""
    tx0, tx1 = S(26), S(105)          # mép khung tháp (đã gồm viền xám)
    E, MH = S(22), S(10)               # cao thêm của tháp, cao răng cưa
    H, W = a.shape[:2]
    out = np.zeros((H + E + MH, W, 4), np.uint8)
    out[E + MH:] = a
    T = E + MH                          # hàng viền cũ
    out[T] = out[T + 1]
    pat = a[2:S(10), tx0:tx1 + 1]
    for y in range(MH, T):
        out[y, tx0:tx1 + 1] = pat[(T - y - 1) % pat.shape[0]][::1] if False else pat[pat.shape[0] - 1 - ((T - 1 - y) % pat.shape[0])]
    # răng cưa: dải lan can dưới cùng của toà nhà
    py0 = S(36.5)
    # một nhịp răng cưa không dính cửa mái, lát lặp cho đủ bề ngang tháp
    unit = a[py0:py0 + MH + 2, S(51):S(68)]
    par = np.concatenate([unit] * ((tx1 - tx0 + 1) // unit.shape[1] + 2), 1)[:, :tx1 - tx0 + 1].copy()
    slate = (par[..., 2].astype(int) > par[..., 0].astype(int) + 4)
    par[slate] = 0
    out[0:MH + 2, tx0:tx1 + 1] = np.where(par[..., 3:4] > 0, par, out[0:MH + 2, tx0:tx1 + 1])
    out[0:MH + 2, tx0:tx1 + 1][~(par[..., 3] > 0)] = 0
    # hai sườn mái
    edges = [(int(np.nonzero(a[1, :, 3])[0].min()), tx0 - 1, -1), (int(np.nonzero(a[1, :, 3])[0].max()), tx1 + 1, 1)]
    for e, inner, d in edges:
        for k in range(1, T):
            y = T - k
            xo = e - d * k                 # mép ngoài thu vào
            if (inner - xo) * (-d) <= 0 if d == -1 else (xo - inner) <= 0:
                break
            rng = range(xo, inner + 1) if d == -1 else range(inner, xo + 1)
            for x in rng:
                out[y, x] = out[y + 1, x + d * -1] if 0 <= x - d < W else out[y + 1, x]
            out[y, xo, :3] = M.DARK
            out[y, xo, 3] = 255
    # viền ngoài tháp
    al = out[..., 3] > 0
    grow = ndi.binary_dilation(al) & ~al
    grow[T:] = False
    out[grow] = (*M.DARK, 255)
    return out


M.PRE = {"c_inn": _inn_pre, "c_hq": _hq_pre}
# lính gác + thùng đã nằm sẵn trong khối nhà (không cắt riêng kẻo bị đôi)
for _n in ("hq_g1", "hq_g2", "barrel4"):
    M.OBJ.pop(_n, None)
M.DEGREEN = set()
# chỉ xoá khỏi nền: Kael, nhãn F, bong bóng thoại
M.ERASE = [(952, 498, 1038, 628), (928, 462, 1088, 505), (1498, 393, 1692, 468)]
M.FILL_SCALE = 1.8
# UI của ảnh: mờ ra nền thế giới
M.HIDE = [(0, 0, 500, 240), (1770, 10, 1985, 228), (20, 840, 265, 1115), (1645, 1000, 1970, 1110)]

# va chạm: nhà, tường, nước, lan can (toạ độ hiển thị)
COLLIDE = [
    (0, 0, 368, 298), (362, 0, 682, 362), (678, 0, 882, 370), (880, 0, 1082, 136),
    (1118, 0, 1472, 372), (1462, 78, 1788, 356), (1815, 55, 2000, 332), (1470, 0, 2000, 80),
    (0, 434, 705, 770), (698, 438, 852, 795), (1698, 458, 2000, 800),
    (0, 958, 1000, 1125), (748, 920, 928, 1125), (78, 920, 252, 1125), (238, 988, 342, 1125),
    (1178, 745, 1422, 800), (1852, 745, 2000, 800), (1178, 795, 1196, 915), (1195, 798, 1455, 862),
    (1195, 862, 1455, 1125), (1540, 880, 1760, 1125), (1850, 880, 2000, 1125),
    (1455, 985, 1540, 1125), (1760, 985, 1850, 1125),
]
f = M.K * M.SC
M.EXTRA_GD = "const PLATE_SIZE := Vector2(%d, %d)\nconst COLLIDE := [\n" % (round(2720 * M.SC), round(1530 * M.SC)) + "".join(
    "\tRect2(%d, %d, %d, %d),\n" % (round((x0 - M.ORIGIN[0]) * f), round((y0 - M.ORIGIN[1]) * f),
                                    round((x1 - x0) * f), round((y1 - y0) * f)) for x0, y0, x1, y1 in COLLIDE) + "]\n"
M.main()

