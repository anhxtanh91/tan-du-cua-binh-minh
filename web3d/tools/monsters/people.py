"""Vẽ người (dân làng, lính, nhân vật chính trừ Kael) vào public/assets/anim8 và anim8/ext, cùng phong cách phẳng với quái.

Mỗi người là một dòng trong PEOPLE (dáng, tóc, râu, mũ, áo, váy, áo choàng, đồ cầm tay), nên tám hướng, đi, chạy và hai mươi việc làm luôn là cùng một người.
anim8/<tên>.png: ô 64, 12 cột x 16 hàng, chân ở hàng 60; 0-7 đứng, 8-15 đi. ext/<tên>.png: 8 hàng chạy, thêm 20 việc x 4 hướng (xuống, trái, lên, phải) cho người trong ACTORS.
Chạy: python3 tools/monsters/people.py [tên ...]     cần numpy, Pillow
"""
import math, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
import gen_monsters as G
from gen_monsters import OUT, Rig, aim, ease, mix, rot

G.canvas(64, 60)
PI2 = 2 * math.pi
ACTS = 'hammer sweep water hoe pray sit eat read talk hawk stretch knit play draw_water lamp lift doze stir chop wave'.split()
ACTORS = 'boy1 bram elder_f farmer garan girl guard hanna lyra maren elf_m elf_f elf_girl elf_boy'.split()
V3 = lambda *a: np.array(a, float)
SKIN, TAN, PALE, ROSY = '#d99a6c', '#c78558', '#e2ae86', '#e0a47c'
IRON, IRON2, WOOD, LEATHER, BONE, GOLD = '#8b929a', '#646b78', '#7d5534', '#6f452b', '#d8c8a4', '#c9993f'


def bend2(r, a, b, L, way, r0, r1, m, m2=None):
    """Tay hoặc chân hai khúc dài L từ a tới b, khuỷu gập về phía way."""
    a, b, way = np.array(a, float), np.array(b, float), np.array(way, float); d = b - a; n = np.linalg.norm(d) or 1
    if n > L: b = a + d * L / n; d = b - a; n = L
    u = d / n; w = way - u * (way @ u); w /= np.linalg.norm(w) or 1; k = (a + b) / 2 + w * math.sqrt(max(0, L * L - n * n)) / 2
    r.rod(a, k, r0, (r0 + r1) / 2, m); r.rod(k, b, (r0 + r1) / 2, r1, m2 or m); return b


# ------------------------------------------------------------ đồ nghề, vẽ trong khung bàn tay, y là hướng mũi
def t_hammer(w): w.rod((0, -2.5, 0), (0, 6, 0), 0.8, 0.8, WOOD); w.g += 1; w.box((0, 7, 0), (1.5, 1.5, 3), IRON)
def t_sledge(w): w.rod((0, -8, 0), (0, 9, 0), 0.8, 0.8, WOOD); w.g += 1; w.box((0, 10.4, 0), (2.7, 2.6, 4.2), IRON)
def t_axe(w): w.rod((0, -5, 0), (0, 7.4, 0), 0.8, 0.8, WOOD); w.g += 1; w.box((0, 6.4, 2), (0.8, 1.5, 1.6), IRON2); w.box((0, 6.4, 3.8), (0.7, 2.5, 0.7), IRON)
def t_hoe(w): w.rod((0, -9, 0), (0, 9, 0), 0.75, 0.75, WOOD); w.g += 1; w.box((0, 9, 2), (1.7, 0.8, 2.4), IRON)
def t_broom(w): w.rod((0, -9, 0), (0, 5, 0), 0.75, 0.75, WOOD); w.g += 1; w.rod((0, 5, 0), (0, 6, 0), 1.2, 1.4, LEATHER); w.rod((0, 6, 0), (0, 10.5, 0), 1.7, 2.6, '#c79f52')
def t_spear(w): w.rod((0, -11, 0), (0, 15, 0), 0.75, 0.75, WOOD); w.g += 1; w.rod((0, 13.6, 0), (0, 16, 0), 0.9, 1.9, IRON); w.rod((0, 16, 0), (0, 20, 0), 1.9, 0.5, IRON)
def t_staff(w): w.rod((0, -11, 0), (0, 12, 0), 0.8, 0.95, WOOD); w.rod((0, 12, 0), (1.4, 15.5, 0), 1.0, 1.1, WOOD); w.rod((1.4, 15.5, 0), (-1, 17, 0), 1.0, 0.8, WOOD)
def t_cane(w): w.rod((0, -9, 0), (0, 1.4, 0), 0.75, 0.8, WOOD); w.rod((0, 1.4, 0), (0, 2, 2.4), 0.8, 0.8, WOOD)
def t_orb(w): w.rod((0, -11, 0), (0, 11, 0), 0.8, 0.9, '#5a4634'); w.g += 1; w.ball((0, 13.6, 0), 2.3, '#79c3b4')
def t_bow(w): P = [(0, y, 3.2 - (y / 9.5) ** 2 * 4.4) for y in np.linspace(-9.5, 9.5, 10)]; [w.rod(a, b, 0.8, 0.8, WOOD) for a, b in zip(P, P[1:])]; w.rod(P[0], P[-1], 0.4, 0.4, BONE)
def t_lantern(w):
    """Đèn treo thẳng xuống dưới bàn tay."""
    w.rod((0, 0, 0), (0, -2, 0), 0.5, 0.5, IRON2); w.g += 1; w.ball((0, -2.8, 0), (1.9, 1, 1.9), '#7a5a34'); w.g += 1; w.ball((0, -5, 0), (1.9, 2, 1.9), '!f3c76a'); w.ball((0, -5, 1), (0.9, 1.1, 1.2), '!fff0b8'); w.g += 1; w.ball((0, -7.2, 0), (2, 0.8, 2), '#7a5a34')
def t_sword(w): w.rod((0, -2, 0), (0, 1, 0), 0.8, 0.8, LEATHER); w.bar((-2.2, 1.2, 0), (2.2, 1.2, 0), 0.7, 0.7, GOLD); w.g += 1; w.bar((0, 1.8, 0), (0, 12, 0), 1.0, 0.6, IRON)
def t_can(w): w.ball((0, -2.6, 0), (2.4, 2.4, 2.4), IRON); w.g += 1; w.rod((0, -3, 2), (0, -0.6, 5.6), 0.7, 0.9, IRON); w.rod((0, 0, -1.4), (0, 0, 1.4), 0.5, 0.5, IRON2)
def t_pole(w): w.rod((0, -5, 0), (0, 13, 0), 0.7, 0.7, WOOD); w.g += 1; w.ball((0, 14.6, 0), (1.3, 1.9, 1.3), '!f3b552'); w.ball((0, 14.2, 0.8), (0.7, 1, 0.8), '!fff0b8')
def t_spoon(w): w.rod((0, -8, 0), (0, 6, 0), 0.75, 0.75, WOOD)
def t_harp(w):
    """Đàn luýt đeo ngang bụng."""
    w.ball((0, -3, 0), (3, 3.6, 1.7), '#a8703c'); w.g += 1; w.rod((0, 0, 0.4), (0, 8, 0.4), 0.9, 0.7, '#5d3a26'); w.ball((0, -2.4, 1.6), (0.9, 0.9, 0.4), '!3a2420')


# ------------------------------------------------------------ dáng của từng việc: trả về vị trí tay (khung thân, vai ở y 8.4) và cách đứng
HANG = lambda e, sw=0: V3(e * 6.4, 0.2, 0.9 + sw)
def keys(t, *K):
    """Nội suy vòng qua các mốc (khung, giá trị); t là khung 0..11."""
    K = [*K, (K[0][0] + 12, K[0][1])]; t = t if t >= K[0][0] else t + 12
    for (a, x), (b, y) in zip(K, K[1:]):
        if a <= t <= b: return mix(x, y, ease((t - a) / (b - a)))
def pose(k, act, f, d=0):
    ph = f / 12 * PI2; s, c = math.sin(ph), math.cos(ph)
    q = dict(R=HANG(-1), L=HANG(1), legs='stand', bob=s * 0.35, lean=0, nod=0, turn=0, tool=None, dir=V3(0, 1, 0), wR=(-0.35, -0.4, -1), wL=(0.35, -0.4, -1), eyes='open', two=0, extra=None)
    u = lambda **a: q.update(a) or q
    if act == 'idle': return q
    if act == 'walk': return u(legs='walk', bob=abs(s) * 1.0 - 0.4, R=HANG(-1, 3.2 * s) + V3(0, abs(s) * 0.5, 0), L=HANG(1, -3.2 * s) + V3(0, abs(s) * 0.5, 0), lean=0.05, turn=s * 0.12)
    if act == 'run': return u(legs='run', bob=abs(c) * 1.6 - 0.6, R=V3(-5.8, 3.2 + max(0, s) * 2, 1 + 5 * s), L=V3(5.8, 3.2 + max(0, -s) * 2, 1 - 5 * s), lean=0.26, nod=-0.14, turn=s * 0.22, wR=(-0.4, -0.7, -1), wL=(0.4, -0.7, -1))
    if act in ('hammer', 'chop', 'hoe'):
        two = act != 'hammer'; x = -1.2 if two else -4.4; side = d in (2, 6)      # nhìn ngang: giơ ra trước mặt cho thấy rõ đồ nghề
        H = keys(f, (0, V3(x, 3, 6)), (4, V3(x, 12.4, 7) if side else V3(x - 3, 15, 3)), (6.6, V3(x, 1.6, 7.4)), (8, V3(x, 1.6, 7.4))); D = keys(f, (0, V3(0, 0.5, 1)), (4, V3(0, 1, 0.12) if side else V3(-0.55, 1, -0.25)), (6.6, V3(0, -0.35, 1)), (8, V3(0, -0.3, 1)))
        ln = keys(f, (0, V3(0.1)), (4, V3(-0.1)), (6.6, V3(0.34)), (8, V3(0.32)))[0]
        return u(R=H, dir=D, tool=dict(hammer=t_hammer, chop=t_axe, hoe=t_hoe)[act], two=3.4 if two else 0, L=q['L'] + V3(0, 1, 1), lean=ln, legs='brace', nod=-0.05)
    if act == 'sweep': x = s * 3.4; return u(R=V3(-2.4 + x * 0.3, 6.6, 5), dir=V3(0.12 + x * 0.09, -1, 0.42), tool=t_broom, two=4, lean=0.14, turn=-s * 0.2, legs='brace')
    if act == 'water':
        def drip(r, H): r.g += 1; [r.ball(H + V3(0, -1.6 - i * 2.2 - (f % 3) * 0.7, 7 + i * 0.3), 0.62, '!8fc4d4') for i in range(4)]
        return u(R=V3(-3, 4.4, 6.2), dir=V3(0, 0.9, 0.35 + s * 0.06), tool=t_can, lean=0.16, nod=0.12, extra=drip, upright=True)
    if act == 'pray': return u(R=V3(-0.8, 6.2, 5), L=V3(0.8, 6.2, 5), legs='kneel', nod=0.32 + s * 0.03, lean=0.06, eyes='shut', wR=(-1, -1, 0), wL=(1, -1, 0))
    if act == 'sit': return u(R=V3(-3, 1.4, 5.4), L=V3(3, 1.4, 5.4), legs='sit')
    if act == 'eat':
        g = keys(f, (0, V3(-2.6, 3.4, 5.4)), (4, V3(-1, 9.6, 5.6)), (6, V3(-1, 9.6, 5.6)), (10, V3(-2.6, 3.4, 5.4)))
        def bowl(r, H): r.g += 1; r.ball((2, 2.8, 6.6), (2.3, 1.2, 2.1), '#8a5d3a'); r.ball((2, 3.5, 6.7), (1.6, 0.5, 1.4), '!e0c48a'); r.g += 1; r.ball(H + V3(0.4, 0.6, 1.2), (1.2, 0.9, 1), '#d2a060')
        return u(R=g, L=V3(2.6, 2, 5.4), legs='sit', extra=bowl, nod=0.1)
    if act == 'read':
        def book(r, H):
            for e in (-1, 1): r.g += 1; r.box((e * 1.9, 5.6, 6.6), (1.9, 2.3, 0.6), '#8c4238', rot('x', -0.5) @ rot('y', -e * 0.35)); r.g += 1; r.box((e * 1.8, 6, 6.0), (1.6, 2, 0.5), '#e2d5b4', rot('x', -0.5) @ rot('y', -e * 0.35))
        return u(R=V3(-3.4, 4.6, 5.6), L=V3(3.4 - (1.6 if f in (9, 10) else 0), 4.6 + (1 if f in (9, 10) else 0), 5.6), extra=book, nod=0.26)
    if act == 'talk': return u(L=V3(5.2, 4.6 + s * 1.8, 5 + c), R=HANG(-1) + V3(0, max(0, -s) * 2, max(0, -s) * 2), nod=s * 0.07, wL=(0.6, -1, -0.4), mouth=f % 4 < 2)
    if act == 'hawk': return u(R=V3(-3, 11.2, 5.4), L=V3(8.4 + c * 1.6, 12.6 + s, 1.4), nod=-0.1, wR=(-1, -0.6, 0), wL=(1, -1, 0), mouth=f % 6 < 4)
    if act == 'stretch': g = max(0, s) if f < 6 else 0; g = ease(g); return u(R=mix(HANG(-1), (-4.4, 17, -1), g), L=mix(HANG(1), (4.4, 17, -1), g), lean=-0.14 * g, nod=-0.12 * g, wR=(-1, 0, 0), wL=(1, 0, 0), eyes='shut' if g > 0.5 else 'open')
    if act == 'knit':
        def yarn(r, H): r.g += 1; r.ball((0, 1.7, 6.8), (2.7, 1.5, 1.5), '#b05a52'); r.g += 1; r.rod((-2.6, 4.2 + s * 0.6, 6.4), (2.4, 2.6, 8), 0.42, 0.42, BONE); r.rod((2.6, 4.2 - s * 0.6, 6.4), (-2.4, 2.6, 8), 0.42, 0.42, BONE)
        return u(R=V3(-2.4, 3.4 + s * 0.6, 5.6), L=V3(2.4, 3.4 - s * 0.6, 5.6), legs='sit', extra=yarn, nod=0.22)
    if act == 'play': g = abs(math.sin(ph)); return u(R=V3(-7 - g * 2, 4 + g * 8, 1), L=V3(7 + g * 2, 4 + g * 8, 1), bob=g * 4, legs='hop' if g > 0.3 else 'stand', wR=(0, -1, -1), wL=(0, -1, -1), mouth=True)
    if act == 'draw_water':
        g = f / 6 % 1; a, b = (9 - g * 6, 3 + g * 6) if f < 6 else (3 + g * 6, 9 - g * 6)
        def rope(r, H): r.g += 1; r.rod((0, 21, 6.4), (0, -6, 6.4), 0.55, 0.55, '#b8965e')
        return u(R=V3(-0.4, a, 5.8), L=V3(0.4, b, 5.8), lean=0.06 + s * 0.06, legs='brace', extra=rope, nod=0.05)
    if act == 'lamp': return u(R=mix((-7.4, 5, 3), (-7, 11, 3.4), ease(min(1, max(0, 0.5 - c * 0.8)))), dir=V3(0.05, 1, 0.12), tool=t_pole, nod=-0.16)
    if act == 'lift':
        g = keys(f, (0, V3(0)), (2, V3(0)), (6, V3(1)), (9, V3(1)))[0]
        def crate(r, H): r.g += 1; y = H[1]; z = H[2] + 1.6; r.box((0, y + 0.6, z), (3.5, 2.9, 2.5), '#9a6c40'); r.g += 1; [r.box((0, y + e, z), (3.7, 0.5, 2.7), '#6d4629') for e in (-1.6, 2.8)]
        return u(R=mix((-4, 0.4, 7), (-4, 4.4, 5.2), g), L=mix((4, 0.4, 7), (4, 4.4, 5.2), g), lean=0.62 * (1 - g) - 0.06 * g, legs='squat', deep=(1 - g) * 3.4, extra=crate, nod=-0.2 * (1 - g))
    if act == 'doze': g = 0.3 + max(0, s) * 0.16; return u(R=V3(-3, 1.4, 5.4), L=V3(3, 1.4, 5.4), legs='sit', nod=g, lean=0.06, eyes='shut')
    if act == 'stir':
        def pot(r, H): pass
        return u(R=V3(-0.6 + c * 1.8, 5.4, 6 + s), dir=V3(-c * 0.12, -1, 0.3 - s * 0.12), tool=t_spoon, lean=0.2, nod=0.2, pot=True, L=V3(5.4, 1.6, 2.4))
    if act == 'wave': return u(L=V3(7.2 + s * 2.2, 14.6, 1.4), wL=(1, -1, 0), nod=-0.04, mouth=True)
    raise KeyError(act)


# ------------------------------------------------------------ đầu, tâm hộp sọ ở (0, 0, 0)
dn = lambda c, m=0.7: '%02x%02x%02x' % tuple(int(v * m) for v in G.hexes(c)[0])
def head(h, k, q):
    skin, hair, st, hat = k['skin'], k.get('hair', '#4b3024'), k.get('style', 'short'), k.get('hat'); hc = k.get('hatc', '#7d5534'); R = 6.4
    if hat == 'shroud':       # mũ trùm rỗng, chỉ có hai đốm mắt
        h.ball((0, -0.4, 0.4), (5.4, 5.8, 5), skin); h.g += 1; h.ball((0, 1.3, -2.4), (7.2, 7.2, 5.6), hc); h.rod((0, 6, -2.4), (0, 5.4, -7), 3.2, 1.1, hc)
        for a in np.linspace(-2.6, 2.6, 21): h.ball((math.sin(a) * 6, 0.4 + math.cos(a) * 6.2, 1 + math.cos(a) * 2.2), (1.4, 1.4, 1.4), hc)
        for e in (-1, 1): h.dot((e * 2.3, 0, 4.6), (e * 0.4, 0, 0.9), [(0, 0, k['eye']), (-e, 0, k['eye']), (0, 1, dn(k['eye']))], 3)
        return
    h.ball((0, 0, 0), (6.1, 6.0, 5.9), skin); h.ball((0, -2.6, 1), (4.7, 3.3, 4.5), skin); h.ball((0, -1.4, 6), (0.75, 0.7, 0.75), skin)
    if hat not in ('hood', 'shroud'):
        for e in (-1, 1): h.ball((e * 6, -1, -0.2), (1.0, 1.5, 1.1), skin); k.get('elf') and h.rod((e * 6, -0.6, -0.4), (e * 9, 2.2, -1.8), 1.2, 0.4, skin)
    # mặt: chấm đúng điểm ảnh nên mắt miệng lúc nào cũng rõ
    lid, br = '2c1c20', k.get('brow', hair)[1:]; dk = '%02x%02x%02x' % tuple(int(v * 0.74) for v in G.hexes(skin[1:])[0]); ey = k.get('eye', '4a3228')
    for e in (-1, 1):
        px = [(0, 0, lid), (0, 1, ey)] if q['eyes'] == 'open' else [(0, 1, lid), (-e, 1, lid)]
        if k.get('lash'): px += [(e, 0, lid)]
        if not k.get('nobrow'): px += [(0, -2, dn(br)), (e, -2, dn(br))] if not k.get('stern') else [(-e, -1, dn(br)), (0, -1, dn(br)), (e, -2, dn(br))]
        if k.get('old'): px += [(e, 2, dk)]
        if k.get('blush'): px += [(e, 2, 'd98270')]
        if k.get('blind'): px = [(0, 0, 'cfc4b4'), (0, 1, 'e8e0d0'), (0, -2, dn(br)), (e, -2, dn(br))]
        if k.get('scar') and e > 0: px += [(0, 2, 'a85a50'), (0, 3, 'a85a50')]
        if k.get('glasses'): px += [(-e, 0, 'd9b45a'), (-e, 1, 'd9b45a'), (e, 0, 'd9b45a'), (e, 1, 'd9b45a'), (0, 2, 'd9b45a')]
        if k.get('patch') and e < 0: px = [(i, j, '2a2026') for i in (-1, 0, 1) for j in (0, 1)] + [(2, -1, '2a2026'), (3, -1, '2a2026'), (-2, -1, '2a2026'), (0, -1, '2a2026'), (1, -1, '2a2026'), (-1, -1, '2a2026')]
        if k.get('hollow'): px = [(i, j, '2c3a58') for i in (0, e) for j in (0, 1, 2)] + [(0, 1, k['eye'])]
        h.dot((e * 2.7, -0.4, 4.3), (e * 0.62, 0, 0.78), px, 2.6)
    if k.get('mask'): h.g += 1; h.ball((0, -3.4, 1), (5.6, 2.9, 5.6), k['mask'])
    elif not k.get('beard'): h.dot((-0.4, -3.4, 5.2), (0, 0, 1), [(0, 0, dn('b06a54', 0.8)), (1, 0, dn('b06a54', 0.8))] + ([(0, 1, '7a3a34'), (1, 1, '7a3a34')] if q.get('mouth') else []), 2)
    # râu
    b, bc = k.get('beard'), k.get('beardc', hair)
    if b:
        h.g += 1
        if b == 'stubble': h.ball((0, -3.6, 1.3), (4.5, 2.5, 4.4), dn_hex(bc, skin)); h.dot((-0.4, -3.6, 5.6), (0, 0, 1), [(0, 0, '7e4a3a'), (1, 0, '7e4a3a')], 2)
        else:
            L = dict(short=0.4, full=2.6, long=6.4, braid=5)[b]
            sm = b == 'short'
            for a in np.linspace(-0.95, 0.95, 11) if sm else np.linspace(-1.15, 1.15, 11): h.rod((math.sin(a) * 5.2, (-4.2 if sm else -3.6) + abs(a) * 1.5, math.cos(a) * 4.7 + 0.5), (math.sin(a) * 4.0, -4.9 - L * (1 - abs(a) * 0.55), math.cos(a) * 4.8 + 0.6), 0.85 if sm else 1.1, 0.95, bc)
            h.rod((-1.9, -2.9, 5.2), (1.9, -2.9, 5.2), 0.75, 0.75, bc)
            if b == 'braid': h.g += 1; [h.rod((e * 1.9, -8, 5), (e * 1.7, -12, 5.2), 1.3, 0.9, bc) for e in (-1, 1)]; h.g += 1; [h.ball((e * 1.8, -10, 5.4), (1.2, 0.7, 1.1), GOLD) for e in (-1, 1)]
            if not q.get('mouth') and b != 'short': pass
            else: h.dot((-0.4, -3.9, 5.8), (0, 0, 1), [(0, 0, '7a3a34'), (1, 0, '7a3a34')], 2.5)
    # tóc
    h.g += 1; cap = st != 'bald'; shaggy = st in ('messy', 'kid')
    if cap and hat not in ('hood', 'shroud'):
        h.ball((0, 1.2, -1.7), (6.7, 6.7, 5.7), hair) if st != 'crop' and hat not in ('cap', 'flat', 'open') else h.ball((0, 0.8, -1), (6.4, 5.0, 5.7), hair)
        n = 7 if st != 'crop' and hat not in ('cap', 'flat', 'open') else 0
        for i, a in enumerate(np.linspace(-1.2, 1.2, n)):       # mái
            y0 = 5.6; drop = dict(short=1.9, slick=1.2, messy=[3.2, 2, 3.4, 2.2, 3, 1.8, 3.2][i], kid=[3.6, 2.6, 3.6, 2.4, 3.2, 2.6, 3.6][i], part=3.4 - abs(a - 0.5) * 0.1 if abs(a) > 0.6 else 1.4, bun=1.5 + abs(a) * 1.4, long=3.6 if abs(a) > 0.7 else 1.7).get(st, 1.8 + abs(a) * 1.2)
            h.rod((math.sin(a) * 4.8, y0, math.cos(a) * 3.8), (math.sin(a) * 6.2, y0 - drop, math.cos(a) * 5.6), 1.5, 1.1, hair)
        for e in (-1, 1): h.rod((e * 5.9, 3, -1.2 if st in ('long', 'part') else -0.4), (e * 6.0, dict(long=-6.5, part=-3.5, bun=-1.2, braid=-3, kid=-1.6, pig=-2, messy=-1).get(st, 0.4), -1.6 if st in ('long', 'part') else -0.2), 1.3, 1.0, hair)
    if shaggy and not hat: [h.rod((x, 5.6, z), (x * 1.5, 8.4 - abs(x) * 0.35, z * 1.3 - 0.4), 1.6, 0.5, hair) for x, z in ((-3.4, 0), (-0.6, 1.6), (2.8, 0.4), (1, -3), (-2.6, -3.4))]
    if st in ('long', 'part') and hat not in ('hood', 'shroud'): L = -9 if st == 'long' else -5; [h.rod((x, 1, -4.6 + abs(x) * 0.22), (x * 1.02, L + abs(x) * 0.2, -4.6 + abs(x) * 0.2), 2.2, 1.8, hair) for x in (-4.8, -2.4, 0, 2.4, 4.8)]
    if st == 'bun': h.g += 1; h.ball((0, 5.6, -5.6), (3.1, 3, 2.9), hair); h.g += 1; h.ball((0, 4.4, -4.6), (2.2, 0.8, 2.4), k.get('tie', '#a85048'))
    if st == 'braid': h.g += 1; P = [(0, -1, -6.2), (2.2, -4.6, -5.6), (4.2, -7, -2), (4.6, -11, 2.4)]; [h.rod(a, b, 1.7, 1.5, hair) for a, b in zip(P, P[1:])]; h.g += 1; h.ball(P[-1], (1.4, 0.9, 1.4), k.get('tie', '#a85048')); h.g += 1; h.rod(P[-1], (4.6, -13, 2.6), 1.2, 0.7, hair)
    if st == 'pig':
        for e in (-1, 1): h.g += 1; h.ball((e * 6.9, 0.4, -2), 1.1, k.get('tie', '#b8504a')); h.g += 1; h.rod((e * 7.6, 0, -2), (e * 8.6, -5.4, -1.4), 1.9, 1.0, hair)
    if st == 'tail': h.g += 1; h.rod((0, 2, -6.8), (0, -8, -7), 2, 1, hair)
    # mũ
    h.g += 1
    if hat == 'straw' or hat == 'brim':
        w = 10.6 if hat == 'straw' else 10; h.ball((0, 3.4, -0.4), (w, 1.1, w * 0.95), hc); h.g += 1; h.ball((0, 4.2, -0.6), (6.5, 1.5, 6.3), k.get('band', '#7a3f34')); h.g += 1; h.ball((0, 5.4, -0.6), (5.9, 4.4 if hat == 'brim' else 3.8, 5.7), hc)
        if k.get('feather'): h.g += 1; h.rod((5.6, 4.6, 0), (8.6, 10.6, -3.4), 0.9, 0.7, k['feather'])
    if hat == 'cap': h.ball((0, 3.4, -0.6), (7, 5, 6.7), hc); h.g += 1; h.ball((0, 2.6, 0), (7.1, 1.3, 7), k.get('band', hc))
    if hat == 'flat': h.ball((0, 4.4, -0.8), (7.4, 3, 7), hc); h.g += 1; h.ball((0, 3.4, 4.2), (4.8, 0.8, 3.4), hc)
    if hat == 'kettle':
        h.ball((0, 3.4, -0.2), (6.9, 5.3, 6.7), IRON); h.g += 1; h.ball((0, 3, 0), (8.9, 0.95, 8.7), IRON); h.g += 1; h.ball((0, 9.2, -0.2), (1.1, 1.1, 1.1), IRON2)
        for e in (-1, 1): h.rod((e * 6, 2, 0.6), (e * 4.8, -5, 1.6), 0.55, 0.55, LEATHER)
    if hat == 'helm':        # mũ kín có khe mắt
        h.ball((0, 0.4, 0), (7.1, 7.4, 7), k.get('steel', IRON)); h.ball((0, -3, 0.6), (6, 4.4, 5.8), k.get('steel', IRON)); h.g += 1; h.dot((-3.5, 0.4, 6.4), (0, 0, 1), [(x, y, '241a24') for x in range(8) for y in (0,)] + [(x, 1, k.get('slit', '4a3a44')) for x in (1, 6)], 4); h.dot((-1, -4, 6), (0, 0, 1), [(0, 0, '3a3440'), (2, 0, '3a3440'), (0, 2, '3a3440'), (2, 2, '3a3440')], 4)
        [h.dot((e * 7, 0.4, 2), (e, 0, 0.15), [(e * 0, 0, '241a24'), (-e, 0, '241a24')], 4) for e in (-1, 1)]
        if k.get('horns'): [setattr(h, 'g', h.g + 1) or h.rod((e * 5.4, 4.4, -0.6), (e * 9.4, 6.4, -0.4), 2, 1.6, '#8b82a8') or h.rod((e * 9.4, 6.4, -0.4), (e * 9, 13, 1.4), 1.6, 0.5, '#8b82a8') for e in (-1, 1)]
        else:
          for i in range(5): h.rod((0, 6.6, 3 - i * 1.8), (0, 9.6 - abs(i - 1) * 0.5, 1.4 - i * 2.4), 1.4, 1, k.get('plume', '#a03c38'))
    if hat == 'open':        # mũ sắt hở mặt
        h.ball((0, 1.9, -1.7), (7.1, 6.5, 5.9), IRON); [h.rod((e * 6.2, 3, -0.6), (e * 5.8, -4, 0.2), 1.5, 1.2, IRON) for e in (-1, 1)]; h.rod((-5.6, 3.6, 3), (5.6, 3.6, 3), 1.3, 1.3, IRON); h.g += 1; h.rod((-5, 4, 4.4), (5, 4, 4.4), 0.8, 0.8, k.get('trim', GOLD)); h.g += 1
        for i in range(5): k.get('plume') and h.rod((0, 7.4, 2.6 - i * 1.8), (0, 10.6 - abs(i - 1) * 0.5, 1 - i * 2.4), 1.4, 1, k['plume'])
    if hat in ('hood', 'scarf'):
        s = 1 if hat == 'hood' else 0.93
        if hat == 'hood' and cap: [h.rod((math.sin(a) * 4.4, 5, math.cos(a) * 4), (math.sin(a) * 5.6, 3 - abs(a) * 1.6, math.cos(a) * 5), 1.3, 1.0, hair) for a in (-0.7, -0.45, 0.45, 0.7)]; h.g += 1
        h.ball((0, 1.3, -2.6), (7.5 * s, 7.3 * s, 5.8 * s), hc); hat == 'hood' and h.rod((0, 6.4, -2.4), (0, 6.6, -6.8), 3.4, 1.2, hc)
        for a in np.linspace(-2.5, 2.5, 21): h.ball((math.sin(a) * 6.4 * s, 0.6 + math.cos(a) * 6.4 * s, 0.2 + math.cos(a) * 2.4), (1.45, 1.45, 1.4), hc)
        if hat == 'scarf': h.g += 1; h.ball((0, -6.6, 3.4), (1.7, 1.3, 1.4), hc); [h.rod((e * 0.6, -6.8, 3.6), (e * 2, -9.4, 4), 0.9, 0.7, hc) for e in (-1, 1)]
    if hat == 'crown': h.ball((0, 4.4, -0.6), (6.7, 1.3, 6.4), GOLD); [h.rod((math.sin(a) * 6.2, 5, math.cos(a) * 6 - 0.6), (math.sin(a) * 6.5, 7.8, math.cos(a) * 6.3 - 0.6), 0.9, 0.5, GOLD) for a in np.linspace(0, PI2, 8, endpoint=False)]
    if k.get('horns') and hat == 'open': [setattr(h, 'g', h.g + 1) or h.rod((e * 5.6, 4.6, -0.8), (e * 9.2, 6, -0.8), 1.9, 1.6, BONE) or h.rod((e * 9.2, 6, -0.8), (e * 10, 11.4, 0.4), 1.6, 0.5, BONE) for e in (-1, 1)]
    if k.get('veil'): h.g += 1; [h.rod((e * 5.4, 2.6, 2), (e * 5.6, -13, 2.6), 1.7, 1.0, hair) for e in (-1, 1)]; h.g += 1; h.rod((-1.6, 6, 4.4), (-2.2, -1, 6), 1.1, 0.7, hair)
    if k.get('circlet'): h.ball((0, 3, -0.2), (6.7, 0.7, 6.6), k['circlet'])
def dn_hex(a, b, t=0.45): a, b = G.hexes(a[1:])[0], G.hexes(b[1:])[0]; return '#%02x%02x%02x' % tuple(int(x * t + y * (1 - t)) for x, y in zip(a, b))


# ------------------------------------------------------------ cả người
def person(k, act, f, d=0):
    q = act if isinstance(act, dict) else pose(k, act, f, d); r = Rig(); ph = f / 12 * PI2; mode = q['legs']; w = k.get('w', 5.0); skin = k['skin']; hip = 9.2; sh = 8.4
    top, pants, shoe = k.get('top', '#8a6a4a'), k.get('pants', '#54402f'), k.get('shoe', '#4c3226'); sleeve = k.get('sleeve', top); skirt = k.get('skirt')
    drop = dict(sit=4.2, kneel=4.6, squat=0.4 + q.get('deep', 0), brace=0.5).get(mode, 0); y0 = hip + q['bob'] - drop
    # chân
    if k.get('short'): y0 -= k['short']
    for e in (-1, 1):
        if k.get('float'): break
        r.g += 1; p = ph + (0 if e > 0 else math.pi); x = e * k.get('hipw', 2.4); fx, fy, fz, pt = x * 1.08, 1.4, 0, 0
        if mode == 'walk': fz, fy = math.sin(p) * 4, 1.4 + max(0, math.cos(p)) * 2.4
        if mode == 'run': fz, fy = math.sin(p) * 6.4 - 0.6, 1.4 + max(0, math.cos(p)) * 4.6
        if mode in ('brace', 'squat'): fx *= 1.35; fz = -e * (1.4 if mode == 'brace' else 0)
        if mode == 'sit': fz = 5.6
        if mode == 'kneel': fz = -4 if e < 0 else 3.4
        if mode == 'hop': fy = 1.4 + q['bob'] + 0.6; fz = e * 1.6
        bend2(r, (x, y0, 0), (fx, fy + 0.4, fz), 8.1 - k.get('short', 0), (e * 0.25, 0.4, 1), 2.1, 1.7, skirt or pants, k.get('sock', skirt or pants)); r.g += 1
        if k.get('boot'): r.rod((fx, fy + 0.4, fz - 0.1), (fx, fy + 3, fz - 0.1 + (0.5 if mode != 'kneel' else 0)), 1.8, 2.0, shoe)
        r.ball((fx, fy, fz + 1), (1.75, 1.4, 2.6), shoe)
    # váy hoặc vạt áo dài: hình nón từ hông xuống, lắc theo bước
    s_ = math.sin(ph); sway = math.sin(ph) * (0.9 if mode == 'walk' else 1.6 if mode == 'run' else 0)
    if skirt:
        r.g += 1; hem = k.get('hem', 2.4); sit = mode in ('sit', 'kneel'); hw = k.get('flare', 6.2); zz = 2.6 if mode == 'sit' else -0.6 if mode == 'run' else 0
        r.ball((0, y0 + 0.6, 0), (w * 0.86, 2.6, w * 0.74), skirt)
        for i in range(9): t = i / 8; y = (y0 + 1) + (min(hem, y0) + 1 - y0 - 1) * t; rr = w * 0.84 + (hw - w * 0.84) * t ** 0.8; r.ball((sway * t * 0.4, y, zz * t), (rr, 1.5, rr * 0.86 + (1.6 * t if mode in ('walk', 'run', 'sit') else 0)), skirt)
        if k.get('ragged'): r.g += 1; [r.rod((math.sin(a) * hw * 0.86, hem + 1.6, math.cos(a) * hw * 0.78 + zz - (1.2 if mode in ('walk', 'run') else 0)), (math.sin(a) * hw * 0.95 + s_ * 0.6, hem - 2.6 + (i * 5 % 3) * 1.1, math.cos(a) * hw * 0.8 + zz - (3 if mode in ('walk', 'run') else 0)), 2, 0.7, skirt) for i, a in enumerate(np.linspace(0, PI2, 9, endpoint=False))]
        if k.get('trim'): r.g += 1; r.ball((sway * 0.4, hem + 0.2, zz), (hw + 0.15, 0.9, hw * 0.88 + (1.6 if mode in ('walk', 'run', 'sit') else 0)), k['trim'])
        if k.get('apron'):
            r.g += 1
            for i in range(8): t = i / 7 * 0.82; y = (y0 + 1) + (min(hem, y0) - y0) * t; rr = w * 0.84 + (hw - w * 0.84) * t ** 0.8; r.ball((sway * t * 0.4, y, zz * t + 1.5), (rr * 0.72, 1.4, rr * 0.86 + (1.6 * t if mode in ('walk', 'run', 'sit') else 0)), k['apron'])
    # thân
    b = r.sub((0, y0, 0), rot('y', -q['turn']) @ rot('x', q['lean'] + k.get('stoop', 0))); b.g = r.g + 1; under = k.get('shirt')
    if not skirt: b.ball((0, 0.4, 0), (w * 0.84, 2.3, w * 0.7), pants)
    b.g += 1; b.ball((0, 3, 0), (w * 0.88, 3.4, w * 0.80), top); b.ball((0, 6.4, 0), (w * (1.04 if not k.get('fem') else 0.98), 3.6, w * 0.86), top); b.ball((0, 7.4, 0), (w * 1.12, 2, w * 0.78), top)
    if k.get('belly'): b.ball((0, 2.8, 1), (w * 0.98, 3.4, w * 0.84), top)
    if k.get('tail') or k.get('tail') == 0:           # vạt áo ngắn phủ hông
        t0 = k['tail']; [b.ball((0, 1.6 - i, 0), (w * (0.92 + i * 0.035), 1.2, w * (0.76 + i * 0.03)), top) for i in range(int(t0) + 2)]
    if under: b.g += 1; [b.ball((0, y, 0.9 + 0.1 * i), (w * (0.3 + 0.05 * i), 1.3, w * 0.86), under) for i, y in enumerate((2.6, 4.2, 5.8, 7.4))]
    if k.get('bib'): b.g += 1; [b.ball((0, y, 1), (w * 0.62, 2, w * 0.88), k['bib']) for y in (1.4, 3, 4.6, 6)]; b.g += 1; [b.rod((e * w * 0.5, 6.4, w * 0.78), (e * w * 0.62, 9.6, 0), 0.75, 0.75, k['bib']) for e in (-1, 1)]; [b.rod((e * w * 0.62, 9.6, 0), (-e * w * 0.3, 4, -w * 0.90), 0.75, 0.75, k['bib']) for e in (-1, 1)]
    if k.get('apron') and not skirt: b.g += 1; [b.ball((0, y, 1.3), (w * 0.68, 2.1, w * 0.88), k['apron']) for y in (6, 4.4, 2.8, 1.2, -0.4, -2, -3.4)]
    if k.get('buttons'): [b.dot((-0.4, y, w * 0.9), (0, 0, 1), [(0, 0, k['buttons'])], 2) for y in (2.4, 4.6, 6.8)]
    if k.get('tabard'): b.g += 1; [b.ball((0, y, 0), (w * 0.62, 1.4, w * 0.92 if y > -1 else w * 0.95), k['tabard']) for y in (7, 5.4, 3.8, 2.2, 0.6, -1, -2.6)]; k.get('mark') and b.dot((-0.5, 5.4, w * 0.94), (0, 0, 1), [(0, 0, k['mark']), (1, 0, k['mark']), (0, 1, k['mark']), (1, 1, k['mark']), (-1, 0, k['mark']), (2, 0, k['mark']), (0, 2, k['mark']), (1, 2, k['mark'])], 3)
    if k.get('belt', LEATHER): b.g += 1; b.ball((0, 1.2, 0), (w * 0.95, 0.95, w * 0.90), k.get('belt', LEATHER)); b.dot((-0.4, 1.2, w * 0.90), (0, 0, 1), [(0, 0, k.get('buckle', 'c9993f')), (1, 0, k.get('buckle', 'c9993f'))], 2)
    if k.get('strap'): b.g += 1; [b.ball((math.sin(a) * w * 1.02 * 0.78, 5 + math.sin(a) * 3.2, math.cos(a) * w * 0.84), 0.85, k['strap']) for a in np.linspace(0, PI2, 34)]
    if k.get('chest'): c = k['chest']; b.g += 1; b.ball((0, 6, 0.2), (w * 1.08, 3.2, w * 0.86), c); b.ball((0, 3.4, 0.2), (w * 0.94, 2.4, w * 0.90), c)
    if k.get('gem'): b.dot((-0.4, 6.4, w), (0, 0, 1), [(0, 0, k['gem']), (1, 0, k['gem']), (0, 1, k['gem']), (1, 1, dn(k['gem']))], 3)
    if k.get('pack'): c = k['pack']; b.g += 1; b.ball((0, 5, -w * 0.72 - 2), (4.4, 4.4, 2.8), c); b.g += 1; b.rod((-4.4, 9.8, -w * 0.72 - 1.6), (4.4, 9.8, -w * 0.72 - 1.6), 1.7, 1.7, '#a08a62'); b.g += 1; [b.rod((e * 3.4, 9.2, 1.4), (e * 3.6, 3.4, w * 0.78), 0.65, 0.65, LEATHER) for e in (-1, 1)]
    if k.get('quiver'): b.g += 1; b.rod((2, 1.4, -w * 0.8 - 1), (-3.4, 9.6, -w * 0.8 - 1), 1.7, 1.9, LEATHER); b.g += 1; [b.rod((-3.6 + i, 10, -w * 0.8 - 1), (-5 + i, 13, -w * 0.8 - 1), 0.75, 0.8, c) for i, c in enumerate((BONE, '#b05a4c', BONE))]
    if k.get('hip'): b.g += 1; g = b.sub((w * 0.95, 1.6, 0), rot('x', -2.5)); g.g = b.g; k['hip'](g); b.g = g.g + 1
    # áo choàng sau lưng
    if k.get('cape'):
        b.g += 1; L = k.get('capeL', 11); fl = k.get('capew', 1.15); back = dict(run=4.2, walk=1.6).get(mode, 0.4); L = min(L, y0 + 6.4)
        for i in range(12): t = i / 11; b.ball((sway * t * 0.6, 8.6 - L * t, -1.9 - back * t * t), (w * (1.12 + (fl - 0.98) * t), 1.5, w * (0.66 + 0.16 * t)), k['cape'])
    # đầu
    H = b.sub((0, sh + 8.2 * k.get('hs', 1) - 0.4, 0.5 + k.get('jut', 0)), rot('x', q['nod'] - (q['lean'] + k.get('stoop', 0)) * 0.7) * k.get('hs', 1)); H.g = b.g + 1; b.g += 1; b.rod((0, sh, 0), (0, sh + 3, 0.3), 2, 2, skin); H.g = b.g + 1; head(H, k, q); b.g = H.g + 60
    # tay
    Rh, Lh = q['R'].copy(), q['L'].copy(); held = k.get('hold'); D = q['dir']; tool = q['tool']; hs = k.get('fist', 1.55); free = act in ('idle', 'walk', 'run', 'talk', 'wave', 'hawk') and not (act == 'hawk')
    if held and free and not tool:
        tool = held; low = held in (t_lantern,); s = math.sin(ph) if act in ('walk', 'run') else 0
        if held is t_harp: Rh, Lh, D = V3(-3.4, 2.6 + 0.4 * math.sin(ph * 2), 5), V3(5.2, 6.2, 4.4), V3(0.8, 0.45, 0)
        elif low: Rh, D = V3(-6.2, 6.4, 3.4 + s), V3(0, 1, 0)
        elif held in (t_spear, t_staff, t_orb, t_sledge, t_axe):      # gậy dài: tay đưa ra mé ngoài theo từng hướng nhìn để không che mặt
            x, z = {0: (-8.4, 1), 1: (-7.4, 4.4), 2: (-5.2, 7.8), 3: (-8.2, -2.6), 4: (-8.4, 1), 5: (-7.4, 4.4), 6: (-5.2, 7.8), 7: (-8.2, -2.6)}[d]; Rh, D = V3(x * max(1, w / 5.6), 4.4 + abs(s) * 0.5, z), V3(0, 1, 0)
        elif held is t_cane: Rh, D = V3(-6.6, 1.4 + abs(s), 4 + s), V3(0, 1, 0)
        elif held is t_sword: Rh, D = V3(-6.8, 1.6, 2 + s * 2), V3(-0.12, -0.72, 0.7)
        elif held is t_bow: Rh, D = V3(-6.8, 2.4, 2.4 + s * 2), V3(0, 1, 0.3)
        else: Rh, D = V3(-7, 4.4, 2.4 + s * 1.2), V3(0, 1, 0.04 + s * 0.05)
    if k.get('reach') and act in ('idle', 'walk', 'run'): g = k['reach']; Rh, Lh = V3(-5, 3.4 + g * 2 + math.sin(ph) * 0.6, 4 + g * 2), V3(5, 3.4 + g * 2 - math.sin(ph) * 0.6, 4 + g * 2)
    if k.get('book') and act in ('idle', 'walk', 'run'): Lh = V3(2, 4, 5); b.g += 1; b.box((1, 4.4, 5.6), (2, 2.6, 0.9), '#8c5434'); b.g += 1; b.box((1, 4.4, 6.5), (0.8, 1, 0.3), GOLD)
    if q['two']: Lh = Rh - np.array(D) / np.linalg.norm(D) * q['two'] + V3(0.8, 0, 0)
    for e, h0, way in ((-1, Rh, q['wR']), (1, Lh, q['wL'])):
        b.g += 1; ar = k.get('armr', 1.75); S0 = V3(e * w * 1.02, sh - 0.6, 0)
        h1 = bend2(b, S0, h0, 8.7, way, ar * 1.08, ar * 0.92, sleeve, k.get('fore', sleeve)); b.g += 1; b.ball(h1, hs, k.get('glove', skin))
        if k.get('claws') or k.get('claw') and e < 0: u = (h1 - S0) / np.linalg.norm(h1 - S0); c = '#8a5ab8' if k.get('claw') else k['glove']; k.get('claw') and b.rod(S0 + (h1 - S0) * 0.4, h1, 1.9, 2.3, c); [b.rod(h1, h1 + u * 3.4 + V3(i * 1.3, -0.6, 0), 0.8, 0.35, c) for i in (-1, 0, 1)]
        if e < 0: Rh = h1
        if k.get('pads'): b.g += 1; g = 1.35 if k.get('padbig') else 1; b.ball((e * w * 1.06, sh + 0.2 * g, 0), (2.7 * g, 2.1 * g, 2.8 * g), k['pads']); k.get('spikes') and b.rod((e * (w + 1.6), sh + 1.4, 0), (e * (w + 4.4), sh + 6.4, -0.6), 1.5, 0.4, k['pads'])
        if k.get('puff'): b.g += 1; b.ball((e * w * 1.02, sh - 0.8, 0), (2.4, 2.2, 2.4), k['puff'])
    if tool:
        up = q.get('upright') or tool is t_lantern or (tool in (t_spear, t_staff, t_orb, t_cane, t_sledge, t_axe) and tool is held)
        M = (np.linalg.inv(rot('y', -q['turn']) @ rot('x', q['lean'] + k.get('stoop', 0))) @ rot('x', 0.0 if act != 'water' else 0.35 + math.sin(ph) * 0.06)) if up else aim(D) if tool in (t_harp,) else tool_axis(D)
        if up and tool is t_axe: M = M @ rot('y', -math.pi / 2 * (0 if d % 4 == 2 else 0.5 if d % 2 else 1))      # lưỡi rìu quay ra ngoài, nhìn thẳng vẫn thấy
        W = b.sub(Rh, M); W.g = b.g + 1; tool(W); b.g = W.g + 1; b.ball(Rh, hs, k.get('glove', skin)) if tool is not t_can else None
    # khăn, áo choàng vai
    if k.get('shawl'): b.g += 1; c = k['shawl']; [b.ball((0, 8.8 - i * 0.9, 0), (w * (0.8 + i * 0.13), 1.2, w * (0.72 + i * 0.09)), c) for i in range(5)]; b.dot((-0.4, 6.8, w), (0, 0, 1), [(0, 0, k.get('pin', 'd8b45c')), (1, 0, k.get('pin', 'd8b45c'))], 3)
    if k.get('feathers'): b.g += 1; [setattr(b, 'g', b.g + 1) or b.rod((math.sin(a) * w * 1.05, 8.6, math.cos(a) * w * 0.9), (math.sin(a) * w * 1.5, 4.6 - i % 2, math.cos(a) * w * 1.25), 1.6, 0.7, k['feathers']) for i, a in enumerate(np.linspace(0, PI2, 11, endpoint=False))]
    if k.get('teeth'): b.g += 1; [b.ball((math.sin(a) * w * 0.7, 8 - math.cos(a) * 1.6, math.cos(a) * w * 0.98), (0.7, 0.9, 0.6), BONE) for a in np.linspace(-0.9, 0.9, 6)]
    if k.get('mantle'): b.g += 1; c = k['mantle']; [b.ball((0, 9.2 - i, -0.3), (w * (0.72 + i * 0.15), 1.2, w * (0.7 + i * 0.1)), c) for i in range(4)]
    if k.get('scarf'): b.g += 1; b.ball((0, 9.3, 0.4), (4.1, 1.5, 4), k['scarf'])
    if k.get('collar'): b.g += 1; b.ball((0, 9.2, 0), (4, 1.3, 3.7), k['collar'])
    if q['extra']: b.g += 1; q['extra'](b, Rh)
    if q.get('pot'): r.g = b.g + 5; r.ball((0, 3.2, 8), (4.6, 3.3, 4), '#4d4a55'); r.g += 1; r.ball((0, 5.8, 8), (4.1, 0.9, 3.5), '#a8653c'); r.g += 1; r.rod((-1, 0.8, 9), (1, 0.8, 9), 0.8, 0.8, WOOD)
    S = k.get('S', 1)
    return r, S
def tool_axis(D):
    """Trục y theo D, giữ mặt phẳng x ngang để lưỡi cuốc, rìu quay đúng chiều."""
    y = np.array(D, float); y /= np.linalg.norm(y); x = V3(1, 0, 0); x -= y * (x @ y); x /= np.linalg.norm(x); return np.stack([x, y, np.cross(x, y)], 1)


import sys as _s; _s.modules.setdefault("people", _s.modules[__name__])
from cast import PEOPLE
def cell(name, act, f, d): r, S = person(PEOPLE[name], act, f, d); return Image.fromarray(G.draw(r, -d * math.pi / 4, S))
def rows(job):
    """Một hàng việc của một người: 12 khung, các hướng dirs."""
    name, act, dirs = job; out = Image.new('RGBA', (768, 64 * len(dirs)))
    for f in range(12):
        for j, d in enumerate(dirs): r, S = person(PEOPLE[name], act, f, d); out.paste(Image.fromarray(G.draw(r, -d * math.pi / 4, S)), (f * 64, j * 64))
    return name, act, out


def neck(name):
    """Hàng điểm ảnh ngay dưới cằm (tệp src/city/crowd.js cần)."""
    k = PEOPLE[name]; S = k.get('S', 1); return round(60 - (9.2 + 8.4 + 8.2 * k.get('hs', 1) - 0.4 - 6 * k.get('hs', 1)) * S)


if __name__ == '__main__':
    names = sys.argv[1:] or list(PEOPLE); D8 = list(range(8)); jobs = []
    for n in names: jobs += [(n, 'idle', D8), (n, 'walk', D8), (n, 'run', D8)] + ([(n, a, [0, 2, 4, 6]) for a in ACTS] if n in ACTORS else [])
    A = {n: Image.new('RGBA', (768, 1024)) for n in names}; E = {n: Image.new('RGBA', (768, 64 * (88 if n in ACTORS else 8))) for n in names}
    with Pool() as p:
        for n, a, im in p.imap_unordered(rows, jobs):
            if a in ('idle', 'walk'): A[n].paste(im, (0, 0 if a == 'idle' else 512))
            else: E[n].paste(im, (0, 0 if a == 'run' else (8 + ACTS.index(a) * 4) * 64))
    for n in names: A[n].save(f'{OUT}/{n}.png'); E[n].save(f'{OUT}/ext/{n}.png'); print(n, neck(n))
