"""CHỈ CHẠY MỘT LẦN (sửa thẳng f22). Frame đỡ (chuột phải / L) quay lưng cho Kael: sheet gốc chỉ có đỡ quay trước (f19) và nghiêng ngang (f22).
f40 = đỡ quay lưng: thân f02 (sau lưng), khiên và kiếm lấy từ f19, lật ngang, tối đi (mặt sau),
chỉ vẽ vào chỗ trống quanh thân (khiên/kiếm nằm phía trước Kael, bị thân che), nhô lên 3px."""
import sys
import numpy as np
from PIL import Image

root = sys.argv[1] if len(sys.argv) > 1 else "assets/kael"
back = np.array(Image.open(f"{root}/f02.png").convert("RGBA"))
front = np.array(Image.open(f"{root}/f19.png").convert("RGBA"))
H, W = back.shape[:2]
if front.shape[0] < H:  # f19 thấp hơn 1px: đệm phía trên, giữ chân trùng đáy
    front = np.vstack([np.zeros((H - front.shape[0], front.shape[1], 4), np.uint8), front])
front = front[:, :W]
gear = np.zeros_like(front)
gear[:, 26:] = front[:, 26:]      # khiên (bên phải f19)
gear[:, :13] = front[:, :13]      # kiếm (bên trái f19)
gear = gear[:, ::-1]              # nhìn từ sau lưng: đổi bên
gear = np.roll(gear, -3, axis=0)  # giơ cao hơn một chút
rgb = gear[..., :3].astype(float)
gray = rgb.mean(2, keepdims=True)
gear[..., :3] = np.clip((rgb * 0.6 + gray * 0.4) * 0.72, 0, 255).astype(np.uint8)
out = back.copy()
m = (gear[..., 3] > 0) & (back[..., 3] == 0)
out[m] = gear[m]
Image.fromarray(out).save(f"{root}/f40.png")

# f41 = đỡ nghiêng ngang không tia lửa (f22 có tia lửa vàng dành cho Parry): chỉ giữ mảng lớn nhất (thân người)
from collections import deque
side = np.array(Image.open(f"{root}/f22.png").convert("RGBA"))
al = side[..., 3] > 0
lab = np.zeros(al.shape, int)
sizes = {}
k = 0
for y0, x0 in zip(*np.nonzero(al)):
    if lab[y0, x0]:
        continue
    k += 1
    lab[y0, x0] = k
    q = deque([(y0, x0)])
    n = 0
    while q:
        y, x = q.popleft()
        n += 1
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                ny, nx = y + dy, x + dx
                if 0 <= ny < al.shape[0] and 0 <= nx < al.shape[1] and al[ny, nx] and not lab[ny, nx]:
                    lab[ny, nx] = k
                    q.append((ny, nx))
    sizes[k] = n
big = max(sizes, key=sizes.get)
side[lab != big] = 0
side[:17, 37:] = 0  # tia lửa dính sát mép phải vành khiên (vành khiên ở x 34-37 giữ nguyên)
side[13, 36] = 0
side[17:19, 38:] = 0
Image.fromarray(side).save(f"{root}/f41.png")

# Mặt khiên ở frame ngang cùng tông nâu với đường đất nên trông như bị thủng:
# tối và đỏ hơn phần gỗ bên trong vành khiên, thêm núm kim loại ở giữa (áp cho f22 và f41).
for f in (22, 41):
    a = np.array(Image.open(f"{root}/f{f:02d}.png").convert("RGBA"))
    reg = (slice(15, 30), slice(27, 35))
    sub = a[reg].astype(int)
    r, g, b = sub[..., 0], sub[..., 1], sub[..., 2]
    wood = (sub[..., 3] > 0) & (r > g + 8) & (g >= b - 4) & (r > 70)
    sub[..., 0] = np.where(wood, r * 0.72 + 6, r)
    sub[..., 1] = np.where(wood, g * 0.58, g)
    sub[..., 2] = np.where(wood, b * 0.55, b)
    a[reg] = np.clip(sub, 0, 255).astype(np.uint8)
    a[21:23, 30:32, :3] = (150, 150, 158)
    a[21, 30, :3] = (205, 205, 212)
    Image.fromarray(a).save(f"{root}/f{f:02d}.png")
