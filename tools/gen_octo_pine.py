"""Thông chi tiết theo ảnh mẫu người dùng gửi (v1.02, "cây thông"): tán hình nón hẹp, dày, mép lởm chởm,
phủ kín bởi hàng trăm chùm lá kim nhỏ hình chữ V rủ xuống; mỗi chùm sáng vàng-xanh ở mép trên (nắng từ trái),
tối dần xuống dưới; lòng tán xanh thẫm gần đen; chỉ lộ thân ở gốc.
Ghi đè assets/hd2d/octo/pine_0..3.png (vẽ độ phân giải gốc, phóng 2x nearest)."""
import numpy as np
from PIL import Image

OUT = "assets/hd2d/octo/"
# từ tối (lòng tán) tới sáng (đỉnh chùm bắt nắng) — tông lấy từ ảnh mẫu
NEEDLE = np.array([(10, 20, 18), (16, 32, 26), (24, 46, 32), (34, 62, 38), (48, 80, 44), (68, 100, 50), (96, 124, 58), (130, 150, 70), (168, 176, 92)], np.float32)
BARK = np.array([(44, 30, 26), (70, 48, 36), (96, 68, 48), (124, 92, 64)], np.float32)


def pine(seed, w, h):
    r = np.random.default_rng(seed)
    img = np.zeros((h, w, 4), np.float32)
    cx = w / 2.0 + r.uniform(-0.8, 0.8)
    top, crown_bot, base = 2, int(h * 0.86), h - 1
    # thân lộ ở gốc
    for y in range(int(h * 0.6), base + 1):
        t = (y - h * 0.6) / (base - h * 0.6)
        hw = 1.6 + 1.6 * t
        for x in range(int(cx - hw), int(np.ceil(cx + hw))):
            s = (x - (cx - hw)) / (2 * hw)
            img[y, x] = (*BARK[3 if s < 0.3 else (2 if s < 0.6 else 1)], 255)

    def half_w(y):
        f = (y - top) / (crown_bot - top)
        return (w * 0.5 - 2) * (0.06 + 0.94 * f ** 0.85)

    # lòng tán tối
    for y in range(top, crown_bot):
        hw = half_w(y) * 0.86
        for x in range(int(cx - hw), int(cx + hw) + 1):
            img[y, x] = (*NEEDLE[1 if x < cx else 0], 255)

    def tuft(tx, ty, size, light):
        """Chùm lá kim chữ V rủ xuống: các nét kim xoè từ điểm gốc chéo xuống hai bên."""
        for k in range(int(size * 3.2)):
            ang = r.uniform(0.25, 1.25) * (1 if r.random() < 0.5 else -1)  # góc so với phương thẳng đứng
            L = r.uniform(size * 0.55, size)
            for j in range(int(L) + 1):
                x = int(round(tx + np.sin(ang) * j))
                y = int(round(ty + np.cos(ang) * j * 0.8))
                if 0 <= x < w and 0 <= y < h:
                    v = light - 0.13 * j + r.uniform(-0.05, 0.05)
                    ci = int(np.clip(v, 0.0, 0.999) * len(NEEDLE))
                    img[y, x] = (*NEEDLE[max(1, ci)], 255)

    # rải chùm từ trên xuống (chùm dưới đè lên chùm trên như tán thật)
    n = int(w * h * 0.065)
    ys = np.sort(r.uniform(top, crown_bot - 2, n))
    for ty in ys:
        hw = half_w(ty)
        u = r.uniform(-1.08, 1.08)
        tx = cx + u * hw * 0.98
        f = (ty - top) / (crown_bot - top)
        size = 2.6 + 3.6 * f * r.uniform(0.7, 1.1)
        # sáng hơn ở phía trái và ở mép ngoài; bên phải chìm trong bóng
        light = 0.62 - 0.32 * u + 0.1 * abs(u) + r.uniform(-0.14, 0.14)
        if r.random() < 0.18:
            light -= 0.3  # chùm khuất sâu trong tán
        tuft(tx, ty, size, light)
    # ngọn
    for k in range(5):
        img[top + k, int(cx)] = (*NEEDLE[6], 255)
        if k > 2:
            img[top + k, int(cx) - 1] = (*NEEDLE[5], 255)
    # viền tối 1px
    a = img[:, :, 3] > 0
    out = img.copy()
    edge = np.zeros_like(a)
    edge[1:, :] |= a[:-1, :] & ~a[1:, :]
    edge[:-1, :] |= a[1:, :] & ~a[:-1, :]
    edge[:, 1:] |= a[:, :-1] & ~a[:, 1:]
    edge[:, :-1] |= a[:, 1:] & ~a[:, :-1]
    out[edge] = (8, 16, 14, 255)
    return out


def save2x(arr, name):
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")
    im.resize((im.width * 2, im.height * 2), Image.NEAREST).save(OUT + name)


# cùng kích thước khung như bản cũ để tỉ lệ trong game giữ nguyên
for i, (w, h) in enumerate([(54, 124), (46, 106), (60, 140), (40, 88)]):
    save2x(pine(500 + i, w, h), "pine_%d.png" % i)
print("ok")
