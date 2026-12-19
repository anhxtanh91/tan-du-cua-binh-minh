"""Texture pixel art cho giường phòng sau nhà thờ (theo ảnh mẫu assets/source/bedroom_ref/ref_bed.png).
Giường dựng bằng khối 3D trong ch1_builders.gd để đúng phối cảnh phòng; file này chỉ vẽ texture:
- bed_sheet.png  : mặt ga vàng nâu ấm, hoa văn thoi mờ, mép tối dần (không viền đen)
- bed_front.png  : ván khung trước gỗ sẫm, dải chạm vàng
- kael_lying_head.png : đầu + vai Kael (sprite mặt trước xoay nằm, đỉnh đầu bên phải). Sprite này quay
                   thẳng về camera để không bị dẹt; thân nằm dưới khối chăn 3D."""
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


def kael_head():
    """chỉ đầu + vai của Kael nằm (đỉnh đầu bên phải), phần thân nằm dưới khối chăn 3D"""
    src = Image.open("assets/anim8/kael.png").convert("RGBA").crop((0, 0, 64, 64))
    body = src.crop(src.getbbox())
    ly = body.rotate(-90, expand=True)                  # 34x20
    w = ly.width
    head = ly.crop((w - 17, 0, w, ly.height))           # 17x20: đầu + khăn quàng + vai
    head.save("assets/hd2d/kael_lying_head.png")
    head.resize((head.width * 10, head.height * 10), Image.NEAREST).save("/tmp/kh.png")


sheet(); front(); kael_head()
