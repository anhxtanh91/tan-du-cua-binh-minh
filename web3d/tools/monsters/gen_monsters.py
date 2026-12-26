"""Vẽ tờ hình quái (goblin, orc, xương, thằn lằn, nhện, troll, golem; dáng từng con ở folk.py, thú, quái bay và quái phép ở beasts.py) vào public/assets/anim8.

Mỗi con là một con rối 3D ghép từ khối bầu dục, ống và hộp, chiếu thẳng xuống lưới 80 x 80, tô theo bảng năm sắc độ
rồi viền tối, nên tám hướng và mọi khung hình khớp nhau. Phong cách pixel tay phẳng: ít màu, mảng màu tách bậc, viền mảnh lấy màu sẫm của chính bộ phận đó.
Tờ hình: 12 cột x 24 hàng; hàng 0-7 đứng, 8-15 đi, 16-23 ra đòn (cột 0-6 lấy đà, 7-11 tung đòn). Hướng: 0 nhìn xuống, 2 sang trái, 4 nhìn lên, 6 sang phải.
Chạy: python3 tools/monsters/gen_monsters.py [tên ...]     cần numpy, Pillow
"""
import math, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image

N, FOOT = 80, 74              # cỡ ô, hàng điểm ảnh của bàn chân
OUT = os.path.join(os.path.dirname(__file__), '../../public/assets/anim8')
hexes = lambda s: [tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) for h in s.split()]
# Phong cách người dùng chọn 2026-12-27: phẳng như pixel tay, mảng màu tách bậc, viền mảnh không đen tuyền, màu dịu.
def vivid(c, s=1.6, dim=0.98):
    """Đẩy độ rực của màu lên s lần."""
    y = (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]); return tuple(max(0, min(255, (y + (v - y) * s) * dim)) for v in c)
# bảng năm sắc độ, từ tối tới sáng; mute() hạ độ sáng cho hợp ánh sáng trong game
def mute(c, dim=0.8): return tuple(v * dim for v in c)
def soft(c):
    """Bớt gắt: màu nhạt đi một phần năm, tối nâng lên, sáng hạ xuống."""
    y = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; return tuple(20 + 0.8 * (y + (v - y) * 0.8) for v in c)


RAMP = {k: np.array([soft(h) for h in hexes(v)], np.float32) for k, v in {
    'goblin': '10180c 2b4420 52803a 8cbc48 c0e078', 'goblin2': '1a1a0a 454720 7c7c30 b4ac44 dcd67c', 'goblin3': '0a1a18 1c443c 34786a 5cb094 a0e0c0',
    'orc': '0e180e 26401f 47703a 79a350 b2d080', 'orc2': '1c180c 4a4024 7c6c38 b09c54 d8cc8c', 'orc3': '0c161e 223c50 3e6880 6c9cac acd0d4',
    'troll': '12141c 303a4a 546678 86a0a8 c0d4cc', 'lizard': '0a1816 1c4440 30746a 58a88c a4d8a8', 'belly': '2a1a10 644626 a07c42 d4b26c f2dca4',
    'spider': '0c0a12 261e30 463850 746080 b09cb4', 'spot': '2c0c10 6c1c1c ac3424 dc6438 f4a868',
    'leather': '160a08 3c2014 6e3a22 a86640 d8a074', 'dark': '0c0a10 261f28 463a44 6e5e64 a08e88', 'red': '1c080c 541420 942430 cc4840 ec8c6c', 'blue': '0c1020 22345c 3c5c94 6c94c0 b0d0e0',
    'purple': '140a20 3a2054 643c88 9868b8 ccA4dc', 'iron': '101018 383c4c 6c7484 a8b0b8 ecf0ec', 'rust': '180c0c 48281e 7c4a32 b07c54 dcb48c', 'gold': '2a1408 744410 b87c20 e8b840 fcec94',
    'bone': '2a1e1c 786454 b8a484 e0d4b0 fcf8e0', 'wood': '180c08 44260e 784820 ac743c d8a86c', 'fur': '18100c 443224 74583a a88a5c d8c08c', 'stone': '14141a 404048 706e74 a09c98 d4d0c4', 'moss': '10160a 2e4018 566c28 88983c c0c870', 'gut': '40342c 8c7c64 c4b494 e8dcc0 fcf8e8',
    'boar': '160c0a 40261c 704832 a47850 d4ac80', 'wolf': '101218 303846 586474 8c98a0 ccd4d0', 'bat': '100a18 30204a 543c78 8464a4 bca0d0', 'web': '1c0818 4c1838 842c50 bc5470 e494a0', 'feather': '1a100c 4c3020 845a34 bc8c54 e8c890', 'plume': '101420 343e54 606e84 98a4b0 dce0dc',
    'cap': '200820 58184c 983070 d05c8c f4a4b8', 'stem': '30241c 7c6850 b8a47c e4d4a8 fcf4d8', 'bark': '140c0a 38261c 64462e 94704a c8a878', 'leaf': '0c180c 224820 408030 78b444 bce07c', 'bull': '180a08 4c2014 84402a b8704a e4ac80', 'imp': '20060a 641018 b0281e e85c30 fca85c',
    'ice': '0c1c3c 205084 3c8cc0 7cccec d8f8fc', 'scorp': '180a08 50200e 904418 cc7c30 f4bc68', 'chitin': '10080c 38181c 682c28 9c5040 d48c68', 'flesh': '28081c 701c40 b43c60 e87888 fcc0b8', 'night': '08060e 1e1a2c 38304c 5c5274 9488a8',
}.items()}
# vân bề mặt: (kiểu, độ gắt)
FLAT = {'eye': (206, 160, 74), 'eyeR': (196, 86, 58), 'eyeB': (150, 200, 206), 'black': (30, 20, 24), 'mouth': (70, 34, 34), 'fire': (232, 150, 70), 'fire2': (250, 222, 160), 'green': (138, 186, 104), 'green2': (214, 232, 176), 'white': (222, 208, 178), 'rune': (232, 176, 96), 'rune2': (252, 226, 164), 'soul': (164, 112, 204), 'soul2': (226, 200, 244), 'cold': (168, 224, 238)}
FLAT = {k: vivid(v, 1.6, 1) for k, v in FLAT.items()}
MATS = [*RAMP, *FLAT]; TINT = np.array([*RAMP.values(), *([v] * 5 for v in FLAT.values())], np.float32)
SS = 3                       # vẽ lớn gấp ba rồi thu nhỏ, sau đó ép mỗi điểm ảnh về một màu trong bảng PAL cho sắc cạnh
NS = N * SS
YY, XX = np.mgrid[0:NS, 0:NS]


def rot(ax, a):
    c, s = math.cos(a), math.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax])


def aim(d):
    """Ma trận quay trục y về hướng d."""
    y = np.array(d, float); y /= np.linalg.norm(y) or 1
    h = np.array([0, 0, 1.0]) if abs(y[2]) < 0.9 else np.array([1.0, 0, 0])
    x = np.cross(y, h); x /= np.linalg.norm(x)
    return np.stack([x, y, np.cross(x, y)], 1)


class Rig:
    """Gom các khối của một khung hình; at(...) đặt khung toạ độ con."""
    def __init__(self): self.items = []; self.M = np.eye(3); self.o = np.zeros(3); self.g = 0
    def part(self): self.g += 1
    def to(self, p): return self.o + self.M @ np.array(p, float)
    def ball(self, p, r, m, R=None, off=0, rod=False):
        r = np.array(r if np.ndim(r) else (r, r, r), float); self.items.append(('e', self.to(p), self.M @ (np.eye(3) if R is None else R) * r, m, self.g, r, off, rod))
    def box(self, p, h, m, R=None): self.items.append(('b', self.to(p), self.M @ (np.eye(3) if R is None else R) * np.array(h, float), m, self.g, np.array(h, float), 0, False))
    def rod(self, a, b, r0, r1, m):
        a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); n = max(2, int(L / max(0.5, min(r0, r1) * 0.45)) + 1); R = aim(b - a)
        for i in range(n): t = i / (n - 1); self.ball(a + (b - a) * t, r0 + (r1 - r0) * t, m, R, L * t, True)
    def bar(self, a, b, w, d, m):
        """Thanh dẹt từ a tới b."""
        a, b = np.array(a, float), np.array(b, float); self.box((a + b) / 2, (w, np.linalg.norm(b - a) / 2, d), m, aim(b - a))
    def sub(self, p, R):
        s = Rig.__new__(Rig); s.items = self.items; s.M = self.M @ R; s.o = self.to(p); s.g = self.g; s.up = self
        return s


def shift(a, dy, dx, fill):
    """Mảng a nhìn từ điểm bên cạnh: giá trị tại (y + dy, x + dx)."""
    o = np.full_like(a, fill); H, W = a.shape[:2]; o[max(0, -dy):H - max(0, dy), max(0, -dx):W - max(0, dx)] = a[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)]; return o


def draw(rig, yaw, size=1.0, tilt=0.14):
    """Vẽ phẳng như pixel tay: các khối 3D chỉ dùng để lấy hình bóng của từng bộ phận. Mỗi bộ phận một màu nền, mép trên trái một nét sáng, mép dưới phải một mảng tối, giữa hai bộ phận có nét."""
    V = rot('x', tilt) @ rot('y', yaw) * size
    dep = np.full((NS, NS), -1e9, np.float32); grp = np.zeros((NS, NS), int); mat = np.zeros((NS, NS), int)
    for kind, c, A, m, g, r, off, rod in rig.items:
        c = V @ c; A = V @ A; ext = (np.linalg.norm(A, axis=1) if kind == 'e' else np.abs(A).sum(1)) * SS
        cx, cy = NS / 2 + c[0] * SS, (FOOT - c[1]) * SS
        x0, x1, y0, y1 = max(0, int(cx - ext[0] - 1)), min(NS, int(cx + ext[0] + 2)), max(0, int(cy - ext[1] - 1)), min(NS, int(cy + ext[1] + 2))
        if x0 >= x1 or y0 >= y1: continue
        sl = np.s_[y0:y1, x0:x1]
        if c[2] + np.abs(A[2]).sum() < dep[sl].min(): continue
        try: I = np.linalg.inv(A)
        except np.linalg.LinAlgError: continue
        px = (XX[sl] + 0.5 - cx) / SS; py = (cy - (YY[sl] + 0.5)) / SS
        q = I[:, 0, None, None] * px + I[:, 1, None, None] * py; k = I[:, 2]
        if kind == 'e':
            a = k @ k; b = np.tensordot(k, q, 1); cc = (q * q).sum(0) - 1; D = b * b - a * cc; hit = D >= 0; z = (-b + np.sqrt(np.maximum(D, 0))) / a
        else:
            with np.errstate(divide='ignore', invalid='ignore'):
                kk = np.where(np.abs(k) < 1e-9, 1e-9, k)[:, None, None]; t1, t2 = (-1 - q) / kk, (1 - q) / kk
            hi, lo = np.maximum(t1, t2), np.minimum(t1, t2); z = hi.min(0); hit = z >= lo.max(0)
        dz = z + c[2]; win = hit & (dz > dep[sl])
        dep[sl][win] = dz[win]; grp[sl][win] = g; mat[sl][win] = MATS.index(m)
    # thu về lưới 64: mỗi điểm lấy bộ phận nằm trước nhất
    tiles = lambda a: a.reshape(N, SS, N, SS).transpose(0, 2, 1, 3).reshape(N, N, -1)
    td = tiles(dep); full = (td > -1e8).sum(-1) >= 4; i = td.argmax(-1)[..., None]
    dep, grp, mat = td.max(-1), np.take_along_axis(tiles(grp), i, 2)[..., 0], np.take_along_axis(tiles(mat), i, 2)[..., 0]; dep[~full] = -1e9
    # nét sẫm giữa hai bộ phận: nằm bên phần ở sau, màu sẫm của chính nó
    seam = np.zeros((N, N), bool); flat = mat >= len(RAMP)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)): seam |= (shift(grp, dy, dx, 0) != grp) & (shift(dep, dy, dx, -1e9) > dep + 1.3 * size)
    seam &= full & ~flat; part = np.where(full & ~seam, grp * 100 + mat, -1)
    near = lambda dy, dx: shift(part, dy, dx, -1) == part
    # sáng tối gắt: mép dưới phải tối, lõi lệch lên trái sáng, giữa lõi một đốm sáng nhất
    tone = np.full((N, N), 2); dark = ~near(1, 0) | ~near(0, 1) | ~near(2, 1); core = near(-1, 0) & near(0, -1) & near(1, 1) & near(2, 0) & near(0, 2) & near(3, 2)
    peak = core & near(-1, -1) & near(3, 3) & near(4, 0) & near(0, 4) & near(-2, 0) & near(0, -2) & ~near(-3, -2)
    tone[core] = 3; tone[peak] = 4; tone[dark] = 1; tone[~near(1, 0) & ~near(0, 1) & near(-1, -1)] = 0
    deep = near(-4, -4) & near(-5, 0) & near(0, -5) & ~near(5, 5); tone[deep & (tone > 1)] = 2; tone[deep & ~near(3, 3)] = 1
    lone = ~near(1, 0) & ~near(-1, 0) | ~near(0, 1) & ~near(0, -1); tone[lone] = 2
    im = np.zeros((N, N, 4), np.uint8); im[..., :3] = np.where(flat[..., None], TINT[mat, 2], TINT[mat, tone]); edge = full & ~(shift(full, 1, 0, False) & shift(full, -1, 0, False) & shift(full, 0, 1, False) & shift(full, 0, -1, False)); line = (seam | edge) & ~flat; im[line, :3] = TINT[mat[line], 0] * 0.6 + TINT[mat[line], 1] * 0.4
    im[..., 3] = full * 255; im[~full] = 0
    return im


# ------------------------------------------------------------ vũ khí: vẽ trong khung bàn tay, y là hướng mũi
def cleaver(w): w.rod((0, -3, 0), (0, 5, 0), 0.95, 0.95, 'wood'); w.part2(); w.box((1.4, 9.5, 0), (2.7, 4.8, 0.6), 'rust'); w.box((3.9, 9.5, 0), (0.7, 4.6, 0.4), 'iron')
def axe(w):
    w.rod((0, -6, 0), (0, 15, 0), 1, 1, 'wood'); w.part2()
    for e in (-1, 1): w.box((e * 2.8, 12.5, 0), (2, 2.6, 0.7), 'iron'); w.box((e * 5, 12.5, 0), (0.9, 4.2, 0.5), 'iron')
    w.rod((0, 15, 0), (0, 18, 0), 0.9, 0.4, 'iron')
def hatchet(w): w.rod((0, -3, 0), (0, 8, 0), 0.85, 0.85, 'wood'); w.part2(); w.box((2, 7, 0), (2, 1.9, 0.6), 'iron'); w.box((4.1, 7, 0), (0.7, 3, 0.45), 'iron')
def spear(w): w.rod((0, -11, 0), (0, 12, 0), 0.72, 0.72, 'wood'); w.part2(); w.rod((0, 12, 0), (0, 14, 0), 1.4, 1.3, 'iron'); w.rod((0, 14, 0), (0, 18, 0), 1.3, 0.45, 'iron'); w.rod((0, 10.4, 0), (0, 11.4, 0), 1.1, 1.1, 'red')
def sword(w): w.rod((0, -2.6, 0), (0, 1, 0), 0.8, 0.8, 'leather'); w.bar((-2.8, 1.4, 0), (2.8, 1.4, 0), 0.8, 0.8, 'rust'); w.part2(); w.bar((0, 2, 0), (0, 14, 0), 1.25, 0.5, 'iron'); w.rod((0, 14, 0), (0, 15.6, 0), 0.8, 0.4, 'iron')
def club(w):
    w.rod((0, -5, 0), (0, 8, 0), 1.4, 2.2, 'wood'); w.rod((0, 8, 0), (0, 17, 0), 2.6, 4, 'wood'); w.part2()
    for i in range(6): a = i * 1.05; w.rod((math.cos(a) * 3, 11 + i % 3 * 2.4, math.sin(a) * 3), (math.cos(a) * 5.4, 11.6 + i % 3 * 2.4, math.sin(a) * 5.4), 1, 0.4, 'bone')
def bomb(w): w.ball((0, 3.4, 0), 3.6, 'dark'); w.part2(); w.rod((0, 6.6, 0), (0.7, 9, 0), 0.8, 0.6, 'wood'); w.ball((1, 9.8, 0), 1.2, 'fire'); w.ball((1, 9.8, 0.8), 0.6, 'fire2')
def rock(w): w.ball((0, 4, 0), (7, 6, 6.4), 'stone'); w.ball((3, 7, 1), (4, 3.4, 4), 'stone'); w.ball((-3.4, 2.4, 2), (3.8, 3.6, 3.6), 'stone')
def staff(w, hot='green'):
    w.rod((0, -12, 0), (0, 13, 0), 0.85, 0.95, 'wood'); w.part2(); w.ball((0, 15.6, 0), (2.7, 2.6, 2.7), 'bone'); w.ball((0, 13.4, 0.8), (1.6, 1.2, 1.4), 'bone')
    for e in (-1, 1): w.ball((e * 1.1, 15.6, 2.4), 0.75, hot); w.rod((e * 2, 17, 0), (e * 4, 20, 0), 0.8, 0.4, 'bone')
def bow(w, pull, arrow, s=1.0):
    """Cung đứng trong mặt phẳng dọc: z là hướng bắn, pull là độ kéo dây (m điểm ảnh)."""
    P = [(0, y * s, (3.4 - (y / 11) ** 2 * (5 + pull * 0.35)) * s) for y in np.linspace(-11, 11, 12)]
    for a, b in zip(P, P[1:]): w.rod(a, b, 0.85, 0.85, 'wood')
    w.ball((0, 0, 3.4 * s), (1.2, 2, 1.2), 'leather'); w.part2()
    for e in (0, -1): w.rod(P[e], (0, 0, P[0][2] - pull), 0.42, 0.42, 'gut')
    if arrow: w.rod((0, 0, P[0][2] - pull), (0, 0, 9 * s), 0.55, 0.55, 'wood'); w.rod((0, 0, 9 * s), (0, 0, 11.5 * s), 1.2, 0.4, 'iron')
Rig.part2 = lambda self: setattr(self, 'g', self.g + 100)


# ------------------------------------------------------------ người
def limb(r, a, b, bend, r0, r1, m, m2=None):
    a, b = np.array(a, float), np.array(b, float); k = (a + b) / 2 + np.array(bend, float); r.rod(a, k, r0, (r0 + r1) / 2, m); r.rod(k, b, (r0 + r1) / 2, r1, m2 or m)


ease = lambda t: t * t * (3 - 2 * t)
mix = lambda a, b, t: np.array(a, float) * (1 - t) + np.array(b, float) * t


def biped(k, anim, f):
    """k: dáng (dict); anim: đứng, đi, đánh; f: khung 0..11."""
    S = k.get('S', 1.0); r = Rig(); ph = f / 12 * 2 * math.pi; walk, hit = anim == 'đi', anim == 'đánh'
    hip, tor, wide = k['hip'], k['torso'], k['wide']; skin = k['skin']; kind = k['arm']
    up = min(1, f / 6) if hit else 0; go = max(0, (f - 6) / 5) if hit else 0; swing = min(1, go * 2.4); back = max(0, go * 1.6 - 0.6)
    ram = k.get('ram') and hit and 6 < f < 11                  # đang húc: bốn khung chạy lặp lại
    if ram: walk, ph, up, go = True, (f - 7) * math.pi / 2, 1, 0.22; swing = 0.53; back = 0
    bob = abs(math.sin(ph)) * 1.2 * S if walk else math.sin(ph) * 0.45
    # chân
    for e in (-1, 1):
        if k.get('sit'): r.part(); limb(r, (e * 1.6, hip, 0), (e * 7, hip - 6.4, 1.6), (e * 1.4, 1.6, 2), k['leg'], k['leg'] * 0.8, k.get('pants', skin), k.get('shin', skin)); r.ball((e * 7.2, hip - 7.2, 2.6), (1.6, 1.3, 2.5), k.get('shoe', 'leather')); continue
        r.part(); p = ph + (0 if e > 0 else math.pi); st = k.get('stride', 4.6)
        fz, fy = (math.sin(p) * st, max(0, math.cos(p)) * 2.8 * S) if walk else ((e * 2.6 * ease(up) if hit else 0), 0)
        hipP = (e * k['hipw'], hip + bob, 0); foot = (e * (k['hipw'] + 0.4), 1.5 * S + fy, fz)
        if k.get('chunk'): chunks(r, hipP, (foot[0], 2 + fy, fz), k['leg'], k['leg'] * 1.15); r.g += 1; r.box((foot[0], 1.7 + fy, fz + 1), (3.6, 1.7, 4), 'stone', rot('y', e * 0.15)); continue
        kn = k.get('knee', (0.5, 0.4, 1.3 * S)); limb(r, hipP, foot, (e * kn[0], kn[1], kn[2]), k['leg'], k['leg'] * 0.72, k.get('pants', skin), k.get('shin', skin))
        r.part(); r.ball((foot[0], 1.35 * S + fy, fz + 1.3 * S), (1.75 * S, 1.35 * S, 2.7 * S), k.get('shoe', 'leather'))
    # thân nghiêng theo dáng và đòn
    lean = k.get('lean', 0.12) + (0.1 if walk else 0) + (-0.2 * ease(up) + 0.62 * ease(swing) - 0.42 * ease(back) if hit else 0); tw = (math.sin(ph) * 0.16 if walk else 0) + (0.5 * ease(up) - 0.95 * ease(swing) + 0.45 * ease(back) if hit and kind not in ('bow',) else (0.0))
    if kind == 'bow' and hit: lean = k.get('lean', 0.12) * 0.4; tw = -0.55 * ease(up) * (1 - back)
    b = r.sub((0, hip + bob, 0), rot('y', -tw) @ rot('x', lean)); b.g = r.g + 1
    body = k.get('body')
    if body: body(b, k)
    else:
        b.ball((0, tor * 0.3, 0), (wide * 0.82, tor * 0.5, wide * 0.68), k.get('cloth', skin)); b.ball((0, tor * 0.72, -0.2), (wide, tor * 0.42, wide * 0.72), k.get('vest', skin))
    b.g += 1; k.get('wear', lambda *a: 0)(b, k)
    # đầu
    b.g += 1; hd = b.sub((0, tor + k.get('neck', 1.5), k.get('jut', 1.5)), rot('x', -lean * 0.8 + (math.sin(ph) * 0.03)) @ rot('y', tw * 0.8) * k.get('hs', 1)); hd.g = b.g; k['head'](hd, k); r.g = hd.g + 200
    # tay: đích của bàn tay trong khung thân, y là so với hông
    sh = tor * 0.86; w = wide + k.get('armr', 1.8) * 0.4; al = k['arml']; sw = math.sin(ph) * 3.4 if walk else math.sin(ph) * 0.4
    R0, L0 = (-w - 1.2, sh - al * 0.86, 1.4 + sw), (w + 1.2, sh - al * 0.86, 1.4 - sw)      # tay phải của nó ở -x
    Rh, Lh, dirR, dirL, hold = np.array(R0), np.array(L0), (0.05, 0.55, 0.85), None, True
    if kind in ('chop', 'club'):
        if kind == 'club': dirR = (-0.25, 0.9, -0.35)
        if hit: A, B = (-w * 0.9, sh + al * 0.85, -al * 0.35), (-w * 0.1, sh - al * 0.75, al * 0.95); Rh = mix(R0, A, ease(up)) if go <= 0 else mix(mix(A, B, ease(swing)), R0, ease(back)); dirR = mix(dirR, (-0.1, 0.5, -0.95), ease(up)) if go <= 0 else mix(mix((-0.1, 0.7, -0.75), (0.2, -0.35, 1), ease(swing)), dirR, ease(back)); Lh = mix(L0, (w * 0.9, sh * 0.8, al * 0.6), ease(up) * (1 - swing))
    if kind == 'two':      # rìu hai tay
        Rh, dirR = np.array((-w * 0.75, sh - al * 0.62, wide * 0.8 + sw * 0.3)), (0.62, 0.75, 0.2); Lh = Rh + np.array(dirR) * 6.5
        if hit:
            A, B, dA, dB = (-w * 0.4, sh + al * 0.55, 0), (-w * 0.1, sh - al * 0.7, al * 0.75), (-0.15, 0.75, -0.65), (0.05, -0.25, 1)
            P0, D0 = Rh, dirR
            Rh, dirR = (mix(P0, A, ease(up)), mix(D0, dA, ease(up))) if go <= 0 else (mix(mix(A, B, ease(swing)), P0, ease(back)), mix(mix(dA, dB, ease(swing)), D0, ease(back)))
            Lh = Rh + np.array(dirR) / np.linalg.norm(dirR) * 5
    if kind == 'throw':
        dirR = k.get('carry', (0.0, 1.0, 0.1))
        if hit:
            A, B = (-w * 1.05, sh + al * 0.55, -al * 0.45), (-w * 0.2, sh - al * 0.1, al * 0.95); level = k.get('level', (0.05, 0.2, 1))
            Rh = mix(R0, A, ease(up)) if go <= 0 else mix(mix(A, B, ease(swing)), R0, ease(back)); dirR = mix(dirR, level, ease(min(1, up * 1.4))); hold = go <= 0.1; Lh = mix(L0, (w * 0.7, sh * 0.95, al * 0.85), ease(up) * (1 - swing))
    if kind == 'lance': Rh, dirR = mix((-w - 0.6, sh * 0.5, 0.5), (-w - 0.8, sh * 0.55, -2.5), ease(up)) + np.array((0, 0, 6 * ease(swing) * (1 - ease(back)))), mix((-0.05, 0.85, 0.5), (0.1, 0.08, 1), ease(up))
    if kind == 'lift':     # hai tay nâng đá
        if hit: A = (-w * 0.55, sh + al * 0.8, -1); B = (-w * 0.5, sh - al * 0.1, al * 0.9); Rh = mix(R0, A, ease(up)) if go <= 0 else mix(mix(A, B, ease(swing)), R0, ease(back)); Lh = Rh * np.array((-1, 1, 1)); hold = go <= 0.1 and f > 1
        else: hold = False
    if kind == 'staff':
        dirR = (-0.06, 1, 0.1)
        if hit: q = ease(up) * (1 - back); Rh = mix(R0, (-w * 0.9, sh + al * 0.35, al * 0.45), q); Lh = mix(L0, (w * 0.9, sh + al * 0.35, al * 0.6), q)
    pull = 0; shot = False
    if kind == 'bow':
        Lh = np.array((w * 0.8, sh - al * 0.55, al * 0.35 + sw * 0.3)); q = 0
        if hit:
            q = ease(min(1, up * 1.6)) * (1 - ease(back)); pull = 8.5 * S * ease(max(0, up * 1.5 - 0.5)) * (go <= 0); shot = go <= 0
            f3 = rot('y', tw)      # nhắm thẳng phía trước dù vai đã xoay
            aimL, aimR = f3 @ np.array((1.5, sh * 0.92, al * 1.0)), f3 @ np.array((1.2, sh * 0.96, al * 1.0 - 3 - pull)); Lh = mix(Lh, aimL, q); Rh = mix(R0, aimR if go <= 0 else f3 @ np.array((-3.0, sh, -1)), q)
    for e, h in ((-1, Rh), (1, Lh)):
        if k.get('chunk'): chunks(b, (e * w * 1.04, sh + 0.5, 0), h, k['armr'], k['armr'] * 1.35); b.g += 1; b.ball(h, (4.4, 4, 4.4), 'stone'); b.box(h, (3.4, 3.1, 3.5), 'stone', rot('y', e * 0.4)); b.g += 1; b.ball((e * w * 1.02, sh + 1.8, -0.4), (4.4, 3.4, 4.2), 'stone'); continue
        b.g += 1; limb(b, (e * w * 0.94, sh, 0), h, (e * k.get('elbow', (1.5, -0.9, -1.1))[0], *k.get('elbow', (1.5, -0.9, -1.1))[1:]), k.get('armr', 1.8), k.get('armr', 1.8) * k.get('fore', 0.8), k.get('sleeve', skin), skin); b.g += 1; b.ball(h, k.get('armr', 1.8) * k.get('fist', 1.15), k.get('glove', skin))
    b.g += 1; k.get('pads', lambda *a: 0)(b, k, w, sh)
    if kind == 'bow':
        q = ease(min(1, up * 1.6)) * (1 - ease(back)) if hit else 0; W = b.sub(Lh, rot('y', tw * q) @ rot('z', (1 - q) * -0.5) @ rot('x', (1 - q) * 0.5)); W.g = b.g + 1; bow(W, pull, shot and up > 0.25, k.get('bows', 0.85))
    elif hold and k.get('tool'):
        W = b.sub(Rh, aim(dirR)); W.g = b.g + 1; k['tool'](W)
    k.get('glow', lambda *a: 0)(b, up, go, Rh, Lh)
    return r


# ------------------------------------------------------------ đầu
def goblin_head(h, k):
    s = k['skin']; h.ball((0, 3.6, 0), (5.7, 4.9, 5), s); h.ball((0, 1.5, 1.4), (4, 2.7, 3.8), s)
    h.part2(); h.rod((0, 3.1, 4.4), (0, 1.9, 8.2), 1.45, 0.85, s)       # mũi dài
    for e in (-1, 1): h.part2(); h.rod((e * 4.8, 4, -0.4), (e * 11.6, 6.4, -2.2), 2.1, 0.55, s); h.ball((e * 2.35, 4.2, 4.3), (1.5, 1.1, 0.8), 'black'); h.ball((e * 2.3, 4.05, 4.9), (0.85, 0.6, 0.6), 'eye'); h.ball((e * 1.9, 0.5, 4.9), (0.4, 0.75, 0.4), 'white')
    h.g += 1; h.box((0, 0.4, 4.6), (2.3, 0.45, 0.5), 'mouth')
    hat = k.get('hat')
    h.part2()
    if hat == 'hood': h.ball((0, 5, -0.9), (6.1, 4.7, 5.2), k['hatc']); h.rod((0, 8, -2), (0, 9.6, -7), 2.4, 0.8, k['hatc'])
    if hat == 'pot': h.ball((0, 6.4, -0.3), (6, 3.7, 5.4), 'iron'); h.rod((-6.4, 5.4, 0), (6.4, 5.4, 0), 0.8, 0.8, 'iron'); h.rod((0, 9.6, 0), (0, 11.4, 0), 0.9, 0.5, 'iron')
    if hat == 'band':
        h.ball((0, 5.5, -0.1), (5.95, 1.35, 5.3), k['hatc'])
        for e, m in ((-0.9, 'red'), (0.5, 'gold'), (1.8, 'red')): h.rod((e, 7, -3.8), (e * 2.2, 13.5, -5.4), 0.9, 0.5, m)
    if hat == 'skull':
        h.ball((0, 6.7, -0.4), (5.5, 4.2, 5.2), 'bone'); h.ball((0, 5.6, 3.5), (3, 1.7, 2.6), 'bone')
        for e in (-1, 1): h.ball((e * 2, 7, 4), (1.1, 1.1, 0.9), 'black'); h.rod((e * 4.6, 8.4, -0.6), (e * 8.4, 13.4, -1.6), 1.3, 0.4, 'bone')
    if hat == 'goggles':
        h.ball((0, 6.3, -0.3), (5.8, 3.3, 5.2), 'leather')
        for e in (-1, 1): h.ball((e * 2.5, 6.9, 4.4), (1.75, 1.75, 1), 'gold'); h.ball((e * 2.5, 6.9, 5.2), (1, 1, 0.6), 'eyeB')


def orc_head(h, k):
    s = k['skin']; h.ball((0, 4, -0.2), (5.4, 5, 5), s); h.ball((0, 1, 1.7), (4.9, 3, 4.2), s); h.part2(); h.ball((0, 5.2, 3.7), (4.3, 0.95, 1.5), s); h.ball((0, 3, 4.9), (1.5, 1.1, 1.1), s)
    for e in (-1, 1): h.part2(); h.rod((e * 4.8, 4, -0.6), (e * 8.2, 5.6, -1.6), 1.6, 0.5, s); h.ball((e * 2.1, 4, 4.4), (1.3, 0.9, 0.7), 'black'); h.ball((e * 2.0, 3.9, 4.9), (0.65, 0.5, 0.5), 'eye'); h.rod((e * 2.7, 0.2, 5.2), (e * 3.1, 2.3, 5.8), 0.62, 0.3, 'white')
    h.part2(); h.box((0, 0.1, 5.4), (2.2, 0.5, 0.4), 'mouth'); hat = k.get('hat')
    if hat == 'knot': h.ball((0, 8.4, -1.4), (2.2, 1.8, 2.4), 'dark'); h.rod((0, 9.6, -2), (0, 11, -5.5), 1.7, 1, 'dark'); h.rod((0, 11, -5.5), (0, 5, -7.2), 1.1, 0.7, 'dark')
    if hat == 'mohawk':
        for i in range(6): h.rod((0, 7.6, 3.4 - i * 1.6), (0, 11.4 - abs(i - 2) * 0.7, 3 - i * 1.8), 1.2, 0.6, 'red')
    if hat == 'horns':
        h.ball((0, 6.2, -0.4), (5.9, 4.1, 5.5), 'iron'); h.box((0, 4.6, 5), (0.8, 2.2, 0.6), 'iron'); h.ball((0, 5, -0.2), (6.1, 0.9, 5.7), 'gold')
        for e in (-1, 1): h.part2(); h.rod((e * 5, 7, -0.4), (e * 10, 9, -0.6), 2, 1.4, 'bone'); h.rod((e * 10, 9, -0.6), (e * 11, 14.5, 0), 1.4, 0.45, 'bone')


def skull_head(h, k):
    h.ball((0, 4.4, -0.3), (5.2, 4.8, 5), 'bone'); h.ball((0, 1.6, 2), (3.4, 2.3, 3), 'bone'); h.part2(); h.box((0, -0.5, 2.6), (2.6, 0.8, 2.2), 'bone')
    for e in (-1, 1): h.ball((e * 2.1, 3.9, 3.7), (1.55, 1.5, 1.3), 'black'); h.ball((e * 2, 3.8, 4.7), 0.5, k.get('eye', 'eyeB'))
    h.ball((0, 2, 4.7), (0.6, 0.8, 0.5), 'black')
    for x in (-1.5, 0, 1.5): h.box((x, 0.4, 4.6), (0.28, 0.6, 0.5), 'black')
    h.part2()
    if k.get('hat') == 'helm': h.ball((0, 7, -0.7), (5.7, 3.4, 5.5), 'iron'); h.ball((0, 5.2, -0.5), (6.2, 0.9, 5.9), 'rust'); h.rod((0, 9.6, -0.4), (0, 11.4, -0.4), 0.9, 0.5, 'rust')
    if k.get('hat') == 'hood': h.ball((0, 5.2, -1.1), (6.1, 5, 5.3), k['hatc']); h.ball((0, 0.4, -1.8), (5, 3, 4), k['hatc'])


def chunks(r, a, b, r0, r1):
    """Tay chân golem: ba tảng đá rời xếp dọc từ a tới b, to dần từ r0 tới r1."""
    a, b = np.array(a, float), np.array(b, float); R = aim(b - a); L = np.linalg.norm(b - a)
    for i, t in enumerate((0.16, 0.5, 0.84)):
        q = r0 + (r1 - r0) * t; r.g += 1; c = a + (b - a) * t; r.ball(c, (q * 1.06, L * 0.21, q), 'stone', R); r.box(c, (q * 0.74, L * 0.16, q * 0.74), 'stone', R @ rot('y', 0.5 + i * 1.1))


# ------------------------------------------------------------ áo giáp
def belt(b, k): b.ball((0, 0.6, 0), (k['wide'] * 0.9, 1.3, k['wide'] * 0.76), 'leather'); b.box((0, 0.7, k['wide'] * 0.74), (1.1, 1, 0.5), 'gold')
def skirt(m, n=8, L=5):
    def f(b, k):
        belt(b, k)
        for i in range(n): a = i / n * 2 * math.pi; x, z = math.sin(a) * k['wide'] * 0.78, math.cos(a) * k['wide'] * 0.62; b.g += 1; b.rod((x, 0, z), (x * 1.14, -L + (i % 2), z * 1.16), 1.9, 1.3, m)
    return f
def strap(m):
    def f(b, k): skirt(k['cloth'], 8, k.get('hem', 4))(b, k); b.g += 1; w, t = k['wide'], k['torso']; [b.ball((math.sin(a) * w * 0.98 * math.cos(0.7), t * 0.52 + math.sin(a) * t * 0.42, math.cos(a) * w * 0.8), 1.05, m) for a in np.linspace(0, 2 * math.pi, 30)]
    return f
def bones(b, k):
    w, t = k['wide'], k['torso']; b.rod((0, -0.5, -1.4), (0, t, -1), 1.2, 1.2, 'bone'); b.ball((0, 0, 0), (w * 0.72, 1.9, w * 0.5), 'bone')
    b.g += 1; b.ball((0, t * 0.62, -0.2), (w * 0.62, t * 0.34, w * 0.42), 'black')
    for i in range(4):
        y = t * (0.38 + i * 0.17); q = w * (0.72 + i * 0.09); b.g += 1
        for a in np.linspace(0.32, 2 * math.pi - 0.32, 22): b.ball((math.sin(a) * q, y - (math.cos(a) + 1) * 0.5, math.cos(a) * q * 0.68), 0.55, 'bone')
    b.rod((0, t * 0.36, w * 0.56), (0, t * 0.9, w * 0.6), 0.8, 0.9, 'bone')
def tail(b, k, w, sh):
    p = np.array((0, 0.4, -2.6)); r = 3.3
    for i in range(9): q = p + np.array((math.sin(i * 0.5) * 0.9, -1.35 + i * 0.16, -1.9)); b.rod(p, q, r, r * 0.86, k['skin']); p = q; r *= 0.86
    b.g += 1; [b.rod((0, sh * (0.9 - i * 0.24), -k['wide'] * 0.7), (0, sh * (0.95 - i * 0.24) + 1, -k['wide'] - 2.6), 1.1, 0.4, 'spot') for i in range(4)]; b.g += 1; b.ball((w, sh + 0.4, 0), (2.9, 2.2, 2.8), 'bone')
def spark(m, m2):
    def f(b, up, go, Rh, Lh):
        q = up * (1 - min(1, go * 2))
        if q > 0.25: b.g += 1; c = (np.array(Rh) + np.array(Lh)) / 2 + np.array((0, 5, 2)); b.ball(c, 3.4 * q, m); b.ball(c + np.array((0, 0, 1.6)), 2.2 * q, m2)
    return f


GOB = dict(hs=1.1, hip=7, torso=8.6, wide=4.9, hipw=2.2, leg=1.75, arml=8.4, armr=1.45, skin='goblin', cloth='leather', vest='leather', shin='goblin', pants='dark', shoe='goblin', neck=1.2, jut=2, lean=0.2, head=goblin_head, stride=4, hem=3)
ORC = dict(hs=1.32, S=1.25, hip=9.6, torso=12.4, wide=7.5, hipw=3.6, leg=3, arml=11.8, armr=2.35, skin='orc', cloth='leather', vest='orc', pants='dark', shin='leather', shoe='dark', neck=1, jut=3, lean=0.16, head=orc_head, stride=5.4, hem=5)
SKE = dict(hs=1.22, hip=9.6, torso=10, wide=5.2, hipw=2.3, leg=1.1, arml=10.5, armr=1.05, skin='bone', body=bones, neck=1.8, jut=0.8, lean=0.06, head=skull_head, shoe='bone', pants='bone', shin='bone', stride=4.8)


# phóng to so với khung xương gốc, cho thân cao chừng 46-56 điểm ảnh (cỡ hạt px trong map/mobs.js chia lại theo số này)
SIZE = {'goblin': 1.5, 'goblin_bow': 1.6, 'goblin_spear': 1.3, 'goblin_bomb': 1.6, 'goblin_shaman': 1.25, 'orc': 1.08, 'orc_axe': 1.3, 'orc_chief': 0.96, 'skeleton': 1.2, 'skeleton_bow': 1.2, 'lizard': 1.25, 'troll': 1.25, 'golem': 1.2, 'spider': 1.2,
        'boar': 1.4, 'goblin_rider': 1.2, 'bat': 1.2, 'harpy': 1.15, 'scorpion': 1.25, 'mushroom': 1.5, 'imp': 1.4, 'treant': 1.3, 'minotaur': 1.15, 'necromancer': 1.12, 'ice_wisp': 1.3, 'mimic': 1.35}


def rig(name, anim, f):
    import beasts, folk
    return {**beasts.RIGS, **folk.RIGS}[name](anim, f)


def sheet(name):
    out = Image.new('RGBA', (N * 12, N * 24))
    for q, anim in enumerate(('đứng', 'đi', 'đánh')):
        for f in range(12):
            r = rig(name, anim, f)
            for d in range(8): out.paste(Image.fromarray(draw(r, -d * math.pi / 4, SIZE.get(name, 1))), (f * N, (q * 8 + d) * N))
    out.save(os.path.join(OUT, name + '.png')); return name


def orb(r, k, a, m, m2):
    """Quả cầu phép hoặc cục nọc, đuôi kéo về bên trái, đổi dáng theo k."""
    for i in range(6): r.ball((-2 - i * 2.3, math.sin(i * 1.4 + k * a) * (0.5 + i * 0.25), -1), max(0.7, 3.6 - i * 0.55), m)
    r.g += 1; r.ball((1, 0, 2), 3.2, m2)


def web(r):
    """Tấm tơ nhện nhìn từ trên xuống, trải ra đất."""
    P = [(math.cos(i * math.pi / 4 + 0.2) * (25 - i % 3 * 3), math.sin(i * math.pi / 4 + 0.2) * (25 - i % 2 * 4)) for i in range(8)]
    for i, (x, y) in enumerate(P):
        r.rod((0, 0, 0), (x, y, 0), 0.75, 0.6, 'gut'); u, v = P[(i + 1) % 8]
        for t in (0.34, 0.62, 0.9): r.rod((x * t, y * t, 0), ((x + u) / 2 * t * 0.86, (y + v) / 2 * t * 0.86, 0), 0.6, 0.6, 'gut'); r.rod(((x + u) / 2 * t * 0.86, (y + v) / 2 * t * 0.86, 0), (u * t, v * t, 0), 0.6, 0.6, 'gut')


def shots():
    """Đồ bay (public/assets/env/shots.png), mỗi ô N px, vẽ to 1,25 lần cho cùng cỡ hạt với quái, mũi quay sang phải: tên, lao, rìu, bom, đá, cầu phép x2, nọc x2, tơ, sóng đá x2, lửa x2, hồn x2, lông vũ, bào tử, rễ, gai băng, mây độc x2."""
    out = Image.new('RGBA', (N * 22, N)); side = aim((1, 0, 0))
    def arrow(w): w.rod((0, -9, 0), (0, 7, 0), 0.62, 0.62, 'wood'); w.rod((0, 7, 0), (0, 10.5, 0), 1.35, 0.4, 'iron'); [w.bar((e * 1.1, -9.5, 0), (e * 1.1, -5.5, 0), 0.7, 0.4, 'red') for e in (-1, 1)]
    for i, (f, up) in enumerate(((arrow, 0), (lambda w: spear(w), -3.5), (hatchet, -3), (bomb, -4), (rock, -4))):
        r = Rig(); w = r.sub((up if i < 2 else 0, 28 + (up if i > 1 else 0), 0), side if i < 2 else np.eye(3)); f(w); out.paste(Image.fromarray(draw(r, 0, N / 64, 0)), (i * N, 0))
    for i in range(4): r = Rig(); w = r.sub((0, 28, 0), np.eye(3)); w.g = 1; orb(w, i % 2, 2.2, 'green' if i < 2 else 'spider', 'green2' if i < 2 else 'green'); out.paste(Image.fromarray(draw(r, 0, N / 64, 0)), ((5 + i) * N, 0))
    r = Rig(); web(r.sub((0, 28, 0), np.eye(3))); out.paste(Image.fromarray(draw(r, 0, N / 64, 0)), (9 * N, 0))
    rng = np.random.default_rng(3)
    for i in range(2):                                             # sóng đá của golem: dãy đá nhọn trồi lên
        r = Rig(); w = r.sub((0, 22, 0), np.eye(3))
        for x, h in ((-11, 7), (-6.5, 12), (-1, 17), (4.5, 13), (10, 8)): w.g += 1; h += (x * 1.3 + i * 5) % 4 - 2; x += rng.uniform(-1, 1); w.rod((x, 0, 0), (x * 1.12, h, rng.uniform(-1, 1)), 3.2, 0.9, 'stone')
        for _ in range(8): w.g += 1; w.ball((rng.uniform(-14, 14), rng.uniform(-1, 2.5), 4), rng.uniform(1.2, 2.4), 'fur')
        out.paste(Image.fromarray(draw(r, 0, N / 64, 0)), ((10 + i) * N, 0))
    def put(i, f, y=28): r = Rig(); w = r.sub((0, y, 0), np.eye(3)); w.g = 1; f(w); out.paste(Image.fromarray(draw(r, 0, N / 64, 0)), (i * N, 0))
    for i in range(2): put(12 + i, lambda w: orb(w, i, 2.2, 'fire', 'fire2')); put(14 + i, lambda w: orb(w, i, 2.2, 'soul', 'soul2'))
    def quill(w): w.rod((-12, 0, 0), (11, 0, 0), 0.7, 0.4, 'gut'); w.g += 1; [w.bar((x, 0, 0), (x - 3.6, e * (1.9 - max(0, x - 3) * 0.17), 0), 0.8, 0.4, 'dark' if x > 4 else 'feather') for x in np.linspace(-6, 10, 10) for e in (-1, 1)]
    put(16, quill); put(17, lambda w: [w.ball((math.cos(a) * 2.6, math.sin(a) * 2.6, a % 2), 2.9, 'moss') or w.ball((math.cos(a) * 3.6, math.sin(a) * 3.6, 3), 1.1, 'green2') for a in np.arange(6) * 1.05])
    def roots(w):
        for x, h, c in ((-9, 13, -4), (-4, 22, 3), (2, 27, -3), (7, 18, 4), (12, 11, 3)):
            w.g += 1; p = np.array((x * 0.8, 0, 0)); [(w.rod(p, q, 2.6 - i * 0.42, 2.2 - i * 0.42, 'bark'), p := q) for i, q in ((i, np.array((x + c * math.sin((i + 1) * 0.9), h * (i + 1) / 5, 0))) for i in range(5))]; w.ball(p * 0.6 + (1.5, 0, 2), (1.6, 1.1, 1), 'leaf')
        for i in range(7): w.g += 1; w.ball((-13 + i * 4.4, 0.6, 4), 2 + i % 2 * 0.6, 'fur')
    def ices(w):
        for x, h in ((-11, 10), (-6, 18), (0, 27), (6, 20), (11, 11)): w.g += 1; w.rod((x * 0.8, 0, 0), (x * 0.95, h * 0.3, 0), 2.6, 3.1, 'ice'); w.rod((x * 0.95, h * 0.3, 0), (x * 1.25, h, 0), 3.1, 0.3, 'ice')
        for i in range(6): w.g += 1; w.ball((-11 + i * 4.4, 0.6, 4), 1.8, 'ice')
    put(18, roots, 14); put(19, ices, 14)
    for i in range(2): put(20 + i, lambda w: [(setattr(w, 'g', w.g + 1), w.ball((math.cos(a * 1.9 + i) * (4 + a * 1.5), math.sin(a * 1.9 + i) * (2 + a), a % 3), 7.4 - a * 0.5, 'goblin2' if a % 3 else 'moss')) for a in range(8)])
    out.save(os.path.join(OUT, '../env/shots.png'))


if __name__ == '__main__':
    shots()
    with Pool(min(4, os.cpu_count())) as p: print(p.map(sheet, sys.argv[1:] or [*__import__('folk').RIGS, *__import__('beasts').RIGS], 1))
