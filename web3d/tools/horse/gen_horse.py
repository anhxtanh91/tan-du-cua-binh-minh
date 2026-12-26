"""Vẽ con ngựa pixel cho game: dựng khung xương bằng các quả cầu, chiếu xuống lưới điểm ảnh ở năm hướng nhìn, tô bốn sắc phẳng và viền sẫm như dân làng.

Ảnh ra không phải màu thật mà là mã: R = vùng * 12, G = sắc (0 sáng .. 3 tối) * 60, B = 255 nếu điểm đó che trước người cưỡi.
Game tô màu lông, yên cương và ghép người cưỡi lúc chạy (src/horse/sprite.js), nên một ảnh này ra mọi màu lông và mọi người cưỡi.
Hàng: năm hướng S, SE, E, NE, N của từng bộ; hướng tây do game lật ngang.

Chạy: python3 tools/horse/gen_horse.py  ->  public/assets/hd2d/animals/horse.png, src/horse/sheet.json
"""
import json
import math
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
W, H, FOOT = 76, 72, 66          # ô ảnh; FOOT: hàng chân
PITCH = math.radians(24)
ZONES = ["coat", "low", "mane", "hoof", "sock", "muzzle", "blaze", "patch", "saddle", "cloth", "strap", "pants", "boot", "eye", "ear", "ink", "star", "tail"]
Z = {k: i + 1 for i, k in enumerate(ZONES)}
YAW = [90, 45, 0, -45, -90]      # S, SE, E, NE, N: hướng mũi ngựa so với bên phải
LIGHT = np.array([-0.42, 0.78, 0.46])
LIGHT = LIGHT / np.linalg.norm(LIGHT)


def lerp(a, b, t):
    return tuple(p + (q - p) * t for p, q in zip(a, b))


def ik(a, b, l1, l2, bend):
    """Khớp giữa của chân từ a tới b trong mặt phẳng dọc thân; bend 1: gối gập ra trước, -1: ra sau."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    d = max(1e-3, min(math.hypot(dx, dy), (l1 + l2) * 0.999))
    k = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    h = math.sqrt(max(0, l1 * l1 - k * k))
    ux, uy = dx / d, dy / d
    return (a[0] + ux * k - uy * h * bend * -1 * -1, a[1] + uy * k + ux * h * bend, (a[2] + b[2]) / 2)


class Rig:
    def __init__(self):
        self.balls = []          # x, y, z, r, vùng, thứ tự mảnh

    def ball(self, p, r, zone, part=0, lift=0.0):
        self.balls.append((p[0], p[1], p[2], r, zone, part, lift))

    def limb(self, a, b, ra, rb, zone, part=0, step=0.6, lift=0.0):
        n = max(1, int(math.dist(a, b) / step))
        for i in range(n + 1):
            t = i / n
            self.ball(lerp(a, b, t), ra + (rb - ra) * t, zone(t) if callable(zone) else zone, part, lift)


def horse(pose):
    """pose: dict các góc và chỗ đặt chân. Trả về Rig, x về phía mũi, y lên, z sang trái."""
    R = Rig()
    P = dict(bob=0, pitch=0, neck=52, nod=-38, tail=(-5, -11), sway=0, feet=[(0, 0)] * 4, gear=0, rider=0, ears=0, twist=0)
    P.update(pose)
    P["bob"] += 2
    pitch = math.radians(P["pitch"])
    piv = P.get("pivot", (0, 22))

    def B(x, y, z=0):            # điểm trên thân, xoay theo độ chồm của thân
        dx, dy = x - piv[0], y - piv[1]
        c, s = math.cos(pitch), math.sin(pitch)
        return (piv[0] + dx * c - dy * s, piv[1] + dx * s + dy * c + P["bob"], z)
    coat = "coat"
    # thân: mông, bụng, ngực
    R.limb(B(-9, 24.2), B(0, 22.8), 6.6, 6.1, coat)
    R.limb(B(0, 22.8), B(9.5, 23.6), 6.1, 6.5, coat)
    R.limb(B(-10.5, 23), B(-9, 24.5), 6.2, 6.6, coat)
    R.limb(B(10, 22), B(12, 24.5), 5.6, 5.0, coat)
    R.limb(B(-4, 19.5), B(6, 19.4), 4.6, 4.8, "low")
    # cổ và đầu
    na = math.radians(P["neck"]) + pitch * 0.6
    base = B(11.5, 26)
    top = (base[0] + math.cos(na) * 12.5, base[1] + math.sin(na) * 12.5, P["twist"])
    R.limb(base, top, 5.3, 3.3, coat, 1)
    ha = math.radians(P["nod"]) + pitch * 0.35
    dx, dy = math.cos(ha), math.sin(ha)
    poll = (top[0] + 0.6, top[1] + 0.6, top[2])
    nose = (poll[0] + dx * 11.6, poll[1] + dy * 11.6, poll[2] + P["twist"] * 0.35)
    R.limb(poll, lerp(poll, nose, 0.55), 4.2, 3.4, coat, 2)
    R.limb(lerp(poll, nose, 0.5), lerp(poll, nose, 0.82), 3.2, 2.6, coat, 2)
    R.limb(lerp(poll, nose, 0.82), nose, 2.7, 2.4, "muzzle", 2)
    up = (-dy, dx)
    for i in range(7):           # vệt trắng dọc sống mũi
        q = lerp(poll, nose, 0.18 + i * 0.1)
        r = 4.0 - i * 0.26
        R.ball((q[0] + up[0] * r * 0.72, q[1] + up[1] * r * 0.72, q[2]), 1.15, "blaze" if i else "star", 2)
    for s in (-1, 1):
        e = lerp(poll, nose, 0.3)
        R.ball((e[0] + up[0] * 1.0, e[1] + up[1] * 1.0, e[2] + s * 3.4), 1.05, "eye", 2, 0.6)
        n = lerp(poll, nose, 1.0)
        R.ball((n[0] + up[0] * 0.6 + dx * 1.2, n[1] + up[1] * 0.6 + dy * 1.2, n[2] + s * 1.3), 0.6, "eye", 2, 0.7)
        ea = math.radians(P["ears"])
        r0 = (poll[0] - 0.6, poll[1] + 2.6, poll[2] + s * 2.2)
        r1 = (r0[0] - 1.0 * math.sin(ea) * 4 + 0.4, r0[1] + 4.4 * math.cos(ea), r0[2] + s * 0.5)
        R.limb(r0, r1, 1.35, 0.5, coat, 3, 0.4)
    # bờm dọc gáy, chỏm tóc trước trán
    nx, ny = -math.sin(na), math.cos(na)
    for i in range(12):
        t = i / 11
        q = lerp(base, top, t * 1.04)
        r = 5.0 - 1.9 * t
        fl = P["sway"] * (0.6 + 0.4 * math.sin(i * 1.7))
        R.limb((q[0] + nx * r, q[1] + ny * r, q[2]), (q[0] + nx * (r + 0.4) - 1.6 - fl, q[1] + ny * r - 2.4, q[2] + 1.8), 1.7, 1.0, "mane", 1, 0.5)
    R.limb((poll[0] + 0.4, poll[1] + 3.4, poll[2]), (poll[0] + 2.7, poll[1] + 1.8, poll[2]), 1.3, 0.8, "mane", 2, 0.4)
    # đuôi
    t0 = B(-15.6, 26.5)
    tx, ty = P["tail"]
    t1 = (t0[0] + tx * 0.6 - 1.4, t0[1] + ty * 0.35 + 0.8, 0)
    t2 = (t0[0] + tx, t0[1] + ty, P["sway"] * 0.5)
    t3 = (t0[0] + tx * 1.25, t0[1] + ty * 1.5, P["sway"])
    R.limb(t0, t1, 1.4, 2.0, "tail", 4)
    R.limb(t1, t2, 2.0, 2.2, "tail", 4)
    R.limb(t2, t3, 2.2, 0.8, "tail", 4)
    # chân: 0 sau trái, 1 sau phải, 2 trước trái, 3 trước phải; feet: (lệch dọc, nhấc)
    for i, (fx, fy) in enumerate(P["feet"]):
        s = 1 if i % 2 == 0 else -1
        hind = i < 2
        part = 10 + i
        hip = B(-9.5 if hind else 9.8, 20.5 if hind else 19.5, s * 3.3)
        x0 = (-11.4 if hind else 10.0)
        foot = P.get("abs", {}).get(i) or (x0 + fx, 1.4 + fy, s * 3.0)
        fet = (foot[0] - 0.7, foot[1] + 2.2, foot[2])
        l1, l2 = (10.0, 9.5) if hind else (9.3, 9.0)
        d = math.dist(hip[:2], fet[:2])
        if d > l1 + l2:          # với không tới thì co bàn chân lên
            k = (l1 + l2) / d
            fet = (hip[0] + (fet[0] - hip[0]) * k, hip[1] + (fet[1] - hip[1]) * k, fet[2])
            foot = (fet[0] + 0.7, fet[1] - 2.2, fet[2])
        mid = ik(hip, fet, l1, l2, -1 if hind else 1)
        R.limb(hip, mid, 4.9 if hind else 3.5, 2.0 if hind else 1.8, coat, part)
        R.limb(mid, fet, 1.75, 1.35, lambda t: "sock" if t > 0.42 else coat, part)
        R.ball(fet, 1.5, "sock", part)
        R.limb((foot[0] - 0.1, foot[1] + 0.9, foot[2]), (foot[0] + 0.5, foot[1] - 0.1, foot[2]), 1.5, 1.75, "hoof", part, 0.4)
    if P["gear"]:
        for a in range(-7, 8):   # tấm lót và yên
            t = a / 7 * 1.25
            for x in np.arange(-5.4, 4.3, 0.7):
                yy, zz = 22.9 + math.cos(t) * 6.55, math.sin(t) * 6.5
                R.ball(B(x, yy, zz), 0.95, "cloth", 5, 0.5)
            if abs(t) < 0.95:
                for x in np.arange(-3.6, 2.6, 0.7):
                    R.ball(B(x, 23.2 + math.cos(t) * 7.0, math.sin(t) * 6.6), 1.0, "saddle", 5, 0.9)
        R.limb(B(-4.0, 30.6, -2.2), B(-4.0, 30.6, 2.2), 1.3, 1.3, "saddle", 5, 0.5, 0.9)
        R.limb(B(2.6, 30.4, -1), B(2.6, 30.4, 1), 1.2, 1.2, "saddle", 5, 0.5, 0.9)
        for a in range(-14, 15):  # đai bụng
            t = a / 14 * math.pi
            R.ball(B(1.6, 21.6 + math.cos(t) * 7.0, math.sin(t) * 6.4), 0.6, "strap", 5, 0.4)
        # dây cương trên đầu, dây kéo về yên
        for a in range(12):
            t = a / 12 * 2 * math.pi
            for k, r in ((0.68, 3.2), (0.1, 4.4)):
                q = lerp(poll, nose, k)
                R.ball((q[0] + up[0] * math.cos(t) * r, q[1] + up[1] * math.cos(t) * r, q[2] + math.sin(t) * r), 0.5, "strap", 2, 0.4)
        for s in (-1, 1):
            q = lerp(poll, nose, 0.68)
            e = lerp(poll, nose, 0.12)
            R.limb((q[0], q[1], q[2] + s * 3.3), (e[0], e[1], e[2] + s * 4.2), 0.5, 0.5, "strap", 2, 0.5, 0.4)
            R.limb((q[0], q[1], q[2] + s * 3.0), B(5.4, 31.6, s * 1.6), 0.45, 0.45, "strap", 6, 0.6, 0.3)
    if P["rider"]:
        for s in (-1, 1):
            hip, knee, heel = B(-0.6, 30.2, s * 3.0), B(3.6, 25.0, s * 7.0), B(0.8, 18.8, s * 7.2)
            R.limb(hip, knee, 2.7, 2.3, "pants", 7, 0.5, 0.8)
            R.limb(knee, heel, 2.1, 1.7, "boot", 7, 0.5, 0.8)
            R.limb(heel, (heel[0] + 2.9, heel[1] - 0.2, heel[2]), 1.55, 1.2, "boot", 7, 0.5, 0.8)
    return R, B(-0.8, 30.0)


def render(rig, d, seat):
    """Chiếu một dáng theo hướng d ra lưới mã."""
    yaw = math.radians(YAW[d])
    c, s = math.cos(yaw), math.sin(yaw)
    cp, sp = math.cos(PITCH), math.sin(PITCH)
    depth = np.full((H, W), -1e9)
    zone = np.zeros((H, W), int)
    part = np.zeros((H, W), int)
    light = np.zeros((H, W))
    X = np.arange(W) + 0.5
    Y = np.arange(H) + 0.5
    # hướng nhìn thẳng thì chân gần máy quay chạm hàng FOOT
    ahead = {0: 11, 1: 9, 2: 3, 3: 9, 4: 12}[d]
    cx = W / 2

    def proj(x, y, z):
        wx, wz = x * c + z * s, x * s - z * c
        # z của khung xương là bên trái ngựa: quay mũi về người xem thì bên trái nằm bên phải màn hình
        return cx + wx, FOOT - (y * cp - (wz - ahead) * sp * 0.62), wz * cp + y * sp
    for x, y, z, r, k, pt, lift in rig.balls:
        u, v, q = proj(x, y, z)
        i0, i1 = max(0, int(u - r - 1)), min(W, int(u + r + 2))
        j0, j1 = max(0, int(v - r - 1)), min(H, int(v + r + 2))
        if i0 >= i1 or j0 >= j1:
            continue
        dx = (X[i0:i1][None, :] - u) / r
        dy = (v - Y[j0:j1][:, None]) / r
        rr = dx * dx + dy * dy
        nz = np.sqrt(np.clip(1 - rr, 0, 1))
        dep = q + nz * r + lift
        sub = depth[j0:j1, i0:i1]
        hit = (rr <= 1) & (dep > sub)
        # pháp tuyến trong hệ máy quay (nghiêng xuống)
        lit = dx * LIGHT[0] + (dy * cp + nz * sp) * LIGHT[1] + (nz * cp - dy * sp) * LIGHT[2]
        sub[hit] = dep[hit]
        zone[j0:j1, i0:i1][hit] = Z[k]
        part[j0:j1, i0:i1][hit] = pt
        light[j0:j1, i0:i1][hit] = lit[hit] if lit.shape == hit.shape else np.broadcast_to(lit, hit.shape)[hit]
    on = zone > 0
    # làm mượt ánh sáng để mảng sắc liền nhau, không lốm đốm theo từng quả cầu
    acc, cnt = np.zeros_like(light), np.zeros_like(light)
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1):
            m = np.roll(np.roll(on & (light > -9), dj, 0), di, 1)
            same = m & (np.roll(np.roll(part, dj, 0), di, 1) == part)
            acc += np.where(same, np.roll(np.roll(light, dj, 0), di, 1), 0)
            cnt += same
    sm = np.where(cnt > 0, acc / np.maximum(cnt, 1), 0)
    shade = np.where(sm > 0.80, 0, np.where(sm > 0.42, 1, np.where(sm > 0.10, 2, 3)))
    # chân bên kia tối đi một sắc cho tách khỏi chân bên này
    if d in (1, 2, 3):
        far = np.isin(part, (10, 12)) if d != 2 else np.isin(part, (10, 12))
        shade = np.where(far, np.minimum(3, shade + 1), shade)
    zone2 = zone.copy()
    # viền trong: mép của mảnh nằm trước đè lên mảnh phía sau
    for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        nb = np.roll(np.roll(depth, dj, 0), di, 1)
        nbz = np.roll(np.roll(zone, dj, 0), di, 1)
        nbp = np.roll(np.roll(part, dj, 0), di, 1)
        edge = on & (nbz > 0) & (nbp != part) & (nb - depth > 2.4) & (zone != Z["eye"])
        shade[edge] = 3
    out = np.zeros((H, W, 4), np.uint8)
    front = np.zeros((H, W), bool)
    if d in (0, 1):              # quay mặt về người xem: cổ và đầu ngựa che trước người cưỡi
        front = on & np.isin(part, (1, 2, 3)) & (depth > proj(*seat)[2] + 2)
    out[..., 0] = np.where(on, zone2 * 12, 0)
    out[..., 1] = np.where(on, shade * 60, 0)
    out[..., 2] = np.where(front, 255, 0)
    out[..., 3] = np.where(on, 255, 0)
    # viền ngoài
    ring = np.zeros_like(on)
    fr = np.zeros_like(on)
    for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        ring |= np.roll(np.roll(on, dj, 0), di, 1)
        fr |= np.roll(np.roll(front, dj, 0), di, 1)
    ring &= ~on
    out[ring] = (Z["ink"] * 12, 0, 0, 255)
    out[ring & fr] = (Z["ink"] * 12, 0, 255, 255)
    u, v, _ = proj(*seat)
    return out, (round(u), round(v))


# ------------------------------------------------------------------ các dáng
def walk(t, n, reach=5.2, lift=3.2):
    feet = []
    for ph in (0.0, 0.5, 0.25, 0.75):
        p = (t / n + ph) % 1
        if p < 0.62:
            feet.append((reach * (1 - 2 * p / 0.62), 0))
        else:
            q = (p - 0.62) / 0.38
            feet.append((reach * (-1 + 2 * q), math.sin(q * math.pi) * lift))
    b = math.sin(t / n * 4 * math.pi)
    return dict(feet=feet, bob=0.35 * b, neck=48 + 3 * b, nod=-42 + 3 * b, sway=math.sin(t / n * 2 * math.pi) * 1.4, tail=(-3.5, -12))


def gallop(t, n):
    """Phi nước đại: hai chân sau đạp, thân vươn, hai chân trước quạt, rồi cả bốn chân co dưới bụng."""
    feet = []
    p0 = t / n
    for i, ph in enumerate((0.0, 0.09, 0.40, 0.52)):
        p = (p0 - ph) % 1
        hind = i < 2
        st = 0.30
        a, b = (12.5, -12.0) if hind else (12.5, -11.0)
        if p < st:
            q = p / st
            feet.append((a + (b - a) * q, 0))
        else:
            q = (p - st) / (1 - st)
            e = q * q * (3 - 2 * q)
            x = b + (a - b) * e
            y = math.sin(min(1, q * 1.08) * math.pi) ** 0.8 * (8.2 if hind else 9.8)
            feet.append((x, y))
    w = math.sin((p0 + 0.02) * 2 * math.pi)
    bob = 1.0 + 1.5 * math.sin((p0 - 0.52) * 2 * math.pi)
    return dict(feet=feet, bob=bob, pitch=5.5 * w, neck=33 + 9 * w, nod=-30 + 6 * w, sway=2.2 + math.sin(p0 * 4 * math.pi), tail=(-10.5, -3 - 2.2 * w), ears=35)


def rear(k, kick=0.0):
    """Chồm hai chân trước: k 0..1."""
    a = 38 * k
    r = math.radians(a)
    px, py = -9.0, 20.0
    f = {}
    for i, (rx, ry) in ((2, (17 + 3 * kick, 13 - 3 * kick)), (3, (18 - 3 * kick, 9 + 4 * kick))):
        x, y = rx, ry
        f[i] = (px + (x) * math.cos(r) - (y - 14) * math.sin(r) + 2, py + x * math.sin(r) + (y - 14) * math.cos(r) + 0, 3.0 if i == 2 else -3.0)
    return dict(pitch=a, pivot=(px, py), feet=[(2.5 * k, 0), (0.5 * k, 0), (0, 0), (0, 0)], abs=f if k > 0.12 else {}, neck=60 - 10 * k, nod=-34 - 14 * k, tail=(-6, -9), sway=2.5 * kick + 1, ears=60 * k)


def buck(k):
    """Đá hậu: chổng mông, hai chân sau tung ra sau."""
    a = -26 * k
    f = {0: (-25 * k - 11 * (1 - k), 21 * k + 1.4 * (1 - k), 3.0), 1: (-23 * k - 11 * (1 - k), 25 * k + 1.4 * (1 - k), -3.0)}
    return dict(pitch=a, pivot=(9.0, 19.0), feet=[(0, 0)] * 2 + [(1.5, 0), (-1, 0)], abs=f if k > 0.12 else {}, neck=30, nod=-62, tail=(-6, 5), sway=3, ears=70)


STAND = [dict(sway=0), dict(sway=1.4, neck=54, nod=-36, tail=(-3.4, -12), ears=12)]
GRAZE = [dict(neck=-34, nod=-68, sway=0.4, feet=[(0, 0), (1, 0), (2.5, 0), (-1.5, 0)]), dict(neck=-31, nod=-74, sway=1.2, tail=(-4.5, -11), feet=[(0, 0), (1, 0), (2.5, 0), (-1.5, 0)])]
WALK = [walk(t, 6) for t in range(6)]
RUN = [gallop(t, 8) for t in range(8)]
LEAP = [dict(gallop(3, 8), pitch=15, bob=3), dict(gallop(3, 8), pitch=1, bob=4.5, feet=[(-9, 7), (-7, 8), (10, 13), (12, 12)]), dict(gallop(3, 8), pitch=-13, bob=3, feet=[(-3, 14), (-1, 14), (12, 5), (9, 7)])]
SETS = {
    "bare": [("stand", 1.1, STAND), ("graze", 1.3, GRAZE), ("walk", 8, WALK), ("run", 15, RUN), ("rear", 6, [rear(0.45), rear(1, 0), rear(1, 1)])],
    "gear": [("stand", 1.1, STAND), ("graze", 1.3, GRAZE), ("walk", 8, WALK), ("run", 15, RUN)],
    "ride": [("stand", 1.1, STAND), ("walk", 8, WALK), ("run", 15, RUN), ("leap", 1, LEAP), ("rear", 6, [rear(0.45), rear(1, 0), rear(1, 1)])],
    "wild": [("buck", 7, [rear(0.5), rear(1, 0), rear(0.4), buck(0.4), buck(1), buck(0.5)])],
}


def main():
    wide = max(sum(len(f) for _, _, f in a) for a in SETS.values())
    sheet = np.zeros((len(SETS) * 5 * H, wide * W, 4), np.uint8)
    info = {"w": W, "h": H, "foot": FOOT, "zones": ZONES, "sets": {}}
    for si, (name, anims) in enumerate(SETS.items()):
        col, table, seats = 0, {}, [[] for _ in YAW]
        for an, fps, frames in anims:
            table[an] = [col, len(frames), fps]
            for f in frames:
                f = dict(f, gear=name in ("gear", "ride"), rider=name in ("ride", "wild"))
                rig, seat = horse(f)
                for d in range(5):
                    im, at = render(rig, d, seat)
                    y = (si * 5 + d) * H
                    sheet[y:y + H, col * W:(col + 1) * W] = im
                    seats[d].append(at)
                col += 1
        info["sets"][name] = {"row": si * 5, "cols": col, "anims": table, **({"seat": seats} if name in ("ride", "wild") else {})}
    Image.fromarray(sheet).save(os.path.join(ROOT, "public", "assets", "hd2d", "animals", "horse.png"))
    os.makedirs(os.path.join(ROOT, "src", "horse"), exist_ok=True)
    with open(os.path.join(ROOT, "src", "horse", "sheet.json"), "w") as f:
        json.dump(info, f, separators=(",", ":"))
    print(sheet.shape)


if __name__ == "__main__":
    main()
