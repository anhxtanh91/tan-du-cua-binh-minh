"""Giường phòng sau nhà thờ, vẽ pixel art theo ảnh mẫu (assets/source/bedroom_ref/ref_bed.png):
giường gỗ thấp nhìn từ trên xuống, 4 cột tròn sẫm màu đỏ nâu có đốt, ga màu vàng nâu ấm có hoa văn mờ,
khung trước gỗ sẫm viền chạm vàng, gối ở bên PHẢI.
Kael nằm = sprite đứng mặt trước (assets/anim8/kael.png) xoay 90 độ (đỉnh đầu về đầu giường bên phải),
như cách Octopath vẽ người nằm; chăn trắng viền sẫm đắp từ ngực xuống chân.
-> assets/hd2d/church_bed.png (giường trống, chăn gấp ở chân) và assets/hd2d/church_bed_kael.png."""
import numpy as np
from PIL import Image

W, H = 68, 48
OUT = (30, 14, 10)
PO = [(58, 24, 20), (86, 38, 30), (120, 58, 42), (164, 96, 70)]          # cột gỗ đỏ sẫm
FR = [(40, 22, 16), (66, 38, 26), (92, 56, 36)]                           # khung gỗ
GOLD = [(120, 84, 44), (168, 126, 70)]
SH = [(150, 104, 62), (190, 140, 86), (216, 170, 110), (238, 204, 146), (248, 228, 184)]  # ga vàng nâu
BK = [(70, 62, 60), (150, 146, 140), (204, 200, 192), (232, 230, 224)]   # chăn trắng viền sẫm
TX0, TX1, TY0, TY1 = 7, 61, 9, 31     # mặt giường


def P(a, x, y, c):
    if 0 <= x < W and 0 <= y < H:
        a[y, x] = (*c[:3], 255)


def R(a, x0, y0, x1, y1, c):
    a[y0:y1, x0:x1] = (*c[:3], 255)


def post(a, cx, y0, y1):
    """cột tròn 6px, đốt tiện, đầu cột tròn"""
    R(a, cx - 3, y0 + 2, cx + 3, y1, OUT)
    for y in range(y0 + 2, y1 - 1):
        P(a, cx - 2, y, PO[2]); P(a, cx - 1, y, PO[3]); P(a, cx, y, PO[2]); P(a, cx + 1, y, PO[1])
    for yy in range(y0 + 7, y1 - 3, 6):
        R(a, cx - 3, yy, cx + 3, yy + 1, OUT)
        for x in range(cx - 2, cx + 2):
            P(a, x, yy + 1, PO[0])
    # đầu cột
    R(a, cx - 2, y0, cx + 2, y0 + 1, OUT)
    R(a, cx - 3, y0 + 1, cx + 3, y0 + 4, OUT)
    P(a, cx - 2, y0 + 2, PO[2]); P(a, cx - 1, y0 + 1, PO[3]); P(a, cx - 1, y0 + 2, PO[3])
    P(a, cx, y0 + 2, PO[2]); P(a, cx + 1, y0 + 2, PO[1]); P(a, cx, y0 + 1, PO[2])


def bed(kael):
    a = np.zeros((H, W, 4), np.uint8)
    post(a, TX0 - 1, 2, TY0 + 6)
    post(a, TX1, 2, TY0 + 6)
    # mặt ga
    R(a, TX0 - 1, TY0 - 1, TX1 + 1, TY1, OUT)
    for y in range(TY0, TY1):
        for x in range(TX0, TX1):
            lit = 1.0 - 0.6 * (x - TX0) / (TX1 - TX0)           # bên trái sáng hơn (cửa sổ)
            c = SH[2]
            if (x + 2 * y) % 8 == 0 or (x - 2 * y) % 8 == 0:   # hoa văn thoi mờ
                c = SH[1]
            if lit > 0.75 and (x * 7 + y * 3) % 5 == 0:
                c = SH[3]
            if y == TY0:
                c = SH[1]
            a[y, x] = (*c, 255)
    # mép ga rủ phía trước
    R(a, TX0, TY1, TX1, TY1 + 3, SH[1])
    a[TY1, TX0:TX1, :3] = SH[3]
    a[TY1 + 2, TX0:TX1, :3] = SH[0]
    # khung gỗ trước + viền chạm vàng
    R(a, TX0 - 2, TY1 + 3, TX1 + 2, TY1 + 11, OUT)
    R(a, TX0 - 1, TY1 + 4, TX1 + 1, TY1 + 10, FR[1])
    a[TY1 + 4, TX0 - 1:TX1 + 1, :3] = FR[2]
    a[TY1 + 9, TX0 - 1:TX1 + 1, :3] = FR[0]
    for x in range(TX0 + 2, TX1 - 2):
        if x % 4 == 0:
            P(a, x, TY1 + 6, GOLD[1]); P(a, x + 1, TY1 + 7, GOLD[0]); P(a, x - 1, TY1 + 7, GOLD[0])
        elif x % 4 == 2:
            P(a, x, TY1 + 7, GOLD[0])
    R(a, TX0, TY1 + 11, TX1, TY1 + 13, (16, 8, 6))     # bóng gầm
    # gối bên phải
    gx0, gx1, gy0, gy1 = TX1 - 15, TX1 - 1, TY0 + 2, TY1 - 2
    for y in range(gy0, gy1):
        for x in range(gx0, gx1):
            d = ((x - (gx0 + gx1 - 1) / 2) / ((gx1 - gx0) / 2)) ** 4 + ((y - (gy0 + gy1 - 1) / 2) / ((gy1 - gy0) / 2)) ** 4
            if d <= 1:
                c = BK[3] if x > (gx0 + gx1) / 2 else BK[2]
                if d > 0.72:
                    c = BK[1]
                a[y, x] = (*c, 255)
    if kael:
        src = Image.open("assets/anim8/kael.png").convert("RGBA").crop((0, 0, 64, 64))
        body = src.crop(src.getbbox())                  # 20x34, mặt trước
        lying = np.array(body.rotate(-90, expand=True))  # 34x20, đỉnh đầu bên phải
        lh, lw = lying.shape[:2]
        ox, oy = TX1 - 2 - lw, TY0 + (TY1 - TY0 - lh) // 2
        m = lying[..., 3] > 0
        sub = a[oy:oy + lh, ox:ox + lw]
        sub[m] = lying[m]
        # chăn trắng viền sẫm: từ ngực (dưới khăn quàng) xuống quá chân
        bx1 = ox + lw - 15
        by0, by1 = TY0 + 3, TY1 - 2
        R(a, TX0 + 3, by0, bx1 + 1, by1, BK[0])
        R(a, TX0 + 4, by0 + 1, bx1, by1 - 1, BK[2])
        for y in range(by0 + 1, by1 - 1):
            k = (y - by0) / (by1 - by0)
            for x in range(TX0 + 4, bx1):
                if abs(k - 0.5) < 0.28:
                    a[y, x, :3] = BK[3] if k < 0.5 else BK[2]
                if k > 0.82:
                    a[y, x, :3] = BK[1]
        # mép chăn gập ở ngực: dải trắng + đường sẫm
        a[by0 + 1:by1 - 1, bx1 - 3, :3] = BK[1]
        a[by0 + 1:by1 - 1, bx1 - 2, :3] = BK[3]
        a[by0 + 1:by1 - 1, bx1 - 1, :3] = BK[3]
        # nếp chăn
        for fx, fy, n in ((TX0 + 10, by0 + 3, 5), (TX0 + 20, by1 - 4, 4), (TX0 + 26, by0 + 4, 4)):
            for t in range(n):
                P(a, fx + t, fy + (t // 2) * (1 if fy < (by0 + by1) / 2 else -1), BK[1])
        # bo góc chăn
        for (x, y) in ((TX0 + 3, by0), (TX0 + 3, by1 - 1), (bx1, by0), (bx1, by1 - 1)):
            a[y, x, :3] = SH[2]
    else:
        # chăn gấp gọn ở chân giường
        R(a, TX0 + 2, TY0 + 2, TX0 + 15, TY1 - 2, BK[0])
        R(a, TX0 + 3, TY0 + 3, TX0 + 14, TY1 - 3, BK[2])
        a[TY0 + 3:TY1 - 3, TX0 + 3, :3] = BK[3]
        a[(TY0 + TY1) // 2, TX0 + 3:TX0 + 14, :3] = BK[1]
    # cột trước (che lên)
    post(a, TX0 - 2, TY0 + 10, H - 1)
    post(a, TX1 + 1, TY0 + 10, H - 1)
    return a


if __name__ == "__main__":
    Image.fromarray(bed(False)).save("assets/hd2d/church_bed.png")
    k = bed(True)
    Image.fromarray(k).save("assets/hd2d/church_bed_kael.png")
    Image.fromarray(k).resize((W * 8, H * 8), Image.NEAREST).save("/tmp/bedk.png")
