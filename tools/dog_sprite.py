"""Chó: dựng từ chính ảnh mẫu của chủ dự án (assets/source/animals/dog_ref.png, đã tách nền).

Tách ảnh thành thân, đầu, đuôi, bốn chân rồi uốn từng phần theo khớp để ra dáng đi, chạy, ngồi, nằm.
Mọi toạ độ là điểm ảnh của ảnh mẫu, y từ trên xuống; mặt đất ở GROUND. Chó chỉ có góc nhìn ngang như ảnh mẫu.
"""
import math
import os

import cv2
import numpy as np
from PIL import Image, ImageDraw

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "source", "animals", "dog_ref.png")
W, H = 352, 320                 # khung làm việc; ảnh mẫu đặt lệch (OX, OY)
OX, OY, GROUND = 0, 48, 274
SCALE = 4
CELL = (W // SCALE, 60)
S = 4                           # khử răng cưa khi vẽ đa giác
DARK, TAN, RUST, CREAM = (38, 22, 12), (178, 126, 70), (150, 92, 50), (238, 220, 190)

_im = Image.open(SRC).convert("RGBA")
_base = Image.new("RGBA", (W, H))
_base.paste(_im, (OX, OY))
BASE = np.array(_base).astype(np.float32)
BASE[..., :3] *= BASE[..., 3:] / 255      # nhân sẵn alpha để uốn không viền trắng


def P(pts):
    return [(x + OX, y + OY) for x, y in pts]


def mask(pts, soft=0.0):
    im = Image.new("L", (W * 2, H * 2), 0)
    ImageDraw.Draw(im).polygon([(x * 2, y * 2) for x, y in P(pts)], fill=255)
    m = np.array(im.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
    return cv2.GaussianBlur(m, (0, 0), soft) if soft else m


def part(pts, soft=0.0):
    return BASE * mask(pts, soft)[..., None]


TORSO = part([(60, 60), (300, 60), (262, 122), (247, 130), (238, 146), (214, 160), (180, 166), (150, 159), (128, 146), (108, 158), (86, 160), (70, 156)])
HEAD_PTS = [(196, 20), (310, 20), (310, 122), (254, 122), (238, 118), (224, 108), (206, 92), (198, 78)]
TAIL_PTS = [(40, 20), (104, 20), (104, 78), (92, 96), (82, 112), (60, 106), (40, 90)]
HEAD, TAIL = part(HEAD_PTS, 1.2), part(TAIL_PTS, 1.2)
BODY = TORSO * (1 - np.maximum(mask([(197, 20), (310, 20), (310, 119), (250, 119), (234, 108), (212, 92), (197, 83)], 1.5),
                               mask([(40, 20), (92, 20), (92, 76), (80, 90), (74, 100), (40, 98)], 1.5)))[..., None]
HIND = part([(72, 118), (118, 112), (134, 138), (112, 162), (94, 180), (96, 222), (56, 222), (56, 170)], 0.6)
HIND_FAR = part([(104, 160), (122, 148), (136, 150), (134, 176), (146, 192), (140, 212), (108, 212), (98, 180)], 0.6)
FORE = part([(180, 128), (222, 122), (226, 150), (208, 166), (210, 196), (222, 206), (228, 230), (180, 230), (176, 160)], 0.6)
FORE_FAR = part([(208, 166), (222, 154), (238, 148), (240, 176), (262, 196), (250, 218), (226, 214), (208, 198)], 0.6)

YY, XX = np.mgrid[:H, :W].astype(np.float32)


def bend(img, joints, shift=(0, 0)):
    """joints: [(x, y, góc độ, độ dài chuyển)] từ gốc ra ngọn; góc dương là đưa phần dưới ra trước (sang phải)."""
    x, y = XX - shift[0], YY - shift[1]
    for px, py, ang, ramp in joints:
        px, py = px + OX, py + OY
        w = np.clip((y - py) / ramp + 0.3, 0, 1) if ramp > 0 else 1.0
        a = np.radians(ang) * w
        dx, dy = x - px, y - py
        x, y = px + dx * np.cos(a) - dy * np.sin(a), py + dx * np.sin(a) + dy * np.cos(a)
    return cv2.remap(img, x.astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)


def over(dst, src):
    return src + dst * (1 - src[..., 3:] / 255)


def blob(pts, fill, line=5):
    """Mảng vẽ tay cùng màu và viền với ảnh mẫu; pts đi vòng, tự bo cong."""
    p = np.array(P(pts), np.float32)
    for _ in range(3):
        q = np.roll(p, -1, axis=0)
        p = np.stack([p * 0.75 + q * 0.25, p * 0.25 + q * 0.75], axis=1).reshape(-1, 2)
    im = Image.new("RGBA", (W * S, H * S))
    d = ImageDraw.Draw(im)
    q = [(x * S, y * S) for x, y in p]
    d.polygon(q, fill=fill + (255,))
    if line:
        d.line(q + q[:2], fill=DARK + (255,), width=line * S, joint="curve")
    a = np.array(im.resize((W, H), Image.LANCZOS)).astype(np.float32)
    a[..., :3] *= a[..., 3:] / 255
    return a


def fur(a):
    """Phủ vân lông lưng của ảnh mẫu lên mảng màu nâu vẽ tay."""
    y0, x0 = 96 + OY, 108 + OX
    tile = BASE[y0:y0 + 40, x0:x0 + 70, :3]
    tile = np.concatenate([tile, tile[::-1]], axis=0)
    tile = np.concatenate([tile, tile[:, ::-1]], axis=1)
    tex = np.tile(tile, (H // 80 + 1, W // 140 + 1, 1))[:H, :W]
    is_tan = (a[..., 0:1] > 120) & (a[..., 3:] > 250)
    a[..., :3] = np.where(is_tan, tex, a[..., :3])
    return a


def haunch(pts, *lines):
    """Đùi sau gập: mảng lông liền với thân, kẻ viền ở phía trước và sau mông."""
    a = fur(blob(pts, TAN, 0))
    im = Image.new("RGBA", (W * S, H * S))
    for ln in lines:
        ImageDraw.Draw(im).line([(x * S, y * S) for x, y in P(ln)], fill=DARK + (255,), width=5 * S, joint="curve")
    ln = np.array(im.resize((W, H), Image.LANCZOS)).astype(np.float32)
    ln[..., :3] *= ln[..., 3:] / 255
    return over(a, ln)


def neck(b, h):
    """Đoạn cổ nối thân (lệch b) với đầu (lệch h)."""
    return fur(blob([(178 + b[0], 88 + b[1]), (206 + h[0], 58 + h[1]), (236 + h[0], 70 + h[1]), (246 + h[0], 112 + h[1]), (236 + b[0], 136 + b[1]), (196 + b[0], 140 + b[1])], TAN, 5))


def shut_eye(img):
    e = blob([(255, 60), (272, 60), (272, 85), (255, 85)], (236, 206, 166), 0)
    img = over(img, e * (img[..., 3:] / 255))
    return over(img, blob([(255, 76), (262, 79), (270, 77), (262, 81)], DARK, 2))


def open_mouth(img):
    return over(img, blob([(262, 104), (300, 92), (292, 116), (270, 116)], (150, 58, 50), 4))


def compose(legs, body=(0, 0), head=0.0, nod=(0, 0), tail=0.0, tilt=0.0, face=None, long_neck=False):
    """legs: góc (hông, gối) cho sau gần, sau xa, trước gần, trước xa."""
    hn, hf, fn, ff = legs
    b = body
    up = (b[0], b[1])
    out = np.zeros((H, W, 4), np.float32)
    out = over(out, bend(HIND_FAR, [(120, 178, hf[1], 14), (122, 150, hf[0], 22)][::-1], up))
    out = over(out, bend(FORE_FAR, [(228, 156, ff[0], 22), (226, 184, ff[1], 14)], up))
    t = [(130, 120, tilt, 0)]
    out = over(out, bend(TAIL, t + [(88, 92, tail, 0)], up))
    out = over(out, bend(BODY, t, up))
    out = over(out, bend(HIND, [(100, 130, hn[0], 34), (76, 178, hn[1], 16)], up))
    out = over(out, bend(FORE, [(204, 142, fn[0], 30), (198, 184, fn[1], 16)], up))
    h = HEAD if face is None else face(HEAD)
    if long_neck:
        out = over(neck((up[0], up[1] + 2), (up[0] + nod[0] - 6, up[1] + nod[1] + 4)), out)
    return over(out, bend(h, t + [(218, 96, head, 0)], (b[0] + nod[0], b[1] + nod[1])))


def sit(t):
    """Ngồi: thân ngả lên quanh hông, chân trước chống thẳng, đùi sau gập."""
    wag = (-14, 0, 14, 0)[t % 4]
    ang = 34
    out = np.zeros((H, W, 4), np.float32)
    drop = (6, 44)
    out = over(out, bend(TAIL, [(88, 92, -14 + wag, 0)], (-8, 82)))
    out = over(out, bend(FORE_FAR, [(228, 156, -12, 0)], (-22, 6)))
    out = over(out, bend(BODY, [(98, 122, ang, 0)], drop))
    out = over(out, bend(FORE, [(204, 142, -4, 0)], (-20, -2)))
    out = over(out, haunch([(74, 178), (90, 152), (122, 150), (142, 176), (138, 210), (106, 220), (80, 216)], [(112, 156), (126, 164), (134, 180), (133, 196), (126, 206)], [(76, 172), (74, 186), (76, 206), (84, 218), (104, 222)]))
    out = over(out, blob([(100, 212), (132, 206), (156, 209), (160, 221), (134, 225), (100, 225)], CREAM, 4))
    out = over(neck((-14, -22), (-26, -24)), out)
    return over(out, bend(HEAD, [(218, 96, 0, 0)], (-24, -26 + (t % 4 == 1))))


def lie(asleep, t=0):
    out = np.zeros((H, W, 4), np.float32)
    dy = 60 - (t % 2) * 2 * asleep
    out = over(out, bend(TAIL, [(88, 92, -70, 0)], (0, 66)))
    out = over(out, bend(FORE, [(204, 142, 84, 0)], (12, 50)))
    out = over(out, bend(BODY, [], (0, dy)))
    out = over(out, haunch([(76, 196), (90, 172), (122, 170), (140, 190), (136, 212), (104, 221), (80, 217)], [(112, 172), (126, 180), (133, 194), (130, 206)], [(78, 190), (74, 202), (78, 216), (90, 222), (106, 222)]))
    out = over(out, blob([(100, 213), (134, 208), (156, 211), (158, 221), (134, 225), (100, 225)], CREAM, 4))
    out = over(out, bend(FORE, [(204, 142, 82, 0)], (-4, 58)))
    out = over(neck((0, dy), (0, 92) if asleep else (0, 50)), out)
    if asleep:
        return over(out, bend(shut_eye(HEAD), [(218, 96, -12, 0)], (6, 98)))
    return over(out, bend(HEAD, [(218, 96, 0, 0)], (4, 48)))


def pose(name, t):
    if name == "stand":
        return compose([(0, 0)] * 4, tail=(0, 10)[t % 2], nod=(0, t % 2 * 2))
    if name == "walk":
        c = lambda ph: math.sin((t / 6 + ph) * 2 * math.pi)
        k = lambda ph: max(0.0, math.cos((t / 6 + ph) * 2 * math.pi))      # gập gối khi đưa chân lên trước
        leg = lambda ph, a, off=0: (off + a * c(ph), -26 * k(ph))
        return compose([leg(0, 20, 8), leg(0.5, 20, -4), leg(0.25, 20, 4), leg(0.75, 20, -8)], body=(0, -abs(c(0.12)) * 3), tail=c(0) * 8, nod=(0, c(0.2) * 2))
    if name == "run":
        A = [((-34, -8), (-22, -10), (38, -8), (24, 0), -14, -3), ((-6, -44), (4, -40), (6, -50), (-6, -46), -8, 0),
             ((44, -14), (30, -10), (-30, -20), (-42, -10), -4, 4), ((16, -34), (6, -30), (8, -40), (18, -36), -10, 0)][t % 4]
        return compose(A[:4], body=(0, A[4]), tail=(-22, -10, 4, -8)[t % 4], tilt=A[5], head=-A[5])
    if name == "sit":
        return sit(t)
    if name == "sniff":
        return compose([(4, 0), (0, 0), (8, 0), (0, 0)], head=-40, nod=(12 + t % 2 * 3, 40 + t % 2 * 4), tail=t % 2 * 12, long_neck=True)
    if name == "bark":
        return compose([(0, 0)] * 4, head=(4, 16)[t % 2], nod=(0, (0, -3)[t % 2]), tail=(0, 14)[t % 2], face=open_mouth if t % 2 else None)
    return lie(name == "sleep", t)


def frame(name, t, coat=None):
    """Một khung hình RGBA cỡ CELL, chân chạm mép dưới. coat: hàm đổi màu lông trên mảng rgb 0..255."""
    im = pose(name, t)
    a = im[..., 3:]
    rgb = np.where(a > 1, im[..., :3] * 255 / np.maximum(a, 1), 0)
    if coat:
        rgb = coat(rgb)
    im = np.dstack([rgb * a / 255, a])
    n, lbl, st, _ = cv2.connectedComponentsWithStats((a[..., 0] > 60).astype(np.uint8))
    im *= (lbl == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]))[..., None]           # mảnh vụn do uốn
    low = np.where(a[..., 0].max(axis=1) > 128)[0].max()
    drop = H - 1 - (GROUND if name in ("run", "walk") else low)
    im = np.concatenate([np.zeros_like(im[:drop]), im[:H - drop]])
    im = cv2.resize(im[H - CELL[1] * SCALE:], CELL, interpolation=cv2.INTER_AREA)
    a = im[..., 3:]
    rgb = np.where(a > 1, im[..., :3] * 255 / np.maximum(a, 1), 0)
    soft = cv2.GaussianBlur(rgb * (a / 255), (0, 0), 1.0) / np.maximum(cv2.GaussianBlur(a / 255, (0, 0), 1.0)[..., None], 0.05)
    rgb = 255 * (np.clip(rgb + (rgb - soft) * 0.45, 0, 255) / 255) ** 1.22     # nắng trong game làm ảnh sáng lên
    solid = (a > 118).astype(np.uint8) * 255                    # mép điểm ảnh sắc như dân làng
    return Image.fromarray(np.dstack([(rgb // 6 * 6).astype(np.uint8) * (solid > 0), solid]))


def coat(light):
    """Đổi lông nâu sang màu light, giữ mảng trắng, viền và sáng tối của ảnh mẫu."""
    light = np.array(light, np.float32)

    def f(rgb):
        lum = rgb @ np.array([0.3, 0.59, 0.11], np.float32)
        t = np.clip((rgb[..., 0] - rgb[..., 2] - 52) / 34, 0, 1)[..., None]
        plain = lum[..., None] * np.array([1.03, 1.0, 0.95], np.float32)      # chỗ trắng bớt ám vàng
        warm = np.clip((lum[..., None] - 60) / 60, 0, 1)
        return rgb * (1 - t) * (1 - warm) + plain * (1 - t) * warm + light * (lum[..., None] / 130) * t

    return f


COATS = {"dog_tan": None, "dog_collie": coat((74, 66, 74)), "dog_grey": coat((142, 146, 160))}
