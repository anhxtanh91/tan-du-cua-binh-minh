"""v0.94: làm lại hướng NGANG và hướng LƯNG của Nữ tu Lyra từ chính frame mặt trước vẽ tay
(thay cho lưới pixel tự vẽ của v0.93 vốn chỉ là một khối mũ trùm phẳng).

Cách làm (chỉ dùng pixel gốc, giữ nguyên chất liệu vải, sáng tối, viền):
  - LƯNG (N, NW, NE): vùng mặt + tóc trong mũ trùm -> vải mũ (màu kem lấy từ chính mũ, tối hơn một bậc),
    đường may giữa mũ, bím tóc nâu thả sau lưng (như chân dung); tạp dề kem phía trước -> áo choàng xanh rêu;
    đèn lồng chuyển sang tay bên kia.
  - NGANG (W, E): thu hẹp thân theo cột (giữ chi tiết), mặt dồn về phía trước, sau gáy là tóc nâu + mũ phồng ra sau,
    đèn lồng cầm phía trước.
Sau đó chạy tools/gen_motion_v2.py lyra để dựng lại dáng đi/chạy/hoạt động.
"""
import os, colorsys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET = os.path.join(ROOT, "assets", "anim8", "lyra.png")
FW = 64


def hsv(p):
    return colorsys.rgb_to_hsv(p[0] / 255, p[1] / 255, p[2] / 255)


def cls(p):
    if p[3] == 0:
        return "-"
    h, s, v = hsv(p)
    lum = (int(p[0]) + int(p[1]) + int(p[2])) / 3
    if lum < 60:
        return "o"                      # viền
    if s > 0.45 and 0.08 < h < 0.18 and v > 0.6:
        return "gold"                   # lửa / đèn
    if 0.15 < h < 0.40 and s > 0.12 and v < 0.75:
        return "green"
    if lum > 165 and s < 0.33:
        return "cream"
    if (h < 0.11 or h > 0.95) and 0.18 < s < 0.62 and v > 0.55:
        return "skin"
    if h < 0.12 and v < 0.55:
        return "brown"
    return "other"


def bbox(a):
    m = a[..., 3] > 0
    ys = np.where(m.any(1))[0]
    xs = np.where(m.any(0))[0]
    return ys.min(), ys.max(), xs.min(), xs.max()


def lantern_mask(a):
    """Cụm đèn lồng: pixel vàng/cam + khung tối sát cạnh, ở nửa dưới phía trái thân."""
    y0, y1, x0, x1 = bbox(a)
    gold = np.zeros((FW, FW), bool)
    for y in range(y0 + (y1 - y0) // 3, y1 + 1):
        for x in range(x0, x1 + 1):
            if cls(a[y, x]) == "gold":
                gold[y, x] = True
    if not gold.any():
        return gold
    ys, xs = np.where(gold)
    gy0, gy1, gx0, gx1 = ys.min() - 4, ys.max() + 3, xs.min() - 3, xs.max() + 2
    m = np.zeros((FW, FW), bool)
    for y in range(max(0, gy0), min(FW, gy1 + 1)):
        for x in range(max(0, gx0), min(FW, gx1 + 1)):
            if a[y, x, 3] > 0 and cls(a[y, x]) != "green" and cls(a[y, x]) != "cream":
                m[y, x] = True
    return m


def nearest_of(a, y, x, kind, rad=8, mask=None):
    best = None
    for d in range(1, rad):
        for xx in (x - d, x + d):
            if 0 <= xx < FW and a[y, xx, 3] > 0 and cls(a[y, xx]) == kind and (mask is None or not mask[y, xx]):
                return a[y, xx].copy()
        for yy in (y - d, y + d):
            if 0 <= yy < FW and a[yy, x, 3] > 0 and cls(a[yy, x]) == kind and (mask is None or not mask[yy, x]):
                best = a[yy, x].copy()
                return best
    return best


def shade(p, k):
    q = p.copy()
    q[:3] = np.clip(q[:3].astype(float) * k, 0, 255).astype(np.uint8)
    return q


def make_back(front):
    """Hướng lưng dựng có cấu trúc: hình bóng đối xứng lấy từ nửa phải của frame trước, tô lại theo từng
    mảng vật liệu với 3 sắc độ lấy từ chính frame trước (mũ kem, áo choàng xanh rêu, thắt lưng da, váy),
    nếp vải dọc, mép áo choàng vai, bím tóc, đèn lồng chuyển sang tay phải."""
    y0, y1, x0, x1 = bbox(front)
    H = y1 - y0 + 1
    neck = y0 + int(H * 0.36)
    # cột trái/phải của mũ trùm -> tâm thân
    hood_rows = [np.where(front[y, :, 3] > 0)[0] for y in range(y0, neck)]
    hx0 = min(r.min() for r in hood_rows if len(r))
    hx1 = max(r.max() for r in hood_rows if len(r))
    cx = (hx0 + hx1) / 2.0
    # đèn lồng + bàn tay: phần nằm lệch trái hẳn khỏi thân, dưới cổ
    lant = np.zeros_like(front)
    for y in range(neck, FW):
        for x in range(0, FW):
            if front[y, x, 3] > 0 and x < hx0 + 1:
                lant[y, x] = front[y, x]
    # hình bóng: nửa phải phản chiếu sang trái
    sil = np.zeros((FW, FW), bool)
    for y in range(FW):
        for x in range(FW):
            if front[y, x, 3] > 0 and x >= cx:
                sil[y, x] = True
                mx = int(round(2 * cx - x))
                if 0 <= mx < FW:
                    sil[y, mx] = True
    def tones(kind, y_a, y_b):
        px = [front[y, x] for y in range(y_a, y_b) for x in range(FW) if front[y, x, 3] > 0 and cls(front[y, x]) == kind]
        if not px:
            return None
        px = sorted(px, key=lambda p: int(p[0]) + int(p[1]) + int(p[2]))
        return [px[len(px) // 6], px[len(px) // 2], px[(5 * len(px)) // 6]]
    hood = tones("cream", y0, neck) or [np.array([170, 150, 120, 255], np.uint8)] * 3
    green = tones("green", neck, y1) or [np.array([110, 112, 84, 255], np.uint8)] * 3
    hair = tones("brown", y0, neck + 4) or [np.array([90, 60, 45, 255], np.uint8)] * 3
    belt_y = y0 + int(H * 0.62)
    cape_y = neck + int(H * 0.16)
    a = np.zeros_like(front)
    half = max(1.0, (hx1 - hx0) / 2.0)
    for y in range(FW):
        for x in range(FW):
            if not sil[y, x]:
                continue
            t = abs(x - cx) / half            # 0 giữa -> 1 mép
            left_lit = x < cx
            if y < neck:
                k = 2 if (t < 0.45 and y < neck - 2) else (1 if t < 0.8 else 0)
                if left_lit and k < 2 and t < 0.6:
                    k += 1
                a[y, x] = hood[k]
                if abs(x - cx) < 0.6 and y0 + 2 <= y < neck - 1:
                    a[y, x] = hood[0]           # đường may giữa mũ
            elif y >= y1 - 1:
                a[y, x] = front[y, x] if front[y, x, 3] > 0 else front[y, int(round(2 * cx - x))]
            else:
                k = 1
                if t > 0.72:
                    k = 0
                elif left_lit and t < 0.5:
                    k = 2
                if y > belt_y + 1 and (int(round(x - cx)) % 3 == 0):
                    k = max(0, k - 1)           # nếp váy dọc
                if y == cape_y or y == cape_y + 1 and t > 0.3:
                    k = 0                       # mép áo choàng vai
                a[y, x] = green[k]
                if belt_y <= y <= belt_y + 1:
                    a[y, x] = hair[0] if y == belt_y + 1 else hair[1]
    # viền 1px quanh hình bóng bằng màu viền gốc
    ol = np.array([63, 41, 40, 255], np.uint8)
    for y in range(FW):
        for x in range(FW):
            if sil[y, x]:
                edge = False
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if not (0 <= nx < FW and 0 <= ny < FW) or not sil[ny, nx]:
                        edge = True
                if edge:
                    a[y, x] = ol
    # bím tóc
    bx = int(round(cx)) + 1
    for i, y in enumerate(range(neck - 1, neck + 9)):
        a[y, bx] = hair[2] if i % 2 == 0 else hair[1]
        a[y, bx - 1] = hair[1] if i % 2 == 0 else hair[0]
        a[y, bx + 1] = ol if i > 0 else a[y, bx + 1]
    a[neck + 9, bx] = ol
    a[neck + 9, bx - 1] = ol
    # đèn lồng sang tay phải
    for y, x in zip(*np.where(lant[..., 3] > 0)):
        nx = int(round(2 * cx - x))
        if 0 <= nx < FW:
            a[y, nx] = lant[y, x]
    return a


def make_side(front):
    """Hướng TRÁI (W). Thu hẹp theo cột, mặt dồn về trước, mũ phồng ra sau."""
    y0, y1, x0, x1 = bbox(front)
    H = y1 - y0 + 1
    neck = y0 + int(H * 0.36)
    W = x1 - x0 + 1
    nw = max(10, int(round(W * 0.74)))
    cols = [x0 + int(round(i * (W - 1) / (nw - 1))) for i in range(nw)]
    a = np.zeros_like(front)
    left = (x0 + x1 + 1) // 2 - nw // 2
    for i, sx in enumerate(cols):
        a[:, left + i] = front[:, sx]
    # mặt 3/4: dời vùng da trong mũ về phía trước 1px, chỗ trống sau gáy là tóc
    hair = [front[y, x] for y in range(y0, neck) for x in range(x0, x1 + 1) if cls(front[y, x]) == "brown"]
    hd = sorted(hair, key=lambda p: int(p[0]) + int(p[1]) + int(p[2]))[len(hair) // 3] if hair else np.array([90, 60, 45, 255], np.uint8)
    head = a.copy()
    for y in range(y0, neck):
        skin_x = [x for x in range(FW) if head[y, x, 3] > 0 and cls(head[y, x]) == "skin"]
        if not skin_x:
            continue
        for x in sorted(skin_x):
            if x - 1 >= 0 and cls(head[y, x - 1]) not in ("-",):
                a[y, x - 1] = head[y, x]
        a[y, max(skin_x)] = hd
    return a


def idle_row(base, breathe=True):
    """12 frame đứng yên: thở (thân trên hạ 1px ở frame 4-7)."""
    y0, y1, _, _ = bbox(base)
    hip = y1 - int((y1 - y0) * 0.30)
    frames = []
    for i in range(12):
        f = base.copy()
        if breathe and 4 <= i <= 7:
            up = np.zeros_like(base)
            up[1:hip + 1] = base[0:hip]
            f = base.copy()
            f[:hip + 1] = 0
            m = up[..., 3] > 0
            f[m] = up[m]
            # nối hông
        frames.append(f)
    return frames


def main():
    sheet = np.array(Image.open(SHEET).convert("RGBA"))
    front = sheet[0:FW, 0:FW].copy()
    back = make_back(front)
    side_w = make_side(front)
    side_e = side_w[:, ::-1].copy()
    views = {2: side_w, 3: back, 4: back, 5: back[:, ::-1].copy(), 6: side_e}
    for d, img in views.items():
        for i, f in enumerate(idle_row(img)):
            sheet[d * FW:(d + 1) * FW, i * FW:(i + 1) * FW] = f
    Image.fromarray(sheet).save(SHEET)
    print("lyra: dựng lại hướng W, NW, N, NE, E")


if __name__ == "__main__":
    main()
