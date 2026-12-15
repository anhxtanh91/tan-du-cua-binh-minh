"""Ảnh mini map (1 px = 1 ô 16 px game) theo kiểu mini map trong ảnh mẫu: cỏ xanh, đường đất vàng nhạt,
mái nhà nâu ở chợ. Đọc assets/world/biome.png + road.png + scripts/market_layout.gd + world_data.gd."""
import numpy as np, os, re
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
b = np.array(Image.open(os.path.join(ROOT, "assets/world/biome.png")))
road = np.array(Image.open(os.path.join(ROOT, "assets/world/road.png"))).astype(int)
wd = open(os.path.join(ROOT, "scripts/world_data.gd")).read()
ids = {k: int(v) for k, v in re.findall(r"const (\w+) := (\d+)\n", wd)}
gx, gy = [float(v) for v in re.search(r"GRID_ORIGIN := Vector2\((-?\d+), (-?\d+)\)", wd).groups()]
C = 16
PAL = {
    "SEA": "#3d6e9e", "GRASS": "#7da150", "FOREST": "#4f7c3c", "MOUNTAIN": "#8d8577", "DARK": "#5a5066",
    "DARK_MTN": "#4a4252", "WATER": "#4f8cc0", "RIFT": "#2a2030", "SAND": "#d9c58e", "ROAD": "#cdb27e",
    "COBBLE": "#b9ae9a", "WALL": "#8a8378", "SWAMP": "#6a7a4c", "SWAMP_WATER": "#4e6e6a", "BRIDGE": "#8a6a45",
    "PLATEAU": "#a39a6a", "BATTLE": "#8f8060", "MUSHROOM": "#6e5a7a", "DEADFOREST": "#5e5648", "VOID": "#20182a",
    "BLACKROCK": "#3e3a40", "CRATER": "#3a3040", "SNOW": "#e6eef2", "ROCKY": "#a09684", "SWAMP_FOREST": "#4e6540",
    "DARK_WATER": "#30364a",
}
lut = np.zeros((256, 3), np.uint8)
for k, v in PAL.items():
    if k in ids:
        lut[ids[k]] = [int(v[i:i + 2], 16) for i in (1, 3, 5)]
under = b[..., 1]
base = np.where(b[..., 0] == ids["ROAD"], under, b[..., 0])
img = lut[base].astype(np.int16)
# đốm sẫm cho rừng, nhiễu nhẹ cho cỏ (giống ô cỏ trong ảnh)
rng = np.random.default_rng(3)
noise = rng.integers(-6, 7, img.shape[:2])
img += noise[..., None]
forest = np.isin(base, [ids["FOREST"], ids["SWAMP_FOREST"], ids["DEADFOREST"]])
dots = forest & (rng.random(img.shape[:2]) < 0.35)
img[dots] = (img[dots] * 0.7).astype(np.int16)
# đường: mặt đường + viền sẫm 1px
d = (road - 64) * 0.5
mat = b[..., 2]
rd = d < 2
rcol = np.array([205, 178, 126])
img[rd] = rcol
paved = rd & np.isin(mat, [2, 6])
img[paved] = [190, 180, 160]
edge = (~rd) & (d < 10)
img[edge] = (img[edge] * 0.82).astype(np.int16)
# nhà/sạp trong chợ: mái nâu như ảnh mẫu
lay = open(os.path.join(ROOT, "scripts/market_layout.gd")).read()
items = re.findall(r'\["(\w+)", "(\w+)", Vector2\((-?\d+), (-?\d+)\), Vector2\((\d+), (\d+)\)\]', lay)
markets = re.findall(r'\[Vector2\((-?\d+), (-?\d+)\), "market"', wd)
for mx, my in markets:
    for nm, kind, ox, oy, w, h in items:
        if kind not in ("house", "stall"):
            continue
        wx, wy = float(mx) + float(ox), float(my) + float(oy)
        cx, cy = int((wx - gx) / C), int((wy - gy) / C)
        hw = max(1, int(float(w) / C / 2))
        hh = max(1, int(float(h) * 0.5 / C))
        if 0 <= cy - hh and cy < img.shape[0] and 0 <= cx - hw and cx + hw < img.shape[1]:
            col = [150, 88, 58] if kind == "house" else [176, 120, 72]
            img[cy - hh:cy, cx - hw:cx + hw] = col
            img[cy - hh, cx - hw:cx + hw] = [120, 66, 44]
    cx, cy = int((float(mx) - gx) / C), int((float(my) - gy) / C)
    img[cy - 1:cy + 2, cx - 1:cx + 2] = [110, 170, 220]   # đài phun nước
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(os.path.join(ROOT, "assets/ui/minimap.png"))
print("minimap", img.shape)
