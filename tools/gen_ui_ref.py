"""Cắt các mảnh UI từ ảnh mẫu của người dùng (assets/source/market_ref.png): chân dung Kael, đồng hồ,
icon vàng/pha lê, 4 icon kỹ năng. Xoá kim + chữ trên đồng hồ (inpaint) để game tự vẽ giờ thật.
Thu nhỏ về HUD 480x270 (hệ số SC)."""
import cv2, numpy as np, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets/ui/ref")
SC = 0.21
im = cv2.imread(os.path.join(ROOT, "assets/source/market_ref.png"))[..., ::-1].copy()


def save(rgba, name, scale=SC):
    h, w = rgba.shape[:2]
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    a = rgba[..., 3:4].astype(np.float32) / 255.0
    pm = cv2.resize(rgba[..., :3].astype(np.float32) * a, (nw, nh), interpolation=cv2.INTER_AREA)
    a2 = cv2.resize(a[..., 0], (nw, nh), interpolation=cv2.INTER_AREA)
    col = np.clip(pm / np.maximum(a2[..., None], 1e-4), 0, 255).astype(np.uint8)
    al = (np.clip(a2 * 1.25, 0, 1) * 255).astype(np.uint8)
    Image.fromarray(np.dstack([col, al])).save(os.path.join(OUT, name + ".png"))
    print(name, nw, nh)


def circle_cut(x0, y0, w, h, cx, cy, r, extra=None):
    sub = im[y0:y0 + h, x0:x0 + w].copy()
    yy, xx = np.mgrid[0:h, 0:w]
    m = ((xx - cx) ** 2 + (yy - cy) ** 2 <= r * r)
    if extra is not None:
        m |= extra(xx, yy)
    return sub, m


os.makedirs(OUT, exist_ok=True)
# chân dung
sub, m = circle_cut(38, 38, 172, 168, 86, 85, 84)
yy, xx = np.mgrid[0:168, 0:172]
m &= ~((xx < 52) & (yy > 112))     # bỏ huy hiệu "ST" dính góc dưới
save(np.dstack([sub, m.astype(np.uint8) * 255]), "portrait")
# đồng hồ: vành + mặt + khoen trên đỉnh; xoá kim và chữ
x0, y0 = 2421, 0
sub, m = circle_cut(x0, y0, 266, 292, 133, 176, 119, lambda xx, yy: (np.abs(xx - 133) < 22) & (yy < 70) & (yy > 2))
hole = np.zeros(sub.shape[:2], np.uint8)
cv2.line(hole, (50, 120), (132, 178), 255, 16)
cv2.rectangle(hole, (55, 186), (212, 262), 255, -1)
sub = cv2.inpaint(np.ascontiguousarray(sub), hole, 7, cv2.INPAINT_TELEA)
# khoen: bỏ nền (đá/tường) quanh khoen bằng ngưỡng màu vàng/nâu
r, g, b = [sub[..., i].astype(int) for i in range(3)]
ring_zone = (np.mgrid[0:292, 0:266][0] < 62)
goldish = (r > g) & (g > b) & (r - b > 40)
dark = (r + g + b) < 150
m &= ~ring_zone | goldish | dark
save(np.dstack([sub, m.astype(np.uint8) * 255]), "clock_dial")
# icon vàng / pha lê
for nm, (bx, by, bw, bh) in {"coin": (48, 234, 50, 49), "crystal": (48, 292, 48, 50)}.items():
    sub = im[by:by + bh, bx:bx + bw].copy()
    msk = np.zeros((bh, bw), np.uint8)
    bgm = np.zeros((1, 65)); fgm = np.zeros((1, 65))
    cv2.grabCut(sub, msk, (3, 3, bw - 6, bh - 6), bgm, fgm, 6, cv2.GC_INIT_WITH_RECT)
    a = np.where((msk == 1) | (msk == 3), 255, 0).astype(np.uint8)
    save(np.dstack([sub, a]), nm, 0.3)
# icon kỹ năng (bỏ nhãn phím, game tự vẽ nhãn)
sx, sy = 2224, 1374
for k, nm in enumerate(["sk_run", "sk_shield", "sk_slash", "sk_burst"]):
    bx = sx + [8, 122, 235, 348][k]
    sub = im[sy + 3:sy + 90, bx:bx + 97].copy()
    save(np.dstack([sub, np.full(sub.shape[:2], 255, np.uint8)]), nm)
