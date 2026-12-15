"""Đồng bộ phong cách & bảng màu cho các sprite mới (chợ mref, thành phố cref, công trình world)
về cùng bảng 64 màu chuẩn của dự án (tools/palette.npy) trong không gian màu CIELAB,
đồng thời chuẩn hóa viền sẫm (selout) cho đồng nhất với Làng Khởi Đầu và Kael.
Chạy: python3 tools/unify_style.py"""
import glob
import os
import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAL_RGB = np.load(os.path.join(ROOT, "tools/palette.npy")).astype(np.uint8)
PAL_LAB = cv2.cvtColor(PAL_RGB[None, :, :], cv2.COLOR_RGB2LAB)[0].astype(np.float32)
PAL_F = PAL_RGB.astype(np.float32)

WORLD_STRUCTS = {
    "cave.png", "cave_void.png", "dark_spire.png", "fort.png", "fort_dark.png",
    "lighthouse.png", "pillar.png", "pillar_full.png", "tower.png", "tower_dark.png", "tower_ruin.png",
}


def remap_lab(rgba: np.ndarray, blend: float) -> np.ndarray:
    """Ánh xạ các pixel không trong suốt về màu gần nhất trong palette.npy theo CIELAB,
    hòa trộn theo tỉ lệ blend (0..1) để giữ nét chữ biển hiệu và chi tiết nhỏ."""
    out = rgba.copy()
    mask = out[..., 3] > 0
    if not mask.any():
        return out
    rgb = out[..., :3][mask]
    lab = cv2.cvtColor(rgb[None, :, :], cv2.COLOR_RGB2LAB)[0].astype(np.float32)
    # Tìm màu gần nhất theo khoảng cách Euclid trong CIELAB
    diff = lab[:, None, :] - PAL_LAB[None, :, :]
    idx = np.argmin(np.sum(diff * diff, axis=2), axis=1)
    mapped = PAL_F[idx]
    orig = rgb.astype(np.float32)
    # Giữ nguyên viền sẫm rất tối (outline) gần màu chuẩn của dự án
    lum = orig.mean(axis=1)
    is_outline = lum < 45.0
    blended = orig * (1.0 - blend) + mapped * blend
    blended[is_outline] = orig[is_outline] * 0.4 + np.array([34.0, 26.0, 24.0]) * 0.6
    out[..., :3][mask] = np.clip(np.round(blended), 0, 255).astype(np.uint8)
    return out


def process_folder(rel_dir: str, sprite_blend: float, plate_blend: float, only_names=None) -> int:
    folder = os.path.join(ROOT, rel_dir)
    count = 0
    for path in sorted(glob.glob(os.path.join(folder, "*.png"))):
        bn = os.path.basename(path)
        if only_names is not None and bn not in only_names:
            continue
        blend = plate_blend if bn == "plate.png" else sprite_blend
        im = Image.open(path).convert("RGBA")
        arr = np.array(im)
        res = remap_lab(arr, blend)
        Image.fromarray(res).save(path)
        count += 1
    return count


def main():
    n1 = process_folder("assets/env/mref", sprite_blend=0.55, plate_blend=0.35)
    n2 = process_folder("assets/env/cref", sprite_blend=0.55, plate_blend=0.35)
    n3 = process_folder("assets/world", sprite_blend=0.65, plate_blend=0.65, only_names=WORLD_STRUCTS)
    print(f"Unified style -> mref: {n1}, cref: {n2}, world structures: {n3}")


if __name__ == "__main__":
    main()
