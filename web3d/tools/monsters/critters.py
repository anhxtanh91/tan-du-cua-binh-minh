"""Vẽ thú rừng, gia súc nhỏ, sói và hai con nhớt, cùng phong cách phẳng với người và quái.

hd2d/animals/deer, stag, rabbit: 3 hàng (mặt về người xem, sang phải, quay lưng), cột theo src/animalSheets.json.
anim8/<tên>.png và anim8/ext/<tên>.png: gà, mòng biển, mèo, chó, sói, nhớt, quái san hô; tám hướng đứng, đi, chạy như tờ hình người.
Chạy: python3 tools/monsters/critters.py [tên ...]     cần numpy, Pillow
"""
import math, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
import gen_monsters as G
from gen_monsters import OUT, Rig, ease, mix, rot
if __name__ == '__main__': G.canvas(64, 60)
from people import V3, bend2, dn

PI2 = 2 * math.pi
WILD = os.path.join(OUT, '../hd2d/animals')


# ------------------------------------------------------------ thú bốn chân thon: hươu, chó, mèo, sói
def beast(k, act, t):
    """act: stand, graze, walk, run; t: nhịp 0..1. H là chiều cao vai, L nửa thân, W nửa bề ngang."""
    r = Rig(); ph = t * PI2; H, L, W, m, leg = k['H'], k['L'], k['W'], k['fur'], k['leg']; walk, run = act == 'walk', act == 'run'
    bob = abs(math.sin(ph)) * 0.6 if walk else (math.sin(ph) * H * 0.1 + H * 0.06) if run else math.sin(ph) * 0.25; pit = math.cos(ph) * 0.13 if run else 0
    b = r.sub((0, H + bob, 0), rot('x', pit)); b.g = 50; slim = k.get('slim', 0.8)
    b.ball((0, 0.1, -L * 0.62), (W * 0.96, W * 1.06, L * 0.46), m); b.ball((0, -W * 0.05, 0), (W * slim, W * 0.92 * (0.5 + slim / 2), L * 0.75), m); b.ball((0, 0, L * 0.55), (W * 0.94, W * 1.14, L * 0.42), m)
    if k.get('belly'): b.g += 1; b.ball((0, -W * 0.62, L * 0.05), (W * 0.7, W * 0.5, L * 0.78), k['belly'])
    k.get('coat', lambda *a: 0)(b, k)
    for q in (-1, 1):          # -1 chân sau, 1 chân trước
        for e in (-1, 1):
            r.g += 1; dz, up = 0, 0
            if walk: p = ph + (0 if e > 0 else math.pi) + (0 if q > 0 else 0.5 * math.pi); dz, up = math.sin(p) * H * 0.2, max(0, math.cos(p)) * H * 0.13
            if run: p = ph + (0 if q > 0 else math.pi) + e * 0.3; dz, up = math.sin(p) * H * 0.55, max(0, math.cos(p)) * H * 0.2 + max(0, bob) * 0.6
            top = b.to((e * W * 0.5, -W * 0.3, q * L * 0.66)); foot = V3(e * W * (0.55 if q > 0 else 0.62), 0.9 + up, q * L * (0.66 if q > 0 else 0.78) + dz); n = np.linalg.norm(top - foot)
            if q < 0: r.ball(top + (0, 0.2, -0.2), (W * 0.42, W * 0.8, L * 0.3), m)
            bend2(r, top, foot, max(H - W * 0.3 - 0.9, 1) * (1.012 if act in ('stand', 'graze') else 1.03), (0, 0, 1 if q > 0 else -1), leg * 1.25, leg * 0.72, m, k.get('shin', m)); r.g += 1; r.ball(foot + (0, -0.1, leg * 0.3), (leg * 0.95, 0.95, leg * 1.15), k.get('hoof', m))
    # cổ và đầu
    b.g += 60; g = act == 'graze'; nz, ny = k['neck']; N0 = V3(0, W * 0.35, L * 0.72); N1 = V3(0, ny, L * 0.72 + nz) if not g else V3(0, -H * 0.66 + math.sin(ph) * 0.5, L * 0.72 + nz + 3.4)
    if run: N1 = N1 + V3(0, -ny * 0.22, nz * 0.5)
    b.rod(N0, N1, k['nw'] * 1.45, k['nw'], m)
    if k.get('bib'): b.g += 1; b.rod(N0 + (0, -W * 0.2, W * 0.62), mix(N0, N1, 0.75) + (0, -0.6, k['nw'] * 0.6), k['nw'] * 0.75, k['nw'] * 0.6, k['bib'])
    h = b.sub(N1, rot('x', (0.95 if g else 0.05 * math.sin(ph) if walk else -0.1) - pit) * k.get('hs', 1)); h.g = b.g + 1; k['head'](h, k, act, t); b.g = h.g + 5
    k['tail'](b, k, math.sin(ph * (2 if walk or run else 1)), act)
    return r


def deer_head(h, k, act, t):
    m = k['fur']; h.ball((0, 0.8, 0.6), (2.7, 2.6, 3), m); h.rod((0, 0.4, 2.2), (0, -0.7, 6), 2, 1.25, m); h.g += 1; h.ball((0, -1.2, 5.6), (1.2, 0.85, 1.5), k['belly']); h.ball((0, -0.3, 7.1), (0.9, 0.75, 0.7), '#3a2624')
    for e in (-1, 1):
        h.g += 1; h.rod((e * 2, 2, -0.4), (e * 5.4, 3.6, -1.2), 1.15, 0.7, m); h.dot((e * 3.6, 2.7, 0.2), (e * 0.2, 0, 1), [(0, 0, 'e0b49a')], 2)
        h.dot((e * 2.3, 1.1, 2.0), (e * 0.8, 0, 0.5), [(0, 0, '2a1a1c'), (0, 1, '2a1a1c')], 1.6)
        if k.get('antler'):
            c = '#cdb68c'; s = k['antler']; h.g += 1; P = [V3(e * 1.3, 3, -0.4), V3(e * 3.4, 7 * s, -2.4), V3(e * 6, 11.4 * s, -1.8), V3(e * 5.6, 15 * s, 0.4)]
            for a, b in zip(P, P[1:]): h.rod(a, b, 0.95, 0.75, c)
            h.rod(P[0] + (e * 0.4, 1.4, 0), (e * 2.4, 6.4 * s, 3.2), 0.75, 0.5, c); h.rod(P[1], (e * 6.4, 8.4 * s, 1), 0.75, 0.5, c); h.rod(P[2], (e * 9, 14 * s, -2.8), 0.75, 0.5, c)
def deer_coat(b, k):
    W, L = k['W'], k['L']
    for e in (-1, 1):
        for i, (z, y) in enumerate(((-0.86, 0.62), (-0.55, 0.86), (-0.22, 0.6), (0.1, 0.8), (0.42, 0.6), (-0.7, 0.2), (-0.36, 0.26))): b.dot((e * W * 0.8, W * y, L * z), (e, 0.2, 0), [(0, 0, 'e6cfa4')], 3)
def deer_tail(b, k, s, act): b.g += 1; up = act == 'run'; b.rod((0, k['W'] * 0.5, -k['L'] * 1.02), (s * 0.4, k['W'] * (1.4 if up else -0.1), -k['L'] * 1.2), 1.35, 1.0, '#efe3c8'); b.g += 1; not up and b.ball((0, k['W'] * 0.62, -k['L'] * 1.06), (1.3, 0.9, 1), k['fur'])
DEER = dict(H=18, L=10.6, W=5.3, hs=1.25, slim=0.86, leg=1.25, nw=1.9, neck=(5.6, 11), fur='#a9713f', shin='#96623a', belly='#e6d3ae', bib='#d9b98c', hoof='#3c2a28', head=deer_head, coat=deer_coat, tail=deer_tail)
STAG = dict(DEER, H=19, L=11.4, W=5.9, leg=1.4, nw=2.4, neck=(5.4, 11.4), fur='#8f5c36', shin='#7b4e30', bib='#6e472e', antler=1.0)


def dog_head(h, k, act, t):
    m = k['fur']; h.ball((0, 0.6, 0), (3, 2.7, 2.8), m); h.g += 1; h.rod((0, -0.4, 1.8), (0, -0.9, 4.4), 1.5, 1.15, k['belly']); h.ball((0, -0.3, 5.3), (0.8, 0.7, 0.6), '#2e2024')
    for e in (-1, 1): h.g += 1; h.rod((e * 2.3, 2.4, -1), (e * 3.3, -0.2, -1.2), 1.0, 0.9, k.get('ear', m)); h.dot((e * 1.4, 0.8, 2.4), (e * 0.6, 0, 0.7), [(0, 0, '2a1a1c')], 1.6)
def dog_tail(b, k, s, act): b.g += 1; b.rod((0, k['W'] * 0.6, -k['L']), (s * 1.6, k['W'] * 2, -k['L'] * 1.35), 1.05, 0.8, k['fur']); b.g += 1; b.ball((s * 1.7, k['W'] * 2.1, -k['L'] * 1.37), (0.9, 1, 0.9), k['belly'])
DOG = dict(H=7.6, L=6, W=2.7, leg=1.05, nw=1.9, neck=(2, 3.8), fur='#b0783f', shin='#e6d3ae', belly='#e6d3ae', bib='#e6d3ae', ear='#7d5030', head=dog_head, tail=dog_tail)
def cat_head(h, k, act, t):
    m = k['fur']; h.ball((0, 0.4, 0), (2.9, 2.5, 2.5), m); h.g += 1; h.ball((0, -0.7, 1.9), (1.3, 0.9, 0.9), k['belly']); h.dot((-0.4, -0.2, 2.6), (0, 0, 1), [(0, 0, 'c98078')], 1.6)
    for e in (-1, 1): h.g += 1; h.rod((e * 1.8, 2.2, -0.2), (e * 2.2, 4.4, -0.4), 0.95, 0.35, m); h.dot((e * 1.5, 0.7, 2), (e * 0.5, 0, 0.8), [(0, 0, '4f6b3a')], 1.6)
def cat_tail(b, k, s, act): b.g += 1; P = [V3(0, k['W'] * 0.4, -k['L']), V3(s * 0.8, k['W'] * 1.2, -k['L'] * 1.4), V3(s * 1.6, k['W'] * 3, -k['L'] * 1.35)]; [b.rod(a, c, 0.85, 0.8, k['fur']) for a, c in zip(P, P[1:])]
def cat_coat(b, k): b.g += 1; [b.ball((0, k['W'] * 0.35, z * k['L']), (k['W'] * 0.86, k['W'] * 0.78, 0.55), k['stripe']) for z in (-0.6, -0.15, 0.3)]
CAT = dict(H=4.8, L=4.9, W=2.1, leg=0.9, nw=1.4, neck=(1.4, 2.2), fur='#8d8a8e', belly='#dcd6cc', stripe='#67646c', head=cat_head, tail=cat_tail, coat=cat_coat)


def wolf_head(h, k, act, t):
    m = k['fur']; h.ball((0, 0.8, 0), (3.9, 3.6, 3.7), m); h.g += 1; h.rod((0, -0.2, 2.6), (0, -1, 6.6), 2.1, 1.4, k['belly']); h.g += 1; h.rod((0, 1, 2.8), (0, 0.2, 6.6), 1.5, 0.9, m); h.ball((0, 0.2, 7.6), (0.95, 0.8, 0.7), '#2a2028')
    for e in (-1, 1):
        h.g += 1; h.ball((e * 3.1, -0.8, 0.6), (1.4, 2, 2), k['belly']); h.g += 1; h.rod((e * 2.4, 3.2, -0.6), (e * 3.3, 7.4, -1.2), 1.6, 0.4, m)
        h.dot((e * 2, 1.4, 3.2), (e * 0.55, 0, 0.8), [(0, 0, k['eye']), (e, -1, '2a2028'), (0, -1, '2a2028')], 1.8)
def wolf_coat(b, k):
    W, L = k['W'], k['L']; b.g += 1; c = k['mane']; b.ball((0, W * 0.24, L * 0.62), (W * 1.12, W * 1.22, L * 0.36), c); b.ball((0, W * 0.6, L * 0.98), (W * 0.86, W * 0.96, L * 0.26), c)
    for i in range(6): b.rod((0, W * 0.9, L * (0.9 - i * 0.26)), (0, W * (1.52 - i * 0.07) * k.get('ruff', 1), L * (0.66 - i * 0.26)), 1.3, 0.45, c)
    if k.get('ruff', 1) > 1: b.g += 1; [b.rod((math.sin(a) * W * 0.9, W * 0.5 + math.cos(a) * W, L * 0.8), (math.sin(a) * W * 1.6, W * 0.5 + math.cos(a) * W * 1.7, L * 0.5), 1.4, 0.5, k['glow']) for a in np.linspace(-2.2, 2.2, 9)]
def wolf_tail(b, k, s, act): b.g += 1; L = k['L']; b.rod((0, 1, -L), (s * 1.2, 0 if act != 'run' else 1.6, -L - 5), 1.5, 2.1, k['fur']); b.rod((s * 1.2, 0 if act != 'run' else 1.6, -L - 5), (s * 2, -2.4 if act != 'run' else 1.4, -L - 8.4), 2.1, 0.6, k['mane'])
WOLF = dict(H=12.6, L=9.8, W=4.4, leg=1.55, nw=2.9, neck=(3.6, 4.6), fur='#7f8490', shin='#a7a8aa', belly='#c8c6bf', mane='#5d6270', eye='e8b64c', head=wolf_head, coat=wolf_coat, tail=wolf_tail)
GREY = dict(WOLF, fur='#857a70', shin='#a3988a', belly='#cfc3ac', mane='#5f554f')
SILVER = dict(WOLF, H=13, W=4.8, fur='#a9b3c0', shin='#c8ced4', belly='#e6e8e6', mane='#75829a', eye='7fd0f0', ruff=1.3, glow='#8fa2bc')
SUN = dict(WOLF, H=13, W=4.8, fur='#c98f3e', shin='#ddb068', belly='#f0dca8', mane='#a45f2c', eye='fff0b0', ruff=1.3, glow='#e2a548')


# ------------------------------------------------------------ thỏ: thân tròn, đùi sau to, tai dài
def rabbit(act, t):
    r = Rig(); ph = t * PI2; m, w, d = '#a5815a', '#ecdfc6', '#7d5e42'; hop = act == 'hop'; up = max(0, math.sin(ph)) * 4 if hop else 0; st = math.cos(ph) if hop else 0; breathe = math.sin(ph) * 0.2 if not hop else 0
    b = r.sub((0, up, 0), rot('x', -0.34 * st if hop else 0)); b.g = 1; tall = 0 if hop else 1
    b.ball((0, 5, -2.6), (4.4, 4.8 + breathe, 5), m); b.ball((0, 5.2 + tall, 1.4), (3.7, 4.2 + breathe, 4.2), m); b.g += 1; b.ball((0, 3.6 + tall, 3.6), (2.7, 3.2, 2.4), w)
    b.g += 1; b.ball((0, 5, -7.8), (2.2, 2.2, 1.9), w)
    for e in (-1, 1):
        k = -4 * (1 - st) * 0.6 if hop else 0; b.g += 1; b.ball((e * 3.4, 3.6, -2.4), (2, 3.1, 3.2), m); b.g += 1; b.ball((e * 3.5, 0.95 + (0.8 if hop else 0), -1.2 + k), (1.35, 1, 3.1), m); b.g += 1; b.rod((e * 1.7, 4, 4), (e * 1.7, 0.9, 5 + (2.4 * st if hop else 0)), 1.2, 1.05, w)
    b.g += 1; h = b.sub((0, 10.2 + tall * 1.4, 5), rot('x', 0.1 if hop else 0.04 * math.sin(ph))); h.g = b.g; h.ball((0, 0, 0), (4.3, 3.5, 3.8), m); h.g += 1; h.ball((0, -1.2, 2.8), (2, 1.5, 1.7), w); h.dot((-0.4, -0.3, 4.4), (0, 0, 1), [(0, 0, 'c27a74'), (1, 0, 'c27a74')], 1.8)
    for e in (-1, 1): h.g += 1; tip = V3(e * 3, 8.6, -2.6 + e * 0.9) if not hop else V3(e * 2.8, 6.4, -8); h.rod((e * 1.6, 2.6, -0.8), mix((e * 1.6, 2.6, -0.8), tip, 0.6), 1.2, 1.45, m); h.rod(mix((e * 1.6, 2.6, -0.8), tip, 0.6), tip, 1.45, 0.7, m); h.g += 1; h.rod(mix((e * 1.6, 2.6, -0.8), tip, 0.3) + (0, 0, 0.9), mix((e * 1.6, 2.6, -0.8), tip, 0.75) + (0, 0, 0.9), 0.6, 0.6, '#d6a48c'); h.dot((e * 2.6, 0.7, 2.4), (e * 0.7, 0, 0.7), [(0, 0, '2a1a1c'), (0, 1, '2a1a1c')], 1.8)
    return r


# ------------------------------------------------------------ chim đi bộ: gà, mòng biển
def bird(k, act, f):
    r = Rig(); ph = f / 12 * PI2; walk = act != 'idle'; peck = ease(max(0, math.sin(ph * 1))) if act == 'idle' and k.get('peck') else 0; c = k['fur']
    for e in (-1, 1): r.g += 1; p = ph + (0 if e > 0 else math.pi); dz, up = (math.sin(p) * 2, max(0, math.cos(p)) * 1.2) if walk else (0, 0); r.rod((e * 1.3, 4, 0), (e * 1.4, 0.7 + up, dz), 0.6, 0.6, '#c98a3c'); r.ball((e * 1.4, 0.5 + up, dz + 0.8), (0.9, 0.5, 1.4), '#c98a3c')
    b = r.sub((0, 5.8 + abs(math.sin(ph)) * 0.4 * walk, 0), rot('x', 0.12 + peck * 0.4)); b.g = 20; b.ball((0, 0, 0), (3.3, 3.1, 4.2), c); b.rod((0, 0.6, -3), (0, k['up'], -6.6), 1.9, 0.9, k['tail'])
    for e in (-1, 1): b.g += 1; b.ball((e * 2.7, 0.5, -0.8), (1.1, 1.9, 3.2), k['wing'])
    b.g += 1; N = mix((0, 5.4, 3.2), (0, -1.6, 6.6), peck); b.rod((0, 0.6, 2.4), N, 2, 1.7, c); h = b.sub(N, rot('x', peck * 0.8)); h.g = b.g; h.ball((0, 0.5, 0.2), (2.1, 2, 2.1), c); h.g += 1; h.rod((0, 0.2, 1.8), (0, -0.2, 3.9), 0.85, 0.4, k['bill'])
    if k.get('comb'): h.g += 1; [h.ball((0, 2.7 - abs(i) * 0.4, -i * 1.1), (0.7, 1, 0.75), '#c4473c') for i in (-1, 0, 1)]; h.g += 1; h.ball((0, -1.4, 1.9), (0.7, 1, 0.6), '#c4473c')
    for e in (-1, 1): h.dot((e * 1.4, 0.8, 1), (e * 0.8, 0, 0.5), [(0, 0, '2a1a1c')], 1.6)
    return r
HEN = dict(peck=1, comb=1, up=3.4, bill='#d9a03e')
BIRDS = dict(chick_w=dict(HEN, fur='#e8dfca', wing='#cfc2a6', tail='#cfc2a6'), chick_w2=dict(HEN, fur='#c9bfae', wing='#9c8e7e', tail='#6b5f58'), chick_b=dict(HEN, fur='#a8663a', wing='#7f4a2c', tail='#4c3a34'), chick_y=dict(HEN, fur='#d6a64c', wing='#b07c34', tail='#7f5228'),
             gull1=dict(fur='#ece8dc', wing='#a4aeb8', tail='#5a626e', up=0.6, bill='#d99a3a'), gull2=dict(fur='#dcd6c8', wing='#87929e', tail='#4a5260', up=0.6, bill='#d99a3a'))


# ------------------------------------------------------------ nhớt và quái san hô
def slime(act, f):
    r = Rig(); ph = f / 12 * PI2; s = math.sin(ph) * (0.1 if act == 'idle' else 0.24); up = max(0, math.sin(ph)) * (0 if act == 'idle' else 5); c = '#5fa8a0'; b = r.sub((0, up, 0), np.eye(3)); q = 1 + s
    b.ball((0, 4.8 * q, 0), (7.6 / q ** 0.5, 4.8 * q, 7.8 / q ** 0.5), c); b.ball((0, 2.6, 0), (8.6 / q ** 0.5, 2.6, 8 / q ** 0.5), c); b.ball((0, 9 * q, -0.6), (2.6, 2 * q, 2.6), c)
    b.g += 1; [b.ball((x, y * q, z), v, '#8fcfc0') for x, y, z, v in ((-4.4, 7.4, 4.6, 1.3), (5.2, 3.6, 5.6, 0.9), (2.4, 9, 3.4, 0.8))]
    for e in (-1, 1): b.dot((e * 3, 5.6 * q, 6.6), (e * 0.3, 0, 0.9), [(0, 0, '23383c'), (0, 1, '23383c'), (e, 0, '23383c'), (e, 1, '23383c'), (0, 0, 'f0f4e4')], 3)
    b.dot((-1.5, 3.6 * q, 7.6), (0, 0, 1), [(0, 0, '23383c'), (1, 1, '23383c'), (2, 1, '23383c'), (3, 0, '23383c')], 3); return r
def coral(act, f):
    """Cục đá biển mọc san hô, sáu chân cua, hai càng."""
    r = Rig(); ph = f / 12 * PI2; walk = act != 'idle'; b = r.sub((0, 5.4 + math.sin(ph * 2) * 0.35, 0), np.eye(3)); b.g = 40; rock = '#6f7a86'
    for e in (-1, 1):
        for i, z in enumerate((-3.4, 0, 3.2)): r.g += 1; p = ph + i * 2.1 + (0 if e > 0 else math.pi); up = max(0, math.cos(p)) * 2 * walk; dz = math.sin(p) * 2 * walk; r.rod((e * 5, 5, z), (e * 9.4, 6.6 + up, z * 1.3 + dz), 1.2, 1.1, '#c06a5a'); r.rod((e * 9.4, 6.6 + up, z * 1.3 + dz), (e * 11.4, 0.7 + up, z * 1.5 + dz), 1.1, 0.6, '#c06a5a')
    b.ball((0, 0.8, 0), (7.2, 5.2, 6.4), rock); b.g += 1; b.ball((-2.4, 3.6, -1), (4, 3.4, 4), '#87929a')
    for i, (x, z, h, c) in enumerate(((-3.6, -1, 8, '#d9705e'), (3.4, -1.6, 9.4, '#d9705e'), (0.4, -3.6, 7, '#e09a58'), (5.4, 1.6, 5, '#b8689a'), (-5.6, 1.4, 4.6, '#b8689a'))):
        b.g += 1; a = V3(x, 3.6, z); t = V3(x * 1.35, 4 + h, z * 1.2); b.rod(a, t, 1.5, 1.0, c); mid = mix(a, t, 0.55); [b.rod(mid, mid + V3(s * 2.6, 2.8, s * 0.8), 1.0, 0.8, c) for s in (-1, 1)]
    for e in (-1, 1): b.g += 1; b.ball((e * 2.5, 1.6, 5.6), 1.5, '!f2ead0'); b.dot((e * 2.3, 1.7, 7.2), (e * 0.3, 0, 1), [(0, 0, '241c24')], 2.5); b.g += 1; g = math.sin(ph + e) * 0.6; b.rod((e * 5, -0.6, 4), (e * 6.4, 0.6 + g, 8), 1.3, 1.5, '#c06a5a'); b.g += 1; b.ball((e * 6, 1.4 + g, 9.6), (2.1, 1.7, 2.5), '#d9705e')
    return r


def anim8(name, act, f):
    t = f / 12
    if name in BIRDS: return bird(BIRDS[name], act, f), 1
    if name in ('slime', 'coral'): return dict(slime=slime, coral=coral)[name](act, f), 1
    k = dict(cat=CAT, dog1=DOG, dog2=dict(DOG, fur='#5b4a44', ear='#3c302e'), dog3=dict(DOG, fur='#d2b27a', ear='#a5793f'), wolf=SUN, wolf_grey=GREY, wolf_silver=SILVER)[name]
    return beast(k, 'stand' if act == 'idle' else act, t), 1
ANIM8 = [*BIRDS, 'slime', 'coral', 'cat', 'dog1', 'dog2', 'dog3', 'wolf', 'wolf_grey', 'wolf_silver']
def anim_rows(job):
    name, act = job; out = Image.new('RGBA', (768, 512))
    for f in range(12):
        r, S = anim8(name, act, f)
        for d in range(8): out.paste(Image.fromarray(G.draw(r, -d * math.pi / 4, S)), (f * 64, d * 64))
    return name, act, out


def wild(name):
    """hươu, nai, thỏ: ba góc nhìn trên một tờ; ô hươu 64 x 60, ô thỏ 32 x 30, chân ở đáy ô."""
    seq = [('sit', t) for t in (0, 0.5)] + [('hop', t) for t in (0, 0.25, 0.5, 0.75)] if name == 'rabbit' else [(a, i / n) for a, n in (('stand', 2), ('graze', 2), ('run', 4), ('walk', 4)) for i in range(n)]
    x0, w, h = (16, 32, 30) if name == 'rabbit' else (0, 64, 60); out = Image.new('RGBA', (w * len(seq), h * 3))
    for c, (a, t) in enumerate(seq):
        r = rabbit(a, t) if name == 'rabbit' else beast(STAG if name == 'stag' else DEER, a, t)
        for j, d in enumerate((0, 6, 4)): out.paste(Image.fromarray(G.draw(r, -d * math.pi / 4 + (0.0 if j == 1 else 0), 1)).crop((x0, 60 - h, x0 + w, 60)), (c * w, j * h))
    out.save(f'{WILD}/{name}.png'); return name


if __name__ == '__main__':
    names = sys.argv[1:] or ['deer', 'stag', 'rabbit', *ANIM8]; A = [n for n in names if n in ANIM8]; I = {n: (Image.new('RGBA', (768, 1024)), Image.new('RGBA', (768, 512))) for n in A}
    with Pool() as p:
        print(p.map(wild, [n for n in names if n not in ANIM8]))
        for n, a, im in p.imap_unordered(anim_rows, [(n, a) for n in A for a in ('idle', 'walk', 'run')]): I[n][a == 'run'].paste(im, (0, 512 if a == 'walk' else 0))
    for n in A: I[n][0].save(f'{OUT}/{n}.png'); I[n][1].save(f'{OUT}/ext/{n}.png')
