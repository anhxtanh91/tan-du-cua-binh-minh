"""Vẽ bảng đồ bám trên vách đồi: public/assets/hd2d/cliff.png, 8 x 2 ô, mỗi ô 64 x 96 điểm (37 điểm = 1 m).
Hàng trên: thứ rủ từ mép vách xuống. Hàng dưới: thứ mọc ra từ mặt vách, chân nằm ở đáy ô, cao không quá 48 điểm. Chạy: python3 tools/gen_cliff.py"""
import math
import random
from pathlib import Path
from PIL import Image

W, H = 64, 96
INK = (22, 26, 16)
LEAF = [(30, 52, 24), (47, 82, 32), (72, 116, 42), (110, 154, 58), (160, 196, 88)]
TEAL = [(20, 52, 40), (30, 78, 52), (46, 108, 64), (78, 146, 78), (128, 186, 104)]
WOOD = [(48, 32, 24), (76, 52, 36), (108, 78, 50), (146, 110, 72)]
ROCK = [(62, 54, 46), (92, 82, 70), (126, 114, 98), (162, 150, 130), (194, 184, 162)]
MOSS = [(44, 66, 28), (70, 98, 36), (104, 134, 48), (146, 172, 74)]


class Cell:
    def __init__(self, seed):
        self.p, self.r = {}, random.Random(seed)

    def put(self, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 1 <= x < W - 1 and 0 <= y < H - 1:
            self.p[x, y] = c

    def leaf(self, x, y, pal, k, side):
        """Lá thường xuân 5 x 5: sáng ở góc trên trái, gân tối."""
        for j, row in enumerate(('.ab..', 'abbc.', 'abcbd', '.bcd.', '..d..')):
            for i, ch in enumerate(row):
                if ch != '.':
                    self.put(x + (i if side > 0 else 4 - i) - 2, y + j - 2, pal[max(0, min(4, k + {'a': 1, 'b': 0, 'c': -1, 'd': -2}[ch]))])

    def flower(self, x, y, c, core):
        for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
            self.put(x + dx, y + dy, c)
        self.put(x, y, core)

    def strand(self, x, length, pal, gap=4, bloom=None, thin=False):
        """Một nhánh dây rủ từ mép trên, lá so le hai bên, thưa dần về cuối."""
        r, ph, pts = self.r, self.r.random() * 6, []
        for y in range(length):
            pts.append((x + math.sin(y * 0.09 + ph) * 2.2 * min(1, y / 20), y))
        for q in pts:
            self.put(*q, WOOD[1] if q[1] % 5 else WOOD[2])
        for n, y in enumerate(range(length - 1, 0, -gap)):
            cx, cy = pts[y]
            s = 1 if n % 2 else -1
            if not thin or r.random() < 0.8:
                self.leaf(cx + s * (1.5 if thin else 2.5), cy, pal, 2 + (r.random() < 0.45) - (r.random() < 0.3), s)
            if bloom and r.random() < bloom[2]:
                self.flower(cx - s * 2, cy + 1, bloom[0], bloom[1])

    def ivy(self, pal, deep, bloom=None):
        """Tấm lá dày phủ kín phần trên, đuôi rách so le."""
        r = self.r
        hang = [deep * (0.45 + 0.55 * abs(math.sin(x * 0.11 + r.random() * 0.4))) * (1 - abs(x - 31.5) / 44) for x in range(W)]
        spots = [(x, y) for x in range(5, 59, 3) for y in range(1, 90, 4) if y < hang[x]]
        r.shuffle(spots)
        for x, y in sorted(spots, key=lambda q: -q[1] + r.random() * 6):
            k = 2 + (r.random() < 0.35) - (y > hang[x] * 0.7) - (r.random() < 0.25)
            self.leaf(x + r.randint(-1, 1), y + r.randint(-1, 1), pal, k, r.choice((-1, 1)))
            if bloom and r.random() < bloom[2]:
                self.flower(x, y, bloom[0], bloom[1])
        for x in (12, 26, 41, 52):
            for y in range(0, int(hang[x]) + r.randint(6, 16), 4):
                if y > hang[x] - 4:
                    self.leaf(x + r.randint(-1, 1), y, pal, 2, r.choice((-1, 1)))

    def roots(self, n, moss=False):
        r = self.r

        def grow(x, y, a, w, left):
            while left > 0 and y < H - 3:
                k = int(math.ceil(w))
                for i in range(k):
                    self.put(x + i - k / 2, y, WOOD[3 if i == 0 and k > 1 else 2 if i < k - 1 or k == 1 else 0])
                if moss and r.random() < 0.3:
                    self.put(x - k / 2, y, MOSS[2])
                a = max(-1.1, min(1.1, a + (r.random() - 0.5) * 0.5 - a * 0.06))
                x, y, w, left = x + a * 0.8, y + 1, max(1, w - 0.035), left - 1
                if r.random() < 0.035 and w > 1.3:
                    grow(x, y, a + r.choice((-0.9, 0.9)), w * 0.65, left * 0.6)
        for i in range(n):
            grow(10 + 44 * (i + 0.5) / n + r.randint(-3, 3), 0, (r.random() - 0.5), 3.6 + r.random() * 1.6, 46 + r.random() * 42)

    def stone(self, cx, base, w, h, grass=True):
        """Hòn đá nhô ra: mặt trên sáng phủ rêu, mặt dưới tối, có đường nứt."""
        r = self.r
        for x in range(-w, w + 1):
            t = abs(x) / w
            top = h * (1 - t ** 3) * (0.85 + 0.15 * math.sin(x * 0.7 + cx))
            for y in range(int(top)):
                q = y / max(1, h)
                k = 3 if q > 0.72 else 2 if q > 0.4 else 1
                k += (x < -w * 0.3) - (x > w * 0.45)
                if (x * 5 + y * 9 + int(cx)) % 23 == 0:
                    k -= 1
                self.put(cx + x, base - y, ROCK[max(0, min(4, k))])
            if grass and top > 3:
                for y in range(2 + (x * x + int(cx)) % 3):
                    self.put(cx + x, base - top + y, MOSS[3 - min(3, y)])
        x, y = cx + w * 0.25, base - h * 0.75
        for _ in range(int(h * 0.55)):
            self.put(x, y, ROCK[0])
            x, y = x + r.choice((-1, 0, 0, 1)), y + 1

    def blades(self, cx, base, n, h, pal=LEAF):
        r = self.r
        for i in range(n):
            a, l, x = (i - (n - 1) / 2) / n * 1.7 + (r.random() - 0.5) * 0.3, h * (0.6 + 0.4 * r.random()), cx + (i - (n - 1) / 2) * 1.3
            for y in range(int(l)):
                t = y / l
                self.put(x + a * y * t, base - y, pal[1 + int(t * 3.2)])

    def tree(self):
        """Cây thông lùn mọc ngang vách rồi vươn lên."""
        r = self.r
        x, y = 34, 95
        for t in range(34):
            a = t / 33
            x, y = 40 - 22 * math.sin(a * 1.9) + 6 * a, 93 - 26 * a ** 1.3
            for i in range(4 - int(a * 2)):
                self.put(x + i, y, WOOD[3 - min(3, i)])
        for cx, cy, w in ((17, 82, 12), (45, 72, 11), (24, 70, 14), (30, 61, 12), (19, 62, 8)):
            for i in range(-w, w + 1):
                h = 6.5 * math.sqrt(max(0, 1 - (i / w) ** 2)) + r.random() * 1.6
                for j in range(int(-h * 0.45), int(h) + 1):
                    q = j / max(1, h)
                    k = 4 if q > 0.75 and r.random() < 0.6 else 3 if q > 0.5 else 2 if q > 0.05 else 1
                    self.put(cx + i, cy - j, TEAL[max(0, k - (r.random() < 0.25))])

    def crystals(self):
        pal = [(38, 74, 120), (70, 130, 186), (124, 190, 226), (206, 240, 250)]
        self.stone(32, 95, 21, 11, False)
        for x0, h, w, lean in ((19, 20, 3, -0.35), (45, 19, 3, 0.35), (26, 32, 4, -0.12), (38, 27, 4, 0.18), (32, 40, 5, 0.03)):
            for y in range(h):
                n = w * min(1, (h - y) / (w * 1.8))
                for i in range(int(-n), int(n) + 1):
                    self.put(x0 + i + lean * y, 90 - y, pal[3 if i < -n * 0.4 else 2 if i < 0 else 1 if i < n * 0.6 else 0])

    def nest(self):
        r = self.r
        self.stone(32, 95, 24, 13)
        for _ in range(130):
            a, q = r.random() * math.pi, 9 + r.random() * 6
            x, y = 32 + math.cos(a) * q * 1.15, 74 + math.sin(a) * q * 0.62
            for i in range(5):
                self.put(x + i - 2, y + (i * r.choice((-1, 0, 1))) / 4, WOOD[r.randint(1, 3)])
        for x in (27, 33, 38):
            for i in range(-3, 4):
                for j in range(-4, 4):
                    if (i / 3.2) ** 2 + (j / 4.2) ** 2 < 1:
                        self.put(x + i, 73 + j, (232, 240, 236) if i < 0 and j < 0 else (150, 196, 204) if (i * 3 + j) % 5 else (96, 130, 140))

    def shelf(self):
        r = self.r
        for cx, cy, w in ((22, 91, 13), (42, 83, 12), (25, 75, 10), (41, 68, 7)):
            for i in range(-w, w + 1):
                h = 6 * math.sqrt(max(0, 1 - (i / w) ** 2))
                for j in range(int(h) + 1):
                    self.put(cx + i, cy - j, [(150, 66, 34), (196, 96, 42), (226, 140, 62), (246, 196, 110)][min(3, int(j / 1.7))])
                for j in range(1, 1 + int(h * 0.4)):
                    self.put(cx + i, cy + j, (236, 220, 184) if i % 3 else (178, 152, 118))

    def den(self):
        """Hang nhỏ trong vách, có hai mắt nhìn ra."""
        self.stone(32, 95, 26, 36)
        for i in range(-15, 16):
            for j in range(int(24 * math.sqrt(max(0, 1 - (i / 15.5) ** 2)))):
                self.put(32 + i, 95 - j, (18, 14, 14) if abs(i) < 12 and j < 20 else ROCK[0])
        for x in (27, 35):
            for i in range(3):
                for j in range(2):
                    self.put(x + i, 85 + j, (250, 214, 92) if i != 1 else (60, 40, 20))
        self.blades(12, 95, 6, 11)
        self.blades(53, 95, 6, 10)

    def outline(self):
        for x, y in list(self.p):
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = x + dx, y + dy
                if q not in self.p and 0 <= q[0] < W and 0 <= q[1] < H:
                    self.p[q] = INK
        return self.p


def draw(n):
    c = Cell(n * 37 + 5)
    r = c.r
    if n == 0:
        c.ivy(LEAF, 78)
    elif n == 1:
        c.ivy(TEAL, 64, ((244, 240, 226), (240, 196, 80), 0.09))
    elif n == 2:
        for x in (8, 17, 27, 36, 46, 55):
            c.strand(x, r.randint(38, 90), LEAF, 5, thin=True)
    elif n == 3:
        for x in (10, 21, 32, 43, 54):
            c.strand(x, r.randint(40, 84), LEAF, 4, ((190, 142, 222), (240, 220, 250), 0.65))
    elif n == 4:
        c.roots(4)
    elif n == 5:
        c.roots(3, True)
        for x in (15, 47):
            c.strand(x, r.randint(28, 44), LEAF, 5)
    elif n == 6:
        c.ivy([(40, 58, 26), (64, 88, 34), (92, 118, 44), (128, 152, 62), (168, 186, 92)], 52)
    elif n == 7:
        for x in (12, 22, 32, 42, 52):
            c.strand(x, r.randint(34, 70), TEAL, 4, ((240, 150, 90), (250, 220, 130), 0.4))
    elif n == 8:
        c.tree()
    elif n == 9:
        c.stone(20, 95, 15, 15)
        c.stone(42, 95, 18, 21)
        c.blades(40, 76, 7, 12)
    elif n == 10:
        c.stone(32, 95, 27, 14)
        for x, col in ((14, (236, 120, 150)), (23, (248, 214, 90)), (33, (244, 240, 230)), (42, (236, 120, 150)), (50, (248, 214, 90))):
            h = r.randint(12, 20)
            c.blades(x, 83, 4, h * 0.7)
            for y in range(h):
                c.put(x, 83 - y, LEAF[2])
            c.flower(x, 82 - h, col, (120, 70, 40))
            c.flower(x - 3, 87 - h, col, (120, 70, 40))
    elif n == 11:
        c.nest()
    elif n == 12:
        c.shelf()
    elif n == 13:
        c.crystals()
    elif n == 14:
        for x, h in ((14, 26), (50, 26), (24, 34), (40, 34), (32, 40)):
            c.blades(x, 95, 9, h, TEAL if h != 34 else LEAF)
    else:
        c.den()
    return c.outline()


if __name__ == '__main__':
    out = Image.new('RGBA', (W * 8, H * 2))
    for n in range(16):
        for (x, y), col in draw(n).items():
            out.putpixel((n % 8 * W + x, n // 8 * H + y), (*col, 255))
    out.save(Path(__file__).resolve().parent.parent / 'public/assets/hd2d/cliff.png')
