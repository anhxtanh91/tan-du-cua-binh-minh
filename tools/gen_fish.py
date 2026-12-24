"""Vẽ 80 loài thuỷ sản và 4 món rác câu được -> assets/hd2d/fish/fish.png (ô 80 x 56, 10 ô mỗi hàng).

Hình vẽ riêng cho game, dựng bằng bút trong tools/fish_pen.py.
Thứ tự ô = thứ tự trong web3d/src/ch1/fishData.js. Chạy: python3 tools/gen_fish.py [số ô…]
"""
import math
import os
import random
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image

from fish_pen import H, K, W, XX, YY, Fish, Pen, bars, blobs, cheek, dark, dots, hline, light, mix, patch, ring, spline, whiskers

COLS = 10
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'hd2d', 'fish', 'fish.png')
MAKE = []


def item(f):
    MAKE.append(f)
    return f


def fish(*a, front=None, over=None, **k):
    """over: vẽ thêm sau cùng, đè lên mắt và vây ngực."""
    def f():
        P = Fish(*a, front=front, **k)
        if over:
            over(P)
        return P
    MAKE.append(f)


def many(*fs):
    return lambda P: [f(P) for f in fs]


ADI = (.83, .895, 2, 'round')                                    # vây mỡ của họ cá hồi

# ------------------------------------------------------------ 0-9
fish(19, 14, 'deep', '2f9fa0', '5ed2c4', 'f6c2c8', fin='d8ecf4', tip='ffffff', tl=6.5, th=11, dors=((.34, .72, 5, 'tri'),), anal=((.5, .82, 4, 'tri', 'f08a98', 'fde4e8'),), tailc=('ee8898', 'fde0e4'), scale=1.7,
     pat=patch('ee7f92', [(.14, .35), (.4, .6), (.6, 1.1), (.2, 1.1)], .4, .75))
fish(22, 11, 'trout', '2a8f9c', '66cfcb', 'f8f0ec', fin='f0908c', tip='fde6e0', tl=7, th=11, dors=((.38, .62, 4, 'tri'),), anal=((.58, .84, 4.6, 'round'),), scale=1.6,
     pat=[bars([.42, .54, .66, .78, .9], '2f86a8', 1.1, -.7, .35, soft=.2, alpha=.7), blobs('f4a59c', [(.36, .55, 2.4, .9), (.2, .5, 1.4, .8)], .4, .8)])
fish(23, 15, 'carp', '3a3426', 'a58a4e', 'efe3bd', fin='6a5a3c', tip='a8987a', tl=7.5, dors=((.28, .72, 4.4, 'long'),), scale=2, pat=patch('33301f', [(.3, -1.1), (.5, -.6), (.9, -.6), (1, -1.2)], .5, .5))
fish(26, 11.5, 'trout', '2c3038', '7c868c', 'f4f2ec', fin='5a5560', tip='a8a4a8', tl=8, th=12, dors=((.4, .6, 4.4, 'tri'),), anal=((.64, .82, 3.2, 'tri', 'e07a34', 'f6c08c'),), scale=1.7, pat=hline('ec8a3c', .3, 1.5, .24, .98, soft=.3))
fish(25, 15.5, 'carp', '25242c', '9a7430', 'ecd9a2', fin='30414c', tip='6f8a98', tl=8, th=13, dors=((.28, .74, 5, 'long'),), scale=2.1, scalec='2a2018', lip='e2c993', over=whiskers('e2c993', [[(-1.6, 1.8), (-1.2, 3.2), (-.3, 4.2)]]))
fish(26, 14, 'carp', 'b82418', 'e2492c', 'fdf4ea', fin='b03a26', tip='ee9a80', tl=7.6, th=12, dors=((.32, .74, 4.4, 'long'),), scale=2, scalec='8c1c14', k=(.3, .16), lip='f0dcc4', line='4a1a14',
     pat=[patch('fbf2e6', [(-.05, -.2), (.1, -.5), (.24, -.2), (.3, .4), (.2, 1), (-.05, 1)], .25, .95), patch('fdf6ee', [(.44, .1), (.56, -.3), (.64, .1), (.55, .5)], .25, .9)], over=whiskers('f0dcc4', [[(-1.4, 2), (-1.2, 3.2), (-.4, 4)]]))
fish(16, 13.5, 'round', 'cc1f1c', 'ee4a34', 'fff2e4', fin='f3c33a', tip='fff0c8', tl=11, th=15, tail='veil', tailc=('e23a2a', 'fdf3ee'), dors=((.24, .74, 5.6, 'round'),), anal=((.6, .84, 4.4, 'tri', 'f4e4dc', 'ffffff'),), pelv=(.5, 4), scale=1.7, eye=(.2, -.12, 2),
     pat=patch('fff6ee', [(.36, .1), (.6, -.5), (.82, .1), (.6, .8), (.36, .8)], .3, .9))
fish(16, 13.5, 'round', '241f1c', '4c4034', '7c6a52', fin='3c3228', tip='7c6a50', tl=11, th=15, tail='veil', dors=((.24, .74, 5.6, 'round'),), anal=((.6, .84, 4.2, 'tri'),), pelv=(.5, 4), scale=1.7, line='17120f', eye=None,
     over=lambda P: (P.ball(P.X(.16), 11.8, 3.4, 3.2, '6a5a44', a=-.2), P.eye(P.X(.08), 11.6, 2.3, 'c4d4ec')))


@item
def ranchu():
    P = Fish(17, 14.5, [(0, .62, .6), (.16, 1, .92), (.4, 1, 1), (.78, .72, .8), (1, .34, .34)], 'c8401e', 'f0d8c4', 'ffffff', fin='3a3a56', tip='c4c8e0', tl=9, th=14, tail='veil', dors=(), anal=((.62, .84, 4.4, 'tri'),), pelv=(.5, 4), scale=1.9, eye=None, gill=None, mouth=0, line='3a1a18',
             pat=[patch('ee6a34', [(.3, -.7), (.6, -1.1), (.86, -.8), (.6, -.4)], .3, .9), blobs('221c24', [(.42, -.62, 1.5, 1.1), (.62, -.45, 1.3, 1), (.8, -.3, 1.3, 1), (.55, -.05, .9, .7)], .15)])
    for t, y, r in ((.3, -5, 2.6), (.1, -4.6, 2.7), (-.03, -2, 2.5), (.36, -1.4, 2.3), (.32, 2.4, 2.3), (.02, 1.6, 2.4), (.16, 3.6, 2.6), (.16, -1, 3.8)):
        P.ball(P.X(t), P.cy + y, r, r * .92, 'e8542c', edge=.22, vol=.9, r=1)
    P.eye(P.X(.14), P.cy - .8, 1.9, 'f6e3a6')
    P.stroke([(P.X(-.09), P.cy + 2.1), (P.X(-.02), P.cy + 2.7), (P.X(.05), P.cy + 2.4)], P.line, .4)
    return P


fish(20, 8, 'long', '9a7426', 'd8b456', 'dff2f0', fin='c08a2c', tip='f0d486', tl=6, th=8, tail='square', dors=((.68, .9, 3, 'round'),), anal=((.6, .9, 3.2, 'round'),), pelv=(.46, 1.6), pec=(.32, .2, 3), eye=(.13, -.1, 1.7), scale=1.4, pat=hline('f8e9a8', -.3, .7, .28, 1, soft=.2))


# ------------------------------------------------------------ 10-19
@item
def crayfish():
    P, c, d = Pen('4a0b10'), 'd8281e', 'a01418'
    for s in (-1, 1):
        P.limb([(20 + s, 8), (20 + s * 1.6, 4), (20 + s * 3, .9)], [.6, .3], c, edge=.2)
        for i in range(4):
            P.limb([(20 + s * 2.6, 12 + i * 1.5), (20 + s * 6.4, 11.6 + i * 2), (20 + s * 8, 14 + i * 2.1)], [.9, .7, .35], d, edge=.25)
        P.limb([(20 + s * 3, 10.5), (20 + s * 6, 10), (20 + s * 6.8, 7.6)], [1.8, 2, 1.6], c)
        P.shape([(20 + s * 5.8, 8.6), (20 + s * 4.6, 5.4), (20 + s * 5.6, 1.8, 1), (20 + s * 6.8, 4.4), (20 + s * 7.2, 5), (20 + s * 8, 1, 1), (20 + s * 10, 3.6), (20 + s * 9.4, 7.4), (20 + s * 7.6, 9)], c, r=1.2)
        P.spots([(20 + s * 8.2, 6 - i, .3, .25) for i in range(3)], light(c, .5), alpha=.8)
    for a, n in ((-1, 4.6), (-.5, 5), (0, 4.6), (.5, 5), (1, 4.6)):
        x, y = 20 + math.sin(a) * 1.4, 22.4
        P.shape([(x - .5, y), (x + math.sin(a) * n - 1.3, y + math.cos(a) * n * .7), (x + math.sin(a) * n, y + math.cos(a) * n), (x + math.sin(a) * n + 1.3, y + math.cos(a) * n * .7), (x + .5, y)], 'e23a26', r=.8)
    for i in range(6):
        P.ball(20, 22.4 - i * 1.5, 2.3 + i * .16, 1.35, c if i % 2 else 'ee5a34', edge=.3, r=.8)
    P.shape([(20, 5.6, 1), (21.6, 8.4), (23.4, 11), (22.9, 14.6), (20, 15.6), (17.1, 14.6), (16.6, 11), (18.4, 8.4)], 'e43c26')
    P.stroke([(17.6, 12), (20, 13.2), (22.4, 12)], 'f58a54', .4, .7, .1)
    for s in (-1, 1):
        P.eye(20 + s * 1.9, 8.6, .85, '2a1420', look=(0, 0))
    return P


def leg(P, x, y, a, n, w, c, claws=3):
    d = (math.cos(a), math.sin(a))
    P.limb([(x, y), (x + d[0] * n * .6, y + d[1] * n * .6), (x + d[0] * n, y + d[1] * n)], [w, w * 1.15, w * .8], c)
    for i in range(claws):
        b = a + (i - (claws - 1) / 2) * .5
        P.limb([(x + d[0] * n, y + d[1] * n), (x + d[0] * n + math.cos(b) * 1.5, y + d[1] * n + math.sin(b) * 1.5)], [.8, .25], light(c, .25), edge=.2)


@item
def softshell():
    P, c, e = Pen('2c3a10'), 'a8b43c', '7e8f2a'
    for s in (-1, 1):
        leg(P, 20 + s * 5, 10, -math.pi / 2 + s * 1.1, 4.6, 3, c)
        leg(P, 20 + s * 4.6, 21, math.pi / 2 - s * .75, 4.8, 3, c)
    P.limb([(20, 23), (20, 27)], [1.8, .4], c)
    P.limb([(20, 9), (20, 5), (20, 3)], [3.4, 3, 2.4], c)
    P.limb([(20, 3), (20, .8)], [1.2, .8], c)
    P.shape([(20, 6.4), (25, 8.4), (27.6, 14), (26, 21), (20, 24.6), (14, 21), (12.4, 14), (15, 8.4)], e, r=1.4)
    m = P.shape([(20, 7.8), (24.4, 9.6), (26, 14.4), (24.6, 20), (20, 22.8), (15.4, 20), (14, 14.4), (15.6, 9.6)], 'b8c84a', r=2.4, edge=.15)
    P.spots([(18, 11.6, 3.4, 2)], 'f2f8b0', alpha=.6, soft=.8, mask=m)
    R = random.Random(3)
    P.spots([(R.uniform(14.4, 25.6), R.uniform(9, 22), .28, .28) for _ in range(46)], '6f8024', alpha=.75, mask=m)
    P.stroke([(20, 9), (20, 15), (20, 21.6)], '8a9a30', .45, .6, .2)
    for s in (-1, 1):
        P.eye(20 + s * 1.15, 3.6, .55, '1c1c14', look=(0, 0))
    return P


@item
def snapping():
    P, c = Pen('1f1209'), '6a4a2c'
    for s in (-1, 1):
        leg(P, 20 + s * 6, 9, -math.pi / 2 + s * 1.05, 4.2, 3.4, c, 4)
        leg(P, 20 + s * 5.4, 19.6, math.pi / 2 - s * .95, 4.4, 3.4, c, 4)
    P.limb([(20, 21), (20.3, 25), (20, 27.6)], [2.6, 1.4, .3], c)
    P.shape([(20, .8, 1), (22.6, 3), (23, 6), (20, 8), (17, 6), (17.4, 3)], '5a4a30')
    pts = [(20, 5.4), (25.4, 7), (28, 12.6), (27.4, 17.6), (26.6, 20.8, 1), (24.8, 20.6), (23.8, 23.4, 1), (21.8, 22), (20, 24.2, 1), (18.2, 22), (16.2, 23.4, 1), (15.2, 20.6), (13.4, 20.8, 1), (12.6, 17.6), (12, 12.6), (14.6, 7)]
    P.shape(pts, '4f2e18')
    m = P.mask(spline([(20, 6.8), (24.6, 8.2), (26.4, 13), (25.4, 18.4), (20, 20.6), (14.6, 18.4), (13.6, 13), (15.4, 8.2)]))
    for cx, cy, a, b in [(20, 9, 2, 1.7), (20, 13, 2.2, 1.9), (20, 17.2, 2, 1.8)] + [(20 + s * x, y, a, b) for s in (-1, 1) for x, y, a, b in ((3.9, 10.4, 1.7, 2), (4.3, 14.8, 1.8, 2), (3.4, 18.6, 1.4, 1.2))]:
        P.ball(cx, cy, a, b, 'a8683a', edge=.25, r=.9, vol=1.2)
        P.spots([(cx, cy - b * .15, a * .55, b * .5)], '6e3e20', alpha=.65, soft=.3)
    P.spots([(17.6, 9, 3, 1.6)], 'ffdca0', alpha=.3, soft=.8, mask=m)
    for s in (-1, 1):
        P.eye(20 + s * 1.7, 3.9, .7, 'd8a83a', look=(0, 0))
    return P


@item
def tadpole():
    P = Pen('1a2a30')
    P.shape([(22, 11.6), (15, 9.6), (8, 11.6), (4.4, 14.6, 1), (10, 16.6), (16, 17.6), (22, 16.6)], 'b8d4d6', r=1.4)
    P.limb([(22, 14.2), (13, 13.8), (5.6, 14.5)], [3.6, 1.8, .4], '55747a', edge=.2)
    P.ball(26, 14, 7, 5.8, '3f5f66', r=2.2)
    P.spots([(26, 17.4, 4.6, 1.8)], 'b8d0cc', alpha=.55, soft=.6)
    P.spots([(24.6, 10.6, 3, 1)], 'ffffff', alpha=.45, soft=.4)
    P.stroke([(32.6, 15.4), (31.2, 16.2), (30, 16)], P.line, .4)
    P.eye(28.6, 12.8, 2.1)
    return P


@item
def frog():
    P, c, d = Pen('17380c'), '62b81e', '4a9a14'
    for s in (-1, 1):
        P.limb([(20 + s * 4, 20), (20 + s * 8.4, 18), (20 + s * 7, 24.4)], [4, 3.6, 2.2], d)
        for a in (.2, .8, 1.4):
            P.limb([(20 + s * 6.8, 24.8), (20 + s * (6.8 + 2.4 * math.cos(a)), 24.8 + 2 * math.sin(a))], [.9, 1], d, edge=.2)
        P.limb([(20 + s * 5, 10), (20 + s * 9, 9.6), (20 + s * 9.4, 5.4)], [2.4, 2.2, 1.6], d)
        for a in (-2.4, -1.5, -.6):
            P.limb([(20 + s * 9.4, 5.2), (20 + s * (9.4 - 1.9 * math.cos(a) * -1), 5.2 + 2 * math.sin(a))], [.8, .95], d, edge=.2)
    m = P.shape([(20, 1.8), (23.8, 4.4), (26.2, 9.4), (26, 17), (23.8, 23), (20, 24.6), (16.2, 23), (14, 17), (13.8, 9.4), (16.2, 4.4)], c, r=2.6)
    for s in (-1, 1):
        P.stroke([(20 + s * 2.4, 5), (20 + s * 4.2, 11), (20 + s * 2.6, 22)], 'c0ec5a', .7, .75, .2, m)
        P.spots([(20 + s * 5, 14, 1, 1.6), (20 + s * 4.6, 19, .8, 1.1)], '3a8410', alpha=.6, soft=.2, mask=m)
        P.ball(20 + s * 4.6, 6.6, 1.9, 2, '76cc2a', edge=.3, r=.8)
        P.eye(20 + s * 5, 6.4, 1.15, 'f2c23c', look=(0, 0))
    P.spots([(18, 12, 2, 4)], 'f0ffb0', alpha=.35, soft=1, mask=m)
    return P


def gobylips(P):
    P.shape([(P.X(.1), 17.6), (P.X(-.1), 17.8), (P.X(-.16), 14.6), (P.X(-.06), 12.4), (P.X(.02), 14.6)], 'f0e2b0', r=.9)
    P.shape([(P.X(.14), 10.2), (P.X(-.04), 9.2), (P.X(-.15), 10.4), (P.X(-.06), 12.6), (P.X(.1), 14)], 'e6d49a', r=.9)
    P.shape([(P.X(.12), 13.4), (P.X(-.05), 12.8), (P.X(.0), 15.2)], '4a1c1a', edge=.2, vol=0)


fish(20, 11, [(0, .3, .3), (.12, .9, .8), (.32, 1, 1), (.7, .52, .56), (1, .28, .28)], '6f5c2c', 'b39a54', 'f0e0a8', fin='8a7238', tip='d8c480', tl=7, th=9.6, tail='round', dors=((.32, .48, 4, 'spiny'), (.54, .84, 4.2, 'round')), anal=((.6, .84, 3.2, 'round'),), pec=(.36, .3, 6), eye=(.19, -.5, 1.9), mouth=0,
     pat=[bars([.42, .58, .74, .9], '4d3e1c', 1.8, -1, .1, soft=.3, alpha=.75)], front=gobylips)
fish(23, 9, 'long', '7c6c32', 'bca858', 'f2e6b4', fin='a8924a', tip='e2d294', tl=6, th=8.5, tail='square', dors=((.44, .64, 4, 'tri'),), pelv=(.55, 2.4), pec=(.28, .3, 3.6), eye=(.17, -.28, 1.6), lip='ead9a0', mouth=.05, my=.3,
     pat=[blobs('4e4218', [(.4, -.35, 1.2, .9), (.55, -.2, 1.2, .9), (.7, -.35, 1.1, .8), (.85, -.2, 1, .8)], .2, .8), dots('5a4c1e', 16, .28, -.8, .2, .1)], over=whiskers('ead9a0', [[(-.6, 1.6), (.4, 3), (0, 4.4)], [(-1.6, 2), (-1.6, 3.6), (-2.6, 4.8)]]))
fish(25, 14, [(0, .2, .34), (.08, .5, .66), (.24, .92, .96), (.42, 1, 1), (.72, .56, .62), (1, .22, .24)], '232226', '4c4a48', 'e6c878', fin='34323a', tip='7c7880', tl=6, th=8.6, tail='round', tailc=('8a7440', 'd8bc74'), dors=((.36, .46, 4.6, 'round'),), anal=((.5, .95, 2.4, 'low'),), pec=(.34, .3, 4.6), eye=(.2, -.3, 1.6), lip='e0bc68', mouth=.2, my=.36, k=(.34, .22), line='17151a',
     pat=[patch('ecc868', [(-.05, .2), (.16, .5), (.34, .66), (.34, 1.1), (-.05, 1.1)], .3, .85), patch('f4ecd8', [(.27, -.2), (.31, -.1), (.31, .4), (.27, .4)], .12, .8)], over=whiskers('3c3a40', [[(-1.4, 1), (.8, 3), (-1, 6), (-6, 8.4), (-10, 8.2)], [(-1, -.6), (1.6, -2), (1.2, -4.4)]], .55))
fish(26, 11.5, 'long', '33341c', '6a6a34', 'd8d2a0', fin='3e4022', tip='7c7e48', tl=7, th=11, tail='round', dors=((.3, .95, 3.4, 'long'),), anal=((.52, .95, 2.8, 'long'),), scale=1.5, eye=(.13, -.25, 1.6), iris='c4a4d8', mouth=.16,
     pat=[blobs('4a3c1c', [(.36, .3, 1.9, 1.9), (.52, .34, 1.9, 1.9), (.68, .3, 1.7, 1.7), (.83, .3, 1.4, 1.4)], .25, .85), dots('cfca8c', 14, .4, -.8, -.2, .3), hline('2a2a14', -.05, .7, .02, .3)])
fish(19, 15.5, 'deep', '4a62b4', '8a9ae0', 'f0d0b4', fin='2f9ab4', tip='8fe0ec', tl=7, th=11, dors=((.22, .58, 4.4, 'spiny'), (.58, .88, 4, 'round')), scale=1.7, pat=[bars([.4, .54, .68, .82], '5a62b8', 1.5, -1, .5, soft=.3, alpha=.65), blobs('1c2050', [(.27, -.25, 1.2, 1.2)], .15), patch('f2a874', [(.12, .5), (.36, .7), (.4, 1.1), (.1, 1.1)], .5, .7)])

# ------------------------------------------------------------ 20-29
fish(23, 12, 'snap', '2f7a26', '9cc43e', 'f6ecb4', fin='d8902c', tip='f8d88a', tl=7, th=11, dors=((.26, .56, 5, 'spiny', '6fa83a', 'e4e88a'), (.6, .84, 3.4, 'tri', '6fa83a', 'e4e88a')), scale=1.5, eye=(.16, -.2, 1.6), iris='f2e49a', pat=[bars([.34, .47, .6, .73, .86], '1f6420', 1.6, -1.1, .3, soft=.2, alpha=.85), hline('f2b03c', .75, 1.4, .2, .9, soft=.4)])
fish(24, 14, 'trout', '1f6a24', '5ca83a', 'f6f4e0', fin='7a5a2c', tip='b8904c', tl=8, th=12, tail='square', dors=((.32, .52, 3.4, 'spiny'), (.55, .82, 5, 'round')), scale=1.7, eye=(.15, -.22, 1.8), iris='7a4a8c', mouth=.24, my=.06, pat=[hline('1c4c1c', .06, 1.4, .28, 1, soft=.3, alpha=.7), dots('1c4c1c', 14, .5, -.75, -.15, .34)])
fish(20, 15.5, 'deep', '4a5078', '7c86ac', 'c4bcd8', fin='a868d8', tip='f0b8f4', tl=7, th=12, tail='square', dors=((.22, .94, 4.4, 'spiny'),), anal=((.58, .92, 4.4, 'tri'),), scale=1.8, pat=[patch('c89ae8', [(.3, .3), (.5, .2), (.56, .6), (.34, .7)], .4, .7), bars([.46, .62, .78], '3e446c', 1.2, -1, .4, soft=.4, alpha=.45)])
fish(27, 13, [(0, .1, .3), (.1, .3, .5), (.22, .66, .74), (.46, 1, 1), (.76, .74, .74), (1, .34, .34)], '3c4220', '6e7240', 'f0ecd0', fin='565628', tip='9c9a5c', tl=6.4, th=11, dors=((.7, .94, 4.6, 'round'),), anal=((.7, .92, 4.2, 'round'),), eye=(.23, -.44, 1.5), iris='e8d47a', mouth=.27, my=.12, gill=.35, k=(.4, .3), pat=[dots('f4f2d4', 26, .75, -.8, .35, .4, soft=.08, gap=2.1), patch('3c4220', [(.1, -.1), (.3, -.1), (.34, .3), (.2, .1)], .3, .5)])
fish(22, 8.4, 'trout', '8a7434', 'e0c872', 'fbf8ee', fin='d8dcd0', tip='ffffff', tl=6.6, th=9, dors=((.44, .62, 4, 'tri'),), scale=1.4, eye=(.13, -.1, 1.6), pat=[hline('f6e6a0', -.05, .8, .24, 1), hline('ffffff', .3, .9, .24, 1, soft=.3)])
fish(25, 11, 'trout', '2c7024', '7cb834', 'f6f4d4', fin='e8a828', tip='f8e08c', tl=7.6, th=11, dors=((.36, .6, 5, 'tri'),), scale=1.5, eye=(.13, -.15, 1.7), pat=[patch('f4e636', [(.3, -.2), (.38, .1), (.34, .4), (.27, .2)], .2, .95), hline('d8e86a', -.1, .8, .4, 1, soft=.3)])
fish(25, 11, 'trout', '7a5e28', 'cfa85c', 'f8eed4', fin='b98a3c', tip='e8cc84', tl=7, th=10.5, dors=((.38, .58, 4.2, 'tri'), ADI), eye=(.13, -.12, 1.7), pat=[blobs('6a52a8', [(t, .05, .85, 1.8) for t in (.33, .45, .57, .69, .81, .92)]), dots('4a3416', 18, .36, -.95, -.4)])
fish(25, 11, 'trout', '4c3426', '8c6248', 'f0dcc4', fin='7c5a4a', tip='b89a88', tl=7, th=10.5, dors=((.38, .58, 4.2, 'tri'), ADI), eye=(.13, -.12, 1.7), pat=[dots('ee6a3c', 20, .5, -.35, .4, .3, seed=4), dots('f4dcc0', 18, .36, -.95, -.35, .28, seed=8)])
fish(25, 11, 'trout', '9a4a12', 'e88c24', 'fbe4a0', fin='d8641e', tip='f8b464', tl=7, th=10.5, dors=((.38, .58, 4.6, 'round'), ADI), eye=(.13, -.12, 1.7), pat=[hline('e2441e', .12, .9, .28, .98), blobs('8a2c14', [(t, .1, .8, 1.7) for t in (.33, .45, .57, .69, .81, .92)]), dots('5a2408', 14, .35, -.95, -.45)])
fish(27, 13.5, 'trout', '5a6a34', 'a8b070', 'f4ecc8', fin='a86a30', tip='dca870', tl=7.4, th=12, tail='square', dors=((.42, .6, 4.4, 'round'), ADI), scale=1.5, eye=(.14, -.24, 1.5), mouth=.2, pat=[dots('33401c', 46, .36, -.95, .3, .1, seed=11, gap=1.4), patch('e89a78', [(.6, .3), (.8, .1), (.98, .3), (.8, .8)], .6, .5)])


# ------------------------------------------------------------ 30-39
def hookjaw(P):
    x = P.X
    P.shape([(x(.2), 14.6, 1), (x(.06), 14.4), (x(-.02), 15.6, 1), (x(.02), 17.2), (x(.2), 17.4, 1)], '5a1a1c', edge=.2, vol=0)
    P.shape([(x(.24), 11.4), (x(.1), 11.2), (x(-.04), 12), (x(-.095), 14.8, 1), (x(-.01), 14.2), (x(.12), 14.4), (x(.24), 15)], '66762e', r=.9, edge=.3)
    P.shape([(x(.24), 16.8), (x(.1), 17.2), (x(-.03), 15.6, 1), (x(-.02), 17.8), (x(.08), 19.4), (x(.24), 19.4)], '76843a', r=.9, edge=.3)


fish(26, 14.5, [(0, .3, .5), (.12, .56, .74), (.36, 1.04, .94), (.52, .96, .98), (.78, .56, .6), (1, .28, .28)], '4a5a1e', '7c8438', 'e0533c', fin='7c7448', tip='b4ac84', tl=7, th=12, dors=((.42, .58, 4.4, 'tri'), ADI), scale=1.6, eye=(.2, -.26, 1.4), mouth=0, line='18301e', k=(.36, .34),
     pat=[patch('e04a34', [(.34, .3), (.54, .5), (.84, .15), (.8, .9), (.5, 1.1), (.34, .9)], .5, .85)], front=hookjaw)
fish(26, 18, [(0, .1, .2), (.12, .5, .5), (.38, 1, .92), (.72, .58, .6), (1, .2, .2)], '4a4470', '9c90bc', 'ecd0dc', fin='54507c', tip='8c88b4', tl=8, th=15, dors=((.36, .56, 5.4, 'tri'), ADI), scale=1.7, eye=(.13, -.2, 1.4), mouth=.18, line='1d1836', pat=dots('2a2448', 20, .33, -.95, -.35, .3, seed=13))


@item
def mitten():
    P, c, d = Pen('1e1612'), '5e4c3e', '4a3a30'
    for s in (-1, 1):
        for i in range(4):
            P.limb([(20 + s * 5, 14 + i * 1.6), (20 + s * (11.6 - i * .9), 11.4 + i * 2.7), (20 + s * (14.4 - i * 1.7), 17 + i * 2.7)], [2, 1.6, .5], d)
        P.limb([(20 + s * 5.4, 11.6), (20 + s * 9.6, 10.4), (20 + s * 9, 7)], [2.4, 2.6, 2.4], c)
        P.shape([(20 + s * 7, 8), (20 + s * 5.4, 5), (20 + s * 5.8, 1.2, 1), (20 + s * 7.6, 3.6), (20 + s * 8.2, 4.4), (20 + s * 9, .8, 1), (20 + s * 11.6, 4), (20 + s * 10.8, 7.8), (20 + s * 9, 9)], c, r=1.2)
        P.spots([(20 + s * (7.4 + i * .5), 7.4 + (i % 2) * .6, .6, .8) for i in range(6)], 'b89a5c', alpha=.75, soft=.15)
        P.limb([(20 + s * 2, 9.6), (20 + s * 2.2, 7.6)], [.9, .9], c, edge=.2)
    m = P.shape([(20, 8.8), (24, 9), (27, 11.4), (27.4, 15), (25, 19.4), (20, 21), (15, 19.4), (12.6, 15), (13, 11.4), (16, 9)], '6c5a48', r=2.2)
    P.spots([(20, 11.4, 4.4, 1.3)], 'd8c49c', alpha=.5, soft=.5, mask=m)
    P.stroke([(16.4, 13), (18, 15.6), (20, 14.6), (22, 15.6), (23.6, 13)], '3a2c22', .45, .8, .08)
    P.stroke([(16, 18), (20, 19.2), (24, 18)], '3a2c22', .35, .7, .08)
    P.spots([(20 + s * x, y, .3, .3) for s in (-1, 1) for x, y in ((5, 13), (5.6, 15.4), (3.4, 17), (1.6, 17.4))], 'c4ac84', alpha=.7)
    for s in (-1, 1):
        P.eye(20 + s * 2.3, 7.4, .85, '1a1512', look=(0, 0))
    return P


fish(15, 8.4, 'long', '1c4ca8', '2f8ae0', '6fe0e8', fin='2c50e0', tip='8a5cf4', tl=12, th=17, tail='delta', tailc=('2468e8', '7a3ce8'), dors=((.42, .74, 6, 'round'),), anal=((.6, .8, 3, 'tri'),), pelv=(.46, 2), pec=(.32, .2, 3), eye=(.16, -.1, 1.8), scale=1.3, pat=[blobs('3af0e0', [(.5, 0, 1.4, 1), (.74, -.2, 1.2, .9)], .4, .8), blobs('5a2ad0', [(.62, .3, 1.4, 1)], .4, .8)],
     finpat=lambda P, m: P.stroke([(4, 7.6), (6, 14), (4, 20.4)], '3ad8f0', 1.2, .5, .5, m))
fish(23, 8, 'long', '6a603c', 'a8a06c', 'e4dcb4', fin='9a9464', tip='d8d4a4', tl=6.5, th=8.5, dors=((.4, .56, 3.6, 'tri'),), pelv=(.52, 2.2), pec=(.28, .25, 3.2), eye=(.13, -.12, 1.5), scale=1.3, lip='d8cc9c', mouth=.04, my=.25, pat=hline('4c4426', -.05, .8, .26, 1, soft=.2, alpha=.75))


def angelfins(P):
    a, b, c = 'c8a420', 'f2e07a', '3c3010'
    for s in (-1, 1):
        q = [(P.X(.2), P.cy + s * 4, 1), (P.X(.46), P.cy + s * 9.6), (P.X(.98), P.cy + s * 13.2, 1), (P.X(.86), P.cy + s * 8), (P.X(.86), P.cy + s * 3, 1)]
        P.web(spline(q), np.abs(YY - 14) / 13, a, b, [((P.X(t), P.cy + s * 3), (P.X(t + .3), P.cy + s * 13)) for t in (.3, .42, .54, .66)])
        m = P.mask(spline(q))
        P.stroke([(P.X(.4), P.cy + s * 4), (P.X(.62), P.cy + s * 9), (P.X(.95), P.cy + s * 13)], c, 1.3, .8, .15, m)


fish(16, 15, 'deep', '9a7c18', 'dcc03c', 'f6eaa0', fin='c8a420', tip='f2e07a', tl=6, th=9, dors=(), anal=(), pelv=None, behind=angelfins, scale=1.5, eye=(.18, -.12, 1.8), iris='f4e8b0', line='2c2408', mouth=.08, pat=bars([.12, .44, .76], '3c3010', 1.7, soft=.15), pec=(.36, .2, 3),
     over=lambda P: P.limb([(P.X(.32), 20), (P.X(.4), 24), (P.X(.62), 27)], [.8, .5, .2], 'e8d468', edge=.2))


@item
def betta():
    line, a, b = '1c3a7c', '3f8ae8', 'e4f4ff'
    P = Pen(line)
    F = Fish(15, 8, 'long', '2a62c8', '5a9cf0', 'c8e4fc', fin=a, tip=b, tail=None, dors=(), anal=(), pelv=(.4, 5), pec=(.34, .2, 3.4), eye=(.17, -.1, 1.8), scale=1.3, x1=36, line=line, gill=.3)

    def frill(x, y, r, a0, a1, n):
        pts = [(x, y, 1)]
        for i in range(n + 1):
            t = a0 + (a1 - a0) * i / n
            pts += [(x + math.cos(t) * r, y + math.sin(t) * r, 1)]
            if i < n:
                t += (a1 - a0) / n / 2
                pts += [(x + math.cos(t) * r * .92, y + math.sin(t) * r * .92)]
        yy, xx = YY, XX
        P.rays = True
        Fish.web(P, spline(pts), (np.hypot(xx - x, yy - y) / r) ** 1.4, a, b, [((x, y), (x + math.cos(t) * r, y + math.sin(t) * r)) for t in np.linspace(a0, a1, n * 2 + 1)])
    P.finpat = None
    P.rays = True
    frill(27, 13, 12, math.pi * 1.02, math.pi * 1.5, 7)
    frill(28, 14.6, 12.6, math.pi * .42, math.pi * .98, 8)
    frill(22, 14, 16.4, math.pi * .74, math.pi * 1.26, 11)
    P.im.alpha_composite(F.im)
    P.top = F.top
    return P


fish(21, 8, 'trout', '2c3440', '707c88', 'f2f0ee', fin='c8d0d8', tip='ffffff', tl=6, th=9.5, dors=((.42, .62, 4, 'tri'),), anal=((.6, .82, 3.2, 'tri'),), pelv=(.46, 2), pec=(.32, .3, 3), eye=(.14, -.1, 1.8), pat=[hline('2ad8f4', -.18, 1.7, .22, .95, soft=.12), hline('ee3430', .42, 2.1, .5, 1.1, soft=.12)])
fish(20, 10, 'trout', '1f5a88', 'e08a3c', 'f6e0b4', fin='2f6ca0', tip='a8d8ec', tl=6.6, th=10, dors=((.36, .52, 3.4, 'tri'), (.56, .9, 5, 'long')), anal=((.52, .9, 4.4, 'long'),), pec=(.32, .3, 3.4), eye=(.16, -.1, 1.8), scale=1.5, pat=[hline('f6a040', .1, 2.4, .28, 1, soft=.35), dots('9ae0f4', 12, .35, -.6, -.1, .3)])
fish(20, 16, [(0, .45, .56), (.1, .8, .84), (.38, 1, 1), (.76, .62, .66), (1, .24, .24)], '14524c', '2fa08c', 'f0703c', fin='2a7a7c', tip='58c0b0', tl=6.6, th=11, dors=((.4, .64, 4.6, 'tri'),), anal=((.56, .9, 3.6, 'long', 'd85a2c', 'f8a060'),), scale=1.7, eye=(.17, -.2, 1.8), iris='f6e0c0', mouth=.18, my=.26, pat=[patch('ee5a2c', [(.02, .5), (.3, .3), (.6, .6), (.6, 1.2), (.02, 1.2)], .5, .8), dots('9af0d8', 16, .3, -.7, 0, .34)],
     over=lambda P: [P.shape([(P.X(.02 + i * .045), 15.9 + i * .18, 1), (P.X(.05 + i * .045), 15.9 + i * .2, 1), (P.X(.036 + i * .045), 17.2 + i * .2, 1)], 'ffffff', smooth=False, edge=.12, vol=0) for i in range(4)])

# ------------------------------------------------------------ 40-49
fish(27, 14, [(0, .9, -.5), (.05, .88, 0), (.16, .82, .66), (.4, .86, 1), (.76, .7, .84), (1, .32, .32)], 'd84a14', 'f58a28', 'fbc85c', fin='d8341c', tip='f88a5a', tl=6.4, th=10, tail='round', dors=((.62, .97, 4, 'round'),), anal=((.54, .97, 5, 'round'),), scale=2.5, scalec='c83a10', eye=(.16, -.36, 1.7), mouth=0, nose=.05, line='5a1408', x1=35.5,
     over=lambda P: (P.stroke([(P.X(-.005), 9.8), (P.X(.05), 12.4), (P.X(.12), 14.6)], P.line, .5), whiskers('f8a04a', [[(-.3, -3.6), (1.6, -4.6), (3.2, -6.4)], [(-.4, -2.6), (2, -2.8), (3.6, -3.8)]])(P)))
fish(25, 15.5, 'snap', '6a6a14', 'e2c42a', 'fbfae0', fin='e06a1c', tip='f8b45c', tl=7.6, th=14, dors=((.4, .6, 4.6, 'tri', 'a88428', 'e0c060'), ADI), scale=1.8, eye=(.13, -.2, 1.6), mouth=.2, my=.16, pat=[dots('22280c', 44, .5, -.9, .75, .3, seed=6, gap=1.9), hline('ec7a1c', .1, 2, .74, 1.05, soft=.4)], finpat=lambda P, m: P.stroke([(1, 14), (9, 14)], '3a2010', 1.6, .6, .2, m))
fish(29, 14, [(0, .17, .2), (.2, .26, .3), (.32, .66, .74), (.56, 1, 1), (.82, .7, .72), (1, .42, .42)], '5a4420', 'b89650', 'f4e6b8', fin='8a6a30', tip='d0b070', tl=6, th=10, tail='round', dors=((.76, .94, 4.4, 'round'),), anal=((.74, .92, 4, 'round'),), pelv=(.6, 2.6), pec=(.42, .3, 3.6), eye=(.27, -.3, 1.4), mouth=.24, my=.0, gill=.37, nose=.03, scale=1.5, pat=[blobs('5a3c14', [(.46, -.5, 1.6, 1.1), (.58, -.1, 1.5, 1.1), (.7, -.5, 1.4, 1), (.8, 0, 1.3, .9), (.9, -.4, 1.1, .8)], .25, .8)], x1=38.6)
fish(28, 15, [(0, .74, -.3), (.06, .74, .2), (.2, .8, .74), (.46, 1, 1), (.8, .84, .86), (1, .44, .44)], '1f2220', '4a4c44', '7a7664', fin='2c2c28', tip='6a5a4c', tl=6, th=11, tail='round', dors=((.62, .98, 4.4, 'round'),), anal=((.62, .98, 4, 'round'),), scale=2.2, scalec='14140f', eye=(.15, -.36, 1.4), mouth=.1, my=-.32, nose=.05, line='10120c',
     pat=lambda P: [P.stroke([(P.X(t) + .5, P.cy + y * P.h / 2 - .9), (P.X(t) - .3, P.cy + y * P.h / 2), (P.X(t) + .5, P.cy + y * P.h / 2 + .9)], 'f03a2c', .55, .95, .04, P.m) for i, t in enumerate((.56, .64, .72, .8, .88, .96)) for y in ((-.5, -.1, .3) if i % 2 else (-.3, .1, .5))])
fish(29, 9.6, 'long', '4a3c24', '94805a', 'e4d6ac', fin='6a5834', tip='b8a47a', tl=6, th=9, tail='round', dors=((.24, .96, 3, 'spiny'),), anal=((.78, .92, 2.6, 'round'),), pec=(.26, .45, 4.4), eye=(.11, -.3, 1.2), scale=1.5, mouth=.14, pat=[bars([.3, .42, .54, .66, .78, .9], '35280f', 1.7, -1.1, .15, lean=.5, soft=.25, alpha=.8, wave=.3), dots('35280f', 18, .35, -.2, .5, .25, seed=3)], x1=38)


def scutes(P):
    for row, c in ((-.98, 'c4b8a8'), (.02, 'b0a494')):
        for i in range(9):
            t = .27 + i * .078
            x, y = P.X(t), P.cy + (row * np.interp(t, P.ts, P.up) if row < 0 else 0)
            P.shape([(x + 1.1, y + .55, 1), (x - .3, y - (1.5 if row < 0 else .9), 1), (x - 1.2, y + .55, 1)] + ([] if row < 0 else [(x, y + 1, 1)]), c, smooth=False, edge=.2, vol=.5, r=.5)
    for i in range(3):
        P.limb([(P.X(.1) - i * .9, 15), (P.X(.1) - i * .9 + .5, 17.6)], [.5, .3], 'd8c8b4', edge=.15)


fish(29, 11, [(0, .1, .14), (.14, .36, .4), (.3, .86, .8), (.5, 1, .92), (.8, .52, .5), (1, .26, .26)], '463c38', '8a7c74', 'e2d6c8', fin='5e5450', tip='9c9088', tail='shark', tl=6.6, th=11, dors=((.76, .9, 4, 'tri'),), anal=((.8, .9, 2.6, 'tri'),), eye=(.2, -.2, 1.3), mouth=0, nose=.03, front=scutes, x1=38.6)


@item
def seaangel():
    P, c = Pen('2f8ec4'), 'd4effb'
    for s in (-1, 1):
        P.shape([(20 + s * 2, 10.4), (20 + s * 6, 8.6), (20 + s * 11.4, 6.6, 1), (20 + s * 11, 11), (20 + s * 7, 15), (20 + s * 2, 15.2)], 'c4e8fa', r=1.6)
        P.stroke([(20 + s * 3, 12.4), (20 + s * 6.4, 10.8), (20 + s * 10, 8.4)], '7cc4ea', .35, .7, .1)
        P.stroke([(20 + s * 3, 13.6), (20 + s * 6, 12.6), (20 + s * 9.4, 10.8)], '7cc4ea', .35, .7, .1)
        P.limb([(20 + s * 1.6, 5), (20 + s * 2.8, 3), (20 + s * 2.6, 1)], [2, 1.5, .5], c)
    P.shape([(20, 3.4), (23, 5), (23.4, 8.4), (22.6, 11), (24, 14.6), (23, 20), (20, 27, 1), (17, 20), (16, 14.6), (17.4, 11), (16.6, 8.4), (17, 5)], 'eefaff', r=1.8)
    P.spots([(20, 7.4, 2, 2.1)], 'ffb03c', alpha=.95, soft=.35)
    P.spots([(20, 7.6, 1, 1.1)], 'f0641c', alpha=.95, soft=.2)
    P.spots([(20, 14.6, 1.9, 3)], 'ffb03c', alpha=.95, soft=.35)
    P.spots([(20, 14.8, 1, 1.7)], 'f0641c', alpha=.95, soft=.2)
    P.spots([(18.4, 11, .6, 5)], 'ffffff', alpha=.8, soft=.3)
    return P


@item
def seahorse():
    P, c, d = Pen('6a2408'), 'f28a2c', 'd8661c'
    P.shape([(16, 11), (11.6, 9.4, 1), (12, 11.4), (10.4, 12.4, 1), (11.4, 14), (10.6, 15.8, 1), (13, 16), (16.6, 16.6)], 'fcc47a', r=.8)
    P.limb([(20.4, 6), (18, 9), (18.6, 13), (18, 17), (20.6, 21), (24, 22.8), (27, 20.8), (25.8, 18), (23.6, 18.8)], [4.4, 4.6, 6, 6.4, 4.6, 3.2, 2.4, 1.7, 1], c, r=1.4)
    for i in range(9):
        k = int(len(P.path) * (.2 + i * .06))
        (x, y), w = P.path[k], P.width[k]
        P.stroke([(x - w * .4, y - .1), (x, y + .5), (x + w * .42, y + .1)], d, .4, .85, .05)
    P.limb([(20.6, 11), (21, 14), (20.6, 17)], [1.4, 1.9, 1.2], 'fcc07a', edge=0, vol=.3)
    for x, y in ((17.4, 3), (19.8, 1), (22.4, 1.6)):
        P.limb([(20.4, 5), (x, y)], [2, .7], c)
    P.limb([(23, 7.6), (26.6, 8.8), (29.4, 10)], [3.6, 2.2, 2], c)
    P.ball(29.6, 10, .9, 1.4, d, a=.3, edge=.25)
    P.ball(21.4, 6.8, 3.6, 3.2, c)
    P.eye(22.4, 6.4, 1.7)
    return P


CL = [.3, .62, .97]
fish(18, 12.5, 'round', 'e04a14', 'f8782a', 'fcb060', fin='ee5a1c', tip='fc9a50', tl=6.4, th=10, tail='round', dors=((.24, .54, 3.6, 'spiny'), (.58, .88, 4, 'round')), pec=(.42, .25, 4.4), eye=(.17, -.14, 1.9), line='4a140c', gill=None, pat=[bars(CL, '3a1410', 3.5, soft=.06), bars(CL, 'fffaf2', 2.6, soft=.06)])
fish(20, 14.5, 'round', '1444c0', '2a78ee', '6ab4fc', fin='1a3cb0', tip='4a8af0', tl=6.4, th=11, tailc=('f8d024', 'fff08c'), dors=((.2, .94, 3, 'long'),), anal=((.48, .94, 3, 'long'),), pec=(.36, .25, 4), eye=(.15, -.2, 1.8), line='0a1a5c', mouth=.07, lip='5a9cf0',
     pat=[patch('101c60', [(.16, -.5), (.4, -.86), (.8, -.6), (1.1, -.2), (1.1, .3), (.8, .24), (.62, .34), (.46, -.2), (.3, -.36)], .12, .92), patch('2a78ee', [(.52, -.4), (.7, -.34), (.72, 0), (.6, .02)], .15, .95), patch('f8d024', [(.3, .1), (.42, .2), (.4, .42), (.32, .36)], .15, .95)])

# ------------------------------------------------------------ 50-59
fish(19, 17, [(0, .1, .1), (.12, .2, .2), (.26, .66, .6), (.5, 1, .96), (.8, .94, .94), (1, .3, .3)], 'e8a008', 'fcc81e', 'fee66a', fin='f0a812', tip='fcd850', tl=5.4, th=8, tail='square', dors=((.36, .98, 3, 'spiny'),), anal=((.54, .98, 3, 'round'),), scale=1.9, scalec='d88a08', eye=(.27, -.12, 1.8), nose=.03, mouth=.04, my=0, gill=.4, pec=(.44, .15, 3.6), line='4a2408',
     pat=[bars([.27], '2a1a18', 2.6, soft=.12), blobs('2a1a18', [(.88, -.62, 1.3, 1.3)], .1)])


def hump(P):
    P.ball(P.X(-.015), 17, 1.9, 1.15, '7ce0d8', edge=.3, r=.8)
    P.ball(P.X(.02), 19, 1.7, 1.05, '6ad0c8', edge=.3, r=.8)
    for a in (-.6, -.1, .4):
        P.stroke([(P.X(.24) + math.cos(a) * 1.7 - .6, 12.6 + math.sin(a) * 2.4), (P.X(.24) + math.cos(a) * -2, 12.4 + math.sin(a) * 4)], '0c5a74', .3, .7, .05, P.m)


fish(25, 18.5, [(0, .02, .46), (.05, .4, .66), (.14, .86, .84), (.28, 1.08, .94), (.52, .96, 1), (.82, .7, .74), (1, .36, .36)], '0c8aa0', '28bcc4', '7ce4d0', fin='0c7894', tip='3cc4cc', tl=7, th=12, tail='round', dors=((.34, .97, 3.4, 'long'),), anal=((.58, .97, 3.4, 'long'),), scale=2.6, scalec='0c7a6c', pat=[dots('3cc884', 14, 1.1, -.7, .6, .36, soft=.25, alpha=.6, gap=3), patch('0c7894', [(.6, -1.2), (.7, -.4), (1.1, -.2), (1.1, -1.2)], .6, .6)], eye=(.2, -.12, 1.7), iris='f4dc5a', mouth=0, line='08384c', pec=(.42, .25, 5), over=hump)


def lionfins(P):
    for i in range(11):
        t = .1 + i * .07
        x, y = P.X(t), P.Y(t, -1) + 1
        n = 7.4 - abs(i - 4.4) * .5
        P.limb([(x, y), (x - 1.2, y - n * .6), (x - 2, y - n)], [1.7, 1.5, 1.1], '9a3460' if i % 2 else 'e89a94', edge=.3)
        P.spots([(x - .9, y - n * .5, .5, .4), (x - 1.6, y - n * .8, .4, .35)], 'f6d8d0' if i % 2 else '8a2a5c', alpha=.9)


def lionpec(P):
    for i in range(7):
        a = 1.75 + i * .27
        x, y = P.X(.36), 16
        P.limb([(x, y), (x + math.cos(a) * 5, y + math.sin(a) * 4.6), (x + math.cos(a) * 9.4, y + math.sin(a) * 8)], [1.7, 1.6, .5], 'c44a9c' if i % 2 else 'f4c4d4', edge=.3)
        P.spots([(x + math.cos(a) * k, y + math.sin(a) * k * .87, .42, .42) for k in (4, 6.2)], 'f8dce8' if i % 2 else 'b03a84', alpha=.9)


fish(20, 12, 'head', '7c1c3c', 'c84e4a', 'f6d4c0', fin='b03a84', tip='ee9cc8', tl=7, th=10.5, tail='round', dors=((.66, .92, 3.6, 'round'),), anal=((.62, .84, 3, 'round'),), behind=lionfins, pec=None, eye=(.15, -.25, 1.8), x1=33, cy=15, line='3c0c20', lip='f0c0ac',
     pat=bars([.08, .24, .38, .5, .62, .74, .86, .97], 'f8e2d4', .9, soft=.1, wave=.25), over=lionpec)


def puffer(spikes):
    def f():
        P, cx, cy = Pen('231c1a' if not spikes else '4a2410'), 21, 14.4
        top, bel = ('4a3c30', 'fbfaf6') if not spikes else ('c07428', 'f4f2f8')
        fc = ('b89a40', 'f0dc8c') if not spikes else ('b86c28', 'f0b870')
        P.finpat, P.rays = None, True
        yy, xx = YY, XX
        Fish.web(P, spline([(12, 12, 1), (7, 9.4), (4, 10.4), (4.6, 14), (4, 17.4), (7, 18), (12, 16, 1)]), (12 - xx) / 8, *fc, [((12, 14), (4, y)) for y in (10, 12, 14, 16, 18)])
        Fish.web(P, spline([(17, 7, 1), (13.4, 2.4), (11.4, 3.4), (12.6, 8, 1)]), (7 - yy) / 4.4, *fc, [((14.6, 7.6), (x, 2)) for x in (11, 12.4, 14)])
        rx, ry = (10, 9.4) if not spikes else (9.4, 8.8)
        if spikes:
            for i in range(26):
                a = i / 26 * 2 * math.pi + .1
                if math.cos(a) < -.88:
                    continue
                n = 3.8 if i % 2 else 2.8
                b = [(cx + math.cos(a + d) * rx * .93, cy + math.sin(a + d) * ry * .93) for d in (-.13, .13)]
                P.shape([b[0] + (1,), (cx + math.cos(a) * (rx + n), cy + math.sin(a) * (ry + n), 1), b[1] + (1,)], 'e8a04c' if math.sin(a) < .15 else 'dcd8ea', smooth=False, r=.5, vol=.6, edge=.3)
        m = P.ball(cx, cy, rx, ry, bel, r=3)
        P.poly(spline([(6, 1), (36, 1), (35, 10.6), (31, 12.4), (26, 13.4), (20, 12.6), (14, 14.6), (8, 14)]), top, soft=.35, mask=m)
        P.spots([(cx - 1, 7.4, 6, 1.1)], 'ffffff', alpha=.35, soft=.6, mask=m)
        R = random.Random(5)
        if spikes:
            P.spots([(x, y, .8, .6) for x, y in ((15, 8.6), (19, 10.6), (22, 7.6), (14, 11.4), (25, 10))], '6a3410', alpha=.85, soft=.15, mask=m)
            for i in range(15):
                x, y = 14 + (i % 5) * 3 + (i // 5) * .7, 16 + i // 5 * 2.3
                P.shape([(x - .4, y, 1), (x + .4, y, 1), (x, y + 1.4, 1)], 'ffffff', smooth=False, edge=.2, vol=0)
        else:
            P.spots([(R.uniform(12, 29), R.uniform(5, 12), .4, .4) for _ in range(34)], 'e8d8a8', alpha=.75, mask=m)
            P.poly(spline([(13, 14), (20, 12.4), (27, 13.4), (33, 12), (33, 13.6), (26, 14.8), (20, 13.8), (13, 15.6)]), 'e0b83c', alpha=.8, soft=.3, mask=m)
        P.spots([(22, 21.4, 6, 1.4)], 'a8a4c0', alpha=.35, soft=.8, mask=m)
        P.ball(cx + rx, cy - .3, 1.5, 1, light(bel, .2), edge=.35, r=.6)
        P.ball(cx + rx - .2, cy + 1.3, 1.2, .8, light(bel, .1), edge=.35, r=.6)
        P.eye(27.4, 10.6, 1.9)
        q = [(20.6, 13.4, 1), (17.4, 12), (14.6, 13.4), (15, 16.4), (17.6, 17.6), (20.6, 15.6, 1)]
        Fish.web(P, spline(q), (20.6 - xx) / 6, *fc, [((20.6, 14.4), (14.6, y)) for y in (12.6, 14, 15.4, 17)])
        return P
    MAKE.append(f)


puffer(False)
puffer(True)
fish(23, 8, 'trout', '2a62a8', '7cb8e8', 'f0f8fc', fin='8ac0e8', tip='e4f4fc', tl=6.4, th=9, dors=((.4, .6, 3.8, 'tri'),), pelv=(.5, 2.2), pec=(.28, .35, 3.2), eye=(.12, -.05, 1.6), scale=1.5, scalec='2c6cb0', pat=hline('d8f0fc', .05, .7, .24, 1, soft=.2), mouth=.14)
fish(24, 11, 'tuna', '1a2c74', '4a68b4', 'f8f6e8', fin='c89a28', tip='f4d870', tl=7, th=12, tail='lunate', dors=((.28, .44, 4, 'tri'), (.48, .94, 2.6, 'low')), anal=((.56, .94, 2.4, 'low'),), eye=(.13, -.12, 1.8), pat=[hline('f8dc30', .22, 1.7, .26, 1, soft=.25), blobs('0f1a48', [(.3, -.12, .8, .9)], .1)])
fish(21, 16, 'deep', '3a3a42', 'c8c8c8', 'f0f0ec', fin='2c2c34', tip='64646e', tl=7, th=11, dors=((.22, .56, 4.2, 'spiny'), (.58, .9, 4.6, 'round')), anal=((.58, .88, 4, 'round'),), scale=1.7, eye=(.17, -.14, 1.8), lip='585860', mouth=.05, my=.2, pat=bars([.1, .27, .43, .59, .75, .91], '26262e', 1.9, soft=.12))
fish(26, 12.5, 'snap', '4c6a2c', '8aa854', 'f8f6e4', fin='6a8638', tip='b8cc80', tl=7.6, th=12, dors=((.28, .54, 4.6, 'spiny'), (.58, .82, 4, 'tri')), scale=1.5, eye=(.16, -.22, 1.7), mouth=.2, my=.2, pat=[hline('e6eebc', -.08, .7, .26, 1, soft=.15), patch('42622a', [(.3, -.9), (.6, -.65), (.95, -.6), (.95, -1.2), (.3, -1.3)], .5, .6)])
fish(24, 16, 'snap', 'b81c24', 'ee4640', 'fbe4d4', fin='d02c30', tip='f89a88', tl=7.8, th=13, dors=((.26, .86, 4.4, 'spiny'),), scale=1.9, eye=(.17, -.18, 1.8), iris='f6d04a', pat=dots('fff2ea', 18, .32, -.75, .05, .32, soft=.08, gap=2.2))


# ------------------------------------------------------------ 60-69
def flat(c, d, l, sp, seed, ringed):
    def f():
        P = Pen(dark(d, .6))
        P.finpat, P.rays = None, True
        yy, xx = YY, XX
        Fish.web(P, spline([(9, 12.4, 1), (4, 9), (1.8, 10.4), (1.4, 14), (1.8, 17.6), (4, 19), (9, 15.6, 1)]), (9 - xx) / 7, d, l, [((9, 14), (1, y)) for y in (9.4, 11.6, 14, 16.4, 18.6)])
        r = np.hypot((xx - 20.4) / 13, (yy - 14) / 12.6)
        for s in (-1, 1):
            q = [(32, 14 + s * 3, 1), (27.6, 14 + s * 9.4), (20, 14 + s * 12.6), (12, 14 + s * 8.6), (8, 14 + s * 2, 1)]
            Fish.web(P, spline(q), (r - .72) * 3.4, d, l, [((21 + math.cos(a) * 7, 14 + s * math.sin(a) * 6), (20.4 + math.cos(a) * 14, 14 + s * math.sin(a) * 13)) for a in np.linspace(.25, 2.9, 22)])
        m = P.shape([(36, 14.4), (33, 9.6), (27, 6), (20, 4.4), (13, 7.4), (7.4, 12.9), (7.4, 15.1), (13, 20.6), (20, 23.6), (27, 22), (33, 18.6)], c, r=2.6)
        R, done = random.Random(seed), []
        while len(done) < (15 if ringed else 11):
            x, y = R.uniform(11, 28.6), R.uniform(6.5, 21.5)
            if all(math.hypot(x - a, y - b) > 3 for a, b in done):
                done.append((x, y))
        if ringed:
            P.spots([(x, y, 1.15, 1.1) for x, y in done], sp, alpha=.8, soft=.12, mask=m)
            P.spots([(x, y, .6, .55) for x, y in done], light(c, .3), alpha=.7, soft=.1, mask=m)
        else:
            P.spots([(x, y, R.uniform(.9, 1.9), R.uniform(.7, 1.2)) for x, y in done], sp, alpha=.55, soft=.35, mask=m)
        P.spots([(R.uniform(10, 30), R.uniform(5, 23), .22, .22) for _ in range(70)], light(c, .55), alpha=.6, mask=m)
        P.stroke([(29, 14.6), (24, 12.4), (18, 13.8), (8, 14)], dark(d, .3), .45, .75, .06)
        P.stroke([(30.4, 8.6), (28.6, 12), (29, 16), (31, 19.4)], dark(d, .3), .45, .7, .05)
        P.paint(P.mask(spline([(20, 14.2, 1), (16.8, 15), (14.8, 17), (17.6, 17.4), (20, 15.8, 1)])), light(d, .25), vol=.4, edge=.3)
        P.stroke([(36, 15), (34.4, 16.2), (32.8, 16)], P.line, .45)
        P.eye(33, 11.6, 1.6)
        P.eye(31, 15, 1.6)
        return P
    MAKE.append(f)


flat('b8742c', '8a4e18', 'e0a860', '6e3a0e', 3, False)
flat('968444', '6a5a2a', 'c4b478', '4c4018', 8, True)


@item
def squid():
    P, c = Pen('4e4638'), 'f0ebdc'
    for s in (-1, 1):
        P.limb([(20 + s * 1, 19), (20 + s * 4.6, 22), (20 + s * 4.4, 27)], [1, .8, 1.5], 'd8cdb8', edge=.3)
        for i in range(3):
            P.limb([(20 + s * (.6 + i), 19), (20 + s * (1 + i * 1.3), 23), (20 + s * (.8 + i * 1.1), 26.6 - i * .6)], [1.7, 1.4, .4], 'e4dac6', edge=.3)
        P.shape([(20 + s * 1, 2.6), (20 + s * 6.4, 4), (20 + s * 9.4, 8.6), (20 + s * 7, 13), (20 + s * 3, 12)], 'e0d6c0', r=1.3)
    m = P.shape([(20, 1), (24.4, 4), (26.4, 9.6), (25, 15.6), (20, 17.6), (15, 15.6), (13.6, 9.6), (15.6, 4)], c, r=2.4)
    P.shape([(17, 15.6), (20, 17), (23, 15.6), (23.4, 19), (20, 21), (16.6, 19)], 'e8decb', r=1.2)
    R = random.Random(2)
    P.spots([(R.gauss(20, 2.2), R.uniform(3, 16), R.uniform(.16, .34), R.uniform(.16, .34)) for _ in range(60)], 'c08a78', alpha=.65, mask=m)
    P.spots([(18.4, 8, 1.1, 4.4)], 'ffffff', alpha=.85, soft=.5, mask=m)
    for s in (-1, 1):
        P.eye(20 + s * 3.2, 18.4, 1.2, '4ac0dc', look=(0, 0))
    return P


def snake(path, ws, c, l, line, deco, fin, head):
    def f():
        P = Pen(line)
        m = P.tube(path, ws)
        q, w = list(P.path), list(P.width)
        P.paint(P.tube([(x, y - .9) for x, y in path], [v * 1.02 for v in ws]), fin, vol=.4)
        P.paint(m, c, r=1.4)
        P.stroke([(x, y + v * .24) for (x, y), v in zip(q, w)][8:-20:6], l, 1.5, .55, .3, m)
        deco(P, q, w, m)
        head(P)
        return P
    MAKE.append(f)


def moraydeco(P, q, w, m):
    R, done = random.Random(5), []
    for i in range(14, len(q) - 6, 2):
        x, y = q[i][0] + R.uniform(-.45, .45) * w[i], q[i][1] + R.uniform(-.45, .45) * w[i]
        if all(math.hypot(x - a, y - b) > 2.7 for a, b, *_ in done):
            done.append((x, y, R.uniform(.8, 1.4), R.uniform(.65, 1.05)))
    P.spots(done, '5a3208', alpha=.9, soft=.06, mask=m)


def morayhead(P):
    P.shape([(30, 9.4, 1), (37.4, 10.6, 1), (36, 12.4), (30, 12)], '4a1414', edge=.2, vol=0)
    for i in range(4):
        P.shape([(32 + i * 1.3, 9.6 + i * .15, 1), (32.8 + i * 1.3, 9.7 + i * .15, 1), (32.3 + i * 1.3, 11 + i * .1, 1)], 'ffffff', smooth=False, edge=.1, vol=0)
    P.eye(32.4, 6.2, 1.3)


snake([(35, 8.4), (31, 7), (24, 6), (18, 8.6), (18.4, 13), (24, 16), (25, 20), (18, 23.4), (10, 22), (5, 24.4)], [3.4, 6, 6.6, 6.8, 6.8, 6.6, 6, 5, 3, .6], 'e0a424', 'f8dc84', '3a2006', moraydeco, 'b87c14', morayhead)


def ribbondeco(P, q, w, m):
    for i in range(16, len(q) - 12, 15):                     # sọc chéo cam và vàng quấn quanh thân
        a, b = q[i], q[min(len(q) - 1, i + 11)]
        for d, c, n in ((0, 'fbd63c', .95), (1.0, 'f4883a', .75)):
            P.stroke([(a[0] + d, a[1] - w[i] * .55), ((a[0] + b[0]) / 2 + d, (a[1] + b[1]) / 2), (b[0] + d, b[1] + w[i] * .55)], c, n, .95, .05, m)


def ribbonhead(P):
    P.limb([(34, 6), (36.6, 4), (38.2, 1.8)], [1.6, .9, .5], 'fbd428', edge=.25)
    P.limb([(34, 7.4), (37, 8.4), (38.6, 8)], [1.6, .9, .5], 'fbd428', edge=.25)
    P.limb([(35.8, 8), (36, 10.2)], [.5, .3], 'fbd428', edge=.2)
    P.eye(32.4, 6, 1.15, 'f8e45a')


snake([(34, 6.6), (29, 6.4), (24, 9), (25.4, 13.4), (30, 16), (27, 21), (19, 20), (14.6, 14.6), (9, 14), (7, 19), (3, 21.6)], [3.2, 4.6, 5.2, 5.4, 5.4, 5.2, 5, 4.4, 3.6, 2.4, .5], '2f9cc4', '8ce4ec', '10384c', ribbondeco, 'f0a02c', ribbonhead)


def finlets(c):
    return lambda P: [P.shape([(P.X(t), P.Y(t, s) - s * .6, 1), (P.X(t) - 1.9, P.Y(t, s) + s * 1.7, 1), (P.X(t) - 1.9, P.Y(t, s) - s * .6, 1)], c, smooth=False, r=.4, edge=.3) for t in (.74, .81, .88, .95) for s in (-1, 1)]


fish(24, 15, 'tuna', '103a64', '2f78a4', 'f6fafa', fin='14507c', tip='4a90b4', tail='lunate', tl=7.4, th=16, dors=((.28, .5, 6, 'tri'), (.56, .7, 5, 'tri')), anal=((.58, .72, 5, 'tri', 'd8b428', 'f8e47a'),), behind=finlets('f8d428'), pec=(.33, .2, 6), eye=(.14, -.12, 1.7), k=(.3, .16), pat=[hline('f8d428', -.12, 1, .42, 1, soft=.15), hline('d4e8f0', .34, .7, .4, .9, soft=.2, alpha=.6)])
fish(22, 11.5, 'tuna', '123c70', '2c84b8', 'f6faf8', fin='0c5a78', tip='34a8a8', tail='lunate', tl=6.4, th=15, dors=((.18, .72, 9, 'sail'),), anal=((.64, .8, 3.8, 'tri'),), behind=lambda P: P.limb([(P.X(.12), 14), (P.X(-.08), 14.1), (P.X(-.36), 14.3)], [3, 1.5, .3], '1c5488', r=.6), pec=(.34, .3, 5), eye=(.16, -.1, 1.6), k=(.3, .16), x1=32, pat=[bars([.44, .56, .68, .8], '7cc8ec', .7, -.9, 0, soft=.1), hline('f8dc30', .1, 1.1, .34, 1, soft=.2)], mouth=.14)
fish(24, 15.5, [(0, .4, .44), (.1, .92, .74), (.32, 1, .94), (.7, .52, .54), (1, .15, .15)], '3c4a68', '8c9cb8', 'eef0f6', fin='4a5a7c', tip='8a9abc', tail='lunate', tl=7.4, th=14.5, dors=((.28, .44, 3.2, 'spiny'), (.48, .94, 5, 'tri')), anal=((.52, .92, 4.4, 'tri'),), pec=(.33, .2, 7), scale=1.5, eye=(.16, -.22, 1.7), mouth=.16, my=.26, pat=hline('5a6a8c', -.05, .6, .3, 1, bend=-.8))
fish(27, 16, [(0, .1, .4), (.05, .56, .58), (.14, .98, .78), (.26, 1.08, .92), (.44, .9, .94), (.74, .44, .48), (1, .14, .15)], '0f9a7c', '46c45c', 'd8dc3c', fin='1c9c8c', tip='78e8c0', tl=8, th=14, tailc=('e8b41c', 'fcf07a'), dors=((.13, .96, 5, 'crest', '12a08c', '6ee0a0'),), anal=((.52, .94, 3.4, 'crest', 'b4c832', 'f0f08a'),), pec=(.32, .24, 6, ), eye=(.16, .06, 1.5), mouth=.15, my=.44, k=(.42, .36), line='0c4438',
     pat=[dots('1c50d0', 30, .62, -.98, .15, .2, seed=9, gap=2), patch('f0e444', [(-.05, .5), (.14, .5), (.3, .7), (.3, 1.1), (-.05, 1.1)], .4, .8), hline('8ae06a', .1, 1.6, .4, 1, soft=.5, alpha=.5)], finpat=None)


@item
def mola():
    P, c = Pen('12284c'), '4a70a8'
    P.finpat, P.rays = None, True
    yy, xx = YY, XX
    for s in (-1, 1):
        Fish.web(P, spline([(20, 14 + s * 6, 1), (17, 14 + s * 10.4), (11.4, 14 + s * 13.6, 1), (11.4, 14 + s * 9.6), (13, 14 + s * 5, 1)]), (abs(yy - 14) - 7) / 7, '2c4c84', '5a84bc', [((x + 3, 14 + s * 6), (x - 2, 14 + s * 14)) for x in (12, 14, 16)])
    Fish.web(P, spline([(14, 6, 1), (10, 6.8), (8.6, 9.6), (9.2, 11), (7.8, 12.6), (8.6, 14), (7.8, 15.6), (9.2, 17), (8.6, 18.6), (10, 21.2), (14, 22, 1)]), (14 - xx) / 6, '34589a', '7aa0d0', [((14, y), (7, 14 + (y - 14) * 1.1)) for y in np.linspace(7, 21, 9)])
    m = P.ball(21.6, 14, 10.8, 10, c, r=3.4)
    P.spots([(24, 18.4, 7, 4.6)], 'dfe8f6', alpha=.85, soft=1.3, mask=m)
    P.spots([(21, 7, 6, 1.4)], 'ffffff', alpha=.35, soft=.7, mask=m)
    R = random.Random(4)
    P.spots([(R.uniform(12, 30), R.uniform(4.6, 12), r, r * .85) for r in np.linspace(.3, .9, 22)], '94b4dc', alpha=.6, soft=.12, mask=m)
    P.stroke([(12.4, 8), (14, 14), (12.4, 20)], '2c4c84', .45, .6, .1, m)
    Fish.web(P, spline([(23, 13, 1), (19.4, 11.4), (17.4, 13.4), (18.4, 16), (22, 16, 1)]), (23 - xx) / 6, '34589a', '7aa0d0', [((22.6, 14.4), (17, y)) for y in (12, 13.6, 15.4)])
    P.ball(32.2, 14.8, 1, 1.1, 'b8cce6', edge=.3, r=.5)
    P.stroke([(32.6, 14.8), (31.6, 15)], P.line, .35)
    P.eye(27.6, 11.8, 1.7)
    return P


# ------------------------------------------------------------ 70-79
@item
def stingray():
    P, c = Pen('33230a'), 'a07a24'
    P.limb([(20, 19), (20.4, 23), (22.6, 26), (27, 26.4), (30, 24)], [2.4, 1.6, 1.2, .8, .3], '7c5c18')
    for s in (-1, 1):
        P.shape([(20 + s * 1, 17), (20 + s * 4, 18), (20 + s * 4.6, 21), (20 + s * 2, 21.4)], '8a6a1e', r=.9)
    m = P.shape([(20, 1.2), (24, 4.6), (30.6, 11.6, 1), (27.6, 16.6), (22.6, 19.6), (20, 20.2), (17.4, 19.6), (12.4, 16.6), (9.4, 11.6, 1), (16, 4.6)], c, r=2.6)
    P.poly(spline([(20, 4), (23, 8), (23.4, 13), (20, 18.6), (16.6, 13), (17, 8)]), '6e5010', alpha=.55, soft=.7, mask=m)
    for s in (-1, 1):
        P.stroke([(20 + s * 3.4, 6), (20 + s * 8, 11.6), (20 + s * 5.4, 16.6)], 'd8b85a', .7, .7, .3, m)
        P.spots([(20 + s * 5.6, 10.6, 1.1, 1.1)], 'f2d46a', alpha=.85, soft=.15, mask=m)
        P.spots([(20 + s * 5.6, 10.6, .5, .5)], '4a3408', alpha=.85, soft=.08, mask=m)
    R = random.Random(6)
    P.spots([(20 + R.gauss(0, 4), R.uniform(5, 18), .22, .22) for _ in range(60)], 'f0dc94', alpha=.65, mask=m)
    P.spots([(20, 8 + i * 1.5, .32, .42) for i in range(8)], 'f0dc94', alpha=.9)
    for s in (-1, 1):
        P.ball(20 + s * 2.1, 6.2, 1.2, 1.3, 'c49a38', edge=.3, r=.6)
        P.eye(20 + s * 2.2, 6, .75, 'f4dc6a', look=(0, 0))
    return P


def gillslits(c, n=4, t=.25):
    return lambda P: [P.stroke([(P.X(t + i * .03) + .3, P.cy - 1.7), (P.X(t + i * .03) - .1, P.cy), (P.X(t + i * .03) + .3, P.cy + 1.9)], c, .34, .85, .03, P.m) for i in range(n)]


def saw(P):
    x = P.X(.06)
    P.limb([(x, 14.2), (35, 14.3), (38.6, 14.4)], [3, 2, 1.4], 'a87a64', r=.6)
    for i in range(6):
        for s in (-1, 1):
            a = x + 1.8 + i * 1.35
            P.shape([(a - .35, 14.3 + s * .9, 1), (a + .4, 14.3 + s * .9, 1), (a + .3, 14.3 + s * 2.6, 1)], 'fff6e4', smooth=False, edge=.22, vol=0)
    for s in (0, 1):
        P.limb([(33 - s, 15), (33.4 - s * 1.6, 17.6), (32.4 - s * 1.6, 19.6)], [.5, .35, .2], 'f0dcc8', edge=.2)


SH = dict(scale=0, gill=None, rays=False)
fish(23, 11, 'shark', '5e2f24', '9a5a48', 'f0dccc', fin='6e382c', tip='a86a58', tail='shark', tl=6, th=12, dors=((.4, .56, 5, 'shark'), (.7, .82, 3.8, 'shark')), anal=((.74, .84, 2, 'tri'),), pelv=(.6, 2.6), pec=(.34, .5, 6), behind=saw, front=gillslits('3a1812'), eye=(.14, -.25, 1.2), x1=30.4, mouth=0, **SH)


def hammer(P):
    x = P.X(0)
    m = P.shape([(x + 1.4, 5), (x + 2.8, 7), (x + 3, 14), (x + 2.8, 21), (x + 1.4, 23), (x - 1.8, 22), (x - 2.6, 17.4), (x - 4.6, 14), (x - 2.6, 10.6), (x - 1.8, 6)], '7c5a56', r=1.7)
    P.stroke([(x + 1.6, 7), (x + 1.9, 14), (x + 1.6, 21)], 'd8bcb4', .7, .6, .3, m)
    for y in (6.6, 21.4):
        P.eye(x + .9, y, 1.05, 'e8e0d4', look=(0, 0))


fish(23, 12, 'shark', '3e2a2c', '7a5a58', 'eaddd6', fin='4c3436', tip='7c5e5c', tail='shark', tl=7, th=14, dors=((.34, .54, 7, 'shark'), (.8, .89, 2.4, 'shark')), anal=((.78, .87, 2.2, 'tri'),), pelv=(.62, 2.4), pec=(.32, .55, 6.4), front=gillslits('2a1818', t=.2), eye=None, mouth=0, x1=34, over=hammer, **SH)


def jaws(P):
    x = P.X
    P.poly(spline([(x(.03), 16.2, 1), (x(.1), 16.6), (x(.2), 16.4, 1), (x(.15), 18.4), (x(.07), 18, 1)]), '6a1420', mask=P.m)
    for i in range(6):
        a = x(.045 + i * .026)
        P.poly([(a, 16.2 + .1 * i), (a - .62, 16.3 + .1 * i), (a - .3, 17.4)], 'ffffff')
    P.stroke([(x(.02), 16.1), (x(.1), 16.5), (x(.21), 16.2)], P.line, .35)


fish(25, 16, [(0, .1, .02), (.18, .62, .62), (.4, 1, .94), (.74, .42, .4), (1, .13, .13)], '124a54', '2f7c84', 'fafaf6', fin='14505a', tip='3a8a90', tail='lunate', tl=7, th=16, dors=((.36, .56, 7.4, 'shark'), (.84, .91, 2, 'shark')), anal=((.82, .9, 1.8, 'tri'),), pelv=(.64, 2.6), pec=(.36, .5, 7), front=many(gillslits('0c3038', 5), jaws), eye=(.15, -.2, .85), iris='20262c', mouth=0, k=(.3, .12), line='08262c', **SH)
fish(30, 10.8, [(0, .1, .4), (.08, .42, .62), (.28, .9, .92), (.48, 1, .9), (.8, .46, .4), (1, .16, .15)], '2c241a', '4c3f2e', 'f4eede', fin='40342a', tip='76664f', tail='lunate', tl=6.6, th=14, dors=((.46, .62, 5.4, 'shark'), (.78, .85, 2, 'shark')), anal=((.78, .85, 1.8, 'tri'),), pelv=(.66, 2), pec=(.32, .5, 7), eye=(.13, .16, .8), iris='20202a', mouth=.12, my=.34, nose=.04, k=(.4, .56), x1=37.6, front=gillslits('241c14', 4, .2),
     pat=[dots('fffbe8', 60, .34, -.95, .15, .05, seed=12, gap=1.1)], **SH)


def sucker(P):
    q = P.mask(ring(P.X(.17), 9.8, 5.6, 1.9))
    P.paint(q, 'b8b8bc', edge=.4, r=.8)
    P.stroke([(P.X(-.02), 9.8), (P.X(.36), 9.8)], '4a4a54', .4, .9)
    for i in range(9):
        P.stroke([(P.X(.01 + i * .04), 8), (P.X(.022 + i * .04), 9.8), (P.X(.01 + i * .04), 11.6)], '4a4a54', .35, .9, 0, q)


fish(27, 9.6, 'long', '2c2c34', '7c7e88', 'c8cad0', fin='34343e', tip='70727c', tl=6.6, th=10, dors=((.58, .92, 4, 'tri'),), anal=((.58, .92, 3.6, 'tri'),), pelv=(.44, 2.6), pec=(.32, .4, 5), eye=(.12, .16, 1.2), iris='bcd8e8', mouth=.1, my=.5, pat=[hline('f0f0f4', -.12, .9, .2, 1.05, soft=.1), hline('1c1c24', .16, 1.5, -.02, 1.05, soft=.12)], over=sucker)


@item
def angler():
    P, c = Pen('120d2a'), '4a3f7c'
    P.finpat, P.rays = None, True
    yy, xx = YY, XX
    f = ('3a306a', '7c70b8')
    Fish.web(P, spline([(12, 12, 1), (6, 8), (2.6, 9, 1), (4.4, 12), (2, 14.4, 1), (4.4, 16.4), (2.8, 20, 1), (7, 19.4), (12, 17, 1)]), (12 - xx) / 9, *f, [((12, 14.4), (2, y)) for y in (8.6, 11.4, 14.4, 17.4, 20.4)])
    Fish.web(P, spline([(17, 8, 1), (12.6, 3.4), (9.8, 4.4, 1), (11.6, 9.6, 1)]), (9 - yy) / 5, *f, [((14, 9), (x, 3)) for x in (10, 11.6, 13)])
    Fish.web(P, spline([(17, 21, 1), (13, 25.6), (10, 24.6, 1), (12, 19.4, 1)]), (yy - 20) / 5, *f, [((14, 20), (x, 26)) for x in (10, 11.6, 13)])
    P.limb([(24.6, 7), (25.6, 2.8), (30, 1.8), (34, 4)], [1.2, .8, .6, .5], c, edge=.3)
    m = P.shape([(33.6, 9.6), (28, 6), (21, 5.4), (14, 8.4), (10.6, 13), (11, 17.6), (16, 22.4), (23, 24), (30, 22.6), (34.6, 18)], c, r=3)
    P.spots([(21, 8.4, 6, 1.6)], 'b8a8f0', alpha=.4, soft=.8, mask=m)
    P.shape([(34.4, 11, 1), (30, 13), (26.4, 17), (29, 19), (34.6, 18, 1), (32.4, 15)], '1c0c24', edge=.35, vol=0)
    for i in range(6):
        a = 33.6 - i * 1.25
        y0 = 11.5 + i * .75 + (i > 3) * .5
        P.shape([(a, y0, 1), (a - .75, y0 + .4, 1), (a - .1, y0 + 2.2, 1)], 'f6f0dc', smooth=False, edge=.15, vol=0)
        P.shape([(a, 18.3 + .1 * i - (i > 4) * .8, 1), (a - .75, 18.4 + .08 * i - (i > 4) * .8, 1), (a - .3, 16.5 + .1 * i, 1)], 'f6f0dc', smooth=False, edge=.15, vol=0)
    R = random.Random(8)
    P.spots([(R.uniform(12, 25), R.uniform(8, 22), .4, .35) for _ in range(26)], '2a2154', alpha=.7, soft=.08, mask=m)
    P.spots([(R.uniform(12, 25), R.uniform(8, 22), .25, .2) for _ in range(20)], 'a89ae0', alpha=.7, soft=.06, mask=m)
    Fish.web(P, spline([(21.6, 15.6, 1), (17.4, 14), (15, 16), (16, 19.4), (19.4, 20), (21.6, 17.6, 1)]), (21.6 - xx) / 7, *f, [((21.4, 16.6), (15, y)) for y in (14.4, 16.4, 18.4, 20)])
    P.ball(34.6, 5.4, 1.9, 1.9, '8afce8', r=.8, edge=.3)
    P.spots([(34.9, 4.9, .9, .8)], 'ffffff', alpha=.95, soft=.2)
    P.eye(27.4, 10.4, 1.5, 'd0ecd8')
    return P


@item
def oarfish():
    P = Pen('1c2c4c')
    path = [(35, 15), (29, 14.6), (23, 12), (17, 12.6), (12, 17), (7, 18.6), (2.6, 15.6)]
    m = P.tube(path, [6.6, 7, 6.4, 5.6, 4.4, 3, .7])
    q, w = list(P.path), list(P.width)
    for i in range(6, len(q) - 4, 4):
        x, y = q[i]
        n = 3.4 + 1 * math.sin(i * .5)
        P.limb([(x, y - w[i] * .4), (x - 1, y - w[i] * .5 - n * .6), (x - 2.2, y - w[i] * .5 - n)], [1.9, 1.2, .4], 'e8402c' if i % 8 else 'f4684a', edge=.2, r=.5)
    for a, n in ((-.2, 10), (.2, 10.6), (.6, 10.4)):
        P.limb([(33, 12.4), (32 - 3 * a, 7), (31 - n * a * 1.1, 13.6 - n * 1.15)], [1.2, .9, 1.4], 'f04a34', edge=.3, r=.5)
    P.limb([(29, 17.6), (26, 22), (19, 25)], [1, .7, .5], 'e8402c', edge=.3)
    P.ball(18.4, 25.2, 1.7, 1, 'f04a34', a=-.2, edge=.3, r=.5)
    P.paint(m, 'dfe9f4', r=2)
    P.stroke([(x, y - v * .28) for (x, y), v in zip(q, w)][6:-14:6], '8aa8d4', 1.3, .7, .4, m)
    for i in range(24, len(q) - 12, 9):
        x, y = q[i]
        P.stroke([(x + .3, y - w[i] * .32), (x - .3, y + w[i] * .1)], '34507c', .55, .85, .06, m)
    P.spots([(q[i][0], q[i][1] + w[i] * .25, .3, .3) for i in range(28, len(q) - 12, 9)], '34507c', alpha=.7, mask=m)
    P.shape([(38.4, 14.4), (36, 11.4), (32, 11), (29.4, 14), (30, 18), (34, 19), (37.4, 17.4)], 'c8d8ea', r=1.5)
    P.stroke([(38, 15.6), (36.4, 16.6), (35, 16.4)], P.line, .45)
    P.stroke([(31, 12), (30.4, 15), (31.4, 18)], P.line, .4, .7)
    P.eye(34.6, 13.8, 1.6, 'f4e27a')
    return P


def dome(P):
    x = P.X(.17)
    m = P.mask(spline([(x + 5, 14), (x + 4, 9), (x, 6.4), (x - 4.6, 8), (x - 5, 11.6), (x - 1, 14.4)]))
    P.paint(m, '6ee0d0', edge=.45, r=1.6)
    P.spots([(x + .6, 11.4, 1.6, 1.9), (x - 1.8, 11, 1.2, 1.5)], '1c8a54', alpha=.95, soft=.08, mask=m)
    P.spots([(x + .6, 10.4, 1.4, .8), (x - 1.8, 10, 1, .6)], 'a8fc9c', alpha=.95, soft=.12, mask=m)
    P.spots([(x + 1.6, 8.4, 2.4, .7)], 'ffffff', alpha=.85, soft=.25, mask=m)
    P.spots([(P.X(.015), 14.6, .55, .5)], P.line)
    P.spots([(P.X(.02), 14.4, .2, .2)], 'ffffff')


fish(22, 14, 'head', '3c342c', '6a5c48', '9c8c6c', fin='2c5a68', tip='7cb4bc', tl=7.4, th=12, dors=((.54, .8, 4, 'round'),), anal=((.6, .8, 3.8, 'round'),), pelv=(.5, 4.6), pec=(.38, .35, 6), scale=2, scalec='241c14', eye=None, gill=.36, mouth=.1, my=.4, over=dome)


def lobes(P):
    for x, y, a in ((25, 19, 2.1), (17, 19.6, 2.1), (13.4, 19, 2.3), (14, 9.4, -2.2)):
        n = 3
        d = (math.cos(a), math.sin(a))
        P.limb([(x, y - d[1]), (x + d[0] * n * .7, y + d[1] * n * .7)], [3, 2.2], '2a4854', r=.8)
        P.paddle(x + d[0] * n * .4, y + d[1] * n * .4, 5, a, '1c8a94', '5ce4dc', .8)


fish(25, 15.5, [(0, .1, .3), (.12, .6, .7), (.36, 1, 1), (.78, .76, .78), (1, .4, .4)], '1c2c34', '3c5660', '6c868a', fin='1c8a94', tip='5ce4dc', tail='round', tl=7, th=13, dors=((.3, .46, 5.6, 'spiny'),), anal=(), pelv=None, behind=lobes, scale=2, scalec='0e1a20', eye=(.15, -.22, 1.6), iris='d8f078', mouth=.18, my=.26, line='0a171c',
     pat=lambda P: [P.spots([(P.X(t) + a, P.cy + v * P.h / 2 + b, r, r * .8) for a, b, r in ((0, 0, .8), (.8, .5, .5), (-.7, .4, .5))], 'eef8f4', alpha=.9, soft=.1, mask=P.m) for t, v in ((.36, -.4), (.46, .25), (.54, -.45), (.62, .3), (.7, -.25), (.79, .35), (.87, -.3), (.95, .15))])


# ------------------------------------------------------------ rác
def lid(P, pts, c):
    m = P.shape(pts, c, r=1)
    cx, cy = np.mean([p[0] for p in pts]), np.mean([p[1] for p in pts])
    for k in (.74, .48):
        q = spline([(cx + (p[0] - cx) * k, cy + (p[1] - cy) * k) for p in pts])
        P.stroke(q + q[:1], dark(c, .35), .3, .6, .04, curve=False)
        P.stroke([(x + .15, y + .3) for x, y, *_ in q[:len(q) // 2]], 'ffffff', .3, .7, .04, curve=False)
    P.spots([(cx + 1, cy - 1, 1, 2)], 'ffffff', alpha=.7, soft=.4, mask=m)


def can(red, band):
    P = Pen('23202c')
    lid(P, [(13, 11.4), (10.4, 6.6), (12, 2.2), (17, 1.2), (21, 4), (20.4, 9)], 'd4dade')
    P.shape([(10, 11, 1), (30, 11, 1), (30, 22, 1), (26.6, 25.4), (20, 26.4), (13.4, 25.4), (10, 22, 1)], red, r=2.2)
    m = P.mask(spline([(10, 11, 1), (30, 11, 1), (30, 22, 1), (26.6, 25.4), (20, 26.4), (13.4, 25.4), (10, 22, 1)]))
    P.poly(spline([(9, 14.8, 1), (14, 17), (20, 17.8), (26, 17), (31, 14.8, 1), (31, 19.6, 1), (26, 21.8), (20, 22.6), (14, 21.8), (9, 19.6, 1)]), band, mask=m)
    P.shape([(26, 19.4), (22, 17.4), (17, 18), (14.4, 19.6), (12.4, 17.8, 1), (12.6, 21.8, 1), (14.4, 20.2), (17, 21.6), (22, 21.8)], 'fdfaf0', edge=.35, r=.6, line=dark(red, .3))
    P.spots([(23, 19, .7, .7)], dark(red, .4))
    for x in (16.4, 18.4, 20.4):
        P.stroke([(x, 18.6), (x - .5, 19.8), (x, 21)], red, .45, .9)
    P.stroke([(10, 22.4), (13.6, 24.8), (20, 25.8), (26.4, 24.8), (30, 22.4)], 'c4ccd2', 1.1, 1, 0)
    P.stroke([(10, 21.8), (13.6, 24.2), (20, 25.2), (26.4, 24.2), (30, 21.8)], P.line, .3, .8)
    P.poly([(12, 11), (14.4, 11), (14.4, 26), (12, 26)], 'ffffff', alpha=.45, soft=.5, mask=m)
    P.poly([(27, 11), (31, 11), (31, 26), (27, 26)], '160e20', alpha=.4, soft=.8, mask=m)
    P.ball(20, 11, 10.2, 3.6, 'e0e6ea', r=.7)
    P.ball(20, 11.3, 8.6, 2.6, '2c2634', edge=.3, vol=0)
    P.spots([(20, 12.6, 6.6, 1.1)], '6a5a62', alpha=.8, soft=.3)
    P.spots([(13, 13.6, .5, .4), (15, 23, .4, .5), (25.6, 14, .6, .4)], '8a4a24', alpha=.8, soft=.12)
    return P


@item
def tin():
    return can('d23a2e', 'e8604a')


@item
def flattin():
    P = Pen('23202c')
    side = spline([(4.6, 15, 1), (35.4, 15, 1), (35.4, 20, 1), (31, 24), (20, 25.8), (9, 24), (4.6, 20, 1)])
    m = P.mask(side)
    lid(P, [(7.6, 13), (6, 7), (9, 2.4), (18, 2.2), (27, 4.4), (29.4, 8.6), (24, 11.4)], 'd8dee2')
    P.paint(m, 'cc3428', r=1.8)
    P.poly(spline([(3, 18, 1), (10, 21), (20, 22.4), (30, 21), (37, 18, 1), (37, 20.6, 1), (30, 23.4), (20, 24.6), (10, 23.4), (3, 20.6, 1)]), 'f6cc3a', mask=m)
    P.poly(spline([(11, 19.6, 1), (20, 20.8), (29, 19.6, 1), (29, 23.6, 1), (20, 24.8), (11, 23.6, 1)]), 'fcd23a', mask=m)
    P.shape([(26, 22.2), (22, 20.9), (17, 21.4), (14.6, 21, 1), (14.8, 23.6, 1), (17, 23.2), (22, 23.8)], '4aa8e8', edge=.25, r=.5, line='1c4a8a')
    P.stroke([(4.6, 20.6), (9, 24), (20, 25.6), (31, 24), (35.4, 20.6)], 'c4ccd2', .8)
    P.poly([(6.4, 15), (8.6, 15), (8.6, 26), (6.4, 26)], 'ffffff', alpha=.4, soft=.5, mask=m)
    P.poly([(31, 15), (36, 15), (36, 26), (31, 26)], '160e20', alpha=.35, soft=.8, mask=m)
    P.ball(20, 15, 15.5, 5, 'e0e6ea', r=.8)
    P.ball(20, 15.4, 13.4, 3.7, '3a2c30', edge=.3, vol=0)
    P.stroke([(12, 16), (18, 15.2), (25, 15.8)], 'e8e2d2', .55)
    for i in range(5):
        P.stroke([(14 + i * 2, 14), (13.4 + i * 2, 15.6), (14 + i * 2, 17.2)], 'e8e2d2', .42)
    P.shape([(25, 15.6), (27, 13.6), (30, 15), (30, 16.6), (27, 17.4)], 'c8d0cc', r=.6, edge=.25)
    P.spots([(28.4, 15, .5, .5)], '1c1820')
    P.shape([(12.4, 16, 1), (9.4, 14, 1), (10.4, 16), (9.4, 18, 1)], 'c8d0cc', r=.5, edge=.25)
    return P


@item
def boot():
    """Ủng cao su cũ: lót nâu, đế bong há mõm."""
    P, c = Pen('16142a'), '45425e'
    P.shape([(12, 20.6, 1), (22, 22.4), (28, 23.6), (33.4, 27, 1), (30, 27.6), (24, 26.4), (17.4, 24.4, 1), (17, 26, 1), (10.4, 25.4, 1), (10, 21.6, 1)], '2c2a42', r=.9)
    P.shape([(22, 20.4, 1), (34, 21.6, 1), (33, 26.4, 1), (27, 23.6)], '9a4c26', edge=.3, r=.7)
    P.spots([(30.4, 24, 1.6, .9)], 'e0925a', alpha=.8, soft=.3)
    m = P.shape([(8.6, 4.4, 1), (20.8, 3.6, 1), (20.4, 8.4), (21.4, 12), (26, 13), (31.6, 14.6), (35.4, 18.4), (34.6, 21.8), (29, 22.4), (21.4, 21), (17, 22.6), (10.4, 22.4), (9.6, 18), (10.6, 12), (9.4, 8)], c, r=2.4, vol=1.1)
    P.spots([(28.4, 16.8, 4, 1.7)], '9a98b8', alpha=.6, soft=.7, mask=m)
    P.spots([(13, 13, 1.8, 6.4)], '7c7a9a', alpha=.55, soft=.9, mask=m)
    P.poly(spline([(18, 8), (22, 8), (22, 13), (26, 17), (20, 20), (17, 15)]), '242238', alpha=.5, soft=.8, mask=m)
    for q in ([(12, 16.6), (15.4, 17.8), (18.6, 17.2)], [(12.4, 18.8), (16, 19.8), (20, 18.6)], [(21, 12.6), (22.6, 14.6), (22.4, 17)]):
        P.stroke(q, '221f36', .5, .75, .1, m)
        P.stroke([(x + .2, y + .7) for x, y in q], '8a88aa', .35, .5, .1, m)
    P.stroke([(17.4, 9), (18.6, 10.4), (20, 10)], 'd4d2ec', .6, .9, 0, m)
    P.ball(14.6, 4.2, 6.6, 2.9, 'b6b4d0', a=-.06, r=.7)
    P.ball(14.6, 4.4, 5.3, 2, '8a4022', a=-.06, edge=.3, vol=0)
    P.spots([(16.4, 4.8, 2.6, 1)], 'e09464', alpha=.8, soft=.35)
    P.spots([(11.4, 4.2, 1.8, 1.1)], '4c1e10', alpha=.7, soft=.35)
    return P


@item
def paper():
    """Giấy vụn vò mềm, hai múi, lấm vài vết ố."""
    P = Pen('8a8898')
    m = P.shape([(8, 10), (8.6, 5), (13, 2.6), (18, 3.4), (20.6, 7), (21, 10.4), (25, 10.8), (30, 12.2), (33, 16), (31.6, 19.6), (28.8, 21), (27.4, 24.4), (22.6, 25.8), (18, 23.6), (15.6, 20.8), (11.4, 20.6), (8.4, 17.6), (9.4, 14)], 'fbfaf8', r=2, vol=.55)
    for q in ([(12, 6), (15, 8.6), (14, 12.4), (17, 15.6)], [(20.6, 10.4), (17.6, 12.6), (17, 15.6), (20, 19)], [(31, 16), (26, 16.4), (22, 14.4)], [(27.6, 21.4), (24, 20), (20, 19), (18, 22.6)], [(9.4, 14), (12, 15), (14, 18.6)], [(18, 5), (17.4, 8), (19.6, 9.6)]):
        P.stroke([(x + .3, y + .5) for x, y in q], 'b4b2c4', 1.1, .6, .35, m)
        P.stroke(q, 'a09eb0', .4, .75, .06, m)
    P.spots([(12, 9.4, .9, .6), (29, 18, 1, .6), (23.4, 23.4, 1.6, .5)], 'f0c49c', alpha=.85, soft=.25, mask=m)
    P.spots([(27.6, 14.2, 1.5, .8)], '9c8c7c', alpha=.8, soft=.3, mask=m)
    P.spots([(14, 4.8, 2.6, 1), (24, 12.6, 2, .8)], 'ffffff', alpha=.9, soft=.4, mask=m)
    return P


def draw(i):
    return MAKE[i]().finish()


if __name__ == '__main__':
    assert len(MAKE) == 84, len(MAKE)
    pick = [int(a) for a in sys.argv[1:]] or range(84)
    with ProcessPoolExecutor() as ex:
        done = dict(zip(pick, ex.map(draw, pick)))
    size = (W * K * COLS, H * K * math.ceil(84 / COLS))
    sheet = Image.open(OUT).convert('RGBA') if os.path.exists(OUT) else Image.new('RGBA', size)
    if sheet.size != size:
        sheet = Image.new('RGBA', size)
    for i, im in done.items():
        sheet.paste(im, (i % COLS * W * K, i // COLS * H * K))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    sheet.save(OUT)
    print(sheet.size, len(done))
