"""Vẽ con ngựa pixel cho game: dựng khung xương bằng các quả cầu, chiếu xuống lưới điểm ảnh ở năm hướng nhìn, tô sáu sắc phẳng và viền sẫm.

Lưới mịn gấp đôi nhân vật (K = 2) để có chỗ cho bắp thịt, từng lọn bờm, mắt, yên cương.
Ảnh ra không phải màu thật mà là mã một kênh xám: 0 trống, còn lại 1 + vùng * 12 + sắc (0 sáng .. 5 tối) * 2 + (1 nếu điểm đó che trước người cưỡi).
Game tô màu lông, yên cương và ghép người cưỡi lúc chạy (src/horse/sprite.js), nên một ảnh này ra mọi màu lông và mọi người cưỡi.
Mỗi bộ (bare, gear, ride, wild) một ảnh, năm hướng S, SE, E, NE, N từ trên xuống, mỗi hướng LINES dòng; hướng tây do game lật ngang.

Chạy: python3 tools/horse/gen_horse.py  ->  public/assets/hd2d/animals/horse_*.png, src/horse/sheet.json
"""
import json
import math
import os
from multiprocessing import Pool

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
K = 2                            # điểm ảnh mỗi đơn vị khung xương
W, H, FOOT = 88 * K, 84 * K, 74 * K          # khung vẽ nháp; ảnh ra được cắt sát theo từng bộ
PITCH = math.radians(24)
ZONES = ["coat", "low", "mane", "hoof", "sock", "muzzle", "blaze", "saddle", "cloth", "strap", "pants", "boot", "eye", "ear", "ink", "star", "tail", "shine", "trim", "steel"]
Z = {k: i for i, k in enumerate(ZONES)}
YAW = [90, 45, 0, -45, -90]      # S, SE, E, NE, N: hướng mũi ngựa so với bên phải
LIGHT = np.array([-0.42, 0.78, 0.46])
LIGHT = LIGHT / np.linalg.norm(LIGHT)
STEPS = (0.86, 0.66, 0.42, 0.18, -0.08)
TAU = 2 * math.pi
LINES = 2                        # số dòng ảnh cho mỗi hướng nhìn


def lerp(a, b, t):
    return tuple(p + (q - p) * t for p, q in zip(a, b))


def noise(i, k=0):
    s = math.sin(i * 127.1 + k * 311.7) * 43758.5453
    return s - math.floor(s)


def ik(a, b, l1, l2, bend):
    """Khớp giữa của chân từ a tới b trong mặt phẳng dọc thân; bend 1: gối gập ra trước, -1: ra sau."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    d = max(1e-3, min(math.hypot(dx, dy), (l1 + l2) * 0.999))
    k = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    h = math.sqrt(max(0, l1 * l1 - k * k))
    ux, uy = dx / d, dy / d
    return (a[0] + ux * k - uy * h * bend, a[1] + uy * k + ux * h * bend, (a[2] + b[2]) / 2)


class Rig:
    def __init__(self):
        self.balls = []          # x, y, z, r, vùng, mảnh, nhấc lên trước, sáng thêm
        self.axes = {}           # mảnh: (gốc x, gốc y, góc) để nét lông, thớ thịt dính theo thân chứ không trôi trên hình

    def ball(self, p, r, zone, part=0, lift=0.0, glow=0.0):
        self.balls.append((p[0], p[1], p[2], r, zone, part, lift, glow))

    def limb(self, a, b, ra, rb, zone, part=0, step=0.45, lift=0.0, glow=0.0):
        n = max(1, int(math.dist(a, b) / step))
        for i in range(n + 1):
            t = i / n
            self.ball(lerp(a, b, t), ra + (rb - ra) * t, zone(t) if callable(zone) else zone, part, lift, glow)

    def chain(self, pts, zone, part=0, step=0.45, lift=0.0, glow=0.0):
        """Đoạn cong qua nhiều điểm (x, y, z, r), vuốt trơn kiểu Catmull-Rom."""
        for i in range(len(pts) - 1):
            p0, p1, p2, p3 = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
            n = max(1, int(math.dist(p1[:3], p2[:3]) / step))
            for j in range(n + (i == len(pts) - 2)):
                t = j / n
                q = [0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p0, p1, p2, p3)]
                self.ball(q[:3], max(0.3, q[3]), zone, part, lift, glow)


def horse(pose):
    """pose: dict các góc và chỗ đặt chân. Trả về Rig và chỗ ngồi; x về phía mũi, y lên, z sang trái."""
    R = Rig()
    P = dict(bob=0, pitch=0, neck=52, nod=-38, tail=(-5, -11), sway=0, lash=0, wind=0, feet=[(0, 0)] * 4, gear=0, rider=0, ears=0, ear2=None, twist=0, breath=0, jaw=0, blink=0, wave=0, long=1, toss=None, yaw=0, whip=0)
    P.update(pose)
    P["bob"] += 2
    pitch = math.radians(P["pitch"])
    piv = P.get("pivot", (0, 22))
    br = P["breath"] * 0.35

    def B(x, y, z=0, r=None):    # điểm trên thân, xoay theo độ chồm của thân
        dx, dy = x - piv[0], y - piv[1]
        c, s = math.cos(pitch), math.sin(pitch)
        p = (piv[0] + dx * c - dy * s, piv[1] + dx * s + dy * c + P["bob"], z)
        return p if r is None else (*p, r)
    R.axes[0] = (piv[0], piv[1] + P["bob"], pitch, piv)
    # ---------------------------------------------------------------- thân: mông tròn, lưng hơi võng, vai cao, ngực nở
    R.chain([B(-14.0, 23.6, 0, 4.0), B(-10.6, 24.0, 0, 6.3), B(-5.4, 24.1, 0, 6.1), B(0, 23.0, 0, 6.0 + br), B(5.4, 23.0, 0, 6.2 + br), B(10.0, 23.8, 0, 6.2), B(13.2, 24.0, 0, 4.8)], "coat")
    R.chain([B(-8, 20.4, 0, 3.8), B(-2, 18.7, 0, 4.3 + br), B(4, 18.4, 0, 4.7 + br), B(9.4, 19.6, 0, 4.2)], "low")
    R.chain([B(3.6, 28.0, 0, 1.6), B(7.6, 29.4, 0, 1.9), B(11.0, 29.2, 0, 2.2)], "coat")      # u vai
    for s in (-1, 1):            # bắp thịt nổi hai bên
        R.chain([B(-13.2, 25.4, s * 2.6, 3.0), B(-10.4, 23.6, s * 3.4, 4.2), B(-8.2, 19.8, s * 3.4, 3.5)], "coat", 0, 0.45, 0, 0.05)
        R.chain([B(10.8, 27.6, s * 2.8, 2.4), B(9.8, 23.4, s * 3.7, 3.1), B(10.6, 19.4, s * 3.0, 3.0)], "coat", 0, 0.45, 0, 0.05)
        R.chain([B(13.8, 24.6, s * 1.8, 2.7), B(14.0, 21.6, s * 1.9, 2.5)], "coat", 0)
        for i in range(3):       # xương sườn mờ
            x = -0.8 + i * 1.9
            R.chain([B(x, 25.6, s * 5.5, 0.75), B(x - 0.6, 22.4, s * 6.0, 0.75), B(x - 0.2, 19.8, s * 5.0, 0.6)], "coat", 0, 0.5, 0.0, -0.03)
    # ---------------------------------------------------------------- cổ và đầu
    na = math.radians(P["neck"]) + pitch * 0.6
    base = B(11.3, 25.8)
    cs, sn = math.cos(na), math.sin(na)
    top = (base[0] + cs * 12.6 * P["long"], base[1] + sn * 12.6 * P["long"], P["twist"])
    nx, ny = -sn, cs
    R.axes[1] = (base[0], base[1], na, (0, 0))
    arch = 0.9 if P["neck"] > 0 else -0.4
    mid = lerp(base, top, 0.52)
    mid = (mid[0] + nx * arch, mid[1] + ny * arch, mid[2])
    R.chain([(*base, 5.5), (*lerp(base, mid, 0.55), 4.9), (*mid, 4.05), (*lerp(mid, top, 0.6), 3.45), (*top, 3.2)], "coat", 1)
    R.chain([(base[0] - nx * 2.4, base[1] - ny * 2.4, base[2], 3.4), (mid[0] - nx * 1.7, mid[1] - ny * 1.7, mid[2], 2.6), (top[0] - nx * 0.6, top[1] - ny * 0.6, top[2], 2.3)], "coat", 1, 0.5, 0, -0.05)
    ha = math.radians(P["nod"]) + pitch * 0.35
    dx, dy = math.cos(ha), math.sin(ha)
    ux, uy = -dy, dx             # phía trên sống mũi
    poll = (top[0] + 0.6, top[1] + 0.6, top[2])
    turn = P["twist"] * 0.35 + P["yaw"]
    R.axes[2] = (poll[0], poll[1], ha, (0, 0))

    def F(along, up=0.0, side=0.0):          # điểm trên đầu: dọc mặt, lên phía trán, sang bên
        return (poll[0] + dx * along + ux * up, poll[1] + dy * along + uy * up, poll[2] + turn * along / 11.6 + side)
    R.chain([(*F(-0.4, 0.2), 3.5), (*F(2.4, 0.1), 3.7), (*F(5.4, 0.3), 3.0), (*F(8.4, 0.25), 2.35)], "coat", 2)
    R.chain([(*F(8.2, 0.2), 2.45), (*F(10.4, 0.1), 2.45), (*F(11.8, -0.1), 2.2)], "muzzle", 2)
    j = P["jaw"]
    R.chain([(*F(7.4, -1.3 - j * 0.3), 1.7), (*F(9.6, -1.7 - j * 0.7), 1.45), (*F(11.0, -1.7 - j), 1.2)], "muzzle", 2, 0.45, 0, -0.12)
    for s in (-1, 1):
        R.chain([(*F(1.4, -1.6, s * 1.5), 2.3), (*F(3.4, -1.7, s * 1.5), 2.2)], "coat", 2, 0.45, 0, 0.03)          # má
        R.chain([(*F(4.6, 0.9, s * 1.7), 0.8), (*F(8.0, 0.7, s * 1.5), 0.6)], "coat", 2, 0.45, 0.1, 0.12)       # gò má dọc mặt
        R.ball(F(3.0, 1.55, s * 2.85), 1.15, "coat", 2, 0.1, 0.16)
        if P["blink"]:
            R.limb(F(2.5, 1.1, s * 3.5), F(3.9, 0.9, s * 3.4), 0.42, 0.42, "ink", 2, 0.3, 0.9)
        else:
            R.chain([(*F(2.2, 0.9, s * 3.25), 0.42), (*F(3.1, 0.35, s * 3.3), 0.5), (*F(4.2, 0.8, s * 3.1), 0.4)], "coat", 2, 0.35, 0.75, 0.28)      # mí dưới
            R.limb(F(2.8, 1.15, s * 3.1), F(3.55, 1.1, s * 3.05), 0.85, 0.85, "eye", 2, 0.35, 0.75)
            R.chain([(*F(2.0, 1.5, s * 3.3), 0.36), (*F(3.0, 2.05, s * 3.25), 0.42), (*F(4.4, 1.45, s * 3.0), 0.34)], "ink", 2, 0.3, 1.0)      # mí trên
            R.ball(F(2.95, 1.45, s * 3.45), 0.36, "shine", 2, 1.0)
        R.chain([(*F(10.1, 1.15, s * 1.7), 0.5), (*F(11.0, 1.35, s * 1.7), 0.55), (*F(11.9, 0.7, s * 1.5), 0.45)], "muzzle", 2, 0.35, 0.65, 0.3)      # cánh mũi
        R.limb(F(10.8, 0.6, s * 1.8), F(11.6, 0.2, s * 1.6), 0.55, 0.48, "ink", 2, 0.3, 0.75)               # lỗ mũi
        R.limb(F(9.3, -1.0, s * 2.1), F(11.6, -1.15 - j * 0.3, s * 1.6), 0.3, 0.3, "ink", 2, 0.3, 0.45)       # miệng
        ea = math.radians(P["ears"] if s > 0 or P["ear2"] is None else P["ear2"])
        r0 = (poll[0] - 0.4, poll[1] + 2.5, poll[2] + s * 1.9)
        r1 = (r0[0] - 4.6 * math.sin(ea) + 0.5, r0[1] + 5.0 * math.cos(ea), r0[2] + s * 0.7)
        q = lerp(r0, r1, 0.45)
        R.chain([(*r0, 1.05), (*q, 1.25), (*r1, 0.42)], "coat", 3, 0.4, 0.3)
        R.limb((q[0] + 0.45, q[1] - 0.4, q[2]), (*lerp(q, r1, 0.55)[:2], q[2]), 0.62, 0.34, "ear", 3, 0.35, 1.0)
    for i in range(12):          # vệt trắng dọc sống mũi, đốm giữa trán
        t = i / 11
        R.ball(F(2.2 + t * 7.0, 2.9 - t * 1.3), 1.15 - 0.35 * t, "star" if i < 3 else "blaze", 2)
    # ---------------------------------------------------------------- bờm: từng lọn rủ một bên cổ, gió thổi ngược về sau
    wv, wd = P["wave"], P["wind"]
    N = 30
    for i in range(N):
        t, back = i / (N - 1), i % 2         # lọn lẻ nằm lớp dưới, dài hơn và tối hơn
        c = lerp(base, top, -0.05 + t * 1.08)
        r = 4.9 - 1.75 * t + arch * 0.8 * math.sin(t * math.pi)
        root = (c[0] + nx * r, c[1] + ny * r, c[2] - 0.4 + 0.3 * back)
        ln = 6.2 + 1.8 * noise(i, 3) + 0.9 * back - 1.4 * abs(t - 0.45)
        fl = math.sin(wv * TAU - i * 0.31) * (0.5 + 0.7 * wd) + P["sway"] * 0.35
        # gió 0: rủ xuống bên cổ phía người xem; gió 1: tung về sau
        bend = 0.5 * (noise(i, 7) - 0.5)
        fx, fy, fz = -0.12 - 0.95 * wd + bend * 0.5, -0.86 + 0.72 * wd + fl * 0.10 + 0.2 * back * wd, -0.62 + 0.25 * wd + 0.1 * back
        if P["toss"]:            # rũ bờm: lọn hất bổng, văng sang hai bên; lọn gần vai trễ hơn lọn gần tai
            q, pw = P["toss"]
            g = math.sin(q * TAU - (1 - t) * 1.5 - 0.5 * back)
            fx, fy, fz = fx - pw * (0.35 + 0.5 * g), fy + pw * (0.95 + 0.6 * g + 0.4 * noise(i, 4)), fz + pw * (0.6 + 1.1 * g)
        a1 = (root[0] + fx * ln * 0.45 - fl * 0.25 + bend, root[1] + fy * ln * 0.34 + 0.4, root[2] + fz * ln * 0.8)
        a2 = (root[0] + fx * ln - fl * 0.65, root[1] + fy * ln, root[2] + fz * ln * 0.95)
        R.chain([(*root, 0.9), (*a1, 0.78), (*lerp(a1, a2, 0.6), 0.6), (*a2, 0.28)], "mane", 1, 0.4, 0.75 - 0.4 * back, -0.3 if back else (0.45, -0.12, 0.2)[i // 2 % 3])
        R.ball((root[0], root[1] + 0.2, root[2] + 0.5), 1.1, "mane", 1, 0.3, (0.1, -0.1)[back])
    for i in range(7):           # chỏm tóc trước trán
        s = (i - 3) * 0.55
        q0, q1 = F(-0.6, 3.3, s * 0.5), F(3.2 + 0.7 * (i % 2) - wd, 3.4 - 0.5 * abs(s) + wd * 0.9, s * 0.95 + 0.4 * math.sin(wv * TAU))
        R.chain([(*q0, 0.85), (*lerp(q0, (q1[0], q1[1] + 0.8, q1[2]), 0.55), 0.62), (*q1, 0.3)], "mane", 2, 0.4, 0.8, (0.36, -0.2)[i % 2])
    # ---------------------------------------------------------------- đuôi: chùm lông dài, ngọn trễ hơn gốc
    t0 = B(-16.6, 26.6)
    tx, ty = P["tail"]
    R.chain([(*B(-15.2, 26.2), 1.7), (*t0, 1.45), (t0[0] + tx * 0.35 - 0.8, t0[1] + ty * 0.10 + 0.6, 0, 1.4)], "tail", 4)
    for i in range(22):
        a = i / 22 * TAU * 3
        k = 0.35 + 0.65 * noise(i, 9)
        ox, oz = math.cos(a) * 1.35 * k, math.sin(a) * 1.5 * k
        lag = math.sin(wv * TAU - 0.9) * (0.7 + wd)
        sw, ls = P["sway"], P["lash"]
        ln = 0.82 + 0.3 * noise(i, 5)
        pts = [(t0[0] - 0.3, t0[1] + 0.2, 0, 1.0),
               (t0[0] + tx * 0.55 - 0.9 + ox * 0.6, t0[1] + ty * 0.30 + 0.5, oz * 0.6 + ls * 2.2, 0.9),
               (t0[0] + tx * 0.98 + ox, t0[1] + ty * 0.88 + lag * 0.5, oz + sw * 0.5 + ls * 6.0, 0.82),
               (t0[0] + tx * (0.98 + 0.42 * ln) + ox * 1.1 - lag * 0.35, t0[1] + ty * (0.88 + 0.72 * ln) + lag, oz * 0.7 + sw + ls * 8.5 + P["whip"] * 3, 0.28)]
        R.chain(pts, "tail", 4, 0.45, 0.0, (0.5, -0.2, 0.2, 0.0)[i % 4])
    # ---------------------------------------------------------------- chân: 0 sau trái, 1 sau phải, 2 trước trái, 3 trước phải; feet: (lệch dọc, nhấc)
    for i, (fx, fy) in enumerate(P["feet"]):
        s = 1 if i % 2 == 0 else -1
        hind = i < 2
        part = 10 + i
        hip = B(-9.8 if hind else 10.0, 20.8 if hind else 19.6, s * 3.2)
        x0 = -11.6 if hind else 10.2
        foot = P.get("abs", {}).get(i) or (x0 + fx, 1.3 + fy, s * 3.0)
        # cổ chân: chân nhấc càng cao thì móng càng gập ra sau
        curl = min(1.0, fy / 7.0) if i not in P.get("abs", {}) else 0.55
        ax, ay = 1.35 - 2.5 * curl, 2.7 - 0.9 * curl
        fet = (foot[0] - ax, foot[1] + ay, foot[2])
        l1, l2 = (10.0, 9.4) if hind else (9.2, 8.8)
        d = math.dist(hip[:2], fet[:2])
        if d > l1 + l2:          # với không tới thì co bàn chân lên
            k = (l1 + l2) / d
            fet = (hip[0] + (fet[0] - hip[0]) * k, hip[1] + (fet[1] - hip[1]) * k, fet[2])
            foot = (fet[0] + ax, fet[1] - ay, fet[2])
        m = ik(hip, fet, l1, l2, -1 if hind else 1)
        R.chain([(*hip, 4.7 if hind else 3.4), (*lerp(hip, m, 0.45), 3.7 if hind else 2.75), (*lerp(hip, m, 0.85), 2.05 if hind else 1.75), (*m, 1.75 if hind else 1.7)], "coat", part)
        if hind:                 # gót khuỷu nhô ra sau
            R.ball((m[0] - 0.8, m[1] + 0.55, m[2]), 1.25, "coat", part, 0, 0.04)
        else:
            R.ball((m[0] + 0.35, m[1], m[2]), 1.5, "coat", part, 0, 0.08)
        cut = lerp(m, fet, 0.46)
        R.chain([(*m, 1.65), (*lerp(m, cut, 0.6), 1.22), (*cut, 1.12)], "coat", part)
        R.limb((cut[0] - 0.55, cut[1], cut[2]), (fet[0] - 0.5, fet[1] + 0.6, fet[2]), 0.72, 0.85, "sock", part, 0.45, 0, -0.18)      # gân sau
        R.chain([(*cut, 1.12), (*lerp(cut, fet, 0.6), 1.08), (*fet, 1.5)], "sock", part)
        R.limb((cut[0] + 0.55, cut[1] - 0.4, cut[2] - 0.5), (fet[0] + 0.45, fet[1] + 1.2, fet[2] - 0.5), 0.5, 0.5, "sock", part, 0.45, 0.25, 0.2)      # xương ống bắt sáng
        R.ball((m[0] + 0.5, m[1] + 0.7, m[2] - 0.6), 0.85, "coat", part, 0.35, 0.2)
        R.limb((fet[0] - 0.7, fet[1] - 0.2, fet[2]), (fet[0] - 1.35, fet[1] - 1.0, fet[2]), 0.8, 0.4, "sock", part, 0.4, 0, -0.1)       # túm lông cổ chân
        cor = lerp(fet, foot, 0.62)
        R.limb(fet, cor, 1.3, 1.45, "sock", part, 0.4)
        tip = 1.0 - 1.5 * curl
        for z in (-0.35, 0.35):
            R.limb((cor[0], cor[1] - 0.3, cor[2] + z), (foot[0] + 0.7 * tip, foot[1] - 0.35, foot[2] + z), 1.35, 1.25, "hoof", part, 0.35, 0.4)
            R.limb((cor[0] - 0.5, cor[1] - 0.6, cor[2] + z), (foot[0] - 1.0 * tip, foot[1] - 0.45 + 0.9 * curl, foot[2] + z), 1.1, 1.15, "hoof", part, 0.35, 0.4, -0.12)
        R.limb((cor[0] - 1.1, cor[1] - 0.15, cor[2]), (cor[0] + 1.0, cor[1] + 0.25, cor[2]), 1.0, 1.0, "hoof", part, 0.35, 0.75, 0.35)      # vành móng
    # ---------------------------------------------------------------- yên cương
    if P["gear"]:
        for a in range(-13, 14):
            t = a / 13 * 1.28
            for x in np.arange(-6.0, 4.9, 0.5):
                rim = abs(a) >= 12 or x < -5.6 or x > 4.3
                R.ball(B(x, 22.9 + math.cos(t) * 6.6, math.sin(t) * 6.55), 0.72, "trim" if rim else "cloth", 5, 0.5, (0.25 if (round(x * 2) + a) % 3 == 0 else -0.15) if rim else (0.5 if (round(x * 2) + a) % 5 == 0 or (round(x * 2) - a) % 5 == 0 else -0.1))
            if abs(t) < 0.98:
                for x in np.arange(-3.8, 2.9, 0.5):
                    dip = 0.55 * math.cos((x + 0.4) / 3.3 * math.pi)
                    R.ball(B(x, 23.4 + math.cos(t) * (7.2 - dip * 0.6), math.sin(t) * 6.75), 0.82, "saddle", 5, 0.95, -0.14 if abs(t) > 0.8 else 0.02)
                    if abs(a) == 8 and round(x * 2) % 3 == 0:      # đường chỉ vàng trên cánh yên
                        R.ball(B(x, 23.4 + math.cos(t) * 7.9, math.sin(t) * 7.5), 0.3, "trim", 5, 1.2, -0.1)
        R.chain([B(-4.5, 29.4, -2.8, 0.9), B(-4.9, 31.3, -1.5, 1.05), B(-5.0, 31.7, 0, 1.1), B(-4.9, 31.3, 1.5, 1.05), B(-4.5, 29.4, 2.8, 0.9)], "saddle", 5, 0.4, 1.0, 0.1)
        R.chain([B(2.9, 29.8, -1.7, 0.85), B(3.5, 31.6, 0, 1.0), B(2.9, 29.8, 1.7, 0.85)], "saddle", 5, 0.4, 1.0, 0.1)
        for a in range(-26, 27):  # đai bụng
            t = a / 26 * math.pi
            R.ball(B(1.4, 21.7 + math.cos(t) * 7.0, math.sin(t) * 6.45), 0.55, "strap", 5, 0.4)
        for s in (-1, 1):
            for i in range(8):   # tua vàng dưới tấm lót
                x = -5.6 + i * 1.42
                R.limb(B(x, 24.6, s * 6.75), B(x - 0.15, 23.5 - 0.35 * (i % 2), s * 6.8), 0.42, 0.3, "trim", 5, 0.35, 0.75, 0.15 - 0.3 * (i % 2))
            R.ball(B(1.4, 23.4, s * 7.0), 0.6, "steel", 5, 1.25)
            R.chain([B(6.2, 25.6, s * 5.6, 0.45), B(11.4, 23.0, s * 5.4, 0.45), B(15.6, 21.8, s * 2.4, 0.45), B(16.8, 21.7, 0, 0.45)], "strap", 5, 0.4, 0.8)      # đai ngực
            R.chain([B(-5.4, 25.6, s * 6.0, 0.4), B(-11, 26.0, s * 5.3, 0.4), B(-15.8, 25.6, s * 2.4, 0.4)], "strap", 5, 0.4, 0.8)
            R.ball(B(10.9, 23.1, s * 5.9), 0.75, "steel", 5, 1.2)
            if not P["rider"]:   # bàn đạp treo không
                R.limb(B(0.2, 26.5, s * 6.9), B(0.6, 19.6, s * 7.1), 0.4, 0.4, "strap", 5, 0.4, 1.0)
                R.chain([B(0.6, 19.4, s * 7.2, 0.4), B(-0.5, 17.6, s * 7.2, 0.4), B(1.7, 17.5, s * 7.2, 0.4), B(0.6, 19.4, s * 7.2, 0.4)], "steel", 5, 0.35, 1.1)
        for a in range(26):      # dây cương trên đầu
            t = a / 26 * TAU
            for k, r in ((7.4, 2.75), (0.6, 3.95)):
                R.ball(F(k, 0.2 + math.cos(t) * r, math.sin(t) * r), 0.42, "strap", 2, 0.45)
        for s in (-1, 1):
            R.limb(F(7.4, -0.4, s * 2.9), F(1.0, -0.2, s * 4.0), 0.4, 0.4, "strap", 2, 0.4, 0.55)
            R.ball(F(7.5, -0.6, s * 3.0), 0.72, "steel", 2, 1.1)
            e, h0 = F(7.4, -0.7, s * 3.1), B(5.0, 31.2, s * 1.5)
            q = lerp(e, h0, 0.55)
            R.chain([(*e, 0.36), (q[0], q[1] - 1.7, q[2] + s * 1.3, 0.36), (*h0, 0.36)], "strap", 6, 0.35, 0.5)
    if P["rider"]:
        for s in (-1, 1):
            hip, knee, heel = B(-0.6, 30.2, s * 3.0), B(3.7, 25.2, s * 7.0), B(0.9, 18.6, s * 7.3)
            R.chain([(*hip, 2.7), (*lerp(hip, knee, 0.5), 2.6), (*knee, 2.15)], "pants", 7, 0.45, 0.8)
            R.chain([(*lerp(knee, heel, 0.12), 2.15), (*lerp(knee, heel, 0.5), 2.0), (*heel, 1.5)], "boot", 7, 0.45, 0.85)
            R.limb(lerp(knee, heel, 0.13), lerp(knee, heel, 0.2), 2.35, 2.3, "saddle", 7, 0.3, 0.9, 0.12)
            R.limb(heel, (heel[0] + 3.1, heel[1] - 0.35, heel[2]), 1.45, 1.05, "boot", 7, 0.4, 0.85)
            R.limb((heel[0] - 0.6, heel[1] - 1.55, heel[2]), (heel[0] + 3.4, heel[1] - 1.5, heel[2]), 0.42, 0.42, "ink", 7, 0.35, 0.95)
            R.limb((heel[0] + 1.6, heel[1] + 1.5, heel[2]), (heel[0] + 1.6, heel[1] - 1.6, heel[2]), 0.42, 0.42, "steel", 7, 0.35, 1.5)
    return R, B(-0.8, 30.0)


# nếp cơ trên thân, cổ, đầu (toạ độ riêng của mảnh): [các điểm, đậm nhạt]; mép dưới nếp tối, mép trên bắt sáng
FOLDS = {
    0: [([(6.6, 29.0), (9.4, 26.4), (12.2, 23.2), (13.0, 20.4)], 0.34), ([(5.0, 27.4), (5.6, 23.8), (7.4, 20.6), (8.4, 18.4)], 0.36), ([(8.8, 23.4), (10.6, 21.2), (10.8, 18.8)], 0.2),
        ([(-4.4, 26.0), (-4.9, 22.6), (-6.6, 19.2)], 0.36), ([(-13.6, 26.8), (-10.6, 25.0), (-8.6, 21.6)], 0.2), ([(-12.6, 22.0), (-10.8, 19.4), (-9.4, 17.0)], 0.24),
        ([(-0.6, 25.8), (-1.4, 22.8), (-1.0, 20.4)], 0.07), ([(1.6, 26.0), (0.9, 22.8), (1.3, 20.2)], 0.08), ([(3.6, 25.6), (3.0, 22.8), (3.5, 20.2)], 0.07), ([(-3.4, 18.8), (1.0, 17.7), (5.6, 18.0)], 0.2)],
    1: [([(-0.6, -2.6), (4.6, -1.7), (10.8, -1.0)], 0.3), ([(1.6, 1.6), (5.6, 1.4), (9.6, 1.0)], 0.13), ([(0.6, -4.6), (4.6, -3.4)], 0.18)],
    2: [([(4.2, -0.6), (4.9, -2.2), (3.6, -3.6)], 0.34), ([(5.0, 0.4), (7.6, 0.1), (9.2, 0.3)], 0.22), ([(4.8, 1.6), (7.4, 1.5)], -0.14), ([(8.7, 1.9), (8.9, 0.2), (8.4, -1.4)], 0.14)],
}


def grain(a, b, k):
    """Nhiễu trơn 0..1 theo ô lưới."""
    i, j = np.floor(a), np.floor(b)
    u, v = a - i, b - j
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)

    def at(x, y):
        q = np.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453
        return q - np.floor(q)
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v


def skin(a, b, z, pt):
    """Sáng tối thêm của da ở điểm (a, b, z) trong toạ độ mảnh: nếp cơ, vệt lông theo chiều mọc, mảng bóng."""
    out = 0.26 * (grain(a * 0.55, b * 2.3 + a * 0.35, 1) - 0.5) + 0.12 * (grain(a * 0.42, b * 0.5, 2 + pt) - 0.5) + 0.10 * (grain(a * 2.0, b * 2.0, 5) - 0.5)
    side = np.clip((np.abs(z) - 1.0) / 1.6, 0, 1)
    for line, dark in FOLDS.get(pt, []):
        best, sign = np.full(a.shape, 9.0), np.zeros(a.shape)
        for (x0, y0), (x1, y1) in zip(line, line[1:]):
            ex, ey = x1 - x0, y1 - y0
            t = np.clip(((a - x0) * ex + (b - y0) * ey) / (ex * ex + ey * ey), 0, 1)
            px, py = a - x0 - t * ex, b - y0 - t * ey
            d = np.hypot(px, py)
            near = d < best
            best = np.where(near, d, best)
            sign = np.where(near, np.sign(ex * py - ey * px), sign)
        out += side * dark * (-np.exp(-(best / 0.55) ** 2) + 0.55 * np.exp(-((best - 1.15) / 0.6) ** 2) * (sign < 0))
    return out


def shift(a, dj, di):
    return np.roll(np.roll(a, dj, 0), di, 1)


SIDES = ((0, 1), (0, -1), (1, 0), (-1, 0))


def render(rig, d, seat):
    """Chiếu một dáng theo hướng d ra lưới mã."""
    yaw = math.radians(YAW[d])
    c, s = math.cos(yaw), math.sin(yaw)
    cp, sp = math.cos(PITCH), math.sin(PITCH)
    depth = np.full((H, W), -1e9)
    zone = np.full((H, W), -1, int)
    part = np.zeros((H, W), int)
    light = np.zeros((H, W))
    spot = np.zeros((3, H, W))   # điểm trên khung xương ứng với từng điểm ảnh
    X = np.arange(W) + 0.5
    Y = np.arange(H) + 0.5
    # hướng nhìn thẳng thì chân gần máy quay chạm hàng FOOT
    ahead = {0: 11, 1: 9, 2: 3, 3: 9, 4: 12}[d]
    cx = W / 2

    def proj(x, y, z):
        wx, wz = x * c + z * s, x * s - z * c
        # z của khung xương là bên trái ngựa: quay mũi về người xem thì bên trái nằm bên phải màn hình
        return cx + wx * K, FOOT - (y * cp - (wz - ahead) * sp * 0.62) * K, (wz * cp + y * sp) * K
    for x, y, z, r, k, pt, lift, glow in rig.balls:
        u, v, q = proj(x, y, z)
        r = max(r * K, 0.72)
        i0, i1 = max(0, int(u - r - 1)), min(W, int(u + r + 2))
        j0, j1 = max(0, int(v - r - 1)), min(H, int(v + r + 2))
        if i0 >= i1 or j0 >= j1:
            continue
        dx = (X[i0:i1][None, :] - u) / r
        dy = (v - Y[j0:j1][:, None]) / r
        rr = dx * dx + dy * dy
        nz = np.sqrt(np.clip(1 - rr, 0, 1))
        dep = q + nz * r + lift * K
        sub = depth[j0:j1, i0:i1]
        hit = (rr <= 1) & (dep > sub)
        # pháp tuyến trong hệ máy quay (nghiêng xuống)
        lit = dx * LIGHT[0] + (dy * cp + nz * sp) * LIGHT[1] + (nz * cp - dy * sp) * LIGHT[2] + glow
        sub[hit] = dep[hit]
        zone[j0:j1, i0:i1][hit] = Z[k]
        part[j0:j1, i0:i1][hit] = pt
        light[j0:j1, i0:i1][hit] = lit[hit]
        if pt < 3:
            wy, wz = dy * cp + nz * sp, nz * cp - dy * sp
            dx = np.broadcast_to(dx, rr.shape)
            for m, val in enumerate((x + r / K * (dx * c + wz * s), y + r / K * wy, z + r / K * (dx * s - wz * c))):
                spot[m, j0:j1, i0:i1][hit] = val[hit]
    on = zone >= 0
    # làm mượt ánh sáng trên da để mảng sắc liền nhau; bờm, đuôi giữ nguyên cho thấy từng lọn
    hair = np.isin(zone, (Z["mane"], Z["tail"]))
    acc, cnt = np.zeros_like(light), np.zeros_like(light)
    for dj in range(-2, 3):
        for di in range(-2, 3):
            w = 1.0 / (1 + dj * dj + di * di)
            same = on & (shift(on, dj, di)) & (shift(part, dj, di) == part) & (shift(zone, dj, di) == zone)
            acc += np.where(same, shift(light, dj, di) * w, 0)
            cnt += same * w
    sm = np.where(cnt > 0, acc / np.maximum(cnt, 1e-6), 0)
    sm = np.where(hair, (light * 0.85 + sm * 0.15) * 1.25 - 0.34, sm)      # hạ xuống để phần tóc hứng nắng vẫn thấy từng sợi
    sm = np.where(np.isin(zone, (Z["cloth"], Z["trim"], Z["hoof"])), light * 0.7 + sm * 0.3, sm)
    fur = np.isin(zone, (Z["coat"], Z["low"], Z["muzzle"], Z["blaze"], Z["star"]))
    for pt, (ox, oy, an, (px, py)) in rig.axes.items():
        on_it = fur & (part == pt)
        x, y, z = spot[0][on_it] - ox, spot[1][on_it] - oy, spot[2][on_it]
        ca, sa = math.cos(an), math.sin(an)
        sm[on_it] += skin(x * ca + y * sa + px, y * ca - x * sa + py, z, pt)
    shade = np.zeros((H, W), int)
    for q in STEPS:
        shade += sm <= q
    # chân bên kia tối đi cho tách khỏi chân bên này
    if d in (1, 2, 3):
        shade = np.where(np.isin(part, (10, 12)), np.minimum(5, shade + 1), shade)
    # bụng và chân ngay dưới thân có bóng đổ của thân
    # viền trong: mép của mảnh nằm trước đè lên mảnh phía sau
    solid = ~np.isin(zone, (Z["eye"], Z["shine"], Z["ink"], Z["steel"]))
    for dj, di in SIDES:
        nb, nbz, nbp = shift(depth, dj, di), shift(zone, dj, di), shift(part, dj, di)
        shade[on & solid & (nbz >= 0) & (nbp != part) & (nb - depth > 2.0 * K)] = 5
        gear = np.isin(nbz, (Z["cloth"], Z["saddle"], Z["trim"], Z["strap"], Z["pants"], Z["boot"]))
        soft = on & solid & gear & ~np.isin(zone, (Z["cloth"], Z["saddle"], Z["trim"], Z["strap"], Z["pants"], Z["boot"]))
        shade[soft] = np.minimum(5, shade[soft] + 1)
        lock = on & hair & (nbz == zone) & (nb - depth > 0.9 * K)
        shade[lock] = np.minimum(5, shade[lock] + 1)
    front = np.zeros((H, W), bool)
    if d in (0, 1):              # quay mặt về người xem: cổ và đầu ngựa che trước người cưỡi
        front = on & np.isin(part, (1, 2, 3)) & (depth > proj(*seat)[2] + 2 * K)
    out = np.where(on, 1 + zone * 12 + shade * 2 + front, 0)
    ring, fr = np.zeros_like(on), np.zeros_like(on)
    for dj, di in SIDES:
        ring |= shift(on, dj, di)
        fr |= shift(front, dj, di)
    ring &= ~on
    out[ring] = 1 + Z["ink"] * 12
    out[ring & fr] = 2 + Z["ink"] * 12
    u, v, _ = proj(*seat)
    return out.astype(np.uint8), (round(u), round(v))


# ------------------------------------------------------------------ các dáng; t chạy 0..1 trong một vòng
def ease(q):
    return q * q * (3 - 2 * q)


def step(p, duty, a, b, lift, late=1.0):
    """Một bàn chân: chạm đất quãng duty rồi vung lên; trả về (dọc, cao)."""
    p %= 1
    if p < duty:
        return (a + (b - a) * p / duty, 0)
    q = (p - duty) / (1 - duty)
    return (b + (a - b) * ease(q), math.sin(min(1, q * late) * math.pi) ** 0.85 * lift)


def walk(t):
    feet = [step(t + ph, 0.62, 5.4, -5.4, 3.4) for ph in (0.0, 0.5, 0.25, 0.75)]
    b = math.sin(t * 2 * TAU)
    return dict(feet=feet, bob=0.4 * b, neck=48 + 3.5 * b, nod=-42 + 4 * math.sin(t * 2 * TAU - 0.6), sway=math.sin(t * TAU) * 1.7, tail=(-3.6, -12), wave=t, wind=0.08, ears=8 * math.sin(t * TAU))


def trot(t):
    """Nước kiệu: hai chân chéo nhau cùng nhịp, thân nảy lên giữa hai nhịp."""
    feet = [step(t + ph, 0.44, 7.0, -6.8, 5.8 if i > 1 else 4.8) for i, ph in enumerate((0.0, 0.5, 0.5, 0.0))]
    b = math.sin(t * 2 * TAU + 2.1)
    return dict(feet=feet, bob=0.7 + 1.0 * b, neck=54 + 1.5 * b, nod=-46, sway=math.sin(t * TAU) * 1.2, tail=(-6.0, -9.5 - b), wave=t * 2, wind=0.32, ears=12)


def canter(t):
    """Nước rảo: ba nhịp, thân đung đưa như con thuyền."""
    feet = [step(t - ph, 0.36, a, b, l, 1.05) for ph, a, b, l in ((0.0, 9.0, -9.0, 6.0), (0.28, 9.0, -8.5, 6.0), (0.31, 9.5, -8.0, 7.2), (0.56, 10.0, -8.0, 7.8))]
    w = math.sin((t + 0.02) * TAU)
    return dict(feet=feet, bob=0.9 + 1.2 * math.sin((t - 0.55) * TAU), pitch=5.5 * w, neck=44 + 7 * w, nod=-38 + 6 * w, sway=1.4 * math.sin(t * TAU), tail=(-8.6, -6.4 - 1.6 * w), wave=t, wind=0.55 + 0.1 * w, ears=18)


def gallop(t):
    """Phi nước đại: hai chân sau đạp, thân vươn, hai chân trước quạt, rồi cả bốn chân co dưới bụng."""
    feet = []
    for i, ph in enumerate((0.0, 0.10, 0.40, 0.52)):
        hind = i < 2
        feet.append(step(t - ph, 0.27, 13.2, -12.6 if hind else -11.6, 8.6 if hind else 10.4, 1.07))
    w = math.sin((t + 0.02) * TAU)
    return dict(feet=feet, bob=1.1 + 1.7 * math.sin((t - 0.52) * TAU), pitch=6.0 * w, neck=31 + 10 * w, nod=-28 + 7 * w, sway=1.6 * math.sin(t * TAU), tail=(-11.0, -2.6 - 2.6 * w), wave=t, wind=0.95 + 0.12 * w, ears=42, jaw=0.4)


def rear(k, kick=0.0):
    """Chồm hai chân trước: k 0..1."""
    a = 40 * k
    r = math.radians(a)
    px, py = -9.0, 20.0
    f = {}
    for i, (rx, ry) in ((2, (17 + 3.5 * kick, 13 - 4 * kick)), (3, (18 - 3.5 * kick, 8 + 5 * kick))):
        f[i] = (px + rx * math.cos(r) - (ry - 14) * math.sin(r) + 2, py + rx * math.sin(r) + (ry - 14) * math.cos(r), 3.0 if i == 2 else -3.0)
    return dict(pitch=a, pivot=(px, py), feet=[(2.5 * k, 0), (0.5 * k, 0), (0, 0), (0, 0)], abs=f if k > 0.12 else {}, neck=60 - 8 * k, nod=-34 - 16 * k + 6 * kick, tail=(-6, -9), sway=2.5 * kick + 1, wave=kick * 0.5, wind=0.35 * k, ears=62 * k, jaw=1.2 * k)


def buck(k, w=0.0):
    """Đá hậu: chổng mông, hai chân sau tung ra sau."""
    f = {0: (-25 * k - 11 * (1 - k), 21 * k + 1.4 * (1 - k), 3.0), 1: (-23 * k - 11 * (1 - k), 25 * k + 1.4 * (1 - k), -3.0)}
    return dict(pitch=-27 * k, pivot=(9.0, 19.0), feet=[(0, 0)] * 2 + [(1.5, 0), (-1, 0)], abs=f if k > 0.12 else {}, neck=32 - 6 * k, nod=-58 - 6 * k, tail=(-6 - 2 * k, -4 + 9 * k), sway=3, wave=w, wind=0.7 * k, ears=70, jaw=0.8)


def leap(q):
    """Nhảy rào, q 0..1: nhún, bật, co chân qua rào, vươn chân trước chạm đất."""
    keys = [(0.0, 13, [(3, 0), (1, 0), (9, 6), (7, 9)], 1.5), (0.25, 19, [(-9, 0), (-11, 1), (11, 14), (9, 12)], 3.0), (0.5, 3, [(-9, 9), (-7, 11), (9, 14), (11, 13)], 4.6), (0.75, -9, [(-7, 14), (-5, 15), (13, 8), (12, 10)], 4.0), (1.0, -15, [(-2, 13), (0, 12), (11, 1), (8, 4)], 2.2)]
    i = min(3, int(q * 4))
    (a, pa, fa, ba), (b, pb, fb, bb) = keys[i], keys[i + 1]
    k = ease((q - a) / (b - a))
    mix = lambda u, v: u + (v - u) * k
    return dict(feet=[(mix(u[0], v[0]), mix(u[1], v[1])) for u, v in zip(fa, fb)], bob=mix(ba, bb), pitch=mix(pa, pb), neck=40 + 8 * math.sin(q * math.pi), nod=-32 - 10 * q, tail=(-10, -4 + 5 * q), sway=1, wave=q * 0.6, wind=0.8, ears=10)


def rest(t, **o):
    """Đứng thở, đuôi đưa nhẹ, một chân sau chùng."""
    b = math.sin(t * TAU)
    return dict(dict(breath=b, bob=0.12 * b, neck=53 + 1.2 * b, nod=-38 - 1.4 * b, sway=1.5 * math.sin(t * TAU + 0.7), wave=t, tail=(-3.8, -12), ears=6, feet=[(0, 0), (1.6, 0.5), (0, 0), (0.6, 0)]), **o)


CHEW = [(0, 0), (1, 0), (3.2, 0), (-1.8, 0)]


def graze(t):
    b = math.sin(t * TAU)
    return dict(neck=-49 + 2.0 * math.sin(t * TAU + 1), nod=-66 - 4 * b, long=1.3, pitch=-4, jaw=1.2 * max(0, math.sin(t * 2 * TAU)), sway=1.0 * b, lash=0.25 * b, wave=t, breath=b, tail=(-4.0, -11.6), feet=CHEW, ears=14 + 10 * b)


def dip(q):
    """Từ đứng cúi xuống gặm cỏ."""
    k = ease(q)
    mix = lambda u, v: u + (v - u) * k
    return dict(neck=mix(53, -49), nod=mix(-38, -66), long=mix(1, 1.3), pitch=mix(0, -4), feet=[(0, 0), (mix(1.6, 1), mix(0.5, 0)), (mix(0, 3.2), 0), (mix(0.6, -1.8), 0)], tail=(-3.9, -12), ears=mix(6, 14), wave=q * 0.5)


def swish(t):
    """Đuôi quất hai bận: vung cao ra sau, đập sang hông bên này rồi hông bên kia, ngọn trễ hơn gốc."""
    e = math.sin(t * math.pi) ** 0.7
    a, late = math.sin(t * 2 * TAU), math.sin(t * 2 * TAU - 1.3)
    return dict(tail=(-4.0 - 4.2 * e - 1.8 * e * a, -12 + 5.2 * e + 2.6 * e * a), lash=1.25 * e * a, whip=e * late, sway=0)


def flick(t):
    """Vẫy đuôi đuổi ruồi, ve tai, chớp mắt, giậm nhẹ một chân sau."""
    e = math.sin(t * math.pi)
    hoof = max(0, math.sin((t - 0.45) / 0.4 * math.pi)) if 0.45 < t < 0.85 else 0
    return rest(t, **swish(t), neck=53 - 3 * e, ears=6 + 34 * e, ear2=6 - 14 * e, blink=0.3 < t < 0.55, feet=[(0, 0), (1.6 + 1.2 * hoof, 0.5 + 3.2 * hoof), (0, 0), (0.6, 0)])


def swat(t):
    """Đang gặm cỏ thì vẫy đuôi."""
    return dict(graze(t), **swish(t))


def shake(t):
    """Rũ bờm: hạ cổ vươn ra, lắc đầu ba bận cho bờm hất tung, rồi ngẩng lên."""
    e = math.sin(min(1, t / 0.85) * math.pi) ** 0.8 if t < 0.85 else 0
    q = t * 3.4
    b = math.sin(q * TAU)
    up = max(0, math.sin((t - 0.7) / 0.3 * math.pi)) if t > 0.7 else 0
    return rest(t, neck=53 - 15 * e + 7 * up, nod=-38 + 9 * e + 6 * b * e + 8 * up, twist=2.2 * b * e, yaw=2.6 * b * e, toss=(q - 0.12, e), wave=q, ears=34 * e + 14 * b * e, ear2=34 * e - 14 * b * e, blink=0.12 < t < 0.7, jaw=0.7 * e, tail=(-3.8 - 1.2 * e, -12 + 1.2 * e), sway=1.6 * b * e)


def loop(f, n):
    return [f(i / n) for i in range(n)]


def once(f, n):
    return [f(i / (n - 1)) for i in range(n)]


SETS = {
    "bare": [("stand", 2.2, loop(rest, 4)), ("flick", 11, once(flick, 12)), ("shake", 13, once(shake, 15)), ("dip", 9, [dip(0.25), dip(0.5), dip(0.75)]), ("graze", 3.2, loop(graze, 5)), ("swat", 11, once(swat, 10)), ("walk", 10.6, loop(walk, 8)), ("trot", 14, loop(trot, 8)), ("run", 19, loop(gallop, 10))],
    "gear": [("stand", 2.2, loop(rest, 4)), ("flick", 11, once(flick, 12)), ("shake", 13, once(shake, 15)), ("dip", 9, [dip(0.25), dip(0.5), dip(0.75)]), ("graze", 3.2, loop(graze, 5)), ("swat", 11, once(swat, 10)), ("walk", 10.6, loop(walk, 8)), ("trot", 14, loop(trot, 8)), ("run", 19, loop(gallop, 10))],
    "ride": [("stand", 2.2, loop(rest, 4)), ("flick", 11, once(flick, 12)), ("shake", 13, once(shake, 15)), ("walk", 10.6, loop(walk, 8)), ("trot", 14, loop(trot, 8)), ("canter", 13.5, loop(canter, 8)), ("run", 19, loop(gallop, 10)), ("leap", 1, once(leap, 5))],
    "wild": [("buck", 12, [rear(0.45), rear(0.85, 0.2), rear(1, 0), rear(1, 1), rear(0.8, 0.5), rear(0.35), buck(0.45), buck(0.85, 0.3), buck(1, 0.6), buck(0.5, 0.9)]), ("rear", 9, [rear(0.45), rear(0.85, 0.2), rear(1, 0), rear(1, 1), rear(1, 0), rear(0.6)])],
}
# ngựa trần, ngựa có yên chồm lên (không có người)
for k in ("bare", "gear"):
    SETS[k].append(("rear", 9, [rear(0.45), rear(0.9, 0.2), rear(1, 0), rear(1, 1), rear(0.6)]))


def shot(job):
    f, d = job
    rig, seat = horse(f)
    return render(rig, d, seat)


def main():
    info = {"k": K, "lines": LINES, "zones": ZONES, "shades": len(STEPS) + 1, "sets": {}}
    os.makedirs(os.path.join(ROOT, "src", "horse"), exist_ok=True)
    with Pool() as pool:
        for name, anims in SETS.items():
            frames, table = [], {}
            for an, fps, l in anims:
                table[an] = [len(frames), len(l), fps]
                frames += [dict(f, gear=name in ("gear", "ride"), rider=name in ("ride", "wild")) for f in l]
            shots = pool.map(shot, [(f, d) for d in range(5) for f in frames], 8)
            # khung chung sát nhất cho cả bộ, giữ tâm ở giữa; bộ có người cưỡi chừa chỗ cho nửa người trên
            box = np.max([im for im, _ in shots], 0) > 0
            if name in ("ride", "wild"):
                for _, (u, v) in shots:
                    box[max(0, v - 46 * K):v, max(0, u - 15 * K):u + 15 * K] = True
            xs, ys = np.where(box.any(0))[0], np.where(box.any(1))[0]
            half = max(W // 2 - xs[0], xs[-1] + 1 - W // 2) + 1
            y0, y1, x0 = max(0, ys[0] - 1), ys[-1] + 2, W // 2 - half
            w, h, n = 2 * half, y1 - y0, len(frames)
            per = math.ceil(n / LINES)     # mỗi hướng gấp thành LINES dòng cho ảnh khỏi rộng quá cỡ card đồ hoạ nhận được
            sheet = np.zeros((5 * LINES * h, per * w), np.uint8)
            for i, (im, _) in enumerate(shots):
                r, c = i // n * LINES + i % n // per, i % n % per
                sheet[r * h:(r + 1) * h, c * w:(c + 1) * w] = im[y0:y1, x0:x0 + w]
            Image.fromarray(sheet).save(os.path.join(ROOT, "public", "assets", "hd2d", "animals", f"horse_{name}.png"), optimize=True)
            info["sets"][name] = {"w": int(w), "h": int(h), "foot": int(FOOT - y0), "count": n, "cols": per, "anims": table}
            if name in ("ride", "wild"):
                info["sets"][name]["seat"] = [[[int(u - x0), int(v - y0)] for _, (u, v) in shots[d * n:(d + 1) * n]] for d in range(5)]
            print(name, sheet.shape, w, h)
    with open(os.path.join(ROOT, "src", "horse", "sheet.json"), "w") as f:
        json.dump(info, f, separators=(",", ":"))


if __name__ == "__main__":
    main()
