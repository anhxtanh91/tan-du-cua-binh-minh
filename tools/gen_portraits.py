"""Chân dung hội thoại (bust lớn đứng bên trái khung thoại + ô mặt nhỏ trong khung).
Cắt từ ảnh gốc độ phân giải cao của người dùng:
  - kael_sheet / void_knight_sheet / monster_sheet: tranh concept ở đầu sheet
  - npc_sheet: ô frame của từng NPC (Lyra, Garan, lính gác, thương nhân, cụ già)
  - city_ref_aethelport: dân phố (GrabCut, như cut_city_ref), phóng x2 kiểu pixel
Xuất assets/portraits/<id>.png (bust) và <id>_face.png (ô mặt 40x40).
Chạy: python3 tools/gen_portraits.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
import cv2
import sheet_common as SC
import cut_market_ref as M

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets/portraits")
SRCD = os.path.join(ROOT, "assets/source")
BUST_H = 150          # chiều cao bust tối đa (px màn hình 480x270)
FACE = 40

COL = lambda i: (75 + int(200.4 * i) + 4, 75 + int(200.4 * (i + 1)) - 3)
R1, R2, R3 = (108, 340), (552, 776), (986, 1202)

# id: (sheet, (x0,y0,x1,y1) toạ độ gốc, phần trên giữ lại (tỉ lệ chiều cao vật), mặt (cx, top, size) theo tỉ lệ bust)
SHEETS = {
    "kael":      ("kael_sheet", (110, 60, 900, 664), 1.00, (0.62, 0.02, 0.4)),
    "malakor":   ("void_knight_sheet", (400, 40, 1080, 520), 1.00, (0.63, 0.0, 0.38)),
    "wraith":    ("monster_sheet", (1060, 160, 1560, 590), 0.70, (0.42, 0.04, 0.5)),
    "guard":     ("npc_sheet", (COL(0)[0], R1[0], COL(0)[1], R1[1]), 0.55, (0.62, 0.12, 0.55)),
    "lyra":      ("npc_sheet", (COL(3)[0], R2[0], COL(3)[1], R2[1]), 0.55, (0.42, 0.0, 0.62)),
    "lyra_dark": ("npc_sheet", (COL(6)[0] + 34, R2[0], COL(6)[1], R2[1]), 0.60, (0.56, 0.06, 0.62)),
    "garan":     ("npc_sheet", (COL(2)[0], R3[0], COL(2)[1], R3[1]), 0.55, (0.5, 0.0, 0.62)),
    "merchant":  ("npc_sheet", (COL(4)[0], R3[0], COL(4)[1], R3[1]), 0.55, (0.45, 0.0, 0.62)),
    "elder":     ("npc_sheet", (COL(6)[0], R3[0], COL(6)[1], R3[1]), 0.55, (0.6, 0.0, 0.66)),
    "elder_f":   ("npc_sheet", (COL(7)[0], R3[0], COL(7)[1], R3[1]), 0.55, (0.45, 0.0, 0.66)),
}

# dân phố: hộp toạ độ hiển thị (2000 rộng) như trong cut_city_ref.py
CITY = {
    "lady": (370, 735, 414, 816),
    "lord": (323, 735, 367, 816), "noble": (938, 234, 980, 314), "mage": (648, 398, 687, 477),
    "ranger": (1020, 293, 1062, 369), "porter": (1476, 840, 1524, 922),
}
CITY_KEEP = 0.55
CITY_FACE = (0.5, 0.0, 0.7)


def cut_sheet(name, box):
    path = os.path.join(SRCD, name + ".png")
    A = np.asarray(Image.open(path).convert("RGBA")).copy()
    pal = SC.palette(path)
    x0, y0, x1, y1 = box
    cell = A[y0:y1, x0:x1].copy()
    rgb = cell[:, :, :3].astype(int)
    L = rgb.mean(2)
    S = rgb.max(2) - rgb.min(2)
    cell[SC.flood_border((L > 178) & (S < 40)), 3] = 0
    return SC.clean_full(cell, pal)


def main_parts(a):
    from scipy import ndimage as ndi
    lab, n = ndi.label(a[:, :, 3] > 0)
    if n > 1:
        sizes = ndi.sum(a[:, :, 3] > 0, lab, range(1, n + 1))
        keep = [i + 1 for i, v in enumerate(sizes) if v >= max(sizes) * 0.03]
        a[~np.isin(lab, keep), 3] = 0
    return a


def trim(a):
    ys, xs = np.nonzero(a[:, :, 3] > 0)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def outline(a, col=(14, 10, 18)):
    al = a[:, :, 3] > 0
    p = np.zeros((a.shape[0] + 2, a.shape[1] + 2, 4), np.uint8)
    p[1:-1, 1:-1] = a
    alp = np.zeros(p.shape[:2], bool)
    alp[1:-1, 1:-1] = al
    ring = np.zeros_like(alp)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ring |= np.roll(np.roll(alp, dy, 0), dx, 1)
    ring &= ~alp
    p[ring] = (*col, 255)
    return p


def finish(pid, a, keep, face, scale_to=None, up=1):
    a = trim(main_parts(a))
    h = a.shape[0]
    a = a[:max(8, int(round(h * keep)))]
    a = trim(a)
    if up > 1:
        a = np.asarray(Image.fromarray(a, "RGBA").resize((a.shape[1] * up, a.shape[0] * up), Image.NEAREST)).copy()
    elif scale_to and a.shape[0] > scale_to:
        a = SC.down(a, scale_to / a.shape[0], 100)
    bust = outline(a)
    # bust cắt ngang thân: phần dưới để khung thoại che
    Image.fromarray(bust, "RGBA").save(os.path.join(OUT, pid + ".png"))
    bh, bw = bust.shape[:2]
    cx, top, size = face
    s = max(8, int(round(bh * size)))
    fx = int(round(bw * cx - s / 2))
    fy = int(round(bh * top))
    canvas = np.zeros((s, s, 4), np.uint8)
    sx0, sy0 = max(0, fx), max(0, fy)
    sx1, sy1 = min(bw, fx + s), min(bh, fy + s)
    canvas[sy0 - fy:sy1 - fy, sx0 - fx:sx1 - fx] = bust[sy0:sy1, sx0:sx1]
    im = Image.fromarray(canvas, "RGBA")
    im = im.resize((FACE, FACE), Image.BOX if s > FACE else Image.NEAREST)
    im.save(os.path.join(OUT, pid + "_face.png"))
    print(pid, bust.shape[1], "x", bust.shape[0])


def main():
    os.makedirs(OUT, exist_ok=True)
    for pid, (sheet, box, keep, face) in SHEETS.items():
        a = cut_sheet(sheet, box)
        if pid == "lyra_dark":   # bỏ khói tím nhạt quanh bóng tối (lẫn với nền giấy)
            L = a[:, :, :3].astype(int).mean(2)
            a[SC.flood_border((L > 150) | (a[:, :, 3] == 0)), 3] = 0
        finish(pid, a, keep, face, scale_to=BUST_H)
    im = cv2.imread(os.path.join(SRCD, "city_ref_aethelport.png"))[..., ::-1].copy()
    for pid, box in CITY.items():
        sub, mask, _ = M.cut(im, pid, box, [], [])
        a = np.dstack([sub, np.where(mask, 255, 0)]).astype(np.uint8)
        finish(pid, a, CITY_KEEP, CITY_FACE, up=2)


if __name__ == "__main__":
    main()
