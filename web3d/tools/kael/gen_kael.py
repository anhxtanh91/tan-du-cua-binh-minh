"""Vẽ Kael pixel mịn gấp đôi nhân vật thường: dựng khung xương bằng các quả cầu, chiếu xuống lưới điểm ảnh ở tám hướng, tô sáu sắc phẳng và viền sẫm.

Theo chân dung trong khung thoại: tóc nâu rối, râu ngắn, khăn và áo choàng xanh rêu, giáp da, giáp vai thép bên trái, tay phải quấn băng và rực ánh Hư Không, kiếm đeo sau lưng.
Mỗi ô 128 x 128, chân ở (64, 120). Hàng theo hướng S, SW, W, NW, N, NE, E, SE.
  anim8/kael.png      12 cột: hàng 0-7 đứng, 8-15 đi, 16-23 chạy
  anim8/kael_act.png  16 cột: chỗ của từng động tác ghi trong src/engine/kael.json
  hd2d/kael_lying_head.png  đầu Kael nằm trên gối lúc mở đầu Chương 1

Chạy: python3 tools/kael/gen_kael.py  (thêm "xem ra.png 4 idle:0 walk:6" để xem thử vài dáng)
"""
import json
import math
import os
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
sys.path.insert(0, os.path.join(HERE, "..", "horse"))
from gen_horse import Rig, ease, lerp, noise, shift  # noqa: E402

K, S, FOOT = 2, 128, 120
YAW = [90, 135, 180, 225, 270, 315, 0, 45]      # hướng mặt so với bên phải màn hình, theo thứ tự hàng
PITCH = math.radians(20)
CP, SP = math.cos(PITCH), math.sin(PITCH)
LIGHTS = [np.array(v) / np.linalg.norm(v) for v in ((-0.45, 0.72, 0.53), (0.12, 0.70, 0.66))]      # quay sang phải thì nắng dịch vào giữa cho mặt khỏi tối
STEPS = (0.84, 0.64, 0.42, 0.18, -0.10)
TAU = 2 * math.pi
RAMP = {                         # sáng .. tối
    "skin": "f2c094 dca277 c08560 9c6448 744634 543028", "hair": "8a6446 6e4c36 573a2a 432b21 32201b 251716", "beard": "7a5640 64452f 503526 3f291f 312019 261816",
    "cloak": "8a9058 707a48 5a653b 465030 343c27 262c20", "scarf": "98a062 7d8850 646f41 4e5834 3a432a 292f22", "tunic": "b07c50 94643f 794e33 5f3b28 472c20 331f1a",
    "flap": "80553a 65412d 4f3224 3d261d 2e1c18 231515", "strap": "b98454 966540 744a30 563524 3f261d 2d1a17", "shirt": "6e5c50 5a493f 483a33 392d2a 2c2323 221b1d",
    "steel": "eef2f6 c4ccd4 98a2ae 707986 4e5562 363a46", "trim": "f4d484 dcae54 b88638 8e6228 66441f 48301a", "pants": "7a7068 625950 4d453f 3b3431 2d2727 221d1f",
    "boot": "74503a 5a3c2c 462e23 36231d 291a18 1f1415", "wrap": "f0e4c8 d8c8a6 b8a582 928064 6e5e4c 50443a", "void": "f6d2ff dc98fc b45ce8 8c3cc4 662a9a 481e72",
    "crack": "ffffff ffe6a8 ffd078 f0a8ff d88cf8 c070f0", "white": "f4eee4 e4dace cabcb0 a89a92 8a7c78 6e6262", "iris": "4a3a30 3c2e28 302421 261c1c 1e1618 1a1214",
    "ink": "2a1a1e 2a1a1e 2a1a1e 2a1a1e 2a1a1e 2a1a1e", "blade": "ffffff e6eef6 bccad8 8c9cb0 65748a 485468", "lip": "b87458 a0604a 864c3c 6c3c32 54302a 402422",
}
ZONES = list(RAMP)
Z = {k: i for i, k in enumerate(ZONES)}
PAL = np.array([[[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in RAMP[z].split()] for z in ZONES], np.uint8)
BRIGHT = [Z[k] for k in ("white", "iris", "ink", "crack", "blade")]     # tự sáng, không bị viền trong ăn mất


def rot(yaw=0.0, pitch=0.0, roll=0.0):
    """Ma trận xoay: yaw quanh trục đứng (dương: quay sang trái), pitch cúi về trước, roll nghiêng sang trái."""
    a, b, c = (math.radians(v) for v in (yaw, pitch, roll))
    ry = np.array([[math.cos(a), 0, -math.sin(a)], [0, 1, 0], [math.sin(a), 0, math.cos(a)]])
    rz = np.array([[math.cos(b), math.sin(b), 0], [-math.sin(b), math.cos(b), 0], [0, 0, 1]])
    rx = np.array([[1, 0, 0], [0, math.cos(c), -math.sin(c)], [0, math.sin(c), math.cos(c)]])
    return ry @ rz @ rx


def ik(a, b, l1, l2, pole):
    """Khớp giữa (khuỷu, gối) giữa a và b, gập về phía pole; trả về (khớp, đầu mút với tới được)."""
    a, b, pole = np.array(a, float), np.array(b, float), np.array(pole, float)
    v = b - a
    d = np.linalg.norm(v) + 1e-6
    u = v / d
    if d > (l1 + l2) * 0.995:
        d = (l1 + l2) * 0.995
        b = a + u * d
    k = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    h = math.sqrt(max(0.0, l1 * l1 - k * k))
    p = pole - u * (pole @ u)
    p = p / (np.linalg.norm(p) + 1e-6)
    return a + u * k + p * h, b


def aim(az, el):
    """Véc-tơ đơn vị trong khung thân: az 0 thẳng trước, dương sang trái; el dương lên cao."""
    a, e = math.radians(az), math.radians(el)
    return np.array([math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e)])


BASE = dict(hip=(0, 13.2, 0), yaw=0, lean=0, roll=0, turn=0, nod=0, tilt=0, hipyaw=0, feet=((0.3, 0, 2.6), (-0.3, 0, -2.6)), toes=(0, 0), hands=((1.6, -9.3, 1.4), (1.6, -9.3, -1.4)), elbow=((-1, 0, 0.35), (-1, 0, -0.35)),
            sword=None, wind=0.0, wave=0.0, breath=0.0, blink=0, pulse=0.0, half=0, shout=0, grip2=0, at=(None, None))      # at: chỗ đặt tay tính thẳng theo mặt đất


def kael(pose):
    P = dict(BASE, **pose)
    R = Rig()
    hip = np.array(P["hip"], float)
    M = rot(P["yaw"] + P["hipyaw"], P["lean"], P["roll"])
    MH = rot(P["hipyaw"])
    wv, wd = P["wave"], P["wind"]
    br = P["breath"]

    def B(x, y, z, r=None):      # điểm trên thân; gốc ở hông
        p = tuple(hip + M @ np.array([x, y, z], float))
        return p if r is None else (*p, r)

    def H0(x, y, z, r=None):     # quanh hông, chỉ xoay theo hông
        p = tuple(hip + MH @ np.array([x, y, z], float))
        return p if r is None else (*p, r)
    # ------------------------------------------------------------ chân
    if not P["half"]:
        for i, s in ((0, 1), (1, -1)):
            f = np.array(P["feet"][i], float)
            ankle = f + np.array([-0.6 + 0.5 * math.sin(math.radians(P["toes"][i])), 2.3, 0])
            hj = np.array(H0(0, 0.2, s * 2.5))
            knee, ankle = ik(hj, ankle, 6.1, 5.9, MH @ np.array([1, 0, 0.18 * s]))
            part = 10 + i
            R.chain([(*hj, 2.45), (*lerp(hj, knee, 0.5), 2.2), (*knee, 1.75)], "pants", part)
            R.limb(tuple(knee), tuple(lerp(knee, ankle, 0.4)), 1.75, 1.7, "pants", part)
            kn = knee + MH @ np.array([1.5, 0.1, 0])
            R.ball(tuple(kn), 1.15, "strap", part, 0.3, 0.12)      # miếng da bọc gối
            top = lerp(knee, ankle, 0.34)
            R.chain([(*top, 2.0), (*lerp(knee, ankle, 0.7), 1.75), (*ankle, 1.6)], "boot", part, 0.4, 0.15)
            q = MH @ np.array([1, 0, 0])
            for a in range(12):      # cổ bốt lật, khoá
                w = a / 12 * TAU
                o = MH @ np.array([math.cos(w) * 1.6, 0, math.sin(w) * 1.6])
                R.ball(tuple(np.array(top) + o + np.array([0, 0.1, 0])), 0.85, "strap", part, 0.25, 0.05)
            mid = np.array(lerp(knee, ankle, 0.75))
            for a in range(10):
                w = a / 10 * TAU
                R.ball(tuple(mid + MH @ np.array([math.cos(w) * 1.45, 0, math.sin(w) * 1.45])), 0.45, "strap", part, 0.25, -0.1)
            R.ball(tuple(mid + q * 1.8), 0.45, "trim", part, 0.4, 0.2)
            t = math.radians(P["toes"][i])
            fw = MH @ np.array([math.cos(t), -math.sin(t), 0])
            heel, toe = ankle + np.array([0, -1.1, 0]) - fw * 0.5, ankle + np.array([0, -1.05, 0]) + fw * 2.5
            sw = MH @ np.array([math.sin(t), 0, math.cos(t)]) * 0.55
            for o in (-1, 1):
                R.limb(tuple(heel + sw * o), tuple(toe + sw * o), 1.2, 1.1, "boot", part, 0.4, 0, 0.06)
            R.limb(tuple(heel + np.array([0, -0.75, 0])), tuple(toe + np.array([0, -0.6, 0])), 0.95, 0.85, "ink", part)
    # ------------------------------------------------------------ thân
    R.chain([(*H0(0, 0.4, -1.4), 2.6), (*H0(0, 0.4, 1.4), 2.6)], "pants", 0)
    for s in (-1, 1):
        R.chain([B(0, 1.4, s * 1.35, 2.6), B(0.1, 4.6, s * 1.5, 2.65 + br * 0.1), B(0.3, 7.8, s * 2.2, 2.95 + br * 0.2), B(0, 9.8, s * 2.6, 2.3)], "tunic", 0)
    R.chain([B(1.0, 7.4, -1.9, 2.8 + br * 0.2), B(1.0, 7.4, 1.9, 2.8 + br * 0.2)], "tunic", 0, 0.45, 0.0, 0.05)
    for y, g in ((3.1, -0.3), (4.9, -0.3)):      # đường ghép các lớp da trước bụng
        for i in range(17):
            w = math.radians(-80 + i * 10)
            R.ball(B(0.25 + math.cos(w) * 3.0, y - 0.25 * math.cos(w), math.sin(w) * 3.95), 0.34, "ink", 0, 0.35)
    for i in range(6):           # dây buộc giữa ngực
        R.ball(B(3.55 + 0.12 * i, 3.6 + i * 0.85, 0.3 * (-1) ** i), 0.36, "wrap" if i % 2 else "strap", 0, 0.7, -0.2)
    for i in range(30):          # đai lưng
        w = i / 30 * TAU
        R.ball(B(math.cos(w) * 3.05, 1.3, math.sin(w) * 3.95), 0.9, "strap", 0, 0.35, 0.0)
    R.limb(B(3.55, 1.3, -0.75), B(3.55, 1.3, 0.75), 0.85, 0.85, "trim", 0, 0.35, 0.8, 0.1)
    R.ball(B(4.1, 1.3, 0), 0.5, "strap", 0, 1.2, -0.3)
    # vạt da xẻ quanh hông, đung đưa theo chân
    f0, f1 = P["feet"][0][0], P["feet"][1][0]
    for i in range(11):
        w = math.radians(-150 + i * 30)
        cx, cz = math.cos(w), math.sin(w)
        sw = (f0 if cz > 0 else f1) * 0.16 * abs(cx if abs(cx) > 0.3 else 0.3) if not P["half"] else 0
        ln = 5.0 + 0.6 * (i % 2)
        a = H0(cx * 2.9, 0.9, cz * 3.7)
        b = H0(cx * 3.5 + sw - wd * 0.7, 0.9 - ln * 0.55, cz * 4.2)
        c = H0(cx * 3.7 + sw * 1.7 - wd * 1.8, 0.9 - ln + wd * 0.5, cz * 4.4)
        R.chain([(*a, 1.15), (*b, 1.2), (*c, 0.95)], "flap", 8, 0.4, 0.1, (0.12, -0.1)[i % 2])
        R.ball((c[0], c[1] + 0.3, c[2]), 0.5, "trim", 8, 0.7, -0.15)
    # túi da bên hông trái
    R.limb(H0(1.3, -0.4, 4.5), H0(-0.4, -0.4, 4.6), 1.25, 1.25, "strap", 9, 0.4, 0.2)
    R.limb(H0(1.3, 0.4, 4.7), H0(-0.4, 0.4, 4.8), 0.9, 0.9, "flap", 9, 0.4, 0.9)
    R.ball(H0(0.5, -0.2, 5.8), 0.42, "trim", 9, 0.6, 0.2)
    # quai chéo từ vai phải xuống hông trái, khoá thép
    for i in range(26):
        t = i / 25
        y, z = 10.6 - 8.6 * t, -3.4 + 7.4 * t
        R.ball(B(3.35 + 0.95 * math.sin(t * math.pi) - 0.3 * t, y, z), 0.72, "strap", 0, 0.75, 0.05)
        R.ball(B(-3.3 - 0.4 * math.sin(t * math.pi), y, z), 0.72, "strap", 0, 0.75, 0.0)
    R.ball(B(4.55, 7.7, -0.9), 0.95, "steel", 0, 0.9, 0.05)
    R.ball(B(4.9, 7.7, -0.9), 0.4, "strap", 0, 1.5, -0.3)
    # ------------------------------------------------------------ kiếm: đeo lưng hoặc trong tay
    def sword(root, d, flat, hand):
        d = d / np.linalg.norm(d)
        flat = flat - d * (flat @ d)
        flat = flat / (np.linalg.norm(flat) + 1e-6)
        part = 14
        at = lambda k, o=0.0: tuple(root + d * k + flat * o)
        R.limb(at(-2.6), at(1.6), 0.62, 0.62, "strap", part, 0.4, 0.3 if hand else 0)
        for k in (-1.8, -0.8, 0.2, 1.2):
            R.ball(at(k), 0.68, "ink" if hand else "flap", part, 0.35 if hand else 0.05, -0.1)
        R.ball(at(-3.3), 1.05, "steel", part, 0.2, 0.05)
        R.limb(at(2.0, -2.9), at(2.0, 2.9), 0.62, 0.62, "steel", part, 0.4, 0.4)
        R.ball(at(2.0, -3.2), 0.85, "steel", part, 0.4)
        R.ball(at(2.0, 3.2), 0.85, "steel", part, 0.4)
        return at, part
    if P["sword"] is None:
        d = M @ np.array([-0.05, -0.80, 0.56])
        root = np.array(B(-4.6, 13.4, -4.8))
        at, part = sword(root, d, M @ np.array([0, 0.56, 0.8]), False)
        for o in (-0.55, 0.0, 0.55):      # bao da bọc lưỡi kiếm
            R.limb(at(2.8, o), at(16.5, o * 0.7), 0.85, 0.7, "flap", part, 0.45, 0, 0.05 if o else -0.05)
        R.limb(at(16.2), at(17.4), 0.95, 0.6, "steel", part, 0.4, 0.1)
        R.limb(at(3.0, -0.7), at(3.0, 0.7), 0.95, 0.95, "steel", part, 0.4, 0.15)
    # ------------------------------------------------------------ tay: 0 trái (giáp vai, bao tay), 1 phải (băng, Hư Không)
    for i, s in ((1, -1), (0, 1)):        # tay phải trước: đòn hai tay thì tay trái nắm vào chuôi
        sh = np.array(B(0.0, 10.0, s * 4.8))
        hand = np.array(P["hands"][i], float)
        tgt = sh + M @ hand
        if i == 1 and P["sword"] is not None:
            tgt = np.array(B(0, 9.0, -1.5)) + M @ (aim(*P["sword"][:2]) * P["sword"][4])
        if i == 0 and P["grip2"] and P["sword"] is not None:
            tgt = R.grip
        if P["at"][i] is not None:
            tgt = np.array(P["at"][i], float)
        el, tgt = ik(sh, tgt, 5.0, 4.9, M @ np.array(P["elbow"][i], float))
        part = 12 + i
        near = 0.15
        if i == 0:
            R.chain([(*sh, 2.15), (*lerp(sh, el, 0.6), 1.85), (*el, 1.65)], "shirt", part, 0.45, near)
            R.chain([(*el, 1.75), (*lerp(el, tgt, 0.45), 1.8), (*lerp(el, tgt, 0.85), 1.45)], "tunic", part, 0.45, near, 0.05)
            for t in (0.12, 0.45, 0.78):
                R.ball(lerp(el, tgt, t), 1.95 - 0.35 * t, "strap", part, near + 0.12, -0.12)
            R.ball(tuple(tgt), 1.6, "flap", part, near + 0.1, 0.05)
            R.ball(tuple(tgt + M @ np.array([0.7, -0.5, -0.4])), 1.0, "flap", part, near + 0.3, 0.1)
            # giáp vai thép ba lớp, viền sáng, đinh tán
            ax = (el - sh) / (np.linalg.norm(el - sh) + 1e-6)
            out = M @ np.array([0, 0.45, 0.9])
            for k, (dn, rr, g) in enumerate(((2.9, 2.1, -0.5), (1.5, 2.4, -0.42), (0.0, 2.65, -0.3))):
                c = sh + ax * dn + out * 0.75
                R.ball(tuple(c), rr, "steel", 15, 0.4 + 0.25 * k, g)
                for a in range(22):
                    w = a / 22 * TAU
                    fr = M @ np.array([1.0, 0, 0])
                    sd = np.cross(ax, fr)
                    e = c + ax * rr * 0.62 + (fr * math.cos(w) + sd * math.sin(w)) * rr * 0.86
                    R.ball(tuple(e), 0.4, "steel", 15, 0.55 + 0.25 * k, 0.25)
                    R.ball(tuple(e + ax * 0.55), 0.4, "steel", 15, 0.35 + 0.25 * k, -0.7)
            for w in (-0.8, 0.8):
                R.ball(tuple(sh + out * 2.9 + M @ np.array([w * 1.6, 0.2, 0])), 0.42, "trim", 15, 1.6, 0.15)
        else:
            R.chain([(*sh, 2.1), (*lerp(sh, el, 0.6), 1.85), (*el, 1.6)], "skin", part, 0.45, near)
            R.ball(tuple(sh), 2.5, "shirt", part, near)
            for k in range(5):   # băng vải quấn bắp tay
                R.ball(lerp(sh, el, 0.36 + 0.13 * k), 2.12 - 0.08 * k, "wrap", part, near + 0.1, (0.06, -0.16)[k % 2])
            R.limb(tuple(el), lerp(el, tgt, 0.9), 1.68, 1.3, lambda t: "skin" if t < 0.35 else "void", part, 0.4, near, -0.25)
            R.ball(tuple(tgt), 1.55, "void", part, near + 0.1, 0.05 + 0.12 * P["pulse"] - 0.3)
            R.ball(tuple(tgt + M @ np.array([0.7, -0.5, 0.4])), 0.9, "void", part, near + 0.3, -0.1)
            for k in range(7):   # vết nứt sáng chạy từ bàn tay lên khuỷu
                t = 0.25 + 0.12 * k
                q = np.array(lerp(el, tgt, t)) + M @ np.array([1.25 * math.cos(k * 2.1), 0.9 * math.sin(k * 1.3), -1.25 + 0.5 * math.sin(k * 2.6)])
                R.ball(tuple(q), 0.42, "crack", part, near + 0.45, 0.1 + 0.4 * P["pulse"] - 0.12 * (7 - k) / 2)
            if P["sword"] is not None:
                az, el2, baz, bel, _ = P["sword"]
                d = M @ aim(baz, bel)
                fl = np.cross(d, M @ np.cross(aim(baz, bel), aim(baz + 25, bel + 25)))
                at, sp = sword(tgt + d * 0.2, d, fl, True)
                R.grip = tgt - d * 2.2
                for o, g, zn in ((-0.62, 0.1, "blade"), (0.62, -0.1, "blade"), (0.0, -0.35, "steel")):
                    R.limb(at(2.8, o), at(15.5, o * 0.85), 0.62, 0.55, zn, sp, 0.4, 0.5 + (0.1 if zn == "blade" else 0), 0.35 + g)
                R.limb(at(15.5), at(17.6), 0.75, 0.3, "blade", sp, 0.35, 0.5, 0.4)
    # ------------------------------------------------------------ khăn quàng dày quanh cổ
    for lap, (y, rr, r) in enumerate(((10.2, 4.3, 1.65), (11.5, 3.7, 1.6), (12.6, 3.0, 1.3))):
        for i in range(26):
            w = i / 26 * TAU
            fold = 0.2 * math.sin(i * 1.9 + lap * 2.2)
            R.ball(B(math.cos(w) * rr * 0.86 + 0.25, y + 0.4 * math.sin(w * 2 + lap) - 0.5 * math.cos(w), math.sin(w) * rr * 1.02), r, "scarf", 4, 0.1, fold - 0.05 * (2 - lap))
    for i in range(5):           # góc khăn rủ trước ngực phải
        z = -2.9 + i * 0.75
        R.chain([B(3.3, 10.4, z, 0.95), B(4.4, 8.8, z - 0.1, 0.9), B(4.3, 7.0 + 0.5 * abs(i - 2), z + 0.2, 0.55)], "scarf", 4, 0.4, 0.5, (0.12, -0.18, 0.05)[i % 3])
    # ------------------------------------------------------------ áo choàng: các nếp dọc rủ từ vai xuống sau lưng
    n = 21
    for i in range(n):
        q = i / (n - 1) * 2 - 1
        w = math.radians(180 + q * 88)
        a = B(math.cos(w) * 3.4 - 0.2, 10.6 - 0.6 * abs(q), math.sin(w) * 5.1, 1.25)
        ln = (17.0 if not P["half"] else 9.0) - 2.6 * abs(q) ** 2 + 1.0 * noise(i, 2) - (1.8 if i % 5 == 2 else 0)
        fl = math.sin(wv * TAU - 1.2 - q * 1.6) * (0.35 + 1.5 * wd)
        push = wd * (6.5 + 3.0 * (1 - abs(q)))
        top = np.array(a[:3])
        sp = 1.0 + 0.10 * abs(q)
        base = hip + MH @ np.array([math.cos(w) * 4.1, 0, math.sin(w) * 5.0 * sp])
        m1 = np.array([base[0], top[1] - ln * 0.45, base[2]]) + MH @ np.array([-push * 0.45 + fl * 0.3, wd * 0.8, fl * 0.25])
        m2 = np.array([base[0], top[1] - ln, base[2]]) + MH @ np.array([math.cos(w) * 0.9 - push * 1.25 + fl, wd * (5.0 + fl), fl * 0.6 + q * 0.8])
        g = (0.18, -0.06, -0.24, 0.05)[i % 4]
        R.chain([a, (*m1, 1.45), (*lerp(m1, m2, 0.6), 1.35), (*m2, 0.7)], "cloak", 5, 0.45, 0.0, g)
    # ------------------------------------------------------------ đầu
    MF = M @ rot(P["turn"], P["nod"], P["tilt"])
    hc = np.array(B(0.7, 17.3, 0))

    def F(x, y, z, r=None):
        p = tuple(hc + MF @ np.array([x, y, z], float))
        return p if r is None else (*p, r)
    R.limb(B(0, 11, 0), F(-0.4, -3, 0), 2.2, 2.2, "skin", 1)
    R.ball(F(-0.3, 0.8, 0), 4.9, "skin", 1)
    R.chain([F(1.0, -1.2, -0.95, 3.55), F(1.0, -1.2, 0.95, 3.55)], "skin", 1)
    R.chain([F(1.6, -3.2, -0.7, 2.45), F(2.0, -3.7, 0, 2.4), F(1.6, -3.2, 0.7, 2.45)], "skin", 1)
    for i in range(23):          # râu quai nón ngắn dọc hàm, cằm, ria
        w = math.radians(-99 + i * 9)
        k = abs(i - 11) / 11
        R.ball(F(0.9 + math.cos(w) * 3.0, -4.6 + 3.6 * k ** 1.8, math.sin(w) * 3.45), 1.2 - 0.45 * k, "beard", 1, 0.25, 0.10 * (i % 2) - 0.02)
        R.ball(F(1.5 + math.cos(w) * 2.4, -5.3 + 2.4 * k ** 1.5, math.sin(w) * 2.7), 1.15, "beard", 1, 0.1, -0.05)
    R.limb(F(4.7, -2.0, -1.2), F(4.7, -2.0, 1.2), 0.36, 0.36, "beard", 1, 0.3, 0.25, 0.05)
    R.limb(F(4.75, -2.85 - P["shout"] * 0.3, -0.75), F(4.75, -2.85 - P["shout"] * 0.3, 0.75), 0.42 + P["shout"] * 0.4, 0.42 + P["shout"] * 0.4, "ink" if P["shout"] else "lip", 1, 0.3, 0.45, -0.1)
    R.limb(F(4.75, 0.6, 0), F(5.0, -0.8, 0), 0.4, 0.62, "skin", 2, 0.3, 0.3, 0.12)       # mũi
    R.ball(F(5.1, -1.2, 0.35), 0.4, "skin", 2, 0.5, -0.4)
    for s in (-1, 1):
        if P["blink"]:
            R.limb(F(4.35, 0.5, s * 1.25), F(3.85, 0.5, s * 2.65), 0.38, 0.38, "ink", 2, 0.3, 0.7)
        else:
            R.limb(F(4.35, 0.55, s * 1.2), F(3.8, 0.6, s * 2.7), 0.55, 0.42, "white", 2, 0.3, 0.6)
            R.limb(F(4.35, 0.7, s * 1.65), F(4.35, 0.35, s * 1.65), 0.5, 0.5, "iris", 2, 0.3, 0.95)
            R.limb(F(4.45, 1.0, s * 0.95), F(3.8, 1.25, s * 2.9), 0.3, 0.3, "ink", 2, 0.3, 0.85)
        R.limb(F(4.75, 1.6, s * 0.75), F(4.0, 2.35, s * 3.1), 0.5, 0.38, "hair", 2, 0.3, 0.85, -0.6)      # mày xếch
        R.ball(F(3.6, -0.9, s * 2.7), 0.95, "skin", 1, 0.2, 0.14)        # gò má
        R.ball(F(0.4, -0.2, s * 4.7), 1.1, "skin", 1, 0.1, -0.05)        # tai
    # tóc rối: chỏm phủ sọ rồi từng lọn toả từ xoáy xuống gáy, thái dương, trán
    R.ball(F(-1.0, 1.9, 0), 4.75, "hair", 3, 0, -0.1)
    R.ball(F(-1.7, 0.2, 0), 4.3, "hair", 3, 0, -0.15)
    for ring, (cnt, l0, r0) in enumerate(((17, 4.6, 0.85), (19, 6.4, 0.8), (17, 7.9, 0.75))):
        for i in range(cnt):
            w = i / cnt * TAU + ring * 0.37
            cx, cz = math.cos(w), math.sin(w)
            if cx > (0.72, 0.45, 0.2)[ring] - (0.35 if cz < 0 else 0):
                continue
            rnd, rn2 = noise(i, ring + 20), noise(i, ring + 40)
            ln = l0 * (0.82 + 0.36 * rnd) * (0.8 if cx > 0.1 else 1)
            sway = math.sin(wv * TAU - w - ring) * (0.15 + 0.6 * wd)
            out = 0.4 + 1.3 * rn2        # ngọn vểnh ra ngoài
            a = F(-0.6 + cx * 1.0, 6.4 - 0.3 * ring, cz * 1.0 + 0.6)
            b = F(-0.9 + cx * (4.0 + 0.4 * rnd), 5.5 - ln * 0.2, cz * (4.2 + 0.3 * rn2))
            c = F(-1.0 + cx * (4.6 + 0.4 * rn2) - wd * 1.6 + sway * 0.4, 5.7 - ln * 0.68 + wd * 0.7, cz * (4.75 + 0.4 * rnd) + sway * 0.3)
            d = F(-1.0 + cx * (4.6 + out) - wd * 3.2 + sway, 5.6 - ln + wd * 1.8, cz * (4.7 + out) + sway * 0.7)
            R.chain([(*a, 0.95), (*b, r0 + 0.15), (*c, r0 * 0.85), (*d, 0.3)], "hair", 3, 0.4, 0.05 * ring, (0.3, -0.12, 0.12, -0.28)[(i + ring) % 4])
    for i, (x, z, dx1, dz1, h) in enumerate(((1.4, 0.8, 1.6, 1.4, 1.9), (0.4, -1.0, 0.6, -1.6, 2.2), (-1.0, 0.6, -1.8, 1.0, 2.1), (-2.2, -1.0, -2.6, -1.4, 1.6), (-1.6, 2.2, -1.6, 2.6, 1.5), (0.6, 2.4, 0.8, 2.4, 1.3), (0.2, -2.6, 0.2, -2.4, 1.3))):      # chỏm tóc dựng rối trên đỉnh đầu
        R.chain([F(x, 5.6, z, 1.1), F(x + dx1 * 0.35 - wd * 0.5, 6.4 + h * 0.5, z + dz1 * 0.35, 0.85), F(x + dx1 - wd * 1.6, 6.3 + h, z + dz1, 0.3)], "hair", 3, 0.4, 0.1, (0.3, 0.0, 0.18)[i % 3])
    for i, (z0, xm, ym, zm, x1, y1, z1) in enumerate(((1.4, 2.6, 6.5, 3.2, 3.0, 1.6, 5.0), (1.2, 3.5, 7.1, 2.3, 4.2, 2.9, 3.9), (0.9, 4.0, 7.6, 1.5, 4.9, 4.2, 2.4), (0.6, 4.1, 7.7, 0.2, 5.2, 3.0, -0.6), (0.4, 3.7, 7.2, -1.0, 4.9, 3.0, -2.1), (0.2, 2.9, 6.7, -2.4, 3.6, 2.7, -3.8), (0.0, 1.6, 6.0, -3.4, 1.6, 1.5, -4.9))):      # mái rẽ lệch, hất lên rồi rủ xuống hai bên trán
        R.chain([F(-0.6, 6.5, z0, 0.95), F(xm - wd * 0.4, ym, zm, 1.0), F((xm + x1) / 2 + 0.35 - wd * 0.8, (ym + y1) / 2 + 0.2, (zm + z1) / 2, 0.75), F(x1 - wd * 1.2, y1 + 0.15 * math.sin(wv * TAU + i) + wd, z1, 0.3)], "hair", 3, 0.4, 0.25, (0.3, -0.12, 0.18)[i % 3])
    return R


def render(R, d, half=False):
    yaw = math.radians(YAW[d])
    c, s = math.cos(yaw), math.sin(yaw)
    depth, sun = np.full((S, S), -1e9), LIGHTS[d in (5, 6, 7)]
    zone, part = np.full((S, S), -1, int), np.zeros((S, S), int)
    light = np.zeros((S, S))
    X, Y = np.arange(S) + 0.5, np.arange(S) + 0.5
    for x, y, z, r, k, pt, lift, glow in R.balls:
        if pt == 2 and d in (3, 4, 5):
            continue
        wx, wz = x * c + z * s, x * s - z * c
        u, v, q = S / 2 + wx * K, FOOT - (y * CP - wz * SP * 0.62) * K, (wz * CP + y * SP) * K
        r = max(r * K, 0.72)
        i0, i1, j0, j1 = max(0, int(u - r - 1)), min(S, int(u + r + 2)), max(0, int(v - r - 1)), min(S, int(v + r + 2))
        if i0 >= i1 or j0 >= j1:
            continue
        dx, dy = (X[i0:i1][None, :] - u) / r, (v - Y[j0:j1][:, None]) / r
        rr = dx * dx + dy * dy
        nz = np.sqrt(np.clip(1 - rr, 0, 1))
        dep = q + nz * r + lift * K
        sub = depth[j0:j1, i0:i1]
        hit = (rr <= 1) & (dep > sub)
        lit = dx * sun[0] + (dy * CP + nz * SP) * sun[1] + (nz * CP - dy * SP) * sun[2] + glow
        sub[hit] = dep[hit]
        zone[j0:j1, i0:i1][hit] = Z[k]
        part[j0:j1, i0:i1][hit] = pt
        light[j0:j1, i0:i1][hit] = lit[hit]
    zone[0], zone[-1], zone[:, 0], zone[:, -1] = -1, -1, -1, -1      # chừa mép cho viền
    on = zone >= 0
    acc, cnt = np.zeros_like(light), np.zeros_like(light)
    for dj in range(-1, 2):
        for di in range(-1, 2):
            w = 1.0 / (1 + dj * dj + di * di)
            same = on & shift(on, dj, di) & (shift(part, dj, di) == part) & (shift(zone, dj, di) == zone)
            acc += np.where(same, shift(light, dj, di) * w, 0)
            cnt += same * w
    sm = np.where(cnt > 0, acc / np.maximum(cnt, 1e-6), 0)
    crisp = np.isin(zone, (Z["hair"], Z["cloak"], Z["beard"], Z["scarf"], Z["steel"]))
    sm = np.where(crisp, (light * 0.75 + sm * 0.25) * 1.15 - 0.16, sm)
    sm = np.where(zone == Z["skin"], sm + 0.10, sm)
    shade = np.zeros((S, S), int)
    for q in STEPS:
        shade += sm <= q
    solid = on & ~np.isin(zone, BRIGHT)
    for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        nb, nbz, nbp = shift(depth, dj, di), shift(zone, dj, di), shift(part, dj, di)
        shade[solid & (nbz >= 0) & (nbp != part) & (nb - depth > 1.1 * K) & (nbp != 2)] = 5
        soft = solid & (nbz >= 0) & (nbz != zone) & (nbp == part) & (nb - depth > 0.25 * K)
        shade[soft] = np.minimum(5, shade[soft] + 1)
        lock = on & crisp & (nbz == zone) & (nb - depth > 0.6 * K)
        shade[lock] = np.minimum(5, shade[lock] + 1)
    # đầu và khăn đổ bóng xuống ngực
    out = np.zeros((S, S, 4), np.uint8)
    out[on, :3] = PAL[zone[on], np.clip(shade[on], 0, 5)]
    out[on, 3] = 255
    ring = np.zeros_like(on)
    for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        ring |= shift(on, dj, di)
    ring &= ~on
    out[ring] = (42, 26, 30, 255)
    return out


# ---------------------------------------------------------------- các dáng; t chạy 0..1
def idle(t):
    b = math.sin(t * TAU)
    return dict(breath=b, hip=(0, 13.2 + 0.12 * b, 0), hands=((1.5, -9.2 + 0.18 * b, 1.5), (1.7, -9.0 + 0.18 * b, -1.5)), wave=t, wind=0.03, nod=0.8 * b, blink=0.62 < t < 0.7, pulse=0.5 + 0.5 * b)


def swing(p, duty, reach, lift):
    p %= 1
    if p < duty:
        k = p / duty
        return reach * (1 - 2 * k), 0.0, (-8 if k < 0.2 else 0) + (22 * (k - 0.7) / 0.3 if k > 0.7 else 0)
    k = (p - duty) / (1 - duty)
    return reach * (2 * ease(k) - 1), math.sin(k * math.pi) * lift, 30 * (1 - k) - 14 * k


def walk(t):
    a, b = swing(t, 0.58, 4.3, 2.4), swing(t + 0.5, 0.58, 4.3, 2.4)
    w, up = math.cos(t * TAU), math.cos(t * 2 * TAU)
    return dict(hip=(0, 13.0 - 0.45 * up, 0), feet=((a[0], a[1], 2.2), (b[0], b[1], -2.2)), toes=(a[2], b[2]), lean=4, yaw=-7 * w, hipyaw=5 * w, turn=2 * w,
                hands=((0.8 - 4.2 * w, -8.9 + 0.7 * abs(w), 1.2), (0.8 + 4.2 * w, -8.9 + 0.7 * abs(w), -1.2)), wave=t * 2, wind=0.2, pulse=0.4)


def run(t):
    a, b = swing(t, 0.40, 7.2, 5.4), swing(t + 0.5, 0.40, 7.2, 5.4)
    w, up = math.cos(t * TAU + 0.3), math.sin(t * 2 * TAU - 0.4)
    k = lambda f: (f[0] - 1.0, f[1] + max(0, 1.2 * up), 0)
    return dict(hip=(0, 12.4 + 1.0 * up, 0), feet=((*k(a)[:2], 1.8), (*k(b)[:2], -1.8)), toes=(a[2] * 1.7, b[2] * 1.7), lean=19, yaw=-15 * w, hipyaw=9 * w, turn=6 * w, nod=-11,
                hands=((1.6 - 5.6 * w, -4.6 + 1.3 * -w, 0.2), (1.6 + 5.6 * w, -4.6 + 1.3 * w, -0.2)), wave=t * 2, wind=0.95 + 0.08 * up, pulse=0.6)


def along(keys, t):
    """Nội suy giữa các mốc (thời điểm, giá trị...)."""
    for (t0, *a), (t1, *b) in zip(keys, keys[1:]):
        if t <= t1:
            k = ease(min(1, max(0, (t - t0) / (t1 - t0))))
            return [p + (q - p) * k for p, q in zip(a, b)]
    return keys[-1][1:]


# mốc: t, tay (ngang, cao), lưỡi kiếm (ngang, cao), tầm với, xoay thân, đổ người, bước chân, wind
SLASH = {
    1: [(0, -75, 40, -120, 60, 6.5, -26, -4, 0.5, 0.1), (0.16, -80, 52, -150, 55, 6.0, -34, -7, 0.0, 0.1), (0.42, 5, 5, 15, 2, 9.2, 10, 13, 1.0, 0.7), (0.6, 22, -18, 38, -18, 8.6, 18, 15, 1.0, 0.55), (1, 18, -24, 30, -28, 7.8, 10, 6, 0.8, 0.2)],
    2: [(0, 20, -24, 34, -26, 7.8, 18, 8, 0.8, 0.2), (0.16, 28, -28, 52, -30, 7.4, 26, 7, 0.7, 0.2), (0.42, 5, 0, -5, 8, 9.2, -4, 12, 1.0, 0.7), (0.6, -62, 30, -95, 42, 8.4, -34, 4, 1.0, 0.55), (1, -60, 24, -85, 40, 7.0, -22, 0, 0.7, 0.2)],
    3: [(0, -30, 70, -160, 70, 6.5, -12, -8, 0.3, 0.1), (0.2, -22, 80, -170, 45, 7.0, -14, -13, 0.0, 0.1), (0.42, 0, 25, 0, 28, 9.4, 4, 14, 1.25, 0.9), (0.58, 4, -20, 6, -20, 9.2, 8, 24, 1.35, 0.7), (1, 4, -22, 8, -24, 8.4, 6, 18, 1.1, 0.25)],
}


def slash(n):
    def f(t):
        ha, he, ba, be, reach, yaw, lean, st, wind = along(SLASH[n], t)
        return dict(sword=(ha, he, ba, be, reach), yaw=yaw, turn=-yaw * 0.75, lean=lean, nod=-lean * 0.5, hip=(1.6 * st, 13.0 - 1.9 * st, 0), feet=((5.4 * st, 0, 2.7), (-4.2 * st, 0, -2.9)), toes=(0, 14 * st),
                    hands=((-2.5 + 2 * abs(yaw) / 40, -6.0, 3.4), (0, 0, 0)), grip2=n == 3, wind=wind, wave=t * 1.5, pulse=1, shout=0.25 < t < 0.75)
    return f


def dash(t):
    e = math.sin(min(1, t * 1.25) * math.pi * 0.5) if t < 0.8 else 1 - (t - 0.8) / 0.2 * 0.6
    return dict(hip=(1.0 * e, 12.6 - 3.0 * e, 0), lean=14 + 26 * e, nod=-22 * e, feet=((1 + 6.4 * e, 0.6 * e, 2.0), (-1 - 8.2 * e, 1.6 * e, -2.0)), toes=(-10 * e, 46 * e), hands=((-5.5 * e, -5.5, 2.0), (-5.0 * e, -5.0, -2.4)), wind=0.3 + 1.0 * e, wave=t * 2, pulse=1)


def guard(t):
    k = math.sin(t * math.pi)
    return dict(sword=(-22 + 6 * k, -14 + 12 * k, 38 + 6 * k, 58, 6.4 + 1.2 * k), hip=(-0.6 + 1.0 * k, 11.9, 0), lean=6 + 5 * k, yaw=-14, turn=12, nod=-2, feet=((3.4, 0, 3.0), (-3.4, 0, -3.0)), toes=(0, 8), hands=((5.0, -1.6 + k, -1.5), (0, 0, 0)), wind=0.08 + 0.3 * k, wave=t, pulse=0.6 + 0.4 * k)


def ride(t):
    b = math.sin(t * TAU)
    return dict(half=1, breath=b, hip=(0, 13.2 + 0.12 * b, 0), lean=3, hands=((5.6, -5.2 + 0.1 * b, -2.6), (5.6, -5.2 + 0.1 * b, 2.6)), wind=0.12, wave=t, pulse=0.4 + 0.3 * b, blink=0)


def sit(t):
    b = math.sin(t * TAU)
    return dict(hip=(-1.6, 8.0, 0), feet=((4.6, 0, 2.8), (4.6, 0, -2.8)), breath=b, lean=5 + b * 0.5, nod=4 + b, hands=((4.4, -6.6, -0.6), (4.4, -6.6, 0.6)), wave=t, wind=0.0, blink=0.6 < t < 0.72, pulse=0.5 + 0.5 * b)


def rod(t):
    """Cầm cần câu bằng hai tay; t 0..1 là cần từ chúc xuống tới vung ra sau. Tay phải ở (x, y) của GRIP."""
    up = 1.1 * t
    a = math.radians(25 + 100 * up)
    x, y = 8 - 5 * up, (14 + 10 * up) / CP
    p, q = (x, y, -0.6), (x + 3.4 * math.cos(a), y + 3.4 * math.sin(a), 0.6)
    return lambda d: dict(hip=(-0.4, 12.6, 0), lean=3 - 8 * up, nod=2 - 4 * up, feet=((2.6, 0, 2.8), (-2.4, 0, -2.8)), wind=0.05, wave=t * 0.4, at=(q, p) if d == 6 else (p, q), elbow=((-0.6, -1, 0.5), (-0.6, -1, -0.5)), pulse=0.5)


def cradle(t):
    """Nhìn thẳng, chìa hai tay đỡ cá; tay cách trục thân 5..9 điểm."""
    g, x = 5 + 4 * t, 5.0
    y = (12 + x * SP * 0.62) / CP
    return dict(hip=(0, 13.0, 0), nod=9, lean=2, at=((x, y, g), (x, y, -g)), elbow=((-0.7, -1, 0.8), (-0.7, -1, -0.8)), wind=0.03, pulse=0.6)


with open(os.path.join(ROOT, "src", "ch1", "bowl.json")) as f:
    BOWL = json.load(f)


def drink(t):
    """Đỡ bát thuốc của Lyra rồi uống, theo bảng src/ch1/bowl.json (chỗ bàn tay trong khung 64 điểm nhìn từ bên trái)."""
    p = BOWL[round(t * (len(BOWL) - 1))]
    up = max(0, 44 - p[3]) / 8
    return dict(nod=-3 * up - 6 * p[6], blink=p[6] > 0, wind=0.03, at=((32 - p[2], (60 - p[3] + 0.3) / CP, 1.4), None), elbow=((-0.5, -1, 0.5), (-1, 0, -0.35)), pulse=0.4)


MOVE = [("idle", 12, idle, 1), ("walk", 12, walk, 1), ("run", 12, run, 1)]
ACT = [[("slash1", 8, slash(1), 0), ("slash2", 8, slash(2), 0)], [("slash3", 8, slash(3), 0), ("dash", 6, dash, 0)], [("guard", 4, guard, 0), ("ride", 4, ride, 1), ("sit", 8, sit, 1)]]
MORE = [("rod", 10, rod, 0, (6, 2)), ("cradle", 5, cradle, 0, (0,)), ("drink", len(BOWL), drink, 0, (2,))]      # chỉ vẽ vài hướng, xếp dưới cùng tấm kael_act
ALL = {n: (c, f, lp) for n, c, f, lp, *_ in MOVE + [a for g in ACT for a in g] + MORE}


def shot(job):
    name, i, d = job
    n, f, lp = ALL[name]
    p = f(i / (n if lp else n - 1))
    return render(kael(p(d) if callable(p) else p), d)


def main():
    table, jobs, place = {}, [], []
    for g, (n, c, _, _) in enumerate(MOVE):
        table[n] = [0, 0, g * 8, c]
        for d in range(8):
            for i in range(c):
                jobs.append((n, i, d)); place.append((0, i, g * 8 + d))
    for g, row in enumerate(ACT):
        x = 0
        for n, c, _, _ in row:
            table[n] = [1, x, g * 8, c]
            for d in range(8):
                for i in range(c):
                    jobs.append((n, i, d)); place.append((1, x + i, g * 8 + d))
            x += c
    y, more = 24, {}
    for n, c, _, _, dirs in MORE:
        more[n] = {}
        for d in dirs:
            more[n][d] = y * 16
            for i in range(c):
                jobs.append((n, i, d)); place.append((1, i % 16, y + i // 16))
            y += (c + 15) // 16
    sheets = [np.zeros((24 * S, 12 * S, 4), np.uint8), np.zeros((y * S, 16 * S, 4), np.uint8)]
    with Pool() as pool:
        for (k, x, y), im in zip(place, pool.map(shot, jobs, 6)):
            sheets[k][y * S:(y + 1) * S, x * S:(x + 1) * S] = im
    head = Rig()
    head.balls = [b for b in kael(dict(idle(0.65), wave=0)).balls if b[5] in (1, 2, 3)]
    a = render(head, 1)
    ys, xs = np.where(a[..., 3] > 0)
    Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]).save(os.path.join(ROOT, "public", "assets", "hd2d", "kael_lying_head.png"))
    for k, f in enumerate(("kael.png", "kael_act.png")):
        Image.fromarray(sheets[k]).quantize(256, method=Image.Quantize.FASTOCTREE, dither=0).save(os.path.join(ROOT, "public", "assets", "anim8", f))
    with open(os.path.join(ROOT, "src", "engine", "kael.json"), "w") as f:
        json.dump({"cell": S, "k": K, "sheets": [["anim8/kael.png", 12, 24], ["anim8/kael_act.png", 16, len(sheets[1]) // S]], "anims": table, "more": more}, f, separators=(",", ":"))


def look(out, sc, specs):
    rows = []
    with Pool() as pool:
        for sp in specs:
            n, d = sp.split(":")[:2]
            jobs = [(n, 0, e) for e in range(8)] if d == "all" else [(n, i, int(d)) for i in range(ALL[n][0])]
            rows.append(np.concatenate(pool.map(shot, jobs), 1))
    w = max(r.shape[1] for r in rows)
    a = np.concatenate([np.pad(r, ((0, 0), (0, w - r.shape[1]), (0, 0))) for r in rows], 0)
    bg = Image.new("RGB", (w, a.shape[0]), (126, 150, 92))
    im = Image.fromarray(a)
    bg.paste(im, (0, 0), im)
    bg.resize((w * sc, a.shape[0] * sc), 0).save(out)


if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "xem":
        look(sys.argv[2], int(sys.argv[3]), sys.argv[4:])
    else:
        main()
