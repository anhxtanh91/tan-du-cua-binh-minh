"""Ngọn lửa pixel art 8 khung, vẽ từ nhiều lưỡi lửa chồng lên nhau (mỗi lưỡi lắc lư riêng),
vân lửa cuộn, lõi trắng-vàng, mép đỏ sẫm, lưỡi lửa đứt ra và tàn lửa bay lên.
- assets/hd2d/fx/flame_sheet.png   (20x32 mỗi khung): nến, đuốc nhỏ (B._add_flame_glow)
- assets/hd2d/fx/torch_flame_px.png (36x60 mỗi khung): đuốc lớn trên cột đá ở Prologue"""
import math, os
import numpy as np
from PIL import Image

N = 8
PAL = [(92, 16, 18), (150, 30, 20), (206, 64, 22), (244, 118, 30), (255, 172, 52), (255, 220, 110), (255, 248, 214)]
TH = [0.0, 0.07, 0.17, 0.30, 0.45, 0.62, 0.80]


def tongue(xs, ys, W, H, bx, h, wid, sway, ph):
    """Một lưỡi lửa hình giọt nước, gốc tại (bx, đáy), cao h (0..1 của H), rộng wid px."""
    v = (H - 1 - ys) / (H - 1)
    vv = v / h
    cx = bx + sway * vv ** 1.5 + math.sin(ph * 2 + 0.5) * 0.6 * vv
    prof = np.where(vv < 0.25, np.sqrt(np.clip(vv / 0.25, 0, 1)),
                    np.clip(1 - (vv - 0.25) / 0.75, 0, 1) ** 1.35)
    halfw = wid * prof
    d = np.abs(xs - cx) / np.maximum(halfw, 1e-3)
    heat = (1 - d) * (1.1 - 0.6 * np.clip(vv, 0, 1))
    return np.where((d < 1) & (vv <= 1), heat, -1.0)


def make(W, H, out, preview, n_tongues, wide):
    k = H / 32.0
    sheet = np.zeros((H, W * N, 4), np.uint8)
    ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
    rng = np.random.default_rng(3)
    tph = rng.uniform(0, 2 * math.pi, n_tongues)
    for f in range(N):
        t = f / N * 2 * math.pi
        heat = np.full((H, W), -1.0, np.float32)
        # lưỡi chính ở giữa
        main_h = 0.80 + 0.07 * math.sin(3 * t + 0.4)
        heat = np.maximum(heat, tongue(xs, ys, W, H, W / 2 - 0.5, main_h, W * 0.30 * wide,
                                       (math.sin(t) * 2.0 + math.sin(2 * t + 1.3) * 0.8) * k, t))
        # các lưỡi phụ hai bên, cao thấp thay đổi theo khung
        for i in range(n_tongues):
            side = -1 if i % 2 == 0 else 1
            off = side * W * (0.13 + 0.07 * (i // 2))
            hh = 0.42 + 0.22 * (0.5 + 0.5 * math.sin(t * (1 + i % 2) + tph[i])) - 0.06 * (i // 2)
            heat = np.maximum(heat, 0.85 * tongue(xs, ys, W, H, W / 2 - 0.5 + off, hh, W * 0.15 * wide,
                                                  side * 2.0 * k + math.sin(t + tph[i]) * 1.4 * k, t + tph[i]))
        # vân lửa cuộn lên + vệt đỏ sẫm bên trong
        swirl = np.sin(xs * 0.9 / k + ys * 0.55 / k + t * 2) * np.sin(ys * 0.42 / k - t * 3 + xs * 0.2)
        heat = np.where(heat >= 0, np.maximum(heat + 0.10 * swirl, 0.0), -1)
        # lưỡi lửa đứt rời bay lên
        for j in range(2):
            ph = (f / N + j * 0.5) % 1.0
            ty = (H - 1) * (1 - main_h) - ph * 9 * k + 2 * k
            tx = W / 2 - 0.5 + math.sin(t + j * 2.1) * 3.0 * k * (0.5 + ph)
            r = 1.4 * k * (1 - ph) + 0.5
            dd = np.sqrt((xs - tx) ** 2 + ((ys - ty) * 0.65) ** 2) / r
            heat = np.maximum(heat, np.where(dd < 1, (1 - dd) * 0.75 * (1 - ph) + 0.05, -1))
        lvl = np.full((H, W), -1, np.int32)
        for i, th in enumerate(TH):
            lvl[heat >= th] = i
        fr = np.zeros((H, W, 4), np.uint8)
        for i, c in enumerate(PAL):
            m = lvl == i
            fr[m, :3] = c
            fr[m, 3] = 255
        # tàn lửa
        for j in range(4):
            ph = ((f / N) + j / 4) % 1.0
            ey = int((H - 1) * (1 - main_h) - 2 - ph * 10 * k)
            ex = int(round(W / 2 + math.sin(j * 2.7 + ph * 6) * 4.5 * k))
            if 0 <= ey < H and 0 <= ex < W and fr[ey, ex, 3] == 0:
                fr[ey, ex] = (255, 214, 96, 255) if ph < 0.5 else (226, 86, 30, 255)
        sheet[:, f * W:(f + 1) * W] = fr
    os.makedirs(os.path.dirname(out), exist_ok=True)
    Image.fromarray(sheet).save(out)
    Image.fromarray(sheet).resize((W * N * 5, H * 5), Image.NEAREST).save(preview)


make(20, 32, "assets/hd2d/fx/flame_sheet.png", "/tmp/flame_preview.png", 0, 1.05)
make(36, 60, "assets/hd2d/fx/torch_flame_px.png", "/tmp/torch_preview.png", 4, 1.0)
