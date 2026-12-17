"""Dựng sheet 8 hướng x 12 frame (assets/anim8/<id>.png) bằng code từ sprite có sẵn.

Ô 64x64, 12 cột, 16 hàng. Hàng 0-7 đứng yên, 8-15 di chuyển.
Thứ tự hướng: S, SW, W, NW, N, NE, E, SE. Chân nhân vật ở (32, 60).

  python3 tools/build_anim8.py            -> dựng lại tất cả nhân vật
  python3 tools/build_anim8.py kael wolf  -> chỉ vài id
  python3 tools/build_anim8.py template out.png -> lưới mẫu trống

Cách dựng (không vẽ thêm bộ phận, chỉ dịch/xén pixel có sẵn):
  - Mọi ảnh gốc được chuẩn hoá về "quay sang TRÁI" (tự dò mặt bằng màu da) rồi lật cho hướng phải,
    nên hàng W luôn bước sang trái, hàng E sang phải: không bao giờ đi lùi.
  - Hướng lưng (N, NE, NW) khi sheet gốc không có: lấy ảnh mặt trước, tô vùng mặt bằng màu tóc/mũ
    (màu chủ đạo của đỉnh đầu, giữ sáng tối), thân hơi tối đi.
  - Đi thẳng lên/xuống: 12 pha, chân trái/phải lần lượt nhấc 1-2px, thân nhún theo bước.
  - Đi ngang/chéo: 12 pha "cắt kéo" (nửa chân trước và nửa chân sau xô ngược chiều nhau theo
    độ sâu), thân nhún theo bước, đầu-thân nghiêng 1px về hướng đi ở pha đạp.
  - Đứng yên: 12 pha thở (thân trên hạ 1px), có frame thở gốc thì dùng frame gốc.
"""
import sys, os, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

FW = FH = 64
COLS, ROWS = 12, 16
PIVOT = (32, 60)
DIRS = ["S", "SW", "W", "NW", "N", "NE", "E", "SE"]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "anim8")


# ------------------------------------------------------------ tiện ích ảnh
def load(d, i, fmt="f%02d.png"):
    return np.array(Image.open(os.path.join(ROOT, d, fmt % i)).convert("RGBA"))


def load_path(p):
    return np.array(Image.open(os.path.join(ROOT, p)).convert("RGBA"))


def bbox(a):
    m = a[..., 3] > 0
    ys = np.where(m.any(1))[0]
    xs = np.where(m.any(0))[0]
    return ys.min(), ys.max(), xs.min(), xs.max()


def mirror(a):
    return a[:, ::-1].copy()


def is_skin(rgb):
    r, g, b = [c / 255.0 for c in rgb]
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    return (h < 0.11 or h > 0.95) and 0.18 < s < 0.62 and v > 0.45 and r > g > b * 0.95


def head_rows(a):
    y0, y1, _, _ = bbox(a)
    return y0, y0 + max(4, int((y1 - y0) * 0.30))


# Hướng mặt của ảnh gốc, dò bằng mắt (ảnh 3/4): True = quay phải. Ảnh chụp lưng: BACK_VIEW.
FACING = {"garan": True, "lyra": False, "lyra_dark": False, "guard": True, "merchant": True, "elder_m": True,
          "elder_f": True, "bard": True, "boy1": False, "boy2": True, "grandma": True, "knight": False, "lady": False,
          "lord": True, "mage": False, "noble": False, "pg1": False, "pg2": True, "porter": True, "ranger": False,
          "sage": False, "kid": True, "oldman": True, "shopper": True, "walker": False,
          "cat": True, "dog1": True, "dog2": True, "dog3": False, "gull1": True, "gull2": False}
BACK_VIEW = {"kid", "oldman", "shopper", "walker"}


def frontify(a):
    """Ảnh chụp lưng -> mặt trước: vùng dưới của đầu thành mặt (màu da theo sáng tối), 2 mắt."""
    b = a.copy()
    y0, yh = head_rows(a)
    xs = [x for y in range(y0, yh) for x in range(a.shape[1]) if a[y, x, 3] > 0]
    if not xs:
        return b
    hx0, hx1 = min(xs), max(xs)
    w = hx1 - hx0 + 1
    fy0 = y0 + int((yh - y0) * 0.38)
    skin = np.array([226, 178, 140], float)
    for y in range(fy0, yh + 1):
        m = max(1, int(w * 0.28)) + (1 if y >= yh - 1 else 0)
        for x in range(hx0 + m, hx1 - m + 1):
            p = a[y, x]
            if p[3] == 0 or int(p[:3].astype(int).sum()) < 70:
                continue
            lum = p[:3].mean() / 255.0
            b[y, x, :3] = np.clip(skin * (0.78 + 0.45 * lum), 0, 255)
    ey = fy0 + max(1, (yh - fy0) // 3)
    cx = (hx0 + hx1) // 2
    for ex in (cx - max(1, w // 5), cx + max(1, w // 5)):
        if b[ey, ex, 3] > 0:
            b[ey, ex, :3] = (40, 28, 26)
    return b


def faces_right(a):
    """Dò hướng mặt: trọng tâm pixel da trong vùng đầu lệch phải so với tâm đầu."""
    y0, yh = head_rows(a)
    xs, sx = [], []
    for y in range(y0, yh):
        for x in range(a.shape[1]):
            if a[y, x, 3] > 0:
                xs.append(x)
                if is_skin(a[y, x, :3]):
                    sx.append(x)
    if len(sx) < 3 or not xs:
        return False
    return np.mean(sx) - (min(xs) + max(xs)) / 2.0 > 0.4


def backify(a):
    """Ảnh mặt trước -> lưng: mặt/da vùng đầu tô màu tóc (giữ sáng tối), thân tối đi 12%."""
    b = a.copy()
    y0, yh = head_rows(a)
    top = a[y0:y0 + max(2, (yh - y0) // 2)]
    mx = [x for row in top for x in range(top.shape[1]) if row[x, 3] > 0]
    if mx:   # chỉ lấy giữa đầu (tránh giáo, gậy, nhạc cụ thò lên)
        c0 = (min(mx) + max(mx)) / 2.0
        span = max(2, (max(mx) - min(mx)) * 0.25)
        top = top[:, int(c0 - span):int(c0 + span) + 1]
    cols = [tuple(p[:3]) for row in top for p in row if p[3] > 0 and not is_skin(p[:3]) and int(p[:3].astype(int).sum()) > 160]
    if cols:
        hair = np.array(max(set(cols), key=cols.count), dtype=float)
    else:
        hair = np.array([70, 50, 40], dtype=float)
    hv = hair.mean() + 1
    for y in range(y0, yh + 2):
        for x in range(a.shape[1]):
            p = a[y, x]
            if p[3] == 0 or int(p[:3].astype(int).sum()) < 70:      # viền tối giữ nguyên
                continue
            if y < yh or is_skin(p[:3]):
                lum = p[:3].mean() / 255.0
                b[y, x, :3] = np.clip(hair * (0.75 + 0.5 * lum) * (hv / hv), 0, 255)
    body = b[yh + 2:]
    m = body[..., 3] > 0
    body[..., :3][m] = (body[..., :3][m] * 0.88).astype(np.uint8)
    # tay/da ở thân (bàn tay) giữ, chỉ tối đi
    return b


def shift_rows(a, y_from, y_to, dy):
    """Dịch khối hàng [y_from, y_to) theo dọc dy (âm = lên)."""
    b = a.copy()
    seg = a[y_from:y_to].copy()
    if dy > 0:
        b[y_from:y_to] = 0
    else:   # đi lên: hàng dưới cùng bị bỏ trống thì giữ pixel gốc (thân kéo giãn, không hở khe)
        b[y_from:y_to + dy] = 0
    for y in range(seg.shape[0]):
        ny = y_from + y + dy
        if 0 <= ny < a.shape[0]:
            row = seg[y]
            m = row[..., 3] > 0
            b[ny][m] = row[m]
    return b


def leg_line(a):
    y0, y1, _, _ = bbox(a)
    return int(y0 + (y1 - y0) * 0.74), y1


def lift_leg(a, left, n):
    if n <= 0:
        return a
    leg, y1 = leg_line(a)
    b = a.copy()
    _, _, x0, x1 = bbox(a[leg:])
    cx = (x0 + x1 + 1) // 2
    cols = slice(0, cx) if left else slice(cx, a.shape[1])
    seg = a[leg:, cols].copy()
    new = np.zeros_like(seg)
    new[0:seg.shape[0] - n] = seg[n:]
    top = seg[0:n]
    new[0:n][top[..., 3] > 0] = top[top[..., 3] > 0]
    b[leg:, cols] = new
    return b


def scissor(a, amt):
    """Bước ngang: nửa trước/sau của vùng chân xô ngược chiều nhau, tăng theo độ sâu."""
    if amt == 0:
        return a
    leg, y1 = leg_line(a)
    b = a.copy()
    _, _, x0, x1 = bbox(a[leg:])
    cx = (x0 + x1 + 1) // 2
    h = max(1, y1 - leg)
    for y in range(leg, a.shape[0]):
        k = (y - leg + 1) / h
        d = int(round(amt * k))
        if d == 0:
            continue
        row = a[y].copy()
        out = np.zeros_like(row)
        for x in range(a.shape[1]):
            if row[x, 3] == 0:
                continue
            nx = x - d if x < cx else x + d
            if 0 <= nx < a.shape[1]:
                out[nx] = row[x]
        b[y] = out
    return b


def body_bob(a, dy):
    if dy == 0:
        return a
    leg, _ = leg_line(a)
    return shift_rows(a, 0, leg + 1, dy)


def lean(a, dx):
    """Nghiêng phần trên (đầu) dx px theo hướng đi."""
    if dx == 0:
        return a
    y0, yh = head_rows(a)
    b = a.copy()
    seg = a[y0:yh].copy()
    b[y0:yh] = 0
    for y in range(seg.shape[0]):
        for x in range(a.shape[1]):
            if seg[y, x, 3] > 0 and 0 <= x + dx < a.shape[1]:
                b[y0 + y, x + dx] = seg[y, x]
    return b


def breath(a, n=1):
    leg, _ = leg_line(a)
    y0, _, _, _ = bbox(a)
    return shift_rows(a, 0, int(y0 + (leg - y0) * 0.75), n)


# ------------------------------------------------------------ chu kỳ 12 frame
PH = [i / 12.0 * 2 * np.pi for i in range(12)]


def walk_vertical(a):
    out = []
    for p in PH:
        s = np.sin(p)
        l = int(round(max(0.0, s) * 2))
        r = int(round(max(0.0, -s) * 2))
        f = lift_leg(lift_leg(a, True, l), False, r)
        f = body_bob(f, -1 if abs(s) > 0.5 else 0)
        out.append(f)
    return out


def walk_side(a, step=2):
    """a quay sang trái. Pha đạp: thân nhún, đầu nhô 1px về trước (trái)."""
    out = []
    for p in PH:
        s = np.sin(p)
        f = scissor(a, int(round(s * step)))
        f = body_bob(f, -1 if abs(np.cos(p)) > 0.7 else 0)
        f = lean(f, -1 if abs(s) > 0.8 else 0)
        out.append(f)
    return out


def walk_diag(a, step=2):
    out = []
    for p in PH:
        s = np.sin(p)
        f = scissor(a, int(round(s * step * 0.7)))
        f = lift_leg(f, s > 0, int(round(abs(s))))
        f = body_bob(f, -1 if abs(np.cos(p)) > 0.7 else 0)
        out.append(f)
    return out


def idle_cycle(a, b=None):
    if b is None:
        b = breath(a)
    return [a] * 4 + [b] * 5 + [a] * 3


def expand(frames, n=12):
    return [frames[int(i * len(frames) / n)] for i in range(n)]


# ------------------------------------------------------------ ráp sheet
def put(sheet, row, frames, foot):
    for c, f in enumerate(frames[:COLS]):
        im = Image.fromarray(f)
        sheet.alpha_composite(im, (c * FW + PIVOT[0] - foot[0], row * FH + PIVOT[1] - foot[1]))


def assemble(name, rows, foot, foot_m=None):
    """rows: dict DIR -> (idle_frames, walk_frames, mirrored?) ; foot = điểm chân của ảnh gốc."""
    sheet = Image.new("RGBA", (COLS * FW, ROWS * FH), (0, 0, 0, 0))
    for i, d in enumerate(DIRS):
        idle, walk, mir = rows[d]
        w = idle[0].shape[1]
        ft = (w - foot[0], foot[1]) if mir else foot
        if mir:
            idle = [mirror(f) for f in idle]
            walk = [mirror(f) for f in walk]
        put(sheet, i, idle, ft)
        put(sheet, 8 + i, walk, ft)
    os.makedirs(OUT, exist_ok=True)
    sheet.save(os.path.join(OUT, name + ".png"))
    print("[anim8]", name)


def from_single(name, base, foot, back=None, breath_frame=None, step=2):
    """Nhân vật chỉ có 1 góc nhìn (3/4 mặt trước). base quay trái hoặc phải đều được."""
    if name in BACK_VIEW:
        back = base.copy()
        base = frontify(base)
    if FACING.get(name, faces_right(base)):
        if back is not None:
            back = mirror(back)
        base = mirror(base)
        foot = (base.shape[1] - foot[0], foot[1])
        if breath_frame is not None:
            breath_frame = mirror(breath_frame)
    bk = back if back is not None else backify(base)
    idle_f = idle_cycle(base, breath_frame)
    idle_b = idle_cycle(bk)
    wv = walk_vertical(base)
    wb = walk_vertical(bk)
    ws = walk_side(base, step)
    wd = walk_diag(base, step)
    wdb = walk_diag(bk, step)
    rows = {
        "S": (idle_f, wv, False), "SW": (idle_f, wd, False), "W": (idle_f, ws, False), "NW": (idle_b, wdb, False),
        "N": (idle_b, wb, False), "NE": (idle_b, wdb, True), "E": (idle_f, ws, True), "SE": (idle_f, wd, True),
    }
    assemble(name, rows, foot)


# ------------------------------------------------------------ từng nhân vật
def build_kael():
    d = "assets/kael"
    foot = (23, 38)
    f = lambda i: load(d, i)
    # sheet gốc: mặt trước, lưng, ngang (quay PHẢI) có sẵn chu kỳ đi 4 frame
    side = [mirror(f(i)) for i in (36, 37, 38, 39)]           # chuẩn hoá quay trái
    idle_s = idle_cycle(f(1), f(25))
    idle_n = idle_cycle(f(2), f(26))
    idle_w = idle_cycle(mirror(f(4)), mirror(f(27)))
    walk_s = expand([f(i) for i in (28, 29, 30, 31)])
    walk_n = expand([f(i) for i in (32, 33, 34, 35)])
    walk_w = expand(side)
    # chéo: thân ngang + chân bước chéo (pha nhấc chân), chéo lên dùng lưng + nghiêng đầu
    walk_sw = [lift_leg(fr, k % 6 < 3, 1) for k, fr in enumerate(walk_w)]
    walk_nw = [lean(fr, -1 if k % 6 < 3 else 0) for k, fr in enumerate(walk_n)]
    idle_nw = [lean(fr, -1) for fr in idle_n]
    w = f(1).shape[1]
    footm = (w - foot[0], foot[1])
    rows = {
        "S": (idle_s, walk_s, False), "SW": (idle_w, walk_sw, False), "W": (idle_w, walk_w, False),
        "NW": (idle_nw, walk_nw, False), "N": (idle_n, walk_n, False), "NE": (idle_nw, walk_nw, True),
        "E": (idle_w, walk_w, True), "SE": (idle_w, walk_sw, True),
    }
    assemble("kael", rows, foot)


NPC = {   # id: (frame đứng, frame thở)
    "garan": (19, 32), "lyra": (12, 27), "lyra_dark": (14, None), "guard": (1, 25),
    "merchant": (21, 37), "elder_m": (23, 42), "elder_f": (24, 47),
}
CREF_PEOPLE = "bard boy1 boy2 grandma kid knight lady lord mage noble oldman pg1 pg2 porter ranger sage shopper walker".split()
CREF_ANIMALS = "cat dog1 dog2 dog3 gull1 gull2".split()


def build_npc(name):
    i, b = NPC[name]
    base = load("assets/npc", i)
    br = load("assets/npc", b) if b else None
    from_single(name, base, (22, 46), breath_frame=br)


def build_cref(name, animal=False):
    a = load_path("assets/env/cref/%s.png" % name)
    foot = (a.shape[1] // 2, a.shape[0])
    pad = np.zeros((a.shape[0] + 2, a.shape[1] + 4, 4), np.uint8)   # chừa chỗ chân bước ra
    pad[0:a.shape[0], 2:2 + a.shape[1]] = a
    foot = (foot[0] + 2, foot[1])
    if animal:
        # thú: thân ngang, chỉ nhún + bước kéo
        if faces_right(pad) or name.startswith("dog") or name == "cat":
            pass
        from_single(name, pad, foot, back=pad, step=1)
    else:
        from_single(name, pad, foot)


def build_wolf():
    d = "assets/monsters"
    f = lambda i: load(d, i)
    foot = (21, 26)
    # ngang (ảnh gốc quay phải) -> chuẩn hoá trái
    walk_w = expand([mirror(f(i)) for i in (1, 3, 6, 3)])
    idle_w = idle_cycle(mirror(f(1)), mirror(f(25)))
    front = f(2)
    idle_s = idle_cycle(front)
    walk_s = walk_vertical(front)
    bk = backify(front)
    idle_n = idle_cycle(bk)
    walk_n = walk_vertical(bk)
    rows = {
        "S": (idle_s, walk_s, False), "SW": (idle_w, walk_w, False), "W": (idle_w, walk_w, False),
        "NW": (idle_w, walk_w, False), "N": (idle_n, walk_n, False), "NE": (idle_w, walk_w, True),
        "E": (idle_w, walk_w, True), "SE": (idle_w, walk_w, True),
    }
    assemble("wolf", rows, foot)


def build_floaty(name, d, frames, foot):
    """Bóng ma: trôi, không chân. 12 frame lấy từ chu kỳ lơ lửng gốc, lưng = tô kín mặt."""
    fr = [load(d, i) for i in frames]
    if faces_right(fr[0]):
        fr = [mirror(x) for x in fr]
        foot = (fr[0].shape[1] - foot[0], foot[1])
    cyc = expand(fr)
    bk = [backify(x) for x in cyc]
    lean_w = [lean(x, -1) for x in cyc]
    rows = {
        "S": (cyc, cyc, False), "SW": (cyc, lean_w, False), "W": (cyc, lean_w, False), "NW": (bk, bk, False),
        "N": (bk, bk, False), "NE": (bk, bk, True), "E": (cyc, lean_w, True), "SE": (cyc, lean_w, True),
    }
    assemble(name, rows, foot)


def build_slime():
    d = "assets/slime"
    f = lambda i: load(d, i)
    foot = (16, 23)
    row = lambda r, n: [f(r * 7 + c) for c in range(n)]
    idle_d, idle_s, idle_u = expand(row(0, 4)), [mirror(x) for x in expand(row(1, 4))], expand(row(2, 4))
    mv_d, mv_s, mv_u = expand(row(3, 6)), [mirror(x) for x in expand(row(4, 6))], expand(row(5, 6))
    rows = {
        "S": (idle_d, mv_d, False), "SW": (idle_s, mv_s, False), "W": (idle_s, mv_s, False), "NW": (idle_u, mv_u, False),
        "N": (idle_u, mv_u, False), "NE": (idle_u, mv_u, True), "E": (idle_s, mv_s, True), "SE": (idle_s, mv_s, True),
    }
    assemble("slime", rows, foot)


def build_iron_guard():
    d = "assets/boss"
    f = lambda i: load(d, i)
    foot = (28, 47)
    side = [f(i) for i in (3, 4, 5, 4)]
    if faces_right(f(1)):
        side = [mirror(x) for x in side]
        idle = idle_cycle(mirror(f(1)), mirror(f(2)))
        foot = (f(1).shape[1] - foot[0], foot[1])
    else:
        idle = idle_cycle(f(1), f(2))
    walk = expand(side)
    bk_idle = [backify(x) for x in idle]
    bk_walk = [backify(x) for x in walk]
    rows = {
        "S": (idle, walk, False), "SW": (idle, walk, False), "W": (idle, walk, False), "NW": (bk_idle, bk_walk, False),
        "N": (bk_idle, bk_walk, False), "NE": (bk_idle, bk_walk, True), "E": (idle, walk, True), "SE": (idle, walk, True),
    }
    assemble("iron_guard", rows, foot)


def build_coral():
    # quái san hô dùng chung hình slime (tô màu trong game)
    import shutil
    shutil.copy(os.path.join(OUT, "slime.png"), os.path.join(OUT, "coral.png"))
    print("[anim8] coral")


def template(out):
    sc, lab = 2, 90
    W = Image.new("RGBA", (lab + COLS * FW * sc, 30 + ROWS * FH * sc), (255, 255, 255, 255))
    d = ImageDraw.Draw(W)
    try:
        fnt = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
    except Exception:
        fnt = ImageFont.load_default()
    for c in range(COLS):
        d.text((lab + c * FW * sc + 50, 8), "f%d" % (c + 1), fill=(0, 0, 0), font=fnt)
    for r in range(ROWS):
        y0 = 30 + r * FH * sc
        d.text((6, y0 + 50), "%s %s" % ("IDLE" if r < 8 else "WALK", DIRS[r % 8]), fill=(160, 0, 0) if r < 8 else (0, 0, 160), font=fnt)
        for c in range(COLS):
            x0 = lab + c * FW * sc
            d.rectangle([x0, y0, x0 + FW * sc - 1, y0 + FH * sc - 1], outline=(190, 190, 190))
            px, py = x0 + PIVOT[0] * sc, y0 + PIVOT[1] * sc
            d.line([px - 6, py, px + 6, py], fill=(255, 0, 0))
            d.line([px, py - 6, px, py + 6], fill=(255, 0, 0))
    W.save(out)


ALL = ["kael", "wolf", "ghost", "slime", "coral", "iron_guard", "thrall"] + list(NPC) + CREF_PEOPLE + CREF_ANIMALS


def build(name):
    if name == "kael":
        build_kael()
    elif name == "wolf":
        build_wolf()
    elif name == "ghost":
        build_floaty("ghost", "assets/monsters", (13, 14, 15, 14), (21, 30))
    elif name == "thrall":
        build_floaty("thrall", "assets/monsters", (13, 14, 15, 14), (21, 30))
    elif name == "slime":
        build_slime()
    elif name == "coral":
        build_coral()
    elif name == "iron_guard":
        build_iron_guard()
    elif name in NPC:
        build_npc(name)
    elif name in CREF_ANIMALS:
        build_cref(name, True)
    else:
        build_cref(name)


if __name__ == "__main__":
    args = sys.argv[1:]
    if args and args[0] == "template":
        template(args[1] if len(args) > 1 else "anim8_template.png")
    else:
        for n in (args or ALL):
            build(n)
