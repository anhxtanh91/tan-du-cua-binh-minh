"""Vẽ tờ hình quái (goblin, orc, xương, thằn lằn, nhện, troll, golem; thú, quái bay và quái phép ở beasts.py) vào public/assets/anim8.

Mỗi con là một con rối 3D ghép từ khối bầu dục, ống và hộp, chiếu thẳng xuống lưới 64 x 64, tô theo bảng năm sắc độ
rồi viền tối, nên tám hướng và mọi khung hình khớp nhau và cùng kiểu điểm ảnh với người trong game.
Tờ hình: 12 cột x 24 hàng; hàng 0-7 đứng, 8-15 đi, 16-23 ra đòn (cột 0-6 lấy đà, 7-11 tung đòn). Hướng: 0 nhìn xuống, 2 sang trái, 4 nhìn lên, 6 sang phải.
Chạy: python3 tools/monsters/gen_monsters.py [tên ...]     cần numpy, Pillow
"""
import math, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image

N, FOOT = 64, 60
OUT = os.path.join(os.path.dirname(__file__), '../../public/assets/anim8')
hexes = lambda s: [tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) for h in s.split()]
# bảng năm sắc độ, từ tối tới sáng; mute() hạ bớt độ rực và ngả ấm cho cùng tông với người trong game
def mute(c, k=0.0, dim=0.8):
    g = sum(c) / 3; return tuple(min(255, (v + (g - v) * k) * dim * w) for v, w in zip(c, (1.02, 1.0, 0.94)))
RAMP = {k: np.array([mute(h) for h in hexes(v)], np.float32) for k, v in {
    'goblin': '26301d 3f5228 5b7636 7b9648 a3b566', 'goblin2': '2c2c1a 4c4d27 70703a 938f50 b5ae70', 'goblin3': '1f3029 325443 4a785c 679a76 90b894',
    'orc': '222b20 394a34 55704c 748b63 9cac86', 'orc2': '2b2c20 47492e 666a42 868a59 a9aa78', 'orc3': '1e282c 304248 486068 648086 8ba09f',
    'troll': '2b2c33 444852 60656d 7f8486 a5a7a0', 'lizard': '20302e 32504a 4c6e62 6d8c77 99ab8c', 'belly': '4a3a29 6f583b 957a51 b59a6d d2bd90',
    'spider': '1c181f 302932 4a3f4a 675864 8c7b83', 'spot': '4e1b1d 752c26 984334 b8644a d28f6a',
    'leather': '2a1811 482a1a 694026 8b5b34 b07f4d', 'dark': '211a1c 372c2c 504140 6b5853 8b776c', 'red': '32151a 552025 78302d 97473c b86d58', 'blue': '1f2736 334056 4c5c74 6b7b8e 929dA6',
    'purple': '2a2033 44334f 62496c 81678a a38da5', 'iron': '22232e 3e414f 62667a 8d93a6 ccd2dc', 'rust': '2d2120 4d3630 6e4f43 8c6b5a ab8c77', 'gold': '46301a 714e26 9b7238 be9852 dcc07f',
    'bone': '51443a 85745f b3a285 d6c8a6 efe5c8', 'wood': '2c1b10 4a3120 684a2f 866544 a5855f', 'fur': '2b2019 463628 655039 857053 a59074', 'stone': '323136 4f4e52 6e6c6c 908d87 b5b0a4', 'moss': '272d1d 3d482a 58653a 77834f 9aa06c', 'gut': '8f8472 ab9f89 c4b99f d8ceb3 e9e0c8',
    'boar': '2a1d18 4a342a 6b4e3c 8c6c52 ad9070', 'wolf': '26272c 42444a 63666b 868987 acada4', 'bat': '211a26 3a2e40 57465a 776177 9b8496', 'web': '2d1519 4d252b 6f3a3c 8f5650 ae7a6c', 'feather': '32261f 554030 7a6048 a08664 c6ae88', 'plume': '2c2a30 4a4a52 6c6e74 92938f b8b5a6',
    'cap': '4a1a1c 762b28 9c4336 ba6649 d4916c', 'stem': '5b4c3c 85725a ac9879 cdbb98 e6d9bb', 'bark': '241b17 403128 5f4a3a 7d6650 9c866c', 'leaf': '1f2a1a 35472a 4e673a 6d8650 93a56e', 'bull': '2a1712 4a2a1e 6b4030 8c5c44 ad8163', 'imp': '3a1416 662222 8f3930 b25b43 ce8a63',
    'ice': '2c3f57 4a6a86 739ab2 a4c6d2 dceef0', 'scorp': '2b1a1a 4a2b25 704233 966246 ba8b62', 'chitin': '1f1519 38262a 573a3a 7a5650 9e7c6c', 'flesh': '4a1c26 7a3340 a2545a c07c78 d8a89c', 'night': '17141d 28232f 3d3645 574e5e 786d7a',
}.items()}
# vân bề mặt: (kiểu, độ gắt)
GRAIN = {**{k: ('da', 0.55) for k in ('goblin', 'goblin2', 'goblin3', 'orc', 'orc2', 'orc3', 'spider', 'belly')}, 'troll': ('đá', 0.8), 'lizard': ('vảy', 0.8), **{k: ('vải', 0.85) for k in ('red', 'blue', 'purple', 'dark')}, 'leather': ('da', 0.9), 'fur': ('lông', 1.5), 'wood': ('lông', 0.9),
         **{k: ('thép', 0.7) for k in ('iron', 'rust', 'gold')}, 'stone': ('đá', 1.2), 'moss': ('lông', 1.3), 'bone': ('da', 0.6), 'spot': ('lông', 0.8), 'gut': ('da', 0.3),
         **{k: ('lông', 1.2) for k in ('boar', 'wolf', 'bull', 'leaf')}, **{k: ('lông', 0.8) for k in ('feather', 'plume', 'bark')}, **{k: ('da', 0.5) for k in ('bat', 'web', 'cap', 'stem', 'imp', 'flesh')}, 'ice': ('thép', 0.9), **{k: ('vảy', 0.6) for k in ('scorp', 'chitin')}, 'night': ('vải', 0.8)}
FLAT = {'eye': (206, 160, 74), 'eyeR': (196, 86, 58), 'eyeB': (150, 200, 206), 'black': (30, 20, 24), 'mouth': (70, 34, 34), 'fire': (232, 150, 70), 'fire2': (250, 222, 160), 'green': (138, 186, 104), 'green2': (214, 232, 176), 'white': (222, 208, 178), 'rune': (232, 176, 96), 'rune2': (252, 226, 164), 'soul': (164, 112, 204), 'soul2': (226, 200, 244), 'cold': (168, 224, 238)}
LINE = np.array((40, 20, 30), np.float32)
LIGHT = np.array([-0.34, 0.74, 0.58]); LIGHT /= np.linalg.norm(LIGHT)
SS = 3                       # vẽ lớn gấp ba rồi thu nhỏ: màu chuyển êm như tranh thu nhỏ của các nhân vật cũ
NS = N * SS
CLOUD = np.random.default_rng(7).random((32, 32, 32), np.float32) - 0.5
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


def cloud(p, k):
    """Nhiễu mềm trong [-0.5, 0.5] tại các điểm p (3 x n), mỗi hạt rộng 1/k điểm ảnh."""
    p = p * k + 64; i = np.floor(p).astype(int); f = p - i; f = f * f * (3 - 2 * f); i &= 31; j = (i + 1) & 31
    mx = lambda a, b, t: a + (b - a) * t
    return mx(mx(mx(CLOUD[i[0], i[1], i[2]], CLOUD[j[0], i[1], i[2]], f[0]), mx(CLOUD[i[0], j[1], i[2]], CLOUD[j[0], j[1], i[2]], f[0]), f[1]), mx(mx(CLOUD[i[0], i[1], j[2]], CLOUD[j[0], i[1], j[2]], f[0]), mx(CLOUD[i[0], j[1], j[2]], CLOUD[j[0], j[1], j[2]], f[0]), f[1]), f[2])


def grain(kind, p, v):
    """Vân của bề mặt tại điểm p (toạ độ riêng của khối, tính bằng điểm ảnh); v là độ sáng."""
    if kind == 'vải': return 0.5 * np.sin(p[0] * 1.9 + 3 * cloud(p * np.array([[1], [0.25], [1]]), 0.35)) + cloud(p, 0.7) * 0.6
    if kind == 'lông': return cloud(p * np.array([[1.5], [0.4], [1.5]]), 0.9) * 1.6
    if kind == 'thép': return cloud(p, 0.45) + 0.3 * np.sin(p[0] * 1.5) + 4 * np.clip(v - 0.7, 0, 1)
    if kind == 'đá': c = cloud(p, 0.3); return cloud(p, 0.8) + c * 0.9 - 0.7 * (np.abs(c) < 0.05)
    if kind == 'vảy': return 0.35 * np.sin(p[1] * 2.6 + np.sin(p[0] * 2.2) * 1.2) + cloud(p, 0.6) * 0.8
    return cloud(p, 0.55) * 1.1 + cloud(p, 1.1) * 0.5


def draw(rig, yaw, tilt=0.24):
    V = rot('x', tilt) @ rot('y', yaw)
    dep = np.full((NS, NS), -1e9, np.float32); col = np.zeros((NS, NS, 3), np.float32); grp = np.zeros((NS, NS), int); hard = np.ones((NS, NS), np.float32)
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
            a = k @ k; b = np.tensordot(k, q, 1); cc = (q * q).sum(0) - 1; D = b * b - a * cc; hit = D >= 0
            z = (-b + np.sqrt(np.maximum(D, 0))) / a
        else:
            with np.errstate(divide='ignore', invalid='ignore'):
                kk = np.where(np.abs(k) < 1e-9, 1e-9, k)[:, None, None]; t1, t2 = (-1 - q) / kk, (1 - q) / kk
            hi, lo = np.maximum(t1, t2), np.minimum(t1, t2); z = hi.min(0); hit = z >= lo.max(0)
        dz = z + c[2]; win = hit & (dz > dep[sl])
        if not win.any(): continue
        dep[sl][win] = dz[win]; grp[sl][win] = g
        if m in FLAT: col[sl][win] = FLAT[m]; hard[sl][win] = 3; continue
        hard[sl][win] = 1; u = q[:, win] + k[:, None] * z[win]
        if kind == 'e':
            w = u.copy()
            if rod: w[1] = 0                          # ống nhiều nấc: bỏ phần dọc trục cho trơn
            n = I.T @ w
        else: f = np.abs(u).argmax(0); n = I.T[:, f] * np.sign(u[f, np.arange(len(f))])
        n = n / (np.linalg.norm(n, axis=0) + 1e-9); v = LIGHT @ n; T, amp = GRAIN[m]; pt = u * r[:, None]; pt[1] += off
        # sáng ở trên, tối dần xuống chân
        e = np.clip(1.6 + 1.95 * v + (FOOT - YY[sl][win] / SS - 20) * 0.014 + amp * grain(T, pt + (g % 7) * 3.7, v), 0, 3.99); i = e.astype(int); f = (e - i)[:, None]; R = RAMP[m]
        col[sl][win] = R[i] * (1 - f) + R[i + 1] * f
    # nét trong: chỗ nằm sát sau một phần khác thì tối đi
    solid = dep > -1e8; pd = np.pad(dep, 2, constant_values=-1e9); pg = np.pad(grp, 2); shade = np.zeros((NS, NS), np.float32)
    for a, b in ((0, 2), (4, 2), (2, 0), (2, 4), (1, 2), (2, 1), (3, 2), (2, 3)):
        s = np.s_[a:a + NS, b:b + NS]; shade = np.maximum(shade, (solid & (pg[s] != grp) & (pd[s] > dep + 1.1)) * 0.62)
    col = col * (1 - shade[..., None]) + LINE * shade[..., None] * 0.8
    fold = lambda a: a.reshape(N, SS, N, SS, -1).sum((1, 3))
    w = fold(solid * hard)[..., 0]; full = fold(solid)[..., 0] >= SS * SS * 0.45; out = fold(col * (solid * hard)[..., None]) / np.maximum(w, 1e-6)[..., None]
    # viền: đậm, ngả theo màu bên cạnh
    pf = np.pad(full, 1); po = np.pad(out * full[..., None], ((1, 1), (1, 1), (0, 0))); cnt = np.zeros((N, N)); acc = np.zeros((N, N, 3))
    for a, b in ((0, 1), (2, 1), (1, 0), (1, 2)): s = np.s_[a:a + N, b:b + N]; cnt += pf[s]; acc += po[s]
    rim = (cnt > 0) & ~full; im = np.zeros((N, N, 4), np.uint8); im[full, :3] = np.clip(out[full], 0, 255); im[rim, :3] = LINE * 0.78 + 0.13 * acc[rim] / cnt[rim][:, None]; im[full | rim, 3] = 255
    return im


# ------------------------------------------------------------ vũ khí: vẽ trong khung bàn tay, y là hướng mũi
def knife(w): w.rod((0, -2, 0), (0, 1.5, 0), 0.8, 0.8, 'wood'); w.part2(); w.bar((0, 1.6, 0), (0, 8, 0), 1.5, 0.5, 'iron'); w.bar((0.4, 8, 0), (0.7, 10, 0), 0.8, 0.45, 'iron')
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
        limb(r, hipP, foot, (e * 0.5, 0.4, 1.3 * S), k['leg'], k['leg'] * 0.72, k.get('pants', skin), k.get('shin', skin))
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
        b.g += 1; limb(b, (e * w * 0.94, sh, 0), h, (e * 1.5, -0.9, -1.1), k.get('armr', 1.8), k.get('armr', 1.8) * 0.8, k.get('sleeve', skin), skin); b.g += 1; b.ball(h, k.get('armr', 1.8) * 1.15, k.get('glove', skin))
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


def lizard_head(h, k):
    s = k['skin']; h.ball((0, 3.6, 0), (4.4, 4, 4.7), s); h.part2(); h.rod((0, 2.9, 3), (0, 1.9, 9.2), 3, 1.9, s); h.part2(); h.rod((0, 1.1, 3), (0, 0.7, 8.4), 2.2, 1.4, 'belly')
    for e in (-1, 1): h.ball((e * 3.2, 5.1, 2.6), (1.3, 1.3, 1.3), 'belly'); h.ball((e * 3.7, 5.1, 3.4), (0.75, 0.85, 0.7), 'eye'); h.ball((e * 4, 5.1, 3.9), (0.35, 0.7, 0.4), 'black'); h.ball((e * 0.9, 3.1, 10.4), 0.45, 'black')
    h.part2()
    for i in range(5): h.rod((0, 6.6 - i * 0.7, 1.4 - i * 2), (0, 10.6 - i * 0.9, -1 - i * 2.2), 1.2, 0.4, 'spot')


def troll_head(h, k):
    s = k['skin']; h.ball((0, 3.6, 0), (5.4, 4.9, 5), s); h.ball((0, 0.6, 2.4), (5, 2.9, 4), s); h.part2(); h.ball((0, 4.9, 3.9), (4.4, 1, 1.4), s); h.ball((0, 2.7, 5.6), (2.1, 2, 2), s)
    for e in (-1, 1): h.part2(); h.ball((e * 5.8, 3.4, -0.4), (1.7, 2.3, 1.2), s); h.ball((e * 2.4, 3.7, 4.7), (1.1, 0.8, 0.7), 'black'); h.ball((e * 2.3, 3.6, 5.2), (0.6, 0.45, 0.45), 'eye'); h.rod((e * 3, -0.2, 5.4), (e * 3.3, 1.6, 6), 0.65, 0.32, 'white')
    h.part2(); h.box((0, -0.6, 5.8), (2.6, 0.45, 0.4), 'mouth')
    for x, z in ((-2, -1), (0, -2), (2, -1), (0, 1)): h.rod((x, 7.6, z), (x * 1.6, 11, z - 2.4), 1.5, 0.6, 'fur')


def golem_head(h, k):
    h.ball((0, 3.4, 0), (4.9, 4.2, 4.6), 'stone'); h.box((0, 5.2, 0.8), (4.6, 1.6, 3.9), 'stone', rot('y', 0.12)); h.part2(); h.box((0, 1, 1.5), (3.9, 1.6, 3), 'stone', rot('y', -0.1))
    h.part2(); h.box((0, 3.2, 3.9), (3.5, 0.95, 0.9), 'black')
    for e in (-1, 1): h.ball((e * 1.9, 3.2, 4.9), (0.95, 0.65, 0.5), 'rune')
    h.part2(); h.ball((-1.2, 7, -0.6), (3.8, 1.2, 3.4), 'moss'); h.ball((2.6, 6.4, -1.6), (2.2, 1.1, 2), 'moss')


def golem_body(b, k):
    """Đá tảng chồng lên nhau, lõi sáng giữa ngực, rêu bám trên vai."""
    w, t = k['wide'], k['torso']
    b.ball((0, t * 0.12, 0), (w * 0.62, t * 0.26, w * 0.52), 'stone'); b.g += 1
    b.ball((0, t * 0.66, -0.4), (w * 1.02, t * 0.44, w * 0.76), 'stone'); b.box((-w * 0.42, t * 0.62, w * 0.3), (w * 0.4, t * 0.26, w * 0.36), 'stone', rot('z', 0.22) @ rot('y', -0.25)); b.g += 1; b.box((w * 0.44, t * 0.7, w * 0.28), (w * 0.38, t * 0.24, w * 0.36), 'stone', rot('z', -0.18) @ rot('y', 0.3))
    b.g += 1; b.ball((0, t * 0.55, w * 0.62), (2.5, 2.9, 1.2), 'black'); b.ball((0, t * 0.55, w * 0.7), (1.7, 2.1, 1.2), 'rune'); b.ball((0, t * 0.55, w * 0.8), (0.8, 1.1, 1), 'rune2')
    b.g += 1; b.ball((w * 0.45, t * 1.02, -1.4), (w * 0.52, 1.6, w * 0.5), 'moss'); b.ball((-w * 0.6, t * 0.96, -2), (w * 0.34, 1.4, w * 0.4), 'moss'); b.ball((-w * 0.5, t * 0.34, w * 0.42), (2, 1.5, 1), 'moss')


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
def quiver(b, k, w, sh): b.rod((2, sh - 5, -k['wide'] * 0.95), (-2.6, sh + 3, -k['wide'] * 1.02), 1.9, 2.1, 'leather'); b.part2(); [b.rod((-2.6 + d, sh + 3, -k['wide'] * 1.02 + e), (-4 + d, sh + 6.4, -k['wide'] * 1.02 + e), 0.6, 0.75, m) for d, e, m in ((0, 0, 'red'), (1.3, 0.5, 'gut'), (-1, 0.7, 'gut'))]
def lances(b, k, w, sh): [b.rod((3 + d, sh - 9, -k['wide'] * 0.95), (-3 + d, sh + 8, -k['wide'] * 1.05), 0.65, 0.65, 'wood') or b.rod((-3 + d, sh + 8, -k['wide'] * 1.05), (-4.4 + d, sh + 12, -k['wide'] * 1.05), 1.2, 0.4, 'iron') for d in (0, 2.6)]
def pack(b, k, w, sh): b.ball((0, sh - 3, -k['wide'] - 1), (4, 4.6, 3), 'leather'); b.part2(); [b.ball((x, sh + 1.6, -k['wide'] - 1), 1.9, 'dark') for x in (-2.2, 2.2)]
def spikes(m='iron'):
    def f(b, k, w, sh):
        for e in (-1, 1): b.g += 1; b.ball((e * w, sh + 0.8, 0), (3.6, 2.7, 3.5), m); b.rod((e * (w + 1), sh + 2.4, 0), (e * (w + 3.4), sh + 6, 0), 1.2, 0.4, 'bone')
    return f
def furcape(b, k, w, sh):
    for i in range(11): a = -1.9 + i * 0.38; b.ball((math.sin(a) * -w * 1.02, sh + 1.2 + (i % 2) * 0.5, -math.cos(a) * w * 0.62), (2.7, 2.3, 2.5), 'fur')
    b.g += 1; [b.rod((x * w * 0.72, sh, -k['wide'] * 0.8), (x * w * 1.02, -7.6 + abs(x) * 2.4 + (i % 2) * 1.1, -k['wide'] * 0.96), 2, 2.1, 'red') for i, x in enumerate(np.linspace(-1, 1, 8))]; spikes('rust')(b, k, w, sh)
def one_pad(b, k, w, sh): b.ball((-w, sh + 0.6, 0), (3.1, 2.3, 3), 'rust'); b.part2(); b.rod((-w - 0.6, sh + 2, 0), (-w - 2.4, sh + 5, 0), 1, 0.4, 'bone')
def bones(b, k):
    w, t = k['wide'], k['torso']; b.rod((0, -0.5, -1.4), (0, t, -1), 1.2, 1.2, 'bone'); b.ball((0, 0, 0), (w * 0.72, 1.9, w * 0.5), 'bone')
    b.g += 1; b.ball((0, t * 0.62, -0.2), (w * 0.62, t * 0.34, w * 0.42), 'black')
    for i in range(4):
        y = t * (0.38 + i * 0.17); q = w * (0.72 + i * 0.09); b.g += 1
        for a in np.linspace(0.32, 2 * math.pi - 0.32, 22): b.ball((math.sin(a) * q, y - (math.cos(a) + 1) * 0.5, math.cos(a) * q * 0.68), 0.55, 'bone')
    b.rod((0, t * 0.36, w * 0.56), (0, t * 0.9, w * 0.6), 0.8, 0.9, 'bone')
def rag(m):
    def f(b, k): b.g += 1; skirt(m, 7, 5)(b, k)
    return f
def tail(b, k, w, sh):
    p = np.array((0, 0.4, -2.6)); r = 3.3
    for i in range(9): q = p + np.array((math.sin(i * 0.5) * 0.9, -1.35 + i * 0.16, -1.9)); b.rod(p, q, r, r * 0.86, k['skin']); p = q; r *= 0.86
    b.g += 1; [b.rod((0, sh * (0.9 - i * 0.24), -k['wide'] * 0.7), (0, sh * (0.95 - i * 0.24) + 1, -k['wide'] - 2.6), 1.1, 0.4, 'spot') for i in range(4)]; b.g += 1; b.ball((w, sh + 0.4, 0), (2.9, 2.2, 2.8), 'bone')
def troll_body(b, k): w, t = k['wide'], k['torso']; b.ball((0, t * 0.3, 0.8), (w * 0.94, t * 0.48, w * 0.86), k['skin']); b.ball((0, t * 0.74, -0.8), (w * 1.06, t * 0.42, w * 0.8), k['skin']); b.g += 1; [b.ball((x * w, t * y, -w * 0.72), (2.6, 2.2, 1.6), 'stone') for x, y in ((-0.5, 0.9), (0.1, 1), (0.55, 0.8), (-0.1, 0.7), (0.4, 0.5))]
def spark(m, m2):
    def f(b, up, go, Rh, Lh):
        q = up * (1 - min(1, go * 2))
        if q > 0.25: b.g += 1; c = (np.array(Rh) + np.array(Lh)) / 2 + np.array((0, 5, 2)); b.ball(c, 3.4 * q, m); b.ball(c + np.array((0, 0, 1.6)), 2.2 * q, m2)
    return f


GOB = dict(hs=1.1, hip=7, torso=8.6, wide=4.9, hipw=2.2, leg=1.75, arml=8.4, armr=1.45, skin='goblin', cloth='leather', vest='leather', shin='goblin', pants='dark', shoe='goblin', neck=1.2, jut=2, lean=0.2, head=goblin_head, stride=4, hem=3)
ORC = dict(hs=1.32, S=1.25, hip=9.6, torso=12.4, wide=7.5, hipw=3.6, leg=3, arml=11.8, armr=2.35, skin='orc', cloth='leather', vest='orc', pants='dark', shin='leather', shoe='dark', neck=1, jut=3, lean=0.16, head=orc_head, stride=5.4, hem=5)
SKE = dict(hs=1.22, hip=9.6, torso=10, wide=5.2, hipw=2.3, leg=1.1, arml=10.5, armr=1.05, skin='bone', body=bones, neck=1.8, jut=0.8, lean=0.06, head=skull_head, shoe='bone', pants='bone', shin='bone', stride=4.8)
KIND = {
    'goblin': dict(GOB, arm='chop', tool=knife, wear=strap('rust'), pads=one_pad, hat='pot'),
    'goblin_bow': dict(GOB, skin='goblin3', shin='goblin3', shoe='goblin3', cloth='dark', vest='leather', arm='bow', wear=strap('wood'), pads=quiver, hat='hood', hatc='red', bows=0.78),
    'goblin_spear': dict(GOB, skin='goblin2', shin='goblin2', shoe='goblin2', cloth='red', vest='goblin2', arm='throw', tool=spear, wear=strap('leather'), pads=lances, hat='band', hatc='red'),
    'goblin_bomb': dict(GOB, wide=5.6, cloth='dark', vest='rust', arm='throw', tool=bomb, carry=(0, 1, 0.1), level=(0, 1, 0), wear=strap('gold'), pads=pack, hat='goggles'),
    'goblin_shaman': dict(GOB, skin='goblin3', shin='goblin3', shoe='goblin3', cloth='purple', vest='purple', sleeve='purple', arm='staff', tool=staff, wear=skirt('purple', 9, 6), pads=lambda b, k, w, sh: [b.ball((math.sin(a) * 4.6, sh - 0.4 + math.cos(a) * -1.2, math.cos(a) * 4.4), 1, 'bone') for a in np.linspace(-1.3, 1.3, 7)], hat='skull', glow=spark('green', 'green2')),
    'orc': dict(ORC, arm='chop', tool=cleaver, wear=strap('iron'), pads=spikes('rust'), hat='knot'),
    'orc_axe': dict(ORC, skin='orc2', vest='orc2', cloth='fur', hip=9.8, torso=12, wide=7.1, arm='throw', tool=hatchet, carry=(0.05, 0.6, 0.8), level=(0, 0.9, -0.4), wear=strap('leather'), pads=lambda b, k, w, sh: [b.ball((e * w, sh + 0.8, 0), (3.2, 2.4, 3.1), 'fur') for e in (-1, 1)], hat='mohawk'),
    'orc_chief': dict(ORC, hs=1.3, S=1.4, hip=10.8, torso=14.4, wide=8.8, hipw=4, leg=3.3, arml=13.4, armr=2.8, skin='orc3', vest='dark', cloth='red', sleeve='orc3', glove='iron', arm='two', tool=axe, wear=strap('gold'), pads=furcape, hat='horns', hem=6),
    'skeleton': dict(SKE, arm='chop', tool=sword, wear=rag('blue'), pads=lambda b, k, w, sh: b.ball((-w, sh + 0.6, 0), (2.8, 2.1, 2.7), 'rust'), hat='helm'),
    'skeleton_bow': dict(SKE, arm='bow', wear=rag('dark'), pads=quiver, hat='hood', hatc='dark', eye='eyeR', bows=0.95),
    'lizard': dict(hs=1.12, hip=9, torso=12.4, wide=6, hipw=2.9, leg=2.5, arml=11, armr=1.8, skin='lizard', cloth='belly', vest='belly', shoe='lizard', neck=2.2, jut=2.6, lean=0.24, head=lizard_head, stride=5, arm='throw', tool=spear, wear=skirt('leather', 8, 5), pads=tail),
    'troll': dict(hs=1.35, S=1.5, hip=10.6, torso=16, wide=10, hipw=4.6, leg=3.9, arml=17, armr=3.4, skin='troll', body=troll_body, neck=-1.5, jut=6, lean=0.26, head=troll_head, stride=6, arm='lift', tool=rock, wear=skirt('fur', 9, 6), pants='troll', shin='troll', shoe='troll'),
    'golem': dict(hs=1.05, chunk=True, S=1.4, hip=9.6, torso=17, wide=10, hipw=5, leg=3.5, arml=17.5, armr=2.9, skin='stone', body=golem_body, neck=-0.6, jut=3.4, lean=0.12, head=golem_head, stride=5, arm='lift'),
}


def spider(anim, f):
    r = Rig(); ph = f / 12 * 2 * math.pi; walk, hit = anim == 'đi', anim == 'đánh'; up = min(1, f / 6) if hit else 0; go = max(0, (f - 6) / 5) if hit else 0; rear = ease(up) * (1 - ease(min(1, go * 2.2)))
    b = r.sub((0, 8.4 + math.sin(ph * (2 if walk else 1)) * (0.5 if walk else 0.35), 0), rot('x', -0.42 * rear + 0.2 * (go > 0) * (1 - go))); b.g = 1
    b.ball((0, 3.4, -9), (7.6, 6.6, 8.6), 'spider'); b.g = 2; b.ball((0, 0.4, 2.2), (5, 3.9, 5.2), 'spider')
    b.g = 3
    for z, x in ((-6, 0), (-9.6, 0), (-13, 0)): b.ball((x, 9.4 - abs(z + 9) * 0.32, z), (2.2 if z == -9.6 else 1.6, 1.1, 1.5), 'spot')
    for e in (-1, 1): b.ball((e * 4.6, 7.4, -9.6), (1.4, 1.5, 1.9), 'spot'); b.ball((e * 1.4, 1.7, 7), 0.95, 'eyeR'); b.ball((e * 3.2, 2.2, 5.8), 0.8, 'eyeR'); b.rod((e * 1.4, -1.2, 6.6), (e * 0.9, -4 - rear, 8), 1.2, 0.5, 'bone')
    if rear > 0.3: b.ball((0, -2, 9.4), 2.6 * rear, 'green'); b.ball((0, -2, 10.6), 1.6 * rear, 'green2')
    for e in (-1, 1):
        for i in range(4):
            r.g += 10; a = (0.62 - i * 0.42); p = ph + (i % 2) * math.pi + (0 if e > 0 else math.pi); st, li = (math.sin(p) * 3, max(0, math.cos(p)) * 3) if walk else (0, 0)
            base = b.to((e * 3.6, 0.4, 4 - i * 1.9)); L = 15.5 - (i in (1, 2)) * 1.2; foot = np.array((e * math.cos(a) * L, li + 0.6, 2 + math.sin(a) * L * 1.15 + st)); fr = rear if i == 0 else 0
            foot = mix(foot, (e * 8, 17, 12), fr); knee = mix(base, foot, 0.42) + np.array((e * 1.4, 7.6 - fr * 1.5, 0)); r.rod(base, knee, 1.45, 1.2, 'spider'); r.rod(knee, foot, 1.15, 0.6, 'spider')
    return r


def rig(name, anim, f):
    if name == 'spider': return spider(anim, f)
    if name in KIND: return biped(KIND[name], anim, f)
    import beasts
    return beasts.RIGS[name](anim, f)


def sheet(name):
    out = Image.new('RGBA', (N * 12, N * 24))
    for q, anim in enumerate(('đứng', 'đi', 'đánh')):
        for f in range(12):
            r = rig(name, anim, f)
            for d in range(8): out.paste(Image.fromarray(draw(r, -d * math.pi / 4)), (f * N, (q * 8 + d) * N))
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
    """Đồ bay (public/assets/env/shots.png), mỗi ô 64 px, mũi quay sang phải: tên, lao, rìu, bom, đá, cầu phép x2, nọc x2, tơ, sóng đá x2, lửa x2, hồn x2, lông vũ, bào tử, rễ, gai băng, mây độc x2."""
    out = Image.new('RGBA', (N * 22, N)); side = aim((1, 0, 0))
    def arrow(w): w.rod((0, -9, 0), (0, 7, 0), 0.62, 0.62, 'wood'); w.rod((0, 7, 0), (0, 10.5, 0), 1.35, 0.4, 'iron'); [w.bar((e * 1.1, -9.5, 0), (e * 1.1, -5.5, 0), 0.7, 0.4, 'red') for e in (-1, 1)]
    for i, (f, up) in enumerate(((arrow, 0), (lambda w: spear(w), -3.5), (hatchet, -3), (bomb, -4), (rock, -4))):
        r = Rig(); w = r.sub((up if i < 2 else 0, 28 + (up if i > 1 else 0), 0), side if i < 2 else np.eye(3)); f(w); out.paste(Image.fromarray(draw(r, 0, 0)), (i * N, 0))
    for i in range(4): r = Rig(); w = r.sub((0, 28, 0), np.eye(3)); w.g = 1; orb(w, i % 2, 2.2, 'green' if i < 2 else 'spider', 'green2' if i < 2 else 'green'); out.paste(Image.fromarray(draw(r, 0, 0)), ((5 + i) * N, 0))
    r = Rig(); web(r.sub((0, 28, 0), np.eye(3))); out.paste(Image.fromarray(draw(r, 0, 0)), (9 * N, 0))
    rng = np.random.default_rng(3)
    for i in range(2):                                             # sóng đá của golem: dãy đá nhọn trồi lên
        r = Rig(); w = r.sub((0, 22, 0), np.eye(3))
        for x, h in ((-11, 7), (-6.5, 12), (-1, 17), (4.5, 13), (10, 8)): w.g += 1; h += (x * 1.3 + i * 5) % 4 - 2; x += rng.uniform(-1, 1); w.rod((x, 0, 0), (x * 1.12, h, rng.uniform(-1, 1)), 3.2, 0.9, 'stone')
        for _ in range(8): w.g += 1; w.ball((rng.uniform(-14, 14), rng.uniform(-1, 2.5), 4), rng.uniform(1.2, 2.4), 'fur')
        out.paste(Image.fromarray(draw(r, 0, 0)), ((10 + i) * N, 0))
    def put(i, f, y=28): r = Rig(); w = r.sub((0, y, 0), np.eye(3)); w.g = 1; f(w); out.paste(Image.fromarray(draw(r, 0, 0)), (i * N, 0))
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
    with Pool(min(4, os.cpu_count())) as p: print(p.map(sheet, sys.argv[1:] or [*KIND, 'spider', *__import__('beasts').RIGS], 1))
