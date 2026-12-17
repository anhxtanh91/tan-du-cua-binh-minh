"""Sinh texture/sprite nội thất (nhà thờ, hầm mộ, tháp canh, kho ngầm, hang ven biển) bằng code,
cùng bảng 64 màu của dự án (tools/palette.npy) và viền 1px như mọi sprite khác.
Chạy: python3 tools/gen_interior.py   -> assets/interior/*.png, assets/audio/drip.wav
Đây là đồ tạm cho bản dựng thử; thay bằng sprite sheet thật khi có.
"""
import os
import wave

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(ROOT, "assets/interior")
PAL = np.load(os.path.join(ROOT, "tools/palette.npy")).astype(np.int32)
rng = np.random.default_rng(7)
os.makedirs(OUT, exist_ok=True)


def quant(rgb):
    """Đưa về màu gần nhất trong bảng (RGB, đủ dùng cho đồ tạm)."""
    flat = rgb.reshape(-1, 3).astype(np.int32)
    d = ((flat[:, None, :] - PAL[None, :, :]) ** 2).sum(2)
    return PAL[d.argmin(1)].reshape(rgb.shape).astype(np.uint8)


def save(name, rgba, outline=True):
    a = rgba.copy()
    a[..., :3] = quant(a[..., :3])
    if outline:
        al = a[..., 3] > 0
        pad = np.pad(al, 1)
        near = pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]
        ring = near & ~al
        a[ring] = (34, 24, 28, 255)
    Image.fromarray(a, "RGBA").save(os.path.join(OUT, name + ".png"))


def canvas(w, h):
    return np.zeros((h, w, 4), np.uint8)


def rect(img, x, y, w, h, col, a=255):
    img[max(y, 0):y + h, max(x, 0):x + w] = (*col, a)


def noise(h, w, s=1.0):
    return rng.normal(0, s, (h, w))


def shade(col, k):
    return tuple(int(np.clip(c * k, 0, 255)) for c in col)


# ------------------------------------------------------------------ nền (lặp liền mạch)
def floor_wood():
    h, w = 64, 64
    img = np.zeros((h, w, 3), np.float32)
    base = np.array([122, 82, 52], np.float32)
    for row in range(0, h, 8):
        x = int(rng.integers(0, 64))
        x_start = x
        while True:
            ln = int(rng.integers(18, 40))
            k = rng.uniform(0.85, 1.12)
            for xx in range(x, x + ln):
                img[row:row + 8, xx % w] = base * k
            img[row:row + 8, x % w] *= 0.6          # khe nối ván
            x += ln
            if x >= x_start + 64:
                break
        img[row + 7, :] *= 0.62                       # khe giữa hai hàng ván
    img *= (1 + noise(h, w, 0.05)[..., None])
    for _ in range(40):                               # vân gỗ
        y, x = rng.integers(0, h), rng.integers(0, w)
        img[y, x:x + 4] *= 0.85
    out = np.dstack([np.clip(img, 0, 255).astype(np.uint8), np.full((h, w), 255, np.uint8)])
    save("floor_wood", out, outline=False)


def floor_stone(name, base, moss=False):
    h, w = 64, 64
    img = np.zeros((h, w, 3), np.float32) + np.array(base, np.float32)
    # gạch lát không đều: 4 hàng, mỗi hàng 2-3 viên
    y = 0
    for r, hh in enumerate([16, 15, 17, 16]):
        x = int(rng.integers(0, 20))
        ws = [20, 24, 20] if r % 2 else [28, 18, 18]
        for ww in ws:
            k = rng.uniform(0.86, 1.1)
            for xx in range(x, x + ww):
                img[y:y + hh, xx % w] *= k
            for yy in range(y, y + hh):
                img[yy % h, x % w] *= 0.55
            x += ww
        img[(y + hh - 1) % h, :] *= 0.55
        y += hh
    img *= (1 + noise(h, w, 0.06)[..., None])
    if moss:
        for _ in range(26):
            cy, cx = rng.integers(0, h), rng.integers(0, w)
            img[cy:cy + 2, cx:cx + 3] = (img[cy:cy + 2, cx:cx + 3] * 0.5 + np.array([60, 80, 50]) * 0.5)
    out = np.dstack([np.clip(img, 0, 255).astype(np.uint8), np.full((h, w), 255, np.uint8)])
    save(name, out, outline=False)


def wall(name, base, kind):
    """Mặt tường đứng (cao 48), lặp theo chiều ngang."""
    h, w = 48, 64
    img = np.zeros((h, w, 3), np.float32) + np.array(base, np.float32)
    if kind == "brick":
        for r in range(0, h, 8):
            off = 0 if (r // 8) % 2 == 0 else 8
            for x in range(-off, w, 16):
                k = rng.uniform(0.85, 1.1)
                img[r:r + 8, max(x, 0):x + 16] *= k
                if 0 <= x < w:
                    img[r:r + 8, x] *= 0.55
            img[r + 7, :] *= 0.55
    else:  # ván gỗ dọc
        for x in range(0, w, 8):
            img[:, x:x + 8] *= rng.uniform(0.85, 1.1)
            img[:, x] *= 0.6
        img[6:8, :] *= 0.7
        img[h - 10:h - 8, :] *= 0.7
    img *= (1 + noise(h, w, 0.05)[..., None])
    img[h - 3:, :] *= 0.55          # chân tường tối
    out = np.dstack([np.clip(img, 0, 255).astype(np.uint8), np.full((h, w), 255, np.uint8)])
    save(name, out, outline=False)


# ------------------------------------------------------------------ đồ đạc
def bed():
    img = canvas(30, 46)
    rect(img, 2, 4, 26, 40, (92, 60, 40))           # khung gỗ
    rect(img, 4, 6, 22, 10, (214, 206, 186))        # gối
    rect(img, 4, 16, 22, 26, (120, 70, 70))         # chăn
    rect(img, 4, 16, 22, 2, (150, 92, 88))
    for y in range(20, 42, 5):
        rect(img, 4, y, 22, 1, (100, 58, 58))
    rect(img, 2, 0, 26, 5, (78, 50, 34))            # đầu giường
    save("bed", img)


def altar():
    img = canvas(56, 34)
    rect(img, 4, 10, 48, 22, (170, 160, 140))
    rect(img, 2, 6, 52, 6, (200, 192, 170))
    rect(img, 4, 30, 48, 3, (110, 104, 96))
    rect(img, 10, 12, 36, 16, (150, 30, 40))        # khăn phủ đỏ
    rect(img, 26, 12, 4, 16, (210, 180, 70))        # dải vàng
    for cx in (8, 46):                              # nến
        rect(img, cx, 0, 3, 7, (236, 228, 200))
    save("altar", img)


def candle():
    img = canvas(6, 14)
    rect(img, 1, 4, 4, 10, (236, 228, 200))
    rect(img, 2, 0, 2, 4, (255, 200, 80))
    save("candle", img)


def curtain():
    img = canvas(40, 56)
    rect(img, 0, 0, 40, 4, (110, 80, 40))
    for x in range(2, 38, 4):
        k = 1.0 if (x // 4) % 2 == 0 else 0.78
        rect(img, x, 4, 4, 50, shade((120, 28, 36), k))
    rect(img, 2, 50, 36, 4, (90, 20, 28))
    save("curtain", img)


def stone_table():
    img = canvas(52, 30)
    rect(img, 2, 4, 48, 16, (150, 146, 140))
    rect(img, 2, 4, 48, 3, (182, 178, 170))
    rect(img, 6, 20, 8, 9, (110, 106, 100))
    rect(img, 38, 20, 8, 9, (110, 106, 100))
    for x in (10, 26, 40):                          # dây trói
        rect(img, x, 4, 2, 16, (150, 120, 70))
    for _ in range(14):                             # máu khô
        x, y = rng.integers(4, 46), rng.integers(6, 18)
        rect(img, int(x), int(y), 2, 1, (90, 10, 20))
    save("stone_table", img)


def table():
    img = canvas(40, 26)
    rect(img, 1, 2, 38, 13, (130, 88, 54))
    rect(img, 1, 2, 38, 2, (160, 112, 70))
    rect(img, 4, 15, 4, 10, (96, 64, 40))
    rect(img, 32, 15, 4, 10, (96, 64, 40))
    save("table", img)


def diary():
    img = canvas(12, 9)
    rect(img, 0, 0, 12, 9, (90, 20, 26))
    rect(img, 1, 1, 10, 7, (120, 30, 36))
    rect(img, 6, 0, 1, 9, (60, 10, 14))
    save("diary", img)


def bookshelf():
    img = canvas(40, 54)
    rect(img, 0, 0, 40, 54, (96, 64, 40))
    for sy in (4, 18, 32):
        rect(img, 2, sy, 36, 12, (52, 36, 26))
        x = 3
        while x < 37:
            bw = int(rng.integers(2, 5))
            col = [(130, 40, 40), (50, 70, 120), (70, 110, 60), (170, 140, 70), (110, 70, 110)][int(rng.integers(0, 5))]
            bh = int(rng.integers(8, 12))
            rect(img, x, sy + 12 - bh, bw, bh, col)
            x += bw + 1
    rect(img, 0, 46, 40, 8, (80, 54, 34))
    save("bookshelf", img)


def cage():
    img = canvas(34, 50)
    glass = (150, 190, 210)
    rect(img, 2, 4, 30, 42, glass, 110)
    rect(img, 6, 8, 4, 30, (220, 240, 250), 150)    # ánh kính
    for x in (2, 16, 31):
        rect(img, x, 2, 2, 46, (60, 58, 66))
    rect(img, 0, 0, 34, 4, (60, 58, 66))
    rect(img, 0, 46, 34, 4, (60, 58, 66))
    save("cage", img)


def chains():
    img = canvas(10, 30)
    for y in range(0, 30, 4):
        rect(img, 3 + (y // 4) % 2, y, 3, 3, (44, 40, 52))
    save("chains", img)


def brazier(name, fire):
    img = canvas(30, 34)
    rect(img, 4, 12, 22, 8, (70, 66, 74))
    rect(img, 2, 10, 26, 3, (100, 96, 104))
    rect(img, 12, 20, 6, 10, (60, 56, 64))
    rect(img, 6, 30, 18, 4, (60, 56, 64))
    if fire:
        for i, c in enumerate([(255, 220, 120), (255, 160, 60), (220, 80, 40)]):
            rect(img, 8 + i * 2, 2 + i * 2, 14 - i * 4, 9 - i * 2, c)
    save(name, img)


def barrel_glow():
    img = canvas(18, 22)
    rect(img, 2, 2, 14, 18, (100, 70, 44))
    for y in (4, 15):
        rect(img, 1, y, 16, 2, (60, 58, 66))
    rect(img, 4, 0, 10, 3, (90, 200, 230))          # dầu xanh lam phát quang
    save("barrel_blue", img)


def lead_box():
    img = canvas(18, 12)
    rect(img, 0, 2, 18, 10, (110, 112, 124))
    rect(img, 0, 0, 18, 3, (140, 142, 154))
    rect(img, 8, 4, 3, 3, (60, 58, 66))
    save("lead_box", img)


def iron_chest():
    img = canvas(22, 16)
    rect(img, 0, 3, 22, 13, (92, 64, 44))
    rect(img, 0, 0, 22, 4, (70, 66, 74))
    for x in (2, 18):
        rect(img, x, 0, 2, 16, (70, 66, 74))
    rect(img, 10, 6, 3, 4, (200, 170, 70))
    save("iron_chest", img)


def wreck():
    img = canvas(110, 46)
    # thân tàu gãy nằm nghiêng
    for x in range(6, 104):
        top = int(16 + 8 * ((x - 55) / 50.0) ** 2)
        rect(img, x, top, 1, 40 - top + 4, shade((96, 66, 44), 0.85 + 0.15 * ((x // 6) % 2)))
    for x in range(10, 100, 9):
        rect(img, x, 10, 2, 8, (70, 48, 32))          # sườn tàu trơ ra
    rect(img, 50, 0, 3, 22, (80, 56, 36))            # cột buồm gãy
    rect(img, 6, 40, 98, 4, (60, 90, 100))
    save("wreck", img)


def stairs():
    img = canvas(32, 32)
    for i in range(6):
        rect(img, 0, i * 5, 32, 5, shade((150, 146, 140), 0.6 + i * 0.08))
        rect(img, 0, i * 5 + 4, 32, 1, (70, 66, 74))
    save("stairs", img)


def pendant():
    img = canvas(8, 8)
    rect(img, 2, 2, 4, 5, (236, 232, 226))
    rect(img, 3, 0, 2, 2, (200, 190, 150))
    save("pendant", img)


def herb():
    img = canvas(14, 16)
    rect(img, 6, 6, 2, 10, (70, 120, 50))
    for dx, dy in ((-3, 6), (3, 8), (-2, 10), (2, 4)):
        rect(img, 6 + dx, dy, 3, 2, (100, 160, 60))
    for (x, y) in ((4, 1), (7, 0), (9, 2)):
        rect(img, x, y, 2, 2, (255, 230, 110))       # nụ hoa vàng ánh sáng
    save("sun_herb", img)


def corpse():
    img = canvas(36, 16)
    rect(img, 4, 6, 26, 7, (90, 96, 104))            # giáp lính
    rect(img, 28, 5, 7, 7, (196, 170, 140))          # đầu
    rect(img, 0, 8, 6, 3, (80, 60, 44))              # ủng
    rect(img, 12, 2, 12, 3, (120, 30, 30))           # khăn choàng rách
    rect(img, 8, 13, 22, 2, (70, 20, 24), 200)
    save("corpse", img)


def notice_board():
    img = canvas(44, 40)
    rect(img, 4, 18, 4, 22, (96, 64, 40))
    rect(img, 36, 18, 4, 22, (96, 64, 40))
    rect(img, 0, 2, 44, 24, (130, 88, 54))
    rect(img, 0, 0, 44, 3, (100, 68, 42))
    for i, x in enumerate((3, 12, 21, 30, 36)):      # 5 tờ giấy tìm người
        y = 5 + (i % 2) * 3
        rect(img, x, y, 7, 12, (228, 216, 180))
        rect(img, x + 2, y + 2, 3, 3, (90, 80, 70))
        rect(img, x + 1, y + 7, 5, 1, (120, 110, 90))
        rect(img, x + 1, y + 9, 4, 1, (120, 110, 90))
    save("notice_board", img)


def drip_wav():
    sr = 22050
    out = np.zeros(int(sr * 3.0), np.float32)
    for t0 in (0.3, 1.45, 2.5):
        n = int(sr * 0.18)
        t = np.arange(n) / sr
        f = 1400 * np.exp(-t * 9) + 600
        s = np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-t * 26) * 0.5
        i = int(t0 * sr)
        out[i:i + n] += s
    pcm = (np.clip(out, -1, 1) * 32000).astype(np.int16)
    with wave.open(os.path.join(ROOT, "assets/audio/drip.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    floor_wood()
    floor_stone("floor_stone", (150, 146, 140))
    floor_stone("floor_crypt", (92, 86, 100), moss=True)
    floor_stone("floor_cave", (110, 100, 86), moss=True)
    wall("wall_wood", (110, 74, 48), "wood")
    wall("wall_stone", (128, 124, 120), "brick")
    wall("wall_crypt", (74, 68, 84), "brick")
    for f in (bed, altar, candle, curtain, stone_table, table, diary, bookshelf, cage, chains, barrel_glow,
              lead_box, iron_chest, wreck, stairs, pendant, herb, corpse, notice_board):
        f()
    brazier("brazier", False)
    brazier("brazier_lit", True)
    drip_wav()
    print("ok", sorted(os.listdir(OUT)))
