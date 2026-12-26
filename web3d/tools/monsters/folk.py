"""Dáng của goblin, orc, bộ xương, thằn lằn, troll, golem, nhện: mỗi con một cỡ người, một cái đầu, một bộ đồ. Khung xương chung là biped() ở gen_monsters.py."""
import math
import numpy as np
from gen_monsters import Rig, aim, axe, biped, bomb, bow, cleaver, ease, hatchet, limb, mix, rock, rot, spark, spear, staff, sword

PI2 = 2 * math.pi
ring = lambda n, a=0: [a + i / n * PI2 for i in range(n)]


def rags(m, n=9, L=5, w=1.0, belt='leather', wild=1.6):
    """Khố rách, tua dài ngắn không đều."""
    def f(b, k):
        W = k['wide'] * w; b.ball((0, 0.5, 0), (W * 0.86, 1.2, W * 0.74), belt)
        for i, a in enumerate(ring(n)): x, z = math.sin(a) * W * 0.74, math.cos(a) * W * 0.6; b.g += 1; b.rod((x, 0, z), (x * 1.12, -L + (i * 5 % 3) * wild * 0.6, z * 1.14), 1.7, 0.9, m)
    return f
def cape(m, L, n=9, spread=1.1, ragged=1.5, hang=0.95):
    def f(b, k, w, sh):
        b.g += 1
        for i, x in enumerate(np.linspace(-1, 1, n)): b.g += i % 2; b.rod((x * w * 0.8, sh + 1 - abs(x), -k['wide'] * 0.72), (x * w * spread, sh - L + (i * 5 % 3) * ragged, -k['wide'] * hang - 1.6), 1.9, 1.7, m)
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


# ------------------------------------------------------------ goblin: còng, đầu bẹt to ngang, tai dơi, miệng rộng tới mang tai, tay dài quá gối
def gob_face(h, k, wide=6.6):
    s = k['skin']; h.ball((0, 3, 0), (wide, 3.9, 4.8), s); h.ball((0, 5, -0.6), (wide * 0.72, 3, 4.2), s); h.part2(); h.rod((0, 3.8, 4), (0, 3.4, 7.4), 1.35, 1.1, s); h.rod((0, 3.4, 7.4), (0, 0.8, 8.6), 1.1, 0.45, s)
    h.part2(); h.box((0, 0.9, 3.9), (wide * 0.66, 1, 1), 'mouth'); teeth(h, 1.9, 5.1, wide * 0.56, 5, 1.5); teeth(h, 0, 5.1, wide * 0.46, 4, 1.3, True); eyes(h, 3, 4.6, 3.6, 'eye', 1.1, 1.7)
    for e in (-1, 1): h.g += 1; h.rod((e * wide * 0.8, 4.4, -0.8), (e * (wide + 5), 9.6, -2.6), 2.5, 0.5, s); h.rod((e * wide * 0.8, 3.4, -0.8), (e * (wide + 4), 6.4, -2.2), 1.9, 0.5, s)
def gob_mohawk(h, k): gob_face(h, k); h.g += 1; [h.rod((0, 7, 2.6 - i * 1.7), (0, 11.6 - abs(i - 1.4), 1.4 - i * 2.3), 1.2, 0.4, 'red') for i in range(4)]
def gob_cowl(h, k):
    """Trùm mũ lá, mặt chìm trong bóng tối, chỉ thấy cặp mắt và cái mũi."""
    s = k['skin']; h.ball((0, 3, 0.4), (4.6, 4, 4.4), s); h.g += 1; h.rod((0, 3.4, 4), (0, 1.8, 7), 1.4, 0.8, s); eyes(h, 2.3, 3.9, 4, 'eye', 1.3, 1.7); h.g += 1; h.box((0, 0.3, 4.6), (2.2, 0.5, 0.5), 'mouth')
    h.g += 1; h.ball((0, 5, -2), (6.8, 6.4, 5.4), 'moss'); h.rod((0, 9.6, -2.6), (0, 10, -8.4), 3.6, 0.9, 'moss'); h.g += 1
    for a in np.linspace(-2.5, 2.5, 17): h.ball((math.sin(a) * 5.6, 4.4 + math.cos(a) * 5.4, 1.4 + math.cos(a) * 1.6), (1.7, 1.7, 1.5), 'moss')
    for e in (-1, 1): h.g += 1; h.rod((e * 6.4, 8.6, -1), (e * 9, 12.4, -2), 1.8, 0.5, 'leaf')
def tiki(h, k):
    """Mặt nạ gỗ cao che kín mặt, lông chim xoè trên đỉnh."""
    s = k['skin']; h.ball((0, 3.4, -0.6), (5, 4.4, 4.4), s); [h.rod((e * 4, 4.4, -1), (e * 11, 8, -2.6), 2, 0.5, s) for e in (-1, 1)]; h.g += 1
    h.box((0, 3.6, 4.4), (4.8, 6.6, 0.9), 'wood'); h.box((0, 11.2, 4.2), (3.4, 1.6, 0.8), 'wood'); h.g += 1
    for e in (-1, 1): h.box((e * 2.1, 5.4, 5.2), (1.4, 1, 0.5), 'black'); h.ball((e * 2.1, 5.4, 5.8), (0.6, 0.6, 0.4), 'eyeR'); h.box((e * 3.6, 2, 5.3), (0.6, 2.2, 0.4), 'red')
    h.box((0, 3, 5.4), (0.8, 2.2, 0.8), 'red'); h.box((0, -0.8, 5.3), (2.8, 1, 0.4), 'black'); teeth(h, 0.2, 5.8, 2.2, 4, 1.4); h.g += 1
    for i, x in enumerate((-4, -2, 0, 2, 4)): h.rod((x * 0.8, 11, 3), (x * 1.9, 18 - abs(x) * 0.7, 1.4), 1.15, 0.8, ('red', 'gold', 'blue', 'gold', 'red')[i])
def bomb_face(h, k):
    """Mặt nạ da có vòi thở và kính tròn."""
    h.ball((0, 3.6, 0), (5.6, 4.8, 5), 'leather'); [h.rod((e * 4.8, 4, -0.8), (e * 11, 7.4, -2.6), 2, 0.5, k['skin']) for e in (-1, 1)]; h.g += 1; h.rod((0, 1.6, 4), (0, -0.4, 8.4), 2.1, 2.3, 'iron'); h.ball((0, -0.6, 9), (1.7, 1.7, 0.8), 'black')
    for e in (-1, 1): h.g += 1; h.ball((e * 2.7, 4.6, 4.2), (2.3, 2.3, 1.1), 'gold'); h.ball((e * 2.7, 4.6, 5.1), (1.5, 1.5, 0.7), 'eyeB')
    h.g += 1; h.ball((0, 7.4, -0.6), (5.2, 1.4, 4.6), 'dark')
def antler_mask(h, k):
    """Sọ hươu với cặp gạc lớn."""
    s = k['skin']; h.ball((0, 3, -0.8), (4.8, 4, 4), s); [h.rod((e * 4, 3, -1), (e * 9.6, 4.6, -3), 1.8, 0.4, s) for e in (-1, 1)]; h.g += 1; h.ball((0, 5.4, 1), (4.4, 3.9, 4), 'bone'); h.rod((0, 4.2, 3), (0, 0, 8), 2.8, 1.5, 'bone'); h.g += 1; [h.ball((e * 2.4, 5, 4.2), (1.3, 1.2, 0.9), 'black') or h.ball((e * 2.4, 5, 4.9), 0.7, 'green') for e in (-1, 1)]; h.ball((0, 0.2, 9), (0.9, 0.6, 0.6), 'black')
    for e in (-1, 1): h.g += 1; h.rod((e * 2.4, 8.4, 0), (e * 7.4, 13, -1.6), 1.2, 1, 'wood'); h.rod((e * 7.4, 13, -1.6), (e * 8.4, 20, -1), 1, 0.4, 'wood'); h.rod((e * 6, 11.8, -1.2), (e * 5, 17, 0.6), 0.9, 0.35, 'wood'); h.rod((e * 7.8, 15.4, -1.4), (e * 11.4, 17.6, -1), 0.85, 0.35, 'wood')
def sickle(w): w.rod((0, -3, 0), (0, 5, 0), 0.85, 0.85, 'wood'); w.part2(); P = [(0, 5, 0), (0.6, 8.6, 0), (3, 11.4, 0), (6.4, 12, 0), (9, 10, 0)]; [w.bar(a, b, 1.35 - i * 0.22, 0.5, 'iron') for i, (a, b) in enumerate(zip(P, P[1:]))]
def keg(b, k, w, sh): b.rod((-5, sh - 1.5, -k['wide'] - 2.6), (5, sh - 1.5, -k['wide'] - 2.6), 4.3, 4.3, 'wood'); b.g += 1; [b.rod((x - 0.5, sh - 1.5, -k['wide'] - 2.6), (x + 0.5, sh - 1.5, -k['wide'] - 2.6), 4.8, 4.8, 'iron') for x in (-3.4, 3.4)]; b.g += 1; b.rod((0, sh + 2.6, -k['wide'] - 2.6), (1, sh + 6.4, -k['wide'] - 3), 0.7, 0.6, 'gut'); b.ball((1.1, sh + 7, -k['wide'] - 3), 1.3, 'fire')
def back_quiver(b, k, w, sh): b.rod((3, sh - 6, -k['wide'] * 0.8), (-3.4, sh + 2.6, -k['wide'] - 0.6), 1.9, 2.3, 'leather'); b.part2(); [b.rod((-3.4 + d, sh + 2.6, -k['wide'] - 0.6), (-5.2 + d * 1.4, sh + 7, -k['wide'] - 0.8), 0.6, 0.85, 'red') for d in (-1, 0.4, 1.8)]
def javelins(b, k, w, sh): [b.rod((x, sh - 9, -k['wide'] * 0.9), (x * 2.4, sh + 11, -k['wide'] - 1.4), 0.7, 0.7, 'wood') or b.rod((x * 2.4, sh + 11, -k['wide'] - 1.4), (x * 2.8, sh + 15, -k['wide'] - 1.4), 1.3, 0.35, 'iron') for x in (-2.6, 0.4, 3)]
def plumes(b, k, w, sh): [setattr(b, 'g', b.g + 1) or b.rod((math.sin(a) * w * 0.95, sh + 0.6, math.cos(a) * w * 0.8), (math.sin(a) * w * 1.8, sh - 5.6 - i % 2, math.cos(a) * w * 1.35 - 0.6), 1.7, 0.7, ('plume', 'night', 'feather')[i % 3]) for i, a in enumerate(ring(11, 0.28))]
GOB = dict(hs=1.08, hip=6.8, torso=8, wide=4.9, hipw=3, leg=2.4, knee=(2, 0.4, 2), arml=9.4, armr=2, fore=1, fist=1.15, elbow=(2.6, 0.2, -2), skin='goblin', cloth='goblin', vest='goblin', pants='goblin', shin='goblin', shoe='goblin', neck=0, jut=3.4, lean=0.3, head=gob_mohawk, stride=5)
gob = lambda c, **k: dict(GOB, **{n: c for n in ('skin', 'pants', 'shin', 'shoe', 'cloth', 'vest')}, **k)


# ------------------------------------------------------------ orc: vai rộng như cái khiên, đầu nhỏ thụt giữa hai vai, hàm dưới chìa nanh
def orc_face(h, k):
    s = k['skin']; h.ball((0, 4.4, -0.6), (3.9, 3.9, 4), s); h.ball((0, 0.8, 1.6), (4.7, 2.7, 3.9), s); h.part2(); h.ball((0, 5, 2.6), (3.7, 1, 1.5), s); eyes(h, 1.9, 3.7, 3.2, 'eyeR', 1, 1.2); h.ball((0, 3, 4), (1.3, 0.9, 0.9), s)
    h.part2(); h.box((0, 1.7, 4.9), (3, 0.55, 0.5), 'mouth')
    for e in (-1, 1): h.g += 1; h.rod((e * 2.6, 1.4, 5), (e * 4, 5.8, 5.6), 1.05, 0.35, 'bone'); h.g += 1; h.rod((e * 3.6, 4.4, -0.8), (e * 7, 5.6, -2.4), 1.3, 0.4, s)
def orc_paint(h, k): orc_face(h, k); h.g += 1; h.box((0, 5.6, 2.9), (0.7, 2.6, 0.9), 'red'); h.g += 1; [h.rod((x, 8, -1), (x * 1.5, 7 - abs(x) * 0.3, -6), 1.1, 0.7, 'dark') for x in (-2, 0, 2)]; h.rod((0, 7, -6), (0, -1, -7.4), 1.6, 0.6, 'dark')
def pelt_hood(h, k):
    """Đội da đầu sói, hàm trên trùm xuống trán."""
    orc_face(h, k); h.g += 1; h.ball((0, 7, -0.8), (4.9, 3, 4.9), 'wolf'); h.rod((0, 7.6, 2), (0, 7, 7.6), 2.9, 1.8, 'wolf'); h.ball((0, 7.8, 9), 0.95, 'black'); h.g += 1
    for e in (-1, 1): h.rod((e * 3, 9, -1), (e * 4.6, 13.6, -2), 1.7, 0.4, 'wolf'); h.ball((e * 2.1, 9.2, 3), (0.8, 0.6, 0.8), 'black'); h.rod((e * 1.6, 5.8, 7), (e * 1.7, 3.8, 7.2), 0.6, 0.25, 'white'); h.g += 1; h.rod((e * 4.2, 6, -1.6), (e * 5, -2, -1.4), 2, 1.1, 'wolf')
def spike_crown(h, k):
    orc_face(h, k); h.g += 1; h.ball((0, 5.8, -0.6), (4.5, 3.7, 4.6), 'dark'); h.box((0, 4.6, 3.9), (0.7, 2.4, 0.7), 'iron'); h.g += 1; h.ball((0, 5.8, -0.6), (5, 1.1, 5.1), 'gold')
    for a in ring(7): h.g += 1; h.rod((math.sin(a) * 4.4, 6.4, math.cos(a) * 4.5 - 0.6), (math.sin(a) * 6.4, 12.4, math.cos(a) * 6.4 - 0.6), 1.15, 0.3, 'iron')
def slab(w):
    """Đao bản lớn mẻ lưỡi."""
    w.rod((0, -4, 0), (0, 4, 0), 1, 1, 'leather'); w.part2(); w.bar((0, 4, 0), (0.6, 16, 0), 2.5, 0.7, 'iron'); w.bar((2.4, 5, 0), (3.2, 15.4, 0), 0.8, 0.45, 'plume'); w.rod((0.4, 15.6, 0), (3.4, 19.4, 0), 2, 0.5, 'iron')
def maul(w): w.rod((0, -8, 0), (0, 14, 0), 1.15, 1.15, 'wood'); w.part2(); w.box((0, 15.6, 0), (6.6, 3.7, 3.7), 'stone'); w.g += 1; [w.box((x, 15.6, 0), (0.9, 4.1, 4.1), 'iron') for x in (-4.6, 4.6)]
def orc_chest(b, k):
    w, t, s = k['wide'], k['torso'], k['skin']; b.ball((0, t * 0.2, 0), (w * 0.62, t * 0.34, w * 0.52), s); b.g += 1; b.ball((0, t * 0.72, -0.6), (w * 1.08, t * 0.36, w * 0.66), s); b.g += 1; [b.ball((e * w * 0.42, t * 0.68, w * 0.34), (w * 0.44, t * 0.2, w * 0.3), s) for e in (-1, 1)]
def bone_pad(b, k, w, sh): b.g += 1; b.ball((-w, sh + 1.4, 0), (4.4, 3.2, 4), 'bone'); b.part2(); [b.ball((-w - 1.8, sh + 1.6, z), (1.2, 1.2, 1), 'black') for z in (1.8, -1.2)]; b.g += 1; [b.rod((-w - 1 + x, sh + 3.4, 0), (-w - 3 + x * 2, sh + 8, -0.6), 1, 0.3, 'bone') for x in (0, 2)]; b.g += 1; [b.ball((math.sin(a) * w * 0.7, sh * 0.96 - abs(math.cos(a)) * 3 + 1, math.cos(a) * w * 0.6), 1, 'bone') for a in (-1.1, -0.65, -0.2, 0.2, 0.65, 1.1)]
def fur_mantle(b, k, w, sh): b.g += 1; [b.ball((math.sin(a) * w * 1.02, sh + 1.4, math.cos(a) * w * 0.62 - 0.6), (3, 2.3, 2.7), 'wolf') for a in ring(11)]; cape('wolf', 13, 7, 0.8)(b, k, w, sh)
def war_plate(b, k, w, sh):
    cape('red', sh + 8, 11, 1.1, 1.8)(b, k, w, sh); b.g += 1; b.ball((0, sh * 0.72, w * 0.2), (w * 0.86, sh * 0.34, w * 0.6), 'dark'); b.g += 1; b.ball((0, sh * 0.74, w * 0.78), (2.6, 2.8, 1), 'bone'); [b.ball((e * 1, sh * 0.76, w * 0.78 + 0.9), 0.75, 'black') for e in (-1, 1)]
    for e in (-1, 1): b.g += 1; b.ball((e * w * 1.1, sh - 0.4, 0), (4.6, 3.4, 4.6), 'iron'); b.g += 1; b.ball((e * w * 1.12, sh - 1.6, 0), (5, 1, 5), 'gold'); [b.rod((e * (w + x), sh + 2, z), (e * (w + x * 2.1), sh + 6.4, z * 1.5), 1.3, 0.3, 'bone') for x, z in ((1, 1.6), (2.6, -1.6))]
ORC = dict(hs=1.42, S=1.3, hip=10, torso=15, wide=9, hipw=3.6, leg=2.7, knee=(1.8, 0.4, 2.2), arml=14.4, armr=2.7, fore=1.15, fist=1.25, elbow=(3.2, -0.4, -1.8), skin='orc', body=orc_chest, pants='dark', shin='fur', shoe='dark', neck=-1.4, jut=5.2, lean=0.3, head=orc_paint, stride=5.8)


# ------------------------------------------------------------ bộ xương: cao gầy, sọ nhỏ, lồng ngực hở, áo choàng rách
def skull(h, k):
    h.ball((0, 4.4, -0.8), (4.3, 4.2, 4.6), 'bone'); h.ball((0, 1.8, 1.6), (3, 2, 2.8), 'bone'); h.part2(); eyes(h, 1.8, 3.6, 3, k.get('eye', 'cold'), 0.7, 1.5); h.ball((0, 1.9, 4.1), (0.6, 0.9, 0.5), 'black'); h.g += 1; h.box((0, -1.6, 1.8), (2.5, 0.9, 2.3), 'bone'); teeth(h, 0.4, 4, 1.8, 4, 1.2, m='bone')
def horned_helm(h, k): skull(h, k); h.g += 1; h.ball((0, 6.2, -1), (4.9, 3.3, 5), 'rust'); h.box((0, 4.4, 3.8), (0.7, 2, 0.6), 'rust'); h.g += 1; h.ball((0, 5.2, -0.9), (5.3, 0.9, 5.4), 'iron'); [setattr(h, 'g', h.g + 1) or h.rod((e * 4.4, 6.4, -1), (e * 8.6, 8, -1), 1.6, 1.1, 'bone') or h.rod((e * 8.6, 8, -1), (e * 9.4, 13.4, 0.4), 1.1, 0.35, 'bone') for e in (-1, 1)]
def arrow_skull(h, k): skull(h, k); h.g += 1; h.rod((-1.6, 7, 1), (-6, 14, 3), 0.65, 0.65, 'wood'); h.rod((-6, 14, 3), (-7.4, 16.4, 3.6), 1.4, 1.2, 'red'); h.g += 1; [h.ball((math.sin(a) * 4.5, 5.4, math.cos(a) * 4.7 - 0.8), (1.2, 0.95, 1.2), 'red') for a in ring(16)]; h.rod((3.4, 5.4, -4.4), (6, 1.4, -8.4), 1.2, 0.5, 'red')
def ribs(b, k):
    w, t = k['wide'], k['torso']; b.rod((0, -0.6, -1.2), (0, t * 1.04, -1.4), 1.05, 1.15, 'bone'); b.ball((0, 0, -0.2), (w * 0.72, 1.7, w * 0.44), 'bone'); b.g += 1; b.ball((0, t * 0.7, -0.4), (w * 0.52, t * 0.24, w * 0.34), 'black')
    for i in range(4):
        y = t * (0.46 + i * 0.15); q = w * (0.66 + i * 0.12); b.g += 1
        for a in np.linspace(0.4, PI2 - 0.4, 24): b.ball((math.sin(a) * q, y - (math.cos(a) + 1) * 0.7, math.cos(a) * q * 0.62 - 0.4), 0.62, 'bone')
    b.g += 1; b.rod((-w * 1.05, t * 0.94, -0.4), (w * 1.05, t * 0.94, -0.4), 0.95, 0.95, 'bone')
def round_shield(b, k, w, sh): cape('blue', sh + 5, 7, 0.95, 2.4)(b, k, w, sh); b.g += 1; c = np.array((w + 2.4, sh * 0.34, 4)); R = aim((0.55, 0, 1)); b.ball(c, (5.4, 1, 5.4), 'wood', R); b.g += 1; [b.ball(c + R @ np.array((math.sin(a) * 5.2, 0.2, math.cos(a) * 5.2)), 0.95, 'rust') for a in ring(18)]; b.g += 1; b.ball(c + R @ np.array((0, 1, 0)), 1.9, 'iron')
SKE = dict(hs=1.15, hip=12.4, torso=11.6, wide=5, hipw=2, leg=1.05, knee=(0.7, 0.4, 1.6), arml=12.6, armr=0.95, elbow=(2.2, -0.6, -1.8), skin='bone', body=ribs, neck=2, jut=1.8, lean=0.2, shoe='bone', stride=5.6)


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
    h.box((0, 5.4, 0), (4.2, 6, 3.9), 'stone'); h.g += 1; h.box((0, 8.4, 1.4), (4.7, 1.2, 3.7), 'stone'); h.box((0, 4.6, 4.6), (1.1, 3, 1.1), 'stone'); h.box((0, 0.8, 4), (2.6, 0.7, 0.6), 'black'); [h.box((e * 2.5, 6, 4), (1.3, 0.8, 0.5), 'rune') for e in (-1, 1)]; h.g += 1; [h.box((e * 4.9, 5, -0.4), (0.9, 3.4, 1.8), 'stone') for e in (-1, 1)]; h.g += 1; h.ball((1.4, 11.4, -0.6), (3.4, 1.1, 3), 'moss')
def idol_body(b, k):
    w, t = k['wide'], k['torso']; b.box((0, t * 0.12, 0), (w * 0.52, t * 0.2, w * 0.5), 'stone'); b.g += 1; b.box((0, t * 0.62, -0.4), (w * 0.98, t * 0.36, w * 0.74), 'stone'); b.g += 1; b.box((0, t * 0.94, -0.4), (w * 1.1, t * 0.07, w * 0.82), 'stone')
    z = w * 0.74 - 0.2; b.g += 1; [b.box((x * w, t * y, z), (hx, hy, 0.5), 'rune') for x, y, hx, hy in ((0, 0.62, 0.7, 4.2), (-0.24, 0.8, 2, 0.7), (0.24, 0.8, 2, 0.7), (-0.46, 0.68, 0.7, 2), (0.46, 0.68, 0.7, 2), (0, 0.42, 2.8, 0.7))]; b.g += 1; b.ball((-w * 0.6, t * 1.02, 0), (w * 0.42, 1.3, w * 0.5), 'moss'); [b.rod((-w * 0.8 + i * 1.6, t, w * 0.7), (-w * 0.8 + i * 1.7, t * (0.5 + 0.1 * (i % 3)), w * 0.8), 0.9, 0.5, 'moss') for i in range(4)]


def spider(anim, f):
    """Chân cao lêu nghêu, bụng tròn dựng đứng có hình đầu lâu."""
    r = Rig(); ph = f / 12 * PI2; walk, hit = anim == 'đi', anim == 'đánh'; up = min(1, f / 6) if hit else 0; go = max(0, (f - 6) / 5) if hit else 0; rear = ease(up) * (1 - ease(min(1, go * 2.2)))
    b = r.sub((0, 12 + math.sin(ph * (2 if walk else 1)) * 0.6, 0), rot('x', -0.3 * rear + 0.2 * (go > 0) * (1 - go))); b.g = 1; b.ball((0, 0, 2.6), (4, 3.2, 4.4), 'spider'); b.g = 2; b.ball((0, 7.4, -5.6), (6.6, 7.6, 6.2), 'spider'); b.g = 3
    b.ball((0, 9.4, -11.2), (3.1, 2.9, 1.2), 'bone'); b.box((0, 6.2, -11.2), (1.7, 1.3, 0.9), 'bone'); [b.ball((e * 1.3, 9.2, -12.2), 0.95, 'black') for e in (-1, 1)]; [b.ball((e * 5.6, 8.4, -5), (1.3, 2.6, 2.6), 'spot') for e in (-1, 1)]; b.ball((0, 13.4, -2.6), (2.4, 1.2, 2), 'spot')
    for e in (-1, 1): b.g += 1; [b.ball((e * x, y, z), q, 'eyeR') for x, y, z, q in ((1.1, 1.4, 6.6, 1), (2.6, 2, 5.4, 0.8), (1, 3, 5.4, 0.6))]; b.rod((e * 1.5, -1.4, 6), (e * 2.4, -4.6 - rear, 8), 1.1, 0.9, 'spider'); b.rod((e * 2.4, -4.6 - rear, 8), (e * 1.2, -7.4 - rear, 7), 1, 0.25, 'bone')
    if rear > 0.3: b.ball((0, -3, 9.6), 2.6 * rear, 'green'); b.ball((0, -3, 10.8), 1.6 * rear, 'green2')
    for e in (-1, 1):
        for i in range(4):
            r.g += 10; a = 0.85 - i * 0.56; p = ph + (i % 2) * math.pi + (0 if e > 0 else math.pi); st, li = (math.sin(p) * 3, max(0, math.cos(p)) * 3) if walk else (0, 0); base = b.to((e * 3, 0, 4.4 - i * 1.8)); foot = np.array((e * math.cos(a) * 17.5, li + 0.4, 1 + math.sin(a) * 16 + st)); fr = rear if i == 0 else 0; foot = mix(foot, (e * 9, 24, 12), fr)
            knee = mix(base, foot, 0.5) + np.array((e * 0.6, 13 - fr * 6, 0)); r.rod(base, knee, 1.15, 0.95, 'spider'); r.ball(knee, 1.35, 'spot'); r.rod(knee, foot, 0.95, 0.35, 'spider')
    return r


KIND = {
    'goblin': gob('goblin', arm='chop', tool=sickle, wear=rags('leather', 7, 4), pads=both(spine('bone', 3, 2.6), lambda b, k, w, sh: b.ball((-w, sh + 0.4, 0), (2.4, 1.7, 2.3), 'rust'))),
    'goblin_bow': gob('goblin3', arm='bow', wear=rags('moss', 9, 5), pads=both(cape('moss', 9, 7, 1), back_quiver), head=gob_cowl, bows=0.85),
    'goblin_spear': gob('goblin2', arm='throw', tool=spear, wear=rags('red', 9, 5), pads=javelins, head=tiki, hip=8, torso=9),
    'goblin_bomb': dict(gob('goblin'), wide=6.4, torso=8.6, lean=0.26, jut=3, neck=0.6, vest='leather', cloth='leather', arm='throw', tool=bomb, carry=(0, 1, 0.1), level=(0, 1, 0), wear=rags('dark', 8, 3, 1, 'gold'), pads=keg, head=bomb_face, glove='leather', fist=1.7),
    'goblin_shaman': dict(gob('goblin3'), hip=8, torso=9.4, lean=0.4, arm='staff', tool=lambda w: staff(w, 'green'), wear=rags('purple', 11, 7), pads=plumes, head=antler_mask, glow=spark('green', 'green2')),
    'orc': dict(ORC, arm='chop', tool=slab, wear=rags('leather', 8, 6), pads=bone_pad),
    'orc_axe': dict(ORC, skin='orc2', torso=14, wide=8.2, arm='throw', tool=hatchet, carry=(0.05, 0.6, 0.8), level=(0, 0.9, -0.4), wear=rags('fur', 9, 7), pads=fur_mantle, head=pelt_hood),
    'orc_chief': dict(ORC, skin='orc3', S=1.45, hs=1.45, neck=0.6, hip=11, torso=15, wide=10, hipw=4.2, leg=3.2, armr=3.1, arml=16, glove='iron', shin='iron', arm='club', tool=maul, wear=rags('red', 9, 8, 1, 'gold'), pads=war_plate, head=spike_crown),
    'skeleton': dict(SKE, arm='chop', tool=sword, wear=rags('blue', 7, 7, 0.9, 'rust', 2.6), pads=round_shield, head=horned_helm),
    'skeleton_bow': dict(SKE, arm='bow', wear=rags('dark', 7, 6, 0.9, 'leather', 2.4), pads=both(cape('red', 9, 5, 0.7, 2.4), back_quiver), head=arrow_skull, eye='eyeR', bows=1.1),
    'lizard': dict(hs=1.1, hip=8, torso=12.6, wide=6.8, hipw=3.6, leg=2.5, knee=(2.2, 0.6, 2.4), arml=11.4, armr=2, fist=1.3, elbow=(2.6, -0.2, -2), skin='lizard', cloth='belly', vest='belly', pants='lizard', shin='lizard', shoe='lizard', neck=0.4, jut=4.6, lean=0.4, head=croc, stride=5, arm='throw', tool=trident, wear=rags('gold', 7, 4), pads=shell),
    'troll': dict(hs=1.5, S=1.4, hip=12.6, torso=15.6, wide=8.6, hipw=4, leg=2.7, knee=(2.4, 0.4, 2.8), arml=21, armr=2.5, fore=1.3, fist=1.5, elbow=(3.6, 0.4, -3), skin='troll', body=bog_body, neck=-0.6, jut=6, lean=0.32, head=bog_head, stride=6.4, arm='lift', tool=rock, wear=rags('leather', 9, 7), pants='troll', shin='troll', shoe='troll'),
    'golem': dict(hs=1.25, chunk=True, S=1.4, hip=11, torso=18, wide=10, hipw=4.6, leg=3.2, arml=20, armr=3.1, skin='stone', body=idol_body, neck=0.4, jut=1.6, lean=0.02, head=idol_head, stride=5, arm='lift'),
}
RIGS = {**{n: (lambda a, f, k=k: biped(k, a, f)) for n, k in KIND.items()}, 'spider': spider}
