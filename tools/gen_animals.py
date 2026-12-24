"""Sprite thú của bản three.js: chó (3 bộ lông), mèo (2 màu), sóc, chim sẻ.

Mỗi con là một bộ xương 3D bọc các khối cầu (xương, cơ, lông), vẽ chiếu thẳng ở độ phân giải gấp 4 rồi thu nhỏ:
bóng đổ theo khối, thớ lông chạy dọc xương, hoa văn lông theo vị trí trên thân, viền sẫm 1 px như dân làng.
Chân bước bằng động học ngược (IK) nên bàn chân bám đất đúng nhịp.

Sheet: mỗi cột là một khung hình (thứ tự trong ANIMS), mỗi hàng là một hướng nhìn:
  0 S (mặt về người chơi), 1 SE, 2 E (sang phải), 3 NE, 4 N (quay lưng). Hướng tây do game lật ngang.
Mặt đất cao hơn đáy ô `foot` điểm ảnh. Bảng cột được ghi ra web3d/src/animalSheets.json để game đọc.

Chạy: python3 tools/gen_animals.py [dog_tan cat_grey ...]  ->  assets/hd2d/animals/
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "hd2d", "animals")
TABLE = os.path.join(ROOT, "web3d", "src", "animalSheets.json")
SS = 4                                   # số điểm con mỗi cạnh điểm ảnh
PITCH = math.radians(16)                 # máy quay hơi nhìn xuống
YAWS = [90, 42, 0, -42, -90]             # S, SE, E, NE, N
LIGHT = np.array([-0.42, 0.78, 0.46])    # nắng từ trên, bên trái, phía trước
RNG = np.random.default_rng(5)
NOISE = RNG.random((64, 64)).astype(np.float32)


def V(*a):
    return np.array(a, np.float32)


def vnoise(a, b):
    """Nhiễu mượt 2 chiều, 0..1."""
    ia, ib = np.floor(a).astype(int), np.floor(b).astype(int)
    fa, fb = a - ia, b - ib
    fa, fb = fa * fa * (3 - 2 * fa), fb * fb * (3 - 2 * fb)
    g = lambda i, j: NOISE[i & 63, j & 63]
    return (g(ia, ib) * (1 - fa) + g(ia + 1, ib) * fa) * (1 - fb) + (g(ia, ib + 1) * (1 - fa) + g(ia + 1, ib + 1) * fa) * fb


def blur(a, r):
    """Làm mờ hộp hai lượt, bán kính r điểm con."""
    for _ in range(2):
        for ax in (0, 1):
            p = [(0, 0)] * a.ndim
            p[ax] = (r + 1, r)
            c = np.cumsum(np.pad(a, p, mode="edge"), axis=ax)
            n = a.shape[ax]
            hi, lo = [slice(None)] * a.ndim, [slice(None)] * a.ndim
            hi[ax], lo[ax] = slice(2 * r + 1, 2 * r + 1 + n), slice(0, n)
            a = (c[tuple(hi)] - c[tuple(lo)]) / (2 * r + 1)
    return a


class Body:
    """Danh sách khối cầu: vị trí (f tới trước, u lên trên, s sang bên người xem khi quay phải), bán kính, chất liệu."""

    def __init__(self):
        self.balls = []
        self.n = 0
        self.xf = None      # phép biến đổi áp cho các khối thêm sau (cong lưng, dựng người)

    def bone(self, pts, rad, mat, fuzz=0.0, step=0.32):
        """Chuỗi khối cầu dọc đường gấp khúc pts, bán kính nội suy theo rad."""
        self.n += 1
        L = 0.0
        pts = [np.asarray(p, np.float32) for p in pts]
        for (a, b, ra, rb) in zip(pts, pts[1:], rad, rad[1:]):
            d = float(np.linalg.norm(b - a))
            k = max(1, int(d / max(0.35, min(ra, rb) * step)))
            for i in range(k + 1):
                t = i / k
                p = a + (b - a) * t
                self.add(p, ra + (rb - ra) * t, mat, L + d * t, fuzz)
            L += d

    def add(self, p, r, mat, L=0.0, fuzz=0.0):
        p = np.asarray(p, np.float32)
        if self.xf is not None:
            p = self.xf(p)
        self.balls.append((p, r, mat, L, self.n, fuzz))

    def both(self, pts, rad, mat, **k):
        for sg in (1, -1):
            self.bone([V(p[0], p[1], p[2] * sg) for p in pts], rad, mat, **k)


def render(body, w, h, yaw, coat, foot_h):
    """Vẽ một khung hình w x h; gốc toạ độ ở giữa ô, cao hơn đáy foot_h điểm ảnh (chừa chỗ cho chân ở gần người xem)."""
    W, H = w * SS, h * SS
    zb = np.full((H, W), -1e9, np.float32)
    nrm = np.zeros((H, W, 3), np.float32)
    col = np.zeros((H, W, 3), np.float32)
    flat = np.zeros((H, W), bool)
    grp = np.zeros((H, W), np.int32)
    ya = math.radians(yaw)
    cy, sy, cp, sp = math.cos(ya), math.sin(ya), math.cos(PITCH), math.sin(PITCH)
    # hàng = trục màn hình (phải, lên, về phía người xem) theo hệ (f, u, s)
    R = np.array([[cy, 0, -sy], [-sy * sp, cp, -cy * sp], [sy * cp, sp, cy * cp]], np.float32)
    for (p, r, mat, L, gid, fuzz) in body.balls:
        q = R @ p
        cx, cyy = (q[0] + w / 2) * SS, (h - foot_h - q[1]) * SS
        rr = r * SS
        ax, bx = max(0, int(cx - rr - 1)), min(W, int(cx + rr + 2))
        ay, by = max(0, int(cyy - rr - 1)), min(H, int(cyy + rr + 2))
        if ax >= bx or ay >= by:
            continue
        yy, xx = np.mgrid[ay:by, ax:bx]
        dx, dy = (xx + 0.5 - cx) / rr, (cyy - yy - 0.5) / rr
        d2 = dx * dx + dy * dy
        if fuzz:
            ang = np.arctan2(dy, dx)
            d2 = d2 * (1 + fuzz * (vnoise(ang * 5 + gid * 7, np.full_like(ang, L * 0.8)) - 0.35)) ** 2
        m = d2 < 1
        if not m.any():
            continue
        dz = np.sqrt(np.clip(1 - d2, 0, 1))
        z = q[2] + dz * r
        m &= z > zb[ay:by, ax:bx]
        if not m.any():
            continue
        n_s = np.stack([dx[m], dy[m], dz[m]], -1).astype(np.float32)
        n_b = n_s @ R                      # pháp tuyến trong hệ thân
        P = p + n_b * r
        c, is_flat = coat(mat, P, n_b, L, r, gid)
        zb[ay:by, ax:bx][m] = z[m]
        nrm[ay:by, ax:bx][m] = n_s
        col[ay:by, ax:bx][m] = c
        flat[ay:by, ax:bx][m] = is_flat
        grp[ay:by, ax:bx][m] = gid
    a = zb > -1e8
    af = a.astype(np.float32)
    wgt = np.maximum(blur(af, 3), 1e-3)
    ns = blur(nrm * af[..., None], 3) / wgt[..., None]
    ns = ns * 0.75 + nrm * 0.25
    ns /= np.maximum(np.linalg.norm(ns, axis=-1, keepdims=True), 1e-4)
    lit = np.clip(ns @ (LIGHT / np.linalg.norm(LIGHT)) * 0.62 + 0.42, 0, 1.05)
    zf = np.where(a, zb, 0)
    # khe giữa hai khối và phần bị khối gần hơn che thì tối đi
    avg = blur(zf * af, 7) / np.maximum(blur(af, 7), 1e-3)
    ao = np.clip(1 - np.maximum(avg - zf, 0) * 0.075, 0.55, 1)
    shade = (0.44 + 0.74 * lit) * ao
    cool = np.array([0.90, 0.93, 1.08], np.float32)
    warm = np.array([1.05, 1.0, 0.92], np.float32)
    k = np.clip((shade - 0.5) * 2, 0, 1)[..., None]
    rgb = col * np.where(flat, 1.0, shade)[..., None] * np.where(flat[..., None], 1.0, cool * (1 - k) + warm * k)
    rgb = np.clip(rgb, 0, 255)
    # thu nhỏ: điểm ảnh có màu khi hơn 45% diện tích được phủ
    box = lambda t: t.reshape(h, SS, w, SS, -1).sum((1, 3))
    cov = box(af)[..., 0]
    small = box(rgb * af[..., None]) / np.maximum(cov, 1)[..., None]
    solid = cov > SS * SS * 0.45
    # chi tiết nhỏ (mắt, mũi) giữ nguyên màu, không bị trộn nhạt
    fl = (flat & a).astype(np.float32)
    fc = box(fl)[..., 0]
    small = np.where((fc > SS * SS * 0.34)[..., None], box(rgb * fl[..., None]) / np.maximum(fc, 1)[..., None], small)
    # nét tối mảnh giữa chân gần và chân xa / đầu và thân
    zs = box(zf * af[..., None][..., 0])[..., 0] / np.maximum(cov, 1)
    zp = np.pad(np.where(solid, zs, -99), 1, constant_values=-99)
    step = np.zeros((h, w), np.float32)
    for oy, ox in ((0, 1), (2, 1), (1, 0), (1, 2)):
        step = np.maximum(step, zp[oy:oy + h, ox:ox + w] - zs)
    small = np.where((solid & (step > 5.0) & (step < 60))[..., None], small * 0.66, small)
    out = np.zeros((h, w, 4), np.uint8)
    out[..., :3] = np.clip(small, 0, 255)
    out[..., 3] = np.where(solid, 255, 0)
    # viền ngoài: màu của điểm cạnh bên, làm sẫm
    sp4 = np.pad(np.where(solid[..., None], small, 0), ((1, 1), (1, 1), (0, 0)))
    s4 = np.pad(solid, 1)
    acc, cnt = np.zeros((h, w, 3)), np.zeros((h, w))
    for oy, ox in ((0, 1), (2, 1), (1, 0), (1, 2)):
        acc += sp4[oy:oy + h, ox:ox + w]
        cnt += s4[oy:oy + h, ox:ox + w]
    ring = ~solid & (cnt > 0)
    tint = acc / np.maximum(cnt, 1)[..., None]
    out[ring, :3] = np.clip(tint[ring] * 0.22 + np.array([16, 9, 8]), 0, 255)
    out[ring, 3] = 255
    return out


# ------------------------------------------------------------------ lông
def fur(c, P, L, n, gid, amt=0.2, fine=1.0):
    """Thớ lông: vệt sáng tối dài theo trục xương."""
    ang = np.arctan2(n[:, 1], n[:, 2] + 1e-3)
    v = vnoise(P[:, 0] * 0.42 * fine + L * 0.12 + gid * 3.1, ang * 5.5 + P[:, 1] * 0.8 * fine + gid * 5.7)
    v2 = vnoise(P[:, 0] * 0.95 * fine + gid, P[:, 1] * 1.25 * fine + P[:, 2] * 0.7)
    return c * (1 + amt * (v - 0.5) * 1.1 + amt * 0.8 * (v2 - 0.5))[:, None]


def mix(a, b, k):
    k = np.clip(k, 0, 1)
    k = k[:, None] if np.ndim(k) else k
    return np.asarray(a, np.float32) * (1 - k) + np.asarray(b, np.float32) * k


def step01(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def rep(c, n):
    return np.repeat(np.asarray([c], np.float32), n, 0)


FLAT = {"eye": (22, 15, 13), "nose": (30, 22, 22), "glint": (250, 246, 236), "tongue": (214, 104, 108), "mouth": (84, 34, 36),
        "beak": (74, 62, 56), "nut": (134, 92, 48), "lid": (52, 34, 28)}

DOGS = {
    "dog_tan": dict(base=(204, 146, 86), back=(140, 86, 50), pale=(244, 222, 184), ear=(122, 72, 42), muz=(96, 62, 46), saddle=0.62, sock=8),
    "dog_collie": dict(base=(58, 52, 56), back=(40, 36, 42), pale=(246, 240, 230), ear=(46, 40, 44), muz=(236, 226, 214), saddle=0.2, sock=15, collar=True),
    "dog_grey": dict(base=(164, 164, 170), back=(86, 88, 100), pale=(242, 240, 236), ear=(74, 74, 86), muz=(232, 228, 222), saddle=0.35, sock=14, mask=True),
}


def dog_coat(D):
    def coat(mat, P, n, L, r, gid):
        m = len(P)
        if mat in FLAT:
            return rep(FLAT[mat], m), True
        f, u, s = P[:, 0], P[:, 1], P[:, 2]
        wob = (vnoise(f * 0.45 + 9, s * 0.45 + u * 0.3) - 0.5)
        c = rep(D["base"], m)
        if mat == "torso":
            c = mix(c, D["back"], step01(n[:, 1] + wob * 0.9, 1 - D["saddle"] - 0.32, 1 - D["saddle"] + 0.12))
            c = mix(c, D["pale"], step01(-n[:, 1] + wob * 0.5, 0.42, 0.78))
        elif mat == "neck":
            if D.get("collar"):
                c = mix(c, D["pale"], step01(L + wob * 5, 0.5, 2.4))
            else:
                c = mix(c, D["back"], step01(n[:, 1] - n[:, 0] * 0.4 + wob * 0.8, 0.25, 0.8) * 0.8)
                c = mix(c, D["pale"], step01(n[:, 0] - n[:, 1] * 0.7 + wob * 0.5, 0.35, 0.85))
        elif mat == "head":
            if D.get("collar"):
                c = mix(c, D["pale"], step01(1.5 - np.abs(s) + wob, 0, 0.8) * step01(n[:, 0] + n[:, 1], 0.2, 0.6))
                c = mix(c, (188, 120, 70), step01(-n[:, 1], 0.1, 0.5))
            elif D.get("mask"):
                c = mix(c, D["back"], step01(n[:, 1] + wob * 0.4, 0.35, 0.7))
                c = mix(c, D["pale"], step01(n[:, 0] * 0.8 - n[:, 1] + wob * 0.4, 0.15, 0.55))
            else:
                c = mix(c, D["back"], step01(n[:, 1] + wob * 0.4, 0.62, 0.95) * 0.6)
                c = mix(c, D["pale"], step01(-n[:, 1] + wob * 0.3, 0.3, 0.7))
        elif mat == "muzzle":
            c = mix(rep(D["pale"], m), D["muz"], step01(n[:, 1] + wob * 0.3, 0.1, 0.65) * 0.85)
        elif mat == "ear":
            c = rep(D["ear"], m)
            c = mix(c, (214, 150, 128), step01(n[:, 0], 0.55, 0.9) * 0.7)
        elif mat in ("fore", "hind"):
            c = mix(c, D["pale"], step01(D["sock"] + wob * 3 - u, -1.2, 1.6))
        elif mat == "tail":
            c = mix(rep(D["back"], m), D["base"], step01(-n[:, 1] + wob, 0.0, 0.5))
            c = mix(c, D["pale"], step01(L + wob * 4, 16, 20))
        elif mat == "collar":
            return rep((168, 52, 44), m), False
        return fur(c, P, L, n, gid, 0.24), False
    return coat


CATS = {
    "cat_grey": dict(base=(150, 146, 142), dark=(74, 70, 74), pale=(236, 230, 218), eye=(150, 206, 92)),
    "cat_orange": dict(base=(226, 148, 74), dark=(172, 92, 38), pale=(250, 234, 206), eye=(196, 186, 74)),
}


def cat_coat(D):
    def coat(mat, P, n, L, r, gid):
        m = len(P)
        if mat == "iris":
            return rep(D["eye"], m), True
        if mat == "nose":
            return rep((206, 122, 118), m), True
        if mat in FLAT:
            return rep(FLAT[mat], m), True
        f, u, s = P[:, 0], P[:, 1], P[:, 2]
        wob = vnoise(f * 0.35 + 3, u * 0.35 + s * 0.2) - 0.5
        c = rep(D["base"], m)
        if mat == "torso":
            band = np.sin(L * 1.25 + wob * 5 + np.abs(n[:, 1]) * 1.2)
            c = mix(c, D["dark"], step01(band, 0.25, 0.7) * step01(n[:, 1], -0.45, 0.1) * 0.9)
            c = mix(c, D["dark"], step01(n[:, 1] + wob * 0.2, 0.86, 0.98) * 0.8)
            c = mix(c, D["pale"], step01(-n[:, 1] + wob * 0.4, 0.5, 0.85))
        elif mat == "neck":
            c = mix(c, D["pale"], step01(n[:, 0] - n[:, 1] * 0.4 + wob * 0.4, 0.35, 0.8))
        elif mat == "head":
            st = np.cos(s * 2.5) * step01(n[:, 1], 0.35, 0.6)
            c = mix(c, D["dark"], step01(st, 0.35, 0.75) * 0.85)
            c = mix(c, D["dark"], step01(np.sin(u * 2.3 + 1), 0.5, 0.9) * step01(np.abs(n[:, 2]), 0.55, 0.8) * 0.7)
            c = mix(c, D["pale"], step01(-n[:, 1] + wob * 0.2, 0.3, 0.6))
        elif mat == "muzzle":
            c = rep(D["pale"], m)
        elif mat == "ear":
            c = mix(c, (226, 160, 146), step01(n[:, 0], 0.5, 0.85) * 0.8)
        elif mat in ("fore", "hind"):
            c = mix(c, D["dark"], step01(np.sin(u * 1.5 + 0.6), 0.3, 0.75) * step01(u, 4, 6) * 0.8)
            c = mix(c, D["pale"], step01(4.4 + wob * 2 - u, -0.6, 0.8))
        elif mat == "tail":
            c = mix(c, D["dark"], step01(np.sin(L * 1.35), 0.1, 0.55) * 0.9)
            c = mix(c, D["dark"], step01(L, 20, 23))
        return fur(c, P, L, n, gid, 0.18, 1.25), False
    return coat


def squirrel_coat(mat, P, n, L, r, gid):
    m = len(P)
    if mat in FLAT:
        return rep(FLAT[mat], m), True
    c = rep((186, 98, 48), m)
    wob = vnoise(P[:, 0] * 0.5, P[:, 1] * 0.5 + P[:, 2] * 0.4) - 0.5
    if mat == "torso":
        c = mix(c, (140, 68, 36), step01(-n[:, 0] + n[:, 1] * 0.3 + wob, 0.35, 0.9) * 0.7)
        c = mix(c, (246, 230, 204), step01(n[:, 0] - n[:, 1] * 0.5 + wob * 0.4, 0.45, 0.75) * (r > 2))
    elif mat == "back":
        c = mix(c, (140, 68, 36), step01(n[:, 2] + wob, 0.6, 1.1) * 0.7)
    elif mat == "belly":
        c = rep((246, 230, 204), m)
    elif mat == "head":
        c = mix(c, (246, 230, 204), step01(-n[:, 1] + wob * 0.2, 0.35, 0.65))
    elif mat == "ear":
        c = rep((128, 58, 32), m)
    elif mat == "tail":
        c = mix(rep((206, 116, 60), m), (128, 58, 30), step01(0.62 - np.hypot(n[:, 2], n[:, 1] * 0.5) + wob * 0.5, 0, 0.4))
        c = mix(c, (238, 176, 112), step01(np.abs(n[:, 0]) + wob, 0.7, 1.05) * 0.6)
    elif mat in ("fore", "hind"):
        c = mix(c, (150, 74, 38), step01(3 - P[:, 1], 0, 1.5) * 0.6)
    return fur(c, P, L, n, gid, 0.26, 1.5), False


def sparrow_coat(mat, P, n, L, r, gid):
    m = len(P)
    if mat in FLAT:
        return rep(FLAT[mat], m), True
    if mat == "leg":
        return rep((176, 118, 88), m), False
    f, u, s = P[:, 0], P[:, 1], P[:, 2]
    wob = vnoise(f * 0.9, s * 0.9 + u * 0.5) - 0.5
    if mat == "torso":
        c = mix(rep((206, 196, 180), m), (150, 104, 66), step01(n[:, 1] + wob * 0.3, 0.1, 0.4))
        c = mix(c, (64, 42, 32), step01(np.sin(s * 2.6), 0.4, 0.8) * step01(n[:, 1], 0.3, 0.5))
        c = mix(c, (44, 34, 34), step01(n[:, 0] - n[:, 1] * 0.2 + wob * 0.3, 0.62, 0.8))       # yếm đen
    elif mat == "head":
        c = mix(rep((232, 226, 214), m), (140, 72, 42), step01(np.abs(n[:, 2]) * 0.3 + n[:, 1] + wob * 0.1, 0.18, 0.4))
        c = mix(c, (126, 122, 122), step01(n[:, 1] - np.abs(n[:, 2]) * 0.3, 0.72, 0.86))
        c = mix(c, (44, 34, 34), step01(n[:, 0] - n[:, 1], 0.85, 1.05))
    elif mat == "wing":
        c = mix(rep((164, 106, 62), m), (58, 40, 34), step01(np.sin(L * 2.1 + f * 1.3), 0.0, 0.5) * 0.85)
        c = mix(c, (238, 228, 210), step01(np.sin(L * 0.9 + 1.2), 0.9, 0.98))
    else:   # đuôi
        c = mix(rep((96, 68, 52), m), (52, 38, 34), step01(np.sin(s * 3), 0, 0.5))
    return fur(c, P, L, n, gid, 0.16, 2.0), False


# ------------------------------------------------------------------ xương
def ik(a, b, l1, l2, bend):
    """Khớp giữa của hai đoạn l1, l2 nối a -> b, gập về phía bend (+1 tới trước, -1 ra sau)."""
    d = b - a
    L = float(np.hypot(d[0], d[1]))
    L = min(max(L, abs(l1 - l2) + 0.05), l1 + l2 - 0.05)
    k = (l1 * l1 - l2 * l2 + L * L) / (2 * L)
    h = math.sqrt(max(0.0, l1 * l1 - k * k))
    e = d[:2] / max(1e-4, float(np.hypot(d[0], d[1])))
    mid = a[:2] + e * k + np.array([-e[1], e[0]]) * h * bend
    return V(mid[0], mid[1], (a[2] + b[2]) / 2)


def foot(phase, stride, lift, stance=0.6):
    p = phase % 1
    if p < stance:
        return stride * (0.5 - p / stance), 0.0
    q = (p - stance) / (1 - stance)
    return stride * (-0.5 + (q * q * (3 - 2 * q))), lift * math.sin(math.pi * q)


class Quad:
    """Kích thước thú bốn chân; đơn vị là điểm ảnh của sheet."""

    def __init__(self, **k):
        self.__dict__.update(k)

    def leg(self, b, side, front, dx, dy, oy, pitch_u, mat_r=1.0):
        """Một chân: dx, dy là độ lệch bàn chân so với chỗ đứng; oy là độ nhún của thân."""
        s = side
        if front:
            f0, u0, w = self.sh
            sh = V(f0, u0 + oy + pitch_u, w * s)
            paw = V(f0 - self.fo + dx, self.pr + dy, (w + 0.1) * s)
            wr = paw + V(-0.6 - dy * 0.25, self.wr, 0)
            el = ik(sh, wr, self.f1, self.f2, -1)
            r = self.fr
            b.bone([sh, el, wr, paw, paw + V(self.toe, -0.2, 0)], [r[0], r[1], r[2], self.pr, self.pr * 0.92], "fore")
        else:
            f0, u0, w = self.hp
            hp = V(f0, u0 + oy - pitch_u, w * s)
            paw = V(f0 - self.ho + dx, self.pr + dy, (w + 0.2) * s)
            hk = paw + V(-1.6 - dy * 0.35, self.hk, 0)
            kn = ik(hp, hk, self.h1, self.h2, 1)
            r = self.hr
            b.bone([hp, kn, hk, paw, paw + V(self.toe, -0.2, 0)], [r[0], r[1], r[2], self.pr, self.pr * 0.92], "hind")


DOG = Quad(sh=(11.5, 24.5, 4.0), hp=(-13, 25.5, 4.0), fo=1.0, ho=1.5, wr=5.2, hk=7.6, f1=10.2, f2=10.6, h1=11.5, h2=9.6,
           pr=1.75, toe=2.1, fr=(4.6, 2.9, 1.9), hr=(6.2, 3.6, 1.75))
CAT = Quad(sh=(8.0, 14.4, 2.7), hp=(-8.5, 15.0, 2.8), fo=0.6, ho=1.2, wr=3.3, hk=4.8, f1=6.2, f2=6.4, h1=7.4, h2=6.2,
           pr=1.3, toe=1.5, fr=(2.9, 1.9, 1.35), hr=(4.0, 2.4, 1.3))


def dog_head(b, at, tilt=0.0, turn=0.0, eyes="open", mouth=0.0, ears=0.0):
    """Đầu chó, tâm sọ ở `at`; tilt > 0 là cúi xuống; turn quay sang người xem (rad)."""
    ct, st, cr, sr = math.cos(tilt), math.sin(tilt), math.cos(turn), math.sin(turn)

    def T(f, u, s):
        f, u = f * ct + u * st, -f * st + u * ct
        return at + V(f * cr - s * sr, u, f * sr + s * cr)
    b.bone([T(-1.5, 0, 0), T(1.6, 0.3, 0)], [5.0, 4.7], "head", fuzz=0.05)
    for s in (1, -1):
        b.add(T(0.8, -1.6, 2.5 * s), 2.9, "head")
    b.bone([T(3.4, -0.6, 0), T(6.6, -1.5, 0), T(9.6, -2.0, 0)], [3.4, 2.65, 2.0], "muzzle")
    if mouth:
        b.bone([T(3.5, -3.0, 0), T(8.2, -3.4 - 2.6 * mouth, 0)], [1.9, 1.2], "muzzle")
        b.bone([T(5.0, -2.9 - mouth, 0), T(9.0, -3.3 - 1.9 * mouth, 0)], [1.0, 0.95], "tongue")
    else:
        b.bone([T(3.4, -3.1, 0), T(8.0, -3.6, 0)], [1.7, 1.15], "muzzle")
    b.add(T(11.0, -1.1, 0), 1.25, "nose")
    for s in (1, -1):
        if eyes == "open":
            b.add(T(4.1, 1.35, 2.75 * s), 1.15, "eye")
            b.add(T(4.9, 1.95, 2.95 * s), 0.42, "glint")
        else:
            b.bone([T(3.7, 0.9, 3.2 * s), T(5.0, 0.7, 2.5 * s)], [0.55, 0.5], "lid")
        # tai dựng, chóp gập nhẹ ra trước
        e = [T(-1.4 - ears, 3.4, 3.2 * s), T(-1.8 - ears * 2, 7.0 - ears, 4.0 * s), T(0.2 - ears * 2.6, 8.8 - ears * 2.2, 4.5 * s)]
        b.bone(e, [2.1, 1.5, 0.7], "ear")


def dog_tail(b, root, lift, wag, fuzz=0.35):
    """lift 0 rủ xuống, 1 cong lên; wag lệch ngang."""
    pts, a = [root], math.pi + 0.9 - lift * 2.1
    p, w = root, 0.0
    for i in range(6):
        p = p + V(math.cos(a) * 3.7, math.sin(a) * 3.7 * (1 if lift > 0.2 else 1), 0)
        w = wag * ((i + 1) / 6) ** 1.3 * 6.5
        pts.append(V(p[0], max(p[1], 1.9), root[2] + w))
        a -= 0.30 * lift
    b.bone(pts, [1.8, 2.3, 2.8, 2.9, 2.6, 1.9, 0.7], "tail", fuzz=fuzz)


def dog(pose, t, n):
    b = Body()
    Q = DOG
    ph = t / n
    osc = math.sin(2 * math.pi * ph)
    if pose in ("stand", "walk", "run", "sniff", "bark"):
        oy, pit, feet, head_f, head_u, tilt, lift, wag, turn = 0, 0, [(0, 0)] * 4, 0, 0, 0.0, 0.62, 0, 0
        ears, mouth, arch = 0, 0, 0
        if pose == "stand":
            oy = 0.35 * osc
            wag = 0.25 * osc
            turn = [0, 0, 0.45, 0.45, 0, 0][t % 6]
        elif pose == "walk":
            feet = [foot(ph + o, 11, 3.6) for o in (0, 0.5, 0.25, 0.75)]     # sau trái, sau phải, trước trái, trước phải
            oy = 0.7 * math.cos(4 * math.pi * ph)
            head_u, tilt = 0.8 * math.cos(4 * math.pi * ph + 0.8), 0.08
            wag, lift = 0.4 * osc, 0.7
        elif pose == "run":
            feet = [foot(ph + o, 24, 7, 0.42) for o in (0, 0.1, 0.5, 0.6)]
            oy = 2.4 * math.sin(2 * math.pi * ph + 0.6) + 0.6
            pit = 2.3 * math.sin(2 * math.pi * ph)
            arch = 2.0 * math.cos(2 * math.pi * ph)
            head_f, head_u, tilt = 2.5, -3.5, 0.12
            lift, ears = 0.34, 1.1
            mouth = 0.45
        elif pose == "sniff":
            head_f, head_u, tilt = 5.0, -24.5 + 0.8 * osc, 0.75
            pit = -1.6
            wag, lift = 0.8 * osc, 0.8
        elif pose == "bark":
            k = [0.2, 1.0, 0.5, 0.0][t % 4]
            head_u, tilt, mouth = 1.6 * k, -0.3 * k, k
            oy, lift = -0.4 * k, 0.95
            wag = 0.4 * osc
        for i, (side, front) in enumerate(((-1, False), (1, False), (-1, True), (1, True))):
            Q.leg(b, side, front, feet[i][0], feet[i][1], oy, pit)
        c, r, m = V(9.5, 26.2 + oy + pit, 0), V(-12, 27.4 + oy - pit, 0), V(-1.5, 28.0 + oy + arch, 0)
        b.bone([c + V(3.5, 0.6, 0), c, m, r, r + V(-2.6, 0.2, 0)], [6.0, 7.9, 6.4, 6.6, 5.4], "torso", fuzz=0.10)
        b.bone([c + V(-2, -2.0, 0), c + V(2.5, -2.4, 0)], [6.4, 5.8], "torso", fuzz=0.12)
        hd = V(20.5 + head_f, 40.0 + oy + pit + head_u, 0)
        nk = c + V(2.6, 4.2, 0)
        mid = (nk + hd) / 2 + V(-0.6 if head_u > -10 else 2.0, 0.6 if head_u > -10 else 2.2, 0)
        b.bone([nk, mid, hd + V(-1.6, -1.2, 0)], [6.4, 5.3, 4.5], "neck", fuzz=0.14)
        dog_head(b, hd, tilt, turn, "open", mouth, ears)
        dog_tail(b, r + V(-6.2, 2.6, 0), lift, wag)
    elif pose == "sit":
        wag, br = math.sin(2 * math.pi * ph), 0.25 * osc
        rump, chest = V(-9.5, 7.6, 0), V(3.6, 24.4 + br, 0)
        b.bone([rump, V(-7.2, 12.5, 0), V(-2.0, 19.4, 0), chest], [6.8, 7.3, 7.0, 6.9], "torso", fuzz=0.10)
        b.bone([V(2.2, 19.5, 0), V(5.6, 24, 0)], [5.6, 5.4], "neck", fuzz=0.14)
        for s in (1, -1):
            b.bone([V(-6.5, 9.0, 4.6 * s), V(-1.0, 8.2, 6.0 * s), V(-5.6, 2.2, 6.3 * s), V(0.2, 1.7, 6.3 * s), V(2.4, 1.5, 6.3 * s)],
                   [6.0, 3.9, 2.1, 1.8, 1.7], "hind")
            b.bone([V(4.2, 22, 3.8 * s), V(4.6, 13, 3.9 * s), V(6.2, 5.5, 3.6 * s), V(6.6, 1.8, 3.6 * s), V(8.8, 1.5, 3.6 * s)],
                   [4.2, 2.8, 1.95, 1.8, 1.7], "fore")
        hd = V(11.5, 38.5 + br, 0)
        b.bone([V(5.2, 27.5 + br, 0), V(8.0, 33 + br, 0), hd + V(-1.4, -1.2, 0)], [6.2, 5.3, 4.5], "neck", fuzz=0.14)
        dog_head(b, hd, -0.05, 0.0, "open", 0.55 + 0.15 * osc)
        pts = [V(-15.0, 5.0, 0), V(-19, 2.8, 2.6 * wag), V(-23, 2.6, 6.0 * wag), V(-26.5, 3.4, 9.5 * wag)]
        b.bone(pts, [2.2, 2.8, 2.7, 1.0], "tail", fuzz=0.35)
    else:   # sleep, lie: nằm sấp, chân sau gập bên hông
        br = 0.45 * (0.5 + 0.5 * osc)
        b.bone([V(8, 8.0, 0), V(-1, 8.6 + br, 0), V(-11, 8.0 + br * 0.6, 0), V(-14, 7.0, 0)], [7.3, 7.3 + br, 7.4, 5.8], "torso", fuzz=0.10)
        for s in (1, -1):
            b.bone([V(-10, 7.6, 4.5 * s), V(-3.6, 5.6, 7.4 * s), V(-11, 2.4, 8.2 * s), V(-4.5, 1.8, 8.6 * s)], [5.9, 3.8, 2.1, 1.75], "hind")
            b.bone([V(8.5, 7.5, 4.6 * s), V(7.0, 2.7, 5.4 * s), V(15, 1.9, 4.4 * s), V(19.5, 1.7, 4.0 * s)], [4.3, 2.6, 1.95, 1.8], "fore")
        b.bone([V(-18, 5.0, 0), V(-22, 2.6, 2), V(-23, 2.4, 6.5), V(-20, 2.2, 10.5)], [2.1, 2.7, 2.7, 1.0], "tail", fuzz=0.35)
        if pose == "sleep":
            hd = V(17.0, 6.9, 0)
            b.bone([V(8, 9.4, 0), V(12.5, 8.8, 0), hd + V(-1.5, 0, 0)], [6.3, 5.2, 4.4], "neck", fuzz=0.14)
            dog_head(b, hd, 0.06, 0.0, "shut", 0, 0.9)
        else:
            hd = V(16.5, 20.5 + br * 0.5, 0)
            b.bone([V(8, 10.5, 0), V(12.8, 15.5, 0), hd + V(-1.5, -1.2, 0)], [6.4, 5.3, 4.4], "neck", fuzz=0.14)
            dog_head(b, hd, 0.0, 0.3 * (t % 2), "open", 0.4)
    return b


def cat_head(b, at, tilt=0.0, eyes="open", ears=0.0):
    ct, st = math.cos(tilt), math.sin(tilt)
    T = lambda f, u, s: at + V(f * ct + u * st, -f * st + u * ct, s)
    b.bone([T(-0.8, 0.1, 0), T(0.9, 0, 0)], [3.95, 3.8], "head", fuzz=0.04)
    for s in (1, -1):
        b.add(T(0.7, -1.2, 1.9 * s), 2.35, "head", fuzz=0.1)
        b.add(T(3.7, -1.35, 0.85 * s), 1.3, "muzzle")
        if eyes == "open":
            b.add(T(3.35, 0.65, 1.85 * s), 1.05, "iris")
            b.add(T(4.0, 0.65, 1.95 * s), 0.55, "eye")
            b.add(T(4.35, 1.1, 1.75 * s), 0.27, "glint")
        else:
            b.bone([T(3.3, 0.4, 2.4 * s), T(4.0, 0.2, 1.4 * s)], [0.42, 0.42], "lid")
        b.bone([T(-0.5 - ears, 2.6, 2.1 * s), T(-0.6 - ears, 4.7 - ears, 2.75 * s), T(-0.5 - ears * 1.6, 6.3 - ears * 2, 3.1 * s)], [1.75, 1.1, 0.35], "ear")
    b.add(T(4.75, -0.65, 0), 0.62, "nose")


def cat(pose, t, n):
    b = Body()
    Q = CAT
    ph = t / n
    osc = math.sin(2 * math.pi * ph)
    if pose in ("stand", "walk", "run"):
        oy, pit, arch, feet = 0.2 * osc, 0, 0, [(0, 0)] * 4
        hd = V(14.2, 19.6, 0)
        tail = [V(-13, 16.5, 0), V(-16.6, 18.0, 0), V(-18.4, 22.2, 0.6 * osc), V(-18.2, 27, 1.2 * osc), V(-16.2, 30.4, 2.0 * osc)]
        ears = 0
        if pose == "walk":
            feet = [foot(ph + o, 8, 2.2) for o in (0, 0.5, 0.25, 0.75)]
            oy = 0.35 * math.cos(4 * math.pi * ph)
            hd = V(15.0, 18.4 + 0.35 * math.cos(4 * math.pi * ph + 0.8), 0)
        elif pose == "run":
            feet = [foot(ph + o, 18, 4.2, 0.42) for o in (0, 0.08, 0.5, 0.58)]
            oy = 1.6 * math.sin(2 * math.pi * ph + 0.6) - 0.6
            pit, arch = 1.5 * osc, 2.3 * math.cos(2 * math.pi * ph)
            hd = V(16.2, 16.4 + oy + pit, 0)
            tail = [V(-13, 15.5 + oy, 0), V(-17, 16.4 + oy, 0), V(-21, 16.0 + oy + osc, 0), V(-25, 16.6 + oy + 1.6 * osc, 0)]
            ears = 0.8
        for i, (side, front) in enumerate(((-1, False), (1, False), (-1, True), (1, True))):
            Q.leg(b, side, front, feet[i][0], feet[i][1], oy, pit)
        c, r = V(7.2, 15.0 + oy + pit, 0), V(-9, 15.6 + oy - pit, 0)
        b.bone([c + V(2, 0.4, 0), c, V(-1, 15.2 + oy + arch, 0), r, r + V(-1.8, 0, 0)], [3.7, 4.8, 4.6, 4.8, 3.8], "torso", fuzz=0.08)
        b.bone([c + V(2.4, 1.6, 0), (c + hd) / 2 + V(1.2, 1.2, 0), hd + V(-1, -0.6, 0)], [3.7, 3.4, 3.1], "neck", fuzz=0.08)
        cat_head(b, hd, 0.05, "open", ears)
        b.bone(tail, [1.5] * (len(tail) - 1) + [1.05], "tail", fuzz=0.15)
    elif pose in ("sit", "groom"):
        flick = osc
        b.bone([V(-5.6, 5.0, 0), V(-4.6, 8.4, 0), V(-0.8, 13.0, 0), V(1.8, 16.2, 0)], [4.7, 5.0, 4.5, 4.0], "torso", fuzz=0.08)
        b.bone([V(1.0, 12.4, 0), V(3.0, 15.8, 0)], [3.4, 3.4], "neck", fuzz=0.1)
        for s in (1, -1):
            b.bone([V(-4.2, 5.6, 2.8 * s), V(-0.4, 5.4, 3.7 * s), V(-3.6, 1.5, 3.9 * s), V(1.0, 1.25, 3.9 * s)], [4.1, 2.6, 1.4, 1.25], "hind")
            if pose == "groom" and s == 1:
                b.bone([V(2.0, 14, 2.4), V(5.4, 11.6, 3.2), V(8.0, 16.2 + 0.7 * flick, 1.4)], [2.5, 1.7, 1.45], "fore")
            else:
                b.bone([V(2.0, 14, 2.3 * s), V(2.6, 8, 2.2 * s), V(3.6, 1.6, 1.9 * s), V(5.0, 1.25, 1.9 * s)], [2.6, 1.8, 1.35, 1.3], "fore")
        # đuôi vòng ra trước chân, chóp đuôi ve vẩy
        b.bone([V(-9.6, 2.6, 0), V(-10, 1.7, 4.4), V(-4.5, 1.6, 7.6), V(2.0, 1.6, 7.4), V(5.4, 1.7 + 1.0 * max(0, flick), 5.6)],
               [1.6, 1.55, 1.55, 1.5, 1.05], "tail", fuzz=0.15)
        hd = V(5.0, 22.0 + 0.15 * osc, 0) if pose == "sit" else V(5.4, 19.4 + 0.6 * flick, 0)
        b.bone([V(2.2, 17, 0), hd + V(-1, -1.4, 0)], [3.7, 3.1], "neck", fuzz=0.08)
        cat_head(b, hd, 0.02 if pose == "sit" else 0.62, "open" if pose == "sit" else "shut")
    elif pose == "sleep":
        br = 0.35 * (0.5 + 0.5 * osc)
        ring = [V(8.4 * math.cos(a) * 0.98, 4.4 + br * 0.5, 5.4 * math.sin(a)) for a in np.linspace(0.75, 5.1, 12)]
        b.bone(ring, [3.4] + [4.4 + br] * 9 + [4.0, 3.2], "torso", fuzz=0.08)
        b.bone([V(0, 3.6, 0), V(2, 3.6, 1)], [4.4, 4.2], "torso")
        b.bone([V(3.0, 1.6, -6.6), V(9.6, 1.6, -4.0), V(11.4, 1.6, 2.0), V(8.6, 1.6, 7.0), V(3.0, 1.6, 9.0)], [1.6, 1.6, 1.6, 1.5, 1.1], "tail", fuzz=0.15)
        cat_head(b, V(5.4, 5.0, 4.6), 0.35, "shut", 0.4)
    elif pose == "stretch":
        k = [0.4, 0.8, 1.0, 1.0, 0.8, 0.4][t % 6]
        r, c = V(-8, 15.4 + 1.4 * k, 0), V(6, 13.6 - 7.4 * k, 0)
        b.bone([r + V(-1.8, 0, 0), r, (r + c) / 2 + V(0, -1.2 * k, 0), c], [3.8, 4.8, 4.3, 4.5], "torso", fuzz=0.08)
        for s in (1, -1):
            Q.leg(b, s, False, 0, 0, 1.4 * k, 0)
            b.bone([c + V(0.5, -0.5, 2.6 * s), c + V(3.6, -3.4 - 1.0 * (1 - k), 2.9 * s), V(13.5 - 3 * (1 - k), 1.4, 2.8 * s), V(16 - 3 * (1 - k), 1.25, 2.8 * s)],
                   [2.8, 1.8, 1.4, 1.3], "fore")
        hd = c + V(7.0, 4.4 + 1.6 * (1 - k), 0)
        b.bone([c + V(1.4, 1.0, 0), hd + V(-1, -0.5, 0)], [3.7, 3.1], "neck", fuzz=0.08)
        cat_head(b, hd, -0.1, "shut", 0.4)
        b.bone([r + V(-4, 1.4, 0), r + V(-7.4, 4.4, 0), r + V(-8, 9.4, 0), r + V(-5.6, 13.2, 0)], [1.5, 1.5, 1.45, 1.05], "tail", fuzz=0.15)
    return b


def sq_head(b, at, tilt=0.0, turn=0.0, mat="head"):
    ct, st, cr, sr = math.cos(tilt), math.sin(tilt), math.cos(turn), math.sin(turn)

    def T(f, u, s):
        f, u = f * ct + u * st, -f * st + u * ct
        return at + V(f * cr - s * sr, u, f * sr + s * cr)
    b.bone([T(-0.6, 0, 0), T(1.6, -0.3, 0), T(3.6, -0.9, 0)], [3.3, 3.0, 1.7], mat, fuzz=0.05)
    b.add(T(5.0, -0.8, 0), 0.62, "nose")
    for s in (1, -1):
        b.add(T(1.5, 0.75, 2.45 * s), 1.05, "eye")
        b.add(T(2.0, 1.25, 2.95 * s), 0.38, "glint")
        b.bone([T(-0.8, 2.4, 1.7 * s), T(-1.2, 5.0, 2.3 * s), T(-1.6, 7.0, 2.6 * s)], [1.25, 0.8, 0.28], "ear")


def squirrel(pose, t, n):
    b = Body()
    ph = t / n
    osc = math.sin(2 * math.pi * ph)
    if pose in ("sit", "look"):
        sw = 0.7 * osc
        b.bone([V(-9.0, 3.0, 0), V(-12.0, 9, 0), V(-11.6 + sw * 0.4, 17, 0), V(-9.6 + sw, 24, 0), V(-12.4 + sw * 1.4, 28.4, 0), V(-15.4 + sw * 1.4, 27.4, 0)],
               [2.4, 3.9, 4.8, 4.9, 3.8, 1.8], "tail", fuzz=0.45)
        b.bone([V(-4.6, 5.2, 0), V(-3.2, 9.5, 0), V(-0.8, 14.0, 0)], [4.8, 4.9, 3.6], "torso", fuzz=0.10)
        b.bone([V(-0.6, 7.6, 0), V(1.2, 12.8, 0)], [3.7, 2.8], "belly", fuzz=0.10)
        for s in (1, -1):
            b.bone([V(-3.8, 5.6, 2.9 * s), V(0.2, 5.0, 3.5 * s), V(-3.0, 1.4, 3.5 * s), V(2.8, 1.1, 3.5 * s)], [3.9, 2.4, 1.2, 1.05], "hind")
            hand = V(4.8, 13.6 + 0.6 * osc, 0.9 * s) if pose == "sit" else V(3.4, 10.0, 1.6 * s)
            b.bone([V(0.8, 13.6, 2.3 * s), V(2.4, 10.4, 2.7 * s), hand], [1.8, 1.25, 0.95], "fore")
        if pose == "sit":
            b.add(V(5.4, 14.8 + 0.6 * osc, 0), 1.6, "nut")
        hd = V(1.4, 18.2 + (0.3 * osc if pose == "sit" else 1.4), 0)
        b.bone([V(-0.6, 14, 0), hd + V(-0.6, -0.4, 0)], [3.3, 2.8], "torso", fuzz=0.08)
        sq_head(b, hd, 0.22 if pose == "sit" else -0.05, 0 if pose == "sit" else [0, 0.9, 0.9, 0, -0.9, -0.9][t % 6])
    else:
        climb = pose == "climb"
        if climb:
            # dựng người: thân ép vào vỏ cây, đầu hướng lên, lưng quay về người xem
            b.xf = lambda p: V(-p[2], p[0] * 0.86 + 20, p[1] - 6)
        else:
            b.xf = lambda p: p + V(3.5, 0, 0)
        body = "back" if climb else "torso"
        st = math.sin(2 * math.pi * ph)                       # thu người / vươn người
        lift = 0 if climb else max(0.0, math.sin(2 * math.pi * ph - 0.6)) * 5.0
        k = (0.8 if climb else 3.0) * st
        c, r = V(5.4 + k * 0.7, 7.2 + lift + (0.8 * st if not climb else 0), 0), V(-5 - k * 0.5, 6.8 + lift, 0)
        b.bone([r, (r + c) / 2 + V(0, 1.3 - st * 1.2, 0), c], [4.3, 4.0, 3.4], body, fuzz=0.10)
        for s in (1, -1):
            if climb:   # bốn chân ôm sang hai bên vỏ cây, so le nhau
                g = 2.2 * st * s
                b.bone([r + V(0.4, 0, 2.6 * s), r + V(3.0 + g, -1.0, 5.4 * s), r + V(0.6 + g, -1.6, 7.0 * s)], [3.2, 1.7, 1.2], "hind")
                b.bone([c + V(0, 0, 2.2 * s), c + V(1.0 - g, -0.8, 5.0 * s), c + V(4.6 - g, -1.4, 6.6 * s)], [2.0, 1.4, 1.1], "fore")
                continue
            of = k
            b.bone([r + V(0.4, -0.4, 2.7 * s), r + V(3.2, -2.2, 3.7 * s), V(r[0] - 1.0 - of * 0.6, 1.4 + lift * 0.6, 3.6 * s), V(r[0] + 2.4 - of * 0.6, 1.1 + lift * 0.5, 3.9 * s)],
                   [3.4, 2.0, 1.15, 1.0], "hind")
            b.bone([c + V(0.2, -0.8, 2.1 * s), c + V(0.6, -3.6, 2.7 * s), V(c[0] + 2.4 + of * 0.7, 1.1 + lift * 0.7, 2.6 * s)], [2.0, 1.25, 0.95], "fore")
        hd = c + V(5.0, 3.4, 0)
        b.bone([c + V(0.8, 0.8, 0), hd + V(-0.8, -0.4, 0)], [3.1, 2.8], body, fuzz=0.08)
        sq_head(b, hd, 0.02, 0, "back" if climb else "head")
        w = 1.2 * math.sin(2 * math.pi * ph - 1.0)
        if climb:
            b.bone([r + V(-3.4, 0.6, 0), r + V(-7, 2.0, w), r + V(-11, 2.6, 1.6 * w), r + V(-14.5, 2.4, 2.2 * w)], [2.0, 3.4, 3.8, 1.8], "tail", fuzz=0.45)
            return b
        b.bone([r + V(-3.6, 0.6, 0), r + V(-7.5, 2.2 + w, 0), r + V(-12, 3.0 + w * 1.4, 0), r + V(-16.5, 5.4 + w * 1.7, 0), r + V(-19.5, 5.4 + w, 0)],
               [2.1, 3.3, 4.1, 3.5, 1.4], "tail", fuzz=0.45)
    return b


def sparrow(pose, t, n):
    b = Body()
    ph = t / n
    osc = math.sin(2 * math.pi * ph)
    fly = pose in ("fly", "glide")
    tilt = {"idle": 0.38, "peck": 0.38, "fly": 0.12, "glide": 0.05}[pose]
    k = 0.0
    if pose == "peck":
        k = [0, 0.6, 1, 0.7, 1, 0.4][t % 6]
        tilt = 0.38 - 0.85 * k
    base = 10.5 if not fly else 15
    ct, st = math.cos(tilt), math.sin(tilt)
    o = V(0, base + (0.15 * osc if not fly else -1.2 * osc), 0)
    T = lambda f, u, s: o + V(f * ct - u * st, f * st + u * ct, s)
    b.bone([T(-5, 0.4, 0), T(-1.5, 0, 0), T(3.0, 0.2, 0)], [3.2, 5.1, 4.8], "torso", fuzz=0.06)
    head = T(6.4, 3.6, 0) if pose != "peck" else T(6.6, 3.2 - 1.6 * k, 0)
    b.bone([T(3.6, 1.6, 0), head], [4.1, 3.7], "torso")
    ht = 1.25 * k
    H = lambda f, u, s: head + V(f * math.cos(ht) + u * math.sin(ht), -f * math.sin(ht) + u * math.cos(ht), s)
    turn = 0.0
    b.add(H(0.4, 0.4, 0), 3.8, "head")
    b.bone([H(3.4, 0.1, turn), H(6.6, -0.6, turn)], [1.35, 0.45], "beak")
    for s in (1, -1):
        b.add(H(2.3, 1.0, 2.75 * s), 0.85, "eye")
        b.add(H(2.8, 1.45, 3.15 * s), 0.32, "glint")
    for s in (-1, 0, 1):
        b.bone([T(-6, 0.6, 0.6 * s), T(-14.5, 1.0, (1.6 if not fly else 2.6) * s)], [1.4, 1.0], "tail")
    if not fly:
        for s in (1, -1):
            for j, (u, l) in enumerate(((2.6, 9.5), (1.2, 11.5), (-0.4, 11.0), (-1.8, 8.0))):
                b.bone([T(3.2 - j * 0.3, u, 3.6 * s), T(-1, u + 0.2, 4.6 * s), T(3 - l - 1.5, u * 0.5 + 0.8, 2.9 * s)], [1.5, 1.6, 0.8], "wing")
            x = 0.6
            b.bone([T(-0.5, -4.2, 2.0 * s), V(x, 2.6, 2.1 * s), V(x + 0.2, 0.8, 2.1 * s), V(x + 2.6, 0.55, 2.4 * s)], [1.0, 0.55, 0.5, 0.42], "leg")
    else:
        flap = {"fly": [1.0, 0.45, -0.35, -0.75, -0.2, 0.55][t % 6], "glide": 0.18}[pose]
        for s in (1, -1):
            for j in range(9):
                v = j / 8                                   # vai -> đầu cánh
                a = flap * (0.55 + 0.75 * v)
                span = 3.2 + 14.5 * v
                p = T(2.6 + 1.4 * math.sin(v * 3.0) - 3.0 * v, 1.8, 0) + V(0, math.sin(a) * span, math.cos(a) * span * s)
                chord = 7.6 - 2.6 * v
                b.bone([p, p + V(-chord * 0.5, -0.2, 0.5 * s * v), p + V(-chord, -0.5, 1.8 * s * v)], [1.05, 0.95, 0.6], "wing")
    return b


# ------------------------------------------------------------------ dựng sheet
ANIMS = {
    "dog": dict(cell=(84, 64), foot=7, make=dog, poses=[("stand", 6, 3), ("walk", 8, 11), ("run", 6, 13), ("sit", 6, 8), ("sniff", 4, 6), ("sleep", 4, 1.2), ("bark", 4, 12), ("lie", 2, 0.6)]),
    "cat": dict(cell=(60, 46), foot=5, make=cat, poses=[("stand", 4, 2), ("walk", 8, 9), ("run", 6, 15), ("sit", 6, 2.2), ("groom", 4, 5), ("sleep", 4, 1), ("stretch", 6, 4)]),
    "squirrel": dict(cell=(48, 42), foot=3, make=squirrel, poses=[("sit", 4, 6), ("hop", 6, 13), ("climb", 4, 11), ("look", 6, 2)]),
    "sparrow": dict(cell=(46, 42), foot=3, make=sparrow, poses=[("idle", 2, 2), ("peck", 6, 8), ("fly", 6, 20), ("glide", 1, 1)]),
}
SHEETS = {"dog": {k: dog_coat(v) for k, v in DOGS.items()}, "cat": {k: cat_coat(v) for k, v in CATS.items()},
          "squirrel": {"squirrel": squirrel_coat}, "sparrow": {"sparrow": sparrow_coat}}


def build(kind, only=None):
    A = ANIMS[kind]
    w, h = A["cell"]
    n = sum(p[1] for p in A["poses"])
    for name, coat in SHEETS[kind].items():
        if only and name != only:
            continue
        img = np.zeros((h * len(YAWS), w * n, 4), np.uint8)
        x = 0
        for pose, cnt, _ in A["poses"]:
            for t in range(cnt):
                body = A["make"](pose, t, cnt)
                for r, yaw in enumerate(YAWS):
                    # leo cây: luôn thấy lưng con sóc, không phụ thuộc hướng
                    img[r * h:(r + 1) * h, x * w:(x + 1) * w] = render(body, w, h, 0 if pose == "climb" else yaw, coat, A["foot"])
                x += 1
        Image.fromarray(img, "RGBA").save(os.path.join(OUT, name + ".png"))
        print(name, img.shape)


def table():
    t = {}
    for kind, A in ANIMS.items():
        x, an = 0, {}
        for pose, cnt, fps in A["poses"]:
            an[pose] = [x, cnt, fps]
            x += cnt
        t[kind] = {"cols": x, "rows": len(YAWS), "foot": A["foot"], "anims": an}
    with open(TABLE, "w") as f:
        json.dump(t, f, indent=1)
        f.write("\n")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for kind in ANIMS:
        for name in SHEETS[kind]:
            if not sys.argv[1:] or name in sys.argv[1:]:
                build(kind, name)
    table()
