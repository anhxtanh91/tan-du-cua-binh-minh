"""Sprite thú 2D pixel của bản three.js: chó (3 bộ lông), mèo (2 màu), sóc, chim sẻ.

Vẽ tay từng điểm ảnh bằng lưới chữ, cùng cỡ điểm ảnh (0,035 m), viền sẫm và cách tô mảng màu như dân làng.
Mỗi khung ghép từ các mảnh: đuôi, chân sau xa, thân, chân gần, đầu; viền ngoài thêm sau cùng.

Sheet: mỗi cột là một khung hình, mỗi hàng là một hướng nhìn: 0 S (mặt về người chơi), 1 E (sang phải), 2 N (quay lưng).
Hướng tây do game lật ngang. Bảng cột được ghi ra web3d/src/animalSheets.json để game đọc.

Chạy: python3 tools/gen_animals.py  ->  assets/hd2d/animals/
"""
import json
import os

from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "hd2d", "animals")
TABLE = os.path.join(ROOT, "web3d", "src", "animalSheets.json")
INK = (43, 20, 24)      # viền của dân làng


def grid(text):
    return [r for r in text.strip("\n").split("\n")]


class Cel:
    """Một khung hình: toạ độ x từ trái, y tính từ mặt đất lên (0 = hàng chân)."""

    def __init__(self, w, h, pal):
        self.w, self.h, self.pal, self.px = w, h, pal, {}

    def dot(self, x, y, k):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[(x, y)] = self.pal[k]

    def put(self, rows, x, y, seam=None):
        """Đặt mảnh có góc dưới bên trái ở (x, y); seam: màu đường ngăn khi mảnh đè lên phần đã vẽ."""
        cells = {(x + i, y + len(rows) - 1 - j): c for j, r in enumerate(rows) for i, c in enumerate(r) if c not in ". "}
        if seam:
            for (cx, cy) in cells:
                for q in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1)):
                    if q in self.px and q not in cells:
                        self.px[q] = self.pal[seam]
        for (cx, cy), c in cells.items():
            self.dot(cx, cy, c)

    def line(self, pts, k, tip=None, wide=2):
        """Nét dày `wide` điểm theo chiều ngang qua các điểm pts."""
        path = []
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0), 1)
            path += [(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)) for i in range(n + 1)]
        for i, (x, y) in enumerate(path):
            c = tip if tip and i >= len(path) - 3 else k
            for o in range(wide):
                self.dot(x + o, y, c)

    def leg(self, x, top, foot, far=False, sock=2, lift=0, toe=1):
        """Chân dày 2 điểm từ (x, top) xuống đất, bàn chân lệch `foot`, nhấc `lift`."""
        a, b, s = ("c", "c", "q") if far else ("b", "c", "p")
        n = max(1, top - lift)
        for y in range(top, lift - 1, -1):
            o = round(foot * (top - y) / n)
            low = y - lift < sock
            self.dot(x + o, y, s if low else a)
            self.dot(x + o + 1, y, s if low else b)
        if toe:
            self.dot(x + foot + 2 * toe if toe > 0 else x + foot - 1, lift, s)

    def image(self):
        im = Image.new("RGBA", (self.w, self.h))
        for (x, y) in list(self.px):
            for q in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if q not in self.px and 0 <= q[0] < self.w and -1 <= q[1] < self.h - 1:
                    im.putpixel((q[0], self.h - 2 - q[1]), INK + (255,))
        for (x, y), c in self.px.items():
            if y < self.h - 1:
                im.putpixel((x, self.h - 2 - y), tuple(c) + (255,))
        return im


# chữ: b lông chính, c lông trong bóng, a chỗ bắt nắng, d mảng sẫm (tai, lưng), e vằn/mép tối, p lông nhạt, q nhạt trong bóng,
# w vòng cổ lông, k mắt mũi, g mống mắt, t lưỡi/tai trong
DOGS = {
    "dog_tan": dict(a=(232, 176, 108), b=(208, 142, 78), c=(156, 94, 52), d=(140, 80, 46), e=(104, 58, 38), p=(250, 230, 194), q=(206, 172, 134), w=(250, 230, 194), m=(208, 142, 78)),
    "dog_collie": dict(a=(98, 90, 98), b=(70, 62, 70), c=(48, 40, 48), d=(56, 48, 56), e=(38, 30, 38), p=(250, 246, 236), q=(196, 188, 184), w=(250, 246, 236), m=(200, 128, 74)),
    "dog_grey": dict(a=(196, 198, 206), b=(160, 162, 174), c=(114, 116, 130), d=(96, 98, 114), e=(72, 72, 88), p=(248, 246, 240), q=(196, 194, 194), w=(248, 246, 240), m=(160, 162, 174)),
}
CATS = {
    "cat_grey": dict(a=(182, 178, 176), b=(150, 146, 146), c=(110, 104, 108), d=(92, 86, 92), e=(76, 68, 76), p=(246, 240, 228), q=(192, 184, 176), w=(246, 240, 228), g=(158, 214, 98)),
    "cat_orange": dict(a=(250, 190, 112), b=(234, 154, 74), c=(190, 108, 48), d=(196, 108, 44), e=(158, 78, 36), p=(254, 240, 212), q=(218, 184, 144), w=(254, 240, 212), g=(120, 178, 84)),
}
SQUIRREL = dict(a=(236, 150, 82), b=(206, 108, 52), c=(154, 72, 38), d=(134, 60, 34), e=(110, 48, 30), p=(252, 236, 206), q=(208, 176, 142), n=(150, 100, 52), u=(244, 178, 110))
SPARROW = dict(a=(190, 128, 78), b=(160, 102, 60), c=(116, 72, 46), d=(78, 50, 40), e=(60, 40, 36), p=(244, 236, 220), q=(204, 190, 170), h=(142, 74, 42), y=(226, 170, 78), l=(206, 142, 96))
COMMON = dict(k=(34, 18, 22), t=(228, 128, 124), o=(255, 252, 244))

# ------------------------------------------------------------------ chó
DOG_HEAD_E = grid("""
....aaaaa.....
...abbbbbb....
..ddabbbbbb...
.ddddbbokbbb..
.dddebbkkbbkk.
.dddebbbbppkk.
.dddebmpppppp.
.eddebmpkkkkq.
..eecbppppqq..
...cbbqqqq....
""")
DOG_HEAD_E_BARK = grid("""
....aaaaa.....
...abbbbbb.kk.
..ddabbbbbbkk.
.ddddbbokbppp.
.dddebbkkpppp.
.dddebbppkkt..
.dddebmpktt...
.eddebmpptpp..
..eecbpppppq..
...cbbqqqq....
""")
DOG_HEAD_E_SHUT = grid("""
....aaaaa.....
...abbbbbb....
..ddabbbbbb...
.ddddbbbbbbb..
.dddebkkkbbkk.
.dddebbbbppkk.
.dddebmpppppp.
.eddebmpkkkkq.
..eecbppppqq..
...cbbqqqq....
""")
DOG_BODY_E = grid("""
...aaaaaaaaabb...
.ddddddddddddbbbw
bdddddddddddddbww
bbddddddddddbbwww
bbbbbdddbbbbbbwww
bbbbbbbbbbbbbbwww
cbbbbbbbbbbbbbwwq
.cbbbccqqbbbbcqq.
......cqqqqqqqq..
""")
DOG_HEAD_S = grid("""
....aapaa....
..aabbpbbab..
.dabbbpbbbbd.
ddbbbbpbbbbdd
ddbokbpbokbdd
ddbkkbpbkkbdd
edbbbpppbbbde
edmmpkkkpmmde
.e.pppkppp.e.
...qpkkkpq...
....qqqqq....
""")
DOG_HEAD_S_PANT = DOG_HEAD_S[:-2] + grid("""
...qpkkkpq...
....qtttq....
.....ttt.....
""")
DOG_HEAD_S_SHUT = DOG_HEAD_S[:4] + grid("""
ddbbbbpbbbbdd
ddbkkbpbkkbdd
""") + DOG_HEAD_S[6:]
DOG_HEAD_N = grid("""
....aaaaa....
..aabbbbbab..
.dabbbbbbbbd.
ddbbbbbbbbbdd
ddbbbbbbbbbdd
ddbbbbbbbbbdd
edcbbbbbbbcde
edccbbbbbccde
.e.ccbbbcc.e.
....ccccc....
""")
DOG_CHEST_S = grid("""
..bwwwwwc..
.bbwwwwwcc.
abbwwpwwbcc
abbwpppwbcc
bbbwpppwbcc
bbbqpppqbcc
.ccqqqqqcc.
""")
DOG_BACK_N = grid("""
..bdddddb..
.bdddddddc.
abdddddddcc
abdddddddcc
bbbdddddbcc
bbbbdddbbcc
.bbbbbbbcc.
.cccqqqccc.
""")
DOG_SIT_E = grid("""
.......bbbww...
......bbbbwww..
.....abbbbwww..
....dabbbbwww..
...ddabbbbwwq..
..dddbbbbbwwq..
.ddddbccbbbbq..
.dddbcbbbcbbb..
.ddbcbbbbcbbb..
.bbbcbbbbcbbb..
.bbbbbbbbcbbb..
.cbbbbpppcpppp.
""")
DOG_SIT_S = grid("""
...bwwwwwb...
..bbwwwwwbc..
..bbwwpwwbc..
..bbwpppwcc..
.abbbpppbbcc.
.bbbbpqpbbcc.
abbcbpqpbcbcc
bbcbbbebbbcbc
bbcbbbebbbcbc
bbcbbbebbbcbc
cppcppeppcppc
""")
DOG_SIT_N = grid("""
...bdddddb...
..bbdddddbc..
..bdddddddc..
..bdddddddc..
.abdddddddcc.
.abdddddddcc.
abbbdddddbbcc
bbbbdddddbbcc
bbbbbdddbbbcc
bbbbbbbbbbccc
cppcbbbbbcqqc
""")
DOG_DOWN_E = grid("""
....aaaaaaaabb....
..ddddddddddbbbw..
.dddddddddddbbwww.
dddddddddddbbbwww.
bbbbbbbdddbbbbwww.
bbbbccbbbbbbbbwwq.
bbbcbbbbcbbbbbbbbb
cbbcbbbppccbbbbpppp
.ccccqqqqqqccccqqqq
""")
DOG_DOWN_S = grid("""
...bdddddb...
..bbdddddbc..
.abbwwwwwbcc.
abbbwwwwwbbcc
bbcbbwwwbbcbc
bbcbbbqbbbcbc
cppcpppppcppc
""")

CAT_HEAD_E = grid("""
d....d..
dd..dte.
abeebeb.
abbbbbbb
bebbbgkb
bbbbbgkp
cebbpppt
.cbqppq.
""")
CAT_HEAD_E_SHUT = [r.replace("gk", "bb") for r in CAT_HEAD_E[:5]] + grid("""
bbbbbkkp
cebbpppt
.cbqppq.
""")
CAT_BODY_E = grid("""
.bebbebbeb.
bbebbebbebb
abebbebbbbw
bbbbbbbbbww
cbbbbbbbbwq
.cqqqqqqqq.
""")
CAT_HEAD_S = grid("""
d.....d
dd...dd
dtdedtd
abebebc
bbebebc
bgkbgkc
bgkpgkc
eppteqe
.cpkpc.
""")
CAT_HEAD_S_SHUT = CAT_HEAD_S[:5] + grid("""
bbbbbbc
bkkpkkc
eppteqe
.cpkpc.
""")
CAT_HEAD_N = grid("""
d.....d
dd...dd
ddbebdd
abbebbc
bbeeebc
bbbebbc
bbeeebc
.cbebc.
""")
CAT_CHEST_S = grid("""
bbwwwcc
ebwwwce
bbwpwcc
ebqpqce
.cqqqc.
""")
CAT_BACK_N = grid("""
bbeeecc
bbbebcc
beeeeec
bbbebcc
.ccecc.
""")
CAT_SIT_E = grid("""
....bbbww
...ebbbww
..bebbbww
.ebbebbww
.bbbebbwq
bebbccbbq
bbbcbbcb.
bbbcbbcpp
cbbbppcppp
""")
CAT_SIT_S = grid("""
..bwwwc..
.bbwwwcc.
.ebwpwce.
.bbwpwcc.
bebwpwcec
bbbbpbccc
bebpqpcec
cppppppqc
""")
CAT_SIT_N = grid("""
..beeec..
.bbbebcc.
.beeeeec.
.bbbebcc.
bbeeeeecc
bbbbebccc
bbeeeeecc
cbbbbbccc
""")
CAT_CURL = grid("""
....ebbebbe....
..bbebbebbebb..
.bbebbebbebbbc.
bbbbbbbbbbbbbcc
bebbbbbbbbbbbce
bbeebeebeebeecc
.cbbebbebbebcc.
""")

# ------------------------------------------------------------------ sóc
SQ_TAIL_UP = grid("""
...uuu...
.uuaaau..
uaabbbau.
uabbbbbu.
uac.cbbau
.u..cbbau
....cbbau
...cbbbau
..cbbbau.
..cbbbau.
..ccbbb..
...ccbb..
""")
SQ_SIT_E = grid("""
.d.d....
.dbdb...
.abbbb..
.bbbkbb.
.bbbkbpk
.cbbppp.
..bbbp..
.abbpnn.
.bbbcnn.
abbbppp.
bbccbpp.
bcbbbpq.
cbbbbppp
""")
SQ_SIT_S = grid("""
.d....d..
.db..bd..
.abbbbb..
.bkbbkb..
.bkppkb..
.cpkkpc..
..bppb...
.abnnbc..
.bbnnbc..
abpppppc.
bbpppppc.
bcbpppbcc
cppbbbppc
""")
SQ_SIT_N = grid("""
.d....d..
.db..bd..
.abbbbc..
.bbbbbc..
.bbbbbc..
.cbbbcc..
..abbc...
.abbbbc..
.bbbbbc..
abbbbbcc.
bbbbbbcc.
bbbbbbccc
cppbbbppc
""")
SQ_HOP_1 = grid("""
.uuu..........d.d..
uaaabuu......dbdb..
ubbbbbbuu.bbbabbbb.
.cbbbbbbbbabbbbbkbb
...cccbbbbbbbbbbkpk
......cbbbbbbbcppp.
......cbbcqqqbb....
.....pp.......pp...
""")
SQ_HOP_2 = grid("""
...uuu........d.d..
.uuaaabu.bbb.dbdb..
uabbbbbbbabbbabbbb.
ubbbbbbbabbbbbbbkbb
.ccccbbbbbbbbbbbkpk
.....cbbbcbbbbcppp.
......bbbbqcbb.....
.......ppp.ppp.....
""")
SQ_HOP_S = grid("""
..uuau...
.uabbau..
.d.bbd...
.db..bd..
.abbbbb..
.bkbbkb..
.bkppkb..
.cpkkpc..
.bpppbc..
.bbppbc..
.p....p..
""")
SQ_HOP_N = grid("""
.d....d..
.dbbbbd..
.abbbbc..
.bbuuac..
.buaabuc.
.uabbbau.
.uabbbau.
.uabbbau.
..cbbbc..
.p.ccc.p.
""")
SQ_CLIMB = [grid("""
...d...d...
...dbbbd...
...abbbc...
.p.bbbbc...
.bbbbbbb...
...abbbcbb.
...abbbc.p.
...abbbc...
...bbbbcbb.
.bbbbbbb.p.
.p.uuau....
..uabbau...
..uabbau...
..uabbau...
..uabbau...
...cbbc....
"""), grid("""
...d...d...
...dbbbd...
...abbbc...
...bbbbc.p.
...bbbbbbb.
.bbabbbc...
.p.abbbc...
...abbbc...
.bbbbbbc...
.p.bbbbbbb.
...uuau..p.
..uabbau...
..uabbau...
..uabbau...
..uabbau...
...cbbc....
""")]

# ------------------------------------------------------------------ chim sẻ
SP_IDLE_E = grid("""
.....hhh..
....hhhkh.
....hppkyy
.cbbbppp..
dbbdbbpp..
.dddbpppq.
d..qppqq..
....l.l...
""")
SP_PECK_E = [grid("""
d.........
ddbbbb....
.dbdbbbhh.
..dddbhhkh
...qpphpky
...qppp.py
....l.l...
"""), grid("""
dd........
.dbbbb....
.ddbdbbhh.
...ddbhhhh
...qpphpkh
...qppppky
....l.l..y
""")]
SP_IDLE_S = grid("""
..hhhh..
.hhhhhh.
.pkyykp.
.pppppp.
bbpddpcc
bbppppcc
.cppppc.
..qppq..
..l..l..
""")
SP_IDLE_N = grid("""
..hhhh..
.hhhhhh.
.hhhhhh.
.bbbbbc.
bbdbdbcc
bdbdbdcc
.cddddc.
...dd...
..ldd.l.
""")
SP_FLY_E = [grid("""
...dcb......
...dcbb.....
...dccbbhh..
dd..dcbbhkh.
.ddbbbbppkyy
...cqppppp..
.....qqq....
............
............
"""), grid("""
............
............
.........hh.
dd..bbbbbhkh
.ddcbdbbpkyy
..dcdbbppp..
...ddcbqq...
...dccb.....
...dcb......
""")]
SP_FLY_S = [grid("""
db..........cd
dbb..hhhh..bcd
.dbbhhhhhhbcd.
..dbpkyykpcd..
....pppppp....
....qppppq....
.....qppq.....
..............
"""), grid("""
..............
.....hhhh.....
....hhhhhh....
..bbpkyykpcc..
.dbbppppppccd.
dbb.qppppq.ccd
db...qppq...cd
d............d
""")]
SP_FLY_N = [grid("""
db..........cd
dbb..hhhh..bcd
.dbbhhhhhhbcd.
..dbbbbbbccd..
....bdbdbc....
....cddddc....
.....dddd.....
.....d..d.....
"""), grid("""
..............
.....hhhh.....
....hhhhhh....
..bbbbbbbbcc..
.dbbbdbdbcccd.
dbb.cddddc.ccd
db...dddd...cd
d....d..d....d
""")]


# ------------------------------------------------------------------ dựng khung
WALK = [(3, 0), (1, 0), (-1, 0), (-3, 0), (-1, 2), (2, 1)]        # (lệch, nhấc) của một bàn chân qua sáu nhịp


def stride(t, o, n=6):
    return WALK[(t + round(o * n)) % n]


def dog_leg(c, x, top, foot, lift=0, hind=False, far=False):
    """Chân chó: đùi dày ở trên, cổ chân mảnh, bàn chân trắng chìa ra trước; chân sau có khuỷu gập về sau."""
    a, b, s = ("c", "c", "q") if far else ("b", "c", "p")
    n = max(1, top - lift)
    for y in range(top, lift - 1, -1):
        f = (top - y) / n
        o = round(foot * f) - (1 if hind and 0.3 < f < 0.85 else 0)
        wide = 4 if f < 0.25 and hind else 3
        low = y - lift < 2
        for i in range(wide):
            c.dot(x + o + i, y, s if low else b if i == 0 else a)
    c.dot(x + foot + 3, lift, s)


def dog_tail(c, x, y, wag):
    """Đuôi cong vểnh lên, chót trắng."""
    pts = ([(x, y), (x - 3, y + 2), (x - 4, y + 5), (x - 2, y + 7)], [(x, y), (x - 3, y + 1), (x - 5, y + 4), (x - 4, y + 6)], [(x, y), (x - 4, y), (x - 7, y + 1)])[wag]
    c.line(pts, "d", "p", wide=2)
    c.line(pts[:2], "d", wide=3)


def dog(c, pose, t, d):
    if pose == "sit":
        wag = (0, 1, 2, 1)[t % 4]
        if d == 1:
            c.line([(8, 1), (5, 1 + wag), (3, 2 + 2 * wag)], "d", "p")
            c.put(DOG_SIT_E, 7, 0)
            c.put(DOG_HEAD_E, 12, 10 + (t % 4 == 2), "c")
        elif d == 0:
            c.line([(23, 1), (25, 1 + wag), (27, 2 + 2 * wag)], "d", "p")
            c.put(DOG_SIT_S, 12, 0)
            c.put(DOG_HEAD_S_PANT, 12, 8, "c")
        else:
            c.put(DOG_SIT_N, 12, 0)
            c.put(DOG_HEAD_N, 12, 9, "e")
            c.line([(18, 3), (18 + wag * 2, 2), (21 + wag * 3, 3 + wag)], "e", "p")
        return
    if pose in ("sleep", "lie"):
        br, asleep = t % 2, pose == "sleep"
        if d == 1:
            c.line([(8, 2), (6, 1), (4, 0)], "d", "p")
            c.put(DOG_DOWN_E, 7, 0)
            if br and asleep:
                c.put(["aaaaaaa"], 12, 9)
            c.put(DOG_HEAD_E_SHUT if asleep else DOG_HEAD_E, 19, 1 if asleep else 6, "c")
        elif d == 0:
            c.put(DOG_DOWN_S, 12, 0)
            if br and asleep:
                c.put(["ddddd"], 16, 7)
            c.put(DOG_HEAD_S_SHUT if asleep else DOG_HEAD_S, 12, 0 if asleep else 4, "c")
        else:
            c.put(DOG_HEAD_N, 12, 3 if asleep else 6)
            c.put(DOG_SIT_N[4:], 12, 0 + (br and asleep), "e")
            c.line([(18, 2), (22, 0), (26, 1)], "e", "p")
        return
    feet, oy, hx, hy, tail = [(0, 0)] * 4, 0, 0, 0, 0       # chân: sau xa, sau gần, trước xa, trước gần
    head_e, head_s = DOG_HEAD_E, DOG_HEAD_S
    if pose == "stand":
        hy, tail = -(t == 1), t % 2
    elif pose == "walk":
        feet = [stride(t, o) for o in (0, 0.5, 0.25, 0.75)]
        oy, tail = (0, 1, 0)[t % 3], t % 2
    elif pose == "run":
        feet = [[(5, 1), (2, 0), (-4, 1), (-5, 3)][(t + o) % 4] for o in (0, 0, 2, 2)]
        feet[1], feet[3] = (feet[1][0] - 1, feet[1][1]), (feet[3][0] + 1, feet[3][1])
        oy, hx, hy, tail = (0, 1, 2, 1)[t], 1, -1, 2
        head_s = DOG_HEAD_S_PANT
    elif pose == "sniff":
        hx, hy, tail = 1, -9 + t % 2, t % 2
    elif pose == "bark":
        head_e = DOG_HEAD_E_BARK if t % 2 else DOG_HEAD_E
        head_s = DOG_HEAD_S_PANT if t % 2 else DOG_HEAD_S
        hy = t % 2
    if d == 1:
        x, y = 7, 5 + oy
        dog_tail(c, x, y + 6, tail)
        dog_leg(c, x + 3, y + 1, feet[0][0], feet[0][1], True, True)
        dog_leg(c, x + 12, y + 1, feet[2][0], feet[2][1], False, True)
        c.put(DOG_BODY_E, x, y - 1)
        dog_leg(c, x, y + 1, feet[1][0], feet[1][1], True)
        dog_leg(c, x + 10, y + 1, feet[3][0], feet[3][1])
        c.put(head_e, x + 11 + hx, y + 5 + hy, "c")
        return
    lift = [f[1] for f in feet]
    if pose == "walk":
        lift = [(0, 1, 2, 0, 0, 0)[(t + o) % 6] for o in (0, 3, 3, 0)]
    x, y = 13, 4 + oy

    def leg(lx, top, up, far=False):
        for q in range(top, up - 1, -1):
            for i in range(3):
                c.dot(lx + i, q, ("q" if far else "p") if q - up < 2 else "c" if far or i == 2 else "b")
    if d == 0:
        c.line([(x + 5, y + 6), (x + 5 + tail, y + 16)], "d", "p")
        for i, lx in ((0, x), (1, x + 8)):
            leg(lx, 3, lift[i] + 1, True)
        for i, lx in ((2, x + 1), (3, x + 7)):
            leg(lx, 4, lift[i])
        c.put(DOG_CHEST_S, x, y - 1)
        c.put(head_s, x - 1, y + 4 + max(hy, -4), "c")
    else:
        for i, lx in ((2, x + 1), (3, x + 7)):
            leg(lx, 4, lift[i] + 1, True)
        c.put(DOG_HEAD_N, x - 1, y + 5 + max(hy, -5))
        for i, lx in ((0, x + 1), (1, x + 7)):
            leg(lx, 4, lift[i])
        c.put(DOG_BACK_N, x, y - 1, "e")
        c.line([(x + 5, y + 4), (x + 5, y + 7), (x + 5 + (tail or -1), y + 11)], "e", "p")


def cat(c, pose, t, d):
    if pose in ("sit", "groom"):
        fl = t % 2
        nod = -1 - fl if pose == "groom" else 0
        if d == 1:
            c.put(CAT_SIT_E, 6, 0)
            c.line([(6, 0), (3, 0), (1, 1 + fl)], "b", "e", 1)
            c.line([(6, 1), (3, 1), (1, 2 + fl)], "e", None, 1)
            c.put(CAT_HEAD_E_SHUT if pose == "groom" else CAT_HEAD_E, 9 + (pose == "groom"), 8 + nod, "c")
            if pose == "groom":
                c.put(["pp", "bp", "bb"], 16, 5 + fl, "c")
        elif d == 0:
            c.put(CAT_SIT_S, 6, 0)
            c.line([(15, 0), (17, 0), (18, 1 + fl)], "e", None, 1)
            c.put(CAT_HEAD_S_SHUT if pose == "groom" else CAT_HEAD_S, 7, 7 + nod, "c")
            if pose == "groom":
                c.put(["pp", "bp", "bb"], 12, 5 + fl, "c")
        else:
            c.put(CAT_SIT_N, 6, 0)
            c.line([(14, 0), (17, 0), (18, 1 + fl)], "e", None, 1)
            c.put(CAT_HEAD_N, 7, 7 + nod, "e")
        return
    if pose == "sleep":
        c.put(CAT_CURL, 3, t % 2 * 0)
        if t % 2:
            c.put(["ebbebbe"], 7, 7)
        if d != 2:
            c.put(CAT_HEAD_S_SHUT, 11, 0, "c")
        return
    feet, oy, hx, hy = [(0, 0)] * 4, 0, 0, 0
    if pose == "walk":
        feet = [stride(t, o) for o in (0, 0.5, 0.25, 0.75)]
        feet = [(round(f * 0.7), min(l, 1)) for f, l in feet]
        oy = 0
        hy = (0, 0, -1)[t % 3]
    elif pose == "run":
        feet = [[(4, 0), (1, 0), (-3, 1), (-4, 2)][(t + o) % 4] for o in (0, 0, 2, 2)]
        oy, hx, hy = (0, 1, 1, 0)[t], 1, -2
    elif pose == "stretch":
        hx, hy = 2, -4
    x, y = 6, 3 + oy
    if d == 1:
        if pose == "run":
            c.line([(x, y + 4), (x - 5, y + 5)], "e", None, 2)
        else:
            c.line([(x, y + 4), (x - 2, y + 5), (x - 3, y + 8), (x - 2, y + 11 + t % 2)], "b", "e")
            c.line([(x - 3, y + 7), (x - 3, y + 7)], "e")
        if pose == "stretch":       # mông nhổm cao, hai chân trước duỗi dài
            c.leg(x + 2, 5, 0, True, 1)
            c.leg(x, 5, 0, False, 1)
            for i, r in enumerate(CAT_BODY_E):
                for j, k in enumerate(r):
                    if k != ".":
                        c.dot(x + j, y + 5 - i + (1 if j < 5 else -((j - 5) // 2)), k)
            c.put(["bbbbppp", "cccqqqp"], x + 9, 0)
            c.put(CAT_HEAD_E_SHUT, x + 10, 2, "c")
            return
        c.leg(x + 2, y + 1, feet[0][0], True, 1, feet[0][1])
        c.leg(x + 8, y + 1, feet[2][0], True, 1, feet[2][1])
        c.leg(x, y + 1, feet[1][0], False, 1, feet[1][1])
        c.leg(x + 7, y + 1, feet[3][0], False, 1, feet[3][1])
        c.put(CAT_BODY_E, x, y - 1 + 0)
        c.put(CAT_HEAD_E, x + 8 + hx, y + 3 + hy, "c")
        return
    lift = [(0, 1, 1, 0, 0, 0)[(t + o) % 6] if pose == "walk" else feet[i][1] for i, o in enumerate((0, 3, 3, 0))]
    x, y = 7, 2 + oy
    if d == 0:
        c.line([(x + 3, y + 5), (x + 4, y + 12), (x + 5, y + 13 + t % 2)], "b", "e")
        for i, lx in ((2, x), (3, x + 5)):
            c.leg(lx, 3, 0, False, 1, lift[i], 0)
        c.put(CAT_CHEST_S, x, y)
        c.put(CAT_HEAD_S_SHUT if pose == "stretch" else CAT_HEAD_S, x, y + 3 + max(hy, -2), "c")
    else:
        c.put(CAT_HEAD_N, x, y + 4 + max(hy, -2))
        for i, lx in ((0, x), (1, x + 5)):
            c.leg(lx, 3, 0, False, 1, lift[i], 0)
        c.put(CAT_BACK_N, x, y, "e")
        c.line([(x + 3, y + 3), (x + 3, y + 8), (x + 4, y + 11 + t % 2)], "b", "e")


def squirrel(c, pose, t, d):
    if pose == "climb":
        c.put(SQ_CLIMB[t % 2], 5, 0)
    elif pose == "hop":
        up = (0, 2, 3, 1)[t]
        g = SQ_HOP_1 if t in (1, 2) else SQ_HOP_2
        c.put(g if d == 1 else SQ_HOP_S if d == 0 else SQ_HOP_N, 1 if d == 1 else 6, up)
    else:
        sw = t % 2
        if d == 1:
            c.put(SQ_TAIL_UP, 1, 0 + sw)
            body = SQ_SIT_E if pose == "sit" else [r.replace("n", "p") for r in SQ_SIT_E]
            c.put(body, 9, 0, "c")
        elif d == 0:
            c.put([r[::-1] for r in SQ_TAIL_UP], 9, 2 + sw)
            c.put(SQ_SIT_S if pose == "sit" else [r.replace("n", "p") for r in SQ_SIT_S], 5, 0, "c")
        else:
            c.put(SQ_SIT_N, 6, 0)
            c.put([r[1:] for r in SQ_TAIL_UP], 7, sw, "e")


def sparrow(c, pose, t, d):
    if pose in ("fly", "glide"):
        k = 1 if pose == "glide" else t % 2
        c.put((SP_FLY_S, SP_FLY_E, SP_FLY_N)[d][k], 2 if d == 1 else 1, 1)
    elif d == 1:
        c.put(SP_IDLE_E if pose == "idle" or t == 0 else SP_PECK_E[t % 2], 3, 0)
    elif d == 0:
        g = SP_IDLE_S
        if pose == "peck" and t:       # cúi mổ: đầu thấp xuống trước ngực
            g = SP_IDLE_N[:1] + SP_IDLE_N[4:6] + SP_IDLE_S[:3] + (SP_IDLE_S[6:] if t % 2 else SP_IDLE_S[7:])
        c.put(g, 4, 0)
    else:
        c.put(SP_IDLE_N if not (pose == "peck" and t) else SP_IDLE_N[2 + t % 2:], 4, 0)


ANIMS = {
    "dog": dict(cell=(40, 28), make=dog, sheets=DOGS, poses=[("stand", 2, 1.5), ("walk", 6, 9), ("run", 4, 11), ("sit", 4, 7), ("sniff", 2, 4), ("sleep", 2, 0.8), ("bark", 2, 7), ("lie", 1, 1)]),
    "cat": dict(cell=(28, 22), make=cat, sheets=CATS, poses=[("stand", 2, 1.2), ("walk", 6, 8), ("run", 4, 13), ("sit", 2, 1), ("groom", 2, 3), ("sleep", 2, 0.8), ("stretch", 1, 1)]),
    "squirrel": dict(cell=(22, 18), make=squirrel, sheets={"squirrel": SQUIRREL}, poses=[("sit", 2, 3), ("hop", 4, 11), ("climb", 2, 9), ("look", 2, 1.2)]),
    "sparrow": dict(cell=(16, 14), make=sparrow, sheets={"sparrow": SPARROW}, poses=[("idle", 1, 1), ("peck", 4, 6), ("fly", 2, 13), ("glide", 1, 1)]),
}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    table = {}
    for kind, A in ANIMS.items():
        w, h = A["cell"]
        n, anims = 0, {}
        for pose, cnt, fps in A["poses"]:
            anims[pose] = [n, cnt, fps]
            n += cnt
        table[kind] = {"cols": n, "rows": 3, "anims": anims}
        for name, pal in A["sheets"].items():
            img = Image.new("RGBA", (w * n, h * 3))
            for pose, cnt, _ in A["poses"]:
                for t in range(cnt):
                    for d in range(3):
                        cel = Cel(w, h, {**COMMON, **pal})
                        A["make"](cel, pose, t, d)
                        img.paste(cel.image(), ((anims[pose][0] + t) * w, d * h))
            img.save(os.path.join(OUT, name + ".png"))
            print(name, img.size)
    with open(TABLE, "w") as f:
        json.dump(table, f, indent=1)
        f.write("\n")
