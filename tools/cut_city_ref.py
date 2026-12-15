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
M.KIND_SC = {
    "villager": 0.36, "guard": 0.36, "dog": 0.34, "bird": 0.36,
    "prop": 0.35, "bench": 0.36, "board": 0.35, "lamp": 0.36,
}   # người, thú và vật dụng khớp cỡ Kael (~37px)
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
    "lamp3": o((1076, 266, 1122, 404), "lamp", None, [(1080, 340, 1094, 398)], [(1099, 274, 1105, 398), (1081, 309, 1098, 326)]),
    "lamp4": o((1076, 428, 1122, 562), "lamp"),
    "lamp5": o((273, 680, 302, 826), "lamp", None, [], [(283, 686, 291, 820)]),
    "lamp6": o((878, 660, 928, 799), "lamp"),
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
    "gull1": o((82, 362, 118, 400), "bird", None, [(82, 362, 95, 376)], [(93, 373, 111, 391)]),
    "gull2": o((112, 343, 144, 382), "bird", None, [], [(117, 351, 135, 373)]),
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
    "c_inn": blk((366, 0, 676, 372)), "c_thuoc": blk((676, 0, 880, 372)), "c_hq": blk((1126, 0, 1466, 407)),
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
    # hai sườn mái đá phiến: lát bằng mẫu đá thật thay vì kéo sọc chéo
    edges = [(int(np.nonzero(a[1, :, 3])[0].min()), tx0 - 1, -1), (int(np.nonzero(a[1, :, 3])[0].max()), tx1 + 1, 1)]
    for e, inner, d in edges:
        px0, px1 = (e + 2, inner - 1) if d == -1 else (inner + 1, e - 2)
        pat_s = M._sample_tile_patch(a, px0, px1, 2, min(H, 24), ph=6, pw=8)
        sh, sw = pat_s.shape[:2]
        for k in range(1, T):
            y = T - k
            xo = e - d * k                 # mép ngoài thu vào
            if (inner - xo) * (-d) <= 0 if d == -1 else (xo - inner) <= 0:
                break
            rng = range(xo, inner + 1) if d == -1 else range(inner, xo + 1)
            row_s = pat_s[sh - 1 - (k % sh)]
            stag = (k // sh) * (sw // 2)
            for x in rng:
                out[y, x, :3] = row_s[(x + stag) % sw]
                out[y, x, 3] = 255
            out[y, xo, :3] = M.DARK
            out[y, xo, 3] = 255
    # viền ngoài tháp
    al = out[..., 3] > 0
    grow = ndi.binary_dilation(al) & ~al
    grow[T:] = False
    out[grow] = (*M.DARK, 255)
    return out


def _thuoc_pre(a):
    """Xóa 2 góc nền xám/trắng thừa trên mép cắt của Tiệm Thuốc (blk lấy cả góc nền ngoài mái)."""
    a = a.copy()
    h, w = a.shape[:2]
    # góc trên trái và góc trên phải ở 38 hàng đầu nếu sáng trung tính (nền đường/trời) thì xóa trong suốt
    top_h = min(h, S(34))
    rgb = a[:top_h, :, :3].astype(int)
    bright_neutral = (rgb.mean(2) > 155) & ((rgb.max(2) - rgb.min(2)) < 36)
    # chỉ xóa các vùng dính mép trái/phải/trên (flood từ biên góc trên)
    seed = np.zeros((top_h, w), bool)
    seed[0, :] = bright_neutral[0, :]
    seed[:, 0] = bright_neutral[:, 0]
    seed[:, -1] = bright_neutral[:, -1]
    lab, _ = ndi.label(bright_neutral)
    hit = np.unique(lab[seed])
    hit = hit[hit > 0]
    if len(hit):
        rm = np.isin(lab, hit)
        a[:top_h][rm] = 0
    return a


M.PRE = {"c_inn": _inn_pre, "c_hq": _hq_pre, "c_thuoc": _thuoc_pre}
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
]
# nhà bị mép ảnh cắt: đặt đè bản sao căn nguyên vẹn trong ảnh (chân nhà, toạ độ hiển thị)
COPIES = [("th_do", 1972, 772), ("th_do", 12, 772), ("th_phai", 1905, 342)]
_ORIG_FOOT = {"th_do": (405, 769), "th_phai": (1794, 743)}
f = M.K * M.SC
M.EXTRA_GD = "const PLATE_SIZE := Vector2(%d, %d)\nconst COLLIDE := [\n" % (round(2720 * M.SC), round(1530 * M.SC)) + "".join(
    "\tRect2(%d, %d, %d, %d),\n" % (round((x0 - M.ORIGIN[0]) * f), round((y0 - M.ORIGIN[1]) * f),
                                    round((x1 - x0) * f), round((y1 - y0) * f)) for x0, y0, x1, y1 in COLLIDE) + "]\n"
M.OBJ["boat"] = ((1855, 752, 2000, 946), (1945, 940), "boat", [], [
    ("p", [(1860, 886), (1880, 880), (2000, 876), (2000, 936), (1890, 942), (1866, 906)]),  # thân thuyền
    ("p", [(1943, 784), (1879, 893), (1942, 893)]),                              # buồm tam giác
    ("p", [(1941, 762), (1950, 762), (1950, 880), (1941, 880)]),                 # cột buồm
    ("p", [(1946, 788), (1964, 786), (1962, 832), (1950, 836)]),                 # buồm cuộn
    ("p", [(1944, 800), (1984, 755), (1989, 760), (1948, 807)]),                 # sào
    ("p", [(1955, 868), (2000, 866), (2000, 885), (1955, 885)]),                 # mui
], True)


def _boat_pre(a):
    # thuyền buồm bị mép ảnh cắt: mũi thuyền vẽ bù bằng cách lật đối xứng qua cột buồm
    h, w = a.shape[:2]
    pad = S(14)
    out = np.zeros((h, w + 2 * pad, 4), np.uint8)
    out[:, pad:pad + w] = a
    cx = (w + 2 * pad) // 2
    mast = cx + int(round((1945 - 1945) * M.K * M.SC))
    cut = pad + int(np.nonzero(a[..., 3].any(0))[0].max())
    hull0 = int(h * 0.62)
    for x in range(cut - 1, w + 2 * pad):
        src = 2 * mast - x
        if 0 <= src < out.shape[1]:
            out[hull0:, x] = out[hull0:, src]
    return out


M.PRE["boat"] = _boat_pre
M.NOERASE = {"boat"}
M.main()

# va chạm mặt nước tự động: ô 6px của nền phố có >= 60% điểm nước (xanh ngọc) -> chặn; thuyền giữa nước cũng chặn
from PIL import Image as _I
_pl = np.array(_I.open(os.path.join(M.OUT, "plate.png"))).astype(int)
_wat = (_pl[..., 2] > _pl[..., 0] + 18) & (_pl[..., 1] > _pl[..., 0] + 8) & (_pl[..., 3] > 0)
_wat = ndi.binary_opening(_wat, iterations=1)
_C = 6
_gh, _gw = _wat.shape[0] // _C, _wat.shape[1] // _C
_cell = _wat[:_gh * _C, :_gw * _C].reshape(_gh, _C, _gw, _C).mean((1, 3)) >= 0.6
_cell = ndi.binary_fill_holes(_cell)
_po = (-round(M.ORIGIN[0] * M.K * M.SC), -round(M.ORIGIN[1] * M.K * M.SC))
_rects = []
for _y in range(_gh):
    if _po[1] + _y * _C < 220:
        continue
    _x = 0
    while _x < _gw:
        if _cell[_y, _x]:
            _x0 = _x
            while _x < _gw and _cell[_y, _x]:
                _x += 1
            _rects.append((_po[0] + _x0 * _C, _po[1] + _y * _C, (_x - _x0) * _C, _C))
        _x += 1
_f = M.K * M.SC
_th = [r for r in open(os.path.join(M.ROOT, M.LAYOUT)) if r.strip().startswith('["th_do"')][0]
with open(os.path.join(M.ROOT, M.LAYOUT), "a") as _fh:
    _fh.write("const WATER_COLLIDE := [\n" + "".join("\tRect2(%d, %d, %d, %d),\n" % r for r in _rects) + "]\n")
    _fh.write("## bản sao nhà nguyên căn đè lên nhà bị mép ảnh cắt: [tên, độ dời x so với vị trí gốc của nó]\n")
    _fh.write("const COPIES := [\n" + "".join('\t["%s", Vector2(%d, %d)],\n' % (n, round((fx - _ORIG_FOOT[n][0]) * _f), round((fy - _ORIG_FOOT[n][1]) * _f)) for n, fx, fy in COPIES) + "]\n")
print("water rects", len(_rects))

