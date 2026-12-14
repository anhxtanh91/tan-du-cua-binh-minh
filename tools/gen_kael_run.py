"""Chu kỳ chạy ngang 4 frame cho Kael (quay phải): thân lấy từ tư thế chạy thật f15 của sheet,
phần chân vẽ lại bằng code (sheet gốc chân chỉ là một mảng nhỏ nên nhìn không ra bước chạy).
f42 sải chân, f43 chân lướt qua nhau (bật lên 1px), f44 sải chân đổi bên, f45 lướt qua (đổi bên).
Chân gần màu sáng hơn, chân xa tối hơn; viền tối 1px, ủng nâu."""
import sys
import numpy as np
from PIL import Image, ImageDraw

root = sys.argv[1] if len(sys.argv) > 1 else "assets/kael"
OUT = (38, 23, 17)
PANTS = (59, 52, 47)
PANTS_FAR = (40, 35, 36)
BOOT = (90, 69, 53)
BOOT_FAR = (66, 48, 36)

a = np.array(Image.open(f"{root}/f15.png").convert("RGBA"))
H = 40
a = np.vstack([np.zeros((H - a.shape[0], a.shape[1], 4), np.uint8), a])
ys = np.where(a[..., 3].any(1))[0]
d = H - 1 - ys.max()
g = np.zeros_like(a)
g[d:] = a[:H - d]
legtop = H - 10                      # 10 hàng dưới cùng là chân
xs = np.where(g[legtop:legtop + 3, :, 3].any(0))[0]
hip = ((xs.min() + xs.max()) // 2, legtop - 1)
body = g.copy()
body[legtop:] = 0

# (đầu gối, bàn chân) so với hông; x dương = phía trước
POSES = {
    "stride": [((3, 4), (6, 8)), ((-3, 4), (-6, 7))],     # chân trước duỗi, chân sau đạp ra sau
    "pass":   [((1, 5), (0, 9)), ((2, 3), (-2, 5))],      # chân trụ thẳng, chân kia co lên
}


def draw_leg(dr, hipp, knee, foot, fill, boot):
    k = (hipp[0] + knee[0], hipp[1] + knee[1])
    f = (hipp[0] + foot[0], hipp[1] + foot[1])
    dr.line([hipp, k, f], fill=OUT + (255,), width=5)
    dr.line([hipp, k, f], fill=fill + (255,), width=3)
    # ủng: 3x2 hướng về trước
    dr.rectangle([f[0] - 1, f[1] - 1, f[0] + 2, f[1] + 1], fill=OUT + (255,))
    dr.rectangle([f[0], f[1] - 1, f[0] + 1, f[1]], fill=boot + (255,))


def frame(pose, swap, lift):
    img = Image.new("RGBA", (a.shape[1], H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    near, far = POSES[pose]
    if swap:
        near, far = far, near
    hp = (hip[0], hip[1] - lift)
    draw_leg(dr, (hp[0] - 1, hp[1]), far[0], far[1], PANTS_FAR, BOOT_FAR)   # chân xa vẽ trước
    draw_leg(dr, hp, near[0], near[1], PANTS, BOOT)
    legs = np.array(img)
    b = body.copy()
    if lift:
        b[:-lift] = body[lift:]
        b[-lift:] = 0
    out = legs.copy()
    m = b[..., 3] > 0
    out[m] = b[m]                     # thân đè lên phần trên của chân
    return out


frames = [frame("stride", False, 0), frame("pass", False, 1), frame("stride", True, 0), frame("pass", True, 1)]
for i, f in enumerate(frames):
    Image.fromarray(f).save(f"{root}/f{42 + i:02d}.png")
