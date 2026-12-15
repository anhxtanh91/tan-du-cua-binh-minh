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
dark = nd.binary_dilation(lum < 150, iterations=2)
lab, _ = nd.label(~dark)
sea0 = lab == lab[1000, 150]
sea0 = nd.binary_closing(sea0, iterations=12)
op = nd.binary_opening(sea0, structure=np.ones((3, 3)), iterations=14)
lab2, _ = nd.label(op)
keep = set(int(lab2[y, x]) for y, x in [(1000, 150), (900, 2600), (1450, 1300), (250, 800), (1400, 2000)]) - {0}
s2 = np.isin(lab2, list(keep))
s2 = (nd.binary_dilation(s2, iterations=14) & sea0) | s2
land_auto = ~s2
lab3, _ = nd.label(land_auto)
land_auto = nd.binary_fill_holes(lab3 == lab3[800, 1300])
land = land_auto | poly_mask(WEST_LAND)
bx0, by0, bx1, by1 = BLOCK
land[by0:by1, bx0:bx1] = True
for e in ISLETS:
    land |= ellipse_mask(e)
land = nd.binary_fill_holes(land)
# làm mượt bờ
land = nd.binary_opening(nd.binary_closing(land, iterations=3), iterations=2)
land[by0:by1, bx0:bx1] = True
for e in ISLETS:
    land |= ellipse_mask(e)

bio = np.full((H, W), SEA, np.uint8)
bio[land] = GRASS

# ---------------------------------------------------------------- đặc trưng màu
r, g, b = im[..., 0], im[..., 1], im[..., 2]
green = nd.uniform_filter(g - (r + b) / 2, 15)
blue = nd.uniform_filter(b - r, 5)
lum_s = nd.uniform_filter(lum, 5)

swamp = poly_mask(SWAMP_AREA) & land
mtn = np.zeros((H, W), bool)
for p in MOUNTAINS:
    mtn |= poly_mask(p)
for p in POCKETS:
    mtn &= ~poly_mask(p)
mtn &= land
darkland = poly_mask(DARK_LAND) & land
city = ellipse_mask(CITY) & land

forest = (green > 8.5) & land & ~swamp & ~mtn & ~darkland & ~city
forest = nd.binary_opening(forest, iterations=2)
bio[forest] = FOREST

plateau = poly_mask(PLATEAU_AREA) & land & ~mtn & ~forest
bio[plateau] = PLATEAU
battle = poly_mask(BATTLE_AREA) & land & ~city
bio[battle] = BATTLE

bio[swamp] = SWAMP
bio[swamp & (green > 7.0)] = SWAMP_FOREST
bio[poly_mask(MUSHROOM_AREA) & land] = MUSHROOM

# nước (sông/hồ vẽ màu xanh nhạt)
water = (blue > -12) & (lum_s > 170) & land & ~mtn & ~darkland & ~city
water = nd.binary_opening(water, iterations=1)
lw, nlw = nd.label(water)
sizes = nd.sum(water, lw, range(1, nlw + 1))
water = np.isin(lw, [i + 1 for i, s in enumerate(sizes) if s >= 200])
water = nd.binary_closing(water, iterations=2) & land
for e in LAKES:
    water |= ellipse_mask(e) & land
for rv in RIVERS:
    water |= line_mask(rv, RIVER_W) & land
# vũng lầy: nhiễu tần thấp trong đầm (không phải rừng đầm)
rng = np.random.default_rng(3)
nz = nd.gaussian_filter(rng.random((H // 4, W // 4)), 3)
nz = cv2.resize(nz.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
nz = (nz - nz.mean()) / nz.std()
water |= swamp & (nz > 1.1) & (green < 7.0)
water[by0:by1, bx0:bx1] = False
bio[water & ~swamp] = WATER
bio[water & swamp] = SWAMP_WATER

# núi + chân núi đá
foot = nd.binary_dilation(mtn, iterations=3) & land & ~mtn & ~water
bio[foot] = ROCKY
bio[mtn] = MOUNTAIN
bio[mtn & (np.arange(H)[:, None] < 300)] = SNOW

# Vùng Bóng Tối
bio[darkland] = DARK
dm = np.zeros((H, W), bool)
for p in DARK_MOUNTAINS:
    dm |= poly_mask(p)
bio[dm & darkland] = DARK_MTN
bio[poly_mask(DEAD_FOREST) & darkland & ~dm] = DEADFOREST
bio[ellipse_mask(DARK_LAKE) & land] = DARK_WATER
bio[poly_mask(VOID_CHASM) & land] = VOID

# vực, vết nứt, hố bom
bio[poly_mask(NO_BOTTOM_CHASM)] = RIFT
rift = np.zeros((H, W), bool)
for (x0, y0, w0), (x1, y1, w1) in zip(RIFT_LINE[:-1], RIFT_LINE[1:]):
    n = 12
    for i in range(n + 1):
        t = i / n
        x, y, w = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w0 + (w1 - w0) * t
        cv2.circle(rift.view(np.uint8), (int(x), int(y)), int(w), 1, -1)
bio[rift & land] = RIFT
bio[ellipse_mask(CRATER_E)] = CRATER

# cát ven biển, bờ đá đen
sea = ~land
coast = nd.binary_dilation(sea, iterations=3) & land
bx = BLACK_COAST
blackbox = np.zeros((H, W), bool)
blackbox[bx[1]:bx[3], bx[0]:bx[2]] = True
sandable = np.isin(bio, [GRASS, FOREST, PLATEAU, BATTLE, ROCKY])
bio[coast & sandable & ~blackbox] = SAND
bio[coast & blackbox & ~city] = BLACKROCK

# thành phố
bio[city] = COBBLE
(cx, cy), rx, ry = CITY
ring = ellipse_mask(((cx, cy), rx, ry)) & ~ellipse_mask(((cx, cy), rx - 3, ry - 3))
for gx, gy in CITY_GATES:
    ring &= ~ellipse_mask(((gx, gy), 7, 7))
bio[ring & land] = WALL
bio[poly_mask(HARBOR)] = SEA
canal = line_mask(CANAL, 2.2)
bio[canal & city] = WATER
for st in CITY_STREETS:
    m = line_mask(st, 2.6) & city & ~ring
    bio[m & (bio == WATER)] = BRIDGE
    bio[m & (bio == COBBLE)] = ROAD

# đường: qua nước/vực -> cầu, qua núi -> đèo
for rd in ROADS:
    m = line_mask(rd, ROAD_W) & land
    wide = line_mask(rd, PASS_W) & land
    over = np.isin(bio, [WATER, RIFT, SWAMP_WATER, DARK_WATER])
    bio[m & over] = BRIDGE
    hard = np.isin(bio, [MOUNTAIN, DARK_MTN, SNOW])
    bio[wide & hard] = ROCKY
    bio[m & ~over & ~np.isin(bio, [BRIDGE, COBBLE, WALL])] = ROAD
    # cổng thành: mở tường
    bio[m & (bio == WALL)] = ROAD
# dải cát ngay phía bắc khối làng (bờ thẳng)
strip = np.zeros((H, W), bool)
strip[by0 - 3:by0, bx0 - 3:bx1 + 3] = True
bio[strip & (bio == SEA)] = SAND
land[strip] = True
# cầu: lấp thành hình chữ nhật cho mép thẳng
gap = np.isin(bio, [WATER, RIFT, SWAMP_WATER, DARK_WATER, BRIDGE])
lb, nb = nd.label(bio == BRIDGE)
for sl in nd.find_objects(lb):
    ys, xs = sl
    if (ys.stop - ys.start) * (xs.stop - xs.start) > 900:
        continue
    sub_gap = gap[sl]
    bio[sl][sub_gap & ~np.isin(bio[sl], [SEA])] = BRIDGE
# khối làng: để trống (cỏ) — làng vẽ riêng
bio[by0:by1, bx0:bx1] = GRASS

# ---------------------------------------------------------------- lưới biome (2 px bản đồ / ô)
gx0, gy0, gx1, gy1 = GRID
sub = bio[gy0:gy1, gx0:gx1]
gh, gw = sub.shape[0] // CELL_MAP, sub.shape[1] // CELL_MAP
# lấy mẫu "mode" đơn giản: điểm giữa ô
grid = sub[CELL_MAP // 2::CELL_MAP, CELL_MAP // 2::CELL_MAP][:gh, :gw].copy()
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
Image.fromarray(grid).save(os.path.join(ROOT, "assets/world/biome.png"))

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

## [tên, vị trí world, loại, bán kính vùng]
const PLACES := [
{chr(10).join(places)}
]
'''
with open(os.path.join(ROOT, "scripts/world_data.gd"), "w") as f:
    f.write(gd)

# bản đồ cho phím M (bỏ khung ngoài), lưu thông tin để quy đổi
crop = (40, 40, W - 40, H - 40)
ui = Image.open(SRC).convert("RGB").crop(crop).resize((1280, int(1280 * (crop[3] - crop[1]) / (crop[2] - crop[0]))), Image.LANCZOS)
ui.save(os.path.join(ROOT, "assets/ui/world_map.jpg"), quality=85)
print("ui map", ui.size, "crop", crop)
