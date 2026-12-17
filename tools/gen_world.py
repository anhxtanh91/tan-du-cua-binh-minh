"""Sinh dữ liệu thế giới từ bản đồ: assets/world/biome.png (id biome, 1 ô = 16 px game),
scripts/world_data.gd (va chạm gộp thành hình chữ nhật, địa danh), assets/ui/world_map.png (bản đồ cho phím M).

Chạy: python3 tools/gen_world.py   (cần numpy, scipy, pillow, opencv-python-headless)
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd

sys.path.insert(0, os.path.dirname(__file__))
from world_def import *  # noqa

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC = os.path.join(ROOT, "assets/source/world_map.png")

im = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float32)
H, W = im.shape[:2]
lum = im.mean(2)


def poly_mask(pts, shape=(H, W)):
    m = np.zeros(shape, np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32)], 1)
    return m.astype(bool)


def ellipse_mask(e, shape=(H, W)):
    (cx, cy), rx, ry = e
    m = np.zeros(shape, np.uint8)
    cv2.ellipse(m, (cx, cy), (rx, ry), 0, 0, 360, 1, -1)
    return m.astype(bool)


def line_mask(pts, half_w, shape=(H, W)):
    m = np.zeros(shape, np.uint8)
    for a, b in zip(pts[:-1], pts[1:]):
        cv2.line(m, (int(a[0]), int(a[1])), (int(b[0]), int(b[1])), 1, max(1, int(round(half_w * 2))))
    for p in pts:
        cv2.circle(m, (int(p[0]), int(p[1])), int(round(half_w)), 1, -1)
    return m.astype(bool)


# ---------------------------------------------------------------- đất liền
fx0, fy0, fx1, fy1 = FRAME
land = np.ones((H, W), bool)       # phía Bắc/Đông không có biển: ngoài khung là núi
outside = np.ones((H, W), bool)
outside[fy0:fy1, fx0:fx1] = False
for sp in SEAS:
    land &= ~poly_mask(sp)
for la in LAND_ADD:
    land |= poly_mask(la)
bx0, by0, bx1, by1 = BLOCK
land[by0:by1, bx0:bx1] = True

bio = np.full((H, W), SEA, np.uint8)
bio[land] = GRASS


def polys(lst):
    m = np.zeros((H, W), bool)
    for p in lst:
        m |= poly_mask(p)
    return m


# ---------------------------------------------------------------- vùng
swamp = poly_mask(SWAMP_AREA) & land
mtn = polys(MOUNTAINS) & ~polys(POCKETS) & land
darkland = poly_mask(DARK_LAND) & land
city = ellipse_mask(CITY) & land

bio[polys(FORESTS) & land] = FOREST
bio[poly_mask(HILLS) & land & (bio == GRASS)] = ROCKY
bio[poly_mask(PLATEAU_AREA) & land] = PLATEAU
bio[poly_mask(BATTLE_AREA) & land] = BATTLE
bio[poly_mask(MARSH) & land] = SWAMP

rng = np.random.default_rng(3)
nz = nd.gaussian_filter(rng.random((H // 4, W // 4)), 3)
nz = cv2.resize(nz.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
nz = (nz - nz.mean()) / nz.std()
bio[swamp] = SWAMP
bio[swamp & (nz < -0.9)] = SWAMP_FOREST

water = np.zeros((H, W), bool)
for e in LAKES:
    water |= ellipse_mask(e) & land
for rv in RIVERS:
    water |= line_mask(rv, RIVER_W) & land
water |= swamp & (nz > 1.0)
water |= poly_mask(MARSH) & (nz > 0.8)
water[by0:by1, bx0:bx1] = False
bio[water & ~swamp] = WATER
bio[water & swamp] = SWAMP_WATER

foot = nd.binary_dilation(mtn, iterations=3) & land & ~mtn & ~water
bio[foot & (bio != FOREST)] = ROCKY
bio[mtn] = MOUNTAIN
bio[outside & land] = MOUNTAIN
mtn |= outside & land

bio[darkland] = DARK
bio[poly_mask(DEAD_FOREST) & land] = DEADFOREST
dm = (polys(DARK_MOUNTAINS) if DARK_MOUNTAINS else np.zeros((H, W), bool)) & ~poly_mask(SPIRE_POCKET)
bio[dm & land] = DARK_MTN
bio[poly_mask(VOID_CHASM) & land] = VOID

rift = np.zeros((H, W), np.uint8)
for (x0, y0, w0), (x1, y1, w1) in zip(RIFT_LINE[:-1], RIFT_LINE[1:]):
    n = 12
    for i in range(n + 1):
        t = i / n
        cv2.circle(rift, (int(x0 + (x1 - x0) * t), int(y0 + (y1 - y0) * t)), int(w0 + (w1 - w0) * t), 1, -1)
bio[(rift > 0) & land] = RIFT

sea = ~land
coast = nd.binary_dilation(sea, iterations=3) & land
sandable = np.isin(bio, [GRASS, FOREST, PLATEAU, BATTLE, ROCKY])
bio[coast & sandable] = SAND
bio[coast & np.isin(bio, [DARK, DEADFOREST])] = BLACKROCK

bio[city] = COBBLE
(cx, cy), rx, ry = CITY
ring = ellipse_mask(((cx, cy), rx, ry)) & ~ellipse_mask(((cx, cy), rx - 3, ry - 3))
for gx, gy in CITY_GATES:
    ring &= ~ellipse_mask(((gx, gy), 7, 7))
bio[ring & land] = WALL
castle = ellipse_mask(CASTLE) & land
bio[castle] = COBBLE
(kx, ky), krx, kry = CASTLE
kring = castle & ~ellipse_mask(((kx, ky), krx - 3, kry - 3))
for gx, gy in CASTLE_GATES:
    kring &= ~ellipse_mask(((gx, gy), 7, 7))
bio[kring] = WALL
for hp in HARBORS:   # bến cảng thông biển
    bio[poly_mask(hp)] = SEA
for dk in DOCKS:     # cầu tàu gỗ trên mặt biển
    bio[poly_mask(dk)] = BRIDGE

pre_roads = bio.copy()
for rd in ROADS:
    m = line_mask(rd, ROAD_W) & land
    wide = line_mask(rd, PASS_W) & land
    over = np.isin(bio, [WATER, RIFT, SWAMP_WATER, DARK_WATER])
    bio[m & over] = BRIDGE
    hard = np.isin(bio, [MOUNTAIN, DARK_MTN, SNOW])
    bio[wide & hard] = ROCKY
    bio[m & ~over & ~np.isin(bio, [BRIDGE, COBBLE, WALL])] = ROAD
    bio[m & (bio == WALL)] = COBBLE   # cổng thành

gap = np.isin(bio, [WATER, RIFT, SWAMP_WATER, DARK_WATER, BRIDGE])
lb, nb = nd.label(bio == BRIDGE)
for sl in nd.find_objects(lb):
    ys, xs = sl
    if (ys.stop - ys.start) * (xs.stop - xs.start) > 1600:
        continue
    comp = lb[sl] > 0
    yy, xx = np.nonzero(comp)
    hw = BRIDGE_HW
    sub_b = bio[sl]
    sub_b[comp] = np.where(gap[sl][comp], ROAD, sub_b[comp])   # tạm bỏ cầu cũ
    # cầu thẳng theo hướng dài hơn của mảng (ngang hoặc dọc), nối dài 3px vào bờ
    if xs.stop - xs.start >= ys.stop - ys.start:
        cy = ys.start + int(np.median(yy))
        y0b, y1b = cy - hw, cy + hw + 1
        x0b, x1b = xs.start - 3, xs.stop + 3
        band = (slice(y0b, y1b), slice(x0b, x1b))
    else:
        cx = xs.start + int(np.median(xx))
        band = (slice(ys.start - 3, ys.stop + 3), slice(cx - hw, cx + hw + 1))
    g2 = gap[band] & ~np.isin(pre_roads[band], [SEA, MOUNTAIN, DARK_MTN, WALL, VOID])
    bio[band][g2] = BRIDGE
    land_b = ~g2 & (bio[band] != BRIDGE) & ~np.isin(bio[band], [MOUNTAIN, DARK_MTN, SNOW, WALL, SEA, VOID])
    bio[band][land_b] = ROAD
    # chỗ đường cũ chéo qua nước: trả lại nước
    sub_b = bio[sl]
    old = comp & (sub_b == ROAD) & gap[sl]
    sub_b[old] = pre_roads[sl][old]
# ---------------------------------------------------------------- ngã đường -> quảng trường
def _dense(rd):
    out = []
    for a, b in zip(rd[:-1], rd[1:]):
        n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) + 1
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    out.append(tuple(rd[-1]))
    return np.array(out, np.float32)


dense = [_dense(rd) for rd in ROADS]
cands = [tuple(p) for rd in ROADS for p in rd]
JUNCS = []
for cx_, cy_ in cands:
    if bx0 - 12 <= cx_ <= bx1 + 12 and by0 - 12 <= cy_ <= by1 + 12:
        continue
    if ((cx_ - CITY[0][0]) / (CITY[1] + 30)) ** 2 + ((cy_ - CITY[0][1]) / (CITY[2] + 30)) ** 2 < 1:
        continue
    if any(np.hypot(cx_ - j[0], cy_ - j[1]) < 24 for j in JUNCS):
        continue
    angs = []
    for dp in dense:
        dd = np.hypot(dp[:, 0] - cx_, dp[:, 1] - cy_)
        if dd.min() > 4:
            continue
        ring = dp[(dd > 9) & (dd < 12)]
        for q in ring:
            a = np.arctan2(q[1] - cy_, q[0] - cx_)
            if all(abs((a - b + np.pi) % (2 * np.pi) - np.pi) > 0.6 for b in angs):
                angs.append(float(a))
    if len(angs) < 3:
        continue
    under_j = pre_roads[int(cy_), int(cx_)]
    # chỉ nơi có người ở mới có chợ/quảng trường; chỗ hoang vắng chỉ cắm biển chỉ đường
    near_town = any(k in ("village", "village_small", "outpost", "home", "city", "camp")
                    and np.hypot(cx_ - mx, cy_ - my) < 60 for _, mx, my, k, _ in PLACES)
    if ((cx_ - CASTLE[0][0]) / (CASTLE[1] + 40)) ** 2 + ((cy_ - CASTLE[0][1]) / (CASTLE[2] + 40)) ** 2 < 1:
        continue
    win = pre_roads[int(cy_) - 14:int(cy_) + 15, int(cx_) - 14:int(cx_) + 15]
    forest_frac = np.isin(win, [FOREST, SWAMP_FOREST, DEADFOREST, MUSHROOM]).mean()
    kind = "market" if near_town else "sign"
    JUNCS.append((cx_, cy_, kind, angs))
JUNC_R = {"market": 290, "well": 60, "dark": 56, "sign": 0}     # bán kính px game
# Chợ dựng y như ảnh mẫu của người dùng: vòng đá quanh đài phun nước + 4 nhánh đá thẳng Bắc/Nam/Đông/Tây.
# Đường cũ bị cắt ở mép khu chợ và nối vào đầu nhánh gần nhất, để sạp/nhà trong ảnh không đè lên đường.
MK_R = 430 / SCALE          # bán kính khu chợ (px bản đồ): nền ảnh mẫu rộng 816x459 px game
MK_CIRCLE = 125             # bán kính vòng đá quanh đài nước (px game)
MK_ARM_HW = 46              # nửa bề rộng nhánh đá (px game)
MK_ARMS = ((0, -1, 330), (0, 1, 200), (-1, 0, 420), (1, 0, 420))   # hướng + chiều dài nhánh đá (px game), như ảnh
MARKET_ARMS = []            # [(tâm, đầu nhánh)] px bản đồ


def _clip_roads(roads, cx, cy, tips):
    out = []
    for rd in roads:
        d = _dense(rd)
        inside = np.hypot(d[:, 0] - cx, d[:, 1] - cy) < MK_R
        if not inside.any():
            out.append(rd)
            continue
        i = 0
        n = len(d)
        while i < n:
            if inside[i]:
                i += 1
                continue
            j = i
            while j < n and not inside[j]:
                j += 1
            run = [tuple(map(float, p)) for p in d[i:j:4]] + [tuple(map(float, d[j - 1]))]
            if i > 0:      # đầu đoạn chạm mép chợ: nối vào đầu nhánh gần nhất
                t = min(tips, key=lambda q: np.hypot(q[0] - run[0][0], q[1] - run[0][1]))
                run = [t] + run
            if j < n:
                t = min(tips, key=lambda q: np.hypot(q[0] - run[-1][0], q[1] - run[-1][1]))
                run = run + [t]
            if len(run) >= 2:
                out.append(run)
            i = j
    return out


for cx_, cy_, kind, angs in JUNCS:
    if kind == "sign":
        continue
    if kind == "market":
        tips = [(cx_ + dx * ln / SCALE, cy_ + dy * ln / SCALE) for dx, dy, ln in MK_ARMS]
        ROADS = _clip_roads(ROADS, cx_, cy_, tips)
        zone = ellipse_mask(((int(cx_), int(cy_)), int(MK_R) + 1, int(MK_R) + 1))
        bio[zone & (bio == ROAD)] = pre_roads[zone & (bio == ROAD)]
        m = ellipse_mask(((int(cx_), int(cy_)), MK_CIRCLE // SCALE, MK_CIRCLE // SCALE))
        for t in tips:
            MARKET_ARMS.append(((cx_, cy_), t))
            m |= line_mask([(cx_, cy_), t], MK_ARM_HW / SCALE)
        for rd in ROADS:
            m |= line_mask(rd, ROAD_W) & zone
        m &= land
    else:
        m = ellipse_mask(((int(cx_), int(cy_)), JUNC_R[kind] // SCALE + 1, JUNC_R[kind] // SCALE + 1)) & land
    m &= ~np.isin(bio, [WATER, RIFT, SWAMP_WATER, DARK_WATER, SEA, VOID, BRIDGE, MOUNTAIN, DARK_MTN, SNOW, WALL])
    bio[m] = ROAD
print("ngã đường:", [(int(j[0]), int(j[1]), j[2], len(j[3])) for j in JUNCS])

bio[by0:by1, bx0:bx1] = GRASS

# ---------------------------------------------------------------- nền dưới đường + vật liệu đường
# Đường không vẽ theo ô nữa: shader vẽ đường từ trường khoảng cách mượt (assets/world/road.png).
# Kênh G của biome.png là nền thật bên dưới ô ROAD; kênh B là vật liệu đường gần nhất.
under = bio.copy()
rm = bio == ROAD
pr = pre_roads.copy()
pr[np.isin(pr, [MOUNTAIN, DARK_MTN, SNOW])] = ROCKY
pr[pr == WALL] = COBBLE
pr[np.isin(pr, [WATER, RIFT, SWAMP_WATER, DARK_WATER, SEA, VOID, ROAD])] = GRASS
under[rm] = pr[rm]

M_DIRT, M_COBBLE, M_GRAVEL, M_BOARD, M_DARK, M_PAVED = 1, 2, 3, 4, 5, 6
yy_, xx_ = np.mgrid[0:H, 0:W]
town = np.zeros((H, W), bool)
for name, mx, my, kind, rad in PLACES:
    if kind in ("village", "village_small", "outpost", "home", "academy", "port", "dwarf_hold"):
        town |= (xx_ - mx) ** 2 + (yy_ - my) ** 2 < 38 ** 2
del yy_, xx_
city_m = ellipse_mask(((CITY[0][0], CITY[0][1]), CITY[1] + 22, CITY[2] + 22)) | ellipse_mask(((CASTLE[0][0], CASTLE[0][1]), CASTLE[1] + 18, CASTLE[2] + 18))
cl = np.zeros((H, W), np.uint8)       # tâm đường, giá trị = vật liệu
u = pre_roads
mat = np.full((H, W), M_DIRT, np.uint8)
mat[np.isin(u, [MOUNTAIN, DARK_MTN, SNOW])] = M_GRAVEL
mat[np.isin(u, [SWAMP, SWAMP_FOREST, SWAMP_WATER])] = M_BOARD
mat[np.isin(u, [DARK, DEADFOREST, BLACKROCK, VOID, CRATER])] = M_DARK
mat[town] = M_COBBLE
mat[city_m] = M_COBBLE
MIN_RUN = 24   # đoạn vật liệu ngắn hơn (px bản đồ) thì theo đoạn trước
for rd in ROADS:
    pts = []
    for a, b in zip(rd[:-1], rd[1:]):
        n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) + 1
        for t in np.linspace(0, 1, n, endpoint=False):
            pts.append((int(round(a[0] + (b[0] - a[0]) * t)), int(round(a[1] + (b[1] - a[1]) * t))))
    pts.append((int(rd[-1][0]), int(rd[-1][1])))
    ms = [int(mat[y, x]) for x, y in pts]
    changed = True
    while changed:
        changed = False
        runs = []
        i = 0
        while i < len(ms):
            j = i
            while j < len(ms) and ms[j] == ms[i]:
                j += 1
            runs.append((i, j))
            i = j
        for k, (i, j) in enumerate(runs):
            if j - i < MIN_RUN and len(runs) > 1 and ms[i] != M_COBBLE:
                rep = ms[runs[k - 1][0]] if k > 0 else ms[runs[k + 1][0]]
                if rep != ms[i]:
                    ms[i:j] = [rep] * (j - i)
                    changed = True
                    break
    for (x, y), v in zip(pts, ms):
        cl[y, x] = v
for st in CITY_STREETS:
    m = np.zeros((H, W), np.uint8)
    for a, b in zip(st[:-1], st[1:]):
        cv2.line(m, (int(a[0]), int(a[1])), (int(b[0]), int(b[1])), 1, 1)
    cl[m.astype(bool)] = M_PAVED
JUNC_MAT = {"market": M_PAVED, "well": M_COBBLE, "dark": M_DARK}
for cx_, cy_, kind, angs in JUNCS:
    if kind in ("sign", "market"):
        continue
    cv2.circle(cl, (int(cx_), int(cy_)), JUNC_R[kind] // SCALE + 2, int(JUNC_MAT[kind]), -1)
for cx_, cy_, kind, angs in JUNCS:
    if kind == "market":
        cv2.circle(cl, (int(cx_), int(cy_)), MK_CIRCLE // SCALE + 2, int(M_PAVED), -1)
for a, b in MARKET_ARMS:
    cv2.line(cl, (int(a[0]), int(a[1])), (int(b[0]), int(b[1])), int(M_PAVED), int(MK_ARM_HW * 2 / SCALE) + 2)
_, (iy, ix) = nd.distance_transform_edt(cl == 0, return_indices=True)
road_mat = cl[iy, ix]

# ---------------------------------------------------------------- lưới biome (2 px bản đồ / ô)
gx0, gy0, gx1, gy1 = GRID
sub = bio[gy0:gy1, gx0:gx1]
gh, gw = sub.shape[0] // CELL_MAP, sub.shape[1] // CELL_MAP
# lấy mẫu "mode" đơn giản: điểm giữa ô
grid = sub[CELL_MAP // 2::CELL_MAP, CELL_MAP // 2::CELL_MAP][:gh, :gw].copy()
grid_under = under[gy0:gy1, gx0:gx1][CELL_MAP // 2::CELL_MAP, CELL_MAP // 2::CELL_MAP][:gh, :gw].copy()
grid_mat = road_mat[gy0:gy1, gx0:gx1][CELL_MAP // 2::CELL_MAP, CELL_MAP // 2::CELL_MAP][:gh, :gw].copy()
blocked = np.isin(grid, list(BLOCKED))

# kiểm tra liên thông từ làng
cell_world = 16
W0 = ((gx0 - M0[0]) * SCALE, (gy0 - M0[1]) * SCALE)


def world_to_cell(wx, wy):
    return int((wx - W0[0]) // cell_world), int((wy - W0[1]) // cell_world)


def map_to_world(mx, my):
    return ((mx - M0[0]) * SCALE, (my - M0[1]) * SCALE)


lab_w, _ = nd.label(~blocked)
hx, hy = world_to_cell(1000, 1400)
home_lab = lab_w[hy, hx]
print("grid", grid.shape, "world origin", W0, "home label", home_lab)
bad = []
for name, mx, my, kind, rad in PLACES:
    wx, wy = map_to_world(mx, my)
    cx_, cy_ = world_to_cell(wx, wy)
    # tìm ô đi được gần nhất trong bán kính
    ok = False
    for rr in range(0, 6):
        ys, xs = slice(max(cy_ - rr, 0), cy_ + rr + 1), slice(max(cx_ - rr, 0), cx_ + rr + 1)
        if (lab_w[ys, xs] == home_lab).any():
            ok = True
            break
    if not ok and kind not in ("region", "lighthouse"):
        bad.append(name)
print("không tới được:", bad)

os.makedirs(os.path.join(ROOT, "assets/world"), exist_ok=True)
Image.fromarray(np.dstack([grid, grid_under, grid_mat])).save(os.path.join(ROOT, "assets/world/biome.png"))
# bản độ phân giải gấp đôi (1 ô = 8 px game) chỉ để shader vẽ mép mượt hơn
hi = np.dstack([bio[gy0:gy0 + gh * CELL_MAP, gx0:gx0 + gw * CELL_MAP], under[gy0:gy0 + gh * CELL_MAP, gx0:gx0 + gw * CELL_MAP],
                road_mat[gy0:gy0 + gh * CELL_MAP, gx0:gx0 + gw * CELL_MAP]])
Image.fromarray(hi).save(os.path.join(ROOT, "assets/world/biome_hi.png"))

# trường khoảng cách có dấu tới mép đường (px game) tại tâm ô, lọc tuyến tính trong shader
cyc = (np.arange(gh) + 0.5) * cell_world + W0[1]
cxc = (np.arange(gw) + 0.5) * cell_world + W0[0]
PX, PY = np.meshgrid(cxc, cyc)
sdf = np.full((gh, gw), 1e9, np.float32)
segs = [(rd, ROAD_HW) for rd in ROADS] + [(st, STREET_HW) for st in CITY_STREETS]
# quảng trường: đoạn thẳng suy biến tại tâm, nửa bề rộng = bán kính
segs += [([(cx_, cy_), (cx_ + 0.01, cy_)], JUNC_R[kind]) for cx_, cy_, kind, _ in JUNCS if kind not in ("sign", "market")]
segs += [([(cx_, cy_), (cx_ + 0.01, cy_)], MK_CIRCLE) for cx_, cy_, kind, _ in JUNCS if kind == "market"]
segs += [([a, b], MK_ARM_HW) for a, b in MARKET_ARMS]
for rd, hw in segs:
    pts = [map_to_world(*p) for p in rd]
    for (ax, ay), (bx, by) in zip(pts[:-1], pts[1:]):
        x0, x1 = min(ax, bx) - 200, max(ax, bx) + 200
        y0, y1 = min(ay, by) - 200, max(ay, by) + 200
        ci0, ci1 = np.searchsorted(cxc, [x0, x1])
        cj0, cj1 = np.searchsorted(cyc, [y0, y1])
        if ci1 <= ci0 or cj1 <= cj0:
            continue
        px, py = PX[cj0:cj1, ci0:ci1], PY[cj0:cj1, ci0:ci1]
        dx, dy = bx - ax, by - ay
        t = np.clip(((px - ax) * dx + (py - ay) * dy) / max(dx * dx + dy * dy, 1e-6), 0, 1)
        d = np.hypot(px - ax - t * dx, py - ay - t * dy) - hw
        sdf[cj0:cj1, ci0:ci1] = np.minimum(sdf[cj0:cj1, ci0:ci1], d)
# trong khối làng: không vẽ đường của thế giới (làng có nền riêng)
bxw0, byw0 = world_to_cell(*map_to_world(bx0, by0))
bxw1, byw1 = world_to_cell(*map_to_world(bx1, by1))
sdf[max(byw0, 0):byw1, max(bxw0, 0):bxw1] = np.maximum(sdf[max(byw0, 0):byw1, max(bxw0, 0):bxw1], 60)
enc = np.clip(sdf * 2 + 64, 0, 255).round().astype(np.uint8)
Image.fromarray(enc).save(os.path.join(ROOT, "assets/world/road.png"))
print("road.png", enc.shape, "ô có đường", int((sdf < 0).sum()))

# ảnh xem trước
pal = np.array([
    (70, 110, 160), (120, 170, 80), (50, 110, 50), (120, 110, 100), (90, 80, 95), (50, 40, 55), (90, 160, 210),
    (25, 15, 20), (230, 210, 150), (170, 130, 80), (160, 160, 150), (90, 90, 90), (100, 110, 70), (70, 100, 90),
    (150, 100, 50), (180, 180, 100), (130, 100, 80), (150, 90, 170), (70, 60, 60), (110, 30, 160), (40, 40, 45),
    (30, 20, 20), (240, 240, 250), (150, 140, 120), (60, 90, 55), (40, 50, 70)], np.uint8)
Image.fromarray(pal[grid]).save("/tmp/aeth/biome_preview.png")

# ---------------------------------------------------------------- va chạm: gộp ô chặn thành hình chữ nhật
rects = []
used = np.zeros_like(blocked)
gh, gw = blocked.shape
for y in range(gh):
    x = 0
    row = blocked[y] & ~used[y]
    while x < gw:
        if not row[x]:
            x += 1
            continue
        x1 = x
        while x1 < gw and row[x1]:
            x1 += 1
        # mở rộng xuống dưới
        y1 = y + 1
        while y1 < gh and blocked[y1, x:x1].all() and not used[y1, x:x1].any():
            y1 += 1
        used[y:y1, x:x1] = True
        rects.append((x, y, x1 - x, y1 - y))
        row = blocked[y] & ~used[y]
        x = x1
print("rects", len(rects))

flat = ",".join("%d,%d,%d,%d" % r for r in rects)
places = []
for name, mx, my, kind, rad in PLACES:
    wx, wy = map_to_world(mx, my)
    places.append('\t["%s", Vector2(%d, %d), "%s", %d],' % (name, wx, wy, kind, rad * SCALE))
DIRS = ["Đông", "Đông Nam", "Nam", "Tây Nam", "Tây", "Tây Bắc", "Bắc", "Đông Bắc"]
named = [(n, mx, my) for n, mx, my, k, _ in PLACES if k not in ("region", "pass")]


def sign_lines(cx_, cy_):
    """Mỗi nhánh đường: đi dọc theo đường tới địa danh đầu tiên."""
    lines = []
    for dp in dense:
        dd = np.hypot(dp[:, 0] - cx_, dp[:, 1] - cy_)
        i0 = int(dd.argmin())
        if dd[i0] > 4:
            continue
        for seq in (dp[i0 + 1:], dp[:i0][::-1]):
            if len(seq) < 12:
                continue
            hit = None
            for q in seq[8::3]:
                for n, mx, my in named:
                    if np.hypot(q[0] - mx, q[1] - my) < 26 and np.hypot(cx_ - mx, cy_ - my) > 30:
                        hit = n
                        break
                if hit:
                    break
            if not hit:
                ex, ey = seq[-1]
                best = min(named, key=lambda t: np.hypot(t[1] - ex, t[2] - ey))
                if np.hypot(best[1] - ex, best[2] - ey) < 90 and np.hypot(best[1] - cx_, best[2] - cy_) > 30:
                    hit = best[0]
            if not hit:
                continue
            a = np.degrees(np.arctan2(seq[10][1] - cy_, seq[10][0] - cx_)) % 360
            dname = DIRS[int((a + 22.5) // 45) % 8]
            line = dname + ": " + hit.split(" (")[0]
            if not any(l.endswith(": " + hit.split(" (")[0]) for l in lines):
                lines.append(line)
    return "\\n".join(lines)


juncs = []
for cx_, cy_, kind, angs in JUNCS:
    wx, wy = map_to_world(cx_, cy_)
    juncs.append('\t[Vector2(%d, %d), "%s", %d, [%s], "%s"],' % (wx, wy, kind, JUNC_R[kind], ", ".join("%.3f" % a for a in angs), sign_lines(cx_, cy_)))
gd = f'''extends RefCounted
## SINH TỰ ĐỘNG bởi tools/gen_world.py — đừng sửa tay.

const MAP_SCALE := {SCALE}
const MAP_ORIGIN := Vector2({M0[0]}, {M0[1]})      # toạ độ bản đồ ứng với world (0,0)
const GRID_ORIGIN := Vector2({W0[0]}, {W0[1]})
const CELL := {cell_world}
const GRID_SIZE := Vector2i({gw}, {gh})
const SEA := {SEA}
const GRASS := {GRASS}
const FOREST := {FOREST}
const MOUNTAIN := {MOUNTAIN}
const DARK := {DARK}
const DARK_MTN := {DARK_MTN}
const WATER := {WATER}
const RIFT := {RIFT}
const SAND := {SAND}
const ROAD := {ROAD}
const COBBLE := {COBBLE}
const WALL := {WALL}
const SWAMP := {SWAMP}
const SWAMP_WATER := {SWAMP_WATER}
const BRIDGE := {BRIDGE}
const PLATEAU := {PLATEAU}
const BATTLE := {BATTLE}
const MUSHROOM := {MUSHROOM}
const DEADFOREST := {DEADFOREST}
const VOID := {VOID}
const BLACKROCK := {BLACKROCK}
const CRATER := {CRATER}
const SNOW := {SNOW}
const ROCKY := {ROCKY}
const SWAMP_FOREST := {SWAMP_FOREST}
const DARK_WATER := {DARK_WATER}

## Ô bị chặn gộp thành chữ nhật: x, y, w, h (đơn vị ô)
const RECTS := [{flat}]

## Quảng trường ở ngã đường: [vị trí world, loại (market/well/dark), bán kính px, [góc các nhánh đường]]
const JUNCTIONS := [
{chr(10).join(juncs)}
]

## [tên, vị trí world, loại, bán kính vùng]
const PLACES := [
{chr(10).join(places)}
]
'''
with open(os.path.join(ROOT, "scripts/world_data.gd"), "w") as f:
    f.write(gd)

# bản đồ cho phím M (bỏ khung ngoài), lưu thông tin để quy đổi
crop = (20, 20, W - 20, H - 20)
ui = Image.open(SRC).convert("RGB").crop(crop).resize((1280, int(1280 * (crop[3] - crop[1]) / (crop[2] - crop[0]))), Image.LANCZOS)
ui.save(os.path.join(ROOT, "assets/ui/world_map.jpg"), quality=85)
print("ui map", ui.size, "crop", crop)
