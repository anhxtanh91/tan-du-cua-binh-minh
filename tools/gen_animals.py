"""Sprite thú nhỏ cho thế giới three.js: chó, mèo (2 màu lông), sóc.

Vẽ pixel-art nhìn ngang (quay sang phải; game lật ngang khi đi sang trái) từ các khối hình
(thân, đầu, chân, đuôi), rồi tô sáng mép trên, tối mép dưới và viền sẫm 1 px như sprite dân làng.

Mỗi sheet là một hàng ngang các ô, chân chạm đáy ô (dòng cuối là mặt đất).
  dog.png      32x24 x 18: 0-1 đứng thở, 2-5 đi, 6-9 chạy, 10-11 ngồi vẫy đuôi, 12-13 đánh hơi,
                            14-15 nằm ngủ, 16 sủa, 17 nằm thức
  cat_*.png    32x24 x 17: 0-1 đứng, 2-5 đi, 6-9 chạy, 10-11 ngồi vẫy đuôi, 12-13 liếm chân,
                            14-15 cuộn tròn ngủ, 16 vươn vai
  squirrel.png 24x24 x 9 : 0-1 ngồi gặm hạt, 2-5 nhảy, 6-7 leo (đầu hướng lên), 8 ngồi ngó nghiêng

Chạy: python3 tools/gen_animals.py  ->  assets/hd2d/animals/
"""
import math
import os

import numpy as np
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "hd2d", "animals")


class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.img = np.zeros((h, w, 4), np.uint8)
        self.mask = np.zeros((h, w), bool)    # vùng thân để tô sáng/tối
        self.flat = np.zeros((h, w), bool)    # chi tiết không bị tô lại (mắt, mũi)

    def _put(self, m, col, body=True):
        self.img[m] = (*col, 255)
        if body:
            self.mask |= m
            self.flat &= ~m
        else:
            self.flat |= m

    def ellipse(self, cx, cy, rx, ry, col, body=True):
        yy, xx = np.mgrid[0:self.h, 0:self.w]
        m = ((xx + 0.5 - cx) / rx) ** 2 + ((yy + 0.5 - cy) / ry) ** 2 <= 1.0
        self._put(m, col, body)

    def poly(self, pts, col, body=True):
        im = Image.new("L", (self.w, self.h), 0)
        ImageDraw.Draw(im).polygon([(x, y) for x, y in pts], fill=255)
        self._put(np.array(im) > 0, col, body)

    def line(self, pts, width, col, body=True):
        """Đường gấp khúc dày `width` px (chân, đuôi)."""
        yy, xx = np.mgrid[0:self.h, 0:self.w]
        m = np.zeros((self.h, self.w), bool)
        r = width / 2.0
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            dx, dy = x1 - x0, y1 - y0
            L2 = dx * dx + dy * dy or 1e-6
            t = np.clip(((xx + 0.5 - x0) * dx + (yy + 0.5 - y0) * dy) / L2, 0, 1)
            px, py = x0 + t * dx, y0 + t * dy
            m |= (xx + 0.5 - px) ** 2 + (yy + 0.5 - py) ** 2 <= r * r
        self._put(m, col, body)

    def pixel(self, x, y, col):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            self.img[y, x] = (*col, 255)
            self.flat[y, x] = True

    def finish(self, light, dark, outline):
        a = self.img[:, :, 3] > 0
        body = self.mask & a & ~self.flat
        up = np.zeros_like(a)
        up[1:] = a[:-1]
        down = np.zeros_like(a)
        down[:-1] = a[1:]
        top_edge = body & ~up
        bot_edge = body & ~down
        # sáng ở mép trên, tối ở mép dưới: pha màu chứ không thay hẳn để giữ màu từng phần
        for m, tgt, k in ((top_edge, light, 0.55), (bot_edge, dark, 0.6)):
            c = self.img[m][:, :3].astype(float)
            self.img[m, :3] = (c * (1 - k) + np.array(tgt) * k).astype(np.uint8)
        # viền 1 px quanh hình
        nb = np.zeros_like(a)
        nb[1:] |= a[:-1]
        nb[:-1] |= a[1:]
        nb[:, 1:] |= a[:, :-1]
        nb[:, :-1] |= a[:, 1:]
        ring = nb & ~a
        self.img[ring] = (*outline, 255)
        return self.img


def sheet(frames):
    h, w = frames[0].shape[:2]
    out = np.zeros((h, w * len(frames), 4), np.uint8)
    for i, f in enumerate(frames):
        out[:, i * w:(i + 1) * w] = f
    return Image.fromarray(out, "RGBA")


# ---------------------------------------------------------------- CHÓ
DOG = dict(base=(176, 122, 66), light=(222, 176, 112), dark=(112, 72, 38), out=(48, 30, 20),
           cream=(232, 206, 158), ear=(118, 74, 40), nose=(28, 18, 14), tongue=(214, 96, 96))


def dog_frame(pose, t):
    P = DOG
    c = Canvas(32, 24)
    G = 23  # mặt đất
    if pose in ("stand", "walk", "run", "sniff", "bark"):
        bob = 0
        legs = [0, 0, 0, 0]  # dịch bàn chân: sau-xa, trước-xa, sau-gần, trước-gần
        tail = 0.6
        hx, hy = 0, 0
        rx = 8
        if pose == "stand":
            bob = t % 2 * 0.4
            tail = 0.55 + 0.1 * (t % 2)
        if pose == "walk":
            s = [2, 0, -2, 0][t]
            legs = [s, -s, -s, s]
            bob = [0, 0.6, 0, 0.6][t]
            tail = 0.5 + 0.2 * (t % 2)
        if pose == "run":
            s = [3, 1, -3, -1][t]
            legs = [s + 1, s - 1, s + 2, s]
            legs = [-3, 3, -2, 4] if t in (0, 1) else [2, -2, 3, -1]
            bob = [0, -1, 0, -1][t]
            rx = 9
            tail = 0.15
        if pose == "sniff":
            hx, hy = 1.5, 6 + 0.5 * (t % 2)
            tail = 0.4 + 0.5 * (t % 2)
        if pose == "bark":
            hy = -1
            tail = 0.8
        y0 = 16 + bob
        # chân phía xa (tối hơn) vẽ trước
        for (x, d) in ((11, legs[0]), (21, legs[1])):
            c.line([(x, y0 - 1), (x + d, G - 1)], 2.2, P["dark"])
        c.line([(8.5, 12 + bob), (8.5 - 6 * math.cos(tail), 12 + bob - 6 * math.sin(tail))], 2.2, P["base"])
        c.ellipse(15.5, 13.5 + bob, rx, 4, P["base"])
        c.ellipse(16, 16 + bob, 5, 1.6, P["cream"])
        c.ellipse(21, 13.5 + bob, 3.5, 3.6, P["base"])
        c.line([(22, 12 + bob), (23 + hx * 0.6, 9 + bob + hy * 0.7)], 4.5, P["base"])
        c.ellipse(24.5 + hx, 8.5 + bob + hy, 3.6, 3.1, P["base"])
        c.ellipse(27.8 + hx, 10 + bob + hy, 2.3, 1.6, P["cream"])
        c.ellipse(22.6 + hx, 8.6 + bob + hy, 1.4, 2.6, P["ear"])
        for (x, d) in ((9, legs[2]), (19, legs[3])):
            c.line([(x, y0 - 1), (x + d, G - 1)], 2.2, P["base"])
            c.pixel(x + d, G - 1, P["cream"])
        c.pixel(29.6 + hx, 9.2 + bob + hy, P["nose"])
        c.pixel(25.2 + hx, 7.4 + bob + hy, P["nose"])
        if pose == "bark":
            c.pixel(28.5, 11.4 + bob + hy, P["nose"])
            c.pixel(27.5, 11.4 + bob + hy, P["tongue"])
    elif pose == "sit":
        wag = [1, -1][t % 2]
        c.line([(9, 21.5), (4, 21.5 + wag)], 2.2, P["base"])
        c.ellipse(12.5, 18.5, 5, 4.5, P["base"])          # mông
        c.ellipse(15, 14.5, 4.2, 5.5, P["base"])          # thân dựng
        c.ellipse(16.5, 16, 2.2, 4, P["cream"])
        c.line([(17, 11), (19, 7.5)], 4.5, P["base"])
        c.ellipse(20, 6.5, 3.6, 3.1, P["base"])
        c.ellipse(23.3, 8, 2.3, 1.6, P["cream"])
        c.ellipse(18.1, 6.6, 1.4, 2.6, P["ear"])
        c.line([(18, 15), (18.5, G - 1)], 2.2, P["base"])
        c.line([(16, 15), (16, G - 1)], 2.2, P["dark"])
        c.ellipse(11, 21.5, 3, 1.6, P["base"])            # chân sau gập
        c.pixel(25.1, 7.2, P["nose"])
        c.pixel(20.7, 5.4, P["nose"])
        c.pixel(23.5, 9.4, P["tongue"])
    elif pose in ("sleep", "lie"):
        br = 0.35 * (t % 2) if pose == "sleep" else 0
        c.line([(8, 21.5), (3, 22)], 2.2, P["base"])
        c.ellipse(15, 19.5 - br / 2, 8.5, 3.3 + br, P["base"])
        c.ellipse(15.5, 21.5, 5.5, 1.2, P["cream"])
        c.ellipse(26.5, 21.6, 2.8, 1.2, P["base"])        # chân trước duỗi
        hy = 17.6 if pose == "sleep" else 15.8
        c.ellipse(23.6, hy, 3.5, 3, P["base"])
        c.ellipse(26.8, hy + 1.4, 2.2, 1.5, P["cream"])
        c.ellipse(21.8, hy + 0.2, 1.4, 2.5, P["ear"])
        c.pixel(28.6, hy + 0.7, P["nose"])
        if pose == "sleep":
            c.pixel(24, hy - 0.6, P["dark"])
            c.pixel(25, hy - 0.6, P["dark"])
        else:
            c.pixel(24.4, hy - 1.1, P["nose"])
    return c.finish(P["light"], P["dark"], P["out"])


def gen_dog():
    fr = [dog_frame("stand", 0), dog_frame("stand", 1)]
    fr += [dog_frame("walk", i) for i in range(4)]
    fr += [dog_frame("run", i) for i in range(4)]
    fr += [dog_frame("sit", 0), dog_frame("sit", 1)]
    fr += [dog_frame("sniff", 0), dog_frame("sniff", 1)]
    fr += [dog_frame("sleep", 0), dog_frame("sleep", 1)]
    fr += [dog_frame("bark", 0), dog_frame("lie", 0)]
    return sheet(fr)


# ---------------------------------------------------------------- MÈO
CATS = {
    "cat_grey": dict(base=(146, 142, 138), light=(196, 192, 184), dark=(92, 88, 86), out=(38, 36, 40),
                     stripe=(98, 94, 94), cream=(222, 216, 204), eye=(126, 196, 92), nose=(196, 120, 120)),
    "cat_orange": dict(base=(214, 136, 64), light=(242, 186, 112), dark=(140, 80, 36), out=(56, 32, 20),
                       stripe=(170, 96, 42), cream=(240, 222, 190), eye=(120, 180, 80), nose=(206, 120, 110)),
}


def cat_frame(P, pose, t):
    c = Canvas(32, 24)
    G = 23

    def head(x, y, look=1):
        c.poly([(x - 2.6, y - 1.2), (x - 2.2, y - 4.4), (x - 0.4, y - 2.4)], P["base"])
        c.poly([(x + 0.6, y - 2.4), (x + 2.2, y - 4.4), (x + 2.8, y - 1.0)], P["base"])
        c.ellipse(x, y, 3.1, 2.7, P["base"])
        c.ellipse(x + 1.6, y + 1.2, 1.6, 1.1, P["cream"])
        c.pixel(x + 1.0, y - 0.4, P["eye"])
        c.pixel(x + 2.9, y + 0.6, P["nose"])

    if pose in ("stand", "walk", "run"):
        legs = [0, 0, 0, 0]
        bob = 0
        rx = 7
        tail = [(8, 13), (5.5, 10), (5, 6.5), (6.5, 4.5)]
        if pose == "stand":
            bob = 0.4 * (t % 2)
            tail[-1] = (6.5 + t % 2, 4.5)
        if pose == "walk":
            s = [2, 0, -2, 0][t]
            legs = [s, -s, -s, s]
            bob = [0, 0.5, 0, 0.5][t]
        if pose == "run":
            legs = [-3, 3, -2, 4] if t in (0, 1) else [2, -2, 3, -1]
            bob = [0, -1, 0, -1][t]
            rx = 8.2
            tail = [(8, 13), (4, 12), (1.5, 11.5)]
        y0 = 15.5 + bob
        for (x, d) in ((11, legs[0]), (21, legs[1])):
            c.line([(x, y0), (x + d, G - 1)], 1.7, P["dark"])
        c.line([(x, y + bob) for x, y in tail], 2.0, P["base"])
        c.ellipse(15.5, 14 + bob, rx, 3.2, P["base"])
        for sx in (12, 15, 18):
            c.line([(sx, 11.2 + bob), (sx - 0.6, 13 + bob)], 1.0, P["stripe"])
        c.ellipse(16, 16.2 + bob, 4.5, 1.2, P["cream"])
        head(23.5, 10.5 + bob)
        for (x, d) in ((9.5, legs[2]), (19.5, legs[3])):
            c.line([(x, y0), (x + d, G - 1)], 1.7, P["base"])
    elif pose in ("sit", "groom"):
        flick = t % 2
        c.line([(10, 21.8), (5, 21.5), (3.5 - flick, 19.5 - flick)], 2.0, P["base"])
        c.ellipse(13, 18.8, 4.6, 4.2, P["base"])
        c.ellipse(15.6, 15, 3.4, 5, P["base"])
        c.ellipse(16.8, 16.5, 1.6, 3.4, P["cream"])
        c.line([(16, 16), (16, G - 1)], 1.7, P["dark"])
        if pose == "sit":
            c.line([(18, 16), (18, G - 1)], 1.7, P["base"])
            head(18.5, 8.5)
        else:
            c.line([(18, 16), (20.5, 12.5 + flick)], 1.8, P["base"])   # chân giơ lên
            head(19.5, 11.2 + flick)
    elif pose == "sleep":
        br = 0.3 * (t % 2)
        c.ellipse(16, 19.5 - br / 2, 7, 3.4 + br, P["base"])
        for sx in (13, 16):
            c.line([(sx, 16.5), (sx - 0.5, 18)], 1.0, P["stripe"])
        c.line([(9.5, 21.8), (15, 22.6), (21, 22)], 2.0, P["base"])     # đuôi quấn trước
        c.ellipse(21, 19.6, 3.1, 2.6, P["base"])
        c.poly([(19.6, 18), (20.2, 15.6), (21.6, 17.4)], P["base"])
        c.poly([(22, 17.4), (23.4, 15.8), (23.8, 18.4)], P["base"])
        c.pixel(21.8, 19.4, P["dark"])
        c.pixel(22.6, 19.4, P["dark"])
    elif pose == "stretch":
        c.line([(8, 11), (5, 7), (5.5, 4)], 2.0, P["base"])
        c.poly([(8, 9), (12, 8.5), (22, 15), (21, 18.5), (9, 15)], P["base"])
        c.line([(10, 14), (10, G - 1)], 1.7, P["base"])
        c.line([(11.5, 14), (12, G - 1)], 1.7, P["dark"])
        c.line([(21, 18), (27, 21.8)], 1.7, P["base"])
        c.line([(20, 18), (26, 22.2)], 1.7, P["dark"])
        head(24, 16.2)
    return c.finish(P["light"], P["dark"], P["out"])


def gen_cat(P):
    fr = [cat_frame(P, "stand", 0), cat_frame(P, "stand", 1)]
    fr += [cat_frame(P, "walk", i) for i in range(4)]
    fr += [cat_frame(P, "run", i) for i in range(4)]
    fr += [cat_frame(P, "sit", 0), cat_frame(P, "sit", 1)]
    fr += [cat_frame(P, "groom", 0), cat_frame(P, "groom", 1)]
    fr += [cat_frame(P, "sleep", 0), cat_frame(P, "sleep", 1)]
    fr += [cat_frame(P, "stretch", 0)]
    return sheet(fr)


# ---------------------------------------------------------------- SÓC
SQ = dict(base=(176, 92, 42), light=(222, 140, 76), dark=(118, 58, 26), out=(50, 26, 14),
          tail=(196, 112, 56), cream=(236, 212, 170), eye=(24, 14, 10), nut=(120, 84, 44))


def squirrel_frame(pose, t):
    P = SQ
    c = Canvas(24, 24)
    G = 23
    if pose in ("sit", "look"):
        sway = (t % 2) * 0.6 if pose == "sit" else 0
        tail = [(8.5, 21), (5, 18), (4, 13), (5.5, 9), (8.5, 7.5)]
        for i, (x, y) in enumerate(tail):
            c.ellipse(x - sway * (i / 4), y, 2.6 + i * 0.25, 2.6 + i * 0.2, P["tail"])
        c.ellipse(11.5, 20, 4.2, 3, P["base"])
        c.ellipse(12.5, 16.5, 3.2, 4.2, P["base"])
        c.ellipse(13.4, 17.2, 1.6, 3, P["cream"])
        hx = 14 if pose == "sit" else 13.2
        c.ellipse(hx, 11.4, 2.8, 2.5, P["base"])
        c.poly([(hx - 1.6, 9.6), (hx - 1.0, 7.0), (hx + 0.2, 9.2)], P["base"])
        c.ellipse(hx + 1.6, 12.4, 1.3, 1, P["cream"])
        c.line([(13.5, 18), (15.8, 14.4 + sway)], 1.4, P["dark"])     # tay ôm hạt
        c.ellipse(16.3, 13.9 + sway, 1.1, 1.1, P["nut"])
        c.line([(11, 22.4), (15, 22.4)], 1.5, P["dark"])
        c.pixel(hx + (1.2 if pose == "sit" else 0.2), 10.8, P["eye"])
    elif pose in ("hop", "climb"):
        ph = t % 4
        stretch = [0, 1.2, 0.5, -0.6][ph]
        lift = [0, -2.2, -1.4, 0][ph]
        y = 18 + lift
        tail = [(8, y), (4.5, y - 2), (3, y - 5.5), (4.5, y - 8.5)]
        for i, (x, yy) in enumerate(tail):
            c.ellipse(x, yy, 2.4 + i * 0.25, 2.3 + i * 0.2, P["tail"])
        c.line([(9.5, y + 1.5), (8 - stretch, min(G - 1, y + 4.5))], 1.6, P["dark"])
        c.ellipse(12.5 + stretch / 2, y, 4.4 + stretch / 2, 2.8, P["base"])
        c.ellipse(13, y + 1.6, 3, 1, P["cream"])
        c.ellipse(17.2 + stretch, y - 1.6, 2.6, 2.3, P["base"])
        c.poly([(15.6 + stretch, y - 3.2), (16 + stretch, y - 5.6), (17.2 + stretch, y - 3.4)], P["base"])
        c.line([(15.5 + stretch, y + 1.5), (17.5 + stretch * 1.6, min(G - 1, y + 4.5))], 1.5, P["base"])
        c.pixel(18 + stretch, y - 2.2, P["eye"])
    img = c.finish(P["light"], P["dark"], P["out"])
    if pose == "climb":
        img = np.rot90(img, 1).copy()  # đầu hướng lên trên thân cây
    return img


def gen_squirrel():
    fr = [squirrel_frame("sit", 0), squirrel_frame("sit", 1)]
    fr += [squirrel_frame("hop", i) for i in range(4)]
    fr += [squirrel_frame("climb", 0), squirrel_frame("climb", 2)]
    fr += [squirrel_frame("look", 0)]
    return sheet(fr)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    gen_dog().save(os.path.join(OUT, "dog.png"))
    for k, P in CATS.items():
        gen_cat(P).save(os.path.join(OUT, k + ".png"))
    gen_squirrel().save(os.path.join(OUT, "squirrel.png"))
    print("ok", OUT)
