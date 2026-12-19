"""Thông chi tiết kiểu Octopath (v1.02, người dùng: "vẽ cây thông cho chi tiết").
Mỗi tầng gồm nhiều cành rủ cong xuống từ thân; dọc mỗi cành là các chùm lá kim vẽ bằng nét kim ngắn,
sáng phía trên-trái, tối phía dưới; cành sau tối hơn cành trước; thân lộ ra giữa các tầng; viền tối 1px.
Ghi đè assets/hd2d/octo/pine_0..3.png (vẽ độ phân giải gốc, phóng 2x nearest)."""
import numpy as np
from PIL import Image

OUT = "assets/hd2d/octo/"
NEEDLE = np.array([(12, 26, 24), (18, 38, 32), (26, 52, 40), (36, 68, 48), (50, 86, 56), (68, 106, 62), (94, 130, 72), (128, 156, 86)], np.float32)
BARK = np.array([(40, 28, 24), (62, 42, 32), (86, 60, 42), (112, 82, 58)], np.float32)


def pine(seed, w, h, tiers):
    r = np.random.default_rng(seed)
    img = np.zeros((h, w, 4), np.float32)
    cx = w / 2.0 + r.uniform(-1, 1)
    top_y, base_y = 3, h - 2
    trunk_top = top_y + 4
    # thân: thon dần, sáng trái tối phải, vân dọc
    for y in range(trunk_top, base_y + 1):
        t = (y - trunk_top) / (base_y - trunk_top)
        hw = 0.8 + 2.6 * t
        for x in range(int(cx - hw), int(np.ceil(cx + hw)) + 1):
            if 0 <= x < w:
                s = (x - (cx - hw)) / max(1, 2 * hw)
                i = 3 if s < 0.3 else (2 if s < 0.6 else (1 if s < 0.85 else 0))
                if r.random() < 0.15:
                    i = max(0, i - 1)
                img[y, x] = (*BARK[i], 255)
    crown_bot = base_y - int(h * 0.1)

    def blob(bx, by, rad, shade, outward):
        """Chùm lá kim: các nét kim ngắn chéo xuống-ra ngoài."""
        n = int(rad * rad * 2.6)
        for _ in range(n):
            a = r.uniform(0, 2 * np.pi)
            d = rad * np.sqrt(r.random())
            px, py = bx + np.cos(a) * d, by + np.sin(a) * d * 0.75
            rel_y = (py - by) / rad  # -1 trên .. 1 dưới
            rel_x = (px - bx) / rad
            v = shade + 0.32 * (-rel_y) - 0.16 * rel_x * (1 if outward > 0 else -1) * 0 - 0.12 * rel_x + r.uniform(-0.09, 0.09)
            ci = int(np.clip(v, 0, 0.999) * len(NEEDLE))
            L = int(r.integers(2, 4))
            for k in range(L):
                xx = int(round(px + outward * k * 0.6))
                yy = int(round(py + k * 0.8))
                if 0 <= xx < w and 0 <= yy < h:
                    img[yy, xx] = (*NEEDLE[max(0, ci - (k == L - 1))], 255)

    span = crown_bot - top_y
    for t in range(tiers):
        f = (t + 1) / tiers
        ty = top_y + span * (0.06 + 0.94 * (t / max(1, tiers - 1)) ** 0.92) * 0.92
        reach = (w * 0.5 - 3) * (0.22 + 0.78 * f) * r.uniform(0.9, 1.05)
        # hai lớp: cành sau (tối) rồi cành trước (sáng)
        for layer, (shade0, nbr) in enumerate([(0.16, 4), (0.48, 5)]):
            for b in range(nbr):
                side = -1 if (b % 2 == 0) else 1
                if layer == 1 and b == nbr - 1:
                    side = 0  # chùm giữa phủ thân
                L = reach * (r.uniform(0.55, 1.0) if side else 0.3)
                droop = r.uniform(0.18, 0.34) * L + 1.5
                steps = max(3, int(L / 2.2))
                for k in range(steps + 1):
                    s = k / steps
                    bx = cx + side * L * s + (r.uniform(-1.5, 1.5) if side == 0 else 0)
                    by = ty + droop * s * s + (layer * 1.5) + (s * 2 if side == 0 else 0)
                    rad = 2.4 + 3.0 * (1 - s) * (0.6 + 0.4 * f) + r.uniform(0, 1.0)
                    lit = 0.2 if side < 0 else (-0.1 if side > 0 else 0.0)  # nắng từ trái
                    blob(bx, by, rad, shade0 + lit + 0.1 * (1 - f) - 0.1 * s * (side > 0), side if side else r.choice([-1, 1]))
        # đỉnh nhọn
    for k in range(6):
        y = top_y + k
        for x in range(int(cx - k * 0.5), int(cx + k * 0.5) + 1):
            if 0 <= x < w:
                img[y, x] = (*NEEDLE[5 if x <= cx else 3], 255)
    # bóng đổ của tầng trên lên tầng dưới: hàng ngay dưới mép mỗi tầng tối hơn
    a = img[:, :, 3] > 0
    # viền tối 1px
    out = img.copy()
    edge = np.zeros_like(a)
    edge[1:, :] |= a[:-1, :] & ~a[1:, :]
    edge[:-1, :] |= a[1:, :] & ~a[:-1, :]
    edge[:, 1:] |= a[:, :-1] & ~a[:, 1:]
    edge[:, :-1] |= a[:, 1:] & ~a[:, :-1]
    out[edge] = (10, 20, 18, 255)
    return out


def save2x(arr, name):
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")
    im.resize((im.width * 2, im.height * 2), Image.NEAREST).save(OUT + name)


# cùng kích thước khung như bản cũ để tỉ lệ trong game giữ nguyên
for i, (w, h, t) in enumerate([(54, 124, 12), (46, 106, 10), (60, 140, 14), (40, 88, 8)]):
    save2x(pine(300 + i, w, h, t), "pine_%d.png" % i)
print("ok")
