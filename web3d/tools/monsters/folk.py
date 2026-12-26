"""Dáng của goblin, orc, bộ xương, thằn lằn, troll, golem, nhện: mỗi con một cỡ người, một cái đầu, một bộ đồ. Khung xương chung là biped() ở gen_monsters.py."""
import math
import numpy as np
from gen_monsters import Rig, aim, axe, biped, bomb, bow, ease, hatchet, limb, mix, rock, rot, spark, spear, staff, sword

PI2 = 2 * math.pi
ring = lambda n, a=0: [a + i / n * PI2 for i in range(n)]


def rags(m, n=9, L=5, w=1.0, belt='leather', wild=1.6):
    """Khố rách, tua dài ngắn không đều."""
    def f(b, k):
        W = k['wide'] * w; b.ball((0, 0.5, 0), (W * 0.86, 1.2, W * 0.74), belt)
        for i, a in enumerate(ring(n)): x, z = math.sin(a) * W * 0.74, math.cos(a) * W * 0.6; b.g += 1; b.rod((x, 0, z), (x * 1.12, -L + (i * 5 % 3) * wild * 0.6, z * 1.14), 1.7, 0.9, m)
    return f
def cape(m, L, n=7, spread=1.1, ragged=1.5, hang=0.95):
    """Áo choàng: một tấm vải rủ sau lưng, gấu rách."""
    def f(b, k, w, sh):
        b.g += 1; W = k['wide']
        for i in range(12): t = i / 11; b.ball((0, sh + 0.8 - L * t, -W * 0.3 - 0.8 - 2 * t * t), (w * (0.92 + (spread - 0.86) * t), 1.6, W * (0.5 + 0.12 * t)), m)
        for i, x in enumerate(np.linspace(-0.86, 0.86, n)): z = -W * 0.3 - 2.8 - W * 0.5 * math.sqrt(1 - x * x); b.rod((x * w * spread, sh + 1 - L, z + W * 0.2), (x * w * spread * 1.05, sh - L - 1 - (i * 5 % 3) * ragged, z), 1.5, 0.6, m)
    return f
def both(*fs): return lambda *a: [f(*a) for f in fs]
def spine(m='bone', n=4, L=3.4):
    def f(b, k, w, sh):
        for i in range(n): t = i / n; b.g += 1; b.rod((0, sh * (1.05 - t * 0.75), -k['wide'] * 0.62), (0, sh * (1.05 - t * 0.75) + 1.6, -k['wide'] * 0.62 - L), 1.25, 0.35, m)
    return f
def eyes(h, x, y, z, m='eye', r=0.95, pit=1.55):
    for e in (-1, 1): h.ball((e * x, y, z), (pit, pit * 0.85, 0.9), 'black'); h.ball((e * x, y, z + 0.75), (r, r * 0.8, 0.6), m); h.ball((e * x - 0.35, y + 0.3, z + 1.3), (r * 0.42, r * 0.42, 0.3), 'white')
def teeth(h, y, z, w, n, L=1.6, up=False, m='white'):
    for i in range(n): x = -w + 2 * w * i / (n - 1); q = z - abs(x) * 0.22; h.rod((x, y, q), (x, y + (L if up else -L), q + 0.2), 0.62, 0.25, m)


# ------------------------------------------------------------ mặt: chấm đúng điểm ảnh nên hướng nào cũng rõ
INK = '2a1a20'
def glare(h, x, y, z, iris='f0c040', big=True, face=0.55):
    """Cặp mắt xếch: mí sẫm, con ngươi, tròng màu."""
    for e in (-1, 1):
        px = [(0, -1, INK), (e, -1, INK), (-e, 0, INK), (0, 0, iris), (e, 0, iris), (2 * e, 0, INK), (2 * e, -1, INK), (-e, 1, iris), (0, 1, INK), (e, 1, iris), (-e, 2, iris), (0, 2, INK), (e, 2, iris)] if big else [(-e, 0, INK), (0, 0, iris), (0, -1, INK), (e, -1, INK)]
        h.dot((e * x, y, z), (e * face, 0, 1 - face * 0.4), px, 3)
def grin(h, y, z, n, fangs=(), up=()):
    """Miệng rộng n điểm; fangs, up: chỗ có răng mọc xuống, mọc lên."""
    h.dot((-n / 2 / h.big + 0.01, y, z), (0, 0, 1), [(i, 0 if 0 < i < n - 1 else -1, '5a2a30') for i in range(n)] + [(i, 1, 'f2e6c4') for i in fangs] + [(i, -1, 'f2e6c4') for i in up] + [(i, -2, 'f2e6c4') for i in up], 4)
def sockets(h, x, y, z, c):
    """Hốc mắt đầu lâu với đốm lửa bên trong, lỗ mũi, hàm răng."""
    for e in (-1, 1): h.dot((e * x, y, z), (e * 0.5, 0, 0.8), [(a * e, b, INK) for a in (-1, 0, 1, 2) for b in (-1, 0, 1, 2) if (a, b) not in ((-1, 2), (2, -1), (2, 2))] + [(0, 0, c), (e, 0, c)], 3)
    h.dot((-0.3, y - 2.6, z + 1), (0, 0, 1), [(0, 0, INK), (0, 1, INK)], 3); h.dot((-2, y - 4.6, z + 0.6), (0, 0, 1), [(i, 0, INK if i % 2 else 'e8dcb8') for i in range(-1, 6)], 3)


# ------------------------------------------------------------ goblin: lùn, đầu to, tai dài ngang, mũi nhọn, mắt vàng
def gob_face(h, k):
    s = k['skin']; h.ball((0, 3.4, 0), (5.7, 4.7, 4.9), s); h.ball((0, 1, 0.8), (4.3, 2.8, 4), s); h.g += 1; h.rod((0, 1.9, 4.2), (0, 1.3, 6.8), 0.95, 0.5, s)
    for e in (-1, 1): h.g += 1; h.rod((e * 5, 3.6, -0.6), (e * 8, 4.6, -1.6), 1.9, 1.5, s); h.rod((e * 8, 4.6, -1.6), (e * 12, 6.4, -3), 1.5, 0.35, s)
    glare(h, 2.6, 3.8, 3.9); grin(h, 0, 4.4, 6, (1,), (4,)); h.g += 1
def gob_band(h, k): gob_face(h, k); h.ball((0, 6.2, -0.2), (5.5, 1.1, 5), '#a8483e'); h.g += 1; [h.rod((x, 7.6, -0.4), (x * 1.9, 11.4 - abs(x) * 0.5, -2), 1.3, 0.4, '#3a2c30') for x in (-1.6, 0, 1.6)]; h.g += 1; h.rod((2, 6, -4.6), (4.4, 2.4, -7), 1.1, 0.7, '#a8483e')
def gob_cowl(h, k):
    """Mũ trùm vải, hai tai thò ra hai bên."""
    gob_face(h, k); c = '#6d7b45'; h.ball((0, 4.4, -1.9), (6.3, 5.9, 4.7), c); h.rod((0, 8.4, -2), (0, 10.6, -6.4), 2.9, 0.8, c)
    for a in np.linspace(-1.9, 1.9, 17): h.ball((math.sin(a) * 5.4, 4 + math.cos(a) * 5, 0.6 + math.cos(a) * 1.8), (1.2, 1.2, 1.3), c)
def gob_plume(h, k):
    """Vẽ mặt trắng, vòng lông chim xoè sau đầu."""
    gob_face(h, k); [h.dot((e * 3.4, 1.7, 3.8), (e * 0.5, 0, 0.8), [(0, 0, 'eadfc4'), (e, 0, 'eadfc4'), (0, 2, 'eadfc4'), (e, 2, 'eadfc4')], 3) for e in (-1, 1)]; h.ball((0, 6, -0.2), (5.6, 1, 5), '#c99a48')
    for i, x in enumerate((-2, -1, 0, 1, 2)): h.g += 1; h.rod((x * 1.5, 6.6, -2.4), (x * 3.3, 14.6 - abs(x) * 1.5, -3.6), 1.35, 1.0, ('#b8503f', '#e0cfa0', '#4f7f86', '#e0cfa0', '#b8503f')[i])
def gob_goggles(h, k):
    gob_face(h, k); h.ball((0, 5.4, -0.9), (6.2, 4.1, 5), '#6f4a30'); h.g += 1; [h.ball((e * 2.3, 7, 3.5), (2, 1.9, 1.2), '#c99a48') for e in (-1, 1)]; h.g += 1; [h.ball((e * 2.3, 7.1, 4.6), (1.2, 1.1, 0.7), '!8fd0d4') for e in (-1, 1)]
def gob_skullcap(h, k):
    """Đội sọ hươu lên trán, gạc hai bên, mặt vẫn thấy rõ."""
    gob_face(h, k); b = '#d9c9a2'; h.ball((0, 7.2, -0.6), (5.2, 3.3, 5), b); h.rod((0, 7.6, 3), (0, 6.2, 7), 2.3, 1.2, b); [h.dot((e * 2.2, 8.2, 4), (e * 0.4, 0, 0.9), [(0, 0, INK), (e, 0, INK), (0, 1, INK)], 3) for e in (-1, 1)]
    for e in (-1, 1): h.g += 1; h.rod((e * 3, 9.6, -1), (e * 7, 13.4, -2), 1.1, 1, WOODY); h.rod((e * 7, 13.4, -2), (e * 7.6, 18.4, -1.4), 1, 0.6, WOODY); h.rod((e * 5.4, 12, -1.6), (e * 4, 16, -0.4), 0.9, 0.6, WOODY); h.rod((e * 7, 14, -2), (e * 11, 16, -2), 0.9, 0.6, WOODY)
WOODY = '#8a6038'
def sickle(w): w.rod((0, -2.6, 0), (0, 2, 0), 0.95, 0.95, 'leather'); w.part2(); w.bar((-2, 2.2, 0), (2, 2.2, 0), 0.8, 0.9, 'gold'); w.g += 1; w.bar((0, 3, 0), (0.6, 8, 0), 1.6, 0.8, 'iron'); w.bar((0.6, 8, 0), (2.6, 12, 0), 1.4, 0.8, 'iron')
def keg(b, k, w, sh): b.rod((-5, sh - 1.5, -k['wide'] - 2.6), (5, sh - 1.5, -k['wide'] - 2.6), 4.3, 4.3, 'wood'); b.g += 1; [b.rod((x - 0.5, sh - 1.5, -k['wide'] - 2.6), (x + 0.5, sh - 1.5, -k['wide'] - 2.6), 4.8, 4.8, 'iron') for x in (-3.4, 3.4)]; b.g += 1; b.rod((0, sh + 2.6, -k['wide'] - 2.6), (1, sh + 6.4, -k['wide'] - 3), 0.7, 0.6, 'gut'); b.ball((1.1, sh + 7, -k['wide'] - 3), 1.3, 'fire')
def back_quiver(b, k, w, sh): b.rod((3, sh - 6, -k['wide'] * 0.8), (-3.4, sh + 2.6, -k['wide'] - 0.6), 1.9, 2.3, 'leather'); b.part2(); [b.rod((-3.4 + d, sh + 2.6, -k['wide'] - 0.6), (-5.2 + d * 1.4, sh + 7, -k['wide'] - 0.8), 0.6, 0.85, 'red') for d in (-1, 0.4, 1.8)]
def javelins(b, k, w, sh): [b.rod((x, sh - 9, -k['wide'] * 0.9), (x * 2.4, sh + 11, -k['wide'] - 1.4), 0.7, 0.7, 'wood') or b.rod((x * 2.4, sh + 11, -k['wide'] - 1.4), (x * 2.8, sh + 15, -k['wide'] - 1.4), 1.3, 0.35, 'iron') for x in (-2.6, 0.4, 3)]
def beads(b, k, w, sh): b.g += 1; [b.ball((math.sin(a) * w * 0.86, sh * 0.96 - (1 + math.cos(a)) * 1.5, math.cos(a) * w * 0.84), 0.95, ('bone', '#b8503f')[i % 2]) for i, a in enumerate(ring(14))]
def robe(m, trim, hem=1.8):
    def f(b, k): y1 = hem - k['hip']; W = k['wide']; [b.ball((0, 1 + (y1 - 1) * i / 7, 0), (W * (0.88 + 0.06 * i), 1.5, W * (0.8 + 0.05 * i)), m) for i in range(8)]; b.g += 1; b.ball((0, y1, 0), (W * 1.33, 0.9, W * 1.18), trim); b.g += 1; b.ball((0, 0.8, 0), (W * 0.93, 1, W * 0.86), trim)
    return f
def plumes(b, k, w, sh): [setattr(b, 'g', b.g + 1) or b.rod((math.sin(a) * w * 0.95, sh + 0.6, math.cos(a) * w * 0.8), (math.sin(a) * w * 1.8, sh - 5.6 - i % 2, math.cos(a) * w * 1.35 - 0.6), 1.7, 0.7, ('plume', 'night', 'feather')[i % 3]) for i, a in enumerate(ring(11, 0.28))]
GOB = dict(hs=1.42, hip=6.4, torso=8, wide=4.7, hipw=2.4, leg=1.9, knee=(0.6, 0.3, 1), arml=8.2, armr=1.6, fore=1, fist=1.2, elbow=(0.9, -0.3, -1.2), skin='#7f9c4c', cloth='leather', vest='leather', pants='#5a4534', shin='#7f9c4c', shoe='leather', neck=0.8, jut=1.2, lean=0.1, head=gob_band, stride=4)
gob = lambda c, **k: {**GOB, 'skin': c, 'shin': c, **k}


# ------------------------------------------------------------ orc: to ngang, đầu vuông hàm rộng, răng nanh chĩa lên, tay vạm vỡ
def orc_face(h, k):
    s = k['skin']; h.ball((0, 4, -0.2), (5, 4.7, 4.7), s); h.ball((0, 1.2, 1), (5.1, 3, 4.2), s); h.g += 1; h.ball((0, 2.7, 4.7), (1.3, 0.9, 0.9), s)
    for e in (-1, 1): h.g += 1; h.rod((e * 4.6, 4, -0.8), (e * 7.8, 5.4, -2), 1.4, 0.4, s)
    glare(h, 2.7, 4.4, 3.4, 'f0c040'); h.dot((-2.4, 0.9, 5), (0, 0, 1), [(i, 0, '4a2228') for i in range(-1, 7)], 4)
    for e in (-1, 1): h.dot((e * 2.7, 0.9, 4.6), (e * 0.4, 0, 0.9), [(0, 0, 'f2e6c4'), (0, -1, 'f2e6c4'), (e, -2, 'f2e6c4'), (e, -1, 'c9b48a')], 4)
    h.g += 1
def orc_paint(h, k): orc_face(h, k); h.ball((0, 8.2, -1.2), (2.6, 1.6, 2.6), '#3a2c30'); h.rod((0, 9, -1.4), (0, 12.4, -3.4), 1.7, 1.4, '#3a2c30'); h.rod((0, 12.4, -3.4), (0, 8, -8), 1.5, 0.6, '#3a2c30'); h.g += 1; h.ball((0, 9.6, -1.8), (1.9, 0.8, 1.9), '#b04a3c')
def pelt_hood(h, k):
    """Đội da đầu sói trên trán, hai tai dựng."""
    orc_face(h, k); f = '#7c8390'; h.ball((0, 7, -1), (5.5, 3.5, 5.1), f); h.rod((0, 7.6, 2.6), (0, 6.8, 6.4), 2.4, 1.5, f); h.ball((0, 7.2, 7.8), 0.9, '#2f2830'); [h.dot((e * 2, 8.6, 3.6), (e * 0.4, 0, 0.9), [(0, 0, INK), (e, 0, INK)], 3) for e in (-1, 1)]
    for e in (-1, 1): h.g += 1; h.rod((e * 3.2, 9, -1), (e * 4.4, 13, -1.6), 1.7, 0.5, f); h.g += 1; h.rod((e * 5, 6, -2), (e * 5.2, -1.6, -1.6), 1.7, 1.1, f)
def spike_crown(h, k):
    """Mũ sắt viền vàng, cặp sừng lớn, chừa mặt."""
    orc_face(h, k); h.ball((0, 6.6, -0.9), (5.6, 4, 5.2), 'iron'); h.g += 1; h.ball((0, 6, -0.4), (5.7, 0.95, 5.3), 'gold'); h.g += 1; h.rod((0, 6, 4.6), (0, 9.6, 2.2), 0.9, 0.9, 'gold')
    for e in (-1, 1): h.g += 1; h.rod((e * 5, 7.6, -1), (e * 8.6, 9, -1), 1.9, 1.6, 'bone'); h.rod((e * 8.6, 9, -1), (e * 10, 14.4, 0), 1.6, 0.5, 'bone')
def slab(w):
    """Đao bản lớn mẻ lưỡi."""
    w.rod((0, -4, 0), (0, 4, 0), 1, 1, 'leather'); w.part2(); w.bar((-2.6, 3.4, 0), (2.6, 3.4, 0), 0.9, 1.2, 'rust'); w.g += 1; w.bar((0, 4, 0), (0.4, 14, 0), 2.4, 1, 'iron'); w.bar((0.4, 14, 0), (2, 17.4, 0), 1.7, 1, 'iron')
def maul(w): w.rod((0, -8, 0), (0, 14, 0), 1.15, 1.15, 'wood'); w.part2(); w.box((0, 15.6, 0), (6, 3.7, 3.7), 'stone'); w.g += 1; [w.box((x, 15.6, 0), (0.9, 4.1, 4.1), 'iron') for x in (-4.6, 4.6)]
def orc_chest(b, k):
    w, t, s = k['wide'], k['torso'], k['skin']; b.ball((0, t * 0.2, 0), (w * 0.62, t * 0.34, w * 0.52), s); b.g += 1; b.ball((0, t * 0.72, -0.6), (w * 1.08, t * 0.36, w * 0.66), s); b.g += 1; [b.ball((e * w * 0.42, t * 0.68, w * 0.34), (w * 0.44, t * 0.2, w * 0.3), s) for e in (-1, 1)]
def bone_pad(b, k, w, sh): b.g += 1; b.ball((-w, sh + 1.4, 0), (4.4, 3.2, 4), 'bone'); b.part2(); [b.ball((-w - 1.8, sh + 1.6, z), (1.2, 1.2, 1), 'black') for z in (1.8, -1.2)]; b.g += 1; [b.rod((-w - 1 + x, sh + 3.4, 0), (-w - 3 + x * 2, sh + 8, -0.6), 1, 0.3, 'bone') for x in (0, 2)]; b.g += 1; [b.ball((math.sin(a) * w * 0.7, sh * 0.96 - abs(math.cos(a)) * 3 + 1, math.cos(a) * w * 0.6), 1, 'bone') for a in (-1.1, -0.65, -0.2, 0.2, 0.65, 1.1)]
def fur_mantle(b, k, w, sh): b.g += 1; [b.ball((math.sin(a) * w * 1.02, sh + 1.4, math.cos(a) * w * 0.62 - 0.6), (3, 2.3, 2.7), 'wolf') for a in ring(11)]; cape('wolf', 13, 7, 0.8)(b, k, w, sh)
def war_plate(b, k, w, sh):
    cape('red', sh + 8, 11, 1.1, 1.8)(b, k, w, sh); b.g += 1; b.ball((0, sh * 0.72, w * 0.2), (w * 0.86, sh * 0.34, w * 0.6), 'dark'); b.g += 1; b.ball((0, sh * 0.74, w * 0.78), (2.6, 2.8, 1), 'bone'); [b.ball((e * 1, sh * 0.76, w * 0.78 + 0.9), 0.75, 'black') for e in (-1, 1)]
    for e in (-1, 1): b.g += 1; b.ball((e * w * 1.1, sh - 0.4, 0), (4.6, 3.4, 4.6), 'iron'); b.g += 1; b.ball((e * w * 1.12, sh - 1.6, 0), (5, 1, 5), 'gold'); [b.rod((e * (w + x), sh + 2, z), (e * (w + x * 2.1), sh + 6.4, z * 1.5), 1.3, 0.3, 'bone') for x, z in ((1, 1.6), (2.6, -1.6))]
ORC = dict(hs=1.4, S=1.2, hip=8.6, torso=12, wide=7.6, hipw=3.4, leg=2.6, knee=(0.8, 0.3, 1.3), arml=12.4, armr=2.4, fore=1.1, fist=1.2, elbow=(1.4, -0.5, -1.4), skin='#74924f', body=orc_chest, pants='#4f4038', shin='#6b4b34', shoe='dark', neck=0, jut=2.2, lean=0.08, head=orc_paint, stride=5)


# ------------------------------------------------------------ bộ xương: cao gầy, sọ nhỏ, lồng ngực hở, áo choàng rách
def skull(h, k):
    h.ball((0, 4.2, -0.3), (5.1, 4.7, 4.9), BONY); h.ball((0, 0.9, 1.4), (3.5, 2.5, 3.2), BONY); sockets(h, 2.2, 3.9, 4.1, k.get('eye', '9fe4f0')); h.g += 1
def horned_helm(h, k): skull(h, k); h.ball((0, 6.6, -0.9), (5.6, 3.7, 5.2), 'rust'); h.g += 1; h.ball((0, 5.8, -0.5), (5.8, 0.9, 5.4), 'iron'); [setattr(h, 'g', h.g + 1) or h.rod((e * 5, 7, -1), (e * 8, 8, -1), 1.6, 1.4, 'bone') or h.rod((e * 8, 8, -1), (e * 9.4, 12.6, 0), 1.4, 0.5, 'bone') for e in (-1, 1)]
def arrow_skull(h, k):
    """Mũ trùm đỏ rách, một mũi tên còn cắm trên đầu."""
    skull(h, k); c = '#8f3f3c'; h.ball((0, 5.2, -1.9), (5.9, 5.3, 4.4), c); [h.ball((math.sin(a) * 5, 4.8 + math.cos(a) * 4.6, 0.5 + math.cos(a) * 1.6), (1.15, 1.15, 1.2), c) for a in np.linspace(-1.9, 1.9, 15)]; h.g += 1; h.rod((-2, 9, -1), (-5, 14, -2), 0.8, 0.8, 'wood'); h.g += 1; h.rod((-4.8, 13.6, -2), (-6, 15.6, -2.4), 1.3, 1.3, 'gut')
BONY = '#d8caa4'
def ribs(b, k):
    w, t = k['wide'], k['torso']; b.rod((0, -0.6, -1.2), (0, t * 1.04, -1.4), 1.05, 1.15, 'bone'); b.ball((0, 0, -0.2), (w * 0.72, 1.7, w * 0.44), 'bone'); b.g += 1; b.ball((0, t * 0.7, -0.4), (w * 0.52, t * 0.24, w * 0.34), 'black')
    for i in range(4):
        y = t * (0.46 + i * 0.15); q = w * (0.66 + i * 0.12); b.g += 1
        for a in np.linspace(0.4, PI2 - 0.4, 24): b.ball((math.sin(a) * q, y - (math.cos(a) + 1) * 0.7, math.cos(a) * q * 0.62 - 0.4), 0.62, 'bone')
    b.g += 1; b.rod((-w * 1.05, t * 0.94, -0.4), (w * 1.05, t * 0.94, -0.4), 0.95, 0.95, 'bone')
def round_shield(b, k, w, sh): cape('blue', sh + 5, 7, 0.95, 2.4)(b, k, w, sh); b.g += 1; c = np.array((w + 2.4, sh * 0.34, 4)); R = aim((0.55, 0, 1)); b.ball(c, (5.4, 1, 5.4), 'wood', R); b.g += 1; [b.ball(c + R @ np.array((math.sin(a) * 5.2, 0.2, math.cos(a) * 5.2)), 0.95, 'rust') for a in ring(18)]; b.g += 1; b.ball(c + R @ np.array((0, 1, 0)), 1.9, 'iron')
SKE = dict(hs=1.42, hip=8.6, torso=9.4, wide=5, hipw=2.1, leg=1.15, knee=(0.4, 0.3, 1), arml=10, armr=1.1, fist=1.35, elbow=(1.2, -0.5, -1.4), skin='bone', body=ribs, neck=1.6, jut=0.8, lean=0.06, shoe='bone', stride=4.6)


# ------------------------------------------------------------ thằn lằn (cá sấu mang mai rùa), troll đầm lầy, golem tượng cổ
def croc(h, k):
    s = k['skin']; h.ball((0, 3, -0.4), (4.2, 3.4, 4.4), s); h.part2(); h.box((0, 2.6, 7), (2.5, 1.2, 5.4), s); h.ball((0, 3.2, 12), (2.7, 1.5, 1.5), s); h.g += 1; h.box((0, 0.4, 6.4), (2.3, 0.9, 5.2), 'belly'); h.g += 1
    for e in (-1, 1): h.ball((e * 2.6, 6, 1.4), (1.6, 1.6, 1.8), s); h.ball((e * 2.9, 6.2, 2.5), (0.9, 1, 0.8), 'eye'); h.ball((e * 1.1, 4.5, 12.4), 0.5, 'black'); [h.rod((e * 2.4, 1.6, z), (e * 2.6, -0.4, z), 0.55, 0.2, 'white') for z in (4.4, 7, 9.6, 11.6)]
    h.g += 1; [h.rod((x, 5.4, -1 - i), (x * 1.5, 9 - i, -3 - i * 1.6), 1, 0.35, 'spot') for i in range(3) for x in (-1.6, 1.6)]
def shell(b, k, w, sh):
    b.g += 1; b.ball((0, sh * 0.62, -k['wide'] * 0.7), (w * 1.1, sh * 0.66, 5.4), 'moss'); b.g += 1; [b.ball((x * w, sh * y, -k['wide'] * 0.7 - 4.4 + abs(x) * 2.6), (2.5, 2.5, 1.5), 'stone') for x, y in ((0, 0.95), (0, 0.5), (-0.55, 0.72), (0.55, 0.72), (-0.45, 0.28), (0.45, 0.28))]
    p = np.array((0, 0, -3)); r = 2.9
    for i in range(10): q = p + np.array((math.sin(i * 0.55) * 1.1, -1.5 + i * 0.26, -2)); b.g += 1; b.rod(p, q, r, r * 0.86, k['skin']); b.rod(p + (0, r, 0), p + (0, r + 1.9, -1), 0.8, 0.25, 'spot'); p = q; r *= 0.86
def trident(w): w.rod((0, -11, 0), (0, 11, 0), 0.75, 0.75, 'wood'); w.part2(); w.rod((-3, 11, 0), (3, 11, 0), 0.8, 0.8, 'gold'); [w.rod((x, 11, 0), (x, 17 - abs(x) * 0.4, 0), 0.9, 0.3, 'gold') for x in (-3, 0, 3)]
def bog_head(h, k):
    """Mũi dài thòng, tóc rêu rủ kín trán."""
    s = k['skin']; h.ball((0, 3, 0), (4.6, 4.2, 4.6), s); h.ball((0, -0.4, 1.4), (4.2, 2.3, 3.6), s); h.g += 1; h.rod((0, 3, 4), (0, 1.8, 8), 2, 2.1, s); h.rod((0, 1.8, 8), (0, -2.6, 9.4), 2.1, 1.3, s); h.g += 1; h.box((0, -0.7, 4.8), (3.2, 0.7, 0.6), 'mouth'); teeth(h, -1.2, 5.2, 2.6, 3, 2, True); eyes(h, 2.4, 3.9, 4, 'eye', 1, 1.3)
    for e in (-1, 1): h.g += 1; h.rod((e * 4, 3, -0.6), (e * 9.4, 0.6, -1.6), 2, 0.7, s)
    h.g += 1; [h.rod((math.sin(a) * 2, 7, math.cos(a) * 2 - 0.6), (math.sin(a) * 5.8, 0.4 + 4.4 * max(0, math.cos(a)) + i % 2, math.cos(a) * 5.4 - 0.8), 1.7, 0.9, 'moss') for i, a in enumerate(ring(13, 0.2))]
def bog_body(b, k):
    w, t, s = k['wide'], k['torso'], k['skin']; b.ball((0, t * 0.2, 2), (w * 0.92, t * 0.36, w * 0.92), s); b.ball((0, t * 0.7, -0.8), (w * 0.94, t * 0.36, w * 0.66), s); b.g += 1; b.ball((0, t * 0.2, w * 0.9 + 1.4), (1, 1, 0.6), 'black'); b.g += 1; [b.rod((x * w, t * 1.02, -w * 0.4), (x * w * 1.3, t * 0.42 + (i % 2) * 2, -w * 0.85), 1.8, 0.8, 'moss') for i, x in enumerate(np.linspace(-0.9, 0.9, 8))]; b.g += 1; [b.ball((x * w, t * y, z * w), 1, 'spot') for x, y, z in ((0.5, 0.36, 0.72), (-0.6, 0.18, 0.7), (-0.3, 0.8, 0.52), (0.62, 0.74, 0.3))]
def idol_head(h, k):
    """Đầu tượng đá vuông kiểu cổ, trán cao, mũi thẳng, mắt rực."""
    h.box((0, 5.2, -0.4), (4.8, 5.4, 4.9), 'stone'); h.g += 1; h.box((0, 8.4, 0.6), (5.3, 1.2, 4.9), 'stone'); h.box((0, 4.4, 5), (1.1, 2.8, 1.1), 'stone'); h.box((0, 1, 4.4), (2.8, 0.7, 0.6), 'black'); [h.box((e * 2.7, 6, 4.4), (1.3, 0.8, 0.5), 'rune') for e in (-1, 1)]; h.g += 1; [h.box((e * 4.9, 5, -0.4), (0.9, 3.4, 1.8), 'stone') for e in (-1, 1)]; h.g += 1; h.ball((1.4, 11.4, -0.6), (3.4, 1.1, 3), 'moss')
def idol_body(b, k):
    w, t = k['wide'], k['torso']; b.box((0, t * 0.12, 0), (w * 0.52, t * 0.2, w * 0.5), 'stone'); b.g += 1; b.box((0, t * 0.62, -0.4), (w * 0.98, t * 0.36, w * 0.92), 'stone'); b.g += 1; b.box((0, t * 0.94, -0.4), (w * 1.1, t * 0.07, w), 'stone')
    z = w * 0.92 - 0.2; b.g += 1; b.ball((0, t * 0.62, z), (3.4, 3.8, 0.8), 'dark'); b.g += 1; b.ball((0, t * 0.62, z + 0.6), (2.3, 2.7, 0.8), 'rune'); b.ball((-0.5, t * 0.64, z + 1.2), (1, 1.3, 0.6), 'rune2'); b.g += 1; b.ball((-w * 0.6, t * 1.02, 0), (w * 0.42, 1.3, w * 0.5), 'moss'); [b.rod((-w * 0.8 + i * 1.6, t, w * 0.9), (-w * 0.8 + i * 1.7, t * (0.5 + 0.1 * (i % 3)), w * 0.95), 0.9, 0.5, 'moss') for i in range(4)]


def spider(anim, f):
    """Chân cao lêu nghêu, bụng tròn dựng đứng có hình đầu lâu."""
    r = Rig(); ph = f / 12 * PI2; walk, hit = anim == 'đi', anim == 'đánh'; up = min(1, f / 6) if hit else 0; go = max(0, (f - 6) / 5) if hit else 0; rear = ease(up) * (1 - ease(min(1, go * 2.2)))
    b = r.sub((0, 12 + math.sin(ph * (2 if walk else 1)) * 0.6, 0), rot('x', -0.3 * rear + 0.2 * (go > 0) * (1 - go))); b.g = 1; b.ball((0, 0, 2.6), (4, 3.2, 4.4), 'spider'); b.g = 2; b.ball((0, 7.4, -5.6), (6.6, 7.6, 6.2), 'spider'); b.g = 3
    b.ball((0, 9.4, -11.2), (3.1, 2.9, 1.2), 'bone'); b.box((0, 6.2, -11.2), (1.7, 1.3, 0.9), 'bone'); [b.ball((e * 1.3, 9.2, -12.2), 0.95, 'black') for e in (-1, 1)]; [b.ball((e * 5.6, 8.4, -5), (1.3, 2.6, 2.6), 'spot') for e in (-1, 1)]; b.ball((0, 13.4, -2.6), (2.4, 1.2, 2), 'spot')
    for e in (-1, 1): b.g += 1; b.dot((e * 1.3, 0.8, 6), (e * 0.3, 0, 1), [(0, 0, 'f07050'), (0, 1, 'f07050'), (e, 0, 'f07050'), (e, 1, 'c04038'), (e, -2, 'f07050'), (3 * e, -1, 'f07050')], 3); b.rod((e * 1.5, -1.4, 6), (e * 2.4, -4.6 - rear, 8), 1.1, 0.9, 'spider'); b.rod((e * 2.4, -4.6 - rear, 8), (e * 1.2, -7.4 - rear, 7), 1, 0.25, 'bone')
    if rear > 0.3: b.ball((0, -3, 9.6), 2.6 * rear, 'green'); b.ball((0, -3, 10.8), 1.6 * rear, 'green2')
    for e in (-1, 1):
        for i in range(4):
            r.g += 10; a = 0.85 - i * 0.56; p = ph + (i % 2) * math.pi + (0 if e > 0 else math.pi); st, li = (math.sin(p) * 3, max(0, math.cos(p)) * 3) if walk else (0, 0); base = b.to((e * 3, 0, 4.4 - i * 1.8)); foot = np.array((e * math.cos(a) * 17.5, li + 0.4, 1 + math.sin(a) * 16 + st)); fr = rear if i == 0 else 0; foot = mix(foot, (e * 9, 24, 12), fr)
            knee = mix(base, foot, 0.5) + np.array((e * 0.6, 13 - fr * 6, 0)); r.rod(base, knee, 1.15, 0.95, 'spider'); r.ball(knee, 1.35, 'spot'); r.rod(knee, foot, 0.95, 0.35, 'spider')
    return r


KIND = {
    'goblin': gob('#86a350', arm='chop', tool=sickle, wear=rags('leather', 7, 3), vest='#7a5236', cloth='#7a5236', pads=lambda b, k, w, sh: b.ball((w, sh + 0.2, 0), (2.4, 1.7, 2.3), 'rust')),
    'goblin_bow': gob('#7fa05a', arm='bow', wear=rags('#6d7b45', 9, 4), cloth='#6d7b45', vest='#6d7b45', sleeve='#8a6a44', pads=both(cape('#6d7b45', 7, 7, 1), back_quiver), head=gob_cowl, bows=0.8),
    'goblin_spear': gob('#a3a04c', arm='throw', tool=spear, long=1, carry=(-0.05, 1, -0.2), wear=rags('#b8503f', 9, 4), cloth='#a3a04c', vest='#a3a04c', pads=both(javelins, beads), head=gob_plume),
    'goblin_bomb': gob('#86a350', wide=5.4, vest='#6f4a30', cloth='#6f4a30', sleeve='#c8b48a', arm='throw', tool=bomb, carry=(0, 1, 0.1), level=(0, 1, 0), wear=rags('#6f4a30', 8, 3, 1, 'gold'), pads=keg, head=gob_goggles, glove='#6f4a30', fist=1.4),
    'goblin_shaman': gob('#5f9a80', arm='staff', long=1, tool=lambda w: staff(w, 'green'), cloth='#6f4a80', vest='#6f4a80', sleeve='#6f4a80', wear=robe('#6f4a80', '#c99a48'), pads=beads, head=gob_skullcap, glow=spark('green', 'green2')),
    'orc': dict(ORC, arm='chop', tool=slab, wear=rags('leather', 8, 4), pads=bone_pad),
    'orc_axe': dict(ORC, skin='#8d8c54', arm='throw', tool=hatchet, carry=(-0.3, 0.9, 0.3), level=(0, 0.9, -0.4), wear=rags('fur', 9, 5), pads=fur_mantle, head=pelt_hood),
    'orc_chief': dict(ORC, skin='#5f8a86', S=1.3, hs=1.45, hip=9, torso=13, wide=8.6, hipw=4, leg=3, armr=2.8, arml=13.4, glove='iron', shin='iron', arm='club', tool=maul, wear=rags('red', 9, 5, 1, 'gold'), pads=war_plate, head=spike_crown),
    'skeleton': dict(SKE, arm='chop', tool=sword, wear=rags('#4f6a8c', 7, 5, 0.9, 'rust', 2.2), pads=round_shield, head=horned_helm),
    'skeleton_bow': dict(SKE, arm='bow', wear=rags('#5a4a48', 7, 4, 0.9, 'leather', 2), pads=both(cape('#8f3f3c', 7, 5, 0.9, 2), back_quiver), head=arrow_skull, eye='f07a50', bows=1.0),
    'lizard': dict(hs=1.1, hip=8, torso=12.6, wide=6.8, hipw=3.6, leg=2.5, knee=(2.2, 0.6, 2.4), arml=11.4, armr=2, fist=1.3, elbow=(2.6, -0.2, -2), skin='lizard', cloth='belly', vest='belly', pants='lizard', shin='lizard', shoe='lizard', neck=0.6, jut=3, lean=0.2, head=croc, stride=5, arm='throw', tool=trident, wear=rags('gold', 7, 4), pads=shell),
    'troll': dict(hs=1.5, S=1.4, hip=12.6, torso=15.6, wide=8.6, hipw=4, leg=2.7, knee=(2.4, 0.4, 2.8), arml=21, armr=2.5, fore=1.3, fist=1.5, elbow=(3.6, 0.4, -3), skin='troll', body=bog_body, neck=-0.4, jut=4, lean=0.16, head=bog_head, stride=6.4, arm='lift', tool=rock, wear=rags('leather', 9, 7), pants='troll', shin='troll', shoe='troll'),
    'golem': dict(hs=1.25, chunk=True, S=1.4, hip=11, torso=18, wide=10, hipw=4.6, leg=3.2, arml=20, armr=3.1, skin='stone', body=idol_body, neck=0.4, jut=1.6, lean=0.02, head=idol_head, stride=5, arm='lift'),
}
RIGS = {**{n: (lambda a, f, k=k: biped(k, a, f)) for n, k in KIND.items()}, 'spider': spider}
