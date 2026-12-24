"""Vẽ 80 loài thuỷ sản và 4 món rác câu được -> assets/hd2d/fish/fish.png (ô 40 x 28, 10 ô mỗi hàng).

Hình vẽ riêng cho game: dựng bằng hình khối ở cỡ lớn gấp 12 rồi thu về pixel, giảm màu, viền tối 1 px.
Thứ tự ô = thứ tự trong web3d/src/ch1/fishData.js. Chạy: python3 tools/gen_fish.py
"""
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H, S, COLS = 40, 28, 12, 10
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'hd2d', 'fish', 'fish.png')


def rgb(c):
    if isinstance(c, str):
        return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
    return tuple(c)


def mix(a, b, t):
    a, b = rgb(a), rgb(b)
    return tuple(int(round(p + (q - p) * t)) for p, q in zip(a, b))


class Pen:
    """Khung vẽ cỡ lớn; toạ độ tính bằng pixel của hình thành phẩm."""

    def __init__(self):
        self.im = Image.new('RGBA', (W * S, H * S))
        self.d = ImageDraw.Draw(self.im)
        self.eyes = []

    def p(self, pts):
        return [(x * S, y * S) for x, y in pts]

    def poly(self, pts, c):
        self.d.polygon(self.p(pts), fill=rgb(c) + (255,))

    def line(self, pts, c, w=1.0):
        self.d.line(self.p(pts), fill=rgb(c) + (255,), width=max(1, int(w * S)), joint='curve')
        r = w / 2
        for x, y in (pts[0], pts[-1]):
            self.oval(x, y, r, r, c)

    def oval(self, x, y, rx, ry, c):
        self.d.ellipse([(x - rx) * S, (y - ry) * S, (x + rx) * S, (y + ry) * S], fill=rgb(c) + (255,))

    def rays(self, base, tips, c, n=5):
        """Gân vây: từ đoạn base tới đoạn tips."""
        (a, b), (e, f) = base, tips
        for i in range(n):
            t = (i + 0.5) / n
            self.line([(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), (e[0] + (f[0] - e[0]) * t, e[1] + (f[1] - e[1]) * t)], c, 0.42)

    def eye(self, x, y, big=False, iris='e9d9a0'):
        """Mắt chấm thẳng lên hình thành phẩm để luôn sắc."""
        self.eyes.append((int(x), int(y), big, rgb(iris)))

    def masked(self, mask, draw):
        """Vẽ hoa văn chỉ trong mặt nạ."""
        lay = Pen()
        draw(lay)
        a = np.minimum(np.array(lay.im)[..., 3], np.array(mask))
        lay.im.putalpha(Image.fromarray(a))
        self.im.alpha_composite(lay.im)
        self.d = ImageDraw.Draw(self.im)

    def finish(self, colors=15):
        a = np.array(self.im, dtype=np.float32)
        al = a[..., 3:] / 255
        pm = (a[..., :3] * al).reshape(H, S, W, S, 3).sum((1, 3))
        cov = al.reshape(H, S, W, S, 1).sum((1, 3))
        col = pm / np.maximum(cov, 1e-6)
        on = cov[..., 0] / (S * S) >= 0.42
        im = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8))
        flat = Image.fromarray(col[on].clip(0, 255).astype(np.uint8)[None])
        pal = flat.quantize(colors, method=Image.Quantize.MEDIANCUT)
        q = np.array(im.quantize(palette=pal, dither=0).convert('RGB'))
        out = np.zeros((H, W, 4), np.uint8)
        out[on] = np.concatenate([q[on], np.full((on.sum(), 1), 255, np.uint8)], 1)
        # viền: màu tối cùng sắc với pixel kề bên
        pad = np.pad(on, 1)
        for y in range(H):
            for x in range(W):
                if on[y, x]:
                    continue
                near = [(y + j, x + i) for j, i in ((-1, 0), (1, 0), (0, -1), (0, 1)) if pad[y + j + 1, x + i + 1]]
                if near:
                    c = np.mean([q[n] for n in near], 0)
                    out[y, x] = (*(c * 0.2 + np.array([16, 12, 20])).astype(int), 255)
        for x, y, big, iris in self.eyes:
            if big:
                for j in range(-1, 2):
                    for i in range(-1, 2):
                        if 0 <= y + j < H and 0 <= x + i < W:
                            out[y + j, x + i] = (*iris, 255)
            else:
                out[y, x - 1] = (*iris, 255)
            out[y, x] = (18, 14, 22, 255)
            if big:
                out[y - 1, x] = (18, 14, 22, 255)
                out[y - 1, x + 1] = (255, 255, 250, 255)
        return Image.fromarray(out)


def curve(pts, t):
    """Nội suy trơn đơn điệu qua các điểm (t, giá trị)."""
    for (a, u), (b, v) in zip(pts, pts[1:]):
        if t <= b:
            k = (t - a) / (b - a)
            return u + (v - u) * (0.5 - 0.5 * math.cos(math.pi * k))
    return pts[-1][1]


SHAPE = {     # nửa bề cao theo chiều dài: 0 là mõm, 1 là gốc đuôi
    'carp': ([(0, .12), (.13, .55), (.4, 1), (.75, .6), (1, .27)], [(0, .12), (.13, .5), (.42, .9), (.75, .6), (1, .27)]),
    'trout': ([(0, .2), (.14, .7), (.42, 1), (.75, .75), (1, .4)], [(0, .2), (.14, .65), (.45, 1), (.75, .75), (1, .4)]),
    'deep': ([(0, .1), (.12, .5), (.42, 1), (.78, .62), (1, .2)], [(0, .1), (.12, .42), (.45, 1), (.78, .62), (1, .2)]),
    'tuna': ([(0, .08), (.18, .7), (.42, 1), (.75, .5), (1, .1)], [(0, .08), (.18, .65), (.42, 1), (.75, .5), (1, .1)]),
    'long': ([(0, .25), (.12, .8), (.35, 1), (.8, .8), (1, .5)], [(0, .25), (.12, .8), (.35, 1), (.8, .8), (1, .5)]),
    'round': ([(0, .2), (.15, .75), (.45, 1), (.8, .7), (1, .25)], [(0, .2), (.15, .75), (.45, 1), (.8, .7), (1, .25)]),
    'flatbelly': ([(0, .25), (.15, .85), (.38, 1), (.75, .55), (1, .22)], [(0, .3), (.12, .75), (.4, .8), (.75, .55), (1, .22)]),
    'head': ([(0, .45), (.1, .95), (.3, 1), (.7, .55), (1, .28)], [(0, .4), (.1, .8), (.3, .95), (.7, .55), (1, .28)]),
    'shark': ([(0, .06), (.2, .68), (.42, 1), (.75, .45), (1, .16)], [(0, .06), (.2, .6), (.42, .85), (.75, .4), (1, .16)]),
}


def fish(L=26, h=11, shape='carp', back='4a5a48', side='8a9a78', belly='e6e2c8', fin=None, tail='fork', tl=6, th=None,
         dorsal=((.3, .62, 4, 'tri'),), anal=((.66, .84, 2.6, 'tri'),), pelvic=2.4, pec=3.2, eye=.13, ey=-.18, big=False, iris='e9d9a0',
         mouth=2.2, gill=True, scales=False, pattern=None, front=None, behind=None, x1=None, cy=14.0, colors=15, finray=True, tailc=None):
    P = Pen()
    fin = rgb(fin or mix(back, side, .4))
    dark, tailc = mix(fin, '100c18', .38), rgb(tailc or fin)
    top, bot = SHAPE[shape] if isinstance(shape, str) else shape
    x1 = x1 or (W + L + tl) / 2
    X = lambda t: x1 - t * L
    Y = lambda t, s: cy + (curve(bot, t) if s > 0 else -curve(top, t)) * h / 2
    P.X, P.Y, P.h, P.L, P.cy = X, Y, h, L, cy
    if behind:
        behind(P)
    # đuôi
    th = th or h * .95
    bx, bh = X(1) + .8, (curve(top, 1) + curve(bot, 1)) * h / 4
    ex = X(1) - tl
    if tail == 'fork':
        pts = [(bx, cy - bh), (ex, cy - th / 2), (ex + tl * .5, cy), (ex, cy + th / 2), (bx, cy + bh)]
    elif tail == 'lunate':
        pts = [(bx, cy - bh), (ex + tl * .35, cy - th * .42), (ex - 1, cy - th / 2 - 1), (ex + tl * .62, cy), (ex - 1, cy + th / 2 + 1), (ex + tl * .35, cy + th * .42), (bx, cy + bh)]
    elif tail == 'shark':
        pts = [(bx, cy - bh), (ex - .5, cy - th * .72), (ex + tl * .55, cy - .3), (ex + tl * .25, cy + th * .4), (bx, cy + bh)]
    elif tail == 'round':
        pts = [(bx, cy - bh)] + [(ex + tl * .55 - math.cos(a) * tl * .55, cy + math.sin(a) * th / 2) for a in np.linspace(-math.pi / 2, math.pi / 2, 14)] + [(bx, cy + bh)]
    elif tail == 'square':
        pts = [(bx, cy - bh), (ex, cy - th / 2), (ex + .7, cy), (ex, cy + th / 2), (bx, cy + bh)]
    elif tail == 'veil':
        pts = [(bx, cy - bh), (ex + 2, cy - th * .55), (ex - 1.5, cy - th * .3), (ex + 1.5, cy), (ex - 2, cy + th * .45), (ex + 2.5, cy + th * .75), (bx, cy + bh)]
    else:
        pts = []
    if pts:
        P.poly(pts, tailc)
        if finray:
            n = len(pts)
            for q in pts[1:-1:max(1, n // 6)]:
                P.line([(bx, cy), (bx + (q[0] - bx) * .86, cy + (q[1] - cy) * .86)], mix(tailc, '100c18', .3), .4)

    def finof(spec, s):
        for t0, t1, fh, kind in spec:
            n = 12
            base = [(X(t0 + (t1 - t0) * i / n), Y(t0 + (t1 - t0) * i / n, s) - s * .8) for i in range(n + 1)]
            tip = []
            for i, (x, y) in enumerate(base):
                u = i / n
                k = {'tri': (1 - u) ** .8 if u > .22 else u / .22 * .9, 'long': min(1, u * 6, (1 - u) * 5 + .35), 'round': math.sin(math.pi * min(1, u * .9 + .08)) ** .6,
                     'spiny': (.55 + .45 * math.sin(math.pi * u)) * (1 if i % 2 else .62), 'sail': math.sin(math.pi * min(1, u * .75 + .25)) ** .7 * (1 if i % 3 else .85), 'shark': u / .55 if u < .55 else (1 - u) / .45 * .4}[kind]
                tip.append((x - (fh * .55 * k if kind in ('tri', 'shark') else fh * .2 * k), y + s * (fh * k + .8)))
            P.poly(base + tip[::-1], fin)
            if finray:
                for i in range(1, n, 2):
                    P.line([base[i], (base[i][0] + (tip[i][0] - base[i][0]) * .85, base[i][1] + (tip[i][1] - base[i][1]) * .85)], dark, .38)
    finof(dorsal, -1)
    finof(anal, 1)
    if pelvic:
        x, y = X(.45), Y(.45, 1) - .8
        P.poly([(x + 1, y), (x - 1.6, y + pelvic + .8), (x - 2.8, y + .3)], fin)
    # thân
    N = 40
    ring = [(X(i / N), Y(i / N, -1)) for i in range(N + 1)] + [(X(i / N), Y(i / N, 1)) for i in range(N, -1, -1)]
    mask = Image.new('L', P.im.size)
    ImageDraw.Draw(mask).polygon(P.p(ring), fill=255)
    P.mask = mask
    yy, xx = np.mgrid[0:H * S, 0:W * S] / S
    t = np.clip((x1 - xx) / L, 0, 1)
    ts = np.linspace(0, 1, 80)
    up = np.interp(t, ts, [curve(top, q) for q in ts]) * h / 2
    dn = np.interp(t, ts, [curve(bot, q) for q in ts]) * h / 2
    v = np.where(yy < cy, (yy - cy) / np.maximum(up, .2), (yy - cy) / np.maximum(dn, .2))
    P.v, P.t = v, t
    b, m, w = (np.array(rgb(c), np.float32) for c in (back, side, belly))
    k = np.clip((v + .75) / .7, 0, 1)[..., None]
    g = np.clip((v - .05) / .6, 0, 1)[..., None]
    col = (b * (1 - k) + m * k) * (1 - g) + w * g
    lit = 1 + .13 * np.exp(-((v + .42) / .2) ** 2) - .2 * np.clip((v - .62) / .38, 0, 1) - .1 * np.clip((-v - .75) / .25, 0, 1)
    body = np.dstack([np.clip(col * lit[..., None], 0, 255), np.array(mask)]).astype(np.uint8)
    P.im.alpha_composite(Image.fromarray(body))
    P.d = ImageDraw.Draw(P.im)
    if scales:
        def sc(q):
            for i in range(int(L / 1.9)):
                for j in range(-4, 5):
                    x, y = X(.27) - i * 2, cy + j * 2 + (i % 2)
                    q.d.arc([(x - 1.3) * S, (y - 1.2) * S, (x + 1.1) * S, (y + 1.2) * S], 100, 260, fill=rgb(scales if isinstance(scales, str) else mix(back, side, .35)) + (255,), width=int(.45 * S))
        P.masked(mask, sc)
    if pattern:
        P.masked(mask, lambda q: pattern(q, X, Y, cy, h, L))
    if gill:
        P.masked(mask, lambda q: q.d.arc([X(.3) * S, (cy - h * .3) * S, X(.12) * S, (cy + h * .36) * S], 100, 262, fill=mix(back, '100c18', .25) + (255,), width=int(.55 * S)))
    if pec:
        x, y = X(.31), cy + h * .13
        P.poly([(x + .3, y - .7), (x - pec, y + .5), (x - pec * .75, y + pec * .55), (x, y + 1)], mix(fin, belly, .25))
        P.line([(x + .2, y + .9), (x - pec * .75, y + pec * .55)], dark, .45)
    if mouth:
        P.line([(X(.005), cy + h * .06), (X(.005) - mouth, cy + h * .13)], mix(back, '100c18', .55), .5)
    if front:
        front(P)
    if eye:
        P.eye(X(eye), cy + h * ey, big, iris)
    return P.finish(colors)


# ------------------------------------------------------------ hoa văn
def bars(ts, c, w=1.3, lo=-1, hi=1, lean=0):
    def f(q, X, Y, cy, h, L):
        for t in ts:
            q.line([(X(t) + lean, cy + lo * h / 2), (X(t) - lean, cy + hi * h / 2)], c, w)
    return f


def dots(c, n=26, r=.55, lo=-.9, hi=.25, t0=.2, t1=1.1, seed=1):
    def f(q, X, Y, cy, h, L):
        R = random.Random(seed)
        done = []
        for _ in range(n * 12):
            x, y = X(R.uniform(t0, t1)), cy + R.uniform(lo, hi) * h / 2
            if len(done) < n and all(abs(x - a) + abs(y - b) > 2.3 for a, b in done):
                done.append((x, y))
                q.oval(x, y, r, r, c)
    return f


def hline(c, y=0, w=1.0, t0=.0, t1=1.05, bend=0):
    return lambda q, X, Y, cy, h, L: q.line([(X(t0 + (t1 - t0) * i / 8), cy + y * h / 2 + bend * math.sin(math.pi * i / 8)) for i in range(9)], c, w)


def blobs(c, spots):
    return lambda q, X, Y, cy, h, L: [q.oval(X(t), cy + y * h / 2, rx, ry, c) for t, y, rx, ry in spots]


def many(*fs):
    return lambda *a: [f(*a) for f in fs]


def whiskers(c, pairs):
    """Râu quanh miệng: (dx, dy) tính từ mõm."""
    def f(P):
        for (a, b), (e, g), (i, j) in pairs:
            x, y = P.X(0), P.cy
            P.line([(x + a, y + b), (x + e, y + g), (x + i, y + j)], c, .7)
    return f


F = []
add = lambda im: F.append(im)

# --- 1..5
add(fish(20, 12, 'deep', '3f8f98', '9ad8d2', 'f3b9c4', fin='e58ba0', tl=5, pattern=hline('2f7f9c', .05, .9, .55, 1.1)))
add(fish(22, 9, 'trout', '4a7f92', 'b9dcd6', 'f4e6e0', fin='ec8f86', tl=6, pattern=bars([.4, .52, .64, .76, .88], '3a8fa8', 1.1, -.8, .5)))
add(fish(23, 13, 'carp', '4d4a34', '9c8f5e', 'e2d6a6', fin='6b5f40', tl=6, dorsal=((.3, .72, 3.6, 'long'),), scales=True))
add(fish(26, 9, 'trout', '4a545c', '99a09a', 'eee6d2', fin='c8703c', tl=7, pattern=hline('d9853f', .35, 1.1, .2, 1)))
add(fish(27, 14, 'carp', '3a3a30', '8e7a42', 'dcc583', fin='54482f', tl=7, dorsal=((.28, .76, 4, 'long'),), scales='4b4128', front=whiskers('b8995c', [((-1, 1.2), (.2, 2.6), (1, 3.6))])))
# --- koi, vàng, mắt lồi, ranchu, sóc
add(fish(27, 12, 'carp', 'c8371f', 'ef7448', 'fbf3e6', fin='f4e0cc', tl=7, dorsal=((.3, .7, 4, 'long'),), pattern=blobs('fbf5ea', [(.3, -.1, 2.2, 3), (.62, -.7, 2.6, 2.4), (.9, .2, 2, 2)]), front=whiskers('e8c9a0', [((-1, 1), (.2, 2.4), (.8, 3.2))])))
add(fish(17, 11, 'round', 'e0622a', 'f79a3c', 'fde3b0', fin='fbd9a0', tail='veil', tl=8, th=13, dorsal=((.28, .72, 4.5, 'round'),), scales='d2561f', big=True))
add(fish(16, 11, 'round', '1f1c24', '3b3640', '5c5058', fin='2b2732', tail='veil', tl=8, th=13, dorsal=((.28, .7, 4.5, 'round'),), eye=None, front=lambda P: (P.oval(P.X(.12), 11.5, 2.7, 2.7, 'c9a24a'), P.oval(P.X(.1), 11.4, 1.7, 1.7, '0f0c14'), P.oval(P.X(.05), 10.7, .6, .6, 'ffffff'))))
add(fish(17, 13, ([(0, .5), (.12, .95), (.4, 1), (.8, .7), (1, .3)], [(0, .5), (.12, .9), (.45, 1), (.8, .8), (1, .3)]), 'd6402a', 'f5f0e8', 'ffffff', fin='e8573a', tail='veil', tl=6, th=11, dorsal=(), front=lambda P: [P.oval(P.X(t), P.cy + y, 1.9, 1.7, c) for t, y, c in ((.08, -4.4, 'd63c22'), (.2, -5.4, 'e8573a'), (.02, -1.8, 'e34e2e'), (.12, 2.6, 'd63c22'))], pattern=blobs('d6402a', [(.75, -.4, 2.6, 3), (.5, -.9, 2.6, 1.6)]), ey=-.08, eye=.16))
add(fish(17, 6.4, 'long', '6e6a3a', 'c8bd7e', 'f2ecd0', fin='e0a23a', tail='square', tl=5, th=6, dorsal=((.66, .86, 2, 'round'),), anal=((.6, .88, 2.2, 'round'),), pelvic=0, pattern=hline('efe9c0', -.35, .7, .1, 1)))


def topdown(f):
    P = Pen()
    f(P)
    return P.finish(16)


def crayfish(P):
    c, d, l = 'c1301f', '7f1712', 'ee6a42'
    for s in (-1, 1):
        for i in range(4):
            P.line([(23 - i * 2, 14 + s * 2), (23 - i * 2.4 + 1, 14 + s * 5.6), (21.5 - i * 2.6, 14 + s * 7.6)], d, .8)
        P.line([(26, 14 + s * 2.4), (29, 14 + s * 6), (31, 14 + s * 6.4)], c, 1.7)
        P.poly([(30, 14 + s * 4.2), (33, 14 + s * 3.6), (37.5, 14 + s * 5.2), (33.6, 14 + s * 6.2), (37.3, 14 + s * 7.8), (33, 14 + s * 9.2), (30, 14 + s * 8)], c)
        P.oval(32, 14 + s * 6.4, 1.6, 1.2, l)
        P.line([(28, 14 + s), (33, 14 + s * 1.6), (38, 14 + s * 1.8)], d, .5)
    P.poly([(6, 9), (3, 11), (2.2, 14), (3, 17), (6, 19), (9, 16), (9, 12)], c)
    for i in range(6):
        P.oval(9 + i * 2, 14, 1.7, 2.3 + i * .22, c if i % 2 else 'a62519')
        P.line([(9.9 + i * 2, 11.8), (9.9 + i * 2, 16.2)], d, .4)
    P.oval(24, 14, 5, 3.9, c)
    P.oval(24, 12.8, 3.6, 1.6, l)
    P.poly([(28, 12.6), (31, 14), (28, 15.4)], c)
    P.eye(28, 12)
    P.eye(28, 16)


def turtle(shell, edge, skin, lines, tail, soft=False):
    def f(P):
        for s in (-1, 1):
            P.poly([(26, 14 + s * 5), (30.5, 14 + s * 10.4), (27.5, 14 + s * 11.4), (22, 14 + s * 7)], skin)
            P.poly([(13, 14 + s * 5), (8.6, 14 + s * 9.8), (11.6, 14 + s * 11), (17, 14 + s * 7)], skin)
        P.line([(11, 14), (7, 14.3), (7 - tail, 15.4)], skin, 1.6)
        P.poly([(28, 11.6), (33, 12), (36, 12.6), (38, 13.9), (36, 15.3), (33, 16), (28, 16.4)], skin)
        if soft:
            P.line([(37, 14), (39, 14)], skin, .9)
        P.oval(19.5, 14, 10.6, 8.6, edge)
        P.oval(19.5, 13.6, 9, 7.1, shell)
        P.oval(20.5, 11.4, 6, 3.4, mix(shell, 'ffffff', .16))
        if lines:
            for x in (15.5, 23):
                P.line([(x, 8), (x - .8, 11), (x - .8, 16.4), (x, 19.4)], edge, .7)
            P.line([(11, 14), (14.7, 11), (22.3, 11), (28, 14), (22.3, 16.6), (14.7, 16.6), (11, 14)], edge, .7)
        P.eye(35, 12)
        P.eye(35, 15)
    return f


def frog(P):
    c, d, l = '5a9a36', '3b6e28', '96c95a'
    for s in (-1, 1):
        P.line([(15, 14 + s * 4), (10, 14 + s * 8.6), (17, 14 + s * 9.4)], c, 3)
        P.line([(17, 14 + s * 9.4), (11.6, 14 + s * 11.4)], d, 1.5)
        P.line([(26, 14 + s * 4.6), (29, 14 + s * 8.4), (32.6, 14 + s * 8.8)], c, 2)
    P.oval(20, 14, 8.6, 6.3, c)
    P.poly([(25, 8.6), (31, 9.6), (34.4, 14), (31, 18.4), (25, 19.4)], c)
    P.line([(13, 11.6), (28, 11)], l, 1.1)
    P.line([(13, 16.4), (28, 17)], l, 1.1)
    for x, y in ((17, 14), (21, 13.2), (24, 15)):
        P.oval(x, y, 1, .9, d)
    P.oval(29.5, 9.9, 1.9, 1.7, l)
    P.oval(29.5, 18.1, 1.9, 1.7, l)
    P.eye(30, 9)
    P.eye(30, 18)


add(topdown(crayfish))
add(topdown(turtle('8a9348', '68703a', 'a3a565', False, 1, True)))
add(topdown(turtle('6a4a2c', '382617', '7d6440', True, 4)))


def tadpole(P):
    P.poly([(24, 12.6), (17, 9.8), (9, 12.6), (5, 15), (11, 15.8), (17, 17.4), (24, 15.6)], '5d6b70')
    P.line([(24, 14.2), (14, 13.8), (6.5, 14.9)], '333c44', 1.1)
    P.oval(26, 14, 5, 4.2, '2f3840')
    P.oval(26.4, 12.6, 3, 1.4, '55636c')
    P.eye(29, 13)


add(topdown(tadpole))
add(topdown(frog))
# --- bống suối, chạch, trê, lóc bông, thái dương
add(fish(23, 8.4, 'head', '5b4c30', '9c875a', 'd9c99a', tail='round', tl=5, th=8, dorsal=((.28, .46, 2.6, 'spiny'), (.52, .86, 3, 'long')), anal=((.58, .86, 2.4, 'long'),), pec=5, pattern=many(bars([.36, .52, .68, .84], '4d3f28', 1.7, -1, .2), dots('6b5836', 14, .5, seed=4))))
add(fish(26, 6, 'long', '6a5a38', 'a9945f', 'e0d3a4', tail='square', tl=4.5, th=6.4, dorsal=((.5, .66, 2.4, 'tri'),), pelvic=1.4, pec=2, pattern=many(hline('5c4a2c', .1, .9, .1, 1.1), dots('5c4a2c', 16, .5, -.9, -.1, seed=2)), front=whiskers('c4ac74', [((-1, .8), (.4, 2), (.6, 3.4)), ((-1.6, .9), (-1, 2.6), (-1.4, 3.8))])))
add(fish(27, 10, 'head', '2b2a2c', '55504a', 'd8c894', tail='round', tl=5, th=8, dorsal=((.3, .4, 2.6, 'tri'),), anal=((.45, .95, 2.2, 'long'),), pec=3.6, front=whiskers('3a3634', [((-1, 0), (2.4, -1.6), (4, -4.4)), ((-1, 1), (2.2, 2.6), (3.2, 5)), ((-2.4, 2), (-1.4, 4.4), (-2.2, 6))]), eye=.14, ey=-.2, x1=33))
add(fish(29, 9.6, 'long', '35382a', '6f7048', 'd3cda2', tail='round', tl=6, th=9, dorsal=((.28, .94, 2.8, 'long'),), anal=((.5, .94, 2.2, 'long'),), pattern=many(blobs('2a2c22', [(.36, -.15, 1.7, 1.5), (.52, -.1, 1.7, 1.5), (.68, -.15, 1.6, 1.4), (.84, -.1, 1.4, 1.2)]), hline('2a2c22', .3, .7, .15, .5))))
add(fish(21, 14, 'deep', '3f5a80', '6f8cb8', 'e8a96a', tail='fork', tl=5, th=9, dorsal=((.26, .55, 3, 'spiny'), (.55, .86, 3.4, 'round')), pattern=many(bars([.4, .52, .64, .76], '4b6592', 1, -.9, .3), blobs('1c2238', [(.24, -.3, 1.3, 1.3)]))))
# --- vược vàng, vược miệng rộng, rô phi, chó, ốt me
add(fish(25, 10.5, 'trout', '4e6b2a', 'b9a83c', 'f0e2a0', fin='d9792c', tl=6, dorsal=((.26, .54, 3.8, 'spiny'), (.6, .82, 2.8, 'tri')), pattern=bars([.32, .44, .56, .68, .8], '3f5a26', 1.6, -1, .15)))
add(fish(27, 12, 'trout', '35542c', '7d9a50', 'ecebce', fin='4f6b38', tl=6, dorsal=((.3, .5, 2.6, 'spiny'), (.54, .8, 3.6, 'round')), pattern=many(hline('27401f', .02, 1.4, .1, 1.05), dots('2f4b26', 12, .6, -.8, -.2, seed=7)), mouth=4.2))
add(fish(23, 13.5, 'deep', '5a6470', '93a0a8', 'd8d3cc', fin='8a6a92', tail='square', tl=5, th=9.5, dorsal=((.24, .9, 3.4, 'spiny'),), scales=True, pattern=bars([.42, .56, .7, .84], '6d7886', 1.1, -.9, .4)))
add(fish(30, 7.6, ([(0, .16), (.18, .42), (.3, .85), (.6, 1), (.85, .7), (1, .4)], [(0, .2), (.18, .55), (.35, .95), (.6, 1), (.85, .7), (1, .4)]), '4a5a30', '8a9656', 'e9e4c0', fin='a8743c', tl=6, th=8.5, dorsal=((.74, .92, 3.2, 'round'),), anal=((.76, .92, 3, 'round'),), pec=2.2, pattern=dots('d9d79a', 30, .55, -.7, .5, .25, seed=3), eye=.2, ey=-.2, mouth=4.6))
add(fish(22, 5.6, 'trout', '7a8a80', 'cfd8c8', 'f6f5ea', fin='c8cbb0', tl=5, th=6.4, dorsal=((.46, .6, 2.2, 'tri'),), pec=1.6, pelvic=1.2, pattern=hline('e8c65a', .0, .8, .2, 1.05)))
# --- hương, hồi anh đào, hồi chấm, hồi vàng, hồi tổ
add(fish(26, 7.8, 'trout', '5a6b2e', 'b7bb58', 'f3efcc', fin='e0b640', tl=6.4, dorsal=((.36, .58, 4, 'round'),), pattern=blobs('f0cf3c', [(.24, 0, 1.5, 1)])))
add(fish(26, 8.8, 'trout', '6b6a4a', 'c0a98a', 'f1ead8', fin='b8896a', tl=6, dorsal=((.4, .58, 3.2, 'tri'), (.82, .88, 1.6, 'round')), pattern=many(blobs('6d7ba0', [(t, .05, .95, 1.8) for t in (.32, .44, .56, .68, .8, .92)]), dots('4a4634', 14, .42, -.95, -.45, seed=5))))
add(fish(26, 8.8, 'trout', '4a3f36', '8a6a50', 'e9b78c', fin='9a5a40', tl=6, dorsal=((.4, .58, 3.2, 'tri'), (.82, .88, 1.6, 'round')), pattern=dots('f0dcb4', 26, .5, -.85, .35, seed=9)))
add(fish(26, 9, 'trout', '9a6a1e', 'e8a92e', 'f7d676', fin='d9622a', tl=6, dorsal=((.4, .58, 3.2, 'tri'), (.82, .88, 1.6, 'round')), pattern=many(hline('d8442a', .15, 1.3, .16, 1), blobs('8a4a22', [(t, .1, .8, 1.5) for t in (.36, .5, .64, .78, .92)]), dots('5a3614', 10, .45, -.9, -.4, .5, seed=2))))
add(fish(30, 10, 'trout', '4f5648', '9a9c84', 'ece4cc', fin='b0583c', tl=7, th=10.5, dorsal=((.42, .58, 3.6, 'tri'), (.84, .89, 1.8, 'round')), pattern=dots('343830', 40, .45, -.95, .3, seed=11), mouth=4))
# --- hồi đỏ, hồi vua, cua, bảy màu, bác sĩ
add(fish(27, 11, ([(0, .2), (.1, .5), (.28, 1), (.5, .95), (.75, .7), (1, .4)], [(0, .3), (.14, .7), (.45, .95), (.75, .7), (1, .4)]), '3f5a48', 'c0503e', 'e8b8a0', fin='6d6a4e', tl=6, dorsal=((.42, .58, 3.4, 'tri'), (.82, .88, 1.6, 'round')), front=lambda P: (P.line([(P.X(.02), 14.2), (P.X(-.03), 15.8)], '3f5a48', 1.2),), mouth=4.4))
add(fish(30, 12.5, 'trout', '3c4660', '9aa4b8', 'eeeaf0', fin='5a6078', tl=7, th=12, dorsal=((.42, .58, 3.6, 'tri'), (.84, .9, 1.8, 'round')), pattern=dots('2b3348', 20, .45, -.95, -.3, seed=13), mouth=4))


def crab(shell, dark, light, furry=True):
    def f(P):
        for s in (-1, 1):
            for i in range(4):
                P.line([(20 + s * 6, 14 + i * 1.6), (20 + s * (12.5 - i * .4), 10.8 + i * 3), (20 + s * (15.4 - i * 1.3), 15.5 + i * 2.8)], dark, 1.3)
            P.line([(20 + s * 6, 11), (20 + s * 10.4, 8.4), (20 + s * 9, 5.6)], shell, 2)
            P.oval(20 + s * 8.6, 6.2, 2.9, 2.3, '7a6a42' if furry else shell)
            P.poly([(20 + s * 10.6, 5.6), (20 + s * 9.4, 1.6), (20 + s * 7.4, 4.4), (20 + s * 5.4, 1.8), (20 + s * 6, 6)], light)
        P.poly([(12.4, 11.4), (15.6, 8.8), (24.4, 8.8), (27.6, 11.4), (27, 16.6), (23.6, 19.6), (16.4, 19.6), (13, 16.6)], shell)
        P.poly([(14.6, 11.6), (16.6, 10), (23.4, 10), (25.4, 11.6), (23, 13), (17, 13)], light)
        P.line([(16.6, 15), (20, 16.4), (23.4, 15)], dark, .7)
        P.eye(18, 8)
        P.eye(23, 8)
    return f


add(topdown(crab('5a4c38', '3a3026', '8d7a58')))
add(fish(15, 6.4, 'long', '3a6a8c', '6fb0c8', 'e6e0c8', fin='f0702c', tail='veil', tl=9, th=13, dorsal=((.5, .74, 4.4, 'round'),), pelvic=1.4, pec=1.8, pattern=many(blobs('e85a2c', [(.7, .2, 2, 1.3)]), blobs('2a2f6a', [(.45, -.1, 1, 1)])), tailc='f2802e'))
add(fish(21, 5.4, 'long', '6d6048', 'a8977a', 'd8cdb0', tail='fork', tl=5, th=6, dorsal=((.42, .56, 2.4, 'tri'),), pelvic=1.4, pec=1.8, pattern=hline('5a4d38', -.05, .7, .1, 1), mouth=1.4))


# --- thần tiên, xiêm, neon, cầu vồng, piranha
def angel_fins(P):
    x, cy = P.X(.45), P.cy
    P.poly([(x + 3.4, cy - 5), (x - 2, cy - 12.6), (x - 6.4, cy - 11.6), (x - 4.6, cy - 3)], 'c9b46a')
    P.poly([(x + 3.4, cy + 5), (x - 2, cy + 12.6), (x - 6.4, cy + 11.6), (x - 4.6, cy + 3)], 'c9b46a')
    P.line([(x + 1.6, cy - 6), (x - 3.2, cy - 11.6)], '2c2626', 1)
    P.line([(x + 1.6, cy + 6), (x - 3.2, cy + 11.6)], '2c2626', 1)
    P.line([(x + 4, cy + 4), (x + 3, cy + 10)], 'e4d8a0', .7)


add(fish(15, 14, 'deep', 'b39c50', 'e2d288', 'f6eec4', fin='cdb86c', tail='fork', tl=5, th=8, dorsal=(), anal=(), pelvic=0, behind=angel_fins, pattern=bars([.14, .42, .74], '2c2626', 1.5)))


def betta_fins(P):
    cy = P.cy
    P.poly([(24, cy - 2), (20, cy - 10.6), (13, cy - 10.4), (14, cy - 2)], '2a55c0')
    P.poly([(26, cy + 1), (22, cy + 11.4), (12, cy + 10.4), (14, cy + 1)], '3066d0')
    P.poly([(15, cy - 1), (8, cy - 9.6), (3.4, cy - 5), (2.4, cy), (3.4, cy + 6), (8, cy + 10), (15, cy + 1)], '3a7ae0')
    for a in np.linspace(-.95, .95, 9):
        P.line([(15, cy), (15 - math.cos(a) * 11, cy + math.sin(a) * 10)], '8fd0ff', .45)
    for i in range(4):
        P.line([(22 - i * 2, cy - 2), (19 - i * 1.7, cy - 9.4)], '7fb8f4', .42)
        P.line([(23 - i * 2.4, cy + 2), (20.6 - i * 2.4, cy + 10)], '7fb8f4', .42)


add(fish(17, 6.6, 'long', '182a68', '2f62c4', '78b0ee', fin='c23a5a', tail='none', tl=0, dorsal=(), anal=(), pelvic=4, pec=2.4, behind=betta_fins, x1=33, scales='16296a'))
add(fish(18, 5.6, 'trout', '3c4450', 'c0c8c4', 'f0ece4', fin='d8d4cc', tl=4.6, th=6, dorsal=((.44, .6, 2, 'tri'),), pec=0, pelvic=1, pattern=many(hline('28c8f0', -.15, 1.3, .05, .9), hline('e83a30', .42, 1.5, .45, 1.1))))
add(fish(20, 9.6, 'deep', '3c7a90', '78c2b8', 'f3a35a', fin='e0503a', tl=5, th=8, dorsal=((.34, .5, 2.6, 'tri'), (.56, .86, 3, 'long')), anal=((.5, .88, 2.8, 'long'),), pattern=many(hline('f0d25a', .1, .7, .2, 1), hline('e8603c', .4, .8, .2, 1), hline('2f6ab8', -.25, .8, .2, 1))))
add(fish(20, 14, ([(0, .4), (.12, .85), (.4, 1), (.78, .62), (1, .2)], [(0, .45), (.1, .8), (.4, 1), (.78, .62), (1, .2)]), '34424c', '6f8488', 'd8472e', fin='3b444c', tail='fork', tl=5, th=10, dorsal=((.42, .62, 3.4, 'tri'),), anal=((.56, .88, 3, 'long'),), pattern=dots('c8d4d0', 16, .45, -.7, .2, .35, seed=3), front=lambda P: [P.poly([(P.X(.02) - i * 1.1, 15), (P.X(.02) - i * 1.1 - .9, 15), (P.X(.02) - i * 1.1 - .45, 16.2)], 'ffffff') for i in range(3)], iris='f04a30', mouth=3.8, ey=-.14))
# --- rồng, dorado, sấu, hải tượng, khủng long
add(fish(28, 10, ([(0, .5), (.1, .72), (.4, .85), (.8, .8), (1, .35)], [(0, .1), (.1, .8), (.35, 1), (.8, .95), (1, .35)]), 'b8481e', 'f0903a', 'f9c86a', fin='d2502a', tail='round', tl=4.5, th=8, dorsal=((.62, .96, 3.4, 'round'),), anal=((.54, .96, 4, 'round'),), scales='c04a1e', front=whiskers('e07a3a', [((-.6, -1), (2, -2), (3.4, -3.4)), ((-.8, .2), (2, .6), (3.4, 1.8))]), x1=35))
add(fish(27, 13, 'deep', 'a86a10', 'f0b428', 'fbe08a', fin='e0661e', tl=6, th=12, dorsal=((.4, .58, 3.8, 'tri'), (.82, .88, 1.4, 'round')), pattern=dots('8a4c10', 34, .45, -.85, .6, seed=6), mouth=3.4))
add(fish(33, 7.6, ([(0, .16), (.24, .3), (.36, .8), (.6, 1), (.85, .75), (1, .42)], [(0, .16), (.24, .34), (.36, .8), (.6, 1), (.85, .75), (1, .42)]), '4e5236', '93906a', 'e4dcb8', fin='7f6c44', tail='round', tl=4.6, th=8, dorsal=((.8, .94, 3, 'round'),), anal=((.78, .92, 2.6, 'round'),), pec=2.6, pattern=dots('3b3a28', 20, .6, -.8, .4, .4, seed=8), eye=.29, ey=-.16, mouth=8, x1=39))
add(fish(33, 9.6, ([(0, .2), (.1, .42), (.4, .95), (.75, 1), (1, .5)], [(0, .2), (.1, .55), (.4, 1), (.75, 1), (1, .5)]), '37443c', '6c7c66', 'b9ae8e', fin='7a2f2a', tail='round', tl=4, th=8, dorsal=((.68, .98, 2.6, 'long'),), anal=((.68, .98, 2.4, 'long'),), scales='34403a', pattern=many(*[blobs('c83a2e', [(t, y, .75, 1.1)]) for t, y in ((.62, -.3), (.7, .3), (.76, -.35), (.84, .25), (.9, -.3), (.96, .2))]), x1=38.5))
add(fish(32, 7.6, 'long', '4c4632', '8d805a', 'd9cfa6', tail='round', tl=4, th=7.6, dorsal=((.24, .96, 2.8, 'spiny'),), anal=((.8, .94, 2, 'round'),), pec=4, pattern=many(bars([.3, .44, .58, .72, .86], '38331f', 1.8, -1, .2), dots('38331f', 12, .5, -.2, .6, seed=3))))


# --- tầm, thiên thần biển, ngựa, hề, đuôi gai xanh
def sturgeon_plates(P):
    for i in range(8):
        x = P.X(.28 + i * .085)
        P.poly([(x + 1.1, P.Y(.28 + i * .085, -1) + .5), (x, P.Y(.28 + i * .085, -1) - 1.3), (x - 1.1, P.Y(.28 + i * .085, -1) + .5)], 'a8a290')
        P.oval(x, P.cy + .3, .7, .9, 'cfc8b2')
    for i in range(3):
        P.line([(P.X(.1) - i, P.cy + 1.6), (P.X(.1) - i + .3, P.cy + 3.8)], 'cbbf9e', .5)


add(fish(31, 8, ([(0, .05), (.14, .4), (.3, .95), (.5, 1), (.8, .55), (1, .24)], [(0, .12), (.14, .5), (.3, .8), (.5, .85), (.8, .5), (1, .24)]), '48474a', '7d7a76', 'd8d2c2', tail='shark', tl=6, th=9, dorsal=((.78, .9, 3, 'tri'),), anal=((.82, .9, 2, 'tri'),), front=sturgeon_plates, eye=.17, ey=-.16, mouth=0, x1=39))


def seaangel(P):
    c, l, o = '9ad4ec', 'e2f6fc', 'f28a3c'
    P.poly([(18.4, 9), (10.6, 6.2), (8.6, 10), (13, 13.6), (18.4, 12.4)], c)
    P.poly([(21.6, 9), (29.4, 6.2), (31.4, 10), (27, 13.6), (21.6, 12.4)], c)
    P.poly([(11.6, 7.8), (16, 9.6), (12.6, 11.4)], l)
    P.poly([(28.4, 7.8), (24, 9.6), (27.4, 11.4)], l)
    P.poly([(17, 8), (18, 4), (20, 2.8), (22, 4), (23, 8), (22.6, 16), (20, 25.4), (17.4, 16)], c)
    P.poly([(18.6, 7), (19.6, 4.4), (21, 5), (21.4, 15), (20, 22), (18.8, 15)], l)
    P.oval(20, 11, 1.7, 2.6, o)
    P.oval(20, 6, 1.1, 1.2, 'f7b070')
    P.line([(18.4, 3.4), (17.2, 1.6)], c, 1)
    P.line([(21.6, 3.4), (22.8, 1.6)], c, 1)


def seahorse(P):
    c, d, l = 'd98a2e', '9a5418', 'f6c56a'
    body = [(23, 5.6), (20, 5), (18, 7.6), (18.6, 11), (17, 14.6), (17.6, 18), (20.6, 20.6), (21.6, 23.4), (19.4, 25.4), (17.2, 24.2), (18.2, 22.8)]
    for i, w in enumerate((4.6, 5, 4.2, 4.8, 6, 5, 3.4, 2.4, 2, 1.6)):
        P.line(body[i:i + 2], c, w)
    P.line([(23.6, 6.4), (29.6, 8.6)], c, 2)
    P.line([(29.4, 7.6), (29.8, 9.6)], d, .8)
    P.poly([(14.8, 11), (11, 10.6), (11.8, 14), (10.6, 16.4), (14.6, 17)], l)
    for i in range(7):
        y = 9.6 + i * 1.7
        P.line([(16, y), (20.4 - (i > 4) * .4, y + .7)], d, .5)
    for x, y in ((20, 1.6), (22, 1.8), (18.4, 2.6)):
        P.line([(21, 4.4), (x, y)], c, 1)
    P.line([(20.2, 12.6), (20.4, 17)], l, 1.2)
    P.eye(23, 5)


add(topdown(seaangel))
add(topdown(seahorse))
add(fish(20, 11.4, 'round', 'd8571c', 'f58a2c', 'fbb456', fin='e8701e', tail='round', tl=5, th=8, dorsal=((.26, .56, 2.6, 'spiny'), (.58, .86, 3, 'round')), pec=4, pattern=many(bars([.27, .6, .97], '2a1c18', 3), bars([.27, .6, .97], 'fdf8ee', 1.9))))
add(fish(21, 13, 'round', '1f3aa8', '3a68e0', '5a8cf0', fin='1c2a78', tail='fork', tailc='f6d23a', tl=5, th=9, dorsal=((.2, .92, 2.4, 'long'),), anal=((.5, .92, 2.4, 'long'),), pattern=many(blobs('141a48', [(.5, -.42, 6, 2), (.8, -.1, 3, 2.2)]), blobs('3a68e0', [(.52, -.1, 2.6, 1.5)])), mouth=1.4))
# --- bướm, bàng chài đầu gù, mao tiên, nóc, nhím
add(fish(19, 14.5, ([(0, .06), (.14, .2), (.3, .8), (.55, 1), (.82, .85), (1, .28)], [(0, .06), (.14, .2), (.3, .75), (.55, 1), (.82, .85), (1, .28)]), 'd8a41a', 'f8cf3c', 'fdebA0', fin='f0b428', tail='square', tl=4, th=7, dorsal=((.36, .96, 2.6, 'spiny'),), anal=((.56, .96, 2.4, 'round'),), pattern=many(bars([.24], '1d1822', 2), blobs('1d1822', [(.86, -.62, 1.3, 1.3)]), bars([.5, .64, .78], 'e0a020', .5, -.8, .8, 1)), eye=.24, ey=-.12, mouth=1))
add(fish(28, 15, ([(0, .3), (.08, .86), (.16, 1.14), (.3, 1.06), (.5, .95), (.82, .7), (1, .4)], [(0, .35), (.12, .75), (.45, .95), (.82, .7), (1, .4)]), '1f7a8a', '46b0ac', '8fd0b8', fin='2a8a9c', tail='round', tl=5, th=10, dorsal=((.34, .94, 2.6, 'long'),), anal=((.58, .94, 2.4, 'long'),), scales='1f7480', pattern=many(hline('1c5c74', -.12, .6, .04, .2)), front=lambda P: (P.oval(P.X(.02), 15.4, 1.6, 1, '7cc8bc'), P.oval(P.X(.03), 17, 1.4, .9, '69b4aa')), mouth=0, eye=.2, ey=-.1))


def lion_fins(P):
    cy = P.cy
    for i in range(10):
        x = 29 - i * 1.7
        P.line([(x, cy - 3), (x - 2.4, cy - 11 + abs(i - 4) * .55)], 'b8402e' if i % 2 else 'f0dcc0', .9)
    for i in range(8):
        a = .35 + i * .2
        P.line([(24, cy + 1), (24 - math.cos(a) * 12.6, cy + 1 + math.sin(a) * 11)], 'c65a3c' if i % 2 else 'f3e2c6', .95)


add(fish(22, 9.6, 'head', '8a2f28', 'c8583e', 'f0d2b0', fin='c87850', tail='round', tl=5, th=8, dorsal=((.62, .88, 3, 'round'),), behind=lion_fins, pattern=bars([.1, .22, .34, .46, .58, .7, .82, .94], 'f6e8d2', .8), front=whiskers('f0d2b0', [((-1.6, 1.6), (-1.2, 3), (-1.6, 4))]), pec=0, x1=34))


def puff(back, spike, belly, spots, n):
    def f(P):
        cx, cy = 21, 14.6
        P.poly([(12, 13), (5.6, 9.6), (7, 13.6), (5.8, 17.6), (12, 16)], mix(back, spike, .4))
        P.poly([(17, 6.6), (13, 3.2), (13.4, 7.6)], mix(back, spike, .4))
        if n:
            for i in range(n):
                a = i / n * 2 * math.pi
                if abs(math.cos(a) + 1) < .12:
                    continue
                r = 11.6 if i % 2 else 10.6
                P.poly([(cx + math.cos(a + .1) * 8.4, cy + math.sin(a + .1) * 8), (cx + math.cos(a) * (r + 1), cy + math.sin(a) * r), (cx + math.cos(a - .1) * 8.4, cy + math.sin(a - .1) * 8)], spike)
        P.oval(cx, cy, 9.6, 8.6, belly)
        m = Image.new('L', P.im.size)
        ImageDraw.Draw(m).ellipse([(cx - 9.6) * S, (cy - 8.6) * S, (cx + 9.6) * S, (cy + 8.6) * S], fill=255)

        def up(q):
            q.poly([(8, 3), (33, 3), (33, 12.6), (27, 14), (20, 13.4), (13, 15), (8, 14)], back)
            q.oval(cx + 1, 8.4, 5, 1.4, mix(back, 'ffffff', .22))
            for x, y, r in spots:
                q.oval(x, y, r, r, mix(back, '100c18', .5))
            q.oval(cx, 22.4, 6, 1.6, mix(belly, '6a5a5a', .28))
            if n:
                for i in range(9):
                    q.line([(14 + i * 1.7, 17 + (i % 3) * 1.5), (13.6 + i * 1.7, 18 + (i % 3) * 1.5)], mix(belly, '6a5030', .5), .5)
        P.masked(m, up)
        P.oval(30.6, 14.6, 1.6, 1.3, mix(belly, back, .35))
        P.line([(30.6, 14.6), (32, 14.6)], '3a2a2a', .5)
        P.poly([(20, 14), (15, 13), (14.4, 17), (19, 17)], mix(back, spike, .5))
        P.eye(28, 11, True, 'f4e6a8')
    return f


add(topdown(puff('4a4636', '7a6a48', 'f4f0e2', ((14, 8, 1.2), (18, 10.6, 1.3), (23, 7.4, 1.1), (13, 12, 1)), 0)))
add(topdown(puff('a8763c', 'e6cf98', 'f6eeda', ((14, 8, .9), (18, 10.6, .9), (22.5, 7.8, .9), (13, 12, .8), (18, 7, .7)), 22)))
# --- cơm, sòng, vược sọc, chẽm, hồng
add(fish(23, 6, 'trout', '2f5a8c', '8fb8d8', 'f2f4f2', fin='a8c4d4', tl=5.4, th=7, dorsal=((.42, .58, 2.4, 'tri'),), pec=1.8, pelvic=1.2, pattern=hline('e8f4fa', .0, 1, .2, 1.05), mouth=3))
add(fish(26, 8.6, 'tuna', '2f6a78', '7fb0a8', 'f3f0e2', fin='d8b448', tl=6.4, th=10, dorsal=((.28, .42, 3, 'tri'), (.48, .92, 1.8, 'long')), anal=((.54, .92, 1.6, 'long'),), pattern=many(hline('f0d050', .08, .9, .22, 1), blobs('23323c', [(.26, -.15, .8, .9)]))))
add(fish(23, 14.5, 'deep', '3c4048', 'c0c4c0', 'eceae0', fin='34383f', tail='fork', tl=5, th=10, dorsal=((.24, .56, 3.4, 'spiny'), (.58, .88, 3.4, 'round')), pattern=bars([.13, .28, .43, .58, .73, .88], '2a2c33', 1.7)))
add(fish(29, 11, 'trout', '4a5866', 'a4b0b4', 'f0eee4', fin='6d7a80', tl=6.5, th=11, dorsal=((.3, .5, 3.4, 'spiny'), (.55, .76, 3, 'tri')), scales='8794a0', mouth=4))
add(fish(26, 14, 'flatbelly', 'a82a2c', 'e8605a', 'f9d0c4', fin='d8443e', tl=6, th=11, dorsal=((.26, .82, 3.6, 'spiny'),), scales='c23a3a', pattern=dots('8ad0ea', 10, .4, -.7, -.1, seed=4)))


# --- bơn, bơn vỉ, mực, lịch, lươn dải lụa
def flat(c, d, l, seed, ring):
    def f(P):
        P.poly([(9, 12.4), (3.4, 9.2), (2.6, 14), (3.4, 18.8), (9, 15.6)], c)
        P.poly([(33, 14), (28, 5), (19, 2.4), (11, 6.6), (8, 14), (11, 21.4), (19, 25.6), (28, 23)], d)
        for i in range(13):
            x = 11 + i * 1.6
            for s in (-1, 1):
                P.line([(x, 14 + s * 6), (x - .6, 14 + s * (9.6 + 1.6 * math.sin(math.pi * i / 12)))], mix(d, '100c18', .3), .4)
        P.poly([(37, 14), (32.6, 9.4), (26, 6.8), (19, 5.6), (13, 8.4), (8.4, 13), (8.4, 15), (13, 19.6), (19, 22.4), (26, 21.2), (32.6, 18.4)], c)
        P.oval(21, 10.4, 8, 2.2, l)
        R = random.Random(seed)
        for _ in range(16):
            x, y = R.uniform(12, 28), R.uniform(8.5, 19.5)
            P.oval(x, y, .9, .8, mix(d, '100c18', .15) if not ring else 'e4c890')
            if ring:
                P.oval(x, y, .45, .4, d)
        P.line([(29, 14), (20, 13.4), (9, 14)], mix(d, '100c18', .25), .6)
        P.line([(37, 14.6), (34, 16)], '2a1c14', .6)
        P.eye(33, 11)
        P.eye(31, 14)
    return f


add(topdown(flat('a87a44', '7c5630', 'c89a60', 3, False)))
add(topdown(flat('7e7650', '5a5438', '9d9468', 8, True)))


def squid(P):
    c, l, d = 'd8a89c', 'f4ddd2', 'a8645c'
    for i, y in enumerate((9.6, 11.4, 13.2, 15, 16.8, 18.6)):
        P.line([(12, 11 + i * 1.2), (7, y), (2.4 if i % 2 else 3.6, y + (1.6 if i % 2 else -1.2))], c, 1.3)
    P.line([(12, 13), (5, 6), (1.8, 5)], d, .7)
    P.line([(12, 15.6), (5, 22), (1.8, 22.6)], d, .7)
    P.poly([(38, 14), (32, 5.4), (27, 8.4), (27, 19.6), (32, 22.6)], c)
    P.poly([(38, 14), (30, 9.4), (17, 9.2), (15.6, 14), (17, 18.8), (30, 18.6)], l)
    P.poly([(36, 14), (30, 16.4), (17, 17), (17, 18.8), (30, 18.6)], c)
    P.oval(14, 14, 3, 3.5, c)
    R = random.Random(2)
    for _ in range(18):
        P.oval(R.uniform(18, 33), R.uniform(10, 17.6), .4, .4, d)
    P.eye(14, 12, True, 'e8f0c0')


def eel(path, ws, c, l, deco, fin, eye, jaw):
    def f(P):
        pts = []
        for i in range(len(path) - 1):
            a, b, q, e = path[max(0, i - 1)], path[i], path[i + 1], path[min(len(path) - 1, i + 2)]
            for k in range(14):
                t = k / 14
                pts.append(tuple(.5 * (2 * b[j] + (q[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * q[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * q[j] + e[j]) * t ** 3) for j in (0, 1)))
        n = len(pts)
        w = lambda i: np.interp(i / n, np.linspace(0, 1, len(ws)), ws)
        for i in range(n - 1, 0, -1):
            x, y = pts[i]
            P.oval(x, y - .9, w(i) / 2, w(i) / 2, fin)
        for i in range(n - 1, 0, -1):
            x, y = pts[i]
            P.oval(x, y, w(i) / 2, w(i) / 2, c)
        for i in range(n - 1, 0, -1):
            P.oval(pts[i][0], pts[i][1] + w(i) * .2, w(i) * .24, w(i) * .2, l)
        deco(P, pts, w)
        jaw(P)
        P.eye(*eye)
    return f


def moray(P, pts, w):
    R = random.Random(5)
    for i in range(6, len(pts), 5):
        x, y = pts[i]
        P.oval(x + R.uniform(-.3, .3) * w(i), y + R.uniform(-.3, .3) * w(i), .8, .7, '4a2f16')


def ribbon(P, pts, w):
    P.line([(x, y - w(i) * .36) for i, (x, y) in enumerate(pts)], 'f7d23a', .9)


add(topdown(squid))
add(topdown(eel([(33, 8), (27, 7.6), (21, 11), (25, 16), (19, 21), (11, 18.6), (5, 22)], [5.4, 6, 6, 5.6, 4.6, 3, 1], 'c8a03a', 'e6cf74', moray, 'a07a28', (33, 7), lambda P: P.line([(36.4, 9), (32.6, 9.6)], '3a2412', .7))))
add(topdown(eel([(33, 6), (28, 6.4), (23, 11), (28, 15), (22, 20), (15, 14), (9, 19), (4, 16)], [3.2, 3.4, 3.4, 3.4, 3.2, 3, 2.4, 1], '2458c8', '4a88e8', ribbon, 'e8c22e', (33, 5), lambda P: (P.poly([(34, 5.4), (38, 4), (37, 6)], 'f7d23a'), P.poly([(34, 6.8), (37.4, 8.4), (35, 8)], 'f7d23a')))))
# --- ngừ, cờ xanh, khế, nục heo, mặt trăng
finlets = lambda c: (lambda P: [P.poly([(P.X(t), P.Y(t, s) - s * .5), (P.X(t) - 1.4, P.Y(t, s) + s * 1.3), (P.X(t) - 1.5, P.Y(t, s) - s * .5)], c) for t in (.74, .82, .9) for s in (-1, 1)])
add(fish(28, 13, 'tuna', '1f3358', '5a7ca0', 'eef0f0', fin='2c3f60', tail='lunate', tl=6.5, th=13, dorsal=((.3, .46, 3.4, 'tri'), (.56, .66, 4.2, 'tri')), anal=((.6, .7, 4, 'tri'),), behind=finlets('f0c832'), pec=5))
add(fish(24, 10, 'tuna', '1c2c68', '4a78c0', 'eaeef2', fin='2a3f90', tail='lunate', tl=6, th=13, dorsal=((.22, .66, 6.2, 'sail'),), anal=((.66, .78, 3, 'tri'),), behind=lambda P: P.poly([(P.X(.04), P.cy - 1.2), (P.X(-.28), P.cy + .2), (P.X(.04), P.cy + .9)], '2a3a5c'), pattern=bars([.4, .52, .64, .76], '7fb0e0', .7, -.8, .1), x1=32.6, pec=4.4))
add(fish(27, 13.5, ([(0, .3), (.1, .85), (.32, 1), (.7, .55), (1, .14)], [(0, .3), (.12, .6), (.4, .88), (.7, .55), (1, .14)]), '4a5460', 'a8b2ba', 'f0f0ec', fin='59636e', tail='lunate', tl=6, th=12, dorsal=((.3, .42, 2.2, 'spiny'), (.46, .92, 3.4, 'tri')), anal=((.52, .92, 3, 'tri'),), pec=6))
add(fish(29, 11.5, ([(0, .5), (.05, 1), (.15, 1.12), (.4, .9), (.75, .5), (1, .18)], [(0, .35), (.1, .75), (.35, .85), (.75, .45), (1, .18)]), '1f7a5a', '52b848', 'f6dc4a', fin='2a6ab0', tail='lunate', tailc='e8c838', tl=6.4, th=12.5, dorsal=((.08, .95, 3.4, 'long'),), anal=((.55, .92, 2, 'long'),), pattern=dots('2456a8', 26, .45, -.7, .5, .2, seed=9)))


def mola(P):
    c, l, d = '6e7f8e', 'aebac0', '46535f'
    P.poly([(20, 8), (14.6, .6), (12.4, 2), (13, 9)], d)
    P.poly([(20, 20), (14.6, 27.4), (12.4, 26), (13, 19)], d)
    P.oval(21.5, 14, 10.4, 9.4, c)
    P.poly([(13.4, 6.8), (10.4, 9), (9.4, 14), (10.4, 19), (13.4, 21.2)], d)
    P.oval(23, 17.6, 7, 4.8, l)
    P.oval(23, 8.6, 5.4, 1.9, '8b9ba8')
    R = random.Random(4)
    for _ in range(12):
        P.oval(R.uniform(14, 28), R.uniform(8, 20), .6, .5, 'c2ccd0')
    P.poly([(22, 13), (17.6, 12.4), (17.6, 16), (21.6, 15.6)], d)
    P.oval(31.6, 14.6, 1, .9, '3a4048')
    P.eye(28, 12, True, 'dfe6e2')


add(topdown(mola))


# --- đuối, nhám cưa, nhám búa, mập trắng, nhám voi
def ray(P):
    c, l, d = '7a6844', 'a08c5e', '564829'
    P.line([(14, 14), (7, 14.6), (1.4, 12.4)], d, 1)
    P.line([(9, 14.4), (7.6, 12.8)], 'e6dcb8', .7)
    P.poly([(35, 14), (30, 10), (23, 2.2), (16, 6), (12.4, 14), (16, 22), (23, 25.8), (30, 18)], c)
    P.poly([(33, 13.6), (27, 11), (22.6, 6), (18, 8.4), (16, 13.4)], l)
    P.oval(25, 14, 6.6, 3.1, mix(c, l, .5))
    R = random.Random(6)
    for _ in range(18):
        P.oval(R.uniform(16, 27), R.uniform(6, 22), .5, .5, 'd8c890')
    P.eye(29, 12)
    P.eye(29, 15)


add(topdown(ray))


def saw(P):
    x, cy = P.X(.05), P.cy
    P.poly([(x, cy - 1.1), (39.4, cy - .4), (39.4, cy + .8), (x, cy + 1.4)], '9a8a78')
    for i in range(6):
        for s in (-1, 1):
            P.line([(x + 1.4 + i * 1.5, cy + s * .8 + .2), (x + 1.7 + i * 1.5, cy + s * 2.2 + .2)], 'efe6d2', .6)


add(fish(23, 8.6, 'shark', '5d5046', '8f7f6e', 'e6dccb', tail='shark', tl=5, th=11, dorsal=((.46, .58, 4, 'shark'), (.72, .82, 3, 'shark')), anal=(), pelvic=2, pec=5, behind=saw, x1=30, mouth=0))


def hammer(P):
    P.poly([(P.X(.12), 10), (P.X(-.02), 5.6), (P.X(-.1), 6.2), (P.X(-.08), 21.4), (P.X(0), 22), (P.X(.12), 17.4)], '6f7884')
    P.line([(P.X(-.07), 7), (P.X(-.06), 21)], 'a4adb4', .8)
    P.eye(P.X(-.05), 7)


add(fish(27, 9.6, 'shark', '4f5863', '8c96a0', 'eceae4', tail='shark', tl=6, th=13, dorsal=((.34, .5, 6, 'shark'), (.8, .88, 2, 'shark')), anal=((.78, .86, 1.8, 'tri'),), pec=5.4, front=hammer, eye=None, mouth=0, x1=35.5))
gills = lambda c: (lambda P: [P.line([(P.X(.24 + i * .028), P.cy - 1.4), (P.X(.25 + i * .028), P.cy + 1.6)], c, .45) for i in range(4)])
teeth = lambda P: (gills('35404a')(P), P.line([(P.X(.05), P.cy + 1.6), (P.X(.16), P.cy + 2.8)], '7a2a2a', 1), [P.poly([(P.X(.06 + i * .03), P.cy + 1.4 + i * .3), (P.X(.075 + i * .03), P.cy + 2.7 + i * .3), (P.X(.09 + i * .03), P.cy + 1.6 + i * .3)], 'ffffff') for i in range(4)])
add(fish(31, 12, 'shark', '4a5a66', '7d909a', 'f6f4ee', tail='lunate', tl=6, th=14, dorsal=((.36, .52, 5.6, 'shark'), (.84, .9, 1.4, 'shark')), anal=((.82, .88, 1.4, 'tri'),), pec=6.4, front=teeth, gill=False, mouth=0, eye=.12, ey=-.14))
add(fish(33, 11, ([(0, .45), (.05, .7), (.25, 1), (.5, .92), (.8, .45), (1, .18)], [(0, .3), (.08, .7), (.3, .9), (.5, .82), (.8, .4), (1, .18)]), '2f4658', '4f7088', 'e8ece8', tail='shark', tl=5, th=14, dorsal=((.5, .62, 3.8, 'shark'), (.78, .84, 1.6, 'shark')), anal=(), pec=6, pattern=many(bars([.3, .4, .5, .6, .7, .8], '6f93a8', .4, -1, .1), dots('eef6f4', 40, .42, -.95, .1, .1, seed=12)), front=gills('24343f'), gill=False, eye=.1, ey=.0, mouth=2))


# --- ép, đèn lồng, mái chèo, mắt trống, vây tay
add(fish(29, 7, 'long', '33383e', '6a7278', 'a8aeb0', tail='fork', tl=5, th=8, dorsal=((.62, .92, 2.6, 'tri'),), anal=((.62, .92, 2.4, 'tri'),), pec=3.4, pattern=many(hline('d8dcda', -.2, .7, .1, 1.05), hline('22262a', .1, 1.1, .02, 1.05)), front=lambda P: (P.oval(P.X(.17), 10.2, 5, 1.2, 'b9b49c'), [P.line([(P.X(.03 + i * .055), 9.4), (P.X(.03 + i * .055), 11)], '4a463c', .5) for i in range(6)])))


def angler(P):
    c, d, l = '3c3446', '241e2e', '5c5068'
    P.poly([(12, 13), (5, 8.6), (6.4, 14), (5, 19.4), (12, 16)], d)
    for i in range(3):
        P.line([(12, 14.3), (6.4, 11 + i * 3.2)], l, .4)
    P.poly([(18, 7), (14, 3.4), (12.6, 8.6)], d)
    P.oval(20.5, 14.4, 10.6, 8.6, c)
    P.oval(20, 9.4, 6, 2, l)
    P.poly([(32, 11.6), (24.4, 15), (25, 19), (31, 19.6)], '180f1c')
    for i in range(4):
        P.poly([(31.4 - i * 1.9, 12.2 + i * .8), (30.2 - i * 1.9, 12.8 + i * .8), (30.6 - i * 1.7, 15.4 + i * .5)], 'f4eed8')
        P.poly([(31 - i * 1.6, 19.4 - i * .1), (29.8 - i * 1.6, 19.3 - i * .1), (30.4 - i * 1.6, 17)], 'f4eed8')
    P.poly([(19, 15.6), (14, 14.6), (13.6, 19), (18, 19.4)], d)
    P.line([(24, 7), (27, 2.6), (32, 2.4), (34.4, 5)], l, .8)
    P.oval(34.6, 6, 2, 2, '6ff0d8')
    P.oval(34.6, 6, 1, 1, 'f2fffa')
    P.eye(26, 10, True, 'b8d8c8')


def oarfish(P):
    pts = [(33 - i * .5, 13 + 3.4 * math.sin(i * .13)) for i in range(62)]
    for i in range(3, 61, 2):
        x, y = pts[i]
        P.line([(x, y - 1), (x - 1, y - 4.6)], 'e0402e', .8)
    for dx, dy in ((3, -10), (0, -10.6), (-3, -10)):
        P.line([(32, 11), (32 + dx * .5, 6), (32 + dx * 1.3, 13 + dy)], 'e8503a', .8)
    P.line([(30, 16), (28, 21), (22, 25)], 'e8503a', .7)
    P.oval(21.6, 25, 1.1, .8, 'e8503a')
    for i in range(60, -1, -1):
        w = 2.3 * min(1, (62 - i) / 26)
        P.oval(pts[i][0], pts[i][1], w, w, 'b8c6d2')
    for i in range(60, -1, -1):
        w = 2.3 * min(1, (62 - i) / 26)
        P.oval(pts[i][0], pts[i][1] - w * .3, w * .5, w * .4, 'eef4f6')
    for i in range(6, 58, 4):
        P.line([(pts[i][0], pts[i][1] - .4), (pts[i][0] - .5, pts[i][1] + 1.4)], '5a6c80', .5)
    P.oval(33.4, 13.2, 2.8, 2.7, 'c4d0da')
    P.line([(36, 14), (34, 15)], '3a4452', .6)
    P.eye(34, 12)


add(topdown(angler))
add(topdown(oarfish))
add(fish(24, 10.5, 'head', '2f2a28', '54483e', '7a6a58', tail='fork', tl=5, th=8, dorsal=((.56, .74, 2.6, 'round'),), anal=((.6, .76, 2.4, 'round'),), pec=6, scales='332c28', eye=None, gill=False, front=lambda P: (P.oval(P.X(.17), 12.2, 4.8, 3.6, '9fdcd8'), P.oval(P.X(.14), 10.8, 2.6, 1.2, 'e6fbf8'), P.oval(P.X(.2), 12, 1.6, 2, '3fae5a'), P.oval(P.X(.2), 11, 1, .8, 'a8f0a0')), mouth=2, colors=18))


def lobes(P):
    for x, y, s in ((27, 18, 1), (18, 18.4, 1), (16, 8, -1), (15, 19.6, 1)):
        P.line([(x, y - s * 2), (x - 1.6, y + s * 1.6)], '3a5068', 2)
        P.oval(x - 2.4, y + s * 3, 2.3, 1.7, '56748c')


add(fish(29, 12, 'long', '26384c', '3f5c74', '6a8494', tail='round', tl=5.5, th=11, dorsal=((.3, .44, 4, 'round'),), anal=(), pelvic=0, pec=0, behind=lobes, scales='22334a', pattern=blobs('d8e4e4', [(.34, -.3, 1, .8), (.46, .2, 1.2, .8), (.55, -.4, 1, .7), (.64, .1, 1.1, .8), (.74, -.3, .9, .7), (.84, .15, 1, .7), (.94, -.2, .8, .6)]), mouth=3.4, iris='bfe6b0'))
assert len(F) == 80, len(F)


# ------------------------------------------------------------ rác
def can(tin, label, band):
    def f(P):
        P.poly([(12, 11), (12, 22), (15, 24.4), (20, 25.2), (25, 24.4), (28, 22), (28, 11)], label)
        P.poly([(12, 15.4), (15, 17.6), (20, 18.4), (25, 17.6), (28, 15.4), (28, 19), (25, 21.2), (20, 22), (15, 21.2), (12, 19)], band)
        P.poly([(12, 11), (14.6, 11), (14.6, 24), (12, 22)], mix(label, '100c18', .3))
        P.poly([(25.6, 11), (28, 11), (28, 22), (25.6, 24)], mix(label, '100c18', .22))
        P.line([(12, 22), (15, 24.4), (20, 25.2), (25, 24.4), (28, 22)], tin, 1)
        P.oval(20, 11, 8, 3.2, tin)
        P.oval(20, 11.3, 6.6, 2.3, '2c2430')
        P.oval(16, 6, 3, 5.2, mix(tin, '100c18', .25))
        P.oval(16.6, 5.8, 2.1, 4.3, tin)
        P.line([(15.6, 3), (17.6, 8.4)], 'ffffff', .6)
    return f


def flatcan(P):
    P.poly([(7, 14), (7, 20), (12, 23.4), (28, 23.4), (33, 20), (33, 14)], '3f6a8c')
    P.poly([(7, 17), (12, 20), (28, 20), (33, 17), (33, 18.6), (28, 21.8), (12, 21.8), (7, 18.6)], 'e8c04a')
    P.oval(20, 14, 13, 4.4, 'c4ccd0')
    P.oval(20, 14.2, 11, 3.2, '33282a')
    P.line([(13, 15), (18, 13.4), (24, 15), (28, 13.6)], 'e6e2d0', .8)
    P.line([(16, 12.6), (16.4, 16)], 'e6e2d0', .6)
    P.line([(21, 12.8), (21, 16)], 'e6e2d0', .6)
    P.poly([(8, 12), (6.4, 3.6), (12, 2.4), (22, 5), (25, 10.6), (16, 9.8)], 'a4b0b8')
    P.poly([(9.4, 10.6), (8.4, 5), (12.4, 4.2), (20.6, 6.2), (22.4, 9.4), (15.6, 8.8)], 'dfe6e8')
    P.eye(28, 13)


def boot(P):
    c, l, d = '5c4632', '86694a', '382a1f'
    P.poly([(11, 4), (21, 4), (21.4, 13), (30, 15.6), (33.6, 19.6), (33.4, 22), (11.4, 22), (12, 13)], c)
    P.poly([(17, 5), (20.4, 5), (20.8, 13.6), (29, 16.2), (31.6, 19), (22, 17.6), (17, 14)], l)
    P.poly([(10.6, 21.6), (34, 21.6), (33.6, 24.4), (18.4, 24.4), (17.4, 23.4), (16.6, 25.4), (10.8, 25.4)], d)
    P.oval(16, 4.2, 5.2, 1.8, l)
    P.oval(16, 4.4, 4, 1.1, '241a14')
    for i in range(4):
        P.line([(18, 7.6 + i * 2.4), (21.6, 8.6 + i * 2.3)], 'd6c49a', .6)
    P.line([(30, 17.6), (33, 18.8), (31, 20.6)], '241a14', 1.1)
    P.poly([(12, 12), (15.4, 12.6), (14.6, 16), (12, 15)], '6d7d3e')
    P.line([(13, 15), (12.6, 19)], '6d7d3e', .9)


def paper(P):
    c, l, d = 'dcd2b8', 'f6f0de', 'a89a7c'
    P.poly([(7, 16), (11, 12.4), (9.6, 7), (17, 7.4), (20, 2.6), (24, 6), (30, 4), (30, 10), (34, 13.6), (30, 17), (31, 22), (25, 22), (20, 25.6), (16, 22.6), (10, 23)], c)
    P.poly([(9.6, 7), (17, 7.4), (20, 2.6), (23, 10), (17, 14), (11, 12.4)], l)
    P.poly([(23, 10), (30, 10), (34, 13.6), (30, 17), (24, 17)], l)
    for a in ([(17, 7.4), (18, 14), (12, 21.6)], [(23, 10), (17, 14), (24, 17), (26, 23)], [(24, 17), (30, 18)], [(20, 3.6), (23, 10), (31, 11)]):
        P.line(a, d, .6)
    P.line([(19, 18.4), (22.6, 19.4)], '5a5468', .6)
    P.line([(18.6, 20.4), (21.6, 21.2)], '5a5468', .6)
    P.line([(25.6, 12.8), (28.6, 13.4)], '5a5468', .6)


F += [topdown(can('c8d0d0', 'b8402e', 'ece4d0')), topdown(flatcan), topdown(boot), topdown(paper)]

sheet = Image.new('RGBA', (W * COLS, H * math.ceil(len(F) / COLS)))
for i, im in enumerate(F):
    sheet.paste(im, (i % COLS * W, i // COLS * H))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
sheet.save(OUT)
print(sheet.size, len(F))
