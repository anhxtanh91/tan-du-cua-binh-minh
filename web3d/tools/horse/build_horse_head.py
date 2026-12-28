#!/usr/bin/env python3
"""Build a dedicated high-resolution (228x176) painted head-bust ID-code portrait mask
from the crisp hand-drawn bare SE master illustration (NOT the low-res in-engine sprite).

Encodes into the exact 20-zone x 6-shade single-channel ID format read by src/horse/sprite.js,
so all 20 coats (and all 12 glowing rare patterns) automatically render sharp painted headshots.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
WEB3D = HERE.parents[1]
OUT = WEB3D / "public/assets/hd2d/animals/horse_head.png"
ART_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/"
    "jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80"
)
sys.path.insert(0, str(HERE))
import build_horse_2d as bh

Z = bh.Z
PW, PH = 228, 176  # Exact 2x of #horses .pic (114x88)


def rgb_to_hsv(arr: np.ndarray):
    rgb = arr.astype(np.float32) / 255.0
    mx = rgb.max(axis=-1)
    mn = rgb.min(axis=-1)
    df = mx - mn
    h = np.zeros_like(mx)
    m = df > 1e-5
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    rm = m & (mx == r)
    gm = m & (mx == g)
    bm = m & (mx == b)
    h[rm] = ((g[rm] - b[rm]) / df[rm]) % 6.0
    h[gm] = ((b[gm] - r[gm]) / df[gm]) + 2.0
    h[bm] = ((r[bm] - g[bm]) / df[bm]) + 4.0
    h = (h * 60.0) % 360.0
    s = np.divide(df, mx, out=np.zeros_like(mx), where=mx > 1e-5)
    return h, s, mx


def main():
    _, _, b_se_st, _ = bh.split4(ART_DIR / "octo_horse_angles_v1_1798440817243.jpg")
    rgba_full = np.array(b_se_st.convert("RGBA"))
    ys, xs = np.where(rgba_full[..., 3] > 20)
    x0, y0, x1, y1 = int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())
    W, H = x1 - x0, y1 - y0

    # Tight proud headshot crop: ears, forelock, full mane, face, blaze, jaw, and upper neck only (NO saddle/back/legs!)
    hx0 = x0 + int(W * 0.56)
    hy0 = max(0, y0 - 8)
    hx1 = min(rgba_full.shape[1], x1 + 10)
    hy1 = y0 + int(H * 0.40)

    # Lock exact 228:176 aspect ratio around the head
    cw, ch = hx1 - hx0, hy1 - hy0
    target_ar = PW / PH
    if cw / ch < target_ar:
        need = int(round(ch * target_ar)) - cw
        hx0 = max(0, hx0 - need * 2 // 3)
        hx1 = min(rgba_full.shape[1], hx1 + need - need * 2 // 3)
    else:
        need = int(round(cw / target_ar)) - ch
        hy1 = min(rgba_full.shape[0], hy1 + need)

    crop = Image.fromarray(rgba_full).crop((hx0, hy0, hx1, hy1))
    # Resize cleanly keeping hard silhouette via alpha threshold + crisp Lanczos RGB
    res_rgba = np.array(crop.resize((PW, PH), Image.LANCZOS))
    rgb = res_rgba[..., :3]
    alpha = res_rgba[..., 3]
    on = alpha > 128

    # Clean out any stray pink/magenta edge pixels just in case
    h, s, v = rgb_to_hsv(rgb)
    mag = on & (h > 275) & (h < 335) & (s > 0.35) & (v > 0.4)
    on &= ~mag

    lum = (0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]) / 255.0
    yy, xx = np.mgrid[0:PH, 0:PW]

    # Classify crisp painted zones for the horse head
    is_ink = on & (v < 0.22)
    is_shine = on & (lum > 0.90) & (s < 0.12) & (yy > 48) & (yy < 90) & (xx > 110) & (xx < 168)
    # Eye dark pupil inside SE face pocket
    eye_box = (yy > 54) & (yy < 84) & (xx > 124) & (xx < 164)
    is_eye = on & (lum < 0.20) & eye_box
    # White facial blaze stripe down the bridge of the nose
    is_blaze = on & (s < 0.22) & (lum > 0.62) & (xx > 142) & (xx < 208) & (yy > 34) & (yy < 152) & ~is_shine
    # Dark velvety nose/muzzle tip around nostrils & lips
    is_muzzle = on & (s < 0.38) & (lum < 0.68) & (xx > 152) & (yy > 106) & ~is_ink & ~is_blaze
    # Dark flowing mane & forelock ONLY (exclude eye pocket, jaw-crease shadow, and neck sliver!)
    neck_mane_edge = np.where(yy < 54, 206, np.where(yy < 92, 122, np.where(yy < 118, 102, 92)))
    is_mane = on & ~is_ink & ~is_eye & ~eye_box & ~is_blaze & ~is_muzzle & (xx < neck_mane_edge) & (yy < 160) & (
        ((s < 0.46) & (lum < 0.38))
        | ((lum < 0.30) & (xx < neck_mane_edge))
    )
    # Inner ear soft shade
    is_ear = on & ~is_ink & ~is_mane & (yy < 40) & (xx > 118) & (xx < 168) & (s < 0.50) & (lum < 0.52)

    # Quantize luminance smoothly within each zone into 6 cel shades (0 bright .. 5 dark)
    def shade_of(mask, lo=None, hi=None):
        vals = lum[mask]
        if vals.size == 0:
            return np.zeros(PH * PW, dtype=np.uint8).reshape(PH, PW)
        p_lo = float(np.percentile(vals, 6)) if lo is None else lo
        p_hi = float(np.percentile(vals, 94)) if hi is None else hi
        t = np.clip((p_hi - lum) / max(0.05, p_hi - p_lo), 0.0, 1.0)
        return np.clip(np.round(t * 5.0), 0, 5).astype(np.uint8)

    out = np.zeros((PH, PW), dtype=np.uint8)
    coat_m = on & ~is_ink & ~is_eye & ~is_shine & ~is_blaze & ~is_muzzle & ~is_mane & ~is_ear
    for zone_name, m, fixed_sh in [
        ("coat", coat_m, None),
        ("ear", is_ear, None),
        ("mane", is_mane, None),
        ("muzzle", is_muzzle, None),
        ("blaze", is_blaze, None),
        ("eye", is_eye, 0),
        ("ink", is_ink, 0),
        ("shine", is_shine, 0),
    ]:
        if not m.any():
            continue
        sh = np.full((PH, PW), fixed_sh, dtype=np.uint8) if fixed_sh is not None else shade_of(m)
        out[m] = 1 + Z[zone_name] * 12 + sh[m] * 2

    # Crisp 1px outer dark ink border for clean contrast against sky/meadow card
    filled = out > 0
    pad = np.pad(filled, 1, constant_values=False)
    ring = (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]) & ~filled
    out[ring] = 1 + Z["ink"] * 12

    OUT.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(out, mode="L").save(OUT)
    print(f"Saved {OUT} size=({PW},{PH}) opaque={int((out>0).sum())} coat={int(coat_m.sum())} mane={int(is_mane.sum())} blaze={int(is_blaze.sum())} muzzle={int(is_muzzle.sum())}")


if __name__ == "__main__":
    main()
