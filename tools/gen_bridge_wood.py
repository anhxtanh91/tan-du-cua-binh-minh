"""Ván cầu gỗ pixel art (v1.03b, người dùng: "vẽ các cầu chi tiết hơn").
Mỗi tấm ván 0.31 m x 2.6 m -> 10 x 80 px: vân gỗ chạy dọc, mép sáng/tối, mắt gỗ, đinh sắt hai đầu, vết mòn giữa lối đi.
Sinh assets/hd2d/bridge/plank_0..3.png và rope.png."""
import random
from PIL import Image

W, H = 10, 80
PALS = [
    [(92, 60, 38), (118, 80, 50), (142, 100, 64), (168, 124, 82), (190, 150, 104)],
    [(84, 58, 40), (108, 76, 52), (132, 96, 66), (156, 118, 84), (178, 140, 100)],
    [(98, 66, 42), (126, 88, 56), (150, 110, 72), (176, 134, 90), (198, 160, 112)],
    [(78, 56, 42), (100, 74, 54), (124, 94, 68), (146, 114, 84), (166, 134, 100)],
]


def plank(seed, pal):
    r = random.Random(seed)
    im = Image.new("RGB", (W, H))
    px = im.load()
    # vân dọc: mỗi cột một tông, uốn lượn nhẹ theo chiều dài
    base = [r.choice([1, 2, 2, 3]) for _ in range(W)]
    for y in range(H):
        for x in range(W):
            t = base[x]
            if r.random() < 0.10:
                t += r.choice([-1, 1])
            # sọc vân chạy chéo nhẹ
            if (x + (y // 13)) % 5 == 0:
                t -= 1
            px[x, y] = pal[max(0, min(4, t))]
    # mép: trái sáng, phải tối, hai đầu tối
    for y in range(H):
        px[0, y] = pal[4] if y % 7 else pal[3]
        px[W - 1, y] = pal[0]
    for x in range(W):
        px[x, 0] = pal[0]
        px[x, H - 1] = pal[0]
        px[x, 1] = pal[1]
    # mắt gỗ
    for _ in range(r.randint(1, 2)):
        kx, ky = r.randint(2, W - 3), r.randint(10, H - 12)
        for dy in range(-2, 3):
            for dx in range(-1, 2):
                if abs(dx) + abs(dy) <= 2:
                    px[kx + dx, ky + dy] = pal[0] if (dx == 0 and abs(dy) <= 1) else pal[1]
    # vết nứt ngắn
    cx, cy = r.randint(2, W - 3), r.randint(5, H - 20)
    for k in range(r.randint(5, 11)):
        px[cx, cy + k] = pal[0]
    # đinh sắt ở hai đầu (ngang dầm đỡ)
    for ny in (5, H - 6):
        for nx in (2, W - 3):
            px[nx, ny] = (60, 62, 68)
            px[nx, ny - 1] = (150, 154, 160)
    # mòn sáng ở giữa lối đi
    for y in range(int(H * 0.3), int(H * 0.7)):
        for x in range(2, W - 2):
            if r.random() < 0.18:
                c = px[x, y]
                px[x, y] = tuple(min(255, v + 14) for v in c)
    return im


for i, pal in enumerate(PALS):
    plank(100 + i * 7, pal).save("assets/hd2d/bridge/plank_%d.png" % i)

# dây thừng quấn: 8 x 8, sọc xoắn chéo
rope = Image.new("RGB", (8, 8))
rp = rope.load()
for y in range(8):
    for x in range(8):
        k = (x + y) % 4
        rp[x, y] = [(120, 96, 62), (170, 142, 98), (196, 170, 120), (146, 118, 80)][k]
rope.save("assets/hd2d/bridge/rope.png")
print("ok")
