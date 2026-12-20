"""Cây thông khô héo cho rừng Dawnlight sau khi lấy Đá Tâm Dương (v1.04f).

Từ assets/hd2d/octo/pine_{0..3}.png tạo:
  pine_N_gold.png   - lá ngả vàng (ngày thứ 4)
  pine_N_sparse.png - lá rụng gần hết, lộ cành (ngày thứ 5)
  pine_N_bare.png   - chỉ còn thân và cành trơ (từ ngày thứ 6)
"""
import math, random
from PIL import Image

DIR = "assets/hd2d/octo/"
GOLD = [(78, 46, 16), (150, 96, 26), (204, 146, 40), (234, 186, 66), (250, 222, 116)]
OUT_DARK = (34, 24, 18)
BR = (86, 62, 44)
BR_HI = (128, 96, 66)


def lum(c):
    return (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255.0


def gold_of(c):
    l = min(0.999, max(0.0, (lum(c) - 0.08) / 0.62))
    return GOLD[int(l * len(GOLD))]


def is_needle(c):
    return c[3] > 0 and c[1] >= c[0] - 4


def trunk_info(im):
    w, h = im.size
    px = im.load()
    # thân: các điểm ảnh nâu ở 12% chiều cao dưới cùng
    xs = []
    y0 = int(h * 0.86)
    for y in range(y0, h):
        for x in range(w):
            c = px[x, y]
            if c[3] > 0 and c[0] > c[1] + 6:
                xs.append(x)
    if not xs:
        return w // 2, 3, h
    cx = (min(xs) + max(xs)) / 2.0
    tw = max(3, (max(xs) - min(xs) + 1))
    return cx, tw, y0


def canopy_rows(im):
    w, h = im.size
    px = im.load()
    rows = {}
    for y in range(h):
        xs = [x for x in range(w) if is_needle(px[x, y])]
        if xs:
            rows[y] = (min(xs), max(xs))
    return rows


def put(px, w, h, x, y, c):
    x = int(round(x)); y = int(round(y))
    if 0 <= x < w and 0 <= y < h:
        px[x, y] = c + (255,)


def bare(im, seed):
    rnd = random.Random(seed)
    w, h = im.size
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = out.load()
    src = im.load()
    cx, tw, ty0 = trunk_info(im)
    rows = canopy_rows(im)
    top = min(rows) if rows else 0
    bot = max(rows) if rows else h
    # thân thuôn dần lên ngọn
    for y in range(top + 2, h):
        f = (y - top) / max(1.0, (h - top))
        half = max(0.6, tw * 0.5 * (0.25 + 0.75 * f))
        for x in range(int(cx - half - 1), int(cx + half + 2)):
            d = x - cx
            if abs(d) <= half:
                col = BR_HI if d < -half * 0.3 else (BR if d < half * 0.5 else (60, 42, 30))
                put(px, w, h, x, y, col)
            elif abs(d) <= half + 1:
                put(px, w, h, x, y, OUT_DARK)
    # giữ nguyên gốc thân gốc ở dưới tán
    for y in range(ty0, h):
        for x in range(w):
            c = src[x, y]
            if c[3] > 0 and not is_needle(c):
                px[x, y] = c
    # cành: xen kẽ hai bên, rủ nhẹ xuống ở đầu cành, có nhánh con
    y = top + 5
    side = 1
    while y < bot - 2:
        lo, hi = rows.get(y, (cx - 2, cx + 2))
        reach = (hi - cx) if side > 0 else (cx - lo)
        reach *= rnd.uniform(0.75, 0.95)
        n = int(reach)
        for i in range(n):
            t = i / max(1, n)
            bx = cx + side * (tw * 0.3 + i)
            by = y - 0.35 * i * (1.0 - t) + 2.2 * t * t
            put(px, w, h, bx, by, BR_HI if t < 0.5 else BR)
            put(px, w, h, bx, by + 1, OUT_DARK)
            if t < 0.35:
                put(px, w, h, bx, by - 1, BR)
            # nhánh con
            if i > 3 and i % rnd.choice([4, 5]) == 0:
                for j in range(1, rnd.randint(2, 4)):
                    put(px, w, h, bx + side * j * 0.6, by - j, BR)
                    put(px, w, h, bx + side * j * 0.6 + side, by - j + 1, OUT_DARK)
        y += rnd.randint(5, 7)
        side = -side
    return out


def gold(im):
    out = im.copy()
    px = out.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            c = px[x, y]
            if is_needle(c):
                g = gold_of(c)
                px[x, y] = g + (c[3],)
    return out


def sparse(im, seed):
    rnd = random.Random(seed + 7)
    base = bare(im, seed)
    g = gold(im)
    gp = g.load()
    bp = base.load()
    w, h = im.size
    # giữ lại vài chùm lá vàng nhỏ (bỏ màu tối nhất), phần còn lại đã rụng
    cells = {}
    kept = set()
    for y in range(h):
        for x in range(w):
            c = gp[x, y]
            if c[3] == 0 or not (c[0] > c[2] + 20):
                continue
            if c[:3] == GOLD[0]:
                c = GOLD[1] + (255,)   # phía khuất nắng: vẫn thấy lá còn sót
            k = (x // 4, y // 4)
            if k not in cells:
                cells[k] = rnd.random() < 0.22
            if cells[k]:
                bp[x, y] = c
                kept.add((x, y))
    for (x, y) in list(kept):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if 0 <= q[0] < w and 0 <= q[1] < h and q not in kept and bp[q][3] == 0:
                bp[q] = GOLD[0] + (255,)
    return base


for i in range(4):
    im = Image.open(DIR + "pine_%d.png" % i).convert("RGBA")
    gold(im).save(DIR + "pine_%d_gold.png" % i)
    sparse(im, i).save(DIR + "pine_%d_sparse.png" % i)
    bare(im, i).save(DIR + "pine_%d_bare.png" % i)
    print("pine", i, "ok")
