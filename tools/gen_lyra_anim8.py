"""v0.93: dựng lại sheet 8 hướng của Nữ tu Lyra (assets/anim8/lyra.png) cho KHỚP chân dung
(áo choàng xanh rêu, mũ trùm kem, đèn lồng, tạp dề kem). Hướng trước dùng các frame vẽ tay
assets/allies/lyra_idle_*/lyra_walk_*; hướng ngang và hướng lưng vẽ pixel tay (lưới chữ bên dưới)
theo đúng bảng màu lấy từ frame gốc. Bố cục sheet: 12 cột x 16 hàng ô 64px, hàng 0-7 đứng yên,
8-15 đi bộ, thứ tự hướng S,SW,W,NW,N,NE,E,SE, chân chạm y=60."""
from PIL import Image
import os

ROOT = os.path.join(os.path.dirname(__file__), "..")
A = lambda p: os.path.join(ROOT, p)

PAL = {
    "O": (63, 41, 40), "H": (233, 213, 175), "h": (205, 186, 152), "d": (172, 152, 124),
    "G": (164, 156, 125), "g": (134, 131, 102), "k": (102, 92, 72),
    "B": (138, 94, 69), "b": (105, 70, 52), "P": (232, 186, 150), "p": (205, 150, 118),
    "e": (63, 41, 40), "L": (119, 84, 62), "Y": (255, 224, 138), "y": (240, 168, 72),
    "F": (78, 53, 43), "S": (233, 213, 175), "s": (201, 166, 134),
}

BACK = [
    "..........OOOO..........",
    "........OOHHHHOO........",
    ".......OHHHHHHHhO.......",
    "......OhHHHHHHHHhO......",
    ".....OhHHHHHHHHHhhO.....",
    ".....OhHHHHHHHHHHhO.....",
    "....OhHHHHHHHHHHHhdO....",
    "....OhHHHHHHHHHHHhdO....",
    "....OhhHHHHHHHHHhhdO....",
    "....OdhhHHHHHHHhhddO....",
    "....OdhhhHHHHHhhhddO....",
    "....OddhhhhHhhhhdddO....",
    ".....OddhhhhhhhdddO.....",
    ".....OdddhhhhhddddO.....",
    "...OOgOdddddddddOgOO....",
    "..OGGgkOOdddddOOkggGO...",
    ".OGGGggkkOOOOOkkgggGO...",
    ".OGGGgggkkkkkkkgggGGO.OO",
    ".OGGGggggkkkkkggggGGOOLO",
    ".OGGggggggkkkggggggGOLYO",
    ".OGGggggggkgkggggggGOYyO",
    ".OGgggggggkgkgggggggOLYO",
    ".ObBBBBBBBbBbBBBBBBbOLLO",
    ".OGgggggggkgkgggggggO.O.",
    ".OGgggggggkgkgggggggO...",
    ".OGgggggggkgkggggggkO...",
    "..OGggggggkgkgggggkO....",
    "..OggggggggkggggggkO....",
    "..OGgggggggkgggggkkO....",
    "..OGggggggkgkggggkkO....",
    "...OggggggkgkgggkkO.....",
    "...OsSSSSsOOOsSSSsO.....",
    "....OFFFFO...OFFFFO.....",
    "....OOOOO.....OOOOO.....",
]

SIDE = [
    "...........OOOO.........",
    ".........OOHHHHOO.......",
    "........OHHHHHHHhO......",
    ".......OHHHHHHHHhhO.....",
    "......OHHHHHHHHHHhhO....",
    "......OHHhhHHHHHHHhO....",
    ".....OHHhOOhHHHHHHhdO...",
    ".....OHhObbbOhHHHHhdO...",
    ".....OHObPPbbOhHHHhdO...",
    ".....OHOPPPPbbOhHHhdO...",
    ".....OHOPePPbbOhHHhddO..",
    "......OOPPPPbbOhhhhddO..",
    "......OOPpPbbbOdhhhdO...",
    ".......OOPPbbOddddddO...",
    "......OOgObOOdddddOO....",
    ".....OGGgkOOgggggkO.....",
    "....OGGGggkkggggggkO....",
    "...OGGGgggggggggggkO....",
    "..OPGGggggggggggggkO....",
    ".OLOOGgggggggggggggkO...",
    ".OYLOGggggggggggggkO....",
    "OLYyLOGgggggggggggkO....",
    "OLYYLOBBbBBBBBBBBBbO....",
    "OLyYLOGgggggggggggkO....",
    ".OLLOOGgggggggggggkO....",
    "..OO.OGgggggggggggkkO...",
    ".....OSSSgggggggggkkO...",
    ".....OSSSSggggggggkkO...",
    ".....OSSSSgggggggggkO...",
    ".....OSSSSSggggggggkO...",
    "......OSSSSgggggggkO....",
    "......OsssSggggggkkO....",
    ".......OFFFOOFFFFO......",
    ".......OOOOOOOOOOO......",
]

# Chi tiết lưng: đường may giữa mũ trùm + bím tóc nâu thò ra từ dưới mũ, buông giữa lưng áo choàng
def _detail_back(rows):
    rows = [list(r.ljust(24, ".")) for r in rows]
    for y in range(2, 11):
        if rows[y][11] == "H":
            rows[y][11] = "h"
    for y in range(16, 22):
        rows[y][10] = "B"
        rows[y][11] = "b"
    rows[16][9] = "O"; rows[16][12] = "O"
    rows[22][10] = "O"; rows[22][11] = "O"
    rows[23][10] = "b"; rows[23][11] = "B"
    rows[24][10] = "b"
    return ["".join(r) for r in rows]


BACK = _detail_back(BACK)

X0, Y0 = 20, 26  # góc trên trái của lưới 24x34 trong ô 64px (chân chạm y=59)


def render(grid, glow_swap=False, foot=0, bob=0, hem=0):
    """foot: -1/0/1 bước chân (đẩy hàng chân trái/phải), bob: nhún thân 1px, hem: lắc vạt váy."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    rows = [list(r.ljust(24, ".")[:24]) for r in grid]
    n = len(rows)
    for y, row in enumerate(rows):
        dy = Y0 + y
        shift = 0
        if y < n - 2:
            dy += bob
        if n - 8 <= y < n - 2:
            shift = hem
        for x, ch in enumerate(row):
            if ch == ".":
                continue
            if glow_swap and ch in "Yy":
                ch = "y" if ch == "Y" else "Y"
            img.putpixel((X0 + x + shift, dy), PAL[ch] + (255,))
    if foot != 0:
        # bước chân: hàng chân (2 hàng cuối) tách đôi, nửa trái nhấc 1px / nửa phải hạ (hoặc ngược lại)
        px = img.load()
        mid = X0 + 12
        for y in (Y0 + n - 3, Y0 + n - 2, Y0 + n - 1):
            pass
        feet = img.crop((0, Y0 + n - 2, 64, Y0 + n))
        img.paste((0, 0, 0, 0), (0, Y0 + n - 2, 64, Y0 + n))
        left = feet.crop((0, 0, mid, 2))
        right = feet.crop((mid, 0, 64, 2))
        img.alpha_composite(left, (0 if foot > 0 else 0, Y0 + n - 2 - (1 if foot > 0 else 0)))
        img.alpha_composite(right, (mid, Y0 + n - 2 - (1 if foot < 0 else 0)))
    return img


def side_walk(grid, phase):
    # 4 pha: chân trước bước ra trước / thu về, thân nhún 1px ở pha bước dài
    img = render(grid, glow_swap=(phase % 2 == 1), bob=(-1 if phase in (1, 3) else 0), hem=(-1 if phase == 1 else (1 if phase == 3 else 0)))
    n = len(grid)
    feet = img.crop((0, Y0 + n - 2, 64, Y0 + n))
    img.paste((0, 0, 0, 0), (0, Y0 + n - 2, 64, Y0 + n))
    mid = X0 + 13
    front = feet.crop((0, 0, mid, 2))
    back = feet.crop((mid, 0, 64, 2))
    fx = [-1, -2, 0, 1][phase]
    bx = [1, 2, 0, -1][phase]
    img.alpha_composite(front, (fx, Y0 + n - 2))
    img.alpha_composite(back, (mid + bx, Y0 + n - 2))
    return img


def main():
    idle_f = [Image.open(A("assets/allies/lyra_idle_%d.png" % i)).convert("RGBA") for i in range(4)]
    walk_f = [Image.open(A("assets/allies/lyra_walk_%d.png" % i)).convert("RGBA") for i in range(4)]
    mir = lambda im: im.transpose(Image.FLIP_LEFT_RIGHT)
    sheet = Image.new("RGBA", (64 * 12, 64 * 16), (0, 0, 0, 0))

    def put(row, col, im):
        sheet.alpha_composite(im, (col * 64, row * 64))

    back_idle = [render(BACK, glow_swap=(c // 3) % 2 == 1, bob=(1 if (c // 3) % 4 == 2 else 0)) for c in range(12)]
    back_walk = [render(BACK, glow_swap=(c // 3) % 2 == 1, foot=(1 if (c // 3) % 4 == 1 else (-1 if (c // 3) % 4 == 3 else 0)), bob=(-1 if (c // 3) % 2 == 1 else 0), hem=(1 if (c // 3) % 4 == 1 else (-1 if (c // 3) % 4 == 3 else 0))) for c in range(12)]
    side_idle = [render(SIDE, glow_swap=(c // 3) % 2 == 1, bob=(1 if (c // 3) % 4 == 2 else 0)) for c in range(12)]
    side_walk_f = [side_walk(SIDE, (c // 3) % 4) for c in range(12)]
    front_idle = [idle_f[(c // 3) % 4] for c in range(12)]
    front_walk = [walk_f[(c // 3) % 4] for c in range(12)]

    by_dir = {
        0: (front_idle, front_walk),                                      # S
        1: (front_idle, front_walk),                                      # SW
        2: (side_idle, side_walk_f),                                      # W
        3: (back_idle, back_walk),                                        # NW
        4: (back_idle, back_walk),                                        # N
        5: ([mir(i) for i in back_idle], [mir(i) for i in back_walk]),    # NE
        6: ([mir(i) for i in side_idle], [mir(i) for i in side_walk_f]),  # E
        7: ([mir(i) for i in front_idle], [mir(i) for i in front_walk]),  # SE
    }
    for d, (idle, walk) in by_dir.items():
        for c in range(12):
            put(d, c, idle[c])
            put(8 + d, c, walk[c])
    sheet.save(A("assets/anim8/lyra.png"))
    print("saved assets/anim8/lyra.png")


if __name__ == "__main__":
    main()
