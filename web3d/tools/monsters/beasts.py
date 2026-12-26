"""Thú, quái bay và quái phép: mỗi con một hàm dựng con rối (dáng 'đứng' | 'đi' | 'đánh', khung 0..11), gen_monsters.py gọi qua RIGS.

Con nào biết húc (map/mobs.js, kind 'húc') thì cột 7-10 của phần ra đòn là bốn khung chạy lặp lại, cột 11 là đứng sững.
"""
import math
import numpy as np
from gen_monsters import Rig, aim, axe, biped, ease, limb, mix, rot, skirt, skull_head, spear, staff, strap

from folk import GOB, INK, ORC, glare, gob_face, grin


def gob_pot(h, k):
    """Mũ sắt nồi úp của kỵ binh goblin."""
    gob_face(h, k); h.ball((0, 6, -0.6), (6, 4, 5.4), 'iron'); h.g += 1; h.ball((0, 5.4, -0.2), (6.3, 0.9, 5.8), 'rust')

PI2 = 2 * math.pi
wave = lambda f, n=1: math.sin(f / 12 * PI2 * n)


def beat(anim, f):
    """walk, hit, up (lấy đà 0..1), go (tung đòn 0..1), run (đang húc), ph (nhịp chân)."""
    hit = anim == 'đánh'; run = hit and 7 <= f <= 10
    return anim == 'đi', hit, (ease(min(1, f / 6)) if hit else 0), (max(0, (f - 6) / 5) if hit else 0), run, ((f - 7) / 4 if run else f / 12) * PI2


def lift(r, dy, dz=0):
    """Nhấc cả con rối lên (bay, cưỡi)."""
    for i, t in enumerate(r.items): r.items[i] = (t[0], t[1] + np.array((0, dy, dz), float), *t[2:])
    for i, t in enumerate(r.dots): r.dots[i] = (t[0] + np.array((0, dy, dz), float), *t[1:])
    return r


# ------------------------------------------------------------ thú bốn chân
def quad(k, anim, f):
    walk, hit, up, go, run, ph = beat(anim, f); r = Rig(); H, L, W, m = k['h'], k['len'], k['w'], k['skin']
    crouch = up * (not run) * (1 - go); bob = abs(math.sin(ph)) * 1.1 if walk else max(0, math.sin(ph)) * 2.4 if run else math.sin(ph) * 0.35
    b = r.sub((0, H + bob - crouch * 1.3, -2.4 * crouch), rot('x', 0.1 * crouch + (math.sin(ph + 0.6) * 0.13 if run else 0))); b.g = 50
    b.ball((0, 0.4, -L * 0.62), (W * 0.92, W * k.get('rump', 0.98), W * 1.02), m); b.ball((0, 0, 0), (W * 0.86, W * 0.9, L * 0.9), m); b.ball((0, k.get('hump', 0.8), L * 0.55), (W, W * 1.1, W * 1.05), m); k['coat'](b, k)
    for e in (-1, 1):
        for q in (-1, 1):                                      # q: -1 chân sau, 1 chân trước
            r.g += 1; p = ph + (0 if (e * q > 0) else math.pi) if walk else ph + (0 if q > 0 else 2.4) + e * 0.35
            sw, li = (math.sin(p) * 3.6, max(0, math.cos(p)) * 2.4) if walk else (math.sin(p) * 7.5, max(0, math.cos(p)) * 4) if run else (0, 0)
            if hit and not run and q > 0 and e > 0: sw, li = -3.4 * up * abs(math.sin(f * 1.6)), 1.6 * up * abs(math.cos(f * 1.6))      # chân trước cào đất
            top = b.to((e * W * 0.6, -W * 0.25, q * L * 0.66)); foot = np.array((e * W * 0.66, 1.3 + li, q * L * 0.68 + sw)); limb(r, top, foot, (0, 0.6, -1.5 if q < 0 else 1), k['leg'], k['leg'] * 0.6, m, k.get('shin', m)); r.ball(foot + (0, -0.2, 0.8), (k['leg'] * 0.75, 1.2, k['leg'] * 0.95), k['hoof'])
    b.g += 60; hd = b.sub((0, k['hy'] - 0.6 * crouch, L * 0.55 + W * 0.85), rot('x', 0.26 * crouch + (0.24 if run else 0.04 * math.sin(ph)))); hd.g = b.g; k['head'](hd, k); r.g = hd.g + 40
    b.g = r.g; k['tail'](b, k, math.sin(ph * 2) if run or walk else math.sin(ph))
    return r


def boar_head(h, k):
    m = k['skin']; h.ball((0, 0.4, 0), (4.9, 5, 5.2), m); h.rod((0, -0.8, 3), (0, -2, 8.6), 3.5, 2.5, m); h.part2(); h.ball((0, -2.1, 9.6), (2.5, 2.1, 1.1), 'flesh'); h.part2()
    for e in (-1, 1): h.ball((e * 1, -2, 10.6), 0.6, 'black'); h.ball((e * 3, 1.8, 3.7), (0.95, 0.9, 0.9), 'black'); h.ball((e * 3.1, 1.8, 4.5), 0.55, 'eyeR'); h.g += 1; h.rod((e * 2.6, -3, 7.2), (e * 5, -2.2, 8.6), 0.95, 0.8, 'bone'); h.rod((e * 5, -2.2, 8.6), (e * 5.4, 1.8, 9.2), 0.8, 0.3, 'bone'); h.g += 1; h.rod((e * 3.4, 3.8, -0.6), (e * 5.8, 7.4, -1.4), 1.8, 0.5, m)
def boar_coat(b, k):
    b.g += 1; L, W = k['len'], k['w']
    for i in range(9): z = L * 1.15 - i * 2.5; b.rod((0, W * (1.02 - abs(i - 2) * 0.02), z), (0, W * (1.55 - abs(i - 2.4) * 0.08), z - 2.6), 1.5, 0.5, 'dark')
def wolf_head(h, k):
    m = k['skin']; h.ball((0, 1.4, 0), (4.3, 4.2, 4.4), m); h.rod((0, 0.2, 3), (0, -0.7, 8), 2.3, 1.5, m); h.part2(); h.rod((0, -1.5, 3), (0, -2, 7), 1.6, 1, 'belly'); h.ball((0, 0, 9), 0.9, 'black')
    for e in (-1, 1): h.ball((e * 2, 2, 3.6), (0.9, 0.7, 0.7), 'black'); h.ball((e * 2, 2, 4.2), 0.5, 'eye'); h.ball((e * 1, -1.6, 7.4), (0.35, 0.9, 0.35), 'white'); h.g += 1; h.rod((e * 2.6, 4.2, -0.8), (e * 3.6, 8.6, -1.6), 1.6, 0.4, m)
def wolf_coat(b, k):
    b.g += 1; W = k['w']; b.ball((0, 1.6, k['len'] * 0.78), (W * 1.06, W * 1.16, W * 0.62), 'fur'); b.g += 1; b.ball((0, W * 0.72, -1), (W * 0.9, 1.6, 4.6), 'red'); b.ball((0, W * 0.9, -1), (W * 0.62, 1.5, 3.6), 'leather')
def bush_tail(b, k, s): b.rod((0, 2, -k['len'] * 1.1), (s * 1.6, 1, -k['len'] - 7), 1.9, 2.4, k['skin']); b.rod((s * 1.6, 1, -k['len'] - 7), (s * 2.6, -1.6, -k['len'] - 10), 2.4, 0.6, k['skin'])
def thin_tail(b, k, s): b.rod((0, 3, -k['len'] - 4), (s, 1, -k['len'] - 7.6), 0.7, 0.6, k['skin']); b.ball((s, -0.4, -k['len'] - 8.2), (1.1, 1.8, 1.1), 'dark')
BOAR = dict(h=11.4, len=8.6, w=7.2, skin='boar', leg=2.1, hoof='dark', hy=-0.2, hump=1.4, coat=boar_coat, head=boar_head, tail=thin_tail)
WOLF = dict(h=11.6, len=8.8, w=5, skin='wolf', leg=1.8, hoof='wolf', hy=3, coat=wolf_coat, head=wolf_head, tail=bush_tail)


def rider(anim, f):
    r = quad(WOLF, anim, f); _, hit, up, go, run, ph = beat(anim, f)
    g = biped(dict(GOB, hs=1.2, skin='#a3a04c', shin='#a3a04c', cloth='#a8483e', vest='rust', arm='lance', sit=True, tool=spear, wear=strap('iron'), head=gob_pot, jut=1.6), anim, f)
    lift(g, 8.2 + (max(0, math.sin(ph)) * 2.2 if run else abs(math.sin(ph)) * 0.8 if anim == 'đi' else -1.2 * up * (1 - go)), -2.2); r.items += [(*t[:4], t[4] + 5000, *t[5:]) for t in g.items]; r.dots += g.dots
    return r


# ------------------------------------------------------------ cánh
def skin_wing(b, e, root, a, s, m, bone, back=0.45):
    """Cánh da: xương cánh toả ra từ cổ tay, màng căng giữa các ngón. a: góc vỗ, dương là giơ lên."""
    w = b.sub(root, rot('y', e * back) @ rot('z', e * a)); w.g = b.g + 1; wrist = np.array((e * s * 0.5, s * 0.34, 0)); tips = [np.array(p) for p in ((e * s, s * 0.1, 0), (e * s * 0.82, -s * 0.38, 0), (e * s * 0.48, -s * 0.5, 0), (e * s * 0.1, -s * 0.36, 0))]
    for p, q in zip(tips, tips[1:]):
        for t in np.linspace(0.08, 0.92, 6): c = mix(p, q, t) * (1 - 0.16 * math.sin(math.pi * t)) + wrist * 0.16 * math.sin(math.pi * t); w.bar(wrist, c, s * 0.055, 0.35, m)
    w.g += 1; w.rod((0, 0, 0.3), wrist, 1.2, 0.95, bone); [w.rod(wrist, t, 0.8, 0.45, bone) for t in tips]; w.rod(wrist, wrist + (e * 0.4, 2.6, 0.6), 0.7, 0.3, 'bone'); b.g = w.g + 1


def quill_wing(b, e, root, a, s, back=0.3):
    """Cánh lông vũ: hai lớp lông xếp dọc cánh tay."""
    w = b.sub(root, rot('y', e * back) @ rot('z', e * a)); w.g = b.g + 1; el, wr, tip = np.array((e * s * 0.3, s * 0.12, 0)), np.array((e * s * 0.62, s * 0.26, 0)), np.array((e * s * 0.8, s * 0.2, 0))
    for i, t in enumerate(np.linspace(0, 1, 11)):
        p = mix((0, 0, 0), wr, t / 0.7) if t < 0.7 else mix(wr, tip, (t - 0.7) / 0.3); ln = s * (0.42 + 0.22 * t); d = np.array((e * (0.12 + t * t * 0.95), -1 + t * 0.55, -0.1)); d /= np.linalg.norm(d); w.g += 1; w.bar(p, p + d * ln, s * 0.062, 0.4, 'feather'); w.bar(p + d * ln * 0.76, p + d * ln * 1.06, s * 0.052, 0.5, 'dark')
    w.g += 1
    for t in np.linspace(0, 1, 8): p = mix((0, 0, 0), tip, t) + (0, s * 0.05, 0.5); w.bar(p, p + np.array((e * 0.3 * t, -1, 0)) * s * 0.24, s * 0.06, 0.5, 'plume')
    w.rod((0, 0, 0.6), wr, 1.7, 1.2, 'plume'); w.rod(wr, tip, 1.2, 0.7, 'plume'); b.g = w.g + 1


def bat(anim, f):
    walk, hit, up, go, run, ph = beat(anim, f); r = Rig(); a = 0.15 + 0.62 * math.sin(f / 12 * PI2 * 2) if not hit else (0.95 * up if f <= 6 else (0.35 + 0.3 * math.sin(ph) if run else 0.1)); y = 27 - 1.8 * wave(f, 2 if not hit else 0) + (7 * up * (f <= 6)) - (6 if run else 0)
    b = r.sub((0, y, -3 * up * (f <= 6)), rot('x', 0.2 + (0.55 if run else -0.25 * up))); b.g = 1; b.ball((0, 0, 0), (5, 6.4, 4.8), 'bat'); b.ball((0, 1.4, 1.8), (3.6, 4, 3.6), 'fur')
    for e in (-1, 1): b.g += 1; limb(b, (e * 2, -4.6, 0), (e * 2.4, -9.6, -1 - 3 * run), (0, 0, 1.4), 1.2, 0.7, 'bat'); [b.rod((e * 2.4, -9.6, -1 - 3 * run), (e * 2.4 + x, -11, 0.8 - 3 * run), 0.5, 0.3, 'bone') for x in (-1, 0.6)]
    b.g += 1; h = b.sub((0, 7.4, 1.8), rot('x', -0.15 - (0.35 if run else 0))); h.g = b.g + 1; h.ball((0, 1, 0), (5, 4.6, 4.5), 'bat'); h.ball((0, -0.6, 3.2), (2.7, 2, 2), 'fur'); h.part2(); h.box((0, -1.6, 4.4), (1.9, 0.7 + 0.6 * run, 0.8), 'mouth')
    for e in (-1, 1): h.ball((e * 2.2, 1.8, 3.6), (1.15, 1.1, 0.9), 'black'); h.ball((e * 2.2, 1.8, 4.3), 0.75, 'eyeR'); h.ball((e * 1.2, -1.6, 5), (0.42, 1.2, 0.4), 'white'); h.g += 1; h.rod((e * 3, 4, -0.4), (e * 6, 11.5, -1), 2.6, 0.7, 'bat'); h.g += 1; h.rod((e * 3.4, 5, 1), (e * 5.4, 9.6, 0.6), 1.3, 0.4, 'web')
    b.g = h.g + 1
    for e in (-1, 1): skin_wing(b, e, (e * 3.6, 3, -1.6), a, 24, 'web', 'bat', 0.35 + 0.5 * run)
    return r


def harpy(anim, f):
    """Điểu nhân: đầu chim mỏ khoằm, cánh thay tay, chân vuốt."""
    walk, hit, up, go, run, ph = beat(anim, f); r = Rig(); sweep = min(1, go * 2.4); back = max(0, go * 1.6 - 0.6)
    a = 0.1 + 0.6 * math.sin(f / 12 * PI2 * 2) if not hit else 1.0 * up * (1 - sweep) - 0.7 * sweep * (1 - back); y = 21 - 1.6 * wave(f, 0 if hit else 2) + 3 * up * (1 - sweep); b = r.sub((0, y, 0), rot('x', 0.16 + (0.3 if walk else 0) - 0.25 * up * (1 - sweep) + 0.35 * sweep * (1 - back))); b.g = 1
    b.ball((0, 0, -0.4), (5, 5.6, 4.6), 'feather'); b.ball((0, 5, 0), (5.4, 5.2, 4.6), 'plume'); b.g += 1; [b.ball((math.sin(t) * 4.6, 9 - abs(math.sin(t)) * 0.4 + 0.5 * (i % 2), math.cos(t) * 4), (2.2, 1.8, 1.9), 'gut') for i, t in enumerate(np.linspace(0, PI2, 10)[:-1])]
    b.g += 1; [b.bar((x * 0.5, -3, -3), (x * 1.6, -10 + abs(x) * 0.6, -9), 1.5, 0.6, 'feather') for x in (-2.4, -1.2, 0, 1.2, 2.4)]
    for e in (-1, 1): b.g += 1; limb(b, (e * 2.6, -4, 0), (e * 3, -13.5, -1 + 2.5 * sweep - (3 if walk else 0)), (0, 0.4, 1.8), 2.4, 1, 'feather', 'gold'); c = np.array((e * 3, -13.5, -1 + 2.5 * sweep - (3 if walk else 0))); [b.rod(c, c + (x, -2.6, z), 0.85, 0.35, 'gold') for x, z in ((-1.8, 1.6), (0, 2.4), (1.8, 1.6), (0, -1.6))]
    b.g += 1; h = b.sub((0, 13, 1), rot('x', -0.2) * 1.12); h.g = b.g + 1; h.ball((0, 2, 0), (4.8, 4.7, 4.8), 'plume'); h.part2(); h.ball((0, 1.8, 3.3), (3.9, 3.2, 2), 'gut'); h.part2(); h.rod((0, 1.6, 4.6), (0, 0.8, 7.4), 1.7, 1.1, 'gold'); h.rod((0, 0.8, 7.4), (0, -1.6, 8), 1, 0.35, 'gold')
    for e in (-1, 1): h.ball((e * 2.1, 2.9, 4.5), (1.3, 1.1, 0.8), 'black'); h.ball((e * 2.1, 2.9, 5.1), 0.72, 'eye'); h.g += 1; h.rod((e * 0.8, 4.4, 4.6), (e * 5, 6.6, 1.8), 0.95, 0.5, 'dark')
    h.g += 1; [h.rod((x, 5.4, -1), (x * 2, 10.6 - abs(x), -5.4), 1.2, 0.5, 'spot') for x in (-1.7, 0, 1.7)]; b.g = h.g + 1
    for e in (-1, 1): quill_wing(b, e, (e * 4.4, 7, -0.6), a, 20.5, 0.3 - 0.9 * sweep * (1 - back))
    return r


# ------------------------------------------------------------ bọ cạp, nấm
def scorpion(anim, f):
    walk, hit, up, go, run, ph = beat(anim, f); r = Rig(); sweep = ease(min(1, go * 2.6)); back = ease(max(0, go * 1.7 - 0.7)); st = sweep * (1 - back); cock = up * (1 - sweep)
    b = r.sub((0, 6.6 + (0.5 * wave(f, 2) if walk else 0.3 * wave(f)), 2 * st - 1.5 * cock), rot('x', 0.12 * st)); b.g = 1
    for i, (z, w) in enumerate(((6, 5.2), (2.6, 6.2), (-1, 6.2), (-4.4, 5.2), (-7.4, 4))): b.g += 1; b.ball((0, 0.4 - i * 0.05, z), (w, 3.6, 2.8), 'scorp'); b.ball((0, 2.4, z - 0.4), (w * 0.72, 1.7, 2), 'chitin')
    for e in (-1, 1): b.dot((e * 1.6, 2.6, 7.4), (e * 0.4, 0.3, 0.9), [(0, 0, INK), (e, 0, 'f0c040'), (0, 1, INK), (e, 1, 'f0c040'), (0, -1, INK), (e, -1, INK)], 3)
    p = np.array((0, 1, -9.6)); base = [(0, 5, -13.6), (0, 11, -15), (0, 17, -12.6), (0, 21, -7.6), (0, 21.6, -2)]; cocked = [(0, 5.4, -14.2), (0, 11.6, -17), (0, 18.4, -17), (0, 24, -13.4), (0, 26, -7.6)]; hitp = [(0, 5.4, -12), (0, 11.6, -9.8), (0, 15.6, -4), (0, 14.6, 4), (0, 9.4, 10.6)]; sway = wave(f) * 1.2 * (not hit)
    for i in range(5): q = mix(mix(base[i], cocked[i], cock), hitp[i], st) + (sway * i * 0.3, 0, 0); b.g += 1; b.rod(p, q, 2.9 - i * 0.24, 2.6 - i * 0.24, 'scorp'); b.ball(q, 2.5 - i * 0.2, 'chitin'); d = q - p; p = q
    d = d / np.linalg.norm(d); b.g += 1; b.ball(p + d * 2, 2.9, 'chitin'); t = p + d * 3 + (0, -1.2 - cock, 1.6); b.rod(p + d * 3, t + d * 1.4 + (0, -2.2, 1.6), 1.5, 0.35, 'bone')
    if cock > 0.4: b.ball(t + d * 1.4 + (0, -2.6, 2), 1.5 * cock, 'green')
    for e in (-1, 1):
        for i in range(3): r.g += 10; an = 0.35 - i * 0.55; q = ph + i * math.pi + (0 if e > 0 else math.pi); s, li = (math.sin(q) * 2.4, max(0, math.cos(q)) * 2.4) if walk else (0, 0); a0 = b.to((e * 4.4, 0, 3 - i * 3.6)); foot = np.array((e * (13.5 - abs(i - 1)), 0.7 + li, 1.4 + math.sin(an) * 14 + s)); kn = mix(a0, foot, 0.45) + (e * 0.8, 4.6, 0); r.rod(a0, kn, 1.25, 1, 'scorp'); r.rod(kn, foot, 1, 0.5, 'scorp')
        r.g += 10; el = b.to((e * 10.4, 1.6 + 1.6 * cock, 8.4)); hd = b.to((e * (8.4 - 2 * st), 1.4 + 3.2 * cock, 14 + 1.6 * st)); r.rod(b.to((e * 4, 0.4, 6)), el, 1.6, 1.5, 'scorp'); r.rod(el, hd, 1.5, 1.9, 'scorp'); r.g += 1; gape = 0.9 + 1.2 * cock + 0.3 * wave(f, 2)
        r.ball(hd + (0, 0.2, 1.4), (4.2, 3.3, 4.2), 'chitin'); r.rod(hd + (e * 1.9, 0, 3), hd + (e * gape, 0, 8.2), 1.6, 0.5, 'chitin'); r.rod(hd + (-e * 1.7, 0, 3), hd + (-e * gape, 0, 7.6), 1.3, 0.45, 'chitin')
    return r


def mushroom(anim, f):
    walk, hit, up, go, run, ph = beat(anim, f); r = Rig(); pop = math.sin(min(1, go * 1.6) * math.pi); sq = up * (go == 0); roll = math.sin(ph) * 0.13 if walk else 0; br = 0.3 * wave(f)
    for e in (-1, 1): q = ph + (0 if e > 0 else math.pi); s, li = (math.sin(q) * 3.4, max(0, math.cos(q)) * 2.2) if walk else (0, 0); r.g += 1; r.ball((e * 3.4, 1.7 + li, s + 0.8), (2.6, 1.8, 3.4), 'stem')
    b = r.sub((0, 2 + (abs(math.sin(ph)) * 1.2 if walk else 0), 0), rot('z', roll)); b.g = 10; hy = 1 - 0.2 * sq + 0.12 * pop
    b.ball((0, 6 * hy, 0), (6.4 + sq, 6.6 * hy, 6 + sq), 'stem'); b.ball((0, 11 * hy, 0), (4.8, 5.6 * hy, 4.6), 'stem'); b.g += 1; [b.rod((math.sin(t) * 5.2, 14.2 * hy, math.cos(t) * 5), (math.sin(t) * 7, 11.4 * hy - (i % 2), math.cos(t) * 6.7), 1.5, 0.9, 'gut') for i, t in enumerate(np.linspace(0, PI2, 12)[:-1])]
    for e in (-1, 1): b.g += 1; b.ball((e * 2.3, 8 * hy, 5.2), (1.35, 1.6 - 0.9 * sq, 1), 'black'); b.ball((e * 2.2, 8.2 * hy, 5.9), 0.6, 'eye'); b.g += 1; hd = (e * (9.2 + sq), (4.6 + 3 * pop) * hy + wave(f) * 0.4, 1.4 + (math.sin(ph) * e * 2 if walk else 0)); limb(b, (e * 5.4, 7.6 * hy, 0), hd, (e * 0.8, 0, 0), 1.6, 1.3, 'stem'); b.ball(hd, 1.9, 'stem')
    b.g += 1; b.box((0, 4.6 * hy, 6.1), (1.7, 0.5 + 0.9 * pop + 0.4 * sq, 0.5), 'mouth')
    c = b.sub((0, 16 * hy + br, -0.4), rot('x', -0.1) @ rot('z', -roll * 0.7)); c.g = b.g + 10; wd, tl = 14.4 + 1.6 * sq - 1.2 * pop, 8.8 * (1 - 0.24 * sq + 0.2 * pop); c.ball((0, 0, 0), (wd, 2.6, wd), 'gut'); c.g += 1
    for i in range(14): t = i / 13; c.ball((0, 0.6 + t * tl * 0.62, 0), (wd * math.sqrt(max(0.05, 1 - t * t * 0.72)), tl * 0.38, wd * math.sqrt(max(0.05, 1 - t * t * 0.72))), 'cap')
    c.g += 1
    for an, el, s in ((0.3, 0.35, 2.4), (1.5, 0.6, 1.9), (2.5, 0.3, 2.5), (3.6, 0.65, 2), (4.4, 0.25, 2.2), (5.4, 0.5, 2.5), (0.9, 1.15, 2.6), (3.9, 1.2, 2.1)): p = np.array((math.sin(an) * math.cos(el) * wd * 0.95, 0.8 + math.sin(el) * tl * 0.98, math.cos(an) * math.cos(el) * wd * 0.95)); c.ball(p, (s, s * 0.7, s), 'stem', aim(p))
    if hit and go > 0:
        b.g = c.g + 5
        for i in range(9): t = i * 0.7; q = 8 + 14 * go + (i % 3); b.ball((math.sin(t) * q, 22 + 8 * go + (i * 5 % 7) - 3, math.cos(t) * q * 0.6), 2.3 * (1.1 - go), 'green' if i % 2 else 'green2')
    return r


# ------------------------------------------------------------ hai chân
def imp(anim, f):
    walk, hit, up, go, run, ph = beat(anim, f); a = 0.35 + 0.5 * math.sin(f / 12 * PI2 * 2)
    def back(b, k, w, sh):
        for e in (-1, 1): skin_wing(b, e, (e * 2.2, sh - 0.6, -3.2), a + 0.4 * up * (1 - go), 17, 'web', 'imp', 0.5)
        p = np.array((0, 0, -3.4)); b.g += 1
        for i in range(7): q = p + (math.sin(i * 0.7 + f / 12 * PI2) * 0.8, -1.5 + i * 0.5, -1.6); b.rod(p, q, 1.2 - i * 0.1, 1.1 - i * 0.1, 'imp'); p = q
        b.ball(p, (1.9, 2, 0.8), 'spot')
    def head(h, k):
        s = 'imp'; h.ball((0, 3.6, 0), (5.2, 4.8, 4.8), s); h.ball((0, 1, 1.6), (3.8, 2.5, 3.4), s); glare(h, 2.4, 3.9, 3.7, 'fce08a'); grin(h, 0.4, 4.6, 6, (1, 4))
        for e in (-1, 1): h.part2(); h.rod((e * 4.4, 3.4, -0.6), (e * 9.2, 5.6, -2), 1.6, 0.4, s); h.g += 1; h.rod((e * 2.6, 7, 0.6), (e * 4.6, 11, 0), 1.5, 1, 'bone'); h.rod((e * 4.6, 11, 0), (e * 3.6, 14.6, 1.4), 1, 0.35, 'bone')
    def flame(w): w.ball((0, 2.4, 0), 3.4, 'fire'); w.part2(); w.ball((0, 2.2, 1.6), 2.3, 'fire2'); [w.rod((x, 4, 0), (x * 1.5, 8.6 - abs(x), 0), 1.6, 0.4, 'fire') for x in (-1.5, 0, 1.5)]
    r = biped(dict(GOB, hs=1.3, hip=7, torso=8.4, wide=4.5, skin='imp', shin='imp', pants='imp', shoe='dark', cloth='imp', vest='imp', head=head, arm='throw', tool=flame, carry=(0, 1, 0.1), level=(0, 1, 0), wear=skirt('dark', 7, 3), pads=back, stride=1.6, lean=0.16), anim, f)
    return lift(r, 6.5 + 1.5 * wave(f, 0 if hit else 2) + 3 * up * (1 - go))


def treant(anim, f):
    def trunk(b, k):
        t, w = k['torso'], k['wide']; b.rod((0, -4, 0), (0, t * 0.5, 0), w * 0.92, w * 0.82, 'bark'); b.rod((0, t * 0.5, 0), (0, t * 1.08, 0), w * 0.82, w * 1.02, 'bark'); b.g += 1
        for i in range(9): an = i / 9 * PI2 + 0.3; b.rod((math.sin(an) * w * 0.86, -5, math.cos(an) * w * 0.8), (math.sin(an + 0.25) * w * 0.86, t * 0.8 + (i * 5 % 4), math.cos(an + 0.25) * w * 0.8), 1.4, 0.7, 'bark')
        b.g += 1; b.ball((0, t * 0.3, w * 0.86), (3.3, 1.5 + 1.2 * (anim == 'đánh' and f > 2), 1.4), 'black')
        for e in (-1, 1): b.ball((e * 3, t * 0.68, w * 0.84), (1.9, 1.7, 1.3), 'black'); b.ball((e * 2.9, t * 0.68, w * 0.98), (1, 0.95, 0.9), 'rune'); b.rod((e * 1.4, t * 0.8, w * 1.02), (e * 5.4, t * 0.94, w * 0.86), 1.1, 0.7, 'bark')
        b.g += 1; b.rod((0, t * 0.6, w * 0.9), (0, t * 0.46, w * 1.3), 1.2, 0.9, 'bark'); b.ball((-w * 0.7, t * 0.25, w * 0.5), (2.2, 2.8, 1.4), 'moss'); b.ball((w * 0.8, t * 0.86, 1), (2.6, 1.8, 3), 'moss')
    def crown(h, k):
        for x, z in ((-5, 0), (4.6, -1), (0, -3), (-1, 3)): h.rod((x * 0.5, -2, z * 0.5), (x * 1.5, 7, z * 1.4), 1.6, 0.7, 'bark')
        h.g += 1; s = wave(f) * 0.4
        for i, (x, y, z, q) in enumerate(((0, 8, -1, 7), (-7, 6, 0, 5.4), (7, 6.4, -1, 5.2), (-3, 7, 5, 4.8), (4, 6.4, 5, 4.6), (0, 6, -7, 5.6), (-5, 10.5, -2, 4.6), (4.6, 11, -1, 4.8))): h.g += i % 2; h.ball((x + s, y + s * (i % 3 - 1), z), (q, q * 0.84, q), 'leaf')
    def claws(b, up, go, Rh, Lh):
        for e, p in ((-1, Rh), (1, Lh)):
            b.g += 1; [b.rod(p, p + (x * 1.6 + e * 0.6, -4.6 + 8.4 * up * (1 - go), 2.4 + abs(x)), 1.1, 0.4, 'bark') for x in (-1.6, 0, 1.6)]; b.g += 1; b.ball(p + (e * 1.6, 4, -1), (2.7, 2.2, 2.6), 'leaf')
    return biped(dict(S=1.5, hip=9, torso=16, wide=8, hipw=4.4, leg=3.6, arml=17.5, armr=2.5, skin='bark', body=trunk, neck=0.6, jut=0, lean=0.05, head=crown, stride=4.4, arm='staff', shoe='bark', glow=claws), anim, f)


def bull_head(h, k):
    """Đầu bò: mõm vuông dày, vòng mũi vàng, sừng cong, bờm sẫm trên trán."""
    s = 'bull'; h.ball((0, 4.4, -0.4), (5.2, 4.8, 4.8), s); h.rod((0, 2.6, 2), (0, 1.4, 5), 4, 3.7, s); h.g += 1; h.ball((0, 0.7, 6.2), (3.7, 2.9, 2.2), '#c99c72'); h.g += 1; h.ball((0, 7.8, 0), (3.6, 2.4, 4.2), 'dark')
    for e in (-1, 1): h.dot((e * 1.6, 1.4, 7.6), (e * 0.3, 0, 1), [(0, 0, INK), (e, 0, INK)], 3); h.g += 1; h.rod((e * 4.8, 4.6, -1), (e * 8.6, 3, -1.8), 1.7, 0.9, s); h.g += 1; h.rod((e * 4, 7.6, -0.4), (e * 9, 8.8, 0), 1.9, 1.6, 'bone'); h.rod((e * 9, 8.8, 0), (e * 10.4, 14, 1.6), 1.6, 0.5, 'bone')
    glare(h, 3.2, 5, 3.4, 'f0c040'); h.dot((-1.4, -0.7, 8), (0, 0, 1), [(0, 0, 'd9a944'), (0, 1, 'd9a944'), (1, 2, 'd9a944'), (2, 2, 'd9a944'), (3, 1, 'd9a944'), (3, 0, 'd9a944')], 3)
def minotaur(anim, f): return biped(dict(ORC, ram=True, hs=1.35, S=1.45, hip=10, torso=13, wide=8.6, hipw=4.2, leg=3.4, arml=13.6, armr=2.9, skin='bull', vest='bull', cloth='red', pants='dark', shin='dark', shoe='dark', glove='bull', neck=0.4, jut=3, lean=0.1, head=bull_head, arm='two', tool=axe, wear=strap('gold'), hem=6, stride=6, pads=lambda b, k, w, sh: [b.ball((e * w, sh + 1, 0), (3.8, 2.8, 3.7), 'rust') for e in (-1, 1)]), anim, f)


def necro(anim, f):
    def robe(b, k):
        w = k['wide']; b.g += 1; s = wave(f) * 0.5
        for i in range(15): an = i / 15 * PI2; x, z = math.sin(an), math.cos(an); b.g += i % 2; b.rod((x * w * 0.8, 2, z * w * 0.68), (x * (w + 2.6) + s, -k['hip'] + 1.4 + (i % 3) * 0.6, z * (w + 1.8)), 1.8, 1.9, 'night' if i % 5 else 'purple')
        b.g += 1; b.ball((0, 1.6, 0), (w * 0.94, 1.1, w * 0.8), 'gold'); b.g += 1; [b.rod((e * 0.9, 1, w * 0.8), (e * 1.4, -8, w * 1.25), 1, 1, 'purple') for e in (-1, 1)]; b.ball((0, k['torso'] * 0.62, w * 0.74), 1.5, 'soul')
    def head(h, k):
        skull_head(h, dict(eye='soul')); h.part2(); h.ball((0, 5.4, -1.3), (6.4, 5.6, 5.4), 'night'); h.ball((0, 0, -2), (5.6, 3.4, 4.2), 'night'); h.rod((0, 9.6, -2.4), (0, 12.6, -6.4), 2.6, 0.7, 'night'); h.part2(); [h.rod((e * 4.4, 9, 1.4), (e * 7.6, 14.4, 0.4), 1.2, 0.4, 'bone') for e in (-1, 1)]
    def spark(b, up, go, Rh, Lh):
        q = up * (1 - min(1, go * 2))
        if q > 0.25: b.g += 1; c = np.array(Lh, float) + (0, 3, 2); b.ball(c, 3.4 * q, 'soul'); b.ball(c + (0, 0, 1.6), 2.1 * q, 'soul2')
    return biped(dict(hs=1.12, S=1.1, hip=9.6, torso=11, wide=5.6, hipw=2.2, leg=1.4, arml=10.6, armr=1.9, skin='night', cloth='night', vest='night', sleeve='night', glove='bone', neck=1.6, jut=1.2, lean=0.12, head=head, stride=2.4, arm='staff', long=1, tool=lambda w: staff(w, 'soul'), wear=robe, glow=spark, pads=lambda b, k, w, sh: [b.ball((e * w, sh + 0.6, 0), (3, 2.2, 3), 'bone') for e in (-1, 1)]), anim, f)


# ------------------------------------------------------------ hồn băng, rương quái
def shard(b, a, c, w, m='ice'):
    """Mảnh băng nhọn hai đầu từ a tới c."""
    a, c = np.array(a, float), np.array(c, float); k = mix(a, c, 0.36); b.rod(a, k, w * 0.35, w, m); b.rod(k, c, w, 0.25, m)
def wisp(anim, f):
    walk, hit, up, go, run, ph = beat(anim, f); r = Rig(); down = min(1, go * 2.4) * (1 - max(0, go * 1.6 - 0.6)); y = 21 + 1.4 * wave(f) + 2.4 * up * (1 - min(1, go * 2.4)); b = r.sub((0, y, 0), rot('x', 0.08 + 0.16 * walk + 0.25 * down)); b.g = 1
    for i, (x, z, l) in enumerate(((0, 0, 17), (-3.4, 0.6, 12), (3.4, 0.4, 12.6), (0, 3, 11), (0, -3.4, 12), (-2, -2, 9), (2, 2.4, 8.6))): b.g += 1; shard(b, (x, 3, z), (x * 1.7 + wave(f + i * 2) * 1.1, -l, z * 1.5 - 3 * walk), 2.7)
    b.g += 1; b.ball((0, 4.4, 0), (4.9, 4.6, 4), 'ice'); b.box((-2.6, 6.4, 1.4), (2.9, 3, 2.6), 'ice', rot('z', 0.4) @ rot('y', 0.3)); b.box((2.6, 6, 1.2), (2.9, 3, 2.6), 'ice', rot('z', -0.35) @ rot('y', -0.4)); b.g += 1; b.ball((0, 4, 4), (1.6, 2, 1), 'cold')
    b.g += 1; h = b.sub((0, 11, 1), rot('x', -0.1)); h.g = b.g + 1; h.ball((0, 2.6, 0), (4.6, 4.8, 4.5), 'ice'); h.part2(); h.ball((0, 2.2, 3), (3.2, 2.9, 2), 'black')
    for e in (-1, 1): h.ball((e * 1.5, 2.5, 4.8), (0.9, 0.6, 0.5), 'cold'); h.g += 1; shard(h, (e * 3, 4, -0.6), (e * 8, 13, -2), 1.9)
    h.g += 1; shard(h, (0, 5, -1), (0, 14.4, -2.4), 2.2); b.g = h.g + 1
    for e in (-1, 1):
        q = up * (1 - down); hd = np.array((e * (9.6 + 1.6 * q), 2 + 10 * q + 0.5 * wave(f + 3), 3 + 5 * down)); b.g += 1; shard(b, (e * 5, 8.4, 0), (e * 9, 11.4, -1.4), 2.4); b.g += 1; shard(b, (e * 7.2, 7, 0), hd, 1.9); b.g += 1; b.ball(hd, 1.9, 'ice'); [shard(b, hd, hd + (x + e * 0.7, -5.4 + 10.6 * q, 1.6 + 2 * down), 0.95) for x in (-1.5, 0, 1.5)]
    for i in range(4): t = i * PI2 / 4 + f / 12 * PI2 / 4; p = np.array((math.sin(t) * 14, -4 + (i % 2) * 6, math.cos(t) * 11)); b.g += 1; shard(b, p - (0, 2, 0), p + (0, 2.8, 0), 1.2)
    return r


def mimic(anim, f):
    """Đứng yên thì là cái rương; hàng 'đi' là lúc đã lộ mặt."""
    walk, hit, up, go, run, ph = beat(anim, f); r = Rig(); awake = walk or hit; hop = abs(math.sin(ph)) * 3.4 if walk else max(0, math.sin(ph)) * 5 if run else 0; crouch = up * (f <= 6)
    op = 0 if not awake else 0.42 + 0.2 * math.sin(ph * 2) if walk else (0.4 + 0.8 * crouch if f <= 6 else 0.62 + 0.45 * math.cos(ph) if run else 0.35)
    b = r.sub((0, hop, -2 * crouch), rot('x', (-0.16 * crouch + (0.14 if run else 0)) + (0.07 * math.sin(ph) if walk else 0))); b.g = 1; W, D = 11.5, 7.6
    def shell(s, y, h):
        s.box((0, y, 0), (W, h, D), 'wood'); s.g += 1
        for x in (-W + 2.8, W - 2.8): s.box((x, y, 0), (1.4, h + 0.25, D + 0.3), 'iron')
        s.box((0, y, 0), (1.5, h + 0.2, D + 0.25), 'iron')
    shell(b, 5.6, 5.2); b.g += 1; [b.box((0, y, 0), (W + 0.3, 0.6, D + 0.35), 'rust') for y in (0.9, 10.4)]
    if awake: b.g += 1; b.box((0, 10.9, 0), (W - 1.3, 0.35, D - 1.2), 'mouth')
    l = b.sub((0, 11.2, -D), rot('x', -op)); l.g = b.g + 10
    for i in range(7): t = i / 6 * math.pi / 2; l.box((0, 0.4 + 2.9 * math.sin(t), D), (W, 0.7, D * max(0.3, math.cos(t * 0.82))), 'wood')
    l.g += 1; [l.box((x, 0.4 + 2.9 * math.sin(t), D), (1.5, 0.95, D * max(0.3, math.cos(t * 0.82)) + 0.35), 'iron') for x in (-W + 2.8, 0, W - 2.8) for t in np.linspace(0, math.pi / 2, 7)]; l.box((0, 0.3, D), (W + 0.3, 0.6, D + 0.35), 'rust')
    l.g += 1; l.box((0, -0.6, 2 * D + 0.4), (2, 2.1, 0.7), 'gold'); l.box((0, -0.8, 2 * D + 1), (0.6, 0.9, 0.4), 'black')
    if awake:
        l.g += 1; l.box((0, -0.3, D), (W - 1.3, 0.3, D - 1.2), 'mouth'); b.g = l.g + 5
        for i in range(8): x = -W + 2.2 + i * (2 * W - 4.4) / 7; b.g += 1; b.rod((x, 10.6, D - 0.8), (x, 14 - (i % 2), D - 0.4), 1.15, 0.3, 'white'); l.g += 1; l.rod((x + 1, 0, 2 * D - 0.8), (x + 1, -3.2 + (i % 2), 2 * D - 0.4), 1.1, 0.3, 'white')
        for e in (-1, 1): b.g += 1; b.rod((e * W * 0.9, 10.6, 2), (e * W * 0.9, 13, 2.4), 1, 0.3, 'white'); b.ball((e * 4.4, 13.4 + 3 * op, -1.6), (2, 1.7, 1.2), 'eye'); b.ball((e * 4.2, 13.4 + 3 * op, -0.5), (0.8, 1.3, 0.6), 'black')
        b.g += 1; p = np.array((0, 11, 0)); s = math.sin(ph * (1 if walk else 2)) * 1.4
        for q in ((0.4, 12.6, 5), (s * 0.6, 12, 10), (s, 8, 12.6), (s * 1.6, 4.6, 13.4)): b.rod(p, q, 2.3, 2.1, 'flesh'); p = np.array(q)
    return r


RIGS = {'boar': lambda a, f: quad(BOAR, a, f), 'goblin_rider': rider, 'bat': bat, 'harpy': harpy, 'scorpion': scorpion, 'mushroom': mushroom, 'imp': imp, 'treant': treant, 'minotaur': minotaur, 'necromancer': necro, 'ice_wisp': wisp, 'mimic': mimic}
