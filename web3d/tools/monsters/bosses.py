"""Vẽ trùm Malakor, Clara và lính của Malakor (hd2d/thrall_combat, guard_combat) bằng chính con rối người ở people.py.

boss_hd/f01..f24: 59 x 50; 1-2 đứng, 3-5 đi, 6 vận phép, 7 giơ kiếm, 8 chém, 9-10 lấy đà, 11-12 nhảy, 13 trụ, 14-16 lướt chém, 17 thu kiếm, 18 đỡ, 19 trúng đòn, 20-21 nổi giận, 22-24 gục và tan.
Chạy: python3 tools/monsters/bosses.py [malakor clara thrall guard]     cần numpy, Pillow
"""
import math, os, sys
import numpy as np
from PIL import Image
import people as P
from people import G, OUT, V3

A = os.path.join(OUT, '..')
def big_sword(blade, edge):
    def f(w): w.rod((0, -3.4, 0), (0, 1, 0), 0.9, 0.9, '#4a3a44'); w.bar((-3, 1.4, 0), (3, 1.4, 0), 0.9, 1, '#8b7a94'); w.g += 1; w.bar((0, 2, 0), (0, 15, 0), 1.8, 1, blade); w.rod((0, 15, 0), (0, 18.6, 0), 1.6, 0.5, blade); w.bar((0, 3, 0.7), (0, 14, 0.7), 0.5, 0.5, edge)
    return f
STEEL, GLOW = big_sword('#8f94a8', '#6b5a9a'), big_sword('!b678e8', '!f0d8ff')
MALAKOR = dict(S=1.2, skin='#2a2036', style='bald', hat='helm', steel='#57506c', slit='d88cff', horns=1, w=6.6, top='#4a4460', chest='#5f587a', sleeve='#4a4460', pads='#6f6790', padbig=1, spikes=1, tail=4, tabard='#6a4596', gem='d88cff', pants='#3b364c', shoe='#3b364c', boot=1, glove='#3b364c', cape='#5a3a86', capew=1.4, capeL=13, armr=2.3, fist=1.9, belt='#8b7a94', buckle='d88cff')
CLARA = dict(S=1.08, skin='#9fc3d8', style='long', hair='#25304a', fem=1, w=4.4, top='#c2d6e0', skirt='#a9c4d4', hem=3.2, flare=6.2, float=1, ragged=1, sleeve='#9fc3d8', armr=1.5, belt='#7f9fb8', veil=1, hollow=1, eye='dff2ff', nobrow=1, drip=1)
GUARD = {**P.PEOPLE['iron_guard'], 'S': 1.12}
THRALL = {**P.PEOPLE['thrall'], 'eye': 'ff6a78'}


def pic(k, d, f=0, sword=None, R=None, D=None, L=None, extra=None, act='idle', **q):
    """Một khung: tay phải R cầm kiếm hướng D, tay trái L, góc nhìn d (số lẻ được)."""
    base = P.pose(k, act, f); u = {**base, **q}
    if R is not None: u['R'] = V3(*R)
    if L is not None: u['L'] = V3(*L)
    if sword: u['tool'], u['dir'] = sword, V3(*D)
    if extra: u['extra'] = extra
    r, S = P.person(k, u, f); return Image.fromarray(G.draw(r, -d * math.pi / 4, S))
def fit(im, w, h, foot=1, cx=0): o = Image.new('RGBA', (w, h)); o.paste(im, (w // 2 - 32 + cx, h - foot - 60)); return o
hx = lambda c: tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
def arc(im, cx, cy, r, a0, a1, c, c2, thick=4):
    """Vệt chém hình lưỡi liềm, dày ở giữa."""
    a = np.array(im); H, W = a.shape[:2]; Y, X = np.mgrid[0:H, 0:W]; d = np.hypot(X - cx, Y - cy); t = ((np.degrees(np.arctan2(Y - cy, X - cx)) - a0) % 360) / (a1 - a0); w = thick * np.sin(np.clip(t, 0, 1) * np.pi)
    m = (t > 0) & (t < 1) & (d < r) & (d > r - w); a[m] = hx(c); a[m & (d > r - w * 0.45)] = hx(c2); return Image.fromarray(a)
def aura(im, c, c2, n=2, seed=1):
    """Lửa tím bốc quanh người."""
    a = np.array(im); full = a[..., 3] > 0; rg = np.random.default_rng(seed); out = full.copy()
    for i in range(n): out |= G.shift(out, 0, 1, False) | G.shift(out, 0, -1, False) | G.shift(out, 1, 0, False)
    H, W = full.shape
    for x in range(W):
        ys = np.where(out[:, x])[0]
        if len(ys): h = int(rg.integers(0, 3 + n * 2) * (0.5 + 0.5 * math.sin(x * 1.3 + seed))); out[max(0, ys[0] - h):ys[0], x] = True
    ring = out & ~full; inner = ring & (G.shift(full, 0, 1, False) | G.shift(full, 0, -1, False) | G.shift(full, 1, 0, False) | G.shift(full, -1, 0, False)); a[ring] = hx(c); a[inner] = hx(c2); return Image.fromarray(a)
def sink(im, t, seed=3, tint=None):
    """Tan dần: rã từng mảng 2 x 2 từ trên xuống."""
    a = np.array(im); H, W = a.shape[:2]; rg = np.random.default_rng(seed); n = np.kron(rg.random((H // 2 + 1, W // 2 + 1)), np.ones((2, 2)))[:H, :W]; ys = np.where(a[..., 3].any(1))[0]; g = (np.arange(H) - ys[0]) / max(1, np.ptp(ys))
    a[(n * 0.6 + g[:, None] * 0.4) < t] = 0; return Image.fromarray(a)
def puddle(im, cx, y, w, c, c2, bumps=()):
    a = np.array(im); H, W = a.shape[:2]; Y, X = np.mgrid[0:H, 0:W]; m = ((X - cx) / w) ** 2 + ((Y - y) / 3.2) ** 2 < 1
    for bx, bh, bw in bumps: m |= (np.abs(X - cx - bx) < bw * np.clip((Y - (y - bh)) / bh, 0, 1) ** 0.8 + 0.3) & (Y > y - bh) & (Y <= y)
    e = m & ~(G.shift(m, 1, 0, False) & G.shift(m, -1, 0, False) & G.shift(m, 0, 1, False) & G.shift(m, 0, -1, False)); a[m] = hx(c); a[e] = hx(c2); return Image.fromarray(a)


def malakor():
    M = MALAKOR; F = []; front = dict(R=(-7.6, 5.4, 4), D=(0, -1, 0.02)); side = 6.6
    F += [fit(pic(M, 0, f, sw, **front), 59, 50) for f, sw in ((0, STEEL), (3, GLOW))]
    F += [fit(pic(M, side + 0.3, f, STEEL, R=(-6.6, 2, 2), D=(-0.2, -0.45, 0.85), act='walk'), 59, 50, cx=-2) for f in (1, 5, 9)]
    F += [fit(aura(pic(M, 0, 2, None, R=(-9, 10, 3), L=(9, 10, 3), nod=-0.1), '7a48b0', 'd88cff', 1, 5), 59, 50)]
    F += [fit(pic(M, side, 0, STEEL, R=(-3, 14.4, 3), D=(-0.35, 0.75, -0.55), two=4, lean=-0.1, legs='brace'), 59, 50, cx=-2)]
    F += [arc(fit(pic(M, side, 0, STEEL, R=(-2, 3.4, 7), D=(0, -0.5, 1), two=3.4, lean=0.34, legs='brace'), 59, 50, cx=-6), 26, 26, 30, -75, 60, 'b678e8', 'f0d8ff', 6)]
    F += [fit(pic(M, side, f, STEEL, R=(-5, 4, -3), D=(-0.2, 0.3, -1), lean=0.4, legs='squat', deep=d, nod=-0.2), 59, 50, cx=2) for f, d in ((0, 2), (6, 3))]
    F += [fit(pic(M, side, f, GLOW, R=(-5, 8, -2), D=(-0.2, 0.35, -1), lean=0.3, legs='run', nod=-0.1), 59, 50, foot=6, cx=4) for f in (2, 4)]
    F += [fit(pic(M, side, 0, GLOW, R=(-5.6, 4.4, 4), D=(-0.1, -0.5, 0.9), lean=0.2, legs='brace'), 59, 50, cx=-4)]
    F += [arc(fit(pic(M, side, f, GLOW, R=(-4, 4, 6), D=(0, 0.02, 1), lean=0.5, legs='run', bob=-1.2, nod=-0.3), 59, 50, cx=-8), 27, 32, 26, 140, 215, 'b678e8', 'f0d8ff', 5 + f) for f in (2, 3)]
    F += [fit(pic(M, side, 0, STEEL, R=(-6.4, 1.6, -2), D=(-0.2, -0.6, -0.6), lean=0.12, legs='brace'), 59, 50, cx=2)]
    F += [fit(pic(M, side, 3, STEEL, R=(-6.4, 1, 1), D=(-0.2, -0.8, 0.4), lean=0.3, legs='squat', deep=2.4, nod=0.2), 59, 50)]
    F += [fit(pic(M, side, 0, STEEL, R=(-3.4, 8, 6.4), D=(0.9, 0.5, 0), lean=-0.06, legs='brace', L=(4, 10, 6)), 59, 50)]
    F += [fit(pic(M, side + 0.7, 0, STEEL, R=(-7.4, 5, -1), D=(-0.6, -0.6, -0.3), L=(7.4, 7, -1), lean=-0.3, nod=-0.3, legs='brace'), 59, 50)]
    F += [fit(aura(pic(M, 0, 0, GLOW, R=(-8, 9, 3), D=(-0.35, 1, 0), L=(8.4, 4, 2), nod=-0.12), c, c2, n, n), 59, 50) for n, c, c2 in ((1, '7a48b0', 'b678e8'), (3, 'b678e8', 'f0d8ff'))]
    kneel = pic(M, 0, 0, STEEL, R=(-5.6, 6, 6), D=(0, -1, 0.05), legs='kneel', lean=0.3, nod=0.5); F += [fit(kneel, 59, 50), puddle(sink(fit(kneel, 59, 50), 0.42), 29, 47, 20, '4a3568', '2a1c3c', ((-9, 12, 3), (8, 15, 3)))]
    F += [puddle(Image.new('RGBA', (59, 50)), 29, 46, 21, '7a48b0', '3a2454', ((-11, 9, 3), (-2, 17, 4), (9, 12, 3)))]
    for i, im in enumerate(F): im.save(f'{A}/boss_hd/f{i + 1:02d}.png')
    assert len(F) == 24


def clara():
    C = CLARA; w = lambda im, y=0: fit(im, 72, 64, foot=3 + y)
    def drops(im, n, seed): a = np.array(im); rg = np.random.default_rng(seed); [a.__setitem__((slice(y, y + 2), x), hx('bfe4f4')) for x, y in zip(rg.integers(14, 58, n), rg.integers(18, 60, n)) if not a[y, x, 3]]; return Image.fromarray(a)
    for i in range(6): t = i / 6 * 2 * math.pi; w(pic(C, 0, i * 2, R=(-5.4, 1.4 + math.sin(t) * 0.5, 3), L=(5.4, 1.4 - math.sin(t) * 0.5, 3), nod=0.12), round(1 + math.sin(t))).save(f'{A}/boss_clara/idle_{i}.png')
    for i, (x, y, z) in enumerate(((6, 6, 5), (8.4, 9, 4), (9, 13, 3), (8, 7, 4))): drops(w(pic(C, 0, i * 3, R=(-x, y, z), L=(x, y, z), nod=(0, -0.08, -0.16, 0)[i], mouth=i in (1, 2)), 2), i * 5, i).save(f'{A}/boss_clara/cast_{i}.png')
    for i, (x, y, z) in enumerate(((5, 13, 1), (4, 16, 1), (6, 4, 8), (6, 2, 6))): drops(w(pic(C, 0, i * 3, R=(-x, y, z), L=(x, y, z), lean=(-0.06, -0.14, 0.3, 0.12)[i], mouth=i in (1, 2)), (2, 4, 0, 1)[i]), (0, 4, 16, 6)[i], i + 9).save(f'{A}/boss_clara/slam_{i}.png')


def combat(name, k, slash, spark, sword=None, shield=None):
    """Tờ 6 x 3 ô 64: hàng đi, hàng đánh (0-1 báo đòn, 2-3 chém, 4-5 thu về), hàng tan biến; quay sang phải."""
    o = Image.new('RGBA', (384, 192)); put = lambda im, c, r: o.paste(im, (c * 64, r * 64)); d = 6.7; kw = dict(sword=sword, extra=shield)
    low = dict(R=(-6.6, 2, 3), D=(-0.1, -0.5, 0.85)) if sword else {}
    for f in range(6): put(pic(k, d, f * 2, act='walk', **kw, **low), f, 0)
    def star(im, x, y): a = np.array(im); [a.__setitem__((y + j, x + i), hx(spark)) for i, j in [(q, 0) for q in range(-3, 4)] + [(0, q) for q in range(-3, 4)]]; return Image.fromarray(a)
    up = dict(R=(-4, 14.4, 2), D=(-0.3, 0.9, -0.3), lean=-0.1, legs='brace') if sword else dict(R=(-4, 12.6, 3), L=(4, 12.6, 3), lean=-0.1); dn = dict(R=(-3, 3, 7.4), D=(0, -0.4, 1), lean=0.34, legs='brace') if sword else dict(R=(-3, 3.6, 8), L=(3, 3.6, 8), lean=0.34)
    im = pic(k, d, 0, **kw, **up); put(im, 0, 1); put(star(im, 46, 14), 1, 1)
    for i in (0, 1): put(arc(pic(k, d, 0, **kw, **dn), 34, 38, 27 + i, -70 + i * 10, 55 + i * 10, *slash, 6 - i * 2), 2 + i, 1)
    for i in (0, 1): put(pic(k, d, i * 3, **kw, **low), 4 + i, 1)
    fall = [pic(k, d, 0, **kw, **low, lean=0.1, nod=0.3), pic(k, d, 0, **kw, **low, legs='kneel', lean=0.34, nod=0.5)]
    for i in range(6): put(fall[0] if i == 0 else sink(fall[1], (i - 1) * 0.19), i, 2)
    o.save(f'{A}/hd2d/{name}.png')
def tower(r, H): c = V3(6.6, 5, 6.4); r.g += 1; r.box(c, (4, 7.4, 0.9), '#6a6288', P.rot('y', 0.35)); r.g += 1; r.box(c + (0.3, 0, 0.9), (2.6, 5.6, 0.6), '#4c4668', P.rot('y', 0.35)); r.g += 1; r.ball(c + (0.5, 0, 1.6), (1.4, 2, 0.8), '!b678e8')


JOBS = dict(malakor=malakor, clara=clara, thrall=lambda: combat('thrall_combat', THRALL, ('e0506a', 'ffc0c8'), 'ff8a92'), guard=lambda: combat('guard_combat', GUARD, ('b678e8', 'f0d8ff'), 'ffd070', STEEL, tower))
if __name__ == '__main__':
    for n in sys.argv[1:] or JOBS: JOBS[n](); print(n)
