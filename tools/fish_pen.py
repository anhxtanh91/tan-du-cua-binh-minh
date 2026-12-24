"""Bút vẽ cho tools/gen_fish.py: hình cong mượt, tô khối sáng tối, vây có tia, vảy, mắt, viền đậm cùng sắc.

Toạ độ tính theo ô 40 x 28 đơn vị; vẽ ở cỡ 12 điểm mỗi đơn vị rồi thu về pixel (ô hình 80 x 56),
giảm màu, mép cứng; mắt chấm thẳng lên lưới pixel cho sắc.
Con vật vẽ quay đầu sang phải, xuất ra thì lật sang trái.
"""
import math
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H, S, K = 40, 28, 12, 2          # K: số điểm ảnh mỗi đơn vị của hình thành phẩm
TONES = 22                          # số màu mỗi con
M = 5                              # lề quanh ô khi vẽ; lúc xuất mới căn giữa và thu cho vừa ô
SIZE = ((W + 2 * M) * S, (H + 2 * M) * S)
YY, XX = np.mgrid[0:SIZE[1], 0:SIZE[0]].astype(np.float32) / S - M
INK = '120e1a'


def rgb(c):
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) if isinstance(c, str) else tuple(c)


def mix(a, b, t):
    return tuple(int(round(p + (q - p) * t)) for p, q in zip(rgb(a), rgb(b)))


def dark(c, t=.5):
    return mix(c, INK, t)


def light(c, t=.4):
    return mix(c, 'ffffff', t)


def spline(pts, closed=True, n=12):
    """Đường cong Catmull-Rom; điểm có phần tử thứ ba là góc nhọn."""
    P = [p[:2] for p in pts]
    N, out = len(P), []
    sharp = [len(p) > 2 for p in pts]
    for i in range(N if closed else N - 1):
        b, c = P[i], P[(i + 1) % N]
        a = b if sharp[i] or (not closed and i == 0) else P[i - 1]
        d = c if sharp[(i + 1) % N] or (not closed and i == N - 2) else P[(i + 2) % N]
        for k in range(n):
            t = k / n
            out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    if not closed:
        out.append(P[-1])
    return out


def ring(x, y, rx, ry, a=0, n=48):
    c, s = math.cos(a), math.sin(a)
    return [(x + rx * math.cos(t) * c - ry * math.sin(t) * s, y + rx * math.cos(t) * s + ry * math.sin(t) * c) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]


def px(pts):
    return [((p[0] + M) * S, (p[1] + M) * S) for p in pts]


def blur(a, r):
    return np.asarray(Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r * S)), np.float32) / 255


class Pen:
    def __init__(self, line=None):
        self.im = Image.new('RGBA', SIZE)
        self.line = line and rgb(line)
        self.top = []

    # ---------------------------------------------------------- nét
    def layer(self, draw, soft=0, alpha=1, mask=None):
        lay = Image.new('RGBA', self.im.size)
        draw(ImageDraw.Draw(lay))
        a = np.asarray(lay, np.float32).copy()
        if soft:
            pm = [blur(a[..., i] * a[..., 3] / 65025, soft) for i in range(3)]
            al = blur(a[..., 3] / 255, soft)
            a = np.dstack([255 * p / np.maximum(al, 1e-3) for p in pm] + [al * 255])
        a[..., 3] *= alpha
        if mask is not None:
            a[..., 3] *= mask
        self.im.alpha_composite(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))

    def stroke(self, pts, c, w=.5, alpha=1, soft=0, mask=None, curve=True):
        q = px(spline(pts, False) if curve and len(pts) > 2 else pts)

        def d(g):
            g.line(q, fill=rgb(c) + (255,), width=max(1, round(w * S)), joint='curve')
            r = w * S / 2
            for x, y in (q[0], q[-1]):
                g.ellipse([x - r, y - r, x + r, y + r], fill=rgb(c) + (255,))
        self.layer(d, soft, alpha, mask)

    def spots(self, items, c, alpha=1, soft=0, mask=None):
        """items: (x, y, rx, ry)."""
        self.layer(lambda g: [g.ellipse(px([(x - a, y - b), (x + a, y + b)]), fill=rgb(c) + (255,)) for x, y, a, b in items], soft, alpha, mask)

    def poly(self, pts, c, alpha=1, soft=0, mask=None):
        self.layer(lambda g: g.polygon(px(pts), fill=rgb(c) + (255,)), soft, alpha, mask)

    def oval(self, x, y, rx, ry, c, **k):
        self.spots([(x, y, rx, ry)], c, **k)

    # ---------------------------------------------------------- khối
    def mask(self, pts):
        m = Image.new('L', self.im.size)
        ImageDraw.Draw(m).polygon(px(pts), fill=255)
        return np.asarray(m, np.float32) / 255

    def paint(self, m, col, edge=.45, line=None, vol=1.0, r=1.6, keep=None):
        """Tô một khối: col là màu hoặc mảng màu; vol: độ phồng; edge: bề dày nét viền trong."""
        if edge:
            big = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(edge * S * .8)), np.float32) / 255
            a = np.clip(big * 9 - .35, 0, 1) * (1 if keep is None else keep)
            lc = line or self.line or INK
            self.im.alpha_composite(Image.fromarray(np.dstack([np.broadcast_to(np.array(rgb(lc), np.float32), m.shape + (3,)), a * 255]).astype(np.uint8)))
        c = np.broadcast_to(np.array(rgb(col), np.float32), m.shape + (3,)) if isinstance(col, (str, tuple)) else col
        if vol:
            b = blur(m, r)
            gy, gx = np.gradient(b, 1 / S)
            # sáng từ trên, hơi lệch về phía đầu
            lit = np.clip((gy * .9 - gx * .25) * r * vol * 1.5, -.6, .6)
            rim = np.clip((.78 - b) * 1.6, 0, .5) * vol * np.clip(-gy * r * 3, 0, 1)
            up, dn = np.clip(lit, 0, 1)[..., None], np.clip(-lit + rim * .5, 0, 1)[..., None]
            c = c + (255 - c) * up * .62
            c = c * (1 - dn * .62) + np.array(rgb('241a3a'), np.float32) * dn * .16
        self.im.alpha_composite(Image.fromarray(np.clip(np.dstack([c, m * 255]), 0, 255).astype(np.uint8)))

    def shape(self, pts, col, smooth=True, **k):
        m = self.mask(spline(pts) if smooth else pts)
        self.paint(m, col, **k)
        return m

    def ball(self, x, y, rx, ry, col, a=0, **k):
        m = self.mask(ring(x, y, rx, ry, a))
        self.paint(m, col, **k)
        return m

    def limb(self, pts, ws, col, **k):
        """Dải cong thuôn: chân, râu, xúc tu, thân lươn."""
        m = self.tube(pts, ws)
        self.paint(m, col, **k)
        return m

    def tube(self, pts, ws):
        q = spline(pts, False, 20)
        w = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(ws)), ws)
        m = Image.new('L', self.im.size)
        g = ImageDraw.Draw(m)
        for (x, y), r in zip(q, w / 2):
            g.ellipse(px([(x - r, y - r), (x + r, y + r)]), fill=255)
        for i in range(len(q) - 1):
            g.line(px(q[i:i + 2]), fill=255, width=max(1, int(w[i] * S)))
        self.path, self.width = q, w
        return np.asarray(m, np.float32) / 255

    def eye(self, x, y, r, iris='e6eaec', pupil='161a34', look=(.12, .02)):
        self.top.append((x, y, r, rgb(iris), rgb(pupil), look))

    def dot_eyes(self, a, at, f):
        """Chấm mắt lên hình pixel. at: gốc cắt, f: tỉ lệ thu."""
        ln = dark(self.line or INK, .5)
        yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
        for x, y, r, iris, pupil, look in self.top:
            R = max(.9, r * S * f)
            half = .5 if R > 1.6 and round(R * 2) % 2 == 0 else 0
            cx, cy = (round(((v + M) * S - o) * f - .5 - half) + half for v, o in ((x, at[0]), (y, at[1])))
            d = np.hypot(xx - cx, yy - cy)
            a[d < R + .95] = (*ln, 255)
            a[d < R + .1] = (*iris, 255)
            big = R > 1.6
            a[np.hypot(xx - cx - (look[0] * R if big else 0), yy - cy) < (R * .6 if big else .6)] = (*pupil, 255)
            if big:
                hx, hy = int(math.floor(cx + R * .38 + .5)), int(math.floor(cy - R * .38 + .5))
                a[hy, hx] = (255, 255, 255, 255)

    def finish(self):
        a = np.asarray(self.im, np.float32)
        al = a[..., 3] / 255
        # viền ngoài: màu tối cùng sắc với phần kề bên
        near = blur(al, .4)
        out = np.clip((near - .03) * 14, 0, 1)
        wide = np.maximum(blur(al, .9), 1e-3)
        col = np.dstack([blur(a[..., i] * al / 255, .9) / wide * 255 for i in range(3)])
        col = col * .26 + np.array(self.line or rgb(INK), np.float32) * .55
        res = np.dstack([a[..., :3] * al[..., None] + col * (out * (1 - al))[..., None], (al + out * (1 - al)) * 255])
        im = Image.fromarray(np.clip(res, 0, 255).astype(np.uint8))   # màu đã nhân độ đục
        box = im.getchannel('A').point(lambda v: 255 * (v > 8)).getbbox()
        im = im.crop(box)
        f = min(1 / S * K, (W * K - 2) / im.width, (H * K - 2) / im.height)
        im = im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.Resampling.BOX)
        q = np.asarray(im, np.float32)
        on, c = q[..., 3] > 120, np.clip(q[..., :3] / np.maximum(q[..., 3:] / 255, .01), 0, 255)
        g = c.mean(2, keepdims=True)
        c = np.clip((g + (c - g) * 1.12 - 128) * 1.08 + 128, 0, 255).astype(np.uint8)
        pal = Image.fromarray(c[on][None]).quantize(TONES, method=Image.Quantize.MAXCOVERAGE, kmeans=3)
        c = np.asarray(Image.fromarray(c).quantize(palette=pal, dither=0).convert('RGB'))
        a = np.dstack([c, on * 255]).astype(np.uint8)
        self.dot_eyes(a, box, f)
        im = Image.fromarray(a).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        cell = Image.new('RGBA', (W * K, H * K))
        cell.paste(im, ((W * K - im.width) // 2, (H * K - im.height) // 2))
        return cell


# ------------------------------------------------------------ cá
PROF = {   # (t, nửa trên, nửa dưới): 0 là mõm, 1 là gốc đuôi
    'carp': [(0, .1, .24), (.12, .5, .56), (.36, 1, .9), (.7, .62, .66), (1, .22, .24)],
    'trout': [(0, .14, .26), (.14, .6, .66), (.4, 1, .98), (.74, .62, .64), (1, .27, .27)],
    'deep': [(0, .1, .2), (.13, .54, .54), (.4, 1, 1), (.76, .6, .66), (1, .2, .2)],
    'tuna': [(0, .1, .2), (.17, .66, .72), (.4, 1, 1), (.76, .44, .46), (1, .1, .1)],
    'long': [(0, .2, .34), (.12, .68, .74), (.36, 1, 1), (.78, .72, .74), (1, .38, .38)],
    'round': [(0, .24, .34), (.14, .74, .78), (.44, 1, 1), (.8, .66, .68), (1, .28, .28)],
    'snap': [(0, .06, .3), (.15, .66, .66), (.34, 1, .84), (.72, .54, .54), (1, .2, .2)],
    'head': [(0, .5, .54), (.13, .94, .86), (.33, 1, 1), (.7, .56, .58), (1, .3, .3)],
    'shark': [(0, .1, .06), (.2, .7, .56), (.42, 1, .84), (.76, .4, .36), (1, .14, .14)],
}
FINS = {
    'crest': [(0, 0, 0), (.05, .62, -.04), (.16, 1, 0), (.36, .86, .1), (.66, .56, .14), (.92, .34, .2), (1, .06, .1)],   # (dọc gốc 0..1, cao, ngả về sau); phần tử thứ tư: góc nhọn
    'tri': [(0, 0, 0), (.12, .62, .1), (.34, 1, .42, 1), (.62, .5, .3), (1, .1, .14)],
    'long': [(0, 0, 0), (.08, .72, .06), (.28, 1, .16), (.66, .84, .2), (.94, .74, .46), (1, .1, .16)],
    'round': [(0, 0, 0), (.1, .6, .02), (.38, 1, .12), (.74, .92, .3), (1, .36, .3)],
    'sail': [(0, .1, 0), (.06, .78, -.05), (.2, 1, .05), (.42, .74, .1), (.7, .42, .12), (1, .12, .1)],
    'shark': [(0, 0, 0), (.24, .5, .1), (.62, 1, .3, 1), (.72, .46, .1), (1, .06, .12)],
    'low': [(0, 0, 0), (.12, .8, .05), (.5, 1, .1), (.88, .9, .3), (1, .1, .2)],
}
TAILS = {
    'fork': [(.4, .5), (1, 1, 1), (.9, .52), (.66, 0), (.9, -.52), (1, -1, 1), (.4, -.5)],
    'lunate': [(.4, .42), (.72, .82), (1, 1.12, 1), (.74, .42), (.6, 0), (.74, -.42), (1, -1.12, 1), (.72, -.82), (.4, -.42)],
    'round': [(.3, .66), (.72, .86), (.97, .44), (1, 0), (.97, -.44), (.72, -.86), (.3, -.66)],
    'square': [(.4, .6), (.94, 1), (.98, .5), (.92, 0), (.98, -.5), (.94, -1), (.4, -.6)],
    'veil': [(.3, .66), (.72, 1.12), (.98, .86), (.84, .34), (1, .02), (.86, -.3), (.98, -.78), (.7, -1), (.3, -.62)],
    'delta': [(.3, .5), (.96, 1.05, 1), (1, .5), (.94, 0), (1, -.5), (.96, -1.05, 1), (.3, -.5)],
    'shark': [(.5, .62), (1, 1.2, 1), (.74, .5), (.6, .1), (.72, -.3), (.78, -.72, 1), (.4, -.42)],
}


class Fish(Pen):
    def __init__(self, L=24, h=13, prof='carp', back='4a5a48', side='8a9a78', belly='f0ead2', fin=None, tip=None, tail='fork', tl=7, th=None, tailc=None,
                 dors=((.3, .62, 4.4, 'tri'),), anal=((.66, .84, 3, 'tri'),), pelv=(.44, 3), pec=(.3, .3, 4), eye=(.15, -.16, 1.7), iris='e6eaec', mouth=.12, my=.12,
                 lip=None, gill=.27, scale=0, scalec=None, pat=None, behind=None, front=None, line=None, x1=None, cy=14.0, nose=.1, k=(.34, .3), rays=True, finpat=None):
        super().__init__(line or dark(back, .62))
        self.L, self.h, self.cy = L, h, cy
        self.x1 = x1 = x1 or (W + L + tl) / 2
        p = np.array(PROF[prof] if isinstance(prof, str) else prof)
        from scipy.interpolate import PchipInterpolator
        ts = np.linspace(0, 1, 161)
        blunt = np.sqrt(np.clip(1 - (1 - np.clip(ts / nose, 0, 1)) ** 2, 0, 1))
        self.ts, self.up, self.dn = ts, PchipInterpolator(p[:, 0], p[:, 1])(ts) * blunt * h / 2, PchipInterpolator(p[:, 0], p[:, 2])(ts) * blunt * h / 2
        fin = fin or mix(back, side, .4)
        tip = tip or light(fin, .3)
        tl, eye = tl * .9, eye and (eye[0], eye[1], eye[2] * 1.16)     # đuôi gọn, mắt to
        self.fin, self.tip, self.rays = fin, tip, rays
        self.finpat = finpat
        if behind:
            behind(self)
        t0, t1 = (tailc if isinstance(tailc, (tuple, list)) and isinstance(tailc[0], str) else (tailc or fin, light(tailc, .3) if tailc else tip))
        if tail:
            self.tail(tail, tl, (th or h * .9) * .92, t0, t1)
        for f in dors:
            self.edgefin(-1, *f)
        for f in anal:
            self.edgefin(1, *f)
        if pelv:
            t, n = pelv
            x, y = self.X(t), self.Y(t, 1) - 1
            self.paddle(x, y, n + 1, 1.95, fin, tip)
        # thân
        ring_ = [(self.X(t), cy - u) for t, u in zip(ts, self.up)] + [(self.X(t), cy + d) for t, d in zip(ts[::-1], self.dn[::-1])]
        self.m = m = self.mask(ring_)
        t = np.clip((x1 - XX) / L, 0, 1)
        self.t = t
        self.v = v = np.where(YY < cy, (YY - cy) / np.maximum(np.interp(t, ts, self.up), .2), (YY - cy) / np.maximum(np.interp(t, ts, self.dn), .2))
        b, s, w = (np.array(rgb(c), np.float32) for c in (back, side, belly))
        a = np.clip((v + .72) / (k[0] * 2), 0, 1)[..., None]
        g = np.clip((v - k[1] + .25) / .5, 0, 1)[..., None]
        a, g = a * a * (3 - 2 * a), g * g * (3 - 2 * g)
        self.body = (b * (1 - a) + s * a) * (1 - g) + w * g
        self.paint(m, self.body, r=h * .13, vol=1.15, keep=np.clip((XX - self.X(1) - 1.2) / 1.6, 0, 1))      # gốc đuôi liền với thân, không kẻ vạch
        if scale:
            self.scales(scale * 1.3, scalec or dark(mix(back, side, .4), .3))
        if pat:
            for f in pat if isinstance(pat, (list, tuple)) else [pat]:
                f(self)
        self.poly([(self.X(q / 20), self.cy - np.interp(q / 20, ts, self.up) * (.62 if n else .8)) for n in (0, 1) for q in (range(3, 17) if not n else range(16, 2, -1))], 'ffffff', alpha=.34, soft=.32, mask=m)
        if gill:
            x = self.X(gill)
            q = [(x + h * .1, cy - h * .3), (x - h * .035, cy - h * .06), (x, cy + h * .16), (x + h * .13, cy + h * .33)]
            self.stroke([(i - .5, j) for i, j in q], 'ffffff', .5, .3, .15, m)
            self.stroke(q, self.line, .42, .8, 0, m)
        if front:
            front(self)
        if pec:
            t, vv, n = pec
            self.paddle(self.X(t), cy + vv * h / 2, n, 2.45, fin, tip, wide=.62)
        if mouth:
            x = self.X(0) + .1
            y = cy + my * h / 2
            if lip:
                self.ball(x - .55, y - .35, .95, .62, lip, edge=.25)
                self.ball(x - .8, y + .6, .8, .55, lip, edge=.25)
            self.stroke([(x, y), (x - L * mouth * .5, y + .5), (x - L * mouth, y + .3)], self.line, .45, .95, 0, m)
        if eye:
            t, vv, r = eye
            self.eye(self.X(t), cy + vv * h / 2, r, iris)

    def X(self, t):
        return self.x1 - t * self.L

    def Y(self, t, s):
        return self.cy + (np.interp(t, self.ts, self.dn) if s > 0 else -np.interp(t, self.ts, self.up))

    # ---------------------------------------------------------- vây
    def web(self, pts, root, c0, c1, rays, ln=None):
        """Màng vây: chuyển màu từ gốc ra rìa, tia vây, nét viền."""
        m = self.mask(pts)
        g = np.clip(root, 0, 1)[..., None]
        col = np.array(rgb(c0), np.float32) * (1 - g) + np.array(rgb(c1), np.float32) * g
        self.paint(m, col, edge=.4, vol=.45, r=.9)
        if self.rays:
            q = [(a, b) for a, b in rays]

            def d(gd):
                for a, b in q[::2]:
                    gd.line(px([a, b]), fill=dark(c0, .45) + (255,), width=round(.34 * S))
            self.layer(d, .03, .6, m)
        if self.finpat:
            self.finpat(self, m)

    def edgefin(self, s, t0, t1, fh, kind, c0=None, c1=None):
        c0, c1 = c0 or self.fin, c1 or self.tip
        if kind == 'spiny':
            n = max(4, round((t1 - t0) * self.L / 1.5))
            pts = [(0, 0, 0)]
            for i in range(n):
                u = (i + .35) / n
                e = (.62 + .38 * math.sin(math.pi * min(1, u * 1.15 + .12))) * (1 if i else .7)
                pts += [(u, e, .22, 1), (min(1, u + .62 / n), e * .72, .2)]
            pts.append((1, .1, .1))
        else:
            pts = FINS[kind]
        P = []
        for q in pts:
            t = t0 + (t1 - t0) * q[0]
            P.append((self.X(t) - q[2] * fh, self.Y(t, s) + s * (q[1] * fh - .1)) + ((1,) if len(q) > 3 else ()))
        inner = [(self.X(t0 + (t1 - t0) * u), self.Y(t0 + (t1 - t0) * u, s) - s * 1.4) for u in (1, .5, 0)]
        P = [P[0] + (1,)] + P[1:-1] + [P[-1][:2] + (1,)] + [i + (1,) for i in inner]
        out = spline(P)
        t = np.clip((self.x1 - XX) / self.L, 0, 1)
        edge = self.cy + (np.interp(t, self.ts, self.dn) if s > 0 else -np.interp(t, self.ts, self.up))
        n = max(4, round((t1 - t0) * self.L / 1.15))
        rays = []
        for i in range(1, n):
            u = i / n
            a = t0 + (t1 - t0) * u
            rays.append(((self.X(a), self.Y(a, s) - s * .4), (self.X(a) - fh * (.3 + .3 * u), self.Y(a, s) + s * fh * 1.05)))
        self.web(out, (YY - edge) * s / fh, c0, c1, rays)

    def tail(self, kind, tl, th, c0, c1):
        x0, bh = self.X(1) + 1.2, np.interp(1, self.ts, self.up) * .95
        P = [(x0, self.cy + bh, 1)] + [(x0 - 1.2 - p[0] * tl, self.cy + p[1] * th / 2) + ((1,) if len(p) > 2 else ()) for p in TAILS[kind]] + [(x0, self.cy - bh, 1)]
        rays = [((x0 - .6, self.cy + a * bh * .8), (x0 - 1.2 - tl * 1.05, self.cy + a * th * .62)) for a in np.linspace(-1, 1, 11)]
        self.web(spline(P), (x0 - 1.4 - XX) / tl, c0, c1, rays)

    def paddle(self, x, y, n, a, c0, c1, wide=.5):
        """Vây ngực, vây bụng: hình quạt mọc từ (x, y), hướng a (radian, pi là về đuôi)."""
        d = (math.cos(a), math.sin(a))
        e = (-d[1], d[0])
        at = lambda u, w: (x + d[0] * u * n + e[0] * w * n, y + d[1] * u * n + e[1] * w * n)
        P = [at(0, .12) + (1,), at(.5, wide * .62), at(.88, wide * .55), at(1, 0), at(.84, -wide * .5), at(.45, -wide * .42), at(0, -.12) + (1,)]
        self.web(spline(P), np.hypot(XX - x, YY - y) / n, c0, c1, [(at(.1, 0), at(1, w * wide)) for w in np.linspace(-.42, .46, 5)])

    def scales(self, r, c, t0=.24):
        def d(g):
            n = int(self.L / r)
            for i in range(n + 2):
                for j in range(-9, 10):
                    x, y = self.X(t0) - i * r, self.cy + (j + (i % 2) / 2) * r * 1.06
                    b = px([(x - r * .95, y - r * .56), (x + r * .35, y + r * .56)])
                    g.arc(b, 92, 268, fill=rgb(c) + (255,), width=round(.26 * S))
        fade = np.clip(1.25 - np.clip(self.v, 0, 1) * 1.25, 0, 1) * self.m
        self.layer(d, .02, .62, fade)

        def hi(g):
            for i in range(int(self.L / r) + 2):
                for j in range(-9, 10):
                    x, y = self.X(t0) - i * r + .3, self.cy + (j + (i % 2) / 2) * r * 1.06
                    g.arc(px([(x - r * .95, y - r * .5), (x + r * .35, y + r * .5)]), 130, 250, fill=(255, 255, 255, 255), width=round(.2 * S))
        self.layer(hi, .05, .16, fade * (self.v < .4))


# ------------------------------------------------------------ hoa văn trên thân
def bars(ts, c, w=1.4, lo=-1.1, hi=1.1, lean=0, soft=.12, alpha=.92, wave=0):
    def f(P):
        for i, t in enumerate(ts):
            pts = [(P.X(t) + lean * (1 - 2 * u) + wave * math.sin(u * 7 + i), P.cy + (lo + (hi - lo) * u) * P.h / 2) for u in np.linspace(0, 1, 6)]
            P.stroke(pts, c, w, alpha, soft, P.m)
    return f


def dots(c, n=26, r=.5, lo=-.9, hi=.25, t0=.28, t1=1, seed=1, soft=.04, alpha=.95, gap=1.7):
    def f(P):
        R, done = random.Random(seed), []
        for _ in range(n * 20):
            x, y = P.X(R.uniform(t0, t1)), P.cy + R.uniform(lo, hi) * P.h / 2
            if len(done) < n and all(math.hypot(x - a, y - b) > gap for a, b, *_ in done):
                q = r * R.uniform(.75, 1.2)
                done.append((x, y, q, q))
        P.spots(done, c, alpha, soft, P.m)
    return f


def hline(c, y=0, w=1.2, t0=0, t1=1.05, bend=0, soft=.15, alpha=.92, y1=None):
    return lambda P: P.stroke([(P.X(t0 + (t1 - t0) * u), P.cy + (y + ((y if y1 is None else y1) - y) * u) * P.h / 2 + bend * math.sin(math.pi * u)) for u in np.linspace(0, 1, 7)], c, w, alpha, soft, P.m)


def blobs(c, items, soft=.12, alpha=.95):
    """items: (t, v, rx, ry)."""
    return lambda P: P.spots([(P.X(t), P.cy + v * P.h / 2, a, b) for t, v, a, b in items], c, alpha, soft, P.m)


def patch(c, pts, soft=.1, alpha=.95):
    """Mảng màu cong khép kín, điểm (t, v)."""
    return lambda P: P.poly(spline([(P.X(t), P.cy + v * P.h / 2) for t, v in pts]), c, alpha, soft, P.m)


def cheek(c, t=.26, alpha=.8, soft=.35):
    """Đầu khác màu thân."""
    return lambda P: P.poly([(P.X(-.1), 0), (P.X(t), 0), (P.X(t + .05), P.cy), (P.X(t - .03), 28), (P.X(-.1), 28)], c, alpha, soft, P.m)


def whiskers(c, lines, w=.45):
    """Râu, điểm tính từ mõm."""
    def f(P):
        for q in lines:
            pts = [(P.X(0) + a, P.cy + b) for a, b in q]
            P.stroke(pts, P.line, w + .5)
            P.stroke(pts, c, w)
    return f
