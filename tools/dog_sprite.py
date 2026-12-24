"""Chó: theo ảnh mẫu của chủ dự án: lưng nâu, tai cụp nâu đỏ, mặt, ngực và chân trắng, đuôi vểnh chót trắng.

Nhìn ngang: thân là đa giác, chân là hai, ba đốt nối khớp, mỗi điểm ảnh lấy theo phần hình phủ quá nửa ô.
Đầu và hai góc nhìn trước, sau là lưới chữ vẽ tay. Toạ độ: x từ trái, y từ mặt đất lên.
"""
import math
from PIL import Image, ImageDraw

CELL = (42, 28)
SS = 8


def grid(text):
    return text.strip("\n").split("\n")


# chữ màu: xem gen_animals.py (a sáng, b chính, c bóng, d mảng sẫm, e sẫm nhất, p trắng, q trắng trong bóng, k mắt mũi, t lưỡi)
HEAD_E = grid("""
...aaaaa....
..baaaabp...
.ddbbbbbpp..
dddbbbbkpp..
dddbbbbkpppk
dddbbbpppppk
ddddbppppppp
.dddbpppppq.
..ddppppq...
""")
HEAD_E_BARK = grid("""
...aaaaa....
..baaaabp.kk
.ddbbbbkpppk
dddbbbbkpppp
dddbbbppppk.
dddbbpppkt..
ddddbpppttt.
.dddbppppp..
..ddpppqq...
""")
HEAD_E_SHUT = HEAD_E[:3] + grid("""
dddbbbbbpp..
dddbbbkkpppk
""") + HEAD_E[5:]
HEAD_S = grid("""
...aapaa...
..abbpbba..
.dbbbpbbbd.
ddbbbpbbbdd
ddbkbpbkbdd
ddbkpppkbdd
ddbppkppbdd
.d.ppkpp.d.
...qpppq...
""")
HEAD_S_PANT = HEAD_S[:-2] + grid("""
.d.pkkkp.d.
...qpttq...
....qtt....
""")
HEAD_S_SHUT = HEAD_S[:4] + grid("""
ddbbbpbbbdd
ddkkpppkkdd
""") + HEAD_S[6:]
HEAD_N = grid("""
...aaaaa...
..abbbbba..
.dbbbbbbbd.
ddbbbbbbbdd
ddbbbbbbbdd
ddbbbbbbbdd
ddcbbbbbcdd
.d.cbbbc.d.
""")
CHEST_S = grid("""
..bpppppb..
.bbpppppbb.
.bppppppbc.
.bbpppppbc.
.bbpppppbc.
..bqpppqc..
""")
BACK_N = grid("""
...baaab...
..bbbbbbb..
.abbbbbbbc.
.bbbbbbbbc.
.bbbbbbbbc.
.bbbcbcbbc.
..pppcppq..
""")
SIT_S = grid("""
...bbpppbb...
..bbpppppbb..
..bppppppbb..
..bpppppppb..
.bbpppppppbc.
.bbppppqppbc.
bbbppqqqppbcc
bbcppqcqppcbc
bbcppqcqppcbc
bbcppqcqppcbc
.ppppqcqpppp.
""")
SIT_N = grid("""
....baaab....
...bbbbbbb...
..abbbbbbbc..
..bbbbbbbbc..
..bbbbbbbbc..
.abbbbbbbbbc.
.bbbbbbbbbbc.
abbcbbbbbcbbc
bbbcbbbbbcbbc
bbbccbbbccbbc
.pppcbbbcppq.
""")
DOWN_S = grid("""
...bbbbbbb...
..bbpppppbb..
.abpppppppbc.
bbbpppppppbcc
bbcbpppppbcbc
.pppqpppqppp.
""")


def cells(draw):
    """Tập ô mà hình phủ từ nửa ô trở lên."""
    w, h = CELL
    im = Image.new("L", (w * SS, h * SS))
    draw(ImageDraw.Draw(im), lambda p: (p[0] * SS, (h - p[1]) * SS))
    im = im.resize((w, h), Image.BOX)
    px = im.load()
    return {(x, h - 1 - y) for y in range(h) for x in range(w) if px[x, y] >= 128}


def poly(pts):
    """Đa giác bo tròn (Catmull-Rom kín)."""
    out, n = [], len(pts)
    for i in range(n):
        p0, p1, p2, p3 = (pts[(i + k - 1) % n] for k in range(4))
        for s in range(6):
            t = s / 6
            out.append(tuple(0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in (0, 1)))
    return cells(lambda d, m: d.polygon([m(p) for p in out], fill=255))


def limb(pts, widths):
    """Các đốt chân thuôn dần qua các khớp."""
    def f(d, m):
        for (a, b, wa, wb) in zip(pts, pts[1:], widths, widths[1:]):
            L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
            nx, ny = -(b[1] - a[1]) / L / 2, (b[0] - a[0]) / L / 2
            d.polygon([m((a[0] + nx * wa, a[1] + ny * wa)), m((b[0] + nx * wb, b[1] + ny * wb)), m((b[0] - nx * wb, b[1] - ny * wb)), m((a[0] - nx * wa, a[1] - ny * wa))], fill=255)
        for p, w in zip(pts, widths):
            x, y = m(p)
            r = w / 2 * SS
            d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return cells(f)


def joint(a, b, l1, l2, side):
    """Khớp giữa của hai đốt dài l1, l2 nối a với b, gập về phía side (+1 trước, -1 sau)."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = min(math.hypot(dx, dy), l1 + l2 - 0.01) or 1
    k = (l1 * l1 - l2 * l2 + L * L) / (2 * L)
    h = math.sqrt(max(0, l1 * l1 - k * k))
    ux, uy = dx / math.hypot(dx, dy), dy / math.hypot(dx, dy)
    return (a[0] + ux * k - uy * h * side, a[1] + uy * k + ux * h * side)


def paint(c, area, tone, seam=None):
    """Tô vùng; seam: viền ngăn trên những điểm đã vẽ nằm sát vùng này."""
    if seam:
        for (x, y) in area:
            for q in ((x - 1, y), (x + 1, y)):
                if q in c.px and q not in area:
                    c.px[q] = c.pal[seam]
    for (x, y) in area:
        c.dot(x, y, tone(x, y))


def foreleg(c, sh, paw, far):
    wrist = (paw[0] - 0.3, paw[1] + 2.4)
    el = joint(sh, wrist, 3.9, 3.7, -1)
    leg(c, [sh, el, wrist, (paw[0], paw[1] + 1), (paw[0] + 1.2, paw[1] + 0.8)], [3.8, 3.0, 2.3, 2.1, 1.7], far, 99)


def hindleg(c, hip, paw, far):
    hock = (paw[0] - 0.7, paw[1] + 4.2)
    st = joint(hip, hock, 3.7, 3.5, 1)
    leg(c, [hip, st, hock, (paw[0], paw[1] + 1), (paw[0] + 1.2, paw[1] + 0.8)], [5.4, 4.0, 2.3, 2.1, 1.7], far, hip[1] - 2.6)


def leg(c, pts, widths, far, white):
    """white: từ độ cao này trở xuống là lông trắng, mép chéo như viền lông thật."""
    a = limb(pts, widths)

    def tone(x, y):
        if far:
            return "q"
        if y > white + (x - pts[0][0]) * 0.45:
            return "b"
        return "p"
    if far:
        c.far = getattr(c, "far", set()) | a
    else:                      # nét sẫm tách chân gần khỏi chân xa
        for (x, y) in a:
            for q in ((x + 1, y), (x - 1, y)):
                if q in getattr(c, "far", ()) and q not in a and y < 6.5:
                    c.px[q] = (43, 20, 24)
    paint(c, a, tone)


def tail(c, root, pts):
    """Đuôi vểnh cong, nửa ngoài trắng."""
    a = limb([root] + pts, [3.0, 3.0, 2.8, 1.8][:len(pts) + 1])
    turn = pts[0]
    paint(c, a, lambda x, y: "b" if math.dist((x, y), root) < math.dist(turn, root) + 0.6 else "p")


def torso(c, pts, white):
    """white(x, y): mảng ngực trắng. Lưng bắt nắng, bụng trong bóng."""
    a = poly(pts)
    top, low = {}, {}
    for (x, y) in a:
        top[x], low[x] = max(top.get(x, -9), y), min(low.get(x, 99), y)

    def tone(x, y):
        if white(x, y):
            return "p"
        return "a" if y == top[x] else "c" if y - low[x] < 1.5 else "b"
    paint(c, a, tone)


WALK = [(2.8, 0), (1.0, 0), (-1.0, 0), (-2.8, 0.3), (-1.2, 1.8), (1.6, 1.4)]
RUN_HIND = [(6.0, 0.5), (1.5, 0), (-4.4, 0.8), (1.0, 2.8)]
RUN_FORE = [(-2.6, 2.4), (5.4, 1.8), (2.4, 0), (-3.8, 0.4)]
TAIL_UP = [(-4.0, 1.6), (-4.6, 5.0), (-2.4, 7.0)]


def side(c, pose, t):
    X = 2                      # lề trái

    def at(pts, dx=0, dy=0):
        return [(x + X + dx, y + dy) for x, y in pts]
    if pose == "sit":
        wag = (0, 1.2, 2.4, 1.2)[t % 4]
        tail(c, (11 + X, 1.8), at([(7.5, 1.4), (4.8, 1.6 + wag * 0.6), (3.2, 3 + wag)]))
        foreleg(c, (22.4 + X, 8.6), (23.4 + X, 0), True)
        torso(c, at([(10, 1), (9, 4), (10.8, 8), (14.5, 11.5), (18, 15), (22.5, 15.5), (24.6, 12), (23.6, 8), (20.6, 5.2), (18, 1.5), (14, 0.2)]), lambda x, y: x - X > 18.4 + (y - 8) * 0.35 and y > 4)
        foreleg(c, (21 + X, 8.8), (21 + X, 0), False)
        paint(c, limb(at([(12.6, 4), (16, 4.2), (14.4, 1.1), (18, 1)]), [6.6, 4.6, 2.2, 1.9]), lambda x, y: "p" if y < 2 and x - X > 13 else "b", "c")
        c.put(HEAD_E, 18 + X, 12 + (t % 4 == 2), "c")
        return
    if pose in ("sleep", "lie"):
        asleep = pose == "sleep"
        br = 0.7 if asleep and t % 2 else 0
        tail(c, (8 + X, 2), at([(5.5, 1.2), (3.2, 1.2), (1.2, 1.8)]))
        torso(c, at([(8, 0.2), (6.8, 3.5), (9, 6.8 + br), (14, 7.8 + br), (19, 7.6 + br), (23, 9 if not asleep else 7), (25.4, 6.5 if not asleep else 5), (24.6, 2), (20, 0.2)]), lambda x, y: x - X > 21)
        paint(c, limb(at([(11, 3.6), (15, 3.4), (12.4, 1), (16.4, 0.9)]), [6.4, 4.2, 2.2, 1.9]), lambda x, y: "p" if y < 2 and x - X > 12 else "b", "c")
        paint(c, limb(at([(21.6, 3), (21, 1.1), (28, 1)]), [3.4, 2.4, 2.0]), lambda x, y: "p", "c")
        c.put(HEAD_E_SHUT if asleep else HEAD_E, (22 if asleep else 20) + X, 1 if asleep else 6, "c")
        return
    # chân: (lệch, nhấc) so với thế đứng của ảnh mẫu
    hf, ho, ff, fo, oy, tilt, head, hx, hy, tl = (6.9, 0), (12.6, 0.8), (20.4, 0), (25.4, 1), 0, 0, HEAD_E, 0, 0, TAIL_UP
    if pose == "stand":
        hy = -(t % 2)
        if t % 2:
            tl = [(-4.2, 1.2), (-5.4, 4.4), (-3.8, 6.8)]
    elif pose == "walk":
        g = [WALK[(t + k) % 6] for k in (0, 3, 1, 4)]
        hf, ho, ff, fo = (8.6 + g[0][0], g[0][1]), (9.6 + g[1][0], g[1][1] + 0.6), (21.4 + g[2][0], g[2][1]), (22.6 + g[3][0], g[3][1] + 0.6)
        oy, hy = (0, 0.5, 0)[t % 3], (0, 0, -1)[t % 3]
        if t % 2:
            tl = [(-4.2, 1.2), (-5.4, 4.4), (-3.8, 6.8)]
    elif pose == "run":
        a, b = RUN_HIND[t], RUN_FORE[t]
        hf, ho, ff, fo = (8 + a[0], a[1]), (9.6 + a[0], a[1] + 0.6), (21 + b[0], b[1]), (22.6 + b[0], b[1] + 0.6)
        oy, tilt, hx, hy = (0.6, 1.6, 0.6, 0)[t], (-0.6, 0.6, 0.4, -0.4)[t], 1, -1
        tl = [(-3.6, 1.0), (-6.0, 2.4 + (t % 2)), (-7.4, 4.4)]
    elif pose == "sniff":
        hx, hy = 3, -12 + t % 2
        tl = [(-4.0, 1.6), (-4.8 + t % 2, 5.0), (-2.6 + t % 2, 7.0)]
    elif pose == "bark":
        head, hy = (HEAD_E_BARK if t % 2 else HEAD_E), t % 2
    b, f, low = oy - tilt, oy + tilt, pose == "sniff"
    root = (8.4 + X, 13.2 + b)
    tail(c, root, [(root[0] + x, root[1] + y) for x, y in tl])
    hindleg(c, (11 + X, 9.6 + b), (ho[0] + X, ho[1]), True)
    foreleg(c, (22 + X, 8.8 + f), (fo[0] + X, fo[1]), True)
    neck = [(26, 9 + f), (27, 5.5 + f), (24, 4.5 + f)] if low else [(22.4 + hx, 16.6 + f), (26.4 + hx, 13.6 + f), (25.2, 10.4 + f)]
    torso(c, at([(8, 14.4 + b), (13, 14.8 + oy), (18.6, 14.6 + f)] + neck + [(22.8, 6.8 + f), (19.6, 6 + f), (15.6, 7.6 + oy), (12, 8.6 + b), (8.6, 8.2 + b), (7, 11.4 + b)]),
          lambda x, y: x - X > 19 + (y - f - 7) * (0.0 if low else 0.55) and (y - f < 10 if low else True))
    hindleg(c, (9.8 + X, 10.4 + b), (hf[0] + X, hf[1]), False)
    foreleg(c, (20.9 + X, 9 + f), (ff[0] + X, ff[1]), False)
    c.put(head, 21 + X + hx, round(13 + f) + hy, "c")


def upright(c, pose, t, d):
    """Nhìn từ trước (d = 0) hoặc từ sau (d = 2)."""
    x = 15
    if pose == "sit":
        wag = (0, 1, 2, 1)[t % 4]
        if d == 0:
            c.line([(x + 11, 1), (x + 14, 1 + wag), (x + 16, 2 + 2 * wag)], "b", "p")
            c.put(SIT_S, x - 1, 0)
            c.put(HEAD_S_PANT, x, 8, "c")
        else:
            c.put(SIT_N, x - 1, 0)
            c.put(HEAD_N, x, 9, "c")
            c.line([(x + 5, 3), (x + 5 + wag * 2, 1), (x + 9 + wag * 3, 2 + wag)], "d", "p")
        return
    if pose in ("sleep", "lie"):
        asleep = pose == "sleep"
        if d == 0:
            c.put(DOWN_S, x - 1, t % 2 if asleep else 0)
            c.put(HEAD_S_SHUT if asleep else HEAD_S, x, 0 if asleep else 4, "c")
        else:
            c.put(HEAD_N, x, 4 if asleep else 6)
            c.put(SIT_N[5:], x - 1, 1 if asleep and t % 2 else 0, "c")
            c.line([(x + 5, 2), (x + 9, 0), (x + 13, 1)], "d", "p")
        return
    lift, oy, hy, swing = [0, 0, 0, 0], 0, 0, t % 2
    if pose == "walk":
        lift = [(0, 1, 2, 0, 0, 0)[(t + o) % 6] for o in (0, 3, 3, 0)]
        oy = (0, 1, 0)[t % 3]
    elif pose == "run":
        lift, oy = [[0, 0, 2, 2], [2, 2, 3, 3], [2, 2, 0, 0], [1, 1, 0, 0]][t], (0, 1, 1, 0)[t]
    elif pose == "sniff":
        hy = -7 + t % 2
    head = HEAD_S_PANT if pose == "run" or (pose == "bark" and t % 2) else HEAD_S

    def post(lx, top, up, far=False):
        for q in range(top, up - 1, -1):
            for i in range(3):
                c.dot(lx + i, q, "q" if far or (i == 2 and q > up) else "p")
    if d == 0:
        c.line([(x + 5, 12 + oy), (x + 5 + swing, 19 + oy), (x + 7 + swing, 21 + oy)], "b", "p")
        for i in (0, 1):
            post((x + 1, x + 7)[i], 5, lift[i] + 1, True)
        for i in (0, 1):
            post((x + 2, x + 6)[i], 6, lift[2 + i])
        c.put(CHEST_S, x, 5 + oy)
        c.put(head, x, 10 + oy + hy, "c")
    else:
        for i in (0, 1):
            post((x + 2, x + 6)[i], 5, lift[2 + i] + 1, True)
        c.put(HEAD_N, x, 11 + oy + max(hy, -6))
        for i in (0, 1):
            post((x + 1, x + 7)[i], 6, lift[i])
        c.put(BACK_N, x, 5 + oy, "c")
        c.line([(x + 5, 9 + oy), (x + 5, 12 + oy), (x + 4 + swing, 16 + oy), (x + 6 + swing, 18 + oy)], "d", "p")


def dog(c, pose, t, d):
    if d == 1:
        side(c, pose, t)
    else:
        upright(c, pose, t, d)
