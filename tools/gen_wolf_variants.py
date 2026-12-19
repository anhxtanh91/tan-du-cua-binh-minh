"""Tạo 2 biến thể màu từ assets/anim8/wolf.png (Sói Bờm Mặt Trời vàng):
wolf_grey.png  - Sói Rừng lông xám nâu
wolf_silver.png - Sói Đầu Đàn Bờm Bạc, lông bạc ánh xanh
Giữ nguyên độ sáng từng điểm ảnh (nên giữ chi tiết/viền), chỉ đổi màu."""
import numpy as np
from PIL import Image

src = np.asarray(Image.open("assets/anim8/wolf.png").convert("RGBA")).astype(np.float32) / 255.0
rgb, a = src[..., :3], src[..., 3:]
lum = (rgb @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]


def make(dark, light, gamma, out):
    t = np.clip(lum, 0, 1) ** gamma
    col = np.array(dark, np.float32) * (1 - t) + np.array(light, np.float32) * t
    res = np.concatenate([col, a], -1)
    Image.fromarray((np.clip(res, 0, 1) * 255).astype(np.uint8)).save(out)


make((0.10, 0.09, 0.09), (0.70, 0.64, 0.56), 1.0, "assets/anim8/wolf_grey.png")
make((0.08, 0.10, 0.16), (0.96, 0.98, 1.0), 0.8, "assets/anim8/wolf_silver.png")
