"""v0.95 — Làm lại TOÀN BỘ chuyển động người bằng khung xương 3D (tools/voxrig.py).

Mỗi nhân vật người: 4 hình đứng yên gốc (S, W, N, E) -> khối voxel có màu gốc -> chia bộ phận
(đầu, thân, tay trên + cẳng tay hai bên, đùi + cẳng chân hai bên, đồ cầm tay) -> diễn từng động tác
bằng góc khớp (vai, khuỷu, hông, gối, eo, cổ) -> dựng lại thành sprite 64x64 có viền 1px.

Ghi ra:
  assets/anim8/<id>.png       hàng 0-7 đứng thở (8 hướng thật), hàng 8-15 đi bộ 8 hướng
  assets/anim8/ext/<id>.png   hàng 0-7 chạy 8 hướng, hàng 8+ 20 hoạt động x 4 hướng (S, W, N, E)
Hình gốc 4 hướng được giữ ở assets/anim8/src/<id>.png (lần chạy đầu tự tách ra từ sheet).
Thú/slime/ma vẫn dùng tools/gen_motion_v2.py.

  python3 tools/gen_motion_v3.py [id ...]
"""
import os, sys, math
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import voxrig as V
import gen_motion_v2 as G

ROOT = G.ROOT
A8, EXT = G.A8, G.EXT
SRC = os.path.join(A8, "src")
FW, COLS = 64, 12
DIRS = G.DIRS
ACTS = G.ACTIVITIES
ACT_DIRS = G.ACT_DIRS
NONHUMAN = G.QUAD | G.HOP | G.BLOB | G.FLOAT
SKIRT = {"maren", "lyra", "hanna", "elder_f", "girl", "grandma", "lady", "oldwoman", "lena", "sage", "mage",
         "lyra_dark", "noble"}
# hạ khớp cổ xuống dưới cằm: mặc định 34% chiều cao cắt ngang mặt, khi cúi/ngửa đầu sẽ hiện vạch đen ngang đầu
NECK = {i: n for n, ids in {
    2: "bard lyra mage ranger vex",
    3: "boy boy1 boy2 girl kid lena farmer porter walker doran lord noble",
    4: "aldous elder_m maren oldman oldman1 oldman2 orin sage tide elder_f grandma oldwoman hanna lady "
       "garan smith bram merchant shopper toma",
    5: "guard guard1 guard2 hq_g1 hq_g2 knight pg1 pg2 traitor",
}.items() for i in ids.split()}
# tay đang cầm sẵn đồ trong hình gốc (đồ đó đi theo cẳng tay)
HOLDS = {"garan": "R", "guard": "L", "maren": "R", "elder_f": "L", "lyra": "L"}

# Mốc tay trên hình nhìn thẳng (vai x,y ; bàn tay x,y ; bán kính) + đồ cầm tay (khung x0,y0,x1,y1, tay)
ARMS = {
    "garan": {"L": ((24, 41), (23, 48.5)), "R": ((38.5, 41), (39, 48.5)), "items": [(31, 48, 38, 57, "R", "grey")]},
    "hanna": {"L": ((25.5, 43), (24.5, 51)), "R": ((38.5, 43), (39.5, 51))},
    "guard": {"L": ((26.5, 42.5), (25.5, 49)), "R": ((39.5, 42.5), (41, 49.5)), "items": [(19, 22, 23, 60, "L")]},
    "kael": {"L": ((25, 41.5), (24, 48.5)), "R": ((38.5, 41.5), (39.5, 48.5))},
    "maren": {"L": ((25.5, 42), (22.5, 51)), "R": ((37.5, 42), (40, 45.5)), "items": [(41, 29, 44, 60, "R"), (38, 28, 44, 40, "R")]},
    "lyra": {"L": ((27.5, 42), (25.5, 46)), "R": ((38.5, 43), (38.5, 49)), "items": [(19, 40, 26, 56, "L")]},
    "boy1": {"L": ((28, 47), (26.5, 52.5)), "R": ((35.5, 47), (37, 52.5)), },
    "girl": {"L": ((27.5, 46), (25.5, 51.5)), "R": ((36.5, 46), (37.5, 51.5))},
    "elder_f": {"L": ((26.5, 45), (23.5, 48.5)), "R": ((39, 45), (40.5, 48.5)), "items": [(21, 49, 24, 61, "L")]},
    "bram": {"L": ((26.5, 43), (24.5, 51.5)), "R": ((39.5, 43), (41, 51.5))},
    "farmer": {"L": ((25.5, 43), (23, 51)), "R": ((39, 43), (41, 51))},
}

# Hình nhìn ngang (W, mặt quay trái): tay gần (vai, bàn tay) + đồ cầm tay đã vẽ sẵn cần xoá khỏi thân
SIDE = {
    "garan": {"arm": ((37, 41.5), (37.5, 48.5), 2.6), "items": [(21, 48, 27, 57, "R", "grey")]},
    "hanna": {"arm": ((34, 43), (34.5, 51))},
    "guard": {"arm": ((34, 42), (27, 46)), "items": [(20, 22, 25, 60, "L")]},
    "kael": {"arm": ((32, 41), (32, 48))},
    "maren": {"arm": ((30, 43), (24, 46)), "items": [(19, 30, 24, 60, "R")]},
    "boy1": {"arm": ((32.5, 46), (33, 52))},
    "girl": {"arm": ((32, 46), (32.5, 51.5))},
    "elder_f": {"arm": ((29, 45), (24, 47.5)), "items": [(20, 48, 24, 61, "L")]},
    "bram": {"arm": ((33, 43), (33.5, 51.5))},
    "farmer": {"arm": ((34, 43), (34, 51))},
    "lyra": {"arm": ((30, 43), (27, 46)), "items": [(23, 42, 27, 55, "L")]},
}

TOOL_LEN = {"hammer": 6, "axe": 7, "hoe": 10, "broom": 10, "lamp": 10}


def load_src(id_):
    os.makedirs(SRC, exist_ok=True)
    p = os.path.join(SRC, id_ + ".png")
    if not os.path.exists(p):
        sh = np.array(Image.open(os.path.join(A8, id_ + ".png")).convert("RGBA"))
        strip = np.zeros((FW, FW * 4, 4), np.uint8)
        for j, r in enumerate((0, 2, 4, 6)):
            strip[:, j * FW:(j + 1) * FW] = sh[r * FW:(r + 1) * FW, 0:FW]
        Image.fromarray(strip).save(p)
    s = np.array(Image.open(p).convert("RGBA"))
    return {d: s[:, j * FW:(j + 1) * FW].copy() for j, d in enumerate(("S", "W", "N", "E"))}


# ------------------------------------------------------------------ chu kỳ đi / chạy / thở
def walk_pose(i, skirt, run=False):
    p = 2 * math.pi * i / COLS
    s, c = math.sin(p), math.cos(p)
    if skirt:
        A, K = (14, 20) if run else (8, 12)
    else:
        A, K = (40, 60) if run else (26, 36)
    arm = 42 if run else 24
    return {"hipL": A * s, "hipR": -A * s,
            "kneeL": K * max(0.0, c), "kneeR": K * max(0.0, -c),
            "shL": -arm * s, "shR": arm * s,
            "elL": (70 if run else 18) + (10 * max(0.0, -s)), "elR": (70 if run else 18) + (10 * max(0.0, s)),
            "y": -abs(c) * (1.8 if run else 1.0) + (0.6 if run else 0.0),
            "lean": 12 if run else 3, "head_pitch": -4 if run else 0,
            "twist": (6 if run else 3) * s}


def idle_pose(i):
    b = [0, 0, 0, 0.5, 1, 1, 1, 1, 0.5, 0, 0, 0][i]
    return {"ty": b * 0.9, "shL": b * 2, "shR": -b * 2}


# ------------------------------------------------------------------ hoạt động: góc khớp theo frame
def lerp(a, b, t):
    return a + (b - a) * t


def keys(i, table):
    """table: list (frame, value); nội suy tuyến tính, vòng 12 frame."""
    for (f0, v0), (f1, v1) in zip(table, table[1:]):
        if f0 <= i <= f1:
            t = (i - f0) / max(1, f1 - f0)
            t = t * t * (3 - 2 * t)
            return lerp(v0, v1, t)
    return table[-1][1]


def act_pose(name, i, M, main, other):
    """Trả về (pose, danh sách đạo cụ). Đạo cụ: dict kind=tool/ground/... theo tay."""
    P = {}
    props = []
    thigh = M.knee - M.hip
    shin = M.joints["footY"] - M.knee
    m, o = main, other

    def sit():
        P.update({"hipL": 88, "hipR": 88, "kneeL": 88, "kneeR": 88, "y": thigh * 0.95})

    if name in ("hammer", "chop", "hoe"):
        hi = {"hammer": 150, "chop": 165, "hoe": 140}[name]
        lo = {"hammer": 25, "chop": 35, "hoe": 20}[name]
        sh = keys(i, [(0, 15), (5, hi), (7, lo), (9, lo + 12), (11, 15)])
        el = keys(i, [(0, 25), (5, 55), (7, 8), (11, 25)])
        P.update({"sh" + m: sh, "el" + m: el, "lean": keys(i, [(0, 2), (5, -4), (7, 14), (11, 3)]),
                  "head_pitch": keys(i, [(0, 4), (5, -6), (7, 10), (11, 4)])})
        if name in ("chop", "hoe"):   # hai tay cùng cầm
            P.update({"sh" + o: sh * 0.92, "el" + o: el, "ab" + o: -8})
            P["kneeL"] = P["kneeR"] = keys(i, [(0, 4), (5, 0), (7, 14), (11, 4)])
            P["hipL"] = P["hipR"] = keys(i, [(0, -2), (5, 0), (7, -7), (11, -2)])
        tool = {"hammer": "hammer", "chop": "axe", "hoe": "hoe"}[name]
        props.append({"kind": "tool", "side": m, "head": tool, "grip": (0, 0.45, 0.9)})
        if 7 <= i <= 8:
            props.append({"kind": "spark", "side": m, "head": tool, "grip": (0, 0.45, 0.9)})
    elif name == "sweep":
        sw = math.sin(2 * math.pi * i / COLS)
        P.update({"sh" + m: 38 + 8 * sw, "el" + m: 25, "ab" + m: -6 + 10 * sw,
                  "sh" + o: 30 - 8 * sw, "el" + o: 35, "ab" + o: -12 - 6 * sw,
                  "twist": 9 * sw, "lean": 9, "head_pitch": 8})
        props.append({"kind": "tool", "side": m, "head": "broom", "grip": None, "wgrip": (0.35 * sw, 0.8, 0.5)})
    elif name == "water":
        tilt = 0.5 + 0.5 * math.sin(2 * math.pi * i / COLS)
        P.update({"sh" + m: 55 + 8 * tilt, "el" + m: 15, "lean": 8, "head_pitch": 10, "sh" + o: 8, "el" + o: 10})
        props.append({"kind": "can", "side": m, "tilt": tilt})
    elif name == "pray":
        P.update({"hipL": 2, "hipR": 2, "kneeL": 92, "kneeR": 92, "y": shin * 0.92,
                  "shL": 38, "shR": 38, "elL": 78, "elR": 78, "abL": -22, "abR": -22, "twL": 0, "twR": 0,
                  "head_pitch": keys(i, [(0, 10), (5, 18), (8, 18), (11, 10)]), "lean": 4})
    elif name in ("sit", "doze", "knit", "eat"):
        sit()
        b = [0, 0, 0, 0.5, 1, 1, 1, 1, 0.5, 0, 0, 0][i]
        P.update({"ty": b * 0.8, "shL": 30, "shR": 30, "elL": 25, "elR": 25, "lean": 2})
        if name == "doze":
            P.update({"head_pitch": keys(i, [(0, 6), (5, 26), (8, 26), (9, 8), (11, 6)]), "lean": 6})
        elif name == "knit":
            k = 10 * math.sin(2 * math.pi * i / 4)
            P.update({"shL": 32, "shR": 32, "elL": 72 + k, "elR": 72 - k, "abL": -18, "abR": -18, "head_pitch": 14})
            props.append({"kind": "yarn"})
        else:
            spoon = keys(i, [(0, 0), (3, 1), (6, 1), (8, 0), (11, 0)])
            P.update({"sh" + o: 32, "el" + o: 75, "ab" + o: -16,
                      "sh" + m: 30 + 18 * spoon, "el" + m: 70 + 50 * spoon, "ab" + m: -14 - 6 * spoon,
                      "head_pitch": 10 - 8 * spoon})
            props.append({"kind": "bowl", "side": o})
    elif name == "read":
        flip = 1.0 if i in (8, 9) else 0.0
        P.update({"shL": 28, "shR": 28, "elL": 78, "elR": 78 + 20 * flip, "abL": -20, "abR": -20 - 10 * flip,
                  "head_pitch": 16, "lean": 3})
        props.append({"kind": "book", "flip": flip})
    elif name == "talk":
        g = [0, 0.4, 1, 1, 0.6, 0.2, 0, 0, 0.5, 0.8, 0.3, 0][i]
        P.update({"sh" + m: 20 + 35 * g, "el" + m: 40 + 40 * g, "ab" + m: 10 + 10 * g, "tw" + m: 10,
                  "head_pitch": [0, 0, 5, 5, 0, 0, 0, 0, 4, 4, 0, 0][i], "head_yaw": 5 * g, "sh" + o: 6, "el" + o: 12})
    elif name in ("hawk", "wave"):
        w = math.sin(2 * math.pi * i / 6)
        P.update({"sh" + m: 160, "ab" + m: 25 + 18 * w, "el" + m: 25 + 20 * w,
                  "head_pitch": -4, "y": -1.0 if (name == "hawk" and i % 6 in (0, 1)) else 0.0})
        if name == "hawk":
            P.update({"sh" + o: 45, "el" + o: 70, "ab" + o: -10})
            props.append({"kind": "apple", "side": o})
    elif name == "stretch":
        k = [0, 0.3, 0.7, 1, 1, 1, 1, 0.7, 0.3, 0, 0, 0][i]
        P.update({"shL": 175 * k, "shR": 175 * k, "abL": 12 * k, "abR": 12 * k, "elL": 10, "elR": 10,
                  "lean": -6 * k, "head_pitch": -12 * k, "ty": -0.8 * k})
    elif name == "play":
        seq = [0, 0, -1, -3, -5, -6, -5, -3, -1, 0, 0, 0]
        crouch = 1.0 if i in (0, 1, 10, 11) else 0.0
        air = 1.0 if 3 <= i <= 7 else 0.0
        P.update({"y": seq[i] + crouch * 1.0, "hipL": 15 * crouch + 12 * air, "hipR": 15 * crouch + 4 * air,
                  "kneeL": 30 * crouch + 25 * air, "kneeR": 30 * crouch + 10 * air,
                  "abL": 60 * air + 10, "abR": 60 * air + 10, "elL": 25, "elR": 25, "lean": 5 * crouch})
    elif name == "draw_water":
        a = math.sin(2 * math.pi * i / 6)
        P.update({"sh" + m: 110 + 45 * a, "el" + m: 30 - 20 * a, "sh" + o: 110 - 45 * a, "el" + o: 30 + 20 * a,
                  "ab" + m: -10, "ab" + o: -10, "lean": 4 + 4 * a, "head_pitch": -6})
        props.append({"kind": "rope", "side": m})
    elif name == "lamp":
        k = [0, 0.3, 0.6, 1, 1, 1, 1, 1, 0.6, 0.3, 0, 0][i]
        P.update({"sh" + m: 40 + 105 * k, "el" + m: 15, "lean": -4 * k, "head_pitch": -14 * k,
                  "sh" + o: 10, "el" + o: 15})
        props.append({"kind": "tool", "side": m, "head": "lamp", "grip": (0, -0.3, 0.95), "flame": k >= 1 and i % 2 == 0})
    elif name == "lift":
        h = [0, 0.3, 0.8, 1, 1, 0.7, 0.2, 0, 0, 0.2, 0.6, 1][i]      # 1 = ngồi xổm
        carry = 1.0 if 4 <= i <= 9 else 0.0
        P.update({"hipL": 75 * h, "hipR": 75 * h, "kneeL": 110 * h, "kneeR": 110 * h,
                  "y": thigh * 0.75 * h, "lean": 28 * h,
                  "shL": 35 + 25 * (1 - h) * carry, "shR": 35 + 25 * (1 - h) * carry,
                  "elL": 20 + 50 * (1 - h) * carry, "elR": 20 + 50 * (1 - h) * carry, "abL": -12, "abR": -12})
        props.append({"kind": "crate", "carry": carry, "h": h})
    elif name == "stir":
        a = 2 * math.pi * i / COLS
        P.update({"sh" + m: 50 + 10 * math.sin(a), "ab" + m: -8 + 10 * math.cos(a), "el" + m: 25,
                  "lean": 14, "head_pitch": 14, "sh" + o: 15, "el" + o: 30})
        props.append({"kind": "pot", "side": m, "a": a})
    return P, props


# ------------------------------------------------------------------ vẽ đạo cụ theo vị trí bàn tay 3D
def hand_info(M, T, Ry, side, grip=(0, 0.45, 0.9), wgrip=None):
    """Điểm bàn tay trên màn hình + hướng cán đồ (đã chiếu, có co ngắn phối cảnh)."""
    part = V.FARM_L if side == "L" else V.FARM_R
    key = "hand" + side
    if key not in M.joints:
        return None
    hx, hy, hz = M.project(T, Ry, part, M.joints[key])
    R, _ = T[part]
    if wgrip is not None:
        R = T[V.TORSO][0]
        grip = wgrip
    d = Ry @ (R @ np.array(grip, np.float32))
    return (hx, hy, hz), (float(d[0]), float(d[1]), float(d[2]))


def body_depth(M):
    d = M.last_depth
    v = d[d > -1e8]
    return float(np.median(v)) if len(v) else 0.0


def place_layer(img, layer, front, M, side=None):
    """Đặt đạo cụ trước/sau thân; khi ở trước thì vẽ lại cẳng tay cầm đồ đè lên cán."""
    if front:
        out = img.copy()
        G.over(out, layer)
        if side is not None:
            part = V.FARM_L if side == "L" else V.FARM_R
            m = (M.last_part == part) & (img[..., 3] > 0)
            out[m] = img[m]
        return out
    out = img.copy()
    G.under(out, layer)
    return out


def draw_props(img, M, T, Ry, props, fx_screen, i):
    for pr in props:
        k = pr["kind"]
        if k in ("tool", "spark"):
            hi = hand_info(M, T, Ry, pr["side"], pr["grip"], pr.get("wgrip"))
            if hi is None:
                continue
            (hx, hy, hz), (dx, dy, dz) = hi
            L2 = math.hypot(dx, dy)
            length = TOOL_LEN[pr["head"]] * max(0.35, L2)
            if L2 < 1e-3:
                dx, dy = 0.0, -1.0
            ang = math.atan2(dx, -dy)
            f = 1 if (dx >= 0) else -1
            if k == "spark":
                ex, ey = hx + dx / max(L2, 1e-3) * length, hy + dy / max(L2, 1e-3) * length
                for ddx, ddy in ((-2, -1), (2, -2), (0, -3), (3, 0), (-3, 0)):
                    x, y = int(round(ex + ddx)), int(round(ey + ddy))
                    if 0 <= x < FW and 0 <= y < FW and (i + ddx) % 2 == 0:
                        img[y, x] = (255, 226, 130, 255)
                continue
            p = G.tool_on_stick((hx, hy), ang * f, f, length, pr["head"])
            lay = p.done(M.ol)
            if pr.get("flame"):
                ex = int(round(hx + math.sin(ang) * length))
                ey = int(round(hy - math.cos(ang) * length)) - 3
                if 0 <= ex < FW and 0 <= ey < FW:
                    lay[ey, ex] = (*G.FLAME, 255)
            img = place_layer(img, lay, hz + 0.6 * dz * length >= body_depth(M) - 0.5, M, pr["side"])
        elif k == "can":
            hi = hand_info(M, T, Ry, pr["side"], (0, 1, 0))
            if hi is None:
                continue
            (hx, hy, hz), _ = hi
            ux = fx_screen if fx_screen else 1
            p = G.Prop()
            x0 = hx - 1.5 + ux * 1.5
            p.rect(x0 - 2, hy, 4, 3, G.IRON)
            p.rect(x0 - 2, hy, 4, 1, G.IRON_D)
            sx0 = x0 + ux * 2.5
            p.line((sx0, hy + 1), (sx0 + ux * 2, hy + 1 + 1 + pr["tilt"] * 2), G.IRON_D, 1.0)
            lay = p.done(M.ol)
            for j in range(3):
                yy = int(hy + 4 + ((i * 2 + j * 3) % 8))
                xx = int(round(sx0 + ux * 3))
                if 0 <= yy < FW and 0 <= xx < FW and lay[yy, xx, 3] == 0:
                    lay[yy, xx] = (*G.WATER, 255)
            img = place_layer(img, lay, hz >= body_depth(M) - 1, M, pr["side"])
        elif k in ("bowl", "apple"):
            hi = hand_info(M, T, Ry, pr["side"], (0, 1, 0))
            if hi is None:
                continue
            (hx, hy, hz), _ = hi
            p = G.Prop()
            if k == "bowl":
                p.rect(hx - 2.5, hy - 1, 5, 2, G.WOOD)
                p.rect(hx - 1.5, hy - 2, 3, 1, (238, 222, 186))
            else:
                p.ellipse(hx - 1.5, hy - 2, 3, 3, (204, 60, 52))
                p.px(int(round(hx)), int(round(hy - 3)), (80, 140, 60))
            img = place_layer(img, p.done(M.ol), hz >= body_depth(M) - 1, M, pr["side"])
        elif k in ("book", "yarn"):
            a = hand_info(M, T, Ry, "L", (0, 1, 0))
            b = hand_info(M, T, Ry, "R", (0, 1, 0))
            if a is None or b is None:
                continue
            cx = (a[0][0] + b[0][0]) / 2
            cy = (a[0][1] + b[0][1]) / 2
            cz = max(a[0][2], b[0][2])
            p = G.Prop()
            if k == "book":
                p.rect(cx - 2.5, cy - 2, 5, 3, G.BOOK)
                p.rect(cx - 2 + (1 if pr["flip"] else 0), cy - 2, 2, 2, G.PAPER)
                p.rect(cx + 0.5, cy - 2, 2, 2, G.PAPER)
            else:
                p.ellipse(cx - 1.5, cy - 1, 3, 3, G.YARN)
                kk = 1 if i % 4 < 2 else -1
                p.line((cx - 2.5, cy - 2 + kk), (cx, cy), G.IRON, 0.7)
                p.line((cx + 2.5, cy - 2 - kk), (cx, cy), G.IRON, 0.7)
            img = place_layer(img, p.done(M.ol), cz >= body_depth(M) - 1, M, None)
        elif k == "rope":
            hi = hand_info(M, T, Ry, pr["side"], (0, 1, 0))
            if hi is None:
                continue
            (hx, hy, hz), _ = hi
            lay = G.empty()
            x = int(round(hx))
            for y in range(max(0, int(M.y0) - 4), min(FW, int(M.joints["footY"]) - 6)):
                if 0 <= x < FW:
                    lay[y, x] = (200, 180, 140, 255)
            img = place_layer(img, lay, hz >= body_depth(M) - 1, M, None)
        elif k in ("crate", "pot"):
            a = hand_info(M, T, Ry, "L", (0, 1, 0))
            b = hand_info(M, T, Ry, "R", (0, 1, 0))
            p = G.Prop()
            if k == "crate":
                if a is None or b is None:
                    continue
                cx = (a[0][0] + b[0][0]) / 2
                cy = (a[0][1] + b[0][1]) / 2 + 1
                if pr["carry"] == 0 and pr["h"] < 0.9:
                    continue
                if pr["carry"] == 0:
                    cy = M.joints["footY"] - 3
                p.rect(cx - 3, cy - 2, 6, 5, G.CRATE)
                p.line((cx - 3, cy - 2), (cx + 2, cy + 2), G.CRATE_D, 1.0)
                p.rect(cx - 3, cy - 2, 6, 1, G.CRATE_D)
                cz = max(a[0][2], b[0][2])
                img = place_layer(img, p.done(M.ol), cz >= body_depth(M) - 1, M, None)
            else:
                hi = hand_info(M, T, Ry, pr["side"], (0, 1, 0))
                if hi is None:
                    continue
                (hx, hy, hz), _ = hi
                fy = M.joints["footY"]
                # nồi đặt trên mặt đất phía trước theo hướng nhìn
                fw = Ry @ np.array([0, 0, 1], np.float32)
                px_, pz = 32 + fw[0] * 7, fw[2] * 7
                py = fy - 2 - max(0.0, fw[2]) * 0
                p.rect(px_ - 3.5, py - 3, 7, 4, (60, 58, 66))
                p.rect(px_ - 2.5, py - 4, 5, 1, (196, 160, 96))
                p.line((px_ + math.cos(pr["a"]) * 1.5, py - 3.5), (hx, hy), G.WOOD, 1.0)
                lay = p.done(M.ol)
                if i % 4 == 0:
                    yy = int(py - 7 - (i // 4))
                    if 0 <= yy < FW:
                        lay[yy, int(px_) - 1] = (230, 230, 236, 200)
                img = place_layer(img, lay, pz >= -1, M, pr["side"])
    return img


# ------------------------------------------------------------------ dựng sheet
def render_dir(M, pose, dn, hide_items=False):
    yaw, zs, pf = V.DIR_VIEW[dn]
    return M.render(pose, yaw, zscale=zs, prefer=pf, hide_items=hide_items)


# hoạt động mà tay cầm sẵn đồ vẫn giữ đồ (đứng yên); các việc khác thì đặt đồ xuống
KEEP_ITEM = {"talk", "hawk", "wave", "lamp", "sit", "doze", "pray", "read"}


def build_human(id_):
    views = load_src(id_)
    ol = G.outline_color(views["S"])
    G.CUR_OL[0] = ol
    M = V.Model(views, ol, skirt=id_ in SKIRT, arms_override=ARMS.get(id_, {"items": []}), side_arms=SIDE.get(id_),
                neck_add=NECK.get(id_, 0))
    sk = id_ in SKIRT
    sheet_p = os.path.join(A8, id_ + ".png")
    sheet = np.array(Image.open(sheet_p).convert("RGBA"))
    if sheet.shape[0] < 16 * FW:
        sheet = np.pad(sheet, ((0, 16 * FW - sheet.shape[0]), (0, 0), (0, 0)))
    for d, dn in enumerate(DIRS):
        for i in range(COLS):
            sheet[d * FW:(d + 1) * FW, i * FW:(i + 1) * FW] = render_dir(M, idle_pose(i), dn)[0]
            sheet[(8 + d) * FW:(9 + d) * FW, i * FW:(i + 1) * FW] = render_dir(M, walk_pose(i, sk), dn)[0]
    Image.fromarray(sheet).save(sheet_p)
    acts = ACTS if id_ in G.SCHEDULED else []
    rows = 8 + len(acts) * 4
    ext = np.zeros((rows * FW, COLS * FW, 4), np.uint8)
    for d, dn in enumerate(DIRS):
        for i in range(COLS):
            ext[d * FW:(d + 1) * FW, i * FW:(i + 1) * FW] = render_dir(M, walk_pose(i, sk, True), dn)[0]
    hold = HOLDS.get(id_)
    for a_i, name in enumerate(acts):
        for k, dn in enumerate(ACT_DIRS):
            # tay làm việc: tay phía gần người xem khi nhìn ngang; tay không cầm sẵn đồ (trừ rèn của Garan)
            near = {"S": "R", "N": "R", "W": "R", "E": "L"}[dn]
            main = near
            side_view = dn in ("W", "E")
            if hold and name != "hammer" and main == hold and not side_view:
                main = "L" if hold == "R" else "R"
            if hold and name == "hammer":
                main = hold
            # tay cầm sẵn đồ phải làm việc -> đặt đồ xuống
            hide = bool(hold) and name != "hammer" and (main == hold or name not in KEEP_ITEM)
            if hold == "L" and id_ == "lyra" and name in ("lamp", "pray", "read", "talk"):
                hide = hide and main == hold
            other = "L" if main == "R" else "R"
            r = 8 + a_i * 4 + k
            fx = G.DIR_FX[dn]
            for i in range(COLS):
                pose, props = act_pose(name, i, M, main, other)
                if hold and name == "hammer":
                    props = [p for p in props if p["kind"] != "tool"]
                img, T, Ry = render_dir(M, pose, dn, hide_items=hide)
                img = draw_props(img, M, T, Ry, props, fx, i)
                ext[r * FW:(r + 1) * FW, i * FW:(i + 1) * FW] = img
    os.makedirs(EXT, exist_ok=True)
    Image.fromarray(ext).save(os.path.join(EXT, id_ + ".png"))
    return rows


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    ids = args or sorted(f[:-4] for f in os.listdir(A8) if f.endswith(".png"))
    for id_ in ids:
        if id_ in NONHUMAN:
            rows = G.build(id_)
        else:
            rows = build_human(id_)
        print("%-10s ext rows=%d" % (id_, rows))


if __name__ == "__main__":
    main()
