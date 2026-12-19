"""Giường phòng sau nhà thờ vẽ pixel art theo ảnh mẫu (assets/source/bedroom_ref/ref_bed.png):
giường gỗ bốn cột thấp nhìn chéo từ trên xuống, đầu giường chạm khắc bên PHẢI, ga trắng ngà,
chăn gấp có dải sẫm, gối bên phải.
-> assets/hd2d/church_bed.png (giường trống) và assets/hd2d/church_bed_kael.png (Kael nằm ngửa,
đầu tựa gối, đỉnh đầu hướng về đầu giường, chăn đắp tới vai)."""
import numpy as np
from PIL import Image

W, H = 96, 64
OUT = (26, 16, 10)
WD0, WD1, WD2, WD3 = (46, 28, 18), (78, 48, 30), (116, 74, 42), (164, 112, 62)
SH0, SH1, SH2, SH3 = (150, 138, 120), (194, 184, 166), (226, 218, 200), (244, 238, 224)
BL0, BL1, BL2 = (70, 44, 40), (112, 70, 58), (148, 96, 76)   # dải chăn sẫm


def new():
    return np.zeros((H, W, 4), np.uint8)


def R(a, x0, y0, x1, y1, c):
    a[y0:y1, x0:x1] = (*c, 255)


def P(a, x, y, c):
    if 0 <= x < W and 0 <= y < H:
        a[y, x] = (*c, 255)


def post(a, x, y0, y1):
    """cột tròn 5px, đầu cột núm chạm"""
    R(a, x - 3, y0 + 3, x + 4, y1, OUT)
    R(a, x - 2, y0 + 3, x + 3, y1 - 1, WD1)
    a[y0 + 3:y1 - 1, x - 2, :3] = WD2
    a[y0 + 3:y1 - 1, x - 1, :3] = WD3
    a[y0 + 3:y1 - 1, x + 2, :3] = WD0
    for yy in range(y0 + 8, y1 - 2, 6):   # vòng tiện
        a[yy, x - 2:x + 3, :3] = WD0
        a[yy + 1, x - 2:x + 3, :3] = WD2
    # núm
    R(a, x - 2, y0, x + 3, y0 + 4, OUT)
    R(a, x - 1, y0 + 1, x + 2, y0 + 4, WD2)
    P(a, x - 1, y0 + 1, WD3)
    P(a, x, y0 - 1, OUT); P(a, x, y0, WD3)


def bed(kael):
    a = new()
    # toạ độ: mặt nệm là hình thang nhìn chéo (sau hẹp hơn trước)
    BY0, BY1 = 18, 40     # mặt nệm sau / trước
    LX0, LX1 = 17, 8      # mép trái sau / trước
    RX0, RX1 = 75, 85     # mép phải sau / trước
    # cột sau (vẽ trước để bị che)
    post(a, LX0, 8, BY0 + 6)
    post(a, RX0, 4, BY0 + 6)
    # đầu giường bên phải: tấm gỗ chạm, đỉnh vòm, chạy từ cột sau tới cột trước
    for x in range(RX0, RX1 + 2):
        k = (x - RX0) / (RX1 + 1 - RX0)
        ytop = int(round(9 + 6 * k - 3 * np.sin(k * np.pi)))
        ybot = int(round(BY0 + 4 + (BY1 - BY0) * k))
        a[ytop:ybot, x] = (*WD1, 255)
        a[ytop, x] = (*OUT, 255)
        a[ytop + 1, x] = (*WD3, 255)
        a[ytop + 2, x] = (*WD2, 255)
        if x in (RX0 + 2, RX0 + 4):
            a[ytop + 4:ybot - 2, x, :3] = WD0
        if x == RX0 + 3:
            a[ytop + 4:ybot - 2, x, :3] = WD2
    # chân giường bên trái: tấm thấp
    for x in range(LX1, LX0 + 1):
        k = (x - LX1) / max(LX0 - LX1, 1)
        ytop = int(round(BY1 - 6 - (BY1 - BY0 - 4) * (1 - k) * 0 - 10 * k))
        a[ytop:BY1 + 2, x] = (*WD1, 255)
        a[ytop, x] = (*OUT, 255); a[ytop + 1, x] = (*WD3, 255)
    # khung giường mặt trước
    R(a, LX1 - 1, BY1, RX1 + 2, BY1 + 10, OUT)
    R(a, LX1, BY1 + 1, RX1 + 1, BY1 + 9, WD1)
    a[BY1 + 1, LX1:RX1 + 1, :3] = WD3
    a[BY1 + 2, LX1:RX1 + 1, :3] = WD2
    a[BY1 + 8, LX1:RX1 + 1, :3] = WD0
    for x in range(LX1 + 6, RX1 - 2, 8):          # hoa văn chạm
        R(a, x, BY1 + 4, x + 4, BY1 + 6, WD0)
        P(a, x + 1, BY1 + 4, WD2)
    # nệm + ga (mặt trên)
    for y in range(BY0, BY1 + 1):
        k = (y - BY0) / (BY1 - BY0)
        xl = int(round(LX0 + (LX1 - LX0) * k)) + 2
        xr = int(round(RX0 + (RX1 - RX0) * k)) - 3
        a[y, xl:xr, :3] = (210, 200, 182)
        a[y, xl:xr, 3] = 255
        P(a, xl - 1, y, OUT)
    a[BY0, LX0 + 1:RX0 - 2, :3] = OUT
    a[BY0 + 1, LX0 + 2:RX0 - 3, :3] = SH1
    # mép ga rủ xuống phía trước
    R(a, LX1 + 1, BY1 - 1, RX1 - 2, BY1 + 3, SH1)
    a[BY1 + 2, LX1 + 1:RX1 - 2, :3] = SH0
    for x in range(LX1 + 3, RX1 - 3, 5):
        P(a, x, BY1 + 1, SH0); P(a, x, BY1 + 2, SH0)
    # gối bên phải
    gx0, gx1, gy0, gy1 = 59, 75, BY0 + 3, BY1 - 4
    for y in range(gy0, gy1):
        for x in range(gx0, gx1):
            d = ((x - (gx0 + gx1) / 2) / ((gx1 - gx0) / 2)) ** 4 + ((y - (gy0 + gy1) / 2) / ((gy1 - gy0) / 2)) ** 4
            if d <= 1:
                c = SH3 if (x - gx0) > (gx1 - gx0) * 0.45 and y < (gy0 + gy1) / 2 + 2 else SH2
                if d > 0.75:
                    c = SH0
                a[y, x] = (*c, 255)
    for y in range(gy0 + 2, gy1 - 2):
        P(a, (gx0 + gx1) // 2 - 3, y, SH1)
    # chăn gấp: phủ phần trái nệm, dải sẫm ở mép gấp
    cx1 = 52 if kael else 44
    for y in range(BY0 + 2, BY1 + 2):
        k = (y - BY0) / (BY1 - BY0)
        xl = int(round(LX0 + (LX1 - LX0) * k)) + 3
        bulge = 0
        if kael:
            bulge = int(round(2.2 * np.sin(np.clip((y - BY0 - 3) / (BY1 - BY0 - 4), 0, 1) * np.pi)))
        for x in range(xl, cx1):
            c = SH2
            if kael and abs(y - (BY0 + BY1) / 2) < 6:
                c = SH3 if y < (BY0 + BY1) / 2 - 2 else SH2
            if y >= BY1 - 2:
                c = SH0
            a[y, x] = (*c, 255)
        # dải sẫm ở mép gấp
        for x in range(cx1 - 5, cx1):
            a[y, x] = (*(BL1 if x < cx1 - 2 else BL2), 255)
        P(a, cx1 - 6, y, BL0)
        P(a, cx1, y, SH1)
    # nếp chăn
    for x in range(18, cx1 - 8, 7):
        for y in range(BY0 + 4, BY1 - 2, 1):
            if (y + x) % 9 == 0:
                P(a, x + (y % 3), y, SH1)
    if kael:
        # bờ vai / ngực dưới chăn (khối nhô) + chăn kéo tới vai
        for y in range(BY0 + 6, BY1 - 3):
            P(a, cx1, y, SH1); P(a, cx1 + 1, y, SH2)
        R(a, cx1 + 1, BY0 + 6, cx1 + 4, BY1 - 4, (196, 186, 168))
        a[BY0 + 6:BY1 - 4, cx1 + 4, :3] = SH0
        # cổ áo sơ mi (vải trắng ngà / gạc băng)
        R(a, cx1 + 4, BY0 + 8, cx1 + 6, BY1 - 7, (214, 204, 186))
        # đầu: nằm ngửa, đỉnh đầu hướng phải, mặt nhìn lên (vẽ tay 12x11)
        HEAD = [
            "....ooooooooo.",
            "..oossshhhhhho",
            ".osssssShhhhho",
            "ossssebshhhhHo",
            "osmssSsshhhhho",
            "osmsSssshhhhho",
            "osmssSsshhhhho",
            "ossssebshhhhHo",
            ".osssssShhhhho",
            "..oossshhhhhho",
            "....ooooooooo.",
        ]
        pal = {"o": OUT, "h": (74, 46, 30), "H": (112, 72, 44), "s": (222, 172, 132),
               "S": (190, 138, 104), "e": (40, 26, 22), "b": (70, 44, 28), "m": (150, 92, 78)}
        hx, hy = cx1 + 4, BY0 + 4
        for j, row in enumerate(HEAD):
            for i, ch in enumerate(row):
                if ch != ".":
                    P(a, hx + i, hy + j, pal[ch])
        # bóng đầu trên gối
        for j in range(hy + 1, hy + 11):
            x = hx + 14
            if a[j, x, 3] and tuple(a[j, x, :3]) in (SH2, SH3):
                a[j, x, :3] = SH1
    # cột trước (vẽ sau cùng để che)
    post(a, LX1 - 1, 20, BY1 + 18)
    post(a, RX1 + 1, 14, BY1 + 18)
    # bóng đổ dưới gầm
    R(a, LX1 + 3, BY1 + 10, RX1 - 2, BY1 + 13, (20, 12, 8))
    return a


Image.fromarray(bed(False)).save("assets/hd2d/church_bed.png")
Image.fromarray(bed(True)).save("assets/hd2d/church_bed_kael.png")
Image.fromarray(bed(True)).resize((W * 6, H * 6), Image.NEAREST).save("/tmp/bedk.png")
