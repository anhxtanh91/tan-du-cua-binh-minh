"""Texture pixel art cho giường phòng sau nhà thờ (theo ảnh mẫu assets/source/bedroom_ref/ref_bed.png).
Giường dựng bằng khối 3D trong ch1_builders.gd để đúng phối cảnh phòng; file này chỉ vẽ texture:
- bed_sheet.png  : mặt ga vàng nâu ấm, hoa văn thoi mờ, mép tối dần (không viền đen)
- bed_front.png  : ván khung trước gỗ sẫm, dải chạm vàng
- kael_lying.png : sprite Kael (assets/anim8/kael.png, khung mặt trước) xoay nằm, đỉnh đầu bên phải,
                   chăn trắng ngà đắp từ ngực xuống chân."""
import numpy as np
from PIL import Image

rng = np.random.default_rng(3)


def sheet():
    W, H = 80, 46
    a = np.zeros((H, W, 3), np.float32)
    base = np.array([206, 160, 104], np.float32)
    for y in range(H):
        for x in range(W):
            c = base.copy()
            # hoa văn thoi mờ
            u, v = (x + 2 * y) % 16, (x - 2 * y) % 16
            if u in (0, 1) or v in (0, 1):
                c *= 0.90
            if (x // 8 + y // 4) % 2 == 0 and (x % 8, y % 4) == (4, 2):
                c = c * 1.10
            # mép tối dần, giữa sáng (ánh cửa sổ từ trái)
            e = min(x, W - 1 - x, y, H - 1 - y)
            if e < 2:
                c *= 0.80
            elif e < 4:
                c *= 0.90
            c *= 1.06 - 0.14 * x / W
            c += rng.normal(0, 3, 3)
            a[y, x] = c
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save("assets/hd2d/bed_sheet.png")


def front():
    W, H = 80, 14
    a = np.zeros((H, W, 3), np.float32)
    for y in range(H):
        for x in range(W):
            c = np.array([74, 42, 28], np.float32)
            if y == 0:
                c = np.array([110, 68, 42], np.float32)
            elif y == 1:
                c = np.array([92, 56, 34], np.float32)
            elif y >= H - 2:
                c = np.array([46, 26, 18], np.float32)
            a[y, x] = c + rng.normal(0, 2.5, 3)
    # dải chạm vàng: hàng thoi nhỏ
    for x in range(3, W - 3, 6):
        for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
            a[6 + dy, x + dx] = (168, 126, 70)
        a[6, x] = (120, 84, 44)
        a[6, x + 3] = (120, 84, 44)
    a[3, 2:W - 2] = (58, 32, 22)
    a[10, 2:W - 2] = (58, 32, 22)
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save("assets/hd2d/bed_front.png")


def kael_lying():
    src = Image.open("assets/anim8/kael.png").convert("RGBA").crop((0, 0, 64, 64))
    body = src.crop(src.getbbox())                       # 20x34
    ly = np.array(body.rotate(-90, expand=True))         # 34x20, đỉnh đầu bên phải
    H, W = ly.shape[:2]
    pad = 3
    a = np.zeros((H + 2 * pad, W + 4, 4), np.uint8)
    a[pad:pad + H, 2:2 + W] = ly
    # chăn: từ chân (trái) tới ngực (bỏ chừa đầu + khăn quàng ~13px bên phải)
    x0, x1 = 0, 2 + W - 13
    y0, y1 = 2, H + 2 * pad - 2
    OUTC = (96, 86, 78)
    for y in range(y0, y1):
        k = (y - y0) / (y1 - y0 - 1)
        for x in range(x0, x1):
            c = np.array([226, 220, 206], np.float32)
            c *= 1.04 - 0.22 * abs(k - 0.42) * 2          # phồng theo thân
            if (x - y) % 11 == 0 and 0.15 < k < 0.85:
                c *= 0.92                                   # nếp chéo nhẹ
            if y in (y0, y1 - 1) or x == x0:
                c = np.array(OUTC, np.float32)
            a[y, x] = (*np.clip(c, 0, 255).astype(np.uint8), 255)
    # mép gập ở ngực: dải trắng sáng + đường sẫm
    for y in range(y0, y1):
        a[y, x1 - 3, :3] = (176, 168, 156)
        a[y, x1 - 2, :3] = (240, 236, 226)
        a[y, x1 - 1, :3] = (232, 226, 214)
        a[y, x1, :3] = OUTC
        a[y, x1, 3] = 255
    for x in (x0, x1):
        a[y0, x, 3] = 0
        a[y1 - 1, x, 3] = 0
    Image.fromarray(a).save("assets/hd2d/kael_lying.png")
    Image.fromarray(a).resize((a.shape[1] * 10, a.shape[0] * 10), Image.NEAREST).save("/tmp/kl.png")


sheet(); front(); kael_lying()
