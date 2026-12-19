"""v0.94 — Làm lại toàn bộ chuyển động nhân vật bằng "khung xương pixel" (pixel rig).

Đầu vào: frame đứng yên gốc của mỗi hướng (hàng 0-7, cột 0) trong assets/anim8/<id>.png.
Đầu ra:
  1. assets/anim8/<id>.png  — GHI ĐÈ hàng 8-15 (đi bộ 8 hướng, 12 frame) bằng chu kỳ bước mới.
  2. assets/anim8/ext/<id>.png — sheet mở rộng 12 cột:
       hàng 0-7   : CHẠY 8 hướng (S, SW, W, NW, N, NE, E, SE)
       hàng 8+    : HOẠT ĐỘNG (mỗi hoạt động 4 hàng: S, W, N, E) theo thứ tự ACTIVITIES
     (thú, slime, ma chỉ có hàng chạy).

Nguyên tắc (bài học từ v27: không vẽ thêm tay chân bằng code):
  - Thân, đầu, chân chỉ được DỊCH / XÉN / CẮT LỚP từ pixel gốc.
  - Đi ngang: tách vùng chân thành 2 lớp (chân xa tối 22%), mỗi lớp xén quanh hông theo pha bước,
    chân đang đưa lên nhấc 1-2px, thân nhún 1px ở pha chuyển chân. Đi dọc: chân trái/phải lần lượt nhấc.
  - Chạy: bước dài gấp ~1.7, nhún 2px, có pha bay (2 chân cùng rời đất), thân đổ người về trước.
  - Hoạt động: thân cúi/ưỡn bằng xén hàng; ngồi/quỳ bằng gập vùng chân; đạo cụ (búa, chổi, bình tưới,
    cuốc, sách, bát, giỏ...) là pixel-art nhỏ có viền 1px như mọi sprite khác; bàn tay là 1 cụm 2x2
    màu da lấy từ mặt nhân vật.

  python3 tools/gen_motion_v2.py            -> mọi nhân vật
  python3 tools/gen_motion_v2.py kael garan -> vài id
  python3 tools/gen_motion_v2.py --preview  -> thêm ảnh xem trước /tmp/motion_preview/<id>.png
"""
import os, sys, math, colorsys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A8 = os.path.join(ROOT, "assets", "anim8")
EXT = os.path.join(A8, "ext")
FW = 64
COLS = 12
DIRS = ["S", "SW", "W", "NW", "N", "NE", "E", "SE"]
# hướng tiến theo trục x của mỗi hướng (-1 trái, +1 phải, 0 dọc)
DIR_FX = {"S": 0, "SW": -1, "W": -1, "NW": -1, "N": 0, "NE": 1, "E": 1, "SE": 1}

QUAD = {"wolf", "cat", "dog1", "dog2", "dog3"}
HOP = {"chick_b", "chick_w", "chick_w2", "chick_y", "gull1", "gull2"}
BLOB = {"slime", "coral"}
FLOAT = {"ghost"}

# Thứ tự hoạt động trong sheet ext (khớp scripts/hd2d/npc_schedule.gd ACT_ROWS)
ACTIVITIES = ["hammer", "sweep", "water", "hoe", "pray", "sit", "eat", "read", "talk", "hawk",
              "stretch", "knit", "play", "draw_water", "lamp", "lift", "doze", "stir", "chop", "wave"]
ACT_DIRS = ["S", "W", "N", "E"]
# Chỉ nhân vật có lịch trình mới cần sheet hoạt động (sheet chạy thì ai cũng có).
SCHEDULED = {"kael", "garan", "maren", "lyra", "hanna", "boy1", "elder_f", "bram", "farmer", "guard", "girl"}


# ------------------------------------------------------------------ tiện ích
def cell(sheet, col, row):
    return sheet[row * FW:(row + 1) * FW, col * FW:(col + 1) * FW].copy()


def empty():
    return np.zeros((FW, FW, 4), np.uint8)


def bbox(a):
    m = a[..., 3] > 0
    if not m.any():
        return None
    ys = np.where(m.any(1))[0]
    xs = np.where(m.any(0))[0]
    return int(ys.min()), int(ys.max()), int(xs.min()), int(xs.max())


def shift(a, dx, dy):
    out = empty()
    h, w = a.shape[:2]
    sx0, sx1 = max(0, -dx), min(w, w - dx)
    sy0, sy1 = max(0, -dy), min(h, h - dy)
    if sx1 <= sx0 or sy1 <= sy0:
        return out
    out[sy0 + dy:sy1 + dy, sx0 + dx:sx1 + dx] = a[sy0:sy1, sx0:sx1]
    return out


def over(dst, src):
    m = src[..., 3] > 0
    dst[m] = src[m]
    return dst


def under(dst, src):
    m = (src[..., 3] > 0) & (dst[..., 3] == 0)
    dst[m] = src[m]
    return dst


def darken(a, k):
    b = a.copy()
    b[..., :3] = (b[..., :3].astype(np.float32) * k).astype(np.uint8)
    return b


def mask_rows(a, y0, y1):
    b = empty()
    y0, y1 = max(0, y0), min(FW, y1)
    b[y0:y1] = a[y0:y1]
    return b


def mask_cols(a, x0, x1):
    b = empty()
    x0, x1 = max(0, x0), min(FW, x1)
    b[:, x0:x1] = a[:, x0:x1]
    return b


def shear_rows(a, y_pivot, y_end, amount, fx):
    """Xén các hàng từ y_pivot (lệch 0) tới y_end (lệch `amount`) theo chiều fx."""
    out = empty()
    span = (y_end - y_pivot) or 1
    for y in range(FW):
        row = a[y]
        if row[:, 3].max() == 0:
            continue
        t = min(1.0, max(0.0, (y - y_pivot) / span))
        off = int(round(amount * t)) * fx
        off = max(-FW + 1, min(FW - 1, off))
        r = np.zeros_like(row)
        if off >= 0:
            r[off:] = row[:FW - off] if off else row
        else:
            r[:off] = row[-off:]
        out[y] = r
    return out


def skin_color(a):
    px = a[a[..., 3] > 0][:, :3]
    cands = []
    for r, g, b in px:
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if (h < 0.11 or h > 0.95) and 0.18 < s < 0.62 and v > 0.5 and r > g > b * 0.95:
            cands.append((v, (int(r), int(g), int(b))))
    if not cands:
        return (226, 178, 140)
    cands.sort()
    return cands[len(cands) // 2][1]


def outline_color(a):
    px = a[a[..., 3] > 0][:, :3].astype(int)
    if len(px) == 0:
        return (30, 22, 26)
    lum = px.sum(1)
    d = px[lum.argmin()]
    return (int(d[0]), int(d[1]), int(d[2]))


class Body:
    """Mốc giải phẫu đo từ frame đứng yên."""

    def __init__(self, img, dname, leg_frac=0.30):
        self.img = img
        self.d = dname
        self.fx = DIR_FX[dname] if DIR_FX[dname] != 0 else 0
        y0, y1, x0, x1 = bbox(img)
        self.y0, self.y1, self.x0, self.x1 = y0, y1, x0, x1
        self.H = y1 - y0 + 1
        self.hip = y1 - max(4, int(round(self.H * leg_frac)))
        self.neck = y0 + max(4, int(round(self.H * 0.34)))
        self.chest = y0 + int(round(self.H * 0.52))
        legs = img[self.hip:y1 + 1]
        xs = np.where((legs[..., 3] > 0).any(0))[0]
        self.lx0, self.lx1 = (int(xs.min()), int(xs.max())) if len(xs) else (x0, x1)
        self.lcx = (self.lx0 + self.lx1 + 1) // 2
        self.skin = skin_color(img)
        self.ol = outline_color(img)
        row = img[self.chest]
        xs = np.where(row[:, 3] > 0)[0]
        self.cx0, self.cx1 = (int(xs.min()), int(xs.max())) if len(xs) else (x0, x1)
        self.cx = (x0 + x1 + 1) // 2

    def upper(self):
        return mask_rows(self.img, 0, self.hip)

    def legs(self):
        return mask_rows(self.img, self.hip, FW)

    def head(self):
        return mask_rows(self.img, 0, self.neck)

    def torso(self):
        return mask_rows(self.img, self.neck, self.hip)

    def front_hand(self):
        """Điểm bàn tay phía trước (theo hướng nhìn) ở ngang ngực."""
        if self.fx < 0:
            return self.cx0 - 1, self.chest + 1
        if self.fx > 0:
            return self.cx1 + 1, self.chest + 1
        return self.cx, self.chest + 2


# ------------------------------------------------------------------ đi / chạy (người)
def fill_hip_gap(out, legs_src, hip, lift_up):
    """Thân nhấc lên `lift_up` px: nối hàng hông của chân lên để không hở."""
    if lift_up <= 0:
        return out
    top = legs_src[hip]
    for k in range(1, lift_up + 1):
        y = hip - k
        r = np.zeros((1, FW, 4), np.uint8)
        r[0] = top
        m = (r[0, :, 3] > 0) & (out[y, :, 3] == 0)
        out[y][m] = r[0][m]
    return out


def gait_frame(b: Body, i, run=False):
    ph = 2 * math.pi * i / COLS
    s, c = math.sin(ph), math.cos(ph)
    legH = b.y1 - b.hip
    legs = b.legs()
    up = b.upper()
    out = empty()
    if b.d in ("S", "N"):
        lift_max = 3.0 if run else 2.2
        lL = int(round(max(0.0, s) ** 1.2 * lift_max))
        lR = int(round(max(0.0, -s) ** 1.2 * lift_max))
        left = mask_cols(legs, 0, b.lcx)
        right = mask_cols(legs, b.lcx, FW)
        bob = -1 if abs(s) > 0.55 else 0
        if run:
            bob = -2 if abs(s) > 0.7 else (-1 if abs(s) > 0.3 else 0)
        sway = 0
        over(out, shift(left, 0, -lL))
        over(out, shift(right, 0, -lR))
        fill_hip_gap(out, b.img, b.hip, -bob)
        # tay đung đưa: cột ngoài cùng của thân lệch 1px ngược pha chân
        torso = shift(up, sway, bob)
        if run or abs(s) > 0.3:
            w = max(2, (b.cx1 - b.cx0 + 1) // 4)
            la = mask_rows(mask_cols(torso, 0, b.cx0 + w), b.neck + bob + 2, b.hip + bob)
            ra = mask_rows(mask_cols(torso, b.cx1 - w + 1, FW), b.neck + bob + 2, b.hip + bob)
            core = torso.copy()
            core[la[..., 3] > 0] = 0
            core[ra[..., 3] > 0] = 0
            da = 1 if s > 0 else -1
            over(out, core)
            over(out, shift(la, 0, -da if run else (-da if abs(s) > 0.7 else 0)))
            over(out, shift(ra, 0, da if run else (da if abs(s) > 0.7 else 0)))
        else:
            over(out, torso)
        if run:  # nhún xuống ở pha tiếp đất
            pass
        return out
    # ngang / chéo
    fx = b.fx
    diag = b.d not in ("W", "E")
    A = legH * (0.62 if run else 0.40)
    if diag:
        A *= 0.62
    a_off = A * s
    b_off = -A * s
    lift_k = (2.6 if run else 1.8) * (0.8 if diag else 1.0)
    liftA = int(round(lift_k * max(0.0, c) ** 2))
    liftB = int(round(lift_k * max(0.0, -c) ** 2))
    if run and abs(s) < 0.35:  # pha bay: cả hai chân rời đất
        liftA = max(liftA, 1)
        liftB = max(liftB, 1)
    legA = shift(shear_rows(legs, b.hip, b.y1, a_off, fx), 0, -liftA)
    legB = shift(shear_rows(legs, b.hip, b.y1, b_off, fx), 0, -liftB)
    bob = -1 if abs(s) < 0.45 else 0
    if run:
        bob = -2 if abs(s) < 0.35 else (-1 if abs(s) < 0.75 else 0)
    if diag:
        # chân dọc thêm chút nhấc kiểu đi thẳng để đọc rõ hướng chéo
        pass
    over(out, darken(legB, 0.74))
    over(out, legA)
    fill_hip_gap(out, b.img, b.hip, -bob)
    torso = shift(up, 0, bob)
    if run:  # đổ người về trước: đầu +2, vai +1
        torso = shear_rows(torso, b.hip + bob, b.y0 + bob, 2.0, fx)
    elif abs(s) > 0.8:
        torso = shear_rows(torso, b.hip + bob, b.y0 + bob, 1.0, fx)
    over(out, torso)
    return out


# ------------------------------------------------------------------ thú / slime / ma
def quad_frame(b: Body, i, run=False):
    ph = 2 * math.pi * i / COLS
    s, c = math.sin(ph), math.cos(ph)
    legs = b.legs()
    up = b.upper()
    out = empty()
    if b.d in ("S", "N"):
        lift = 2.0 if run else 1.4
        left = mask_cols(legs, 0, b.lcx)
        right = mask_cols(legs, b.lcx, FW)
        over(out, shift(left, 0, -int(round(max(0, s) * lift))))
        over(out, shift(right, 0, -int(round(max(0, -s) * lift))))
        bob = -1 if abs(s) > 0.5 else 0
        fill_hip_gap(out, b.img, b.hip, -bob)
        over(out, shift(up, 0, bob))
        return out
    fx = b.fx
    mid = (b.lx0 + b.lx1) // 2
    front = mask_cols(legs, mid, FW) if fx > 0 else mask_cols(legs, 0, mid)
    back = mask_cols(legs, 0, mid) if fx > 0 else mask_cols(legs, mid, FW)
    legH = b.y1 - b.hip
    A = legH * (0.9 if run else 0.55)
    # cặp chân trước & sau lệch pha (phi nước kiệu)
    fA = shear_rows(front, b.hip, b.y1, A * s, fx)
    fB = shear_rows(front, b.hip, b.y1, -A * s, fx)
    bA = shear_rows(back, b.hip, b.y1, -A * s, fx)
    bB = shear_rows(back, b.hip, b.y1, A * s, fx)
    over(out, darken(fB, 0.86))
    over(out, darken(bB, 0.86))
    over(out, shift(fA, 0, -int(round(max(0, c) * 1.5))))
    over(out, shift(bA, 0, -int(round(max(0, -c) * 1.5))))
    bob = -1 if abs(s) < 0.5 else 0
    if run:
        bob = -2 if abs(s) < 0.3 else bob
    fill_hip_gap(out, b.img, b.hip, -bob)
    torso = shift(up, 0, bob)
    if run:  # thân rướn: đầu nhô về trước
        torso = shear_rows(torso, b.hip, b.y0, 1.0 + (1.0 if s > 0 else 0.0), fx)
    over(out, torso)
    return out


def squash(a, b: Body, k):
    """Nén/giãn dọc quanh chân (k<1 bẹt, k>1 cao) — dùng cho slime, gà, cú nhảy."""
    out = empty()
    H = b.H
    nh = max(2, int(round(H * k)))
    nw_extra = int(round((1.0 - k) * (b.x1 - b.x0 + 1) * 0.5))
    src = a[b.y0:b.y1 + 1, :]
    ys = np.clip((np.arange(nh) * H / nh).astype(int), 0, H - 1)
    stretched = src[ys]
    if nw_extra != 0:
        W = b.x1 - b.x0 + 1
        nw = max(2, W + 2 * nw_extra)
        xs = np.clip((np.arange(nw) * W / nw).astype(int), 0, W - 1) + b.x0
        tmp = np.zeros((nh, FW, 4), np.uint8)
        x_start = b.x0 - nw_extra
        for j, sx in enumerate(xs):
            dx = x_start + j
            if 0 <= dx < FW:
                tmp[:, dx] = stretched[:, sx]
        stretched = tmp
    top = b.y1 + 1 - nh
    out[max(0, top):b.y1 + 1] = stretched[max(0, -top):]
    return out


def blob_frame(b: Body, i, run=False):
    ph = 2 * math.pi * i / COLS
    s = math.sin(ph)
    hop = max(0.0, s)
    k = 1.0 + 0.10 * s if s > 0 else 1.0 + 0.16 * s
    out = squash(b.img, b, k)
    dy = -int(round(hop * (5 if run else 3)))
    fxs = b.fx if b.fx else 0
    return shift(out, int(round(fxs * hop)), dy)


def hop_frame(b: Body, i, run=False):
    ph = 2 * math.pi * i / (COLS / (3 if run else 2))
    s = math.sin(ph)
    dy = -int(round(max(0.0, s) * (3 if run else 2)))
    out = shift(b.img, 0, dy)
    if s < -0.6:
        out = squash(b.img, b, 0.92)
    return out


def float_frame(b: Body, i, run=False):
    ph = 2 * math.pi * i / COLS
    dy = -int(round(1.5 + 1.5 * math.sin(ph)))
    out = shift(b.img, 0, dy)
    # vạt áo choàng dưới bay phần phật: xén nhẹ 25% dưới
    tail = b.y1 - int(b.H * 0.25)
    fx = b.fx if b.fx else 1
    amt = (2.0 if run else 1.0) * math.sin(ph * 2)
    lower = mask_rows(out, tail + dy, FW)
    top = mask_rows(out, 0, tail + dy)
    res = empty()
    over(res, top)
    over(res, shear_rows(lower, tail + dy, b.y1 + dy, -amt * (1 if b.fx else 1), fx))
    return res


def move_frame(id_, b, i, run):
    if id_ in QUAD:
        return quad_frame(b, i, run)
    if id_ in BLOB:
        return blob_frame(b, i, run)
    if id_ in HOP:
        return hop_frame(b, i, run)
    if id_ in FLOAT:
        return float_frame(b, i, run)
    return gait_frame(b, i, run)


# ------------------------------------------------------------------ đạo cụ pixel-art
OUTLINE = (34, 24, 26, 255)


def bresenham(x0, y0, x1, y1):
    pts = []
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
    err = dx + dy
    while True:
        pts.append((x0, y0))
        if x0 == x1 and y0 == y1:
            break
        e2 = 2 * err
        if e2 >= dy:
            err += dy
            x0 += sx
        if e2 <= dx:
            err += dx
            y0 += sy
    return pts


PAL_RGB = np.load(os.path.join(ROOT, "tools", "palette.npy")).astype(np.uint8)
CUR_OL = [OUTLINE]   # viền của nhân vật đang dựng (lấy từ sprite gốc)


def _lab(rgb):
    """sRGB (0-255) -> CIELAB (D65), không cần OpenCV."""
    c = rgb.reshape(-1, 3).astype(np.float32) / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]], np.float32)
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883], np.float32)
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16.0 / 116.0)
    L = 116.0 * f[:, 1] - 16.0
    A = 500.0 * (f[:, 0] - f[:, 1])
    B = 200.0 * (f[:, 1] - f[:, 2])
    return np.stack([L, A, B], 1)


PAL_LAB = None


def to_palette(layer):
    """Đưa màu đạo cụ về bảng 64 màu chung của dự án (CIELAB) như mọi sprite khác."""
    global PAL_LAB
    if PAL_LAB is None:
        PAL_LAB = _lab(PAL_RGB)
    m = layer[..., 3] > 0
    if not m.any():
        return layer
    rgb = layer[..., :3][m]
    lab = _lab(rgb)
    idx = np.argmin(((lab[:, None, :] - PAL_LAB[None]) ** 2).sum(-1), axis=1)
    out = layer.copy()
    out[..., :3][m] = PAL_RGB[idx]
    return out


def _tone(col, k):
    return tuple(int(max(0, min(255, c * k))) for c in col[:3])


class Prop:
    """Đạo cụ vẽ ở độ phân giải x4 có khối & đổ bóng (sáng trên-trái, tối dưới-phải), rồi thu nhỏ kiểu
    box-downscale giống cách các sprite gốc được làm, thêm viền 1px bằng màu viền của nhân vật,
    cuối cùng ép về bảng màu chung — để khớp style với nhân vật."""
    S = 4

    def __init__(self):
        from PIL import ImageDraw
        self.hi = Image.new("RGBA", (FW * self.S, FW * self.S), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.hi)
        self.raw = empty()   # pixel đặt tay (giữ nguyên, không thu nhỏ)

    def _c(self, x, y):
        return ((x + 0.5) * self.S, (y + 0.5) * self.S)

    def px(self, x, y, col):
        if 0 <= x < FW and 0 <= y < FW:
            self.raw[int(y), int(x)] = (*col[:3], 255)

    def line(self, p0, p1, col, w=1.5):
        a, b = self._c(*p0), self._c(*p1)
        S = self.S
        self.d.line([a, b], fill=(*_tone(col, 0.72), 255), width=int(w * S + 2))
        self.d.line([a, b], fill=(*col[:3], 255), width=int(w * S))
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = max(1e-3, (dx * dx + dy * dy) ** 0.5)
        nx, ny = -dy / L, dx / L
        if nx + ny > 0:
            nx, ny = -nx, -ny
        o = w * S * 0.28
        self.d.line([(a[0] + nx * o, a[1] + ny * o), (b[0] + nx * o, b[1] + ny * o)],
                    fill=(*_tone(col, 1.22), 255), width=max(1, int(w * S * 0.35)))

    def rect(self, x, y, w, h, col):
        S = self.S
        x0, y0 = x * S, y * S
        x1, y1 = (x + w) * S - 1, (y + h) * S - 1
        self.d.rectangle([x0, y0, x1, y1], fill=(*col[:3], 255))
        e = max(1, S // 2)
        self.d.rectangle([x0, y0, x1, y0 + e], fill=(*_tone(col, 1.2), 255))
        self.d.rectangle([x0, y0, x0 + e, y1], fill=(*_tone(col, 1.12), 255))
        self.d.rectangle([x0, y1 - e, x1, y1], fill=(*_tone(col, 0.72), 255))
        self.d.rectangle([x1 - e, y0, x1, y1], fill=(*_tone(col, 0.8), 255))

    def ellipse(self, x, y, w, h, col):
        S = self.S
        self.d.ellipse([x * S, y * S, (x + w) * S - 1, (y + h) * S - 1], fill=(*_tone(col, 0.78), 255))
        self.d.ellipse([x * S + 1, y * S + 1, (x + w) * S - 3, (y + h) * S - 4], fill=(*col[:3], 255))
        self.d.ellipse([x * S + S * 0.6, y * S + S * 0.5, x * S + S * 1.6, y * S + S * 1.3], fill=(*_tone(col, 1.25), 255))

    @property
    def layer(self):
        a = np.array(self.hi).astype(np.float32)
        al = a[..., 3:4] / 255.0
        pre = a[..., :3] * al
        S = self.S
        pre = pre.reshape(FW, S, FW, S, 3).mean((1, 3))
        al2 = al.reshape(FW, S, FW, S, 1).mean((1, 3))
        rgb = np.where(al2 > 0, pre / np.maximum(al2, 1e-6), 0)
        out = empty()
        m = al2[..., 0] >= 0.42
        out[..., :3][m] = np.clip(rgb[m], 0, 255).astype(np.uint8)
        out[..., 3][m] = 255
        rm = self.raw[..., 3] > 0
        out[rm] = self.raw[rm]
        return to_palette(out)

    def done(self, ol=None):
        lay = self.layer
        m = lay[..., 3] > 0
        ring = np.zeros_like(m)
        ring[1:] |= m[:-1]
        ring[:-1] |= m[1:]
        ring[:, 1:] |= m[:, :-1]
        ring[:, :-1] |= m[:, 1:]
        ring &= ~m
        out = lay.copy()
        col = ol if ol is not None else CUR_OL[0]
        out[ring] = (*col[:3], 255) if len(col) == 3 else col
        return out


def rot(px, py, ang, ox, oy):
    ca, sa = math.cos(ang), math.sin(ang)
    return ox + px * ca - py * sa, oy + px * sa + py * ca


WOOD = (132, 88, 52)
WOOD_D = (96, 62, 38)
IRON = (150, 156, 168)
IRON_D = (92, 96, 110)
STRAW = (214, 178, 92)
STRAW_D = (170, 132, 60)
CLOTH = (226, 218, 196)
BOOK = (130, 50, 48)
PAPER = (240, 232, 206)
WATER = (120, 186, 236)
GOLD = (232, 196, 92)
FLAME = (255, 214, 120)
CRATE = (176, 128, 74)
CRATE_D = (120, 82, 46)
YARN = (196, 84, 96)


def tool_on_stick(hand, ang, fx, length, head):
    """Cán gỗ dài `length` từ tay theo góc ang (0 = thẳng lên, + = nghiêng về trước); đầu dụng cụ có khối."""
    hx, hy = hand
    p = Prop()
    a = ang * (fx if fx else 1)
    ux, uy = math.sin(a), -math.cos(a)
    nx, ny = -uy, ux                       # pháp tuyến
    f = fx if fx else 1
    p0 = (hx - ux * 2, hy - uy * 2)
    p1 = (hx + ux * length, hy + uy * length)
    p.line(p0, p1, WOOD, 1.4)
    ex, ey = p1
    if head == "hammer":
        p.line((ex - nx * 2.2, ey - ny * 2.2), (ex + nx * 2.2, ey + ny * 2.2), IRON, 2.6)
    elif head == "axe":
        # lưỡi rìu: hình quạt về phía trước
        pts = [(ex - ux * 1.5, ey - uy * 1.5), (ex + nx * f * 3.6 - ux * 2.2, ey + ny * f * 3.6 - uy * 2.2),
               (ex + nx * f * 3.6 + ux * 1.6, ey + ny * f * 3.6 + uy * 1.6), (ex + ux * 0.8, ey + uy * 0.8)]
        S = p.S
        p.d.polygon([((x + 0.5) * S, (y + 0.5) * S) for x, y in pts], fill=(*IRON, 255))
        p.line((ex + nx * f * 3.4 - ux * 1.8, ey + ny * f * 3.4 - uy * 1.8), (ex + nx * f * 3.4 + ux * 1.3, ey + ny * f * 3.4 + uy * 1.3), _tone(IRON, 1.3), 0.8)
    elif head == "hoe":
        p.line((ex, ey), (ex + nx * f * 3.2 + ux * 1.0, ey + ny * f * 3.2 + uy * 1.0), IRON, 1.8)
    elif head == "broom":
        S = p.S
        tip = (ex + ux * 4.5, ey + uy * 4.5)
        pts = [(ex - nx * 1.0, ey - ny * 1.0), (ex + nx * 1.0, ey + ny * 1.0),
               (tip[0] + nx * 2.6, tip[1] + ny * 2.6), (tip[0] - nx * 2.6, tip[1] - ny * 2.6)]
        p.d.polygon([((x + 0.5) * S, (y + 0.5) * S) for x, y in pts], fill=(*STRAW, 255))
        for k in (-1.6, 0.0, 1.6):
            p.line((ex + nx * k * 0.4 + ux, ey + ny * k * 0.4 + uy), (tip[0] + nx * k, tip[1] + ny * k), STRAW_D, 0.5)
        p.line((ex - nx * 1.2, ey - ny * 1.2), (ex + nx * 1.2, ey + ny * 1.2), (150, 60, 50), 0.9)
    elif head == "lamp":
        p.rect(ex - 1.5, ey - 3, 3, 4, GOLD)
        p.px(int(round(ex)), int(round(ey - 1)), FLAME)
    return p


def hand_blob(layer, x, y, skin, ol=OUTLINE):
    """Bàn tay 2x2: 3 pixel màu da + 1 pixel bóng (không viền tròn để khỏi thành 'vòng')."""
    dark = tuple(int(c * 0.62) for c in skin)
    for (dx, dy, col) in ((-1, -1, skin), (0, -1, skin), (-1, 0, skin), (0, 0, dark)):
        xx, yy = x + dx, y + dy
        if 0 <= xx < FW and 0 <= yy < FW:
            layer[yy, xx] = (*col, 255)
    return layer


# ------------------------------------------------------------------ hoạt động
def squash_rows(a, y0, y1, new_h):
    """Nén vùng hàng [y0, y1] về chiều cao new_h, giữ đáy ở y1."""
    out = empty()
    h = y1 - y0 + 1
    new_h = max(1, min(h, new_h))
    for j in range(new_h):
        sy = y0 + int(j * h / new_h)
        if j == new_h - 1:
            sy = y1
        out[y1 - new_h + 1 + j] = a[sy]
    return out


def lower_body(b: Body, drop, keep_side=True):
    """Phần chân khi ngồi/quỳ: nhìn ngang thì đùi duỗi ngang về trước + cẳng chân thả xuống;
    nhìn thẳng thì chân nén ngắn lại (đầu gối hướng về người xem)."""
    legH = b.y1 - b.hip
    legs = b.legs()
    out = empty()
    if b.fx == 0 or not keep_side:
        over(out, squash_rows(legs, b.hip, b.y1, legH + 1 - drop))
        return out
    fx = b.fx
    hip_new = b.hip + drop
    ext = max(3, int(round(legH * 0.55)))
    # đùi: 3 hàng trên cùng của chân, kéo dài về trước
    band = legs[b.hip:b.hip + 3]
    cols = np.where((band[..., 3] > 0).any(0))[0]
    if len(cols) == 0:
        return out
    c0, c1 = int(cols.min()), int(cols.max())
    w = c1 - c0 + 1
    for r in range(3):
        for j in range(w + ext):
            sx = int(j * w / (w + ext))
            src = band[r, (c0 + sx) if fx > 0 else (c1 - sx)]
            if src[3] == 0:
                src = band[1, (c0 + c1) // 2]
            tx = (c0 + j) if fx > 0 else (c1 - j)
            if 0 <= tx < FW and hip_new + r < FW:
                out[hip_new + r, tx] = src
    # cẳng chân: phần đáy của chân, đặt dưới đầu gối
    sh_h = max(2, b.y1 - (hip_new + 2))
    shin = mask_rows(legs, b.y1 - sh_h + 1, FW)
    knee_x = (c0 + w + ext - 1) if fx > 0 else (c1 - (w + ext - 1))
    cur_front = b.lx1 if fx > 0 else b.lx0
    shin = shift(shin, knee_x - cur_front, 0)
    under(out, shin)
    return out


def sit_body(b: Body, breathe=0, head_dy=0):
    legH = b.y1 - b.hip
    drop = max(2, int(round(legH * 0.45)))
    out = lower_body(b, drop)
    up = b.upper()
    if head_dy:
        head = mask_rows(up, 0, b.neck)
        body = mask_rows(up, b.neck, FW)
        up = empty()
        over(up, body)
        over(up, shift(head, 0, head_dy))
    over(out, shift(up, 0, drop + breathe))
    return out, drop


def kneel_body(b: Body, bow=0):
    legH = b.y1 - b.hip
    drop = max(2, int(round(legH * 0.6)))
    out = empty()
    legs = b.legs()
    if b.fx == 0:
        over(out, squash_rows(legs, b.hip, b.y1, legH + 1 - drop))
    else:
        # cẳng chân nằm ngang ra sau, đầu gối chạm đất
        feet = mask_rows(legs, b.y1 - 2, FW)
        over(out, shift(feet, -b.fx * 3, 0))
        over(out, squash_rows(legs, b.hip, b.y1, legH + 1 - drop))
    up = b.upper()
    head = mask_rows(up, 0, b.neck)
    body = mask_rows(up, b.neck, FW)
    u2 = empty()
    over(u2, body)
    over(u2, shift(head, b.fx * (1 if bow else 0), bow))
    over(out, shift(u2, 0, drop))
    return out, drop


def bend(b: Body, amt, dy=0):
    """Cúi người về trước amt px (đầu), giữ chân."""
    out = empty()
    over(out, b.legs())
    fx = b.fx
    up = b.upper()
    if fx == 0:
        # nhìn thẳng: cúi = đầu tụt xuống, thân nén
        k = int(round(abs(amt)))
        head = mask_rows(up, 0, b.neck)
        body = mask_rows(up, b.neck, FW)
        over(out, body)
        over(out, shift(head, 0, k if amt > 0 else -k))
        if amt < 0:  # ưỡn: thân giãn 1px
            fill_hip_gap(out, b.img, b.neck, k)
        return shift(out, 0, dy)
    over(out, shear_rows(up, b.hip, b.y0, amt, fx))
    return shift(out, 0, dy)


def act_frame(name, b: Body, i):
    t = i / COLS
    ph = 2 * math.pi * t
    s, c = math.sin(ph), math.cos(ph)
    fx = b.fx
    hx, hy = b.front_hand()
    skin = b.skin
    ol = OUTLINE
    behind = b.d == "N"

    def finish(body, prop=None, hands=()):
        out = body
        if prop is not None:
            if behind:
                tmp = prop.copy()
                over(tmp, out)
                out = tmp
            else:
                over(out, prop)
        if not behind:
            for (x, y) in hands:
                hand_blob(out, int(round(x)), int(round(y)), skin, ol)
        return out

    if name == "hammer" and getattr(b, "tool", None) is not None:
        # Dùng chính cây búa trong hình gốc: nâng ra sau qua đầu (0-5), bổ xuống phía trước (6-7), nảy (8-11).
        # rot: độ xoay theo chiều kim đồng hồ so với tư thế cầm thõng xuống.
        fwd = fx if fx else 1
        if i < 6:
            k = i / 5.0
            rot, lift, lean = -150.0 * k, 7.0 * k, -1.0 * k
        elif i < 8:
            k = (i - 5) / 2.0
            rot, lift, lean = -150.0 - 140.0 * k, 7.0 - 5.0 * k, 2.0 * k
        else:
            k = (i - 8) / 3.0
            rot, lift, lean = -290.0 + 18.0 * k, 2.0 + 1.0 * k, 2.0 - 1.5 * k
        if fx == 0:
            rot = rot * 0.55 if i < 8 else -160.0 * 0.55 * 0 + 0.0
            if i < 6:
                rot = -150.0 * (i / 5.0)
            elif i < 8:
                rot = -150.0 + 160.0 * ((i - 5) / 2.0)
            else:
                rot = 10.0 - 10.0 * ((i - 8) / 3.0)
        elif fx > 0:
            rot = -rot
        body = bend(Body(b.clean, b.d), lean)
        ys, xs = np.where(b.tool[..., 3] > 0)
        grip = (int(round(xs.mean())), int(ys.min()))
        back = -fwd if fx else 1
        hand = (grip[0] + int(round(back * lift * 0.3 + (fwd * 2 if 6 <= i <= 9 and fx else 0))),
                grip[1] - int(round(lift)) + int(round(max(0.0, lean))))
        tl = rotate_tool(b.tool, rot, grip, hand)
        if 2 <= i <= 5 and fx != 0:   # búa giơ cao ra sau đầu: vẽ sau thân
            tmp = tl.copy()
            over(tmp, body)
            hand_blob(tmp, int(hand[0]), int(hand[1]), b.skin)
            return tmp
        return finish(body, tl, [hand])

    if name in ("hammer", "chop", "hoe"):
        # 0-5 nâng lên chậm, 6-7 bổ xuống nhanh, 8-11 giữ & nảy
        if i < 6:
            k = i / 5.0
            ang = math.radians(-20 + (-130 + 20) * k * 1.0)  # giơ ra sau đầu
            lean = -1.0 * k
        elif i < 8:
            k = (i - 5) / 2.0
            ang = math.radians(-130 + (130 + (125 if name != "hoe" else 135)) * k)
            lean = 2.0 * k
        else:
            k = (i - 8) / 3.0
            ang = math.radians((125 if name != "hoe" else 135) - 20 * k)
            lean = 2.0 - 1.5 * k
        body = bend(b, lean)
        dxh = int(round(lean)) * (fx if fx else 0)
        if fx == 0:
            hxx, hyy = (b.cx1 + 1 if b.d == "S" else b.cx0 - 1), b.chest + int(round(lean))
            # nhìn thẳng: dụng cụ giơ thẳng lên-xuống bên hông
            vang = (math.radians(-10) if i < 6 else math.radians(160)) if False else ang
            p = tool_on_stick((hxx, hyy - 2), vang * 0.5 if i >= 6 else vang * 0.35, 1, 6 if name != "hoe" else 9,
                              {"hammer": "hammer", "chop": "axe", "hoe": "hoe"}[name])
            return finish(body, p.done(), [(hxx, hyy - 1)])
        hand = (hx + dxh, hy - 3 + (1 if i >= 6 else 0))
        p = tool_on_stick(hand, ang, fx, 6 if name == "hammer" else (7 if name == "chop" else 9),
                          {"hammer": "hammer", "chop": "axe", "hoe": "hoe"}[name])
        return finish(body, p.done(), [hand])

    if name == "sweep":
        sw = s * 0.55
        body = bend(b, 1.0 + 0.0 * s)
        body = shift(body, int(round(s * (1 if fx == 0 else 0))), 0)
        hand = (hx + (fx if fx else 0), hy)
        if fx == 0:
            hand = (b.cx + int(round(s * 2)), b.chest + 2)
        ang = math.radians(150) + sw if fx != 0 else math.radians(180) + sw
        p = tool_on_stick(hand, ang, fx if fx else 1, 10, "broom")
        return finish(body, p.done(), [hand])

    if name == "water":
        body = bend(b, 1.0)
        hand = (hx + (fx if fx else 1) * 1, hy)
        p = Prop()
        tilt = 0.4 + 0.15 * s
        ux = fx if fx else 1
        # bình tưới: thân 4x3 + vòi
        p.rect(hand[0] + (0 if ux > 0 else -3), hand[1] - 1, 4, 3, IRON)
        p.rect(hand[0] + (0 if ux > 0 else -3), hand[1] - 1, 4, 1, IRON_D)
        sx0 = hand[0] + (4 if ux > 0 else -4)
        p.line((sx0, hand[1]), (sx0 + ux * 2, hand[1] + int(round(1 + tilt * 2))), IRON_D)
        pl = p.done()
        # giọt nước rơi (không viền)
        for k in range(3):
            yy = hand[1] + 3 + ((i * 2 + k * 3) % 8)
            xx = sx0 + ux * 3
            if 0 <= yy < FW and 0 <= xx < FW:
                pl[yy, xx] = (*WATER, 255)
        return finish(body, pl, [hand])

    if name == "pray":
        bow = 1 if (i // 6) % 2 == 0 else 1
        body, drop = kneel_body(b, bow=1)
        if fx == 0 and not behind:
            # 2 tay chắp trước ngực
            body = shift(body, 0, 1 if i in (5, 6, 7) else 0)
            return finish(body, None, [(b.cx, b.chest + drop - 1)])
        if fx != 0:
            return finish(body, None, [(hx, hy + drop - 3)])
        return body

    if name in ("sit", "doze", "knit", "eat"):
        breathe = 1 if (i % 12) in (4, 5, 6, 7) else 0
        head_dy = 0
        if name == "doze":
            head_dy = [0, 0, 0, 1, 1, 2, 2, 2, 2, 1, 0, 0][i]
        body, drop = sit_body(b, breathe=breathe if name != "doze" else 0, head_dy=head_dy)
        if name == "sit" or name == "doze":
            return body
        if name == "knit":
            hand = (hx if fx else b.cx, b.chest + drop + 1)
            p = Prop()
            p.rect(hand[0] - 1, hand[1] + 1, 3, 2, YARN)
            k = 1 if i % 4 < 2 else -1
            p.line((hand[0] - 2, hand[1] - 1 + k), (hand[0], hand[1] + 1), IRON)
            p.line((hand[0] + 2, hand[1] - 1 - k), (hand[0], hand[1] + 1), IRON)
            return finish(body, p.done(), [(hand[0] - 1, hand[1]), (hand[0] + 1, hand[1])])
        # eat: bát ở ngực, thìa đưa lên miệng frame 4-7
        bowl = (hx if fx else b.cx, b.chest + drop + 1)
        p = Prop()
        p.rect(bowl[0] - 2, bowl[1], 4, 2, WOOD)
        p.rect(bowl[0] - 1, bowl[1] - 1, 2, 1, (238, 222, 186))
        hand2 = (bowl[0] + (fx if fx else 1), bowl[1] - (4 if 3 <= i <= 7 else 1))
        return finish(body, p.done(), [bowl, hand2])

    if name == "read":
        body = bend(b, 1.0 if i < 10 else 0.0)
        bk = (hx if fx else b.cx, b.chest + 1)
        p = Prop()
        flip = i in (8, 9)
        p.rect(bk[0] - 2, bk[1] - 1, 5, 3, BOOK)
        p.rect(bk[0] - 2 + (0 if not flip else 1), bk[1] - 1, 2 if not flip else 3, 2, PAPER)
        p.rect(bk[0] + 1, bk[1] - 1, 2, 2, PAPER)
        return finish(body, p.done(), [(bk[0] - 2, bk[1] + 1), (bk[0] + 2, bk[1] + 1)])

    if name in ("talk", "hawk", "wave"):
        nod = 1 if i in (2, 3, 8, 9) else 0
        bounce = -1 if (name == "hawk" and i in (0, 1, 6, 7)) else 0
        body = bend(b, nod, bounce)
        if name == "talk":
            g = [0, 1, 2, 2, 1, 0, 0, 0, 1, 1, 0, 0][i]
            hand = (hx + (fx if fx else 1) * g, hy - g)
            if fx == 0:
                hand = (b.cx1 + 1 + g // 2, b.chest + 1 - g)
            return finish(body, None, [hand])
        # hawk/wave: tay giơ cao vẫy qua lại
        wx = int(round(math.sin(ph * 2) * 2))
        top = b.y0 + 4
        if fx == 0:
            hand = (b.cx1 + 2 + wx, top)
        else:
            hand = (hx + fx * 1 + wx, top)
        p = None
        if name == "hawk":  # tay kia cầm quả táo/món hàng
            p = Prop()
            hx2 = (b.cx0 - 1) if fx == 0 else (hx + fx)
            p.rect(hx2 - 1, b.chest, 3, 3, (204, 60, 52))
            p.px(hx2, b.chest - 1, (80, 140, 60))
            p = p.done()
        return finish(body, p, [hand])

    if name == "stretch":
        k = [0, 1, 2, 3, 3, 3, 3, 2, 1, 0, 0, 0][i]
        out = empty()
        over(out, b.legs())
        up = b.upper()
        if k >= 2:
            fill_hip_gap(out, b.img, b.hip, 1)
            up = shift(up, 0, -1)
        over(out, up)
        hands = []
        if k > 0:
            hy2 = b.y0 - k + 1
            if fx == 0:
                hands = [(b.cx0 + 1, hy2), (b.cx1 - 1, hy2)]
            else:
                hands = [(hx + fx, hy2)]
        return finish(out, None, hands)

    if name == "play":
        # nhảy lò cò: nén - bật - bay - tiếp đất
        seq = [0, 0, -1, -3, -5, -6, -5, -3, -1, 0, 0, 0]
        dy = seq[i]
        if i in (0, 1, 10):
            out = squash(b.img, b, 0.9)
        elif i in (4, 5, 6):
            out = squash(b.img, b, 1.05)
        else:
            out = b.img.copy()
        out = shift(out, 0, dy)
        hands = []
        if i in (4, 5, 6):
            hands = [(b.cx0, b.y0 + 3 + dy), (b.cx1, b.y0 + 3 + dy)] if fx == 0 else [(hx + fx, b.y0 + 3 + dy)]
        return finish(out, None, hands)

    if name == "draw_water":
        # kéo dây gầu: 2 tay luân phiên lên xuống, thân ngả nhẹ
        lean = 1.0 if i % 6 < 3 else 0.0
        body = bend(b, lean)
        up1 = [0, 2, 4, 4, 2, 0, 0, 2, 4, 4, 2, 0][i]
        if fx == 0:
            hands = [(b.cx - 1, b.chest - up1), (b.cx + 1, b.chest - 4 + up1)]
        else:
            hands = [(hx, hy - up1), (hx + fx, hy - 4 + up1)]
        p = Prop()
        rx = hands[0][0]
        p.line((rx, b.y0 - 2), (rx, b.chest + 4), (200, 180, 140))
        return finish(body, p.layer, hands)

    if name == "lamp":
        k = [0, 1, 2, 3, 4, 4, 4, 4, 3, 2, 1, 0][i]
        body = bend(b, -1 if k >= 3 else 0)
        hand = (hx if fx else b.cx1 + 1, hy - 2 - k)
        ang = math.radians(15 + 4 * k)
        p = tool_on_stick(hand, ang, fx if fx else 1, 9, "lamp")
        pl = p.done()
        if k >= 4 and i % 2 == 0:
            ex = hand[0] + int(round(math.sin(ang) * 9 * (fx if fx else 1)))
            ey = hand[1] - int(round(math.cos(ang) * 9)) - 3
            if 0 <= ex < FW and 0 <= ey < FW:
                pl[ey, ex] = (*FLAME, 255)
        return finish(body, pl, [hand])

    if name == "lift":
        # cúi nhặt thùng (0-4), nâng lên ngực (5-8), đặt xuống (9-11)
        h = [0, 0, 0, 1, 2, 4, 5, 5, 5, 4, 2, 0][i]
        bendv = [1, 2, 3, 3, 2, 1, 0, 0, 0, 1, 2, 2][i]
        body = bend(b, bendv)
        cx = hx + (fx * 3 if fx else 0) if fx else b.cx
        cy = b.y1 - 3 - h
        p = Prop()
        p.rect(cx - 3, cy - 2, 6, 5, CRATE)
        p.line((cx - 3, cy - 2), (cx + 2, cy + 2), CRATE_D)
        p.rect(cx - 3, cy - 2, 6, 1, CRATE_D)
        hands = [(cx - 3, cy), (cx + 2, cy)] if fx == 0 else [(cx - fx * 3, cy)]
        return finish(body, p.done(), hands)

    if name == "stir":
        body = bend(b, 1.0)
        pot = (hx + (fx * 2 if fx else 0), b.y1 - 2) if fx else (b.cx, b.y1 - 1)
        p = Prop()
        p.rect(pot[0] - 3, pot[1] - 3, 7, 4, (60, 58, 66))
        p.rect(pot[0] - 2, pot[1] - 4, 5, 1, (196, 160, 96))
        ax = int(round(math.cos(ph) * 2))
        p.line((pot[0] + ax, pot[1] - 4), (pot[0] + ax + (fx if fx else 1), pot[1] - 9), WOOD)
        hand = (pot[0] + ax + (fx if fx else 1), pot[1] - 9)
        pl = p.done()
        if i % 4 == 0:  # hơi nước
            yy = pot[1] - 7 - (i // 4)
            if 0 <= yy < FW:
                pl[yy, pot[0] - 1] = (230, 230, 236, 200)
        return finish(body, pl, [hand])

    return b.img.copy()


# Nhân vật vốn cầm sẵn đồ sắt trong tay ở hình gốc (Garan cầm búa): khi làm việc khác thì cất đi,
# khi rèn thì dùng búa vẽ theo động tác — tránh "hai cái búa".
HELD_TOOL = {"garan"}


def remove_held_tool(a):
    """Gỡ cụm pixel xám kim loại ở nửa dưới (đồ cầm tay), vá lỗ bằng màu bên cạnh trong cùng hàng."""
    b = a.copy()
    bb = bbox(a)
    if bb is None:
        return b
    y0, y1, _, _ = bb
    mid = y0 + (y1 - y0) // 2
    grey = np.zeros((FW, FW), bool)
    for y in range(mid, FW):
        for x in range(FW):
            r, g, bl, al = a[y, x]
            if al == 0:
                continue
            h, sat, v = colorsys.rgb_to_hsv(r / 255, g / 255, bl / 255)
            if sat < 0.13 and 0.3 < v < 0.8:
                grey[y, x] = True
    # chỉ giữ cụm xám lớn nhất (đầu búa), bỏ đốm lẻ
    seen = np.zeros_like(grey)
    best = []
    for sy, sx in zip(*np.where(grey)):
        if seen[sy, sx]:
            continue
        comp, st = [], [(sy, sx)]
        seen[sy, sx] = True
        while st:
            cy, cx_ = st.pop()
            comp.append((cy, cx_))
            for ny, nx in ((cy + 1, cx_), (cy - 1, cx_), (cy, cx_ + 1), (cy, cx_ - 1)):
                if 0 <= ny < FW and 0 <= nx < FW and grey[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    st.append((ny, nx))
        if len(comp) > len(best):
            best = comp
    grey[:] = False
    for cy, cx_ in best:
        grey[cy, cx_] = True
    # nới 1px để lấy cả viền của búa
    ring = grey.copy()
    ring[1:] |= grey[:-1]
    ring[:-1] |= grey[1:]
    ring[:, 1:] |= grey[:, :-1]
    ring[:, :-1] |= grey[:, 1:]
    dark = a[..., :3].astype(int).sum(-1) < 150
    tool = grey | (ring & dark & (a[..., 3] > 0))
    if tool.sum() < 6:
        return b, None
    tool_layer = empty()
    tool_layer[tool] = a[tool]
    for y in range(FW):
        xs = np.where(tool[y])[0]
        if len(xs) == 0:
            continue
        body = np.where((a[y, :, 3] > 0) & ~tool[y])[0]
        for x in xs:
            left = body[body < x]
            right = body[body > x]
            if len(left) and len(right):
                b[y, x] = a[y, left.max()]
            else:
                b[y, x] = 0
    return b, tool_layer


def rotate_tool(tool_layer, ang_deg, pivot_xy, dest_xy):
    """Xoay đồ vật gốc (giữ nguyên pixel art) quanh điểm cầm rồi đặt điểm cầm vào dest."""
    ys, xs = np.where(tool_layer[..., 3] > 0)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    crop = Image.fromarray(tool_layer[y0:y1 + 1, x0:x1 + 1])
    pad = 24
    big = Image.new("RGBA", (pad * 2, pad * 2), (0, 0, 0, 0))
    px, py = pivot_xy[0] - x0, pivot_xy[1] - y0
    big.paste(crop, (pad - px, pad - py))
    rot = big.rotate(-ang_deg, resample=Image.NEAREST, center=(pad, pad))
    out = empty()
    r = np.array(rot)
    dx, dy = int(dest_xy[0]) - pad, int(dest_xy[1]) - pad
    for yy in range(pad * 2):
        for xx in range(pad * 2):
            if r[yy, xx, 3] > 0:
                tx, ty = xx + dx, yy + dy
                if 0 <= tx < FW and 0 <= ty < FW:
                    out[ty, tx] = r[yy, xx]
    return out


# ------------------------------------------------------------------ dựng sheet
def build(id_, preview=False):
    path = os.path.join(A8, id_ + ".png")
    sheet = np.array(Image.open(path).convert("RGBA"))
    bodies = []
    for d, dn in enumerate(DIRS):
        base = cell(sheet, 0, d)
        if bbox(base) is None:
            bodies.append(None)
            continue
        bodies.append(Body(base, dn, 0.42 if id_ in QUAD else 0.30))
    # 1) đi bộ: ghi đè hàng 8-15
    for d in range(8):
        b = bodies[d]
        if b is None:
            continue
        for i in range(COLS):
            fr = move_frame(id_, b, i, False)
            sheet[(8 + d) * FW:(9 + d) * FW, i * FW:(i + 1) * FW] = fr
    Image.fromarray(sheet).save(path)
    # 2) sheet mở rộng: chạy + hoạt động
    acts = ACTIVITIES if id_ in SCHEDULED else []
    rows = 8 + len(acts) * 4
    ext = np.zeros((rows * FW, COLS * FW, 4), np.uint8)
    for d in range(8):
        b = bodies[d]
        if b is None:
            continue
        for i in range(COLS):
            ext[d * FW:(d + 1) * FW, i * FW:(i + 1) * FW] = move_frame(id_, b, i, True)
    dir_idx = {dn: k for k, dn in enumerate(DIRS)}
    if bodies[0] is not None:
        CUR_OL[0] = bodies[0].ol
    act_bodies = bodies
    if id_ in HELD_TOOL:
        act_bodies = []
        for bd in bodies:
            if bd is None:
                act_bodies.append(None)
                continue
            clean, tool = remove_held_tool(bd.img)
            nb = Body(bd.img, bd.d)          # các việc khác: vẫn cầm búa gốc trong tay
            nb.clean = clean
            nb.tool = tool
            act_bodies.append(nb)
    for a_i, name in enumerate(acts):
        for k, dn in enumerate(ACT_DIRS):
            b = act_bodies[dir_idx[dn]]
            if b is None:
                continue
            r = 8 + a_i * 4 + k
            for i in range(COLS):
                ext[r * FW:(r + 1) * FW, i * FW:(i + 1) * FW] = act_frame(name, b, i)
    os.makedirs(EXT, exist_ok=True)
    Image.fromarray(ext).save(os.path.join(EXT, id_ + ".png"))
    if preview:
        os.makedirs("/tmp/motion_preview", exist_ok=True)
        Image.fromarray(ext).save("/tmp/motion_preview/%s_ext.png" % id_)
    return rows


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    preview = "--preview" in sys.argv
    ids = args or sorted(f[:-4] for f in os.listdir(A8) if f.endswith(".png"))
    for id_ in ids:
        rows = build(id_, preview)
        print("%-10s ext rows=%d" % (id_, rows))


if __name__ == "__main__":
    main()
