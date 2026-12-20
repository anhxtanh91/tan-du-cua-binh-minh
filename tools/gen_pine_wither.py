"""Cây thông khô héo cho rừng Dawnlight sau khi lấy Đá Tâm Dương (v1.04f/g).

Từ assets/hd2d/octo/pine_{0..3}.png tạo:
  pine_N_gold.png   - lá ngả vàng (ngày thứ 4)
  pine_N_sparse.png - lá rụng gần hết: cành rủ, nhánh con, chùm lá khô lác đác (ngày thứ 5)
  pine_N_bare.png   - chỉ còn thân vỏ nứt và cành trơ (từ ngày thứ 6)
Người dùng (v1.04g): "vẽ lại chi tiết, sống động và chân thực hơn" -> thân có vỏ 3 sắc độ + vân dọc + mắt gỗ,
cành mọc theo tầng (trái, phải, cành chĩa ra trước), rủ xuống ở đầu, nhánh con xương cá, chùm lá khô hình quạt.
"""
import math, random
from PIL import Image

DIR = "assets/hd2d/octo/"
GOLD = [(78, 46, 16), (150, 96, 26), (204, 146, 40), (234, 186, 66), (250, 222, 116)]
# vỏ cây: viền tối, tối, vừa, sáng, rất sáng
BARK = [(30, 21, 16), (58, 40, 29), (86, 61, 43), (116, 86, 60), (146, 112, 80)]
TWIG = [(44, 31, 23), (74, 53, 38), (100, 74, 52)]
# lá kim khô: nâu đỏ tối -> cam gỉ -> vàng nắng
NEEDLE = [(70, 34, 14), (120, 58, 20), (170, 88, 28), (208, 124, 42), (236, 170, 70)]


def lum(c):
    return (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255.0


def gold_of(c):
    l = min(0.999, max(0.0, (lum(c) - 0.04) / 0.48))
    return GOLD[int(l * len(GOLD))]


def is_needle(c):
    return c[3] > 0 and c[1] >= c[0] - 4


class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.px = self.im.load()
        self.z = {}  # độ sâu: cái vẽ sau có z cao hơn mới đè

    def put(self, x, y, c, z=0):
        x = int(round(x)); y = int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            if self.z.get((x, y), -99) <= z:
                self.px[x, y] = tuple(c) + (255,)
                self.z[(x, y)] = z

    def empty(self, x, y):
        x = int(round(x)); y = int(round(y))
        return 0 <= x < self.w and 0 <= y < self.h and self.px[x, y][3] == 0


def trunk_info(im):
    w, h = im.size
    px = im.load()
    xs = []
    y0 = int(h * 0.86)
    for y in range(y0, h):
        for x in range(w):
            c = px[x, y]
            if c[3] > 0 and c[0] > c[1] + 6:
                xs.append(x)
    if not xs:
        return w / 2.0, 4, y0
    return (min(xs) + max(xs)) / 2.0, max(4, max(xs) - min(xs) + 1), y0


def canopy_rows(im):
    w, h = im.size
    px = im.load()
    rows = {}
    for y in range(h):
        xs = [x for x in range(w) if is_needle(px[x, y])]
        if xs:
            rows[y] = (min(xs), max(xs))
    return rows


def draw_trunk(cv, cx, tw, top, h, rnd):
    streak = [rnd.random() for _ in range(64)]
    for y in range(top, h):
        f = (y - top) / max(1.0, h - top)
        half = max(0.7, tw * 0.5 * (0.18 + 0.82 * f ** 0.8))
        for x in range(int(cx - half - 2), int(cx + half + 3)):
            d = (x - cx) / max(0.6, half)
            if abs(d) <= 1.0:
                # sáng bên trái (hướng nắng), tối bên phải, vân dọc
                s = 2.6 - d * 1.5
                s += (streak[(x * 7) % 64] - 0.5) * 0.9
                if (y + x * 3) % 9 == 0:
                    s -= 0.8
                k = int(max(1, min(4, round(s))))
                cv.put(x, y, BARK[k], 5)
            elif abs(d) <= 1.0 + 1.2 / max(0.6, half):
                cv.put(x, y, BARK[0], 4)
    # mắt gỗ chỗ cành gãy
    for _ in range(int((h - top) / 40)):
        ky = rnd.randint(top + 20, h - 20)
        f = (ky - top) / max(1.0, h - top)
        half = tw * 0.5 * (0.18 + 0.82 * f ** 0.8)
        kx = cx + rnd.uniform(-half * 0.4, half * 0.4)
        cv.put(kx, ky, BARK[0], 6)
        cv.put(kx + 1, ky, BARK[1], 6)
        cv.put(kx, ky - 1, BARK[3], 6)


def branch_path(cx, y, side, reach, rnd):
    """Điểm dọc cành: mọc chếch lên khỏi thân rồi rủ xuống ở đầu cành (cành thông già)."""
    pts = []
    n = max(3, int(reach))
    lift = rnd.uniform(0.25, 0.45)
    droop = rnd.uniform(2.0, 4.0) * (reach / 22.0 + 0.4)
    for i in range(n + 1):
        t = i / n
        x = cx + side * i
        yy = y - lift * i * (1.0 - t) + droop * t * t + math.sin(i * 0.7 + y) * 0.35
        pts.append((x, yy, t))
    return pts


def draw_branch(cv, pts, side, rnd, tufts, tuft_p, z0=3):
    for (x, y, t) in pts:
        th = 2 if t < 0.35 else 1
        cv.put(x, y, BARK[3] if t < 0.5 else TWIG[2], z0)
        cv.put(x, y + 1, BARK[1] if th == 2 else TWIG[0], z0 - 1)
        if th == 2:
            cv.put(x, y - 1, BARK[2], z0)
    # nhánh con kiểu xương cá, dài dần ra phía giữa cành rồi ngắn lại ở đầu
    for idx in range(2, len(pts) - 1, 2):
        x, y, t = pts[idx]
        ln = int(1 + 4 * math.sin(math.pi * min(1.0, t * 1.1)))
        for up in (-1, 1):
            if rnd.random() < 0.25:
                continue
            for j in range(1, ln + 1):
                tx = x + side * j * 0.7
                ty = y + up * j * 0.8 + (j * j * 0.08 if up > 0 else 0)
                cv.put(tx, ty, TWIG[1] if j < ln else TWIG[0], z0 - 1)
            if tufts and rnd.random() < tuft_p:
                tufts.append((x + side * ln * 0.7, y + up * ln * 0.8, side))


def draw_tuft(cv, x, y, side, rnd):
    """Chùm lá kim khô hình quạt, rủ xuống; sáng phía trên-trái."""
    n = rnd.randint(4, 7)
    base_l = rnd.randint(2, 4)
    for k in range(n):
        a = math.radians(rnd.uniform(35, 150))   # hướng xuống/ngang
        ln = base_l + rnd.randint(0, 2)
        for j in range(1, ln + 1):
            px = x + math.cos(a) * j * side * 0.9
            py = y + math.sin(a) * j * 0.8
            shade = 2 + (1 if math.sin(a) < 0.6 else 0) - (1 if j == ln else 0) + (1 if rnd.random() < 0.2 else 0)
            cv.put(px, py, NEEDLE[max(0, min(4, shade))], 8)
    cv.put(x, y, NEEDLE[4], 9)


def withered(im, seed, tuft_p):
    rnd = random.Random(seed)
    w, h = im.size
    cv = Canvas(w, h)
    cx, tw, ty0 = trunk_info(im)
    rows = canopy_rows(im)
    top = min(rows) if rows else 0
    bot = max(rows) if rows else h
    draw_trunk(cv, cx, tw, top + 1, h, rnd)
    # giữ phần gốc thân của ảnh gốc ở dưới tán cho khớp với ảnh xanh
    src = im.load()
    for y in range(ty0, h):
        for x in range(w):
            c = src[x, y]
            if c[3] > 0 and not is_needle(c):
                cv.put(x, y, c[:3], 7)
    tufts = []
    y = top + 4
    side = 1 if rnd.random() < 0.5 else -1
    while y < bot - 1:
        lo, hi = rows.get(y, (cx - 2, cx + 2))
        for sd in (side, -side) if rnd.random() < 0.75 else (side,):
            reach = ((hi - cx) if sd > 0 else (cx - lo)) * rnd.uniform(0.8, 1.0)
            if reach < 2:
                continue
            pts = branch_path(cx + sd * tw * 0.2, y + rnd.uniform(-1, 1), sd, reach, rnd)
            draw_branch(cv, pts, sd, rnd, tufts, tuft_p)
        # cành chĩa về phía trước: ngắn, thấy gần như từ đầu cành
        if rnd.random() < 0.55:
            fy = y + 2
            for j in range(rnd.randint(2, 4)):
                cv.put(cx + rnd.choice([-1, 0, 1]), fy + j, TWIG[0], 6)
            cv.put(cx, fy, BARK[3], 6)
            if rnd.random() < tuft_p * 1.5:
                tufts.append((cx + rnd.uniform(-2, 2), fy + 3, rnd.choice([-1, 1])))
        y += rnd.randint(4, 7)
        side = -side
    for (x, yy, sd) in tufts:
        draw_tuft(cv, x, yy, sd, rnd)
    # vài lá kim rơi lơ lửng quanh tán
    if tuft_p > 0.05:
        for _ in range(int(w * h / 900)):
            xx = rnd.uniform(cx - (hi - cx), cx + (hi - cx)); yy = rnd.uniform(top + 10, h * 0.95)
            if cv.empty(xx, yy):
                cv.put(xx, yy, NEEDLE[rnd.randint(1, 3)], 1)
    return cv.im


def gold(im):
    out = im.copy()
    px = out.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            c = px[x, y]
            if is_needle(c):
                px[x, y] = gold_of(c) + (c[3],)
    return out


for i in range(4):
    im = Image.open(DIR + "pine_%d.png" % i).convert("RGBA")
    gold(im).save(DIR + "pine_%d_gold.png" % i)
    withered(im, 100 + i, 0.32).save(DIR + "pine_%d_sparse.png" % i)
    withered(im, 100 + i, 0.0).save(DIR + "pine_%d_bare.png" % i)
    print("pine", i, "ok")
