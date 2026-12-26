"""Vẽ tờ hình quái (goblin, orc, xương, thằn lằn, nhện, troll) vào public/assets/anim8.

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
DIM = 0.84      # ảnh sáng của game đẩy màu lên, nên bảng màu vẽ tối hơn một chút cho bằng người trong game
RAMP = {k: [tuple(int(c * DIM) for c in h) for h in hexes(v)] for k, v in {
    'goblin': '2a3a1a 456022 67892f 8cad41 b4d062', 'goblin2': '33401c 55662a 7b8a3a a1ab50 c9cd74', 'goblin3': '1f3a2b 305c3e 478253 69a66a 99c98a',
    'orc': '22332a 355040 4f7254 6f9268 97b381', 'orc2': '2f3329 4d5138 6e7149 91925f b6b37e', 'orc3': '1d2b2b 2f4643 48655c 678776 90aa93',
    'troll': '2a2f39 434d5a 61707b 86969b b0bfbb', 'lizard': '15323a 21535a 327778 54a092 8ccbb0', 'belly': '5a4a30 85703f b09a5a d0be80 e9deac',
    'spider': '1b1420 31243a 4e3a56 73577a a483a2', 'spot': '5c1420 8f2028 c23a2e e8683c ffa45c',
    'leather': '2a1811 482a1a 694026 8b5b34 b07f4d', 'dark': '1b1518 30272a 4a3d3d 675753 897870', 'red': '39111a 5f1c20 8b2e29 b34b37 d3764d', 'blue': '18233d 27395c 3b5680 5c7ca3 8fabc4',
    'purple': '26163a 40265c 5f3b82 8459a6 b184c9', 'iron': '22252d 424957 69737f 98a3ad cfd8db', 'rust': '2b1d1a 50352a 79513a 9e7350 c39b72', 'gold': '4a2f10 7d541b b4822a dcb046 f8dc7c',
    'bone': '463c31 796a53 aa9977 d4c7a0 f2ebd0', 'wood': '2c1b10 4e321c 734f2b 966f3f ba9558', 'fur': '29201b 443529 644f3f 876f58 ad957a', 'stone': '2d2f33 4a4e52 6d7274 939896 bcc0b8', 'gut': 'a89c86 c4baa2 dcd4bd ece6d2 f8f4e6',
}.items()}
FLAT = {'eye': (255, 214, 64), 'eyeR': (255, 82, 48), 'eyeB': (140, 236, 255), 'black': (18, 12, 16), 'mouth': (74, 22, 26), 'fire': (255, 176, 60), 'fire2': (255, 240, 170), 'green': (150, 255, 120), 'green2': (225, 255, 200), 'white': (250, 246, 232)}
LINE = (24, 14, 16)
LIGHT = np.array([-0.42, 0.72, 0.55]); LIGHT /= np.linalg.norm(LIGHT)
YY, XX = np.mgrid[0:N, 0:N]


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
    def ball(self, p, r, m, R=None):
        r = np.array(r if np.ndim(r) else (r, r, r), float); self.items.append(('e', self.to(p), self.M @ (np.eye(3) if R is None else R) * r, m, self.g))
    def box(self, p, h, m, R=None): self.items.append(('b', self.to(p), self.M @ (np.eye(3) if R is None else R) * np.array(h, float), m, self.g))
    def rod(self, a, b, r0, r1, m):
        a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); n = max(2, int(L / max(0.7, min(r0, r1) * 0.7)) + 1)
        for i in range(n): t = i / (n - 1); self.ball(a + (b - a) * t, r0 + (r1 - r0) * t, m)
    def bar(self, a, b, w, d, m):
        """Thanh dẹt từ a tới b."""
        a, b = np.array(a, float), np.array(b, float); self.box((a + b) / 2, (w, np.linalg.norm(b - a) / 2, d), m, aim(b - a))
    def sub(self, p, R):
        s = Rig.__new__(Rig); s.items = self.items; s.M = self.M @ R; s.o = self.to(p); s.g = self.g; s.up = self
        return s


def draw(rig, yaw, tilt=0.24):
    V = rot('x', tilt) @ rot('y', yaw)
    dep = np.full((N, N), -1e9); col = np.zeros((N, N, 3), np.uint8); grp = np.zeros((N, N), int); edge = np.zeros((N, N, 3), np.uint8)
    for kind, c, A, m, g in rig.items:
        c = V @ c; A = V @ A; ext = np.linalg.norm(A, axis=1) if kind == 'e' else np.abs(A).sum(1)
        cx, cy = N / 2 + c[0], FOOT - c[1]
        x0, x1, y0, y1 = max(0, int(cx - ext[0] - 1)), min(N, int(cx + ext[0] + 2)), max(0, int(cy - ext[1] - 1)), min(N, int(cy + ext[1] + 2))
        if x0 >= x1 or y0 >= y1: continue
        try: I = np.linalg.inv(A)
        except np.linalg.LinAlgError: continue
        px = XX[y0:y1, x0:x1] + 0.5 - cx; py = cy - (YY[y0:y1, x0:x1] + 0.5)
        q = I[:, 0, None, None] * px + I[:, 1, None, None] * py; k = I[:, 2]
        if kind == 'e':
            a = k @ k; b = np.tensordot(k, q, 1); cc = (q * q).sum(0) - 1; D = b * b - a * cc; hit = D >= 0
            z = (-b + np.sqrt(np.maximum(D, 0))) / a; u = q + k[:, None, None] * z; n = np.tensordot(I.T, u, 1)
        else:
            with np.errstate(divide='ignore', invalid='ignore'):
                kk = np.where(np.abs(k) < 1e-9, 1e-9, k)[:, None, None]; t1, t2 = (-1 - q) / kk, (1 - q) / kk
            hi, lo = np.maximum(t1, t2), np.minimum(t1, t2); z = hi.min(0); hit = z >= lo.max(0); f = hi.argmin(0)
            s = np.sign(kk[:, 0, 0]); n = np.stack([I.T[i][f] * s[f] for i in range(3)])
        dz = z + c[2]; sl = np.s_[y0:y1, x0:x1]; win = hit & (dz > dep[sl])
        if not win.any(): continue
        dep[sl][win] = dz[win]; grp[sl][win] = g
        if m in FLAT: col[sl][win] = FLAT[m]; edge[sl][win] = FLAT[m]; continue
        n = n / (np.linalg.norm(n, axis=0) + 1e-9); v = np.tensordot(LIGHT, n, 1); lv = np.digitize(v, [-0.28, 0.12, 0.5, 0.86])
        R = np.array(RAMP[m], np.uint8); col[sl][win] = R[lv][win]; edge[sl][win] = R[0]
    # nét trong: điểm nằm sát một phần khác ở gần hơn thì tối đi
    pd = np.pad(dep, 1, constant_values=-1e9); pg = np.pad(grp, 1); dark = np.zeros((N, N), bool); solid = dep > -1e8; near = np.zeros((N, N), bool); ps = np.pad(solid, 1)
    for a, b in ((0, 1), (2, 1), (1, 0), (1, 2)):
        s = np.s_[a:a + N, b:b + N]; dark |= solid & ps[s] & (pg[s] != grp) & (pd[s] > dep + 1.1); near |= ps[s]
    col[dark] = edge[dark]
    im = np.zeros((N, N, 4), np.uint8); im[..., :3] = col; im[..., 3] = solid * 255; rim = near & ~solid; im[rim] = (*LINE, 255)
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
    bob = abs(math.sin(ph)) * 1.2 * S if walk else math.sin(ph) * 0.45
    # chân
    for e in (-1, 1):
        r.part(); p = ph + (0 if e > 0 else math.pi); st = k.get('stride', 4.6)
        fz, fy = (math.sin(p) * st, max(0, math.cos(p)) * 2.8 * S) if walk else ((e * 2.6 * ease(up) if hit else 0), 0)
        hipP = (e * k['hipw'], hip + bob, 0); foot = (e * (k['hipw'] + 0.4), 1.5 * S + fy, fz)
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
    b.g += 1; hd = b.sub((0, tor + k.get('neck', 1.5), k.get('jut', 1.5)), rot('x', -lean * 0.8 + (math.sin(ph) * 0.03)) @ rot('y', tw * 0.8)); hd.g = b.g; k['head'](hd, k); r.g = hd.g + 200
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
    for e in (-1, 1): h.part2(); h.rod((e * 4.8, 4, -0.4), (e * 11.6, 6.4, -2.2), 2.1, 0.55, s); h.ball((e * 2.35, 4.2, 4.3), (1.35, 1.15, 0.9), 'eye'); h.ball((e * 2.2, 4.1, 5.1), 0.55, 'black'); h.ball((e * 1.9, 0.5, 4.9), (0.5, 0.9, 0.5), 'white')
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
    for e in (-1, 1): h.part2(); h.rod((e * 4.8, 4, -0.6), (e * 8.2, 5.6, -1.6), 1.6, 0.5, s); h.ball((e * 2.1, 4, 4.6), (1.05, 0.75, 0.7), 'eyeR'); h.rod((e * 2.6, 0.3, 5.2), (e * 3.1, 3.2, 5.9), 0.95, 0.4, 'white')
    h.part2(); h.box((0, 0.1, 5.4), (2.2, 0.5, 0.4), 'mouth'); hat = k.get('hat')
    if hat == 'knot': h.ball((0, 8.4, -1.4), (2.2, 1.8, 2.4), 'dark'); h.rod((0, 9.6, -2), (0, 11, -5.5), 1.7, 1, 'dark'); h.rod((0, 11, -5.5), (0, 5, -7.2), 1.1, 0.7, 'dark')
    if hat == 'mohawk':
        for i in range(6): h.rod((0, 7.6, 3.4 - i * 1.6), (0, 11.4 - abs(i - 2) * 0.7, 3 - i * 1.8), 1.2, 0.6, 'red')
    if hat == 'horns':
        h.ball((0, 6.2, -0.4), (5.9, 4.1, 5.5), 'iron'); h.box((0, 4.6, 5), (0.8, 2.2, 0.6), 'iron'); h.ball((0, 5, -0.2), (6.1, 0.9, 5.7), 'gold')
        for e in (-1, 1): h.part2(); h.rod((e * 5, 7, -0.4), (e * 10, 9, -0.6), 2, 1.4, 'bone'); h.rod((e * 10, 9, -0.6), (e * 11, 14.5, 0), 1.4, 0.45, 'bone')


def skull_head(h, k):
    h.ball((0, 4.4, -0.3), (5.2, 4.8, 5), 'bone'); h.ball((0, 1.6, 2), (3.4, 2.3, 3), 'bone'); h.part2(); h.box((0, -0.5, 2.6), (2.6, 0.8, 2.2), 'bone')
    for e in (-1, 1): h.ball((e * 2.1, 3.9, 3.7), (1.4, 1.35, 1.3), 'black'); h.ball((e * 2, 3.9, 4.7), 0.62, k.get('eye', 'eyeB'))
    h.ball((0, 2, 4.7), (0.6, 0.8, 0.5), 'black')
    for x in (-1.5, 0, 1.5): h.box((x, 0.4, 4.6), (0.28, 0.6, 0.5), 'black')
    h.part2()
    if k.get('hat') == 'helm': h.ball((0, 7, -0.7), (5.7, 3.4, 5.5), 'rust'); h.rod((0, 9.6, -0.4), (0, 11.4, -0.4), 0.9, 0.5, 'rust')
    if k.get('hat') == 'hood': h.ball((0, 5.2, -1.1), (6.1, 5, 5.3), k['hatc']); h.ball((0, 0.4, -1.8), (5, 3, 4), k['hatc'])


def lizard_head(h, k):
    s = k['skin']; h.ball((0, 3.6, 0), (4.4, 4, 4.7), s); h.part2(); h.rod((0, 2.9, 3), (0, 1.9, 9.2), 3, 1.9, s); h.part2(); h.rod((0, 1.1, 3), (0, 0.7, 8.4), 2.2, 1.4, 'belly')
    for e in (-1, 1): h.ball((e * 3.2, 5.1, 2.6), (1.35, 1.35, 1.35), 'eye'); h.ball((e * 3.7, 5.1, 3.5), (0.5, 0.95, 0.5), 'black'); h.ball((e * 0.9, 3.1, 10.4), 0.45, 'black')
    h.part2()
    for i in range(5): h.rod((0, 6.6 - i * 0.7, 1.4 - i * 2), (0, 10.6 - i * 0.9, -1 - i * 2.2), 1.2, 0.4, 'spot')


def troll_head(h, k):
    s = k['skin']; h.ball((0, 3.6, 0), (5.4, 4.9, 5), s); h.ball((0, 0.6, 2.4), (5, 2.9, 4), s); h.part2(); h.ball((0, 4.9, 3.9), (4.4, 1, 1.4), s); h.ball((0, 2.7, 5.6), (2.1, 2, 2), s)
    for e in (-1, 1): h.part2(); h.ball((e * 5.8, 3.4, -0.4), (1.7, 2.3, 1.2), s); h.ball((e * 2.4, 3.7, 4.7), (0.9, 0.7, 0.7), 'eye'); h.rod((e * 3, -0.2, 5.4), (e * 3.4, 2.2, 6), 0.95, 0.45, 'white')
    h.part2(); h.box((0, -0.6, 5.8), (2.6, 0.45, 0.4), 'mouth')
    for x, z in ((-2, -1), (0, -2), (2, -1), (0, 1)): h.rod((x, 7.6, z), (x * 1.6, 11, z - 2.4), 1.5, 0.6, 'fur')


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
    for i in range(4):
        y = t * (0.38 + i * 0.17); q = w * (0.72 + i * 0.09); b.g += 1
        for a in np.linspace(0.32, 2 * math.pi - 0.32, 22): b.ball((math.sin(a) * q, y - (math.cos(a) + 1) * 0.5, math.cos(a) * q * 0.68), 0.72, 'bone')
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


GOB = dict(hip=7, torso=8.6, wide=4.9, hipw=2.2, leg=1.75, arml=8.4, armr=1.45, skin='goblin', cloth='leather', vest='leather', shin='goblin', pants='dark', shoe='goblin', neck=1.2, jut=2, lean=0.2, head=goblin_head, stride=4, hem=3)
ORC = dict(S=1.25, hip=10.5, torso=14, wide=8.4, hipw=3.6, leg=3, arml=13.4, armr=2.8, skin='orc', cloth='leather', vest='orc', pants='dark', shin='leather', shoe='dark', neck=1, jut=3, lean=0.16, head=orc_head, stride=5.4, hem=5)
SKE = dict(hip=11, torso=11, wide=5.2, hipw=2.3, leg=1.1, arml=10.5, armr=1.05, skin='bone', body=bones, neck=1.8, jut=0.8, lean=0.06, head=skull_head, shoe='bone', pants='bone', shin='bone', stride=4.8)
KIND = {
    'goblin': dict(GOB, arm='chop', tool=knife, wear=strap('rust'), pads=one_pad, hat='pot'),
    'goblin_bow': dict(GOB, skin='goblin3', shin='goblin3', shoe='goblin3', cloth='dark', vest='leather', arm='bow', wear=strap('wood'), pads=quiver, hat='hood', hatc='red', bows=0.78),
    'goblin_spear': dict(GOB, skin='goblin2', shin='goblin2', shoe='goblin2', cloth='red', vest='goblin2', arm='throw', tool=spear, wear=strap('leather'), pads=lances, hat='band', hatc='red'),
    'goblin_bomb': dict(GOB, wide=5.6, cloth='dark', vest='rust', arm='throw', tool=bomb, carry=(0, 1, 0.1), level=(0, 1, 0), wear=strap('gold'), pads=pack, hat='goggles'),
    'goblin_shaman': dict(GOB, skin='goblin3', shin='goblin3', shoe='goblin3', cloth='purple', vest='purple', sleeve='purple', arm='staff', tool=staff, wear=skirt('purple', 9, 6), pads=lambda b, k, w, sh: [b.ball((math.sin(a) * 4.6, sh - 0.4 + math.cos(a) * -1.2, math.cos(a) * 4.4), 1, 'bone') for a in np.linspace(-1.3, 1.3, 7)], hat='skull', glow=spark('green', 'green2')),
    'orc': dict(ORC, arm='chop', tool=cleaver, wear=strap('iron'), pads=spikes('rust'), hat='knot'),
    'orc_axe': dict(ORC, skin='orc2', vest='orc2', cloth='fur', hip=10.8, torso=13.2, wide=7.8, arm='throw', tool=hatchet, carry=(0.05, 0.6, 0.8), level=(0, 0.9, -0.4), wear=strap('leather'), pads=lambda b, k, w, sh: [b.ball((e * w, sh + 0.8, 0), (3.2, 2.4, 3.1), 'fur') for e in (-1, 1)], hat='mohawk'),
    'orc_chief': dict(ORC, S=1.4, hip=12, torso=16.4, wide=10, hipw=4.2, leg=3.5, arml=15, armr=3.3, skin='orc3', vest='dark', cloth='red', sleeve='orc3', glove='iron', arm='two', tool=axe, wear=strap('gold'), pads=furcape, hat='horns', hem=6),
    'skeleton': dict(SKE, arm='chop', tool=sword, wear=rag('blue'), pads=lambda b, k, w, sh: b.ball((-w, sh + 0.6, 0), (2.8, 2.1, 2.7), 'rust'), hat='helm'),
    'skeleton_bow': dict(SKE, arm='bow', wear=rag('dark'), pads=quiver, hat='hood', hatc='dark', eye='eyeR', bows=0.95),
    'lizard': dict(hip=9.6, torso=12.4, wide=6, hipw=2.9, leg=2.5, arml=11, armr=1.8, skin='lizard', cloth='belly', vest='belly', shoe='lizard', neck=2.2, jut=2.6, lean=0.24, head=lizard_head, stride=5, arm='throw', tool=spear, wear=skirt('leather', 8, 5), pads=tail),
    'troll': dict(S=1.6, hip=12, torso=18, wide=11, hipw=4.8, leg=4.2, arml=20, armr=3.8, skin='troll', body=troll_body, neck=-1.5, jut=6, lean=0.26, head=troll_head, stride=6, arm='lift', tool=rock, wear=skirt('fur', 9, 6), pants='troll', shin='troll', shoe='troll'),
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


def sheet(name):
    out = Image.new('RGBA', (N * 12, N * 24))
    for q, anim in enumerate(('đứng', 'đi', 'đánh')):
        for f in range(12):
            rig = spider(anim, f) if name == 'spider' else biped(KIND[name], anim, f)
            for d in range(8): out.paste(Image.fromarray(draw(rig, -d * math.pi / 4)), (f * N, (q * 8 + d) * N))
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
    """Đồ bay (public/assets/env/shots.png), mỗi ô 64 px, mũi quay sang phải: tên, lao, rìu, bom, đá, cầu phép x2, nọc x2, tơ."""
    out = Image.new('RGBA', (N * 10, N)); side = aim((1, 0, 0))
    def arrow(w): w.rod((0, -9, 0), (0, 7, 0), 0.62, 0.62, 'wood'); w.rod((0, 7, 0), (0, 10.5, 0), 1.35, 0.4, 'iron'); [w.bar((e * 1.1, -9.5, 0), (e * 1.1, -5.5, 0), 0.7, 0.4, 'red') for e in (-1, 1)]
    for i, (f, up) in enumerate(((arrow, 0), (lambda w: spear(w), -3.5), (hatchet, -3), (bomb, -4), (rock, -4))):
        r = Rig(); w = r.sub((up if i < 2 else 0, 28 + (up if i > 1 else 0), 0), side if i < 2 else np.eye(3)); f(w); out.paste(Image.fromarray(draw(r, 0, 0)), (i * N, 0))
    for i in range(4): r = Rig(); w = r.sub((0, 28, 0), np.eye(3)); w.g = 1; orb(w, i % 2, 2.2, 'green' if i < 2 else 'spider', 'green2' if i < 2 else 'green'); out.paste(Image.fromarray(draw(r, 0, 0)), ((5 + i) * N, 0))
    r = Rig(); web(r.sub((0, 28, 0), np.eye(3))); out.paste(Image.fromarray(draw(r, 0, 0)), (9 * N, 0))
    out.save(os.path.join(OUT, '../env/shots.png'))


if __name__ == '__main__':
    shots()
    with Pool(min(4, os.cpu_count())) as p: print(p.map(sheet, sys.argv[1:] or [*KIND, 'spider'], 1))
